const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });
export function align(text: string, index: number) {
  const i = Math.min(text.length - 1, Math.max(0, index));
  const start = Math.max(0, i - 128);
  return (
    start +
    (graphemes.segment(text.slice(start, i + 128)).containing(i - start)
      ?.index ?? 0)
  );
}
export function page(
  text: string,
  start: number,
  width: number,
  count: number,
) {
  const lines: string[] = [];
  let at = start;
  while (at < text.length && lines.length < count) {
    const blanks = /\s*/y;
    blanks.lastIndex = at;
    at += blanks.exec(text)![0].length;
    if (at >= text.length) break;
    const begin = at;
    let n = 0;
    for (const part of graphemes.segment(
      text.slice(at, at + width * 16 + 256),
    )) {
      if (part.segment === "\n" || n >= width) break;
      at += part.segment.length;
      n++;
    }
    lines.push(text.slice(begin, at).replace(/\s+/g, " "));
  }
  while (at < text.length && /\s/.test(text[at])) at++;
  return { lines, next: at };
}
export function previous(
  text: string,
  at: number,
  width: number,
  lines: number,
) {
  let i = at;
  for (let row = 0; row < lines && i > 0; row++) {
    while (i > 0 && /\s/.test(text[i - 1])) i--;
    const start = Math.max(
      0,
      i - width * 16 - 256,
      text.lastIndexOf("\n", i - 1) + 1,
    );
    const parts = Array.from(graphemes.segment(text.slice(start, i)));
    i = start + (parts.at(-width)?.index ?? 0);
  }
  return i;
}
export function search(text: string, q: string) {
  const matches: { label: string; description: string; at: number }[] = [];
  if (!q) return matches;
  for (
    let i = text.indexOf(q);
    i >= 0 && matches.length < 500;
    i = text.indexOf(q, i + q.length)
  ) {
    matches.push({
      at: i,
      label: text
        .slice(Math.max(0, i - 12), i + q.length + 18)
        .replace(/\s+/g, " "),
      description: ((100 * i) / text.length).toFixed(1) + "%",
    });
  }
  return matches;
}
