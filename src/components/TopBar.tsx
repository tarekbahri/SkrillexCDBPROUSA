import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  ChevronDown,
  Clock,
  Download,
  FileText,
  FolderOpen,
  Hammer,
  Headphones,
  Home,
  Loader2,
  LogOut,
  MessageSquarePlus,
  Music,
  Music2,
  Pause,
  Play,
  Power,
  Save,
  Settings,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Square,
  Usb,
  Video,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import type { AppMode, AudioStatus } from '../types/stage';
import type { DualConnectionStatus, DualScreenRole } from '../sync/DualScreenPeer';
import { formatRecordingClock } from '../utils/showRecorder';
import { PWAInstallButton } from './PWAInstallButton';
import { AUTH_COPY } from './authCopy';

interface TopBarProps {
  mode: AppMode;
  masterPower: boolean;
  onTogglePower: () => void;
  onChangeMode: (mode: AppMode) => void;
  dualRole: DualScreenRole;
  dualStatus: DualConnectionStatus;
  dualRoomCode: string;
  onOpenDualScreen: () => void;
  onOpenSaveProject: () => void;
  onOpenLoadProject: () => void;
  onDownloadSingleHtml: () => void;
  isPackagingZip: boolean;
  onDownloadSourceZip: () => void;
  audioStatus: AudioStatus;
  onUploadMusic: (file: File) => void;
  onToggleAudioPlayPause: () => void;
  onStopAudio: () => void;
  djBrandText: string;
  onChangeDjBrand: (text: string) => void;
  ambientMusicEnabled: boolean;
  ambientVolume: number;
  onToggleAmbientMusic: () => void;
  onChangeAmbientVolume: (vol: number) => void;
  onOpenHome: () => void;
  onOpenSettings: () => void;
  // Pro Suite Tools
  onOpenTimeline?: () => void;
  timelineOpen?: boolean;
  onOpenStagePlot?: () => void;
  onOpenRecorder?: () => void;
  onOpenMidi?: () => void;
  midiConnectedCount?: number;
  isRecording?: boolean;
  recordingSeconds?: number;
  onStopRecording?: () => void;
  // Auth & Admin / Support
  userEmail?: string;
  isSigningOut?: boolean;
  onLogout?: () => void;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
  onOpenSupport?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  masterPower,
  onTogglePower,
  onChangeMode,
  dualRole,
  dualStatus,
  dualRoomCode,
  onOpenDualScreen,
  onOpenSaveProject,
  onOpenLoadProject,
  onDownloadSingleHtml,
  isPackagingZip,
  onDownloadSourceZip,
  audioStatus,
  onUploadMusic,
  onToggleAudioPlayPause,
  onStopAudio,
  djBrandText,
  onChangeDjBrand,
  ambientMusicEnabled,
  ambientVolume,
  onToggleAmbientMusic,
  onChangeAmbientVolume,
  onOpenHome,
  onOpenSettings,
  onOpenTimeline,
  timelineOpen = false,
  onOpenStagePlot,
  onOpenRecorder,
  onOpenMidi,
  midiConnectedCount = 0,
  isRecording = false,
  recordingSeconds = 0,
  onStopRecording,
  userEmail,
  isSigningOut = false,
  onLogout,
  isAdmin = false,
  onOpenAdmin,
  onOpenSupport,
}) => {
  const { t, language } = useI18n();
  const authCopy = AUTH_COPY[language] ?? AUTH_COPY.en;
  const isAr = language === 'ar';
  const isDualActive = dualRole !== 'none';
  const musicInputRef = useRef<HTMLInputElement | null>(null);
  const [proMenuOpen, setProMenuOpen] = useState(false);

  useEffect(() => {
    if (!proMenuOpen) return;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setProMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [proMenuOpen]);

  const handleMusicFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUploadMusic(file);
    e.target.value = '';
  };

  const hasAudioTrack = audioStatus.source === 'file' && Boolean(audioStatus.trackName);

  return (
    <header className="relative z-30 w-full bg-[#08090d] border-b border-white/10 shrink-0 safe-area-header">
      <div className="h-10 sm:h-11 flex flex-nowrap items-center">
        {/* Pinned Global Far-Left HOME Button (never scrolled away or cropped on mobile) */}
        <div className="pl-2 pr-1.5 h-full flex items-center shrink-0 border-r border-white/10 bg-[#08090d]">
          <button
            type="button"
            onClick={onOpenHome}
            title={t.homeBtn}
            aria-label={t.homeBtn}
            className="flex items-center gap-1 px-2 h-7 rounded-md text-[11px] font-display font-bold tracking-wide bg-cyan-500/18 hover:bg-cyan-500/32 border border-cyan-400/55 text-cyan-100 hover:text-white cursor-pointer whitespace-nowrap shrink-0 transition-colors shadow-[0_0_10px_rgba(34,211,238,0.16)]"
          >
            <Home className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span className="uppercase">{t.homeBtn}</span>
          </button>
        </div>

        {/* Scrollable Inner Navigation & Tool Strip */}
        <div className="flex-1 min-w-0 h-full px-2 flex flex-nowrap items-center justify-between gap-1.5 overflow-x-auto whitespace-nowrap no-scrollbar">
          {/* Brand Wordmark + Custom DJ Artist Branding */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="font-display text-sm sm:text-base font-bold tracking-wider text-white whitespace-nowrap">
              BEYOND<span className="text-cyan-400">3D</span>
            </span>
            <div
              title="Custom DJ Name / Logo Text (renders on DJ Booth, LogoLas 24 & LED Video Wall)"
              className="flex items-center gap-1 px-1.5 h-6.5 rounded-md bg-[#11141c] border border-amber-400/30 focus-within:border-amber-400"
            >
              <Headphones className="w-3 h-3 text-amber-300 shrink-0" />
              <input
                type="text"
                maxLength={18}
                value={djBrandText}
                onChange={(e) => onChangeDjBrand(e.target.value)}
                placeholder="DJ Brand"
                aria-label="DJ Name or Logo Text"
                className="w-14 sm:w-16 2xl:w-24 bg-transparent text-[11px] font-display font-bold tracking-wider text-white placeholder:text-slate-500 outline-none"
              />
            </div>
          </div>

      {/* 3-Mode Workflow Bar + Master Power Button */}
      <div className="flex items-center gap-1.5 shrink-0">
        <nav
          aria-label="3-Mode Workflow Navigation"
          className="flex items-center p-0.5 bg-[#111319] border border-white/10 rounded-lg shrink-0 gap-0.5"
        >
          <button
            type="button"
            onClick={() => onChangeMode('builder')}
            title={t.navBuilder}
            className={`flex items-center gap-1 px-1.5 2xl:px-2 h-7 rounded-md text-[11px] font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'builder'
                ? 'bg-cyan-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Hammer className="w-3 h-3 shrink-0" />
            <span>{t.navBuilder}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeMode('fx_setup')}
            title={t.navFxSetup}
            className={`flex items-center gap-1 px-1.5 2xl:px-2 h-7 rounded-md text-[11px] font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'fx_setup'
                ? 'bg-violet-500 text-white shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Wrench className="w-3 h-3 shrink-0" />
            <span>{t.navFxSetup}</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeMode('console')}
            title={t.navLiveConsole}
            className={`flex items-center gap-1 px-1.5 2xl:px-2 h-7 rounded-md text-[11px] font-semibold tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === 'console'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sliders className="w-3 h-3 shrink-0" />
            <span>{t.navLiveConsole}</span>
          </button>
        </nav>

        {/* Master Power Switch (POWER ON / BLACKOUT) */}
        <button
          type="button"
          onClick={onTogglePower}
          title={masterPower ? t.powerOn : t.blackout}
          className={`flex items-center gap-1 px-2 h-7 rounded-md text-[11px] font-bold tracking-wider border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
            masterPower
              ? 'bg-emerald-500 border-emerald-300 text-slate-950 shadow-[0_0_14px_rgba(16,185,129,0.45)]'
              : 'bg-[#171115] border-rose-500/50 text-rose-300 hover:border-emerald-400/70 hover:text-emerald-300'
          }`}
        >
          {masterPower ? (
            <Zap className="w-3 h-3 fill-current shrink-0" />
          ) : (
            <Power className="w-3 h-3 shrink-0" />
          )}
          <span>{masterPower ? t.powerOn : t.blackout}</span>
        </button>

        {/* Builder Mode Ambient Chill Synth Toggle + Compact Volume Slider */}
        {mode === 'builder' && (
          <div className="flex items-center gap-1 h-7 px-1 rounded-md bg-[#111622] border border-cyan-500/30 shrink-0">
            <button
              type="button"
              onClick={onToggleAmbientMusic}
              aria-pressed={ambientMusicEnabled}
              aria-label={t.ambientMusic}
              title={t.ambientMusicTitle}
              className={`flex items-center gap-1 px-1.5 h-5.5 rounded text-[10.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                ambientMusicEnabled
                  ? 'bg-cyan-500 text-slate-950 font-bold'
                  : 'text-cyan-200 hover:text-white hover:bg-white/8'
              }`}
            >
              <Music2 className="w-3 h-3 shrink-0" />
              <span>{t.ambientMusic}</span>
            </button>
            <input
              type="range"
              aria-label={t.ambientVolume}
              title={t.ambientVolume}
              min={0.05}
              max={1}
              step={0.05}
              value={ambientVolume}
              onChange={(e) => onChangeAmbientVolume(Number(e.target.value))}
              className="w-10 sm:w-11 2xl:w-14 h-1.5 accent-cyan-400 cursor-pointer"
            />
          </div>
        )}
      </div>

      {/* Music Upload, Project Manager, Dual-Screen Link, PWA Install & Exports */}
      <div className="flex items-center gap-1 shrink-0 relative">
        <input
          ref={musicInputRef}
          type="file"
          accept=".mp3,.wav,.m4a,.aac,.ogg,audio/mpeg,audio/wav,audio/*"
          onChange={handleMusicFileChange}
          className="hidden"
          aria-label="Upload Music MP3 File"
        />

        <div
          className={`flex items-center rounded-md border transition-colors shrink-0 h-7 ${
            hasAudioTrack
              ? audioStatus.isPlaying
                ? 'bg-fuchsia-500/15 border-fuchsia-400/55 text-fuchsia-200'
                : 'bg-[#12141b] border-fuchsia-400/35 text-slate-200'
              : 'bg-[#12141b] border-fuchsia-500/30 text-slate-100 hover:border-fuchsia-400/70'
          }`}
        >
          <button
            type="button"
            onClick={() => musicInputRef.current?.click()}
            title={
              hasAudioTrack
                ? `Loaded: ${audioStatus.trackName} — Click to upload another MP3`
                : 'Upload Music (MP3 / Audio)'
            }
            aria-label="Upload Music MP3"
            className="flex items-center gap-1 px-2 h-full text-[11px] font-semibold cursor-pointer whitespace-nowrap"
          >
            <Music
              className={`w-3 h-3 shrink-0 ${
                audioStatus.isPlaying ? 'text-fuchsia-300 animate-pulse' : 'text-fuchsia-300'
              }`}
            />
            {hasAudioTrack && (
              <span className="hidden xl:inline max-w-[100px] truncate text-[11px] font-medium">
                {audioStatus.trackName}
              </span>
            )}
          </button>

          {hasAudioTrack && (
            <>
              <button
                type="button"
                onClick={onToggleAudioPlayPause}
                title={audioStatus.isPlaying ? 'Pause Music' : 'Play Music'}
                aria-label={audioStatus.isPlaying ? 'Pause Music' : 'Play Music'}
                className="px-1.5 h-full text-fuchsia-200 hover:text-white hover:bg-white/10 border-l border-white/10 cursor-pointer flex items-center"
              >
                {audioStatus.isPlaying ? (
                  <Pause className="w-3 h-3" />
                ) : (
                  <Play className="w-3 h-3" />
                )}
              </button>
              <button
                type="button"
                onClick={onStopAudio}
                title="Stop & Unload Music"
                aria-label="Stop Music"
                className="px-1.5 h-full text-slate-400 hover:text-rose-300 hover:bg-white/10 border-l border-white/10 rounded-r-md cursor-pointer flex items-center"
              >
                <X className="w-3 h-3" />
              </button>
            </>
          )}
        </div>

        {/* Project Manager Save / Load */}
        <div className="flex items-center rounded-md bg-[#12141b] border border-white/15 shrink-0 h-7">
          <button
            type="button"
            onClick={onOpenSaveProject}
            title={t.saveProject}
            aria-label={t.saveProject}
            className="flex items-center gap-1 px-1.5 2xl:px-2 h-full text-[11px] font-semibold text-emerald-300 hover:text-white hover:bg-emerald-500/20 rounded-l-md cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3 h-3 shrink-0" />
            <span className="hidden 2xl:inline">{t.saveProject}</span>
          </button>
          <button
            type="button"
            onClick={onOpenLoadProject}
            title={t.loadProject}
            aria-label={t.loadProject}
            className="flex items-center gap-1 px-1.5 2xl:px-2 h-full text-[11px] font-semibold text-amber-300 hover:text-white hover:bg-amber-500/20 border-l border-white/10 rounded-r-md cursor-pointer whitespace-nowrap"
          >
            <FolderOpen className="w-3 h-3 shrink-0" />
            <span className="hidden 2xl:inline">{t.loadProject}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenDualScreen}
          title={t.dualLink}
          className={`flex items-center gap-1 px-1.5 2xl:px-2 h-7 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isDualActive && dualStatus === 'connected'
              ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
              : isDualActive
              ? 'bg-amber-500/15 border-amber-400/50 text-amber-300'
              : 'bg-[#12141b] border-cyan-500/30 text-slate-100 hover:border-cyan-400/70'
          }`}
        >
          <Smartphone className="w-3 h-3 shrink-0 text-cyan-300" />
          <span>
            {isDualActive && dualRoomCode ? `Link: ${dualRoomCode}` : t.dualLink}
          </span>
        </button>

        {/* Live Recording Stop Pill */}
        {isRecording && onStopRecording && (
          <button
            type="button"
            onClick={onStopRecording}
            title="Stop & Save Show Video Recording"
            className="flex items-center gap-1 px-2 h-7 rounded-md text-[11px] font-mono-tabular font-bold bg-rose-600 hover:bg-rose-500 text-white border border-rose-300 cursor-pointer whitespace-nowrap shrink-0 animate-pulse"
          >
            <Square className="w-2.5 h-2.5 fill-current shrink-0" />
            <span dir="ltr">REC {formatRecordingClock(recordingSeconds)}</span>
          </button>
        )}

        {/* Compact Pro Suite Dropdown (Timeline, Stage Plot PDF, Video Recorder, USB MIDI) */}
        {(onOpenTimeline || onOpenStagePlot || onOpenRecorder || onOpenMidi) && (
          <button
            type="button"
            onClick={() => setProMenuOpen((o) => !o)}
            aria-expanded={proMenuOpen}
            aria-label="Pro Production Tools"
            title="Timecode Timeline, Stage Plot PDF, Show Recorder & USB MIDI"
            className={`flex items-center gap-1 px-2 h-7 rounded-md text-[11px] font-display font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              proMenuOpen || timelineOpen
                ? 'bg-amber-500/22 border-amber-400 text-amber-100'
                : 'bg-[#12141b] border-amber-400/40 text-amber-200 hover:border-amber-300 hover:bg-amber-500/12'
            }`}
          >
            <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
            <span>{isAr ? 'أدوات Pro' : 'Pro Tools'}</span>
            <ChevronDown className="w-3 h-3 opacity-75 shrink-0" />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenSettings}
          title={t.settingsBtn}
          aria-label={t.settingsBtn}
          className="flex items-center gap-1 px-1.5 2xl:px-2 h-7 rounded-md text-[11px] font-semibold bg-[#12141b] border border-white/15 text-slate-200 hover:text-white hover:border-cyan-400/60 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Settings className="w-3 h-3 text-slate-300 shrink-0" />
          <span className="hidden xl:inline">{t.settingsBtn}</span>
        </button>

        <PWAInstallButton />

        <button
          type="button"
          onClick={onDownloadSingleHtml}
          title="Download standalone single-file HTML version"
          aria-label=".HTML"
          className="flex items-center gap-1 px-1.5 2xl:px-2 h-7 rounded-md text-[11px] font-medium bg-[#111319] border border-white/10 text-slate-300 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-3 h-3 shrink-0" />
          <span className="hidden 2xl:inline">.HTML</span>
        </button>

        <button
          type="button"
          onClick={onDownloadSourceZip}
          disabled={isPackagingZip}
          title={t.sourceZip}
          className={`flex items-center gap-1 px-2 h-7 rounded-md text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 ${
            isPackagingZip
              ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 cursor-wait'
              : 'bg-[#12141b] border-cyan-500/35 text-cyan-300 hover:bg-cyan-500/15 hover:border-cyan-400/70 cursor-pointer'
          }`}
        >
          {isPackagingZip ? (
            <Loader2 className="w-3 h-3 animate-spin shrink-0" />
          ) : (
            <Archive className="w-3 h-3 shrink-0" />
          )}
          <span className="hidden 2xl:inline">{isPackagingZip ? 'ZIP...' : t.sourceZip}</span>
        </button>
        </div>
        </div>

        {/* Pinned Global Far-Right Admin/Support & LOGOUT Controls (always reachable on all viewports) */}
        {(onLogout || (isAdmin && onOpenAdmin) || (!isAdmin && onOpenSupport)) && (
          <div className="ps-1.5 pe-2 h-full flex items-center gap-1.5 shrink-0 border-s border-white/10 bg-[#08090d]">
            {isAdmin && onOpenAdmin ? (
              <button
                type="button"
                data-testid="topbar-admin-btn"
                onClick={onOpenAdmin}
                title={isAr ? 'لوحة الإدارة (Admin)' : 'Admin Dashboard'}
                aria-label={isAr ? 'لوحة الإدارة (Admin)' : 'Admin Dashboard'}
                className="flex items-center gap-1.5 px-2.5 h-7 rounded-md text-[11px] font-display font-bold tracking-wide bg-amber-500 hover:bg-amber-400 border border-amber-300 text-slate-950 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">
                  {isAr
                    ? 'لوحة الإدارة (Admin)'
                    : language === 'fr'
                    ? 'Admin'
                    : language === 'de'
                    ? 'Admin'
                    : 'Admin'}
                </span>
              </button>
            ) : !isAdmin && onOpenSupport ? (
              <button
                type="button"
                data-testid="topbar-support-btn"
                onClick={onOpenSupport}
                title={
                  isAr
                    ? 'الدعم / إرسال شكوى'
                    : language === 'fr'
                    ? 'Support / Réclamation'
                    : language === 'de'
                    ? 'Support / Feedback'
                    : 'Support / Complaint'
                }
                aria-label={
                  isAr
                    ? 'الدعم / إرسال شكوى'
                    : language === 'fr'
                    ? 'Support / Réclamation'
                    : language === 'de'
                    ? 'Support / Feedback'
                    : 'Support / Complaint'
                }
                className="flex items-center gap-1.5 px-2.5 h-7 rounded-md text-[11px] font-semibold tracking-wide bg-sky-500/15 hover:bg-sky-500/28 border border-sky-400/45 hover:border-sky-300/75 text-sky-100 hover:text-white cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <MessageSquarePlus className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
                <span className="hidden md:inline">
                  {isAr
                    ? 'الدعم / إرسال شكوى'
                    : language === 'fr'
                    ? 'Support'
                    : language === 'de'
                    ? 'Support'
                    : 'Support'}
                </span>
              </button>
            ) : null}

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
                className="flex items-center gap-1.5 px-2.5 h-7 rounded-md text-[11px] font-display font-bold tracking-wide bg-rose-500/12 hover:bg-rose-500/25 border border-rose-500/45 hover:border-rose-400/80 text-rose-200 hover:text-white cursor-pointer disabled:opacity-60 disabled:cursor-wait whitespace-nowrap shrink-0 transition-colors"
              >
                {isSigningOut ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-300 shrink-0" />
                ) : (
                  <LogOut className="w-3.5 h-3.5 text-rose-300 shrink-0" />
                )}
                <span>{isSigningOut ? authCopy.logoutBusyLabel : authCopy.logoutLabel}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Fixed Pro Tools Popover (never clipped by horizontal header scroll) */}
      {proMenuOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setProMenuOpen(false)}
            className="fixed inset-0 z-40"
          />
          <div
            role="menu"
            aria-label="Pro Production Suite Menu"
            className="fixed top-12 right-3 sm:right-6 z-50 w-64 rounded-xl bg-[#0a0f18] border border-white/18 shadow-2xl p-1.5 flex flex-col gap-1"
          >
            {onOpenTimeline && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProMenuOpen(false);
                  onOpenTimeline();
                }}
                className="w-full px-3 py-2 rounded-lg text-left hover:bg-cyan-500/15 text-xs text-white flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2 font-semibold">
                  <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>{isAr ? 'تايملاين العرض (Timecode)' : 'Timecode Timeline'}</span>
                </span>
                {timelineOpen && (
                  <span className="text-[9.5px] font-bold text-cyan-300 uppercase">ON</span>
                )}
              </button>
            )}
            {onOpenStagePlot && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProMenuOpen(false);
                  onOpenStagePlot();
                }}
                className="w-full px-3 py-2 rounded-lg text-left hover:bg-amber-500/15 text-xs text-white flex items-center gap-2 font-semibold cursor-pointer"
              >
                <FileText className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{isAr ? 'الدوسيي التقني / PDF' : 'Stage Plot & PDF Sheet'}</span>
              </button>
            )}
            {onOpenRecorder && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProMenuOpen(false);
                  onOpenRecorder();
                }}
                className="w-full px-3 py-2 rounded-lg text-left hover:bg-rose-500/15 text-xs text-white flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2 font-semibold">
                  <Video className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{isAr ? 'تسجيل فيديو / صور 4K' : 'Record Video & 4K PNG'}</span>
                </span>
                {isRecording && (
                  <span className="text-[9.5px] font-bold text-rose-400 uppercase">REC</span>
                )}
              </button>
            )}
            {onOpenMidi && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProMenuOpen(false);
                  onOpenMidi();
                }}
                className="w-full px-3 py-2 rounded-lg text-left hover:bg-emerald-500/15 text-xs text-white flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2 font-semibold">
                  <Usb className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{isAr ? 'ربط كونسول MIDI' : 'USB MIDI Controller'}</span>
                </span>
                {midiConnectedCount > 0 && (
                  <span className="text-[9.5px] font-mono-tabular font-bold text-emerald-300">
                    {midiConnectedCount}
                  </span>
                )}
              </button>
            )}
            <div className="my-0.5 border-t border-white/10" />
            <a
              href="./downloads/beyond3d-promo-media-kit.zip"
              download="beyond3d-promo-media-kit.zip"
              role="menuitem"
              onClick={() => setProMenuOpen(false)}
              className="w-full px-3 py-2 rounded-lg text-left hover:bg-violet-500/18 bg-violet-500/8 border border-violet-400/25 text-xs text-violet-100 flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2 font-semibold">
                <Download className="w-4 h-4 text-violet-300 shrink-0" />
                <span>
                  {isAr ? 'ملف الترويج و Tutorial (ZIP)' : 'Tutorial & Promo Kit (.ZIP)'}
                </span>
              </span>
              <span className="text-[9.5px] font-mono-tabular font-bold text-violet-300 uppercase">
                ZIP
              </span>
            </a>
          </div>
        </>
      )}
    </header>
  );
};
