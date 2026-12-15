# LBIR — TikTok ad (talking head template), 2026-12-06
Source: Drive `LBIR.mp4` (79.6 s, one take). Cut 72.1 s: pauses squeezed to 0.22 s, no retakes needed.
Layers: hook title "3 REAL FAMILIES. LIVING BENEFITS PAID OUT."; bold glass cards (Amanda $343,000 / Basim TAX-FREE /
Heather $220,000) with "Benefits and tax treatment vary by policy and state."; full-screen proof cards from the
testimonial screenshots he composited (held ~3 s, source credited); 4 punch words; bold caps captions under the chin.
TikTok safe area: text kept in x 150–930, above y 1500 (right rail + caption/CTA button). Voice only, −14 LUFS.
Build: python cut.py → python build_hf.py → cd hf && npx --yes hyperframes@0.9.86 render --sdr -o ../../work/render.mp4 → ./finish.sh
