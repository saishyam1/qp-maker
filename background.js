// Download PDF: render the tab (with the paper open) to a PDF using Chrome's
// own print engine, then save it straight to Downloads as "<Subject>.pdf".
// Uses the debugger API for Page.printToPDF. While it runs, Chrome shows a
// brief "started debugging this browser" bar.
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg?.type !== "qpm-download" || !sender.tab?.id) return;
  savePdf(sender.tab.id, msg.name, msg.footer)
    .then(() => reply({ ok: true }))
    .catch((e) => reply({ ok: false, error: String(e?.message || e) }));
  return true; // reply asynchronously
});

async function savePdf(tabId, name, footer) {
  const target = { tabId };
  await chrome.debugger.attach(target, "1.3");
  let data;
  try {
    ({ data } = await chrome.debugger.sendCommand(target, "Page.printToPDF", {
      printBackground: true, // keep the green / red answer colours
      preferCSSPageSize: true, // A4 and margins from the page's @page rule
      paperWidth: 8.27, // A4 fallback, in inches
      paperHeight: 11.69,
      // Page numbers in the bottom margin: "<name> · Page 2 of 6".
      displayHeaderFooter: !!footer,
      headerTemplate: "<span></span>",
      footerTemplate: footer || "<span></span>",
    }));
  } finally {
    await chrome.debugger.detach(target).catch(() => {});
  }
  await chrome.downloads.download({
    url: "data:application/pdf;base64," + data,
    filename: `${name}.pdf`,
    conflictAction: "uniquify", // "Computer Networks (1).pdf" if it exists
    saveAs: false,
  });
}
