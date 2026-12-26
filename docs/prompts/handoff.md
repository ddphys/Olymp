# Hand off work between sessions

## Sending

1. Follow `AGENTS.md` to update **As of**, your workstream status, **Unfinished work in Git** and **Next step** in `STATE.md`. For an unresolved issue, say where progress stalled, what changed and how to tell whether it helped.
2. Commit and push to the working branch. Verify the commit on GitHub. List any unpushed local edits and explain how to transfer them.
3. End with this message for the next chat.

   `Accept context. Repository <owner/repository>, branch <branch>, STATE.md <link>. Next step — <action>.`

   If you could not write to GitHub, paste the summary into the message.

## Receiving

1. Open `AGENTS.md` and `STATE.md` on the specified branch.
2. Compare **As of** with Git history. Check branches and PRs under **Unfinished work in Git**.
3. Report whether work can resume at **Next step**, what changed since handoff and which specific file, edit or check is missing.
4. Resume only when the user asks. First verify what is already done and what remains uncertain.
