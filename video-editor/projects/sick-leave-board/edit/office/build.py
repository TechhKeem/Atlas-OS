"""Same graphics and captions as ../board.html, floating in the office instead of on the white board. Writes hf/index.html."""
import re, subprocess, os
E = os.path.dirname(os.path.abspath(__file__)); subprocess.run(["python3", f"{E}/../build_hf.py"], check=True)
s = open(f"{E}/../hf/index.html").read()
def r(a, b, n=1):
    global s
    assert s.count(a) >= 1, a; s = s.replace(a, b)
r("background-image:radial-gradient(#C1C4C8 2.4px,transparent 2.6px);background-size:54px 54px;", "")
s = re.sub(r'<svg id="path".*?</svg>', "", s, flags=re.S)
s = re.sub(r'(<video id="aroll"[^>]*data-duration=")[\d.]+', r"\g<1>42.933", s)
r("object-fit:cover;z-index:3;transform-origin:0 0", "object-fit:cover;z-index:0")
r("const go=(st,t,d=.5)=>tl.to(V,{...st,duration:d,ease:'power2.inOut',onUpdate:paint},t);", "const go=()=>{};  // his moves are in base.py")
r("const cut=(st,t)=>tl.to(V,{...st,duration:.001,ease:'none',onUpdate:paint},t);", "const cut=()=>{};"); r("paint();\n", "")
# graphics leave upward when he takes the frame
up = "tl.to('#world',{y:-1100,duration:.36,ease:'power2.in'},%s);"
r("go(full(),19.0,.5);" if "go(full(),19.0,.5);" in s else "go(full(),19.0,.42);", up % 18.98); r("go(full(),34.16,.42);", up % 34.12)
r("tl.set('#world',{x:-3240},19.9)", "tl.set('#world',{x:-3240,y:0},19.9)"); r("tl.set('#world',{x:-7560},36.2)", "tl.set('#world',{x:-7560,y:0},36.2)")
r('<div class="abs big" id="s4h" style="left:135px;width:810px;text-align:center;top:290px;font-size:100px">', '<div class="card big" id="s4h" style="left:135px;width:810px;text-align:center;top:290px;height:122px;font-size:88px;line-height:112px">')
r("top:430px;width:393px;height:420px", "top:432px;width:393px;height:418px")
# closing card: COMMENT PLAN and the comment box above him, then the quiz
a, b = s.index('<div class="sc" style="left:7560px'), s.index("</div>\n<svg id=\"cur\"")
s = s[:a] + '''<div class="sc" style="left:7560px" id="s8">
  <div class="card" id="s8t" style="left:135px;top:290px;width:810px;height:330px;text-align:center"><div class="abs" style="left:0;width:804px;top:30px;font-weight:600;font-size:70px;line-height:1">COMMENT</div>
  <div class="abs big sage" id="s8p" style="left:0;width:804px;top:96px;font-size:220px;letter-spacing:-4px">PLAN</div></div>
  <div class="card" id="s8c" style="left:135px;top:654px;width:810px;height:150px;border-radius:75px"><div class="abs" id="s8ph" style="left:52px;top:48px;font-size:44px;color:#4a515c">Add a comment</div><div class="abs lab" style="left:52px;top:44px;font-size:52px"><span id="k0">P</span><span id="k1">L</span><span id="k2">A</span><span id="k3">N</span></div>
   <div class="chip" id="s8s" style="right:18px;top:18px;width:170px;height:108px;border-radius:54px;font-size:42px">Post</div></div>
  <div class="card" id="s8q" style="left:135px;top:640px;width:810px;height:210px;background:#20252D;border:none;color:#fff"><div class="abs" style="left:44px;top:32px;font-size:34px"><b class="sage" style="font-weight:800">FK</b> MANAGEMENT</div><div class="abs lab" style="left:44px;top:84px;font-size:50px">Your free<br>Retirement Quiz</div><div class="chip" style="right:36px;top:62px;width:240px;height:92px;font-size:40px;border-radius:26px">Start</div></div>
 </div>
''' + s[b:]
r("tl.set({}, {},", "pop('#s8t',38.5,{duration:.25}); pop('#s8c',38.62,{duration:.25}); tl.to('#s8c',{opacity:0,y:-20,duration:.2},40.4);\ntl.set({}, {},")
r("{x:900,y:1250},{x:760,y:790,", "{x:1000,y:1000},{x:830,y:735,")
s = re.sub(r"top:1500px", "top:925px", s)
open(f"{E}/hf/index.html", "w").write(s)
