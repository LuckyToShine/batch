#!/usr/bin/env python3
"""Synthesize a story's voice lines with Kokoro-82M and normalize them.

Usage (from ~/batch):
    python3 ./scripts/voice-lines.py ./stories/<slug>/lines.json

lines.json:
    {"lines": [{"id": "01-ghost-get-out", "character": "GHOST", "voice": "am_onyx",
                "text": "GET. OUT.", "tts": "Get. Out.", "speed": 0.9}]}
"text" is the caption shown on the page; "tts" (optional) is the phonetic spelling Kokoro reads.

Writes ./stories/<slug>/audio/<id>.wav (24 kHz mono, highpass 80 Hz, loudnorm -16 LUFS / -1.5 dBTP)
and ./stories/<slug>/audio/manifest.json with ffprobe durations.
Kokoro runs through the HyperFrames CLI with HYPERFRAMES_PYTHON=./.venv-kokoro/bin/python.
"""
import json
import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CLI = Path.home() / ".claude/skills/hyperframes/scripts/plugin-cli.mjs"
PY = ROOT / ".venv-kokoro/bin/python"


def run(cmd, env=None):
    r = subprocess.run(cmd, capture_output=True, text=True, env=env)
    if r.returncode != 0:
        raise RuntimeError(f"{cmd[0]} failed ({r.returncode}): {(r.stderr or r.stdout).strip()[-600:]}")
    return r.stdout


def tts(text, voice, speed, out):
    env = dict(os.environ, HYPERFRAMES_PYTHON=str(PY))
    cmd = ["node", str(CLI), "tts", text, "--voice", voice, "--speed", str(speed), "-o", str(out), "--json"]
    for attempt in range(3):  # first run downloads ~300 MB of weights; retry transient failures
        try:
            return run(cmd, env)
        except RuntimeError:
            if attempt == 2:
                raise
            time.sleep(3)


def duration(path):
    return round(float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                            "-of", "csv=p=0", str(path)]).strip()), 3)


def main():
    spec_path = Path(sys.argv[1]).resolve()
    story_dir = spec_path.parent
    spec = json.loads(spec_path.read_text())
    out_dir = story_dir / "audio"
    out_dir.mkdir(exist_ok=True)
    manifest = []
    with tempfile.TemporaryDirectory() as tmp:
        for line in spec["lines"]:
            assert line["id"].replace("-", "").isalnum(), f"bad id {line['id']!r}"
            raw = Path(tmp) / f"{line['id']}.wav"
            final = out_dir / f"{line['id']}.wav"
            tts(line.get("tts") or line["text"], line["voice"], line.get("speed", 1.0), raw)
            run(["ffmpeg", "-y", "-v", "error", "-i", str(raw),
                 "-af", "highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=11",
                 "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", str(final)])
            d = duration(final)
            assert d > 0.2, f"{final.name}: duration {d}s looks wrong"
            manifest.append({
                "id": line["id"],
                "character": line["character"],
                "voice": line["voice"],
                "text": line["text"],
                "tts": line.get("tts") or line["text"],
                "file": f"audio/{final.name}",
                "duration": d,
            })
            print(f"{final}  {d:.3f}s  {line['character']}: {line['text']}")
    (out_dir / "manifest.json").write_text(json.dumps({"lines": manifest}, indent=2, ensure_ascii=False) + "\n")
    print(f"{len(manifest)} lines -> {out_dir / 'manifest.json'}")


if __name__ == "__main__":
    main()
