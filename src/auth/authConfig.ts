import {
  getSupabaseConfigStatus,
  type SupabaseConfigFailureReason,
  type SupabaseEnvInput,
} from '../lib/supabase';

export const AUTH_CALLBACK_PATH = '/auth/callback' as const;
export const AUTH_RESET_PASSWORD_PATH = '/auth/reset-password' as const;

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]']);
const PRIVATE_IPV4_RE =
  /^(?:10\.|127\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/;

export type AuthRedirectConfigFailureReason =
  | 'missing-redirect-origin'
  | 'invalid-redirect-origin'
  | 'missing-runtime-origin'
  | 'origin-mismatch';

export type AuthRedirectConfigResult =
  | {
      ready: true;
      origin: string;
      callbackUrl: string;
      resetPasswordUrl: string;
    }
  | {
      ready: false;
      reason: AuthRedirectConfigFailureReason;
    };

export type AuthReadinessFailureReason =
  | SupabaseConfigFailureReason
  | AuthRedirectConfigFailureReason;

export type AuthReadiness =
  | {
      ready: true;
      redirectOrigin: string;
      callbackUrl: string;
      resetPasswordUrl: string;
    }
  | {
      ready: false;
      reason: AuthReadinessFailureReason;
    };

function isDisallowedRedirectHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return (
    !normalized ||
    LOCAL_HOSTS.has(normalized) ||
    normalized.endsWith('.local') ||
    PRIVATE_IPV4_RE.test(normalized) ||
    !normalized.includes('.')
  );
}

/**
 * Strictly validates an HTTPS Auth redirect origin (`VITE_AUTH_REDIRECT_ORIGIN`).
 * Rejects HTTP, credentials, query/hash fragments, non-root paths, localhost, and private IPs.
 * Independent from shareOrigin.ts by design.
 */
export function validateAuthRedirectOrigin(raw?: string | null): string | null {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:') return null;
  if (parsed.username || parsed.password) return null;
  if (parsed.search || parsed.hash) return null;
  if (parsed.pathname !== '/' && parsed.pathname !== '') return null;
  if (isDisallowedRedirectHost(parsed.hostname)) return null;

  return parsed.origin;
}

function readConfiguredAuthRedirectOrigin(): string | undefined {
  try {
    const raw = import.meta.env.VITE_AUTH_REDIRECT_ORIGIN;
    return typeof raw === 'string' ? raw : undefined;
  } catch {
    return undefined;
  }
}

function normalizeRuntimeOrigin(raw?: string | null): string | null {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Resolves and verifies that `VITE_AUTH_REDIRECT_ORIGIN` is a valid HTTPS origin
 * and strictly matches the active browser origin.
 * Never constructs external redirects from user input.
 */
export function resolveAuthRedirectConfig(options?: {
  configuredOrigin?: string | null;
  runtimeOrigin?: string | null;
}): AuthRedirectConfigResult {
  const rawConfigured =
    options?.configuredOrigin !== undefined
      ? options.configuredOrigin
      : readConfiguredAuthRedirectOrigin();

  const trimmedConfigured = typeof rawConfigured === 'string' ? rawConfigured.trim() : '';
  if (!trimmedConfigured) {
    return { ready: false, reason: 'missing-redirect-origin' };
  }

  const validConfigured = validateAuthRedirectOrigin(trimmedConfigured);
  if (!validConfigured) {
    return { ready: false, reason: 'invalid-redirect-origin' };
  }

  const rawRuntime =
    options?.runtimeOrigin !== undefined
      ? options.runtimeOrigin
      : typeof window !== 'undefined'
        ? window.location.origin
        : null;

  const normalizedRuntime = normalizeRuntimeOrigin(rawRuntime);
  if (!normalizedRuntime) {
    return { ready: false, reason: 'missing-runtime-origin' };
  }

  if (validConfigured !== normalizedRuntime) {
    return { ready: false, reason: 'origin-mismatch' };
  }

  return {
    ready: true,
    origin: validConfigured,
    callbackUrl: `${validConfigured}${AUTH_CALLBACK_PATH}`,
    resetPasswordUrl: `${validConfigured}${AUTH_RESET_PASSWORD_PATH}`,
  };
}

/**
 * Combined readiness check for all Supabase Auth operations.
 * Halts auth cleanly when either Supabase client env vars or `VITE_AUTH_REDIRECT_ORIGIN`
 * are missing, invalid, or mismatched with the browser origin.
 */
export function resolveAuthReadiness(options?: {
  supabaseEnv?: SupabaseEnvInput;
  configuredOrigin?: string | null;
  runtimeOrigin?: string | null;
}): AuthReadiness {
  const supabaseStatus = getSupabaseConfigStatus(options?.supabaseEnv);
  if (!supabaseStatus.configured) {
    return { ready: false, reason: supabaseStatus.reason };
  }

  const redirectStatus = resolveAuthRedirectConfig(
    options
      ? {
          configuredOrigin: options.configuredOrigin,
          runtimeOrigin: options.runtimeOrigin,
        }
      : undefined
  );
  if (!redirectStatus.ready) {
    return { ready: false, reason: redirectStatus.reason };
  }

  return {
    ready: true,
    redirectOrigin: redirectStatus.origin,
    callbackUrl: redirectStatus.callbackUrl,
    resetPasswordUrl: redirectStatus.resetPasswordUrl,
  };
}

/**
 * Validates internal SPA return paths strictly to eliminate open-redirect risks.
 */
export function isSafeInternalReturnPath(candidate?: string | null): boolean {
  if (typeof candidate !== 'string') return false;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith('/')) return false;
  if (trimmed.startsWith('//') || trimmed.startsWith('/\\')) return false;
  if (/[\r\n\t\\]/.test(trimmed)) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) return false;
  return true;
}
