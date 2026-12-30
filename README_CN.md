# GlassMemo

<p align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="96" height="96" alt="GlassMemo Icon" />
</p>

<p align="center">
  <strong>轻量级 macOS &amp; Windows 双端毛玻璃桌面日计划备忘录与提醒工具</strong><br/>
  平时安静贴合桌面，切到其他软件时自动进入半透明玻璃化状态，同时保持待办清晰可读。
</p>

<p align="center">
  <a href="./README.md">English</a> ·
  <a href="https://github.com/YingxiaYE/GlassMemo/releases">下载安装包 (Releases)</a> ·
  <a href="./assets/demo-zh.mp4">高清视频 (中文)</a> ·
  <a href="./assets/demo-en.mp4">HD Video (EN)</a>
</p>

<p align="center">
  <img src="./assets/demo-zh.gif" alt="GlassMemo 功能概览演示" width="840" />
</p>

---

## 核心特性

- **桌面贴合 ↔ 一键置顶悬浮**：默认安静贴合在桌面层，不打扰日常操作；点击右上角 **图钉图标** 即可一键切换为「置顶悬浮常驻模式」。
- **失焦玻璃化动画（待办清晰可读）**：基于 macOS 原生 Vibrancy 与 Windows 原生 Acrylic/Blur 毛玻璃材质。当你打开或切换到其他软件时，卡片平滑过渡到半透明玻璃态并淡化次要控件，**To-Do 内容与时间依然清晰可读**；鼠标移回即可瞬间唤醒。
- **每日计划 & 一键顺延**：支持按天记录、`<` / `>` 快速切换日期、跨天自动切回今日，以及一键将此前未完成事项顺延到今天。
- **准点系统提醒**：为事项绑定提醒时间（内置 `+10分 / +30分 / +1小时` 快捷选项），到点触发 macOS / Windows 原生系统通知，同时卡片边框柔光唤醒并支持一键完成或延迟 5 分钟。
- **四边自由缩放比例**：支持鼠标从任意边缘与四角实时拖拽缩放，自由调整成你喜欢的宽条、竖栏或小方框比例。
- **双语界面 & 纯本地轻量存储**：内置 **中 / EN** 一键切换、系统托盘常驻、纯本地 JSON 存储，无账号、无云端追踪、内存占用极低。

---

## 功能概览视频

- 中文功能概览：[`assets/demo-zh.mp4`](./assets/demo-zh.mp4)
- English Overview：[`assets/demo-en.mp4`](./assets/demo-en.mp4)

---

## 下载安装

前往 [**GitHub Releases**](https://github.com/YingxiaYE/GlassMemo/releases) 下载对应系统的安装包：

- **macOS（Apple Silicon M 系列）**：`GlassMemo_*_aarch64.dmg`
- **macOS（Intel 芯片）**：`GlassMemo_*_x64.dmg`
- **Windows 10 / 11**：`GlassMemo_*_x64-setup.exe` 或 `.msi`

> **macOS 首次打开提示**：由于开源版未做商业公证，首次打开时可右键点击 `GlassMemo.app` 选择「打开」（或在「系统设置 → 隐私与安全性」中点击「仍要打开」）。

---

## 从源码构建

### 环境要求
- [Node.js](https://nodejs.org/) (v20+)
- [Rust](https://rustup.rs/) (stable)
- [Tauri v2 系统依赖](https://v2.tauri.app/start/prerequisites/)

### 本地运行与打包
```bash
git clone https://github.com/YingxiaYE/GlassMemo.git
cd GlassMemo
npm install

# 开发模式运行
npm run tauri dev

# 打包当前平台安装包（macOS 生成 .dmg / Windows 生成 .exe 与 .msi）
npm run tauri build
```

---

## 技术栈
- **跨端框架与原生能力**：[Tauri v2](https://v2.tauri.app/) (Rust) + `window-vibrancy` + `tauri-plugin-notification`
- **前端界面**：TypeScript + Vite + 原生 CSS 毛玻璃动效

---

## 开源协议
[MIT](./LICENSE) © 2026 [YingxiaYE](https://github.com/YingxiaYE)
