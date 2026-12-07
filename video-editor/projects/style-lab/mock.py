"""Style lab: current vs proposed bold captions, glass card and CTA, on real frames. Writes panels/*.png + sheet.png."""
import os, subprocess
D = os.path.dirname(os.path.abspath(__file__))
FONT = """@font-face{font-family:'O';font-weight:400;src:url('assets/outfit-latin-400-normal.woff2')}
@font-face{font-family:'O';font-weight:600;src:url('assets/outfit-latin-600-normal.woff2')}
@font-face{font-family:'O';font-weight:700;src:url('assets/outfit-latin-700-normal.woff2')}
@font-face{font-family:'O';font-weight:800;src:url('assets/outfit-latin-800-normal.woff2')}
*{margin:0;padding:0;box-sizing:border-box} body{width:1080px;height:1920px;overflow:hidden;font-family:'O';color:#fff;position:relative}
.bg{position:absolute;inset:0;background-size:cover;background-position:center}
.tag{position:absolute;left:30px;top:30px;background:#000a;color:#ffd84a;font:700 40px 'O';padding:10px 20px;border-radius:14px}
.hl{color:#5CA581} .sage{color:#5CA581}
.glass{background:linear-gradient(140deg,rgba(92,165,129,.92),rgba(32,37,45,.94));border:2px solid rgba(255,255,255,.38);border-radius:34px;box-shadow:0 20px 50px rgba(0,0,0,.35)}"""
P = {
 "1_cap_now": ("face.jpg", "CAPTIONS · NOW", """<div style="position:absolute;left:140px;right:140px;bottom:700px;text-align:center"><span style="display:inline-block;background:#20252D;padding:12px 26px;border-radius:22px;font-weight:600;font-size:52px">I just sent a <span style="color:#5CA581">friend</span></span></div>"""),
 "2_cap_A": ("face.jpg", "CAPTIONS · A: PUNCH WORD", """<div style="position:absolute;left:100px;right:100px;bottom:700px;text-align:center;line-height:1">
   <div style="display:inline-block;background:#20252D;padding:12px 26px 14px;border-radius:22px;font-weight:600;font-size:48px">I just sent a friend to</div><br>
   <div style="display:inline-block;margin-top:10px;font-weight:800;font-size:132px;letter-spacing:-.01em;color:#5CA581;text-shadow:0 8px 30px rgba(0,0,0,.55);-webkit-text-stroke:3px #20252D;paint-order:stroke fill">SANTORINI</div></div>"""),
 "3_cap_B": ("face.jpg", "CAPTIONS · B: BOLD STATEMENT", """<div style="position:absolute;left:60px;right:60px;bottom:690px;text-align:center;line-height:.98;font-weight:800;text-transform:uppercase;text-shadow:0 8px 30px rgba(0,0,0,.55);-webkit-text-stroke:3px #20252D;paint-order:stroke fill">
   <div style="font-size:92px">I JUST SENT A</div><div style="font-size:150px;color:#5CA581">FRIEND</div></div>"""),
 "4_card_now": ("broll.jpg", "GLASS CARD · NOW", """<div class="glass" style="position:absolute;left:100px;width:560px;top:300px;padding:20px 30px;height:196px"><div style="font-weight:600;font-size:25px;letter-spacing:.16em;opacity:.92">1 · ALL IN THE MARKET · JAMES</div><div style="font-weight:700;font-size:60px;margin-top:8px">$575,000</div><div style="font-size:30px;opacity:.92;margin-top:6px">left after just 3 years</div></div>"""),
 "5_card_bold": ("broll.jpg", "GLASS CARD · BOLD", """<div style="position:absolute;left:140px;right:140px;top:1330px;text-align:center"><span style="display:inline-block;background:#20252D;padding:12px 26px;border-radius:22px;font-weight:600;font-size:52px">All you <span style="color:#5CA581">gotta</span> do</span></div><div class="glass" style="position:absolute;left:80px;right:80px;top:300px;padding:26px 34px 30px;text-align:center"><div style="font-weight:600;font-size:26px;letter-spacing:.18em;opacity:.92">JAMES · AFTER 3 YEARS</div><div style="font-weight:800;font-size:170px;line-height:.95;letter-spacing:-.02em;margin-top:8px">$575K</div><div style="font-weight:800;font-size:44px;letter-spacing:.04em;color:#5CA581;margin-top:6px">DOWN 42%</div></div>"""),
 "6_cta_now": ("beach.jpg", "CTA · NOW", """<div style="position:absolute;left:330px;right:360px;top:250px;padding:12px 18px;border-radius:26px;background:#f6f7f9"><img src="assets/logo.png" style="width:100%;display:block"></div><div class="glass" style="position:absolute;left:230px;right:230px;top:370px;padding:20px 26px;text-align:center"><div style="font-weight:600;font-size:34px">Know someone retiring?</div><div style="font-weight:700;font-size:66px">Comment <span class="hl">PLAN</span></div><div style="font-size:30px">for my free retirement quiz</div><div style="font-weight:600;font-size:30px;color:#5CA581">hello.financekeem.com</div></div>"""),
 "7_cta_glass": ("beach.jpg", "CTA · BOLD IN GLASS", """<div class="glass" style="position:absolute;left:90px;right:90px;top:240px;padding:26px 30px 30px;text-align:center"><div style="font-weight:600;font-size:34px;letter-spacing:.06em">KNOW SOMEONE RETIRING?</div><div style="font-weight:800;font-size:96px;line-height:1;letter-spacing:.02em;margin-top:10px">COMMENT</div><div style="font-weight:800;font-size:230px;line-height:.9;letter-spacing:-.01em;color:#5CA581">PLAN</div><div style="font-size:32px;margin-top:10px">for my free retirement quiz · <span style="font-weight:600;color:#5CA581">hello.financekeem.com</span></div></div>"""),
 "8_cta_open": ("beach.jpg", "CTA · BOLD, NO CARD", """<div style="position:absolute;left:0;right:0;top:0;height:900px;background:linear-gradient(to bottom,rgba(32,37,45,.7),rgba(32,37,45,.45) 70%,rgba(32,37,45,0))"></div><div style="position:absolute;left:40px;right:40px;top:230px;text-align:center;line-height:.92;font-weight:800;text-shadow:0 8px 30px rgba(0,0,0,.45)"><div style="font-size:150px">COMMENT</div><div style="font-size:310px;color:#5CA581">PLAN</div><div style="font-weight:600;font-size:40px;line-height:1.3;margin-top:22px;text-shadow:none">for my free retirement quiz<br><span style="color:#5CA581">hello.financekeem.com</span></div></div>"""),
}
os.makedirs(os.path.join(D, "panels"), exist_ok=True)
js = ["const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});"]
for k, (bg, tag, body) in P.items():
    html = f"<html><head><style>{FONT}</style></head><body><div class='bg' style=\"background-image:url('assets/{bg}')\"></div>{body}<div class='tag'>{tag}</div></body></html>"
    fn = os.path.join(D, f"_{k}.html"); open(fn, "w").write(html)
    js.append(f"await p.goto('file://{fn}');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);await p.screenshot({{path:'{D}/panels/{k}.png'}});")
js.append("await b.close();})();")
open(os.path.join(D, "_shot.js"), "w").write("\n".join(js))
subprocess.run(["node", os.path.join(D, "_shot.js")], check=True, cwd=D)
from PIL import Image
rows = [["5_card_bold"]]
W, H = 360, 640
for i, r in enumerate(rows):
    s = Image.new("RGB", (W * len(r) + 10 * (len(r) - 1), H), "white")
    for j, k in enumerate(r):
        s.paste(Image.open(os.path.join(D, "panels", k + ".png")).resize((W, H)), (j * (W + 10), 0))
    s.save(os.path.join(D, "card_lower_third.png"))
print("ok")
