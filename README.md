<p align="center">
  <img src="OrbitpadElectron/assets/icon.png" alt="Orbitpad" width="112">
</p>

<h1 align="center">Orbitpad</h1>

<p align="center">Windows 应用启动台：用图标网格搜索、启动和整理常用应用</p>

https://github.com/user-attachments/assets/37e1cb3f-6231-4ea9-a1e5-cf0428338fe8

<p align="center">
  <a href="https://github.com/wobuchilvdou/Orbitpad/releases/latest"><img alt="Windows 10+" src="https://img.shields.io/badge/Windows-10%2B-4B67B4?style=flat-square&logo=windows&logoColor=white&labelColor=2B3245"></a>
  <a href="https://github.com/wobuchilvdou/Orbitpad/releases/latest"><img alt="最新版本 v2.0.3" src="https://img.shields.io/github/v/release/wobuchilvdou/Orbitpad?style=flat-square&label=%E6%9C%80%E6%96%B0%E7%89%88%E6%9C%AC&color=4B67B4&labelColor=2B3245"></a>
  <a href="LICENSE"><img alt="PolyForm Noncommercial License" src="https://img.shields.io/badge/%E8%AE%B8%E5%8F%AF%E8%AF%81-PolyForm%20Noncommercial-4B67B4?style=flat-square&labelColor=2B3245"></a>
  <a href="https://github.com/wobuchilvdou/Orbitpad/stargazers"><img alt="GitHub Stars" src="https://img.shields.io/github/stars/wobuchilvdou/Orbitpad?style=flat-square&logo=github&label=Star&color=4B67B4&labelColor=2B3245"></a>
</p>

<p align="center">
  <a href="https://github.com/wobuchilvdou/Orbitpad/releases/latest"><img alt="下载 Orbitpad" src="https://img.shields.io/badge/GitHub%20Releases-%E4%B8%8B%E8%BD%BD%20Orbitpad-4B67B4?style=for-the-badge&logo=github&logoColor=white&labelColor=2B3245"></a>
</p>

<p align="center">
  Windows x64 安装版。把常用应用、工作工具和创作软件收进一个清爽的启动台。
</p>

<br>

<h3 align="center">把应用放回自己的空间</h3>

<p align="center">Orbitpad 会扫描快捷方式并提取真实图标，用熟悉的网格界面整理你的 Windows 应用。</p>

<p align="center">
  <img src="OrbitpadElectron/assets/social/screenshot-glass.png" width="100%" alt="Orbitpad 毛玻璃模式界面">
</p>

<br>

<h3 align="center">壁纸模式，也可以很轻盈</h3>

<p align="center">跟随系统桌面壁纸，或选择 Wallpaper Engine 本地壁纸，让启动台融入桌面。</p>

<p align="center">
  <img src="OrbitpadElectron/assets/social/screenshot-wallpaper.png" width="100%" alt="Orbitpad Wallpaper 壁纸模式界面">
</p>

<br>

## 可以做什么

- **一键启动应用**：扫描 `%APPDATA%\Orbitpad\QuickApps` 中的 `.lnk` / `.url` 快捷方式，保留原始启动参数与工作目录。
- **搜索与分类**：按名称或目标路径实时搜索，并按「全部 / 最近 / 工作 / 创作」筛选。
- **整理应用**：拖拽排序、跨页拖拽、多选建文件夹、文件夹重命名与删除。
- **保留原文件**：右键或按 `F2` 修改快捷方式显示名，不改动目标程序；拖入回收站时只移动对应的 `.lnk` / `.url` 快捷方式。
- **桌面同步**：将个人桌面上的可启动 `.lnk` 快捷方式移动到应用目录，原件会离开桌面；公共桌面快捷方式则复制到应用目录。
- **分页布局**：根据窗口大小自动计算容量，支持圆点、左右按钮和方向键翻页。
- **两种外观**：壁纸模式与毛玻璃模式互斥切换。
- **可调界面**：图标卡片、界面底色强度、图标大小、每行数量、每页行数和壁纸亮度均可设置。
- **键盘友好**：`Ctrl + K` 聚焦搜索框，方向键导航和翻页，焦点状态清晰可见。
- **单实例与自启**：重复启动会激活已有窗口；打包版可在设置中勾选「登录 Windows 时启动」。

## 下载

<p align="center">
  <a href="https://github.com/wobuchilvdou/Orbitpad/releases/latest"><img alt="从 GitHub Releases 下载" src="https://img.shields.io/badge/Windows%20x64-%E4%B8%8B%E8%BD%BD%E5%AE%89%E8%A3%85%E7%89%88-4B67B4?style=for-the-badge&logo=windows&logoColor=white&labelColor=2B3245"></a>
</p>

当前最新版本：**v2.0.3**

1. 打开 [Releases](https://github.com/wobuchilvdou/Orbitpad/releases/latest)。
2. 下载发布页提供的 `Orbitpad-Setup-2.0.3.exe`，双击按向导安装。
3. 安装程序会创建桌面和开始菜单快捷方式，也可从 Windows 应用列表启动；可通过系统设置卸载。

安装到当前用户目录，无需管理员权限；应用数据默认保存在 `%APPDATA%\Orbitpad`。

## 从源码运行

### 环境要求

- Windows 10 / 11
- Node.js 22+（完整冒烟测试使用 `Promise.withResolvers`）
- 可选：Steam 与 Wallpaper Engine（仅使用本地动态壁纸时需要）

```powershell
Set-Location "OrbitpadElectron"
npm install
npm start
```

### 常用脚本

在 `OrbitpadElectron/` 下执行：

```powershell
npm run check           # 语法检查 main.js / preload.js / renderer.js
npm test                # 冒烟测试
npm run verify          # check + test + 源码静态检查
npm run verify:source   # 仅源码静态检查
npm run verify:packaged # 仅打包产物检查（dist 缺失时跳过）
npm run package         # 生成 dist/Orbitpad-win32-x64/ 绿色目录，不生成安装程序或 zip
```

仓库根目录还提供两个范围不同的验证入口：

```powershell
node verify_electron_orbitpad.js  # 仅运行 verify_source.js 与 verify_packaged.js
node verify_chinese_shortcut.js   # 读取本机 %APPDATA%\Orbitpad\QuickApps\钉钉.lnk，并要求目标包含 DingDing
```

`verify_chinese_shortcut.js` 依赖本机已有的钉钉快捷方式；没有该快捷方式或目标路径不含 `DingDing` 时会失败。完整验证（`npm run verify`）需要 Node.js 22+；`verify_electron_orbitpad.js` 不会运行 `npm test`。

## 数据位置

应用快捷方式默认读取：

```text
%APPDATA%\Orbitpad\QuickApps\*.lnk
```

可用环境变量覆盖默认位置：

- `ORBITPAD_DATA_DIR`：替换整个数据根目录。
- `ORBITPAD_APP_DIR`：单独指定快捷方式目录。
- `ORBITPAD_DESKTOP_DIR`：覆盖个人桌面快捷方式同步目录。
- 旧版 `LAUNCHPAD_*` 环境变量仍然兼容。

配置保存在 `%APPDATA%\Orbitpad\config\`：

- `electron-orbitpad-order.json`：应用排序。
- `electron-orbitpad-state.json`：最近使用、固定项、文件夹、界面设置和窗口位置。

首次运行会自动迁移旧版本数据。旧版桌面快捷方式目录 `D:\Desktop\QuickApps` 中的文件会被迁移到新的应用目录，迁移流程最后会删除该旧目录；请确认其中没有需要保留的非快捷方式文件。

## 壁纸支持

- `desktop`：读取系统桌面壁纸，并回退到 Wallpaper Engine 生成的覆盖图。
- `custom`：扫描 Steam 库中的 Wallpaper Engine 内容，支持图片、视频和 Web 壁纸。
- `scene.pkg` 场景壁纸无法直接渲染，请先在 Wallpaper Engine 中设为桌面壁纸，再使用「跟随系统桌面壁纸」模式。

预览图和缩略图不会被伪装成实时壁纸。

## 技术栈

- Electron 35.x
- electron-packager（Windows x64 绿色目录）
- 原生 HTML / CSS / JavaScript
- Windows PowerShell：用于读取 `.lnk`、提取图标、将快捷方式移入回收站和读取壁纸信息；启动应用由 Electron 的 `shell.openPath()` 完成

目录结构：

```text
Orbitpad/
├─ OrbitpadElectron/
│  ├─ main.js                         主进程：扫描、图标、配置、启动、回收、壁纸
│  ├─ preload.js                      contextBridge 暴露的白名单 IPC
│  ├─ renderer.js                     渲染、搜索、分页、拖拽、文件夹、设置
│  ├─ index.html                      页面结构
│  ├─ style.css                       样式与动画
│  ├─ package.json                    npm 脚本与依赖
│  ├─ assets/icon.png / icon.ico      应用与窗口图标
│  ├─ assets/social/                  README 界面预览图
│  ├─ test/smoke.js                   冒烟测试
│  └─ Set-DesktopElectronShortcut.ps1 创建并校验桌面 Orbitpad 快捷方式
├─ verify_electron_orbitpad.js       验证总入口
├─ verify_source.js                   源码静态一致性检查
├─ verify_packaged.js                 打包产物一致性检查
├─ verify_chinese_shortcut.js         中文快捷方式编码校验
├─ Orbitpad项目说明书.md               详细项目说明书
└─ LICENSE                            PolyForm Noncommercial 许可证
```

## 安全设计

- `contextIsolation: true`、`nodeIntegration: false`、`sandbox: true`。
- 页面启用 CSP，脚本仅允许同源资源。
- 每个 IPC 调用都校验来源窗口、主 frame 与本地页面 URL。
- 禁止外部导航与新窗口。
- 启动目标仅限当前可见的快捷方式，且仅允许普通文件或 `http/https`。
- PowerShell 参数通过 JSON 环境变量传递，不做字符串拼接。
- 渲染层仅使用 `textContent` 与 DOM API。

## 常见问题

<details>
<summary><b>Orbitpad 会卸载或修改我的应用吗？</b></summary>
<br>

不会。Orbitpad 只读取快捷方式并启动目标程序。整理、重命名和排序作用于快捷方式或 Orbitpad 自己的配置；拖入回收站时只会把快捷方式移入 Windows 回收站，不会卸载软件。

</details>

<details>
<summary><b>应用数据保存在哪里？</b></summary>
<br>

默认在 `%APPDATA%\Orbitpad`。快捷方式位于 `QuickApps`，排序、最近使用、文件夹和界面设置位于 `config`。也可以使用 `ORBITPAD_DATA_DIR` 或 `ORBITPAD_APP_DIR` 自定义位置。

</details>

<details>
<summary><b>为什么有些动态壁纸不能直接显示？</b></summary>
<br>

Wallpaper Engine 的 `scene.pkg` 是场景资源，不能直接作为网页媒体渲染。请在 Wallpaper Engine 中先把它设置为桌面壁纸，再让 Orbitpad 跟随系统桌面壁纸；图片、视频和 Web 壁纸可以从本地库直接选择。

</details>

<details>
<summary><b>如何修改应用在 Orbitpad 中的显示名称？</b></summary>
<br>

选中应用后右键，或按 `F2`，输入新的显示名即可。这个名称只保存在 Orbitpad 的状态文件中，不会改动原始快捷方式目标和文件名。

</details>

<details>
<summary><b>支持登录 Windows 时自动启动吗？</b></summary>
<br>

可以。打包版在「设置」中勾选「登录 Windows 时启动」即可；源码运行时该选项不会启用。

</details>

## 许可证

本项目采用 [PolyForm Noncommercial License 1.0.0](LICENSE)。允许个人和非商业项目使用、修改与分发；未经许可不得用于商业活动。

<p align="center"><sub>Orbitpad 是一个面向 Windows 的个人应用启动台。</sub></p>
