export type MidiTargetAction =
  | 'master_dimmer'
  | 'beam_spread'
  | 'movement_speed'
  | 'haze_density'
  | 'bloom_strength'
  | 'led_brightness'
  | 'blackout_toggle'
  | 'strobe_hold'
  | 'fireworks'
  | 'pyro_burst'
  | 'cryo_burst'
  | 'streamers'
  | 'confetti'
  | 'waterfall_toggle'
  | 'cue_go_next'
  | 'auto_dj_toggle';

export type MidiMessageKind = 'cc' | 'note_on' | 'note_off';

export interface ParsedMidiMessage {
  kind: MidiMessageKind;
  channel: number; // 1..16
  control: number; // CC number or MIDI note (0..127)
  value: number; // 0..127
}

export interface MidiBinding {
  action: MidiTargetAction;
  label: string;
  labelAr: string;
  mode: 'fader' | 'trigger' | 'hold';
  kind: 'cc' | 'note';
  channel: number; // 0 = any channel, 1..16 = specific
  control: number; // 0..127
}

export const MIDI_BINDINGS_STORAGE_KEY = 'beyond3d_midi_bindings_v1';

export const DEFAULT_MIDI_BINDINGS: readonly MidiBinding[] = [
  { action: 'master_dimmer', label: 'Master Dimmer', labelAr: 'السطوع العام (Dimmer)', mode: 'fader', kind: 'cc', channel: 0, control: 48 },
  { action: 'beam_spread', label: 'Laser Spread', labelAr: 'اتساع أشعة الليزر', mode: 'fader', kind: 'cc', channel: 0, control: 49 },
  { action: 'movement_speed', label: 'Motion Speed', labelAr: 'سرعة الحركة', mode: 'fader', kind: 'cc', channel: 0, control: 50 },
  { action: 'haze_density', label: 'Haze Density', labelAr: 'كثافة الضباب', mode: 'fader', kind: 'cc', channel: 0, control: 51 },
  { action: 'bloom_strength', label: 'Bloom Glow', labelAr: 'قوة التوهّج', mode: 'fader', kind: 'cc', channel: 0, control: 52 },
  { action: 'led_brightness', label: 'LED Wall Dimmer', labelAr: 'سطوع شاشة LED', mode: 'fader', kind: 'cc', channel: 0, control: 53 },
  { action: 'blackout_toggle', label: 'Power / Blackout', labelAr: 'تشغيل / إطفاء (Blackout)', mode: 'trigger', kind: 'note', channel: 0, control: 36 },
  { action: 'strobe_hold', label: 'Strobe (Hold)', labelAr: 'ستروب (ضغط متواصل)', mode: 'hold', kind: 'note', channel: 0, control: 37 },
  { action: 'fireworks', label: 'Fireworks Salvo', labelAr: 'إطلاق الألعاب النارية', mode: 'trigger', kind: 'note', channel: 0, control: 38 },
  { action: 'pyro_burst', label: 'Flame Jets Burst', labelAr: 'شعلات النار', mode: 'trigger', kind: 'note', channel: 0, control: 39 },
  { action: 'cryo_burst', label: 'CO2 Cryo Jet', labelAr: 'دخان CO2 بارد', mode: 'trigger', kind: 'note', channel: 0, control: 40 },
  { action: 'streamers', label: 'Streamers Cannon', labelAr: 'إطلاق الستريمرز', mode: 'trigger', kind: 'note', channel: 0, control: 41 },
  { action: 'confetti', label: 'Confetti Burst', labelAr: 'إطلاق الكونفيتي', mode: 'trigger', kind: 'note', channel: 0, control: 42 },
  { action: 'waterfall_toggle', label: 'Waterfall Pyro', labelAr: 'شلّال الشرار الناري', mode: 'trigger', kind: 'note', channel: 0, control: 43 },
  { action: 'cue_go_next', label: 'Cue List: GO Next', labelAr: 'المشهد التالي (GO)', mode: 'trigger', kind: 'note', channel: 0, control: 44 },
  { action: 'auto_dj_toggle', label: 'Auto-DJ Sync', labelAr: 'تفعيل Auto-DJ', mode: 'trigger', kind: 'note', channel: 0, control: 45 },
];

export function parseMidiMessage(data: Uint8Array | number[]): ParsedMidiMessage | null {
  if (!data || data.length < 2) return null;
  const status = data[0] & 0xf0;
  const channel = (data[0] & 0x0f) + 1;
  const control = data[1] & 0x7f;
  const value = data.length >= 3 ? data[2] & 0x7f : 0;

  if (status === 0xb0) {
    return { kind: 'cc', channel, control, value };
  }
  if (status === 0x90) {
    return { kind: value > 0 ? 'note_on' : 'note_off', channel, control, value };
  }
  if (status === 0x80) {
    return { kind: 'note_off', channel, control, value: 0 };
  }
  return null;
}

export function matchMidiBinding(
  bindings: readonly MidiBinding[],
  msg: ParsedMidiMessage
): MidiBinding | null {
  const msgType = msg.kind === 'cc' ? 'cc' : 'note';
  for (const b of bindings) {
    if (b.kind !== msgType) continue;
    if (b.control !== msg.control) continue;
    if (b.channel !== 0 && b.channel !== msg.channel) continue;
    return b;
  }
  return null;
}

export function midiCcToNormalized(value: number): number {
  const v = Math.max(0, Math.min(127, Number.isFinite(value) ? value : 0));
  return Math.round((v / 127) * 10000) / 10000;
}

export function formatMidiAddress(binding: Pick<MidiBinding, 'kind' | 'channel' | 'control'>): string {
  const ch = binding.channel === 0 ? 'ALL' : `CH${binding.channel}`;
  return `${binding.kind === 'cc' ? 'CC' : 'NOTE'} ${binding.control} · ${ch}`;
}

export function loadStoredMidiBindings(): MidiBinding[] {
  try {
    if (typeof window === 'undefined') return DEFAULT_MIDI_BINDINGS.map((b) => ({ ...b }));
    const raw = window.localStorage.getItem(MIDI_BINDINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_MIDI_BINDINGS.map((b) => ({ ...b }));
    const parsed = JSON.parse(raw) as Partial<MidiBinding>[];
    if (!Array.isArray(parsed)) return DEFAULT_MIDI_BINDINGS.map((b) => ({ ...b }));
    const byAction = new Map<string, Partial<MidiBinding>>();
    for (const row of parsed) {
      if (row && typeof row.action === 'string') byAction.set(row.action, row);
    }
    return DEFAULT_MIDI_BINDINGS.map((def) => {
      const saved = byAction.get(def.action);
      if (!saved) return { ...def };
      const kind = saved.kind === 'cc' || saved.kind === 'note' ? saved.kind : def.kind;
      const channel =
        typeof saved.channel === 'number' && saved.channel >= 0 && saved.channel <= 16
          ? Math.round(saved.channel)
          : def.channel;
      const control =
        typeof saved.control === 'number' && saved.control >= 0 && saved.control <= 127
          ? Math.round(saved.control)
          : def.control;
      return { ...def, kind, channel, control };
    });
  } catch {
    return DEFAULT_MIDI_BINDINGS.map((b) => ({ ...b }));
  }
}

export function saveStoredMidiBindings(bindings: readonly MidiBinding[]): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(MIDI_BINDINGS_STORAGE_KEY, JSON.stringify(bindings));
  } catch {
    // ignore
  }
}

export function isWebMidiSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof (navigator as Navigator & { requestMIDIAccess?: unknown }).requestMIDIAccess === 'function';
}
