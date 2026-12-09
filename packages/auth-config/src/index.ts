/**
 * Single source of truth for QuestionBank's OIDC identity. Imported by the server
 * (resource-server validation), the client (browser PKCE flow), and later the CLI.
 * Config + types only — no runtime behaviour beyond URL composition.
 */

/** The OAuth2 client id of QuestionBank's SPA in central Dex (Olve.Authentik `dex/values-*.yaml`). */
export const CLIENT_ID = 'questionbank' as const;

/** The token `aud` the API validates: the SPA's tokens carry its client id, the CLI's ask for it. */
export const AUDIENCE = CLIENT_ID;

/** Scopes the SPA requests. */
export const SCOPES = 'openid profile email' as const;

/**
 * The CLI signs in as central Dex's shared public client, which holds the device flow and the
 * fixed loopback redirects, and asks for a token whose `aud` names QuestionBank.
 */
export const CLI_CLIENT_ID = 'olve-cli' as const;
export const CLI_SCOPES = `${SCOPES} offline_access audience:server:client_id:${AUDIENCE}` as const;

/**
 * The single place that names which claim carries the tenant id. Changing this is a
 * data-model change (see the re-key migration), never a per-consumer tweak.
 */
export const CUSTOMER_CLAIM = 'sub' as const;

/** Per-environment OIDC authority (issuer base). Always ends with a trailing slash. */
export const AUTHORITIES = {
  beta: 'https://auth-beta.ovea.pro/dex/',
  prod: 'https://auth.ovea.pro/dex/',
} as const;

export type EnvName = keyof typeof AUTHORITIES;

/** The OIDC discovery document URL for an authority. */
export function discoveryUrl(authority: string): string {
  // Authority always ends with '/', so concatenation yields a well-formed URL.
  return `${authority}.well-known/openid-configuration`;
}

/** Shape of the discovery fields both consumers rely on. */
export interface OidcDiscovery {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  jwks_uri: string;
  end_session_endpoint?: string;
}
