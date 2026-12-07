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

## 常见问题

- 安装器只打开了新标签页时，请在当前窗口地址栏输入 `edge://extensions/` 或 `chrome://extensions/`，助手检测到扩展页后会继续安装。
- 尚未看到浏览器窗口时，请先手动打开浏览器并完成首次启动或用户选择提示，再重新运行安装器。
- 页面上没有出现入口或更新覆盖文件后，请刷新课程章节页，或在扩展管理页点击「重新加载」。
