# GlassMemo

<p align="center">
  <img src="src-tauri/icons/128x128@2x.png" width="96" height="96" alt="GlassMemo Icon" />
</p>

<p align="center">
  <strong>A lightweight, frosted-glass desktop daily memo &amp; reminder widget for macOS &amp; Windows.</strong><br/>
  Quietly stays on your desktop, fades into translucent frosted glass when you switch apps, and keeps your daily plans readable at a glance.
</p>

<p align="center">
  <a href="./README_CN.md">简体中文</a> ·
  <a href="https://github.com/YingxiaYE/GlassMemo/releases">Download Releases</a> ·
  <a href="./assets/demo-en.mp4">HD Video (EN)</a> ·
  <a href="./assets/demo-zh.mp4">高清视频 (中文)</a>
</p>

<p align="center">
  <img src="./assets/demo-en.gif" alt="GlassMemo Feature Overview" width="840" />
</p>

---

## Features

- **Desktop-Attached & One-Click Pin**: Sits quietly on your desktop layer by default; click the top-right **Pin** icon anytime to float always-on-top over other windows.
- **Unfocused Glassmorphism Animation**: Powered by native macOS Vibrancy (`NSVisualEffectView`) and Windows Acrylic/Blur. When you switch to another app, the card smoothly transitions into a translucent frosted-glass state while keeping your to-do text sharp and readable. Hover or click to wake instantly.
- **Daily Plans & Smart Carry-Over**: Organize tasks by day, switch dates with `<` / `>`, and carry over unfinished tasks from earlier days with one click.
- **Timely Reminders**: Attach reminder times (with `+10m` / `+30m` / `+1h` quick presets) to trigger native macOS & Windows notifications plus a soft glowing highlight on the card.
- **Free Live Resizing & Positioning**: Resize smoothly from any edge or corner to fit your preferred aspect ratio, and drag anywhere on the header to reposition.
- **Bilingual UI & Local-First Privacy**: Built-in **English / 中文** switcher, system tray controls, and 100% local JSON storage—no accounts, no cloud tracking, ultra-low memory footprint.

---

## Overview Videos

- English Overview: [`assets/demo-en.mp4`](./assets/demo-en.mp4)
- 中文功能概览: [`assets/demo-zh.mp4`](./assets/demo-zh.mp4)

---

## Installation

Download the latest installer from [**GitHub Releases**](https://github.com/YingxiaYE/GlassMemo/releases):

- **macOS (Apple Silicon)**: `GlassMemo_*_aarch64.dmg`
- **macOS (Intel)**: `GlassMemo_*_x64.dmg`
- **Windows 10 / 11**: `GlassMemo_*_x64-setup.exe` or `.msi`

> **macOS note**: Since releases are open-source and ad-hoc signed, on first launch you may right-click `GlassMemo.app` → **Open** (or allow it in *System Settings → Privacy & Security*).

---

## Build from Source

### Prerequisites
- [Node.js](https://nodejs.org/) (v20+)
- [Rust](https://rustup.rs/) (stable)
- Platform prerequisites for [Tauri v2](https://v2.tauri.app/start/prerequisites/)

### Run & Build
```bash
git clone https://github.com/YingxiaYE/GlassMemo.git
cd GlassMemo
npm install

# Run in development mode
npm run tauri dev

# Build production installer (.dmg on macOS / .exe & .msi on Windows)
npm run tauri build
```

---

## Tech Stack
- **Shell & Native APIs**: [Tauri v2](https://v2.tauri.app/) (Rust) + `window-vibrancy` + `tauri-plugin-notification`
- **Frontend**: TypeScript + Vite + Zero-framework CSS Glassmorphism

---

## License
[MIT](./LICENSE) © 2026 [YingxiaYE](https://github.com/YingxiaYE)
