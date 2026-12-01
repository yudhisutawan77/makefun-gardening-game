// Moonharvest's hand-in program (Node 22, standard library only): the game is this
// directory's game/ folder — plain static files a desktop browser loads offline
// (game/index.html and its ES modules, no library, no network request) — and this
// program copies game/ and screenshots/ from beside this file to the output directory
// and writes dossier.json there, the summary the judge reads, with the vendored
// make.fun library. The output directory is ENTRY_OUT, else MAKEFUN_OUTPUT_DIR,
// else /output (the grader's container). Run it twice: both runs write the same bytes.
//
// Serve the game locally first (node serve.ts, then http://localhost:8080), take its
// 3 or 4 screenshots into screenshots/ (the first by name is the cover), then run:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES, buildDossier, type DossierCaps,
} from './vendor/makefun-game.ts';

const sourceRoot = fileURLToPath(new URL('.', import.meta.url));
const targetDir = process.env.ENTRY_OUT ?? process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(targetDir, { recursive: true });
cpSync(join(sourceRoot, 'game'), join(targetDir, 'game'), { recursive: true });
mkdirSync(join(targetDir, 'screenshots'), { recursive: true });
if (existsSync(join(sourceRoot, 'screenshots'))) {
  cpSync(join(sourceRoot, 'screenshots'), join(targetDir, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one over
// 256 KiB; more than 993 files in game/ or 48 MiB of game files in all, or a path
// under game/ over 1000 bytes — game/ counts beside /output's own 1000-entry cap).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossierBytes = buildDossier(targetDir, caps);
  writeFileSync(join(targetDir, 'dossier.json'), dossierBytes);
  const shotCount = readdirSync(join(targetDir, 'screenshots'))
    .filter((name) => !name.startsWith('.')).length;
  console.log(`main.ts: wrote ${targetDir}/dossier.json (${prettyCount(dossierBytes.length)} bytes) from ${shotCount} screenshot(s)`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  // buildDossier stops at its first refusal; print every one found, each with the
  // path and the cap it breaks, then exit 1. The grader keeps a run's output from
  // you, so a local run (above) is where you read this before you submit.
  console.error(refusalSummary(targetDir, caps, error));
  process.exitCode = 1;
}

// ---- refusal reporting: every refusal buildDossier would make, not just the first ----

function prettyCount(value: number): string {
  return value.toLocaleString('en-US');
}

function isPlainDirectory(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function readEntries(path: string, shown: string, problems: string[]): { name: string; isDirectory: boolean }[] {
  try {
    return readdirSync(path, { withFileTypes: true }).map((entry) => ({
      name: entry.name,
      isDirectory: entry.isDirectory(),
    }));
  } catch {
    problems.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

/** Walk `gameDir` depth-first, collecting every file, directory and over-long path. */
function walkGameTree(gameDir: string, problems: string[]): { files: { rel: string; bytes: number }[]; totalEntries: number } {
  const files: { rel: string; bytes: number }[] = [];
  let totalEntries = 0;
  const descend = (rel: string): void => {
    const dir = rel === '' ? gameDir : join(gameDir, rel);
    for (const entry of readEntries(dir, `game/${rel}`, problems)) {
      const child = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (Buffer.byteLength(child) > GAME_PATH_MAX_BYTES) {
        problems.push(`dossier cap: game/${child} is a path of ${prettyCount(Buffer.byteLength(child))} bytes (max ${prettyCount(GAME_PATH_MAX_BYTES)})`);
      }
      totalEntries += 1;
      const childPath = join(gameDir, child);
      const stat = lstatSync(childPath);
      if (stat.isDirectory()) descend(child);
      else if (stat.isFile()) files.push({ rel: child, bytes: stat.size });
      else problems.push(`dossier: game/${child} is a symbolic link or special file (game/ holds plain files and directories only)`);
    }
  };
  descend('');
  return { files, totalEntries };
}

/** Every refusal buildDossier would make of `dir` under `caps`, one line each. */
function collectRefusals(dir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  if (!isPlainDirectory(gameDir)) {
    problems.push('dossier: game/ is missing or not a directory (a directory of static files, its index.html at its root)');
  } else {
    const { files, totalEntries } = walkGameTree(gameDir, problems);
    if (totalEntries > (caps.game_max_files ?? Infinity)) {
      problems.push(`dossier cap: game/ has ${prettyCount(totalEntries)} files and directories (max ${prettyCount(caps.game_max_files ?? 0)})`);
    }
    const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0);
    if (totalBytes > (caps.game_max_bytes ?? Infinity)) {
      problems.push(`dossier cap: game/'s files come to ${prettyCount(totalBytes)} bytes (max ${prettyCount(caps.game_max_bytes ?? 0)})`);
    }
    const index = files.find((file) => file.rel === 'index.html');
    if (index === undefined) problems.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      problems.push(`dossier cap: game/index.html is ${prettyCount(index.bytes)} bytes (max ${prettyCount(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isPlainDirectory(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readEntries(shotsDir, 'screenshots/', problems)
      .filter((entry) => !entry.isDirectory && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) {
      problems.push(`dossier cap: screenshots/ has ${prettyCount(shots.length)} files (max ${prettyCount(maxShots)}): ${shots.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const shotPath = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      if (lstatSync(shotPath).size > maxShotBytes) {
        problems.push(`dossier cap: screenshots/${name} is ${prettyCount(lstatSync(shotPath).size)} bytes (max ${prettyCount(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(shotPath, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return problems;
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal found, then buildDossier's own words. */
function refusalSummary(dir: string, caps: DossierCaps, error: Error): string {
  let found: string[] = [];
  try {
    found = collectRefusals(dir, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${error.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${error.message})`,
  ].join('\n');
}
