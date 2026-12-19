const dot = document.getElementById("dot");
const status = document.getElementById("status");
const sw = document.getElementById("sw");

chrome.storage.sync.get({ showButton: true }, s => { sw.checked = s.showButton !== false; });
sw.addEventListener("change", () => chrome.storage.sync.set({ showButton: sw.checked }));

chrome.runtime.sendMessage({ type: "status" }, res => {
  if (res && res.ok) {
    dot.className = "dot on";
    status.textContent = "桌面程序已连接，可以下载";
  } else {
    dot.className = "dot";
    status.textContent = "桌面程序未运行，请先打开 TurboDL";
  }
});
