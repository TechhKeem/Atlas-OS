"""Synthesize an original, royalty-free theatrical/cinematic cue (numpy only): low string drone that builds,
pulsing ostinato, timpani/boom hits on given beats, riser into a final swelling major chord.
Seeded: identical output every run.
Usage: python theatrical.py <out.wav> <duration_s> <hit1,hit2,...>   (hit times in seconds; last hit = climax)
"""
import sys, wave
import numpy as np

SR = 44100
out, dur = sys.argv[1], float(sys.argv[2])
hits = [float(x) for x in sys.argv[3].split(",")] if len(sys.argv) > 3 else [0.0]
N = int(SR * (dur + 2.5))
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(31)
t_all = np.arange(N) / SR


def hz(m): return 440.0 * 2 ** ((m - 69) / 12)


def lowpass(x, a):
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a * (x[i] - acc); y[i] = acc
    return y


def add(sig, t0, pan=0.0, gain=1.0):
    i0 = int(t0 * SR); n = min(len(sig), N - i0)
    if n <= 0: return
    L[i0:i0 + n] += sig[:n] * gain * (1 - max(pan, 0)); R[i0:i0 + n] += sig[:n] * gain * (1 + min(pan, 0))


def strings(midi, t0, length, vel, attack=1.2, pan=0.0):
    n = int(length * SR); t = np.arange(n) / SR; f = hz(midi); sig = np.zeros(n)
    for det in (-0.12, -0.04, 0.05, 0.13):            # detuned saw ensemble
        ph = (f * (1 + det / 100 * 6)) * t + rng.random()
        sig += 2 * (ph % 1) - 1
    sig = lowpass(sig / 4, 0.06 + 0.04 * vel)
    env = np.minimum(1, t / attack) * np.minimum(1, (length - t) / 0.8).clip(0, 1)
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t)
    add(sig * env * vib * vel, t0, pan)


def boom(t0, vel=1.0):
    n = int(2.6 * SR); t = np.arange(n) / SR
    f = 46 * np.exp(-t * 1.4) + 30                      # timpani/sub drop
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    click = rng.normal(0, 1, n) * np.exp(-t * 40) * 0.35
    tail = lowpass(rng.normal(0, 1, n), 0.02) * np.exp(-t * 1.6) * 0.5
    add((body + click + tail) * vel, t0, 0.0, 0.9)


def riser(t0, t1):
    n = int((t1 - t0) * SR); t = np.arange(n) / SR
    noise = rng.normal(0, 1, n)
    k = t / (t1 - t0)
    sig = lowpass(noise, 0.02) * (k ** 2.2) * 0.6
    add(sig, t0, 0.0)


# harmony: D minor -> Bb -> F -> C (sus) -> D major climax
CH = [(0.0, [38, 50, 57, 62]), (hits[1] if len(hits) > 1 else 3, [34, 46, 53, 58, 62]),
      (hits[2] if len(hits) > 2 else 6, [41, 53, 57, 60, 65]), (hits[3] if len(hits) > 3 else 8, [36, 48, 55, 60, 62, 67])]
climax = hits[-1]
for k, (t0, notes) in enumerate(CH):
    t1 = CH[k + 1][0] if k + 1 < len(CH) else climax
    vel = 0.28 + 0.14 * k
    for j, m in enumerate(notes):
        strings(m, t0, t1 - t0 + 0.9, vel * (1.0 if m < 50 else 0.7), attack=0.9 if k else 1.6, pan=(-0.4 + 0.2 * j) * 0.6)
# climax: D major, full and long
for j, m in enumerate([26, 38, 50, 54, 57, 62, 66, 69, 74]):
    strings(m, climax, dur - climax + 2.0, 0.85 * (1.0 if m < 50 else 0.75), attack=0.25, pan=(-0.5 + 0.12 * j))
# ostinato pulse (8ths on D) building from the 2nd hit
step = 60 / 112 / 2
t = hits[1] if len(hits) > 1 else 2.0
while t < climax - 0.05:
    n = int(0.22 * SR); tt = np.arange(n) / SR
    sig = (2 * ((hz(50) * tt) % 1) - 1) * np.exp(-tt * 14)
    add(lowpass(sig, 0.12) * (0.18 + 0.5 * (t / climax)), t, 0.15)
    t += step
riser(max(0, climax - 2.2), climax)
for h in hits:
    boom(h, 1.0 if h == climax else 0.75)

mx = np.max(np.abs(np.concatenate([L, R]))) or 1
fade = np.minimum(1, (dur + 2.5 - t_all) / 2.0).clip(0, 1)
L = L / mx * 0.89 * fade; R = R / mx * 0.89 * fade
cut = int((dur + 0.6) * SR)
with wave.open(out, "w") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.stack([L[:cut], R[:cut]], 1) * 32767).astype(np.int16).tobytes())
print("wrote", out, round(cut / SR, 2), "s")
