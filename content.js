// 视频一键下载：鼠标移到视频上 → 出现"下载"按钮 → 点一下按最高画质下载。
// 关键：递归穿透 Shadow DOM 找视频（YouTube 的视频藏在多层 shadow root 里）。
(() => {
  if (window.__oneClickDl) return;
  window.__oneClickDl = true;

  const MIN_W = 180, MIN_H = 96, EDGE = 12;
  let enabled = true, target = null, busy = false, hideTimer = null, overUI = false, raf = 0;

  try {
    chrome.storage.sync.get({ showButton: true }, s => { enabled = s.showButton !== false; });
    chrome.storage.onChanged.addListener(c => {
      if (c.showButton) { enabled = c.showButton.newValue !== false; if (!enabled) hideNow(); }
    });
  } catch (_) {}

  // ---- overlay：closed shadow DOM，避免被网页样式干扰 ----
  const host = document.createElement("div");
  host.style.cssText = "all:initial;position:fixed;top:0;left:0;width:0;height:0;z-index:2147483647;";
  const root = host.attachShadow({ mode: "closed" });
  root.innerHTML = `
    <style>
      :host { all: initial; }
      * { box-sizing: border-box; font-family: "Microsoft YaHei", "Segoe UI", Arial, sans-serif; }
      .btn { position: fixed; display: none; align-items: center; gap: 6px; height: 38px;
        padding: 0 15px 0 11px; border: 0; border-radius: 19px; cursor: pointer; color: #fff;
        font-size: 13px; font-weight: 700; white-space: nowrap; user-select: none;
        background: linear-gradient(135deg,#ff7a45,#f0325f); box-shadow: 0 4px 18px rgba(0,0,0,.45);
        opacity: .92; transition: opacity .15s, transform .15s; }
      .btn.show { display: flex; }
      .btn:hover { opacity: 1; transform: translateY(-1px); }
      .btn.busy { opacity: .6; pointer-events: none; }
      .btn svg { width: 17px; height: 17px; flex: none; }
      .toast { position: fixed; display: none; z-index: 2147483647; left: 50%; bottom: 28px;
        transform: translateX(-50%); padding: 11px 18px; border-radius: 10px; color: #fff;
        font-size: 13px; background: #1f2937; box-shadow: 0 8px 24px rgba(0,0,0,.45);
        max-width: 82vw; text-align: center; }
      .toast.show { display: block; }
      .toast.ok { background: #0f766e; }
      .toast.err { background: #b91c1c; }
    </style>
    <button class="btn" type="button" title="点击立即下载最高画质">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 3v12M7 11l5 5 5-5M4 21h16"/></svg><span class="lab">下载</span>
    </button>
    <div class="toast"></div>`;
  const btn = root.querySelector(".btn");
  const lab = root.querySelector(".lab");
  const toastEl = root.querySelector(".toast");

  function mount() {
    const fs = document.fullscreenElement;
    const parent = fs && fs !== document.documentElement && !(fs instanceof HTMLVideoElement) ? fs : document.documentElement;
    if (host.parentNode !== parent) parent.appendChild(host);
  }
  mount();

  function visible(v) {
    if (!v || !v.isConnected) return false;
    const r = v.getBoundingClientRect();
    if (r.width < MIN_W || r.height < MIN_H) return false;
    const cs = getComputedStyle(v);
    return cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity !== 0;
  }

  // ---- 递归收集所有 shadow root 里的 video ----
  function collect(node, out, seen, depth) {
    if (!node || depth > 16) return;
    let found = [];
    try { found = node.querySelectorAll("video"); } catch (_) {}
    for (const v of found) if (!seen.has(v)) { seen.add(v); out.push(v); }
    let all = [];
    try { all = node.querySelectorAll("*"); } catch (_) {}
    for (const el of all) {
      if (el.shadowRoot && !seen.has(el.shadowRoot)) {
        seen.add(el.shadowRoot);
        collect(el.shadowRoot, out, seen, depth + 1);
      }
    }
  }
  function allVideos() {
    const out = [], seen = new Set();
    collect(document, out, seen, 0);
    return out.filter(visible);
  }

  function place() {
    if (!target || !visible(target)) { hideNow(); return; }
    const r = target.getBoundingClientRect();
    const w = btn.offsetWidth || 88;
    let left = r.right - w - EDGE, top = r.top + EDGE;
    left = Math.max(4, Math.min(left, innerWidth - w - 4));
    top = Math.max(4, Math.min(top, innerHeight - 46));
    btn.style.left = left + "px";
    btn.style.top = top + "px";
  }
  function show(v) {
    if (!enabled || busy) return;
    mount(); target = v; btn.classList.add("show"); place();
    clearTimeout(hideTimer);
  }
  function hideNow() { clearTimeout(hideTimer); overUI = false; btn.classList.remove("show"); target = null; }
  function hideSoon() {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { if (!overUI) { btn.classList.remove("show"); target = null; } }, 2200);
  }

  // ---- 命中视频：优先用事件的 composedPath（可穿透 shadow DOM），再回退坐标 ----
  function videoAtPoint(x, y, path) {
    if (path) {
      for (const n of path) {
        if (n instanceof HTMLVideoElement && visible(n)) return n;
      }
    }
    let best = null, area = 0;
    for (const v of allVideos()) {
      const r = v.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom && r.width * r.height > area) {
        best = v; area = r.width * r.height;
      }
    }
    return best;
  }

  document.addEventListener("mousemove", e => {
    if (raf) return;
    const x = e.clientX, y = e.clientY;
    let path = null;
    try { path = e.composedPath(); } catch (_) {}
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (overUI) return;
      const v = videoAtPoint(x, y, path);
      if (v) show(v); else if (target) hideSoon();
    });
  }, { passive: true, capture: true });

  ["play", "loadedmetadata"].forEach(ev => document.addEventListener(ev, e => {
    if (e.target instanceof HTMLVideoElement && visible(e.target)) show(e.target);
  }, true));

  addEventListener("scroll", () => target && place(), { passive: true, capture: true });
  addEventListener("resize", () => target && place());
  document.addEventListener("fullscreenchange", () => { mount(); setTimeout(() => target && place(), 250); });

  btn.addEventListener("mouseenter", () => { overUI = true; clearTimeout(hideTimer); });
  btn.addEventListener("mouseleave", () => { overUI = false; hideSoon(); });
  btn.addEventListener("mousedown", e => { e.preventDefault(); e.stopPropagation(); });

  // ---- X.com 辅助：从页面网络记录里找视频真实直链（时间流里的视频 currentSrc 常是 blob:）----
  function findXMediaUrl() {
    try {
      const entries = performance.getEntriesByType("resource").map(e => e.name).filter(Boolean);
      const pats = [
        /https?:\/\/video\.twimg\.com\/[^\s"'<>]*?\.m3u8[^\s"'<>]*/i,
        /https?:\/\/video\.twimg\.com\/[^\s"'<>]*?\.mp4[^\s"'<>]*/i,
      ];
      for (const pat of pats) {
        for (let i = entries.length - 1; i >= 0; i--) {
          const m = entries[i].match(pat);
          if (m) return m[0];
        }
      }
    } catch (_) {}
    return null;
  }
  // X 推文页：把 /status/数字/video/1?t=7 规范化为 /i/status/数字（yt-dlp 只认这种）
  function normalizeXUrl(href) {
    const m = href.match(/\/(?:i\/web\/)?status\/(\d+)/);
    return m ? ("https://x.com/i/status/" + m[1]) : href.split("?")[0];
  }

  btn.addEventListener("click", async e => {
    e.preventDefault(); e.stopPropagation();
    if (busy || !target) return;
    busy = true; btn.classList.add("busy"); lab.textContent = "提交中…";
    let src = "";
    try { src = target.currentSrc || target.src || ""; } catch (_) {}
    const host = location.hostname;
    const isYT = /(^|\.)youtube\.com$|(^|\.)youtube-nocookie\.com$|(^|\.)youtu\.be$/.test(host);
    const isX = /(^|\.)x\.com$|(^|\.)twitter\.com$/.test(host);
    let pageUrl = location.href;
    if (isX) pageUrl = normalizeXUrl(location.href);
    let mediaUrl = /^https?:/i.test(src) && !isYT ? src : null;
    if (isX && (!mediaUrl || /^blob:/i.test(src))) {
      mediaUrl = findXMediaUrl() || (/^https?:/i.test(src) ? src : null);
    }
    const payload = {
      url: pageUrl,
      media_url: mediaUrl,
      quality: "best",
      mode: isYT || isX ? "single" : "auto",
      title: document.title,
      referer: location.href,
    };
    try {
      const res = await chrome.runtime.sendMessage({ type: "quickDownload", payload });
      if (res && res.ok) { toast("已开始下载，可在桌面程序查看进度", true); lab.textContent = "已提交 ✓"; }
      else {
        const err = res && res.error;
        toast(err === "not_running" ? "请先打开桌面下载程序 TurboDL" : ("下载失败：" + (err || "未知错误")), false);
        lab.textContent = "重试";
      }
    } catch (_) { toast("插件连接已断开，请刷新页面重试", false); lab.textContent = "重试"; }
    setTimeout(() => { busy = false; btn.classList.remove("busy"); lab.textContent = "下载"; }, 1800);
  });

  let toastTimer = null;
  function toast(text, ok) {
    mount();
    toastEl.textContent = text;
    toastEl.className = "toast show " + (ok ? "ok" : "err");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.className = "toast"; }, 3400);
  }

  try {
    chrome.runtime.onMessage.addListener(msg => {
      if (msg && msg.type === "toast" && window.top === window) toast(msg.text, msg.ok);
    });
  } catch (_) {}
})();
