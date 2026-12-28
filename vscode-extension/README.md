# Xiami Reader · 虾米阅读器 · VS Code 插件版

[下载 v0.1.7（VSIX）](https://github.com/RichardM95/Xiami-Reader/releases/download/vscode-v0.1.7/xiami-reader-0.1.7.vsix) · [发布说明](https://github.com/RichardM95/Xiami-Reader/releases/tag/vscode-v0.1.7) · [更新记录](https://github.com/RichardM95/Xiami-Reader/blob/main/vscode-extension/CHANGELOG.md) · [项目主页](https://github.com/RichardM95/Xiami-Reader) · [Windows 桌面版](https://github.com/RichardM95/Xiami-Reader/tree/main/desktop)

在 VS Code 或 TRAE CN 里阅读本地 TXT 和 EPUB。插件可以单独使用，书架和阅读进度与桌面版分开保存。

## 安装与使用

1. 两款编辑器共用同一个安装包。按以下步骤选中从上方下载的 `.vsix` 文件。
   - **VS Code 桌面版（1.95 或更高版本）**：打开「扩展」面板，点击右上角的「…」→「从 VSIX 安装…」。
   - **TRAE CN**：点击左侧的「扩展」，在扩展市场左上角点击「…」→「从 VSIX 安装…」。
2. 按 `Alt+Shift+B` 打开书架，选择「打开本地 TXT / EPUB」，然后选书。macOS 上用 `Option` 代替 `Alt`。
3. 正文默认显示在底部状态栏。**点击正文就能翻到下一页。**

下次在书架里输入书名或路径的一部分，选中书籍按 `Enter` 即可续读。按 `Esc` 取消选择。

## 备份书架和阅读进度

按 `F1`，搜索「Xiami Reader」，选择「导出书架和阅读进度」，保存为 JSON 文件。恢复时选择「导入书架和阅读进度」，打开备份文件并确认。

导入会合并书架。本机独有的书会保留，路径相同的书可以选择保留本机进度或使用备份进度。若替换了正在读的书的进度，请从书架重新打开。

备份包含本地书籍路径、阅读位置、编码和文件标记，不包含正文或编辑器设置。换电脑时请另行复制原书，保持路径一致。VS Code 和 TRAE CN 各自保存进度，建议分开备份。

**从 v0.1.6 升级**时请注意，v0.1.7 的插件标识符改为 `xiami-reader.xiami-reader`。旧版没有导出命令，新版无法直接读取旧书架。建议先在旧版记下书籍路径和当前段落，再禁用旧版。安装新版后重新打开原书，用「全文搜索」找到该段落，核对进度后再卸载旧版。两版共用快捷键，请勿同时启用。

## 快捷键

| 操作 | Windows / Linux | macOS |
| --- | --- | --- |
| 书架与导入 | `Alt+Shift+B` | `Option+Shift+B` |
| 上一页 | `Alt+Shift+J` | `Option+Shift+J` |
| 下一页 | `Alt+Shift+K` | `Option+Shift+K` |
| 完全隐藏 / 恢复（老板键） | `Alt+Shift+H` | `Option+Shift+H` |

老板键会隐藏正文、关闭插件的列表和输入框，并暂停自动翻页。再按一次回到原来的位置。要结束阅读，按 `F1`，执行「Xiami Reader: 关闭阅读」。

要改键，依次按 `Ctrl+K`、`Ctrl+S`（macOS 为 `⌘K`、`⌘S`），在[键盘快捷方式](https://code.visualstudio.com/docs/configure/keybindings)里搜索 `loafing.`。双击命令，按下新组合键，按 `Enter` 保存。

## 切换阅读模式

按 `F1`，执行「Xiami Reader: 切换阅读模式」。切换后从原来的位置继续读。

| 模式 | 显示位置 |
| --- | --- |
| 状态栏阅读 | 窗口底部，无需打开代码文件 |
| 代码注释阅读 | 在代码行尾显示正文，可固定在可视区域，也可跟随光标 |

使用代码注释阅读时，先打开文本或代码文件。正文看起来像注释，不会写入文件，也不会随代码一起复制。

在[阅读设置](#阅读设置)里，选择「固定可视行」会从第 3 个可见行开始显示，起始行可以调整。选择「跟随光标」时，正文从光标所在行开始。两种方式默认都显示 1 行，想一次多读几行，调大显示行数即可。

## 目录、搜索和翻页

按 `F1`，输入 `Xiami Reader`，就能找到以下命令。

| 命令 | 用法 |
| --- | --- |
| 章节目录 | 输入章节名筛选，选中后按 `Enter` 跳转。 |
| 全文搜索 | 输入连续的几个字，按 `Enter`，再从结果中选择段落。最多显示前 500 项。 |
| 跳转到百分比 | 输入 0 到 100 之间的数字。例如输入 `37.5` 就能跳到全书的 37.5%。 |
| 自动翻页 / 暂停 | 默认每 8 秒翻一页。再次执行可暂停，到书尾自动停止。 |

## 阅读设置

在 VS Code 或 TRAE CN 中，按 `Ctrl+,`（macOS 为 `⌘,`）打开[用户设置](https://code.visualstudio.com/docs/configure/settings)。

- **v0.1.6 起**，打开「扩展 → 虾米阅读器」，或搜索 `xiamiReader`。
- **v0.1.5**，搜索 `loafing`。下表中的设置名使用 `loafing.` 前缀，例如 `loafing.lines`。

| 设置 | 默认值 | 可调整范围 |
| --- | --- | --- |
| 阅读模式 `xiamiReader.mode` | 状态栏 | 状态栏阅读、代码注释阅读 |
| 注释位置 `xiamiReader.position` | 固定可视行 | 固定可视行、跟随光标 |
| 每行最多字数 `xiamiReader.length` | 24 字 | 4–120 字，遇到原文换行会提前结束 |
| 起始行 `xiamiReader.row` | 第 3 行 | 1–100，仅用于固定可视行 |
| 显示行数 `xiamiReader.lines` | 1 行 | 1–20 行，仅用于代码注释阅读 |
| 自动翻页间隔 `xiamiReader.seconds` | 8 秒 | 1–600 秒 |

**从 v0.1.5 升级**时，如果想沿用原来的设置，请在 `settings.json` 中把上表对应的旧键名改为新键名，保留原值。例如，把 `"loafing.lines": 5` 改为 `"xiamiReader.lines": 5`。不用修改 `keybindings.json`，书架和阅读进度也会保留。

### 阅读文字的颜色和字形

代码注释阅读会沿用编辑器字体，并跟随你设置的注释样式。没有自定义时，正文仍使用 CodeLens 的颜色和斜体。状态栏样式不变。

例如，深色主题下想用浅灰色正体，可以在已有的 `editor.tokenColorCustomizations` 中合并下面的规则。这个设置也会改变真实注释的外观。浅色主题建议选深一些的颜色。

```json
{
  "editor.tokenColorCustomizations": {
    "textMateRules": [
      {
        "scope": "comment",
        "settings": { "foreground": "#D8DEE9", "fontStyle": "" }
      }
    ]
  }
}
```

只想改颜色可以用 `comments`。启用语义高亮时，匹配的语义注释规则会优先覆盖相应属性。切换主题或语言后自动更新。插件只能读取显式配置，无法完整还原主题内置样式或复杂的语法规则。

## 常见问题

### 打开书后看不到正文怎么办？

如果按过老板键，再按一次恢复。使用状态栏模式时，确认编辑器的状态栏已打开。

代码注释阅读需要足够的可见行。例如，从第 3 行开始显示 3 行正文，需要能看到第 5 行。行数不足时，插件会隐藏正文并暂停翻页。滚动到行数足够的位置后，正文会重新出现，自动翻页需手动开启。

如果行尾文字显示不全，试着调小每行字数，或切回状态栏。

### 快捷键没反应怎么办？

先点击编辑区。翻页键只在正文可见时生效，正在搜索或选书时可按 `Esc` 返回。如果组合键和输入法冲突，可以改键，或按 `F1` 直接执行命令。

### TXT 乱码或 EPUB 打不开怎么办？

按 `F1` 执行「重新选择 TXT 编码」。简体中文可尝试 GBK 或 GB18030，繁体中文可尝试 Big5。也可以手动选择 UTF-8、UTF-16LE 或 UTF-16BE。切换编码不会修改原文件。

单个文件最大为 64 MiB。EPUB 仅读取文字，纯图片书、加密书籍和解压后过大的文件可能无法打开。

### 从书架移除书籍会删除文件吗？

不会。点击垃圾桶只会移除书架记录和这本书的阅读进度。切换项目不影响续读，但多个窗口同时读同一本书时，进度不会实时合并。
