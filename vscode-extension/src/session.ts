import { Sync } from "./sync";
import * as v from "vscode";
import { basename, join } from "node:path";
import { homedir } from "node:os";
import { View, modes, settings, Mode } from "./views";
import { Library, Loaded, RecordItem } from "./storage";
import { page, previous, search, align } from "./reader";
import { mergeShelf, readShelf, writeShelf } from "./backup";

type Entry = { book: Loaded; record: RecordItem };
type Choice = v.QuickPickItem & { at?: number; uri?: string };
export class Reader {
  private view = new View();
  readonly sync: Sync;
  private library: Library;
  private current?: Entry;
  private hidden = false;
  private visible = false;
  private automatic = false;
  private timer?: NodeJS.Timeout;
  private epoch = 0;
  private dialog?: v.QuickInput;
  private back: number[] = [];
  private forward: number[] = [];
  private busy = false;
  private active = false;
  private lastShape = "";
  constructor(ctx: v.ExtensionContext) {
    this.sync = new Sync(ctx.globalState, (books) => {
      const c = this.current;
      if (!c) return;
      const remote = books.find((b) => b.uri === c.record.uri);
      if (
        !remote ||
        remote.stamp !== c.record.stamp ||
        remote.encoding !== c.record.encoding
      ) {
        this.close();
      } else if (remote.at !== c.record.at) {
        this.automatic = false;
        this.stopTimer();
        this.resetHistory();
        c.record.at = align(c.book.text, remote.at);
        this.draw();
      }
    });
    this.library = new Library(ctx.globalState, (a, b) => this.sync.edit(a, b));
    const cmds: Record<string, () => unknown> = {
      shelf: () => this.shelf(),
      exportShelf: () => this.exportShelf(),
      importShelf: () => this.importShelf(),
      chapter: () => this.chapter(),
      search: () => this.find(),
      jump: () => this.jump(),
      mode: () => this.mode(),
      encoding: () => this.encoding(),
      next: () => this.turn(true),
      prev: () => this.turn(false),
      auto: () => this.toggleAuto(),
      hide: () => this.toggleHidden(),
      close: () => this.close(),
    };
    for (const [name, run] of Object.entries(cmds)) {
      // Keep existing command IDs so user keybindings still work.
      const prefix =
        name === "exportShelf" || name === "importShelf"
          ? "xiamiReader."
          : "loafing.";
      ctx.subscriptions.push(
        v.commands.registerCommand(prefix + name, () => {
          if (["hide", "close"].includes(name)) return run();
          if (this.hidden || this.busy) return;
          if (["next", "prev", "auto"].includes(name)) return run();
          const id = ++this.epoch;
          this.busy = true;
          this.stopTimer();
          this.context();
          return Promise.resolve()
            .then(() => {
              if (id === this.epoch) return run();
            })
            .catch((e) => {
              if (id === this.epoch)
                void v.window.showErrorMessage("Xiami Reader · " + e.message);
            })
            .finally(() => {
              if (id === this.epoch) {
                this.busy = false;
                this.draw();
              }
            });
        }),
      );
    }
    const refresh = () => {
      if (this.current && settings().mode !== "status") this.draw();
    };
    const restyle = () => {
      this.view.invalidateStyle();
      refresh();
    };
    ctx.subscriptions.push(
      v.window.onDidChangeActiveTextEditor(restyle),
      v.window.onDidChangeActiveColorTheme(restyle),
      v.workspace.onDidOpenTextDocument((document) => {
        if (document === v.window.activeTextEditor?.document) restyle();
      }),
      v.window.onDidChangeTextEditorVisibleRanges((e) => {
        if (e.textEditor === v.window.activeTextEditor) refresh();
      }),
      v.window.onDidChangeTextEditorSelection((e) => {
        if (
          e.textEditor === v.window.activeTextEditor &&
          settings().position === "cursor"
        )
          refresh();
      }),
      v.workspace.onDidChangeTextDocument((e) => {
        if (e.document === v.window.activeTextEditor?.document) refresh();
      }),
      v.workspace.onDidChangeConfiguration((e) => {
        const changed = [
          "editor.tokenColorCustomizations",
          "editor.semanticTokenColorCustomizations",
          "editor.semanticHighlighting.enabled",
          "workbench.colorTheme",
        ].some((key) => e.affectsConfiguration(key));
        if (changed) this.view.invalidateStyle();
        if (e.affectsConfiguration("xiamiReader")) {
          this.stopTimer();
          this.draw();
        } else if (changed) refresh();
      }),
    );
  }
  private context() {
    const active = !!this.current || this.busy || this.hidden;
    if (this.active !== active) {
      this.active = active;
      void v.commands.executeCommand("setContext", "loafing.active", active);
    }
  }
  private setVisible(value: boolean) {
    if (this.visible !== value) {
      this.visible = value;
      void v.commands.executeCommand("setContext", "loafing.visible", value);
    }
  }
  private stopTimer() {
    clearTimeout(this.timer);
    this.timer = undefined;
  }
  private draw() {
    this.context();
    const c = this.current;
    if (!c || this.hidden) {
      this.view.clear();
      this.stopTimer();
      this.setVisible(false);
      return;
    }
    const cfg = settings(),
      shape = cfg.length + ":" + cfg.lines;
    if (shape !== this.lastShape) {
      this.resetHistory();
      this.lastShape = shape;
    }
    const part = page(c.book.text, c.record.at, cfg.length, cfg.lines);
    const shown = this.view.show(part.lines, cfg);
    this.setVisible(shown);
    if (!shown || part.next >= c.book.text.length) {
      this.automatic = false;
      this.stopTimer();
    }
    if (shown && this.automatic && !this.busy && !this.timer) {
      this.timer = setTimeout(() => {
        this.timer = undefined;
        if (this.automatic && this.visible && !this.busy) this.turn(true);
      }, cfg.seconds * 1000);
    }
  }
  private cancel() {
    ++this.epoch;
    this.stopTimer();
    this.automatic = false;
    this.busy = false;
    this.dialog?.hide();
    this.library.cancel();
  }
  private toggleHidden() {
    if (!this.active) return;
    this.hidden = !!this.current && !this.hidden;
    this.cancel();
    this.draw();
  }
  private close() {
    this.cancel();
    this.hidden = false;
    this.current = undefined;
    this.resetHistory();
    this.draw();
  }
  dispose() {
    this.close();
    this.sync.dispose();
    this.view.dispose();
  }
  private toggleAuto() {
    if (!this.visible) return;
    this.automatic = !this.automatic;
    this.stopTimer();
    this.draw();
  }
  private resetHistory() {
    this.back = [];
    this.forward = [];
  }
  private move(at: number, reset = true) {
    const c = this.current;
    if (!c || this.hidden) return;
    this.stopTimer();
    if (reset) this.resetHistory();
    c.record.at = align(c.book.text, at);
    if (
      /\s/.test(c.book.text[c.record.at]) &&
      !c.book.text.slice(c.record.at).trimStart().length
    )
      c.record.at = align(c.book.text, c.book.text.trimEnd().length - 1);
    void this.library.save(c.record).then(undefined, () => {
      if (!this.hidden) void v.window.showWarningMessage("阅读进度未能保存");
    });
    this.draw();
  }
  private turn(next: boolean) {
    const c = this.current;
    if (!c || !this.visible || this.hidden) return;
    const cfg = settings(),
      text = c.book.text,
      at = c.record.at;
    const target = next
      ? (this.forward.pop() ?? page(text, at, cfg.length, cfg.lines).next)
      : (this.back.pop() ?? previous(text, at, cfg.length, cfg.lines));
    if (target === at || target >= text.length) return;
    const history = next ? this.back : this.forward;
    history.push(at);
    if (history.length > 5000) history.shift();
    this.move(target, false);
  }
  private show<T>(
    input: v.QuickInput,
    accept: (done: (value: T) => void) => v.Disposable,
  ): Promise<T | undefined> {
    const id = this.epoch;
    return new Promise((resolve) => {
      this.dialog = input;
      let value: T | undefined;
      const listener = accept((result) => {
        value = result;
        input.hide();
      });
      const hide = input.onDidHide(() => {
        if (this.dialog === input) this.dialog = undefined;
        listener.dispose();
        hide.dispose();
        input.dispose();
        resolve(id === this.epoch ? value : undefined);
      });
      input.show();
    });
  }
  private pick<T extends Choice>(
    title: string,
    items: readonly T[],
    selected?: T,
  ) {
    const q = v.window.createQuickPick<T>();
    q.title = title;
    q.items = items;
    q.matchOnDescription = true;
    if (selected) q.activeItems = [selected];
    return this.show<T>(q, (done) =>
      q.onDidAccept(() => {
        const item = q.selectedItems[0] || q.activeItems[0];
        if (item) done(item);
      }),
    );
  }
  private ask(title: string, validate?: (s: string) => boolean) {
    const q = v.window.createInputBox();
    q.title = title;
    return this.show<string>(q, (done) =>
      q.onDidAccept(() => {
        const value = q.value.trim();
        if (!value || (validate && !validate(value))) {
          q.validationMessage = "请输入有效内容";
          return;
        }
        done(value);
      }),
    );
  }
  private async exportShelf() {
    const id = this.epoch;
    const file = await v.window.showSaveDialog({
      title: "导出书架和阅读进度",
      defaultUri: v.Uri.file(join(homedir(), "xiami-reader-shelf.json")),
      filters: { 书架备份: ["json"] },
    });
    if (!file || id !== this.epoch) return;
    if (file.scheme !== "file") throw Error("请选择本地文件。");
    const books = this.library.list();
    await writeShelf(file.fsPath, books);
    if (id === this.epoch)
      void v.window.showInformationMessage(
        `已导出 ${books.length} 条阅读记录，不含书籍正文。`,
      );
  }
  private async importShelf() {
    const id = this.epoch;
    const file = (
      await v.window.showOpenDialog({
        title: "导入书架和阅读进度",
        canSelectMany: false,
        filters: { 书架备份: ["json"] },
      })
    )?.[0];
    if (!file || id !== this.epoch) return;
    if (file.scheme !== "file") throw Error("请选择本地文件。");
    const books = await readShelf(file.fsPath);
    if (id !== this.epoch) return;
    if (!books.length) {
      void v.window.showInformationMessage("备份中没有阅读记录。");
      return;
    }
    const local = this.library.list();
    const paths = new Set(books.map((b) => b.uri));
    const conflicts = local.filter((b) => paths.has(b.uri)).length;
    const answer = await v.window.showInformationMessage(
      `备份有 ${books.length} 本书，其中 ${conflicts} 本与本机路径相同。其他书籍会保留。`,
      { modal: true },
      ...(conflicts ? ["保留本机进度", "使用备份进度"] : ["导入"]),
    );
    if (!answer || id !== this.epoch) return;
    if (JSON.stringify(local) !== JSON.stringify(this.library.list()))
      throw Error("书架已变化，请重新导入。");
    const preferBackup = answer === "使用备份进度";
    await this.library.replace(mergeShelf(local, books, preferBackup));
    if (preferBackup && this.current && paths.has(this.current.record.uri)) {
      this.current = undefined;
      this.automatic = false;
      this.resetHistory();
    }
    if (id === this.epoch)
      void v.window.showInformationMessage(
        "书架已合并，打开书架即可继续阅读。",
      );
  }
  private async shelf() {
    const id = this.epoch;
    const items: Choice[] = this.library.list().map((r) => {
      const path = v.Uri.parse(r.uri).fsPath;
      return {
        label: basename(path),
        description: path,
        uri: r.uri,
        buttons: [
          {
            iconPath: new v.ThemeIcon("trash"),
            tooltip: "仅移出书架，保留原文件",
          },
        ],
      };
    });
    const q = v.window.createQuickPick<Choice>();
    q.title = "书架 · 输入书名筛选";
    q.items = [{ label: "$(add) 打开本地 TXT / EPUB" }, ...items];
    q.matchOnDescription = true;
    q.onDidTriggerItemButton(({ item }) => {
      if (!item.uri || id !== this.epoch) return;
      if (this.current?.record.uri === item.uri) {
        this.current = undefined;
        this.automatic = false;
        this.draw();
      }
      void this.library.remove(item.uri).catch(() => {
        if (!this.hidden) void v.window.showWarningMessage("书架更改未能保存");
      });
      q.items = q.items.filter((i) => i !== item);
    });
    const item = await this.show<Choice>(q, (done) =>
      q.onDidAccept(() => {
        const selected = q.selectedItems[0] || q.activeItems[0];
        if (selected) done(selected);
      }),
    );
    if (!item || id !== this.epoch) return;
    const uri = item.uri
      ? v.Uri.parse(item.uri)
      : (
          await v.window.showOpenDialog({
            canSelectMany: false,
            filters: { 电子书: ["txt", "epub"] },
            defaultUri: v.Uri.file(require("node:os").homedir()),
          })
        )?.[0];
    if (uri && id === this.epoch) await this.open(uri);
  }
  private async open(uri: v.Uri, override?: string) {
    if (uri.scheme !== "file") throw Error("请选择本地文件");
    const id = this.epoch;
    let old = this.library.list().find((item) => item.uri === uri.toString());
    const encoding = override ?? old?.encoding ?? "auto";
    const book = await this.library.load(uri, encoding);
    if (id !== this.epoch) return;
    if (!override) {
      const latest = this.library
        .list()
        .find((item) => item.uri === uri.toString());
      if (old && !latest) return;
      if (latest && latest.encoding !== encoding) return;
      old = latest;
    }
    let at = old?.at ?? 0;
    if (old && old.stamp !== book.stamp) {
      const answer = await this.pick("文件已变化，选择起点", [
        { label: "从头阅读", at: 0 },
        { label: "尝试原位置", at },
      ]);
      if (!answer || id !== this.epoch) return;
      at = answer.at;
    }
    this.current = {
      book,
      record: { uri: uri.toString(), at, encoding, stamp: book.stamp },
    };
    this.automatic = false;
    this.move(at);
    if (book.text.includes("\uFFFD") && book.encoding !== "epub")
      void v.window.showWarningMessage(
        "文本可能含有乱码，可使用「重新选择 TXT 编码」",
      );
  }
  private async encoding() {
    const c = this.current;
    if (!c || c.book.encoding === "epub") return;
    const item = await this.pick(
      "TXT 编码 · 当前 " + c.book.encoding,
      ["auto", "utf8", "utf16le", "utf16be", "gbk", "gb18030", "big5"].map(
        (label) => ({ label }),
      ),
    );
    if (item) await this.open(v.Uri.parse(c.record.uri), item.label);
  }
  private async mode() {
    const options = (Object.keys(modes) as Mode[]).map((mode) => ({
      mode,
      label: modes[mode],
    }));
    const item = await this.pick(
      "阅读模式",
      options,
      options.find((o) => o.mode === settings().mode),
    );
    if (item)
      await v.workspace
        .getConfiguration("xiamiReader")
        .update("mode", item.mode, v.ConfigurationTarget.Global);
  }
  private async chapter() {
    const c = this.current;
    if (!c) return;
    const list = c.book.chapters;
    if (!list.length) {
      void v.window.showInformationMessage(
        "未识别到章节，可使用全文搜索或百分比跳转",
      );
      return;
    }
    const selected = await this.pick(
      "章节目录",
      list,
      list.findLast((ch) => ch.at <= c.record.at),
    );
    if (selected) this.move(selected.at);
  }
  private async find() {
    const c = this.current;
    if (!c) return;
    const q = await this.ask("全文搜索 · 输入关键词");
    if (!q || this.hidden) return;
    const matches = search(c.book.text, q);
    if (!matches.length) {
      void v.window.showInformationMessage("未找到匹配内容");
      return;
    }
    const item = await this.pick("搜索结果 · 最多显示前 500 项", matches);
    if (item) this.move(item.at);
  }
  private async jump() {
    const c = this.current;
    if (!c) return;
    const value = await this.ask(
      "跳转到百分比（0–100）",
      (s) => /^\d+(\.\d+)?$/.test(s) && Number(s) <= 100,
    );
    if (value)
      this.move(Math.floor(((c.book.text.length - 1) * Number(value)) / 100));
  }
}
