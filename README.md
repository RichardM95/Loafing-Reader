<p align="center">
  <img src="desktop/assets/loafing-reader.png" width="112" alt="Loafing Reader 书本图标">
</p>

<h1 align="center">Loafing Reader · 摸鱼阅读</h1>

<p align="center">把正在读的那一段，放在桌面一角或 VS Code 底部。</p>

<p align="center">
  <a href="https://github.com/RichardM95/Loafing-Reader/releases/download/v0.2.0/Loafing-Reader-win64.zip">下载 Windows 64 位版</a> ·
  <a href="https://github.com/RichardM95/Loafing-Reader/releases/download/v0.2.0/Loafing-Reader-win32.zip">下载 Windows 32 位版</a> ·
  <a href="https://github.com/RichardM95/Loafing-Reader/releases/download/vscode-v0.1.2/loafing-reader-0.1.2.vsix">下载 VS Code 插件</a> ·
  <a href="https://github.com/RichardM95/Loafing-Reader/releases">全部版本</a>
</p>

## Loafing Reader 能做什么？

Loafing Reader 可以直接打开电脑里的 **TXT 和 EPUB**。换一本书读，回来时仍能接着上次的位置往下看。

- **找回读到的地方**　从章节目录选章，或搜一句记得的原文。
- **按自己的节奏读**　手动翻页，也可以设置自动翻页间隔。
- **随时隐藏**　按一下老板键，正文隐藏，自动翻页暂停。再按一次回到原处。

## 选哪个版本？

| | Windows 桌面版 | VS Code 插件版 |
| --- | --- | --- |
| 适合什么时候用 | 想在浏览器、文档等窗口上方看书 | 想在写代码时读几行，少切换窗口 |
| 正文显示在哪儿 | 可移动的置顶悬浮窗，支持调节字体和透明度 | 底部状态栏、固定可视行、光标行尾或多行注释 |
| 怎么开始 | 解压后运行 `LoafingReader.exe` | 安装 VSIX，按 `Alt+Shift+B` 打开书架 |
| 老板键 | `Ctrl+Alt+M`，支持全局快捷键 | `Alt+Shift+H`，在 VS Code 内使用 |
| 使用说明 | [Windows 桌面版指南](desktop/README.md) | [VS Code 插件版指南](vscode-extension/README.md) |

两个版本可独立使用，**书架和阅读进度分别保存**。在 macOS 上使用插件时，快捷键中的 `Alt` 对应 `Option`。

### Windows 桌面版 · v0.2.0

下载页面顶部的免安装包，解压后运行 `LoafingReader.exe`，打开「阅读」→「打开小说」。想让文字融入桌面，可以在「外观」里分别调整文字和背景的透明度，再点击「应用更改」。

[查看安装、快捷键、窗口找回与进度备份](desktop/README.md)

### VS Code 插件版 · v0.1.2

默认在状态栏显示正文，点击文字就能翻页。也可以把正文显示在代码行尾，阅读内容不会写入文件。

[下载 VSIX 安装包](https://github.com/RichardM95/Loafing-Reader/releases/download/vscode-v0.1.2/loafing-reader-0.1.2.vsix) · [查看发布说明](https://github.com/RichardM95/Loafing-Reader/releases/tag/vscode-v0.1.2)

打开 VS Code 的「扩展」面板，点击右上角「…」→「从 VSIX 安装…」，选择下载的文件。安装后按 `Alt+Shift+B` 打开书架。

[查看插件安装、四种阅读模式与改键方法](vscode-extension/README.md)

## 许可与致谢

制作者：扯蛋虾米

- [项目许可](LICENSE) · [Slint 许可](desktop/licenses/Slint-License.md) · [EPUB 解析依赖](desktop/licenses/EPUB-Dependencies.txt)
- 桌面版参考 [Thief](https://github.com/cteamx/Thief/tree/4.0.0)，插件版参考 [Thief Book](https://github.com/cteamx/Thief-Book-VSCode)。
