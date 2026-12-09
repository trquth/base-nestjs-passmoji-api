import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadDotEnv } from '../../src/config/dotenv.js';

describe('loadDotEnv', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pm-dotenv-'));
  const file = join(dir, '.env');
  const keys = ['PM_TEST_A', 'PM_TEST_B', 'PM_TEST_URL'];
  afterEach(() => keys.forEach((k) => delete process.env[k]));

  it('loads values that are not set yet', () => {
    writeFileSync(file, 'PM_TEST_A=one\n# comment\nPM_TEST_URL=postgres://u:p@h/db?sslmode=require\n');
    loadDotEnv(file);
    expect(process.env.PM_TEST_A).toBe('one');
    expect(process.env.PM_TEST_URL).toBe('postgres://u:p@h/db?sslmode=require');
  });

  it('never replaces a value already in the environment', () => {
    process.env.PM_TEST_B = 'from-env';
    writeFileSync(file, 'PM_TEST_B=from-file\n');
    loadDotEnv(file);
    expect(process.env.PM_TEST_B).toBe('from-env');
  });

  it('does nothing when the file is missing', () => {
    expect(() => loadDotEnv(join(dir, 'missing.env'))).not.toThrow();
    rmSync(dir, { recursive: true, force: true });
  });
});
