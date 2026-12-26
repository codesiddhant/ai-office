# /// script
# requires-python = ">=3.10,<3.13"
# dependencies = [
#   "numpy",
#   "kokoro-onnx>=0.4.9",
#   "mlx-whisper>=0.4.2; sys_platform == 'darwin' and platform_machine == 'arm64'",
#   "faster-whisper>=1.1.0; sys_platform != 'darwin' or platform_machine != 'arm64'",
# ]
# ///
"""AI Office, the open voice: hears Hindi, English and other Indian languages (Whisper large-v3-turbo) and speaks Hindi and English (Kokoro-82M).
Everything runs on this computer; no sound leaves it. Started by server.mjs with --open-voice, through uv, which fetches Python and the packages by itself.
Whisper: MIT. Kokoro-82M: Apache 2.0. (c) 2026 Siddhant Gour for this file, see LICENSE."""
import json, os, re, sys, threading, time, urllib.request, wave, io
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import numpy as np

PORT, KEY = int(os.environ.get("AI_OFFICE_VOICE_PORT", "4322")), os.environ["AI_OFFICE_VOICE_KEY"]
HOME = Path(os.environ.get("AI_OFFICE_VOICE_HOME", Path.home() / ".ai-office" / "voice"))
KOKORO = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/"
READY = {"hear": False, "speak": False, "note": "starting"}
LOCK_H, LOCK_S = threading.Lock(), threading.Lock()
SAID = {}      # the last sentences, so that a repeated one comes at once


def fetch(name):
    p = HOME / name
    if p.exists():
        return p
    HOME.mkdir(parents=True, exist_ok=True)
    part, last = p.with_suffix(p.suffix + ".part"), 0
    with urllib.request.urlopen(KOKORO + name) as r, open(part, "wb") as f:
        size, got = int(r.headers.get("content-length") or 0), 0
        while b := r.read(1 << 20):
            f.write(b); got += len(b)
            if time.time() - last > 1:
                last = time.time(); READY["note"] = f"fetching the voice: {got >> 20} of {size >> 20} MB"; print("  " + READY["note"], flush=True)
    part.rename(p)
    return p


class Ear:
    """Whisper large-v3-turbo: with Apple's chip through MLX, elsewhere through faster-whisper on the processor."""
    def __init__(self):
        self.mlx = sys.platform == "darwin" and os.uname().machine == "arm64"
        if self.mlx:
            import mlx_whisper
            self.w, self.model = mlx_whisper, os.environ.get("AI_OFFICE_WHISPER", "mlx-community/whisper-large-v3-turbo")
        else:
            from faster_whisper import WhisperModel
            self.w = WhisperModel(os.environ.get("AI_OFFICE_WHISPER", "large-v3-turbo"), device="auto", compute_type="int8")
        self(np.zeros(16000, np.float32), "en")      # load it now, not at the first question

    def __call__(self, x, lang):
        lang = lang or None
        if self.mlx:
            r = self.w.transcribe(x, path_or_hf_repo=self.model, language=lang, temperature=0.0, condition_on_previous_text=False, no_speech_threshold=0.6)
            return r["text"].strip(), r.get("language", lang or "")
        s, i = self.w.transcribe(x, language=lang, beam_size=1, temperature=0.0, condition_on_previous_text=False, vad_filter=True)
        return "".join(q.text for q in s).strip(), i.language


class Mouth:
    """Kokoro-82M. English words inside a Hindi sentence are spoken as English, Hindi words as Hindi."""
    def __init__(self):
        from kokoro_onnx import Kokoro
        self.k = Kokoro(str(fetch("kokoro-v1.0.onnx")), str(fetch("voices-v1.0.bin")))
        self("Hello.", "am_michael", 1.0)

    def sounds(self, text):
        out = []
        for part in re.findall(r"[\u0900-\u097F][\u0900-\u097F\s,.!?।0-9]*|[^\u0900-\u097F]+", text):
            hindi = re.match(r"[\u0900-\u097F]", part)
            p = self.k.tokenizer.phonemize(part.replace("।", "."), "hi" if hindi else "en-us").strip()
            if p: out.append(p)
        return " ".join(out)

    def __call__(self, text, voice, speed):
        x, sr = self.k.create(self.sounds(text), voice=voice, speed=speed, lang="hi" if voice[0] == "h" else "en-us", is_phonemes=True)
        return x, sr


EAR = MOUTH = None
def load():
    global EAR, MOUTH
    try:
        MOUTH = Mouth(); READY["speak"] = True; READY["note"] = "loading the ear (the first time it is fetched, about 1.6 GB)"; print("  the voice is ready", flush=True)
        EAR = Ear(); READY["hear"] = True; READY["note"] = "ready"; print("  the ear is ready", flush=True)
    except Exception as e:
        READY["note"] = f"{type(e).__name__}: {e}"; print("  open voice:", READY["note"], flush=True)


class H(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def log_message(self, *a): pass
    def give(self, code, body, kind="application/json"):
        body = json.dumps(body, ensure_ascii=False).encode() if not isinstance(body, bytes) else body
        self.send_response(code); self.send_header("content-type", kind); self.send_header("content-length", str(len(body))); self.end_headers(); self.wfile.write(body)
    def ok(self): return self.headers.get("x-office-key") == KEY
    def do_GET(self): self.give(200, READY) if self.ok() else self.give(403, {})
    def do_POST(self):
        n = int(self.headers.get("content-length") or 0)
        if not self.ok() or n > 4_000_000: return self.give(403, {})
        body = self.rfile.read(n)
        try:
            if self.path.startswith("/hear") and EAR:
                x = np.frombuffer(body, np.int16).astype(np.float32) / 32768; lang = self.headers.get("x-language", "")
                with LOCK_H: text, lang = EAR(x, lang)
                return self.give(200, {"text": text, "language": lang})
            if self.path.startswith("/speak") and MOUTH:
                b = json.loads(body); what = (str(b["text"])[:600], re.sub(r"[^a-z_]", "", b.get("voice", "hm_omega")), min(1.6, max(0.6, float(b.get("speed", 1)))))
                with LOCK_S:
                    if what not in SAID:
                        x, sr = MOUTH(*what); f = io.BytesIO()
                        with wave.open(f, "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
                        while len(SAID) > 60: SAID.pop(next(iter(SAID)))
                        SAID[what] = f.getvalue()
                    sound = SAID[what]
                return self.give(200, sound, "audio/wav")
            self.give(503, {"error": READY["note"]})
        except Exception as e:
            self.give(500, {"error": f"{type(e).__name__}: {e}"})


threading.Thread(target=load, daemon=True).start()
ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
