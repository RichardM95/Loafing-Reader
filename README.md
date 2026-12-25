<p align="center">
  <img src="desktop/assets/loafing-reader.png" width="112" alt="Loafing Reader 书本图标">
</p>

<h1 align="center">Loafing Reader · 摸鱼阅读</h1>

<p align="center">一款支持 TXT 和 EPUB 的轻量阅读器</p>

<p align="center">
  <a href="https://github.com/RichardM95/Loafing-Reader/releases/download/v0.2.0/Loafing-Reader-win64.zip">下载 Windows 64 位版</a> ·
  <a href="https://github.com/RichardM95/Loafing-Reader/releases/download/v0.2.0/Loafing-Reader-win32.zip">下载 Windows 32 位版</a> ·
  <a href="https://github.com/RichardM95/Loafing-Reader/releases/download/vscode-v0.1.2/loafing-reader-0.1.2.vsix">下载 VS Code 插件</a> ·
  <a href="https://github.com/RichardM95/Loafing-Reader/releases">全部版本</a>
</p>

两个版本都支持章节跳转、全文搜索和自动翻页。重新打开一本书，就能从上次读到的地方继续。**桌面版和插件版的书架与进度各自独立。**

## Windows 桌面版 · v0.2.0

解压后运行 `LoafingReader.exe`，在「阅读」页点击「打开小说」选书。

阅读窗口可以置顶和拖动。在「外观」里可以更换字体、调整字号，也可以分别设置文字和背景的透明度。按 `Ctrl+Alt+M` 可隐藏窗口并暂停自动翻页，再按一次恢复显示。

[桌面版使用说明](desktop/README.md)

## VS Code 插件版 · v0.1.2

在「扩展」面板右上角点击「…」→「从 VSIX 安装…」，选择下载的 `.vsix` 文件。安装后按 `Alt+Shift+B` 打开书架。

默认在状态栏阅读，点击正文翻到下一页。也可以在代码行尾以注释的形式阅读，正文不会写入文件。

按 `Alt+Shift+H` 隐藏或恢复正文。macOS 用户请将 `Alt` 换成 `Option`。

[插件使用说明](vscode-extension/README.md) · [发布说明](https://github.com/RichardM95/Loafing-Reader/releases/tag/vscode-v0.1.2)

## 许可与致谢

作者：扯蛋虾米

- [项目许可](LICENSE) · [Slint 许可](desktop/licenses/Slint-License.md) · [EPUB 解析依赖](desktop/licenses/EPUB-Dependencies.txt)
- 桌面版参考 [Thief](https://github.com/cteamx/Thief/tree/4.0.0)，插件版参考 [Thief Book](https://github.com/cteamx/Thief-Book-VSCode)。
