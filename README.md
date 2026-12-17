# 超星学习通课件极速扫描下载｜整门课一起扫，只下载你选的

[English quick start](#english-quick-start) · [留言 / Feedback](https://github.com/makelifeasier/chaoxing-pdfdownloader-courseware/discussions/1) · [mklfesr@outlook.com](mailto:mklfesr@outlook.com)

**期末复习，几十节课的 PDF 和 PPT 可以一次选完。** 在 Chrome 或 Edge 里打开课程，全选课节或按关键词筛选，点「扫描并选择课件」。**最多 6 个课节并行扫描**，再次扫描优先复用已有清单。

预览后直接勾选，保留原名或按章节命名，按文件类型分包成 ZIP。下载时提前读取后续课节。中断后继续下载时跳过已保存的文件，失败项可以单独重试。

[**从 Edge 扩展商店安装**](https://microsoftedge.microsoft.com/addons/detail/ieclnbmkidkfcclmnohoncidlldncfcl) · [下载首页](https://makelifeasier.github.io/chaoxing-pdfdownloader-courseware/) · [下载 Windows 安装器](https://raw.githubusercontent.com/makelifeasier/chaoxing-pdfdownloader-courseware/main/installer/ChaoxingCoursewareSetup.exe) · [下载 ZIP](https://github.com/makelifeasier/chaoxing-pdfdownloader-courseware/archive/refs/heads/main.zip) · [安装教程](INSTALL.md)

![课件选择面板。左侧扫描和选择课件，右侧显示下载设置和任务进度。](docs/courseware.gif)

*演示使用测试课程。请只保存有权下载的资料。*

| 想做什么 | 怎么操作 |
| --- | --- |
| 一次下载几节课 | 搜索或勾选课节，空章节会自动跳过 |
| 一节有多份，只要其中几份 | 先扫描，再按原文件名勾选。下载使用这份清单 |
| 下载后好找 | 用章节名保存。同一节的多份文件会保留编号，例如 `映射（2）.pptx` |
| 一次带走整批文件 | 勾选 ZIP 打包，压缩包里只放已选课件 |
| 有文件失败，或者中途关了页面 | 查看每份文件的结果，重试失败项，或重新打开同一课程继续下载。已保存的文件会跳过 |

## 安装

**Microsoft Edge（推荐）**：在 [Microsoft Edge 扩展商店](https://microsoftedge.microsoft.com/addons/detail/ieclnbmkidkfcclmnohoncidlldncfcl)打开「超星课件批量下载」，点击「获取」，无需开启开发人员模式。安装后刷新已打开的学习通页面。Chrome 或需要手动安装时，使用下方方式。

**Windows 安装器**

1. 下载并打开安装器，勾选 Edge、Chrome 或两者，点击「安装」。
2. 已开启开发人员模式的浏览器会自动加载扩展。安装助手会收起，浏览器的扩展页和选目录窗口可能短暂出现。确认安装结果后，助手会弹出「安装成功」。
3. 如果开发人员模式尚未开启，请按提示在浏览器扩展页开启。助手最多等待 90 秒，检测到开启后会自动继续。等待超时后可以重试，也可以使用「复制路径」手动加载扩展。
4. 勾选「完成后删除这个安装器」时，确认成功提示后会自动删除安装器。

如果只打开了一个新标签页，请按提示在同一窗口的地址栏输入 `edge://extensions/` 或 `chrome://extensions/`。助手检测到扩展页后会继续安装。如果还没看到浏览器窗口，请先手动打开浏览器，处理首次启动或选择用户的提示，再试一次。

安装器无需管理员权限，扩展保存到当前用户的应用数据目录。安装器暂未签名。可查看 [安装器源码](installer/Program.cs)、[浏览器引导源码](installer/BrowserGuide.cs) 和 [构建脚本](installer/build.ps1)。

SHA-256：`D5AED3EFBF65C5AC5180D7F2EF3DBC054A0A7492D0FFD0E44EE02CA55C7FBFBF`

**ZIP 手动安装**

1. 下载上方的 ZIP 并解压。
2. 在 Chrome 打开 `chrome://extensions/`，或在 Edge 打开 `edge://extensions/`。
3. 开启开发者模式，点击「加载已解压的扩展」，选择解压目录里的 `extension` 文件夹。
4. 登录学习通，打开课程章节页并刷新。点击页面上的「课件批量下载」，也可以从浏览器工具栏打开扩展。

## 使用

勾选课节，点击「扫描并选择课件」。每节下面会列出找到的文件。取消勾选不需要的文件，点击「下载选中课件」。文件默认按章节名保存，同节多份文件会加序号。

「扫描并选择课件」会直接显示已有结果，只扫描还没有清单的课节。想检查课程是否新增课件，点「重新扫描」。首次扫描最多并行处理 6 个课节，每节可同时读取两张内容卡片。

「显示音视频」默认关闭。扫描后打开它即可看到音视频和预览按钮，音视频需要逐份勾选才会下载。旧版保存过的清单如果没有音视频信息，首次需要重新扫描。

每份课件可以单独选「章节名」或「原名」。逐份下载和 ZIP 都使用选定的名字。视频名称末尾的「视频」标记会自动去掉。

下载位置在浏览器的默认下载目录下，路径为「超星课件 / 课程名」。取消「打包为 ZIP 压缩包」即可逐份保存。没有课件的章节会自动跳过。

勾选「按类型分包」后，PDF、音视频和其他课件各自生成 ZIP。空的类别不会生成压缩包。

点文件旁的「预览」可以查看 PDF、图片、浏览器支持的音视频，以及原站提供了 PDF 预览的 Office 文件。音视频按需加载。再次打开最近预览的小型 PDF 时会复用内存中的文件。预览窗口里可以直接勾选或取消下载。

## 更新

打开面板时会检查版本，检查结果在本地保留一天。面板底部也可以手动检查。有新版时，按提示下载安装包，覆盖原文件夹，然后在浏览器的扩展管理页点「重新加载」。

文件旁会显示保存结果。点「重试失败项」可重试勾选的失败文件，ZIP 模式会生成补充包。重新打开同一课程的下载面板可继续处理剩余文件，尚未保存的 ZIP 需要重新打包。

## 权限和数据

扩展使用浏览器里已有的学习通登录状态，访问超星课程页和 cldisk 文件服务器。课件清单、勾选和保存记录存在当前浏览器。更新检查只读取本仓库公开的版本文件，不发送学习通登录信息、课程地址或课件记录。

## 测试

有 Node.js 时，在仓库根目录运行 `npm ci` 和 `npm test`。运行浏览器测试前，用 `npx playwright install chromium` 安装 Chromium，并准备本机 Edge，再运行 `npm run test:browser`。

## 许可

项目使用 GPL-3.0-or-later。[fflate 0.8.3](https://github.com/101arrowz/fflate/tree/v0.8.3) 随扩展提供，使用 MIT 许可。许可文件位于扩展目录的 `vendor` 文件夹。实现参考了 [超星学习通章节资源直链下载（融合版）](https://github.com/KenXK/ChaoxingDownload_FusionEdition) 的资源读取方式。

## English quick start

Scan up to six Chaoxing (Xuexitong) sections in parallel. Pick individual files across chapters, group them into ZIPs by type and retry just the failures. Only save course materials you have permission to download.

[Setup guide (Chinese)](https://github.com/makelifeasier/chaoxing-pdfdownloader-courseware/blob/main/INSTALL.md) · [All projects](https://makelifeasier.github.io/) · [Leave a message](https://github.com/makelifeasier/chaoxing-pdfdownloader-courseware/discussions/1)
