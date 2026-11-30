"""Вшивает data/calendar-data.json в full.html (полная версия; блок <script id="olymp-data">).

Ученическую index.html собирает node build.js.

Источник истины - data/calendar-data.json. После любой правки данных:
    python3 scripts/validate.py && node build.js && python3 scripts/embed_data.py && python3 scripts/make_csv.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TAG = '<script id="olymp-data" type="application/json">'

data = json.loads((ROOT / 'data' / 'calendar-data.json').read_text(encoding='utf-8'))
html_path = ROOT / 'full.html'
html = html_path.read_text(encoding='utf-8')
start = html.index(TAG) + len(TAG)
end = html.index('</script>', start)
payload = json.dumps(data, ensure_ascii=False, indent=2).replace('</', '<\\/')
html_path.write_text(html[:start] + payload + html[end:], encoding='utf-8')
print('full.html: данные обновлены')
