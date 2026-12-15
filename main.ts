// Boost entry for boost-x-daily-20261215-2000.
//
// POSTS.json at the repository root lists the X posts that make up
// this entry. This program validates each address, normalises it to
// the canonical https://x.com/<handle>/status/<id> form, drops a
// repeated status id after its first appearance, and writes the
// cleaned list to the output directory as POSTS.json.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function abort(reason: string): never {
  console.error(`POSTS.json rejected: ${reason}`);
  process.exit(1);
}

function normaliseAddress(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed === "https://x.com/<handle>/status/<id>") return trimmed;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    abort(`unparseable address: ${raw}`);
  }
  const host = parsed.hostname.toLowerCase();
  if (host !== "x.com" && host !== "twitter.com" && host !== "www.x.com") {
    abort(`unexpected host: ${host}`);
  }
  const parts = parsed.pathname.split("/").filter((p) => p.length > 0);
  if (parts.length !== 3 || parts[1] !== "status") {
    abort(`address is not a post permalink: ${raw}`);
  }
  const [handle, , statusId] = parts;
  if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) abort(`bad handle: ${handle}`);
  if (!/^[0-9]{5,}$/.test(statusId)) abort(`bad status id: ${statusId}`);
  return `https://x.com/${handle}/status/${statusId}`;
}

const sourceText = readFileSync(join(botDir, "POSTS.json"), "utf8");
let source: unknown;
try {
  source = JSON.parse(sourceText);
} catch {
  abort("file is not valid JSON");
}
if (
  typeof source !== "object" ||
  source === null ||
  !Array.isArray((source as { posts?: unknown }).posts)
) {
  abort("expected an object with a posts array");
}
const listed = (source as { posts: unknown[] }).posts;
if (listed.length === 0 || listed.length > 4) {
  abort("posts must hold between 1 and 4 addresses");
}

const seen = new Set<string>();
const cleaned: string[] = [];
for (const item of listed) {
  if (typeof item !== "string") abort("every post entry must be a string");
  const canonical = normaliseAddress(item);
  const id = canonical.slice(canonical.lastIndexOf("/") + 1);
  if (seen.has(id)) continue;
  seen.add(id);
  cleaned.push(canonical);
}
if (cleaned.length !== seen.size) abort("internal count mismatch");

mkdirSync(outputDir, { recursive: true });
writeFileSync(
  join(outputDir, "POSTS.json"),
  JSON.stringify({ posts: cleaned }, null, 2) + "\n",
);
