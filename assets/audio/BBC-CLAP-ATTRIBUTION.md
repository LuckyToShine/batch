# Clap audio: BBC Sound Effects

Every preview page ends with a clap. This repository is public, and the BBC Sound Effects
RemArc licence does not allow redistributing BBC audio files, so **no BBC audio is committed here**.
The pages play `./assets/audio/clap-final.wav` when it exists on your machine and fall back to
`./assets/audio/clap-preview.wav`, a synthetic applause made with FFmpeg by `./scripts/build-clap.sh`.

## Use a real BBC clap locally

1. Open <https://sound-effects.bbcrewind.co.uk/> and search one of:
   - `Audience applause`
   - `Small crowd clapping`
   - `Theater applause short`
2. Pick a clip, accept the RemArc licence terms and download the WAV.
3. Save it as `./assets/audio/raw/bbc-clap.wav` (exactly this path).
4. Run `bash ./scripts/build-clap.sh`. It writes `./assets/audio/clap-final.wav`
   (first 6 s, highpass 80 Hz, loudnorm -16 LUFS, 1.5 s fade-out).
5. Reload any preview page and press **Play Bravo Clap**.

Both `./assets/audio/raw/bbc*` and `./assets/audio/clap-final.wav` are in `.gitignore`. Do not
force-add them.

## Required attribution

When the BBC clap is used, credit it as:

> Sound effect: “<clip title>” © copyright BBC, from BBC Sound Effects
> (https://sound-effects.bbcrewind.co.uk/), used under the RemArc licence for personal,
> educational or research purposes.

The RemArc licence covers personal, educational and research use only. Commercial use needs a
licence from Pro Sound Effects.
