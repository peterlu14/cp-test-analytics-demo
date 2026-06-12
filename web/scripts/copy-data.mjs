// Copies the analytics output (../data/derived/*.json) into public/data so the
// client can fetch it. Runs automatically before `dev` / `build`.
import { mkdir, readdir, copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "..", "..", "data", "derived");
const dest = join(here, "..", "public", "data");

if (!existsSync(src)) {
  console.error(`[copy-data] source not found: ${src}`);
  console.error("[copy-data] run `python scripts/analytics.py` at the repo root first.");
  process.exit(1);
}

await mkdir(dest, { recursive: true });
const files = (await readdir(src)).filter((f) => f.endsWith(".json"));
for (const f of files) {
  await copyFile(join(src, f), join(dest, f));
}
console.log(`[copy-data] copied ${files.length} json file(s) -> public/data`);
