#!/usr/bin/env python3
"""Turns saved public roster feeds into a roster update file, for private use.
Players are spread over the game's own 32 teams by a league-wide draft. Ratings are our own estimate from this
season's production, experience and roster status; nothing comes from another game.
Usage: build-real-roster.py <folder of r*.json> <weekly stats csv> <out.csv>"""
import csv,json,sys,glob,random,pathlib,collections,re
src,stats,out=sys.argv[1:]; R=pathlib.Path(__file__).resolve().parent.parent/'data'; rnd=random.Random(2026)
teams=[t['id'] for t in json.load(open(R/'teams.json'))]; cols=next(csv.reader(open(R/'roster.csv')))
import importlib.util
code=(pathlib.Path(__file__).parent/'build-data.py').read_text(); ns={}
for name in('C','A','B'): exec(re.search(rf'^{name}=.*$',code,re.M).group(0).split('; assert')[0],ns)
QUOTA,ATT,BASE=ns['C'],ns['A'],ns['B']
norm=lambda s:re.sub(r'[^a-z]','',re.sub(r'\b(jr|sr|ii|iii|iv|v)\b\.?','',s.lower()))
f=lambda r,k:float(r.get(k) or 0); prod=collections.Counter(); games=collections.Counter()
for r in csv.DictReader(open(stats)):
    k=norm(r['player_display_name']); games[k]+=1
    prod[k]+=f(r,'fantasy_points_ppr')+f(r,'def_tackles_solo')+.5*f(r,'def_tackle_assists')+4*f(r,'def_sacks')+5*f(r,'def_interceptions')+1.5*f(r,'def_pass_defended')+3*f(r,'fg_made')
P=dict(QB='QB',RB='RB',FB='FB',WR='WR',TE='TE',OT='OT',OL='OT',G='OG',C='C',DE='DE',DT='DT',NT='DT',CB='CB',DB='CB',P='P',PK='K',LS='LS'); seen=set(); pl=[]; skipped=0
for p in sorted(glob.glob(src+'/r*.json')):
    for g in json.load(open(p)).get('athletes',[]):
        for a in g.get('items',[]):
            if a['id'] in seen: continue
            seen.add(a['id']); ab=a['position']['abbreviation']; w=int(a.get('weight') or 220)
            pos='ILB' if ab=='LB' and w<238 else 'OLB' if ab=='LB' else 'SS' if ab=='S' and w>=205 else 'FS' if ab=='S' else P.get(ab)
            if not pos: skipped+=1; continue
            pl.append(dict(first=a.get('firstName',''),last=a.get('lastName',''),number=a.get('jersey') or '',position=pos,age=a.get('age') or 25,height_in=int(a.get('height') or 73),weight_lb=w,exp=(a.get('experience') or {}).get('years',0),ps=g['position']=='practiceSquad',k=norm(a['fullName'])))
by=collections.defaultdict(list)
for p in pl: by[p['position']].append(p)
for L in by.values():
    order=sorted(L,key=lambda p:prod[p['k']]); n=max(1,len(L)-1)
    for i,p in enumerate(order): p['q']=(i/n*14-7)*(1 if prod[p['k']] else .5)+min(p['exp'],7)*.6+min(games[p['k']],7)*.4-(7 if p['ps'] else 0)-max(0,p['age']-31)*.5
    L.sort(key=lambda p:-p['q'])
used={t:set() for t in teams}; rows=[]; kept_no=changed=0
for pos,c in QUOTA.items():
    pool=by[pos]
    for d in range(1,c+1):
        order=teams[:]; rnd.shuffle(order)
        for t in order:
            if not pool: break
            i=next((i for i,p in enumerate(pool[:60]) if p['number'] and p['number'] not in used[t]),None)
            if i is None: i=0
            p=pool.pop(i); num=p['number']
            if not num or num in used[t]: num=next(str(x) for x in range(99,0,-1) if str(x) not in used[t]); changed+=1
            else: kept_no+=1
            used[t].add(num); b=BASE[pos]; q=p['q']
            r={a:max(25,min(99,round(b[a]+q*(.4 if a in('speed','strength') else 1)+rnd.gauss(0,1.5)))) if a in b else rnd.randint(30,55) for a in ATT}
            r['awareness']=max(40,min(99,round(70+q*.7+min(p['exp'],8)*1.5))); r['stamina']=rnd.randint(78,95)
            for a in('accel','agility'):
                if a not in b: r[a]=max(35,min(99,r['speed']+rnd.randint(-3,3)))
            key=list(b)+['awareness']
            rows.append({**dict(team=t,first=p['first'],last=p['last'],number=num,position=pos,depth=d,age=p['age'],height_in=p['height_in'],weight_lb=p['weight_lb'],overall=round(sum(r[x] for x in key)/len(key))),**r})
rows.sort(key=lambda r:(r['team'],list(QUOTA).index(r['position']),r['depth'])); n=collections.Counter()
for r in rows: n[r['team']]+=1; r['player_id']=f"{r['team']}{n[r['team']]:02d}"
with open(out,'w',newline='',encoding='utf-8') as fh: w=csv.DictWriter(fh,cols); w.writeheader(); w.writerows(rows)
print(len(pl),'players read,',skipped,'skipped;',len(rows),'placed; real number kept',kept_no,'assigned',changed,'; per team',min(n.values()),'-',max(n.values()))
