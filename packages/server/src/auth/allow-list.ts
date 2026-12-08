import { log } from '../logging/logger.js';
import type { VerifyBearer } from './verify-bearer.js';

/**
 * Who may use the API besides holding a valid token. Empty lets every valid token in, which is
 * only safe while the identity provider itself limits who can sign in; Dex with GitHub does not.
 * The same rules as Olve.Template.Api's `Auth:Allow` (subjects and users).
 */
export interface AllowList {
  /** Stable subject ids, matched exactly against `sub`; a machine client has only this. */
  subjects: readonly string[];
  /** Logins, matched against `preferred_username`, ignoring case. */
  users: readonly string[];
}

/** Thrown by an allow-listed verifier for a valid token of someone not on the list: a 403. */
export class NotAllowedError extends Error {
  constructor() {
    super('not on the allow-list');
    this.name = 'NotAllowedError';
  }
}

const list = (value: string | undefined): string[] =>
  (value ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter((v) => v.length > 0);

/** `QB_AUTH_ALLOW_SUBJECTS` and `QB_AUTH_ALLOW_USERS`, each comma-separated. */
export function allowListFromEnv(env: NodeJS.ProcessEnv = process.env): AllowList {
  return { subjects: list(env.QB_AUTH_ALLOW_SUBJECTS), users: list(env.QB_AUTH_ALLOW_USERS) };
}

export function allows(allow: AllowList, claims: Record<string, unknown>): boolean {
  if (allow.subjects.length === 0 && allow.users.length === 0) return true;
  const sub = claims.sub;
  if (typeof sub === 'string' && allow.subjects.includes(sub)) return true;
  const login = claims.preferred_username;
  return typeof login === 'string' && allow.users.some((u) => u.toLowerCase() === login.toLowerCase());
}

/**
 * Wrap a verifier so a valid token outside `allow` is refused with NotAllowedError. Logs the
 * stable subject id, so an admin can put it in QB_AUTH_ALLOW_SUBJECTS.
 */
export function withAllowList(verify: VerifyBearer, allow: AllowList): VerifyBearer {
  return async (token) => {
    const verified = await verify(token);
    if (!allows(allow, verified.claims)) {
      log.warn('refused a valid token: not on the allow-list', {
        username: verified.claims.preferred_username,
        subject: verified.claims.sub,
      });
      throw new NotAllowedError();
    }
    return verified;
  };
}
