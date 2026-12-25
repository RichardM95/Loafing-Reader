import { parentPort, workerData } from "node:worker_threads";
import { open } from "node:fs/promises";
import { parse } from "./books";
async function read() {
  const { path, encoding } = workerData;
  const file = await open(path, "r");
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > 64 * 1024 * 1024)
      throw Error("仅支持不超过 64 MB 的本地文件");
    const book = parse(await file.readFile(), /\.epub$/i.test(path), encoding);
    parentPort!.postMessage({ ...book, stamp: stat.size + ":" + stat.mtimeMs });
  } finally {
    await file.close();
  }
}
read().catch((e) => parentPort!.postMessage({ error: e.message }));
