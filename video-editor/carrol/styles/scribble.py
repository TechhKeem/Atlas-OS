# Scribble on notepad: ruled yellow-white paper, margin line, marker underline + circled words, tape. Outfit only (no handwriting font).
CSS = """body{background:#FBFAF4;color:#20252D;background-image:repeating-linear-gradient(transparent 0 71px,#c9d4dc 71px 73px);background-position:0 40px}
.margin{position:absolute;left:130px;top:0;bottom:0;width:3px;background:#e59a94}
.holes{position:absolute;left:44px;top:0;bottom:0;width:34px;background:radial-gradient(circle,#d9dde0 0 14px,transparent 15px) 0 0/34px 220px repeat-y}
.tape{position:absolute;left:420px;top:-18px;width:240px;height:70px;background:rgba(193,196,200,.7);transform:rotate(-3deg)}
.brand{position:absolute;left:170px;top:80px;font-weight:300;font-size:28px;letter-spacing:.18em}.brand b{font-weight:700;color:#5CA581}
.k{position:absolute;left:170px;top:210px;font-size:32px;font-weight:600;color:#5CA581;transform:rotate(-1.5deg)}
h1{position:absolute;left:170px;right:70px;top:270px;font-weight:600;font-size:84px;line-height:1.12;letter-spacing:-.02em;transform:rotate(-1deg)}
h1 span{background:linear-gradient(transparent 58%,rgba(92,165,129,.45) 58% 92%,transparent 92%);padding:0 6px}
.body{position:absolute;left:170px;right:90px;top:760px;font-size:42px;font-weight:400;line-height:73px;transform:rotate(.6deg)}
svg.sc{position:absolute;left:150px;top:640px;width:800px;height:40px}
.cta{position:absolute;left:170px;bottom:90px;padding:18px 40px;font-weight:700;font-size:38px;border:5px solid #20252D;border-radius:60px 40px 55px 45px;transform:rotate(-2deg);background:#fff}
.pg{position:absolute;right:60px;bottom:50px;font-size:26px;color:#8b9096}"""
def slide(i, n, s, e):
    words = e(s['heading']).split(" ")
    h = " ".join(words[:-2]) + (" " if len(words) > 2 else "") + "<span>" + " ".join(words[-2:]) + "</span>"
    cta = f"<div class='cta'>{e(s['cta'])}</div>" if s.get("cta") else ""
    return (f"<div class='margin'></div><div class='holes'></div><div class='tape'></div><div class='brand'><b>FK</b> MANAGEMENT</div>"
            f"<div class='k'>{e(s.get('kicker',''))}</div><h1>{h}</h1>"
            f"<svg class='sc' viewBox='0 0 800 40'><path d='M6 24 C120 8 240 34 380 18 S650 30 794 12' fill='none' stroke='#5CA581' stroke-width='7' stroke-linecap='round'/></svg>"
            f"<div class='body'>{e(s['body'])}</div>{cta}<div class='pg'>{i}/{n}</div>")
