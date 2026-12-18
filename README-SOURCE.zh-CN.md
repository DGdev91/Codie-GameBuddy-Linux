# Codie Game Buddy 0.1.22 源码包

本包包含当前 Game Buddy 工作目录的源码（含未提交的修复）及其依赖 codie_host。
两个项目必须保持同级目录。SOURCE-MANIFEST.json 记录基准提交、工作目录状态和每个文件的 SHA-256。
不包含 node_modules、个人配置、配对凭据、Git 元数据和历史构建产物。

需要 Windows 10/11 x64、Node.js 20+。在解压后的本目录执行：

```powershell
cd codie_host
npm ci
cd ../codie_game_buddy
npm ci
npm test
npm run dist
```

生成的安装包：codie_game_buddy/dist/CodieGameBuddySetup-0.1.22.exe。
开发运行：npm start。界面测试：npx playwright test（真实桌面截图测试要求测试窗口保持前台）。
若 Electron 下载失败，可设置 ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/ 后运行 node node_modules/electron/install.js。

本次包含窗口列表补全、黑屏时前台窗口区域裁剪和超大图片缩小。
独占全屏、受保护画面及实际游戏兼容性仍需实机验证；显示器兜底要求窗口完全位于单个显示器内。
安装程序自带 Electron 和 codie_host，使用者无需安装 Node.js。当前安装包未签名。
此包为本地构建快照，未发布到自动更新源。
