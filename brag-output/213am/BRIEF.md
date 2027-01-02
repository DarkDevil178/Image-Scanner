# 2:13 AM: Parts 1 and 2

**Spec:** 1080x1920 @ 30 fps, about 60 s per part. Format: a vertical story reel (a series, not a launch).
Audio: a licensed dark-suspense instrumental bed, recorded effects (clock, creak, phone, shower, car), and voiced dialogue (Kokoro TTS).

**Supplied:**
- Script: "2:13 AM", a 10-part reel script (Parts 1 and 2 are made here).
- Look reference: simple flat 2D cartoon characters inside realistic CGI 3D environments, with big bold subtitles.
- Render techniques the user asked for, every one used and visible:
  01 procedural noise, 02 normal mapping, 03 roughness map, 04 ambient occlusion, 05 soft shadows,
  06 subsurface scattering, 07 planar reflection, 08 water caustics, 09 Fresnel rim light, 10 volumetric fog,
  11 emissive bloom, 12 ACES tone mapping.

**Engine:** three.js (WebGL) scenes, rendered frame by frame in headless Chromium, so every frame is a pure function of time.
Characters are flat cut-outs drawn in SVG, placed in the 3D rooms as lit cards that cast soft shadows and carry a Fresnel rim.

**Characters (from the script):** Claire (wife, narrator), Ethan (husband), Sam (friend upstairs), Lily (Ethan's sister; a framed photo, and the woman's voice).
Look: skin-toned faces, black hair, small calm features, large heads on small bodies, thick dark outlines, flat colour.

**Signature:** every part opens on a one-second close-up of the clock at 2:13 AM.

**Bans (house rules that apply to a story reel):** no credits in the picture, no copyrighted audio in the repository, no fake data,
no hype copy. Subtitles carry the dialogue; on-screen text appears only for the cliffhanger line.
