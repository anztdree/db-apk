#!/bin/bash
# build_deps.sh — deps.js: socket.io@2.5.1 + lz-string@1.5.0 dilebur esbuild (EIO=3, R2/R11)
set -e
D="$(dirname "$0")"
DL=/home/z/my-project/scripts/build-dl/npm-deps
mkdir -p "$DL" && cd "$DL"
[ -d node_modules ] || { npm init -y >/dev/null; npm i --no-audit --no-fund --silent esbuild socket.io@2.5.1 lz-string@1.5.0; }
cat > entry.js <<'EOF'
module.exports = { socketio: require('socket.io'), lzstring: require('lz-string') };
EOF
./node_modules/.bin/esbuild entry.js --bundle --platform=node --format=cjs --outfile=deps.js --log-level=error
cp deps.js "$D/../src/modserver/deps.js"
node -e "const d=require('./deps.js'); if(typeof d.socketio!=='function'||typeof d.lzstring.compressToUTF16!=='function') throw new Error('deps rusak'); console.log('deps.js OK:', require('socket.io/package.json').version, require('lz-string/package.json').version)"
