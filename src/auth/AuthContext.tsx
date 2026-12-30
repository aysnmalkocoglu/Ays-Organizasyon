import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabaseClient } from '../lib/supabase';
import { resolveAuthReadiness, type AuthReadiness } from './authConfig';
import { fetchOwnProfile, type UserProfile } from './profile';
import { validateEmailAddress, validatePasswordRules } from './validation';

export type AuthStatus = 'loading' | 'unauthenticated' | 'authenticated' | 'error';

export type AuthContextErrorCode =
  | 'session-verification-failed'
  | 'profile-missing'
  | 'profile-load-failed'
  | 'signout-failed';

export type AuthActionErrorCode =
  | 'config-unavailable'
  | 'invalid-email'
  | 'weak-password'
  | 'invalid-credentials'
  | 'email-not-confirmed'
  | 'rate-limited'
  | 'oauth-failed'
  | 'network-error'
  | 'generic';

export type SignUpActionResult =
  | { ok: true; requiresEmailConfirmation: true }
  | { ok: false; errorCode: AuthActionErrorCode };

export type SignInActionResult =
  | { ok: true }
  | { ok: false; errorCode: AuthActionErrorCode };

export interface AuthContextValue {
  status: AuthStatus;
  readiness: AuthReadiness;
  user: User | null;
  profile: UserProfile | null;
  profileStatus: 'idle' | 'loading' | 'found' | 'not-found' | 'error';
  errorCode: AuthContextErrorCode | null;
  signUpWithEmail: (email: string, password: string) => Promise<SignUpActionResult>;
  signInWithEmail: (email: string, password: string) => Promise<SignInActionResult>;
  signInWithGoogle: () => Promise<SignInActionResult>;
  signOut: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isVerifiedAuthenticatedUser(user: User): boolean {
  const provider =
    typeof user.app_metadata?.provider === 'string' ? user.app_metadata.provider : '';
  if (provider === 'google') {
    return true;
  }
  return Boolean(user.email_confirmed_at || user.confirmed_at);
}

function mapSupabaseSignInError(err: { status?: number; code?: string; message?: string }): AuthActionErrorCode {
  const code = (err.code ?? '').toLowerCase();
  const message = (err.message ?? '').toLowerCase();
  if (err.status === 429 || code.includes('over_request_rate_limit') || message.includes('rate limit')) {
    return 'rate-limited';
  }
  if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
    return 'email-not-confirmed';
  }
  if (
    code === 'invalid_credentials' ||
    message.includes('invalid login credentials') ||
    message.includes('invalid credentials')
  ) {
    return 'invalid-credentials';
  }
  if (message.includes('fetch') || message.includes('network')) {
    return 'network-error';
  }
  return 'generic';
}

function mapSupabaseSignUpError(err: { status?: number; code?: string; message?: string }): AuthActionErrorCode {
  const code = (err.code ?? '').toLowerCase();
  const message = (err.message ?? '').toLowerCase();
  if (err.status === 429 || code.includes('rate_limit') || message.includes('rate limit')) {
    return 'rate-limited';
  }
  if (code.includes('weak_password') || message.includes('password')) {
    return 'weak-password';
  }
  if (message.includes('fetch') || message.includes('network')) {
    return 'network-error';
  }
  // Avoid revealing whether an email already exists; treat ambiguous signup errors generically.
  return 'generic';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const readiness = useMemo<AuthReadiness>(() => resolveAuthReadiness(), []);

  const [status, setStatus] = useState<AuthStatus>(() =>
    readiness.ready ? 'loading' : 'unauthenticated'
  );
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileStatus, setProfileStatus] = useState<
    'idle' | 'loading' | 'found' | 'not-found' | 'error'
  >('idle');
  const [errorCode, setErrorCode] = useState<AuthContextErrorCode | null>(null);
  const [syncRevision, setSyncRevision] = useState(0);

  const requestIdRef = useRef(0);
  const lastVerifiedUserIdRef = useRef<string | null>(null);

  const clearInMemoryAuthState = useCallback(() => {
    lastVerifiedUserIdRef.current = null;
    setUser(null);
    setProfile(null);
    setProfileStatus('idle');
    setErrorCode(null);
  }, []);

  const verifyCurrentSessionAndProfile = useCallback(async () => {
    if (!readiness.ready) {
      clearInMemoryAuthState();
      setStatus('unauthenticated');
      return;
    }

    const client = getSupabaseClient();
    if (!client) {
      clearInMemoryAuthState();
      setStatus('unauthenticated');
      return;
    }

    const requestId = ++requestIdRef.current;

    try {
      const { data: sessionData, error: sessionError } = await client.auth.getSession();
      if (requestId !== requestIdRef.current) return;

      if (sessionError) {
        clearInMemoryAuthState();
        setErrorCode('session-verification-failed');
        setStatus('error');
        return;
      }

      if (!sessionData.session) {
        clearInMemoryAuthState();
        setStatus('unauthenticated');
        return;
      }

      // Always verify session validity against Supabase Auth via getUser().
      const { data: userData, error: userError } = await client.auth.getUser();
      if (requestId !== requestIdRef.current) return;

      if (userError || !userData?.user) {
        clearInMemoryAuthState();
        setErrorCode('session-verification-failed');
        setStatus('error');
        return;
      }

      const verifiedUser = userData.user;
      if (!isVerifiedAuthenticatedUser(verifiedUser)) {
        clearInMemoryAuthState();
        setStatus('unauthenticated');
        return;
      }

      // Clear previous user's profile immediately if the account changed.
      if (lastVerifiedUserIdRef.current && lastVerifiedUserIdRef.current !== verifiedUser.id) {
        setProfile(null);
      }
      lastVerifiedUserIdRef.current = verifiedUser.id;
      setUser(verifiedUser);
      setProfileStatus('loading');

      const profileResult = await fetchOwnProfile(client, verifiedUser.id);
      if (requestId !== requestIdRef.current) return;

      if (profileResult.status === 'found') {
        setProfile(profileResult.profile);
        setProfileStatus('found');
        setErrorCode(null);
        setStatus('authenticated');
        return;
      }

      if (profileResult.status === 'not-found') {
        setProfile(null);
        setProfileStatus('not-found');
        setErrorCode('profile-missing');
        setStatus('error');
        return;
      }

      setProfile(null);
      setProfileStatus('error');
      setErrorCode('profile-load-failed');
      setStatus('error');
    } catch {
      if (requestId !== requestIdRef.current) return;
      clearInMemoryAuthState();
      setErrorCode('session-verification-failed');
      setStatus('error');
    }
  }, [clearInMemoryAuthState, readiness.ready]);

  // Subscribe to SDK auth events without executing any blocking async Supabase queries inside the callback.
  useEffect(() => {
    if (!readiness.ready) {
      clearInMemoryAuthState();
      setStatus('unauthenticated');
      return;
    }

    const client = getSupabaseClient();
    if (!client) {
      clearInMemoryAuthState();
      setStatus('unauthenticated');
      return;
    }

    const { data: subscriptionData } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        requestIdRef.current += 1;
        clearInMemoryAuthState();
        setStatus('unauthenticated');
        return;
      }

      // Wipe previous user's in-memory state synchronously on account change.
      if (
        lastVerifiedUserIdRef.current &&
        session.user?.id &&
        lastVerifiedUserIdRef.current !== session.user.id
      ) {
        setProfile(null);
        setUser(null);
        setErrorCode(null);
      }

      setSyncRevision((rev) => rev + 1);
    });

    return () => {
      subscriptionData.subscription.unsubscribe();
    };
  }, [clearInMemoryAuthState, readiness.ready]);

  // Trigger verified session + RLS profile fetch outside onAuthStateChange.
  useEffect(() => {
    void verifyCurrentSessionAndProfile();
  }, [syncRevision, verifyCurrentSessionAndProfile]);

  const signUpWithEmail = useCallback(
    async (email: string, password: string): Promise<SignUpActionResult> => {
      if (!readiness.ready) {
        return { ok: false, errorCode: 'config-unavailable' };
      }

      const trimmedEmail = email.trim();
      if (!validateEmailAddress(trimmedEmail)) {
        return { ok: false, errorCode: 'invalid-email' };
      }
      if (!validatePasswordRules(password).valid) {
        return { ok: false, errorCode: 'weak-password' };
      }

      const client = getSupabaseClient();
      if (!client) {
        return { ok: false, errorCode: 'config-unavailable' };
      }

      try {
        const { error } = await client.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            emailRedirectTo: readiness.callbackUrl,
          },
        });

        if (error) {
          // Do not disclose whether the email is already registered.
          const msg = (error.message ?? '').toLowerCase();
          if (msg.includes('already registered') || msg.includes('already exists')) {
            return { ok: true, requiresEmailConfirmation: true };
          }
          return { ok: false, errorCode: mapSupabaseSignUpError(error) };
        }

        // Email confirmation is required; never treat signup alone as authenticated.
        return { ok: true, requiresEmailConfirmation: true };
      } catch {
        return { ok: false, errorCode: 'network-error' };
      }
    },
    [readiness]
  );

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<SignInActionResult> => {
      if (!readiness.ready) {
        return { ok: false, errorCode: 'config-unavailable' };
      }

      const trimmedEmail = email.trim();
      if (!validateEmailAddress(trimmedEmail)) {
        return { ok: false, errorCode: 'invalid-email' };
      }
      if (!password) {
        return { ok: false, errorCode: 'invalid-credentials' };
      }

      const client = getSupabaseClient();
      if (!client) {
        return { ok: false, errorCode: 'config-unavailable' };
      }

      try {
        const { data, error } = await client.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (error) {
          return { ok: false, errorCode: mapSupabaseSignInError(error) };
        }

        if (!data.user || !isVerifiedAuthenticatedUser(data.user)) {
          return { ok: false, errorCode: 'email-not-confirmed' };
        }

        await verifyCurrentSessionAndProfile();
        return { ok: true };
      } catch {
        return { ok: false, errorCode: 'network-error' };
      }
    },
    [readiness, verifyCurrentSessionAndProfile]
  );

  const signInWithGoogle = useCallback(async (): Promise<SignInActionResult> => {
    if (!readiness.ready) {
      return { ok: false, errorCode: 'config-unavailable' };
    }

    const client = getSupabaseClient();
    if (!client) {
      return { ok: false, errorCode: 'config-unavailable' };
    }

    try {
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: readiness.callbackUrl,
        },
      });

      if (error) {
        return { ok: false, errorCode: 'oauth-failed' };
      }

      return { ok: true };
    } catch {
      return { ok: false, errorCode: 'network-error' };
    }
  }, [readiness]);

  const signOut = useCallback(async () => {
    // Invalidate any in-flight verification and wipe previous user's memory state immediately.
    requestIdRef.current += 1;
    clearInMemoryAuthState();

    const client = getSupabaseClient();
    if (!client) {
      setStatus('unauthenticated');
      return;
    }

    try {
      const { error } = await client.auth.signOut();
      if (error) {
        setErrorCode('signout-failed');
        setStatus('error');
        return;
      }
      setStatus('unauthenticated');
    } catch {
      setErrorCode('signout-failed');
      setStatus('error');
    }
  }, [clearInMemoryAuthState]);

  const refreshAuth = useCallback(async () => {
    setStatus(readiness.ready ? 'loading' : 'unauthenticated');
    await verifyCurrentSessionAndProfile();
  }, [readiness.ready, verifyCurrentSessionAndProfile]);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      readiness,
      user,
      profile,
      profileStatus,
      errorCode,
      signUpWithEmail,
      signInWithEmail,
      signInWithGoogle,
      signOut,
      refreshAuth,
    }),
    [
      status,
      readiness,
      user,
      profile,
      profileStatus,
      errorCode,
      signUpWithEmail,
      signInWithEmail,
      signInWithGoogle,
      signOut,
      refreshAuth,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
