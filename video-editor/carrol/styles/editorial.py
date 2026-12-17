# Editorial: magazine page. Soft white paper, silver hairlines, huge light-weight headline, big folio number. Sage only as a small accent.
CSS = """body{background:#F6F7F9;color:#20252D}
.top{position:absolute;left:80px;right:80px;top:64px;display:flex;justify-content:space-between;font-size:24px;letter-spacing:.28em;text-transform:uppercase;font-weight:500;color:#6b7078;border-bottom:2px solid #C1C4C8;padding-bottom:22px}
.top b{color:#5CA581;font-weight:700}
.num{position:absolute;left:70px;top:150px;font-size:330px;font-weight:300;line-height:1;letter-spacing:-.06em;color:#C1C4C8}
.k{position:absolute;left:80px;top:520px;font-size:26px;letter-spacing:.3em;text-transform:uppercase;font-weight:600;color:#5CA581}
h1{position:absolute;left:80px;right:80px;top:575px;font-weight:600;font-size:88px;line-height:1.02;letter-spacing:-.03em}
.body{position:absolute;left:80px;right:140px;bottom:150px;border-top:2px solid #C1C4C8;padding-top:30px;font-size:36px;font-weight:300;line-height:1.38;color:#3b414a}
.cta{position:absolute;left:80px;bottom:60px;font-weight:700;font-size:34px;letter-spacing:.06em;text-transform:uppercase;border-bottom:4px solid #5CA581;padding-bottom:6px}
.foot{position:absolute;right:80px;bottom:64px;font-size:24px;letter-spacing:.2em;color:#9a9ea5}"""
def slide(i, n, s, e):
    cta = f"<div class='cta'>{e(s['cta'])}</div>" if s.get("cta") else f"<div class='foot'>{i} / {n}</div>"
    return (f"<div class='top'><span><b>FK</b> MANAGEMENT</span><span>By Finance Keem</span></div><div class='num'>{i:02d}</div>"
            f"<div class='k'>{e(s.get('kicker',''))}</div><h1>{e(s['heading'])}</h1><div class='body'>{e(s['body'])}</div>{cta}")
