/* QP Maker: turn the score checker's "Question-Wise Response" table into
   a question paper in the official released-paper layout:
     Question Number : N Question Id : … Question Type : MCQ
     Correct Marks : 4
     Question Label : Multiple Choice Question
     <question>
     Options :
     6406537134536. ✔ <option>      (green = correct, red ✖ = incorrect)
   Nothing about the student is kept: no roll number, exam code, "Your answer",
   scores, results or remarks. Toggles hide the answer key or the IDs.
   The score page itself is never changed: the paper is built from clones. */
(() => {
  "use strict";
  if (window.__qpmLoaded) return;
  window.__qpmLoaded = true;

  const SCORE_HOST = /^score-checker-[\w.-]+\.run\.app$/i;
  if (!SCORE_HOST.test(location.hostname)) return;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const norm = (s) => (s || "").replace(/\s+/g, " ").trim();

  const ID_RE = /^\d{10,}\s*:/; // "6406538135003 : Yes"
  const ID_ANY = /\d{10,}\s*:/g;
  const DECL_RE = /QUESTION PAPER FOR THE SUBJECT/i;
  const ACCEPTED_RE = /^accepted answers?/i;
  const BADGE_RE = /^(your answer|your response|selected|correct answer|correct option)$/i;
  const MATH = "mjx-container, .MathJax, .MathJax_Display, .MathJax_SVG, .katex, .katex-display, math";
  const ICONS = "[class*='bi-'], [class*='fa-'], .material-icons, .material-symbols-outlined";
  const inMath = (el) => !!el.closest?.(MATH);

  // ── Find the response table ─────────────────────────────────────────────
  const headerCells = (table) => {
    const row = table.tHead?.rows[0] || table.rows[0];
    return row ? [...row.cells].map((c) => norm(c.textContent).toLowerCase()) : [];
  };
  const findTable = () =>
    $$("table").find((t) => {
      const h = headerCells(t);
      return h.includes("question") && h.some((x) => x.startsWith("answer"));
    });

  // A comprehension passage is a row of its own: one wide cell with a
  // "Comprehension" badge and the passage, and no marks or answer columns.
  const isPassageRow = (tr) =>
    tr.classList.contains("qwr-comprehension") ||
    (tr.cells.length <= 2 && /^comprehension\b/i.test(norm(tr.cells[1]?.textContent)));

  // The "Previous UI" table (hidden or not) lists each question's correct
  // option IDs. Used when the New UI doesn't mark which option is correct.
  const previousKey = () => {
    const key = {};
    $$("table").forEach((t) => {
      const h = headerCells(t);
      const qi = h.indexOf("question id"), ci = h.findIndex((x) => x.startsWith("correct option"));
      if (qi < 0 || ci < 0) return;
      [...t.rows].forEach((tr) => {
        const q = norm(tr.cells[qi]?.textContent);
        const ids = norm(tr.cells[ci]?.textContent).match(/\d{10,}/g);
        if (/^\d{6,}$/.test(q) && ids) key[q] = ids;
      });
    });
    return key;
  };

  const readRows = (table) => {
    const h = headerCells(table);
    const col = (pred) => h.findIndex(pred);
    const ii = col((x) => x === "id"), qi = h.indexOf("question");
    const mi = col((x) => x.startsWith("mark")), ai = col((x) => x.startsWith("answer"));
    const ri = col((x) => x.startsWith("result"));
    const si = col((x) => x.startsWith("score"));
    const txt = (tr, i) => (i >= 0 ? norm(tr.cells[i]?.textContent) : "");
    const key = previousKey();
    return [...table.rows]
      .filter((tr) => tr.cells[qi]?.tagName === "TD")
      .map((tr) => {
        const qid = (txt(tr, ii).match(/\d{6,}/) || [""])[0];
        if (isPassageRow(tr)) {
          const td = tr.cells[qi];
          return { cell: $(".qwr-passage, .qp-content", td) || td, qid, marks: null,
            type: "COMPREHENSION", answerIds: [], keyIds: [], resultCorrect: false };
        }
        const m = txt(tr, mi).match(/([\d.]+)\s*([A-Za-z_]+)?/);
        return {
          cell: tr.cells[qi],
          qid,
          marks: m ? +m[1] : null,
          type: (m?.[2] || "").toUpperCase(),
          answerIds: txt(tr, ai).match(/\d{10,}/g) || [],
          keyIds: key[qid] || [],
          // Answered correctly: the result says so, or full marks were scored.
          resultCorrect: /^(c|correct)\b/i.test(txt(tr, ri)) ||
            (m && +m[1] > 0 && parseFloat(txt(tr, si)) >= +m[1]),
        };
      })
      .filter((r) => norm(r.cell.textContent) || r.cell.querySelector?.("img"));
  };

  // Exam details from the code in the page header, e.g. "26t3-ms3034q2-db2":
  // 2026, term 3, course MS3034, quiz 2. Only this code is read: the other
  // code next to it ("26T3Q2S2DS22F…") contains the roll number.
  const EXAM_NAME = { Q1: "Quiz 1", Q2: "Quiz 2", ET: "End Term", OPPE: "OPPE", OPPE1: "OPPE 1", OPPE2: "OPPE 2" };
  const examInfo = () => {
    const m = document.body.textContent.match(/\b(\d{2})t(\d)-([a-z]{2,4}\d{3,5})([a-z]+\d*)-/i);
    if (!m) return null;
    const exam = m[4].toUpperCase();
    return {
      key: m[0].toLowerCase(),
      year: 2000 + +m[1],
      term: +m[2],
      course: m[3].toUpperCase(),
      exam: EXAM_NAME[exam] || exam,
    };
  };

  // ── Helpers ─────────────────────────────────────────────────────────────
  // Deepest elements whose own text matches `re` (outside math).
  const deepest = (root, re) =>
    $$("*", root).filter(
      (e) => !inMath(e) && re.test(norm(e.textContent)) &&
        ![...e.children].some((c) => re.test(norm(c.textContent)))
    );

  const textNodes = (el) => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const out = [];
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  };

  // Option rows: the outermost element that holds exactly one "ID :".
  const optionRows = (root) => {
    const isRow = (e) => ID_RE.test(norm(e.textContent)) &&
      (e.textContent.match(ID_ANY) || []).length === 1;
    const rows = $$("*", root).filter(isRow);
    return rows.filter((e) => !rows.includes(e.parentElement));
  };

  // Is this (live) option row shown as correct? true / false / null (can't tell).
  const looksCorrect = (row) => {
    const cls = [row, ...$$("*", row)].map((e) => e.getAttribute("class") || "").join(" ");
    const txt = row.textContent;
    if (/[✗✘✖❌]/.test(txt) || /(danger|wrong|incorrect|bi-x|x-circle|fa-times|fa-xmark)/i.test(cls)) return false;
    if (/[✓✔✅]/.test(txt) || /(success|correct|check)/i.test(cls)) return true;
    const m = getComputedStyle(row).color.match(/\d+/g);
    if (m) {
      const [r, g, b] = m.map(Number);
      if (g > r + 50 && g > b + 20) return true;
      if (r > g + 80 && r > b + 80) return false;
    }
    return null;
  };

  // Remove the "Accepted answer" block and return the accepted value(s).
  const takeAccepted = (root) => {
    const found = [];
    const takeAfter = (node) => {
      let s = "";
      for (let n = node.nextSibling; n; ) { const nx = n.nextSibling; s += " " + n.textContent; n.remove(); n = nx; }
      return s;
    };
    deepest(root, ACCEPTED_RE).forEach((lab) => {
      if (!root.contains(lab)) return;
      let a = lab;
      while (a.parentElement && a.parentElement !== root &&
        ACCEPTED_RE.test(norm(a.parentElement.textContent))) a = a.parentElement;
      let val = norm(a.textContent).replace(/^accepted answers?\s*:?\s*/i, "");
      if (a === lab && !val) val = norm(takeAfter(a));
      if (val) found.push(val);
      a.remove();
    });
    textNodes(root)
      .filter((t) => ACCEPTED_RE.test(norm(t.nodeValue)))
      .forEach((t) => {
        if (!root.contains(t)) return;
        const val = norm(norm(t.nodeValue).replace(/^accepted answers?\s*:?\s*/i, "") + takeAfter(t));
        if (val) found.push(val);
        t.remove();
      });
    return found;
  };

  // Remove the leading "6406538135003 :" from an option row and return the ID,
  // even when the digits and the colon sit in different text nodes.
  const takeLeadingId = (row) => {
    let need = "digits", id = "";
    for (const tn of textNodes(row)) {
      let s = tn.nodeValue;
      if (need === "digits") {
        const m = s.match(/^\s*(\d{10,})/);
        if (!m) { if (s.trim()) return id; continue; }
        id = m[1];
        s = s.slice(m[0].length);
        need = "colon";
      }
      const m = s.match(/^\s*:?\s*/);
      s = s.slice(m[0].length);
      tn.nodeValue = s;
      if (s || m[0].includes(":")) return id;
    }
    return id;
  };

  const unwrap = (el) => el.replaceWith(...el.childNodes);
  const span = (cls, text) => {
    const s = document.createElement("span");
    s.className = cls;
    s.textContent = text;
    return s;
  };

  // Remove whitespace, <br> and empty blocks from the start and end of `el`.
  const isBlank = (n) =>
    (n.nodeType === 3 && !n.nodeValue.trim()) ||
    (n.nodeType === 1 && (n.tagName === "BR" ||
      (!norm(n.textContent) && !n.querySelector?.("img, svg, table, canvas, mjx-container, math") &&
        !/^(IMG|SVG|TABLE|CANVAS|MATH|MJX-CONTAINER)$/i.test(n.tagName))));
  const trimEdges = (el) => {
    while (el.firstChild && isBlank(el.firstChild)) el.firstChild.remove();
    while (el.lastChild && isBlank(el.lastChild)) el.lastChild.remove();
    const f = el.firstChild, l = el.lastChild;
    if (f?.nodeType === 3) f.nodeValue = f.nodeValue.replace(/^\s+/, "");
    if (l?.nodeType === 3) l.nodeValue = l.nodeValue.replace(/\s+$/, "");
    if (f?.nodeType === 1 && f.tagName !== "IMG") trimEdges(f);
    if (l?.nodeType === 1 && l !== f && l.tagName !== "IMG") trimEdges(l);
  };

  // Short-answer keys come as "0.79<sa_ans_sep>0.83": two numbers are an
  // accepted range ("0.79 to 0.83"); anything else is a list of answers.
  const formatAccepted = (s) => {
    const parts = s.split(/\s*<\s*sa_ans_sep\s*>\s*/i).map(norm).filter(Boolean);
    const num = /^-?\d+(\.\d+)?$/;
    if (parts.length === 2 && parts.every((p) => num.test(p)) && +parts[0] <= +parts[1])
      return `${parts[0]} to ${parts[1]}`;
    return parts.join(", ");
  };

  // ── Build one question (from a clone of its cell) ───────────────────────
  const buildQuestion = (r) => {
    // Which options are correct, read from the live page before cloning.
    const live = optionRows(r.cell);
    const flags = live.map(looksCorrect);
    // The option carrying the "Your answer" badge (used when it was right).
    const chosen = live.map((row) => deepest(row, /^your answer$/i).length > 0);
    const correct = flags.some((f) => f === true)
      ? flags.map((f) => f === true)
      : null; // decided per option ID below, if the result column allows

    const root = document.createElement("div");
    root.className = "qpm-stem";
    root.append(...r.cell.cloneNode(true).childNodes);
    $$("script, noscript, button, .MathJax_Preview", root).forEach((e) => e.remove());
    $$(ICONS, root).filter((e) => !inMath(e)).forEach((e) => e.remove());
    deepest(root, BADGE_RE).forEach((e) => e.remove());
    const accepted = takeAccepted(root);
    deepest(root, /^options:?$/i).forEach((e) => e.remove());

    // Strip page classes and colours outside math, so the page's own
    // highlighting can't leak into the paper.
    $$("*", root).filter((e) => !inMath(e)).forEach((e) => {
      e.removeAttribute("class");
      e.removeAttribute("id");
      ["color", "background", "background-color", "border-color", "font-weight"]
        .forEach((p) => e.style?.removeProperty(p));
    });

    // Lift the options out of the stem into their own list.
    const opts = optionRows(root).map((row, i) => {
      $$("svg", row).filter((e) => !inMath(e)).forEach((e) => e.remove());
      $$("b, strong", row).filter((e) => !inMath(e)).forEach(unwrap);
      const id = takeLeadingId(row);
      let ok = correct ? correct[i] : null;
      if (ok === null && r.keyIds.length) ok = r.keyIds.includes(id);
      if (ok === null && r.resultCorrect && (r.answerIds.length || chosen.some(Boolean)))
        ok = r.answerIds.includes(id) || chosen[i];
      const body = document.createElement("span");
      body.className = "qpm-otext";
      body.append(...row.childNodes);
      row.remove();
      return { id, ok, body };
    });

    // Tick marks left as text, and any stray IDs (e.g. options split by <br>).
    textNodes(root).forEach((tn) => {
      if (tn.parentElement && inMath(tn.parentElement)) return;
      tn.nodeValue = tn.nodeValue.replace(/\b\d{10,}\s*:\s*/g, "").replace(/[✓✔✅☑✗✘✖❌]/g, "");
    });
    opts.forEach((o) => textNodes(o.body).forEach((tn) => {
      if (!(tn.parentElement && inMath(tn.parentElement))) tn.nodeValue = tn.nodeValue.replace(/[✓✔✅☑✗✘✖❌]/g, "");
    }));
    // Drop wrappers the options left empty.
    $$("ul, ol, div", root).reverse().forEach((e) => {
      if (!norm(e.textContent) && !e.querySelector("img, svg, table, canvas, mjx-container, math")) e.remove();
    });
    // Blank lines left at the edges (trailing <br>, empty paragraphs).
    [root, ...opts.map((o) => o.body)].forEach(trimEdges);
    return { root, opts, accepted: accepted.map(formatAccepted).filter(Boolean) };
  };

  // ── Paper view ──────────────────────────────────────────────────────────
  const titleCase = (s) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
  const subjectFrom = (text) => {
    const m = text.match(/SUBJECT\s*"([^"]+)"/i);
    if (!m) return "";
    const s = m[1].replace(/^.*?LEVEL\s*:\s*/i, "").replace(/\(\s*COMPUTER BASED EXAM\s*\)/i, "");
    return titleCase(norm(s));
  };
  const LABEL = {
    MCQ: "Multiple Choice Question",
    MSQ: "Multiple Select Question",
    SA: "Short Answer Question",
    NAT: "Numerical Answer Type Question",
    COMPREHENSION: "Comprehension",
  };
  const fmt = (n) => String(+n.toFixed(2));

  const CSS = `
    #qpm-paper { position: fixed; inset: 0; z-index: 2147483600; overflow: auto;
      background: #e9e9ec; color: #000;
      font: 400 15px/1.55 "Noto Sans", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif; }
    #qpm-paper .qpm-bar { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; gap: 14px;
      padding: 10px 18px; background: rgba(243,243,245,.94); backdrop-filter: blur(8px);
      border-bottom: 1px solid #d9d9df; font-family: system-ui, sans-serif; }
    #qpm-paper .qpm-brand { font-weight: 600; margin-right: auto; }
    #qpm-paper .qpm-bar label { display: flex; align-items: center; gap: 6px; font-size: 13px; cursor: pointer; }
    #qpm-paper .qpm-btn { border: 0; border-radius: 10px; padding: 8px 14px; cursor: pointer;
      font: 500 13px system-ui, sans-serif; background: #dcdce2; color: #1a1a1e; }
    #qpm-paper .qpm-btn.primary { background: #1a1a1e; color: #fff; }
    #qpm-paper .qpm-page { width: 794px; box-sizing: border-box; margin: 24px auto 64px; padding: 40px 48px 56px;
      background: #fff; box-shadow: 0 2px 14px rgba(0,0,0,.12); }
    #qpm-paper .qpm-notes { margin: 0 0 48px; }
    #qpm-paper .qpm-notes b { display: block; }
    #qpm-paper .qpm-subject { margin: 0 0 6px; text-align: center; font-size: 26px; font-weight: 700; }
    #qpm-paper .qpm-exam { margin: 0 0 18px; text-align: center; font-size: 15px; color: #333; }
    #qpm-paper .qpm-exam:empty { margin: 0; }
    #qpm-paper .qpm-date:empty::before { content: attr(data-placeholder); color: #9a9aa3; font-style: italic; }
    #qpm-paper.qpm-nodate .qpm-daterow { opacity: .7; }
    @media print { #qpm-paper.qpm-nodate .qpm-daterow { display: none; } }
    /* Keep each question together on one page where it fits; never leave a
       heading or "Options :" alone at the bottom of a page. */
    #qpm-paper .qpm-q { break-inside: avoid; }
    #qpm-paper .qpm-qline, #qpm-paper .qpm-q > .qpm-bold, #qpm-paper .qpm-q > div:not([class]) { break-after: avoid; }
    #qpm-paper .qpm-opt, #qpm-paper .qpm-key, #qpm-paper .qpm-stem img { break-inside: avoid; }
    #qpm-paper .qpm-otext p, #qpm-paper .qpm-otext div { display: inline; margin: 0; }
    #qpm-paper .qpm-ans .qpm-otext { margin-left: 0; }
    #qpm-paper .qpm-stem img { vertical-align: middle; }
    #qpm-paper .qpm-kv { display: grid; grid-template-columns: 1fr 1fr; margin: 0 0 30px; }
    #qpm-paper .qpm-kv b { font-weight: 700; }
    #qpm-paper [contenteditable]:focus { outline: 2px dashed #b8b8c2; outline-offset: 3px; }
    #qpm-paper .qpm-q { margin: 0 0 34px; padding-left: 4px; }
    #qpm-paper .qpm-qline, #qpm-paper .qpm-bold { font-weight: 700; }
    #qpm-paper .qpm-stem p { margin: 0 0 14px; }
    #qpm-paper .qpm-stem img { max-width: 100%; height: auto; }
    #qpm-paper .qpm-stem table { border-collapse: collapse; margin: 8px 0; }
    #qpm-paper .qpm-stem td, #qpm-paper .qpm-stem th { border: 1px solid #999; padding: 4px 10px; }
    #qpm-paper .qpm-opt { margin: 4px 0; }
    #qpm-paper .qpm-oid { margin-right: 6px; }
    #qpm-paper .qpm-tick { display: inline-block; width: 1.2em; font-size: 13px; }
    #qpm-paper .qpm-ok .qpm-oid, #qpm-paper .qpm-ok .qpm-tick { color: #3a8f2a; }
    #qpm-paper .qpm-bad .qpm-oid, #qpm-paper .qpm-bad .qpm-tick { color: #e0301e; }
    #qpm-paper.qpm-noanswers .qpm-oid { color: inherit !important; }
    #qpm-paper .qpm-key { margin-top: 6px; }
    #qpm-paper .qpm-ans { color: #3a8f2a; margin-left: 4px; }
    #qpm-paper .qpm-ans .qpm-oid { color: #3a8f2a; }
    #qpm-paper .qpm-unknown { color: #8a8a93; font-style: italic; }
    #qpm-paper .qpm-warn { font-size: 12px; color: #b4540a; }
    #qpm-paper.qpm-noanswers .qpm-tick, #qpm-paper.qpm-noanswers .qpm-key,
    #qpm-paper.qpm-noanswers .qpm-notes { display: none; }
    #qpm-paper.qpm-noids .qpm-qid, #qpm-paper.qpm-noids .qpm-oid { display: none; }
    #qpm-launch { position: fixed; bottom: 22px; right: 22px; z-index: 2147483500;
      border: 0; border-radius: 999px; padding: 11px 18px; cursor: pointer;
      font: 500 14px system-ui, sans-serif; color: #fff; background: #1a1a1e;
      box-shadow: 0 8px 24px -10px rgba(16,24,40,.45); }
    @media print {
      @page { size: A4; margin: 14mm 12mm; }
      body > *:not(#qpm-paper) { display: none !important; }
      html, body { background: #fff !important; overflow: visible !important; height: auto !important; }
      #qpm-paper { position: static; overflow: visible; background: #fff; }
      #qpm-paper .qpm-bar { display: none; }
      #qpm-paper .qpm-page { width: auto; margin: 0; padding: 0; box-shadow: none; }
      #qpm-paper * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }`;

  const ensureStyle = () => {
    if ($("#qpm-style")) return;
    const s = document.createElement("style");
    s.id = "qpm-style";
    s.textContent = CSS;
    document.head.appendChild(s);
  };

  const close = () => {
    $("#qpm-paper")?.remove();
    document.documentElement.style.overflow = "";
    restoreTitle();
  };

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  let unknown = 0; // questions whose correct option couldn't be determined
  const renderQuestion = (r, num, range) => {
    const { root, opts, accepted } = buildQuestion(r);
    const isComp = r.type === "COMPREHENSION";
    const sec = el("section", "qpm-q" + (isComp ? " qpm-comp" : ""));

    const line = el("div", "qpm-qline");
    if (!isComp) line.append(`Question Number : ${num} `);
    if (r.qid) {
      const q = el("span", "qpm-qid", `Question Id : ${r.qid} `);
      line.append(q);
    }
    if (r.type) line.append(`Question Type : ${r.type}`);
    sec.append(line);
    if (isComp && range) {
      const nums = el("div", "qpm-bold", "Question Numbers : ");
      const span = el("span", "", range[0] === range[1] ? `(${range[0]})` : `(${range[0]} to ${range[1]})`);
      span.contentEditable = "true"; // the end is a best guess; let people fix it
      span.spellcheck = false;
      span.title = "Click to edit";
      nums.append(span);
      sec.append(nums);
    }
    if (!isComp && r.marks != null) sec.append(el("div", "qpm-bold", `Correct Marks : ${fmt(r.marks)}`));
    if (LABEL[r.type]) sec.append(el("div", "", `Question Label : ${LABEL[r.type]}`));
    sec.append(root);

    if (opts.length) {
      sec.append(el("div", "qpm-bold", "Options :"));
      opts.forEach((o) => {
        const row = el("div", "qpm-opt" + (o.ok === true ? " qpm-ok" : o.ok === false ? " qpm-bad" : ""));
        if (o.id) row.append(el("span", "qpm-oid", `${o.id}.`));
        row.append(el("span", "qpm-tick", o.ok === true ? "✔" : o.ok === false ? "✖" : ""), o.body);
        sec.append(row);
      });
    }
    const right = opts.filter((o) => o.ok === true);
    if (opts.length) {
      const key = el("div", "qpm-key");
      key.append(el("span", "qpm-bold", "Correct Answer : "));
      if (right.length) {
        right.forEach((o) => {
          const a = el("div", "qpm-ans");
          if (o.id) a.append(el("span", "qpm-oid", `${o.id}.`));
          a.append(o.body.cloneNode(true));
          key.append(a);
        });
      } else {
        key.append(el("span", "qpm-unknown", "not shown on the score page"));
        unknown++;
      }
      sec.append(key);
    }
    if (accepted.length) {
      const key = el("div", "qpm-key");
      key.append(el("div", "qpm-bold", "Possible Answers :"));
      accepted.forEach((a) => key.append(el("div", "", a)));
      sec.append(key);
    }
    return sec;
  };

  // Chrome names the saved PDF after the page title, so use the subject
  // ("Computer Networks.pdf") while the print dialog is open.
  const fileName = (name) => norm(name).replace(/[\\/:*?"<>|~]+/g, "-").replace(/^\.+/, "") || "Question Paper";
  // "Corporate Finance Quiz2 T3_2026", plus " (Practice)" without answers.
  let info = null; // exam details for the open paper
  const paperName = (subject, practice) => {
    const tag = info ? ` ${info.exam.replace(/\s+/g, "")} T${info.term}_${info.year}` : "";
    return fileName(norm(subject) + tag + (practice ? " (Practice)" : ""));
  };
  // Chrome uses the page title for the PDF's title and the print dialog's
  // file name, so show the paper's name while it is being made.
  let oldTitle = null;
  const titleAs = (name) => {
    if (oldTitle === null) oldTitle = document.title;
    document.title = name;
  };
  const restoreTitle = () => {
    if (oldTitle !== null) document.title = oldTitle;
    oldTitle = null;
  };
  const printAs = (name) => {
    titleAs(name);
    const restore = () => { restoreTitle(); window.removeEventListener("afterprint", restore); };
    window.addEventListener("afterprint", restore); // fires when the dialog closes
    window.print();
  };
  // Footer on every page of the downloaded PDF: "<name> · Page 2 of 6".
  const footer = (name) =>
    `<div style="width:100%;font:8px sans-serif;color:#777;text-align:center;">` +
    `${name.replace(/[<&>]/g, "")} · Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>`;

  // Wait for the paper's images (they may be lazy-loaded) before making a PDF.
  const imagesReady = (root) => Promise.race([
    Promise.all($$("img", root).map((img) => {
      img.loading = "eager";
      return img.complete ? null : img.decode().catch(() => {});
    })),
    new Promise((r) => setTimeout(r, 8000)),
  ]);

  // Download PDF: the background worker renders and saves "<Subject>.pdf"
  // directly. If that isn't possible (e.g. DevTools is open on this tab),
  // fall back to the print dialog with the file name pre-filled.
  const download = async (btn, name) => {
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Saving…";
    await imagesReady($("#qpm-paper"));
    titleAs(name);
    const done = (ok) => {
      btn.disabled = false;
      btn.textContent = ok ? "Saved ✓" : label;
      if (ok) { restoreTitle(); setTimeout(() => (btn.textContent = label), 2000); }
      else printAs(name);
    };
    try {
      chrome.runtime.sendMessage({ type: "qpm-download", name, footer: footer(name) }, (res) => {
        if (chrome.runtime.lastError || !res?.ok) {
          console.warn("[QP Maker] direct download failed:", chrome.runtime.lastError?.message || res?.error);
          done(false);
        } else done(true);
      });
    } catch (e) {
      console.warn("[QP Maker] direct download failed:", e);
      done(false);
    }
  };

  const open = () => {
    const table = findTable();
    if (!table) {
      alert("QP Maker couldn't find the question table on this page. Open “Question-Wise Response” (New UI) and try again.");
      return;
    }
    ensureStyle();
    close();

    const rows = readRows(table);
    let subject = "";
    rows.forEach((r) => {
      const t = norm(r.cell.textContent);
      if (DECL_RE.test(t)) subject = subjectFrom(t) || subject;
    });
    const numbered = rows.filter((r) => r.type !== "COMPREHENSION");
    const total = numbered.reduce((s, r) => s + (r.marks || 0), 0);
    info = examInfo();

    const wrap = el("div");
    wrap.id = "qpm-paper";
    wrap.innerHTML = `
      <div class="qpm-bar">
        <span class="qpm-brand">QP Maker</span>
        <span class="qpm-warn" hidden></span>
        <label><input type="checkbox" data-act="answers" checked> Show answers</label>
        <label><input type="checkbox" data-act="ids" checked> Show IDs</label>
        <button class="qpm-btn" data-act="print">Print</button>
        <button class="qpm-btn primary" data-act="download">Download PDF</button>
        <button class="qpm-btn" data-act="close">Close</button>
      </div>
      <article class="qpm-page">
        <div class="qpm-notes">
          <b>Notations :</b>
          <div>1.Options shown in <span style="color:#3a8f2a">green</span> color and with <span style="color:#3a8f2a">✔</span> icon are correct.</div>
          <div>2.Options shown in <span style="color:#e0301e">red</span> color and with <span style="color:#e0301e">✖</span> icon are incorrect.</div>
        </div>
        <h2 class="qpm-subject" contenteditable="true" spellcheck="false" title="Click to edit"></h2>
        <div class="qpm-exam" contenteditable="true" spellcheck="false" title="Click to edit"></div>
        <div class="qpm-kv">
          <b>Number of Questions :</b><span class="qpm-nq"></span>
          <b>Section Marks :</b><span class="qpm-tm"></span>
          <b class="qpm-daterow">Exam Date :</b><span class="qpm-daterow"><span class="qpm-date" contenteditable="true"
            spellcheck="false" data-placeholder="click to add (not on the score page)"></span></span>
        </div>
      </article>`;
    $(".qpm-subject", wrap).textContent = subject || "Question Paper";
    $(".qpm-exam", wrap).textContent = info
      ? `${info.course} · ${info.exam} · Term ${info.term}, ${info.year}` : "";
    $(".qpm-nq", wrap).textContent = String(numbered.length);
    $(".qpm-tm", wrap).textContent = fmt(total);

    // The exam date isn't on the score page: remember what was typed, per exam.
    const date = $(".qpm-date", wrap);
    const dateKey = info && "examDate:" + info.key;
    const syncDate = () => wrap.classList.toggle("qpm-nodate", !norm(date.textContent));
    syncDate();
    try {
      if (dateKey && chrome?.storage?.local) {
        chrome.storage.local.get(dateKey, (v) => { if (v?.[dateKey]) { date.textContent = v[dateKey]; syncDate(); } });
        date.addEventListener("input", () => {
          syncDate();
          chrome.storage.local.set({ [dateKey]: norm(date.textContent) });
        });
      } else date.addEventListener("input", syncDate);
    } catch { date.addEventListener("input", syncDate); }

    // A passage covers the questions after it, up to the next passage or the
    // end of the paper (the score page doesn't say where a group ends).
    const page = $(".qpm-page", wrap);
    let n = 0;
    unknown = 0;
    rows.forEach((r, i) => {
      if (r.type !== "COMPREHENSION") return page.append(renderQuestion(r, ++n));
      let subs = 0;
      for (let j = i + 1; j < rows.length && rows[j].type !== "COMPREHENSION"; j++) subs++;
      page.append(renderQuestion(r, null, subs ? [n + 1, n + subs] : null));
    });

    if (unknown) {
      const w = $(".qpm-warn", wrap);
      w.hidden = false;
      w.textContent = `No answer key found for ${unknown} question${unknown === 1 ? "" : "s"}`;
    }

    const currentName = () =>
      paperName($(".qpm-subject", wrap).textContent, wrap.classList.contains("qpm-noanswers"));
    window.__qpmFileName = currentName; // for testing
    window.__qpmFooter = () => footer(currentName());
    wrap.addEventListener("click", (e) => {
      const act = e.target.closest("[data-act]")?.dataset.act;
      if (act === "print") printAs(currentName());
      else if (act === "download") download(e.target.closest("[data-act]"), currentName());
      else if (act === "close") close();
    });
    wrap.addEventListener("change", (e) => {
      const act = e.target.dataset.act;
      if (act === "answers") wrap.classList.toggle("qpm-noanswers", !e.target.checked);
      if (act === "ids") wrap.classList.toggle("qpm-noids", !e.target.checked);
    });
    document.body.appendChild(wrap);
    document.documentElement.style.overflow = "hidden";
  };

  window.__qpmOpen = open;
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && $("#qpm-paper")) close();
  }, true);

  // ── Floating button (popup toggle "Show button on page") ────────────────
  let showButton = true;
  const sync = () => {
    let b = $("#qpm-launch");
    if (!(showButton && findTable())) { b?.remove(); return; }
    ensureStyle();
    if (!b) {
      b = el("button", "", "Question paper");
      b.id = "qpm-launch";
      b.title = "QP Maker: make a question paper from this page";
      b.addEventListener("click", open);
      document.body.appendChild(b);
    }
  };

  try {
    if (chrome?.storage?.local) {
      chrome.storage.local.get({ showButton: true }, (v) => { showButton = v.showButton; sync(); });
      chrome.storage.onChanged?.addListener((c) => {
        if (c.showButton) { showButton = c.showButton.newValue; sync(); }
      });
    }
  } catch {}
  sync();
})();
