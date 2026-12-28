#!/bin/sh
# Optional: gives Today a voice for its answers. Run once: ./mac/voice.sh
# Gets the Kokoro voice (Apache 2.0, about 330 MB) and the sherpa-onnx engine (Apache 2.0, about 10 MB) into
# ~/Library/Application Support/Today/voice and builds speak.c there. To remove the voice, put that folder in the Trash.
set -e
cd "$(dirname "$0")"
OUT="$HOME/Library/Application Support/Today/voice"; TMP=$(mktemp -d); mkdir -p "$OUT"
PACK=${VOICE_PACK:-}; WHEEL=${VOICE_ENGINE:-}
if [ -z "$PACK" ]; then
  curl -L --fail "https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_0.tar.bz2" | tar xj -C "$TMP"
  PACK="$TMP/kokoro-multi-lang-v1_0"
fi
if [ -z "$WHEEL" ]; then
  python3 -m pip -q download "sherpa-onnx-core==1.13.8" --no-deps --platform macosx_11_0_arm64 --only-binary=:all: -d "$TMP"
  WHEEL=$(ls "$TMP"/*.whl)
fi
unzip -qo "$WHEEL" -d "$TMP/engine"
for f in model.onnx voices.bin tokens.txt lexicon-gb-en.txt espeak-ng-data; do cp -R "$PACK/$f" "$OUT/"; done
# voice 26 is a British man (George) softened with a little of a British woman (Emma, 21)
python3 - "$PACK/voices.bin" "$OUT/voices.bin" <<'PY'
import array, sys
v = array.array('f'); v.frombytes(open(sys.argv[1], 'rb').read()); n = 510 * 256
for i in range(n): v[26 * n + i] = .85 * v[26 * n + i] + .15 * v[21 * n + i]
open(sys.argv[2], 'wb').write(v.tobytes())
PY
cp "$TMP/engine/sherpa_onnx/lib/libsherpa-onnx-c-api.dylib" "$TMP/engine/sherpa_onnx/lib/libonnxruntime.dylib" "$OUT/"
nice -n 19 clang -O2 -Wno-deprecated-declarations -I "$TMP/engine/sherpa_onnx/include" speak.c -L "$OUT" -lsherpa-onnx-c-api -Wl,-rpath,@loader_path -o "$OUT/speak"
rm -rf "$TMP"
echo "Good evening." | "$OUT/speak" "$OUT" 26 1 | wc -c | awk '{ if ($1 > 1000) print "The voice works"; else { print "The voice did not start"; exit 1 } }'
