import type { SupabaseClient, User } from '@supabase/supabase-js';

export type AuthCallbackErrorCode =
  | 'cancelled'
  | 'expired'
  | 'missing-code'
  | 'config-unavailable'
  | 'verification-failed'
  | 'exchange-failed';

export interface ParsedAuthCallbackParams {
  code: string | null;
  error: string | null;
  errorCode: string | null;
  errorDescription: string | null;
}

export type PkceExchangeOutcome =
  | { ok: true; user: User }
  | { ok: false; errorCode: AuthCallbackErrorCode };

const inFlightOrDoneExchanges = new Map<string, Promise<PkceExchangeOutcome>>();

export function parseAuthCallbackParams(
  search: string = typeof window !== 'undefined' ? window.location.search : '',
  hash: string = typeof window !== 'undefined' ? window.location.hash : ''
): ParsedAuthCallbackParams {
  const queryParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const hashRaw = hash.startsWith('#') ? hash.slice(1) : hash;
  const hashParams = hashRaw.includes('=') ? new URLSearchParams(hashRaw) : new URLSearchParams();

  const pick = (key: string): string | null => {
    const val = queryParams.get(key) ?? hashParams.get(key);
    const trimmed = val?.trim() ?? '';
    return trimmed.length > 0 ? trimmed : null;
  };

  return {
    code: pick('code'),
    error: pick('error'),
    errorCode: pick('error_code'),
    errorDescription: pick('error_description'),
  };
}

export function classifyCallbackParamsError(
  params: ParsedAuthCallbackParams
): AuthCallbackErrorCode | null {
  const combined = `${params.error ?? ''} ${params.errorCode ?? ''} ${params.errorDescription ?? ''}`
    .trim()
    .toLowerCase();

  if (params.error || params.errorCode) {
    if (
      combined.includes('access_denied') ||
      combined.includes('cancel') ||
      combined.includes('user_denied')
    ) {
      return 'cancelled';
    }
    if (
      combined.includes('expired') ||
      combined.includes('otp_expired') ||
      combined.includes('invalid_grant')
    ) {
      return 'expired';
    }
    return 'exchange-failed';
  }

  if (!params.code) {
    return 'missing-code';
  }

  return null;
}

export function classifyExchangeErrorMessage(message?: string | null): AuthCallbackErrorCode {
  const normalized = (message ?? '').toLowerCase();
  if (
    normalized.includes('expired') ||
    normalized.includes('already used') ||
    normalized.includes('invalid grant') ||
    normalized.includes('code verifier')
  ) {
    return 'expired';
  }
  return 'exchange-failed';
}

/**
 * Strips auth `code` and error query/hash parameters from the browser address bar
 * without reloading the page.
 */
export function scrubAuthCallbackUrl(): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  if (window.location.search || window.location.hash) {
    window.history.replaceState({}, document.title, window.location.pathname);
  }
}

/**
 * Deduplicated single-use PKCE code exchange safe under React StrictMode and re-renders.
 * Exchanges the code once via `exchangeCodeForSession()` and verifies the session via `getUser()`.
 * Never logs auth codes, tokens, or secrets.
 */
export function exchangePkceCodeOnce(
  client: Pick<SupabaseClient, 'auth'>,
  code: string
): Promise<PkceExchangeOutcome> {
  const trimmedCode = code.trim();
  if (!trimmedCode) {
    return Promise.resolve({ ok: false, errorCode: 'missing-code' });
  }

  const existing = inFlightOrDoneExchanges.get(trimmedCode);
  if (existing) {
    return existing;
  }

  const promise: Promise<PkceExchangeOutcome> = (async () => {
    try {
      const { error: exchangeError } = await client.auth.exchangeCodeForSession(trimmedCode);
      if (exchangeError) {
        return {
          ok: false,
          errorCode: classifyExchangeErrorMessage(exchangeError.message),
        };
      }

      const { data: userData, error: userError } = await client.auth.getUser();
      if (userError || !userData?.user) {
        return { ok: false, errorCode: 'verification-failed' };
      }

      return { ok: true, user: userData.user };
    } catch {
      return { ok: false, errorCode: 'exchange-failed' };
    }
  })();

  inFlightOrDoneExchanges.set(trimmedCode, promise);
  return promise;
}

export function resetPkceExchangeCacheForTests(): void {
  inFlightOrDoneExchanges.clear();
}
