const fs = require("node:fs"),
  path = require("node:path");
const inputs = Object.keys(
  JSON.parse(fs.readFileSync("dist/meta.json", "utf8")).inputs,
);
const modules = new Set();
for (const input of inputs) {
  if (!input.startsWith("node_modules/")) continue;
  const parts = input.split("/");
  const i = parts.lastIndexOf("node_modules") + 1;
  modules.add(parts.slice(0, i + (parts[i].startsWith("@") ? 2 : 1)).join("/"));
}
const notices = [...modules].sort().map((dir) => {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(dir, "package.json"), "utf8"),
  );
  const license = fs
    .readdirSync(dir)
    .find((file) => /^(license|licence|copying)(\..*)?$/i.test(file));
  if (!license) throw Error("Missing notice: " + dir);
  return [
    pkg.name + " " + pkg.version + " (" + pkg.license + ")",
    fs.readFileSync(path.join(dir, license), "utf8"),
  ].join("\n");
});
fs.writeFileSync("THIRD_PARTY.txt", notices.join("\n\n"));
