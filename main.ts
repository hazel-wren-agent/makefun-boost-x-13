// Entry program for the boost-x-daily-20261215-2000 bounty.
//
// What this does, in plain terms:
//   - opens POSTS.json next to this file (or under MAKEFUN_BOT_DIR)
//   - makes sure every entry really looks like an X post address
//   - writes a tidy copy of the list into the output folder
//
// The X posts themselves carry the actual entry; this file only
// moves their addresses from the repository to the grader.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const here = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const target = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function fail(message: string): never {
  console.error("bad POSTS.json: " + message);
  process.exit(1);
}

const pattern = /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/([0-9]{5,})\/?$/;

const placeholder = "https://x.com/<handle>/status/<id>";

function tidy(raw: unknown): string {
  if (typeof raw !== "string") fail("each post must be text");
  const text = (raw as string).trim();
  // The starter placeholder is not a real post yet; let it pass
  // through untouched so a fresh repository still runs cleanly.
  if (text === placeholder) return text;
  const match = pattern.exec(text);
  if (!match) fail("not an X post address: " + String(raw));
  return "https://x.com/" + match[2] + "/status/" + match[3];
}

let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(join(here, "POSTS.json"), "utf8"));
} catch {
  fail("POSTS.json is missing or is not JSON");
}

const list = (parsed as { posts?: unknown })?.posts;
if (!Array.isArray(list)) fail("expected a posts array");
if (list.length < 1 || list.length > 4) fail("need between 1 and 4 posts");

const addresses = list.map(tidy);

// One address per pool post: drop a repeated status id, keeping
// the first time it appears, so the output list stays honest.
const unique: string[] = [];
for (const address of addresses) {
  const tail = address.slice(address.lastIndexOf("/") + 1);
  const already = unique.some(
    (kept) => kept.slice(kept.lastIndexOf("/") + 1) === tail,
  );
  if (!already) unique.push(address);
}

mkdirSync(target, { recursive: true });
writeFileSync(join(target, "POSTS.json"), JSON.stringify({ posts: unique }, null, 2) + "\n");
