#!/bin/sh
# The opening's music as audio: plays output/opl.bin (from sound.py) through
# Nuked-OPL3, an emulator of Yamaha's FM chips (LGPL 2.1,
# https://github.com/nukeykt/Nuked-OPL3, cloned into output/ on first use),
# then mixes it to one channel (the chip's two carry the same voices),
# raises it 12 dB, and encodes it as Ogg Opus in
# ../../opening/music/opening.ogg, which is kept in the repository for the
# remake. Needs a C compiler, git, and ffmpeg.
set -e
cd "$(dirname "$0")/output"
[ -d Nuked-OPL3 ] || git clone --depth 1 https://github.com/nukeykt/Nuked-OPL3.git
cc -O2 -I Nuked-OPL3 -o render-music ../render-music.c Nuked-OPL3/opl3.c
set -- $(python3 -c "import json; d = json.load(open('opl.json')); print(d['start'], d['end'], d['divisor'])")
./render-music opl.bin "$1" "$2" "$3" music.wav
mkdir -p ../../../opening/music
ffmpeg -v error -y -i music.wav -af "pan=mono|c0=0.5*c0+0.5*c1,volume=12dB" \
  -ar 48000 -c:a libopus -b:a 80k ../../../opening/music/opening.ogg
echo "Wrote opening/music/opening.ogg"
