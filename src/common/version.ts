import { readFileSync } from 'node:fs';

/** The running version, from package.json (two folders up from both src/common and dist/common). */
export const VERSION: string = (
  JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as {
    version: string;
  }
).version;
