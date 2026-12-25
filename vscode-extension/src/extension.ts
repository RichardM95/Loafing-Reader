import * as v from "vscode";
import { Reader } from "./session";
import { View, settings } from "./views";
export function activate(context: v.ExtensionContext) {
  const reader = new Reader(context);
  context.subscriptions.push(reader);
  return { View, settings };
}
