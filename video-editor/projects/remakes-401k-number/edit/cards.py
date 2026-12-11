"""FK cards for the cut-out layout (top half, y 140-800, above the cut-out presenter; captions sit just under them).
Each builder: build(wt, dur) -> (body, js, css); wt(word) = seconds from the line start to the first word starting with
`word`. Brand only: Outfit, sage #5CA581 / light sage #8FD6AE, charcoal #20252D, white, platinum #C1C4C8, soft white #F6F7F9."""
SAGE, SAGE_L, CHAR, WHITE, PLAT, SOFT = "#5CA581", "#8FD6AE", "#20252D", "#FFFFFF", "#C1C4C8", "#F6F7F9"
CHECK = f'<svg width="54" height="54" viewBox="0 0 24 24" style="vertical-align:-10px"><circle cx="12" cy="12" r="11" fill="{SAGE}"/><path d="M6.5 12.5l3.6 3.6L17.5 8.7" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'
CSS = f"""    .box {{ position:absolute; left:60px; right:60px; top:150px; text-align:center; }}
    .kick {{ font-weight:600; font-size:32px; letter-spacing:0.16em; color:{SAGE_L}; }}
    .step {{ display:inline-block; padding:14px 30px; border-radius:24px; background:rgba(32,37,45,0.92); border:2px solid rgba(143,214,174,0.55); font-weight:800; font-size:44px; letter-spacing:0.02em; white-space:nowrap; }}
    .step b {{ color:{SAGE_L}; }}
    .paper {{ background:{SOFT}; color:{CHAR}; border-radius:26px; padding:34px 38px; text-align:left; box-shadow:0 24px 60px rgba(0,0,0,0.45); }}
    .paper .src {{ font-weight:700; font-size:24px; letter-spacing:0.14em; color:{SAGE}; }}
    .paper .hd {{ font-weight:700; font-size:46px; line-height:1.15; margin-top:14px; }}
    .paper .bd {{ font-weight:400; font-size:32px; line-height:1.35; margin-top:16px; color:#3a414c; }}
    .hl {{ position:relative; display:inline-block; z-index:0; }}
    .hl i {{ position:absolute; left:-4px; right:-4px; top:8%; bottom:4%; background:rgba(92,165,129,0.42); border-radius:6px; transform-origin:0 50%; z-index:-1; }}
    .chip {{ display:inline-block; margin:10px 8px; padding:18px 30px; border-radius:26px; font-weight:800; font-size:54px; }}
    .big {{ font-weight:800; line-height:1; }}
    .glass {{ background: linear-gradient(140deg, rgba(92,165,129,0.92), rgba(32,37,45,0.95)); border: 2px solid rgba(255,255,255,0.36); border-radius: 34px; box-shadow: 0 20px 50px rgba(0,0,0,0.35); }}
    .stamp {{ display:inline-block; padding:10px 26px; border:6px solid {SAGE}; border-radius:18px; color:{SAGE}; font-weight:800; font-size:56px; letter-spacing:0.06em; transform:rotate(-6deg); background:rgba(246,247,249,0.9); }}
    .note {{ font-weight:400; font-size:24px; color:{PLAT}; margin-top:12px; }}"""
POP = '    tl.fromTo("#{id}", {{ opacity: 0, y: 30, scale: 0.92 }}, {{ opacity: 1, y: 0, scale: 1, duration: 0.3, ease: "back.out(2)" }}, {t:.3f});'
SLAM = '    tl.fromTo("#{id}", {{ opacity: 0, scale: 1.8 }}, {{ opacity: 1, scale: 1, duration: 0.22, ease: "power4.out" }}, {t:.3f});'
HL = '    tl.fromTo("#{id} i", {{ scaleX: 0 }}, {{ scaleX: 1, duration: 0.35, ease: "power2.out" }}, {t:.3f});'
def T(x): return max(0.08, x)
def card(build):
    def f(wt, dur):
        body, js = build(wt, dur)
        return body, js, CSS
    return f

# ---------------- 401(k) ----------------
@card
def assets(wt, dur):
    body = f'''    <div class="box"><div id="k" class="kick">NOW ALLOWED IN 401(K) PLANS</div>
      <div style="margin-top:22px"><span id="c0" class="chip glass">PRIVATE EQUITY</span></div>
      <div><span id="c1" class="chip glass">PRIVATE CREDIT</span></div>
      <div><span id="c2" class="chip" style="background:{SAGE}; font-size:72px">EVEN CRYPTO</span></div></div>'''
    return body, "\n".join([POP.format(id="k", t=0.08), POP.format(id="c0", t=T(wt("private") - 0.05)), POP.format(id="c1", t=T(wt("credit") - 0.3)),
                            SLAM.format(id="c2", t=T(wt("crypto") - 0.05))])

@card
def harbor(wt, dur):
    dots = "".join(f'<span id="d{k}" style="display:inline-block; width:78px; height:78px; line-height:78px; margin:0 8px; border-radius:50%; background:rgba(255,255,255,0.14); font-weight:800; font-size:40px">{k + 1}</span>' for k in range(6))
    body = f'''    <div class="box"><div id="p" class="paper">
        <div class="src">U.S. DEPARTMENT OF LABOR · NEWS RELEASE · DEC 8, 2026</div>
        <div class="hd">US Department of Labor finalizes landmark investment selection rule for 401(k) plan fiduciaries</div>
        <div class="bd">…establishes a <span id="h" class="hl">safe harbor<i></i></span> for plan fiduciaries…</div></div>
      <div id="six" style="margin-top:30px"><div class="kick" style="margin-bottom:14px">A 6-STEP PROCESS</div>{dots}</div></div>'''
    ts = wt("six")
    js = [POP.format(id="p", t=0.08), HL.format(id="h", t=T(wt("harbor") - 0.25)), POP.format(id="six", t=T(ts - 0.4)),
          f'    tl.to("#six span", {{ backgroundColor: "{SAGE}", duration: 0.08, stagger: 0.12 }}, {ts:.3f});']
    return body, "\n".join(js)

@card
def prudent(wt, dur):
    body = f'''    <div class="box"><div id="g" class="glass" style="padding:40px 40px 46px">
        <div class="kick">FOLLOW THE PROCESS, AND THEY'RE</div>
        <div class="big" style="font-size:78px; margin-top:22px">“DEEMED TO HAVE<br>SATISFIED”</div>
        <div style="font-weight:400; font-size:34px; margin-top:16px; color:{SOFT}">their duty of prudence under the new rule</div></div>
      <div style="margin-top:34px"><span id="s" class="stamp">TREATED AS PRUDENT</span></div>
      <div id="pv" class="big" style="font-size:56px; margin-top:28px; color:{SAGE_L}">EVEN FOR PRIVATE INVESTMENTS</div></div>'''
    return body, "\n".join([POP.format(id="g", t=0.08), SLAM.format(id="s", t=T(wt("prudent") - 0.05)), POP.format(id="pv", t=T(wt("private") - 0.05))])

@card
def feb(wt, dur):
    tile = "display:inline-block; vertical-align:top; width:420px; margin:0 10px; padding:30px 20px 34px"
    body = f'''    <div class="box"><div id="t0" class="big" style="font-size:60px">YOUR PLAN TOMORROW: <span style="color:{SAGE_L}">NO CHANGE</span></div>
      <div style="margin-top:36px; white-space:nowrap">
        <div id="t1" class="glass" style="{tile}"><div class="kick">THE RULE IS</div><div class="big" style="font-size:76px; margin-top:18px">OPTIONAL</div></div>
        <div id="t2" class="glass" style="{tile}"><div class="kick">IT STARTS</div><div class="big" style="font-size:76px; margin-top:18px; color:{SAGE_L}">FEB 2027</div></div>
      </div></div>'''
    return body, "\n".join([POP.format(id="t0", t=T(wt("change") - 0.1)), POP.format(id="t1", t=T(wt("optional") - 0.1)), SLAM.format(id="t2", t=T(wt("February") - 0.05))])

@card
def cost(wt, dur):
    lock = f'<svg width="70" height="70" viewBox="0 0 24 24" style="vertical-align:-14px"><rect x="4" y="10" width="16" height="11" rx="2.5" fill="{SAGE}"/><path d="M8 10V7a4 4 0 0 1 8 0v3" stroke="{SAGE}" stroke-width="2.6" fill="none"/></svg>'
    body = f'''    <div class="box"><div id="g" class="glass" style="padding:40px 44px 44px; text-align:left">
        <div class="kick" style="text-align:center">PRIVATE INVESTMENTS</div>
        <div style="font-weight:800; font-size:50px; margin-top:30px">FEES <span style="color:{SAGE_L}">USUALLY HIGHER</span></div>
        <div style="display:flex; align-items:flex-end; gap:24px; height:170px; margin-top:14px">
          <div style="flex:1"><div id="b0" style="height:60px; border-radius:14px; background:{PLAT}"></div><div style="font-weight:600; font-size:26px; margin-top:8px; color:{PLAT}">INDEX FUND</div></div>
          <div style="flex:1"><div id="b1" style="height:160px; border-radius:14px; background:{SAGE}; transform-origin:50% 100%"></div><div style="font-weight:600; font-size:26px; margin-top:8px; color:{SAGE_L}">PRIVATE FUND</div></div></div>
        <div id="r2" style="font-weight:800; font-size:50px; margin-top:40px">{lock} &nbsp;HARDER TO <span style="color:{SAGE_L}">GET MONEY OUT</span></div>
        <div class="note">Illustration only. Fees and terms vary by fund.</div></div></div>'''
    tc = wt("cost")
    return body, "\n".join([POP.format(id="g", t=0.08), f'    tl.fromTo("#b1", {{ scaleY: 0 }}, {{ scaleY: 1, duration: 0.5, ease: "power3.out" }}, {T(tc - 0.05):.3f});',
                            POP.format(id="r2", t=T(wt("harder") - 0.1))])

def menu_rows():
    rows = [("S&amp;P 500 Index Fund", False), ("U.S. Bond Index Fund", False), ("Target Date 2050 Fund", True), ("International Index Fund", False)]
    tag = f'<span id="dft" style="display:inline-block; padding:6px 18px; border-radius:12px; background:{SAGE}; color:#fff; font-weight:800; font-size:28px; letter-spacing:0.08em">DEFAULT</span>'
    return "".join(f'<div style="display:flex; justify-content:space-between; align-items:center; padding:20px 6px; border-top:2px solid #dfe2e6; font-size:36px; font-weight:{700 if h else 500}">'
                   + (f'<span id="tdf" class="hl">{n}<i></i></span>{tag}' if h else f'<span>{n}</span>') + '</div>' for n, h in rows)

@card
def tdf(wt, dur):
    body = f'''    <div class="box"><div id="p" class="paper">
        <div class="src">YOUR 401(K) · FUND MENU</div>
        <div style="margin-top:12px">{menu_rows()}</div>
        <div class="note" style="color:#6b727c">Example menu for illustration.</div></div>
      <div style="margin-top:26px"><span id="f" class="chip glass" style="font-size:48px">FIRST PLACE THEY SHOW UP</span></div></div>'''
    tt = wt("target")
    return body, "\n".join([POP.format(id="p", t=0.08), POP.format(id="f", t=T(wt("first") - 0.05)), HL.format(id="tdf", t=T(tt - 0.1)),
                            SLAM.format(id="dft", t=T(wt("default") - 0.05))])

def step_head(n, txt): return f'<div id="sh" class="step"><b>{n}</b> · {txt}</div>'

@card
def one(wt, dur):
    body = f'''    <div class="box">{step_head("1", "CHECK THE EXPENSE RATIO")}
      <div id="p" class="paper" style="margin-top:28px">
        <div class="src">TARGET DATE 2050 FUND · DETAILS</div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:22px; font-size:40px; font-weight:500">
          <span>Expense ratio</span><span id="er" class="hl" style="font-weight:800; font-size:64px">0.12%<i></i></span></div>
        <div class="note" style="color:#6b727c">Example number. Yours is on your plan's fund page.</div></div>
      <div id="w" class="big" style="font-size:58px; margin-top:30px">WRITE IT DOWN <span style="color:{SAGE_L}">TODAY</span></div>
      <div id="n" style="font-weight:600; font-size:38px; margin-top:14px; color:{SOFT}">so you'll notice if it changes</div></div>'''
    return body, "\n".join([POP.format(id="sh", t=0.08), POP.format(id="p", t=T(wt("open") - 0.1)), HL.format(id="er", t=T(wt("ratio") - 0.4)),
                            POP.format(id="w", t=T(wt("write") - 0.05)), POP.format(id="n", t=T(wt("notice") - 0.1))])

@card
def two(wt, dur):
    env = f'<svg width="64" height="64" viewBox="0 0 24 24" style="vertical-align:-14px"><rect x="2.5" y="5" width="19" height="14" rx="2.5" fill="none" stroke="{SAGE}" stroke-width="2"/><path d="M3 6.5l9 6.5 9-6.5" stroke="{SAGE}" stroke-width="2" fill="none"/></svg>'
    body = f'''    <div class="box">{step_head("2", "READ EVERY NOTICE")}
      <div id="p" class="paper" style="margin-top:28px">
        <div class="src">{env} &nbsp;FROM YOUR 401(K) PLAN</div>
        <div class="hd" style="font-size:44px">Important notice: changes to your plan's investment options</div>
        <div class="bd">Fund changes have to be <span id="d" class="hl">disclosed to you<i></i></span>.</div></div>
      <div style="margin-top:34px"><span id="s" class="stamp">YOUR HEADS-UP</span></div></div>'''
    return body, "\n".join([POP.format(id="sh", t=0.08), POP.format(id="p", t=T(wt("notice") - 0.1)), HL.format(id="d", t=T(wt("disclosed") - 0.3)),
                            SLAM.format(id="s", t=T(wt("heads") - 0.05))])

@card
def three(wt, dur):
    q = "Are we adding private or alternative funds, and what will they cost?"
    body = f'''    <div class="box">{step_head("3", "ASK HR ONE QUESTION")}
      <div id="p" class="paper" style="margin-top:28px; font-size:32px">
        <div style="font-weight:700; font-size:28px; color:#6b727c">New message</div>
        <div style="padding:12px 0; border-bottom:2px solid #dfe2e6"><b>To:</b> HR / Benefits</div>
        <div style="padding:12px 0; border-bottom:2px solid #dfe2e6"><b>Subject:</b> Our 401(k) fund menu</div>
        <div style="font-weight:600; font-size:44px; line-height:1.25; margin-top:20px; min-height:170px"><span id="q"></span><span id="cur" style="color:{SAGE}">|</span></div>
        <div style="margin-top:10px"><span style="display:inline-block; padding:12px 34px; border-radius:16px; background:{SAGE}; color:#fff; font-weight:700; font-size:30px">Send</span></div></div></div>'''
    t0, t1 = wt("are"), wt("cost") + 0.4
    js = [POP.format(id="sh", t=0.08), POP.format(id="p", t=T(wt("ask") - 0.1)),
          f'    const Q = {q!r}; const qEl = document.querySelector("#q"); const qc = {{ v: 0 }};',
          f'    tl.to(qc, {{ v: Q.length, duration: {max(0.8, t1 - t0):.2f}, ease: "none", onUpdate: () => {{ qEl.textContent = Q.slice(0, Math.round(qc.v)); }} }}, {T(t0 - 0.1):.3f});']
    return body, "\n".join(js)

# ---------------- retirement number ----------------
def counter(id_, to, t0, d=0.7, fmt="usd"):
    f = '"$" + Math.round(c.v).toLocaleString("en-US")' if fmt == "usd" else 'Math.round(c.v).toLocaleString("en-US")'
    return (f'    {{ const c = {{ v: 0 }}; const el = document.querySelector("#{id_}"); tl.to(c, {{ v: {to}, duration: {d}, ease: "power2.out", '
            f'onUpdate: () => {{ el.textContent = {f}; }} }}, {T(t0):.3f}); }}')

@card
def step1(wt, dur):
    body = f'''    <div class="box">{step_head("STEP 1", "WHAT YOU'LL SPEND")}
      <div id="g" class="glass" style="margin-top:34px; padding:40px 30px 46px">
        <div class="kick">EVERY MONTH IN RETIREMENT</div>
        <div class="big" style="font-size:190px; margin-top:20px; color:{SAGE_L}"><span id="n">$?</span></div>
        <div class="big" style="font-size:56px; margin-top:10px">PER MONTH</div></div></div>'''
    t6 = wt("6")
    return body, "\n".join([POP.format(id="sh", t=0.08), POP.format(id="g", t=T(wt("spend") - 0.2)), counter("n", 6000, t6 - 0.15)])

@card
def step2(wt, dur):
    body = f'''    <div class="box">{step_head("STEP 2", "SUBTRACT SURE INCOME")}
      <div style="margin-top:26px"><span id="c0" class="chip glass">SOCIAL SECURITY</span><span id="c1" class="chip glass">PENSION</span></div>
      <div id="eq" class="glass" style="margin-top:26px; padding:34px 30px 40px">
        <div class="kick">SHOWS UP NO MATTER WHAT</div>
        <div class="big" style="font-size:120px; margin-top:18px; white-space:nowrap">$6,000 <span style="color:{SAGE_L}">−</span> <span id="n" style="color:{SAGE_L}">$?</span></div></div></div>'''
    t2 = wt("2")
    return body, "\n".join([POP.format(id="sh", t=0.08), POP.format(id="c0", t=T(wt("social") - 0.1)), POP.format(id="c1", t=T(wt("pension") - 0.1)),
                            POP.format(id="eq", t=T(t2 - 0.9)), counter("n", 2800, t2 - 0.1)])

@card
def step3(wt, dur):
    body = f'''    <div class="box">{step_head("STEP 3", "WHAT'S LEFT IS YOUR GAP")}
      <div id="g" class="glass" style="margin-top:34px; padding:34px 30px 44px">
        <div class="big" style="font-size:70px; color:{PLAT}">$6,000 − $2,800</div>
        <div class="big" style="font-size:190px; margin-top:16px; color:{SAGE_L}">= <span id="n">$?</span></div>
        <div id="l" class="big" style="font-size:48px; margin-top:16px">A MONTH, FOR AS LONG AS YOU LIVE</div></div></div>'''
    t3 = wt("3")
    return body, "\n".join([POP.format(id="sh", t=0.08), POP.format(id="g", t=T(wt("left") - 0.1)), counter("n", 3200, t3 - 0.15), POP.format(id="l", t=T(wt("long") - 0.3))])

@card
def x25(wt, dur):
    body = f'''    <div class="box"><div id="g" class="glass" style="padding:38px 30px 44px">
        <div class="kick">A COMMON STARTING POINT</div>
        <div id="r0" class="big" style="font-size:66px; margin-top:24px; white-space:nowrap">$3,200 × 12 = <span style="color:{SAGE_L}">$38,400</span><span style="font-size:40px"> /YR</span></div>
        <div id="r1" class="big" style="font-size:96px; margin-top:20px">× 25</div>
        <div class="big" style="font-size:150px; margin-top:16px; color:{SAGE_L}">≈ <span id="n">$?</span></div>
        <div class="note" style="color:{SOFT}">Hypothetical. Rules of thumb vary.</div></div></div>'''
    return body, "\n".join([POP.format(id="g", t=0.08), POP.format(id="r0", t=T(wt("yearly") - 0.1)), SLAM.format(id="r1", t=T(wt("times") - 0.05)),
                            counter("n", 960000, wt("960") - 0.5, d=0.9)])

@card
def calm(wt, dur):
    bal = "M20 120 L110 90 L190 150 L260 70 L330 110 L380 300 L450 250 L530 330 L610 230 L690 290 L760 200 L820 260"
    body = f'''    <div class="box"><div id="g" class="glass" style="padding:36px 30px 36px">
        <div class="kick">BALANCE <span style="color:{WHITE}">VS</span> MONTHLY INCOME</div>
        <svg width="840" height="400" viewBox="0 0 840 400" style="margin-top:20px">
          <line x1="20" y1="380" x2="820" y2="380" stroke="rgba(255,255,255,0.3)" stroke-width="3"/>
          <path id="lb" d="{bal}" stroke="{PLAT}" stroke-width="8" fill="none" stroke-linejoin="round" pathLength="1" style="stroke-dasharray:1; stroke-dashoffset:1"/>
          <text id="tb" x="455" y="370" text-anchor="middle" font-family="Outfit" font-weight="800" font-size="34" fill="{PLAT}" opacity="0">A BAD YEAR</text>
          <path id="lp" d="M20 200 L820 200" stroke="{SAGE_L}" stroke-width="14" fill="none" stroke-linecap="round" pathLength="1" style="stroke-dasharray:1; stroke-dashoffset:1"/>
        </svg>
        <div style="display:flex; justify-content:center; gap:40px; font-weight:800; font-size:36px; margin-top:6px">
          <span id="lgb" style="color:{PLAT}">━ BALANCE</span><span id="tp" style="color:{SAGE_L}; opacity:0">━ MONTHLY INCOME</span></div>
        <div class="note" style="color:{SOFT}">Illustration only. Not a projection.</div></div></div>'''
    tb, td, ti = wt("balance"), wt("drop"), wt("income")
    return body, "\n".join([POP.format(id="g", t=0.08), f'    tl.to("#lb", {{ strokeDashoffset: 0, duration: {max(1.0, td - tb + 0.8):.2f}, ease: "none" }}, {T(tb - 0.1):.3f});',
                            f'    tl.to("#tb", {{ opacity: 1, duration: 0.2 }}, {td + 0.3:.3f});',
                            f'    tl.to("#lp", {{ strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" }}, {T(ti - 0.4):.3f});',
                            f'    tl.to("#tp", {{ opacity: 1, duration: 0.2 }}, {ti + 0.4:.3f});'])

CARDS = {"401k": {"assets": assets, "harbor": harbor, "prudent": prudent, "feb": feb, "cost": cost, "tdf": tdf, "one": one, "two": two, "three": three},
         "number": {"step1": step1, "step2": step2, "step3": step3, "x25": x25, "calm": calm}}
