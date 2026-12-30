#!/usr/bin/env python3
"""Checks a roster update CSV against the game's rules. Usage: check-roster.py [file.csv]"""
import csv,json,sys,pathlib,collections
D=pathlib.Path(__file__).resolve().parent.parent/'data'; SETS=[{t['id'] for t in json.load(open(D/f))} for f in('teams-cities.json','teams.json')]
NEED=dict(QB=1,RB=1,WR=3,TE=1,OT=2,OG=2,C=1,DE=2,DT=2,OLB=2,ILB=1,CB=2,FS=1,SS=1,K=1,P=1)
rows=list(csv.DictReader(open(sys.argv[1] if len(sys.argv)>1 else D/'roster.csv',encoding='utf-8-sig'))); T=max(SETS,key=lambda x:len(x&{r['team'] for r in rows})); err=[]; ids=set(); nums=set(); act=collections.Counter(); note=[]; cnt=collections.defaultdict(collections.Counter)
RATE=list(next(csv.reader(open(D/'roster.csv'))))[10:]
for i,r in enumerate(rows,2):
    on=r.get('status','active')=='active'
    if r['team'] not in T: err.append(f'line {i}: unknown team {r["team"]}')
    if r['player_id'] in ids: err.append(f'line {i}: duplicate player_id')
    if not (r['first'] or r['last']): err.append(f'line {i}: no name')
    if r['position'] not in {*NEED,'FB','LS'}: err.append(f'line {i}: unknown position {r["position"]}')
    if r.get('status','active') not in('active','injured','practice','suspended'): err.append(f'line {i}: unknown status {r["status"]}')
    if r['number'] and not (r['number'].isdigit() and int(r['number'])<=99): err.append(f'line {i}: number must be 0-99')
    if on and r['number']:
        if (r['team'],r['number']) in nums: note.append(f'note, line {i}: number {r["number"]} is shared by two active players on {r["team"]}')
        nums.add((r['team'],r['number']))
    ids.add(r['player_id']); act[r['team']]+=on; cnt[r['team']][r['position']]+=1
    for k in RATE:
        if not (r[k] or '').isdigit() or not 0<=int(r[k])<=99: err.append(f'line {i}: {k} must be 0-99')
for t in sorted(T):
    n=sum(cnt[t].values())
    if n>100: err.append(f'{t}: {n} players, limit 100')
    err+= [f'{t}: needs {v} {p}, has {cnt[t][p]}' for p,v in NEED.items() if cnt[t][p]<v]
print(*note,sep='\n',end='\n' if note else ''); print('\n'.join(err[:50]) or f'OK: {len(rows)} players, {len(T)} teams, {sum(act.values())} active'); sys.exit(bool(err))
