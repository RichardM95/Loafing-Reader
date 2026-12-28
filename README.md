<p align="center">
  <img src="desktop/assets/loafing-reader.png" width="112" alt="Xiami Reader 书本图标">
</p>

<h1 align="center">Xiami Reader · 虾米阅读器</h1>

<p align="center">一款支持 TXT 和 EPUB 的轻量阅读器</p>

<p align="center">
  <a href="https://github.com/RichardM95/Xiami-Reader/releases/download/v0.2.0/Loafing-Reader-win64.zip">下载 Windows 64 位版</a> ·
  <a href="https://github.com/RichardM95/Xiami-Reader/releases/download/v0.2.0/Loafing-Reader-win32.zip">下载 Windows 32 位版</a> ·
  <a href="https://github.com/RichardM95/Xiami-Reader/releases/download/vscode-v0.1.8/xiami-reader-0.1.8.vsix">下载 VS Code 插件</a> ·
  <a href="https://github.com/RichardM95/Xiami-Reader/releases">全部版本</a>
</p>

## Xiami Reader 能做什么？

Xiami Reader 可以直接打开本地的 **TXT 和 EPUB** 文件。每本书的阅读进度都会单独保存，换书后再打开，也能接着上次的位置读。

- **目录和搜索**　从目录跳到指定章节，或输入记得的一句话搜索原文。
- **翻页**　可以手动翻页，也可以开启自动翻页，自己设置翻页间隔。
- **老板键**　按一次隐藏正文并暂停自动翻页，再按一次回到刚才读到的地方。

## 选哪个版本？

| | Windows 桌面版 | VS Code 插件版（支持 TRAE CN） |
| --- | --- | --- |
| 使用场景 | 浏览网页或编辑文档时，让阅读窗保持在最上方 | 写代码时直接在编辑器里阅读，不用来回切换窗口 |
| 显示方式 | 可拖动的置顶悬浮窗，字体和透明度可调 | 状态栏阅读、代码注释阅读 |
| 开始阅读 | 解压后运行 `LoafingReader.exe` | 安装 VSIX，按 `Alt+Shift+B` 打开书架 |
| 老板键 | `Ctrl+Alt+M`，支持全局快捷键 | `Alt+Shift+H`，在 VS Code 或 TRAE CN 内使用 |
| 使用说明 | [Windows 桌面版指南](desktop/README.md) | [VS Code 插件版指南](vscode-extension/README.md) |

两个版本都能单独使用，**书架和阅读进度不互通**。在 macOS 上使用插件时，把快捷键里的 `Alt` 换成 `Option`。

### Windows 桌面版 · v0.2.0

从页面顶部下载适合自己系统的免安装包。解压后运行 `LoafingReader.exe`，在「阅读」页点击「打开小说」选书。

在「外观」里可以分别调整文字和背景的透明度。调好后点击「应用更改」保存。

[查看安装、快捷键、窗口找回与进度备份](desktop/README.md)

### VS Code 插件版

正文默认显示在状态栏，点击文字就能翻到下一页。也可以在代码行尾以注释的形式阅读，正文不会写入文件。注释可以固定在可视区域，也可以跟随光标。默认显示 1 行，最多可设为 20 行。

在编辑器里阅读时，正文会跟随你为注释设置的颜色、粗体、斜体和下划线。切换主题或修改设置后，样式会自动更新。

从 v0.1.8 起，VS Code 和 TRAE CN 默认在同一台电脑上同步书架、阅读进度和阅读设置。想保留各自的阅读习惯，可以[单独关闭设置同步](vscode-extension/README.md#自动同步)。

[下载 v0.1.8 安装包（VSIX）](https://github.com/RichardM95/Xiami-Reader/releases/download/vscode-v0.1.8/xiami-reader-0.1.8.vsix) · [查看发布说明](https://github.com/RichardM95/Xiami-Reader/releases/tag/vscode-v0.1.8)

VS Code 和 TRAE CN 共用同一个 `.vsix` 安装包。

- **VS Code**：打开「扩展」面板，点击右上角的「…」→「从 VSIX 安装…」。
- **TRAE CN**：点击左侧的「扩展」，在扩展市场左上角点击「…」→「从 VSIX 安装…」。

选中下载的 `.vsix` 文件，安装完成后按 `Alt+Shift+B` 打开书架。

从 v0.1.7 起，按 `F1` 搜索「Xiami Reader」可导出或导入书架和阅读进度。备份不含小说正文。新版插件标识符已更改，升级前请先查看[迁移说明](vscode-extension/README.md#备份书架和阅读进度)。

想调整阅读模式、显示行数或翻页间隔，按 `Ctrl+,` 打开设置。v0.1.5 搜索 `loafing`，从 v0.1.6 起搜索 `xiamiReader`，也可以直接打开「扩展 → 虾米阅读器」。

[查看插件安装、两种阅读模式与改键方法](vscode-extension/README.md)

## 许可与致谢

制作者：扯蛋虾米

- [项目许可](LICENSE) · [Slint 许可](desktop/licenses/Slint-License.md) · [EPUB 解析依赖](desktop/licenses/EPUB-Dependencies.txt)
- 桌面版参考 [Thief](https://github.com/cteamx/Thief/tree/4.0.0)，插件版参考 [Thief Book](https://github.com/cteamx/Thief-Book-VSCode)。
