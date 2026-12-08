import type { AppLanguage } from '../i18n/translations';

export type ShowreelSceneId =
  | 'stage_truss'
  | 'hardware_rig'
  | 'lasers_mirrors'
  | 'led_video_walls'
  | 'timecode_timeline'
  | 'console_crowd'
  | 'pyro_cryo'
  | 'sunset_venues';

export type ShowreelFxMode =
  | 'hardware_blueprint'
  | 'dj_foh_meters'
  | 'lasers_mirror_led'
  | 'led_matrix_scan'
  | 'timecode_tracks'
  | 'console_wristbands'
  | 'pyro_cryo_fireworks'
  | 'sunset_waterfall';

export interface ShowreelSceneMeta {
  id: ShowreelSceneId;
  durationSec: number;
  laserHue: string;
  laserAlt: string;
  chapter: Record<AppLanguage, string>;
  title: Record<AppLanguage, string>;
  subtitle: Record<AppLanguage, string>;
  fxMode: ShowreelFxMode;
}

/**
 * Complete 2:00 (120 seconds) looping showreel covering every core system of CDBPRO:
 * 8 chapters x 15 seconds = 120 seconds exact loop.
 */
export const SHOWREEL_SCENES: ShowreelSceneMeta[] = [
  {
    id: 'stage_truss',
    durationSec: 15,
    laserHue: '#38bdf8',
    laserAlt: '#22d3ee',
    chapter: {
      en: '01. Stage & Truss',
      fr: '01. Scène & Ponts',
      de: '01. Bühne & Truss',
      ar: '01. المسرح والهيكل',
    },
    title: {
      en: 'Modular 3D Concert Stage & Truss Engineering',
      fr: 'Architecture Scénique 3D & Ponts Modulaires',
      de: 'Modularer 3D-Bühnen- & Traversenbau',
      ar: 'بناء المسارح 3D وهياكل التراس الاحترافية',
    },
    subtitle: {
      en: 'StageDex risers & curved platforms · F34/F33 box trusses · Ground support towers · L↔R auto-mirror & 3D gizmo',
      fr: 'Praticables StageDex · Ponts F34/F33 · Tours Ground-Support · Miroir G↔D auto & gizmo 3D',
      de: 'StageDex-Podeste · F34/F33-Traversen · Ground-Support-Tower · L↔R-Spiegelbau & 3D-Gizmo',
      ar: 'منصات StageDex مستقيمة ومنحنية · هياكل F34/F33 · أبراج الرفع · بناء متناظر L↔R و7 طبقات تحكم',
    },
    fxMode: 'hardware_blueprint',
  },
  {
    id: 'hardware_rig',
    durationSec: 15,
    laserHue: '#0ea5e9',
    laserAlt: '#fbbf24',
    chapter: {
      en: '02. Pro DJ & FOH',
      fr: '02. Régie DJ & FOH',
      de: '02. DJ & FOH-Pulte',
      ar: '02. أجهزة الـ DJ والـ FOH',
    },
    title: {
      en: 'Photorealistic DJ Booths, Consoles & Line Arrays',
      fr: 'Régies DJ Réalistes, Consoles FOH & Line Arrays',
      de: 'Fotorealistische DJ-Booths, FOH-Pulte & Line Arrays',
      ar: 'أجهزة DJM-A9 وCDJ-3000 وكونسولات FOH وأنظمة الصوت الواقعية',
    },
    subtitle: {
      en: 'CDJ-3000 jog screens & DJM-A9 mixer · grandMA3, MagicQ, Avolites & Resolume FOH desks · Rigged PA & subwoofers',
      fr: 'Platines CDJ-3000 & mixeur DJM-A9 · Pupitres grandMA3, MagicQ & Resolume · Enceintes Line Array & caissons',
      de: 'CDJ-3000 & DJM-A9 Mixer · grandMA3, MagicQ & Resolume FOH · Line-Array-PA & Subwoofer',
      ar: 'شاشات CDJ-3000 وميكسر DJM-A9 · كونسولات grandMA3 وResolume · سماعات Line Array وسبوفر متصلة',
    },
    fxMode: 'dj_foh_meters',
  },
  {
    id: 'lasers_mirrors',
    durationSec: 15,
    laserHue: '#22d3ee',
    laserAlt: '#10b981',
    chapter: {
      en: '03. Lasers & Mirrors',
      fr: '03. Lasers & Miroirs',
      de: '03. Laser & Spiegel',
      ar: '03. الليزر والمرايا',
    },
    title: {
      en: 'KVANT / IVL Lasers, Solid-Stop Occlusion & Bounce Mirrors',
      fr: 'Lasers KVANT / IVL, Occlusion Solide & Miroirs Optiques',
      de: 'KVANT / IVL-Laser, Solid-Stop-Okklusion & Spiegel-Optik',
      ar: 'أجهزة ليزر KVANT / IVL مع إيقاف الأشعة على الجماد والمرايا العاكسة',
    },
    subtitle: {
      en: '24+ sculpted laser projectors · Real-time beam occlusion on trusses & decks · Adjustable bounce mirror beams & safety horizon',
      fr: 'Plus de 24 projecteurs laser · Occlusion temps réel sur structures · Miroirs réglables & zone de sécurité public',
      de: '24+ Laserprojektoren · Echtzeit-Strahlokklusion · Verstellbare Spiegel · Publikums-Sicherheitslinie',
      ar: 'أكثر من 24 موديل ليزر · ارتداد الأشعة على المرايا · إيقاف الشعاع على الأجسام الصلبة · خط أمان الجمهور',
    },
    fxMode: 'lasers_mirror_led',
  },
  {
    id: 'led_video_walls',
    durationSec: 15,
    laserHue: '#ec4899',
    laserAlt: '#38bdf8',
    chapter: {
      en: '04. LED & Custom Video',
      fr: '04. Murs LED & Vidéo',
      de: '04. LED & Video',
      ar: '04. الشاشات والفيديو',
    },
    title: {
      en: 'Curved LED Video Walls, Pixel Arrays & Unlimited MP4 Loops',
      fr: 'Murs LED Courbes, Matrices Pixel & Boucles MP4 Illimitées',
      de: 'Gebogene LED-Wände, Pixel-Bars & Eigene MP4-Videoloops',
      ar: 'شاشات LED منحنية ومجسمة مع رفع فيديوهات MP4 وصور بلا حدود',
    },
    subtitle: {
      en: 'Unified seamless wall UV mapping · Hexagons, cubes, curved wings & DJ fronts · Upload custom MP4 video, photos & artist logo',
      fr: 'Mapping UV unifié · Hexagones, cubes, ailes courbes · Importez vos propres vidéos MP4, visuels & logo artiste',
      de: 'Nahtloses UV-Mapping · Hexagone, Cubes, Curved Wings · Eigene MP4-Videos, Bilder & Artist-Logo laden',
      ar: 'توزيع فيديو موحد على كامل الشاشة · مكعبات وأشكال سداسية · رفع فيديوهاتك وشعار الفنان مباشرة',
    },
    fxMode: 'led_matrix_scan',
  },
  {
    id: 'timecode_timeline',
    durationSec: 15,
    laserHue: '#a855f7',
    laserAlt: '#22d3ee',
    chapter: {
      en: '05. Timecode Timeline',
      fr: '05. Timeline Timecode',
      de: '05. Timecode-Timeline',
      ar: '05. التايم كود',
    },
    title: {
      en: 'CapCut-Style Timecode Show Editor Synced to Every Beat',
      fr: 'Éditeur Timecode Style CapCut Synchronisé au Rythme',
      de: 'CapCut-Style Timecode-Show-Editor Taktgenau Programmiert',
      ar: 'مونتاج عرض كامل على Timecode احترافي مثل كاب كات',
    },
    subtitle: {
      en: 'Real audio waveform & beat grid · Per-component cue clips (lasers, fixtures, LEDs, pyro, cameras) · Drag, split & zoom',
      fr: 'Forme d’onde audio & grille BPM · Clips dédiés par appareil · Découpez, glissez et programmez chaque cue',
      de: 'Audio-Wellenform & Beat-Grid · Geräte-spezifische Cue-Clips · Verschieben, Schneiden & Zoomen',
      ar: 'موجات الصوت وشبكة الإيقاع · برمجة كل جهاز وقطعة مستقلة · قص وتمديد وتحريك المقاطع والمشاهد بسهولة',
    },
    fxMode: 'timecode_tracks',
  },
  {
    id: 'console_crowd',
    durationSec: 15,
    laserHue: '#f43f5e',
    laserAlt: '#fbbf24',
    chapter: {
      en: '06. Live & Auto-DJ',
      fr: '06. Live & Auto-DJ',
      de: '06. Live & Auto-DJ',
      ar: '06. البث الحي والـ DJ',
    },
    title: {
      en: 'Live DMX Console, Auto-DJ Sync, Crowd Wristbands & Dual Screen',
      fr: 'Console DMX Live, Auto-DJ, Bracelets LED & Double Écran',
      de: 'Live-DMX-Pult, Auto-DJ, LED-Armbänder & Dual-Screen',
      ar: 'لوحة تحكم DMX حية مع Auto-DJ وأساور الجمهور وربط شاشتين',
    },
    subtitle: {
      en: '6-channel DMX faders & XY aim · Live mic/track beat detection + Auto-Drop · Crowd LED wristbands · Wireless Console ↔ Display link',
      fr: 'Faders DMX 6 canaux & visée XY · Détection BPM live · Vagues de bracelets LED · Lien Console ↔ Écran Géant',
      de: '6-Kanal-DMX & XY-Aim · Echtzeit-Beat-Erkennung · LED-Armband-Wellen · Kabelloser Dual-Screen-Sync',
      ar: '6 قنوات DMX مع توجيه XY · استشعار الإيقاع من الميكروفون · أساور جماهيرية مضيئة · شاشة عرض خارجية لاسلكية',
    },
    fxMode: 'console_wristbands',
  },
  {
    id: 'pyro_cryo',
    durationSec: 15,
    laserHue: '#fb923c',
    laserAlt: '#38bdf8',
    chapter: {
      en: '07. Pyro & Cryo FX',
      fr: '07. Pyro & Cryo FX',
      de: '07. Pyro & Cryo FX',
      ar: '07. النار والـ Cryo',
    },
    title: {
      en: 'Flame Cannons, CO2 Cryo Jets, Spark Wheels & Aerial Fireworks',
      fr: 'Lance-Flammes, Jets Cryo CO2, Roues d’Étincelles & Artifices',
      de: 'Flammenwerfer, CO2-Cryo-Jets, Funkenräder & Höhenfeuerwerk',
      ar: 'مدافع اللهب وأعمدة CO2 Cryo وشلالات الشرار والألعاب النارية',
    },
    subtitle: {
      en: 'Multi-axis flame blasts · High-pressure white CO2 cryo plumes · Rotating spark wheels, confetti blowers & Heavy Drop macros',
      fr: 'Jets de flammes · Panaches CO2 Cryo · Roues d’étincelles, canons à confettis & boutons Macro Drop',
      de: 'Flammenstöße · Weiße CO2-Cryo-Fontänen · Funkenräder, Konfetti-Blaster & Heavy-Drop-Makros',
      ar: 'ألسنة نار قوية · بخار CO2 أبيض · عجلات الشرار والورق الملون · إطلاق متزامن بضغطة Heavy Drop',
    },
    fxMode: 'pyro_cryo_fireworks',
  },
  {
    id: 'sunset_venues',
    durationSec: 15,
    laserHue: '#fbbf24',
    laserAlt: '#38bdf8',
    chapter: {
      en: '08. Venues & Export',
      fr: '08. Lieux & Export',
      de: '08. Venues & Export',
      ar: '08. الملاعب والتصدير',
    },
    title: {
      en: '10 Venues, 14 Stage Presets, Stage Plot PDF & 4K Show Recorder',
      fr: '10 Lieux, 14 Scènes Prêtes, Fiche Technique & Enregistreur Vidéo',
      de: '10 Venues, 14 Bühnen-Presets, Stage-Plot & Video-Rekorder',
      ar: '10 بيئات واقعية و14 مسرح جاهز مع مخطط Stage Plot وتصوير 4K',
    },
    subtitle: {
      en: '10 PBR floors & 5 sky moods · Stadium, Mountain & Sea venues · 3D GLB import · Instant Stage Plot & WebM/PNG recording',
      fr: '10 sols PBR & 5 ambiances ciel · Stade, Montagne & Mer · Import GLB 3D · Rapport Stage Plot & export vidéo',
      de: '10 PBR-Böden & 5 Himmelsstimmungen · Stadion, Berg & Meer · 3D-GLB-Import · Stage-Plot & Video-Export',
      ar: '10 أرضيات و5 أجواء سماء من الغروب لليل · استيراد مجسمات GLB · تقارير هندسية Stage Plot وتصوير فيديو',
    },
    fxMode: 'sunset_waterfall',
  },
];

export const SHOWREEL_TOTAL_DURATION = SHOWREEL_SCENES.reduce(
  (acc, scene) => acc + scene.durationSec,
  0
);

export interface ActiveShowreelState {
  scene: ShowreelSceneMeta;
  sceneIndex: number;
  sceneLocalSec: number;
  normalizedSceneProgress: number;
  normalizedTotalProgress: number;
}

export function getShowreelSceneStartSec(targetIndex: number): number {
  const clamped = Math.max(0, Math.min(SHOWREEL_SCENES.length - 1, Math.floor(targetIndex)));
  let start = 0;
  for (let i = 0; i < clamped; i++) {
    start += SHOWREEL_SCENES[i].durationSec;
  }
  return start;
}

export function getActiveShowreelState(elapsedSec: number): ActiveShowreelState {
  const safeTotal = Math.max(0.01, SHOWREEL_TOTAL_DURATION);
  const wrapped = ((elapsedSec % safeTotal) + safeTotal) % safeTotal;

  let acc = 0;
  for (let i = 0; i < SHOWREEL_SCENES.length; i++) {
    const scene = SHOWREEL_SCENES[i];
    if (wrapped < acc + scene.durationSec || i === SHOWREEL_SCENES.length - 1) {
      const sceneLocalSec = Math.max(0, Math.min(scene.durationSec, wrapped - acc));
      return {
        scene,
        sceneIndex: i,
        sceneLocalSec,
        normalizedSceneProgress: scene.durationSec > 0 ? sceneLocalSec / scene.durationSec : 0,
        normalizedTotalProgress: wrapped / safeTotal,
      };
    }
    acc += scene.durationSec;
  }

  const first = SHOWREEL_SCENES[0];
  return {
    scene: first,
    sceneIndex: 0,
    sceneLocalSec: 0,
    normalizedSceneProgress: 0,
    normalizedTotalProgress: 0,
  };
}

export function formatShowreelTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
}
