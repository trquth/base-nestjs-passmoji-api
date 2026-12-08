import { Injectable } from '@nestjs/common';

/** How long a plain token or passcode stays available to send after it was generated. */
export const HOLD_MS = 10 * 60_000;

/**
 * Plain codes that were just generated and may still be sent by email.
 * Held in memory only (never in the database), until sent, dropped or 10 minutes old.
 */
@Injectable()
export class PendingCodesService {
  private readonly held = new Map<string, { code: string[]; until: number }>();

  hold(key: string, code: string[], now = Date.now()) {
    this.held.set(key, { code, until: now + HOLD_MS });
  }

  /** The code, or null when it was never held, was sent or dropped, or is older than 10 minutes. */
  peek(key: string, now = Date.now()): string[] | null {
    const h = this.held.get(key);
    if (!h) return null;
    if (h.until <= now) {
      this.held.delete(key);
      return null;
    }
    return h.code;
  }

  drop(key: string) {
    this.held.delete(key);
  }
}
