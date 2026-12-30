import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const PUBLISHABLE_KEY_PREFIX = 'sb_publishable_';
const PUBLISHABLE_KEY_RE = /^sb_publishable_[A-Za-z0-9._-]{16,256}$/;
const PREVIEW_PROXY_HOST_RE = /^ais-(dev|pre)-/i;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]']);
const PRIVATE_IPV4_RE =
  /^(?:10\.|127\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/;

export type SupabaseConfigFailureReason =
  | 'missing-both'
  | 'missing-url'
  | 'missing-key'
  | 'invalid-url'
  | 'invalid-publishable-key';

export type SupabaseConfigStatus =
  | { configured: true; url: string }
  | { configured: false; reason: SupabaseConfigFailureReason };

export interface SupabaseEnvInput {
  url?: string | null;
  publishableKey?: string | null;
}

interface ValidatedSupabaseConfig {
  url: string;
  publishableKey: string;
}

function isDisallowedSupabaseHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return (
    !normalized ||
    LOCAL_HOSTS.has(normalized) ||
    normalized.endsWith('.local') ||
    PRIVATE_IPV4_RE.test(normalized) ||
    PREVIEW_PROXY_HOST_RE.test(normalized) ||
    !normalized.includes('.')
  );
}

/**
 * Validates that a Supabase project URL is a clean public HTTPS origin.
 * Rejects HTTP, credentialed URLs, query/hash fragments, localhost, private IPs,
 * and AI Studio preview proxy hosts.
 */
export function validateSupabaseProjectUrl(raw?: string | null): string | null {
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
  if (isDisallowedSupabaseHost(parsed.hostname)) return null;

  return parsed.origin;
}

/**
 * Validates that a Supabase client key uses the modern `sb_publishable_` format.
 * Explicitly rejects `sb_secret_`, legacy JWTs, and placeholder strings.
 */
export function validateSupabasePublishableKey(raw?: string | null): string | null {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed || !trimmed.startsWith(PUBLISHABLE_KEY_PREFIX)) return null;
  if (!PUBLISHABLE_KEY_RE.test(trimmed)) return null;
  return trimmed;
}

function readFrontendSupabaseEnv(): SupabaseEnvInput {
  try {
    const rawUrl = import.meta.env.VITE_SUPABASE_URL;
    const rawKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    return {
      url: typeof rawUrl === 'string' ? rawUrl : undefined,
      publishableKey: typeof rawKey === 'string' ? rawKey : undefined,
    };
  } catch {
    return {};
  }
}

function resolveValidatedConfig(
  input?: SupabaseEnvInput
): { ok: true; config: ValidatedSupabaseConfig } | { ok: false; reason: SupabaseConfigFailureReason } {
  const source = input ?? readFrontendSupabaseEnv();
  const rawUrl = typeof source.url === 'string' ? source.url.trim() : '';
  const rawKey = typeof source.publishableKey === 'string' ? source.publishableKey.trim() : '';

  if (!rawUrl && !rawKey) {
    return { ok: false, reason: 'missing-both' };
  }
  if (!rawUrl) {
    return { ok: false, reason: 'missing-url' };
  }
  if (!rawKey) {
    return { ok: false, reason: 'missing-key' };
  }

  const validUrl = validateSupabaseProjectUrl(rawUrl);
  if (!validUrl) {
    return { ok: false, reason: 'invalid-url' };
  }

  const validKey = validateSupabasePublishableKey(rawKey);
  if (!validKey) {
    return { ok: false, reason: 'invalid-publishable-key' };
  }

  return {
    ok: true,
    config: {
      url: validUrl,
      publishableKey: validKey,
    },
  };
}

/**
 * Returns safe configuration readiness without exposing any API key material.
 */
export function getSupabaseConfigStatus(envOverride?: SupabaseEnvInput): SupabaseConfigStatus {
  const resolved = resolveValidatedConfig(envOverride);
  if (!resolved.ok) {
    return { configured: false, reason: resolved.reason };
  }
  return { configured: true, url: resolved.config.url };
}

export function isSupabaseConfigured(envOverride?: SupabaseEnvInput): boolean {
  return getSupabaseConfigStatus(envOverride).configured;
}

export const BROWSER_SUPABASE_AUTH_OPTIONS = {
  flowType: 'pkce' as const,
  persistSession: true,
  autoRefreshToken: true,
  detectSessionInUrl: false,
} as const;

/**
 * Creates a fresh browser Supabase client only when the supplied configuration
 * passes strict HTTPS URL and `sb_publishable_` key validation.
 */
export function createSupabaseBrowserClient(
  envOverride?: SupabaseEnvInput
): SupabaseClient | null {
  const resolved = resolveValidatedConfig(envOverride);
  if (!resolved.ok) {
    return null;
  }

  return createClient(resolved.config.url, resolved.config.publishableKey, {
    auth: {
      flowType: BROWSER_SUPABASE_AUTH_OPTIONS.flowType,
      persistSession: BROWSER_SUPABASE_AUTH_OPTIONS.persistSession,
      autoRefreshToken: BROWSER_SUPABASE_AUTH_OPTIONS.autoRefreshToken,
      detectSessionInUrl: BROWSER_SUPABASE_AUTH_OPTIONS.detectSessionInUrl,
    },
  });
}

let cachedBrowserClient: SupabaseClient | null = null;
let cachedBrowserUrl: string | null = null;

/**
 * Lazily returns a singleton browser Supabase client on demand.
 * Returns `null` safely when configuration is missing or invalid; never blocks
 * app startup and never executes automatic queries or connection checks.
 */
export function getSupabaseClient(): SupabaseClient | null {
  const resolved = resolveValidatedConfig();
  if (!resolved.ok) {
    return null;
  }

  if (cachedBrowserClient && cachedBrowserUrl === resolved.config.url) {
    return cachedBrowserClient;
  }

  cachedBrowserClient = createClient(resolved.config.url, resolved.config.publishableKey, {
    auth: {
      flowType: BROWSER_SUPABASE_AUTH_OPTIONS.flowType,
      persistSession: BROWSER_SUPABASE_AUTH_OPTIONS.persistSession,
      autoRefreshToken: BROWSER_SUPABASE_AUTH_OPTIONS.autoRefreshToken,
      detectSessionInUrl: BROWSER_SUPABASE_AUTH_OPTIONS.detectSessionInUrl,
    },
  });
  cachedBrowserUrl = resolved.config.url;
  return cachedBrowserClient;
}
