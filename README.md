<div align="center">
  <img src="./docs/icon.png" alt="Flux" width="104">
  <h1>Flux</h1>
  <p>按应用和小时查看 Clash / Mihomo 代理流量，追踪峰值时段的目标域名。</p>
  <img alt="版本" src="https://img.shields.io/badge/版本-0.2.2-ca4b26">
  <img alt="平台" src="https://img.shields.io/badge/平台-macOS%20%7C%20Windows-398d7b">
  <img alt="计量" src="https://img.shields.io/badge/Rust-WebAssembly-ca4b26">
  <img alt="协议" src="https://img.shields.io/badge/License-MIT-398d7b">
  <p><a href="#下载安装">下载安装</a> · <a href="#界面预览">界面预览</a> · <a href="#快速开始">快速开始</a> · <a href="#连接配置">连接配置</a></p>
</div>

## 解决什么问题

代理套餐突然少了几个 GB，先按累计用量找到应用，再点它那一行颜色最深的小时格。Flux 会列出这一小时的下载、上传和目标域名占比，还能对比前一天同时段的记录。域名只能提供排查线索，无法证明具体操作。

## 下载安装

先启动提供本地控制接口的 Clash Verge Rev 或 Mihomo。Flux 依赖现有代理内核，不创建 VPN 隧道。

| 系统 | 下载 | 使用方法 |
| --- | --- | --- |
| macOS · Apple Silicon | [Flux-macOS-arm64.zip](https://github.com/kevinpxy/flux-monitor/releases/download/v0.2.2/Flux-macOS-arm64.zip) | 解压，将 Flux.app 拖到「应用程序」后启动。已在 Apple Silicon 上验证。 |
| Windows · x64 | [Flux-Windows-x64.zip](https://github.com/kevinpxy/flux-monitor/releases/download/v0.2.2/Flux-Windows-x64.zip) | 完整解压后打开 Flux.exe。已做跨平台打包和路径单测，尚未在 Windows 实机验证。 |

[全部版本](https://github.com/kevinpxy/flux-monitor/releases) · [SHA-256 校验清单](https://github.com/kevinpxy/flux-monitor/releases/download/v0.2.2/SHA256SUMS.txt)

macOS 版为本地签名，未经 Apple 公证。请先用 `shasum -a 256 Flux-macOS-arm64.zip` 对照校验清单。确认来源可信后，如系统拦截未识别开发者，在「系统设置 → 隐私与安全性」中仅对 Flux 选择「仍要打开」。Windows 版未使用发布者证书签名，可用 PowerShell 的 `Get-FileHash .\Flux-Windows-x64.zip` 核对下载文件。

## 界面预览

<table>
<tr>
<td width="50%" align="center"><img src="./docs/screenshots/overview.png" alt="流量总览与排行"><br><strong>流量总览</strong> · 从占比和排行找到用量最高的应用</td>
<td width="50%" align="center"><img src="./docs/screenshots/history.png" alt="历史日期和小时分布"><br><strong>历史用量</strong> · 点击色块定位应用和时段</td>
</tr>
</table>

截图来自桌面应用，使用匿名化的实测分时数据。应用名已替换，目标域名统一展示为 example.org。

## 核心特性

| 能力 | 实现方式 |
| --- | --- |
| 实时排行 | 每轮采样后等待约一秒，按实际间隔计算速率，也可按累计流量排序 |
| 每日用量 | 分开汇总上传和下载，展示占比与小时峰值 |
| 分时追踪 | 点选应用和小时，查看目标域名、字节数和比例 |
| 历史对比 | 浏览最近 14 天，比较同一应用前一天同时段的流量 |
| 本地存储 | SQLite 保存应用名、域名、日期、小时和上下行字节数 |
| 代理模式 | 可切换规则、全局、直连。切换会修改正在运行的内核模式，暂停采集只影响 Flux |

## 架构与数据流

```mermaid
flowchart LR
  M["本机 Mihomo"] -->|"连接快照"| E["Electron 主进程"]
  E -->|"计数器"| R["Rust / WebAssembly"]
  R -->|"每条连接的增量"| E
  E -->|"按小时累加"| D[("SQLite")]
  D --> E
  E -->|"隔离的 IPC"| U["React 界面"]
```

## 快速开始

开发环境使用 Node.js 22、npm、Rust 稳定版和 Git。在仓库根目录运行以下三步。

```sh
rustup target add wasm32-unknown-unknown
npm ci
npm run build && npm start
```

| 层 | 依赖 |
| --- | --- |
| 桌面与存储 | [Electron](https://www.electronjs.org/)、[SQLite](https://sqlite.org/) |
| 界面 | [React](https://react.dev/)、[shadcn/ui](https://ui.shadcn.com/)、[Lucide](https://lucide.dev/)、[Motion](https://motion.dev/)、[Zustand](https://zustand.docs.pmnd.rs/)、[dnd kit](https://dndkit.com/) |
| 计量 | [Rust](https://www.rust-lang.org/)、WebAssembly |

<details>
<summary>测试、构建与生成发布包</summary>

- `npm test` 运行 Rust 增量计量和 Windows 路径单测。
- `npm run build` 编译 Rust 模块并打包 React。
- `npm start` 打开已构建的界面。
- 在 macOS 上使用 Python 3.10+ 和 Xcode 命令行工具打包。从 [Electron 40.10.3](https://github.com/electron/electron/releases/tag/v40.10.3) 下载下面两个原始压缩包，在构建完成后运行。脚本会验证官方运行时的 SHA-256，并将结果写到 dist 目录。

```sh
python3 package.py macOS-arm64 electron-v40.10.3-darwin-arm64.zip
python3 package.py Windows-x64 electron-v40.10.3-win32-x64.zip
```
</details>

## 连接配置

macOS 优先检测 Clash Verge 服务套接字。Windows 读取 Clash Verge Rev 运行配置中的命名管道或回环地址。如果显示「未找到 Clash 控制接口」，先确认控制端口和代理端口没有混用。

| 环境变量 | 用途 |
| --- | --- |
| `FLUX_CONTROLLER` | 显式指定本机控制地址，格式为 `127.0.0.1:端口`，优先于套接字 |
| `FLUX_SECRET` | 显式指定控制接口密钥，勿提交到仓库或问题报告 |
| `FLUX_SOCKET` | 指定 Unix 套接字或 Windows 本地命名管道 |

采集读取 `GET /configs` 和 `GET /connections`。只有手动切换模式时才发送 `PATCH /configs`。

## 项目结构

```text
src/lib.rs             连接增量计算和单测
main.cjs               控制接口、计量调度与 SQLite
preload.cjs            桌面窗口 IPC
app.jsx / data.js      三个视图与统计汇总
identity.jsx           应用短名与图标
package.py             双平台 ZIP 打包
docs/screenshots/      实机截图
```

## 统计口径与隐私

- 首次采样只建立基线。只统计采集期间的代理连接，排除直连和拒绝等连接。进程信息缺失时，macOS 会尝试按本机回环 TCP 端口查找进程。无法识别进程或检测到已知代理时，按服务域名推断并标注「域名推断」，其余保留为「未知应用」。
- v0.2.2 首次启动会按域名一次性归类历史「未知应用」流量。历史记录没有端口信息，无法还原原始进程。同日、同小时、同域名、同分类的上传和下载字节数分别累加。
- 两次快照之间结束的短连接、连接尾部和断线期间可能漏计。按本机采样时刻归入小时，超过 10 秒的断档重新建立基线。流量单位按十进制换算。
- 关闭窗口停止采集。未采集时段的零值不能证明没有用量。界面展示 14 天，数据库不会自动清理。
- 历史记录在 macOS 的 `~/Library/Application Support/Flux/usage.sqlite` 或 Windows 的 `%APPDATA%\Flux\usage.sqlite`。如需清空，退出 Flux 后移走该文件。不要公开分享原始数据库。

## 开源协议

按 [MIT](./LICENSE) 发布。感谢 [Mihomo](https://github.com/MetaCubeX/mihomo) 和 [Clash Verge Rev](https://github.com/clash-verge-rev/clash-verge-rev) 提供本地代理与连接信息。第三方组件遵循各自的许可协议。
