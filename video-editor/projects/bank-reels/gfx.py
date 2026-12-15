"""FK animated graphics for the voiceover versions of the bank reels.
Each builder gets wt(word) -> seconds from the line start (first word that starts with `word`) and the line length,
and returns (body_html, gsap_js, css). They sit in the middle band (y 430-1250); captions stay in the lower third."""
SAGE, SAGE_L, CHAR, WHITE, PLAT = "#5CA581", "#8FD6AE", "#20252D", "#FFFFFF", "#C1C4C8"
CHECK = f'<svg width="58" height="58" viewBox="0 0 24 24" style="vertical-align:-10px"><circle cx="12" cy="12" r="11" fill="{SAGE}"/><path d="M6.5 12.5l3.6 3.6L17.5 8.7" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>'
CROSS = f'<svg width="58" height="58" viewBox="0 0 24 24" style="vertical-align:-10px"><circle cx="12" cy="12" r="11" fill="{PLAT}"/><path d="M8 8l8 8M16 8l-8 8" stroke="{CHAR}" stroke-width="2.6" stroke-linecap="round"/></svg>'
CSS = f"""    .gcard {{ position:absolute; left:70px; right:70px; padding:46px 44px 50px; text-align:center; }}
    .glabel {{ font-weight:600; font-size:34px; letter-spacing:0.16em; color:{SAGE_L}; }}
    .grow {{ font-weight:800; font-size:76px; line-height:1.05; margin-top:26px; }}
    .gsage {{ color:{SAGE_L}; }}
    .gsmall {{ font-weight:600; font-size:44px; line-height:1.15; margin-top:22px; }}
    .gstrike {{ position:relative; display:inline-block; color:{PLAT}; }}
    .gstrike i {{ position:absolute; left:-6px; right:-6px; top:52%; height:8px; background:{SAGE_L}; border-radius:4px; transform-origin:0 50%; }}"""
POP = '    tl.fromTo("#{id}", {{ opacity: 0, y: 34, scale: 0.92 }}, {{ opacity: 1, y: 0, scale: 1, duration: 0.32, ease: "back.out(2)" }}, {t:.3f});'
CARD_IN = '    tl.fromTo("#gc", { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.3, ease: "power3.out" }, 0);'

def stack(label, rows, top=470):
    """rows: (word or seconds, html, cls). Each row pops in on its word."""
    def build(wt, dur):
        body = [f'    <div id="gc" class="gcard glass" style="top:{top}px"><div class="glabel">{label}</div>']
        js = [CARD_IN]
        for k, (w, html, cls) in enumerate(rows):
            body.append(f'      <div id="r{k}" class="{cls}">{html}</div>')
            t = w if isinstance(w, (int, float)) else wt(w)
            js.append(POP.format(id=f"r{k}", t=max(0.15, t - 0.05)))
            if "gstrike" in html: js.append(f'    tl.fromTo("#r{k} i", {{ scaleX: 0 }}, {{ scaleX: 1, duration: 0.3, ease: "power2.out" }}, {t + 0.45:.3f});')
        body.append("    </div>")
        return "\n".join(body), "\n".join(js), CSS
    return build

def convert():
    """TERM -> PERMANENT, no starting over (moms STEP-13)."""
    def build(wt, dur):
        box = "display:inline-block; padding:26px 34px; border-radius:26px; font-weight:800; font-size:70px"
        body = f'''    <div id="gc" class="gcard glass" style="top:470px"><div class="glabel">CONVERTIBLE MEANS</div>
      <div style="margin-top:34px"><span id="b1" style="{box}; background:rgba(255,255,255,0.12); border:2px solid rgba(255,255,255,0.4)">TERM</span></div>
      <svg id="arr" width="120" height="120" viewBox="0 0 24 24" style="margin:10px 0"><path id="ap" d="M12 3v16M6 13l6 6 6-6" stroke="{SAGE_L}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round" pathLength="1" style="stroke-dasharray:1; stroke-dashoffset:1"/></svg>
      <div><span id="b2" style="{box}; background:{SAGE}; color:{WHITE}">PERMANENT</span></div>
      <div id="r3" class="gsmall" style="margin-top:34px">{CHECK} &nbsp;NO STARTING OVER</div>
    </div>'''
        tp, tw = wt("permanent"), wt("without")
        js = "\n".join([CARD_IN, POP.format(id="b1", t=0.15),
                        f'    tl.to("#ap", {{ strokeDashoffset: 0, duration: 0.5, ease: "power2.inOut" }}, {tp - 0.6:.3f});',
                        POP.format(id="b2", t=tp - 0.05), POP.format(id="r3", t=tw - 0.05)])
        return body, js, CSS
    return build

def bars():
    """30 years saving vs almost no time planning (paycheck TRUTH-01)."""
    def build(wt, dur):
        bar = "height:64px; border-radius:32px; transform-origin:0 50%"
        body = f'''    <div id="gc" class="gcard glass" style="top:520px; text-align:left"><div class="glabel" style="text-align:center">WHERE THE TIME GOES</div>
      <div class="gsmall" style="margin-top:40px">SAVING <span class="gsage">30 YEARS</span></div>
      <div style="margin-top:14px; background:rgba(255,255,255,0.12); border-radius:32px"><div id="b1" style="{bar}; background:{SAGE}"></div></div>
      <div class="gsmall" style="margin-top:40px">PLANNING TO SPEND IT</div>
      <div style="margin-top:14px; background:rgba(255,255,255,0.12); border-radius:32px"><div id="b2" style="{bar}; background:{PLAT}; width:4%"></div></div>
    </div>'''
        js = "\n".join([CARD_IN,
                        f'    tl.fromTo("#b1", {{ width: "0%" }}, {{ width: "100%", duration: 1.0, ease: "power2.out" }}, {wt("30") - 0.1:.3f});',
                        f'    tl.fromTo("#b2", {{ scaleX: 0 }}, {{ scaleX: 1, duration: 0.3, ease: "power2.out" }}, {wt("planning") - 0.05:.3f});'])
        return body, js, CSS
    return build

def paychecks():
    """20-30 years of paychecks: a counter to 360 + a 30-cell year grid (paycheck TRUTH-02)."""
    def build(wt, dur):
        cells = "".join(f'<i id="c{k}" style="display:inline-block; width:118px; height:44px; margin:6px; border-radius:10px; background:rgba(255,255,255,0.14)"></i>' for k in range(30))
        body = f'''    <div id="gc" class="gcard glass" style="top:440px"><div class="glabel">RETIREMENT IS</div>
      <div style="font-weight:800; font-size:190px; line-height:1; margin-top:20px" class="gsage"><span id="n">0</span></div>
      <div style="font-weight:800; font-size:64px; line-height:1">PAYCHECKS</div>
      <div style="margin-top:30px; line-height:0">{cells}</div>
      <div id="r9" class="gsmall">YOU CREATE <span class="gsage">YOURSELF</span></div>
    </div>'''
        t0 = wt("20"); t1 = wt("paychecks"); ty = wt("yourself")
        js = [CARD_IN, f'    const cnt = {{ v: 0 }}; const nEl = document.querySelector("#n");',
              f'    tl.to(cnt, {{ v: 360, duration: {max(1.2, t1 - t0 + 0.6):.2f}, ease: "power1.inOut", onUpdate: () => {{ nEl.textContent = Math.round(cnt.v); }} }}, {t0:.3f});',
              f'    tl.to("#gc i", {{ backgroundColor: "{SAGE}", duration: 0.05, stagger: {max(1.2, t1 - t0 + 0.6) / 30:.3f} }}, {t0:.3f});',
              POP.format(id="r9", t=ty - 0.4)]
        return body, "\n".join(js), CSS
    return build

def balance_vs_income():
    """Know the balance, not the monthly income (paycheck TRUTH-07)."""
    def build(wt, dur):
        card = "position:absolute; left:70px; right:70px; padding:40px 44px; text-align:center"
        body = f'''    <div id="k1" class="glass" style="{card}; top:470px"><div class="glabel">YOUR BALANCE</div><div class="grow">KNOWN {CHECK}</div></div>
    <div id="k2" class="glass" style="{card}; top:820px; background:linear-gradient(140deg, rgba(32,37,45,0.95), rgba(92,165,129,0.85))"><div class="glabel">WHAT IT PAYS YOU EVERY MONTH</div><div class="grow"><span id="q" class="gsage" style="font-size:150px; display:inline-block">?</span></div></div>'''
        tb, tm = wt("balance"), wt("every")
        js = "\n".join([POP.format(id="k1", t=max(0.15, tb - 0.1)), POP.format(id="k2", t=tm - 0.4),
                        f'    tl.fromTo("#q", {{ rotation: -14 }}, {{ rotation: 14, duration: 0.35, yoyo: true, repeat: 3, ease: "sine.inOut" }}, {tm:.3f});'])
        return body, js, CSS
    return build

def split():
    """Not every dollar in the market near retirement (paycheck STEP-07). No percentages: shape only."""
    def build(wt, dur):
        body = f'''    <div id="gc" class="gcard glass" style="top:520px"><div class="glabel">CLOSE TO RETIREMENT</div>
      <div style="display:flex; height:150px; margin-top:40px; border-radius:30px; overflow:hidden">
        <div id="m" style="flex:0 0 100%; background:{PLAT}; color:{CHAR}; font-weight:800; font-size:48px; display:flex; align-items:center; justify-content:center">MARKET</div>
        <div id="p" style="flex:1 1 auto; background:{SAGE}; font-weight:800; font-size:48px; display:flex; align-items:center; justify-content:center; white-space:nowrap; overflow:hidden">PROTECTED</div>
      </div>
      <div id="r1" class="gsmall">NOT EVERY DOLLAR <span class="gsage">AT RISK</span></div>
      <div style="font-weight:400; font-size:26px; margin-top:18px; color:{PLAT}">Illustration only. The right mix depends on your situation.</div>
    </div>'''
        t = wt("market")
        js = "\n".join([CARD_IN, f'    tl.fromTo("#m", {{ flexBasis: "100%" }}, {{ flexBasis: "52%", duration: 0.7, ease: "power3.inOut" }}, {t - 0.2:.3f});',
                        POP.format(id="r1", t=t + 0.4)])
        return body, js, CSS
    return build

def chart():
    """Balance that goes up and down vs a paycheck you count on (paycheck STEP-06)."""
    def build(wt, dur):
        bal = "M20 300 L90 210 L150 260 L220 120 L280 330 L350 170 L420 380 L480 150 L550 280 L620 200 L690 340 L760 230 L820 290"
        body = f'''    <div id="gc" class="gcard glass" style="top:470px"><div class="glabel">PAYCHECK <span style="color:{WHITE}">VS</span> BALANCE</div>
      <svg width="840" height="430" viewBox="0 0 840 430" style="margin-top:24px">
        <line x1="20" y1="410" x2="820" y2="410" stroke="rgba(255,255,255,0.3)" stroke-width="3"/>
        <path id="lb" d="{bal}" stroke="{PLAT}" stroke-width="8" fill="none" stroke-linejoin="round" pathLength="1" style="stroke-dasharray:1; stroke-dashoffset:1"/>
        <path id="lp" d="M20 240 L820 240" stroke="{SAGE_L}" stroke-width="14" fill="none" stroke-linecap="round" pathLength="1" style="stroke-dasharray:1; stroke-dashoffset:1"/>
        <text id="tp" x="820" y="218" text-anchor="end" font-family="Outfit" font-weight="800" font-size="40" fill="{SAGE_L}" opacity="0">PAYCHECK</text>
        <text id="tb" x="820" y="400" text-anchor="end" font-family="Outfit" font-weight="800" font-size="40" fill="{PLAT}" opacity="0">BALANCE</text>
      </svg>
      <div style="font-weight:400; font-size:26px; margin-top:14px; color:{PLAT}">Illustration only. Not a projection.</div>
    </div>'''
        tp, tb = wt("paycheck"), wt("balance")
        js = "\n".join([CARD_IN,
                        f'    tl.to("#lp", {{ strokeDashoffset: 0, duration: 0.9, ease: "power2.inOut" }}, {tp - 0.1:.3f});',
                        f'    tl.to("#tp", {{ opacity: 1, duration: 0.2 }}, {tp + 0.6:.3f});',
                        f'    tl.to("#lb", {{ strokeDashoffset: 0, duration: 1.6, ease: "none" }}, {tb - 0.1:.3f});',
                        f'    tl.to("#tb", {{ opacity: 1, duration: 0.2 }}, {tb + 1.2:.3f});'])
        return body, js, CSS
    return build

# ---- top-band graphics for talking heads (y 150-460, above his cap: never over the face) ----
def chips(items, tail=None, top=200, size=46):
    """items: (word, TEXT) pills popping in a row; tail: (word, TEXT) line under them (e.g. A PLAN FOR EACH)."""
    def build(wt, dur):
        pills = "".join(f'<span id="c{k}" class="glass" style="display:inline-block; margin:0 7px; padding:16px 24px; border-radius:24px; font-weight:800; font-size:{size}px">{tx}</span>'
                        for k, (w, tx) in enumerate(items))
        body = f'    <div style="position:absolute; left:20px; right:20px; top:{top}px; text-align:center; white-space:nowrap">{pills}</div>'
        js = [POP.format(id=f"c{k}", t=max(0.1, wt(w) - 0.05)) for k, (w, tx) in enumerate(items)]
        if tail:
            body += (f'\n    <div id="tl" style="position:absolute; left:20px; right:20px; top:{top + 120}px; text-align:center; font-weight:800; font-size:72px; color:{SAGE_L}; '
                     f'-webkit-text-stroke:3px {CHAR}; paint-order:stroke fill; text-shadow:0 8px 24px rgba(0,0,0,0.45)">{tail[1]}</div>')
            js.append(POP.format(id="tl", t=wt(tail[0]) - 0.05))
        return body, "\n".join(js), CSS
    return build

def counter_top(word, n, label, sub):
    """Big number counting up in the top band (e.g. 200+ FAMILIES SINCE 2020)."""
    def build(wt, dur):
        body = f'''    <div id="gc" class="glass" style="position:absolute; left:230px; right:230px; top:100px; padding:16px 26px 20px; text-align:center">
      <div style="font-weight:800; font-size:100px; line-height:1; color:{SAGE_L}"><span id="n">0</span>+</div>
      <div style="font-weight:800; font-size:46px; line-height:1.1">{label}</div>
      <div style="font-weight:600; font-size:30px; letter-spacing:0.14em; color:{PLAT}; margin-top:6px">{sub}</div>
    </div>'''
        t0 = max(0.05, wt(word) - 0.6)
        js = "\n".join([POP.format(id="gc", t=0.05), '    const cnt = { v: 0 }; const nEl = document.querySelector("#n");',
                        f'    tl.to(cnt, {{ v: {n}, duration: 1.1, ease: "power2.out", onUpdate: () => {{ nEl.textContent = Math.round(cnt.v); }} }}, {t0:.3f});'])
        return body, js, CSS
    return build

def beats(a, b, word_b, top=190):
    """'A beats B': B gets struck through on its word (steps STEP-04: UNDERSTOOD plan beats HOPE)."""
    def build(wt, dur):
        body = f'''    <div style="position:absolute; left:20px; right:20px; top:{top}px; text-align:center; white-space:nowrap">
      <span id="c0" class="glass" style="display:inline-block; padding:18px 30px; border-radius:24px; font-weight:800; font-size:54px">{a}</span>
      <span id="c1" style="display:inline-block; font-weight:800; font-size:44px; margin:0 14px; padding:14px 22px; border-radius:20px; background:rgba(32,37,45,0.85); color:{SAGE_L}">BEATS</span>
      <span id="c2" class="gstrike" style="display:inline-block; font-weight:800; font-size:54px; background:rgba(32,37,45,0.8); padding:18px 30px; border-radius:24px">{b}<i></i></span>
    </div>'''
        tb = wt(word_b)
        js = "\n".join([POP.format(id="c0", t=0.1), POP.format(id="c1", t=max(0.3, tb - 1.2)), POP.format(id="c2", t=tb - 0.3),
                        f'    tl.fromTo("#c2 i", {{ scaleX: 0 }}, {{ scaleX: 1, duration: 0.3, ease: "power2.out" }}, {tb + 0.25:.3f});'])
        return body, js, CSS
    return build
