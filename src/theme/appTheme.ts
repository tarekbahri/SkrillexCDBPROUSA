export type AppThemeId =
  | 'cyber_cyan'
  | 'crimson_apex'
  | 'royal_gold'
  | 'emerald_laser'
  | 'studio_light';

export interface AppThemeMeta {
  id: AppThemeId;
  label: string;
  labelAr: string;
  isLight: boolean;
  swatch: string;
  accentHex: string;
  accentHoverHex: string;
  accentFgHex: string;
  bgHex: string;
  panelHex: string;
  panelAltHex: string;
}

export const APP_THEME_STORAGE_KEY = 'beyond3d_app_theme_v1';

export const APP_THEMES: AppThemeMeta[] = [
  {
    id: 'cyber_cyan',
    label: 'Obsidian Cyan',
    labelAr: 'سماوي داكن',
    isLight: false,
    swatch: 'linear-gradient(135deg, #06090f 0%, #0891b2 55%, #22d3ee 100%)',
    accentHex: '#06b6d4',
    accentHoverHex: '#22d3ee',
    accentFgHex: '#020617',
    bgHex: '#05080f',
    panelHex: '#0a0f18',
    panelAltHex: '#101724',
  },
  {
    id: 'crimson_apex',
    label: 'Crimson Apex',
    labelAr: 'أحمر ليزر',
    isLight: false,
    swatch: 'linear-gradient(135deg, #0d0608 0%, #be123c 55%, #fb7185 100%)',
    accentHex: '#f43f5e',
    accentHoverHex: '#fb7185',
    accentFgHex: '#0f0507',
    bgHex: '#090507',
    panelHex: '#13090c',
    panelAltHex: '#1c0e13',
  },
  {
    id: 'royal_gold',
    label: 'Grand Gold',
    labelAr: 'ذهبي ملكي',
    isLight: false,
    swatch: 'linear-gradient(135deg, #0b0905 0%, #b45309 55%, #fbbf24 100%)',
    accentHex: '#f59e0b',
    accentHoverHex: '#fbbf24',
    accentFgHex: '#0b0803',
    bgHex: '#090805',
    panelHex: '#131009',
    panelAltHex: '#1d180e',
  },
  {
    id: 'emerald_laser',
    label: 'Matrix Emerald',
    labelAr: 'زمردي 532nm',
    isLight: false,
    swatch: 'linear-gradient(135deg, #040b08 0%, #047857 55%, #34d399 100%)',
    accentHex: '#10b981',
    accentHoverHex: '#34d399',
    accentFgHex: '#02120b',
    bgHex: '#040a07',
    panelHex: '#08140f',
    panelAltHex: '#0f2019',
  },
  {
    id: 'studio_light',
    label: 'Daylight Studio',
    labelAr: 'نهاري فاتح',
    isLight: true,
    swatch: 'linear-gradient(135deg, #f8fafc 0%, #cbd5e1 55%, #0284c7 100%)',
    accentHex: '#0284c7',
    accentHoverHex: '#0369a1',
    accentFgHex: '#ffffff',
    bgHex: '#edf1f7',
    panelHex: '#ffffff',
    panelAltHex: '#f1f5f9',
  },
];

const THEME_MAP = new Map<string, AppThemeMeta>(APP_THEMES.map((t) => [t.id, t]));

export function normalizeAppTheme(raw: unknown): AppThemeId {
  if (typeof raw === 'string' && THEME_MAP.has(raw)) {
    return raw as AppThemeId;
  }
  return 'cyber_cyan';
}

export function getAppTheme(id?: string): AppThemeMeta {
  return THEME_MAP.get(id ?? '') ?? APP_THEMES[0];
}

export function loadStoredAppTheme(): AppThemeId {
  try {
    if (typeof localStorage === 'undefined') return 'cyber_cyan';
    return normalizeAppTheme(localStorage.getItem(APP_THEME_STORAGE_KEY));
  } catch {
    return 'cyber_cyan';
  }
}

export function saveStoredAppTheme(id: AppThemeId): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(APP_THEME_STORAGE_KEY, id);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function applyAppThemeToDocument(id: AppThemeId): void {
  if (typeof document === 'undefined') return;
  const meta = getAppTheme(id);
  const root = document.documentElement;
  root.setAttribute('data-theme', meta.id);
  root.classList.toggle('dark', !meta.isLight);
  root.style.setProperty('--b3d-accent', meta.accentHex);
  root.style.setProperty('--b3d-accent-hover', meta.accentHoverHex);
  root.style.setProperty('--b3d-accent-fg', meta.accentFgHex);
  root.style.setProperty('--b3d-bg', meta.bgHex);
  root.style.setProperty('--b3d-panel', meta.panelHex);
  root.style.setProperty('--b3d-panel-alt', meta.panelAltHex);
}
