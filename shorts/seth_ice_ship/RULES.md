# RULES.md — `seth_ice_ship`

1. **Full 3D Textured Characters & Sets (Zero Flat Boxes / Zero Stick Cards):**
   - `char3d.ts` uses sculpted 3D heads, expressive brows/lids/irises, live blinking & chest breathing even inside 18-36f reaction holds (`Frame kabhi freeze na ho`), animated `sleeveRoll`, forehead `sweat`, woven `fabricPair` reliefs, and period 1830s pagdi/captain headgear.
   - All 7 sets (`200 m` apart) use textured timber planks, cobble/sand masonry reliefs, solid opaque cumulus clouds, sculpted hills, articulated 3D dog/shark, hinged cargo hold doors, and an open cutaway hold wall with visible trapped air bubbles and bouncing heat waves.
2. **Exact 27-Beat PDF Storyboard + Animation Rules:**
   - Every major reaction uses a 4-frame anticipation crouch (`jhukna`) -> sharp snap (`jhatka`) -> alive breathing/blinking hold (`reactCurve`).
   - ZERO crossfades (`xfade: []`) and ZERO popping props.
3. **1.30x Hindi Audio Mix & Hinglish Captions:**
   - `voice_hi.wav` prepped at exact `1.30x` (`58.52 s` -> padded cleanly to `58.80 s = 1764 f`), aligned 1-to-1 with `208` Hinglish words in `Montserrat ExtraBold` at `y = 1344`.
   - SFX on every action + music swells on every `"बर्फ़"` (`barf`) word (`f34, 328, 586, 868, 1233, 1739`), zero voice-like SFX, `-14.1 LUFS`, `LRA <= 3`, `TP <= -1.5 dBTP`.
4. **Stop 3 Mandatory Pause & 20-Shard GitHub Render:**
   - Render Stop 3 contact sheet + `1080p` hero stills + CIELAB + `checks.ts` across `20` shards (`max-parallel: 20`), show contact sheet images to the user and wait for explicit approval BEFORE running `render-parallel.yml`.
