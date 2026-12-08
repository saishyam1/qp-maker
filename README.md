# QP Maker

A Chrome extension that turns your **score checker** Question-Wise Response page into a question paper with the answer key.

I made this for my juniors, who asked for it. I thought it could help.

## What it does

- Adds a **Question paper** button to the score checker's `view_score` page.
- Lays out each question as **Question Number / Question Id / Question Type**, then **Correct Marks** and **Question Label**, then the question itself with its math and images.
- Lists the **Options :** with their IDs. Correct options are green with ✔; incorrect ones are red with ✖.
- Adds a **Correct Answer :** line for multiple-choice questions, and **Possible Answers :** for short-answer questions.
- Leaves out anything about you: roll number, exam code, "Your answer", scores, results and remarks.
- **Show answers** hides the answer key, for a blank practice paper. **Show IDs** hides the question and option IDs.
- Shows the course, exam and term under the subject (e.g. *MS3034 · Quiz 2 · Term 3, 2026*), read from the exam code on the score page. Click it to edit.
- Has an **Exam Date** field on the first page. The score page doesn't show the date, so click it and type the date. QP Maker remembers it for that exam. Left empty, it doesn't print.
- Shows comprehension passages the way released papers do: no question number, with **Question Numbers : (20 to 21)** for the questions that use the passage. The score page doesn't say where a passage's questions end, so QP Maker counts up to the next passage or the end of the paper. Click the numbers to fix them if needed.
- Shows short-answer ranges as **0.79 to 0.83**.
- Keeps each question on one page where it fits, so options never end up on the next page.
- **Download PDF** saves the paper straight to your Downloads folder, named after the subject, exam and term, e.g. `Corporate Finance Quiz2 T3_2026.pdf`, or `Corporate Finance Quiz2 T3_2026 (Practice).pdf` with answers hidden. Every page has the paper's name and page number at the bottom. No dialog appears, and the colours are kept.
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

- The paper is built from what the score checker shows. If the New UI doesn't mark which option is correct, QP Maker uses the "Correct Option" column of the Previous UI table. If neither shows it, that question's answer line says "not shown on the score page".
- The extension runs only on `score-checker-*.run.app/view_score`.
- **Download PDF** uses Chrome's built-in PDF engine, which needs the "debugger" permission. While the file is being made, Chrome shows a yellow bar for about a second saying *"QP Maker started debugging this browser"*. This is normal. If DevTools is open on the tab, the button falls back to the print dialog.
- This is an unofficial tool.
