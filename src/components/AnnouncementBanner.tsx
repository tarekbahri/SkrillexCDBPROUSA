import React, { useEffect, useState } from 'react';
import { Megaphone, X } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { AppLanguage } from '../i18n/translations';
import { getAppTheme, type AppThemeId } from '../theme/appTheme';

interface AnnouncementBannerProps {
  message: string;
  appTheme: AppThemeId;
  /** Optional admin preview tag when maintenance or edit view is active */
  compact?: boolean;
}

const BANNER_COPY: Record<AppLanguage, { label: string; dismiss: string }> = {
  en: { label: 'Announcement', dismiss: 'Dismiss announcement' },
  ar: { label: 'تنبيه', dismiss: 'إخفاء التنبيه' },
  fr: { label: 'Annonce', dismiss: 'Fermer l’annonce' },
  de: { label: 'Hinweis', dismiss: 'Hinweis schließen' },
};

export const AnnouncementBanner: React.FC<AnnouncementBannerProps> = ({
  message,
  appTheme,
  compact = false,
}) => {
  const { language } = useI18n();
  const copy = BANNER_COPY[language] ?? BANNER_COPY.en;
  const theme = getAppTheme(appTheme);
  const trimmed = message.trim();
  const [dismissedText, setDismissedText] = useState<string | null>(null);

  useEffect(() => {
    if (!trimmed) {
      setDismissedText(null);
    }
  }, [trimmed]);

  if (!trimmed || dismissedText === trimmed) return null;

  const isLight = theme.isLight;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="global-announcement-banner"
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      className={`relative z-40 w-full shrink-0 border-b ${
        compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2 text-xs sm:text-[13px]'
      } ${
        isLight
          ? 'bg-amber-50 border-amber-300/80 text-amber-950'
          : 'bg-[#121622] border-amber-400/30 text-amber-50'
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0 flex-1 justify-center">
          <Megaphone
            className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-amber-700' : 'text-amber-300'}`}
            aria-hidden="true"
          />
          <span
            className={`font-semibold shrink-0 hidden sm:inline ${
              isLight ? 'text-amber-800' : 'text-amber-300'
            }`}
          >
            {copy.label}
          </span>
          <span
            aria-hidden="true"
            className={`hidden sm:inline ${isLight ? 'text-amber-500' : 'text-amber-300/50'}`}
          >
            ·
          </span>
          <p className="truncate sm:whitespace-normal font-medium leading-snug">{trimmed}</p>
        </div>
        <button
          type="button"
          onClick={() => setDismissedText(trimmed)}
          aria-label={copy.dismiss}
          title={copy.dismiss}
          className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
            isLight
              ? 'text-amber-800/75 hover:text-amber-950 hover:bg-amber-200/70'
              : 'text-amber-200/75 hover:text-white hover:bg-white/10'
          }`}
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
