import { describe, expect, it } from 'vitest';
import { AppModule } from '../../src/app.module.js';

describe('data-persistence: boot', () => {
  it('fails before listening when DATABASE_URL is missing', () => {
    const saved = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;
    try {
      expect(() => AppModule.forRoot()).toThrow('DATABASE_URL is required');
    } finally {
      if (saved !== undefined) process.env.DATABASE_URL = saved;
    }
  });
});
