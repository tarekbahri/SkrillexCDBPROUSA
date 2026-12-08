import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Film,
  FolderOpen,
  Globe,
  Hammer,
  Landmark,
  LogOut,
  Palette,
  Settings,
  Share2,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { SUPPORTED_LANGUAGES, type AppLanguage } from '../i18n/translations';
import { APP_THEMES, getAppTheme, type AppThemeId } from '../theme/appTheme';
import type { StageTemplateId } from '../stage/stageTemplates';
import type { SavedStageProject, VoxelBlock } from '../types/stage';
import { PromoShowreelPlayer } from './PromoShowreelPlayer';
import { computeHomeStudioRigSummary, HOME_QUICK_PRESETS } from './homeSummaryHelpers';
import { AUTH_COPY } from './authCopy';

interface HomeDashboardModalProps {
  open: boolean;
  onClose: () => void;
  onEnterBuilder: () => void;
  onEnterFxSetup?: () => void;
  onOpenTimecodeTimeline?: () => void;
  onOpenStageSets: () => void;
  onQuickLoadTemplate?: (templateId: StageTemplateId) => void;
  onResumeSavedProject?: (project: SavedStageProject) => void;
  onEnterLiveConsole: () => void;
  onOpenUserGuide: () => void;
  onOpenSettings: () => void;
  onShareStageLink?: () => void;
  shareCopied?: boolean;
  appTheme: AppThemeId;
  onChangeAppTheme: (theme: AppThemeId) => void;
  blocks?: readonly VoxelBlock[];
  blockCount?: number;
  savedProjects?: readonly SavedStageProject[];
  userEmail?: string;
  isSigningOut?: boolean;
  onLogout?: () => void;
}

export const HomeDashboardModal: React.FC<HomeDashboardModalProps> = ({
  open,
  onClose,
  onEnterBuilder,
  onEnterFxSetup,
  onOpenTimecodeTimeline,
  onOpenStageSets,
  onQuickLoadTemplate,
  onResumeSavedProject,
  onEnterLiveConsole,
  onOpenUserGuide,
  onOpenSettings,
  onShareStageLink,
  shareCopied = false,
  appTheme,
  onChangeAppTheme,
  blocks = [],
  blockCount,
  savedProjects = [],
  userEmail,
  isSigningOut = false,
  onLogout,
}) => {
  const { language, setLanguage, t } = useI18n();
  const authCopy = AUTH_COPY[language] ?? AUTH_COPY.en;

  const rigSummary = useMemo(() => computeHomeStudioRigSummary(blocks), [blocks]);

  if (!open) return null;

  const effectiveBlockCount = blockCount ?? rigSummary.blockCount;
  const theme = getAppTheme(appTheme);
  const isLight = theme.isLight;
  const isAr = language === 'ar';

  const latestSavedProject = savedProjects.length > 0 ? savedProjects[0] : null;

  const modeCards = [
    {
      id: 'builder',
      num: '01',
      title: t.card1Title.replace(/^\d+\.\s*/, ''),
      desc: t.card1Desc,
      action: t.card1Action,
      icon: Hammer,
      primary: true,
      onClick: onEnterBuilder,
    },
    {
      id: 'fx_setup',
      num: '02',
      title:
        language === 'ar'
          ? 'إعداد الليزر والأجهزة'
          : language === 'fr'
          ? 'Calibrage FX & Rig'
          : language === 'de'
          ? 'FX- & Rig-Setup'
          : 'FX & Rig Setup',
      desc:
        language === 'ar'
          ? 'عاير تناظر الأشعة والمرايا العاكسة، فعّل إيقاف الليزر على الجماد، وزّع DMX وارفع فيديو LED.'
          : language === 'fr'
          ? 'Alignez la symétrie des faisceaux, réglez l’occlusion solide, le patch DMX et vos vidéos LED.'
          : language === 'de'
          ? 'Richte Strahl-Symmetrie, Solid-Stop-Okklusion, DMX-Patch und LED-Videoloops präzise aus.'
          : 'Align beam symmetry, solid-stop laser occlusion, bounce mirrors, DMX patches & LED video loops.',
      action:
        language === 'ar'
          ? 'افتح المعايرة'
          : language === 'fr'
          ? 'Ouvrir FX Setup'
          : language === 'de'
          ? 'FX Setup öffnen'
          : 'Open FX Setup',
      icon: Sparkles,
      primary: false,
      onClick: onEnterFxSetup ?? onEnterBuilder,
    },
    {
      id: 'timecode',
      num: '03',
      title:
        language === 'ar'
          ? 'تايم لاين العرض Timecode'
          : language === 'fr'
          ? 'Timeline Show Timecode'
          : language === 'de'
          ? 'Timecode-Show-Timeline'
          : 'Timecode Show Timeline',
      desc:
        language === 'ar'
          ? 'مونتاج احترافي يشبه CapCut: عدّل خصائص كل جهاز وليزر ونار وكاميرا على مسارات الإيقاع.'
          : language === 'fr'
          ? 'Montage multipiste style CapCut : programmez couleurs, motifs laser, pyro et caméras au rythme.'
          : language === 'de'
          ? 'CapCut-ähnliche Mehrspur-Timeline: Programmiere Licht, Laser-Motive, Pyro & Kameras exakt im Takt.'
          : 'CapCut-style multi-track show editor: sculpt fixture colors, laser motifs, pyro bursts & camera cues.',
      action:
        language === 'ar'
          ? 'افتح التايم لاين'
          : language === 'fr'
          ? 'Ouvrir la Timeline'
          : language === 'de'
          ? 'Timeline öffnen'
          : 'Open Timecode',
      icon: Film,
      primary: false,
      onClick: onOpenTimecodeTimeline ?? onEnterLiveConsole,
    },
    {
      id: 'console',
      num: '04',
      title: t.card3Title.replace(/^\d+\.\s*/, ''),
      desc: t.card3Desc,
      action: t.card3Action,
      icon: Sliders,
      primary: false,
      onClick: onEnterLiveConsole,
    },
  ];

  const shareLabel = shareCopied
    ? isAr
      ? 'تم نسخ الرابط!'
      : 'Link Copied!'
    : isAr
    ? 'مشاركة رابط المسرح'
    : language === 'fr'
    ? 'Partager le lien'
    : language === 'de'
    ? 'Bühnen-Link teilen'
    : 'Share Stage Link';

  const themeHeading = isAr
    ? 'المظهر'
    : language === 'fr'
    ? 'Thème'
    : language === 'de'
    ? 'Design'
    : 'Theme';

  const backToStageLabel: Record<AppLanguage, string> = {
    en: 'Back to Stage',
    fr: 'Retour Scène',
    de: 'Zur Bühne',
    ar: 'العودة للمسرح',
  };

  const pickModePrompt: Record<AppLanguage, string> = {
    en: 'Choose a studio workflow to begin',
    fr: 'Choisissez un espace de travail pour démarrer',
    de: 'Wähle einen Studio-Workflow zum Starten',
    ar: 'اختر وضع العمل للبدء مباشرة',
  };

  const primaryCtaLabel =
    effectiveBlockCount > 0
      ? isAr
        ? 'استكمال المسرح الحالي'
        : language === 'fr'
        ? 'Continuer la scène'
        : language === 'de'
        ? 'Aktuelle Bühne fortsetzen'
        : 'Continue Current Stage'
      : t.enterStudioCta;

  const quickLaunchLabel: Record<AppLanguage, string> = {
    en: 'Quick-Launch Stage Presets',
    fr: 'Lancement Rapide de Scènes',
    de: 'Schnellstart Bühnen-Presets',
    ar: 'تشغيل سريع لمسارح جاهزة',
  };

  const allSetsLabel: Record<AppLanguage, string> = {
    en: 'All 14 Sets',
    fr: '14 Scènes',
    de: 'Alle 14 Sets',
    ar: 'كل الـ 14 مسرح',
  };

  const resumeLabel: Record<AppLanguage, string> = {
    en: 'Resume:',
    fr: 'Reprendre :',
    de: 'Fortsetzen:',
    ar: 'استكمال:',
  };

  const fixturesWord: Record<AppLanguage, string> = {
    en: 'fixtures',
    fr: 'projecteurs',
    de: 'Geräte',
    ar: 'جهاز نشط',
  };

  const savedWord: Record<AppLanguage, string> = {
    en: 'saved',
    fr: 'sauvegardés',
    de: 'gespeichert',
    ar: 'مشاريع محفوظة',
  };

  const presetsReadyWord: Record<AppLanguage, string> = {
    en: '14 presets',
    fr: '14 préréglages',
    de: '14 Presets',
    ar: '14 مسرحاً جاهزاً',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.homeTitle}
      className="fixed inset-0 z-40 flex flex-col overflow-hidden"
      style={{
        backgroundColor: theme.bgHex,
        color: isLight ? '#0f172a' : '#f1f5f9',
      }}
    >
      {/* Top Studio Header Bar */}
      <header
        className="w-full shrink-0 border-b px-4 sm:px-8 py-3 safe-area-header"
        style={{
          backgroundColor: theme.panelHex,
          borderColor: isLight ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.09)',
        }}
      >
        <div className="max-w-7xl mx-auto flex flex-wrap lg:flex-nowrap items-center justify-between gap-2.5 sm:gap-3">
          {/* Brand Wordmark */}
          <div className="order-1 flex items-center gap-3 min-w-0">
            <span
              className="font-display text-xl sm:text-2xl font-bold tracking-wider whitespace-nowrap"
              dir="ltr"
              style={{ color: isLight ? '#0f172a' : '#ffffff' }}
            >
              CDB<span style={{ color: theme.accentHex }}>PRO</span>
            </span>
            <span
              className={`hidden md:inline text-xs truncate ${
                isLight ? 'text-slate-600' : 'text-slate-400'
              }`}
            >
              {t.homeTitle}
            </span>
          </div>

          {/* Theme Swatches + Language Switcher */}
          <div className="order-3 sm:order-2 w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2 sm:gap-3 sm:ms-auto">
            {/* 5-Theme Selector */}
            <div
              role="group"
              aria-label={themeHeading}
              className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border ${
                isLight ? 'bg-slate-100 border-slate-300' : 'bg-white/5 border-white/12'
              }`}
            >
              <Palette
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: theme.accentHex }}
              />
              <span
                className={`hidden md:inline text-[11px] font-medium me-1 ${
                  isLight ? 'text-slate-600' : 'text-slate-300'
                }`}
              >
                {themeHeading}
              </span>
              {APP_THEMES.map((item) => {
                const active = item.id === appTheme;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeAppTheme(item.id)}
                    aria-pressed={active}
                    aria-label={isAr ? item.labelAr : item.label}
                    title={isAr ? item.labelAr : item.label}
                    className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${
                      active
                        ? 'scale-110 ring-2 ring-offset-1'
                        : 'opacity-75 hover:opacity-100 hover:scale-105'
                    }`}
                    style={{
                      background: item.swatch,
                      border: '1px solid rgba(255,255,255,0.4)',
                      boxShadow: active ? `0 0 0 2px ${item.accentHex}` : undefined,
                    }}
                  />
                );
              })}
            </div>

            {/* EN / FR / DE / AR Language Selector */}
            <div
              role="group"
              aria-label={t.languageLabel}
              className={`flex items-center gap-0.5 p-0.5 rounded-lg border ${
                isLight ? 'bg-slate-100 border-slate-300' : 'bg-white/5 border-white/12'
              }`}
            >
              <Globe
                className="w-3.5 h-3.5 mx-1 sm:mx-1.5 shrink-0"
                style={{ color: theme.accentHex }}
              />
              {SUPPORTED_LANGUAGES.map((item) => {
                const active = language === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setLanguage(item.code)}
                    aria-pressed={active}
                    aria-label={`${item.nativeName} (${item.shortLabel})`}
                    className={`px-1.5 sm:px-2 py-1 rounded-md text-[11px] font-display font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'shadow-sm'
                        : isLight
                        ? 'text-slate-600 hover:text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    style={
                      active
                        ? { backgroundColor: theme.accentHex, color: theme.accentFgHex }
                        : undefined
                    }
                  >
                    {item.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Settings + Clear Back-to-Stage Workspace Control */}
          <div className="order-2 sm:order-3 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={t.quickSettings}
              className={`h-9 px-2.5 sm:px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                isLight
                  ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
                  : 'bg-white/5 hover:bg-white/12 border-white/12 text-slate-200'
              }`}
            >
              <Settings className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accentHex }} />
              <span className="hidden sm:inline">{t.quickSettings}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label={backToStageLabel[language]}
              className={`h-9 px-2.5 sm:px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                isLight
                  ? 'bg-slate-200/80 hover:bg-slate-300 border-slate-300 text-slate-800'
                  : 'bg-white/8 hover:bg-white/16 border-white/12 text-slate-200 hover:text-white'
              }`}
            >
              <ArrowLeft className={`w-3.5 h-3.5 shrink-0 ${isAr ? 'rotate-180' : ''}`} />
              <span>{backToStageLabel[language]}</span>
            </button>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                disabled={isSigningOut}
                title={
                  userEmail
                    ? `${authCopy.signedInAs} ${userEmail} — ${authCopy.logoutLabel}`
                    : authCopy.logoutLabel
                }
                aria-label={authCopy.logoutLabel}
                className={`h-9 px-2.5 sm:px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 whitespace-nowrap transition-colors ${
                  isLight
                    ? 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'
                    : 'bg-rose-500/12 hover:bg-rose-500/25 border-rose-500/35 text-rose-200 hover:text-white'
                }`}
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">
                  {isSigningOut ? authCopy.logoutBusyLabel : authCopy.logoutLabel}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Scrollable Content Container */}
      <div className="flex-1 min-h-0 overflow-y-auto console-scroll">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 sm:py-5 flex flex-col gap-4">
          {/* Dominant Focal Anchor: All-Inclusive 6-Chapter Promo Showreel */}
          <PromoShowreelPlayer language={language} accentHex={theme.accentHex} />

          {/* Section Heading + Single Primary CTA */}
          <div
            className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-3 border-b"
            style={{
              borderColor: isLight ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.09)',
            }}
          >
            <div>
              <h1
                className="font-display text-xl sm:text-2xl font-bold tracking-tight"
                style={{ color: isLight ? '#0f172a' : '#ffffff' }}
              >
                {pickModePrompt[language]}
              </h1>
              <p
                className={`mt-1 text-xs sm:text-sm max-w-3xl ${
                  isLight ? 'text-slate-600' : 'text-slate-400'
                }`}
              >
                {t.homeSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={onEnterBuilder}
              className="px-5 py-2.5 rounded-lg font-display text-sm font-bold tracking-wide flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
              style={{
                backgroundColor: theme.accentHex,
                color: theme.accentFgHex,
              }}
            >
              <span>{primaryCtaLabel}</span>
              <ArrowRight className={`w-4 h-4 shrink-0 ${isAr ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {/* 4 Equal-Height Core Studio Workflows */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {modeCards.map((card) => {
              const Icon = card.icon;
              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={card.onClick}
                  className={`group h-full p-4 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                    isAr ? 'text-right' : 'text-left'
                  }`}
                  style={{
                    backgroundColor: theme.panelHex,
                    borderColor: card.primary
                      ? theme.accentHex
                      : isLight
                      ? 'rgba(15,23,42,0.12)'
                      : 'rgba(255,255,255,0.1)',
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Icon className="w-5 h-5 shrink-0" style={{ color: theme.accentHex }} />
                      <span
                        className={`text-xs font-mono-tabular ${
                          isLight ? 'text-slate-500' : 'text-slate-500'
                        }`}
                      >
                        {card.num}
                      </span>
                    </div>
                    <h2
                      className="mt-3 font-display text-base font-bold"
                      style={{ color: isLight ? '#0f172a' : '#ffffff' }}
                    >
                      {card.title}
                    </h2>
                    <p
                      className={`mt-1.5 text-xs leading-relaxed ${
                        isLight ? 'text-slate-600' : 'text-slate-400'
                      }`}
                    >
                      {card.desc}
                    </p>
                  </div>
                  <div
                    className="flex items-center gap-1.5 text-xs font-display font-bold pt-1"
                    style={{ color: theme.accentHex }}
                  >
                    <span>{card.action}</span>
                    <ArrowRight
                      className={`w-3.5 h-3.5 transition-transform ${
                        isAr
                          ? 'rotate-180 group-hover:-translate-x-0.5'
                          : 'group-hover:translate-x-0.5'
                      }`}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick-Launch Stage Presets & Saved Project Strip (Single Flat Elevation) */}
          <div
            className="px-4 py-3 rounded-xl border flex flex-wrap items-center justify-between gap-3"
            style={{
              backgroundColor: theme.panelHex,
              borderColor: isLight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.1)',
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-xs font-display font-bold me-1 ${
                  isLight ? 'text-slate-700' : 'text-slate-300'
                }`}
              >
                {quickLaunchLabel[language]}
              </span>

              {HOME_QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    onQuickLoadTemplate ? onQuickLoadTemplate(preset.id) : onOpenStageSets()
                  }
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    isLight
                      ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-800'
                      : 'bg-white/5 hover:bg-white/12 border-white/12 text-slate-200 hover:text-white'
                  }`}
                >
                  {preset.label[language]}
                </button>
              ))}

              <button
                type="button"
                onClick={onOpenStageSets}
                className="px-2.5 py-1.5 rounded-lg text-xs font-display font-bold cursor-pointer hover:underline whitespace-nowrap"
                style={{ color: theme.accentHex }}
              >
                {allSetsLabel[language]}
              </button>
            </div>

            {latestSavedProject && onResumeSavedProject && (
              <button
                type="button"
                onClick={() => onResumeSavedProject(latestSavedProject)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                  isLight
                    ? 'bg-white hover:bg-slate-100 border-slate-300 text-slate-800'
                    : 'bg-white/6 hover:bg-white/12 border-white/15 text-slate-100'
                }`}
              >
                <FolderOpen className="w-3.5 h-3.5 shrink-0" style={{ color: theme.accentHex }} />
                <span>{resumeLabel[language]}</span>
                <span className="truncate max-w-[160px] font-bold">
                  {latestSavedProject.name}
                </span>
              </button>
            )}
          </div>

          {/* Secondary Utility Links & Real Rig Telemetry Summary (Unboxed Hairline) */}
          <div
            className="pt-3 border-t flex flex-wrap items-center justify-between gap-3 text-xs"
            style={{
              borderColor: isLight ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.08)',
            }}
          >
            <div className="flex flex-wrap items-center gap-4 sm:gap-6">
              <button
                type="button"
                onClick={onOpenStageSets}
                className={`flex items-center gap-1.5 font-semibold cursor-pointer hover:underline ${
                  isLight ? 'text-slate-700 hover:text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Landmark className="w-3.5 h-3.5" style={{ color: theme.accentHex }} />
                <span>{t.card2Action}</span>
              </button>

              <button
                type="button"
                onClick={onOpenUserGuide}
                className={`flex items-center gap-1.5 font-semibold cursor-pointer hover:underline ${
                  isLight ? 'text-slate-700 hover:text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" style={{ color: theme.accentHex }} />
                <span>{t.quickGuide}</span>
              </button>

              {onShareStageLink && (
                <button
                  type="button"
                  onClick={onShareStageLink}
                  disabled={effectiveBlockCount === 0}
                  className={`flex items-center gap-1.5 font-semibold cursor-pointer hover:underline disabled:opacity-40 disabled:cursor-not-allowed ${
                    isLight ? 'text-slate-700 hover:text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Share2 className="w-3.5 h-3.5" style={{ color: theme.accentHex }} />
                  <span>{shareLabel}</span>
                </button>
              )}
            </div>

            <span
              className={`font-mono-tabular ${isLight ? 'text-slate-600' : 'text-slate-400'}`}
            >
              {effectiveBlockCount > 0
                ? `${effectiveBlockCount} ${t.items} · ${rigSummary.poweredFixtureCount} ${fixturesWord[language]} · ${rigSummary.totalKwLabel}`
                : `${presetsReadyWord[language]} · ${savedProjects.length} ${savedWord[language]}`}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
