# 关机提醒

Windows 11 托盘小软件。到达每天设置的时间后弹窗提醒关机；只有点击“立即关机”才会执行系统关机。如果点击延后或关闭弹窗，默认 5 分钟后再次提醒。

## 功能

- 每天固定时间提醒关机。
- 关闭提醒窗口或点击延后后，按设置的分钟数再次提醒。
- 可在设置窗口开启或关闭开机自启。
- 支持生成 Windows 安装包和免安装包程序。

## 开发运行

```powershell
npm install
npm run build
npm run start
```

启动后会常驻系统托盘。右键托盘图标可以打开设置窗口或立即显示提醒窗口。

如果启动时报 `Electron failed to install correctly`，说明 Electron 运行时没有下载完整，执行：

```powershell
npx install-electron --no
```

项目已在 `.npmrc` 配置 Electron 镜像，适合国内或内网网络环境。

## 打包

```powershell
npm run dist
```

打包产物会输出到 `release/`：

- `nsis`：Windows 安装包。
- `portable`：免安装可执行文件。

## 测试

```powershell
npm test
npm run typecheck
npm run build
```

## 安全说明

- 软件不会在到点后自动关机。
- 只有点击提醒窗口里的“立即关机”才会运行 `shutdown /s /t 0`。
- 自动化测试不会执行真实关机命令。

### 🚀 优化建议

- 正式分发前建议补一个 `.ico` 图标，避免 Windows 安装包使用 Electron 默认图标。
- 内网环境建议固定 `package-lock.json` 并配置企业 npm 镜像，降低离线构建成本。
