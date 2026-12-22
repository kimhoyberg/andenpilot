#!/usr/bin/env python3
"""Tjekker alle datafiler for de typiske fejl. Kør fra repoets rod:

    python3 vaerktoej/tjek.py
"""
import json
import pathlib
import sys

ROD = pathlib.Path(__file__).resolve().parent.parent
fejl = []

# felter, hvert trin skal have
PAAKRAEVET = {
    'intro': ['tekst'], 'video': ['fil', 'beskrivelse'], 'simulator': ['app', 'prompts'],
    'valg': ['a', 'b', 'bedst'], 'byg': ['brikker', 'svar'], 'skyder': ['foer', 'efter'],
    'fejl': ['saetninger'], 'skriv': ['situation', 'svar'], 'sorter': ['kort'],
    'quiz': ['spoergsmaal', 'svar', 'rigtigt'], 'goer-det': ['prompt'],
    'tid': ['normalt', 'medCopilot'], 'slut': [],
}


def las(sti):
    try:
        return json.loads((ROD / sti).read_text(encoding='utf-8'))
    except FileNotFoundError:
        fejl.append(f'{sti}: filen findes ikke')
    except json.JSONDecodeError as e:
        fejl.append(f'{sti}: fejl i linje {e.lineno} (ofte et komma for meget eller for lidt)')
    return None


def tjek_spoergsmaal(sti, q):
    if not all(k in q for k in ('spoergsmaal', 'svar', 'rigtigt')):
        fejl.append(f'{sti}: et spørgsmål mangler spoergsmaal, svar eller rigtigt')
    elif not 0 <= q['rigtigt'] < len(q['svar']):
        fejl.append(f'{sti}: "rigtigt" skal være mellem 0 og {len(q["svar"]) - 1}')


oversigt = las('forloeb/oversigt.json') or {}
ids = [i for g in oversigt.get('grupper', []) for i in g.get('forloeb', [])] or oversigt.get('forloeb', [])
if len(ids) != len(set(ids)):
    fejl.append('forloeb/oversigt.json: samme forløb står to gange')

for fid in ids:
    sti = f'forloeb/{fid}.json'
    if fid in ('premium', 'prompts', 'genopfrisk'):
        fejl.append(f'{sti}: navnet "{fid}" er optaget af en side')
    d = las(sti)
    if d is None:
        continue
    if not d.get('titel'):
        fejl.append(f'{sti}: mangler "titel"')
    for n, t in enumerate(d.get('trin', []), 1):
        typ = t.get('type')
        if typ not in PAAKRAEVET:
            fejl.append(f'{sti}, trin {n}: ukendt type "{typ}"')
            continue
        for felt in PAAKRAEVET[typ]:
            if felt not in t:
                fejl.append(f'{sti}, trin {n} ({typ}): mangler "{felt}"')
        if typ == 'quiz':
            tjek_spoergsmaal(f'{sti}, trin {n}', t)
    for q in d.get('genopfrisk', []):
        tjek_spoergsmaal(f'{sti}, genopfrisk', q)
    if not any(t.get('type') in ('tid', 'slut') for t in d.get('trin', [])):
        fejl.append(f'{sti}: skal slutte med "tid" eller "slut", ellers bliver det aldrig markeret som klaret')

info = las('indhold/premium.json') or {}
for r in info.get('raekker', []):
    if r.get('forloeb') and r['forloeb'] not in ids:
        fejl.append(f'indhold/premium.json: forløbet "{r["forloeb"]}" findes ikke')

for u in (las('indhold/udfordringer.json') or {}).get('udfordringer', []):
    if u.get('forloeb') and u['forloeb'] not in ids:
        fejl.append(f'indhold/udfordringer.json: forløbet "{u["forloeb"]}" findes ikke')

las('indhold/prompts.json')

if fejl:
    print('\n'.join(fejl))
    sys.exit(1)
print(f'Alt ser rigtigt ud: {len(ids)} forløb.')
