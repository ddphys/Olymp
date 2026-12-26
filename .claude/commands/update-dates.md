---
description: Verify olympiad dates and deadlines against official sites, news, VK and Telegram. Update the site and open a PR.
argument-hint: "[optional olympiads, e.g. SPbU, Rosatom]"
---

Read `AGENTS.md`, then the [data and source rules](../../docs/calendar-rules.md). Bring deadlines in `data/calendar-data.json` up to date using official sources and open a pull request.

Requested olympiads — $ARGUMENTS

If blank, check every entry in `olympiads` except `track: "done"`.

## 1. Prepare

Get the current Ural date and time (`Asia/Yekaterinburg`). Create `update-dates-YYYY-MM-DD` from the latest `main`. Work in urgency order, nearest first.

1. Actions with `due` in the next 30 days and `qual`, `reg` or `finalReg` events in that window.
2. Anything with `uncertain: true`, `mode: "check"` or `"watch"`, `due: null` or `finalDate: null`.
3. Everything else.

## 2. Check each olympiad

Consult sources in order.

1. Official site — `primary`, `sources` marked `ОФ`, `actions[].url` and `actions[].source`. Check the past month of news and this season's schedule, rules and regulations.
2. Official VK group and Telegram channel of the organizer or university. Look for links in the official site footer. Public Telegram channels use `https://t.me/s/<channel>`.
3. The olympiad page and news on olimpiada.ru, only for leads to official evidence.

Check qualifying dates, registration deadlines, closing times, extensions and rescheduling. For each round, check duration in minutes, freedom to choose a start time, attempts, pauses, paper solutions or answer entry, permitted aids (calculator, reference materials) and preparation. Record these in `format` per the [calendar rules](../../docs/calendar-rules.md).

Check when finals registration opens and closes, this season's final date and physics finals venues in Yekaterinburg, Tyumen, Chelyabinsk, Perm and Nizhny Tagil. List inaccessible sites under **Could not verify**. Never fill gaps from memory.

## 3. Edit data

- Change only officially supported facts in `events` (`s`, `e`, `time`, `endTime`, `uncertain`, `note` and qualifying `format` including duration, online or in person, start window, attempts and tips), `actions` (`due`, `time`, `openFrom`, `uncertain`, `note`, `text`), `finalDate`, `final`, `finalQuality`, `venues` and `nearbyVenues`.
- Add a labeled, dated reference to the olympiad's `sources` for each change.
- For a confirmed local venue this season, set `state: "current"`. If `localOdds: "unlikely"` was set, remove `localOdds`, `localOddsNote` and `localLast` and highlight this important reversal separately in the report.
- If a venue is withdrawn or the official list omits our cities, set `state: "reserve"` and report it.
- When sources conflict, use the cautious option with `uncertain: true` and ask in the report. Never decide silently.
- If times, duration or conditions change the meaning of student text, update `COPY[key]` in `src/core.js`.
- Set `registrationsAsOf` to today only after checking all olympiads.
- Leave the olympiad roster, `track`, selection rules and design unchanged. These require `/season-audit` or a separate teacher decision.

## 4. Build and verify

```bash
python3 scripts/validate.py
node build.js
python3 scripts/make_csv.py
node tests/smoke.js
```

Fix failures. Open `index.html#tYYYYMMDD` with today's date at 390 px. Visually check deadlines on the Urgent and This Week tabs.

## 5. Deliver

Commit, push the branch and open a PR into `main`. Include these sections.

- **Changes** — table with `Olympiad | What | Before | After | Source`.
- **Urgent for the student** — what closes in the next 7 days.
- **Could not verify** — inaccessible sites and missing information.
- **Questions for the teacher** — conflicts and disputed venues.

Keep the chat reply short. Give the change count, urgent items this week and the PR link.
