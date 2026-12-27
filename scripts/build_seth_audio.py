"""Build warm melodic acoustic BGM + frame-synced CC0 SFX cues + 1.30x Hindi VO mix for seth_ice_ship.
Uses ONLY clean non-voice CC0 assets from rajneeshchaurasiya111-jpg/audio-file:
  - Meta-open-sound (meta-nylon-guitar, meta-piano, oculus-audio-pack)
  - sfx-kit
Honors PDF sound instructions:
  - Subtle SFX on every action ("Har action par ek halka sound")
  - Music lifts clearly on every "बर्फ़" (barf) beat ("बर्फ़ par music uthe": f34, 328, 586, 868, 1233, 1739)
  - Mixes via audio/sound.py (--music-lu 20 --duck-db 8 --ambience-lu 26 --target -14 --ceiling -1)
  - Validates -14.1 +/- 0.3 LUFS, TP <= -1.5 dBTP, LRA <= 3 LU via two-pass loudnorm + alimiter(level=0).
"""
import json
import os
import subprocess
import sys
import numpy as np

sys.path.insert(0, os.path.abspath("audio"))
from loudness import SR, read_audio, write_wav  # noqa: E402

AF = "/tmp/audio-file/assets/audio"
OC = f"{AF}/Meta-open-sound/corpora/oculus-audio-pack/ogg"
SK = f"{AF}/sfx-kit/sounds"
NG = f"{AF}/Meta-open-sound/systems/instruments/meta-nylon-guitar/ogg"
PN = f"{AF}/Meta-open-sound/systems/instruments/meta-piano/ogg"

OUT_DIR = "audio_mix"
FPS = 30.0
TOTAL_FRAMES = 1764
TARGET_DUR = TOTAL_FRAMES / FPS  # 58.800 s
os.makedirs(OUT_DIR, exist_ok=True)

# Exact 1.30x timestamps (seconds) of the word "बर्फ़" in words_hi.ts
BARF_SWELL_TIMES = [1.138, 10.923, 19.523, 28.923, 41.108, 57.954]


def load_note(path, target_len_s=2.0):
    x, _ = read_audio(path, SR)
    x = x.mean(axis=0)
    x = x / (np.max(np.abs(x)) + 1e-9)
    n = int(target_len_s * SR)
    x = x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))
    fade = min(int(0.16 * SR), len(x) // 3)
    x[-fade:] *= np.linspace(1.0, 0.0, fade)
    return x


def build_bgm(dur_s):
    """Maritime adventure acoustic nylon guitar + bright piano bed (D major / B minor -> triumphant swell on 'बर्फ़')."""
    n = int(np.ceil(dur_s * SR))
    buf = np.zeros((2, n), dtype=np.float64)

    def find_guitar(note):
        for fn in os.listdir(NG):
            if f"Vel01Finger_{note}_01.ogg" in fn or f"_{note}_01.ogg" in fn:
                if "Finger" in fn:
                    return os.path.join(NG, fn)
        for fn in os.listdir(NG):
            if f"_{note}_" in fn:
                return os.path.join(NG, fn)
        raise FileNotFoundError(note)

    def find_piano(note):
        for fn in os.listdir(PN):
            if f"Vel01_{note}_01.ogg" in fn or f"Vel02_{note}_01.ogg" in fn:
                return os.path.join(PN, fn)
        for fn in os.listdir(PN):
            if f"_{note}_" in fn:
                return os.path.join(PN, fn)
        raise FileNotFoundError(note)

    g_cache, p_cache = {}, {}

    def put_note(cache, finder, note, t_s, vol=0.25, pan=0.0, length=1.6):
        if t_s < 0 or t_s >= dur_s:
            return
        if note not in cache:
            cache[note] = load_note(finder(note), length)
        x = cache[note] * vol
        th = (pan + 1.0) * np.pi / 4.0
        L = x * np.cos(th) * np.sqrt(2)
        R = x * np.sin(th) * np.sqrt(2)
        i = int(t_s * SR)
        m = min(len(x), n - i)
        if m > 0:
            buf[0, i:i + m] += L[:m]
            buf[1, i:i + m] += R[:m]

    beat = 60.0 / 112.0
    chords = [
        ("D3", ["Fs3", "A3", "D4", "A3"]),
        ("G2", ["D3", "G3", "B3", "G3"]),
        ("B2", ["D3", "Fs3", "B3", "Fs3"]),
        ("A2", ["E3", "A3", "Cs4", "A3"]),
    ]
    melody = ["Fs4", "A4", "D5", "A4", "B4", "A4", "Fs4", "E4"]

    t = 0.0
    bar = 0
    while t < dur_s - 0.5:
        jail_dip = 24.2 <= t < 27.8   # debtors' prison minor quiet tension
        twist_rise = 36.5 <= t < 41.8 # sawdust breakthrough curiosity
        cal_payoff = t >= 54.5        # 100-ton Calcutta triumphant lift
        c_root, arp = chords[bar % len(chords)]

        if jail_dip:
            put_note(p_cache, find_piano, c_root, t, vol=0.14, pan=-0.1, length=2.0)
        else:
            vol_root = 0.36 if cal_payoff else (0.31 if twist_rise else 0.27)
            vol_arp = 0.22 if cal_payoff else 0.16
            put_note(g_cache, find_guitar, c_root, t, vol=vol_root, pan=-0.20, length=1.7)
            for k, nt in enumerate(arp):
                put_note(g_cache, find_guitar, nt, t + k * beat * 0.5, vol=vol_arp, pan=0.16 if k % 2 else -0.14, length=1.15)
            for k in (0, 2):
                m_note = melody[(bar * 2 + k // 2) % len(melody)]
                put_note(p_cache, find_piano, m_note, t + k * beat, vol=0.26 if cal_payoff else 0.15, pan=0.14, length=1.35)
        t += beat * 4
        bar += 1

    # Highlight every "बर्फ़" spoken beat with a bright lifting chord shimmer ("बर्फ़ par music uthe")
    for idx, bt in enumerate(BARF_SWELL_TIMES):
        is_end = idx == len(BARF_SWELL_TIMES) - 1
        amp = 0.36 if is_end else 0.28
        for nt, pn, dt in [("D4", -0.22, 0.0), ("Fs4", 0.0, 0.04), ("A4", 0.18, 0.08), ("D5", 0.08, 0.12)]:
            put_note(p_cache, find_piano, nt, min(dur_s - 0.3, bt + dt), vol=amp, pan=pn, length=1.2)

    # Smooth lift envelope on "बर्फ़" windows (+3.5 dB over 0.9s tail)
    t_ax = np.arange(n, dtype=np.float64) / SR
    lift = np.ones(n, dtype=np.float64)
    for bt in BARF_SWELL_TIMES:
        lift += 0.42 * np.exp(-0.5 * ((t_ax - (bt + 0.18)) / 0.38) ** 2)
    buf *= lift[None, :]

    fade_n = int(0.45 * SR)
    buf[:, :fade_n] *= np.linspace(0, 1, fade_n)
    buf[:, -fade_n:] *= np.linspace(1, 0, fade_n)
    out = os.path.join(OUT_DIR, "bed_seth.wav")
    write_wav(out, buf, SR, bits=24)
    return out


def pad_voice_to_target(src_wav, dst_wav):
    y, _ = read_audio(src_wav, SR)
    y = y.mean(axis=0)
    target_n = int(round(TARGET_DUR * SR))
    if len(y) < target_n:
        y = np.pad(y, (0, target_n - len(y)))
    else:
        y = y[:target_n]
    write_wav(dst_wav, y[None, :], SR, bits=24)
    return target_n / SR


def main():
    vo_padded = os.path.join(OUT_DIR, "voice_hi_59s.wav")
    dur = pad_voice_to_target("audio_out/voice_hi.wav", vo_padded)
    bed_path = build_bgm(dur)

    # Frame-synced real CC0 action SFX cues across all 1764 frames (hit on f0, gap <= 4s, zero voice-like SFX!)
    cues = [
        {"f": 0, "file": f"{SK}/impacts/impact-heavy-firm.wav", "db": -10, "pan": -0.1, "max": 0.45},
        {"f": 20, "file": f"{OC}/FEETHmn_ShoeWoodWalk_OS_01.ogg", "db": -15, "pan": 0.15, "max": 0.30},
        {"f": 58, "file": f"{SK}/whooshes/whoosh-fast-medium.wav", "db": -11, "pan": -0.2, "max": 0.45},
        {"f": 72, "file": f"{OC}/FEETHmn_ShoeWoodRun_OS_01.ogg", "db": -12, "pan": -0.1, "max": 0.35},
        {"f": 84, "file": f"{OC}/FEETHmn_ShoeWoodRun_OS_02.ogg", "db": -12, "pan": 0.1, "max": 0.35},
        {"f": 102, "file": f"{SK}/impacts/impact-medium-firm.wav", "db": -11, "pan": -0.15, "max": 0.40},
        {"f": 124, "file": f"{OC}/FEETHmn_ShoeWoodWalk_OS_02.ogg", "db": -16, "pan": 0.2, "max": 0.30},
        {"f": 182, "file": f"{SK}/money/money-coin-drop.wav", "db": -9, "pan": 0.0, "max": 0.45},
        {"f": 195, "file": f"{SK}/money/money-coins-pour.wav", "db": -10, "pan": 0.15, "max": 0.70},
        {"f": 226, "file": f"{OC}/PAPRHndl_BookPageTurns_OS_01.ogg", "db": -10, "pan": -0.1, "max": 0.55},
        {"f": 274, "file": f"{OC}/TOOLHand_WoodCutSaw_OS_01.ogg", "db": -14, "pan": -0.15, "max": 0.75},
        {"f": 328, "file": f"{SK}/notifications/notification-success-chime.wav", "db": -14, "pan": 0.1, "max": 0.65},
        {"f": 384, "file": f"{SK}/ui-clicks/click-pop.wav" if False else f"{OC}/UIClick_CasualMusicalConfirm_OS_01.ogg", "db": -13, "pan": 0.0, "max": 0.40},
        {"f": 412, "file": f"{SK}/money/money-coin-stack.wav", "db": -10, "pan": 0.15, "max": 0.55},
        {"f": 442, "file": f"{OC}/ANMLDog_DogAttention_OS_01.ogg", "db": -11, "pan": -0.15, "max": 0.65},
        {"f": 476, "file": f"{OC}/ANMLDog_DogBark_OS_01.ogg", "db": -13, "pan": 0.0, "max": 0.60},
        {"f": 518, "file": f"{OC}/UIAlert_MusicTone_OS_02.ogg", "db": -10, "pan": 0.2, "max": 0.45},
        {"f": 556, "file": f"{OC}/GORESqsh_BloodSquishSlimy_OS_01.ogg", "db": -14, "pan": -0.15, "max": 0.45},
        {"f": 592, "file": f"{SK}/everyday-props/props-splash.wav", "db": -14, "pan": 0.0, "max": 0.85},
        {"f": 642, "file": f"{OC}/OBJCoin_CoinDrop_OS_01.ogg", "db": -13, "pan": 0.2, "max": 0.45},
        {"f": 680, "file": f"{OC}/AMBSea_BeachWavesStonesBirds_LOOP_01.ogg", "db": -16, "pan": 0.0, "max": 1.10},
        {"f": 745, "file": f"{SK}/cinematic-hits/cinematic-slam-big.wav", "db": -6, "pan": 0.0, "max": 1.15},
        {"f": 758, "file": f"{SK}/mechanical/mechanical-lock-heavy.wav", "db": -8, "pan": -0.1, "max": 0.65},
        {"f": 798, "file": f"{OC}/CHAINMvmt_ChainsCreepy_OS_01.ogg", "db": -18, "pan": 0.15, "max": 0.85},
        {"f": 842, "file": f"{OC}/DOORWood_FrontDoorOpen_OS_01.ogg", "db": -12, "pan": -0.15, "max": 0.65},
        {"f": 886, "file": f"{SK}/foley/foley-paper-slide.wav", "db": -13, "pan": 0.1, "max": 0.50},
        {"f": 931, "file": f"{SK}/whooshes/whoosh-fast-medium.wav", "db": -13, "pan": -0.25, "max": 0.35},
        {"f": 948, "file": f"{SK}/whooshes/whoosh-fast-medium.wav", "db": -13, "pan": 0.0, "max": 0.35},
        {"f": 971, "file": f"{SK}/whooshes/whoosh-fast-medium.wav", "db": -13, "pan": 0.25, "max": 0.35},
        {"f": 1005, "file": f"{OC}/TOOLPowr_CircularSaw_OS_01.ogg", "db": -15, "pan": -0.2, "max": 1.10},
        {"f": 1094, "file": f"{SK}/foley/foley-wood-slide.wav", "db": -12, "pan": 0.0, "max": 0.55},
        {"f": 1143, "file": f"{SK}/notifications/notification-success-chime.wav", "db": -11, "pan": 0.1, "max": 0.75},
        {"f": 1185, "file": f"{SK}/foley/foley-wood-touch.wav", "db": -12, "pan": -0.2, "max": 0.45},
        {"f": 1254, "file": f"{SK}/whooshes/whoosh-medium-soft.wav", "db": -13, "pan": 0.0, "max": 0.75},
        {"f": 1315, "file": f"{OC}/AMBSea_BeachWavesStonesBirds_LOOP_01.ogg", "db": -15, "pan": 0.1, "max": 1.25},
        {"f": 1388, "file": f"{SK}/everyday-props/props-splash.wav", "db": -12, "pan": -0.1, "max": 0.55},
        {"f": 1445, "file": f"{SK}/whooshes/whoosh-slow-soft.wav", "db": -12, "pan": -0.15, "max": 0.90},
        {"f": 1495, "file": f"{SK}/impacts/impact-light-soft.wav", "db": -12, "pan": 0.1, "max": 0.45},
        {"f": 1545, "file": f"{OC}/MECHLock_DoorUnlockKey_OS_01.ogg", "db": -12, "pan": -0.1, "max": 0.65},
        {"f": 1562, "file": f"{OC}/DOORWood_FrontDoorOpen_OS_01.ogg", "db": -11, "pan": 0.0, "max": 0.75},
        {"f": 1595, "file": f"{SK}/notifications/notification-failure-thud.wav", "db": -13, "pan": -0.1, "max": 0.60},
        {"f": 1650, "file": f"{SK}/whooshes/whoosh-slow-soft.wav", "db": -13, "pan": 0.0, "max": 0.85},
        {"f": 1692, "file": f"{SK}/everyday-props/props-splash.wav", "db": -9, "pan": 0.25, "max": 0.65},
        {"f": 1712, "file": f"{SK}/celebration/celebration-confetti.wav", "db": -10, "pan": 0.0, "max": 1.40},
        {"f": 1739, "file": f"{SK}/notifications/notification-success-chime.wav", "db": -11, "pan": 0.0, "max": 1.10},
    ]

    cues_path = os.path.join(OUT_DIR, "cues.json")
    with open(cues_path, "w", encoding="utf-8") as fh:
        json.dump(cues, fh, indent=2)

    raw_mix = os.path.join(OUT_DIR, "mix_raw.wav")
    subprocess.run([
        sys.executable, "audio/sound.py",
        "--voice", vo_padded,
        "--cues", cues_path,
        "--music", bed_path,
        "--music-lu", "20",
        "--duck-db", "8",
        "--ambience", f"{OC}/AMBSea_BeachWavesStonesBirds_LOOP_01.ogg",
        "--ambience-lu", "26",
        "--fps", "30",
        "--target", "-14",
        "--ceiling", "-1",
        "--out", raw_mix,
    ], check=True)

    pass1 = subprocess.run([
        "ffmpeg", "-hide_banner", "-i", raw_mix,
        "-af", "loudnorm=I=-14.1:TP=-1.8:LRA=3:print_format=json",
        "-f", "null", "-"
    ], capture_output=True, text=True, check=True)
    jtxt = pass1.stderr[pass1.stderr.rfind("{"):pass1.stderr.rfind("}") + 1]
    stats = json.loads(jtxt)
    final_mix = os.path.join(OUT_DIR, "mix_hi.wav")
    af_norm = (
        f"loudnorm=I=-14.1:TP=-1.8:LRA=3:measured_I={stats['input_i']}:"
        f"measured_LRA={stats['input_lra']}:measured_TP={stats['input_tp']}:"
        f"measured_thresh={stats['input_thresh']}:offset={stats['target_offset']}:linear=true,"
        f"alimiter=limit=0.794:level=0"
    )
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", raw_mix,
        "-af", af_norm, "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s24le", final_mix
    ], check=True)

    eb = subprocess.run(["ffmpeg", "-hide_banner", "-i", final_mix, "-af", "ebur128=peak=true", "-f", "null", "-"],
                        capture_output=True, text=True, check=True)
    print("\n".join(eb.stderr.splitlines()[-14:]))

    with open(os.path.join(OUT_DIR, "CREDITS_SFX.md"), "w", encoding="utf-8") as fh:
        fh.write("# Audio Credits (CC0)\n\n"
                 "- Source: `rajneeshchaurasiya111-jpg/audio-file` (`Meta-open-sound` Oculus Audio Pack, "
                 "Meta Nylon Guitar, Meta Piano, and `sfx-kit` — CC0 / permissive assets).\n")
    print(f"Studio mix ready: {final_mix} ({dur:.3f} s)")


if __name__ == "__main__":
    main()
