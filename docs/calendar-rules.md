# Calendar rules

## Selection

These are the teacher's decisions. Obtain the teacher's consent before changing them.

- Use only the **physics** profile on the current official list of school olympiads (2026/27, Ministry of Science and Higher Education Order No. 521 of 2026-08-31). Use the level assigned to physics. Put other profiles such as engineering and natural sciences in `borderline`.
- Grade 9 must be eligible for both qualifying rounds and the final.
- Require a final in **Yekaterinburg** or **Tyumen**. Either city suffices. Keep Chelyabinsk, Perm and Nizhny Tagil in a separate nearby group (`nearbyCities`, `nearbyVenues`, `track: "nearby"`). Exclude distant cities requiring a flight or overnight train.
- Tyumen Oblast does not establish a venue in Tyumen. The same applies to Sverdlovsk Oblast and Yekaterinburg.
- Finals must be in person under the olympiad procedure (Order No. 16 of 2026-01-16). Past remote finals do not count as local venues.
- **Six-season rule.** If official sources show no in-person physics final in either city for six consecutive seasons, assume none this season. Set `localOdds: "unlikely"`, add a short `localOddsNote` and record the last local season (e.g. `"2019/20"`) in `localLast` for each city in `venues`. Use `"never"` if no season found had a final there. The student card appears last, marked as skippable with the cities crossed out.
- If the final regularly took place locally, keep the olympiad in the main group with `state: "previous"` even before this season's list appears.

## Data and evidence

- Use only current-season dates. Never reuse last year's dates, even as estimates. Set unknown dates to `null` so the site shows that no date has been announced.
- Link every new or changed date and venue in the olympiad's `sources`. Keep the exact `title` prefixes `ОФ` (official organizer site or document), `OR` (olimpiada.ru), `UCH` (Ucheba.ru) and `ПРОШЛ` (previous season). Example — `ОФ: новость 05.12.2026, перенос II тура`.
- Confirm facts only from the official site, official documents (rules, regulations, orders, venue lists) or the organizer's official VK group or Telegram channel. Ucheba.ru, Botay, Shkolkovo and other aggregators provide leads only. Never use them to confirm a date or venue.
- Set venue `state` to `current` for a confirmed venue this season, `previous` for last season's venue pending the new list, `general` for a city on the general list without a separate physics venue, or `reserve` for an unconfirmed local final.
- Store Ural time (UTC+5). Add two hours to Moscow time. If the source omits the time zone, use the earlier time and explain in `note`.
- Keep each action's `key` unchanged. It permanently identifies the card.
- When sources conflict, use the cautious option with `uncertain: true` and ask the teacher in the report. Never choose silently.
- If a fact such as closing time or duration changes, update the matching student text in `src/core.js` under `COPY` by action `key`.

### Qualifying rounds

The student card highlights `format` for each `kind: "qual"` event. Use only official round rules. Set unknown values to `null` and never guess.

| Field | What to record |
| --- | --- |
| `where` | Online or in person, including the venue (e.g. UrFU Institute of Physics and Technology, 21 Mira Street) |
| `duration` | Length, e.g. 120 minutes |
| `start` | When the student can start, e.g. anytime through December 21 or December 6 with no start time given |
| `attempts` | Number and pause policy, e.g. one attempt without pauses |
| `tips` | Brief advice on timers, paper solutions and photos, calculators and preparation |
| `source` | Official rules page |

## Network access

The session needs access to organizer sites. Use the **Olymp** cloud environment. If network policy blocks a site, list it under **Could not verify** and suggest allowing that host. Never fill gaps from memory.
