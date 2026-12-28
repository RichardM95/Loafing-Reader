type Config = Record<string, unknown>;
function object(value: unknown): Config {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Config)
    : {};
}

// Theme overrides can list multiple bracketed theme names or edge wildcards.
function layers(value: unknown, theme: string) {
  const root = object(value);
  const result = [root];
  if (!theme) return result;
  for (const [key, block] of Object.entries(root)) {
    if (!/^(\[[^\]]+\])+$/.test(key)) continue;
    for (const [, name] of key.matchAll(/\[([^\]]+)\]/g)) {
      const part = name.replace(/^\*|\*$/g, "");
      if (name.startsWith("*")
        ? name.endsWith("*") ? theme.includes(part) : theme.endsWith(part)
        : name.endsWith("*") ? theme.startsWith(part) : theme === name) {
        result.push(object(block));
        break;
      }
    }
  }
  return result;
}

const aliases: Record<string, string[]> = {
  typescript: ["ts"], typescriptreact: ["tsx"],
  javascript: ["js"], javascriptreact: ["jsx", "js"],
  python: ["py"], shellscript: ["shell", "sh"],
  ruby: ["rb"], csharp: ["cs"], rust: ["rs"],
  cpp: ["c++"], markdown: ["md"], powershell: ["ps1"],
};

function commentScope(language: string) {
  const names = new Set([language, ...(Object.hasOwn(aliases, language) ? aliases[language] : [])]);
  const prefix = ["python", "shellscript", "yaml", "ruby", "powershell"].includes(language)
    ? "number-sign" : ["sql", "lua"].includes(language) ? "double-dash" : "double-slash";
  const block = ["html", "xml", "markdown"].includes(language);
  return (selector: string) => {
    const parts = selector.trim().split(/\s+/);
    if (parts.length > 2) return -1;
    const scope = parts.pop()!.split(".");
    if (scope.shift() !== "comment") return -1;
    let score = 0;
    if (parts.length) {
      const [root, ...rest] = parts[0].split(".");
      if (root !== "source" || !names.has(rest.join("."))) return -1;
      score++;
    }
    // Match the virtual prefix used by View. Never guess documentation scopes.
    if (scope[0] === (block ? "block" : "line")) {
      scope.shift();
      score += 2;
      if (!block && scope.at(0) === prefix) {
        scope.shift();
        score += 2;
      }
    }
    if (!scope.length) return score;
    return names.has(scope.join(".")) ? score + 2 : -1;
  };
}

type Style = {
  color?: string;
  fontStyle: "italic" | "normal";
  fontWeight?: "bold" | "normal";
  textDecoration?: string;
};

export function resolveStyle(language: string, theme: string, tokens: unknown,
  semantic: unknown, highlighting?: unknown): Style {
  const style: Style = { fontStyle: "italic" };
  let underline = false, strike = false;
  function apply(value: unknown, isSemantic = false) {
    const rule = object(value);
    const color = typeof value === "string" ? value : rule.foreground;
    if (typeof color === "string" && /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(color))
      style.color = color;
    const font = rule.fontStyle;
    const flags = typeof font === "string" ? font.trim().split(/\s+/).filter(Boolean) : undefined;
    const valid = flags?.every(x => ["italic", "bold", "underline", "strikethrough"].includes(x));
    function flag(key: string) {
      const field = rule[key];
      if (isSemantic && typeof field === "boolean") return field;
      return valid ? flags?.includes(key) : undefined;
    }
    const italic = flag("italic"), bold = flag("bold");
    if (italic !== undefined) style.fontStyle = italic ? "italic" : "normal";
    if (bold !== undefined) style.fontWeight = bold ? "bold" : "normal";
    underline = flag("underline") ?? underline;
    strike = flag("strikethrough") ?? strike;
    if (flag("underline") !== undefined || flag("strikethrough") !== undefined)
      style.textDecoration = [underline && "underline", strike && "line-through"].filter(Boolean).join(" ") || "none";
  }

  const score = commentScope(language);
  for (const layer of layers(tokens, theme)) {
    apply(layer.comments);
    if (!Array.isArray(layer.textMateRules)) continue;
    const matches = [];
    for (const item of layer.textMateRules) {
      const { scope, settings } = object(item);
      let rank = -1;
      for (const entry of Array.isArray(scope) ? scope : [scope]) {
        if (typeof entry === "string")
          for (const part of entry.split(",")) rank = Math.max(rank, score(part));
      }
      if (rank >= 0) matches.push({ rank, settings });
    }
    for (const match of matches.sort((a, b) => a.rank - b.rank)) apply(match.settings);
  }
  const rules = layers(semantic, theme);
  let enabled = true;
  for (const layer of rules)
    if (typeof layer.enabled === "boolean") enabled = layer.enabled;
  if (typeof highlighting === "boolean" ? highlighting : enabled) {
    for (const layer of rules) {
      const map = object(layer.rules);
      apply(map.comment, true);
      apply(map["comment:" + language], true);
    }
  }
  return style;
}
