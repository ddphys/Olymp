---
description: Audit the season from scratch, including the official list, every physics olympiad, six seasons of finals venues and current dates. Update the data and open a PR.
argument-hint: "[season, e.g. 2027/28, defaulting to the current season]"
---

Independently verify the entire calendar. Read `AGENTS.md`, then the [calendar rules](../../docs/calendar-rules.md). Recheck every entry in `data/calendar-data.json` against official sources. Assume nothing is correct.

Season requested — $ARGUMENTS

If blank, use today's date and the September–August academic year. You may assign one or two olympiads per parallel subagent. Give each the [source rules](../../docs/calendar-rules.md) and the response format in step 2.

## 1. Establish the official list and season rules

1. Find the current Ministry of Science and Higher Education order approving the list of school olympiads and their levels. Record its number, date, Ministry of Justice registration and effective date from the official text on publication.pravo.gov.ru, ConsultantPlus or the ministry site.
2. List **every physics profile** with its official olympiad number and physics level. Identify additions, removals and level changes since last season.
3. Check for changes to olympiad procedures, especially the final format (currently in person only).
4. List related profiles such as natural sciences and engineering in `borderline` and explain why each falls outside physics.

## 2. Report on each physics olympiad

Link every fact. Collect the following for each olympiad.

- **Grade 9 eligibility** for both qualifying rounds and the final under this season's rules or regulations.
- **Current-season dates** for registration, qualifying rounds, finals registration and the final. Never carry dates over.
- **Each qualifying round's format** per the [calendar rules](../../docs/calendar-rules.md) (`format`). Check online or in-person participation, minutes, start-time flexibility, attempts, pauses, paper solutions or answer entry, permitted aids and preparation.
- **This season's physics finals venues**, if published, in Yekaterinburg, Tyumen, Chelyabinsk, Perm and Nizhny Tagil.
- **Six seasons of in-person physics finals** in those five cities. Give each city and season exactly one code from the table.

| Code | Evidence |
| --- | --- |
| `Ф` | Physics final held in this city |
| `ОБЩ` | City on the general list, physics unconfirmed |
| `НЕТ` | List accessible, city absent |
| `ДИСТ` | Remote final |
| `?` | Document not found |

Search official archives, past regulations and venue lists, organizer news, the yearly olimpiada.ru event archive and the organizer's VK and Telegram accounts. Use Ucheba.ru and Botay only for leads. Apply the official confirmation rules.

## 3. Classify

| Group | Criteria |
| --- | --- |
| `main` | Local physics final confirmed this season, held locally before (`previous`), or city officially listed (`general`) |
| `reserve` | Qualifying round available, local final unconfirmed and evidence insufficient for the six-season rule |
| `watch` | Qualifying round available, no recent local final, continue monitoring |
| `nearby` | Neither Yekaterinburg nor Tyumen hosts a final, but Chelyabinsk, Perm or Nizhny Tagil does |
| `done` | Physics season over |
| `excluded` | State the reason — grade 9 ineligible, only distant finals, or profile outside physics on the official list |

If official sources show no local in-person physics final for six consecutive seasons, set `localOdds: "unlikely"` and add `localOddsNote`. In `localLast` record the last local final season (e.g. `"2019/20"`) or `"never"` for each city in `venues`.

Flag disputed cases under **Questions for the teacher**. Do not decide them yourself.

## 4. Update and check

Use a `season-audit-YYYY-MM-DD` branch from the latest `main`. Rewrite `data/calendar-data.json` using its existing schema. Keep the same `key` for unchanged actions. Cite every date and venue in `sources`.

When the season changes, update all of the following.

- Data — `season`, `auditedAt`, `auditNote`, `asOf`, `registrationsAsOf`, `levelSource`.
- `scripts/validate.py` — `PERECHEN` (number to level) and expected profile count.
- `src/core.js` — `VLABEL` for the current and previous seasons (26/27 and 25/26) and stale `COPY` entries.
- `src/page.html` and `src/full-page.html` — 2026/27 season labels, `SEASON_START` and `SEASON_END`.
- `scripts/make_csv.py` — CSV filename.
- `tests/smoke.js` — test dates and expected olympiads.

```bash
python3 scripts/validate.py
node build.js
python3 scripts/make_csv.py
node tests/smoke.js
```

Visually inspect both pages at 390 px and 1100 px.

## 5. Deliver

Commit and open a PR into `main`. Include all of the following in the description.

- **Official list** — order, all physics profiles and levels, changes since last season.
- **Olympiad summary** — table with `Olympiad | No. | Level | Group (track) | Final | Local venue | Reason`.
- **Six-season venue matrix** — separate Yekaterinburg, Tyumen and nearby cities using the codes in step 2.
- **Changes since the previous data version** — before → after → source.
- **Could not verify** and **Questions for the teacher**.

Add a separate report file only if the teacher requests one.
