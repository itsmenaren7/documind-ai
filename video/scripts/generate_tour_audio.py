"""Synthesize crisp 45.00s Framer-style studio audio (Gemini TTS + sub-bass SFX + synth pulse)."""

import asyncio
import hashlib
import os
import subprocess
import time
import wave
from pathlib import Path

import edge_tts
import imageio_ffmpeg
import numpy as np
from google import genai
from google.genai import types

SR = 48000
DURATION_SEC = 45.0
N_SAMPLES = int(SR * DURATION_SEC)

ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = ROOT.parent
OUT_DIR = ROOT / "public" / "assets" / "audio" / "tour"
SEG_DIR = OUT_DIR / "segments"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
CACHED_S7_WAV = SEG_DIR / "s7_gemini_fbf2dbe326_48k.wav"

TTS_MODELS = [
    "gemini-3.1-flash-tts-preview",
    "gemini-2.5-pro-preview-tts",
    "gemini-3.8-flash-tts",
    "gemini-2.5-flash-preview-tts",
]

# Crisp keynote phrases timed inside the 8 TransitionSeries beats (zero clipped endings)
SEGMENTS: list[tuple[str, float, str]] = [
    ("b1", 0.15, "Turn complex documents into verified answers."),
    ("b2", 2.75, "Launch a workspace in one click."),
    ("b3", 6.35, "Ingest PDF, Word, Excel, or scanned files across any discipline."),
    ("b4", 11.90, "Adaptive prompts shift to your field, streaming grounded citations you can verify instantly."),
    ("b5", 19.55, "Compare files side by side, track analytics, export deliverables, and enforce zero-trust guardrails."),
    ("b6", 26.85, "Zero hallucinations. Every claim backed by exact page evidence."),
    ("b7", 32.85, "Built for study, engineering, legal, finance, site ops, and research."),
    ("b8", 38.90, "DocuMind AI. One platform, every field, verified answers."),
]


def load_gemini_key() -> str:
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"].strip()
    env_file = REPO_ROOT / "backend" / ".env"
    if env_file.exists():
        for line in env_file.read_text(encoding="utf-8").splitlines():
            if line.strip().startswith("GEMINI_API_KEY="):
                return line.split("=", 1)[1].strip().strip('"').strip("'")
    raise RuntimeError("GEMINI_API_KEY not found")


def run_ffmpeg(args: list[str]) -> None:
    subprocess.run([FFMPEG, "-y", "-loglevel", "error", *args], check=True)


def write_mono_pcm(path: Path, pcm_bytes: bytes, src_rate: int = 24000) -> None:
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(src_rate)
        wf.writeframes(pcm_bytes)


def read_mono_wav(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as wf:
        raw = wf.readframes(wf.getnframes())
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0


def write_stereo_wav(path: Path, left: np.ndarray, right: np.ndarray) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    l_c = np.clip(np.nan_to_num(left, nan=0.0), -0.98, 0.98)
    r_c = np.clip(np.nan_to_num(right, nan=0.0), -0.98, 0.98)
    interleaved = np.empty(len(l_c) * 2, dtype=np.int16)
    interleaved[0::2] = (l_c * 32767.0).astype(np.int16)
    interleaved[1::2] = (r_c * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(interleaved.tobytes())


def generate_voice_segments() -> list[tuple[float, np.ndarray]]:
    SEG_DIR.mkdir(parents=True, exist_ok=True)
    client = genai.Client(api_key=load_gemini_key())
    loaded: list[tuple[float, np.ndarray]] = []

    for idx, (name, start_sec, text) in enumerate(SEGMENTS):
        digest = hashlib.sha256(text.encode("utf-8")).hexdigest()[:10]
        raw_wav = SEG_DIR / f"{name}_framer_{digest}_raw.wav"
        clean_wav = SEG_DIR / f"{name}_framer_{digest}_48k.wav"

        next_start = SEGMENTS[idx + 1][1] if idx + 1 < len(SEGMENTS) else DURATION_SEC
        budget = max(1.2, next_start - start_sec - 0.12)

        if name == "b8" and CACHED_S7_WAV.exists():
            clean_wav = CACHED_S7_WAV

        if not clean_wav.exists():
            prompt = (
                "Speak briskly and crisply like an Apple product launch film voiceover—clean, "
                f"energetic, natural human intonation, no long pauses: {text}"
            )
            pcm_data: bytes | None = None
            for model_name in TTS_MODELS:
                try:
                    resp = client.models.generate_content(
                        model=model_name,
                        contents=prompt,
                        config=types.GenerateContentConfig(
                            response_modalities=["AUDIO"],
                            speech_config=types.SpeechConfig(
                                voice_config=types.VoiceConfig(
                                    prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name="Orus")
                                )
                            ),
                        ),
                    )
                    pcm_data = resp.candidates[0].content.parts[0].inline_data.data
                    print(f"[{name}] Synthesized with {model_name}", flush=True)
                    break
                except Exception as exc:
                    print(f"[{name}] {model_name} skipped ({str(exc)[:100]})", flush=True)
                    time.sleep(1.0)

            temp_48k = SEG_DIR / f"{name}_tmp.wav"
            if pcm_data:
                write_mono_pcm(raw_wav, pcm_data, src_rate=24000)
                src_input = raw_wav
            else:
                mp3_fb = SEG_DIR / f"{name}_edge_fb.mp3"
                asyncio.run(edge_tts.Communicate(text, voice="en-US-AndrewNeural", rate="+12%").save(str(mp3_fb)))
                src_input = mp3_fb
                print(f"[{name}] Used EdgeTTS fallback", flush=True)

            run_ffmpeg(
                [
                    "-i",
                    str(src_input),
                    "-af",
                    "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,highpass=f=80,acompressor=threshold=-16dB:ratio=3:attack=5:release=60,loudnorm=I=-15:TP=-1.5:LRA=8",
                    "-ar",
                    str(SR),
                    "-ac",
                    "1",
                    str(temp_48k),
                ]
            )
            dur_now = len(read_mono_wav(temp_48k)) / SR
            if dur_now > budget:
                tempo = min(1.38, (dur_now / budget) * 1.03)
                run_ffmpeg(["-i", str(temp_48k), "-af", f"atempo={tempo:.3f}", str(clean_wav)])
            else:
                temp_48k.replace(clean_wav)
            if temp_48k.exists():
                temp_48k.unlink()
            time.sleep(1.0)

        data = read_mono_wav(clean_wav)
        if len(data) > int(budget * SR):
            data = data[: int(budget * SR)].copy()
            fade_n = min(len(data), int(0.04 * SR))
            data[-fade_n:] *= np.linspace(1.0, 0.0, fade_n, dtype=np.float32)
        print(f"[{name}] Voice: {len(data)/SR:.2f}s / budget {budget:.2f}s", flush=True)
        loaded.append((start_sec, data))
    return loaded


def build_music_bed() -> tuple[np.ndarray, np.ndarray]:
    t = np.arange(N_SAMPLES, dtype=np.float32) / SR
    roots = [110.0, 146.83, 130.81, 98.0]
    idx = (t / 2.0).astype(int) % 4
    bass_f = np.take(roots, idx)
    beat_p = (t * 2.0) % 1.0
    kick_env = np.exp(-beat_p * 18.0)
    kick = 0.14 * kick_env * np.sin(2 * np.pi * (48.0 + 70.0 * np.exp(-beat_p * 30.0)) * beat_p)

    step16 = (t * 8.0) % 1.0
    pluck_env = np.exp(-step16 * 12.0)
    arp_note = bass_f * np.where(((t * 4.0).astype(int) % 2) == 0, 4.0, 6.0)
    arp = 0.024 * pluck_env * np.sin(2 * np.pi * arp_note * t)
    pad = 0.032 * np.sin(2 * np.pi * (bass_f * 2.0) * t) + 0.020 * np.sin(2 * np.pi * (bass_f * 3.0) * t)

    fade_in = np.clip(t / 0.6, 0.0, 1.0)
    fade_out = np.clip((DURATION_SEC - t) / 1.6, 0.0, 1.0)
    mono = (kick + arp + pad) * fade_in * fade_out
    left = mono + 0.008 * np.sin(2 * np.pi * (bass_f * 3.0) * t + 0.5) * fade_in * fade_out
    right = mono + 0.008 * np.sin(2 * np.pi * (bass_f * 4.0) * t + 1.2) * fade_in * fade_out
    return left, right


def add_sfx(buf_l: np.ndarray, buf_r: np.ndarray, start_sec: float, sig: np.ndarray, pan: float = 0.0, gain: float = 1.0) -> None:
    s = int(start_sec * SR)
    if s < 0 or s >= N_SAMPLES:
        return
    end = min(N_SAMPLES, s + len(sig))
    chunk = sig[: end - s] * gain
    buf_l[s:end] += chunk * np.sqrt(0.5 * (1.0 - pan))
    buf_r[s:end] += chunk * np.sqrt(0.5 * (1.0 + pan))


def synth_whoosh(dur: float = 0.34, f0: float = 190.0, f1: float = 1300.0) -> np.ndarray:
    n = int(SR * dur)
    t = np.linspace(0.0, dur, n, dtype=np.float32)
    env = np.maximum(0.0, np.sin(np.pi * t / dur)) ** 1.6
    rng = np.random.default_rng(7)
    noise = rng.normal(0.0, 0.06, n).astype(np.float32)
    tone = 0.09 * np.sin(2 * np.pi * np.cumsum(np.linspace(f0, f1, n)) / SR)
    return (tone + noise * 0.5) * env


def synth_sub_pop(freq: float = 1520.0) -> np.ndarray:
    dur = 0.075
    n = int(SR * dur)
    t = np.linspace(0.0, dur, n, dtype=np.float32)
    click = 0.19 * np.exp(-t * 85.0) * np.sin(2 * np.pi * freq * t)
    sub = 0.18 * np.exp(-t * 32.0) * np.sin(2 * np.pi * 88.0 * t)
    return click + sub


def synth_chime(freqs: tuple[float, ...] = (587.33, 880.0, 1174.66), dur: float = 0.48) -> np.ndarray:
    n = int(SR * dur)
    t = np.linspace(0.0, dur, n, dtype=np.float32)
    env = np.exp(-t * 7.5)
    sig = np.zeros(n, dtype=np.float32)
    for i, f in enumerate(freqs):
        sig += (0.09 / (i + 1)) * np.sin(2 * np.pi * f * t)
    return sig * env


def build_sfx_track() -> tuple[np.ndarray, np.ndarray]:
    l = np.zeros(N_SAMPLES, dtype=np.float32)
    r = np.zeros(N_SAMPLES, dtype=np.float32)
    whoosh = synth_whoosh()
    pop_hi = synth_sub_pop(1580.0)
    pop_mid = synth_sub_pop(1120.0)
    chime = synth_chime()

    for cut in (2.50, 6.17, 11.67, 19.33, 26.67, 32.67, 38.67):
        add_sfx(l, r, cut - 0.14, whoosh, pan=0.0, gain=0.95)

    add_sfx(l, r, 4.70, pop_hi, pan=0.0, gain=1.0)
    add_sfx(l, r, 10.15, chime, pan=0.0, gain=0.85)
    add_sfx(l, r, 13.60, pop_mid, pan=-0.2, gain=0.95)
    add_sfx(l, r, 15.60, pop_hi, pan=0.2, gain=1.0)
    add_sfx(l, r, 17.50, chime, pan=0.0, gain=0.85)
    for s in (21.33, 22.13, 22.93, 23.73):
        add_sfx(l, r, s, pop_mid, pan=0.1, gain=0.75)
    add_sfx(l, r, 29.53, chime, pan=0.0, gain=0.9)
    add_sfx(l, r, 38.90, synth_chime((220.0, 329.63, 440.0, 659.25), dur=1.2), pan=0.0, gain=1.0)
    return l, r


def main() -> None:
    segments = generate_voice_segments()

    vo = np.zeros(N_SAMPLES, dtype=np.float32)
    duck_mask = np.ones(N_SAMPLES, dtype=np.float32)

    for start_sec, data in segments:
        s = int(start_sec * SR)
        end = min(N_SAMPLES, s + len(data))
        vo[s:end] += data[: end - s] * 0.95
        duck_mask[max(0, s - int(0.12 * SR)) : min(N_SAMPLES, end + int(0.2 * SR))] = 0.34

    music_l, music_r = build_music_bed()
    sfx_l, sfx_r = build_sfx_track()

    mix_l = vo + music_l * duck_mask + sfx_l
    mix_r = vo + music_r * duck_mask + sfx_r

    out_mix = OUT_DIR / "tour_master_mix.wav"
    write_stereo_wav(out_mix, mix_l, mix_r)
    print(f"Generated 45s Framer-style master mix: {out_mix}", flush=True)


if __name__ == "__main__":
    main()
