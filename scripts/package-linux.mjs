#!/usr/bin/env node
/*
 * Assemble a portable Linux distribution from the electron-builder
 * "linux-unpacked" output and package it as a .tar.gz with correct Unix
 * permissions. This works reliably even when cross-building on Windows,
 * where the host filesystem cannot store executable bits or symlinks.
 *
 * Usage: node scripts/package-linux.mjs
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const appName = `Hack-Club-AI-Studio-${version}`;
const unpacked = path.join(root, 'release', 'linux-unpacked');
const stageRoot = path.join(root, 'release', 'linux-app');
const stage = path.join(stageRoot, appName);
const assets = path.join(root, 'build', 'linux');
const out = path.join(root, 'release', `${appName}-linux-x64.tar.xz`);
const extraFiles = [
  'AppRun',
  'install.sh',
  'hackclub-ai-studio.desktop',
  'hackclub-ai-studio.png',
  'README.txt',
];

if (!fs.existsSync(unpacked)) {
  console.error(`Missing ${unpacked}. Run "electron-builder --linux --dir" first.`);
  process.exit(1);
}

fs.rmSync(stageRoot, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
fs.cpSync(unpacked, stage, { recursive: true });

// Keep the archive small for static hosting by shipping only the English
// Chromium locale pack. Set KEEP_ALL_LOCALES=1 to include every language.
if (!process.env.KEEP_ALL_LOCALES) {
  const localesDir = path.join(stage, 'locales');
  if (fs.existsSync(localesDir)) {
    for (const file of fs.readdirSync(localesDir)) {
      if (file !== 'en-US.pak') {
        fs.rmSync(path.join(localesDir, file), { force: true });
      }
    }
  }
}

for (const file of extraFiles) {
  fs.copyFileSync(path.join(assets, file), path.join(stage, file));
}

// Launcher scripts must use LF line endings to run on Linux.
for (const file of ['AppRun', 'install.sh', 'README.txt', 'hackclub-ai-studio.desktop']) {
  const target = path.join(stage, file);
  fs.writeFileSync(target, fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n'));
}

fs.rmSync(out, { force: true });
const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');
execFileSync(python, [path.join(root, 'scripts', 'package-linux.py'), stage, out], {
  stdio: 'inherit',
});
