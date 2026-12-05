"""Original ambient 'awe' swell (numpy): shimmering Lydian pad that blooms, bell sparkles, soft sub, long tail."""
import sys, wave
import numpy as np
SR=44100; out=sys.argv[1]; dur=float(sys.argv[2])
N=int(SR*dur); t=np.arange(N)/SR; rng=np.random.default_rng(7)
def hz(m): return 440*2**((m-69)/12)
L=np.zeros(N); R=np.zeros(N)
swell=np.clip(t/(dur*0.55),0,1)**1.6; fade=np.clip((dur-t)/2.5,0,1)*np.clip(t/1.5,0,1)
# D Lydian pad: D A E G# C# (shimmer octave added as it blooms)
for j,m in enumerate([38,50,57,62,64,68,73,76]):
    for det in (-0.07,0.0,0.08):
        f=hz(m)*(1+det/100*5); ph=rng.random()*6.28
        s=np.sin(2*np.pi*f*t+ph+0.15*np.sin(2*np.pi*0.2*t))
        g=(0.5 if m<50 else 0.32)*(1 if m<70 else swell)
        pan=-0.6+0.17*j
        L+=s*g*(1-max(pan,0)); R+=s*g*(1+min(pan,0))
amp=0.35+0.65*swell
L*=amp; R*=amp
# bell sparkles, rising density
for k in range(int(dur*2.2)):
    t0=rng.uniform(1.5,dur-2); m=rng.choice([74,76,78,81,85,86,88]); n=int(2.5*SR); i0=int(t0*SR)
    if rng.random()>0.3+0.7*(t0/dur): continue
    tt=np.arange(min(n,N-i0))/SR; s=(np.sin(2*np.pi*hz(m)*tt)+0.3*np.sin(2*np.pi*hz(m)*2.76*tt))*np.exp(-tt*1.8)*0.12
    p=rng.uniform(-0.8,0.8); L[i0:i0+len(tt)]+=s*(1-max(p,0)); R[i0:i0+len(tt)]+=s*(1+min(p,0))
# simple multi-tap reverb
def verb(x):
    y=x.copy()
    for d,g in ((0.031,0.5),(0.047,0.45),(0.073,0.4),(0.113,0.35),(0.171,0.3),(0.263,0.25),(0.397,0.2)):
        k=int(d*SR); y[k:]+=x[:-k]*g
    return y
L,R=verb(L),verb(R[::1])
st=np.stack([L,R],1)*fade[:,None]; st/=np.abs(st).max(); st*=0.85
with wave.open(out,"wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype(np.int16).tobytes())
print("ok")
