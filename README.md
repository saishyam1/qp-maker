# QP Maker

A Chrome extension that turns your **score checker** Question-Wise Response page into a question paper with the answer key.

I made this for my juniors, who asked for it. I thought it could help.

## Use it online, no install

**https://saishyam1.github.io/qp-maker/**

1. Open your score checker's Question-Wise Response page (New UI).
2. **Scroll to the bottom** of the page first. The score checker loads formula pictures only as you scroll, so anything you haven't scrolled past would be copied blank.
3. Press Ctrl/⌘ + A, then Ctrl/⌘ + C, to copy the whole page.
4. Open the website and press Ctrl/⌘ + V. The question paper appears. Click **Save as PDF** to keep it.

You can also save the score checker page (Ctrl/⌘ + S) and open the `.html` file on the website. Everything runs in your browser, and nothing is uploaded.

The Chrome extension below does the same thing in one click on the score checker page.

## What it does

- Adds a **Question paper** button to the score checker's `view_score` page.
- Lays out each question as **Question Number / Question Id / Question Type**, then **Correct Marks** and **Question Label**, then the question itself with its math and images.
- Lists the **Options :** with their IDs. Correct options are green with ✔; incorrect ones are red with ✖.
- Adds a **Correct Answer :** line for multiple-choice questions, and **Possible Answers :** for short-answer questions.
- Leaves out anything about you: roll number, exam code, "Your answer", scores, results and remarks.
- **Show answers** hides the answer key, for a blank practice paper. **Show IDs** hides the question and option IDs.
- **Download PDF** saves the paper straight to your Downloads folder, named after the subject, e.g. `Computer Networks.pdf`. No dialog appears, and the colours are kept.
- **Print** opens Chrome's print dialog for just the paper, on A4. Turn on "Background graphics" so the colours print.

It never changes the score checker page itself.

## Install

1. Download or clone this repo. To download it, click **Code → Download ZIP**, then unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and select the `qp-maker` folder. QP Maker should now appear in your list:

   <img src="docs/extensions-page.png" alt="chrome://extensions with Developer mode on and QP Maker loaded" width="520">

## Use

1. Open (or refresh) your score checker's Question-Wise Response page. The QP Maker icon appears in the toolbar:

   <img src="docs/score-checker.png" alt="Score checker page with the QP Maker icon in the toolbar" width="620">

2. Click the **Question paper** button at the bottom right.

   <img src="docs/question-paper-button.png" alt="Question paper button on the score checker page" width="620">

   Or click the QP Maker icon in the toolbar and choose **Make question paper**. The popup also lets you hide the on-page button.

   <img src="docs/popup.png" alt="QP Maker toolbar popup with the Make question paper button" width="520">

3. Check the paper, then click **Download PDF**. The file is saved to your Downloads folder, named after the subject. To use a different name, click the subject on the paper and edit it first.

   <img src="docs/question-paper.png" alt="The finished question paper with the Download PDF button" width="680">

## Notes

- If the paper's top bar says some pictures didn't load, scroll to the bottom of the score checker page so they all load, then make the paper again.
- The paper is built from what the score checker shows. If it doesn't mark which option is correct for a question, that question's answer line says "not shown on the score page".
- The extension runs only on `score-checker-*.run.app/view_score`.
- **Download PDF** uses Chrome's built-in PDF engine, which needs the "debugger" permission. While the file is being made, Chrome shows a yellow bar for about a second saying *"QP Maker started debugging this browser"*. This is normal. If DevTools is open on the tab, the button falls back to the print dialog.
- This is an unofficial tool.
