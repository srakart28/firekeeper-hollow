// Firekeeper Hollow — the hand-in program (Node 22, standard library only).
//
// What it does, in order:
//   1. Walks the entry beside it (game/ and screenshots/) and refuses anything
//      the scorer's gate would refuse: no index.html, a game path over 1,000
//      bytes, more than 993 game files or 48 MiB of game, fewer than 3 or
//      more than 4 screenshots, a screenshot over 256 KiB, under 480 px on
//      its short side or over 1,280 on its long side, or not a whole
//      PNG/JPEG. Refusing here is cheaper than refusing at the gate.
//   2. Empties the output directory's contents (never the directory itself:
//      in the grader it is a mount) and copies game/ and screenshots/ in.
//   3. Writes dossier.json with the vendored make.fun library — byte for
//      byte the summary the judge reads.
//   4. Writes manifest.json: the walk's own numbers, so a human can see at a
//      glance what was handed in. No clocks, no randomness: two runs of
//      this program write the same bytes.
//
// The game itself is plain static files: serve game/ with `node serve.ts`
// and open it in a desktop browser; it plays fully offline.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The gate's caps, mirrored so the walk judges this entry by the same
// numbers the scorer will.
const GATE = {
  textMaxBytes: 163840,
  screenshotsMin: 3,
  screenshotsMax: 4,
  screenshotMaxBytes: 262144,
  screenshotLongMax: 1280,
  screenshotShortMin: 480,
  gameMaxFiles: 993,
  gameMaxBytes: 50331648,
  gamePathMaxBytes: 1000,
  dossierMaxBytes: 1572864,
};

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function refuse(reason) {
  throw new Error(`firekeeper-hollow hand-in refused: ${reason}`);
}

/** Every file under dir as paths relative to dir, sorted so runs agree. */
function listFiles(dir) {
  const found = [];
  const walk = (current) => {
    for (const name of readdirSync(current).sort()) {
      const path = join(current, name);
      if (statSync(path).isDirectory()) walk(path);
      else found.push(relative(dir, path));
    }
  };
  walk(dir);
  return found;
}

/** The pixel size of a PNG or JPEG from its own header bytes; null if neither. */
function imageSize(bytes) {
  if (bytes.length > 24 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { format: 'png', width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let at = 2;
    while (at + 9 < bytes.length) {
      if (bytes[at] !== 0xff) {
        at += 1;
        continue;
      }
      const marker = bytes[at + 1];
      if (marker >= 0xc0 && marker <= 0xc3) {
        return { format: 'jpeg', width: bytes.readUInt16BE(at + 7), height: bytes.readUInt16BE(at + 5) };
      }
      at += 2 + bytes.readUInt16BE(at + 2);
    }
  }
  return null;
}

/** Step 1: walk game/ and screenshots/ and refuse whatever the gate would. */
function survey() {
  const gameDir = join(here, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) refuse('game/index.html is missing');
  const gameFiles = listFiles(gameDir);
  if (gameFiles.length > GATE.gameMaxFiles) refuse(`game/ holds ${gameFiles.length} files, over the ${GATE.gameMaxFiles} cap`);
  let gameBytes = 0;
  for (const name of gameFiles) {
    if (Buffer.byteLength(join('game', name)) > GATE.gamePathMaxBytes) refuse(`game path too long: ${name}`);
    gameBytes += statSync(join(gameDir, name)).size;
  }
  if (gameBytes > GATE.gameMaxBytes) refuse(`game/ totals ${gameBytes} bytes, over the ${GATE.gameMaxBytes} cap`);

  const shotsDir = join(here, 'screenshots');
  const shotNames = existsSync(shotsDir) ? listFiles(shotsDir).filter((n) => !n.includes('/')) : [];
  if (shotNames.length < GATE.screenshotsMin || shotNames.length > GATE.screenshotsMax) {
    refuse(`screenshots/ holds ${shotNames.length} images; the gate wants ${GATE.screenshotsMin} to ${GATE.screenshotsMax}`);
  }
  const shots = shotNames.map((name) => {
    const bytes = readFileSync(join(shotsDir, name));
    if (bytes.length > GATE.screenshotMaxBytes) refuse(`screenshot ${name} is ${bytes.length} bytes, over the ${GATE.screenshotMaxBytes} cap`);
    const size = imageSize(bytes);
    if (!size) refuse(`screenshot ${name} is not a whole PNG or JPEG`);
    const long = Math.max(size.width, size.height);
    const short = Math.min(size.width, size.height);
    if (long > GATE.screenshotLongMax) refuse(`screenshot ${name} is ${long} px on its long side, over ${GATE.screenshotLongMax}`);
    if (short < GATE.screenshotShortMin) refuse(`screenshot ${name} is ${short} px on its short side, under ${GATE.screenshotShortMin}`);
    return { name, bytes: bytes.length, ...size };
  });
  return { gameFiles: gameFiles.length, gameBytes, gameList: gameFiles, shots };
}

const report = survey();

// Step 2: empty the output's contents — never the directory itself — and
// copy the entry in.
mkdirSync(out, { recursive: true });
for (const name of readdirSync(out)) {
  rmSync(join(out, name), { recursive: true, force: true });
}
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// Step 3: the dossier, written by the vendored library under the gate's caps.
const dossier = buildDossier(out, {
  text_max_bytes: GATE.textMaxBytes,
  screenshots: { max: GATE.screenshotsMax, max_bytes: GATE.screenshotMaxBytes },
  game_max_files: GATE.gameMaxFiles,
  game_max_bytes: GATE.gameMaxBytes,
  game_path_max_bytes: GATE.gamePathMaxBytes,
});
if (Buffer.byteLength(dossier) > GATE.dossierMaxBytes) refuse(`dossier.json would be over ${GATE.dossierMaxBytes} bytes`);
writeFileSync(join(out, 'dossier.json'), dossier);

// Step 4: the manifest — the walk's numbers, in a stable order.
writeFileSync(
  join(out, 'manifest.json'),
  `${JSON.stringify(
    {
      game: 'Firekeeper Hollow',
      gameFiles: report.gameFiles,
      gameBytes: report.gameBytes,
      files: report.gameList,
      screenshots: report.shots,
      dossierBytes: Buffer.byteLength(dossier),
    },
    null,
    2,
  )}\n`,
);
