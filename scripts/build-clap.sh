#!/usr/bin/env bash
# Build the clap that ends every preview page.
#   - If ./assets/audio/raw/bbc-clap.wav exists (downloaded by you from BBC Sound Effects, never committed),
#     trim + normalize it into ./assets/audio/clap-final.wav (also git-ignored).
#   - Always (re)build ./assets/audio/clap-preview.wav: a synthetic FFmpeg applause that is safe to publish.
# Pages try clap-final.wav first and fall back to clap-preview.wav.
# Run from anywhere: bash ./scripts/build-clap.sh
set -euo pipefail

cd "$(dirname "$0")/.."
mkdir -p ./assets/audio/raw

raw=./assets/audio/raw/bbc-clap.wav
final=./assets/audio/clap-final.wav
preview=./assets/audio/clap-preview.wav

if [[ -f "$raw" ]]; then
  # First 6 s, low rumble removed, -16 LUFS, short fade in, 1.5 s fade out.
  ffmpeg -y -v error -i "$raw" -t 6 \
    -af "highpass=f=80,loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=in:d=0.05,afade=t=out:st=4.5:d=1.5" \
    -ar 48000 -ac 2 -c:a pcm_s16le "$final"
  echo "built $final ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$final") s) from $raw"
else
  echo "no $raw: skipping clap-final.wav (see ./assets/audio/BBC-CLAP-ATTRIBUTION.md)"
fi

# Synthetic applause: 14 "clappers", each a train of fast-decaying noise bursts with its own
# tempo and phase, summed, band-passed to the hand-clap range and given a small room.
# random() is the evaluator's seeded generator, so the file is identical on every run.
expr=""
i=0
for spec in "0.21:0.00" "0.23:0.07" "0.19:0.13" "0.26:0.03" "0.24:0.17" "0.20:0.11" "0.28:0.05" \
            "0.22:0.19" "0.25:0.09" "0.18:0.15" "0.27:0.01" "0.235:0.12" "0.205:0.06" "0.265:0.16"; do
  period=${spec%%:*}
  phase=${spec##*:}
  term="exp(-90*mod(t+${phase},${period}))*(0.6+0.4*random(${i}))"
  expr="${expr:+$expr+}$term"
  i=$((i + 1))
done
ffmpeg -y -v error \
  -f lavfi -i "aevalsrc=exprs='(2*random(20)-1)*(${expr})/7':s=48000:d=5" \
  -af "bandpass=f=1600:width_type=o:w=2.2,aecho=0.8:0.5:40|70:0.25|0.15,volume='min(1,t/0.6)':eval=frame,afade=t=out:st=3.4:d=1.6,loudnorm=I=-16:TP=-1.5:LRA=11" \
  -ar 48000 -ac 2 -c:a pcm_s16le "$preview"
echo "built $preview ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$preview") s)"
