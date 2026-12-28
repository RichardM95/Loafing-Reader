import * as v from "vscode";
import { Reader } from "./session";
import { View, settings } from "./views";
export async function activate(context: v.ExtensionContext) {
  const reader = new Reader(context);
  context.subscriptions.push(reader);
  await reader.sync.request();
  return { View, settings };
}
