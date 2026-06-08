import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Persona } from "@/lib/database.types";

/**
 * Loads persona + shared-context markdown from the repo (PLAN.md §3).
 * Files live in /personas and /context; next.config.ts includes them in the
 * serverless bundle via outputFileTracingIncludes so they're readable on Vercel.
 */

const PERSONA_FILE: Record<Persona, string> = {
  bryce: "personas/bryce.md",
  michelle: "personas/michelle.md",
  stacy: "personas/stacy.md",
};

const CONTEXT_FILES = [
  "context/sonika-reference-layer.md",
  "context/who-is-darrin.md",
];

// Small in-process cache — files don't change between requests in a deploy.
const cache = new Map<string, string>();

async function read(rel: string): Promise<string> {
  const cached = cache.get(rel);
  if (cached !== undefined) return cached;
  const text = await readFile(path.join(process.cwd(), rel), "utf8");
  cache.set(rel, text);
  return text;
}

/** Persona instructions + shared reference layer + who-is-darrin, concatenated. */
export async function loadPersonaContext(persona: Persona): Promise<string> {
  const [personaMd, ...contextMd] = await Promise.all([
    read(PERSONA_FILE[persona]),
    ...CONTEXT_FILES.map(read),
  ]);
  return [personaMd, ...contextMd].join("\n\n---\n\n");
}
