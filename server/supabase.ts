import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const PUBLISHABLE_KEY_PREFIX = 'sb_publishable_';
const PUBLISHABLE_KEY_RE = /^sb_publishable_[A-Za-z0-9._-]{16,256}$/;
const PREVIEW_PROXY_HOST_RE = /^ais-(dev|pre)-/i;
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '::1', '[::1]']);
const PRIVATE_IPV4_RE =
  /^(?:10\.|127\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/;

export type ServerSupabaseConfigFailureReason =
  | 'missing-both'
  | 'missing-url'
  | 'missing-key'
  | 'invalid-url'
  | 'invalid-publishable-key';

export type ServerSupabaseConfigStatus =
  | { configured: true; url: string }
  | { configured: false; reason: ServerSupabaseConfigFailureReason };

export interface ServerSupabaseEnvInput {
  url?: string | null;
  publishableKey?: string | null;
}

interface ValidatedServerSupabaseConfig {
  url: string;
  publishableKey: string;
}

export const SERVER_SUPABASE_AUTH_OPTIONS = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
} as const;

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
 * Validates that a server-side Supabase project URL is a clean public HTTPS origin.
 */
export function validateServerSupabaseUrl(raw?: string | null): string | null {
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
 * Validates that the server-side key is a public `sb_publishable_` key.
 * Deliberately rejects `sb_secret_`, `service_role`, and legacy JWT secrets in this stage.
 */
export function validateServerSupabasePublishableKey(raw?: string | null): string | null {
  const trimmed = typeof raw === 'string' ? raw.trim() : '';
  if (!trimmed || !trimmed.startsWith(PUBLISHABLE_KEY_PREFIX)) return null;
  if (!PUBLISHABLE_KEY_RE.test(trimmed)) return null;
  return trimmed;
}

function readServerSupabaseEnv(): ServerSupabaseEnvInput {
  return {
    url: process.env.SUPABASE_URL,
    publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY,
  };
}

function resolveValidatedServerConfig(
  input?: ServerSupabaseEnvInput
):
  | { ok: true; config: ValidatedServerSupabaseConfig }
  | { ok: false; reason: ServerSupabaseConfigFailureReason } {
  const source = input ?? readServerSupabaseEnv();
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

  const validUrl = validateServerSupabaseUrl(rawUrl);
  if (!validUrl) {
    return { ok: false, reason: 'invalid-url' };
  }

  const validKey = validateServerSupabasePublishableKey(rawKey);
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
 * Returns safe server Supabase configuration readiness without exposing key values.
 */
export function getServerSupabaseConfigStatus(
  envOverride?: ServerSupabaseEnvInput
): ServerSupabaseConfigStatus {
  const resolved = resolveValidatedServerConfig(envOverride);
  if (!resolved.ok) {
    return { configured: false, reason: resolved.reason };
  }
  return { configured: true, url: resolved.config.url };
}

export function isServerSupabaseConfigured(envOverride?: ServerSupabaseEnvInput): boolean {
  return getServerSupabaseConfigStatus(envOverride).configured;
}

/**
 * Creates a stateless server-side Supabase client with session persistence,
 * token auto-refresh, and URL session detection explicitly disabled.
 */
export function createServerSupabaseClient(
  envOverride?: ServerSupabaseEnvInput
): SupabaseClient | null {
  const resolved = resolveValidatedServerConfig(envOverride);
  if (!resolved.ok) {
    return null;
  }

  return createClient(resolved.config.url, resolved.config.publishableKey, {
    auth: {
      persistSession: SERVER_SUPABASE_AUTH_OPTIONS.persistSession,
      autoRefreshToken: SERVER_SUPABASE_AUTH_OPTIONS.autoRefreshToken,
      detectSessionInUrl: SERVER_SUPABASE_AUTH_OPTIONS.detectSessionInUrl,
    },
  });
}

let cachedServerClient: SupabaseClient | null = null;
let cachedServerUrl: string | null = null;

/**
 * Lazily returns a singleton stateless server Supabase client on demand.
 * Returns `null` safely when configuration is missing or invalid; never logs keys
 * and never triggers automatic network calls on module load or server startup.
 */
export function getServerSupabaseClient(): SupabaseClient | null {
  const resolved = resolveValidatedServerConfig();
  if (!resolved.ok) {
    return null;
  }

  if (cachedServerClient && cachedServerUrl === resolved.config.url) {
    return cachedServerClient;
  }

  cachedServerClient = createClient(resolved.config.url, resolved.config.publishableKey, {
    auth: {
      persistSession: SERVER_SUPABASE_AUTH_OPTIONS.persistSession,
      autoRefreshToken: SERVER_SUPABASE_AUTH_OPTIONS.autoRefreshToken,
      detectSessionInUrl: SERVER_SUPABASE_AUTH_OPTIONS.detectSessionInUrl,
    },
  });
  cachedServerUrl = resolved.config.url;
  return cachedServerClient;
}
