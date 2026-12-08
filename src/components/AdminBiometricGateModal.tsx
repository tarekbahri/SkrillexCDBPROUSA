import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Loader2,
  ScanFace,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import type { AppLanguage } from '../i18n/translations';
import {
  detectBiometricEnvironment,
  verifyAdminBiometric,
  type BiometricErrorCode,
  type BiometricKindHint,
} from '../lib/adminBiometric';
import { MIN_PASSWORD_LENGTH, formatSupabaseAuthError } from '../lib/supabaseConfig';
import { getAppTheme, type AppThemeId } from '../theme/appTheme';

export interface BiometricGateCopy {
  title: string;
  subtitle: string;
  verifyBtnFace: string;
  verifyBtnFinger: string;
  verifyBtnAuto: string;
  verifying: string;
  hintAuto: string;
  usePasswordToggle: string;
  backToBiometric: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  unlockWithPassword: string;
  cancel: string;
  errors: Record<BiometricErrorCode, string>;
}

export const BIOMETRIC_ERROR_MESSAGES: Record<AppLanguage, Record<BiometricErrorCode, string>> = {
  en: {
    unsupported: 'This browser does not support Fingerprint or Face ID verification.',
    insecure_context: 'Biometric verification requires a secure HTTPS connection.',
    iframe_blocked:
      'The preview frame blocks Fingerprint / Face ID. Open the app in its own HTTPS tab (such as Vercel), or use your password below.',
    cancelled: 'Verification was cancelled. Try again or use your password.',
    already_registered: 'This device is already linked to your admin account.',
    no_devices: 'No biometric devices are linked yet.',
    invalid_assertion: 'Could not verify your device signature. Try again or use your password.',
    network_error: 'Network error while verifying. Check your connection and try again.',
    generic: 'Verification failed. Try again or use your password.',
  },
  ar: {
    unsupported: 'هذا المتصفح لا يدعم التحقق بالبصمة أو الوجه.',
    insecure_context: 'التحقق بالبصمة أو الوجه يتطلب اتصالاً آمناً عبر HTTPS.',
    iframe_blocked:
      'إطار المعاينة يمنع البصمة والوجه لأسباب أمنية. افتح التطبيق في نافذة HTTPS مستقلة (مثل رابط Vercel)، أو استخدم كلمة السر بالأسفل.',
    cancelled: 'تم إلغاء التحقق. أعد المحاولة أو استخدم كلمة السر.',
    already_registered: 'هذا الجهاز مربوط بالفعل بحساب المدير.',
    no_devices: 'لا توجد أجهزة بصمة أو وجه مربوطة بعد.',
    invalid_assertion: 'تعذّر التحقق من توقيع الجهاز. أعد المحاولة أو استخدم كلمة السر.',
    network_error: 'خطأ في الاتصال أثناء التحقق. حاول مرة أخرى.',
    generic: 'تعذّر إتمام التحقق. أعد المحاولة أو استخدم كلمة السر.',
  },
  fr: {
    unsupported: 'Ce navigateur ne prend pas en charge l’empreinte digitale ou Face ID.',
    insecure_context: 'La vérification biométrique nécessite une connexion HTTPS sécurisée.',
    iframe_blocked:
      'Le cadre d’aperçu bloque la biométrie. Ouvrez l’app dans un onglet HTTPS dédié ou utilisez votre mot de passe.',
    cancelled: 'Vérification annulée. Réessayez ou utilisez votre mot de passe.',
    already_registered: 'Cet appareil est déjà associé à votre compte admin.',
    no_devices: 'Aucun appareil biométrique n’est encore associé.',
    invalid_assertion: 'Signature de l’appareil invalide. Réessayez ou utilisez le mot de passe.',
    network_error: 'Erreur réseau. Veuillez réessayer.',
    generic: 'Échec de la vérification. Réessayez ou utilisez votre mot de passe.',
  },
  de: {
    unsupported: 'Dieser Browser unterstützt weder Fingerabdruck noch Face ID.',
    insecure_context: 'Biometrische Prüfung erfordert eine sichere HTTPS-Verbindung.',
    iframe_blocked:
      'Der Vorschau-Frame blockiert Biometrie. Öffne die App in einem eigenen HTTPS-Tab oder nutze dein Passwort.',
    cancelled: 'Prüfung abgebrochen. Versuche es erneut oder nutze dein Passwort.',
    already_registered: 'Dieses Gerät ist bereits mit deinem Admin-Konto verknüpft.',
    no_devices: 'Noch keine biometrischen Geräte verknüpft.',
    invalid_assertion: 'Gerätesignatur ungültig. Versuche es erneut oder nutze dein Passwort.',
    network_error: 'Netzwerkfehler. Bitte erneut versuchen.',
    generic: 'Prüfung fehlgeschlagen. Versuche es erneut oder nutze dein Passwort.',
  },
};

const GATE_COPY: Record<AppLanguage, BiometricGateCopy> = {
  en: {
    title: 'Confirm Owner Identity',
    subtitle: 'Verify with Fingerprint or Face ID before opening the Admin Dashboard.',
    verifyBtnFace: 'Verify with Face ID / Biometrics',
    verifyBtnFinger: 'Verify with Fingerprint',
    verifyBtnAuto: 'Verify with Fingerprint / Face ID',
    verifying: 'Waiting for sensor...',
    hintAuto: 'Automatically uses Fingerprint on Huawei/Android and Face ID on iPhone.',
    usePasswordToggle: 'Use account password instead',
    backToBiometric: 'Back to Fingerprint / Face ID',
    passwordLabel: 'Admin password',
    passwordPlaceholder: 'Enter your account password',
    unlockWithPassword: 'Unlock Admin Dashboard',
    cancel: 'Cancel',
    errors: BIOMETRIC_ERROR_MESSAGES.en,
  },
  ar: {
    title: 'تأكيد هوية مالك التطبيق',
    subtitle: 'أكّد هويتك بالبصمة أو الوجه قبل فتح لوحة الإدارة.',
    verifyBtnFace: 'التأكيد عبر Face ID / الوجه',
    verifyBtnFinger: 'التأكيد عبر البصمة',
    verifyBtnAuto: 'التأكيد بالبصمة أو الوجه',
    verifying: 'بانتظار المستشعر...',
    hintAuto: 'يستخدم البصمة تلقائياً على هواوي/أندرويد وFace ID تلقائياً على الآيفون.',
    usePasswordToggle: 'استخدام كلمة السر بدلاً من ذلك',
    backToBiometric: 'العودة للبصمة / الوجه',
    passwordLabel: 'كلمة سر المدير',
    passwordPlaceholder: 'أدخل كلمة مرور حسابك',
    unlockWithPassword: 'فتح لوحة الإدارة',
    cancel: 'إلغاء',
    errors: BIOMETRIC_ERROR_MESSAGES.ar,
  },
  fr: {
    title: 'Confirmer votre identité',
    subtitle: 'Vérifiez par empreinte ou Face ID avant d’ouvrir le panneau Admin.',
    verifyBtnFace: 'Vérifier avec Face ID',
    verifyBtnFinger: 'Vérifier par empreinte',
    verifyBtnAuto: 'Vérifier par empreinte / Face ID',
    verifying: 'En attente du capteur...',
    hintAuto: 'Utilise automatiquement l’empreinte sur Android/Huawei et Face ID sur iPhone.',
    usePasswordToggle: 'Utiliser le mot de passe',
    backToBiometric: 'Retour à la biométrie',
    passwordLabel: 'Mot de passe admin',
    passwordPlaceholder: 'Entrez votre mot de passe',
    unlockWithPassword: 'Déverrouiller',
    cancel: 'Annuler',
    errors: BIOMETRIC_ERROR_MESSAGES.fr,
  },
  de: {
    title: 'Inhaber-Identität bestätigen',
    subtitle: 'Bestätige per Fingerabdruck oder Face ID, um das Admin-Panel zu öffnen.',
    verifyBtnFace: 'Mit Face ID bestätigen',
    verifyBtnFinger: 'Mit Fingerabdruck bestätigen',
    verifyBtnAuto: 'Per Fingerabdruck / Face ID prüfen',
    verifying: 'Warte auf Sensor...',
    hintAuto: 'Nutzt automatisch Fingerabdruck auf Android/Huawei und Face ID auf dem iPhone.',
    usePasswordToggle: 'Stattdessen Passwort verwenden',
    backToBiometric: 'Zurück zur Biometrie',
    passwordLabel: 'Admin-Passwort',
    passwordPlaceholder: 'Passwort eingeben',
    unlockWithPassword: 'Admin-Panel entsperren',
    cancel: 'Abbrechen',
    errors: BIOMETRIC_ERROR_MESSAGES.de,
  },
};

interface AdminBiometricGateModalProps {
  open: boolean;
  appTheme: AppThemeId;
  deviceCount: number;
  onClose: () => void;
  onVerified: () => void;
}

export const AdminBiometricGateModal: React.FC<AdminBiometricGateModalProps> = ({
  open,
  appTheme,
  deviceCount,
  onClose,
  onVerified,
}) => {
  const { language } = useI18n();
  const { user, verifyCurrentPassword } = useAuth();
  const copy = GATE_COPY[language] ?? GATE_COPY.en;
  const theme = getAppTheme(appTheme);
  const isLight = theme.isLight;
  const isRtl = language === 'ar';

  const [hint, setHint] = useState<BiometricKindHint>('biometric');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [usePassword, setUsePassword] = useState(false);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    setPassword('');
    setUsePassword(false);
    setBusy(false);
    void detectBiometricEnvironment().then((env) => {
      setHint(env.hint);
    });
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !busy) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onClose]);

  if (!open || !user?.email) return null;

  const handleBiometricVerify = async () => {
    if (busy) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await verifyAdminBiometric({ adminEmail: user.email ?? '' });
      if (!res.ok) {
        const code = res.errorCode ?? 'generic';
        setErrorMsg(copy.errors[code] ?? copy.errors.generic);
        return;
      }
      onVerified();
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordUnlock = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy || !password) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await verifyCurrentPassword(password);
      if (!res.ok) {
        setErrorMsg(formatSupabaseAuthError(res.errorCode, language));
        return;
      }
      setPassword('');
      onVerified();
    } finally {
      setBusy(false);
    }
  };

  const surfaceCls = isLight
    ? 'bg-white border-slate-200 text-slate-950'
    : 'bg-[#090d16] border-white/15 text-slate-100';
  const mutedCls = isLight ? 'text-slate-600' : 'text-slate-400';
  const borderCls = isLight ? 'border-slate-200' : 'border-white/12';

  const primaryLabel =
    hint === 'face'
      ? copy.verifyBtnFace
      : hint === 'fingerprint'
      ? copy.verifyBtnFinger
      : copy.verifyBtnAuto;

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-labelledby="biometric-gate-title"
      data-testid="admin-biometric-gate-modal"
      className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className={`w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden ${surfaceCls}`}>
        <div className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${borderCls}`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-lg border border-amber-400/35 bg-amber-500/12 text-amber-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4.5 h-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id="biometric-gate-title" className="font-display text-base font-bold truncate">
                {copy.title}
              </h2>
              <p dir="ltr" className={`text-[11px] font-mono-tabular truncate ${mutedCls}`}>
                {user.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label={copy.cancel}
            className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
              isLight
                ? 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
                : 'text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className={`text-xs sm:text-sm leading-relaxed ${mutedCls}`}>{copy.subtitle}</p>

          {errorMsg && (
            <div
              role="alert"
              data-testid="biometric-gate-error"
              className={`rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed flex items-start gap-2 ${
                isLight
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-rose-500/12 border-rose-400/35 text-rose-200'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {!usePassword ? (
            <div className="space-y-3">
              <div
                className={`rounded-xl border p-4 flex items-center justify-center gap-5 ${
                  isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#05080f] border-white/10'
                }`}
              >
                <div className="flex flex-col items-center gap-1.5">
                  <span className="w-11 h-11 rounded-xl border border-amber-400/30 bg-amber-500/10 text-amber-400 flex items-center justify-center">
                    <Fingerprint className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <span className={`text-[11px] font-medium ${mutedCls}`}>
                    {isRtl ? 'البصمة' : 'Fingerprint'}
                  </span>
                </div>
                <span className={`text-xs ${mutedCls}`}>/</span>
                <div className="flex flex-col items-center gap-1.5">
                  <span className="w-11 h-11 rounded-xl border border-cyan-400/30 bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                    <ScanFace className="w-6 h-6" aria-hidden="true" />
                  </span>
                  <span className={`text-[11px] font-medium ${mutedCls}`}>
                    {isRtl ? 'الوجه · Face ID' : 'Face ID'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                data-testid="biometric-gate-verify-btn"
                disabled={busy}
                onClick={() => void handleBiometricVerify()}
                className="w-full h-11 px-4 rounded-xl font-display text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-65"
                style={{ backgroundColor: theme.accentHex, color: theme.accentFgHex }}
              >
                {busy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{copy.verifying}</span>
                  </>
                ) : (
                  <>
                    {hint === 'face' ? (
                      <ScanFace className="w-4.5 h-4.5" />
                    ) : (
                      <Fingerprint className="w-4.5 h-4.5" />
                    )}
                    <span>{primaryLabel}</span>
                  </>
                )}
              </button>

              <p className={`text-[11px] leading-relaxed text-center ${mutedCls}`}>
                {copy.hintAuto}{' '}
                <span dir="ltr" className="font-mono-tabular">
                  ({deviceCount})
                </span>
              </p>

              <div className={`pt-2 border-t flex items-center justify-center ${borderCls}`}>
                <button
                  type="button"
                  data-testid="biometric-gate-password-fallback-btn"
                  disabled={busy}
                  onClick={() => {
                    setUsePassword(true);
                    setErrorMsg(null);
                  }}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer py-1 hover:opacity-80 ${
                    isLight ? 'text-slate-700' : 'text-slate-300'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{copy.usePasswordToggle}</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handlePasswordUnlock} className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="admin-gate-password" className="text-xs font-semibold block">
                  {copy.passwordLabel}
                </label>
                <div className="relative">
                  <input
                    id="admin-gate-password"
                    data-testid="biometric-gate-password-input"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    autoFocus
                    disabled={busy}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder={copy.passwordPlaceholder}
                    className={`w-full h-11 rounded-lg border text-sm outline-none ${
                      isRtl ? 'pr-3.5 pl-11 text-right' : 'pl-3.5 pr-11 text-left'
                    } ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-950 focus:border-slate-900'
                        : 'bg-[#05080f] border-white/15 text-white focus:border-cyan-400'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className={`absolute top-1/2 -translate-y-1/2 ${
                      isRtl ? 'left-1.5' : 'right-1.5'
                    } w-8 h-8 rounded-md flex items-center justify-center cursor-pointer ${mutedCls}`}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                data-testid="biometric-gate-password-submit"
                disabled={busy || !password}
                className="w-full h-11 px-4 rounded-xl font-display text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60"
                style={{ backgroundColor: theme.accentHex, color: theme.accentFgHex }}
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{copy.unlockWithPassword}</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setUsePassword(false);
                  setErrorMsg(null);
                  setPassword('');
                }}
                className={`w-full h-9 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${borderCls} ${mutedCls}`}
              >
                {copy.backToBiometric}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

const RECOVERY_COPY: Record<
  AppLanguage,
  {
    title: string;
    subtitle: string;
    label: string;
    placeholder: string;
    submit: string;
    saving: string;
    saved: string;
    later: string;
    tooShort: string;
  }
> = {
  en: {
    title: 'Choose a New Password',
    subtitle: 'Your recovery link is verified. Enter a new password for your CDBPRO account.',
    label: 'New password',
    placeholder: `At least ${MIN_PASSWORD_LENGTH} characters`,
    submit: 'Save New Password',
    saving: 'Saving...',
    saved: 'Password updated successfully.',
    later: 'Close',
    tooShort: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
  },
  ar: {
    title: 'تعيين كلمة مرور جديدة',
    subtitle: 'تم التحقق من رابط الاستعادة. أدخل كلمة مرور جديدة لحسابك في CDBPRO.',
    label: 'كلمة المرور الجديدة',
    placeholder: `${MIN_PASSWORD_LENGTH} أحرف على الأقل`,
    submit: 'حفظ كلمة المرور الجديدة',
    saving: 'جارٍ الحفظ...',
    saved: 'تم تحديث كلمة المرور بنجاح.',
    later: 'إغلاق',
    tooShort: `يجب أن تتكون كلمة المرور من ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`,
  },
  fr: {
    title: 'Nouveau mot de passe',
    subtitle: 'Votre lien est vérifié. Choisissez un nouveau mot de passe pour CDBPRO.',
    label: 'Nouveau mot de passe',
    placeholder: `Au moins ${MIN_PASSWORD_LENGTH} caractères`,
    submit: 'Enregistrer',
    saving: 'Enregistrement...',
    saved: 'Mot de passe mis à jour.',
    later: 'Fermer',
    tooShort: `Au moins ${MIN_PASSWORD_LENGTH} caractères requis.`,
  },
  de: {
    title: 'Neues Passwort festlegen',
    subtitle: 'Dein Reset-Link wurde bestätigt. Wähle ein neues Passwort für CDBPRO.',
    label: 'Neues Passwort',
    placeholder: `Mindestens ${MIN_PASSWORD_LENGTH} Zeichen`,
    submit: 'Passwort speichern',
    saving: 'Wird gespeichert...',
    saved: 'Passwort erfolgreich aktualisiert.',
    later: 'Schließen',
    tooShort: `Mindestens ${MIN_PASSWORD_LENGTH} Zeichen erforderlich.`,
  },
};

export const PasswordRecoveryModal: React.FC<{ appTheme: AppThemeId }> = ({ appTheme }) => {
  const { language } = useI18n();
  const { passwordRecoveryMode, completePasswordRecovery, dismissPasswordRecovery } = useAuth();
  const copy = RECOVERY_COPY[language] ?? RECOVERY_COPY.en;
  const theme = getAppTheme(appTheme);
  const isLight = theme.isLight;
  const isRtl = language === 'ar';

  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  if (!passwordRecoveryMode) return null;

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setErrorMsg(copy.tooShort);
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await completePasswordRecovery(newPassword);
      if (!res.ok) {
        setErrorMsg(formatSupabaseAuthError(res.errorCode, language));
        return;
      }
      setSaved(true);
      setNewPassword('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[140] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div
        className={`w-full max-w-md rounded-2xl border p-6 space-y-4 shadow-2xl ${
          isLight
            ? 'bg-white border-slate-200 text-slate-950'
            : 'bg-[#090d16] border-white/15 text-slate-100'
        }`}
      >
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold">{copy.title}</h2>
          <p className={`text-xs leading-relaxed ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
            {copy.subtitle}
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-rose-400/35 bg-rose-500/12 text-rose-200 px-3 py-2 text-xs"
          >
            {errorMsg}
          </div>
        )}

        {saved ? (
          <div className="rounded-lg border border-emerald-400/35 bg-emerald-500/12 text-emerald-200 px-3 py-2.5 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{copy.saved}</span>
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="recovery-new-password" className="text-xs font-semibold block">
                {copy.label}
              </label>
              <input
                id="recovery-new-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={MIN_PASSWORD_LENGTH}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder={copy.placeholder}
                className={`w-full h-11 px-3.5 rounded-lg border text-sm outline-none ${
                  isLight
                    ? 'bg-slate-50 border-slate-300 text-slate-950'
                    : 'bg-[#05080f] border-white/15 text-white focus:border-cyan-400'
                }`}
              />
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 h-10 rounded-lg font-display text-xs font-bold cursor-pointer disabled:opacity-60"
                style={{ backgroundColor: theme.accentHex, color: theme.accentFgHex }}
              >
                {busy ? copy.saving : copy.submit}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={dismissPasswordRecovery}
                className={`h-10 px-4 rounded-lg border text-xs font-semibold cursor-pointer ${
                  isLight ? 'border-slate-300 text-slate-700' : 'border-white/15 text-slate-300'
                }`}
              >
                {copy.later}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
