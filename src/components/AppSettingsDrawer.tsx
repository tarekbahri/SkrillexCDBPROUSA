import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  FileText,
  Globe,
  Landmark,
  Music2,
  Palette,
  Play,
  Sliders,
  Sparkles,
  Usb,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { SUPPORTED_LANGUAGES } from '../i18n/translations';
import { APP_THEMES, type AppThemeId } from '../theme/appTheme';
import {
  GRAPHICS_QUALITY_PRESETS,
  type GraphicsQualityTier,
} from '../utils/builderProTools';
import {
  ARENA_FLOOR_PRESETS,
  ARENA_SKY_MOODS,
  type ArenaFloorId,
  type ArenaSkyMoodId,
} from '../types/stage';

export type AppSettingsTab = 'general' | 'audio' | 'guide';

interface AppSettingsDrawerProps {
  open: boolean;
  initialTab?: AppSettingsTab;
  startupSoundEnabled: boolean;
  ambientMusicEnabled: boolean;
  ambientVolume: number;
  autoDjDropMacrosEnabled: boolean;
  onClose: () => void;
  onToggleStartupSound: (next: boolean) => void;
  onPreviewWelcomeSound: () => void;
  onToggleAmbientMusic: (next: boolean) => void;
  onChangeAmbientVolume: (vol: number) => void;
  onToggleAutoDjDrops: (next: boolean) => void;
  onOpenStageSets: () => void;
  onGoToLiveConsole: () => void;
  floorPreset?: ArenaFloorId;
  skyMood?: ArenaSkyMoodId;
  laserOcclusion?: boolean;
  onChangeFloorPreset?: (floor: ArenaFloorId) => void;
  onChangeSkyMood?: (sky: ArenaSkyMoodId) => void;
  onToggleLaserOcclusion?: (next: boolean) => void;
  appTheme?: AppThemeId;
  onChangeAppTheme?: (theme: AppThemeId) => void;
  graphicsQuality?: GraphicsQualityTier;
  onChangeGraphicsQuality?: (tier: GraphicsQualityTier) => void;
  onOpenStagePlot?: () => void;
  onOpenMidi?: () => void;
}

export const AppSettingsDrawer: React.FC<AppSettingsDrawerProps> = ({
  open,
  initialTab = 'general',
  startupSoundEnabled,
  ambientMusicEnabled,
  ambientVolume,
  autoDjDropMacrosEnabled,
  onClose,
  onToggleStartupSound,
  onPreviewWelcomeSound,
  onToggleAmbientMusic,
  onChangeAmbientVolume,
  onToggleAutoDjDrops,
  onOpenStageSets,
  onGoToLiveConsole,
  floorPreset = 'arena_marley',
  skyMood = 'night',
  laserOcclusion = true,
  onChangeFloorPreset,
  onChangeSkyMood,
  onToggleLaserOcclusion,
  appTheme = 'cyber_cyan',
  onChangeAppTheme,
  graphicsQuality = 'medium',
  onChangeGraphicsQuality,
  onOpenStagePlot,
  onOpenMidi,
}) => {
  const { language, setLanguage, t } = useI18n();
  const [activeTab, setActiveTab] = useState<AppSettingsTab>(initialTab);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const tabs: Array<{ id: AppSettingsTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'general', label: t.tabGeneral, icon: Globe },
    { id: 'audio', label: t.tabAudio, icon: Volume2 },
    { id: 'guide', label: t.tabGuide, icon: BookOpen },
  ];

  const guideSteps = [
    { title: t.guideStep1Title, body: t.guideStep1Body },
    { title: t.guideStep2Title, body: t.guideStep2Body },
    { title: t.guideStep3Title, body: t.guideStep3Body },
    { title: t.guideStep4Title, body: t.guideStep4Body },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.settingsTitle}
      className="fixed inset-0 z-50 flex justify-end bg-black/75"
    >
      <div
        className="flex-1"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside className="w-full max-w-md h-full bg-[#090c12] border-l border-white/15 shadow-2xl flex flex-col overflow-hidden safe-area-bottom">
        {/* Drawer Header */}
        <div className="px-4 py-3.5 bg-[#07090e] border-b border-white/10 flex items-center justify-between gap-3 shrink-0 safe-area-header">
          <h2 className="font-display text-base font-bold tracking-wide text-white">
            {t.settingsTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Settings Tabs */}
        <div
          role="tablist"
          aria-label={t.settingsTitle}
          className="px-4 pt-3 pb-2 border-b border-white/10 flex items-center gap-1.5 shrink-0"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-2 px-2.5 rounded-lg border text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
                    : 'bg-[#101520] border-white/10 text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="flex-1 min-h-0 overflow-y-auto console-scroll p-4 flex flex-col gap-4">
          {activeTab === 'general' && (
            <div className="flex flex-col gap-4">
              <div>
                <h3 className="font-display text-sm font-bold text-white">
                  {t.languageLabel}
                </h3>
                <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                  {t.languageHint}
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label={t.languageLabel}>
                {SUPPORTED_LANGUAGES.map((item) => {
                  const active = language === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setLanguage(item.code)}
                      aria-pressed={active}
                      className={`p-2.5 rounded-xl border text-center cursor-pointer transition-colors ${
                        active
                          ? 'bg-cyan-500/20 border-cyan-400 text-white'
                          : 'bg-[#101520] border-white/12 text-slate-300 hover:border-white/30'
                      }`}
                    >
                      <div className="font-display text-sm font-bold">
                        {item.shortLabel}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                        {item.nativeName}
                      </div>
                    </button>
                  );
                })}
              </div>

              {onChangeAppTheme && (
                <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
                  <h3 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                    <span>{language === 'ar' ? 'ثيم الواجهة' : language === 'fr' ? 'Thème du studio' : language === 'de' ? 'Studio-Design' : 'Studio Theme'}</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5" role="group" aria-label="Studio Theme">
                    {APP_THEMES.map((themeItem) => {
                      const active = themeItem.id === appTheme;
                      const label = language === 'ar' ? themeItem.labelAr : themeItem.label;
                      return (
                        <button
                          key={themeItem.id}
                          type="button"
                          onClick={() => onChangeAppTheme(themeItem.id)}
                          aria-pressed={active}
                          className={`p-2 rounded-lg border text-left cursor-pointer flex items-center gap-2 transition-colors ${
                            active
                              ? 'bg-cyan-500/20 border-cyan-400 text-white'
                              : 'bg-[#101520] border-white/12 text-slate-300 hover:border-white/30'
                          }`}
                        >
                          <span
                            className="w-5 h-5 rounded-full border border-white/30 shrink-0"
                            style={{ background: themeItem.swatch }}
                          />
                          <span className="text-[11px] font-display font-bold truncate">
                            {label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {onChangeGraphicsQuality && (
                <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-bold text-white flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span>
                        {language === 'ar'
                          ? 'جودة الرسوميات 3D'
                          : language === 'fr'
                          ? 'Qualité graphique 3D'
                          : language === 'de'
                          ? '3D-Grafikqualität'
                          : '3D Graphics Quality'}
                      </span>
                    </h3>
                    <span className="text-[10px] font-mono-tabular uppercase text-slate-400">
                      {graphicsQuality}
                    </span>
                  </div>
                  <div
                    className="grid grid-cols-3 gap-1.5"
                    role="group"
                    aria-label="3D Graphics Quality"
                  >
                    {(['low', 'medium', 'ultra'] as GraphicsQualityTier[]).map((tier) => {
                      const preset = GRAPHICS_QUALITY_PRESETS[tier];
                      const active = graphicsQuality === tier;
                      return (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => onChangeGraphicsQuality(tier)}
                          aria-pressed={active}
                          className={`p-2 rounded-lg border text-center cursor-pointer transition-colors flex flex-col items-center gap-0.5 ${
                            active
                              ? 'bg-amber-500/20 border-amber-400 text-white'
                              : 'bg-[#101520] border-white/12 text-slate-300 hover:border-white/30'
                          }`}
                        >
                          <span className="font-display text-xs font-bold">
                            {language === 'ar' ? preset.labelAr : preset.label}
                          </span>
                          <span className="text-[9.5px] text-slate-400 leading-tight">
                            {tier === 'low'
                              ? language === 'ar'
                                ? 'سريع'
                                : 'Max FPS'
                              : tier === 'medium'
                              ? language === 'ar'
                                ? 'ضباب + توازن'
                                : 'Fog + Bloom'
                              : language === 'ar'
                              ? 'ظلال + ضباب'
                              : 'Shadows + Fog'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {(onOpenStagePlot || onOpenMidi) && (
                <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-1.5">
                  {onOpenStagePlot && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenStagePlot();
                      }}
                      className="p-2 rounded-lg bg-[#101520] hover:bg-cyan-500/15 border border-white/12 hover:border-cyan-400/50 text-slate-200 text-[11px] font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      <span className="truncate">
                        {language === 'ar' ? 'مخطط المسرح PDF' : 'Stage Plot / PDF'}
                      </span>
                    </button>
                  )}
                  {onOpenMidi && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenMidi();
                      }}
                      className="p-2 rounded-lg bg-[#101520] hover:bg-violet-500/15 border border-white/12 hover:border-violet-400/50 text-slate-200 text-[11px] font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Usb className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                      <span className="truncate">
                        {language === 'ar' ? 'كونترولر MIDI' : 'USB MIDI Setup'}
                      </span>
                    </button>
                  )}
                </div>
              )}

              {onChangeFloorPreset && (
                <div className="pt-3 border-t border-white/10 flex flex-col gap-2.5">
                  <h3 className="font-display text-sm font-bold text-white">
                    Arena Floor Surface
                  </h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ARENA_FLOOR_PRESETS.map((preset) => {
                      const active = preset.id === floorPreset;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onChangeFloorPreset(preset.id)}
                          aria-pressed={active}
                          className={`p-2 rounded-lg border text-left cursor-pointer flex items-center gap-2 transition-colors ${
                            active
                              ? 'bg-cyan-500/20 border-cyan-400 text-white'
                              : 'bg-[#101520] border-white/12 text-slate-300 hover:border-white/30'
                          }`}
                        >
                          <span
                            className="w-5 h-5 rounded border border-white/25 shrink-0"
                            style={{ background: preset.swatch }}
                          />
                          <span className="text-[11px] font-display font-bold truncate">
                            {preset.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {onChangeSkyMood && (
                <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
                  <h3 className="font-display text-sm font-bold text-white">
                    Sky Atmosphere
                  </h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ARENA_SKY_MOODS.map((mood) => {
                      const active = mood.id === skyMood;
                      return (
                        <button
                          key={mood.id}
                          type="button"
                          onClick={() => onChangeSkyMood(mood.id)}
                          aria-pressed={active}
                          className={`p-2 rounded-lg border text-left cursor-pointer flex items-center gap-2 transition-colors ${
                            active
                              ? 'bg-violet-500/25 border-violet-400 text-white'
                              : 'bg-[#101520] border-white/12 text-slate-300 hover:border-white/30'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-sm border border-white/30 shrink-0"
                            style={{ background: mood.swatch }}
                          />
                          <span className="text-[11px] font-semibold truncate">{mood.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {onToggleLaserOcclusion && (
                <div className="p-3 rounded-xl bg-[#0e131d] border border-white/12 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-display font-bold text-white">
                      Laser Solid Occlusion
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400 leading-snug">
                      Stop laser beams on solid stages, LED walls, scenic &amp; floor with glowing hit-spots.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={laserOcclusion}
                    aria-label="Laser Solid Occlusion"
                    onClick={() => onToggleLaserOcclusion(!laserOcclusion)}
                    className={`px-3 py-1.5 rounded-lg border text-[11px] font-display font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      laserOcclusion
                        ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                        : 'bg-[#171c28] border-white/15 text-slate-300'
                    }`}
                  >
                    {laserOcclusion ? t.on : t.off}
                  </button>
                </div>
              )}

              <p className="text-[11px] text-slate-400 pt-2 border-t border-white/10">
                {t.defaultStartupHint}
              </p>
            </div>
          )}

          {activeTab === 'audio' && (
            <div className="flex flex-col gap-4">
              {/* Startup Sound & Voice Toggle */}
              <div className="p-3.5 rounded-xl bg-[#0e131d] border border-white/12 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-display font-bold text-white">
                      {t.startupSoundLabel}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                      {t.startupSoundDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={startupSoundEnabled}
                    aria-label={t.startupSoundLabel}
                    onClick={() => onToggleStartupSound(!startupSoundEnabled)}
                    className={`px-3 py-1.5 rounded-lg border text-[11px] font-display font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      startupSoundEnabled
                        ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                        : 'bg-[#171c28] border-white/15 text-slate-300'
                    }`}
                  >
                    {startupSoundEnabled ? t.on : t.off}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onPreviewWelcomeSound}
                  className="self-start px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/45 text-cyan-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{t.testWelcomeBtn}</span>
                </button>
              </div>

              {/* Ambient Builder Lo-Fi Music */}
              <div className="p-3.5 rounded-xl bg-[#0e131d] border border-white/12 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-display font-bold text-white flex items-center gap-1.5">
                      <Music2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      <span>{t.ambientSettingLabel}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                      {t.ambientSettingDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={ambientMusicEnabled}
                    aria-label={t.ambientSettingLabel}
                    onClick={() => onToggleAmbientMusic(!ambientMusicEnabled)}
                    className={`px-3 py-1.5 rounded-lg border text-[11px] font-display font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      ambientMusicEnabled
                        ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                        : 'bg-[#171c28] border-white/15 text-slate-300'
                    }`}
                  >
                    {ambientMusicEnabled ? t.on : t.off}
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-slate-300 whitespace-nowrap">
                    {t.ambientVolumeLabel}
                  </span>
                  <input
                    type="range"
                    aria-label={t.ambientVolumeLabel}
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={ambientVolume}
                    onChange={(e) => onChangeAmbientVolume(Number(e.target.value))}
                    className="flex-1 h-1.5 accent-cyan-400 cursor-pointer"
                  />
                  <span className="font-mono-tabular text-[11px] font-bold text-cyan-300 w-9 text-right">
                    {Math.round(ambientVolume * 100)}%
                  </span>
                </div>

                <p className="text-[11px] text-slate-400">
                  {t.ambientLiveNote}
                </p>
              </div>

              {/* Auto-DJ Drop Macros Default */}
              <div className="p-3.5 rounded-xl bg-[#0e131d] border border-white/12 flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-display font-bold text-white flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                    <span>{t.autoDjSettingLabel}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
                    {t.autoDjSettingDesc}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={autoDjDropMacrosEnabled}
                  aria-label={t.autoDjSettingLabel}
                  onClick={() => onToggleAutoDjDrops(!autoDjDropMacrosEnabled)}
                  className={`px-3 py-1.5 rounded-lg border text-[11px] font-display font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    autoDjDropMacrosEnabled
                      ? 'bg-emerald-500 border-emerald-300 text-slate-950'
                      : 'bg-[#171c28] border-white/15 text-slate-300'
                  }`}
                >
                  {autoDjDropMacrosEnabled ? t.on : t.off}
                </button>
              </div>
            </div>
          )}

          {activeTab === 'guide' && (
            <div className="flex flex-col gap-3">
              <div>
                <h3 className="font-display text-sm font-bold text-white">
                  {t.guideTitle}
                </h3>
                <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                  {t.guideIntro}
                </p>
              </div>

              <div className="flex flex-col gap-2.5">
                {guideSteps.map((step) => (
                  <div
                    key={step.title}
                    className="p-3 rounded-xl bg-[#0e131d] border border-white/10"
                  >
                    <div className="font-display text-xs font-bold text-cyan-200">
                      {step.title}
                    </div>
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                      {step.body}
                    </p>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenStageSets();
                  }}
                  className="flex-1 py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Landmark className="w-3.5 h-3.5" />
                  <span>{t.guideOpenSetsBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onGoToLiveConsole();
                  }}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#141925] hover:bg-white/10 border border-white/15 text-slate-100 text-xs font-display font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Sliders className="w-3.5 h-3.5 text-amber-300" />
                  <span>{t.guideGoLiveBtn}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
