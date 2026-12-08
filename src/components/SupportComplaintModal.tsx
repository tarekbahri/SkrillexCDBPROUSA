import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, MessageSquarePlus, Send, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { AppLanguage } from '../i18n/translations';
import {
  MAX_COMPLAINT_MESSAGE_LENGTH,
  MAX_COMPLAINT_SUBJECT_LENGTH,
  MIN_COMPLAINT_MESSAGE_LENGTH,
  validateComplaintInput,
  type ComplaintCategory,
} from '../lib/adminConfig';
import { submitUserComplaint } from '../lib/adminService';
import { getAppTheme, type AppThemeId } from '../theme/appTheme';

interface SupportComplaintModalProps {
  open: boolean;
  onClose: () => void;
  userId: string;
  userEmail: string;
  appTheme: AppThemeId;
}

const SUPPORT_COPY: Record<
  AppLanguage,
  {
    title: string;
    subtitle: string;
    categoryLabel: string;
    categories: Record<ComplaintCategory, string>;
    subjectLabel: string;
    subjectPlaceholder: string;
    messageLabel: string;
    messagePlaceholder: string;
    fromLabel: string;
    sendBtn: string;
    sendingBtn: string;
    cancelBtn: string;
    closeLabel: string;
    successTitle: string;
    successBody: string;
    sendAnother: string;
    doneBtn: string;
    errors: {
      message_required: string;
      message_too_short: string;
      message_too_long: string;
      subject_too_long: string;
      schemaMissing: string;
      generic: string;
    };
  }
> = {
  en: {
    title: 'Support & Feedback',
    subtitle: 'Send a complaint, bug report, or feature suggestion directly to administration.',
    categoryLabel: 'Topic',
    categories: {
      suggestion: 'Suggestion',
      bug: 'Technical issue',
      account: 'Account',
      other: 'Other',
    },
    subjectLabel: 'Subject (optional)',
    subjectPlaceholder: 'Short summary of your message',
    messageLabel: 'Message',
    messagePlaceholder: 'Describe your issue or idea clearly so we can help quickly...',
    fromLabel: 'Sending from',
    sendBtn: 'Submit message',
    sendingBtn: 'Sending...',
    cancelBtn: 'Cancel',
    closeLabel: 'Close support dialog',
    successTitle: 'Message received',
    successBody: 'Your submission has been saved and will be reviewed by administration shortly.',
    sendAnother: 'Send another',
    doneBtn: 'Close',
    errors: {
      message_required: 'Please write your message before sending.',
      message_too_short: `Please enter at least ${MIN_COMPLAINT_MESSAGE_LENGTH} characters.`,
      message_too_long: `Message cannot exceed ${MAX_COMPLAINT_MESSAGE_LENGTH} characters.`,
      subject_too_long: `Subject cannot exceed ${MAX_COMPLAINT_SUBJECT_LENGTH} characters.`,
      schemaMissing: 'The complaints table is not set up in Supabase yet.',
      generic: 'Could not send your message right now. Please try again.',
    },
  },
  ar: {
    title: 'الدعم وإرسال شكوى',
    subtitle: 'أرسل شكوى أو بلاغاً عن مشكلة أو اقتراحاً ليصل مباشرة إلى إدارة التطبيق.',
    categoryLabel: 'النوع',
    categories: {
      suggestion: 'اقتراح',
      bug: 'مشكلة تقنية',
      account: 'الحساب',
      other: 'أخرى',
    },
    subjectLabel: 'العنوان (اختياري)',
    subjectPlaceholder: 'ملخص قصير للرسالة',
    messageLabel: 'نص الرسالة',
    messagePlaceholder: 'اشرح الشكوى أو الاقتراح بوضوح حتى تتمكن الإدارة من متابعته...',
    fromLabel: 'المرسل',
    sendBtn: 'إرسال إلى الإدارة',
    sendingBtn: 'جاري الإرسال...',
    cancelBtn: 'إلغاء',
    closeLabel: 'إغلاق نافذة الدعم',
    successTitle: 'تم إرسال رسالتك بنجاح',
    successBody: 'تم حفظ الشكوى في سجل الدعم وستقوم الإدارة بمراجعتها قريباً.',
    sendAnother: 'إرسال رسالة أخرى',
    doneBtn: 'إغلاق',
    errors: {
      message_required: 'يرجى كتابة نص الرسالة قبل الإرسال.',
      message_too_short: `يجب أن تحتوي الرسالة على ${MIN_COMPLAINT_MESSAGE_LENGTH} أحرف على الأقل.`,
      message_too_long: `الرسالة أطول من الحد المسموح (${MAX_COMPLAINT_MESSAGE_LENGTH} حرف).`,
      subject_too_long: `العنوان أطول من الحد المسموح (${MAX_COMPLAINT_SUBJECT_LENGTH} حرف).`,
      schemaMissing: 'جدول الشكاوى (complaints) غير منشأ في Supabase بعد.',
      generic: 'تعذّر إرسال الرسالة حالياً. يرجى المحاولة مرة أخرى.',
    },
  },
  fr: {
    title: 'Support & Réclamations',
    subtitle: 'Envoyez une réclamation, un problème technique ou une suggestion à l’administration.',
    categoryLabel: 'Catégorie',
    categories: {
      suggestion: 'Suggestion',
      bug: 'Problème technique',
      account: 'Compte',
      other: 'Autre',
    },
    subjectLabel: 'Objet (optionnel)',
    subjectPlaceholder: 'Résumé court de votre message',
    messageLabel: 'Message',
    messagePlaceholder: 'Décrivez clairement votre demande ou suggestion...',
    fromLabel: 'Expéditeur',
    sendBtn: 'Envoyer',
    sendingBtn: 'Envoi...',
    cancelBtn: 'Annuler',
    closeLabel: 'Fermer la fenêtre de support',
    successTitle: 'Message envoyé',
    successBody: 'Votre message a été enregistré et sera examiné par l’administration.',
    sendAnother: 'Nouveau message',
    doneBtn: 'Fermer',
    errors: {
      message_required: 'Veuillez saisir votre message.',
      message_too_short: `Saisissez au moins ${MIN_COMPLAINT_MESSAGE_LENGTH} caractères.`,
      message_too_long: `Maximum ${MAX_COMPLAINT_MESSAGE_LENGTH} caractères.`,
      subject_too_long: `Objet limité à ${MAX_COMPLAINT_SUBJECT_LENGTH} caractères.`,
      schemaMissing: 'La table complaints n’est pas encore créée dans Supabase.',
      generic: 'Envoi impossible pour le moment. Veuillez réessayer.',
    },
  },
  de: {
    title: 'Support & Feedback',
    subtitle: 'Sende eine Beschwerde, einen Fehlerbericht oder einen Vorschlag an das Team.',
    categoryLabel: 'Kategorie',
    categories: {
      suggestion: 'Vorschlag',
      bug: 'Technisches Problem',
      account: 'Konto',
      other: 'Sonstiges',
    },
    subjectLabel: 'Betreff (optional)',
    subjectPlaceholder: 'Kurze Zusammenfassung',
    messageLabel: 'Nachricht',
    messagePlaceholder: 'Beschreibe dein Anliegen oder deine Idee...',
    fromLabel: 'Absender',
    sendBtn: 'Absenden',
    sendingBtn: 'Wird gesendet...',
    cancelBtn: 'Abbrechen',
    closeLabel: 'Support-Dialog schließen',
    successTitle: 'Nachricht gesendet',
    successBody: 'Dein Eintrag wurde gespeichert und wird in Kürze geprüft.',
    sendAnother: 'Weitere senden',
    doneBtn: 'Schließen',
    errors: {
      message_required: 'Bitte gib eine Nachricht ein.',
      message_too_short: `Mindestens ${MIN_COMPLAINT_MESSAGE_LENGTH} Zeichen erforderlich.`,
      message_too_long: `Maximal ${MAX_COMPLAINT_MESSAGE_LENGTH} Zeichen erlaubt.`,
      subject_too_long: `Betreff darf maximal ${MAX_COMPLAINT_SUBJECT_LENGTH} Zeichen enthalten.`,
      schemaMissing: 'Die Tabelle complaints existiert in Supabase noch nicht.',
      generic: 'Nachricht konnte nicht gesendet werden. Bitte versuche es erneut.',
    },
  },
};

const CATEGORY_ORDER: ComplaintCategory[] = ['suggestion', 'bug', 'account', 'other'];

export const SupportComplaintModal: React.FC<SupportComplaintModalProps> = ({
  open,
  onClose,
  userId,
  userEmail,
  appTheme,
}) => {
  const { language } = useI18n();
  const copy = SUPPORT_COPY[language] ?? SUPPORT_COPY.en;
  const theme = getAppTheme(appTheme);
  const isLight = theme.isLight;
  const isRtl = language === 'ar';

  const [category, setCategory] = useState<ComplaintCategory>('suggestion');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onClose]);

  useEffect(() => {
    if (!open) {
      setErrorMsg(null);
      setSubmitted(false);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);

    const check = validateComplaintInput({ subject, message, category });
    if (!check.valid) {
      const code = check.errorCode;
      setErrorMsg(code ? copy.errors[code] : copy.errors.generic);
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitUserComplaint({
        userId,
        userEmail,
        subject: check.subject,
        message: check.message,
        category: check.category,
      });
      if (!res.ok) {
        if (res.schemaMissing) {
          setErrorMsg(copy.errors.schemaMissing);
        } else if (
          res.error === 'message_required' ||
          res.error === 'message_too_short' ||
          res.error === 'message_too_long' ||
          res.error === 'subject_too_long'
        ) {
          setErrorMsg(copy.errors[res.error]);
        } else {
          setErrorMsg(copy.errors.generic);
        }
        return;
      }
      setSubject('');
      setMessage('');
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmitted(false);
    setErrorMsg(null);
    setSubject('');
    setMessage('');
    setCategory('suggestion');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
      data-testid="support-complaint-modal"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div
        className={`w-full max-w-lg rounded-2xl border overflow-hidden ${
          isLight
            ? 'bg-white border-slate-200 text-slate-950'
            : 'bg-[#0b101a] border-white/14 text-slate-100'
        }`}
      >
        <div
          className={`px-5 py-4 border-b flex items-start justify-between gap-3 ${
            isLight ? 'border-slate-200' : 'border-white/10'
          }`}
        >
          <div className="flex items-start gap-3 min-w-0">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
              style={{
                backgroundColor: `${theme.accentHex}1f`,
                color: theme.accentHex,
              }}
            >
              <MessageSquarePlus className="w-4.5 h-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 id="support-modal-title" className="font-display text-base sm:text-lg font-bold">
                {copy.title}
              </h2>
              <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                {copy.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label={copy.closeLabel}
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              isLight
                ? 'text-slate-500 hover:text-slate-950 hover:bg-slate-100'
                : 'text-slate-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {submitted ? (
          <div className="p-6 text-center space-y-4">
            <div
              className={`w-12 h-12 mx-auto rounded-xl border flex items-center justify-center ${
                isLight
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : 'bg-emerald-500/12 border-emerald-400/35 text-emerald-300'
              }`}
            >
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-lg font-bold">{copy.successTitle}</h3>
              <p className={`text-sm ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                {copy.successBody}
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className={`h-10 px-4 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                  isLight
                    ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                    : 'border-white/15 text-slate-200 hover:bg-white/8'
                }`}
              >
                {copy.sendAnother}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-5 rounded-lg text-xs font-display font-bold cursor-pointer transition-opacity hover:opacity-90"
                style={{ backgroundColor: theme.accentHex, color: theme.accentFgHex }}
              >
                {copy.doneBtn}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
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

            <div className="space-y-1.5">
              <span className="block text-xs font-medium">{copy.categoryLabel}</span>
              <div
                role="group"
                aria-label={copy.categoryLabel}
                className={`grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-lg border ${
                  isLight ? 'bg-slate-100 border-slate-200' : 'bg-[#070b12] border-white/10'
                }`}
              >
                {CATEGORY_ORDER.map((cat) => {
                  const active = cat === category;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCategory(cat)}
                      className={`h-8 px-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap truncate ${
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
                      {copy.categories[cat]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="support-subject" className="text-xs font-medium">
                  {copy.subjectLabel}
                </label>
                <span
                  dir="ltr"
                  className={`text-[11px] font-mono-tabular ${
                    isLight ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  {subject.length} / {MAX_COMPLAINT_SUBJECT_LENGTH}
                </span>
              </div>
              <input
                id="support-subject"
                type="text"
                maxLength={MAX_COMPLAINT_SUBJECT_LENGTH}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={copy.subjectPlaceholder}
                className={`w-full h-10 px-3 rounded-lg border text-sm outline-none ${
                  isLight
                    ? 'bg-slate-50 border-slate-300 text-slate-950 placeholder:text-slate-400 focus:border-slate-900'
                    : 'bg-[#070b12] border-white/14 text-white placeholder:text-slate-500 focus:border-cyan-400'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="support-message" className="text-xs font-medium">
                  {copy.messageLabel}
                </label>
                <span
                  dir="ltr"
                  className={`text-[11px] font-mono-tabular ${
                    isLight ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  {message.length} / {MAX_COMPLAINT_MESSAGE_LENGTH}
                </span>
              </div>
              <textarea
                id="support-message"
                rows={4}
                required
                maxLength={MAX_COMPLAINT_MESSAGE_LENGTH}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={copy.messagePlaceholder}
                className={`w-full p-3 rounded-lg border text-sm leading-relaxed outline-none resize-y min-h-[112px] ${
                  isLight
                    ? 'bg-slate-50 border-slate-300 text-slate-950 placeholder:text-slate-400 focus:border-slate-900'
                    : 'bg-[#070b12] border-white/14 text-white placeholder:text-slate-500 focus:border-cyan-400'
                }`}
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <p className={`text-xs truncate ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
                {copy.fromLabel}:{' '}
                <span dir="ltr" className="font-mono-tabular">
                  {userEmail}
                </span>
              </p>

              <div className="flex items-center justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className={`h-10 px-4 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    isLight
                      ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                      : 'border-white/15 text-slate-200 hover:bg-white/8'
                  }`}
                >
                  {copy.cancelBtn}
                </button>
                <button
                  type="submit"
                  data-testid="support-submit-btn"
                  disabled={submitting}
                  className="h-10 px-4 rounded-lg text-xs font-display font-bold flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
                  style={{ backgroundColor: theme.accentHex, color: theme.accentFgHex }}
                >
                  {submitting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{submitting ? copy.sendingBtn : copy.sendBtn}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
