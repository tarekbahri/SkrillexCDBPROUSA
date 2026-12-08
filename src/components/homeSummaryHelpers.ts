import type { AppLanguage } from '../i18n/translations';
import type { StageTemplateId } from '../stage/stageTemplates';
import { estimateFixtureSpec } from '../utils/stagePlotReport';
import type { VoxelBlock } from '../types/stage';

export interface HomeQuickPreset {
  id: StageTemplateId;
  label: Record<AppLanguage, string>;
}

export const HOME_QUICK_PRESETS: HomeQuickPreset[] = [
  {
    id: 'ultra_mainstage',
    label: {
      en: 'Ultra Mainstage',
      fr: 'Ultra Mainstage',
      de: 'Ultra Mainstage',
      ar: 'مسرح Ultra الرئيسي',
    },
  },
  {
    id: 'mainstage_festival',
    label: {
      en: 'Mainstage Festival',
      fr: 'Festival Mainstage',
      de: 'Festival Mainstage',
      ar: 'مهرجان Mainstage',
    },
  },
  {
    id: 'lost_lands_2025',
    label: {
      en: 'Lost Lands 2025',
      fr: 'Lost Lands 2025',
      de: 'Lost Lands 2025',
      ar: 'مسرح Lost Lands',
    },
  },
  {
    id: 'underground_warehouse_rave',
    label: {
      en: 'Warehouse Rave',
      fr: 'Rave Entrepôt',
      de: 'Warehouse Rave',
      ar: 'مستودع Rave',
    },
  },
];

export interface HomeStudioRigSummary {
  blockCount: number;
  poweredFixtureCount: number;
  totalWatts: number;
  totalKwLabel: string;
}

export function computeHomeStudioRigSummary(blocks: readonly VoxelBlock[]): HomeStudioRigSummary {
  let poweredFixtureCount = 0;
  let totalWatts = 0;

  for (const block of blocks) {
    const spec = estimateFixtureSpec(block.type);
    if (spec.watts > 0) {
      poweredFixtureCount += 1;
      totalWatts += spec.watts;
    }
  }

  const kw = totalWatts / 1000;
  const totalKwLabel = kw >= 10 ? `${kw.toFixed(0)} kW` : `${kw.toFixed(1)} kW`;

  return {
    blockCount: blocks.length,
    poweredFixtureCount,
    totalWatts,
    totalKwLabel,
  };
}
