"""Check data/calendar-data.json for completeness and valid formats.

Fail on:
- missing, extra or duplicate entries across olympiads and excluded (23 physics profiles in Order No. 521)
- incorrect levels (7 / 7 / 9)
- duplicate IDs or action keys (keys identify Done marks)
- dates outside YYYY-MM-DD format, reversed intervals or times outside HH:MM format
- unknown kind, mode, state, track or localOdds values.
"""
import json, re, sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
d = json.loads((ROOT / 'data' / 'calendar-data.json').read_text(encoding='utf-8'))

# Order No. 521 of 2026-08-31 lists 23 physics profiles by number and level.
PERECHEN = {11: 2, 13: 1, 14: 2, 20: 3, 22: 3, 23: 2, 26: 1, 29: 3, 30: 2, 35: 1, 36: 3, 37: 1,
            38: 1, 39: 2, 43: 2, 46: 3, 47: 3, 49: 3, 51: 3, 52: 1, 55: 2, 59: 1, 60: 3}
KINDS = {'qual', 'reg', 'finalReg', 'final'}
MODES = {'register', 'check', 'round', 'finalReg', 'watch', 'qualified'}
STATES = {'current', 'previous', 'general', 'reserve'}
TRACKS = {'main', 'reserve', 'watch', 'done', 'nearby'}
DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$')
TIME = re.compile(r'^(?:[01]\d|2[0-3]):[0-5]\d$')
err = []

allo = d['olympiads'] + d['excluded']
nums = Counter(o['number'] for o in allo)
if set(nums) != set(PERECHEN):
    err.append(f'Official list mismatch: extra {set(nums) - set(PERECHEN)}, missing {set(PERECHEN) - set(nums)}')
err += [f'Number {n} appears {c} times' for n, c in nums.items() if c > 1]
err += [f'No. {o["number"]}: level {o["level"]}, official level {PERECHEN.get(o["number"])}' for o in allo if PERECHEN.get(o['number']) != o['level']]
ids = Counter(o['id'] for o in allo)
err += [f'Duplicate id {i}' for i, c in ids.items() if c > 1]
keys = Counter(a['key'] for o in d['olympiads'] for a in o['actions'])
err += [f'Duplicate action key {k}' for k, c in keys.items() if c > 1]

for o in d['olympiads']:
    n = o['short']
    if o.get('track') not in TRACKS: err.append(f'{n}: track {o.get("track")}')
    if o.get('localOdds') not in (None, 'unlikely'): err.append(f'{n}: localOdds {o.get("localOdds")}')
    if o.get('localOdds') and not o.get('localOddsNote'): err.append(f'{n}: localOdds requires localOddsNote')
    for c, v in (o.get('localLast') or {}).items():
        if c not in ('ekb', 'tmn') or not (v == 'never' or re.match(r'^\d{4}/\d{2}$', str(v))): err.append(f'{n}: localLast {c}={v}')
    if not o['venues'] and not o.get('nearbyVenues'): err.append(f'{n}: no venues')
    for c, v in list(o['venues'].items()) + list(o.get('nearbyVenues', {}).items()):
        if v['state'] not in STATES: err.append(f'{n}/{c}: state {v["state"]}')
    for c in o.get('nearbyVenues', {}):
        if c not in d.get('nearbyCities', {}): err.append(f'{n}: city {c} missing from nearbyCities')
    for e in o['events']:
        if e['kind'] not in KINDS: err.append(f'{n}: kind {e["kind"]}')
        if (e['s'] is None) != (e['e'] is None): err.append(f'{n}: "{e["title"]}" requires s and e to be both null or both dates')
        if e['s'] and not (DATE.match(e['s']) and DATE.match(e['e'])): err.append(f'{n}: invalid date format {e["s"]}..{e["e"]}')
        if e['s'] and e['e'] < e['s']: err.append(f'{n}: "{e["title"]}" ends before it starts')
        for t in ('time', 'endTime'):
            if e.get(t) and not TIME.match(e[t]): err.append(f'{n}: {t} {e[t]}')
    for a in o['actions']:
        if a['mode'] not in MODES: err.append(f'{n}: mode {a["mode"]}')
        for f in ('due', 'openFrom'):
            if a[f] and not DATE.match(a[f]): err.append(f'{n}: {f} {a[f]}')
        open_time = a.get('openTime')
        if open_time is not None and (not a['openFrom'] or not isinstance(open_time, str) or not TIME.fullmatch(open_time)):
            err.append(f'{n}: openTime {open_time!r} requires an opening date and HH:MM time')

if err:
    print('ERRORS:'); [print(' -', e) for e in err]; sys.exit(1)
tr = Counter(o['track'] for o in d['olympiads'])
print(f'OK: 23 profiles accounted for ({len(d["olympiads"])} in the calendar, {len(d["excluded"])} excluded). Tracks: {dict(tr)}')
