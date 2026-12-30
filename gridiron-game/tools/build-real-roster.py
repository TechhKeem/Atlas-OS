#!/usr/bin/env python3
"""Turns saved public roster feeds into a roster update file for the city teams, for private use.
Every player in the feed is kept: active, injured and practice squad, with his real city, position and jersey number.
`depth` is the full-strength order (injuries off). `chart_today` is his place on the real depth chart today (injuries on).
A blank number means the feed has none yet. Teammates may share a number only if at least one is not active. Ratings are our own estimate from this season's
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
            seen.add(a['id']); ab=a['position']['abbreviation']; w=int(a.get('weight') or 220); inj=(a.get('injuries') or [{}])[0]; con=a.get('contract') or {}
            pos='ILB' if ab=='LB' and w<238 else 'OLB' if ab=='LB' else 'SS' if ab=='S' and w>=205 else 'FS' if ab=='S' else P[ab]
            rank,slot=chart.get(a['id'],(None,'')); pos=SLOT.get(slot,pos) if ab in('LB','S') else pos
            grp=g['position']; status='practice' if grp=='practiceSquad' else 'injured' if grp=='injuredReserveOrOut' else 'suspended' if grp=='suspended' else 'active'
            pl.append(dict(player_id='E'+a['id'],rank=rank,hurt=status=='injured' or inj.get('status') in('Out','Injured Reserve'),ps=status=='practice',team=t['id'],first=a.get('firstName',''),last=a.get('lastName',''),number=a.get('jersey') or '',position=pos,listed_position=ab,
                status=status,injury=inj.get('status',''),injury_date=(inj.get('date') or '')[:10],chart_today='' if rank is None else rank+1,age=a.get('age') or '',experience=(a.get('experience') or {}).get('years',''),college=(a.get('college') or {}).get('name',''),
                salary=con.get('salary') or '',signed_through=con.get('signedThrough') or '',height_in=int(a.get('height') or 73),weight_lb=w,exp=(a.get('experience') or {}).get('years',0),k=norm(a['fullName'])))
by=collections.defaultdict(list)
for p in pl: p['s']=score(p); by[p['position']].append(p)
for L in by.values():
    order=sorted(L,key=lambda p:p['s']); n=max(1,len(L)-1)
    for i,p in enumerate(order): p['q']=(i/n*14-7)*(1 if p['s'] else .5)+min(p['exp'],7)*.6+min(games[p['k']],7)*.4-(9 if p['ps'] else 0)-max(0,(p['age'] or 25)-31)*.4+((3 if (p['s'] and i>n*.55) or float(p['salary'] or 0)>=8e6 else 0)+(2 if not p['s'] and float(p['salary'] or 0)>=8e6 else 0) if p['hurt'] else {0:3,1:0}.get(p['rank'],-2))
rows=[]; moved=[]
EXTRA='status injury injury_date chart_today listed_position experience college salary signed_through'.split()
for t in teams:
    squad=sorted((p for p in pl if p['team']==t['id']),key=lambda p:-p['q']); cnt=lambda x:sum(p['position']==x for p in squad)
    for pos,n in NEED.items():                                  # cover a spot nobody is listed at from the neighbouring position
        while cnt(pos)<n:
            c=[p for p in squad if p['position']==SIB.get(pos)]
            if len(c)<=NEED.get(SIB.get(pos),0): break
            c[-1]['position']=pos; moved.append(f"{t['id']} {c[-1]['last']}->{pos}")
    depth=collections.Counter(); squad.sort(key=lambda p:(list(QUOTA).index(p['position']),-p['q']))
    for p in squad:
        pos=p['position']; depth[pos]+=1; b=BASE[pos]; q=p['q']*.8-1; rnd.seed(p['player_id'])
        r={a:max(25,min(99,round(b[a]+q*(.4 if a in('speed','strength') else 1)+rnd.gauss(0,1.2)))) if a in b else rnd.randint(30,55) for a in ATT}
        r['awareness']=max(40,min(99,round(70+q*.7+min(p['exp'],8)*1.5))); r['stamina']=rnd.randint(78,95)
        for a in('accel','agility'):
            if a not in b: r[a]=max(35,min(99,r['speed']+rnd.randint(-3,3)))
        key=list(b)+['awareness']
        rows.append({**{c:p[c] for c in('player_id','team','first','last','number','position','age','height_in','weight_lb',*EXTRA)},'depth':depth[pos],'overall':round(sum(r[x] for x in key)/len(key)),**r})
# Put the league's starters on the same scale the game engine is tuned to (data/roster.csv), position by position.
# Without this, one side of the ball is rated higher across the league and every score comes out wrong.
FIRST=dict(QB=1,RB=1,FB=1,WR=3,TE=1,OT=2,OG=2,C=1,DE=2,DT=2,OLB=2,ILB=2,CB=3,FS=1,SS=1,K=1,P=1,LS=1)
ref=list(csv.DictReader(open(R/'roster.csv'))); mean=lambda L:sum(L)/len(L)
for pos,n in FIRST.items():
    mine=[r for r in rows if r['position']==pos]; keys=list(BASE[pos])+['awareness']
    for k in keys:
        st=[r[k] for r in mine if r['depth']<=n]; rf=[int(r[k]) for r in ref if r['position']==pos and int(r['depth'])<=n]
        if not st: continue
        gap=mean(rf)-mean(st)
        for r in mine: r[k]=max(25,min(99,round(r[k]+gap)))
    for r in mine: r['overall']=round(mean([r[k] for k in keys]))
with open(out,'w',newline='',encoding='utf-8') as fh: w=csv.DictWriter(fh,cols[:10]+EXTRA+cols[10:]); w.writeheader(); w.writerows(rows)
print(len(pl),'read;',len(rows),'saved;',dict(collections.Counter(r['status'] for r in rows)),'; no number:',sum(r['number']=='' for r in rows),'; moved:',moved)
