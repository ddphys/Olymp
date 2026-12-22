"""Строит data/calendar-2026-27.csv из data/calendar-data.json (статус событий на сегодня по Уралу)."""
import json, csv, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
d = json.load(open(ROOT / 'data' / 'calendar-data.json', encoding='utf-8'))
import datetime as _dt
TODAY = _dt.datetime.now(_dt.timezone(_dt.timedelta(hours=5))).strftime('%Y-%m-%d')  # дата по Уралу
KIND = {'qual': 'отбор', 'reg': 'срок', 'finalReg': 'запись на финал', 'final': 'финал'}
TR = {'main': 'основная', 'reserve': 'резерв', 'watch': 'наблюдение', 'done': 'завершена', 'nearby': 'ближайшая площадка'}
VS = {'current': '26/27', 'previous': '25/26', 'general': 'уточнить', 'reserve': 'резерв'}
rows = []
for o in d['olympiads']:
    venues = '; '.join([f"{'Екб' if c=='ekb' else 'Тюмень'}: {VS[v['state']]}" for c, v in o['venues'].items()] + [f"{d['nearbyCities'][c]['name']} (ближ.): {VS[v['state']]}" for c, v in o.get('nearbyVenues', {}).items()])
    for e in o['events']:
        if not e['s']:
            st = 'дата не объявлена'
        elif e['e'] < TODAY:
            st = 'прошло'
        elif e['s'] <= TODAY <= e['e']:
            st = 'идёт'
        else:
            st = 'впереди'
        a, b = e.get('time'), e.get('endTime')
        if a and b and (a != b or e['s'] != e['e']):
            t = f'с {a} до {b}'
        elif a:
            t = a
        elif b:
            t = f'до {b}'
        else:
            t = ''
        rows.append([o['short'], o['number'], o['level'], TR[o['track']], KIND[e['kind']], e['title'],
                     e['s'] or '', e['e'] or '', t, 'да' if e['uncertain'] else 'нет', st, venues, e.get('note', ''), o['primary']])
rows.sort(key=lambda r: (r[6] or '9999', r[0]))
w = csv.writer(open(ROOT / 'data' / 'calendar-2026-27.csv', 'w', encoding='utf-8-sig', newline=''))
w.writerow(['Олимпиада', '№ в Перечне', 'Уровень', 'Статус', 'Тип', 'Событие', 'Начало', 'Конец', 'Время местн. (UTC+5)',
            'Предварительно', 'На ' + TODAY + ' (Урал)', 'Площадки финала', 'Комментарий', 'Сайт'])
w.writerows(rows)
print(len(rows))
