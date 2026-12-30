import type { SupabaseClient } from '@supabase/supabase-js';

export interface UserProfile {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
  locale: string | null;
  createdAt: string | null;
}

export type ProfileFetchResult =
  | { status: 'found'; profile: UserProfile }
  | { status: 'not-found' }
  | { status: 'error' };

function readOptionalString(row: Record<string, unknown>, keys: readonly string[]): string | null {
  for (const key of keys) {
    const val = row[key];
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed.length > 0) return trimmed;
    }
  }
  return null;
}

function sanitizeSafeHttpsAvatarUrl(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function normalizeProfileRow(
  raw: unknown,
  expectedUserId: string
): UserProfile | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const row = raw as Record<string, unknown>;
  const id = typeof row.id === 'string' ? row.id.trim() : '';
  if (!id || id !== expectedUserId) return null;

  return {
    id,
    email: readOptionalString(row, ['email']),
    fullName: readOptionalString(row, ['full_name', 'display_name', 'name']),
    avatarUrl: sanitizeSafeHttpsAvatarUrl(readOptionalString(row, ['avatar_url'])),
    locale: readOptionalString(row, ['preferred_locale', 'locale']),
    createdAt: readOptionalString(row, ['created_at']),
  };
}

/**
 * Reads only the authenticated user's own row from `public.profiles` under RLS.
 * Never performs frontend INSERTs and never fabricates a fallback profile.
 */
export async function fetchOwnProfile(
  client: Pick<SupabaseClient, 'from'>,
  authUserId: string
): Promise<ProfileFetchResult> {
  const trimmedId = authUserId.trim();
  if (!trimmedId) {
    return { status: 'not-found' };
  }

  try {
    const { data, error } = await client
      .from('profiles')
      .select('*')
      .eq('id', trimmedId)
      .maybeSingle();

    if (error) {
      return { status: 'error' };
    }

    if (!data) {
      return { status: 'not-found' };
    }

    const normalized = normalizeProfileRow(data, trimmedId);
    if (!normalized) {
      return { status: 'error' };
    }

    return { status: 'found', profile: normalized };
  } catch {
    return { status: 'error' };
  }
}
