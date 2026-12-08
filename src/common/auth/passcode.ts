import { generateEmojiCode, parseEmojiCode } from './emoji.js';
import { hashSecret, verifySecret } from './hash.js';

/** bcrypt hash of nothing anyone can type: compared when there is no real hash, so timing stays the same. */
const NO_MATCH = '$2a$04$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva';

/** A new 20-emoji passcode and its hash. The plain code is returned once by the caller, never stored. */
export async function newPasscode(): Promise<{ code: string; hash: string }> {
  const code = generateEmojiCode().join('');
  return { code, hash: await hashSecret(code) };
}

/**
 * Checks a typed or pasted passcode against a hash. Always runs exactly one bcrypt comparison,
 * also when the input is malformed or there is no hash, so a miss costs the same as a wrong code.
 */
export async function checkPasscode(
  input: string,
  hash: string | null | undefined,
): Promise<boolean> {
  const code = parseEmojiCode(input);
  const ok = await verifySecret(code ? code.join('') : '-', hash ?? NO_MATCH);
  return ok && !!code && !!hash;
}
