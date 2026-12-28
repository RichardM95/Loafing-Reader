# Xiami Reader · 虾米阅读器 · Windows 桌面版

[返回主页](../README.md) · [VS Code 插件版](../vscode-extension/README.md)

用置顶的悬浮窗阅读本地 TXT 和 EPUB。窗口可以拖动，字体和透明度也能调整。

## 下载与使用

| 系统 | v0.2.0 免安装包 |
| --- | --- |
| Windows 11 或其他 64 位 Windows | [下载 64 位版](https://github.com/RichardM95/Xiami-Reader/releases/download/v0.2.0/Loafing-Reader-win64.zip) |
| 32 位 Windows | [下载 32 位版](https://github.com/RichardM95/Xiami-Reader/releases/download/v0.2.0/Loafing-Reader-win32.zip) |

解压后运行 `LoafingReader.exe`，在「阅读」页点击「打开小说」选书。下次从「最近阅读」打开，就能接着上次的位置读。

在阅读窗里，**左键翻下一页，右键翻上一页**。想跳到某一章，可以打开目录，也可以直接搜索正文。

## 快捷键

| 操作 | 快捷键 |
| --- | --- |
| 上一页 | `Ctrl+Alt+,` |
| 下一页 | `Ctrl+Alt+.` |
| 隐藏或恢复窗口（老板键） | `Ctrl+Alt+M` |
| 开始或暂停自动翻页 | `Ctrl+Alt+P` |
| 找回窗口 | `Ctrl+Alt+R` |

老板键会同时隐藏阅读窗和设置窗，并暂停自动翻页。要改键，在「快捷键」页点击对应的按键栏，按下新的组合键，松开后点击「应用更改」。

## 调整阅读窗口

- **显示行数**　把窗口拉高就能多看几行，原文的换行会保留。
- **字体和颜色**　在「外观」里选择系统字体，或导入 TTF、OTF、TTC 字体。字号、字距、行距和颜色都可以调。
- **透明度**　文字和背景的透明度可以分开调。调整时可以先看预览，再决定是否保存。
- **阅读进度**　在「系统设置 → 阅读」中选择显示全书进度或章节进度，切换后立即保存。要隐藏行末的百分比，在「外观」里关闭进度显示。

修改外观、翻页方式、窗口位置或快捷键后，点击 **「应用更改」** 保存。「还原更改」会恢复上次保存的设置。

## 常见问题

### 找不到阅读窗怎么办？

如果刚用老板键隐藏了窗口，再按一次 `Ctrl+Alt+M`。如果换过显示器，把鼠标移到想用的屏幕上，按 `Ctrl+Alt+R`，阅读窗就会回到屏幕中央。

### 关掉设置窗口后，怎么重新打开？

在 Windows 系统托盘找到虾米阅读器（v0.2.0 显示为 Loafing Reader），选择「系统设置」。要彻底关闭程序，选择「退出」。

### 怎么备份或升级？

先从系统托盘退出程序。按 `Win+R`，输入 `%APPDATA%\Loafing-Reader` 并回车，复制整个文件夹即可备份设置、阅读进度和导入的字体。升级时，解压新版 ZIP 文件并替换旧版文件。

<details>
<summary>从 v0.1.0 升级或使用自定义数据目录</summary>

从 v0.1.0 升级时，如果新目录还不存在，程序会把 `%APPDATA%\Thief-Reader` 改名为 `%APPDATA%\Loafing-Reader`。如果两个目录都存在，程序会使用新目录，旧目录保持原样。

指定了 `LOAFING_READER_DATA` 或 `THIEF_READER_DATA` 时，请备份指定的目录。两项都设置时优先使用前者。自定义目录不会自动迁移。

</details>

[查看 v0.2.0 更新说明](https://github.com/RichardM95/Xiami-Reader/releases/tag/v0.2.0)
