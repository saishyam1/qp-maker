// Popup: one setting (the floating button) and a "Make question paper" action
// that works on the score checker's view_score page.
const SCORE_HOST = /^score-checker-[\w.-]+\.run\.app$/i;
const make = document.getElementById("make");
const showButton = document.getElementById("showButton");

chrome.storage.local.get({ showButton: true }, (v) => (showButton.checked = v.showButton));
showButton.addEventListener("change", () => chrome.storage.local.set({ showButton: showButton.checked }));

(async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  let host = "";
  try { host = new URL(tab?.url || "").hostname; } catch {}
  if (!SCORE_HOST.test(host)) return;
  make.disabled = false;
  make.textContent = "Make question paper";
  make.addEventListener("click", async () => {
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => window.__qpmOpen && window.__qpmOpen(),
      });
      window.close();
    } catch (e) {
      make.textContent = "Couldn't open — reload the page and retry";
      console.warn("[QP Maker]", e);
    }
  });
})();
