# 视频一键下载（Chrome 扩展）

[English](README_EN.md)

鼠标移到视频上点一下「下载」，立即按最高画质保存。支持 YouTube、X（Twitter）等主流网站。

> 本仓库只包含**浏览器扩展源码**。下载由本地桌面程序 [TurboDL](https://github.com/yt-dlp/yt-dlp) 驱动（内置 yt-dlp / ffmpeg 引擎），需保持其运行。

## 功能特性

- **悬停即现**：鼠标移到视频上，右上角浮出红色「下载」按钮，点击即下载，无需复制任何链接。
- **穿透 Shadow DOM**：递归查找视频节点，兼容 YouTube 多层 Shadow Root 结构。
- **X.com 专适配**：自动把 `/status/ID/video/1?t=7` 规范化为 `/i/status/ID`；时间流视频自动从页面网络记录中提取 `video.twimg.com` 直链。
- **带 Cookie 下载**：把当前站点 Cookie 一并传给本地引擎，可下载需要登录的视频。
- **中文界面**：按钮、提示、弹窗全部中文；弹窗可实时显示桌面程序连接状态，并可一键开关按钮。
- **无样式污染**：按钮挂在 closed Shadow DOM 中，不会被网页 CSS 干扰。
- **全屏支持**：全屏播放时按钮自动挂载到全屏元素上。

## 文件结构

```
.
├── manifest.json   # MV3 扩展清单
├── content.js      # 内容脚本：找视频、悬停按钮、X 直链提取与 URL 规范化
├── background.js   # Service Worker：与本地 TurboDL API 通信、附带 Cookie
├── popup.html      # 工具栏弹窗界面
├── popup.js        # 弹窗逻辑：状态检测、开关
├── icon.svg        # 扩展图标（SVG 矢量，替代二进制 PNG）
└── README.md
```

## 安装方法

### 1. 准备桌面下载程序

下载并运行 TurboDL（基于 yt-dlp 的本地 HTTP 服务），它会监听 `http://127.0.0.1:47321`。保持程序运行。

### 2. 加载扩展

1. 打开 Chrome / Edge，地址栏输入 `chrome://extensions`（Edge 为 `edge://extensions`）。
2. 右上角打开「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择本仓库根目录。
4. 工具栏出现红色下载图标即安装成功。

### 3. 使用

打开 YouTube / X 等视频页面 → 鼠标移到视频上 → 点浮出的「下载」按钮 → 在桌面程序查看进度。

> 若提示「桌面程序未运行」，请先启动 TurboDL；弹窗中的绿点表示已连接。

## 工作原理

```
页面视频 (Shadow DOM)
      │  hover → 浮出「下载」按钮
      ▼
content.js  构造 payload（url / media_url / quality / referer）
      │  chrome.runtime.sendMessage
      ▼
background.js  附加当前站点 Cookie
      │  POST http://127.0.0.1:47321/download  (X-TurboDL: 1)
      ▼
TurboDL 桌面引擎  → yt-dlp 下载 → 保存到本地
```

## 许可

MIT License。仅供个人学习与技术交流使用，请遵守目标网站的服务条款与当地法律。
