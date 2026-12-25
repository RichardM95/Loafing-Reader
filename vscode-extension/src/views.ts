import * as v from "vscode";
export const modes = {
  status: "状态栏",
  fixed: "固定可视行",
  cursor: "跟随光标",
  multi: "多行注释",
};
export type Mode = keyof typeof modes;
export function settings() {
  const c = v.workspace.getConfiguration("loafing");
  const mode = c.get<Mode>("mode", "status");
  return {
    mode: Object.hasOwn(modes, mode) ? mode : ("status" as Mode),
    length: c.get<number>("length", 24),
    lines: mode === "multi" ? c.get<number>("lines", 3) : 1,
    row: c.get<number>("row", 3),
    seconds: c.get<number>("seconds", 8),
  };
}
export function targets(
  ranges: readonly v.Range[],
  cursor: number,
  cfg: ReturnType<typeof settings>,
) {
  const rows: number[] = [];
  if (cfg.mode === "cursor")
    return ranges.some((r) => r.start.line <= cursor && cursor <= r.end.line)
      ? [cursor]
      : [];
  let skip = cfg.row - 1;
  for (const r of ranges) {
    for (
      let i = r.start.line;
      i <= r.end.line && rows.length < cfg.lines;
      i++
    ) {
      if (skip > 0) skip--;
      else rows.push(i);
    }
    if (rows.length === cfg.lines) return rows;
  }
  return [];
}
export class View {
  private bar = v.window.createStatusBarItem(v.StatusBarAlignment.Left, 100);
  private style = v.window.createTextEditorDecorationType({
    after: {
      color: new v.ThemeColor("editorCodeLens.foreground"),
      margin: "0 0 0 2em",
      fontStyle: "italic",
    },
  });
  private editor?: v.TextEditor;
  constructor() {
    this.bar.command = "loafing.next";
    this.bar.name = "Loafing Reader";
  }
  clear() {
    this.bar.hide();
    this.bar.text = "";
    if (this.editor && v.window.visibleTextEditors.includes(this.editor))
      this.editor.setDecorations(this.style, []);
    this.editor = undefined;
  }
  show(lines: string[], cfg: ReturnType<typeof settings>) {
    const e = v.window.activeTextEditor;
    if (cfg.mode === "status") {
      if (this.editor) this.clear();
      this.bar.text = lines.join(" ").replace(/\$\(/g, "＄(");
      this.bar.show();
      return true;
    }
    if (!e || this.editor !== e) this.clear();
    this.bar.hide();
    if (!e) return false;
    const rows = targets(e.visibleRanges, e.selection.active.line, cfg);
    if (!rows.length) {
      this.clear();
      return false;
    }
    this.editor = e;
    const lang = e.document.languageId;
    const wrap = (x: string) =>
      ["python", "shellscript", "yaml", "ruby", "powershell"].includes(lang)
        ? "# " + x
        : ["html", "xml", "markdown"].includes(lang)
          ? "<!-- " + x + " -->"
          : ["sql", "lua"].includes(lang)
            ? "-- " + x
            : "// " + x;
    e.setDecorations(
      this.style,
      lines.map((line, i) => {
        const end = e.document.lineAt(rows[i]).range.end;
        return {
          range: new v.Range(end, end),
          renderOptions: { after: { contentText: wrap(line) } },
        };
      }),
    );
    return true;
  }
  dispose() {
    this.clear();
    this.bar.dispose();
    this.style.dispose();
  }
}
