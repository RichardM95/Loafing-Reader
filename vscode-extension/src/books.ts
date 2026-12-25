import iconv from "iconv-lite";
import { unzipSync, strFromU8 } from "fflate";
import { parseDocument } from "htmlparser2";
import * as dom from "domutils";
import { posix } from "node:path";
import type { Element, AnyNode } from "domhandler";

export type Chapter = { label: string; at: number };
export type Book = { text: string; chapters: Chapter[]; encoding: string };
export const encodings = [
  "auto",
  "utf8",
  "utf16le",
  "utf16be",
  "gbk",
  "gb18030",
  "big5",
];
function clean(s: string) {
  return s
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b-\u001f]/g, "");
}
function txt(bytes: Buffer, encoding: string): Book {
  if (!encodings.includes(encoding)) encoding = "auto";
  if (encoding === "auto") {
    if (bytes[0] === 255 && bytes[1] === 254) encoding = "utf16le";
    else if (bytes[0] === 254 && bytes[1] === 255) encoding = "utf16be";
    else {
      try {
        new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        encoding = "utf8";
      } catch {
        encoding = "gb18030";
      }
    }
  }
  const text = clean(iconv.decode(bytes, encoding));
  const chapters: Chapter[] = [];
  const title =
    /^(?:第[零〇一二三四五六七八九十百千万两兩壹贰叁\d]+[卷章节部篇回節]|卷[一二三四五六七八九十\d]+|(?:chapter|part|book|volume)\s+(?:\d+|[ivxlcdm]+)\b|序章|楔子|前言|尾声|尾聲|后记|後記|番外)/i;
  for (const m of text.matchAll(/^.{1,80}$/gm)) {
    const label = m[0].trim();
    if (title.test(label)) chapters.push({ label, at: m.index! });
  }
  return { text, chapters, encoding };
}
function nodes(root: AnyNode, tag: string) {
  return dom.findAll((n) => n.name.split(":").pop() === tag, [root]);
}
function ref(base: string, href: string) {
  const [path, fragment = ""] = href.split("#");
  const file = path
    ? posix.normalize(posix.join(posix.dirname(base), decodeURIComponent(path)))
    : base;
  return file + (fragment ? "#" + decodeURIComponent(fragment) : "");
}
function epub(bytes: Buffer): Book {
  let size = 0,
    count = 0;
  const files = unzipSync(bytes, {
    filter: (f) => {
      if (
        ++count > 10000 ||
        f.originalSize > 16 * 1024 * 1024 ||
        (size += f.originalSize) > 128 * 1024 * 1024
      )
        throw Error("EPUB 超过解压限制");
      return !/\.(png|jpg|jpeg|webp|gif|svg|ttf|woff2?|otf|mp[34])$/i.test(
        f.name,
      );
    },
  });
  function read(file: string) {
    if (!Object.hasOwn(files, file)) throw Error("EPUB 缺少文件：" + file);
    return parseDocument(strFromU8(files[file]), {
      xmlMode: true,
      decodeEntities: true,
    });
  }
  const opf = nodes(read("META-INF/container.xml"), "rootfile")[0]?.attribs[
    "full-path"
  ];
  if (!opf) throw Error("EPUB 缺少书籍清单");
  const pkg = read(opf),
    manifest = new Map<string, string>();
  let nav = "",
    ncx = "";
  for (const { attribs: a } of nodes(pkg, "item")) {
    if (!a.href) continue;
    const path = ref(opf, a.href);
    manifest.set(a.id, path);
    if (a.properties?.split(/\s+/).includes("nav")) nav = path;
    if (a["media-type"] === "application/x-dtbncx+xml") ncx = path;
  }
  const encrypted = new Set(
    files["META-INF/encryption.xml"]
      ? nodes(read("META-INF/encryption.xml"), "CipherReference").map((n) =>
          decodeURIComponent(n.attribs.URI || ""),
        )
      : [],
  );
  const offsets = new Map<string, number>(),
    fallback: Chapter[] = [];
  let text = "";
  for (const { attribs: a } of nodes(pkg, "itemref")) {
    if (a.linear === "no") continue;
    const file = manifest.get(a.idref);
    if (!file || !files[file]) throw Error("EPUB 章节缺失");
    if (encrypted.has(file)) throw Error("不支持加密正文");
    if (offsets.has(file)) continue;
    const root = parseDocument(strFromU8(files[file]));
    const body = nodes(root, "body")[0] || root;
    offsets.set(file, text.length);
    const parts: string[] = [];
    let length = 0;
    function add(s: string) {
      parts.push(s);
      length += s.length;
    }
    function visit(n: AnyNode) {
      if (n.type === "text") {
        add(clean(n.data).replace(/\s+/g, " "));
        return;
      }
      if (!dom.hasChildren(n)) return;
      const el = n as Element,
        tag = el.name;
      if (["script", "style", "head", "noscript", "svg", "rt"].includes(tag))
        return;
      const id = el.attribs?.id || el.attribs?.name;
      if (id) offsets.set(file + "#" + id, text.length + length);
      if (/^h[1-6]$/.test(tag)) {
        const label = dom.textContent(n).trim();
        if (label) fallback.push({ label, at: text.length + length });
      }
      for (const child of n.children) visit(child);
      if (/^(p|div|li|br|h[1-6]|section|tr|blockquote)$/.test(tag)) add("\n");
    }
    visit(body);
    text += parts.join("") + "\n";
    if (text.length > 32000000) throw Error("正文过长");
  }
  let chapters: Chapter[] = [];
  function entry(base: string, href: string, label: string) {
    if (!href || !label.trim()) return;
    const at = offsets.get(ref(base, href));
    if (at !== undefined) chapters.push({ label: label.trim(), at });
  }
  if (nav && files[nav]) {
    const menus = nodes(read(nav), "nav");
    const toc =
      menus.find(
        (n) => n.attribs["epub:type"] === "toc" || n.attribs.role === "doc-toc",
      ) || menus[0];
    if (toc)
      for (const a of nodes(toc, "a"))
        entry(nav, a.attribs.href, dom.textContent(a));
  }
  if (!chapters.length && ncx && files[ncx]) {
    for (const point of nodes(read(ncx), "navPoint")) {
      const link = nodes(point, "content")[0],
        title = nodes(point, "navLabel")[0];
      if (link && title) entry(ncx, link.attribs.src, dom.textContent(title));
    }
  }
  if (!chapters.length) chapters = fallback;
  return {
    text,
    chapters: chapters.sort((a, b) => a.at - b.at),
    encoding: "epub",
  };
}
export function parse(bytes: Buffer, isEpub: boolean, encoding = "auto") {
  const book = isEpub ? epub(bytes) : txt(bytes, encoding);
  if (!book.text.trim()) throw Error("未找到可读正文");
  return book;
}
