import type { RecordItem } from "./storage";
import { readFile, stat, writeFile } from "node:fs/promises";

const limit = 16 * 1024 * 1024;
const encodings = new Set(["auto","utf8","utf16le","utf16be","gbk","gb18030","big5"]);

function validate(books: unknown): RecordItem[] {
  if (!Array.isArray(books)) throw Error("备份缺少书架。");
  const seen = new Set<string>();
  return books.map((entry, index) => {
    const { uri, at, encoding, stamp } = entry ?? {};
    if (typeof uri !== "string" || !/^file:\/\/\//i.test(uri) ||
        typeof stamp !== "string" || !/^\d+:\d+(\.\d+)?$/.test(stamp) ||
        !Number.isSafeInteger(at) || at < 0 || !encodings.has(encoding))
      throw Error("第 " + (index + 1) + " 条阅读记录无效。");
    let path: string;
    try {
      path = decodeURIComponent(uri.slice("file:///".length));
    } catch {
      throw Error("书籍路径编码无效。");
    }
    if (!path || /^[\\/]/.test(path) || /[\x00-\x1f]/.test(path) ||
        /[?#]/.test(uri) || !/\.(txt|epub)$/i.test(path))
      throw Error("备份只支持本地 TXT 和 EPUB 文件。");
    if (seen.has(uri)) throw Error("备份中存在重复的书籍路径。");
    seen.add(uri);
    return { uri, at, encoding, stamp };
  });
}

export function encodeShelf(books: RecordItem[]) {
  const data = JSON.stringify({ format: "xiami-reader", version: 1, books: validate(books) }, null, 2);
  if (Buffer.byteLength(data) > limit) throw Error("备份超过 16 MB。");
  return data;
}

export function decodeShelf(data: string): RecordItem[] {
  let parsed;
  try {
    parsed = JSON.parse(data.replace(/^\uFEFF/, ""));
  } catch {
    throw Error("无法解析书架备份，请检查 JSON 文件。");
  }
  if (parsed?.format !== "xiami-reader" || parsed.version !== 1)
    throw Error("不支持的备份格式或版本。");
  return validate(parsed.books);
}

export async function readShelf(path: string) {
  const info = await stat(path);
  if (!info.isFile() || info.size > limit) throw Error("请选择不超过 16 MB 的 JSON 文件。");
  return decodeShelf(await readFile(path, "utf8"));
}

export async function writeShelf(path: string, books: RecordItem[]) {
  if (!/\.json$/i.test(path)) throw Error("请使用 .json 扩展名。");
  await writeFile(path, encodeShelf(books), { encoding: "utf8", mode: 0o600 });
}

export function mergeShelf(local: RecordItem[], incoming: RecordItem[], preferBackup: boolean) {
  const first = preferBackup ? incoming : local;
  const second = preferBackup ? local : incoming;
  const seen = new Set(first.map(book => book.uri));
  return [...first, ...second.filter(book => !seen.has(book.uri))];
}
