# Project review

Check that the next session's documentation reflects the actual project.

1. Read `AGENTS.md`, `CLAUDE.md`, `README.md`, `STATE.md` and the plans in `docs/`, excluding `docs/archive/`.
2. Check `STATE.md` against open PRs, branches unmerged into `main`, recent commits, milestone status in plans and the actual implementation. Identify unlisted branches with unmerged work.
3. Compare the shared block in `AGENTS.md` and `docs/prompts/` with the reference on `ddphys/edu` at `main`. Report differences. Never fix them in just one repository. Change the shared block only across all repositories together.
4. For each constraint or preference affecting a current choice, establish its source, scope and rationale. Check whether the relevant phase has ended. Distinguish explicit user requirements from agent assumptions. Age alone proves nothing. Tabulate disputed cases using `Rule and location | Option excluded | Reason to reconsider | Keep, narrow or remove`.
5. If an error recurred, examine one example. What prevented success? Where could you have caught it earlier? Propose one change to prevent recurrence.
6. On your own, you may repair a broken link with a known target, combine duplicates with identical meaning and remove completed work from `STATE.md` and plans when files or checks confirm completion. Submit everything else for approval.
7. End with a list of changes and outstanding owner decisions. One line suffices if nothing is disputed. Do not create a separate review log.
