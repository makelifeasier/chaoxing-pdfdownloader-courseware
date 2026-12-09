# 超星学习通课件批量下载器安装教程

扩展适用于 Chrome 和 Microsoft Edge。Edge 推荐通过扩展商店安装；Chrome 或需要手动安装时，可用 Windows 安装器或 ZIP。

两个安装包都可以在[下载页](https://makelifeasier.github.io/chaoxing-pdfdownloader-courseware/)找到。

## 从 Edge 扩展商店安装（推荐）

在 Microsoft Edge 打开[Microsoft Edge 扩展商店](https://microsoftedge.microsoft.com/addons/detail/ieclnbmkidkfcclmnohoncidlldncfcl)的「超星课件批量下载」，点击「获取」并确认添加扩展。无需开启开发人员模式。安装后刷新已打开的学习通页面。

## 用 Windows 安装器

安装器无需管理员权限，会把扩展保存到当前用户的应用数据目录。安装器目前未签名，下载后可对照 [README 中的 SHA-256 校验值](README.md#安装)。

1. 下载 [Windows 安装器](https://raw.githubusercontent.com/makelifeasier/chaoxing-pdfdownloader-courseware/main/installer/ChaoxingCoursewareSetup.exe) 并打开，勾选 Edge、Chrome 或两者后点击「安装」。
2. 若浏览器已开启开发人员模式，安装助手会自动加载扩展并在完成后弹出「安装成功」。
3. 若尚未开启，请按提示在浏览器扩展页开启，助手会在 90 秒内自动继续；等待超时后可以重试，或使用「复制路径」手动加载。
4. 看到「安装成功」后，打开浏览器的扩展管理页，确认「超星课件批量下载」已启用。

## 用 ZIP 手动安装

如果安装器没能自动加载，也可以用这个方法。

1. 下载 [项目 ZIP 压缩包](https://github.com/makelifeasier/chaoxing-pdfdownloader-courseware/archive/refs/heads/main.zip) 并解压到本地目录，使用扩展期间不要删除解压后的文件夹。
2. 在 Chrome 打开 `chrome://extensions/`，或在 Edge 打开 `edge://extensions/`。
3. 开启页面上的「开发者模式」或「开发人员模式」。
4. 点击「加载已解压的扩展」，选择解压目录里内含 `manifest.json` 的 `extension` 文件夹。

## 验证安装并开始使用

1. 登录学习通，打开课程章节页并刷新。
2. 点击页面上的「课件批量下载」，或从浏览器工具栏打开扩展，确认安装成功。
3. 勾选需要的课节，点击「扫描并选择课件」，取消勾选不需要的文件，再点「下载选中课件」。课件通常在浏览器下载目录里的「超星课件 / 课程名」文件夹。

![课件选择面板，左侧是章节和文件清单，右侧是下载设置](docs/courseware-selection.jpg)

<a id="manual-upgrade"></a>
## 按原渠道更新

| 原渠道 | 应当怎么做 |
| --- | --- |
| Edge 扩展商店 | 由 Edge 检查和分发。用 `edge://extensions/` 查已安装版本；不要照 ZIP 教程覆盖目录。即使旧面板出现 GitHub 提示，也不要据此运行 EXE。商店审核和 GitHub 提交不一定同时完成。 |
| ZIP（加载已解压的扩展） | 停止下载，另处解压新 ZIP 并核对其中 `extension/manifest.json` 的版本。备份原目录，以新 `extension` 的内容替换原目录内容，**保持加载路径不变**，然后在扩展管理页点「重新加载」并刷新课程页。不用先卸载或重新「加载已解压」。 |
| Windows 安装器 | 完成下载后再更新。核对下载来源、该 EXE 对应版本和 SHA-256；若无法确认它不低于已装版本，就不要运行。已知版本和校验值匹配时，安装器使用原固定目录；重新加载扩展并在浏览器管理页核对实际版本。如 Edge、Chrome 同时加载该目录，两边都需重新加载。 |

手动检查只比较已装版本与 GitHub 主分支的 `extension/manifest.json`，不会自动安装。「源码版本更高」不等于 EXE 已重建或商店已批准；暂时无法核对也不等于已是最新版。已发布的旧 EXE 不能通过更新文档获得降级保护。

<a id="switch-channel"></a>
## 从手动版切换到 Edge 商店版（可回退）

1. **在原浏览器配置里**完成正在进行的下载、保存已打好的 ZIP；有未完成任务时，最稳妥的是做完再切。可以导出文本任务记录作参考，但它不是可导入的进度备份。已写到磁盘的课件无需迁移。
2. 打开 `edge://extensions/`，记下旧版的 ID、版本和加载目录，然后**停用**旧版，不要卸载或删除目录。切换前后不要让两个版本同时启用。
3. 在同一 Edge 配置中安装或启用[商店版](https://microsoftedge.microsoft.com/addons/detail/ieclnbmkidkfcclmnohoncidlldncfcl)，商店 ID 为 `ieclnbmkidkfcclmnohoncidlldncfcl`。关闭旧任务页、刷新课程页，从新版测试一份小课件。
4. 不同扩展 ID 的本地记录隔离。课件勾选、已保存标记和未完成任务不会自动跨 ID 导入；新面板看不到记录不代表磁盘文件被删。需要原进度时，关闭新版任务页、停用新版，重新启用原 ID 的旧版并刷新；不要指望未落盘的 ZIP 能恢复。确认不再需要旧记录后再决定是否卸载。

## 常见问题

- 安装器只打开了新标签页时，请在当前窗口地址栏输入 `edge://extensions/` 或 `chrome://extensions/`，助手检测到扩展页后会继续安装。
- 尚未看到浏览器窗口时，请先手动打开浏览器并完成首次启动或用户选择提示，再重新运行安装器。
- 页面上没有出现入口或更新覆盖文件后，请刷新课程章节页，或在扩展管理页点击「重新加载」。
