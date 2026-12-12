// QP Maker website: paste the score checker page (or open a saved copy) and
// get the question paper. Everything happens in this tab; nothing is uploaded.
// The paper itself is built by content.js, the same code the extension uses.
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const src = $("#qpm-src");
  const status = $("#status");

  const say = (msg, kind = "") => {
    status.textContent = msg;
    status.className = "status " + kind;
  };

  window.QPM_WEB.make = (html) => make(html);
  window.QPM_WEB.onClose = () => {
    say("");
    $("#drop").focus();
  };

  // Clipboard and saved-page HTML is untrusted: keep the markup, drop
  // anything that could run or reach out on its own.
  const MATH_WRAP = "mjx-container, .MathJax_Display, .MathJax, .MathJax_SVG_Display, .MathJax_SVG, .katex-display, .katex";
  const clean = (doc, base) => {
    // MathJax / KaTeX keep a MathML copy of every formula; browsers render
    // MathML natively, so use it in place of the copied (font-less) output.
    $$("math", doc).forEach((m) => {
      let w = m.closest(MATH_WRAP);
      if (!w) return;
      while (w.parentElement?.closest(MATH_WRAP)) w = w.parentElement.closest(MATH_WRAP);
      const block = w.matches(".MathJax_Display, .MathJax_SVG_Display, .katex-display") ||
        w.getAttribute("display") === "true";
      if (block) m.setAttribute("display", "block");
      [m, ...$$("*", m)].forEach((e) => e.removeAttribute("style"));
      w.replaceWith(m);
    });
    $$(".MathJax_Preview, mjx-assistive-mml, .MJX_Assistive_MathML", doc).forEach((e) => e.remove());

    $$("script, style, link, meta, base, iframe, frame, object, embed, form, input, textarea, select, video, audio", doc)
      .forEach((e) => e.remove());
    $$("*", doc).forEach((e) => {
      for (const a of [...e.attributes]) {
        const n = a.name.toLowerCase(), v = a.value.trim().toLowerCase();
        if (n.startsWith("on") || n === "srcset" || n === "contenteditable" ||
          (/^(href|src|xlink:href|action|formaction)$/.test(n) && /^(javascript|vbscript|data:text)/.test(v)))
          e.removeAttribute(a.name);
      }
      if (e.tagName === "A") e.removeAttribute("href");
    });
    // Relative image links point at the score checker, including the real
    // address a not-yet-loaded picture keeps in data-src.
    if (base) $$("img", doc).forEach((img) => {
      for (const a of ["src", "data-src", "data-lazy-src", "data-original", "data-url"]) {
        const v = img.getAttribute(a);
        if (v && !/^(data|blob):/i.test(v)) try { img.setAttribute(a, new URL(v, base).href); } catch {}
      }
    });
    return doc.body;
  };

  const make = (html) => {
    if (!html || !html.trim()) {
      say("Nothing to paste. Copy the score checker page first (Ctrl/⌘ + A, then Ctrl/⌘ + C).", "error");
      return;
    }
    const doc = new DOMParser().parseFromString(html, "text/html");
    // Where the page came from: a saved page says so; a copied one still
    // holds links back to the score checker (e.g. its logout link).
    const saved = html.match(/<!--\s*saved from url=\(\d+\)(\S+?)\s*-->/i)?.[1] ||
      $$("a[href], img[src]", doc).map((e) => e.getAttribute("href") || e.getAttribute("src"))
        .find((u) => /^https:\/\/score-checker-[\w.-]+\.run\.app\//i.test(u || ""));
    const body = clean(doc, saved);
    src.replaceChildren(...body.childNodes);
    const paper = window.__qpmOpen(src);
    if (!paper) {
      say("Couldn't find the question table. Open “Question-Wise Response” in the New UI, select the whole page, copy and try again.", "error");
      return;
    }
    say("");
  };

  // Paste anywhere on the page.
  document.addEventListener("paste", (e) => {
    if ($("#qpm-paper")) return;
    const dt = e.clipboardData;
    const html = dt.getData("text/html");
    e.preventDefault();
    if (!html && dt.getData("text/plain").trim()) {
      say("That paste was plain text. Copy from the page in Chrome or Edge (Ctrl/⌘ + A, then Ctrl/⌘ + C) so the layout comes with it.", "error");
      return;
    }
    make(html);
  });

  // Or open a saved page ("Save Page As…" → .html).
  const readFile = (file) => {
    if (!file) return;
    if (!/\.html?$/i.test(file.name) && file.type !== "text/html") {
      say("Choose a .html file: the score checker page saved with Ctrl/⌘ + S.", "error");
      return;
    }
    file.text().then(make);
  };
  $("#file").addEventListener("change", (e) => {
    readFile(e.target.files[0]);
    e.target.value = "";
  });
  const drop = $("#drop");
  ["dragenter", "dragover"].forEach((t) => document.addEventListener(t, (e) => {
    e.preventDefault();
    drop.classList.add("over");
  }));
  ["dragleave", "drop"].forEach((t) => document.addEventListener(t, (e) => {
    e.preventDefault();
    if (t === "drop" || !e.relatedTarget) drop.classList.remove("over");
    if (t === "drop") readFile(e.dataTransfer.files[0]);
  }));

  // Show the right shortcut keys.
  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  $$(".mod").forEach((k) => (k.textContent = mac ? "⌘" : "Ctrl"));
})();
