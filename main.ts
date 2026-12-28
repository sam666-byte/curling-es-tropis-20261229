// main.ts — hands Curling Es Tropis in: copies game/ and screenshots/
// from this repository to the output directory and writes dossier.json
// with buildDossier from the kit's vendor/makefun-game.ts, unchanged.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

if (!outputDir || outputDir === '/') {
  throw new Error('refusing to write the entry into an empty or root output directory');
}
for (const part of ['game', 'screenshots']) {
  if (!existsSync(join(repoDir, part))) {
    throw new Error(`repository is missing ${part}/, cannot hand the game in`);
  }
}

// The grader bind-mounts the output directory, so it must never be removed
// itself (that throws EBUSY). Create it, then clear only its contents.
mkdirSync(outputDir, { recursive: true });
for (const entry of readdirSync(outputDir)) {
  rmSync(join(outputDir, entry), { recursive: true, force: true });
}

cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

// Caps from the competition rules: 160 KiB of dossier text, at most four
// screenshots of at most 256 KiB each.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`Curling Es Tropis handed in: dossier.json ${dossier.length} bytes`);
