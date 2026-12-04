// main.ts — Starlight Cartographer dossier builder.
// Copies game/ + screenshots/ into the output dir and writes dossier.json.

import { mkdirSync, cpSync, writeFileSync, existsSync, readdirSync, statSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const entryDir = new URL(".", import.meta.url).pathname;

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function walk(dir: string, rel: string, files: string[]): void {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const r = rel ? `${rel}/${name}` : name;
    const st = statSync(full);
    if (st.isDirectory()) walk(full, r, files);
    else files.push(r);
  }
}

function refusalReport(): string[] {
  const problems: string[] = [];
  const gameDir = join(entryDir, "game");
  const shotsDir = join(entryDir, "screenshots");
  if (!existsSync(gameDir)) {
    problems.push("game/ directory is missing");
    return problems;
  }
  const gameFiles: string[] = [];
  walk(gameDir, "", gameFiles);
  if (gameFiles.length > caps.game_max_files) {
    problems.push(`game has ${gameFiles.length} files, cap is ${caps.game_max_files}`);
  }
  let totalBytes = 0;
  for (const f of gameFiles) {
    const full = join(gameDir, f);
    const size = statSync(full).size;
    totalBytes += size;
    if (Buffer.byteLength(f, "utf8") > caps.game_path_max_bytes) {
      problems.push(`game path too long: ${f}`);
    }
    if (f === "index.html" && size > INDEX_HTML_MAX_BYTES) {
      problems.push(`index.html is ${size} bytes, cap is ${INDEX_HTML_MAX_BYTES}`);
    }
  }
  if (totalBytes > caps.game_max_bytes) {
    problems.push(`game total ${totalBytes} bytes, cap is ${caps.game_max_bytes}`);
  }
  if (!existsSync(join(gameDir, "index.html"))) {
    problems.push("game/index.html is missing");
  }
  const shots: string[] = existsSync(shotsDir) ? readdirSync(shotsDir).filter((n) => {
    const st = statSync(join(shotsDir, n));
    return st.isFile();
  }) : [];
  if (shots.length < 1) problems.push("no screenshots found");
  if (shots.length > caps.screenshots.max) {
    problems.push(`${shots.length} screenshots, cap is ${caps.screenshots.max}`);
  }
  for (const s of shots) {
    const full = join(shotsDir, s);
    const size = statSync(full).size;
    if (size > caps.screenshots.max_bytes) {
      problems.push(`screenshot ${s} is ${size} bytes, cap is ${caps.screenshots.max_bytes}`);
    }
    if (!/\.(png|jpe?g)$/i.test(s)) problems.push(`screenshot ${s} is not PNG/JPEG`);
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(s)) problems.push(`screenshot name invalid: ${s}`);
  }
  void DOSSIER_MAX_BYTES;
  void DOSSIER_MAX_IMAGES;
  void GAME_PATH_MAX_BYTES;
  void readFileSync;
  return problems;
}

mkdirSync(out, { recursive: true });
cpSync(join(entryDir, "game"), join(out, "game"), { recursive: true });
mkdirSync(join(out, "screenshots"), { recursive: true });
if (existsSync(join(entryDir, "screenshots"))) {
  cpSync(join(entryDir, "screenshots"), join(out, "screenshots"), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, "dossier.json"), dossier);
  console.log(`dossier written: ${join(out, "dossier.json")}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error("dossier refused:");
    for (const p of err.problems ?? [err.message]) console.error(` - ${p}`);
  } else {
    console.error("dossier refused:");
    for (const p of refusalReport()) console.error(` - ${p}`);
    console.error(err instanceof Error ? err.message : String(err));
  }
  process.exit(1);
}
