// make.fun entry — The Funniest Excuse for Skipping a Meeting
// Writes one single-line excuse to $MAKEFUN_OUTPUT_DIR/entry.txt
// (default /output/entry.txt) and re-reads it byte-for-byte to prove
// the file on disk is exactly the line the judge will score.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";

// The excuse, assembled from three beats so the turn lands last:
// an apology, a straight-faced reason, then the punchline.
const EXCUSE_BEATS = Object.freeze([
  "Sorry, I have to miss it",
  "I've been double-booked",
  "with the meeting about why we have so many meetings.",
]);

// Gate from the kit's RULES.txt: 1–200 UTF-8 characters, not only whitespace.
const EXCUSE_SPEC = Object.freeze({
  minChars: 1,
  maxChars: 200,
  outFile: "entry.txt",
  defaultOutDir: "/output",
});

// Joins the beats with the punctuation the excuse needs between them.
function composeExcuse(beats: readonly string[]): string {
  const [apology, reason, punchline] = beats;
  return `${apology} — ${reason} ${punchline}`;
}

// Checks the line against the gate before anything is written.
function validateExcuse(line: string, spec: typeof EXCUSE_SPEC): void {
  const chars = [...line].length;
  if (chars < spec.minChars || chars > spec.maxChars) {
    throw new Error(`excuse is ${chars} chars, outside ${spec.minChars}-${spec.maxChars}`);
  }
  if (line.trim().length === 0) {
    throw new Error("excuse must not be only whitespace");
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("excuse must be a single line");
  }
  if (/[\u0000-\u001F\u007F]/.test(line)) {
    throw new Error("excuse must not contain control characters");
  }
  if (!line.includes("meeting")) {
    throw new Error("excuse must be about skipping a meeting");
  }
}

// sha256 receipt printed so the run is auditable from stdout.
function fingerprint(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function resolveOutDir(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? EXCUSE_SPEC.defaultOutDir;
}

async function publishExcuse(): Promise<void> {
  const line = composeExcuse(EXCUSE_BEATS);
  validateExcuse(line, EXCUSE_SPEC);
  const outDir = resolveOutDir();
  await mkdir(outDir, { recursive: true });
  const target = join(outDir, EXCUSE_SPEC.outFile);
  await writeFile(target, line, "utf8");
  const roundTrip = await readFile(target, "utf8");
  if (roundTrip !== line) {
    throw new Error("round-trip check failed: file differs from the excuse");
  }
  console.log(`EXCUSE EXACT (${[...line].length} chars, sha256 ${fingerprint(line)})`);
  console.log(line);
}

await publishExcuse();
