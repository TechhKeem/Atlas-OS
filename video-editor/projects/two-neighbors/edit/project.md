# 2 Neighbors, Same Savings (story talking head, 2026-12-28)
41 s, no music. Hakeem asked for "a new talking head reel that's story based and informative".
- Sources (Drive, Launch Video): "2 Neighbors" and "Numbers Nobody Gave You" (kitchen, black tee) and "Simple Retirement Formula" (cream sweater, the
  private pension part). Each had a short reel already (Dec 25 and 26: Same Savings. One Ran Out at 78 / Why People Un-Retire / Retirement That
  Doesn't Fall Apart); this one joins them into a full story in a new look. Selfie camera saved them mirrored: the cut flips them.
- Order: `build_cut.py <raw> <work>` -> word times (sherpa-onnx parakeet) as `vo.json` -> `matte.py <work> 0 646` and `matte.py <work> 646 1300` side by side
  -> `base.py <work> park-path,office-executive hf/assets/aroll.mp4` (moves in `moves.json`) -> `build_hf.py <work>` -> `hyperframes@0.9.86 render --sdr` in `hf/` -> `finish.sh <work>`.
  hf/assets needs Outfit 400/600/800 and gsap 3.15.0.
- `matte.py` fills the coffee and the black mug, which the cutout model sees through.
- Neighbor numbers are worked out in `build_hf.py`: $500,000 at 65, $39,000 out each year, thirteen returns (-15, -10, -5, then +8 x 10) in both orders.
  Early drop runs out at 78; late drop still has about $250,000. Marked hypothetical on screen.
- Compliance: "for life" and "no matter what the market does" carry the claims-paying line on screen. Waiting on Hakeem's OK.
- v2 (2026-12-28, his note): when his clothes change to the sweater (21.5 to 32.9 s) the park changes to the executive office, then back.
