import * as v from "vscode";
import { resolveStyle } from "./style";
export const modes = {
  status: "状态栏阅读",
  comment: "代码注释阅读",
};
export type Mode = keyof typeof modes;
export function settings() {
  const c = v.workspace.getConfiguration("xiamiReader");
  const mode: Mode = c.get("mode") === "comment" ? "comment" : "status";
  const position = c.get("position") === "cursor" ? "cursor" : "fixed";
  const lines = c.get<number>("lines", 1);
  return {
    mode,
    position,
    length: c.get<number>("length", 24),
    lines: mode === "comment" && Number.isInteger(lines)
      ? Math.max(1, Math.min(20, lines)) : 1,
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
  const follow = cfg.position === "cursor";
  let skip = follow ? 0 : cfg.row - 1;
  for (const r of ranges) {
    if (follow && !rows.length &&
        (cursor < r.start.line || cursor > r.end.line)) continue;
    for (
      let i = follow && !rows.length ? cursor : r.start.line;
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
    this.bar.name = "Xiami Reader";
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
