import * as v from "vscode";
import { homedir } from "node:os";
import { isAbsolute, join, normalize } from "node:path";
import { watchFile, unwatchFile } from "node:fs";
import {
  defaults,
  keys,
  changed,
  difference,
  equal,
  exchange,
  Preferences,
  Input,
} from "./shared";
import type { RecordItem } from "./storage";

function options() {
  const c = v.workspace.getConfiguration("xiamiReader");
  const path = c.get<string>("sync.directory", "").trim();
  return {
    directory: c.get("sync.enabled", true)
      ? normalize(path || join(homedir(), ".xiami-reader"))
      : "",
    settings: c.get("sync.settings", true),
  };
}
function preferences() {
  const c = v.workspace.getConfiguration("xiamiReader");
  return Object.fromEntries(
    keys.map((k) => [k, c.get(k, defaults[k])]),
  ) as Preferences;
}
export class Sync {
  private opts = options();
  private seen = preferences();
  private pending: Input["deltas"] = [];
  private patch: Partial<Preferences> = {};
  private running?: Promise<void>;
  private dirty = false;
  private stopped = false;
  private warned = false;
  private retry?: NodeJS.Timeout;
  private files: string[] = [];
  private applying?: { key: keyof Preferences; value: unknown };
  private events: v.Disposable;
  constructor(
    private state: v.Memento,
    private refresh: (books: RecordItem[]) => void,
  ) {
    const journal =
      state.get<Pick<Input, "directory" | "deltas">>("syncPending");
    if (journal && journal.directory === this.opts.directory)
      this.pending = journal.deltas;
    this.events = v.workspace.onDidChangeConfiguration((e) => {
      if (!e.affectsConfiguration("xiamiReader")) return;
      const opts = options(),
        now = preferences();
      if (!equal(opts, this.opts)) {
        if (opts.directory !== this.opts.directory) {
          this.pending = [];
          void this.state.update("syncPending", undefined);
        }
        this.opts = opts;
        this.patch = {};
        this.watch();
      } else if (opts.directory && opts.settings) {
        const diff = changed(this.seen, now);
        if (this.applying && now[this.applying.key] === this.applying.value)
          delete diff[this.applying.key];
        Object.assign(this.patch, diff);
      }
      this.seen = now;
      void this.request();
    });
    this.watch();
  }
  private signal = () => {
    void this.request();
  };
  private watch() {
    for (const f of this.files) unwatchFile(f, this.signal);
    this.files = [];
    const { directory, settings } = this.opts;
    if (!directory || this.stopped || !isAbsolute(directory)) return;
    this.files = (
      settings ? ["shelf.json", "settings.json"] : ["shelf.json"]
    ).map((n) => join(directory, n));
    for (const f of this.files)
      watchFile(f, { interval: 500, persistent: false }, this.signal);
  }
  private persist() {
    return this.state.update(
      "syncPending",
      this.pending.length
        ? { directory: this.opts.directory, deltas: this.pending.slice() }
        : undefined,
    );
  }
  async edit(before: RecordItem[], after: RecordItem[]) {
    if (!this.opts.directory) return;
    const delta = difference(before, after);
    if (delta.put.length || delta.remove.length) {
      this.pending.push(delta);
      await Promise.all([this.persist(), this.request()]);
    }
  }
  request() {
    if (this.stopped || !this.opts.directory) return Promise.resolve();
    this.dirty = true;
    if (!this.running)
      this.running = this.drain().finally(() => {
        this.running = undefined;
        if (this.dirty && !this.stopped && this.opts.directory) this.signal();
      });
    return this.running;
  }
  private async drain() {
    while (this.dirty && !this.stopped && this.opts.directory) {
      this.dirty = false;
      try {
        await this.step();
        clearTimeout(this.retry);
        this.warned = false;
      } catch {
        if (this.stopped || !this.opts.directory) return;
        if (!this.warned)
          void v.window.showWarningMessage(
            "虾米阅读器同步失败，本地记录已保留。请检查同步目录、权限和存档格式，将自动重试。",
          );
        this.warned = true;
        clearTimeout(this.retry);
        this.retry = setTimeout(this.signal, 5000);
        break;
      }
    }
  }
  private async step() {
    const opts = this.opts;
    const { directory, settings } = opts;
    if (!isAbsolute(directory)) throw Error("请选择绝对路径");
    const first = this.state.get("syncDirectory") !== directory;
    const books = this.state.get<RecordItem[]>("shelf", []);
    const deltas = this.pending.slice(),
      patch = { ...this.patch };
    const result = await exchange({
      directory,
      first,
      books,
      trae: /trae/i.test(v.env.appName + " " + v.env.uriScheme),
      preferences: settings ? preferences() : undefined,
      patch,
      deltas,
    });
    if (this.stopped || opts !== this.opts) return;
    if (deltas.length) {
      this.pending.splice(0, deltas.length);
      await this.persist();
    }
    for (const k of keys) if (this.patch[k] === patch[k]) delete this.patch[k];
    if (this.stopped || opts !== this.opts) return;
    if (!this.pending.length && !equal(books, result.books)) {
      await this.state.update("shelf", result.books);
      if (!this.pending.length && !this.stopped) this.refresh(result.books);
    }
    if (first) await this.state.update("syncDirectory", directory);
    const target = result.preferences;
    if (!target) return;
    for (const key of keys) {
      if (this.stopped || opts !== this.opts) return;
      if (key in this.patch || preferences()[key] === target[key]) continue;
      this.applying = { key, value: target[key] };
      try {
        await v.workspace
          .getConfiguration("xiamiReader")
          .update(key, target[key], v.ConfigurationTarget.Global);
      } finally {
        this.applying = undefined;
        this.seen = preferences();
      }
    }
  }
  dispose() {
    this.stopped = true;
    this.events.dispose();
    this.watch();
    clearTimeout(this.retry);
  }
}
