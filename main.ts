// Boost entry for boost-x-daily-20261215-2000 (initial version).
//
// POSTS.json at the repository root lists the X posts that make up
// this entry. This program copies it to the output directory.

import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(outputDir, { recursive: true });
try {
  copyFileSync(join(botDir, "POSTS.json"), join(outputDir, "POSTS.json"));
} catch (err) {
  console.error(
    `POSTS.json could not be copied from ${botDir}: ${(err as Error).message}`,
  );
  process.exit(1);
}
