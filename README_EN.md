# Video One-Click Downloader (Chrome Extension)

Hover over any video and click **Download** to save it at the best available quality. Works on YouTube, X (Twitter), and other major sites.

> This repository contains only the **browser extension source**. Downloads are powered by a local desktop program, [TurboDL](https://github.com/yt-dlp/yt-dlp) (bundled yt-dlp / ffmpeg engine), which must be running.

[简体中文文档](README.md)

## Features

- **Hover to download** — A red "Download" button appears on the video; one click saves at the best quality. No link copying.
- **Shadow DOM support** — Recursively traverses shadow roots to find videos, including YouTube's deeply nested Shadow DOM.
- **X.com specific handling** — Normalizes `/status/ID/video/1?t=7` to `/i/status/ID`, and extracts `video.twimg.com` direct URLs from the page's network records for timeline videos.
- **Cookie forwarding** — Passes the current site's cookies to the local engine so login-required videos can be downloaded.
- **Chinese UI** — Buttons, toasts, and popup are all in Chinese; the popup shows the desktop program's connection status and lets you toggle the button.
- **No style pollution** — The button lives in a closed Shadow DOM, immune to the page's CSS.
- **Fullscreen support** — The button re-attaches to the fullscreen element automatically.

## Files

```
.
├── manifest.json   # MV3 extension manifest
├── content.js      # Content script: find videos, hover button, X URL extraction & normalization
├── background.js   # Service worker: talks to the local TurboDL API, attaches cookies
├── popup.html      # Toolbar popup UI
├── popup.js        # Popup logic: status check, toggle
├── icon.svg        # Extension icon (SVG vector)
└── README_EN.md    # This document
```

## Installation

### 1. Get the desktop downloader running

Download and run TurboDL, a yt-dlp-based local HTTP service listening on `http://127.0.0.1:47321`. Keep it running while downloading.

> The full Windows package (TurboDL.exe + ffmpeg + node + this extension) is available under [Releases](https://github.com/xkyy888/video-one-click-download/releases).

### 2. Load the extension

1. Open Chrome / Edge and navigate to `chrome://extensions` (`edge://extensions` on Edge).
2. Turn on **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select this repository's root folder.
4. A red download icon appears in the toolbar — installation is complete.

### 3. Usage

Open a YouTube / X video page → hover over the video → click the floating **Download** button → check progress in the desktop program.

> If you see "desktop program not running", start TurboDL first. A green dot in the popup means it is connected.

## How it works

```
Page video (Shadow DOM)
      │  hover → floating "Download" button
      ▼
content.js  builds payload (url / media_url / quality / referer)
      │  chrome.runtime.sendMessage
      ▼
background.js  attaches current site cookies
      │  POST http://127.0.0.1:47321/download  (X-TurboDL: 1)
      ▼
TurboDL desktop engine  → yt-dlp download → saved locally
```

## License

MIT License. For personal study and technical exchange only. Please respect the terms of service of target websites and local laws.
