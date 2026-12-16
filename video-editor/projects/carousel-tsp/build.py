"""Two TSP carousels (1080x1350, 6 slides each), 2026-12-16.
  market/  "The market just turned negative. What that means for your TSP"
  funds/   "Which TSP fund is best for you?"
Hakeem's look for these: every photo gets a flat black overlay at 40% (his request), glass cards in FK colours, Outfit only.
Run:  python -I build.py   then   node render.js   (writes <deck>/slides/slide-N.png)
Facts used (checked 2026-12-16): Dow and Nasdaq erased their 2026 gains on Dec 16 (AP); TSP gives two unrestricted
interfund transfers per calendar month, after that moves can only go into the G Fund; FERS agency match = 1% automatic +
up to 4% matching on a 5% contribution; new hires since Oct 2020 default into an age-based L Fund.
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
SAGE, SAGE_L, CHAR, SOFT, RED = "#5CA581", "#8FD6AE", "#20252D", "#F6F7F9", "#F08A7E"
N = 6

BASE = f"""
@font-face {{ font-family: 'Outfit'; font-weight: 300; src: url('../fonts/outfit-latin-300-normal.woff2') format('woff2'); }}
@font-face {{ font-family: 'Outfit'; font-weight: 400; src: url('../fonts/outfit-latin-400-normal.woff2') format('woff2'); }}
@font-face {{ font-family: 'Outfit'; font-weight: 600; src: url('../fonts/outfit-latin-600-normal.woff2') format('woff2'); }}
@font-face {{ font-family: 'Outfit'; font-weight: 700; src: url('../fonts/outfit-latin-700-normal.woff2') format('woff2'); }}
* {{ margin: 0; padding: 0; box-sizing: border-box; }}
html, body {{ width: 1080px; height: 1350px; overflow: hidden; background: {CHAR}; font-family: 'Outfit', sans-serif; color: {SOFT}; }}
.photo {{ position: absolute; inset: 0; background-size: cover; background-repeat: no-repeat; }}
.shade {{ position: absolute; inset: 0; background: rgba(0,0,0,0.40); }}   /* Hakeem: black overlay, 40% */
.glass {{ position: absolute; border-radius: 40px; padding: 40px 46px;
          background: linear-gradient(140deg, rgba(92,165,129,0.45) 0%, rgba(44,62,58,0.58) 38%, rgba(32,37,45,0.76) 100%);
          border: 1.5px solid rgba(255,255,255,0.30);
          box-shadow: 0 30px 70px rgba(0,0,0,0.40), inset 0 1.5px 0 rgba(255,255,255,0.40);
          backdrop-filter: blur(24px) saturate(150%); -webkit-backdrop-filter: blur(24px) saturate(150%); }}
.glass::before {{ content: ''; position: absolute; inset: 0; border-radius: 40px; pointer-events: none;
                  background: radial-gradient(120% 60% at 0% 0%, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0) 55%); }}
.glass > * {{ position: relative; }}
.kicker {{ font-weight: 700; font-size: 28px; letter-spacing: 0.2em; text-transform: uppercase; color: {SAGE_L}; }}
.deco {{ font-weight: 600; font-size: 70px; line-height: 1.06; letter-spacing: -0.015em; color: #fff; margin-top: 10px; }}
.deco em {{ font-style: normal; color: {SAGE_L}; }}
.rule {{ position: relative; height: 3px; width: 120px; margin: 22px 0 20px; background: linear-gradient(90deg, {SAGE_L}, rgba(143,214,174,0)); }}
.rule::after {{ content: ''; position: absolute; left: 130px; top: -4px; width: 10px; height: 10px; transform: rotate(45deg); background: {SAGE_L}; }}
.desc {{ font-size: 34px; font-weight: 300; line-height: 1.3; color: rgba(255,255,255,0.94); }}
.desc b {{ font-weight: 600; color: #fff; }}
.brand {{ position: absolute; left: 56px; top: 52px; font-weight: 300; font-size: 32px; letter-spacing: 0.18em; color: #fff; text-shadow: 0 2px 12px rgba(0,0,0,0.5); }}
.brand b {{ font-weight: 700; color: {SAGE_L}; letter-spacing: 0.08em; }}
.count {{ position: absolute; right: 56px; top: 48px; padding: 10px 22px; border-radius: 30px; font-weight: 600; font-size: 26px; letter-spacing: 0.08em;
          background: rgba(32,37,45,0.55); border: 1px solid rgba(255,255,255,0.25); }}
.swipe {{ display: inline-flex; align-items: center; gap: 14px; margin-top: 24px; padding: 14px 28px; border-radius: 40px; background: {SOFT}; color: {CHAR}; font-weight: 700; font-size: 30px; }}
.note {{ font-size: 24px; font-weight: 300; color: rgba(255,255,255,0.7); margin-top: 18px; letter-spacing: 0.01em; line-height: 1.3; }}
.list {{ margin-top: 4px; }}
.li {{ display: flex; gap: 20px; align-items: flex-start; padding: 13px 0; border-bottom: 1px solid rgba(255,255,255,0.14); }}
.compact .li {{ padding: 8px 0; }} .compact .li .tag {{ flex-basis: 62px; height: 62px; font-size: 34px; }} .compact .li .s {{ font-size: 25px; }}
.li:last-child {{ border-bottom: 0; }}
.li .tag {{ flex: 0 0 74px; height: 74px; border-radius: 20px; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 40px; background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.3); }}
.li .t {{ font-weight: 600; font-size: 34px; line-height: 1.1; }} .li .s {{ font-weight: 300; font-size: 27px; color: rgba(255,255,255,0.85); margin-top: 4px; line-height: 1.25; }}
.duo {{ display: flex; gap: 18px; margin-top: 6px; }}
.tile {{ flex: 1; border-radius: 26px; padding: 22px 24px; background: rgba(255,255,255,0.09); border: 1px solid rgba(255,255,255,0.18); }}
.tile .who {{ font-weight: 700; font-size: 26px; letter-spacing: 0.12em; text-transform: uppercase; color: rgba(255,255,255,0.78); }}
.tile .big {{ font-weight: 700; font-size: 56px; letter-spacing: -0.02em; margin-top: 8px; }}
.tile .s {{ font-weight: 300; font-size: 27px; margin-top: 6px; line-height: 1.25; }}
.tile.good {{ border-color: rgba(143,214,174,0.65); }} .tile.bad {{ border-color: rgba(240,138,126,0.65); }}
.neg {{ color: {RED}; }} .pos {{ color: {SAGE_L}; }}
.meter {{ display: flex; gap: 8px; margin: 6px 0 4px; }} .meter i {{ flex: 1; height: 12px; border-radius: 6px; background: linear-gradient(90deg, {SAGE_L}, #E8C46A, {RED}); }}
.ends {{ display: flex; justify-content: space-between; font-size: 22px; font-weight: 600; letter-spacing: .12em; color: rgba(255,255,255,0.75); }}
.cta {{ display: flex; align-items: center; justify-content: center; gap: 18px; margin-top: 26px; padding: 18px 0; border-radius: 48px; background: #3B7F5E; box-shadow: 0 14px 36px rgba(59,127,94,0.5); }}
.cta .c {{ font-weight: 700; font-size: 44px; letter-spacing: .04em; }} .cta .p {{ font-weight: 700; font-size: 64px; color: {SAGE_L}; letter-spacing: .04em; }}
.sig {{ margin-top: 16px; font-size: 26px; color: rgba(255,255,255,0.85); text-align: center; }}
"""
ARROW = '<svg width="34" height="22" viewBox="0 0 34 22"><path d="M2 11h27M21 3l8 8-8 8" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
BRAND = '<div class="brand"><b>FK</b> MANAGEMENT</div>'
EDU = "Educational only. Not investment advice. Past performance does not guarantee future results."
HYPO = "Hypothetical example for illustration only. Not investment advice."


def page(n, photo, pos, inner):
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{BASE}</style></head><body>
<div class="photo" style="background-image:url('../photos/{photo}.jpg'); background-position: {pos};"></div>
<div class="shade"></div>
{BRAND}
<div class="count">{n} / {N}</div>
{inner}
</body></html>"""


def cta(question):
    return f"""<div class="glass" style="left:56px; right:56px; bottom:56px; text-align:center;">
  <div class="kicker">Your turn</div>
  <div class="deco" style="font-size:56px;">{question}</div>
  <div class="cta"><span class="c">COMMENT</span><span class="p">PLAN</span></div>
  <div class="sig">for my free retirement quiz &middot; <b style="color:#fff">hello.financekeem.com</b></div>
  <div class="note">{EDU}</div>
</div>"""


DECKS = {
    "market": [
        page(1, "WSL-5", "50% 25%", f"""
<div class="glass" style="left:56px; right:56px; bottom:56px;">
  <div class="kicker">TSP &middot; Market update</div>
  <div class="deco" style="font-size:72px;">The market just turned <em>negative</em>.</div>
  <div class="rule"></div>
  <div class="desc">Here&rsquo;s what that means for your TSP, and the one move <b>not</b> to make.</div>
  <div class="swipe">Swipe {ARROW}</div>
</div>"""),
        page(2, "IMG_6481", "35% 30%", f"""
<div class="glass" style="left:56px; right:56px; bottom:60px;">
  <div class="kicker">What happened</div>
  <div class="deco" style="font-size:62px;">2026 gains, <em>erased</em></div>
  <div class="rule"></div>
  <div class="desc">This week the <b>Dow</b> and the <b>Nasdaq</b> wiped out their gains for the year, and the S&amp;P 500 is hovering near flat.</div>
  <div class="desc" style="margin-top:18px;">Your <b>C, S and I Funds</b> track these markets, so your balance may look smaller on your next statement.</div>
  <div class="note">Source: AP market close, Dec. 16, 2026.</div>
</div>"""),
        page(3, "IMG_7663", "50% 20%", f"""
<div class="glass" style="left:56px; right:56px; bottom:60px;">
  <div class="kicker">Mistake #1</div>
  <div class="deco" style="font-size:62px;">Panic-moving it all<br>to the <em>G Fund</em></div>
  <div class="rule"></div>
  <div class="duo">
    <div class="tile bad"><div class="who">Move after a drop</div><div class="s">You <b>sell low</b> and lock the loss in. Then you have to guess when to get back in.</div></div>
    <div class="tile good"><div class="who">Stay the course</div><div class="s">Your shares are still there when the market <b>recovers</b>.</div></div>
  </div>
  <div class="note">TSP allows 2 unrestricted interfund transfers a month. After that, you can only move money into the G Fund.</div>
</div>"""),
        page(4, "IMG_2851", "50% 35%", f"""
<div class="glass" style="left:56px; right:56px; bottom:60px;">
  <div class="kicker">Still working?</div>
  <div class="deco" style="font-size:62px;">A down market<br>is a <em>sale</em></div>
  <div class="rule"></div>
  <div class="duo">
    <div class="tile"><div class="who">$200 at $100/share</div><div class="big">2.0</div><div class="s">shares</div></div>
    <div class="tile good"><div class="who">$200 at $80/share</div><div class="big pos">2.5</div><div class="s">shares</div></div>
  </div>
  <div class="desc" style="margin-top:20px; font-size:31px;">Keep contributing at least <b>5%</b> so you get the full agency match (FERS: 1% automatic + up to 4% matching).</div>
  <div class="note">{HYPO}</div>
</div>"""),
        page(5, "IMG_6482", "40% 30%", f"""
<div class="glass" style="left:56px; right:56px; bottom:60px;">
  <div class="kicker">5 years or less to retirement?</div>
  <div class="deco" style="font-size:60px;">This is where a<br>drop <em>hurts most</em></div>
  <div class="rule"></div>
  <div class="desc">If you have to sell C, S or I shares in a down year to pay your bills, those losses become permanent.</div>
  <div class="desc" style="margin-top:16px;">Know how much you&rsquo;ll draw in your <b>first 3&ndash;5 years</b>, keep that part out of the swings, and cover your must-pay bills with income that <b>doesn&rsquo;t depend on the market</b>.</div>
</div>"""),
        page(6, "IMG_2855", "50% 30%", cta("Would your TSP survive<br>a <em>bad first year</em><br>of retirement?")),
    ],
    "funds": [
        page(1, "WSL-6", "50% 25%", f"""
<div class="glass" style="left:56px; right:56px; bottom:56px;">
  <div class="kicker">TSP &middot; G, F, C, S, I or L?</div>
  <div class="deco" style="font-size:74px;">Which TSP fund is <em>best</em> for you?</div>
  <div class="rule"></div>
  <div class="desc">It&rsquo;s not last year&rsquo;s winner. Two questions decide it.</div>
  <div class="swipe">Swipe {ARROW}</div>
</div>"""),
        page(2, "IMG_2843", "50% 35%", f"""
<div class="glass compact" style="left:56px; right:56px; bottom:56px; padding:30px 40px;">
  <div class="kicker">The 5 core funds</div>
  <div class="list" style="margin-top:8px;">
    <div class="li"><div class="tag">G</div><div><div class="t">Government securities</div><div class="s">Can&rsquo;t lose principal. Lowest growth.</div></div></div>
    <div class="li"><div class="tag">F</div><div><div class="t">Bonds</div><div class="s">Steadier than stocks, can still dip.</div></div></div>
    <div class="li"><div class="tag">C</div><div><div class="t">S&amp;P 500</div><div class="s">America&rsquo;s 500 largest companies.</div></div></div>
    <div class="li"><div class="tag">S</div><div><div class="t">Small &amp; mid-size U.S.</div><div class="s">More growth, bigger swings.</div></div></div>
    <div class="li"><div class="tag">I</div><div><div class="t">International</div><div class="s">Companies outside the U.S.</div></div></div>
  </div>
  <div class="meter"><i></i></div><div class="ends"><span>LOWER RISK</span><span>HIGHER RISK</span></div>
</div>"""),
        page(3, "IMG_2847", "50% 35%", f"""
<div class="glass" style="left:56px; right:56px; bottom:60px;">
  <div class="kicker">Question 1</div>
  <div class="deco" style="font-size:62px;">When do you need<br>the <em>money</em>?</div>
  <div class="rule"></div>
  <div class="list">
    <div class="li"><div class="tag" style="font-size:30px;">10+</div><div><div class="t">Years away</div><div class="s">Growth funds (C, S, I) have time to recover from drops.</div></div></div>
    <div class="li"><div class="tag" style="font-size:30px;">5&ndash;10</div><div><div class="t">Years away</div><div class="s">Blend growth with G and F, and shift a little each year.</div></div></div>
    <div class="li"><div class="tag" style="font-size:30px;">&lt;5</div><div><div class="t">Years away</div><div class="s">Protect what you&rsquo;ll spend first with G and F.</div></div></div>
  </div>
</div>"""),
        page(4, "IMG_5204", "50% 30%", f"""
<div class="glass" style="left:56px; right:56px; bottom:60px;">
  <div class="kicker">Question 2</div>
  <div class="deco" style="font-size:60px;">Could you sleep through<br>a <em>&minus;20%</em> year?</div>
  <div class="rule"></div>
  <div class="duo">
    <div class="tile"><div class="who">Balance</div><div class="big">$300K</div></div>
    <div class="tile bad"><div class="who">After &minus;20%</div><div class="big neg">$240K</div></div>
  </div>
  <div class="desc" style="margin-top:20px; font-size:31px;">If seeing that would make you sell, you&rsquo;re holding <b>more risk than you can live with</b>. Adjust before the drop, not during it.</div>
  <div class="note">{HYPO}</div>
</div>"""),
        page(5, "IMG_0313", "45% 30%", f"""
<div class="glass" style="left:56px; right:56px; bottom:60px;">
  <div class="kicker">Don&rsquo;t want to pick?</div>
  <div class="deco" style="font-size:66px;">The <em>L Funds</em></div>
  <div class="rule"></div>
  <div class="desc">Target-date funds that mix all five for you, rebalance automatically, and get <b>more conservative</b> as their date gets closer.</div>
  <div class="desc" style="margin-top:16px;">Choose the one closest to the year you&rsquo;ll <b>start withdrawing</b>, not the year you were born.</div>
  <div class="note">Hired since late 2020? You were enrolled in an L Fund by default. Check it still fits your plan.</div>
</div>"""),
        page(6, "IMG_2746", "50% 30%", cta("The best fund fits<br>your <em>timeline</em>,<br>not the headlines.")),
    ],
}

for deck, slides in DECKS.items():
    d = os.path.join(HERE, deck); os.makedirs(os.path.join(d, "slides"), exist_ok=True)
    for i, html in enumerate(slides, 1):
        open(os.path.join(d, f"slide-{i}.html"), "w").write(html)
    print(deck, len(slides), "slides")
