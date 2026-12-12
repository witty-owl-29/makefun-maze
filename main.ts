// Hand-in program: copies game/ and screenshots/ into the output
// directory and writes dossier.json with the kit's buildDossier.
// Runs twice in the grader and must write identical bytes both times,
// so nothing here reads a clock, a random source or the network.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The dossier caps this bounty grades under: 160 KiB of source text,
// at most 4 screenshots of at most 256 KiB, game/ within its file cap.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  if (!existsSync(from)) throw new Error('missing ' + name + '/ in repository');
  cpSync(from, to, { recursive: true });
}

function clearKnownChildren(): void {
  // The output directory itself is a mount point in the grader: never
  // delete it, only the children this program owns.
  mkdirSync(outputDir, { recursive: true });
  for (const child of ['game', 'screenshots', 'dossier.json']) {
    rmSync(join(outputDir, child), { recursive: true, force: true });
  }
}

function listOutput(): string[] {
  return readdirSync(outputDir).sort();
}

clearKnownChildren();
copyTree('game');
copyTree('screenshots');
const dossier = buildDossier(outputDir, CAPS);
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log('prism-depths hand-in wrote: ' + listOutput().join(', '));
