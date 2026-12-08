import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Fingerprint,
  Loader2,
  Lock,
  ScanFace,
  ShieldCheck,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import type { AppLanguage } from '../i18n/translations';
import {
  detectBiometricEnvironment,
  listAdminBiometricDevices,
  registerAdminBiometricDevice,
  removeAdminBiometricDevice,
  type AdminBiometricDevice,
  type BiometricEnvironmentInfo,
} from '../lib/adminBiometric';
import type { getAppTheme } from '../theme/appTheme';
import { BIOMETRIC_ERROR_MESSAGES } from './AdminBiometricGateModal';

const SETTINGS_BIO_COPY: Record<
  AppLanguage,
  {
    title: string;
    statusActive: string;
    statusOff: string;
    subtitle: string;
    deviceLabel: string;
    devicePlaceholder: string;
    enrollBtn: string;
    enrollingBtn: string;
    lockNowBtn: string;
    emptyNote: string;
    iframeNote: string;
    unsupportedNote: string;
    removeBtn: string;
    confirmRemoveBtn: string;
    cancelBtn: string;
    badgeFace: string;
    badgeFinger: string;
    badgeBio: string;
    addedToast: string;
    removedToast: string;
    fallbackNote: string;
  }
> = {
  en: {
    title: 'Owner Lock (Fingerprint / Face ID)',
    statusActive: 'Active',
    statusOff: 'Optional',
    subtitle:
      'Require biometric verification before opening the Admin Dashboard. Link your Huawei (Fingerprint) and iPhone (Face ID) separately — each phone automatically uses its working sensor.',
    deviceLabel: 'Device label',
    devicePlaceholder: 'e.g. Huawei (Fingerprint) or iPhone (Face ID)',
    enrollBtn: 'Enable on This Device',
    enrollingBtn: 'Confirm on device...',
    lockNowBtn: 'Lock Now',
    emptyNote: 'No trusted devices linked yet. Enable on each phone you use to manage CDBPRO.',
    iframeNote:
      'Preview iframe detected: browsers usually require opening your HTTPS app link (such as Vercel) in its own tab to register Fingerprint or Face ID.',
    unsupportedNote:
      'This browser does not expose a built-in biometric sensor. Use Chrome on Android/Huawei or Safari on iPhone over HTTPS.',
    removeBtn: 'Remove',
    confirmRemoveBtn: 'Confirm',
    cancelBtn: 'Cancel',
    badgeFace: 'Face ID',
    badgeFinger: 'Fingerprint',
    badgeBio: 'Biometric',
    addedToast: 'Device added for Fingerprint / Face ID verification.',
    removedToast: 'Device removed.',
    fallbackNote: 'Your account password always remains available as a backup unlock method.',
  },
  ar: {
    title: 'قفل المالك (البصمة / الوجه)',
    statusActive: 'مفعّل',
    statusOff: 'غير مفعّل',
    subtitle:
      'اطلب تأكيد البصمة أو الوجه قبل فتح لوحة الإدارة. يمكنك ربط هاتف هواوي (البصمة) وهاتف آيفون (Face ID) معاً — كل جهاز يستخدم المستشعر المتوفر لديه تلقائياً.',
    deviceLabel: 'اسم هذا الجهاز',
    devicePlaceholder: 'مثال: Huawei (البصمة) أو iPhone (Face ID)',
    enrollBtn: 'تفعيل البصمة / الوجه لهذا الجهاز',
    enrollingBtn: 'أكّد على جهازك الآن...',
    lockNowBtn: 'قفل اللوحة الآن',
    emptyNote: 'لا توجد أجهزة مربوطة بعد. سجّل كل هاتف مرة واحدة لتفعيل الحماية عليه.',
    iframeNote:
      'أنت داخل إطار المعاينة: المتصفح يطلب عادةً فتح رابط التطبيق المستقل عبر HTTPS (مثل رابط Vercel) لتسجيل البصمة أو Face ID.',
    unsupportedNote:
      'هذا المتصفح لا يوفّر مستشعر بصمة أو وجه. استخدم Chrome على هواوي/أندرويد أو Safari على الآيفون عبر HTTPS.',
    removeBtn: 'حذف',
    confirmRemoveBtn: 'تأكيد الحذف',
    cancelBtn: 'إلغاء',
    badgeFace: 'الوجه · Face ID',
    badgeFinger: 'البصمة',
    badgeBio: 'بيومتري',
    addedToast: 'تم ربط هذا الجهاز للتحقق بالبصمة / الوجه بنجاح.',
    removedToast: 'تمت إزالة الجهاز.',
    fallbackNote: 'تبقى كلمة مرور حسابك متاحة دائماً كخيار احتياطي لفتح لوحة الإدارة.',
  },
  fr: {
    title: 'Verrou Propriétaire (Empreinte / Face ID)',
    statusActive: 'Actif',
    statusOff: 'Optionnel',
    subtitle:
      'Exigez une vérification biométrique avant d’ouvrir l’administration. Associez votre Huawei (empreinte) et votre iPhone (Face ID) séparément.',
    deviceLabel: 'Nom de l’appareil',
    devicePlaceholder: 'ex. Huawei (Empreinte) ou iPhone (Face ID)',
    enrollBtn: 'Activer sur cet appareil',
    enrollingBtn: 'Confirmez sur l’appareil...',
    lockNowBtn: 'Verrouiller',
    emptyNote: 'Aucun appareil associé pour le moment.',
    iframeNote:
      'Aperçu en iframe détecté : ouvrez le lien HTTPS dans un onglet dédié (ex. Vercel) pour enregistrer la biométrie.',
    unsupportedNote:
      'Ce navigateur ne propose pas de capteur biométrique. Utilisez Chrome (Android/Huawei) ou Safari (iPhone) en HTTPS.',
    removeBtn: 'Retirer',
    confirmRemoveBtn: 'Confirmer',
    cancelBtn: 'Annuler',
    badgeFace: 'Face ID',
    badgeFinger: 'Empreinte',
    badgeBio: 'Biométrie',
    addedToast: 'Appareil ajouté avec succès.',
    removedToast: 'Appareil retiré.',
    fallbackNote: 'Votre mot de passe reste toujours utilisable en secours.',
  },
  de: {
    title: 'Inhaber-Sperre (Fingerabdruck / Face ID)',
    statusActive: 'Aktiv',
    statusOff: 'Optional',
    subtitle:
      'Biometrische Bestätigung vor dem Öffnen des Admin-Panels anfordern. Verknüpfe Huawei (Fingerabdruck) und iPhone (Face ID) separat.',
    deviceLabel: 'Gerätename',
    devicePlaceholder: 'z. B. Huawei (Fingerabdruck) oder iPhone (Face ID)',
    enrollBtn: 'Auf diesem Gerät aktivieren',
    enrollingBtn: 'Auf Gerät bestätigen...',
    lockNowBtn: 'Jetzt sperren',
    emptyNote: 'Noch keine vertrauenswürdigen Geräte verknüpft.',
    iframeNote:
      'Vorschau-Frame erkannt: Öffne die HTTPS-URL in einem eigenen Tab (z. B. Vercel), um Biometrie einzurichten.',
    unsupportedNote:
      'Dieser Browser unterstützt keinen biometrischen Sensor. Nutze Chrome (Android) oder Safari (iPhone) über HTTPS.',
    removeBtn: 'Entfernen',
    confirmRemoveBtn: 'Bestätigen',
    cancelBtn: 'Abbrechen',
    badgeFace: 'Face ID',
    badgeFinger: 'Fingerabdruck',
    badgeBio: 'Biometrie',
    addedToast: 'Gerät erfolgreich hinzugefügt.',
    removedToast: 'Gerät entfernt.',
    fallbackNote: 'Dein Konto-Passwort bleibt immer als Ersatz verfügbar.',
  },
};

interface AdminBiometricSettingsCardProps {
  theme: ReturnType<typeof getAppTheme>;
  isLight: boolean;
  borderCls: string;
  mutedCls: string;
  onDevicesChanged?: (count: number) => void;
  onLockNow?: () => void;
}

export const AdminBiometricSettingsCard: React.FC<AdminBiometricSettingsCardProps> = ({
  theme,
  isLight,
  borderCls,
  mutedCls,
  onDevicesChanged,
  onLockNow,
}) => {
  const { language } = useI18n();
  const { user } = useAuth();
  const copy = SETTINGS_BIO_COPY[language] ?? SETTINGS_BIO_COPY.en;
  const errCopy = BIOMETRIC_ERROR_MESSAGES[language] ?? BIOMETRIC_ERROR_MESSAGES.en;

  const [env, setEnv] = useState<BiometricEnvironmentInfo | null>(null);
  const [devices, setDevices] = useState<AdminBiometricDevice[]>([]);
  const [labelDraft, setLabelDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const loadDevices = useCallback(async () => {
    if (!user?.email) return;
    setLoading(true);
    try {
      const [envInfo, listRes] = await Promise.all([
        detectBiometricEnvironment(),
        listAdminBiometricDevices(user.email),
      ]);
      setEnv(envInfo);
      setLabelDraft((prev) => (prev.trim() ? prev : envInfo.suggestedLabel));
      const rows = listRes.data ?? [];
      setDevices(rows);
      onDevicesChanged?.(rows.length);
    } finally {
      setLoading(false);
    }
  }, [user?.email, onDevicesChanged]);

  useEffect(() => {
    void loadDevices();
  }, [loadDevices]);

  if (!user?.id || !user.email) return null;

  const handleEnroll = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await registerAdminBiometricDevice({
        adminId: user.id,
        adminEmail: user.email ?? '',
        customLabel: labelDraft,
      });
      if (!res.ok || !res.data) {
        const code = res.errorCode ?? 'generic';
        setFeedback({ kind: 'err', text: errCopy[code] ?? errCopy.generic });
        return;
      }
      const next = [res.data, ...devices.filter((d) => d.credentialId !== res.data!.credentialId)];
      setDevices(next);
      onDevicesChanged?.(next.length);
      setFeedback({ kind: 'ok', text: copy.addedToast });
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (device: AdminBiometricDevice) => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await removeAdminBiometricDevice({
        adminEmail: user.email ?? '',
        deviceId: device.id,
        credentialId: device.credentialId,
      });
      if (!res.ok) {
        const code = res.errorCode ?? 'generic';
        setFeedback({ kind: 'err', text: errCopy[code] ?? errCopy.generic });
        return;
      }
      const next = devices.filter((d) => d.id !== device.id);
      setDevices(next);
      setConfirmRemoveId(null);
      onDevicesChanged?.(next.length);
      setFeedback({ kind: 'ok', text: copy.removedToast });
    } finally {
      setBusy(false);
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleDateString(
        language === 'ar' ? 'ar-TN' : language === 'fr' ? 'fr-FR' : language === 'de' ? 'de-DE' : 'en-US',
        { year: 'numeric', month: 'short', day: '2-digit' }
      );
    } catch {
      return iso.slice(0, 10);
    }
  };

  const active = devices.length > 0;

  return (
    <div
      data-testid="admin-biometric-settings-card"
      className={`border rounded-xl p-5 space-y-4 ${borderCls}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
            <h4 className="font-display text-sm sm:text-base font-bold">{copy.title}</h4>
            <span aria-hidden="true" className={mutedCls}>
              ·
            </span>
            <span
              data-testid="admin-biometric-status"
              className={`text-xs font-semibold ${active ? 'text-emerald-500' : mutedCls}`}
            >
              {active ? `${copy.statusActive} (${devices.length})` : copy.statusOff}
            </span>
          </div>
          <p className={`text-xs leading-relaxed ${mutedCls}`}>{copy.subtitle}</p>
        </div>

        {active && onLockNow && (
          <button
            type="button"
            data-testid="admin-biometric-lock-now-btn"
            onClick={onLockNow}
            className={`h-8 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors whitespace-nowrap ${
              isLight
                ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                : 'border-white/15 text-slate-200 hover:bg-white/8'
            }`}
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{copy.lockNowBtn}</span>
          </button>
        )}
      </div>

      {env?.inIframe && (
        <div
          className={`rounded-lg border px-3 py-2 text-[11px] leading-relaxed flex items-start gap-2 ${
            isLight
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-amber-500/10 border-amber-400/30 text-amber-100'
          }`}
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" aria-hidden="true" />
          <span>{copy.iframeNote}</span>
        </div>
      )}

      {env && (!env.supported || !env.secureContext) && (
        <div
          className={`rounded-lg border px-3 py-2 text-[11px] leading-relaxed flex items-start gap-2 ${
            isLight
              ? 'bg-slate-100 border-slate-200 text-slate-700'
              : 'bg-white/5 border-white/12 text-slate-300'
          }`}
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{copy.unsupportedNote}</span>
        </div>
      )}

      {feedback && (
        <div
          role={feedback.kind === 'err' ? 'alert' : 'status'}
          className={`rounded-lg border px-3 py-2 text-xs flex items-start gap-2 ${
            feedback.kind === 'ok'
              ? isLight
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
              : isLight
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-rose-500/12 border-rose-400/35 text-rose-200'
          }`}
        >
          {feedback.kind === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <form onSubmit={handleEnroll} className="flex flex-col sm:flex-row sm:items-end gap-2.5">
        <div className="flex-1 min-w-0 space-y-1">
          <label htmlFor="admin-biometric-label" className={`text-[11px] font-medium block ${mutedCls}`}>
            {copy.deviceLabel}
          </label>
          <input
            id="admin-biometric-label"
            data-testid="admin-biometric-label-input"
            type="text"
            maxLength={60}
            value={labelDraft}
            onChange={(e) => setLabelDraft(e.target.value)}
            placeholder={copy.devicePlaceholder}
            className={`w-full h-9 px-3 rounded-lg border text-xs outline-none ${
              isLight
                ? 'bg-slate-50 border-slate-300 text-slate-950 focus:border-slate-900'
                : 'bg-[#070b12] border-white/14 text-white focus:border-cyan-400'
            }`}
          />
        </div>
        <button
          type="submit"
          data-testid="admin-biometric-enroll-btn"
          disabled={busy || Boolean(env && (!env.supported || !env.secureContext))}
          className="h-9 px-4 rounded-lg text-xs font-display font-bold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-55 whitespace-nowrap"
          style={{ backgroundColor: theme.accentHex, color: theme.accentFgHex }}
        >
          {busy ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{copy.enrollingBtn}</span>
            </>
          ) : (
            <>
              {env?.hint === 'face' ? (
                <ScanFace className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Fingerprint className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copy.enrollBtn}</span>
            </>
          )}
        </button>
      </form>

      {loading ? (
        <div className={`text-xs py-2 ${mutedCls}`}>...</div>
      ) : devices.length === 0 ? (
        <p className={`text-xs ${mutedCls}`}>{copy.emptyNote}</p>
      ) : (
        <ul className={`divide-y rounded-lg border ${borderCls} ${isLight ? 'divide-slate-200' : 'divide-white/10'}`}>
          {devices.map((dev) => {
            const Icon =
              dev.hint === 'face' ? ScanFace : dev.hint === 'fingerprint' ? Fingerprint : Smartphone;
            const badgeText =
              dev.hint === 'face'
                ? copy.badgeFace
                : dev.hint === 'fingerprint'
                ? copy.badgeFinger
                : copy.badgeBio;
            const confirming = confirmRemoveId === dev.id;
            return (
              <li
                key={dev.id}
                data-testid={`admin-biometric-device-${dev.id}`}
                className="px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 text-cyan-400 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{dev.deviceLabel}</p>
                    <p className={`text-[11px] truncate ${mutedCls}`}>
                      {badgeText} · {formatDate(dev.createdAt)}
                    </p>
                  </div>
                </div>

                {confirming ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRemove(dev)}
                      className="h-7 px-2.5 rounded-md bg-rose-500 text-white text-[11px] font-semibold cursor-pointer hover:bg-rose-400"
                    >
                      {copy.confirmRemoveBtn}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setConfirmRemoveId(null)}
                      className={`h-7 px-2 rounded-md border text-[11px] cursor-pointer ${borderCls} ${mutedCls}`}
                    >
                      {copy.cancelBtn}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid={`remove-biometric-${dev.id}`}
                    disabled={busy}
                    onClick={() => setConfirmRemoveId(dev.id)}
                    className={`h-7 px-2.5 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                      isLight
                        ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                        : 'border-rose-400/30 text-rose-300 hover:bg-rose-500/12'
                    }`}
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                    <span>{copy.removeBtn}</span>
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className={`text-[11px] ${mutedCls}`}>{copy.fallbackNote}</p>
    </div>
  );
};
