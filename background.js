// 一键下载插件后台：把页面交给桌面 TurboDL 的 yt-dlp 引擎下载。
const PORT = 47321;

async function api(path, body) {
  const res = await fetch(`http://127.0.0.1:${PORT}${path}`, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", "X-TurboDL": "1" },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

async function quickDownload(p) {
  const body = {
    url: p.url,
    quality: "best",
    mode: p.mode || "auto",
    media_url: p.media_url && /^https?:/i.test(p.media_url) ? p.media_url : null,
    title: p.title || null,
    referer: p.referer || null,
    user_agent: navigator.userAgent,
  };
  // 带上当前站点 cookies，便于下载需要登录的视频
  try {
    const cs = await chrome.cookies.getAll({ url: p.url });
    if (cs.length) {
      body.cookies = cs.map(c => ({
        domain: c.domain, name: c.name, value: c.value, path: c.path,
        secure: !!c.secure, expirationDate: c.expirationDate || 0,
      }));
    }
  } catch (_) {}
  try {
    const r = await api("/download", body);
    return r && r.ok ? { ok: true } : { ok: false, error: (r && r.error) || "error" };
  } catch (e) {
    return { ok: false, error: "not_running" };
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "quickDownload") { quickDownload(msg.payload).then(sendResponse); return true; }
  if (msg.type === "status") {
    api("/status").then(r => sendResponse({ ok: true, ...r })).catch(() => sendResponse({ ok: false }));
    return true;
  }
});
