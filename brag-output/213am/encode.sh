#!/bin/bash
# bash encode.sh <part>: frames + mix -> out/2-13-AM-part<n>.mp4 (1080x1920, 30 fps, H.264, BT.709, AAC)
cd "$(dirname "$0")"; n=$1
ffmpeg -v error -y -framerate 30 -i work/frames-$n/f%05d.jpg -i work/mix-$n.wav -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -shortest -movflags +faststart out/2-13-AM-part$n.mp4
