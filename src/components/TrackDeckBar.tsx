import React, { useRef, useState } from 'react';
import { Music, Pause, Play, Radio, Smartphone, Speaker, Upload, Volume2 } from 'lucide-react';
import type { AudioStatus, ControllerSoundOutput } from '../types/stage';

interface TrackDeckBarProps {
  audioStatus: AudioStatus;
  currentTime: number;
  duration: number;
  soundOutput: ControllerSoundOutput;
  isStreamLive: boolean;
  onUploadMusic: (file: File) => void;
  onTogglePlayPause: () => void;
  onSeek: (seconds: number) => void;
  onChangeSoundOutput: (output: ControllerSoundOutput) => void;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const TrackDeckBar: React.FC<TrackDeckBarProps> = ({
  audioStatus,
  currentTime,
  duration,
  soundOutput,
  isStreamLive,
  onUploadMusic,
  onTogglePlayPause,
  onSeek,
  onChangeSoundOutput,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [scrubbingTime, setScrubbingTime] = useState<number | null>(null);

  const hasTrack = audioStatus.source === 'file' && Boolean(audioStatus.trackName);
  const displayTime = scrubbingTime !== null ? scrubbingTime : currentTime;
  const maxDuration = duration > 0 ? duration : 100;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onUploadMusic(file);
    e.target.value = '';
  };

  return (
    <section
      aria-label="Remote Controller Track Deck Bar"
      className="px-2.5 sm:px-3.5 py-2 bg-[#0b0e14] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".mp3,.wav,.m4a,.aac,.ogg,audio/mpeg,audio/wav,audio/*"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Upload Track MP3 WAV File"
      />

      {/* Left: Upload MP3/WAV + Play/Pause + Track Name */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-fuchsia-500/15 hover:bg-fuchsia-500/25 border border-fuchsia-400/45 text-[11px] font-semibold text-fuchsia-200 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
        >
          <Upload className="w-3.5 h-3.5 text-fuchsia-300 shrink-0" />
          <span>Upload MP3/WAV</span>
        </button>

        <button
          type="button"
          onClick={() => {
            if (!hasTrack) {
              fileInputRef.current?.click();
            } else {
              onTogglePlayPause();
            }
          }}
          aria-label={audioStatus.isPlaying ? 'Pause Track' : 'Play Track'}
          title={hasTrack ? (audioStatus.isPlaying ? 'Pause' : 'Play') : 'Upload a track first'}
          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold tracking-wide cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
            audioStatus.isPlaying
              ? 'bg-emerald-500 border-emerald-300 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
              : hasTrack
              ? 'bg-[#171b24] hover:bg-white/10 border-white/20 text-white'
              : 'bg-[#11131a] border-white/10 text-slate-400 hover:text-slate-200'
          }`}
        >
          {audioStatus.isPlaying ? (
            <>
              <Pause className="w-3.5 h-3.5 fill-current" />
              <span>Pause</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Play</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-1.5 min-w-0 px-2 py-1 rounded-md bg-black/45 border border-white/8">
          <Music
            className={`w-3.5 h-3.5 shrink-0 ${
              audioStatus.isPlaying ? 'text-fuchsia-400 animate-pulse' : 'text-slate-400'
            }`}
          />
          <span className="text-[11px] font-medium text-slate-200 truncate max-w-[130px] sm:max-w-[200px]">
            {hasTrack ? audioStatus.trackName : 'No track loaded'}
          </span>
          {isStreamLive && audioStatus.isPlaying && (
            <span className="hidden md:inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/40 text-[9px] font-mono-tabular font-bold text-cyan-300 uppercase shrink-0">
              <Radio className="w-2.5 h-2.5" />
              LIVE
            </span>
          )}
        </div>
      </div>

      {/* Center: Seek Bar + Time Readout */}
      <div className="flex items-center gap-2 flex-1 min-w-[170px] max-w-md">
        <span className="font-mono-tabular text-[10px] text-slate-300 w-9 text-right shrink-0">
          {formatTime(displayTime)}
        </span>
        <input
          type="range"
          aria-label="Track Seek Bar"
          min={0}
          max={maxDuration}
          step={0.1}
          disabled={!hasTrack || duration <= 0}
          value={Math.min(displayTime, maxDuration)}
          onChange={(e) => {
            const val = Number(e.target.value);
            setScrubbingTime(val);
            onSeek(val);
          }}
          onPointerUp={() => setScrubbingTime(null)}
          onBlur={() => setScrubbingTime(null)}
          className="w-full accent-fuchsia-400 h-1.5 bg-white/15 rounded-lg cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
        />
        <span className="font-mono-tabular text-[10px] text-slate-400 w-9 shrink-0">
          {formatTime(duration)}
        </span>
      </div>

      {/* Right: Sound Output Selector (iPhone / Both) */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className="text-[10px] font-display font-bold tracking-wider text-slate-400 uppercase hidden lg:inline-flex items-center gap-1">
          <Volume2 className="w-3 h-3 inline mr-0.5 text-cyan-300" />
          Sound Output:
        </span>
        <div
          role="group"
          aria-label="Sound Output"
          className="flex items-center p-0.5 rounded-lg bg-[#050608] border border-white/12"
        >
          <button
            type="button"
            onClick={() => onChangeSoundOutput('display')}
            aria-pressed={soundOutput === 'display'}
            title="Play music strictly through iPhone Stage Display speakers"
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer transition-colors ${
              soundOutput === 'display'
                ? 'bg-cyan-500 text-slate-950 font-bold shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Smartphone className="w-3 h-3 shrink-0" />
            <span>iPhone</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeSoundOutput('both')}
            aria-pressed={soundOutput === 'both'}
            title="Play music on both Controller and iPhone Stage Display speakers"
            className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold cursor-pointer transition-colors ${
              soundOutput === 'both'
                ? 'bg-amber-400 text-slate-950 font-bold shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Speaker className="w-3 h-3 shrink-0" />
            <span>Both</span>
          </button>
        </div>
      </div>
    </section>
  );
};
