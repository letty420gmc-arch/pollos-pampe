#!/bin/sh
# Rebuilds public/js/hero3d.js from tools/hero3d.js (only the parts of three.js it uses).
set -e
cd "$(dirname "$0")/.."
npm install --no-save --no-package-lock three@0.188.0 esbuild >/dev/null
npx esbuild tools/hero3d.js --bundle --minify --format=iife --legal-comments=eof --outfile=public/js/hero3d.js
