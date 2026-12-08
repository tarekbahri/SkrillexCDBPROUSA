import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  classifySignUpOutcome,
  isValidSupabaseUrl,
  resolveSupabaseConfig,
  type ResolvedSupabaseConfig,
  type SignUpOutcome,
} from './supabaseConfig';

declare const process: {
  env: {
    NEXT_PUBLIC_SUPABASE_URL?: string;
    NEXT_PUBLIC_SUPABASE_ANON_KEY?: string;
  };
};

export type AuthProviderMode = 'supabase' | 'local' | 'unconfigured';

export interface AuthUser {
  id: string;
  email?: string;
  created_at?: string;
}

export interface AuthSession {
  access_token: string;
  token_type: string;
  expires_at?: number;
  user: AuthUser;
}

// Auto-read build-time Supabase keys from Vite or Next-style public environment variables
// with Vite compile-time replacement via vite.config.ts.
const envSupabaseUrl =
  import.meta.env.VITE_SUPABASE_URL ||
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  'https://supabase.co';
const envSupabaseAnonKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  '';

export const supabaseConfig: ResolvedSupabaseConfig = resolveSupabaseConfig({
  viteUrl: import.meta.env.VITE_SUPABASE_URL,
  nextUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  viteKey: import.meta.env.VITE_SUPABASE_ANON_KEY,
  nextKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
});

function createConfiguredSupabaseClient(url: string, anonKey: string): SupabaseClient {
  return createClient(url, anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

let activeSupabaseClient: SupabaseClient | null = supabaseConfig.isConfigured
  ? createConfiguredSupabaseClient(
      envSupabaseUrl.trim() || supabaseConfig.url,
      envSupabaseAnonKey.trim()
    )
  : null;

let activeProviderMode: AuthProviderMode = activeSupabaseClient ? 'supabase' : 'unconfigured';
let runtimeInitPromise: Promise<AuthProviderMode> | null = null;

// Held strictly in JS memory (never written to localStorage/sessionStorage)
let inMemoryLocalToken: string | null = null;
let runtimeSuperAdminEmail: string | null = null;

export function getActiveSupabaseClient(): SupabaseClient | null {
  return activeSupabaseClient;
}

export function getAuthProviderMode(): AuthProviderMode {
  return activeProviderMode;
}

export function getInMemoryLocalToken(): string | null {
  return inMemoryLocalToken;
}

export function getRuntimeSuperAdminEmail(): string | null {
  return runtimeSuperAdminEmail;
}

/**
 * Resolves the active authentication provider once per page load:
 * 1. Build-time Supabase env vars (VITE_* / NEXT_PUBLIC_*) -> direct Supabase SDK.
 * 2. Runtime server config (/api/auth/config):
 *    - If public Supabase keys are set in server process.env -> Supabase SDK.
 *    - Otherwise -> built-in server-side /api/auth/* (scrypt + signed Bearer token in memory).
 * 3. Static deploy with no Supabase keys and no /api backend -> 'unconfigured'.
 */
export async function initializeAuthRuntime(): Promise<AuthProviderMode> {
  if (activeSupabaseClient) {
    activeProviderMode = 'supabase';
    return 'supabase';
  }
  if (runtimeInitPromise) return runtimeInitPromise;

  runtimeInitPromise = (async (): Promise<AuthProviderMode> => {
    try {
      const response = await fetch('/api/auth/config', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!response.ok) {
        activeProviderMode = 'unconfigured';
        return 'unconfigured';
      }
      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        activeProviderMode = 'unconfigured';
        return 'unconfigured';
      }
      const payload = (await response.json()) as {
        mode?: unknown;
        url?: unknown;
        anonKey?: unknown;
        superAdminEmail?: unknown;
      };
      if (typeof payload.superAdminEmail === 'string' && payload.superAdminEmail.trim()) {
        runtimeSuperAdminEmail = payload.superAdminEmail.trim().toLowerCase();
      }
      if (
        payload.mode === 'supabase' &&
        typeof payload.url === 'string' &&
        typeof payload.anonKey === 'string' &&
        payload.anonKey.trim().length > 0 &&
        isValidSupabaseUrl(payload.url)
      ) {
        activeSupabaseClient = createConfiguredSupabaseClient(
          payload.url.trim(),
          payload.anonKey.trim()
        );
        activeProviderMode = 'supabase';
        return 'supabase';
      }
      if (payload.mode === 'local') {
        activeProviderMode = 'local';
        return 'local';
      }
      activeProviderMode = 'unconfigured';
      return 'unconfigured';
    } catch {
      activeProviderMode = 'unconfigured';
      return 'unconfigured';
    }
  })();

  return runtimeInitPromise;
}

export interface SignUpResult {
  ok: boolean;
  outcome?: SignUpOutcome;
  session: AuthSession | null;
  user: AuthUser | null;
  errorCode?: string;
}

export interface SignInResult {
  ok: boolean;
  session: AuthSession | null;
  user: AuthUser | null;
  errorCode?: string;
}

export interface SignOutResult {
  ok: boolean;
  errorCode?: string;
}

async function callLocalAuthEndpoint(
  endpoint: '/api/auth/signup' | '/api/auth/login',
  email: string,
  password: string
): Promise<{ ok: boolean; session: AuthSession | null; errorCode?: string }> {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      cache: 'no-store',
      body: JSON.stringify({ email, password }),
    });
    const data = (await response.json().catch(() => ({}))) as {
      ok?: boolean;
      session?: AuthSession;
      error?: string;
    };
    if (!response.ok || !data.ok || !data.session?.access_token || !data.session.user?.id) {
      return {
        ok: false,
        session: null,
        errorCode: data.error || (response.status === 429 ? 'rate limit' : 'generic'),
      };
    }
    inMemoryLocalToken = data.session.access_token;
    return {
      ok: true,
      session: data.session,
    };
  } catch (err) {
    return {
      ok: false,
      session: null,
      errorCode: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function signUpWithEmail(
  email: string,
  password: string
): Promise<SignUpResult> {
  const mode = activeProviderMode === 'unconfigured' ? await initializeAuthRuntime() : activeProviderMode;
  const cleanEmail = email.trim().toLowerCase();

  if (mode === 'local') {
    const res = await callLocalAuthEndpoint('/api/auth/signup', cleanEmail, password);
    if (!res.ok || !res.session) {
      return { ok: false, session: null, user: null, errorCode: res.errorCode };
    }
    return {
      ok: true,
      outcome: 'authenticated',
      session: res.session,
      user: res.session.user,
    };
  }

  const client = activeSupabaseClient;
  if (!client) {
    return { ok: false, session: null, user: null, errorCode: 'supabase_not_configured' };
  }

  try {
    const emailRedirectTo =
      typeof window !== 'undefined' && window.location?.origin
        ? `${window.location.origin}/`
        : undefined;
    const { data, error } = await client.auth.signUp({
      email: cleanEmail,
      password,
      options: emailRedirectTo ? { emailRedirectTo } : undefined,
    });
    if (error) {
      return { ok: false, session: null, user: null, errorCode: error.message };
    }
    const outcome = classifySignUpOutcome({
      hasSession: Boolean(data.session),
      userIdentities: data.user?.identities,
    });
    if (outcome === 'already_exists') {
      return {
        ok: false,
        outcome,
        session: null,
        user: null,
        errorCode: 'User already registered',
      };
    }
    return {
      ok: true,
      outcome,
      session: data.session ?? null,
      user: data.user ?? null,
    };
  } catch (err) {
    return {
      ok: false,
      session: null,
      user: null,
      errorCode: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<SignInResult> {
  const mode = activeProviderMode === 'unconfigured' ? await initializeAuthRuntime() : activeProviderMode;
  const cleanEmail = email.trim().toLowerCase();

  if (mode === 'local') {
    const res = await callLocalAuthEndpoint('/api/auth/login', cleanEmail, password);
    if (!res.ok || !res.session) {
      return { ok: false, session: null, user: null, errorCode: res.errorCode };
    }
    return {
      ok: true,
      session: res.session,
      user: res.session.user,
    };
  }

  const client = activeSupabaseClient;
  if (!client) {
    return { ok: false, session: null, user: null, errorCode: 'supabase_not_configured' };
  }

  try {
    const { data, error } = await client.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) {
      return { ok: false, session: null, user: null, errorCode: error.message };
    }
    return {
      ok: Boolean(data.session),
      session: data.session ?? null,
      user: data.user ?? null,
      errorCode: data.session ? undefined : 'generic',
    };
  } catch (err) {
    return {
      ok: false,
      session: null,
      user: null,
      errorCode: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function signOutSession(): Promise<SignOutResult> {
  if (activeProviderMode === 'local') {
    const token = inMemoryLocalToken;
    inMemoryLocalToken = null;
    if (!token) return { ok: true };
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        cache: 'no-store',
      });
    } catch {
      // Clear local session regardless of transient disconnect
    }
    return { ok: true };
  }

  const client = activeSupabaseClient;
  if (!client) {
    return { ok: true };
  }
  try {
    const { error } = await client.auth.signOut();
    if (error) {
      return { ok: false, errorCode: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorCode: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export interface PasswordActionResult {
  ok: boolean;
  errorCode?: string;
}

export async function requestPasswordReset(email: string): Promise<PasswordActionResult> {
  const mode =
    activeProviderMode === 'unconfigured' ? await initializeAuthRuntime() : activeProviderMode;
  const cleanEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
    return { ok: false, errorCode: 'invalid email' };
  }

  if (mode === 'local') {
    return { ok: false, errorCode: 'local_reset_unavailable' };
  }

  const client = activeSupabaseClient;
  if (!client) {
    return { ok: false, errorCode: 'supabase_not_configured' };
  }

  try {
    const redirectTo =
      typeof window !== 'undefined' && window.location?.origin
        ? `${window.location.origin}/`
        : undefined;
    const { error } = await client.auth.resetPasswordForEmail(
      cleanEmail,
      redirectTo ? { redirectTo } : undefined
    );
    if (error) {
      return { ok: false, errorCode: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorCode: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function updateAccountPassword(newPassword: string): Promise<PasswordActionResult> {
  if (!newPassword || newPassword.length < 6) {
    return { ok: false, errorCode: 'weak_password' };
  }
  const client = activeSupabaseClient;
  if (activeProviderMode !== 'supabase' || !client) {
    return { ok: false, errorCode: 'local_reset_unavailable' };
  }
  try {
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) {
      return { ok: false, errorCode: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorCode: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function verifyCurrentUserPassword(
  email: string,
  password: string
): Promise<PasswordActionResult> {
  if (!password) {
    return { ok: false, errorCode: 'invalid_credentials' };
  }
  const mode =
    activeProviderMode === 'unconfigured' ? await initializeAuthRuntime() : activeProviderMode;

  if (mode === 'local') {
    const token = inMemoryLocalToken;
    if (!token) return { ok: false, errorCode: 'generic' };
    try {
      const response = await fetch('/api/auth/verify-password', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        cache: 'no-store',
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        return {
          ok: false,
          errorCode: response.status === 429 ? 'rate limit' : 'invalid_credentials',
        };
      }
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        errorCode: err instanceof Error ? err.message : 'network_error',
      };
    }
  }

  const client = activeSupabaseClient;
  if (!client || !email.trim()) {
    return { ok: false, errorCode: 'supabase_not_configured' };
  }
  try {
    const { error } = await client.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) {
      return { ok: false, errorCode: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorCode: err instanceof Error ? err.message : 'network_error',
    };
  }
}
