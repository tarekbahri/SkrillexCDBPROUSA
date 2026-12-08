import React, { useState } from 'react';
import {
  AlertCircle,
  Ban,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { SUPPORTED_LANGUAGES, type AppLanguage } from '../i18n/translations';
import { formatSupabaseAuthError, validateAuthForm } from '../lib/supabaseConfig';
import { getAppTheme, type AppThemeId } from '../theme/appTheme';
import { AnnouncementBanner } from './AnnouncementBanner';

const GATE_COPY: Record<
  AppLanguage,
  {
    maintenanceTitle: string;
    maintenanceBody: string;
    retryBtn: string;
    adminLoginToggle: string;
    adminLoginHide: string;
    adminLoginHint: string;
    emailLabel: string;
    passwordLabel: string;
    loginBtn: string;
    loggingIn: string;
    logoutBtn: string;
    signedInAs: string;
    bannedTitle: string;
    bannedBody: string;
    backToLogin: string;
    showPw: string;
    hidePw: string;
  }
> = {
  en: {
    maintenanceTitle: 'The app is currently under maintenance. We will be back soon.',
    maintenanceBody:
      'We are applying scheduled updates to CDBPRO. Please check back in a few moments.',
    retryBtn: 'Check status again',
    adminLoginToggle: 'Admin sign in',
    adminLoginHide: 'Hide admin sign in',
    adminLoginHint: 'Restricted to the Super Admin account during maintenance.',
    emailLabel: 'Admin email',
    passwordLabel: 'Password',
    loginBtn: 'Sign in',
    loggingIn: 'Signing in...',
    logoutBtn: 'Log Out',
    signedInAs: 'Signed in as',
    bannedTitle: 'Your account has been suspended by administration.',
    bannedBody:
      'Access to the 3D Stage Builder has been disabled for this account. Contact the administrator if you believe this was a mistake.',
    backToLogin: 'Sign out & return',
    showPw: 'Show password',
    hidePw: 'Hide password',
  },
  ar: {
    maintenanceTitle: 'التطبيق تحت الصيانة حالياً، سنعود قريباً',
    maintenanceBody:
      'نقوم حالياً بإجراء تحديثات وتحسينات على استوديو CDBPRO. يُرجى المحاولة مجدداً بعد قليل.',
    retryBtn: 'إعادة التحقق',
    adminLoginToggle: 'دخول الإدارة',
    adminLoginHide: 'إخفاء دخول الإدارة',
    adminLoginHint: 'الدخول أثناء الصيانة متاح لحساب المدير العام فقط.',
    emailLabel: 'البريد الإلكتروني للمدير',
    passwordLabel: 'كلمة المرور',
    loginBtn: 'تسجيل الدخول',
    loggingIn: 'جاري الدخول...',
    logoutBtn: 'تسجيل الخروج',
    signedInAs: 'مسجّل الدخول بحساب',
    bannedTitle: 'تم إيقاف حسابك من قبل الإدارة',
    bannedBody:
      'تم تعليق صلاحية الدخول إلى أداة تصميم المسارح لهذا الحساب. إذا كنت تعتقد أن الإيقاف تم عن طريق الخطأ يرجى التواصل مع الإدارة.',
    backToLogin: 'تسجيل الخروج والعودة',
    showPw: 'إظهار كلمة المرور',
    hidePw: 'إخفاء كلمة المرور',
  },
  fr: {
    maintenanceTitle: 'L’application est en maintenance. Nous revenons bientôt.',
    maintenanceBody:
      'Nous effectuons des mises à jour sur CDBPRO. Merci de réessayer dans quelques instants.',
    retryBtn: 'Vérifier à nouveau',
    adminLoginToggle: 'Accès administrateur',
    adminLoginHide: 'Masquer la connexion',
    adminLoginHint: 'Réservé au compte Super Admin pendant la maintenance.',
    emailLabel: 'E-mail administrateur',
    passwordLabel: 'Mot de passe',
    loginBtn: 'Se connecter',
    loggingIn: 'Connexion...',
    logoutBtn: 'Déconnexion',
    signedInAs: 'Connecté en tant que',
    bannedTitle: 'Votre compte a été suspendu par l’administration.',
    bannedBody:
      'L’accès au studio 3D a été désactivé pour ce compte. Contactez l’administrateur si nécessaire.',
    backToLogin: 'Se déconnecter',
    showPw: 'Afficher le mot de passe',
    hidePw: 'Masquer le mot de passe',
  },
  de: {
    maintenanceTitle: 'Die App befindet sich derzeit in Wartung. Wir sind bald zurück.',
    maintenanceBody:
      'Wir führen geplante Updates für CDBPRO durch. Bitte versuche es in Kürze erneut.',
    retryBtn: 'Status erneut prüfen',
    adminLoginToggle: 'Admin-Anmeldung',
    adminLoginHide: 'Anmeldung ausblenden',
    adminLoginHint: 'Während der Wartung nur für das Super-Admin-Konto.',
    emailLabel: 'Admin-E-Mail',
    passwordLabel: 'Passwort',
    loginBtn: 'Anmelden',
    loggingIn: 'Wird angemeldet...',
    logoutBtn: 'Abmelden',
    signedInAs: 'Angemeldet als',
    bannedTitle: 'Dein Konto wurde von der Verwaltung gesperrt.',
    bannedBody:
      'Der Zugriff auf den 3D Stage Builder wurde für dieses Konto deaktiviert.',
    backToLogin: 'Abmelden & zurück',
    showPw: 'Passwort anzeigen',
    hidePw: 'Passwort verbergen',
  },
};

interface MaintenanceScreenProps {
  appTheme: AppThemeId;
  announcement: string;
}

export const MaintenanceScreen: React.FC<MaintenanceScreenProps> = ({
  appTheme,
  announcement,
}) => {
  const { language, setLanguage } = useI18n();
  const { user, signIn, signOut, isSigningOut, refreshAppSettings } = useAuth();
  const copy = GATE_COPY[language] ?? GATE_COPY.en;
  const theme = getAppTheme(appTheme);
  const isLight = theme.isLight;
  const isRtl = language === 'ar';

  const [checking, setChecking] = useState(false);
  const [showAdminLogin, setShowAdminLogin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRecheck = async () => {
    setChecking(true);
    try {
      await refreshAppSettings();
    } finally {
      setChecking(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    const check = validateAuthForm('login', email, password, language);
    if (!check.valid && check.message) {
      setErrorMsg(check.message);
      return;
    }
    setSubmitting(true);
    try {
      const res = await signIn(email, password);
      if (!res.ok) {
        setErrorMsg(formatSupabaseAuthError(res.errorCode, language));
      } else {
        setPassword('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      data-testid="maintenance-screen"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="w-screen h-dvh flex flex-col overflow-y-auto"
      style={{
        backgroundColor: theme.bgHex,
        color: isLight ? '#0f172a' : '#f1f5f9',
      }}
    >
      <AnnouncementBanner message={announcement} appTheme={appTheme} />

      <header
        className="w-full px-5 sm:px-8 h-14 flex items-center justify-between gap-4 border-b shrink-0"
        style={{
          borderColor: isLight ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.08)',
        }}
      >
        <span dir="ltr" className="font-display text-lg font-bold tracking-wider whitespace-nowrap">
          CDB<span style={{ color: theme.accentHex }}>PRO</span>
        </span>
        <div
          role="group"
          aria-label="Language"
          className={`flex items-center p-0.5 rounded-lg border ${
            isLight ? 'bg-slate-100 border-slate-200' : 'bg-white/5 border-white/10'
          }`}
        >
          {SUPPORTED_LANGUAGES.map((lang) => {
            const active = lang.code === language;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => setLanguage(lang.code)}
                aria-pressed={active}
                className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                  active
                    ? ''
                    : isLight
                    ? 'text-slate-600 hover:text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
                style={
                  active
                    ? { backgroundColor: theme.accentHex, color: theme.accentFgHex }
                    : undefined
                }
              >
                {lang.shortLabel}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div
          className={`w-full max-w-lg rounded-2xl border p-6 sm:p-8 space-y-6 ${
            isLight
              ? 'bg-white border-slate-200'
              : 'bg-[#0b101a] border-white/12'
          }`}
        >
          <div className="flex flex-col items-center text-center space-y-4">
            <div
              className={`w-14 h-14 rounded-xl border flex items-center justify-center ${
                isLight
                  ? 'bg-amber-50 border-amber-200 text-amber-700'
                  : 'bg-amber-500/12 border-amber-400/35 text-amber-300'
              }`}
            >
              <Wrench className="w-6 h-6" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h1 className="font-display text-xl sm:text-2xl font-bold leading-snug [text-wrap:balance]">
                {copy.maintenanceTitle}
              </h1>
              <p className={`text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                {copy.maintenanceBody}
              </p>
            </div>

            {user?.email && (
              <p className={`text-xs ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                {copy.signedInAs}{' '}
                <span dir="ltr" className="font-mono-tabular font-medium">
                  {user.email}
                </span>
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleRecheck}
              disabled={checking}
              className="h-10 px-4 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60"
              style={{ backgroundColor: theme.accentHex, color: theme.accentFgHex }}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checking ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>{copy.retryBtn}</span>
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => void signOut()}
                disabled={isSigningOut}
                className={`h-10 px-4 rounded-lg border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                  isLight
                    ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    : 'border-white/15 text-slate-200 hover:bg-white/8'
                }`}
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{copy.logoutBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="maintenance-admin-login-toggle"
                onClick={() => {
                  setShowAdminLogin((v) => !v);
                  setErrorMsg(null);
                }}
                className={`h-10 px-4 rounded-lg border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors ${
                  isLight
                    ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    : 'border-white/15 text-slate-200 hover:bg-white/8'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{showAdminLogin ? copy.adminLoginHide : copy.adminLoginToggle}</span>
              </button>
            )}
          </div>

          {!user && showAdminLogin && (
            <form
              onSubmit={handleAdminSubmit}
              className={`pt-5 border-t space-y-3.5 ${
                isLight ? 'border-slate-200' : 'border-white/10'
              }`}
            >
              <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                {copy.adminLoginHint}
              </p>

              {errorMsg && (
                <div
                  role="alert"
                  className={`rounded-lg border px-3 py-2.5 text-xs flex items-start gap-2 ${
                    isLight
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-rose-500/12 border-rose-400/35 text-rose-200'
                  }`}
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="space-y-1">
                <label htmlFor="maint-admin-email" className="block text-xs font-medium">
                  {copy.emailLabel}
                </label>
                <input
                  id="maint-admin-email"
                  type="email"
                  dir="ltr"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@studio.com"
                  className={`w-full h-10 px-3 rounded-lg border text-sm outline-none ${
                    isLight
                      ? 'bg-slate-50 border-slate-300 text-slate-950 focus:border-slate-900'
                      : 'bg-[#070b12] border-white/15 text-white focus:border-cyan-400'
                  }`}
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="maint-admin-password" className="block text-xs font-medium">
                  {copy.passwordLabel}
                </label>
                <div className="relative">
                  <input
                    id="maint-admin-password"
                    type={showPw ? 'text' : 'password'}
                    dir="ltr"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full h-10 px-3 pe-10 rounded-lg border text-sm outline-none ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-950 focus:border-slate-900'
                        : 'bg-[#070b12] border-white/15 text-white focus:border-cyan-400'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? copy.hidePw : copy.showPw}
                    className="absolute inset-y-0 end-0 px-3 flex items-center text-slate-400 hover:text-slate-200 cursor-pointer"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-10 rounded-lg text-xs font-display font-bold tracking-wide flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60"
                style={{ backgroundColor: theme.accentHex, color: theme.accentFgHex }}
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{submitting ? copy.loggingIn : copy.loginBtn}</span>
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};

interface BannedAccountScreenProps {
  appTheme: AppThemeId;
  userEmail?: string;
}

export const BannedAccountScreen: React.FC<BannedAccountScreenProps> = ({
  appTheme,
  userEmail,
}) => {
  const { language } = useI18n();
  const { signOut, isSigningOut } = useAuth();
  const copy = GATE_COPY[language] ?? GATE_COPY.en;
  const theme = getAppTheme(appTheme);
  const isLight = theme.isLight;

  return (
    <div
      data-testid="banned-screen"
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className="w-screen h-dvh flex items-center justify-center px-4"
      style={{
        backgroundColor: theme.bgHex,
        color: isLight ? '#0f172a' : '#f1f5f9',
      }}
    >
      <div
        role="alert"
        className={`w-full max-w-md rounded-2xl border p-7 text-center space-y-5 ${
          isLight ? 'bg-white border-rose-200' : 'bg-[#0b101a] border-rose-500/35'
        }`}
      >
        <div
          className={`w-14 h-14 mx-auto rounded-xl border flex items-center justify-center ${
            isLight
              ? 'bg-rose-50 border-rose-200 text-rose-700'
              : 'bg-rose-500/12 border-rose-400/35 text-rose-300'
          }`}
        >
          <Ban className="w-6 h-6" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-xl font-bold [text-wrap:balance]">
            {copy.bannedTitle}
          </h1>
          <p className={`text-sm leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            {copy.bannedBody}
          </p>
          {userEmail && (
            <p
              dir="ltr"
              className={`text-xs font-mono-tabular pt-1 ${
                isLight ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              {userEmail}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => void signOut()}
          disabled={isSigningOut}
          className="w-full h-10 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-display font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
        >
          {isSigningOut ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <LogOut className="w-4 h-4" aria-hidden="true" />
          )}
          <span>{copy.backToLogin}</span>
        </button>
      </div>
    </div>
  );
};
