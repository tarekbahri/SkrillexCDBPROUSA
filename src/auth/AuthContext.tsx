import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_SUPER_ADMIN_EMAIL,
  isSuperAdminEmail,
  type AppSettingsRecord,
} from '../lib/adminConfig';
import {
  checkAndEnsureUserProfile,
  fetchAppSettings,
  getEffectiveSuperAdminEmail,
} from '../lib/adminService';
import {
  getActiveSupabaseClient,
  getAuthProviderMode,
  initializeAuthRuntime,
  requestPasswordReset as requestPasswordResetClient,
  signInWithEmail,
  signOutSession,
  signUpWithEmail,
  updateAccountPassword,
  verifyCurrentUserPassword,
  type AuthProviderMode,
  type AuthSession,
  type AuthUser,
  type PasswordActionResult,
  type SignInResult,
  type SignOutResult,
  type SignUpResult,
} from '../lib/supabaseClient';

interface AuthContextValue {
  session: AuthSession | null;
  user: AuthUser | null;
  loading: boolean;
  isConfigured: boolean;
  authProvider: AuthProviderMode;
  isSigningOut: boolean;
  isAdmin: boolean;
  superAdminEmail: string;
  isBanned: boolean;
  passwordRecoveryMode: boolean;
  appSettings: AppSettingsRecord;
  refreshAppSettings: () => Promise<AppSettingsRecord>;
  setAppSettingsDirect: (next: AppSettingsRecord) => void;
  signUp: (email: string, password: string) => Promise<SignUpResult>;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signOut: () => Promise<SignOutResult>;
  requestPasswordReset: (email: string) => Promise<PasswordActionResult>;
  completePasswordRecovery: (newPassword: string) => Promise<PasswordActionResult>;
  dismissPasswordRecovery: () => void;
  verifyCurrentPassword: (password: string) => Promise<PasswordActionResult>;
}

const AuthContext = createContext<AuthContextValue>({
  session: null,
  user: null,
  loading: true,
  isConfigured: false,
  authProvider: 'unconfigured',
  isSigningOut: false,
  isAdmin: false,
  superAdminEmail: DEFAULT_SUPER_ADMIN_EMAIL,
  isBanned: false,
  passwordRecoveryMode: false,
  appSettings: DEFAULT_APP_SETTINGS,
  refreshAppSettings: async () => DEFAULT_APP_SETTINGS,
  setAppSettingsDirect: () => undefined,
  signUp: async () => ({
    ok: false,
    session: null,
    user: null,
    errorCode: 'supabase_not_configured',
  }),
  signIn: async () => ({
    ok: false,
    session: null,
    user: null,
    errorCode: 'supabase_not_configured',
  }),
  signOut: async () => ({ ok: true }),
  requestPasswordReset: async () => ({ ok: false, errorCode: 'supabase_not_configured' }),
  completePasswordRecovery: async () => ({ ok: false, errorCode: 'supabase_not_configured' }),
  dismissPasswordRecovery: () => undefined,
  verifyCurrentPassword: async () => ({ ok: false, errorCode: 'supabase_not_configured' }),
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [authProvider, setAuthProvider] = useState<AuthProviderMode>(() => getAuthProviderMode());
  const [superAdminEmail, setSuperAdminEmail] = useState<string>(() =>
    getEffectiveSuperAdminEmail()
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [isSigningOut, setIsSigningOut] = useState<boolean>(false);
  const [isBanned, setIsBanned] = useState<boolean>(false);
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState<boolean>(false);
  const [appSettings, setAppSettings] = useState<AppSettingsRecord>(DEFAULT_APP_SETTINGS);

  const refreshAppSettings = useCallback(async (): Promise<AppSettingsRecord> => {
    const res = await fetchAppSettings();
    const next = res.data ?? DEFAULT_APP_SETTINGS;
    setAppSettings(next);
    return next;
  }, []);

  const syncProfileForSession = useCallback(async (activeSession: AuthSession | null) => {
    if (!activeSession?.user?.id) {
      setIsBanned(false);
      return { isBanned: false };
    }
    const profileRes = await checkAndEnsureUserProfile({
      userId: activeSession.user.id,
      email: activeSession.user.email,
    });
    const banned = Boolean(profileRes.data?.isBanned);
    setIsBanned(banned);
    return { isBanned: banned };
  }, []);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | null = null;

    void initializeAuthRuntime().then(async (mode) => {
      if (!active) return;
      setAuthProvider(mode);
      setSuperAdminEmail(getEffectiveSuperAdminEmail());

      const settingsPromise = fetchAppSettings();

      const client = getActiveSupabaseClient();
      if (mode !== 'supabase' || !client) {
        const settingsRes = await settingsPromise;
        if (!active) return;
        if (settingsRes.data) setAppSettings(settingsRes.data);
        setLoading(false);
        return;
      }

      try {
        const [sessionRes, settingsRes] = await Promise.all([
          client.auth.getSession(),
          settingsPromise,
        ]);
        if (!active) return;
        if (settingsRes.data) setAppSettings(settingsRes.data);
        const initialSession = sessionRes.data.session ?? null;
        setSession(initialSession);
        if (initialSession) {
          await syncProfileForSession(initialSession);
        } else {
          setIsBanned(false);
        }
      } catch {
        if (!active) return;
        setSession(null);
        setIsBanned(false);
      } finally {
        if (active) setLoading(false);
      }

      const {
        data: { subscription },
      } = client.auth.onAuthStateChange((event, nextSession) => {
        if (!active) return;
        if (event === 'PASSWORD_RECOVERY') {
          setPasswordRecoveryMode(true);
        } else if (event === 'SIGNED_OUT') {
          setPasswordRecoveryMode(false);
        }
        setSession(nextSession ?? null);
        if (nextSession) {
          void syncProfileForSession(nextSession);
        } else {
          setIsBanned(false);
        }
        setLoading(false);
      });
      unsubscribe = () => subscription.unsubscribe();
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [syncProfileForSession]);

  // Periodically sync global app settings (announcements / maintenance) and own ban state
  useEffect(() => {
    if (loading || authProvider === 'unconfigured') return undefined;

    const poll = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      void refreshAppSettings();
      if (session?.user?.id) {
        void syncProfileForSession(session);
      }
    };

    const intervalId = window.setInterval(poll, 30_000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') poll();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [loading, authProvider, session, refreshAppSettings, syncProfileForSession]);

  const signUp = useCallback(
    async (email: string, password: string): Promise<SignUpResult> => {
      const result = await signUpWithEmail(email, password);
      setAuthProvider(getAuthProviderMode());
      setSuperAdminEmail(getEffectiveSuperAdminEmail());
      if (result.ok && result.session) {
        setSession(result.session);
        setIsBanned(false);
        void checkAndEnsureUserProfile({
          userId: result.session.user.id,
          email: result.session.user.email,
        });
        void refreshAppSettings();
      }
      return result;
    },
    [refreshAppSettings]
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<SignInResult> => {
      const result = await signInWithEmail(email, password);
      setAuthProvider(getAuthProviderMode());
      const effectiveAdmin = getEffectiveSuperAdminEmail();
      setSuperAdminEmail(effectiveAdmin);

      if (!result.ok || !result.session) {
        return result;
      }

      // Immediately verify profiles.is_banned on login before allowing access
      const profileCheck = await checkAndEnsureUserProfile({
        userId: result.session.user.id,
        email: result.session.user.email,
      });
      const isAdminAccount = isSuperAdminEmail(result.session.user.email, effectiveAdmin);
      if (!isAdminAccount && profileCheck.data?.isBanned) {
        await signOutSession();
        setSession(null);
        setIsBanned(false);
        return {
          ok: false,
          session: null,
          user: null,
          errorCode: 'account_banned',
        };
      }

      setIsBanned(false);
      setSession(result.session);
      void refreshAppSettings();
      return result;
    },
    [refreshAppSettings]
  );

  const signOut = useCallback(async (): Promise<SignOutResult> => {
    setIsSigningOut(true);
    try {
      const result = await signOutSession();
      setSession(null);
      setIsBanned(false);
      setPasswordRecoveryMode(false);
      void refreshAppSettings();
      return result;
    } finally {
      setIsSigningOut(false);
    }
  }, [refreshAppSettings]);

  const requestPasswordReset = useCallback(
    (email: string) => requestPasswordResetClient(email),
    []
  );

  const completePasswordRecovery = useCallback(
    async (newPassword: string): Promise<PasswordActionResult> => {
      const res = await updateAccountPassword(newPassword);
      if (res.ok) {
        setPasswordRecoveryMode(false);
      }
      return res;
    },
    []
  );

  const dismissPasswordRecovery = useCallback(() => {
    setPasswordRecoveryMode(false);
  }, []);

  const verifyCurrentPassword = useCallback(
    (password: string) => verifyCurrentUserPassword(session?.user?.email ?? '', password),
    [session?.user?.email]
  );

  const isAdmin = useMemo(
    () => Boolean(session?.user?.email && isSuperAdminEmail(session.user.email, superAdminEmail)),
    [session?.user?.email, superAdminEmail]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      loading,
      isConfigured: authProvider !== 'unconfigured',
      authProvider,
      isSigningOut,
      isAdmin,
      superAdminEmail,
      isBanned: isAdmin ? false : isBanned,
      passwordRecoveryMode,
      appSettings,
      refreshAppSettings,
      setAppSettingsDirect: setAppSettings,
      signUp,
      signIn,
      signOut,
      requestPasswordReset,
      completePasswordRecovery,
      dismissPasswordRecovery,
      verifyCurrentPassword,
    }),
    [
      session,
      loading,
      authProvider,
      isSigningOut,
      isAdmin,
      superAdminEmail,
      isBanned,
      passwordRecoveryMode,
      appSettings,
      refreshAppSettings,
      signUp,
      signIn,
      signOut,
      requestPasswordReset,
      completePasswordRecovery,
      dismissPasswordRecovery,
      verifyCurrentPassword,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
