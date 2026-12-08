import type { CinemaPathConfig } from '../stage/cinemaPath';

export type AppMode = 'builder' | 'fx_setup' | 'console';

export type DmxGroupId = 'A' | 'B' | 'C' | 'D';

export type ActiveDmxGroups = Record<DmxGroupId, boolean>;

export interface FixtureCalibration {
  dmxGroup: DmxGroupId;
  panOffset: number; // -1..+1 Base Home Aim Pan Offset
  tiltOffset: number; // -1..+1 Base Home Aim Tilt Offset
  beamThickness: number; // 0.4..2.2 Beam Divergence / Thickness
  scanSafetyMinTilt: number; // -0.6..0.45 Safety Zone lower pitch limit
  scanSafetyMaxPan: number; // 0.2..1.0 Safety Zone max horizontal scan width
  ledBrightness: number; // 0.2..2.0 LED wall brightness calibration
  ivlCurtainTilt: number; // -0.8..0.8 IVL Photon curtain angle offset
  invertPan?: boolean;
  invertTilt?: boolean;
  dmxUniverse?: number;
  dmxChannel?: number;
}

export type ProLaserModelId =
  // KVANT Lasers
  | 'kvant_spectrum_25'
  | 'kvant_spectrum_30'
  | 'kvant_spectrum'
  | 'kvant_spectrum_40'
  | 'kvant_atom_30'
  | 'kvant_atom_42'
  | 'kvant_atom_58'
  | 'kvant_clubmax_6000'
  | 'kvant_clubmax_10'
  | 'kvant_clubmax_24'
  | 'kvant_architect_100'
  | 'kvant_architect'
  | 'kvant_logolas'
  // Lightwave International
  | 'lightwave_prism_30'
  | 'lightwave_prism_60'
  | 'lightwave_x_series'
  // RTI (Ray Technologies)
  | 'rti_piko_20'
  | 'rti_piko_30'
  | 'rti_piko_50'
  | 'rti_nano_30'
  | 'rti_nano_60'
  | 'rti_nano_120'
  // LaserAnimation Sollinger
  | 'las_phaenon_30'
  | 'las_phaenon_60'
  | 'las_blitz'
  // tarm & Laserworld
  | 'tarm_10'
  | 'tarm_20'
  | 'tarm_30'
  | 'tarm_40'
  | 'pl_10000'
  | 'pl_20000'
  | 'pl_30000'
  | 'beambar_10r'
  | 'ds_1000rgb'
  // Other Pro Lasers
  | 'ivl_photon'
  | 'skywriter_m20'
  | 'scorpion_dual'
  | 'circular_halo_360'
  // Expanded Pro Laser Lineup (+15)
  | 'kvant_maxim_60'
  | 'kvant_burstberry_8'
  | 'kvant_epic_270'
  | 'rti_angst_80'
  | 'rti_velox_45'
  | 'las_sollinger_100'
  | 'tarm_hd_50'
  | 'lw_beambar_12g'
  | 'lw_pure_micro_12'
  | 'ivl_dice'
  | 'ivl_carre'
  | 'ayrton_cobra_laser'
  | 'robe_pointe_laser'
  | 'laser_tri_prism_pod'
  | 'laser_arc_crown'
  // Pro Bonus Lasers (+3)
  | 'laser_matrix_wall_16'
  | 'laser_drone_pod'
  | 'laser_rotary_lighthouse';

export type PixelBarFixtureId =
  | 'astera_titan_tube'
  | 'astera_helios_tube'
  | 'glp_x4_bar_20'
  | 'glp_x5_bar_1000'
  | 'chauvet_pxl_bar_16'
  | 'chauvet_strike_array_4'
  | 'ayrton_magicblade_r';

export type HybridStrobeFixtureId =
  | 'glp_jdc1'
  | 'glp_jdc2_ip'
  | 'martin_atomic_3000'
  | 'sgm_q7_q8'
  | 'robe_tetra2'
  | 'robe_tetrax';

export type KineticSystemId = 'kinetic_winch' | 'kinetic_truss_tri' | 'madrix_pixel_ctrl';

export type ExpandedLightingFxId =
  | 'robe_megapointe'
  | 'martin_mac_ultra'
  | 'claypaky_sharpy_x'
  | 'ayrton_perseo_beam'
  | 'retro_sunstrip_8'
  | 'portman_p1_retro'
  | 'astera_pixelbrick'
  | 'chauvet_nexus_5x5'
  | 'elation_chorus_line'
  | 'chauvet_color_strike_m'
  | 'acme_tornado_5'
  | 'kinetic_led_ring'
  | 'mirror_disco_ball'
  | 'confetti_stadium_blower'
  | 'low_fog_chiller';

export type RiggingHardwareId =
  | 'rig_sleeve_block'
  | 'rig_top_head_block'
  | 'rig_outrigger_base'
  | 'rig_water_ballast'
  | 'rig_genie_lift'
  | 'rig_spreader_beam'
  | 'rig_bridle_apex'
  | 'rig_pa_bumper'
  | 'rig_chain_bag'
  | 'rig_scaff_tower'
  | 'rig_cable_bridge'
  | 'rig_catwalk_grate'
  | 'rig_gantry_goal'
  | 'rig_clamp_t_bar'
  | 'rig_distro_rack';

export type ExpandedScenicId =
  | 'scenic_lotus_bloom'
  | 'scenic_phoenix_wings'
  | 'scenic_clockwork_rose'
  | 'scenic_crystal_cluster'
  | 'scenic_mayan_pyramid'
  | 'scenic_torii_gate'
  | 'scenic_gothic_rose_arch'
  | 'scenic_desert_palm'
  | 'scenic_volcanic_pillar'
  | 'scenic_roman_column'
  | 'scenic_owl_totem'
  | 'scenic_kinetic_fan'
  | 'scenic_water_fountain'
  | 'scenic_infinity_mirror'
  | 'scenic_tree_of_life';

export type ExpandedLedScreenId =
  | 'led_curved_wall'
  | 'led_cylinder_column'
  | 'led_transparent_mesh'
  | 'led_floating_cube'
  | 'led_hex_totem'
  | 'led_diamond_screen'
  | 'led_arch_portal'
  | 'led_floor_tile'
  | 'led_ceiling_canopy'
  | 'led_dj_facade';

export type ExpandedStageDeckId =
  | 'stage_stairs_pro'
  | 'stage_catwalk_runway'
  | 'stage_round_riser'
  | 'stage_hex_deck'
  | 'stage_guardrail_bar';

export type ControlSystemId =
  | 'pangolin_fb4'
  | 'pangolin_beyond'
  | 'pangolin_quickshow'
  | 'ma_grandma3'
  | 'chamsys_magicq'
  | 'avolites_titan'
  | 'resolume_arena';

export type BonusLaserId =
  | 'laser_matrix_wall_16'
  | 'laser_drone_pod'
  | 'laser_rotary_lighthouse';

export type BonusPyroFxId =
  | 'pyro_mortar_rack'
  | 'pyro_mine_box'
  | 'co2_cryo_bazooka'
  | 'bubble_snow_machine'
  | 'fx_followspot_pro'
  | 'fx_festoon_arch';

export type BonusScenicId =
  | 'scenic_ferris_wheel'
  | 'scenic_medusa_jellyfish'
  | 'scenic_geodesic_dome'
  | 'scenic_astronaut_helmet'
  | 'scenic_neon_butterfly'
  | 'scenic_laser_pyramid';

export type BonusAudioId =
  | 'audio_cardioid_sub_stack'
  | 'audio_cdj_table_pro'
  | 'audio_drum_kit_pro'
  | 'audio_synth_rig'
  | 'audio_delay_tower';

export type BonusVenueRigId =
  | 'rig_vip_skybox'
  | 'rig_camera_jib'
  | 'rig_spot_tower';

export type BonusLedId = 'led_ribbon_wave';

export type BonusProModelId =
  | BonusLaserId
  | BonusPyroFxId
  | BonusScenicId
  | BonusAudioId
  | BonusVenueRigId
  | BonusLedId;

export type ArenaFloorId =
  | 'arena_marley'
  | 'festival_grass'
  | 'desert_sand'
  | 'raw_concrete'
  | 'wet_asphalt'
  | 'water_mirror'
  | 'stadium_turf'
  | 'wood_planks'
  | 'snow_ice'
  | 'club_marble';

export type ArenaSkyMoodId =
  | 'night'
  | 'twilight'
  | 'desert_dusk'
  | 'foggy_arena'
  | 'alpine_night';

export type VenueSurroundingId =
  | 'none'
  | 'stadium'
  | 'mountains'
  | 'city_skyline'
  | 'island_sea'
  | 'mega_tent';

export type WristbandModeId = 'off' | 'wave' | 'heart' | 'ripple' | 'beat_pulse';

export type GoboPatternId = 'none' | 'star' | 'rings' | 'triangles' | 'grid' | 'radial';

export interface VenueSurroundingPreset {
  id: VenueSurroundingId;
  label: string;
  shortLabel: string;
}

export const VENUE_SURROUNDINGS: VenueSurroundingPreset[] = [
  { id: 'none', label: 'Open Horizon', shortLabel: 'None' },
  { id: 'stadium', label: 'Arena Stadium', shortLabel: 'Stadium' },
  { id: 'mountains', label: 'Alpine Peaks', shortLabel: 'Mountains' },
  { id: 'city_skyline', label: 'City Skyline', shortLabel: 'City' },
  { id: 'island_sea', label: 'Lagoon Islands', shortLabel: 'Island' },
  { id: 'mega_tent', label: 'Mega Canopy Tent', shortLabel: 'Mega Tent' },
];

export const WRISTBAND_MODES: Array<{ id: WristbandModeId; label: string }> = [
  { id: 'off', label: 'Off' },
  { id: 'wave', label: 'Wave' },
  { id: 'heart', label: 'Heart' },
  { id: 'ripple', label: 'Ripple' },
  { id: 'beat_pulse', label: 'Beat' },
];

export const GOBO_PATTERNS: Array<{ id: GoboPatternId; label: string }> = [
  { id: 'none', label: 'Off' },
  { id: 'star', label: 'Star' },
  { id: 'rings', label: 'Rings' },
  { id: 'triangles', label: 'Prism' },
  { id: 'grid', label: 'Matrix' },
  { id: 'radial', label: 'Burst' },
];

export interface ArenaFloorPreset {
  id: ArenaFloorId;
  label: string;
  shortLabel: string;
  description: string;
  swatch: string;
  roughness: number;
  metalness: number;
  envMapIntensity: number;
  bumpScale: number;
  repeat: number;
  outdoor: boolean;
  animatedWater?: boolean;
  recommendedSky: ArenaSkyMoodId;
}

export interface ArenaSkyMood {
  id: ArenaSkyMoodId;
  label: string;
  swatch: string;
  bgHex: number;
  fogHex: number;
  fogBaseDensity: number;
  ambientSkyHex: number;
  ambientGroundHex: number;
  ambientIntensity: number;
  workLightBgHex: number;
  wallColorHex: number;
  showIndoorWalls: boolean;
}

export const ARENA_FLOOR_PRESETS: ArenaFloorPreset[] = [
  {
    id: 'arena_marley',
    label: 'Glossy Black Arena',
    shortLabel: 'Marley',
    description: 'Wet-look black touring vinyl with subtle tile seams & crisp laser reflections',
    swatch: 'linear-gradient(135deg, #0b0e16 0%, #1c2436 55%, #07090e 100%)',
    roughness: 0.22,
    metalness: 0.16,
    envMapIntensity: 1.15,
    bumpScale: 0.008,
    repeat: 22,
    outdoor: false,
    recommendedSky: 'night',
  },
  {
    id: 'festival_grass',
    label: 'Festival Grass',
    shortLabel: 'Grass',
    description: 'Outdoor meadow turf with organic matte blades & trampled concert paths',
    swatch: 'linear-gradient(135deg, #1a351c 0%, #2d5a2b 55%, #162916 100%)',
    roughness: 0.92,
    metalness: 0.02,
    envMapIntensity: 0.35,
    bumpScale: 0.045,
    repeat: 28,
    outdoor: true,
    recommendedSky: 'twilight',
  },
  {
    id: 'desert_sand',
    label: 'Desert Sand',
    shortLabel: 'Desert',
    description: 'Wind-rippled warm playa dunes inspired by Oasis & Burning Man festivals',
    swatch: 'linear-gradient(135deg, #7c5c3b 0%, #b58d5d 55%, #694b2d 100%)',
    roughness: 0.88,
    metalness: 0.03,
    envMapIntensity: 0.42,
    bumpScale: 0.055,
    repeat: 20,
    outdoor: true,
    recommendedSky: 'desert_dusk',
  },
  {
    id: 'raw_concrete',
    label: 'Raw Concrete',
    shortLabel: 'Concrete',
    description: 'Industrial techno warehouse brushed slabs with expansion joints',
    swatch: 'linear-gradient(135deg, #2d3138 0%, #4b525c 55%, #23272d 100%)',
    roughness: 0.78,
    metalness: 0.06,
    envMapIntensity: 0.52,
    bumpScale: 0.032,
    repeat: 20,
    outdoor: false,
    recommendedSky: 'foggy_arena',
  },
  {
    id: 'wet_asphalt',
    label: 'Wet Asphalt',
    shortLabel: 'Asphalt',
    description: 'Rain-slicked dark tarmac with glossy reflective puddles for beams',
    swatch: 'linear-gradient(135deg, #12151c 0%, #262e3d 48%, #0f131a 100%)',
    roughness: 0.36,
    metalness: 0.14,
    envMapIntensity: 1.05,
    bumpScale: 0.036,
    repeat: 24,
    outdoor: true,
    recommendedSky: 'night',
  },
  {
    id: 'water_mirror',
    label: 'Reflective Water Pool',
    shortLabel: 'Water',
    description: 'Dark mirror lagoon with gentle animated shimmer for lakeside stages',
    swatch: 'linear-gradient(135deg, #061b2c 0%, #0d4b6e 50%, #041320 100%)',
    roughness: 0.09,
    metalness: 0.22,
    envMapIntensity: 1.5,
    bumpScale: 0.022,
    repeat: 18,
    outdoor: true,
    animatedWater: true,
    recommendedSky: 'twilight',
  },
  {
    id: 'stadium_turf',
    label: 'Stadium Turf',
    shortLabel: 'Stadium',
    description: 'Mowed striped arena pitch turf with crisp regulation chalk lines',
    swatch: 'repeating-linear-gradient(90deg, #1b4b24 0px, #1b4b24 10px, #256130 10px, #256130 20px)',
    roughness: 0.86,
    metalness: 0.02,
    envMapIntensity: 0.38,
    bumpScale: 0.028,
    repeat: 14,
    outdoor: true,
    recommendedSky: 'night',
  },
  {
    id: 'wood_planks',
    label: 'Wood Stage Deck',
    shortLabel: 'Wood',
    description: 'Rich varnished oak festival boardwalk & amphitheater timber planks',
    swatch: 'linear-gradient(135deg, #3c2716 0%, #684426 50%, #2e1d10 100%)',
    roughness: 0.56,
    metalness: 0.04,
    envMapIntensity: 0.65,
    bumpScale: 0.035,
    repeat: 24,
    outdoor: false,
    recommendedSky: 'desert_dusk',
  },
  {
    id: 'snow_ice',
    label: 'Snow & Ice',
    shortLabel: 'Alpine',
    description: 'Crystalline winter festival snowpack with glossy frozen ice patches',
    swatch: 'linear-gradient(135deg, #8aa5bf 0%, #cfe0f0 52%, #6d89a6 100%)',
    roughness: 0.48,
    metalness: 0.08,
    envMapIntensity: 0.9,
    bumpScale: 0.03,
    repeat: 22,
    outdoor: true,
    recommendedSky: 'alpine_night',
  },
  {
    id: 'club_marble',
    label: 'Obsidian Marble',
    shortLabel: 'Marble',
    description: 'Polished dark slate & warm gold-veined luxury club & gala tile',
    swatch: 'linear-gradient(135deg, #0d0f14 0%, #2a241b 48%, #c79f4b 52%, #0c0e12 100%)',
    roughness: 0.14,
    metalness: 0.18,
    envMapIntensity: 1.35,
    bumpScale: 0.012,
    repeat: 16,
    outdoor: false,
    recommendedSky: 'night',
  },
];

export const ARENA_SKY_MOODS: ArenaSkyMood[] = [
  {
    id: 'night',
    label: 'Pitch Night',
    swatch: 'linear-gradient(180deg, #020308 0%, #0a1020 100%)',
    bgHex: 0x030305,
    fogHex: 0x030305,
    fogBaseDensity: 0.0035,
    ambientSkyHex: 0x1e293b,
    ambientGroundHex: 0x04060a,
    ambientIntensity: 0.04,
    workLightBgHex: 0x0d1320,
    wallColorHex: 0x0d0e13,
    showIndoorWalls: true,
  },
  {
    id: 'twilight',
    label: 'Blue Twilight',
    swatch: 'linear-gradient(180deg, #071329 0%, #1d3258 100%)',
    bgHex: 0x08142b,
    fogHex: 0x0d1c38,
    fogBaseDensity: 0.0042,
    ambientSkyHex: 0x3b82f6,
    ambientGroundHex: 0x09131f,
    ambientIntensity: 0.18,
    workLightBgHex: 0x162642,
    wallColorHex: 0x0d1524,
    showIndoorWalls: false,
  },
  {
    id: 'desert_dusk',
    label: 'Desert Dusk',
    swatch: 'linear-gradient(180deg, #1b0f1b 0%, #5c2d1f 100%)',
    bgHex: 0x1a0f18,
    fogHex: 0x2e1918,
    fogBaseDensity: 0.0048,
    ambientSkyHex: 0xd97742,
    ambientGroundHex: 0x24160e,
    ambientIntensity: 0.22,
    workLightBgHex: 0x33201b,
    wallColorHex: 0x1c1211,
    showIndoorWalls: false,
  },
  {
    id: 'foggy_arena',
    label: 'Foggy Warehouse',
    swatch: 'linear-gradient(180deg, #0c1016 0%, #26303d 100%)',
    bgHex: 0x0c1017,
    fogHex: 0x161d28,
    fogBaseDensity: 0.0075,
    ambientSkyHex: 0x64748b,
    ambientGroundHex: 0x0e1116,
    ambientIntensity: 0.14,
    workLightBgHex: 0x1d2530,
    wallColorHex: 0x151921,
    showIndoorWalls: true,
  },
  {
    id: 'alpine_night',
    label: 'Alpine Aurora',
    swatch: 'linear-gradient(180deg, #041322 0%, #123e54 100%)',
    bgHex: 0x061626,
    fogHex: 0x0e273d,
    fogBaseDensity: 0.0045,
    ambientSkyHex: 0x38bdf8,
    ambientGroundHex: 0x1e293b,
    ambientIntensity: 0.22,
    workLightBgHex: 0x18344c,
    wallColorHex: 0x0c1b29,
    showIndoorWalls: false,
  },
];

export function getArenaFloorPreset(id?: string): ArenaFloorPreset {
  return ARENA_FLOOR_PRESETS.find((p) => p.id === id) ?? ARENA_FLOOR_PRESETS[0];
}

export function getArenaSkyMood(id?: string): ArenaSkyMood {
  return ARENA_SKY_MOODS.find((m) => m.id === id) ?? ARENA_SKY_MOODS[0];
}

export type ExpandedTrussSubType =
  | 'truss_tri_span'
  | 'truss_ladder_bar'
  | 'truss_t_junction'
  | 'truss_cross_4way'
  | 'truss_l_corner_90'
  | 'truss_octa_ring'
  | 'truss_diamond_frame'
  | 'truss_pyramid_roof'
  | 'truss_cantilever_arm'
  | 'truss_spiral_tower'
  | 'truss_semi_arch'
  | 'truss_heavy_spine'
  | 'truss_hinge_book'
  | 'truss_star_hub'
  | 'truss_dome_rib';

export type TrussSubType =
  | 'truss_vertical'
  | 'truss_horizontal'
  | 'truss_corner'
  | 'truss_arch'
  | 'truss_gable'
  | 'truss_flybar'
  | 'truss_circle_ring'
  | 'truss_hex_pod'
  | 'truss_curved_wing'
  | ExpandedTrussSubType;

export type TrussSpanLength = 1 | 2 | 4;

export interface TrussConfig {
  subType: TrussSubType;
  spanLength: TrussSpanLength;
  whiteCanopy: boolean;
}

export type BlockType =
  // Stage & LED + Festival Scenic
  | 'stage_block'
  | 'led_wall'
  | ExpandedLedScreenId
  | ExpandedStageDeckId
  | 'skull_monument'
  | 'rex_skull'
  | 'dino_horn_arch'
  | 'kaiju_monster'
  | 'ceremonial_vase'
  | 'kinetic_portal_gate'
  | 'mech_guardian'
  | 'plasma_orb_totem'
  | ExpandedScenicId
  // Rigging (24 Open-Frame Box Truss Types + Hoist/Roof + 15 Rigging Hardware)
  | TrussSubType
  | 'chain_hoist'
  | 'stage_roof'
  | RiggingHardwareId
  // Pro Audio
  | 'line_array'
  | 'subwoofer'
  | 'monitor_wedge'
  | 'dj_deck'
  // Pro Laser Hardware Lineup
  | ProLaserModelId
  // Pro Lighting & FX (Movers, Pixel Bars/Tubes, Hybrid Strobes, Kinetic, Atmos, +15 Pro)
  | 'beam_mover'
  | 'wash_mover'
  | 'gyro_orb_mover'
  | 'blinder'
  | PixelBarFixtureId
  | HybridStrobeFixtureId
  | KineticSystemId
  | ExpandedLightingFxId
  | 'cryo_jet'
  | 'aurora_cryo_gantry'
  | 'spark_fountain'
  | 'plasma_spark_wheel'
  | 'flame_jet'
  | 'flame_cannon'
  | 'haze_machine'
  // Control Systems & Software Hubs
  | ControlSystemId
  // Crowd & Barriers
  | 'mojo_barrier'
  | 'crowd_small'
  | 'crowd_row'
  | 'crowd_large'
  | 'foh_booth'
  // Optical Laser Bounce Mirror & Custom 3D Import
  | 'laser_bounce_mirror'
  | 'custom_glb_prop'
  // Pro Bonus Models (+24)
  | BonusPyroFxId
  | BonusScenicId
  | BonusAudioId
  | BonusVenueRigId
  | BonusLedId;

export type BuilderCategory =
  | 'Stage & LED'
  | 'Rigging'
  | 'Pro Audio'
  | 'Pro Lasers'
  | 'Lighting & FX'
  | 'Control Hubs'
  | 'Crowd & Barriers';

export const EXPANDED_TRUSS_TYPES: ExpandedTrussSubType[] = [
  'truss_tri_span',
  'truss_ladder_bar',
  'truss_t_junction',
  'truss_cross_4way',
  'truss_l_corner_90',
  'truss_octa_ring',
  'truss_diamond_frame',
  'truss_pyramid_roof',
  'truss_cantilever_arm',
  'truss_spiral_tower',
  'truss_semi_arch',
  'truss_heavy_spine',
  'truss_hinge_book',
  'truss_star_hub',
  'truss_dome_rib',
];

export const TRUSS_TYPES: TrussSubType[] = [
  'truss_vertical',
  'truss_horizontal',
  'truss_corner',
  'truss_arch',
  'truss_gable',
  'truss_flybar',
  'truss_circle_ring',
  'truss_hex_pod',
  'truss_curved_wing',
  ...EXPANDED_TRUSS_TYPES,
];

const TRUSS_SET = new Set<string>(TRUSS_TYPES);
const EXPANDED_TRUSS_SET = new Set<string>(EXPANDED_TRUSS_TYPES);

export function isTrussType(type: string): type is TrussSubType {
  return TRUSS_SET.has(type);
}

export function isExpandedTrussType(type: string): type is ExpandedTrussSubType {
  return EXPANDED_TRUSS_SET.has(type);
}

export interface TrussSubMenuOption {
  type: TrussSubType;
  label: string;
  shortLabel: string;
  description: string;
}

export const TRUSS_SUBMENU_ITEMS: TrussSubMenuOption[] = [
  {
    type: 'truss_vertical',
    label: 'Vertical Tower Pillar',
    shortLabel: 'Tower Pillar',
    description: '4-chord tower with steel baseplate & outriggers',
  },
  {
    type: 'truss_horizontal',
    label: 'Horizontal Span Beam',
    shortLabel: 'Span Beam',
    description: 'Open-frame horizontal span (1x, 2x, 4x lengths)',
  },
  {
    type: 'truss_corner',
    label: '6-Way Corner Junction Cube',
    shortLabel: '6-Way Cube',
    description: 'Open-frame 6-way coupler junction block',
  },
  {
    type: 'truss_arch',
    label: 'Curved Circular Arch',
    shortLabel: 'Arch / Goal',
    description: 'Curved goalpost truss for DJ booths & stage fronts',
  },
  {
    type: 'truss_gable',
    label: 'Pitched Gable Roof Truss',
    shortLabel: 'Gable Roof',
    description: 'Peaked festival roof truss with white canopy option',
  },
  {
    type: 'truss_flybar',
    label: 'Speaker Fly-Bar / PA Wing',
    shortLabel: 'PA Fly-Bar',
    description: 'Side extension outrigger arm for Line Arrays',
  },
  {
    type: 'truss_circle_ring',
    label: '360° Circular Box-Truss Halo',
    shortLabel: 'Circle Ring',
    description: '4m full 360° circular 4-chord box truss overhead halo ring',
  },
  {
    type: 'truss_hex_pod',
    label: 'Hexagonal Mothergrid Pod',
    shortLabel: 'Hex Pod',
    description: '6-sided touring hexagonal spider mothergrid truss with radial spokes',
  },
  {
    type: 'truss_curved_wing',
    label: 'Swept Festival Wing Boom',
    shortLabel: 'Wing Boom',
    description: 'Cantilevered sweeping curved festival side-boom arch truss',
  },
  // +15 Expanded Pro Aluminum Truss Lineup
  {
    type: 'truss_tri_span',
    label: 'Triangular F33 Span Beam',
    shortLabel: 'Tri F33',
    description: '2m 3-chord equilateral aluminum F33 truss with zigzag diagonal lacing',
  },
  {
    type: 'truss_ladder_bar',
    label: '2-Chord Ladder Drop Truss',
    shortLabel: 'Ladder Bar',
    description: '2m lightweight 2-chord ladder truss with welded rungs & clamp collars',
  },
  {
    type: 'truss_t_junction',
    label: '3-Way T-Junction Block',
    shortLabel: 'T-Junction',
    description: '4-chord 3-way aluminum T-branch truss node with conical spigots',
  },
  {
    type: 'truss_cross_4way',
    label: '4-Way Cross Grid Node',
    shortLabel: '4-Way Cross',
    description: 'Overhead mothergrid 4-way + intersection truss junction with gussets',
  },
  {
    type: 'truss_l_corner_90',
    label: '90° L-Corner Elbow Truss',
    shortLabel: '90° Elbow',
    description: 'Mitered 90-degree 4-chord aluminum corner elbow with diagonal brace',
  },
  {
    type: 'truss_octa_ring',
    label: 'Octagonal Arena Halo Truss',
    shortLabel: 'Octa Ring',
    description: '4.4m 8-sided octagonal box-truss halo with 8 radial coupler hubs',
  },
  {
    type: 'truss_diamond_frame',
    label: 'Diamond Portal Truss Frame',
    shortLabel: 'Diamond',
    description: '3.6m 45° architectural square diamond truss portal for center stage',
  },
  {
    type: 'truss_pyramid_roof',
    label: 'Pyramid Canopy Roof Truss',
    shortLabel: 'Pyramid',
    description: '4m×4m 4-slope pitched festival pyramid roof truss with apex boss',
  },
  {
    type: 'truss_cantilever_arm',
    label: 'Heavy Cantilever Outrigger',
    shortLabel: 'Cantilever',
    description: '3m tapered PA/video outrigger truss with diagonal steel tie-rod',
  },
  {
    type: 'truss_spiral_tower',
    label: 'Twisted Helix Totem Tower',
    shortLabel: 'Helix Tower',
    description: '3.2m sculptural twisted-chord aluminum festival totem with steel base',
  },
  {
    type: 'truss_semi_arch',
    label: 'Quarter-Arc Swept Leg',
    shortLabel: 'Quarter Arc',
    description: '2.8m sweeping 90° curved box-truss leg for wide stadium arches',
  },
  {
    type: 'truss_heavy_spine',
    label: 'HD Heavy-Duty Spine Truss',
    shortLabel: 'HD Spine',
    description: '4m deep-section stadium mothergrid spine truss with double-X lacing',
  },
  {
    type: 'truss_hinge_book',
    label: '45° Hinged Book-Corner',
    shortLabel: 'Book 45°',
    description: 'Dual-clevis hinged corner truss angled at 45° rake with steel pins',
  },
  {
    type: 'truss_star_hub',
    label: '5-Point Star Overhead Grid',
    shortLabel: 'Star Grid',
    description: '4.6m dramatic 5-pointed star overhead lighting box-truss pod',
  },
  {
    type: 'truss_dome_rib',
    label: 'Geodesic Dome Rib Canopy',
    shortLabel: 'Dome Rib',
    description: '4.8m intersecting dual-arch geodesic festival dome truss canopy',
  },
];

export type StageShape = 'cube' | 'wedge' | 'ramp' | 'cylinder' | 'triangle';
export type StageWidthScale = 1 | 2 | 4;
export type StageHeightScale = 0.5 | 1 | 2;

export interface StageBlockConfig {
  shape: StageShape;
  scaleW: StageWidthScale;
  scaleH: StageHeightScale;
}

export type LedMappingMode = 'unified' | 'per_panel';

export interface LedWallConfig {
  width: number;  // 1..12m
  height: number; // 1..8m
  useMedia: boolean;
  videoPlaying?: boolean;
  mappingMode?: LedMappingMode;
}

export type VjStreamStatus =
  | 'idle'
  | 'connecting'
  | 'waiting'
  | 'connected'
  | 'streaming'
  | 'error';

export interface LedMediaState {
  kind: 'none' | 'video' | 'image' | 'stream';
  name: string;
  useMedia: boolean;
  error: string | null;
  sizeBytes?: number;
  loading?: boolean;
}

export interface CatalogItem {
  type: BlockType;
  label: string;
  shortLabel: string;
  category: BuilderCategory;
  subGroup?: string;
  badge?: string;
  description: string;
}

export const PRO_LASER_MODELS: ProLaserModelId[] = [
  // KVANT Lasers
  'kvant_spectrum_25',
  'kvant_spectrum_30',
  'kvant_spectrum',
  'kvant_spectrum_40',
  'kvant_atom_30',
  'kvant_atom_42',
  'kvant_atom_58',
  'kvant_clubmax_6000',
  'kvant_clubmax_10',
  'kvant_clubmax_24',
  'kvant_architect_100',
  'kvant_architect',
  'kvant_logolas',
  // Lightwave International
  'lightwave_prism_30',
  'lightwave_prism_60',
  'lightwave_x_series',
  // RTI (Ray Technologies)
  'rti_piko_20',
  'rti_piko_30',
  'rti_piko_50',
  'rti_nano_30',
  'rti_nano_60',
  'rti_nano_120',
  // LaserAnimation Sollinger
  'las_phaenon_30',
  'las_phaenon_60',
  'las_blitz',
  // tarm & Laserworld
  'tarm_10',
  'tarm_20',
  'tarm_30',
  'tarm_40',
  'pl_10000',
  'pl_20000',
  'pl_30000',
  'beambar_10r',
  'ds_1000rgb',
  // Other Pro Lasers
  'ivl_photon',
  'skywriter_m20',
  'scorpion_dual',
  'circular_halo_360',
  // Expanded Pro Lasers (+15)
  'kvant_maxim_60',
  'kvant_burstberry_8',
  'kvant_epic_270',
  'rti_angst_80',
  'rti_velox_45',
  'las_sollinger_100',
  'tarm_hd_50',
  'lw_beambar_12g',
  'lw_pure_micro_12',
  'ivl_dice',
  'ivl_carre',
  'ayrton_cobra_laser',
  'robe_pointe_laser',
  'laser_tri_prism_pod',
  'laser_arc_crown',
  'laser_matrix_wall_16',
  'laser_drone_pod',
  'laser_rotary_lighthouse',
];

export const EXPANDED_PRO_LASER_MODELS: ProLaserModelId[] = [
  'kvant_maxim_60',
  'kvant_burstberry_8',
  'kvant_epic_270',
  'rti_angst_80',
  'rti_velox_45',
  'las_sollinger_100',
  'tarm_hd_50',
  'lw_beambar_12g',
  'lw_pure_micro_12',
  'ivl_dice',
  'ivl_carre',
  'ayrton_cobra_laser',
  'robe_pointe_laser',
  'laser_tri_prism_pod',
  'laser_arc_crown',
];

export const PIXEL_BAR_MODELS: PixelBarFixtureId[] = [
  'astera_titan_tube',
  'astera_helios_tube',
  'glp_x4_bar_20',
  'glp_x5_bar_1000',
  'chauvet_pxl_bar_16',
  'chauvet_strike_array_4',
  'ayrton_magicblade_r',
];

export const HYBRID_STROBE_MODELS: HybridStrobeFixtureId[] = [
  'glp_jdc1',
  'glp_jdc2_ip',
  'martin_atomic_3000',
  'sgm_q7_q8',
  'robe_tetra2',
  'robe_tetrax',
];

export const KINETIC_SYSTEM_MODELS: KineticSystemId[] = [
  'kinetic_winch',
  'kinetic_truss_tri',
  'madrix_pixel_ctrl',
];

export const EXPANDED_LIGHTING_FX_MODELS: ExpandedLightingFxId[] = [
  'robe_megapointe',
  'martin_mac_ultra',
  'claypaky_sharpy_x',
  'ayrton_perseo_beam',
  'retro_sunstrip_8',
  'portman_p1_retro',
  'astera_pixelbrick',
  'chauvet_nexus_5x5',
  'elation_chorus_line',
  'chauvet_color_strike_m',
  'acme_tornado_5',
  'kinetic_led_ring',
  'mirror_disco_ball',
  'confetti_stadium_blower',
  'low_fog_chiller',
];

export const RIGGING_HARDWARE_MODELS: RiggingHardwareId[] = [
  'rig_sleeve_block',
  'rig_top_head_block',
  'rig_outrigger_base',
  'rig_water_ballast',
  'rig_genie_lift',
  'rig_spreader_beam',
  'rig_bridle_apex',
  'rig_pa_bumper',
  'rig_chain_bag',
  'rig_scaff_tower',
  'rig_cable_bridge',
  'rig_catwalk_grate',
  'rig_gantry_goal',
  'rig_clamp_t_bar',
  'rig_distro_rack',
];

export const EXPANDED_SCENIC_MODELS: ExpandedScenicId[] = [
  'scenic_lotus_bloom',
  'scenic_phoenix_wings',
  'scenic_clockwork_rose',
  'scenic_crystal_cluster',
  'scenic_mayan_pyramid',
  'scenic_torii_gate',
  'scenic_gothic_rose_arch',
  'scenic_desert_palm',
  'scenic_volcanic_pillar',
  'scenic_roman_column',
  'scenic_owl_totem',
  'scenic_kinetic_fan',
  'scenic_water_fountain',
  'scenic_infinity_mirror',
  'scenic_tree_of_life',
];

export const EXPANDED_LED_SCREEN_MODELS: ExpandedLedScreenId[] = [
  'led_curved_wall',
  'led_cylinder_column',
  'led_transparent_mesh',
  'led_floating_cube',
  'led_hex_totem',
  'led_diamond_screen',
  'led_arch_portal',
  'led_floor_tile',
  'led_ceiling_canopy',
  'led_dj_facade',
];

export const EXPANDED_STAGE_DECK_MODELS: ExpandedStageDeckId[] = [
  'stage_stairs_pro',
  'stage_catwalk_runway',
  'stage_round_riser',
  'stage_hex_deck',
  'stage_guardrail_bar',
];

export const CONTROL_SYSTEM_MODELS: ControlSystemId[] = [
  'pangolin_fb4',
  'pangolin_beyond',
  'pangolin_quickshow',
  'ma_grandma3',
  'chamsys_magicq',
  'avolites_titan',
  'resolume_arena',
];

export const BONUS_LASER_MODELS: BonusLaserId[] = [
  'laser_matrix_wall_16',
  'laser_drone_pod',
  'laser_rotary_lighthouse',
];

export const BONUS_PYRO_FX_MODELS: BonusPyroFxId[] = [
  'pyro_mortar_rack',
  'pyro_mine_box',
  'co2_cryo_bazooka',
  'bubble_snow_machine',
  'fx_followspot_pro',
  'fx_festoon_arch',
];

export const BONUS_SCENIC_MODELS: BonusScenicId[] = [
  'scenic_ferris_wheel',
  'scenic_medusa_jellyfish',
  'scenic_geodesic_dome',
  'scenic_astronaut_helmet',
  'scenic_neon_butterfly',
  'scenic_laser_pyramid',
];

export const BONUS_AUDIO_MODELS: BonusAudioId[] = [
  'audio_cardioid_sub_stack',
  'audio_cdj_table_pro',
  'audio_drum_kit_pro',
  'audio_synth_rig',
  'audio_delay_tower',
];

export const BONUS_VENUE_RIG_MODELS: BonusVenueRigId[] = [
  'rig_vip_skybox',
  'rig_camera_jib',
  'rig_spot_tower',
];

export const BONUS_LED_MODELS: BonusLedId[] = ['led_ribbon_wave'];

export const BONUS_PRO_MODELS: BonusProModelId[] = [
  ...BONUS_LASER_MODELS,
  ...BONUS_PYRO_FX_MODELS,
  ...BONUS_SCENIC_MODELS,
  ...BONUS_AUDIO_MODELS,
  ...BONUS_VENUE_RIG_MODELS,
  ...BONUS_LED_MODELS,
];

export const PRO_LASER_SET = new Set<string>(PRO_LASER_MODELS);
export const PIXEL_BAR_SET = new Set<string>(PIXEL_BAR_MODELS);
export const HYBRID_STROBE_SET = new Set<string>(HYBRID_STROBE_MODELS);
export const KINETIC_SYSTEM_SET = new Set<string>(KINETIC_SYSTEM_MODELS);
export const EXPANDED_LIGHTING_FX_SET = new Set<string>(EXPANDED_LIGHTING_FX_MODELS);
export const RIGGING_HARDWARE_SET = new Set<string>(RIGGING_HARDWARE_MODELS);
export const EXPANDED_SCENIC_SET = new Set<string>(EXPANDED_SCENIC_MODELS);
export const EXPANDED_LED_SCREEN_SET = new Set<string>(EXPANDED_LED_SCREEN_MODELS);
export const EXPANDED_STAGE_DECK_SET = new Set<string>(EXPANDED_STAGE_DECK_MODELS);
export const CONTROL_SYSTEM_SET = new Set<string>(CONTROL_SYSTEM_MODELS);
export const BONUS_PRO_SET = new Set<string>(BONUS_PRO_MODELS);
export const BONUS_LASER_SET = new Set<string>(BONUS_LASER_MODELS);
export const BONUS_PYRO_FX_SET = new Set<string>(BONUS_PYRO_FX_MODELS);
export const BONUS_SCENIC_SET = new Set<string>(BONUS_SCENIC_MODELS);
export const BONUS_AUDIO_SET = new Set<string>(BONUS_AUDIO_MODELS);
export const BONUS_VENUE_RIG_SET = new Set<string>(BONUS_VENUE_RIG_MODELS);
export const BONUS_LED_SET = new Set<string>(BONUS_LED_MODELS);

export function isBonusProModel(type: string): type is BonusProModelId {
  return BONUS_PRO_SET.has(type);
}

export function isBonusLaserModel(type: string): type is BonusLaserId {
  return BONUS_LASER_SET.has(type);
}

export function isBonusPyroFxType(type: string): type is BonusPyroFxId {
  return BONUS_PYRO_FX_SET.has(type);
}

export function isBonusAudioType(type: string): type is BonusAudioId {
  return BONUS_AUDIO_SET.has(type);
}

export function isFireworkMortarType(type: string): boolean {
  return type === 'pyro_mortar_rack' || type === 'pyro_mine_box';
}

export function isProLaserType(type: string): type is ProLaserModelId {
  return PRO_LASER_SET.has(type);
}

export function isPixelBarType(type: string): type is PixelBarFixtureId {
  return PIXEL_BAR_SET.has(type);
}

export function isHybridStrobeType(type: string): type is HybridStrobeFixtureId {
  return HYBRID_STROBE_SET.has(type);
}

export function isKineticSystemType(type: string): type is KineticSystemId {
  return KINETIC_SYSTEM_SET.has(type);
}

export function isExpandedLightingFxType(type: string): type is ExpandedLightingFxId {
  return EXPANDED_LIGHTING_FX_SET.has(type);
}

export function isRiggingHardwareType(type: string): type is RiggingHardwareId {
  return RIGGING_HARDWARE_SET.has(type);
}

export function isExpandedScenicType(type: string): type is ExpandedScenicId {
  return EXPANDED_SCENIC_SET.has(type);
}

export function isExpandedLedScreenType(type: string): type is ExpandedLedScreenId {
  return EXPANDED_LED_SCREEN_SET.has(type);
}

export function isAnyLedWallType(type: string): boolean {
  return type === 'led_wall' || EXPANDED_LED_SCREEN_SET.has(type) || BONUS_LED_SET.has(type);
}

export function isExpandedStageDeckType(type: string): type is ExpandedStageDeckId {
  return EXPANDED_STAGE_DECK_SET.has(type);
}

export function isControlSystemType(type: string): type is ControlSystemId {
  return CONTROL_SYSTEM_SET.has(type);
}

export type CrowdBlockType = 'crowd_small' | 'crowd_row' | 'crowd_large';

const CROWD_SET = new Set<string>(['crowd_small', 'crowd_row', 'crowd_large']);
const CROWD_BARRIER_SET = new Set<string>([
  'mojo_barrier',
  'crowd_small',
  'crowd_row',
  'crowd_large',
  'foh_booth',
]);

export function isCrowdBlockType(type: string): type is CrowdBlockType {
  return CROWD_SET.has(type);
}

export function isBarrierBlockType(type: string): type is 'mojo_barrier' {
  return type === 'mojo_barrier';
}

export function isCrowdOrBarrierType(type: string): boolean {
  return CROWD_BARRIER_SET.has(type);
}

export function isStageScenicType(
  type: string
): type is
  | 'skull_monument'
  | 'rex_skull'
  | 'dino_horn_arch'
  | 'kaiju_monster'
  | 'ceremonial_vase'
  | 'kinetic_portal_gate'
  | 'mech_guardian'
  | 'plasma_orb_totem'
  | ExpandedScenicId
  | BonusScenicId {
  return (
    type === 'skull_monument' ||
    type === 'rex_skull' ||
    type === 'dino_horn_arch' ||
    type === 'kaiju_monster' ||
    type === 'ceremonial_vase' ||
    type === 'kinetic_portal_gate' ||
    type === 'mech_guardian' ||
    type === 'plasma_orb_totem' ||
    EXPANDED_SCENIC_SET.has(type) ||
    BONUS_SCENIC_SET.has(type)
  );
}

export function isCalibratableType(type: BlockType): boolean {
  return (
    isProLaserType(type) ||
    isPixelBarType(type) ||
    isHybridStrobeType(type) ||
    (isExpandedLightingFxType(type) &&
      type !== 'confetti_stadium_blower' &&
      type !== 'low_fog_chiller') ||
    type === 'kinetic_winch' ||
    type === 'kinetic_truss_tri' ||
    type === 'beam_mover' ||
    type === 'wash_mover' ||
    type === 'gyro_orb_mover' ||
    isAnyLedWallType(type) ||
    type === 'blinder'
  );
}

const BASE_MOUNTED_RIG_SET = new Set<string>([
  'beam_mover',
  'wash_mover',
  'gyro_orb_mover',
  'robe_megapointe',
  'martin_mac_ultra',
  'claypaky_sharpy_x',
  'ayrton_perseo_beam',
  'ayrton_cobra_laser',
  'robe_pointe_laser',
  'kvant_architect',
  'kvant_architect_100',
  'kvant_epic_270',
  'kvant_burstberry_8',
  'circular_halo_360',
  'laser_tri_prism_pod',
  'laser_arc_crown',
  'cryo_jet',
  'aurora_cryo_gantry',
  'spark_fountain',
  'plasma_spark_wheel',
  'flame_jet',
  'flame_cannon',
  'haze_machine',
  'confetti_stadium_blower',
  'low_fog_chiller',
  'kinetic_winch',
  'kinetic_truss_tri',
  'kinetic_led_ring',
  'mirror_disco_ball',
  'laser_bounce_mirror',
  'madrix_pixel_ctrl',
  ...CONTROL_SYSTEM_MODELS,
]);

const FRONT_FACING_RIG_SET = new Set<string>([
  ...PRO_LASER_MODELS.filter(
    (m) =>
      m !== 'kvant_architect' &&
      m !== 'kvant_architect_100' &&
      m !== 'kvant_epic_270' &&
      m !== 'kvant_burstberry_8' &&
      m !== 'circular_halo_360' &&
      m !== 'laser_tri_prism_pod' &&
      m !== 'laser_arc_crown' &&
      m !== 'ayrton_cobra_laser' &&
      m !== 'robe_pointe_laser'
  ),
  ...PIXEL_BAR_MODELS,
  ...HYBRID_STROBE_MODELS,
  'retro_sunstrip_8',
  'portman_p1_retro',
  'astera_pixelbrick',
  'chauvet_nexus_5x5',
  'elation_chorus_line',
  'chauvet_color_strike_m',
  'acme_tornado_5',
  'blinder',
]);

const UPRIGHT_AUDIO_RIG_SET = new Set<string>([
  'line_array',
  'subwoofer',
  'monitor_wedge',
  'chain_hoist',
  'rig_chain_bag',
  'rig_bridle_apex',
  'rig_spreader_beam',
  'rig_pa_bumper',
  'rig_clamp_t_bar',
]);

export function isSurfaceRiggableType(type: BlockType): boolean {
  return (
    BASE_MOUNTED_RIG_SET.has(type) ||
    FRONT_FACING_RIG_SET.has(type) ||
    UPRIGHT_AUDIO_RIG_SET.has(type)
  );
}

export function isBaseMountedRigType(type: BlockType): boolean {
  return BASE_MOUNTED_RIG_SET.has(type);
}

export function isUprightAudioRigType(type: BlockType): boolean {
  return UPRIGHT_AUDIO_RIG_SET.has(type);
}

export function getDefaultDmxGroup(type: BlockType): DmxGroupId {
  if (isProLaserType(type)) return 'A';
  if (
    type === 'beam_mover' ||
    type === 'wash_mover' ||
    type === 'gyro_orb_mover' ||
    isPixelBarType(type) ||
    isHybridStrobeType(type) ||
    isExpandedLightingFxType(type) ||
    type === 'kinetic_winch' ||
    type === 'kinetic_truss_tri'
  ) {
    return 'B';
  }
  if (isAnyLedWallType(type)) return 'C';
  return 'D';
}

export function createDefaultCalibration(type: BlockType): FixtureCalibration {
  return {
    dmxGroup: getDefaultDmxGroup(type),
    panOffset: 0,
    tiltOffset: 0,
    beamThickness: 1.0,
    scanSafetyMinTilt: -0.45,
    scanSafetyMaxPan: 1.0,
    ledBrightness: 1.0,
    ivlCurtainTilt: 0,
    invertPan: false,
    invertTilt: false,
  };
}

export const CATALOG_ITEMS: CatalogItem[] = [
  // Stage & LED (Core + 15 New Stage Decks & Pro LED Structures)
  {
    type: 'stage_block',
    label: 'Stage Deck / Block',
    shortLabel: 'Stage',
    category: 'Stage & LED',
    subGroup: 'Stage Decks',
    description: 'Customizable stage shape (Cube, Wedge, Ramp, Cylinder, Triangle)',
  },
  {
    type: 'led_wall',
    label: 'LED Video Wall',
    shortLabel: 'LED Wall',
    category: 'Stage & LED',
    subGroup: 'LED Structures',
    description: 'Resizable LED screen with VJ visuals or unlimited-size Video/Image upload',
  },
  // +10 Pro LED Video Structures (all support live shader + uploaded video/VJ stream)
  {
    type: 'led_curved_wall',
    label: 'Curved Arena LED Wall',
    shortLabel: 'Curved LED',
    category: 'Stage & LED',
    subGroup: 'LED Structures',
    badge: 'VIDEO',
    description: '6m×3.2m concave sweeping seamless touring LED screen with curved rear truss spine',
  },
  {
    type: 'led_cylinder_column',
    label: '360° Cylindrical LED Tower',
    shortLabel: 'LED Column',
    category: 'Stage & LED',
    subGroup: 'LED Structures',
    badge: '360°',
    description: '1.4m×4.2m seamless wrap-around cylindrical video pillar with steel base & hoist ring',
  },
  {
    type: 'led_transparent_mesh',
    label: 'Transparent Mesh LED Screen',
    shortLabel: 'Mesh LED',
    category: 'Stage & LED',
    subGroup: 'LED Structures',
    badge: 'MESH',
    description: '4m×3m wind-permeable touring blow-through LED slat curtain for outdoor mainstages',
  },
  {
    type: 'led_floating_cube',
    label: 'Suspended 4-Sided LED Cube',
    shortLabel: 'LED Cube',
    category: 'Stage & LED',
    subGroup: 'LED Structures',
    badge: '4-SIDE',
    description: '2m×2m×2m arena scoreboard-style 4-face video cube with chamfered steel rigging cage',
  },
  {
    type: 'led_hex_totem',
    label: 'Hexagonal LED Video Pod',
    shortLabel: 'LED Hex',
    category: 'Stage & LED',
    subGroup: 'LED Structures',
    badge: 'HEX',
    description: '2.8m beveled hexagonal LED video screen pod with rear aluminum mounting spider',
  },
  {
    type: 'led_diamond_screen',
    label: 'Diamond LED Video Panel',
    shortLabel: 'LED Diamond',
    category: 'Stage & LED',
    subGroup: 'LED Structures',
    badge: 'VIDEO',
    description: '2.8m tilted 45° architectural diamond video panel with reinforced rear X-brace',
  },
  {
    type: 'led_arch_portal',
    label: 'LED Archway Ribbon Screen',
    shortLabel: 'LED Arch',
    category: 'Stage & LED',
    subGroup: 'LED Structures',
    badge: 'ARCH',
    description: '4.8m×4.2m sweeping curved architectural LED ribbon portal for DJ backdrops',
  },
  {
    type: 'led_floor_tile',
    label: 'Interactive LED Dancefloor',
    shortLabel: 'LED Floor',
    category: 'Stage & LED',
    subGroup: 'LED Structures',
    badge: '4x4m',
    description: 'Walkable 4m×4m low-profile tempered-glass LED video floor with aluminum ramp trim',
  },
  {
    type: 'led_ceiling_canopy',
    label: 'Overhead LED Ceiling Tile',
    shortLabel: 'LED Ceiling',
    category: 'Stage & LED',
    subGroup: 'LED Structures',
    badge: 'RIGGED',
    description: '4m×3m downward-facing rigged overhead video canopy panel with suspension corners',
  },
  {
    type: 'led_dj_facade',
    label: 'Curved LED DJ Booth Facade',
    shortLabel: 'DJ LED Desk',
    category: 'Stage & LED',
    subGroup: 'LED Structures',
    badge: 'BOOTH',
    description: '3.2m touring DJ riser wrapped in a seamless curved front video screen & dual wings',
  },
  // +5 Pro Stage Architecture Decks
  {
    type: 'stage_stairs_pro',
    label: 'Touring Stage Stairs',
    shortLabel: 'Stage Stairs',
    category: 'Stage & LED',
    subGroup: 'Stage Decks',
    badge: '4-STEP',
    description: '1.8m wide 4-step anti-slip aluminum stage staircase with twin steel safety handrails',
  },
  {
    type: 'stage_catwalk_runway',
    label: 'Illuminated Catwalk Runway',
    shortLabel: 'Catwalk',
    category: 'Stage & LED',
    subGroup: 'Stage Decks',
    badge: '4m',
    description: '4m×1.6m thrust runway deck with brushed edge nosing & reactive LED perimeter strips',
  },
  {
    type: 'stage_round_riser',
    label: 'Circular Drum / VIP Riser',
    shortLabel: 'Round Riser',
    category: 'Stage & LED',
    subGroup: 'Stage Decks',
    badge: '3m',
    description: '3m circular two-tier aluminum stage riser with recessed RGB apron lighting',
  },
  {
    type: 'stage_hex_deck',
    label: 'Hexagonal Modular Deck',
    shortLabel: 'Hex Deck',
    category: 'Stage & LED',
    subGroup: 'Stage Decks',
    badge: 'HEX',
    description: '2.8m flat-top touring hexagonal stage deck with galvanized scaffolding legs & braces',
  },
  {
    type: 'stage_guardrail_bar',
    label: 'Stage Safety Handrail',
    shortLabel: 'Guardrail',
    category: 'Stage & LED',
    subGroup: 'Stage Decks',
    badge: 'SAFETY',
    description: '2.4m powder-coated steel rear-of-stage safety rail with mid-bar & toe kick-plate',
  },
  // Festival Scenic (Existing 8)
  {
    type: 'skull_monument',
    label: 'Prehistoric Skull Monolith',
    shortLabel: 'Dino Skull',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'LOST LANDS',
    description: 'Colossal horned prehistoric skull monument with reactive glowing eye sockets & bronze tusks',
  },
  {
    type: 'ceremonial_vase',
    label: 'Ancient Ceremonial Vase',
    shortLabel: 'Temple Vase',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'SCENIC',
    description: 'Carved basalt & bronze temple urn brazier with illuminated sacred ember rim',
  },
  {
    type: 'rex_skull',
    label: 'Colossal T-Rex Apex Skull',
    shortLabel: 'T-Rex Skull',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'APEX',
    description: 'Massive jaw-open T-Rex fossil centerpiece with magma backlight rib halo & glowing sockets',
  },
  {
    type: 'dino_horn_arch',
    label: 'Prehistoric Bone Horn Arch Wing',
    shortLabel: 'Horn Arch',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'WING',
    description: 'Sweeping segmented bone horn wing with illuminated red-amber rib bars (mirror left/right)',
  },
  {
    type: 'kaiju_monster',
    label: 'Kaiju Magma Dino Beast',
    shortLabel: 'Kaiju Beast',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'MONSTER',
    description: 'Towering prehistoric clawed dinosaur monster with glowing dorsal spines & molten roar',
  },
  {
    type: 'kinetic_portal_gate',
    label: 'Cyber Totem Portal Arch',
    shortLabel: 'Cyber Portal',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'PORTAL',
    description: 'Towering 6.4m obsidian & brushed-gold dimensional gate with counter-rotating rune rings & swirling plasma iris',
  },
  {
    type: 'mech_guardian',
    label: 'Mecha Titan Colossus',
    shortLabel: 'Mecha Titan',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'TITAN',
    description: 'Futuristic armored 4.6m cyber-titan guardian with spinning arc-reactor chest core & glowing visor',
  },
  {
    type: 'plasma_orb_totem',
    label: 'Tesla Plasma Obelisk',
    shortLabel: 'Tesla Totem',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'PLASMA',
    description: 'Obsidian monolith cradling a levitating geodesic plasma core with orbiting gold gyroscope rings',
  },
  // +15 Diverse Realistic Non-Skull Festival Scenic Centerpieces
  {
    type: 'scenic_lotus_bloom',
    label: 'Sacred Lotus Pavilion',
    shortLabel: 'Lotus Bloom',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'BOTANIC',
    description: '4.6m sculpted pearlescent & rose-gold layered blooming lotus with luminous pistil core',
  },
  {
    type: 'scenic_phoenix_wings',
    label: 'Mechanical Phoenix Wings',
    shortLabel: 'Phoenix Wing',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'WINGS',
    description: '5.8m wide articulated brushed-gold & obsidian feather-blade wings with backlit veins',
  },
  {
    type: 'scenic_clockwork_rose',
    label: 'Steampunk Astrolabe Clock',
    shortLabel: 'Astrolabe',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'CLOCK',
    description: '4.8m monumental brass & bronze counter-rotating clockwork gears with filigree dial',
  },
  {
    type: 'scenic_crystal_cluster',
    label: 'Prism Quartz Crystal Spire',
    shortLabel: 'Crystal Spire',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'PRISM',
    description: '4.2m cluster of sharp translucent quartz spires rooted in dark volcanic basalt',
  },
  {
    type: 'scenic_mayan_pyramid',
    label: 'Aztec Stepped Sun Altar',
    shortLabel: 'Sun Altar',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'TEMPLE',
    description: '4.2m carved limestone stepped temple with gilded sun medallion & glowing braziers',
  },
  {
    type: 'scenic_torii_gate',
    label: 'Neo-Tokyo Torii Gate',
    shortLabel: 'Torii Gate',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'NEO',
    description: '5.4m lacquered vermilion & dark cedar Japanese Torii arch with reactive neon inlays',
  },
  {
    type: 'scenic_gothic_rose_arch',
    label: 'Cathedral Gothic Arch',
    shortLabel: 'Gothic Arch',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'CATHEDRAL',
    description: '5.6m carved stone pointed cathedral arch with illuminated stained-glass rose window',
  },
  {
    type: 'scenic_desert_palm',
    label: 'Illuminated Festival Palm',
    shortLabel: 'Fest Palm',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'PALM',
    description: '5.2m curved segmented desert fan palm with 12 arched fronds & architectural uplight',
  },
  {
    type: 'scenic_volcanic_pillar',
    label: 'Basalt Column Monolith',
    shortLabel: 'Basalt Rock',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'TERRAIN',
    description: '3.9m clustered hexagonal volcanic basalt rock columns with glowing fissure veins',
  },
  {
    type: 'scenic_roman_column',
    label: 'Corinthian Marble Column',
    shortLabel: 'Marble Col',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'CLASSIC',
    description: '4.6m fluted travertine column with stepped plinth, gilded capital & uplight collar',
  },
  {
    type: 'scenic_owl_totem',
    label: 'Celestial Owl Guardian',
    shortLabel: 'Owl Totem',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'OWL',
    description: '4.8m articulated brass & slate festival owl centerpiece with glowing aperture eyes',
  },
  {
    type: 'scenic_kinetic_fan',
    label: 'Art-Deco Sunburst Fan',
    shortLabel: 'Sunburst',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'DECO',
    description: '5.2m gilded brass & matte-black radiating Art-Deco sun rays with sequential glow ribs',
  },
  {
    type: 'scenic_water_fountain',
    label: 'Illuminated Stage Fountain',
    shortLabel: 'Water Jet',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'HYDRO',
    description: '3.6m stone basin with 7 pulsing audio-reactive backlit vertical water-jet plumes',
  },
  {
    type: 'scenic_infinity_mirror',
    label: 'Infinity Tunnel Archway',
    shortLabel: 'Infinity Arch',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'MIRROR',
    description: '4.4m recessed hexagonal infinity-mirror portal with cascading multi-layer LED rings',
  },
  {
    type: 'scenic_tree_of_life',
    label: 'Luminous Canopy Tree',
    shortLabel: 'Canopy Tree',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'ORGANIC',
    description: '5.4m sculpted twisted-bronze festival tree with sprawling branches & luminous orb canopy',
  },

  // ================== RIGGING (24 Aluminum Box Trusses + 16 Pro Hardware) ==================
  {
    type: 'truss_vertical',
    label: 'Vertical Tower Pillar',
    shortLabel: 'Tower Truss',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: '4-CHORD',
    description: '4-chord aluminum tower pillar with steel baseplate & outriggers',
  },
  {
    type: 'truss_horizontal',
    label: 'Horizontal Span Beam',
    shortLabel: 'Span Beam',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: '1-4x',
    description: 'Open-frame horizontal span beam (1x, 2x, 4x lengths)',
  },
  {
    type: 'truss_corner',
    label: '6-Way Corner Junction Cube',
    shortLabel: '6-Way Cube',
    category: 'Rigging',
    subGroup: 'Truss',
    description: 'Open-frame 6-way coupler junction block',
  },
  {
    type: 'truss_arch',
    label: 'Curved Circular Arch',
    shortLabel: 'Arch Truss',
    category: 'Rigging',
    subGroup: 'Truss',
    description: 'Curved goalpost truss for DJ booths & stage fronts',
  },
  {
    type: 'truss_gable',
    label: 'Pitched Gable Roof Truss',
    shortLabel: 'Gable Roof',
    category: 'Rigging',
    subGroup: 'Truss',
    description: 'Peaked festival roof truss with white canopy option',
  },
  {
    type: 'truss_flybar',
    label: 'Speaker Fly-Bar / PA Wing',
    shortLabel: 'PA Fly-Bar',
    category: 'Rigging',
    subGroup: 'Truss',
    description: 'Side extension outrigger arm for Line Arrays',
  },
  {
    type: 'truss_circle_ring',
    label: '360° Circular Box-Truss Halo',
    shortLabel: 'Circle Ring',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: '360°',
    description: '4m full 360° circular 4-chord box truss overhead halo ring',
  },
  {
    type: 'truss_hex_pod',
    label: 'Hexagonal Mothergrid Pod',
    shortLabel: 'Hex Pod',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: 'HEX',
    description: '6-sided touring hexagonal spider mothergrid truss with radial spokes',
  },
  {
    type: 'truss_curved_wing',
    label: 'Swept Festival Wing Boom',
    shortLabel: 'Wing Boom',
    category: 'Rigging',
    subGroup: 'Truss',
    description: 'Cantilevered sweeping curved festival side-boom arch truss',
  },
  // +15 New Pro Truss Types
  {
    type: 'truss_tri_span',
    label: 'Triangular F33 Span Beam',
    shortLabel: 'Tri F33',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: 'F33',
    description: '2m 3-chord equilateral aluminum F33 truss with zigzag diagonal lacing',
  },
  {
    type: 'truss_ladder_bar',
    label: '2-Chord Ladder Drop Truss',
    shortLabel: 'Ladder Bar',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: 'F32',
    description: '2m lightweight 2-chord ladder truss with welded rungs & clamp collars',
  },
  {
    type: 'truss_t_junction',
    label: '3-Way T-Junction Block',
    shortLabel: 'T-Junction',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: '3-WAY',
    description: '4-chord 3-way aluminum T-branch truss node with conical spigots',
  },
  {
    type: 'truss_cross_4way',
    label: '4-Way Cross Grid Node',
    shortLabel: '4-Way Cross',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: '4-WAY',
    description: 'Overhead mothergrid 4-way + intersection truss junction with gussets',
  },
  {
    type: 'truss_l_corner_90',
    label: '90° L-Corner Elbow Truss',
    shortLabel: '90° Elbow',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: '90°',
    description: 'Mitered 90-degree 4-chord aluminum corner elbow with diagonal brace',
  },
  {
    type: 'truss_octa_ring',
    label: 'Octagonal Arena Halo Truss',
    shortLabel: 'Octa Ring',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: '8-SIDE',
    description: '4.4m 8-sided octagonal box-truss halo with 8 radial coupler hubs',
  },
  {
    type: 'truss_diamond_frame',
    label: 'Diamond Portal Truss Frame',
    shortLabel: 'Diamond',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: 'PORTAL',
    description: '3.6m 45° architectural square diamond truss portal for center stage',
  },
  {
    type: 'truss_pyramid_roof',
    label: 'Pyramid Canopy Roof Truss',
    shortLabel: 'Pyramid',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: 'ROOF',
    description: '4m×4m 4-slope pitched festival pyramid roof truss with apex boss',
  },
  {
    type: 'truss_cantilever_arm',
    label: 'Heavy Cantilever Outrigger',
    shortLabel: 'Cantilever',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: '3m',
    description: '3m tapered PA/video outrigger truss with diagonal steel tie-rod',
  },
  {
    type: 'truss_spiral_tower',
    label: 'Twisted Helix Totem Tower',
    shortLabel: 'Helix Tower',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: 'HELIX',
    description: '3.2m sculptural twisted-chord aluminum festival totem with steel base',
  },
  {
    type: 'truss_semi_arch',
    label: 'Quarter-Arc Swept Leg',
    shortLabel: 'Quarter Arc',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: '90° ARC',
    description: '2.8m sweeping 90° curved box-truss leg for wide stadium arches',
  },
  {
    type: 'truss_heavy_spine',
    label: 'HD Heavy-Duty Spine Truss',
    shortLabel: 'HD Spine',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: 'HD 4m',
    description: '4m deep-section stadium mothergrid spine truss with double-X lacing',
  },
  {
    type: 'truss_hinge_book',
    label: '45° Hinged Book-Corner',
    shortLabel: 'Book 45°',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: 'HINGE',
    description: 'Dual-clevis hinged corner truss angled at 45° rake with steel pins',
  },
  {
    type: 'truss_star_hub',
    label: '5-Point Star Overhead Grid',
    shortLabel: 'Star Grid',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: 'STAR',
    description: '4.6m dramatic 5-pointed star overhead lighting box-truss pod',
  },
  {
    type: 'truss_dome_rib',
    label: 'Geodesic Dome Rib Canopy',
    shortLabel: 'Dome Rib',
    category: 'Rigging',
    subGroup: 'Truss',
    badge: 'DOME',
    description: '4.8m intersecting dual-arch geodesic festival dome truss canopy',
  },
  // Existing + 15 New Pro Rigging Hardware
  {
    type: 'chain_hoist',
    label: 'Chain Hoist Motor',
    shortLabel: 'Hoist',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: '1T',
    description: '1-ton motorized rigging hoist with steel load chain',
  },
  {
    type: 'rig_sleeve_block',
    label: 'Tower Sleeve Block',
    shortLabel: 'Sleeve Block',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: 'STEEL',
    description: '4-sided rolling steel tower carriage with guide rollers & truss face couplers',
  },
  {
    type: 'rig_top_head_block',
    label: 'Pulley Top-Section Head',
    shortLabel: 'Top Pulley',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: 'HEAD',
    description: 'Galvanized tower apex sheave block with dual steel hoist pulleys',
  },
  {
    type: 'rig_outrigger_base',
    label: 'Steel Outrigger Tower Base',
    shortLabel: 'Outrigger',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: 'BASE',
    description: 'Heavy steel ground-support base with 4 telescoping stabilizer arms & screw jacks',
  },
  {
    type: 'rig_water_ballast',
    label: 'IBC Water / Concrete Ballast',
    shortLabel: 'Ballast Tank',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: '1000kg',
    description: 'Festival wind-load counterweight tank in galvanized steel cage with tie-downs',
  },
  {
    type: 'rig_genie_lift',
    label: 'Telescopic Crank Lift Tower',
    shortLabel: 'Crank Tower',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: '4.2m',
    description: 'Multi-stage aluminum wind-up lifting tower with hand winch, mast & outriggers',
  },
  {
    type: 'rig_spreader_beam',
    label: 'Steel Spreader Lifting Beam',
    shortLabel: 'Spreader',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: '5T',
    description: 'Safety-yellow 2.6m H-beam rigging spreader bar with forged bow shackles',
  },
  {
    type: 'rig_bridle_apex',
    label: 'V-Bridle Wire Rope Sling',
    shortLabel: 'V-Bridle',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: 'SLING',
    description: 'Inverted-V dual galvanized steel wire-rope bridle assembly with master ring',
  },
  {
    type: 'rig_pa_bumper',
    label: 'Line Array Fly Bumper Frame',
    shortLabel: 'PA Bumper',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: 'FLY',
    description: 'Perforated touring steel PA rigging bumper with pickup spine & lock pins',
  },
  {
    type: 'rig_chain_bag',
    label: 'Dual 2T Motor & Chain Bag',
    shortLabel: 'Dual Hoist',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: '2x2T',
    description: 'Synchronized twin Lodestar-style motors with heavy canvas chain bags',
  },
  {
    type: 'rig_scaff_tower',
    label: 'Layher Modular Scaffold Bay',
    shortLabel: 'Layher Bay',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: 'SCAFF',
    description: '3.2m galvanized rosette scaffold bay with diagonal braces & checkered deck',
  },
  {
    type: 'rig_cable_bridge',
    label: '5-Channel Floor Cable Ramp',
    shortLabel: 'Cable Ramp',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: '5-CH',
    description: 'Heavy-duty black rubber & safety-yellow hinged lid floor cable protector',
  },
  {
    type: 'rig_catwalk_grate',
    label: 'Overhead Rigging Catwalk',
    shortLabel: 'Grid Walk',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: '3m',
    description: 'Perforated aluminum overhead grid walkway with safety handrails & toe-boards',
  },
  {
    type: 'rig_gantry_goal',
    label: 'Motorized Steel Lift Gantry',
    shortLabel: 'Lift Gantry',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: 'GANTRY',
    description: 'Freestanding twin-post A-frame steel rigging gantry with I-beam chain trolley',
  },
  {
    type: 'rig_clamp_t_bar',
    label: 'Drop Pipe & 6-Way T-Bar',
    shortLabel: 'Pipe T-Bar',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: 'T-BAR',
    description: '1.8m Schedule-40 vertical drop pipe with half-couplers & 6-point fixture bar',
  },
  {
    type: 'rig_distro_rack',
    label: '400A 3-Phase Power Distro',
    shortLabel: 'Power Distro',
    category: 'Rigging',
    subGroup: 'Rigging Hardware',
    badge: '400A',
    description: 'Touring Powerlock/Socapex distro flight-case rack with illuminated phase meters',
  },
  // Pro Audio
  {
    type: 'line_array',
    label: 'Line Array Hang',
    shortLabel: 'Line Array',
    category: 'Pro Audio',
    description: 'Curved J-array concert PA cluster with rigging bumper',
  },
  {
    type: 'subwoofer',
    label: 'Dual 18" Subwoofer',
    shortLabel: 'Dual 18"',
    category: 'Pro Audio',
    description: 'Touring dual 18-inch bass cabinet with excursion',
  },
  {
    type: 'monitor_wedge',
    label: 'Stage Monitor Wedge',
    shortLabel: 'Wedge',
    category: 'Pro Audio',
    description: 'Angled performer floor monitor wedge',
  },
  {
    type: 'dj_deck',
    label: 'Pro DJ Booth',
    shortLabel: 'DJ Booth',
    category: 'Pro Audio',
    description: 'Dual CDJs + 4-channel club mixer console',
  },

  // ================== PRO LASERS (Categorized by Brand) ==================
  // Brand: KVANT Lasers
  {
    type: 'kvant_spectrum_25',
    label: 'KVANT Spectrum 25',
    shortLabel: 'Spectrum 25',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '25W',
    description: 'KVANT 25W outdoor festival RGB laser with precision optical scanners',
  },
  {
    type: 'kvant_spectrum_30',
    label: 'KVANT Spectrum 30',
    shortLabel: 'Spectrum 30',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '30W',
    description: 'KVANT 30W touring RGB laser projector with IP54 weatherproof chassis',
  },
  {
    type: 'kvant_spectrum',
    label: 'KVANT Spectrum 33',
    shortLabel: 'Spectrum 33',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '33W',
    description: 'Stadium-grade 33W RGB laser with razor-sharp long-throw beams',
  },
  {
    type: 'kvant_spectrum_40',
    label: 'KVANT Spectrum 40',
    shortLabel: 'Spectrum 40',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '40W',
    description: 'High-power 40W Spectrum flagship for massive arena & festival throws',
  },
  {
    type: 'kvant_atom_30',
    label: 'KVANT Atom 30',
    shortLabel: 'Atom 30',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '30W',
    description: 'Compact 30W OPSL full-color Atom laser with ultra-low divergence',
  },
  {
    type: 'kvant_atom_42',
    label: 'KVANT Atom 42',
    shortLabel: 'Atom 42',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '42W',
    description: '42W OPSL Atom stadium projector with dense saturated beams',
  },
  {
    type: 'kvant_atom_58',
    label: 'KVANT Atom 58',
    shortLabel: 'Atom 58',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '58W',
    description: '58W high-output Atom flagship delivering extreme sky-cutting intensity',
  },
  {
    type: 'kvant_clubmax_6000',
    label: 'KVANT Clubmax 6000 FB4',
    shortLabel: 'Clubmax 6k',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '6W',
    description: '6W Clubmax FB4 compact diode projector for tight club & truss beams',
  },
  {
    type: 'kvant_clubmax_10',
    label: 'KVANT Clubmax 10 FB4',
    shortLabel: 'Clubmax 10',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '10W',
    description: '10W Clubmax FB4 integrated network laser with crisp diode beam profile',
  },
  {
    type: 'kvant_clubmax_24',
    label: 'KVANT Clubmax 24 FB4',
    shortLabel: 'Clubmax 24',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '24W',
    description: '24W Clubmax FB4 mid-arena powerhouse with wide scan angles',
  },
  {
    type: 'kvant_architect_100',
    label: 'KVANT Architect 100',
    shortLabel: 'Arch 100',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '100W',
    description: '100W sky-beam architectural cannon projecting dense vertical shafts',
  },
  {
    type: 'kvant_architect',
    label: 'KVANT Architect W500B',
    shortLabel: 'Arch W500B',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '500W',
    description: 'Massive 500W sky laser projecting ultra-thick vertical columns',
  },
  {
    type: 'kvant_logolas',
    label: 'KVANT LogoLas 24',
    shortLabel: 'LogoLas 24',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '24W',
    description: 'Architectural projector casting glowing custom text/logos',
  },

  // Brand: Lightwave International
  {
    type: 'lightwave_prism_30',
    label: 'Lightwave Prism 30W',
    shortLabel: 'LW Prism 30',
    category: 'Pro Lasers',
    subGroup: 'Lightwave',
    badge: '30W',
    description: 'Lightwave 30W Prism touring RGB laser with high-contrast liquid sheets',
  },
  {
    type: 'lightwave_prism_60',
    label: 'Lightwave Prism 60W',
    shortLabel: 'LW Prism 60',
    category: 'Pro Lasers',
    subGroup: 'Lightwave',
    badge: '60W',
    description: '60W mainstage Prism projector built for massive stadium aerials',
  },
  {
    type: 'lightwave_x_series',
    label: 'Lightwave X-Series',
    shortLabel: 'LW X-Series',
    category: 'Pro Lasers',
    subGroup: 'Lightwave',
    badge: '45W',
    description: 'Lightwave X-Series high-speed scanning system with crisp geometric cones',
  },

  // Brand: RTI (Ray Technologies)
  {
    type: 'rti_piko_20',
    label: 'RTI PIKO 20',
    shortLabel: 'PIKO 20',
    category: 'Pro Lasers',
    subGroup: 'RTI',
    badge: '20W',
    description: 'German-engineered 20W RTI PIKO OPSL unit with razor-thin divergence',
  },
  {
    type: 'rti_piko_30',
    label: 'RTI PIKO 30',
    shortLabel: 'PIKO 30',
    category: 'Pro Lasers',
    subGroup: 'RTI',
    badge: '30W',
    description: '30W RTI PIKO precision RGB laser for festival graphics & beams',
  },
  {
    type: 'rti_piko_50',
    label: 'RTI PIKO 50',
    shortLabel: 'PIKO 50',
    category: 'Pro Lasers',
    subGroup: 'RTI',
    badge: '50W',
    description: '50W RTI PIKO high-power projector with ultra-clean aerial collimation',
  },
  {
    type: 'rti_nano_30',
    label: 'RTI NANO 30',
    shortLabel: 'NANO 30',
    category: 'Pro Lasers',
    subGroup: 'RTI',
    badge: '30W',
    description: '30W RTI NANO heavy-duty waterproof touring chassis',
  },
  {
    type: 'rti_nano_60',
    label: 'RTI NANO 60',
    shortLabel: 'NANO 60',
    category: 'Pro Lasers',
    subGroup: 'RTI',
    badge: '60W',
    description: '60W RTI NANO stadium monster with wide thick beams & high brightness',
  },
  {
    type: 'rti_nano_120',
    label: 'RTI NANO 120',
    shortLabel: 'NANO 120',
    category: 'Pro Lasers',
    subGroup: 'RTI',
    badge: '120W',
    description: '120W RTI NANO mega-stadium laser blasting colossal 40m sky beams',
  },

  // Brand: LaserAnimation Sollinger
  {
    type: 'las_phaenon_30',
    label: 'LaserAnimation PHAENON X 30000',
    shortLabel: 'PHAENON 30k',
    category: 'Pro Lasers',
    subGroup: 'Sollinger',
    badge: '30W',
    description: '30W PHAENON X reference-grade optical beam perfection',
  },
  {
    type: 'las_phaenon_60',
    label: 'LaserAnimation PHAENON X 60000',
    shortLabel: 'PHAENON 60k',
    category: 'Pro Lasers',
    subGroup: 'Sollinger',
    badge: '60W',
    description: '60W PHAENON X stadium flagship with extreme luminance & clarity',
  },
  {
    type: 'las_blitz',
    label: 'LaserAnimation BLITZ Series',
    shortLabel: 'BLITZ',
    category: 'Pro Lasers',
    subGroup: 'Sollinger',
    badge: '25W',
    description: 'Ultra-fast vector wireframe & aerial strobe laser projector',
  },

  // Brand: tarm & Laserworld
  {
    type: 'tarm_10',
    label: 'tarm 10',
    shortLabel: 'tarm 10',
    category: 'Pro Lasers',
    subGroup: 'tarm & LW',
    badge: '10W',
    description: '10W Swiss tarm high-speed graphics & tight beam projector',
  },
  {
    type: 'tarm_20',
    label: 'tarm 20',
    shortLabel: 'tarm 20',
    category: 'Pro Lasers',
    subGroup: 'tarm & LW',
    badge: '20W',
    description: '20W high-speed graphics laser projecting crisp 3D wireframes',
  },
  {
    type: 'tarm_30',
    label: 'tarm 30',
    shortLabel: 'tarm 30',
    category: 'Pro Lasers',
    subGroup: 'tarm & LW',
    badge: '30W',
    description: '30W tarm festival projector for ultra-sharp aerials & graphics',
  },
  {
    type: 'tarm_40',
    label: 'tarm 40',
    shortLabel: 'tarm 40',
    category: 'Pro Lasers',
    subGroup: 'tarm & LW',
    badge: '40W',
    description: '40W tarm stadium system delivering thick vibrant long-throw beams',
  },
  {
    type: 'pl_10000',
    label: 'Laserworld PL-10.000RGB',
    shortLabel: 'PL-10.000',
    category: 'Pro Lasers',
    subGroup: 'tarm & LW',
    badge: '10W',
    description: '10W Purelight festival laser for liquid cones & beam fountains',
  },
  {
    type: 'pl_20000',
    label: 'Laserworld PL-20.000RGB',
    shortLabel: 'PL-20.000',
    category: 'Pro Lasers',
    subGroup: 'tarm & LW',
    badge: '20W',
    description: '20W Purelight outdoor projector with rich balanced RGB output',
  },
  {
    type: 'pl_30000',
    label: 'Laserworld PL-30.000RGB',
    shortLabel: 'PL-30.000',
    category: 'Pro Lasers',
    subGroup: 'tarm & LW',
    badge: '30W',
    description: '30W Purelight flagship throwing dense festival beam fans',
  },
  {
    type: 'beambar_10r',
    label: 'Laserworld BeamBar 10R-638',
    shortLabel: 'BeamBar 10',
    category: 'Pro Lasers',
    subGroup: 'tarm & LW',
    badge: '10-Ap',
    description: '10-aperture beam bar creating a wall of parallel razor beams',
  },
  {
    type: 'ds_1000rgb',
    label: 'Laserworld DS-1000RGB MK4',
    shortLabel: 'DS-1000',
    category: 'Pro Lasers',
    subGroup: 'tarm & LW',
    badge: '1W',
    description: 'Compact 1W diode laser for tight truss accents & club rigs',
  },

  // Brand: Specialty Pro Lasers
  {
    type: 'ivl_photon',
    label: 'Minuit Une IVL Photon',
    shortLabel: 'IVL Photon',
    category: 'Pro Lasers',
    subGroup: 'Other',
    badge: 'IVL',
    description: 'Circular futuristic housing projecting 3D volumetric light curtains',
  },
  {
    type: 'skywriter_m20',
    label: 'X-Laser Skywriter HPX M-20',
    shortLabel: 'Skywriter',
    category: 'Pro Lasers',
    subGroup: 'Other',
    badge: '20W',
    description: 'Audience scanning laser sweeping soft wide diffused sheets',
  },
  {
    type: 'scorpion_dual',
    label: 'Chauvet DJ Scorpion Dual RGB',
    shortLabel: 'Scorpion Dual',
    category: 'Pro Lasers',
    subGroup: 'Other',
    badge: 'Dual',
    description: 'Dual-aperture laser shooting crisscrossing RGB patterns',
  },
  {
    type: 'circular_halo_360',
    label: '360° Arena Laser Halo Rig',
    shortLabel: 'Halo 360',
    category: 'Pro Lasers',
    subGroup: '360° Halo',
    badge: '360° HALO',
    description: 'Suspended 3.4m circular LED halo chandelier with 16 perimeter laser emitters shooting 360° crisscrossing aerials',
  },
  // +15 Expanded Pro Laser Hardware Lineup
  {
    type: 'kvant_maxim_60',
    label: 'KVANT Maxim 60W IP65',
    shortLabel: 'Maxim 60',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '60W',
    description: 'Rugged IP65 touring 60W RGB laser cannon with twin ribbed cooling shrouds',
  },
  {
    type: 'kvant_burstberry_8',
    label: 'KVANT Burstberry 8-Port',
    shortLabel: 'Burstberry',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '8-PORT',
    description: 'Spherical 8-aperture starburst diffraction laser pod projecting 360° fans',
  },
  {
    type: 'kvant_epic_270',
    label: 'KVANT Epic 270W Dual Sky',
    shortLabel: 'Epic 270W',
    category: 'Pro Lasers',
    subGroup: 'KVANT',
    badge: '270W',
    description: 'Dual-barrel stadium sky-beam monument cannon shooting twin 48m shafts',
  },
  {
    type: 'rti_angst_80',
    label: 'RTI ANGO 80W OPSL',
    shortLabel: 'ANGO 80',
    category: 'Pro Lasers',
    subGroup: 'RTI',
    badge: '80W',
    description: 'Ultra-collimated 80W stadium OPSL flagship with red anodized heatsink trim',
  },
  {
    type: 'rti_velox_45',
    label: 'RTI Velox 45 Scanner',
    shortLabel: 'Velox 45',
    category: 'Pro Lasers',
    subGroup: 'RTI',
    badge: '45W',
    description: 'High-speed graphic wireframe projector with ultra-sharp 60kpps scanners',
  },
  {
    type: 'las_sollinger_100',
    label: 'Sollinger PHAENON 100W',
    shortLabel: 'Phaenon 100',
    category: 'Pro Lasers',
    subGroup: 'Sollinger',
    badge: '100W',
    description: 'Brushed-titanium 100W optical bench flagship with razor 0.5mrad divergence',
  },
  {
    type: 'tarm_hd_50',
    label: 'tarm HD 50W FB4',
    shortLabel: 'tarm HD 50',
    category: 'Pro Lasers',
    subGroup: 'tarm & LW',
    badge: '50W',
    description: 'Swiss-milled 50W touring laser chassis with protective shutter rain hood',
  },
  {
    type: 'lw_beambar_12g',
    label: 'Laserworld BeamBar 12-Pro',
    shortLabel: 'BeamBar 12',
    category: 'Pro Lasers',
    subGroup: 'tarm & LW',
    badge: '12-Ap',
    description: 'Extra-wide 1.6m 12-aperture multi-beam scanning curtain bar',
  },
  {
    type: 'lw_pure_micro_12',
    label: 'Laserworld Pure 12K Compact',
    shortLabel: 'Pure 12K',
    category: 'Pro Lasers',
    subGroup: 'tarm & LW',
    badge: '12W',
    description: 'Compact low-profile 12W RGB diode laser for riser edges & club trusses',
  },
  {
    type: 'ivl_dice',
    label: 'Minuit Une IVL Dice',
    shortLabel: 'IVL Dice',
    category: 'Pro Lasers',
    subGroup: 'Other',
    badge: 'CUBE',
    description: 'Iconic 4-mirror cube laser fixture sculpting crisp geometric 3D light planes',
  },
  {
    type: 'ivl_carre',
    label: 'Minuit Une IVL Carré',
    shortLabel: 'IVL Carré',
    category: 'Pro Lasers',
    subGroup: 'Other',
    badge: 'SQUARE',
    description: 'Square motorized mirror-array laser throwing sweeping cathedral curtains',
  },
  {
    type: 'ayrton_cobra_laser',
    label: 'Ayrton Cobra Laser MH',
    shortLabel: 'Cobra Laser',
    category: 'Pro Lasers',
    subGroup: 'Moving Laser',
    badge: 'LASER MH',
    description: 'Continuous 360° pan/tilt phosphor-laser moving head with piercing razor cone',
  },
  {
    type: 'robe_pointe_laser',
    label: 'Claypaky Skylos 300 Laser',
    shortLabel: 'Skylos 300',
    category: 'Pro Lasers',
    subGroup: 'Moving Laser',
    badge: 'SKY MH',
    description: 'Massive IP66 searchlight laser moving head cutting thick stadium sky shafts',
  },
  {
    type: 'laser_tri_prism_pod',
    label: 'Tri-Apex Laser Prism Pod',
    shortLabel: 'Tri Prism',
    category: 'Pro Lasers',
    subGroup: '360° Halo',
    badge: '3-HEAD',
    description: 'Suspended triangular 3-emitter synchronized laser chandelier with LED halo frame',
  },
  {
    type: 'laser_arc_crown',
    label: '180° Laser Arc Crown',
    shortLabel: 'Arc Crown',
    category: 'Pro Lasers',
    subGroup: '360° Halo',
    badge: '9-EMIT',
    description: 'Sweeping curved aluminum brow bar housing 9 fanned high-output laser heads',
  },

  // ================== PRO LIGHTING & FX ==================
  // Movers & Blinders
  {
    type: 'beam_mover',
    label: 'Beam Moving Head',
    shortLabel: 'Beam MH',
    category: 'Lighting & FX',
    subGroup: 'Movers & Blinders',
    badge: 'Beam',
    description: 'Sharp narrow aerial volumetric beam fixture',
  },
  {
    type: 'wash_mover',
    label: 'Wash Moving Head',
    shortLabel: 'Wash MH',
    category: 'Lighting & FX',
    subGroup: 'Movers & Blinders',
    badge: 'Wash',
    description: 'Wide-angle soft LED stage wash mover',
  },
  {
    type: 'gyro_orb_mover',
    label: '360° Gyrosphere Ring Mover',
    shortLabel: 'Gyro Ring',
    category: 'Lighting & FX',
    subGroup: 'Movers & Blinders',
    badge: 'GYRO',
    description: 'Dual-axis continuously spinning concentric 12-pixel LED halo ring around a piercing core beam',
  },
  {
    type: 'blinder',
    label: 'Audience Blinder',
    shortLabel: 'Blinder',
    category: 'Lighting & FX',
    subGroup: 'Movers & Blinders',
    badge: '4-Cell',
    description: '4-cell warm tungsten crowd blinder array',
  },

  // LED Pixel Bars & Tubes
  {
    type: 'astera_titan_tube',
    label: 'Astera Titan Tube',
    shortLabel: 'Titan Tube',
    category: 'Lighting & FX',
    subGroup: 'Pixel Bars & Tubes',
    badge: '16px',
    description: '1m wireless 16-pixel RGBMA LED tube with smooth pixel chases',
  },
  {
    type: 'astera_helios_tube',
    label: 'Astera Helios Tube',
    shortLabel: 'Helios Tube',
    category: 'Lighting & FX',
    subGroup: 'Pixel Bars & Tubes',
    badge: '8px',
    description: 'Compact 0.5m 8-pixel LED tube for truss & DJ booth accents',
  },
  {
    type: 'glp_x4_bar_20',
    label: 'GLP Impression X4 Bar 20',
    shortLabel: 'X4 Bar 20',
    category: 'Lighting & FX',
    subGroup: 'Pixel Bars & Tubes',
    badge: '20px Tilt',
    description: '1m motorized tilt batten with 20 individual RGBW pixel blades',
  },
  {
    type: 'glp_x5_bar_1000',
    label: 'GLP Impression X5 Bar 1000',
    shortLabel: 'X5 Bar 1k',
    category: 'Lighting & FX',
    subGroup: 'Pixel Bars & Tubes',
    badge: '18px Tilt',
    description: 'High-output motorized 18-cell RGBL linear tilt bar with bright curtain',
  },
  {
    type: 'chauvet_pxl_bar_16',
    label: 'Chauvet COLORado PXL Bar 16',
    shortLabel: 'PXL Bar 16',
    category: 'Lighting & FX',
    subGroup: 'Pixel Bars & Tubes',
    badge: '16px Tilt',
    description: 'IP65 motorized tiltable 16-zone RGBW pixel batten',
  },
  {
    type: 'chauvet_strike_array_4',
    label: 'Chauvet Strike Array 4',
    shortLabel: 'Strike 4',
    category: 'Lighting & FX',
    subGroup: 'Pixel Bars & Tubes',
    badge: '4-Pod',
    description: '4-pod high-output warm/amber audience blinder & strobe matrix',
  },
  {
    type: 'ayrton_magicblade_r',
    label: 'Ayrton MagicBlade-R',
    shortLabel: 'MagicBlade',
    category: 'Lighting & FX',
    subGroup: 'Pixel Bars & Tubes',
    badge: '7-Beam',
    description: 'Continuous pan/tilt 7-emitter narrow beam pixel blade',
  },

  // Hybrid Strobes (Pixel Chase)
  {
    type: 'glp_jdc1',
    label: 'GLP JDC1',
    shortLabel: 'GLP JDC1',
    category: 'Lighting & FX',
    subGroup: 'Hybrid Strobes',
    badge: 'Strobe',
    description: 'Motorized tilt hybrid strobe with white tube + RGB pixel wash plates',
  },
  {
    type: 'glp_jdc2_ip',
    label: 'GLP JDC2 IP',
    shortLabel: 'GLP JDC2 IP',
    category: 'Lighting & FX',
    subGroup: 'Hybrid Strobes',
    badge: 'IP Strobe',
    description: 'Next-gen outdoor dual-zone DigiFX hybrid beam strobe & RGB aura',
  },
  {
    type: 'martin_atomic_3000',
    label: 'Martin Atomic 3000 LED',
    shortLabel: 'Atomic 3000',
    category: 'Lighting & FX',
    subGroup: 'Hybrid Strobes',
    badge: 'Blinder',
    description: 'Classic touring 3000W xenon-style strobe with RGB Aura reflector',
  },
  {
    type: 'sgm_q7_q8',
    label: 'SGM Q-7 / Q-8',
    shortLabel: 'SGM Q-7/Q-8',
    category: 'Lighting & FX',
    subGroup: 'Hybrid Strobes',
    badge: 'Flood',
    description: 'IP65 dual-segment RGBW floodlight & high-impact pixel strobe',
  },
  {
    type: 'robe_tetra2',
    label: 'Robe Tetra2',
    shortLabel: 'Tetra2',
    category: 'Lighting & FX',
    subGroup: 'Hybrid Strobes',
    badge: '18px Tilt',
    description: '1m moving linear bar with 18 tight beams & MCFE flower pixels',
  },
  {
    type: 'robe_tetrax',
    label: 'Robe TetraX',
    shortLabel: 'TetraX',
    category: 'Lighting & FX',
    subGroup: 'Hybrid Strobes',
    badge: '360° Tilt',
    description: 'Continuous 360° pan/tilt moving pixel strobe & beam blade array',
  },

  // Kinetic & Winch Systems
  {
    type: 'kinetic_winch',
    label: 'Kinetic Lights (Kinesys)',
    shortLabel: 'Kinesys Winch',
    category: 'Lighting & FX',
    subGroup: 'Kinetic & Pixel',
    badge: 'Winch',
    description: '5-drop motorized DMX winch bar with smooth vertical wave motion & RGB spheres',
  },
  {
    type: 'kinetic_truss_tri',
    label: 'Kinesys LED Triangle Pod',
    shortLabel: 'Kinetic Tri',
    category: 'Lighting & FX',
    subGroup: 'Kinetic & Pixel',
    badge: 'TRI POD',
    description: '3-winch suspended motorized LED triangle truss pod with 24 pixel bars & 3 corner aerial beams',
  },
  {
    type: 'madrix_pixel_ctrl',
    label: 'Madrix Luna / Nebula',
    shortLabel: 'Madrix Ctrl',
    category: 'Lighting & FX',
    subGroup: 'Kinetic & Pixel',
    badge: 'Art-Net',
    description: 'Art-Net pixel controller boosting sequential chases across stage bars & strobes',
  },

  // Atmospheric & Pyro FX
  {
    type: 'cryo_jet',
    label: 'CO2 Cryo Jet',
    shortLabel: 'Cryo Jet',
    category: 'Lighting & FX',
    subGroup: 'Atmos & Pyro',
    description: 'Pressurized cryogenic plume cannon',
  },
  {
    type: 'aurora_cryo_gantry',
    label: 'Cryo LED Ice Cannon Bar',
    shortLabel: 'Cryo LED',
    category: 'Lighting & FX',
    subGroup: 'Atmos & Pyro',
    badge: 'CRYO LED',
    description: 'Twin-barrel cryogenic cannon bar with illuminated RGB collar rings tinting CO2 plumes in stage colors',
  },
  {
    type: 'spark_fountain',
    label: 'Cold Spark Fountain',
    shortLabel: 'Sparks',
    category: 'Lighting & FX',
    subGroup: 'Atmos & Pyro',
    description: 'Upward golden cold-spark pyrotechnic unit',
  },
  {
    type: 'plasma_spark_wheel',
    label: 'Catherine Pyro Spark Wheel',
    shortLabel: 'Pyro Wheel',
    category: 'Lighting & FX',
    subGroup: 'Atmos & Pyro',
    badge: 'WHEEL',
    description: 'Spinning 6-nozzle truss pyro wheel throwing tangential golden spiral sparks & fire trails',
  },
  {
    type: 'flame_jet',
    label: 'Stage Flame Thrower',
    shortLabel: 'Flame Jet',
    category: 'Lighting & FX',
    subGroup: 'Atmos & Pyro',
    description: 'DMX fire projector shooting tall volumetric orange/gold flame plumes',
  },
  {
    type: 'flame_cannon',
    label: 'Flame Cannon (Pyro Projector)',
    shortLabel: 'Flame Cannon',
    category: 'Lighting & FX',
    subGroup: 'Atmos & Pyro',
    badge: 'Pyro',
    description: 'High-pressure festival pyro cannon launching tall volumetric fireballs, embers & smoke plumes',
  },
  {
    type: 'haze_machine',
    label: 'Haze Machine',
    shortLabel: 'Haze',
    category: 'Lighting & FX',
    subGroup: 'Atmos & Pyro',
    description: 'Touring atmospheric haze generator',
  },
  // +15 Expanded Pro Lighting & FX Fixtures
  {
    type: 'robe_megapointe',
    label: 'Robe MegaPointe Hybrid',
    shortLabel: 'MegaPointe',
    category: 'Lighting & FX',
    subGroup: 'Movers & Blinders',
    badge: 'HYBRID',
    description: 'Sculpted dual-arm beam/spot hybrid mover with large Fresnel optic & dynamic cone',
  },
  {
    type: 'martin_mac_ultra',
    label: 'Martin MAC Ultra Perf',
    shortLabel: 'MAC Ultra',
    category: 'Lighting & FX',
    subGroup: 'Movers & Blinders',
    badge: '1150W',
    description: 'Flagship touring profile moving head with finned cooling cowls & bright beam',
  },
  {
    type: 'claypaky_sharpy_x',
    label: 'Claypaky Sharpy Plus',
    shortLabel: 'Sharpy Plus',
    category: 'Lighting & FX',
    subGroup: 'Movers & Blinders',
    badge: 'BEAM',
    description: 'Ultra-fast compact pencil-beam moving head with anodized blue-silver collar',
  },
  {
    type: 'ayrton_perseo_beam',
    label: 'Ayrton Domino IP65',
    shortLabel: 'Domino IP',
    category: 'Lighting & FX',
    subGroup: 'Movers & Blinders',
    badge: 'IP65',
    description: 'Weatherproof outdoor arena beam mover with copper heat-pipe radiator trim',
  },
  {
    type: 'retro_sunstrip_8',
    label: 'Retro Tungsten Sunstrip',
    shortLabel: 'Sunstrip',
    category: 'Lighting & FX',
    subGroup: 'Movers & Blinders',
    badge: '10-CELL',
    description: 'Warm amber-gold 10-lamp linear halogen bar with vintage chase filament glow',
  },
  {
    type: 'portman_p1_retro',
    label: 'Portman P1 Hex Retro',
    shortLabel: 'Portman P1',
    category: 'Lighting & FX',
    subGroup: 'Movers & Blinders',
    badge: 'RETRO',
    description: 'Iconic matte-black & gold 7-cell hexagonal vintage tungsten fixture on floor yoke',
  },
  {
    type: 'astera_pixelbrick',
    label: 'Astera PixelBrick Pod',
    shortLabel: 'PixelBrick',
    category: 'Lighting & FX',
    subGroup: 'Pixel Bars & Tubes',
    badge: 'IP65',
    description: 'Compact modular architectural LED wash brick with frosted optic dome & glow cone',
  },
  {
    type: 'chauvet_nexus_5x5',
    label: '5×5 LED Blinder Matrix',
    shortLabel: '5x5 Matrix',
    category: 'Lighting & FX',
    subGroup: 'Pixel Bars & Tubes',
    badge: '25px',
    description: 'Touring 5×5 COB RGB pixel matrix panel with interlocking aluminum frame',
  },
  {
    type: 'elation_chorus_line',
    label: 'Elation Chorus Line 16',
    shortLabel: 'Chorus 16',
    category: 'Lighting & FX',
    subGroup: 'Pixel Bars & Tubes',
    badge: '16px',
    description: 'Motorized tilt-zoom 16-cell pixel wash batten with deep ribbed cooling chassis',
  },
  {
    type: 'chauvet_color_strike_m',
    label: 'Chauvet Color Strike M',
    shortLabel: 'Strike M',
    category: 'Lighting & FX',
    subGroup: 'Hybrid Strobes',
    badge: 'IP65',
    description: 'Motorized dual-tube white strobe with massive split RGB pixel face plate',
  },
  {
    type: 'acme_tornado_5',
    label: 'ACME Tornado 5-Head',
    shortLabel: 'Tornado 5',
    category: 'Lighting & FX',
    subGroup: 'Hybrid Strobes',
    badge: '5xHEAD',
    description: '5-pod independent articulating beam & halo bar throwing crisscrossing clusters',
  },
  {
    type: 'kinetic_led_ring',
    label: 'Kinetic Motorized Halo',
    shortLabel: 'Kinetic Ring',
    category: 'Lighting & FX',
    subGroup: 'Kinetic & Pixel',
    badge: 'HALO',
    description: '3-winch suspended motorized circular double-sided pixel LED ring with tilt wave',
  },
  {
    type: 'mirror_disco_ball',
    label: 'Pro Faceted Mirror Ball',
    shortLabel: 'Mirror Ball',
    category: 'Lighting & FX',
    subGroup: 'Kinetic & Pixel',
    badge: '1.2m',
    description: 'Rotating chrome geodesic mirror sphere with ceiling motor & sweeping spark rays',
  },
  {
    type: 'confetti_stadium_blower',
    label: 'Stadium Confetti Cannon',
    shortLabel: 'Confetti FX',
    category: 'Lighting & FX',
    subGroup: 'Atmos & Pyro',
    badge: 'CONFETTI',
    description: 'Flight-case turbine blower launching fluttering stage-lit metallic confetti bursts',
  },
  {
    type: 'low_fog_chiller',
    label: 'Dry-Ice Low Fog Chiller',
    shortLabel: 'Low Fog',
    category: 'Lighting & FX',
    subGroup: 'Atmos & Pyro',
    badge: 'CHILLER',
    description: 'Touring floor-hugging dry-ice low fog machine with flexible duct & rolling clouds',
  },

  // ================== CONTROL SYSTEMS & SOFTWARE HUBS ==================
  // Laser Control
  {
    type: 'pangolin_fb4',
    label: 'Pangolin FB4 (External / Integrated)',
    shortLabel: 'Pangolin FB4',
    category: 'Control Hubs',
    subGroup: 'Laser Control',
    badge: 'FB4',
    description: 'Network laser playback interface unlocking tight synced FB4 beam presets',
  },
  {
    type: 'pangolin_beyond',
    label: 'Pangolin BEYOND Software',
    shortLabel: 'BEYOND',
    category: 'Control Hubs',
    subGroup: 'Laser Control',
    badge: '3D Cue',
    description: 'Workstation hub unlocking multi-zone 3D BEYOND aerial timeline cues',
  },
  {
    type: 'pangolin_quickshow',
    label: 'Pangolin QuickShow',
    shortLabel: 'QuickShow',
    category: 'Control Hubs',
    subGroup: 'Laser Control',
    badge: 'Live FX',
    description: 'Fast live laser cue station for instant beat-synced fan & tunnel drops',
  },

  // Lighting Consoles & Visual Sync
  {
    type: 'ma_grandma3',
    label: 'MA Lighting grandMA3',
    shortLabel: 'grandMA3',
    category: 'Control Hubs',
    subGroup: 'Consoles & Visuals',
    badge: 'DMX Desk',
    description: 'Flagship touring lighting console unlocking MA3 multi-fixture timecode looks',
  },
  {
    type: 'chamsys_magicq',
    label: 'Chamsys MagicQ',
    shortLabel: 'MagicQ',
    category: 'Control Hubs',
    subGroup: 'Consoles & Visuals',
    badge: 'Console',
    description: 'Pro festival console unlocking high-energy MagicQ pixel chase & sweep macros',
  },
  {
    type: 'avolites_titan',
    label: 'Avolites Titan',
    shortLabel: 'Avo Titan',
    category: 'Control Hubs',
    subGroup: 'Consoles & Visuals',
    badge: 'Busking',
    description: 'Busking lighting desk for rapid color-bump & shutter strobe accents',
  },
  {
    type: 'resolume_arena',
    label: 'Resolume Arena (Visual Sync)',
    shortLabel: 'Resolume',
    category: 'Control Hubs',
    subGroup: 'Consoles & Visuals',
    badge: 'VJ Sync',
    description: 'Media server synchronizing LED wall visuals, pixel bars & stage color themes',
  },

  // ================== CROWD & BARRIERS ==================
  {
    type: 'mojo_barrier',
    label: 'Mojo Aluminum Crowd Barrier',
    shortLabel: 'Barrier',
    category: 'Crowd & Barriers',
    description: 'Folding aluminum front-of-stage barricade with slanted kick-plate & end-to-end snap',
  },
  {
    type: 'crowd_small',
    label: 'Small Crowd Cluster',
    shortLabel: 'Crowd S',
    category: 'Crowd & Barriers',
    description: 'Compact group of 7 stylized light-reactive concertgoers',
  },
  {
    type: 'crowd_row',
    label: 'Front-Row Crowd Line',
    shortLabel: 'Crowd Row',
    category: 'Crowd & Barriers',
    description: 'Front-row concert line (14 fans) sized to pack behind Mojo barricades',
  },
  {
    type: 'crowd_large',
    label: 'Festival Crowd Patch',
    shortLabel: 'Crowd XL',
    category: 'Crowd & Barriers',
    description: 'Dense festival crowd block (32 fans) with subtle sway & rim-light response',
  },
  {
    type: 'foh_booth',
    label: 'FOH Mixing & Lighting Booth',
    shortLabel: 'FOH Booth',
    category: 'Crowd & Barriers',
    description: 'Elevated front-of-house truss canopy riser with dual lighting & audio desks',
  },
  // --- Pro Bonus Pack (+24 Realistic Models, Zero Skulls) ---
  // Pyro & Atmospheric FX (4) + Bonus Lighting (2)
  {
    type: 'pyro_mortar_rack',
    label: '10-Tube Pyro Mortar Rack',
    shortLabel: 'Mortar 10×',
    category: 'Lighting & FX',
    subGroup: 'Pyro & Atmos',
    description: 'Fanned steel 10-tube aerial fireworks mortar rack — acts as live Fireworks salvo launch anchor',
  },
  {
    type: 'pyro_mine_box',
    label: '5-Shot Pyro Mine Pod',
    shortLabel: 'Mine Pod',
    category: 'Lighting & FX',
    subGroup: 'Pyro & Atmos',
    description: 'Angled 5-shot digital firing pod for low-altitude stage firework comets & mines',
  },
  {
    type: 'co2_cryo_bazooka',
    label: 'Dual CO2 Cryo Bazooka',
    shortLabel: 'Cryo Twin',
    category: 'Lighting & FX',
    subGroup: 'Pyro & Atmos',
    description: 'Motorized swivel dual-nozzle cryogenic CO2 plume cannon with braided high-pressure hoses',
  },
  {
    type: 'bubble_snow_machine',
    label: 'Touring Snow & Sparkle Blower',
    shortLabel: 'Snow FX',
    category: 'Lighting & FX',
    subGroup: 'Pyro & Atmos',
    description: 'Overhead high-output arena snow & iridescent flake blower with drifting lit particles',
  },
  {
    type: 'fx_followspot_pro',
    label: 'Xenon 4000W Followspot',
    shortLabel: 'Followspot',
    category: 'Lighting & FX',
    subGroup: 'Moving Heads',
    description: 'Long-throw touring tripod xenon followspot with iris handles, color boomerang & beam cone',
  },
  {
    type: 'fx_festoon_arch',
    label: 'Edison Festoon Light Arch',
    shortLabel: 'Festoon',
    category: 'Lighting & FX',
    subGroup: 'Pixel Bars',
    description: 'Warm vintage Edison filament string-light arch on dual matte steel poles',
  },
  // Festival Scenic Landmarks (+6, ZERO Skulls)
  {
    type: 'scenic_ferris_wheel',
    label: 'Festival Ferris Wheel',
    shortLabel: 'Ferris',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    description: 'Illuminated spinning mainstage Ferris wheel landmark with glowing LED spokes & gondolas',
  },
  {
    type: 'scenic_medusa_jellyfish',
    label: 'Bioluminescent Medusa Canopy',
    shortLabel: 'Medusa',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    description: 'Kinetic translucent jellyfish dome with audio-reactive glowing swaying ribbon tentacles',
  },
  {
    type: 'scenic_geodesic_dome',
    label: 'Geodesic Stage Dome',
    shortLabel: 'Geo Dome',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    description: 'Triangulated aluminum festival geodesic pavilion with glowing inner edge ribs',
  },
  {
    type: 'scenic_astronaut_helmet',
    label: 'Mirror-Visor Space Helmet',
    shortLabel: 'Astro',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    description: 'Monumental touring astronaut helmet centerpiece with reflective gold/cyan mirror visor',
  },
  {
    type: 'scenic_neon_butterfly',
    label: 'Kinetic Neon Butterfly',
    shortLabel: 'Butterfly',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    description: 'Giant articulated stained-glass festival butterfly sculpture with gently flapping LED wings',
  },
  {
    type: 'scenic_laser_pyramid',
    label: 'Stepped LED DJ Pyramid',
    shortLabel: 'Pyramid',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    description: 'Iconic stepped glass & anodized frame electronic music pyramid with pulsing apex ribs',
  },
  // Ribbon LED Screen (+1, supports uploaded video & shader)
  {
    type: 'led_ribbon_wave',
    label: 'S-Curve Ribbon LED Wave',
    shortLabel: 'LED Wave',
    category: 'Stage & LED',
    subGroup: 'LED Screens',
    description: 'Sweeping S-curve flexible LED ribbon screen supporting shaders & custom uploaded video',
  },
  // Pro Audio & Live Backline (+5)
  {
    type: 'audio_cardioid_sub_stack',
    label: 'Triple 21" Cardioid Sub Array',
    shortLabel: 'Sub 3×21"',
    category: 'Pro Audio',
    description: 'Ground-stacked triple 21-inch touring subwoofer array with reversed center cardioid cabinet',
  },
  {
    type: 'audio_cdj_table_pro',
    label: '4× CDJ-3000 & Mixer Riser',
    shortLabel: 'CDJ Pro',
    category: 'Pro Audio',
    description: 'Headliner DJ riser featuring 4 illuminated jog-wheel decks, waveform displays & DJM mixer',
  },
  {
    type: 'audio_drum_kit_pro',
    label: 'Backlit Acrylic Drum Kit',
    shortLabel: 'Drum Kit',
    category: 'Pro Audio',
    description: 'Touring illuminated clear acrylic drum kit on carpeted riser with brass cymbals & hardware',
  },
  {
    type: 'audio_synth_rig',
    label: 'Dual-Tier Live Synth Rig',
    shortLabel: 'Synth Rig',
    category: 'Pro Audio',
    description: 'Live electronic modular & dual analog keyboard performance stand with glowing patch LEDs',
  },
  {
    type: 'audio_delay_tower',
    label: 'Field Relay Delay PA Tower',
    shortLabel: 'Delay PA',
    category: 'Pro Audio',
    description: 'Ballasted outdoor aluminum delay tower with elevated curved line-array relay hang',
  },
  // Venue & Broadcast Rigging (+3)
  {
    type: 'rig_vip_skybox',
    label: '2-Tier VIP Viewing Skybox',
    shortLabel: 'VIP Deck',
    category: 'Rigging',
    subGroup: 'Hardware',
    description: 'Two-level elevated steel festival VIP platform with entry stairs, canopy & tinted glass rail',
  },
  {
    type: 'rig_camera_jib',
    label: 'Broadcast Technocrane Jib',
    shortLabel: 'Cam Jib',
    category: 'Rigging',
    subGroup: 'Hardware',
    description: 'Motorized sweeping live-broadcast cinema camera crane with counterweights & tally LED',
  },
  {
    type: 'rig_spot_tower',
    label: 'Followspot Operator Tower',
    shortLabel: 'Spot Tower',
    category: 'Rigging',
    subGroup: 'Hardware',
    description: 'Elevated scaffold spotlight tower with ladder cage, safety rail & live sweeping beam',
  },
  // Pro Bonus Lasers (+3, full real-time solid occlusion!)
  {
    type: 'laser_matrix_wall_16',
    label: '4×4 Laser Matrix Wall (16-Head)',
    shortLabel: 'Matrix 16',
    category: 'Pro Lasers',
    subGroup: 'Specialty',
    description: '16-aperture modular 4×4 laser matrix panel firing synchronized high-density beam grids',
  },
  {
    type: 'laser_drone_pod',
    label: 'Hovering 3-Beam Laser Drone',
    shortLabel: 'Laser Drone',
    category: 'Pro Lasers',
    subGroup: 'Specialty',
    description: 'Autonomous quad-rotor illuminated laser pod hovering with 3 downward sweeping beams',
  },
  {
    type: 'laser_rotary_lighthouse',
    label: '360° Rotary Laser Lighthouse',
    shortLabel: 'Lighthouse',
    category: 'Pro Lasers',
    subGroup: 'Specialty',
    description: 'Spinning armored 6-beam horizon laser beacon sweeping full 360° arena revolutions',
  },
  {
    type: 'laser_bounce_mirror',
    label: 'Optical Laser Bounce Mirror',
    shortLabel: 'Laser Mirror',
    category: 'Pro Lasers',
    subGroup: 'Optics & Mirrors',
    badge: 'REFLECT',
    description: 'Chrome-framed double-sided optical mirror that physically bounces live laser beams into secondary volumetric rays',
  },
  {
    type: 'custom_glb_prop',
    label: 'Custom 3D Model (GLB/GLTF)',
    shortLabel: 'Custom 3D',
    category: 'Stage & LED',
    subGroup: 'Festival Scenic',
    badge: 'GLB',
    description: 'Place an imported .GLB or .GLTF 3D stage prop or sculpture uploaded from the Layers panel',
  },
];

export interface ControlHubPreset {
  id: ControlSystemId;
  shortName: string;
  title: string;
  accentHex: string;
  patch: Partial<ConsoleState>;
}

export const CONTROL_HUB_PRESETS: Record<ControlSystemId, ControlHubPreset> = {
  pangolin_fb4: {
    id: 'pangolin_fb4',
    shortName: 'FB4',
    title: 'Pangolin FB4 Network Sync',
    accentHex: '#22d3ee',
    patch: {
      activeControlMode: 'pangolin_fb4',
      laserPattern: 'x_beams',
      laserColorPalette: 'cyber_cyan',
      laserDualSplit: true,
      beamZoom: 1.15,
      patternRotate: 0.25,
    },
  },
  pangolin_beyond: {
    id: 'pangolin_beyond',
    shortName: 'BEYOND',
    title: 'Pangolin BEYOND 3D Show',
    accentHex: '#38bdf8',
    patch: {
      activeControlMode: 'pangolin_beyond',
      laserPattern: 'kaleidoscope',
      laserColorPalette: 'uv_purple',
      laserDualSplit: true,
      prismGobo: true,
      beamTwist: true,
      patternRotate: 0.45,
      beamSpread: 0.72,
    },
  },
  pangolin_quickshow: {
    id: 'pangolin_quickshow',
    shortName: 'QuickShow',
    title: 'Pangolin QuickShow Live Cue',
    accentHex: '#34d399',
    patch: {
      activeControlMode: 'pangolin_quickshow',
      laserPattern: 'fan',
      laserColorPalette: 'toxic_green',
      horizontalPanScan: true,
      verticalSweep: true,
      beamSpread: 0.68,
    },
  },
  ma_grandma3: {
    id: 'ma_grandma3',
    shortName: 'grandMA3',
    title: 'MA Lighting grandMA3 Timecode',
    accentHex: '#fbbf24',
    patch: {
      activeControlMode: 'ma_grandma3',
      lightColorPalette: 'amber',
      ledColorPalette: 'gold',
      movementPreset: 'circle',
      movementSpeed: 0.62,
      horizontalPanScan: true,
      verticalSweep: true,
    },
  },
  chamsys_magicq: {
    id: 'chamsys_magicq',
    shortName: 'MagicQ',
    title: 'Chamsys MagicQ Pixel Chase',
    accentHex: '#a78bfa',
    patch: {
      activeControlMode: 'chamsys_magicq',
      lightColorPalette: 'color_chase',
      ledColorPalette: 'electric_purple',
      movementPreset: 'tilt_wave',
      movementSpeed: 0.74,
      prismGobo: true,
    },
  },
  avolites_titan: {
    id: 'avolites_titan',
    shortName: 'Titan',
    title: 'Avolites Titan Busk Look',
    accentHex: '#fb7185',
    patch: {
      activeControlMode: 'avolites_titan',
      lightColorPalette: 'deep_red',
      laserColorPalette: 'crimson_red',
      chopShutter: true,
      movementSpeed: 0.68,
    },
  },
  resolume_arena: {
    id: 'resolume_arena',
    shortName: 'Resolume',
    title: 'Resolume Arena Visual Sync',
    accentHex: '#e879f9',
    patch: {
      activeControlMode: 'resolume_arena',
      ledColorPalette: 'rgb_spectrum',
      lightColorPalette: 'cyan',
      laserColorPalette: 'rainbow',
      rainbowSpeed: 1.35,
      ledBrightness: 1.2,
    },
  },
};

export interface VoxelBlock {
  id: string;
  type: BlockType;
  gx: number;
  gy: number;
  gz: number;
  rotY: number;
  rotX?: number;
  rotZ?: number;
  shape?: StageShape;
  scaleW?: StageWidthScale;
  scaleH?: StageHeightScale;
  ledW?: number;
  ledH?: number;
  ledPoints?: Array<[number, number]>;
  ledIsLogo?: boolean;
  ledIsMainCenter?: boolean;
  trussLen?: TrussSpanLength;
  whiteCanopy?: boolean;
  customAssetId?: string;
  calibration?: Partial<FixtureCalibration>;
}

export type PitchFlipMode = 'upright' | 'flip_180' | 'tilt_down' | 'tilt_up';

export function getPitchFlipAngles(mode: PitchFlipMode): {
  rotX: number;
  rotZ: number;
  shortLabel: string;
  title: string;
} {
  switch (mode) {
    case 'flip_180':
      return {
        rotX: 0,
        rotZ: Math.PI,
        shortLabel: '180°',
        title: 'Flipped 180° Upside-Down (Under-Hung Truss Rigging)',
      };
    case 'tilt_down':
      return {
        rotX: Math.PI / 4,
        rotZ: 0,
        shortLabel: '+45°',
        title: 'Tilted +45° Forward / Downward',
      };
    case 'tilt_up':
      return {
        rotX: -Math.PI / 4,
        rotZ: 0,
        shortLabel: '-45°',
        title: 'Tilted -45° Upward',
      };
    default:
      return {
        rotX: 0,
        rotZ: 0,
        shortLabel: '0°',
        title: 'Upright (0°) — Click to flip 180° or tilt ±45°',
      };
  }
}

export type LaserPattern =
  | 'fan'
  | 'x_beams'
  | 'tunnel'
  | 'liquid_sky'
  | 'grid_3d'
  | 'parallel_curtain'
  | 'ivl_curtain'
  | 'cone'
  | 'logo_text'
  | 'double_helix'
  | 'prism_starburst'
  | 'sine_wave_sheet'
  | 'sky_pillars'
  | 'cross_matrix'
  | 'kaleidoscope'
  | 'wave'
  | 'matrix'
  | 'spiral'
  | 'prism_split'
  | 'horizon_sweep'
  | 'single_beam'
  | 'blackout';

export type MovementPreset =
  | 'sweep'
  | 'circle'
  | 'tilt_wave'
  | 'strobe_blast'
  | 'center_focus';

export type ColorPaletteId =
  | 'green_532'
  | 'blue_450'
  | 'red_638'
  | 'cyan'
  | 'gold'
  | 'purple'
  | 'white'
  | 'green'
  | 'red'
  | 'rainbow'
  | 'custom';

export type LaserColorBankId =
  | 'toxic_green'
  | 'crimson_red'
  | 'royal_blue'
  | 'cyber_cyan'
  | 'uv_purple'
  | 'gold'
  | 'white'
  | 'rainbow';

export type BeamLightColorBankId =
  | 'pure_white'
  | 'warm_tungsten'
  | 'ice_blue'
  | 'deep_red'
  | 'electric_purple'
  | 'amber'
  | 'cyan'
  | 'color_chase';

export type LedWallColorBankId =
  | 'original'
  | 'cyber_cyan'
  | 'crimson_red'
  | 'toxic_green'
  | 'electric_purple'
  | 'pure_white'
  | 'gold'
  | 'rgb_spectrum';

export type CameraPresetId = 'front' | 'top' | 'dj' | 'crowd' | 'rail';

export type FixtureGroupKey =
  | 'allLasers'
  | 'ivlCurtains'
  | 'skyLasers'
  | 'beamBars'
  | 'movingHeads'
  | 'ledWall';

export type ActiveFixtureGroups = Record<FixtureGroupKey, boolean>;

export interface LaserGroupOverride {
  enabled: boolean;
  colorPalette: ColorPaletteId | 'inherit';
  customColor: string;
  pattern: LaserPattern | 'inherit';
}

export interface CueSnapshot {
  id: number; // 1..8
  name: string;
  occupied: boolean;
  laserPattern: LaserPattern;
  colorPalette: ColorPaletteId;
  laserColorPalette?: LaserColorBankId;
  laserDualSplit?: boolean;
  lightColorPalette?: BeamLightColorBankId;
  ledColorPalette?: LedWallColorBankId;
  customColor: string;
  secondaryCustomColor: string;
  dualColorSplit: boolean;
  masterDimmer: number;
  manualTiltHeight: number;
  beamSpread?: number;
  patternRotate?: number;
  movementSpeed: number;
  hazeDensity: number;
  bloomStrength: number;
  beamZoom: number;
  ivlCurtainTilt: number;
  moverPanOffset: number;
  moverTiltOffset: number;
  manualTiltHold: boolean;
  verticalSweep: boolean;
  horizontalPanScan: boolean;
  beamTwist: boolean;
  prismGobo: boolean;
  chopShutter: boolean;
  logoLasText: string;
  activeGroups: ActiveFixtureGroups;
  dmxGroups: ActiveDmxGroups;
}

export interface ConsoleState {
  masterPower: boolean;
  activeGroups: ActiveFixtureGroups;
  dmxGroups: ActiveDmxGroups;
  laserPattern: LaserPattern;
  movementPreset: MovementPreset;
  // 6 Pro Vertical DMX Faders (0..1)
  masterDimmer: number;
  manualTiltHeight: number;
  beamSpread: number;
  patternRotate: number;
  movementSpeed: number;
  hazeDensity: number;
  // Precision Rotary Dials & Optics
  bpm: number;
  bloomStrength: number;
  beamZoom: number;
  ivlCurtainTilt: number;
  ledBrightness: number;
  // Legacy / Compatibility Unified Color Fields
  colorPalette: ColorPaletteId;
  customColor: string;
  secondaryCustomColor: string;
  dualColorSplit: boolean;
  rainbowSpeed: number;
  // Independent Multi-Channel Color Banks (Lasers vs. Stage Lights/Beams vs. LED Wall)
  laserColorPalette: LaserColorBankId;
  laserDualSplit: boolean;
  lightColorPalette: BeamLightColorBankId;
  ledColorPalette: LedWallColorBankId;
  // Logo / Per-model overrides & FX Rig Calibration
  logoLasText: string;
  laserGroups: Partial<Record<ProLaserModelId, LaserGroupOverride>>;
  modelCalibrations: Partial<Record<BlockType, Partial<FixtureCalibration>>>;
  savedCues: CueSnapshot[];
  activeCueId: number | null;
  // 2D XY Pan / Tilt Touch Pad
  moverPanOffset: number;
  moverTiltOffset: number;
  // Motion & Optics Toggles
  manualTiltHold: boolean;
  verticalSweep: boolean;
  horizontalPanScan: boolean;
  beamTwist: boolean;
  prismGobo: boolean;
  chopShutter: boolean;
  cinemaOrbit: boolean;
  cinemaPath?: CinemaPathConfig;
  // Instant Momentary Flash Keys (Hold-to-Fire & Triggers)
  laserOverdriveHold: boolean;
  manualBlinderHold: boolean;
  manualStrobeHold: boolean;
  cryoBurst: boolean;
  sparksBurst: boolean;
  flamesBurst: boolean;
  flameCannonHold?: boolean;
  megaSmokeActive: boolean;
  fireworksSeq?: number;
  fakeoutHold: boolean;
  momentaryBlackoutHold: boolean;
  // Live Show Macros, Remote Cam Sync, Bass Shake & Branding
  bassShakeEnabled: boolean;
  ledBrandBanner: boolean;
  activeControlMode?: ControlSystemId | null;
  madrixActive?: boolean;
  calibrationPreview?: boolean;
  heavyDropSeq?: number;
  activeCamPreset?: CameraPresetId;
  camPresetSeq?: number;
  // Tilt Beat Auto-Sweep (140-170 BPM) & Hold Kick-Snare Audio Sync
  tiltBeatAutoActive?: boolean;
  tiltBeatBpm?: number;
  tiltKickSnareHold?: boolean;
  // Auto-DJ Mic / Line-In Sync & Drop Automation
  autoDjEnabled?: boolean;
  autoDjSensitivity?: number; // 0.1..1.0
  autoDjDropMacrosEnabled?: boolean;
  autoDjDetectedBpm?: number;
  // Pre-Show FX & Rig Engineering Tools
  mirrorRigEditing?: boolean;
  laserSafetyEnabled?: boolean;
  laserSafetyHeight?: number; // 0.5..5.0 meters Audience Safety Horizon
  laserOcclusion?: boolean; // Real-time solid obstacle clipping + hit spots (default ON)
  // Arena Ground / Floor Surface & Sky Atmosphere
  floorPreset?: ArenaFloorId;
  skyMood?: ArenaSkyMoodId;
  venueSurrounding?: VenueSurroundingId;
  timeOfDay?: number; // 0 (day) -> 0.5 (golden sunset) -> 1.0 (selected night/sky mood)
  autoSunsetCycle?: boolean;
  // Crowd & Special Arena Atmosphere FX
  wristbandMode?: WristbandModeId;
  goboPattern?: GoboPatternId;
  waterfallPyroActive?: boolean;
  streamersSeq?: number;
  arenaBalloonsActive?: boolean;
  kineticWaveActive?: boolean;
  projectionMapping?: boolean;
  // Broadcast Multi-Cam, FPV Drone & Spatial 3D Audio
  multiCamAuto?: boolean;
  fpvDroneCam?: boolean;
  spatialAudioEnabled?: boolean;
  // Legacy / Compatibility fields kept optional-safe
  beatSensitivity: number;
  kickSyncEnabled: boolean;
  snareSyncEnabled: boolean;
  verticalTiltRange: number;
  audioSyncOffsetMs: number;
}

export type AudioSourceType = 'none' | 'synth' | 'file' | 'mic' | 'remote';

export type ControllerSoundOutput = 'display' | 'both';

export interface AudioMetrics {
  bass: number;
  mid: number;
  high: number;
  energy: number;
  beatPulse: number;
  kickPulse: number;
  snarePulse: number;
  kickLift: number;
  snareDip: number;
  kickHit: boolean;
  snareHit: boolean;
  snareSnapStep: number;
  detectedBpm?: number;
  buildupLevel?: number;
  dropDetected?: boolean;
}

export interface AudioStatus {
  source: AudioSourceType;
  isPlaying: boolean;
  trackName: string;
  error: string | null;
}

export const COLOR_PALETTES: Record<
  Exclude<ColorPaletteId, 'custom'>,
  { label: string; subLabel?: string; primary: string; secondary: string; swatch: string }
> = {
  green_532: {
    label: 'Pure Green',
    subLabel: '532nm',
    primary: '#00ff44',
    secondary: '#00f0ff',
    swatch: '#00ff44',
  },
  blue_450: {
    label: 'Royal Blue',
    subLabel: '450nm',
    primary: '#1e5eff',
    secondary: '#00d4ff',
    swatch: '#1e5eff',
  },
  red_638: {
    label: 'Crimson Red',
    subLabel: '638nm',
    primary: '#ff1428',
    secondary: '#ff6a00',
    swatch: '#ff1428',
  },
  cyan: {
    label: 'Cyan',
    subLabel: '488nm',
    primary: '#00f0ff',
    secondary: '#1e5eff',
    swatch: '#00f0ff',
  },
  gold: {
    label: 'Amber/Gold',
    subLabel: '589nm',
    primary: '#ffb000',
    secondary: '#ff4d00',
    swatch: '#ffb000',
  },
  purple: {
    label: 'UV Purple',
    subLabel: '405nm',
    primary: '#9d26ff',
    secondary: '#ff1ead',
    swatch: '#9d26ff',
  },
  white: {
    label: 'White',
    subLabel: 'RGB',
    primary: '#f8fafc',
    secondary: '#94a3b8',
    swatch: '#f8fafc',
  },
  green: {
    label: 'Acid',
    primary: '#39ff14',
    secondary: '#00d4aa',
    swatch: '#39ff14',
  },
  red: {
    label: 'Red',
    primary: '#ff1e3c',
    secondary: '#ff6a00',
    swatch: '#ff1e3c',
  },
  rainbow: {
    label: 'RGB',
    primary: '#00f0ff',
    secondary: '#ff1ead',
    swatch: 'conic-gradient(#ff1e3c, #ffb800, #39ff14, #00f0ff, #b829ff, #ff1e3c)',
  },
};

export const LASER_COLOR_BANKS: Record<
  LaserColorBankId,
  { label: string; primary: string; secondary: string; swatch: string; legacyId: ColorPaletteId }
> = {
  toxic_green: {
    label: 'Toxic Green',
    primary: '#39ff14',
    secondary: '#00f0ff',
    swatch: '#39ff14',
    legacyId: 'green_532',
  },
  crimson_red: {
    label: 'Crimson Red',
    primary: '#ff1428',
    secondary: '#ff6a00',
    swatch: '#ff1428',
    legacyId: 'red_638',
  },
  royal_blue: {
    label: 'Royal Blue',
    primary: '#1e5eff',
    secondary: '#00d4ff',
    swatch: '#1e5eff',
    legacyId: 'blue_450',
  },
  cyber_cyan: {
    label: 'Cyber Cyan',
    primary: '#00f0ff',
    secondary: '#1e5eff',
    swatch: '#00f0ff',
    legacyId: 'cyan',
  },
  uv_purple: {
    label: 'UV Purple',
    primary: '#9d26ff',
    secondary: '#ff1ead',
    swatch: '#9d26ff',
    legacyId: 'purple',
  },
  gold: {
    label: 'Gold',
    primary: '#ffb000',
    secondary: '#ff4d00',
    swatch: '#ffb000',
    legacyId: 'gold',
  },
  white: {
    label: 'White',
    primary: '#f8fafc',
    secondary: '#94a3b8',
    swatch: '#f8fafc',
    legacyId: 'white',
  },
  rainbow: {
    label: 'RGB Rainbow',
    primary: '#00f0ff',
    secondary: '#ff1ead',
    swatch: 'conic-gradient(#ff1e3c, #ffb800, #39ff14, #00f0ff, #b829ff, #ff1e3c)',
    legacyId: 'rainbow',
  },
};

export const LIGHT_COLOR_BANKS: Record<
  BeamLightColorBankId,
  { label: string; primary: string; secondary: string; swatch: string }
> = {
  pure_white: {
    label: 'Pure White',
    primary: '#f8fafc',
    secondary: '#cbd5e1',
    swatch: '#f8fafc',
  },
  warm_tungsten: {
    label: 'Warm Tungsten',
    primary: '#ffb454',
    secondary: '#ff8a2b',
    swatch: '#ffb454',
  },
  ice_blue: {
    label: 'Ice Blue',
    primary: '#7dd3fc',
    secondary: '#38bdf8',
    swatch: '#7dd3fc',
  },
  deep_red: {
    label: 'Deep Red',
    primary: '#f41835',
    secondary: '#b91c1c',
    swatch: '#f41835',
  },
  electric_purple: {
    label: 'Electric Purple',
    primary: '#a855f7',
    secondary: '#ec4899',
    swatch: '#a855f7',
  },
  amber: {
    label: 'Amber',
    primary: '#f59e0b',
    secondary: '#fb923c',
    swatch: '#f59e0b',
  },
  cyan: {
    label: 'Cyan',
    primary: '#00f0ff',
    secondary: '#0ea5e9',
    swatch: '#00f0ff',
  },
  color_chase: {
    label: 'Color Chase',
    primary: '#00f0ff',
    secondary: '#f43f5e',
    swatch: 'conic-gradient(#f8fafc, #7dd3fc, #a855f7, #f41835, #f59e0b, #00f0ff, #f8fafc)',
  },
};

export const LED_COLOR_BANKS: Record<
  LedWallColorBankId,
  { label: string; primary: string; secondary: string; swatch: string; tintStrength: number }
> = {
  original: {
    label: 'Original Video',
    primary: '#00f0ff',
    secondary: '#3b82f6',
    swatch: 'linear-gradient(135deg, #334155 0%, #94a3b8 50%, #f8fafc 100%)',
    tintStrength: 0.0,
  },
  cyber_cyan: {
    label: 'Cyber Cyan',
    primary: '#00f0ff',
    secondary: '#0ea5e9',
    swatch: '#00f0ff',
    tintStrength: 0.88,
  },
  crimson_red: {
    label: 'Crimson Red',
    primary: '#ff1428',
    secondary: '#b91c1c',
    swatch: '#ff1428',
    tintStrength: 0.88,
  },
  toxic_green: {
    label: 'Toxic Green',
    primary: '#39ff14',
    secondary: '#10b981',
    swatch: '#39ff14',
    tintStrength: 0.88,
  },
  electric_purple: {
    label: 'Electric Purple',
    primary: '#a855f7',
    secondary: '#ec4899',
    swatch: '#a855f7',
    tintStrength: 0.88,
  },
  pure_white: {
    label: 'Pure White',
    primary: '#f8fafc',
    secondary: '#cbd5e1',
    swatch: '#f8fafc',
    tintStrength: 0.72,
  },
  gold: {
    label: 'Gold',
    primary: '#ffb000',
    secondary: '#ff6a00',
    swatch: '#ffb000',
    tintStrength: 0.88,
  },
  rgb_spectrum: {
    label: 'RGB Spectrum',
    primary: '#00f0ff',
    secondary: '#ff1ead',
    swatch: 'conic-gradient(#ff1e3c, #ffb800, #39ff14, #00f0ff, #b829ff, #ff1e3c)',
    tintStrength: 0.85,
  },
};

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; position: [number, number, number]; target: [number, number, number] }
> = {
  front: {
    label: 'Front',
    position: [0, 7.5, 14.5],
    target: [0, 2.0, 0],
  },
  top: {
    label: 'Top',
    position: [0, 20.0, 2.5],
    target: [0, 0, 0],
  },
  dj: {
    label: 'Stage View',
    position: [0, 3.4, -5.5],
    target: [0, 2.2, 6.5],
  },
  crowd: {
    label: 'Angle',
    position: [10.5, 5.5, 11.5],
    target: [0, 2.0, 0],
  },
  rail: {
    label: 'Front Rail POV',
    position: [0, 1.45, 5.2],
    target: [0, 3.8, -2.5],
  },
};

export const GRID_HALF_EXTENT = 30;
export const STAGE_STORAGE_KEY = 'beyond3d_pro_stage_v2';
export const PROJECTS_STORAGE_KEY = 'beyond3d_saved_projects_v1';
export const ACTIVE_PROJECT_ID_KEY = 'beyond3d_active_project_id_v1';

export interface SavedStageProject {
  version: 1;
  id: string;
  name: string;
  updatedAt: number;
  blocks: VoxelBlock[];
  stageConfig: StageBlockConfig;
  ledConfig: LedWallConfig;
  trussConfig: TrussConfig;
  modelCalibrations: Partial<Record<BlockType, Partial<FixtureCalibration>>>;
  laserGroups: Partial<Record<ProLaserModelId, LaserGroupOverride>>;
  logoLasText: string;
  savedCues: CueSnapshot[];
  activeControlMode?: ControlSystemId | null;
  floorPreset?: ArenaFloorId;
  skyMood?: ArenaSkyMoodId;
  venueSurrounding?: VenueSurroundingId;
  syncedFromDisplay?: boolean;
  syncedAt?: number;
}

