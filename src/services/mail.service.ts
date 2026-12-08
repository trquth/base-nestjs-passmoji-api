import { Injectable, Logger } from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { loadEnv } from '../config/env.js';

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

/**
 * Sends email through SMTP (SMTP_HOST...). Without SMTP_HOST (development, tests) it uses a JSON transport
 * that sends nothing and keeps the messages in `outbox`. Logs name the recipient only, never the content.
 */
@Injectable()
export class MailService {
  private readonly logger = new Logger('Mail');
  private readonly env = loadEnv().mail;
  /** Messages kept by the JSON transport. Always empty with SMTP. */
  readonly outbox: Mail[] = [];
  transport: Transporter = this.env.host
    ? nodemailer.createTransport({
        host: this.env.host,
        port: this.env.port,
        secure: this.env.port === 465,
        auth: this.env.user
          ? { user: this.env.user, pass: this.env.password ?? '' }
          : undefined,
      })
    : nodemailer.createTransport({ jsonTransport: true });

  async send(mail: Mail): Promise<void> {
    await this.transport.sendMail({ from: this.env.from, ...mail });
    if (!this.env.host) {
      this.outbox.push(mail);
      this.logger.log(`mail queued to ${mail.to}`);
    }
  }
}

export function userTokenMail(input: {
  to: string;
  name: string;
  code: string[];
  apps: string[];
  expiresAt: string;
}): Mail {
  return {
    to: input.to,
    subject: 'Your Passmoji passcode',
    text: [
      `Hi ${input.name},`,
      '',
      'Here is your Passmoji passcode:',
      '',
      input.code.join(' '),
      '',
      `Use it with this email to sign in to: ${input.apps.join(', ') || 'your apps'}.`,
      `It stops working at ${input.expiresAt}.`,
      'Paste it exactly as you received it.',
    ].join('\n'),
  };
}

export function adminPasscodeMail(input: {
  to: string;
  name: string;
  role: string;
  code: string;
  adminUrl: string;
}): Mail {
  return {
    to: input.to,
    subject: 'Your Passmoji Admin passcode',
    text: [
      `Hi ${input.name},`,
      '',
      `You were added to Passmoji Admin as ${input.role === 'owner' ? 'an Owner' : 'an Admin'}.`,
      'Your admin passcode:',
      '',
      Array.from(new Intl.Segmenter().segment(input.code), (s) => s.segment).join(' '),
      '',
      `Sign in at ${input.adminUrl} with ${input.to} and this passcode.`,
    ].join('\n'),
  };
}
