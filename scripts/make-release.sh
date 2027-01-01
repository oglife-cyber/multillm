#!/bin/sh
# Rebuild the ready-to-run files in release/. Run after changing any source code.
set -e
cd "$(dirname "$0")/.."
npm run build -w server
npm run build -w client
rm -rf release/server release/client release/desktop
npx --yes esbuild@0.28.2 server/dist/index.js --bundle --platform=node --format=esm --target=node24 \
  --minify --keep-names --external:better-sqlite3 --external:sharp \
  --banner:js="import{createRequire as __cr}from'node:module';const require=__cr(import.meta.url);" \
  --outfile=release/server/dist/main.js
mkdir -p release/client release/desktop
cp -r client/dist release/client/dist
cp desktop/package.json release/desktop/package.json
cp LICENSE release/LICENSE
