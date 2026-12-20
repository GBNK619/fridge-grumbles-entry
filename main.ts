// fridge-grumbles-entry
//
// A deterministic one-liner writer. No network, no dependencies: it only
// validates the fixed line and writes it as UTF-8 to entry.txt.

import { accessSync, constants, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** The single line this entry exists to deliver. */
const LINE =
  "You stare into me at 2 AM like the leftovers might have unionized. They haven't. The yogurt from March is still in charge.";

const MIN_LENGTH = 1;
const MAX_LENGTH = 139;

/**
 * Guard the gate before touching disk: the entry must be one line whose
 * length falls inside the allowed window.
 */
function assertValidLine(line: string): void {
  if (line.length < MIN_LENGTH || line.length > MAX_LENGTH) {
    throw new Error(
      `entry length ${line.length} is outside ${MIN_LENGTH}-${MAX_LENGTH}`,
    );
  }
  if (/[\r\n]/.test(line)) {
    throw new Error("entry must be a single line");
  }
  if (line !== line.trim()) {
    throw new Error("entry must not have leading or trailing whitespace");
  }
}

/** True when a directory already exists and this process can write to it. */
function isWritableDirectory(candidate: string): boolean {
  if (!existsSync(candidate)) return false;
  try {
    accessSync(candidate, constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

/**
 * Pick where entry.txt goes, in priority order:
 *   1. $MAKEFUN_OUTPUT_DIR, when the runner provides one;
 *   2. /output, when it exists and is writable;
 *   3. an output/ folder beside this file, located via import.meta.url
 *      so the result does not depend on the caller's working directory.
 */
function resolveOutputDirectory(): string {
  const fromEnvironment = process.env.MAKEFUN_OUTPUT_DIR?.trim();
  if (fromEnvironment) return fromEnvironment;

  if (isWritableDirectory("/output")) return "/output";

  const moduleDirectory = dirname(fileURLToPath(import.meta.url));
  return join(moduleDirectory, "output");
}

function main(): void {
  assertValidLine(LINE);

  const directory = resolveOutputDirectory();
  mkdirSync(directory, { recursive: true });

  // Exact line only: no trailing newline, no extra text.
  writeFileSync(join(directory, "entry.txt"), LINE, { encoding: "utf8" });
}

try {
  main();
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`fridge-grumbles-entry: ${message}`);
  process.exitCode = 1;
}
