#!/usr/bin/env python3
"""Builds teams.json, 32 crests and a fictional 53-man roster per team. Fixed seed: same result each run.
Usage: build-data.py <path to @iconify-json/game-icons/icons.json>"""
import json,random,csv,sys,pathlib
R=pathlib.Path(__file__).resolve().parent.parent; D=R/'data'; rnd=random.Random(2027)
raw=json.load(open(D/'teams.json')); icons=json.load(open(sys.argv[1]))['icons']
teams=[]
for i,t in enumerate(raw):
    if isinstance(t,dict): t=[t[k] for k in('division','city','nickname','icon','primary','secondary')]
    div,city,nick,icon,a,b=t
    words=city.replace('.','').split()
    ab=(words[0][0]+words[1][:2] if len(words)>1 else city[:3]).upper()
    teams.append(dict(id=ab,division=div,conference='Frontier' if i<16 else 'Atlantic',city=city,nickname=nick,icon=icon,primary=a,secondary=b,strength=rnd.randint(-5,5)))
assert len({t['id'] for t in teams})==32
SH=['M256 16 472 88v190c0 110-90 180-216 220C130 458 40 388 40 278V88z','M256 20A236 236 0 1 1 255.9 20z','M256 14 490 184 400 470H112L22 184z','M60 40h392v250L256 500 60 290z']
for i,t in enumerate(teams):
    p=SH[i%4]; g=icons[t['icon']]['body'].replace('currentColor',t['secondary'])
    y={0:118,1:126,2:134,3:92}[i%4]
    (R/'assets/logos'/f"{t['id']}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><path d="{p}" fill="{t["secondary"]}"/><path d="{p}" fill="{t["primary"]}" transform="translate(256 256) scale(.9) translate(-256 -256)"/><g transform="translate(121 {y}) scale(.527)">{g}</g></svg>')
json.dump(teams,open(D/'teams.json','w'),indent=1)
F='Andre Marcus Tyler Devin Caleb Jordan Isaiah Malik Trey Logan Darius Mason Elijah Cole Terrence Omar Wesley Grant Hector Luis Kofi Tavita Sione Bryce Dominic Reggie Quentin Nolan Austin Xavier Jamal Peter Corey Damon Emmett Felix Gavin Harlan Ivan Jerome Keon Lamont Miles Nico Orlando Preston Roman Silas Tobias Vince'.split()
L='Abernathy Baptiste Calloway Dunmore Eastwick Fairbanks Galloway Hargrove Ingleby Jessup Kirkland Lockridge Merriweather Northcutt Okonjo Pemberton Quarles Ravenell Satterfield Thibodeaux Underhill Vandermeer Whitlock Yarborough Zeller Ashby Birdsong Crenshaw Delacroix Everhart Fontenot Greenlee Holloway Ivory Kealoha Langston Mckinnon Nettles Oyelaran Pruitt Rutledge Stanfield Tuiasosopo Upshaw Vickers Winslow Ainsley Broussard Culpepper Dockery Falani Hightower Kingsbury Ledbetter Montrose Osgood Peacock Redfern Sturdivant Trammell'.split()
C=dict(QB=3,RB=3,FB=1,WR=5,TE=3,OT=4,OG=4,C=2,DE=4,DT=4,OLB=4,ILB=4,CB=5,FS=2,SS=2,K=1,P=1,LS=1); assert sum(C.values())==53
A='speed accel agility strength awareness stamina throw_power throw_acc catch route carry break_tackle pass_block run_block tackle block_shed zone_cov man_cov kick_power kick_acc'.split()
B=dict(QB=dict(speed=72,throw_power=88,throw_acc=82,carry=60),RB=dict(speed=88,agility=87,carry=84,break_tackle=80,catch=66),FB=dict(speed=76,strength=78,run_block=72,carry=72),WR=dict(speed=89,agility=86,catch=82,route=80),TE=dict(speed=79,strength=76,catch=76,route=70,run_block=68),OT=dict(speed=60,strength=88,pass_block=80,run_block=79),OG=dict(speed=58,strength=89,pass_block=77,run_block=82),C=dict(speed=58,strength=87,pass_block=79,run_block=79),DE=dict(speed=78,strength=82,tackle=78,block_shed=78),DT=dict(speed=64,strength=91,tackle=77,block_shed=80),OLB=dict(speed=81,strength=77,tackle=80,block_shed=74,zone_cov=66),ILB=dict(speed=79,strength=76,tackle=84,zone_cov=70),CB=dict(speed=90,agility=88,man_cov=81,zone_cov=78,tackle=58),FS=dict(speed=88,zone_cov=81,man_cov=70,tackle=70),SS=dict(speed=86,zone_cov=77,man_cov=68,tackle=76),K=dict(kick_power=86,kick_acc=84),P=dict(kick_power=87,kick_acc=80),LS=dict(strength=74,pass_block=60))
SZ=dict(QB=(75,218),RB=(70,212),FB=(72,242),WR=(73,200),TE=(77,250),OT=(78,315),OG=(76,318),C=(75,306),DE=(76,270),DT=(75,312),OLB=(75,242),ILB=(73,236),CB=(71,193),FS=(73,202),SS=(72,208),K=(72,195),P=(74,210),LS=(74,240))
N=dict(QB=(1,19),RB=(20,49),FB=(20,49),WR=(10,19),TE=(80,89),OT=(60,79),OG=(60,79),C=(50,79),DE=(90,99),DT=(90,99),OLB=(40,59),ILB=(40,59),CB=(20,39),FS=(20,39),SS=(20,39),K=(1,19),P=(1,19),LS=(40,59))
names=[f'{a}|{b}' for a in F for b in L]; rnd.shuffle(names); rows=[]
for t in teams:
    used=set(); n=0
    for pos,c in C.items():
        for d in range(1,c+1):
            lo,hi=N[pos]; pool=[x for x in range(lo,hi+1) if x not in used] or [x for x in range(1,100) if x not in used]
            num=rnd.choice(pool); used.add(num); n+=1; f,l=names.pop().split('|'); q=t['strength']*.6-(d-1)*(5 if c<4 else 3)+rnd.gauss(0,4)
            r={a:max(25,min(99,round(B[pos][a]+q*(.45 if a in('speed','strength') else 1)+rnd.gauss(0,2)))) if a in B[pos] else rnd.randint(30,55) for a in A}
            r['awareness']=max(40,min(99,round(76+q+rnd.gauss(0,4)))); r['stamina']=rnd.randint(75,95)
            for a in('accel','agility'):
                if a not in B[pos]: r[a]=max(35,min(99,r['speed']+rnd.randint(-4,4)))
            key=[a for a in B[pos]]+['awareness']; h,w=SZ[pos]
            rows.append(dict(player_id=f"{t['id']}{n:02d}",team=t['id'],first=f,last=l,number=num,position=pos,depth=d,age=min(38,max(21,round(rnd.gauss(26,3)))),height_in=h+rnd.randint(-2,2),weight_lb=w+rnd.randint(-10,10),overall=round(sum(r[k] for k in key)/len(key)),**r))
with open(D/'roster.csv','w',newline='') as f:
    w=csv.DictWriter(f,rows[0]); w.writeheader(); w.writerows(rows)
print(len(teams),'teams',len(rows),'players',len({(r['first'],r['last']) for r in rows}),'unique names')
