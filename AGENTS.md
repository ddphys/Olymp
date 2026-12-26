# Physics olympiads — AI instructions

<!-- Shared block. Keep identical across repositories. Change only in all repositories together. -->
## Scope

Apply these rules when working on repository files. For conversation or advice, answer the question. A request for an explanation does not authorize file changes.

## Start a task

1. Read `STATE.md` and the **About this project** section.
2. If the workstream has a plan in `docs/`, read it.
3. Preserve others' unfinished edits. Open `docs/archive/` or long histories only to answer a specific question.

## Project status (STATE.md)

Always keep a short `STATE.md` at the repository root, even when idle.

**At the start**, compare the commit on the **As of** line with recent `main` commits. Reconcile any later changes before relying on the summary. Tell the user if it conflicts with files, branches or PRs.

**At session end**, if anything changed, update `STATE.md` in the same PR. Edit only your workstream's lines to avoid conflicts with parallel PRs. Update the **As of** line.

- Keep it to about 40 lines or fewer. Give only status, next step and a link. Put details in the workstream plan.
- Use only **In progress**, **Awaiting decision**, **Waiting on external input** (server, data or access) or **Deferred**. Remove completed items. Git and the plan retain the history.
- Under **Unfinished work in Git**, list open PRs and branches with unmerged work. Omit merged branches.

## Preferences and constraints

Save a permanent preference only when the user explicitly requests it. Keep one-off requests within their original scope. For temporary limits, state what they cover and when to reconsider them. When an old rule materially narrows a current choice, show the user the rule and the option it excludes at decision time. Record permanent owner decisions in the **Agreements** table under **About this project**.

## Prevent repeated mistakes

Check the goal on the first example. An explanation may give the right answer yet omit a step the student needs to solve a similar problem.

If a mistake could recur, identify and fix its cause. Reconsider the method, explanation sequence, task wording, diagram or code. Save useful lessons where they will help next time. Refine an ineffective rule. A one-off fix needs no separate rule.

## Git, checks and merging

- Branch from the latest `main`, commit and open a PR into `main`. Never push directly to `main`.
- Open the PR without waiting for a separate request. This is a standing owner instruction.
- For code or data changes, run the checks under **About this project**. For documentation only, check changed links and run `git diff --check`.
- Merge the PR yourself once checks and any CI pass. This includes AI instructions (`AGENTS.md`, `CLAUDE.md` and `docs/prompts/`).
- **Exception.** Only the owner merges changes to decisions reserved to the owner in **Agreements**, unless the owner explicitly requested that change. Otherwise leave the PR open and notify the user.
- If merging publishes the site, mention it in the report.
- Distinguish saved files, local commits and GitHub changes (branch or `main`). If you cannot write files, provide the text for manual transfer.

## Personal data

Keep student names, answers, photos and secrets out of files, commits and PRs.

## Files

Anything committed stays in Git history permanently.

- Store material as Markdown. Use SVG or code for diagrams and charts.
- Add only compressed photos up to 300 KB.
- Keep PDFs, scans, videos and other large files on the owner's Google Drive. Commit only links.
- Build generated files such as PDFs from source. Commit only the generated pages explicitly listed under **About this project** for publication directly from the repository.
- Do not move existing large files or remove them from history without the owner's decision.

## Commands

These phrases work with any AI assistant. If it does not read instructions automatically, ask it to open `AGENTS.md` on GitHub.

- **Project review** — run the [review](docs/prompts/project-review.md).
- **Hand off context** — use **Sending** in the [handoff instructions](docs/prompts/handoff.md).
- **Accept context** — use **Receiving** in the [same instructions](docs/prompts/handoff.md).
<!-- End shared block -->

## About this project

Accept the [original Olymp command phrases](https://github.com/ddphys/Olymp/blob/82ffb3de492105f9577aa12c14ecda3a1d60de35/AGENTS.md#L65-L67) as aliases for **Project review**, **Hand off context** and **Accept context**, in that order.

GitHub Pages publishes the [grade 9 RSOS calendar](https://ddphys.github.io/Olymp/) from `main`. Generate `index.html` for students and `full.html` for teachers from `data/calendar-data.json` and `src/`. Never edit the generated pages by hand.

Run these checks in order for code or data changes.

```bash
python3 scripts/validate.py
node build.js
python3 scripts/make_csv.py
node tests/smoke.js
```

Append `#tYYYYMMDD` to either page to preview a date.

Use the [teacher guide](ИНСТРУКЦИЯ.md) to answer site questions and update it when the workflow changes.

For calendar changes, include an `Olympiad | What | Before | After | Source` table, unverified items and questions for the teacher in the PR description. Add reports or drafts to the repository only at the teacher's request.

### Agreements

| Rule | Scope | When to reconsider |
| --- | --- | --- |
| Follow the [selection, data and source rules](docs/calendar-rules.md). | Olympiad selection, finals geography, verification and data presentation. | When the teacher agrees to change the rules. |

Follow the [season audit](.claude/commands/season-audit.md) and [deadline check](.claude/commands/update-dates.md) procedures.
