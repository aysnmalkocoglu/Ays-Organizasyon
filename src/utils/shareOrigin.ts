/**
 * Share origin resolution & production URL policy.
 *
 * - Supports optional `VITE_PUBLIC_APP_URL` for verified public HTTPS origins.
 * - Rejects non-HTTPS URLs, local hosts, malformed URLs, and Google AI Studio
 *   preview proxy hosts (`ais-dev-*`, `ais-pre-*`) as public production origins.
 * - Never hardcodes `aysiva.com` as an active production share origin.
 * - Prevents issuing a server-generated `/d/:code` short URL under a different
 *   origin where that short code record does not exist.
 */

const PREVIEW_PROXY_HOST_RE = /^ais-(dev|pre)-/i;
const LOCAL_DEV_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]']);

export type ConfiguredPublicUrlFailureReason =
  | 'empty'
  | 'invalid-url'
  | 'non-https'
  | 'credentials-disallowed'
  | 'preview-host'
  | 'local-host';

export interface ParsedConfiguredPublicUrl {
  valid: boolean;
  origin: string | null;
  reason?: ConfiguredPublicUrlFailureReason;
}

export type ShareOriginMode =
  | 'configured-public'
  | 'runtime-public'
  | 'preview-proxy'
  | 'development';

export interface ShareOriginResolution {
  /** Target origin to use when constructing share links. */
  origin: string;
  /** Categorizes the resolved environment. */
  mode: ShareOriginMode;
  /**
   * True when running on an `ais-dev-*` or `ais-pre-*` preview proxy without a
   * valid public HTTPS URL, meaning external guests may be blocked by auth.
   */
  isExternalSharingRestricted: boolean;
  /**
   * True when a valid `VITE_PUBLIC_APP_URL` was configured and differs from
   * `runtimeOrigin`, so short codes stored on `runtimeOrigin` do not exist on
   * the configured public origin.
   */
  isCrossOriginPublicUrl: boolean;
  /** True when a non-empty `VITE_PUBLIC_APP_URL` failed validation and was ignored. */
  configuredUrlInvalid: boolean;
  /**
   * Whether a server-side `/d/:code` short code created via `POST /api/links`
   * on the current runtime origin can safely be emitted with `origin`.
   */
  canUseServerShortLinkOnTargetOrigin: boolean;
}

export function isPreviewProxyHost(hostname: string): boolean {
  return PREVIEW_PROXY_HOST_RE.test(hostname.trim());
}

export function isLocalDevelopmentHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return LOCAL_DEV_HOSTS.has(normalized) || normalized.endsWith('.local');
}

/**
 * Strictly validates an optional configured `VITE_PUBLIC_APP_URL`.
 * Only accepts clean HTTPS public origins (never `ais-dev-*`, `ais-pre-*`,
 * localhost, HTTP, or credentialed URLs).
 */
export function parseConfiguredPublicAppUrl(
  raw?: string | null
): ParsedConfiguredPublicUrl {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed) {
    return { valid: false, origin: null, reason: 'empty' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, origin: null, reason: 'invalid-url' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, origin: null, reason: 'non-https' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, origin: null, reason: 'credentials-disallowed' };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host) {
    return { valid: false, origin: null, reason: 'invalid-url' };
  }

  if (isLocalDevelopmentHost(host)) {
    return { valid: false, origin: null, reason: 'local-host' };
  }

  if (!host.includes('.')) {
    return { valid: false, origin: null, reason: 'invalid-url' };
  }

  if (isPreviewProxyHost(host)) {
    return { valid: false, origin: null, reason: 'preview-host' };
  }

  return { valid: true, origin: parsed.origin };
}

function readEnvPublicAppUrl(): string | undefined {
  try {
    const env = (import.meta as unknown as { env?: Record<string, unknown> })?.env;
    return typeof env?.VITE_PUBLIC_APP_URL === 'string'
      ? env.VITE_PUBLIC_APP_URL
      : undefined;
  } catch {
    return undefined;
  }
}

function normalizeOrigin(raw?: string | null): string {
  if (typeof raw !== 'string' || !raw.trim()) return '';
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
    return '';
  } catch {
    return '';
  }
}

/**
 * Resolves the canonical share origin and short-link eligibility for the active
 * runtime environment without ever hardcoding an unconfigured production domain.
 */
export function resolveShareOrigin(options?: {
  configuredPublicUrl?: string | null;
  runtimeOrigin?: string | null;
}): ShareOriginResolution {
  const rawConfigured =
    options && Object.prototype.hasOwnProperty.call(options, 'configuredPublicUrl')
      ? options.configuredPublicUrl
      : readEnvPublicAppUrl();

  const rawRuntime =
    options && Object.prototype.hasOwnProperty.call(options, 'runtimeOrigin')
      ? options.runtimeOrigin
      : typeof window !== 'undefined'
        ? window.location.origin
        : '';

  const runtimeOrigin = normalizeOrigin(rawRuntime);
  const parsedConfigured = parseConfiguredPublicAppUrl(rawConfigured);
  const configuredUrlInvalid =
    typeof rawConfigured === 'string' &&
    rawConfigured.trim().length > 0 &&
    !parsedConfigured.valid;

  if (parsedConfigured.valid && parsedConfigured.origin) {
    const isCrossOriginPublicUrl =
      Boolean(runtimeOrigin) && parsedConfigured.origin !== runtimeOrigin;

    return {
      origin: parsedConfigured.origin,
      mode: 'configured-public',
      isExternalSharingRestricted: false,
      isCrossOriginPublicUrl,
      configuredUrlInvalid: false,
      // Never attach a local short code to a different public origin where the
      // code record does not exist; fall back to self-contained long URL instead.
      canUseServerShortLinkOnTargetOrigin: !isCrossOriginPublicUrl,
    };
  }

  // No valid VITE_PUBLIC_APP_URL: preserve current runtime origin behavior.
  let runtimeHost = '';
  let runtimeProtocol = '';
  if (runtimeOrigin) {
    try {
      const parsedRuntime = new URL(runtimeOrigin);
      runtimeHost = parsedRuntime.hostname.toLowerCase();
      runtimeProtocol = parsedRuntime.protocol;
    } catch {
      runtimeHost = '';
    }
  }

  if (runtimeHost && isPreviewProxyHost(runtimeHost)) {
    return {
      origin: runtimeOrigin,
      mode: 'preview-proxy',
      isExternalSharingRestricted: true,
      isCrossOriginPublicUrl: false,
      configuredUrlInvalid,
      canUseServerShortLinkOnTargetOrigin: true,
    };
  }

  if (runtimeHost && isLocalDevelopmentHost(runtimeHost)) {
    return {
      origin: runtimeOrigin,
      mode: 'development',
      isExternalSharingRestricted: false,
      isCrossOriginPublicUrl: false,
      configuredUrlInvalid,
      canUseServerShortLinkOnTargetOrigin: true,
    };
  }

  if (runtimeOrigin && runtimeProtocol === 'https:') {
    return {
      origin: runtimeOrigin,
      mode: 'runtime-public',
      isExternalSharingRestricted: false,
      isCrossOriginPublicUrl: false,
      configuredUrlInvalid,
      canUseServerShortLinkOnTargetOrigin: true,
    };
  }

  return {
    origin: runtimeOrigin,
    mode: 'development',
    isExternalSharingRestricted: false,
    isCrossOriginPublicUrl: false,
    configuredUrlInvalid,
    canUseServerShortLinkOnTargetOrigin: Boolean(runtimeOrigin),
  };
}
