#!/usr/bin/env python3
"""Turns saved public roster feeds into a roster update file for the city teams, for private use.
Every player stays with his real city, position and jersey number. Ratings are our own estimate from this season's
production, efficiency, experience and roster status; nothing comes from another game.
Depth charts set starters and exact positions; a regular who is hurt or resting keeps his normal place.
Usage: build-real-roster.py <folder of r<feed_id>.json and d<feed_id>.json> <weekly stats csv> <out.csv>"""
import csv,json,sys,random,pathlib,collections,re
src,stats,out=sys.argv[1:]; H=pathlib.Path(__file__).resolve().parent; R=H.parent/'data'; rnd=random.Random(2026)
teams=json.load(open(R/'teams-cities.json')); cols=next(csv.reader(open(R/'roster.csv')))
code=(H/'build-data.py').read_text(); ns={}
for name in('C','A','B'): exec(re.search(rf'^{name}=.*$',code,re.M).group(0).split('; assert')[0],ns)
QUOTA,ATT,BASE=ns['C'],ns['A'],ns['B']
NEED=dict(QB=1,RB=1,WR=3,TE=1,OT=2,OG=2,C=1,DE=2,DT=2,OLB=2,ILB=1,CB=2,FS=1,SS=1,K=1,P=1,LS=1)
SIB=dict(FS='SS',SS='FS',ILB='OLB',OLB='ILB',C='OG',OG='C',DE='DT',DT='DE',OT='OG')
norm=lambda s:re.sub(r'[^a-z]','',re.sub(r'\b(jr|sr|ii|iii|iv|v)\b\.?','',s.lower()))
f=lambda r,k:float(r.get(k) or 0); prod=collections.Counter(); games=collections.Counter(); att=collections.Counter(); epa=collections.Counter()
for r in csv.DictReader(open(stats)):
    k=norm(r['player_display_name']); games[k]+=1; att[k]+=f(r,'attempts')+f(r,'sacks_suffered'); epa[k]+=f(r,'passing_epa')+f(r,'rushing_epa')
    prod[k]+=f(r,'fantasy_points_ppr')+f(r,'def_tackles_solo')+.5*f(r,'def_tackle_assists')+4*f(r,'def_sacks')+5*f(r,'def_interceptions')+1.5*f(r,'def_pass_defended')+3*f(r,'fg_made')
def score(p):
    k=p['k']; g=games[k]
    if not g: return 0
    if p['position']=='QB': return max(0.01,(10+40*epa[k]/max(att[k],60))*min(att[k],150)/150)   # efficiency, shrunk for few throws
    return prod[k]/(g+1.5)                                                                       # per game, shrunk for few games
P=dict(QB='QB',RB='RB',FB='FB',WR='WR',TE='TE',OT='OT',OL='OT',G='OG',C='C',DE='DE',DT='DT',NT='DT',CB='CB',DB='CB',P='P',PK='K',LS='LS'); seen=set(); pl=[]
SLOT=dict(fs='FS',ss='SS',mlb='ILB',lilb='ILB',rilb='ILB',ilb='ILB',wlb='OLB',slb='OLB',lolb='OLB',rolb='OLB'); chart={}
for t in teams:
    for c in json.load(open(f"{src}/d{t['feed_id']}.json"))['depthchart']:
        for slot,v in c['positions'].items():
            if slot in('pr','kr','h'): continue
            for i,a in enumerate(v['athletes']):
                if a['id'] not in chart or i<chart[a['id']][0]: chart[a['id']]=(i,slot)
for t in teams:
    for g in json.load(open(f"{src}/r{t['feed_id']}.json")).get('athletes',[]):
        for a in g.get('items',[]):
            if a['id'] in seen: continue
            seen.add(a['id']); ab=a['position']['abbreviation']; w=int(a.get('weight') or 220)
            pos='ILB' if ab=='LB' and w<238 else 'OLB' if ab=='LB' else 'SS' if ab=='S' and w>=205 else 'FS' if ab=='S' else P[ab]
            rank,slot=chart.get(a['id'],(None,'')); pos=SLOT.get(slot,pos) if ab in('LB','S') else pos
            pl.append(dict(rank=rank,hurt=g['position']=='injuredReserveOrOut',team=t['id'],first=a.get('firstName',''),last=a.get('lastName',''),number=a.get('jersey') or '',position=pos,age=a.get('age') or 25,height_in=int(a.get('height') or 73),weight_lb=w,exp=(a.get('experience') or {}).get('years',0),ps=g['position']=='practiceSquad',k=norm(a['fullName'])))
by=collections.defaultdict(list)
for p in pl: p['s']=score(p); by[p['position']].append(p)
for L in by.values():
    order=sorted(L,key=lambda p:p['s']); n=max(1,len(L)-1)
    for i,p in enumerate(order): p['q']=(i/n*14-7)*(1 if p['s'] else .5)+min(p['exp'],7)*.6+min(games[p['k']],7)*.4-(9 if p['ps'] else 0)-max(0,p['age']-31)*.4+((3 if p['s'] and i>n*.55 else 0) if p['hurt'] else {0:3,1:0}.get(p['rank'],-2))
rows=[]; clash=[]; moved=0
for t in teams:
    squad=sorted((p for p in pl if p['team']==t['id']),key=lambda p:-p['q']); cnt=lambda L,x:sum(p['position']==x for p in L)
    for pos,n in NEED.items():                                  # cover thin spots from the neighbouring position
        while cnt(squad,pos)<n:
            c=[p for p in squad if p['position']==SIB.get(pos)]
            if len(c)<=NEED.get(SIB.get(pos),0): break
            c[-1]['position']=pos; moved+=1
    pick=[]
    for quota in(NEED,QUOTA,None):
        for p in squad:
            if len(pick)<53 and p not in pick and (quota is None or cnt(pick,p['position'])<quota.get(p['position'],0)): pick.append(p)
    used=set(); depth=collections.Counter(); m=0
    pick.sort(key=lambda p:(list(QUOTA).index(p['position']),-p['q']))
    for p in sorted(pick,key=lambda p:-p['q']):
        if not p['number'] or p['number'] in used: p['old']=p['number'] or 'none'; p['number']=''
        else: used.add(p['number'])
    for p in pick:
        if not p['number']: p['number']=next(str(x) for x in range(99,0,-1) if str(x) not in used); used.add(p['number']); clash.append(f"{t['id']} {p['first']} {p['last']} {p['old']}->{p['number']}")
        pos=p['position']; depth[pos]+=1; m+=1; b=BASE[pos]; q=p['q']*.8-1
        r={a:max(25,min(99,round(b[a]+q*(.4 if a in('speed','strength') else 1)+rnd.gauss(0,1.2)))) if a in b else rnd.randint(30,55) for a in ATT}
        r['awareness']=max(40,min(99,round(70+q*.7+min(p['exp'],8)*1.5))); r['stamina']=rnd.randint(78,95)
        for a in('accel','agility'):
            if a not in b: r[a]=max(35,min(99,r['speed']+rnd.randint(-3,3)))
        key=list(b)+['awareness']
        rows.append({**{c:p[c] for c in('team','first','last','number','position','age','height_in','weight_lb')},'player_id':f"{t['id']}{m:02d}",'depth':depth[pos],'overall':round(sum(r[x] for x in key)/len(key)),**r})
with open(out,'w',newline='',encoding='utf-8') as fh: w=csv.DictWriter(fh,cols); w.writeheader(); w.writerows(rows)
print(len(pl),'read;',len(rows),'on rosters;',moved,'moved to a neighbouring position;',len(clash),'numbers assigned:',clash)
