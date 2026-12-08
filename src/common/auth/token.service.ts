import { Injectable } from '@nestjs/common';
import { SignJWT, jwtVerify } from 'jose';
import { loadEnv } from '../../config/env.js';

export const ACCESS_TTL_SECONDS = 12 * 60 * 60;

@Injectable()
export class TokenService {
  private readonly key = new TextEncoder().encode(loadEnv().jwtSecret);

  sign(sessionId: string): Promise<string> {
    return new SignJWT({ sid: sessionId })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
      .sign(this.key);
  }

  /** Returns the session id, or null when the token is missing, forged or expired. */
  async verify(token: string): Promise<string | null> {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        algorithms: ['HS256'],
      });
      return typeof payload.sid === 'string' ? payload.sid : null;
    } catch {
      return null;
    }
  }
}
