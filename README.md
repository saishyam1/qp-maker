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
- **Download PDF** saves the paper named after the subject, e.g. `Computer Networks.pdf`. **Print** prints only the paper, on A4. In both cases, turn on "Background graphics" so the colours show.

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

3. Check the paper, then click **Download PDF**. In Chrome's dialog, choose **Save as PDF** as the destination; Chrome remembers it next time. The file name is already set to the subject. You can click the subject on the paper to change it first.

## Notes

- The paper is built from what the score checker shows. If it doesn't mark which option is correct for a question, that question's answer line says "not shown on the score page".
- The extension runs only on `score-checker-*.run.app/view_score`.
- This is an unofficial tool.
