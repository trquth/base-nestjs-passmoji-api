import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

/**
 * Loads `.env` from the working directory into `process.env` for the server entry point.
 * Variables already set in the environment win, so a deployment's own values are never replaced.
 * Called only by `main.ts`: tests never read `.env`, so they cannot reach the real database.
 */
export function loadDotEnv(file = '.env'): void {
  if (!existsSync(file)) return;
  const values = parseEnv(readFileSync(file, 'utf8'));
  for (const [key, value] of Object.entries(values)) {
    if (process.env[key] === undefined) process.env[key] = value;
  }
}
