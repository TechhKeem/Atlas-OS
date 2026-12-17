# Original: charcoal, sage glass card, FK mark (matches carousel-sequence-risk)
CSS = """body{background:#20252D;color:#F6F7F9;background-image:linear-gradient(160deg,#2b333c,#20252D 60%)}
.brand{position:absolute;left:56px;top:52px;font-weight:300;font-size:32px;letter-spacing:.18em}.brand b{font-weight:700;color:#5CA581}
.count{position:absolute;right:56px;top:48px;padding:10px 22px;border-radius:30px;font-weight:600;font-size:26px;border:1px solid rgba(255,255,255,.25)}
.glass{position:absolute;left:56px;right:56px;bottom:64px;border-radius:40px;padding:46px;border:1.5px solid rgba(255,255,255,.3);
background:linear-gradient(140deg,rgba(92,165,129,.42),rgba(44,62,58,.55) 38%,rgba(32,36,45,.72));box-shadow:0 30px 70px rgba(0,0,0,.4),inset 0 1.5px 0 rgba(255,255,255,.4)}
.k{font-weight:700;font-size:28px;letter-spacing:.22em;text-transform:uppercase;color:#5CA581}
h1{font-weight:600;font-size:70px;line-height:1.06;letter-spacing:-.015em;margin-top:14px;color:#fff}
.rule{height:3px;width:120px;margin:24px 0;background:linear-gradient(90deg,#5CA581,rgba(92,165,129,0))}
p{font-size:35px;font-weight:300;line-height:1.3;color:rgba(255,255,255,.93)}
.cta{margin-top:28px;height:96px;border-radius:48px;background:#3B7F5E;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:34px}"""
def slide(i, n, s, e):
    cta = f"<div class='cta'>{e(s['cta'])}</div>" if s.get("cta") else ""
    return (f"<div class='brand'><b>FK</b> MANAGEMENT</div><div class='count'>{i} / {n}</div><div class='glass'>"
            f"<div class='k'>{e(s.get('kicker',''))}</div><h1>{e(s['heading'])}</h1><div class='rule'></div><p>{e(s['body'])}</p>{cta}</div>")
