#!/usr/bin/env bash
# Converte o pino do professor (FBX) para GLB, formato que o A-Frame carrega.
# Requer Node.js. O pacote "fbx2gltf" traz o binário FBX2glTF para Linux, macOS e Windows.
set -euo pipefail
cd "$(dirname "$0")/.."
npx --yes fbx2gltf --binary -i modelos/map_pin.fbx -o modelos/map_pin
ls -l modelos/map_pin.glb
