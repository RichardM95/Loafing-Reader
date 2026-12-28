import {
  mkdir,
  readFile,
  rename,
  unlink,
  writeFile,
  stat,
} from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { encodeShelf, decodeShelf, mergeShelf } from "./backup";
import type { RecordItem } from "./storage";

export const defaults = {
  mode: "status",
  position: "fixed",
  length: 24,
  row: 3,
  lines: 1,
  seconds: 8,
};
export type Preferences = typeof defaults;
export const keys = Object.keys(defaults) as (keyof Preferences)[];
export const equal = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);
export function valid(p: Preferences) {
  const int = (n: number, min: number, max: number) =>
    Number.isInteger(n) && n >= min && n <= max;
  return (
    p &&
    ["status", "comment"].includes(p.mode) &&
    ["fixed", "cursor"].includes(p.position) &&
    int(p.length, 4, 120) &&
    int(p.row, 1, 100) &&
    int(p.lines, 1, 20) &&
    int(p.seconds, 1, 600)
  );
}
export function changed(old: Preferences, next: Preferences) {
  return Object.fromEntries(
    keys.filter((k) => old[k] !== next[k]).map((k) => [k, next[k]]),
  ) as Partial<Preferences>;
}
type Delta = { put: RecordItem[]; remove: string[] };
export function difference(old: RecordItem[], next: RecordItem[]): Delta {
  const previous = new Map(old.map((b) => [b.uri, b]));
  const remaining = new Set(next.map((b) => b.uri));
  return {
    put: next.filter((b) => !equal(previous.get(b.uri), b)),
    remove: old.filter((b) => !remaining.has(b.uri)).map((b) => b.uri),
  };
}
export function apply(books: RecordItem[], delta: Delta) {
  const removed = new Set(delta.remove);
  return mergeShelf(
    books.filter((b) => !removed.has(b.uri)),
    delta.put,
    true,
  );
}
async function optional(path: string) {
  try {
    if ((await stat(path)).size > 16 * 1024 * 1024)
      throw Error("存档超过 16 MB");
    return await readFile(path, "utf8");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
}
async function atomic(path: string, data: string) {
  const temp = path + "." + randomUUID() + ".tmp";
  try {
    await writeFile(temp, data, { flag: "wx", mode: 0o600 });
    await rename(temp, path);
  } finally {
    await unlink(temp).catch(() => {});
  }
}
// Serialize the entire read/merge/rename cycle, including writes from other windows.
async function locked<T>(dir: string, run: () => Promise<T>) {
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const lock = join(dir, ".xiami.lock");
  for (let i = 0; ; i++) {
    try {
      await writeFile(lock, String(process.pid), { flag: "wx", mode: 0o600 });
      break;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST" || i >= 100) throw e;
      const pid = Number(await optional(lock));
      if (!pid) {
        const info = await stat(lock).catch(() => undefined);
        if (info && Date.now() - info.mtimeMs > 30000)
          await unlink(lock).catch(() => {});
      } else if (Number.isSafeInteger(pid) && pid > 0) {
        try {
          process.kill(pid, 0);
        } catch (err) {
          if (
            (err as NodeJS.ErrnoException).code === "ESRCH" &&
            (await optional(lock)) === String(pid)
          )
            await unlink(lock).catch(() => {});
        }
      }
      await delay(25 + Math.random() * 25);
    }
  }
  try {
    return await run();
  } finally {
    await unlink(lock);
  }
}
export type Input = {
  directory: string;
  trae: boolean;
  first: boolean;
  books: RecordItem[];
  preferences?: Preferences;
  patch?: Partial<Preferences>;
  deltas: Delta[];
};
export async function exchange(input: Input) {
  const { directory, trae, first, books, preferences, patch, deltas } = input;
  return locked(directory, async () => {
    const shelf = join(directory, "shelf.json"),
      config = join(directory, "settings.json");
    const raw = await optional(shelf);
    const shared = raw === undefined ? books : decodeShelf(raw);
    let merged = first ? mergeShelf(shared, books, false) : shared;
    for (const delta of deltas) merged = apply(merged, delta);
    const encoded = encodeShelf(merged);
    let result: Preferences | undefined;
    let settingsData: string | undefined;
    if (preferences) {
      const data = await optional(config);
      const prior = data === undefined ? undefined : JSON.parse(data);
      if (
        data !== undefined &&
        (prior?.format !== "xiami-reader-settings" || !valid(prior.values))
      )
        throw Error("同步配置格式不正确");
      const useTrae = trae && !prior?.traeInitialized;
      const base = useTrae || !prior ? preferences : prior.values;
      result = {
        ...Object.fromEntries(keys.map((k) => [k, base[k]])),
        ...patch,
      } as Preferences;
      if (!valid(result)) throw Error("阅读参数超出范围");
      const next = JSON.stringify(
        {
          format: "xiami-reader-settings",
          traeInitialized: !!(trae || prior?.traeInitialized),
          values: result,
        },
        null,
        2,
      );
      if (next !== data) settingsData = next;
    }
    if (first) {
      const backups = join(directory, "backups");
      await mkdir(backups, { recursive: true, mode: 0o700 });
      const id = join(
        backups,
        (trae ? "trae" : "code") + "-" + Date.now() + "-" + randomUUID(),
      );
      await atomic(id + "-shelf.json", encodeShelf(books));
      if (preferences)
        await atomic(
          id + "-settings.json",
          JSON.stringify(preferences, null, 2),
        );
    }
    if (raw !== encoded) await atomic(shelf, encoded);
    if (settingsData !== undefined) await atomic(config, settingsData);
    return { books: merged, preferences: result };
  });
}
