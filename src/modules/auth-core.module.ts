import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard.js';
import { TokenService } from '../common/auth/token.service.js';
import { MailService } from '../services/mail.service.js';
import { PendingCodesService } from '../services/pending-codes.service.js';

/** Session tokens, the global admin guard, mail and held one-time codes, shared by every feature. */
@Global()
@Module({
  providers: [
    TokenService,
    MailService,
    PendingCodesService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
  exports: [TokenService, MailService, PendingCodesService],
})
export class AuthCoreModule {}
