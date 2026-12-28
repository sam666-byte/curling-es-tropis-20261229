// main.ts — hands Curling Es Tropis in: copies game/ and screenshots/
// from this repository to the output directory and writes dossier.json
// with buildDossier from the kit's vendor/makefun-game.ts, unchanged.
import { cpSync, existsSync, mkdirSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, parse, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = dirname(fileURLToPath(import.meta.url));
const requestedOutput = process.env.MAKEFUN_OUTPUT_DIR;
if (requestedOutput !== undefined && requestedOutput.trim() === '') {
  throw new Error('MAKEFUN_OUTPUT_DIR is set but empty; refusing to guess an output directory');
}
const outputDir = requestedOutput ?? '/output';

// Compare directories by their canonical form so that spellings such as
// ".", a trailing slash, or a symlink cannot sneak past the checks below.
function canonicalDir(dir: string): string {
  const absolute = resolve(dir);
  try {
    return realpathSync(absolute);
  } catch {
    return absolute;
  }
}
const canonicalOutput = canonicalDir(outputDir);
if (canonicalOutput === parse(canonicalOutput).root) {
  throw new Error(`refusing to use the filesystem root (${canonicalOutput}) as the output directory`);
}
if (canonicalOutput === canonicalDir(repoDir)) {
  throw new Error('refusing to use the repository directory itself as the output directory');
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
const dossierPath = join(outputDir, 'dossier.json');
writeFileSync(dossierPath, dossier);

// Read the size back from disk before finishing: a short or missing write
// must fail loudly here instead of handing in a truncated dossier.
const expectedDossierBytes = Buffer.byteLength(dossier, 'utf8');
const writtenDossierBytes = statSync(dossierPath).size;
if (writtenDossierBytes === 0 || writtenDossierBytes !== expectedDossierBytes) {
  throw new Error(
    `dossier.json size check failed: expected ${expectedDossierBytes} bytes on disk, found ${writtenDossierBytes}`,
  );
}
console.log(`Curling Es Tropis handed in: dossier.json ${writtenDossierBytes} bytes (verified on disk)`);
