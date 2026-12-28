import * as v from "vscode";
import { Worker } from "node:worker_threads";
import { join } from "node:path";
import type { Book } from "./books";
export type RecordItem = {
  uri: string;
  at: number;
  encoding: string;
  stamp: string;
};
export type Loaded = Book & { stamp: string };
export class Library {
  constructor(
    private state: v.Memento,
    private edit: (
      before: RecordItem[],
      after: RecordItem[],
    ) => Promise<void> | undefined,
  ) {}
  list() {
    return this.state.get<RecordItem[]>("shelf", []);
  }
  replace(books: RecordItem[]) {
    const old = this.list();
    const saved = this.state.update("shelf", books);
    return Promise.all([saved, this.edit(old, books)]);
  }
  save(item: RecordItem) {
    return this.replace([
      { ...item },
      ...this.list().filter((r) => r.uri !== item.uri),
    ]);
  }
  remove(uri: string) {
    return this.replace(this.list().filter((r) => r.uri !== uri));
  }
  private worker?: Worker;
  cancel() {
    void this.worker?.terminate();
    this.worker = undefined;
  }
  load(uri: v.Uri, encoding: string) {
    this.cancel();
    const worker = new Worker(join(__dirname, "worker.js"), {
      workerData: { path: uri.fsPath, encoding },
      resourceLimits: { maxOldGenerationSizeMb: 384 },
    });
    this.worker = worker;
    return new Promise<Loaded>((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(Error("解析超时"));
        void worker.terminate();
      }, 30000);
      worker.once("message", (data) =>
        data.error ? reject(Error(data.error)) : resolve(data),
      );
      worker.once("error", reject);
      worker.once("exit", () => {
        clearTimeout(timer);
        if (this.worker === worker) this.worker = undefined;
        reject(Error("解析已停止"));
      });
    });
  }
}
