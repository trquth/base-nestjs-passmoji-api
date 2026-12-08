import bcrypt from 'bcryptjs';
import { createHash } from 'node:crypto';

const cost = () => Number(process.env.BCRYPT_COST ?? 12);
const pre = (plain: string) => createHash('sha256').update(plain).digest('hex');

/** SHA-256 pre-hash then bcrypt, so long secrets are not truncated by bcrypt. */
export const hashSecret = (plain: string) => bcrypt.hash(pre(plain), cost());
export const verifySecret = (plain: string, hash: string) =>
  bcrypt.compare(pre(plain), hash);
