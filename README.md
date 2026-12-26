# Grade 9 physics olympiads · 2026/27

The student calendar shows which physics olympiads on the Russian Council of School Olympiads (RSOS) list to enter, what needs attention and when and where finals take place. Qualifying rounds can be taken anywhere, usually online. Finals must be in **Yekaterinburg** or **Tyumen**. A separate, lower-priority section covers nearby Chelyabinsk, Perm and Nizhny Tagil.

**Teachers** — see the [teacher guide](ИНСТРУКЦИЯ.md) for site instructions and Claude commands.

**Schedules last checked on December 22, 2026.** Before registering, confirm the deadline on the organizer's site linked from the olympiad card.

Each page is a standalone HTML file with embedded data. Viewing requires no server, database or package installation.

## Working with an AI assistant

Point new assistants to [AGENTS.md](AGENTS.md). To resume, include a link to the working PR or status summary.

| Message | Result |
| --- | --- |
| Project review | Compare documentation with project files and check whether constraints still apply. |
| Hand off context | Prepare a summary and a message for the next chat. |
| Accept context | Check the summary against the working branch and identify where to resume. |

## Pages

- **Student** (`index.html`) — Urgent, This Week, Later, Finals and Schedule tabs. Each card shows the action, deadline, qualifying duration, online or in-person format, start window, attempts and a line about the final. Expand Details for more. Nearby venues start collapsed at the end of Finals.
- **Teacher** (`full.html`) — filter by city, level, group, event type and period. See open deadlines, upcoming items, a season timeline or weekly agenda, finals conflicts and cards for all 20 olympiads with venue evidence, stages, actions and sources. Also lists excluded and borderline profiles.

The student page has no link to the teacher page. Anyone with its direct URL can open `full.html` because the repository is public.

## Repository map

| Path | Purpose |
| --- | --- |
| `index.html`, `full.html` | Generated pages. Run `node build.js`. Never edit by hand. |
| `data/calendar-data.json` | Source of truth for olympiads, stages, actions, venues and exclusions |
| `data/calendar-2026-27.csv` | Calendar for Excel or Google Sheets |
| `src/` | Student `page.html`, teacher `full-page.html`, shared deadlines and status logic in `core.js`, plus `ui.js` and `ui.css` |
| `build.js` | Combines `src/` and the calendar JSON into both pages |
| `scripts/validate.py` | Checks all 23 profiles, dates and fields |
| `scripts/make_csv.py` | Regenerates the CSV |
| `tests/smoke.js` | Checks both pages in a browser with Playwright |
| `.nojekyll` | Tells GitHub Pages to serve files as stored |

## Publish on GitHub Pages

1. Confirm all files are on `main`.
2. In **Settings → Pages**, set **Source** to **Deploy from a branch**. Choose **main** and **/ (root)**, then **Save**.
3. After 1–2 minutes, copy the site URL from that page for the student. Append `full.html` for the teacher.

## Direct links

Append these fragments to the student URL.

| Fragment | Effect |
| --- | --- |
| `#ekb`, `#tmn` | Select Yekaterinburg or Tyumen |
| `#week`, `#later`, `#finals`, `#cal` | Open This Week, Later, Finals or Schedule, respectively |
| `#near` | Open Finals with nearby venues expanded |
| `#tmn-cal`, `#ekb-near` | Combine city and section |
| `#t20261205` | Preview December 5, 2026. For testing only. Never send this link to the student. |

The teacher page supports `#ekb`, `#tmn` and `#t20261205` and remembers filters in the browser.

## Update the calendar

1. Edit calendar data only in `data/calendar-data.json`. Use double quotes and no trailing commas.
2. Run the following from the repository root. The last command requires Playwright. The browser check is optional for a local preview. Agents must follow [project checks](AGENTS.md) for code or data changes.

```bash
python3 scripts/validate.py
node build.js
python3 scripts/make_csv.py
node tests/smoke.js
```

3. Commit `data/`, `index.html` and `full.html`.

Follow the [calendar rules](docs/calendar-rules.md).

- Use only 2026/27 dates. Never estimate from last season. Use `null` for unannounced dates. Link every new date in the olympiad's `sources`. Keep action `key` values stable.
- For `kind: "qual"`, the student card highlights `format`. Use official rules only. Record `where` (online or in person and location), `duration` (e.g. 120 minutes), `start` (start window), `attempts` (e.g. one attempt), `tips` (advice under Details) and `source`. Use `null` for unknowns.
- Each entry in `events` has dates `s` and `e`, `kind` (`qual`, `reg`, `finalReg` or `final`), `uncertain`, `time` and `endTime`. Entries in `actions` use `due`, closing `time`, `openFrom`, optional `openTime`, `mode` and `rank`.
- In `venues` and `nearbyVenues`, `state` is `current` (26/27), `previous` (25/26), `general` (city on the general list) or `reserve` (unconfirmed).
- Set `track` to `main`, `reserve`, `watch`, `done` or `nearby` (final only at a nearby venue).
- If official sources show no in-person physics final in either Yekaterinburg or Tyumen for the last six seasons, set `localOdds: "unlikely"`, give a `localOddsNote` and record each city's last final season (e.g. `"2019/20"`) or `"never"` in `localLast`. Add archive links to `sources`. The student sees these cards last in each list, marked as skippable with crossed-out cities. Tab counts exclude them.

## Claude Code commands

Both commands live in `.claude/commands/`. See [AGENTS.md](AGENTS.md) for selection and evidence rules.

| Command | When | Result |
| --- | --- | --- |
| `/update-dates` | Weekly or before key deadlines | Check organizer sites, news, VK and Telegram. Update data, build the site and open a PR with a before → after → source table. |
| `/update-dates СПбГУ, Росатом` | As needed | Check only the named olympiads. |
| `/season-audit` | Once a season, usually September–October when the new list appears | Recheck the official list, grade 9 eligibility, dates, six seasons of finals venues and the skip rule from scratch. Move the site to the new season. |
| `/season-audit 2027/28` | For a specific season | Run the same audit for that season. |

In claude.ai/code or the Claude app, start a new session with **ddphys/Olymp** and the **Olymp** environment, which allows organizer sites. Send `/update-dates` or `/season-audit`. Locally, clone the repository, run `claude` in its directory and send the same command.

Claude verifies the information, builds the site and opens a PR. Under [AGENTS.md](AGENTS.md), the agent merges ordinary updates and AI instructions after checks pass. The teacher merges changes to reserved decisions unless the teacher explicitly requested the change. This supersedes the earlier instruction to leave all AI rule changes to the teacher. The site updates automatically after merge.

## Student page behavior

- The clock uses Ural time (`Asia/Yekaterinburg`, UTC+5) and updates even if the page stays open.
- Urgent covers deadlines up to 3 days away, This Week covers 4–7 days and Later covers the rest. Only deadlines within 2 days appear in red.
- Reserve and watch cards have dashed borders. Their labels explain that the local final is unconfirmed or has not been held there recently.
- The student's browser alone stores city and theme preferences. The page also works without `localStorage`.
- Golos Text and Unbounded load from Google Fonts. Offline, the page uses a system font.
