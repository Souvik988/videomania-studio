#!/usr/bin/env bash
# bash tools/master.sh <out.mp4> [gain dB]   joins out/p*.mp4 with assets/score/full.wav, limits, encodes, then measures
cd "$(dirname "$0")/.."; O=${1:?output file}; G=${2:-3}
ffmpeg -v error -y -i assets/score/full.wav -af "volume=${G}dB,aresample=192000,alimiter=limit=0.69:attack=2:release=60:level=disabled,aresample=48000" -c:a pcm_s24le out/master.wav
ffmpeg -v error -y -f concat -safe 0 -i out/list.txt -i out/master.wav -map 0:v -map 1:a -c:v libx264 -preset slow -crf 14 -maxrate 45M -bufsize 90M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 320k -movflags +faststart -shortest "$O"
ffmpeg -hide_banner -i "$O" -map 0:a -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:" | tail -2   # want -14 LUFS, peak <= -2 dB
ffmpeg -hide_banner -i "$O" -vf "blackdetect=d=0.05:pix_th=0.06,freezedetect=n=-60dB:d=0.4" -an -f null - 2>&1 | grep -E "black_start|freeze_start" || echo "no black or frozen frames"
