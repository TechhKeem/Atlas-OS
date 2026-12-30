#!/usr/bin/env python3
"""Compares a built roster file with the saved ESPN feed, player by player. Usage: verify-real-roster.py <feed folder> <file.csv>"""
import csv,json,sys,pathlib
D=pathlib.Path(__file__).resolve().parent.parent/'data'; T=json.load(open(D/'teams-cities.json')); R={r['player_id']:r for r in csv.DictReader(open(sys.argv[2],encoding='utf-8'))}; F={}
for t in T:
    for g in json.load(open(f"{sys.argv[1]}/r{t['feed_id']}.json"))['athletes']:
        for a in g['items']: F['E'+a['id']]=(t['id'],a.get('firstName',''),a.get('lastName',''),a.get('jersey') or '',a['position']['abbreviation'])
bad={k:sum(F[p][i]!=R[p][k] for p in F if p in R) for i,k in enumerate(('team','first','last','number','listed_position'))}
print('feed',len(F),'file',len(R),'missing',len(F.keys()-R.keys()),'extra',len(R.keys()-F.keys()),'differences',bad); sys.exit(bool(F.keys()^R.keys() or any(bad.values())))
