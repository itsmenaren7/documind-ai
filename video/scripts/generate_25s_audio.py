"""Build 25.00s maxed-performance audio mix from already-cached Gemini Orus voice lines (0 API calls)."""

import subprocess
import wave
from pathlib import Path

import imageio_ffmpeg
import numpy as np

SR = 48000
DURATION_SEC = 25.0
N_SAMPLES = int(SR * DURATION_SEC)

ROOT = Path(__file__).resolve().parents[1]
SEG_DIR = ROOT / "public" / "assets" / "audio" / "tour" / "segments"
OUT_MIX = ROOT / "public" / "assets" / "audio" / "tour" / "sprint_25s_mix.wav"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

# Timeline starts in DocuMindSprint25s:
# Beat1(0.00s) -> Beat2(3.40s) -> Beat3(10.47s) -> Beat4(16.03s) -> Beat5(18.93s) -> Beat6(21.33s)
VOICE_CUES: list[tuple[str, float, float, float]] = [
    ("b1_framer_62b250a52b_48k.wav", 0.25, 3.00, 1.00),
    ("b4_framer_f39b4e1a95_48k.wav", 3.65, 6.50, 1.00),
    ("b5_framer_6fc0114a10_48k.wav", 10.65, 5.20, 1.12),
    ("b7_framer_af2ef97e5a_48k.wav", 16.25, 4.70, 1.12),
    ("s7_gemini_fbf2dbe326_48k.wav", 21.35, 3.40, 1.32),
]


def read_mono_wav(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as wf:
        raw = wf.readframes(wf.getnframes())
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def load_segment_at_tempo(fname: str, budget: float, tempo: float) -> np.ndarray:
    src = SEG_DIR / fname
    if tempo <= 1.01:
        data = read_mono_wav(src)
    else:
        tmp = SEG_DIR / f"_tmp25_{fname}"
        subprocess.run(
            [FFMPEG, "-y", "-loglevel", "error", "-i", str(src), "-af", f"atempo={tempo:.2f}", str(tmp)],
            check=True,
        )
        data = read_mono_wav(tmp)
        tmp.unlink(missing_ok=True)
    max_len = int(budget * SR)
    if len(data) > max_len:
        data = data[:max_len].copy()
        fade = min(len(data), int(0.04 * SR))
        data[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)
    return data


def build_music_bed() -> tuple[np.ndarray, np.ndarray]:
    t = np.arange(N_SAMPLES, dtype=np.float32) / SR
    roots = [110.0, 146.83, 130.81, 98.0]
    idx = (t / 2.0).astype(int) % 4
    bass_f = np.take(roots, idx)
    beat_p = (t * 2.0) % 1.0
    kick_env = np.exp(-beat_p * 18.0)
    kick = 0.16 * kick_env * np.sin(2 * np.pi * (50.0 + 75.0 * np.exp(-beat_p * 32.0)) * beat_p)

    step16 = (t * 8.0) % 1.0
    pluck_env = np.exp(-step16 * 12.0)
    arp_note = bass_f * np.where(((t * 4.0).astype(int) % 2) == 0, 4.0, 6.0)
    arp = 0.026 * pluck_env * np.sin(2 * np.pi * arp_note * t)
    pad = 0.032 * np.sin(2 * np.pi * (bass_f * 2.0) * t) + 0.020 * np.sin(2 * np.pi * (bass_f * 3.0) * t)

    # Pull music out cleanly for 0.55s right before calm end reveal (20.75s..21.30s) per launch craft
    breath = np.where((t >= 20.75) & (t < 21.30), 0.05, 1.0)
    fade_in = np.clip(t / 0.35, 0.0, 1.0)
    fade_out = np.clip((DURATION_SEC - t) / 1.4, 0.0, 1.0)
    mono = (kick + arp + pad) * breath * fade_in * fade_out
    return (
        mono + 0.008 * np.sin(2 * np.pi * (bass_f * 3.0) * t + 0.5) * breath * fade_in * fade_out,
        mono + 0.008 * np.sin(2 * np.pi * (bass_f * 4.0) * t + 1.2) * breath * fade_in * fade_out,
    )


def add_sfx(l: np.ndarray, r: np.ndarray, sec: float, sig: np.ndarray, pan: float = 0.0, gain: float = 1.0) -> None:
    s = int(sec * SR)
    if 0 <= s < N_SAMPLES:
        end = min(N_SAMPLES, s + len(sig))
        c = sig[: end - s] * gain
        l[s:end] += c * np.sqrt(0.5 * (1.0 - pan))
        r[s:end] += c * np.sqrt(0.5 * (1.0 + pan))


def main() -> None:
    vo = np.zeros(N_SAMPLES, dtype=np.float32)
    duck = np.ones(N_SAMPLES, dtype=np.float32)
    for fname, start, budget, tempo in VOICE_CUES:
        seg = load_segment_at_tempo(fname, budget, tempo)
        s = int(start * SR)
        end = min(N_SAMPLES, s + len(seg))
        vo[s:end] += seg[: end - s] * 0.96
        duck[max(0, s - int(0.1 * SR)) : min(N_SAMPLES, end + int(0.18 * SR))] = 0.32

    music_l, music_r = build_music_bed()

    # Tactile SFX synced a frame early on cuts & clicks
    sfx_l = np.zeros(N_SAMPLES, dtype=np.float32)
    sfx_r = np.zeros(N_SAMPLES, dtype=np.float32)
    t_w = np.linspace(0.0, 0.30, int(SR * 0.30), dtype=np.float32)
    whoosh = (0.09 * np.sin(2 * np.pi * np.cumsum(np.linspace(210, 1400, len(t_w))) / SR)) * (np.maximum(0.0, np.sin(np.pi * t_w / 0.30)) ** 1.6)
    t_c = np.linspace(0.0, 0.07, int(SR * 0.07), dtype=np.float32)
    pop = 0.20 * np.exp(-t_c * 85.0) * np.sin(2 * np.pi * 1550.0 * t_c) + 0.19 * np.exp(-t_c * 32.0) * np.sin(2 * np.pi * 88.0 * t_c)
    t_ch = np.linspace(0.0, 0.60, int(SR * 0.60), dtype=np.float32)
    chime = (0.08 * np.sin(2 * np.pi * 587.33 * t_ch) + 0.06 * np.sin(2 * np.pi * 880.0 * t_ch)) * np.exp(-t_ch * 6.5)

    for cut in (3.37, 10.43, 16.00, 18.90, 21.30):
        add_sfx(sfx_l, sfx_r, cut - 0.10, whoosh, gain=0.95)
    for click_t in (1.10, 5.30, 7.30, 9.20, 12.40, 13.80):
        add_sfx(sfx_l, sfx_r, click_t, pop, gain=0.95)
    add_sfx(sfx_l, sfx_r, 21.33, chime, gain=1.0)

    mix_l = np.clip(np.nan_to_num(vo + music_l * duck + sfx_l, nan=0.0), -0.98, 0.98)
    mix_r = np.clip(np.nan_to_num(vo + music_r * duck + sfx_r, nan=0.0), -0.98, 0.98)
    interleaved = np.empty(N_SAMPLES * 2, dtype=np.int16)
    interleaved[0::2] = (mix_l * 32767.0).astype(np.int16)
    interleaved[1::2] = (mix_r * 32767.0).astype(np.int16)
    OUT_MIX.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(OUT_MIX), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(interleaved.tobytes())
    print(f"Generated 25s pro mix (0 API calls): {OUT_MIX}")


if __name__ == "__main__":
    main()
