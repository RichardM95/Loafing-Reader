import * as v from "vscode";
import { resolveStyle } from "./style";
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
  private readonly style = v.window.createTextEditorDecorationType({});
  private cached?: {
    document: v.TextDocument;
    language: string;
    after: v.ThemableDecorationAttachmentRenderOptions;
  };
  invalidateStyle() {
    this.cached = undefined;
  }
  private attachment(document: v.TextDocument) {
    const language = document.languageId;
    if (this.cached?.document === document && this.cached.language === language)
      return this.cached.after;
    const editor = v.workspace.getConfiguration("editor", document);
    const style = resolveStyle(
      language,
      v.workspace.getConfiguration("workbench", document).get("colorTheme", ""),
      editor.get("tokenColorCustomizations"),
      editor.get("semanticTokenColorCustomizations"),
      editor.get("semanticHighlighting.enabled"),
    );
    const after = {
      ...style,
      color: style.color ?? new v.ThemeColor("editorCodeLens.foreground"),
      margin: "0 0 0 2em",
    };
    this.cached = { document, language, after };
    return after;
  }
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
    this.invalidateStyle();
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
    const after = this.attachment(e.document);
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
          renderOptions: { after: { ...after, contentText: wrap(line) } },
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
