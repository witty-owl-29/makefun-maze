// Hands the finished game to the grader: copies game/ and the four
// committed screenshots into the output directory and writes the
// dossier with the kit library. The output directory itself is a
// mount in the grader, so only its known children are cleared.
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outputDir, { recursive: true });
for (const child of ['game', 'screenshots', 'dossier.json']) {
  const target = join(outputDir, child);
  if (existsSync(target)) rmSync(target, { recursive: true, force: true });
}
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log('Bram and the Glow Gate handed in: game, screenshots and dossier written.');
