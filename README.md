# 超星学习通课件批量下载器

在 Chrome 或 Microsoft Edge 中打开超星学习通课程，可多选课节并预览、单独勾选 PDF、PPT 等课件。支持按章节名或原文件名保存，也可打包为 ZIP 批量下载。

[从 Edge 扩展商店安装](https://microsoftedge.microsoft.com/addons/detail/ieclnbmkidkfcclmnohoncidlldncfcl) · [下载首页](https://makelifeasier.github.io/chaoxing-pdfdownloader-courseware/) · [下载 Windows 安装器](https://raw.githubusercontent.com/makelifeasier/chaoxing-pdfdownloader-courseware/main/installer/ChaoxingCoursewareSetup.exe) · [下载 ZIP](https://github.com/makelifeasier/chaoxing-pdfdownloader-courseware/archive/refs/heads/main.zip) · [安装教程](INSTALL.md)

![课件选择面板。左侧扫描和选择课件，右侧显示下载设置和任务进度。](docs/courseware-selection.jpg)

*演示使用测试课程。*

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

已核对的 Windows 安装器内置扩展版本：**1.0.10**；仅适用于 SHA-256 为 `D5AED3EFBF65C5AC5180D7F2EF3DBC054A0A7492D0FFD0E44EE02CA55C7FBFBF` 的文件。不代表商店当前版本。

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

- **从 Edge 扩展商店安装：** 更新由 Edge 分发。不要为了更新去覆盖目录、加载 ZIP 或运行 Windows 安装器。可在 `edge://extensions/` 查看已安装版本。
- **从 ZIP 或 Windows 安装器安装：** 面板对照的是 GitHub 主分支源码，不是已发布安装包清单。结果最多缓存一天，也可手动重查。ZIP 在原路径更新；EXE 先核对其内置版本，不能只看主分支版本。详见[按原渠道更新](INSTALL.md#manual-upgrade)。
- **从手动版转商店版：** 先完成当前任务，停用旧版但不要卸载，启用商店版，刷新课程页并用一份小课件验证。两个安装的记录不保证互通；[完整切换和回退步骤](INSTALL.md#switch-channel)。

文件旁会显示保存结果。点「重试失败项」可重试勾选的失败文件，ZIP 模式会生成补充包。重新打开同一课程的下载面板可继续处理剩余文件，尚未保存的 ZIP 需要重新打包。

## 权限和数据

扩展使用浏览器里已有的学习通登录状态，访问超星课程页和 cldisk 文件服务器。课件清单、勾选和保存记录存在当前浏览器。手动版的版本检查只读取本仓库公开的源码版本文件，不发送学习通登录信息、课程地址或课件记录。

## 测试

有 Node.js 时，在仓库根目录运行 `npm ci` 和 `npm test`。运行浏览器测试前，用 `npx playwright install chromium` 安装 Chromium，并准备本机 Edge，再运行 `npm run test:browser`。

## 维护者：构建商店候选包

在仓库根目录运行 `python3 tools/build_edge_store.py`（Windows 可用 `py -3`，需 Python 3.8+）。结果为 `dist/edge-store.zip`，不是 EXE 或 GitHub 源码 ZIP；不会修改 `extension/` 或自动提交。候选包保留课程所需权限，移除手动更新脚本、交互控件与 GitHub 更新主机权限。不要直接把手动版目录打包提交商店。脚本不会修改版本号，要发布时须另行核对并审批版本与商店包。

旧的 1.0.10 手动客户端仍检查主分支。下次发布时，先准备与版本匹配的可下载产物，或把新版 EXE、校验值和主分支版本一起发布；不要提前只提高版本号。旧 EXE 本身不会因源码变更而获得防降级保护。

本地验证：`python3 -m unittest discover -s tests -p test_store_package.py`；有 .NET 8 SDK 时可运行 `dotnet run --project tests/installer/GuardTests.csproj` 验证核心目录替换逻辑（不运行 Windows 安装 UI）。

## 许可

项目使用 GPL-3.0-or-later。[fflate 0.8.3](https://github.com/101arrowz/fflate/tree/v0.8.3) 随扩展提供，使用 MIT 许可。许可文件位于扩展目录的 `vendor` 文件夹。实现参考了 [超星学习通章节资源直链下载（融合版）](https://github.com/KenXK/ChaoxingDownload_FusionEdition) 的资源读取方式。
