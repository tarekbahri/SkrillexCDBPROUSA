export type AppLanguage = 'en' | 'fr' | 'de' | 'ar';

export const LANGUAGE_STORAGE_KEY = 'beyond3d_language_v1';

export const SUPPORTED_LANGUAGES: Array<{
  code: AppLanguage;
  shortLabel: string;
  nativeName: string;
}> = [
  { code: 'en', shortLabel: 'EN', nativeName: 'English' },
  { code: 'fr', shortLabel: 'FR', nativeName: 'Français' },
  { code: 'de', shortLabel: 'DE', nativeName: 'Deutsch' },
  { code: 'ar', shortLabel: 'AR', nativeName: 'العربية' },
];

export interface TranslationStrings {
  // Common
  close: string;
  save: string;
  load: string;
  cancel: string;
  reset: string;
  on: string;
  off: string;
  open: string;
  items: string;

  // Intro & Welcome
  introTagline: string;
  introLoading: string;
  skipIntro: string;
  welcomePhrase: string;
  welcomeChimeReady: string;

  // TopBar
  navBuilder: string;
  navFxSetup: string;
  navLiveConsole: string;
  powerOn: string;
  blackout: string;
  ambientMusic: string;
  ambientMusicTitle: string;
  ambientVolume: string;
  uploadMp3: string;
  saveProject: string;
  loadProject: string;
  dualLink: string;
  sourceZip: string;
  homeBtn: string;
  settingsBtn: string;
  guideBtn: string;

  // Home Dashboard (4 cards + hero + language quick pill)
  homeTitle: string;
  homeSubtitle: string;
  enterStudioCta: string;
  quickSettings: string;
  quickGuide: string;
  card1Title: string;
  card1Desc: string;
  card1Action: string;
  card2Title: string;
  card2Desc: string;
  card2Action: string;
  card3Title: string;
  card3Desc: string;
  card3Action: string;
  card4Title: string;
  card4Desc: string;
  card4Action: string;

  // Global App Settings Drawer + Tabs
  settingsTitle: string;
  tabGeneral: string;
  tabAudio: string;
  tabGuide: string;
  languageLabel: string;
  languageHint: string;
  startupSoundLabel: string;
  startupSoundDesc: string;
  testWelcomeBtn: string;
  ambientSettingLabel: string;
  ambientSettingDesc: string;
  ambientVolumeLabel: string;
  ambientLiveNote: string;
  autoDjSettingLabel: string;
  autoDjSettingDesc: string;
  defaultStartupHint: string;

  // User Guide (fully translated)
  guideTitle: string;
  guideIntro: string;
  guideStep1Title: string;
  guideStep1Body: string;
  guideStep2Title: string;
  guideStep2Body: string;
  guideStep3Title: string;
  guideStep3Body: string;
  guideStep4Title: string;
  guideStep4Body: string;
  guideOpenSetsBtn: string;
  guideGoLiveBtn: string;

  // Builder Overlay
  stageSetsBtn: string;
  yawBtn: string;
  pitchFlipBtn: string;
  undoBtn: string;
  redoBtn: string;
  eraseBtn: string;
  selectBtn: string;
  clearBtn: string;
  workLightBtn: string;
  snapOn: string;
  snapOff: string;
  catalogBtn: string;
  tapToPlace: string;
  catAll: string;
  catStageLed: string;
  catRigging: string;
  catProAudio: string;
  catProLasers: string;
  catLightingFx: string;
  catControlHubs: string;
  catCrowdBarriers: string;

  // Camera Presets
  camFront: string;
  camTop: string;
  camStageView: string;
  camFrontRail: string;
  camAngle: string;
  camPathSetup: string;
  camCinemaOrbit: string;

  // Stage Sets Modal
  stageSetsTitle: string;
  stageSetsSubtitle: string;
  featuredDjSection: string;
  featuredDjHint: string;
  proArenaSection: string;
  builderBtn: string;
  goLiveBtn: string;
  importCustomSet: string;

  // Live Console Deck
  exitLiveMode: string;
  autoDjMicSync: string;
  autoDjShort: string;
  autoDropBtn: string;
  sensLabel: string;
  setsBtn: string;
  syncBtn: string;
  previewTitle: string;
  previewHide: string;
  previewShow: string;
  laserPatternsTitle: string;
  fixturesChannelsTitle: string;
  laserColorTitle: string;
  lightsColorTitle: string;
  ledColorTitle: string;
  showMacrosTitle: string;
  instantFxTitle: string;
  xyAimTitle: string;
  homeAimBtn: string;
  dmxFadersTitle: string;
  buildUpBtn: string;
  heavyDropBtn: string;
  fakeOutBtn: string;
  tiltBeatBtn: string;
  uploadMp4Btn: string;
  bassShakeBtn: string;
  faderMaster: string;
  faderTilt: string;
  faderSpread: string;
  faderRotate: string;
  faderSpeed: string;
  faderHaze: string;

  // FX & Rig Setup
  fxTabLasers: string;
  fxTabLights: string;
  fxTabLed: string;
  fxResetAim: string;
  tapFixtureHint: string;
  editingBlockBadge: string;
  editingAllModelBtn: string;
  camDjPov: string;
  camFrontRailShort: string;
  camCrowdWide: string;
  camAerialDrone: string;
  camAutoOrbit: string;
  collapseDrawer: string;
  expandDrawer: string;
  rigAlignmentTitle: string;
  alignParallel: string;
  alignFanOut: string;
  alignCrossAim: string;
  alignCenterFocus: string;
  mirrorPanTilt: string;
  laserSafetyHorizon: string;
  safetyHeightLabel: string;
  dmxPatchLabel: string;
  autoPatchBtn: string;
  invertPan: string;
  invertTilt: string;
  panLabel: string;
  tiltLabel: string;
  beamAngleLabel: string;
  ivlCurtainLabel: string;
  ledBrightnessLabel: string;
  quickGroupAssignTitle: string;
  groupLabelPrefix: string;
  fixturesCountUnit: string;
  djNameLabel: string;
  screenModeUnified: string;
  screenModePerPanel: string;
  videoOnLabel: string;
  patternOnLabel: string;
  playLabel: string;
  pauseLabel: string;

  // Scenic Props & Lost Lands / Cyber Apex Presets
  scenicSkullLabel: string;
  scenicRexSkullLabel: string;
  scenicHornArchLabel: string;
  scenicKaijuLabel: string;
  laserHalo360Label: string;
  scenicVaseLabel: string;
  scenicPortalLabel: string;
  scenicTitanLabel: string;
  scenicTeslaLabel: string;
  fxKineticTriLabel: string;
  fxGyroRingLabel: string;
  fxPyroWheelLabel: string;
  fxCryoLedLabel: string;
  catSubScenic: string;
  cyberApexName: string;
  cyberApexSub: string;
  cyberApexHighlights: string;
  lostLands2025Name: string;
  lostLands2025Sub: string;
  lostLands2025Highlights: string;
  circularHaloArenaName: string;
  circularHaloArenaSub: string;
  circularHaloArenaHighlights: string;
  lostLandsCraterName: string;
  lostLandsCraterSub: string;
  lostLandsCraterHighlights: string;
  lostLandsCanyonName: string;
  lostLandsCanyonSub: string;
  lostLandsCanyonHighlights: string;

  // Dual Screen & Project Manager
  dualTitle: string;
  dualDesc: string;
  dualStartDisplay: string;
  dualConnect: string;
  pmTitle: string;
  pmSaveTab: string;
  pmLoadTab: string;
}

const EN: TranslationStrings = {
  close: 'Close',
  save: 'Save',
  load: 'Load',
  cancel: 'Cancel',
  reset: 'Reset',
  on: 'ON',
  off: 'OFF',
  open: 'Open',
  items: 'items',

  introTagline: 'CONCERT DESIGN BUILDER PRO · 3D STAGE, LASER & PYRO',
  introLoading: 'Initializing 3D Arena Rig',
  skipIntro: 'Skip Intro →',
  welcomePhrase: 'Welcome to CDBPRO',
  welcomeChimeReady: 'Futuristic chime & voice intro played',

  navBuilder: '1. BUILDER',
  navFxSetup: '2. FX & RIG SETUP',
  navLiveConsole: '3. LIVE CONSOLE',
  powerOn: 'POWER ON',
  blackout: 'BLACKOUT',
  ambientMusic: 'Ambient Music',
  ambientMusicTitle: 'Toggle relaxing lo-fi builder synth pad',
  ambientVolume: 'Ambient Volume',
  uploadMp3: 'Upload Music MP3',
  saveProject: 'Save',
  loadProject: 'Load',
  dualLink: 'Dual Link',
  sourceZip: 'Source ZIP',
  homeBtn: 'Home',
  settingsBtn: 'Settings',
  guideBtn: 'Guide',

  homeTitle: 'CDBPRO · Concert Design Builder Pro',
  homeSubtitle: 'Design photorealistic 3D stages, program multi-track Timecode shows, calibrate lasers, or perform live on dual screens.',
  enterStudioCta: 'Enter 3D Builder',
  quickSettings: 'App Settings',
  quickGuide: 'User Guide',
  card1Title: '1. 3D Stage Builder',
  card1Desc: 'Snap F34 trusses, LED walls, moving heads, KVANT lasers, DJ booths, pyro & crowd barriers.',
  card1Action: 'Open Builder',
  card2Title: '2. One-Click Festival Sets',
  card2Desc: 'Jump straight into Lost Lands Skull Temple, Mainstage Festival, Warehouse Rave, or Club Arena.',
  card2Action: 'Browse Stage Sets',
  card3Title: '3. Live Console & Auto-DJ',
  card3Desc: 'Drive DMX faders, XY aim, heavy drops, or sync beats live from djay Pro via mic.',
  card3Action: 'Launch Live Console',
  card4Title: '4. User Guide & Dual Link',
  card4Desc: 'Learn calibration, mic beat sync, wireless phone pairing, and live shortcuts.',
  card4Action: 'Read User Guide',

  settingsTitle: 'App Settings',
  tabGeneral: 'Language',
  tabAudio: 'Audio & Welcome',
  tabGuide: 'User Guide',
  languageLabel: 'Interface Language',
  languageHint: 'Applies immediately to dashboard cards, navigation, live console, and guide.',
  startupSoundLabel: 'Startup Sound & Voice ("Welcome to CDBPRO")',
  startupSoundDesc: 'Play a crisp electronic synth chime and smooth voice welcome when entering the studio.',
  testWelcomeBtn: 'Preview Welcome',
  ambientSettingLabel: 'Builder Ambient Lo-Fi Music',
  ambientSettingDesc: 'Play a warm synthesized ambient pad while designing in Builder mode.',
  ambientVolumeLabel: 'Builder Music Volume',
  ambientLiveNote: 'Automatically pauses when switching to Live Console or enabling Auto-DJ Mic Sync.',
  autoDjSettingLabel: 'Auto-Drop FX on Heavy Bass Spikes',
  autoDjSettingDesc: 'Automatically fire Heavy Drop, Strobe & Flame Jets after buildup detection.',
  defaultStartupHint: 'Preferences are saved locally in your browser.',

  guideTitle: 'CDBPRO Quick User Guide',
  guideIntro: 'Everything you need to design 3D stages and perform live alongside djay Pro or decks.',
  guideStep1Title: '1. Build or Load a Stage Rig',
  guideStep1Body: 'Use 1. BUILDER to snap trusses, LED walls, skulls, vases, movers, and lasers—or open Sets for Lost Lands, Mainstage Festival, Warehouse Rave, and Club Arena presets.',
  guideStep2Title: '2. Calibrate Fixtures & LED Media',
  guideStep2Body: 'Switch to 2. FX & RIG SETUP to align beam symmetry, set DMX patch addresses, audience laser safety horizons, or upload MP4/image loops for LED screens.',
  guideStep3Title: '3. Perform Live & Auto-DJ Mic Sync',
  guideStep3Body: 'In 3. LIVE CONSOLE, enable AUTO-DJ / MIC SYNC to sync movers, LEDs, and lasers to live speakers, adjust sensitivity, and fire Heavy Drops or pyro.',
  guideStep4Title: '4. Mobile Preview & Dual-Screen Pairing',
  guideStep4Body: 'On phones, toggle the 3D Stage Preview mini-window above your faders. For two devices, tap Dual Link to display borderless 3D on one screen and control from the other.',
  guideOpenSetsBtn: 'Open Festival Sets',
  guideGoLiveBtn: 'Go to Live Console',

  stageSetsBtn: 'Stage Sets',
  yawBtn: 'Yaw',
  pitchFlipBtn: 'Pitch/Flip',
  undoBtn: 'Undo',
  redoBtn: 'Redo',
  eraseBtn: 'Erase',
  selectBtn: 'Select',
  clearBtn: 'Clear',
  workLightBtn: 'Work Light',
  snapOn: 'Snap: ON',
  snapOff: 'Snap: OFF',
  catalogBtn: 'Catalog',
  tapToPlace: 'Tap to place',
  catAll: 'All',
  catStageLed: 'Stage & LED',
  catRigging: 'Rigging',
  catProAudio: 'Pro Audio',
  catProLasers: 'Pro Lasers',
  catLightingFx: 'Lighting & FX',
  catControlHubs: 'Control Hubs',
  catCrowdBarriers: 'Crowd & Barriers',

  camFront: 'Front',
  camTop: 'Top',
  camStageView: 'Stage View',
  camFrontRail: 'Front Rail POV',
  camAngle: 'Angle',
  camPathSetup: 'Cam Path Setup',
  camCinemaOrbit: 'Cinema Orbit',

  stageSetsTitle: 'Stage Sets — Pro Concert Templates',
  stageSetsSubtitle: 'One-tap Go Live on ready-to-play DJ stages or load into Builder. Every object stays editable.',
  featuredDjSection: 'One-Click DJ Stage Presets (Go Live)',
  featuredDjHint: 'Skulls · Vases · Trusses · LED Walls · Lasers · Pyro',
  proArenaSection: 'Pro Arena & Monument Templates',
  builderBtn: 'Builder',
  goLiveBtn: 'Go Live',
  importCustomSet: 'Import Custom Set (.json)',

  exitLiveMode: 'Exit Live Mode',
  autoDjMicSync: 'AUTO-DJ / MIC SYNC',
  autoDjShort: 'AUTO-DJ / MIC',
  autoDropBtn: 'Auto-Drop',
  sensLabel: 'SENS',
  setsBtn: 'Sets',
  syncBtn: 'Sync',
  previewTitle: '3D Stage Preview',
  previewHide: 'Hide',
  previewShow: 'Show',
  laserPatternsTitle: 'Laser Patterns',
  fixturesChannelsTitle: 'Fixtures & Channels',
  laserColorTitle: 'Laser Color',
  lightsColorTitle: 'Lights / Beam Color',
  ledColorTitle: 'LED Wall Color / Theme',
  showMacrosTitle: 'Show Macros',
  instantFxTitle: 'Instant FX Bank',
  xyAimTitle: 'XY Aim',
  homeAimBtn: 'HOME',
  dmxFadersTitle: 'DMX Faders (6CH)',
  buildUpBtn: 'BUILD-UP',
  heavyDropBtn: 'HEAVY DROP',
  fakeOutBtn: 'FAKE-OUT',
  tiltBeatBtn: 'TILT BEAT',
  uploadMp4Btn: 'Upload MP4',
  bassShakeBtn: 'Bass Shake',
  faderMaster: 'MASTER',
  faderTilt: 'TILT / Y',
  faderSpread: 'SPREAD',
  faderRotate: 'ROTATE',
  faderSpeed: 'SPEED',
  faderHaze: 'HAZE',

  fxTabLasers: 'Lasers',
  fxTabLights: 'Moving Heads / Wash',
  fxTabLed: 'LED Screens',
  fxResetAim: 'Reset Aim',
  tapFixtureHint: 'Tap any fixture on stage to configure',
  editingBlockBadge: 'Selected Fixture',
  editingAllModelBtn: 'All of Model',
  camDjPov: 'DJ POV',
  camFrontRailShort: 'Front Rail',
  camCrowdWide: 'Crowd Wide',
  camAerialDrone: 'Aerial Drone',
  camAutoOrbit: 'Auto-Cinema Orbit',
  collapseDrawer: 'Collapse',
  expandDrawer: 'Expand Controls',
  rigAlignmentTitle: 'Beam Symmetry & Focus',
  alignParallel: 'Parallel',
  alignFanOut: 'Fan Out',
  alignCrossAim: 'Cross / X-Aim',
  alignCenterFocus: 'Center Focus',
  mirrorPanTilt: 'Mirror Pan/Tilt',
  laserSafetyHorizon: 'Audience Safety Horizon',
  safetyHeightLabel: 'Safety Height',
  dmxPatchLabel: 'DMX Patch',
  autoPatchBtn: 'Auto-Patch',
  invertPan: 'Invert Pan',
  invertTilt: 'Invert Tilt',
  panLabel: 'Pan',
  tiltLabel: 'Tilt',
  beamAngleLabel: 'Beam Angle',
  ivlCurtainLabel: 'IVL Curtain',
  ledBrightnessLabel: 'LED Brightness',
  quickGroupAssignTitle: 'Quick Group Assign',
  groupLabelPrefix: 'Group',
  fixturesCountUnit: 'fix.',
  djNameLabel: 'DJ Name',
  screenModeUnified: 'Unified Giant Wall',
  screenModePerPanel: 'Repeat Per Panel',
  videoOnLabel: 'Video ON',
  patternOnLabel: 'Pattern ON',
  playLabel: 'Play',
  pauseLabel: 'Pause',

  scenicSkullLabel: 'Dino Skull',
  scenicRexSkullLabel: 'T-Rex Skull',
  scenicHornArchLabel: 'Horn Arch',
  scenicKaijuLabel: 'Kaiju Beast',
  laserHalo360Label: 'Halo 360',
  scenicVaseLabel: 'Temple Vase',
  scenicPortalLabel: 'Cyber Portal',
  scenicTitanLabel: 'Mecha Titan',
  scenicTeslaLabel: 'Plasma Totem',
  fxKineticTriLabel: 'Kinetic Tri',
  fxGyroRingLabel: 'Gyro Ring',
  fxPyroWheelLabel: 'Pyro Wheel',
  fxCryoLedLabel: 'Cryo LED',
  catSubScenic: 'Festival Scenic',
  cyberApexName: 'Cyber Apex: Kinetic Future',
  cyberApexSub: 'Dimensional Cyber Portal, Mecha Titans, Tesla Plasma Obelisks, Circle & Hex Trusses, Kinetic LED Triangles, Gyro Movers & Pyro Wheels',
  cyberApexHighlights: 'Cyber Portal · Mecha Titans · Circle & Hex Truss · Kinetic LED Tri · Pyro Wheels',
  lostLands2025Name: 'Lost Lands 2025: Prehistoric Apex',
  lostLands2025Sub: 'Suspended colossal T-Rex skull & sweeping twin bone horn arches over giant crater LED moon, diagonal blue lasers & sky pyro arc',
  lostLands2025Highlights: 'Suspended T-Rex Skull · Twin Bone Horn Arches · Kaiju Beasts · Sky Pyro Arc',
  circularHaloArenaName: '360° Laser Halo Arena',
  circularHaloArenaSub: 'Suspended glowing circular 360° laser chandelier blasting crisscrossing dual-color aerial beams around a central DJ island',
  circularHaloArenaHighlights: '360° LED Halo Chandelier · 16 Perimeter Laser Pods · Central 360° DJ Deck',
  lostLandsCraterName: 'Lost Lands: Prehistoric Skull Temple',
  lostLandsCraterSub: 'Colossal horned dinosaur skull monoliths, glowing temple urn vases, tiered obsidian risers & heavy bass pyro rig',
  lostLandsCraterHighlights: '4 Horned Dino Skulls · 8 Temple Vases · Atom 58 & Spectrum 40 · Heavy Pyro',
  lostLandsCanyonName: 'Lost Lands: Dinotopia Vase Arena',
  lostLandsCanyonSub: 'Flanked amphitheater with 10 ceremonial flame vases, skull guardians, BeamBar fans & sparks',
  lostLandsCanyonHighlights: '3 Skull Guardians · 10 Temple Vases · BeamBar 10R & Atom 42 · Canyon LEDs',

  dualTitle: 'Dual-Screen Remote Sync',
  dualDesc: 'Link two devices peer-to-peer via WebRTC: render pure borderless 3D visuals on your Stage Display while controlling faders and lasers from your Remote Controller.',
  dualStartDisplay: 'Start Stage Display',
  dualConnect: 'Connect',
  pmTitle: 'Stage Project Manager',
  pmSaveTab: 'Save & Export (.json)',
  pmLoadTab: 'Load & Import',
};

const FR: TranslationStrings = {
  close: 'Fermer',
  save: 'Sauver',
  load: 'Charger',
  cancel: 'Annuler',
  reset: 'Réinitialiser',
  on: 'ACTIF',
  off: 'ARRÊT',
  open: 'Ouvrir',
  items: 'éléments',

  introTagline: 'CONCERT DESIGN BUILDER PRO · SCÈNE 3D & LASER',
  introLoading: 'Initialisation de l’Arène 3D',
  skipIntro: 'Passer l’intro →',
  welcomePhrase: 'Welcome to CDBPRO',
  welcomeChimeReady: 'Carillon et voix d’accueil joués',

  navBuilder: '1. CONSTRUCTEUR',
  navFxSetup: '2. CONFIG FX & RIG',
  navLiveConsole: '3. CONSOLE LIVE',
  powerOn: 'ALIM ON',
  blackout: 'BLACKOUT',
  ambientMusic: 'Musique Ambiante',
  ambientMusicTitle: 'Activer la nappe synthé lo-fi relaxante en mode Constructeur',
  ambientVolume: 'Volume Ambiant',
  uploadMp3: 'Importer MP3',
  saveProject: 'Sauver',
  loadProject: 'Charger',
  dualLink: 'Double Écran',
  sourceZip: 'Source ZIP',
  homeBtn: 'Accueil',
  settingsBtn: 'Paramètres',
  guideBtn: 'Guide',

  homeTitle: 'Hub Studio CDBPRO · Concert Design Builder Pro',
  homeSubtitle: 'Concevez des scènes 3D photoréalistes, montez vos shows Timecode multipistes ou jouez en direct sur deux écrans.',
  enterStudioCta: 'Entrer au Studio 3D',
  quickSettings: 'Paramètres App',
  quickGuide: 'Guide Utilisateur',
  card1Title: '1. Constructeur 3D',
  card1Desc: 'Assemblez ponts F34, murs LED, lyres, lasers KVANT, régie DJ, pyro et barrières.',
  card1Action: 'Ouvrir Constructeur',
  card2Title: '2. Scènes Festival en 1 Clic',
  card2Desc: 'Lancez Lost Lands Crânes & Vases, Mainstage Festival, Rave Entrepôt ou Club Arena.',
  card2Action: 'Choisir une Scène',
  card3Title: '3. Console Live & Auto-DJ',
  card3Desc: 'Pilotez faders DMX, visée XY, Heavy Drops ou synchro micro depuis djay Pro.',
  card3Action: 'Lancer Console Live',
  card4Title: '4. Guide & Double Écran',
  card4Desc: 'Découvrez calibration, synchro BPM micro, couplage sans fil et raccourcis live.',
  card4Action: 'Lire le Guide',

  settingsTitle: 'Paramètres Globaux',
  tabGeneral: 'Langue',
  tabAudio: 'Audio & Accueil',
  tabGuide: 'Guide Utilisateur',
  languageLabel: 'Langue de l’Interface',
  languageHint: 'S’applique immédiatement au tableau de bord, à la navigation, à la console et au guide.',
  startupSoundLabel: 'Son & Voix d’Accueil (« Welcome to CDBPRO »)',
  startupSoundDesc: 'Joue un carillon électronique fluide et une voix d’accueil à l’ouverture du studio.',
  testWelcomeBtn: 'Tester l’accueil',
  ambientSettingLabel: 'Musique Lo-Fi Ambiante (Constructeur)',
  ambientSettingDesc: 'Joue une boucle synthé ambiante douce pendant la création de votre scène 3D.',
  ambientVolumeLabel: 'Volume Musique Ambiante',
  ambientLiveNote: 'Se met automatiquement en pause lors du passage en Console Live ou Auto-DJ Micro.',
  autoDjSettingLabel: 'Macros Auto-Drop sur Pics de Basse',
  autoDjSettingDesc: 'Déclenche automatiquement Heavy Drop, Strobe et Flammes après une montée.',
  defaultStartupHint: 'Les préférences sont sauvegardées localement dans votre navigateur.',

  guideTitle: 'Guide Rapide CDBPRO',
  guideIntro: 'Tout pour bâtir vos scènes 3D et jouer en direct avec djay Pro ou vos platines.',
  guideStep1Title: '1. Construire ou Charger une Scène',
  guideStep1Body: 'Utilisez 1. CONSTRUCTEUR pour placer truss, écrans LED, crânes, vases et lasers, ou ouvrez Scènes pour Lost Lands, Mainstage Festival et Rave Entrepôt.',
  guideStep2Title: '2. Calibrer Projecteurs & Médias LED',
  guideStep2Body: 'Passez à 2. CONFIG FX & RIG pour aligner les faisceaux, adresses DMX, horizon de sécurité laser public ou vidéos MP4 sur mur LED.',
  guideStep3Title: '3. Performance Live & Synchro Auto-DJ',
  guideStep3Body: 'Dans 3. CONSOLE LIVE, activez AUTO-DJ / MIC SYNC pour synchroniser lyres, LED et lasers sur vos enceintes, régler la sensibilité et lancer les drops.',
  guideStep4Title: '4. Aperçu Mobile & Double Écran',
  guideStep4Body: 'Sur mobile, ouvrez la mini-fenêtre Aperçu Scène 3D au-dessus des faders. Sur deux appareils, utilisez Double Écran pour un affichage 3D pur.',
  guideOpenSetsBtn: 'Ouvrir les Scènes',
  guideGoLiveBtn: 'Aller en Console Live',

  stageSetsBtn: 'Scènes',
  yawBtn: 'Pivot',
  pitchFlipBtn: 'Inclinaison',
  undoBtn: 'Annuler',
  redoBtn: 'Rétablir',
  eraseBtn: 'Gomme',
  selectBtn: 'Sélect.',
  clearBtn: 'Vider',
  workLightBtn: 'Lumière',
  snapOn: 'Aimant : ON',
  snapOff: 'Aimant : OFF',
  catalogBtn: 'Catalogue',
  tapToPlace: 'Touchez pour placer',
  catAll: 'Tout',
  catStageLed: 'Scène & LED',
  catRigging: 'Structure',
  catProAudio: 'Audio Pro',
  catProLasers: 'Lasers Pro',
  catLightingFx: 'Éclairage & FX',
  catControlHubs: 'Régies DMX',
  catCrowdBarriers: 'Public & Barrières',

  camFront: 'Face',
  camTop: 'Dessus',
  camStageView: 'Vue Scène',
  camFrontRail: 'Crash-Barrière',
  camAngle: 'Angle',
  camPathSetup: 'Trajet Cam',
  camCinemaOrbit: 'Orbite Ciné',

  stageSetsTitle: 'Scènes — Modèles de Concert Pro',
  stageSetsSubtitle: 'Lancez en Live en un clic ou chargez dans le Constructeur. Chaque élément reste éditable.',
  featuredDjSection: 'Préréglages DJ en 1 Clic (Go Live)',
  featuredDjHint: 'Crânes · Vases · Truss · Murs LED · Lasers · Pyro',
  proArenaSection: 'Modèles Arène & Monument Pro',
  builderBtn: 'Éditer',
  goLiveBtn: 'Lancer Live',
  importCustomSet: 'Importer Scène (.json)',

  exitLiveMode: 'Quitter Live',
  autoDjMicSync: 'AUTO-DJ / SYNCHRO MIC',
  autoDjShort: 'AUTO-DJ / MIC',
  autoDropBtn: 'Auto-Drop',
  sensLabel: 'SENS',
  setsBtn: 'Scènes',
  syncBtn: 'Synchro',
  previewTitle: 'Aperçu Scène 3D',
  previewHide: 'Masquer',
  previewShow: 'Afficher',
  laserPatternsTitle: 'Motifs Laser',
  fixturesChannelsTitle: 'Projecteurs & Canaux',
  laserColorTitle: 'Couleur Laser',
  lightsColorTitle: 'Couleur Lyres / Faisceaux',
  ledColorTitle: 'Thème Mur LED',
  showMacrosTitle: 'Macros Show',
  instantFxTitle: 'Banque FX Instantanée',
  xyAimTitle: 'Visée XY',
  homeAimBtn: 'CENTRE',
  dmxFadersTitle: 'Faders DMX (6CH)',
  buildUpBtn: 'MONTÉE',
  heavyDropBtn: 'HEAVY DROP',
  fakeOutBtn: 'FAKE-OUT',
  tiltBeatBtn: 'TILT BPM',
  uploadMp4Btn: 'Importer MP4',
  bassShakeBtn: 'Impact Basse',
  faderMaster: 'MASTER',
  faderTilt: 'TILT / Y',
  faderSpread: 'OUVERTURE',
  faderRotate: 'ROTATION',
  faderSpeed: 'VITESSE',
  faderHaze: 'BROUILLARD',

  fxTabLasers: 'Lasers',
  fxTabLights: 'Lyres & Wash',
  fxTabLed: 'Écrans LED',
  fxResetAim: 'Centrer Visée',
  tapFixtureHint: 'Touchez un projecteur sur scène pour configurer',
  editingBlockBadge: 'Projecteur Sélectionné',
  editingAllModelBtn: 'Tout le Modèle',
  camDjPov: 'Vue DJ',
  camFrontRailShort: 'Crash-Barrière',
  camCrowdWide: 'Foule Large',
  camAerialDrone: 'Drone Aérien',
  camAutoOrbit: 'Orbite Ciné Auto',
  collapseDrawer: 'Réduire',
  expandDrawer: 'Afficher Contrôles',
  rigAlignmentTitle: 'Symétrie & Visée',
  alignParallel: 'Parallèle',
  alignFanOut: 'Éventail',
  alignCrossAim: 'Croisé / X-Aim',
  alignCenterFocus: 'Foyer Central',
  mirrorPanTilt: 'Miroir Pan/Tilt',
  laserSafetyHorizon: 'Horizon Sécurité Public',
  safetyHeightLabel: 'Hauteur Sécurité',
  dmxPatchLabel: 'Patch DMX',
  autoPatchBtn: 'Auto-Patch',
  invertPan: 'Inverser Pan',
  invertTilt: 'Inverser Tilt',
  panLabel: 'Pan',
  tiltLabel: 'Tilt',
  beamAngleLabel: 'Angle Faisceau',
  ivlCurtainLabel: 'Rideau IVL',
  ledBrightnessLabel: 'Luminosité LED',
  quickGroupAssignTitle: 'Assignation Groupes',
  groupLabelPrefix: 'Groupe',
  fixturesCountUnit: 'proj.',
  djNameLabel: 'Nom DJ',
  screenModeUnified: 'Mur Géant Unifié',
  screenModePerPanel: 'Répéter par Écran',
  videoOnLabel: 'Vidéo ON',
  patternOnLabel: 'Motif ON',
  playLabel: 'Lecture',
  pauseLabel: 'Pause',

  scenicSkullLabel: 'Crâne Dino',
  scenicRexSkullLabel: 'Crâne T-Rex',
  scenicHornArchLabel: 'Arche Cornes',
  scenicKaijuLabel: 'Monstre Kaiju',
  laserHalo360Label: 'Halo 360°',
  scenicVaseLabel: 'Vase Temple',
  scenicPortalLabel: 'Portail Cyber',
  scenicTitanLabel: 'Titan Méca',
  scenicTeslaLabel: 'Totem Plasma',
  fxKineticTriLabel: 'Tri Cinétique',
  fxGyroRingLabel: 'Lyre Gyro 360',
  fxPyroWheelLabel: 'Roue Pyro',
  fxCryoLedLabel: 'Canon Cryo LED',
  catSubScenic: 'Décors Festival',
  cyberApexName: 'Cyber Apex : Futur Cinétique',
  cyberApexSub: 'Portail Dimensionnel, Titans Méca, Totems Plasma Tesla, Truss Cercle & Hexagone, Triangles Cinétiques, Lyres Gyro & Roues Pyro',
  cyberApexHighlights: 'Portail Cyber · Titans Méca · Truss Cercle & Hex · Triangles LED · Roues Pyro',
  lostLands2025Name: 'Lost Lands 2025 : Arche T-Rex Préhistorique',
  lostLands2025Sub: 'Crâne T-Rex monumental suspendu & doubles ailes en cornes osseuses sur écran LED géant, lasers bleus diagonaux & arc pyro',
  lostLands2025Highlights: 'Crâne T-Rex Suspendu · Doubles Arches Cornes · Monstres Kaiju · Arc Pyro Ciel',
  circularHaloArenaName: 'Arène Halo Laser 360°',
  circularHaloArenaSub: 'Lustre circulaire lumineux à 360° projetant des faisceaux lasers bicolores entrecroisés au-dessus d’une île DJ centrale',
  circularHaloArenaHighlights: 'Lustre LED Halo 360° · 16 Modules Laser · Scène DJ Centrale 360°',
  lostLandsCraterName: 'Lost Lands : Temple Crâne Préhistorique',
  lostLandsCraterSub: 'Monolithes crânes cornus monumentaux, vases rituels lumineux, gradins obsidienne & pyro lourde',
  lostLandsCraterHighlights: '4 Crânes Cornus · 8 Vases Temple · Lasers Atom 58 & Spectrum 40 · Pyro Lourde',
  lostLandsCanyonName: 'Lost Lands : Arène aux Vases Dinotopia',
  lostLandsCanyonSub: 'Amphithéâtre flanqué de 10 vases rituels à flamme, gardiens crânes, faisceaux BeamBar & étincelles',
  lostLandsCanyonHighlights: '3 Gardiens Crânes · 10 Vases Temple · BeamBar 10R & Atom 42 · Totems LED',

  dualTitle: 'Synchro Double Écran',
  dualDesc: 'Reliez deux appareils en WebRTC : affichez la scène 3D plein écran sur votre mobile récepteur tout en contrôlant faders et lasers à distance.',
  dualStartDisplay: 'Démarrer Écran Scène',
  dualConnect: 'Connecter',
  pmTitle: 'Gestionnaire de Projets',
  pmSaveTab: 'Sauver & Exporter (.json)',
  pmLoadTab: 'Charger & Importer',
};

const DE: TranslationStrings = {
  close: 'Schließen',
  save: 'Speichern',
  load: 'Laden',
  cancel: 'Abbrechen',
  reset: 'Zurücksetzen',
  on: 'EIN',
  off: 'AUS',
  open: 'Öffnen',
  items: 'Objekte',

  introTagline: 'CONCERT DESIGN BUILDER PRO · 3D-BÜHNE & LASER',
  introLoading: '3D-Arena wird initialisiert',
  skipIntro: 'Intro überspringen →',
  welcomePhrase: 'Welcome to CDBPRO',
  welcomeChimeReady: 'Start-Klang & Sprachbegrüßung abgespielt',

  navBuilder: '1. BAUKASTEN',
  navFxSetup: '2. FX & RIG-SETUP',
  navLiveConsole: '3. LIVE-KONSOLE',
  powerOn: 'STROM EIN',
  blackout: 'BLACKOUT',
  ambientMusic: 'Ambient-Musik',
  ambientMusicTitle: 'Entspannenden Lo-Fi-Synthesizer im Baukasten umschalten',
  ambientVolume: 'Ambient-Lautstärke',
  uploadMp3: 'MP3 hochladen',
  saveProject: 'Speichern',
  loadProject: 'Laden',
  dualLink: 'Dual-Link',
  sourceZip: 'Quell-ZIP',
  homeBtn: 'Startseite',
  settingsBtn: 'Einstellungen',
  guideBtn: 'Anleitung',

  homeTitle: 'CDBPRO Studio-Zentrale · Concert Design Builder Pro',
  homeSubtitle: 'Entwirf fotorealistische 3D-Bühnen, programmiere Shows in der Timecode-Timeline oder steuere live auf zwei Geräten.',
  enterStudioCta: '3D-Studio öffnen',
  quickSettings: 'App-Einstellungen',
  quickGuide: 'Benutzerhandbuch',
  card1Title: '1. 3D-Bühnen-Baukasten',
  card1Desc: 'Platziere F34-Traversen, LED-Wände, Moving Heads, KVANT-Laser, DJ-Booths & Pyro.',
  card1Action: 'Baukasten öffnen',
  card2Title: '2. 1-Klick Festival-Bühnen',
  card2Desc: 'Starte sofort mit Lost Lands Schädel-Tempel, Mainstage Festival, Warehouse Rave oder Club Arena.',
  card2Action: 'Bühnen durchsuchen',
  card3Title: '3. Live-Konsole & Auto-DJ',
  card3Desc: 'Steuere DMX-Fader, XY-Aim, Heavy Drops oder Mikrofon-Beat-Sync live mit djay Pro.',
  card3Action: 'Live-Konsole starten',
  card4Title: '4. Anleitung & Dual-Screen',
  card4Desc: 'Erfahre alles zu Kalibrierung, Mikrofon-Sync, Handy-Kopplung und Live-Makros.',
  card4Action: 'Anleitung lesen',

  settingsTitle: 'App-Einstellungen',
  tabGeneral: 'Sprache',
  tabAudio: 'Audio & Startsound',
  tabGuide: 'Anleitung',
  languageLabel: 'Oberflächensprache',
  languageHint: 'Aktualisiert Dashboard-Karten, Navigation, Live-Konsole und Handbuch sofort.',
  startupSoundLabel: 'Start-Sound & Stimme („Welcome to CDBPRO“)',
  startupSoundDesc: 'Spielt beim App-Start einen modernen Synth-Chime mit sanfter Sprachbegrüßung.',
  testWelcomeBtn: 'Begrüßung testen',
  ambientSettingLabel: 'Lo-Fi Ambient-Musik im Baukasten',
  ambientSettingDesc: 'Spielt eine ruhige elektronische Synth-Fläche während des Bühnenbaus.',
  ambientVolumeLabel: 'Lautstärke Ambient-Musik',
  ambientLiveNote: 'Blendet automatisch aus, sobald die Live-Konsole oder Auto-DJ Mic Sync aktiv wird.',
  autoDjSettingLabel: 'Auto-Drop-Makros bei Bass-Spitzen',
  autoDjSettingDesc: 'Löst Heavy Drop, Strobe & Flammenwerfer automatisch nach einem Buildup aus.',
  defaultStartupHint: 'Einstellungen werden lokal im Browser gespeichert.',

  guideTitle: 'CDBPRO Kurzanleitung',
  guideIntro: 'Alles für den schnellen Start mit 3D-Bühnenbau und Live-Sync neben djay Pro.',
  guideStep1Title: '1. Bühne bauen oder Festival-Preset laden',
  guideStep1Body: 'Nutze 1. BAUKASTEN für Traversen, LEDs, Schädel, Vasen und Laser – oder wähle unter Sets sofort Lost Lands, Mainstage Festival oder Warehouse Rave.',
  guideStep2Title: '2. Scheinwerfer & LED-Medien kalibrieren',
  guideStep2Body: 'Unter 2. FX & RIG-SETUP kannst du Strahlsymmetrie, DMX-Adressen, Publikums-Schutzzonen oder eigene MP4-Videos für LED-Wände einstellen.',
  guideStep3Title: '3. Live-Show & Auto-DJ Mikrofon-Sync',
  guideStep3Body: 'Aktiviere in 3. LIVE-KONSOLE AUTO-DJ / MIC SYNC, damit Moving Heads, LEDs & Laser exakt zum Bass reagieren und Heavy Drops zünden.',
  guideStep4Title: '4. Mobile 3D-Vorschau & Dual-Screen',
  guideStep4Body: 'Auf dem Smartphone zeigt die klappbare 3D-Vorschau oben das Bühnenbild. Mit Dual-Link steuerst du einen zweiten Bildschirm kabellos.',
  guideOpenSetsBtn: 'Festival-Sets öffnen',
  guideGoLiveBtn: 'Zur Live-Konsole',

  stageSetsBtn: 'Bühnen',
  yawBtn: 'Drehen',
  pitchFlipBtn: 'Kippen',
  undoBtn: 'Rückgängig',
  redoBtn: 'Wiederholen',
  eraseBtn: 'Löschen',
  selectBtn: 'Auswahl',
  clearBtn: 'Leeren',
  workLightBtn: 'Arbeitslicht',
  snapOn: 'Raster: EIN',
  snapOff: 'Raster: AUS',
  catalogBtn: 'Katalog',
  tapToPlace: 'Tippen zum Platzieren',
  catAll: 'Alle',
  catStageLed: 'Bühne & LED',
  catRigging: 'Rigging',
  catProAudio: 'Pro Audio',
  catProLasers: 'Pro Laser',
  catLightingFx: 'Licht & FX',
  catControlHubs: 'Steuerpulte',
  catCrowdBarriers: 'Publikum & Gitter',

  camFront: 'Front',
  camTop: 'Oben',
  camStageView: 'Bühnenblick',
  camFrontRail: 'Erste Reihe',
  camAngle: 'Winkel',
  camPathSetup: 'Kamera-Pfad',
  camCinemaOrbit: 'Kino-Orbit',

  stageSetsTitle: 'Bühnen-Sets — Pro-Konzert-Vorlagen',
  stageSetsSubtitle: 'Mit 1 Klick live gehen oder im Baukasten anpassen. Jedes Objekt bleibt editierbar.',
  featuredDjSection: '1-Klick DJ-Bühnen-Presets (Go Live)',
  featuredDjHint: 'Schädel · Vasen · Traversen · LED-Wände · Laser · Pyro',
  proArenaSection: 'Pro-Arena & Monument-Vorlagen',
  builderBtn: 'Baukasten',
  goLiveBtn: 'Go Live',
  importCustomSet: 'Eigenes Set (.json)',

  exitLiveMode: 'Live beenden',
  autoDjMicSync: 'AUTO-DJ / MIKRO-SYNC',
  autoDjShort: 'AUTO-DJ / MIC',
  autoDropBtn: 'Auto-Drop',
  sensLabel: 'EMPFIN',
  setsBtn: 'Sets',
  syncBtn: 'Sync',
  previewTitle: '3D-Bühnenvorschau',
  previewHide: 'Ausblenden',
  previewShow: 'Zeigen',
  laserPatternsTitle: 'Lasermuster',
  fixturesChannelsTitle: 'Geräte & Kanäle',
  laserColorTitle: 'Laserfarbe',
  lightsColorTitle: 'Licht- / Strahlfarbe',
  ledColorTitle: 'LED-Wand Farbe / Thema',
  showMacrosTitle: 'Show-Makros',
  instantFxTitle: 'Sofort-FX-Bank',
  xyAimTitle: 'XY-Ausrichtung',
  homeAimBtn: 'MITTE',
  dmxFadersTitle: 'DMX-Fader (6CH)',
  buildUpBtn: 'BUILD-UP',
  heavyDropBtn: 'HEAVY DROP',
  fakeOutBtn: 'FAKE-OUT',
  tiltBeatBtn: 'TILT-BEAT',
  uploadMp4Btn: 'MP4 laden',
  bassShakeBtn: 'Bass-Beben',
  faderMaster: 'MASTER',
  faderTilt: 'NEIGUNG',
  faderSpread: 'STREUUNG',
  faderRotate: 'ROTATION',
  faderSpeed: 'TEMPO',
  faderHaze: 'NEBEL',

  fxTabLasers: 'Laser',
  fxTabLights: 'Moving Heads / Wash',
  fxTabLed: 'LED-Wände',
  fxResetAim: 'Nullpunkt',
  tapFixtureHint: 'Tippe auf ein Gerät auf der Bühne zum Konfigurieren',
  editingBlockBadge: 'Ausgewähltes Gerät',
  editingAllModelBtn: 'Alle dieses Typs',
  camDjPov: 'DJ-Perspektive',
  camFrontRailShort: 'Erste Reihe',
  camCrowdWide: 'Publikum Weit',
  camAerialDrone: 'Drohnenflug',
  camAutoOrbit: 'Auto-Kino-Orbit',
  collapseDrawer: 'Einklappen',
  expandDrawer: 'Steuerung öffnen',
  rigAlignmentTitle: 'Strahlsymmetrie & Fokus',
  alignParallel: 'Parallel',
  alignFanOut: 'Auffächern',
  alignCrossAim: 'Kreuz / X-Fokus',
  alignCenterFocus: 'Zentralfokus',
  mirrorPanTilt: 'Pan/Tilt Spiegeln',
  laserSafetyHorizon: 'Publikums-Schutzzone',
  safetyHeightLabel: 'Schutzhöhe',
  dmxPatchLabel: 'DMX-Patch',
  autoPatchBtn: 'Auto-Patch',
  invertPan: 'Pan umkehren',
  invertTilt: 'Tilt umkehren',
  panLabel: 'Pan',
  tiltLabel: 'Tilt',
  beamAngleLabel: 'Abstrahlwinkel',
  ivlCurtainLabel: 'IVL-Vorhang',
  ledBrightnessLabel: 'LED-Helligkeit',
  quickGroupAssignTitle: 'Schnell-Gruppenzuweisung',
  groupLabelPrefix: 'Gruppe',
  fixturesCountUnit: 'Ger.',
  djNameLabel: 'DJ-Name',
  screenModeUnified: 'Großwand Gesamt',
  screenModePerPanel: 'Pro Panel wiederholen',
  videoOnLabel: 'Video EIN',
  patternOnLabel: 'Muster EIN',
  playLabel: 'Start',
  pauseLabel: 'Pause',

  scenicSkullLabel: 'Dino-Schädel',
  scenicRexSkullLabel: 'T-Rex-Schädel',
  scenicHornArchLabel: 'Horner-Bogen',
  scenicKaijuLabel: 'Kaiju-Bestie',
  laserHalo360Label: 'Halo 360°',
  scenicVaseLabel: 'Tempel-Vase',
  scenicPortalLabel: 'Cyber-Portal',
  scenicTitanLabel: 'Mecha-Titan',
  scenicTeslaLabel: 'Tesla-Totem',
  fxKineticTriLabel: 'Kinetik-Tri',
  fxGyroRingLabel: 'Gyro-Ring',
  fxPyroWheelLabel: 'Pyro-Rad',
  fxCryoLedLabel: 'Cryo-LED',
  catSubScenic: 'Festival-Deko',
  cyberApexName: 'Cyber Apex: Kinetische Zukunft',
  cyberApexSub: 'Dimensions-Cyber-Portal, Mecha-Titanen, Tesla-Plasma-Obelisken, Ring- & Hex-Traversen, Kinetik-Dreiecke, Gyro-Mover & Pyro-Räder',
  cyberApexHighlights: 'Cyber-Portal · Mecha-Titanen · Ring- & Hex-Truss · Kinetik-Dreiecke · Pyro-Räder',
  lostLands2025Name: 'Lost Lands 2025: Prähistorischer Apex',
  lostLands2025Sub: 'Schwebender T-Rex-Schädel & geschwungene Knochenhorn-Flügel über Panorama-LED-Mond, blauen Diagonal-Lasern & Himmels-Pyrobogen',
  lostLands2025Highlights: 'Schwebender T-Rex-Schädel · Knochenhorn-Flügel · Kaiju-Monster · Himmels-Pyro',
  circularHaloArenaName: '360° Laser-Halo-Arena',
  circularHaloArenaSub: 'Schwebender leuchtender 360°-Laser-Kronleuchter mit kreuzenden Dual-Color-Strahlen über zentraler DJ-Insel',
  circularHaloArenaHighlights: '360°-LED-Halo-Ring · 16 Perimeter-Laser · Zentrale 360°-DJ-Insel',
  lostLandsCraterName: 'Lost Lands: Prähistorischer Schädel-Tempel',
  lostLandsCraterSub: 'Monumentale gehörnte Dino-Schädel, leuchtende Tempel-Vasen, Obsidian-Podeste & Heavy-Bass-Pyro',
  lostLandsCraterHighlights: '4 Dino-Schädel · 8 Tempel-Vasen · Atom 58 & Spectrum 40 Laser · Heavy Pyro',
  lostLandsCanyonName: 'Lost Lands: Dinotopia Vasen-Arena',
  lostLandsCanyonSub: 'Amphitheater flankiert von 10 leuchtenden Flammen-Vasen, Schädel-Wächtern, BeamBar-Fächern & Funken',
  lostLandsCanyonHighlights: '3 Schädel-Wächter · 10 Tempel-Vasen · BeamBar 10R & Atom 42 · Canyon-LEDs',

  dualTitle: 'Dual-Screen Fernsteuerung',
  dualDesc: 'Verbinde zwei Geräte per WebRTC: rahmenlose 3D-Bühne auf dem Display-Gerät und komplette Live-Fader auf dem Controller.',
  dualStartDisplay: 'Bühnen-Display starten',
  dualConnect: 'Verbinden',
  pmTitle: 'Projekt-Manager',
  pmSaveTab: 'Speichern & Export (.json)',
  pmLoadTab: 'Laden & Importieren',
};

const AR: TranslationStrings = {
  close: 'إغلاق',
  save: 'حفظ',
  load: 'تحميل',
  cancel: 'إلغاء',
  reset: 'إعادة ضبط',
  on: 'مفعّل',
  off: 'متوقف',
  open: 'فتح',
  items: 'عنصر',

  introTagline: 'استوديو تصميم المسارح والليزر والألعاب النارية الاحترافي CDBPRO',
  introLoading: 'جاري تجهيز المسرح ثلاثي الأبعاد',
  skipIntro: 'تخطي المقدمة ←',
  welcomePhrase: 'مرحباً بك في CDBPRO',
  welcomeChimeReady: 'تم تشغيل موسيقى الترحيب بنجاح',

  navBuilder: '1. البناء',
  navFxSetup: '2. إعداد الليزر',
  navLiveConsole: '3. الكونسول المباشر',
  powerOn: 'تشغيل العرض',
  blackout: 'إطفاء كامل',
  ambientMusic: 'موسيقى هادئة',
  ambientMusicTitle: 'تشغيل أو إيقاف موسيقى التصميم الهادئة',
  ambientVolume: 'مستوى الصوت',
  uploadMp3: 'رفع موسيقى MP3',
  saveProject: 'حفظ',
  loadProject: 'تحميل',
  dualLink: 'ربط شاشتين',
  sourceZip: 'ملف المصدر',
  homeBtn: 'الرئيسية',
  settingsBtn: 'الإعدادات',
  guideBtn: 'الدليل',

  homeTitle: 'مركز CDBPRO الاحترافي · Concert Design Builder Pro',
  homeSubtitle: 'صمّم مسارح حفلات واقعية، برمج عرضك بالكامل في تايم لاين Timecode، عاير الليزر والمرايا، وقدّم عرضاً حياً على شاشتين.',
  enterStudioCta: 'دخول مصمّم المسرح',
  quickSettings: 'الإعدادات',
  quickGuide: 'دليل الاستخدام',
  card1Title: '1. مصمّم المسرح 3D',
  card1Desc: 'ركّب هياكل Truss وشاشات LED وليزرات ومرايا وأجهزة DJ حقيقية وألعاب نارية بسهولة.',
  card1Action: 'افتح البناء',
  card2Title: '2. مسارح مهرجانات جاهزة',
  card2Desc: 'ابدأ فوراً بمسارح احترافية جاهزة مع ديكورات كاملة وليزرات ومؤثرات نارية قابلة للتعديل.',
  card2Action: 'تصفح المسارح',
  card3Title: '3. الكونسول المباشر وAuto-DJ',
  card3Desc: 'تحكّم في الـ Faders وتوجيه الأشعة والدروب وأساور الجمهور أو زامن الإيقاع عبر الميكروفون.',
  card3Action: 'شغّل الكونسول',
  card4Title: '4. دليل الاستخدام والربط',
  card4Desc: 'تعرّف على المعايرة والربط اللاسلكي بين شاشتين والاختصارات السريعة للعروض الحية.',
  card4Action: 'اقرأ الدليل',

  settingsTitle: 'إعدادات التطبيق',
  tabGeneral: 'اللغة والمظهر',
  tabAudio: 'الصوت والترحيب',
  tabGuide: 'الدليل',
  languageLabel: 'لغة الواجهة',
  languageHint: 'تتغيّر فوراً في الرئيسية والقوائم والكونسول المباشر والدليل.',
  startupSoundLabel: 'موسيقى وصوت الترحيب عند البدء',
  startupSoundDesc: 'تشغيل موسيقى سينمائية احترافية وترحيب صوتي عند دخول الاستوديو.',
  testWelcomeBtn: 'تجربة المقدمة',
  ambientSettingLabel: 'موسيقى هادئة أثناء التصميم',
  ambientSettingDesc: 'تشغيل خلفية موسيقية ناعمة أثناء بناء المسرح في وضع البناء.',
  ambientVolumeLabel: 'مستوى موسيقى التصميم',
  ambientLiveNote: 'تتوقف تلقائياً عند تشغيل الكونسول المباشر أو مزامنة الميكروفون.',
  autoDjSettingLabel: 'مؤثرات الدروب التلقائية مع الـ Bass',
  autoDjSettingDesc: 'إطلاق الـ Drop والـ Strobe واللهب تلقائياً عند ارتفاع الإيقاع.',
  defaultStartupHint: 'تُحفظ الإعدادات تلقائياً على جهازك.',

  guideTitle: 'الدليل السريع لـ CDBPRO',
  guideIntro: 'كل ما تحتاجه لتصميم مسرح احترافي وتقديم عرض حي متكامل على الحاسوب أو الآيباد أو الهاتف.',
  guideStep1Title: '1. ابنِ مسرحك أو اختر قالب جاهز',
  guideStep1Body: 'استخدم وضع البناء لتركيب هياكل Truss وشاشات LED وليزرات ومرايا عاكسة ومنصات، واختر الأرضية والمحيط الخارجي والغروب.',
  guideStep2Title: '2. عاير الليزر وشاشات الفيديو',
  guideStep2Body: 'انتقل لإعداد الليزر لضبط التناظر، إيقاف الليزر على الأجسام الصلبة، أفق الأمان للجمهور، أو رفع فيديوهات MP4 للشاشات.',
  guideStep3Title: '3. قدّم العرض المباشر',
  guideStep3Body: 'في الكونسول المباشر، فعّل Auto-DJ أو اضغط Tap BPM وأطلق الألعاب النارية وشلال الشرارات وأساور الجمهور المضيئة.',
  guideStep4Title: '4. مشاركة المسرح والربط بشاشتين',
  guideStep4Body: 'انسخ رابط مشاركة المسرح بضغطة واحدة أو استعمل Dual Link لعرض 3D كامل على شاشة والتحكم من جهازك الثاني.',
  guideOpenSetsBtn: 'افتح المسارح الجاهزة',
  guideGoLiveBtn: 'انتقل للكونسول المباشر',

  stageSetsBtn: 'مسارح جاهزة',
  yawBtn: 'دوران',
  pitchFlipBtn: 'ميلان',
  undoBtn: 'تراجع',
  redoBtn: 'إعادة',
  eraseBtn: 'حذف',
  selectBtn: 'تحديد',
  clearBtn: 'مسح الكل',
  workLightBtn: 'إضاءة العمل',
  snapOn: 'التقاط: ON',
  snapOff: 'التقاط: OFF',
  catalogBtn: 'المكتبة',
  tapToPlace: 'اضغط للوضع',
  catAll: 'الكل',
  catStageLed: 'المسرح وLED',
  catRigging: 'الهياكل',
  catProAudio: 'الصوتيات',
  catProLasers: 'الليزر',
  catLightingFx: 'الإضاءة والـ FX',
  catControlHubs: 'أنظمة التحكم',
  catCrowdBarriers: 'الجمهور',

  camFront: 'أمامي',
  camTop: 'علوي',
  camStageView: 'من المسرح',
  camFrontRail: 'الصف الأول',
  camAngle: 'زاوية واسعة',
  camPathSetup: 'مسار الكاميرا',
  camCinemaOrbit: 'دوران سينمائي',

  stageSetsTitle: 'قوالب مسارح الحفلات الجاهزة',
  stageSetsSubtitle: 'شغّل العرض مباشرة بلمسة واحدة أو عدّل أي عنصر داخل وضع البناء.',
  featuredDjSection: 'مسارح DJ جاهزة (تشغيل فوري)',
  featuredDjHint: 'هياكل · شاشات LED · ليزرات · ألعاب نارية · ديكور',
  proArenaSection: 'قوالب المهرجانات الكبرى',
  builderBtn: 'تعديل',
  goLiveBtn: 'تشغيل حي',
  importCustomSet: 'استيراد مشروع (.json)',

  exitLiveMode: 'خروج من العرض',
  autoDjMicSync: 'مزامنة الميكروفون / AUTO-DJ',
  autoDjShort: 'AUTO-DJ',
  autoDropBtn: 'دروب تلقائي',
  sensLabel: 'حساسية',
  setsBtn: 'قوالب',
  syncBtn: 'ربط',
  previewTitle: 'معاينة 3D',
  previewHide: 'إخفاء',
  previewShow: 'عرض',
  laserPatternsTitle: 'أنماط الليزر',
  fixturesChannelsTitle: 'المجموعات والقنوات',
  laserColorTitle: 'لون الليزر',
  lightsColorTitle: 'لون الأضواء والأشعة',
  ledColorTitle: 'لون وثيم شاشة LED',
  showMacrosTitle: 'ماكرو العرض',
  instantFxTitle: 'مؤثرات فورية',
  xyAimTitle: 'توجيه XY',
  homeAimBtn: 'وسط',
  dmxFadersTitle: 'متحكمات DMX (6CH)',
  buildUpBtn: 'تصاعد',
  heavyDropBtn: 'دروب قوي',
  fakeOutBtn: 'توقف مفاجئ',
  tiltBeatBtn: 'نبض الميلان',
  uploadMp4Btn: 'رفع فيديو MP4',
  bassShakeBtn: 'اهتزاز Bass',
  faderMaster: 'الرئيسي',
  faderTilt: 'الميلان',
  faderSpread: 'الانتشار',
  faderRotate: 'الدوران',
  faderSpeed: 'السرعة',
  faderHaze: 'الضباب',

  fxTabLasers: 'الليزر',
  fxTabLights: 'الموفينغ هاد',
  fxTabLed: 'شاشات LED',
  fxResetAim: 'إعادة التوجيه',
  tapFixtureHint: 'اضغط على أي جهاز فوق المسرح لضبطه',
  editingBlockBadge: 'الجهاز المحدد',
  editingAllModelBtn: 'كل نفس الموديل',
  camDjPov: 'زاوية الـ DJ',
  camFrontRailShort: 'الصف الأول',
  camCrowdWide: 'الجمهور واسع',
  camAerialDrone: 'درون جوي',
  camAutoOrbit: 'دوران تلقائي',
  collapseDrawer: 'طي',
  expandDrawer: 'توسيع',
  rigAlignmentTitle: 'تناظر وتركيز الأشعة',
  alignParallel: 'متوازي',
  alignFanOut: 'مروحة للخارج',
  alignCrossAim: 'متقاطع X',
  alignCenterFocus: 'تركيز الوسط',
  mirrorPanTilt: 'تناظر Pan/Tilt',
  laserSafetyHorizon: 'أفق أمان الجمهور',
  safetyHeightLabel: 'ارتفاع الأمان',
  dmxPatchLabel: 'عنوان DMX',
  autoPatchBtn: 'توزيع تلقائي',
  invertPan: 'عكس Pan',
  invertTilt: 'عكس Tilt',
  panLabel: 'أفقي Pan',
  tiltLabel: 'عمودي Tilt',
  beamAngleLabel: 'عرض الشعاع',
  ivlCurtainLabel: 'ستارة IVL',
  ledBrightnessLabel: 'سطوع LED',
  quickGroupAssignTitle: 'تعيين مجموعة سريع',
  groupLabelPrefix: 'مجموعة',
  fixturesCountUnit: 'جهاز',
  djNameLabel: 'اسم الـ DJ',
  screenModeUnified: 'شاشة واحدة موحّدة',
  screenModePerPanel: 'تكرار على كل لوح',
  videoOnLabel: 'فيديو مفعّل',
  patternOnLabel: 'نمط مفعّل',
  playLabel: 'تشغيل',
  pauseLabel: 'إيقاف مؤقت',

  scenicSkullLabel: 'جمجمة دينو',
  scenicRexSkullLabel: 'جمجمة T-Rex',
  scenicHornArchLabel: 'قوس قرون',
  scenicKaijuLabel: 'تمثال كايجو',
  laserHalo360Label: 'هالة 360',
  scenicVaseLabel: 'مزهرية معبد',
  scenicPortalLabel: 'بوابة سايبر',
  scenicTitanLabel: 'عملاق ميكا',
  scenicTeslaLabel: 'عمود بلازما',
  fxKineticTriLabel: 'مثلث حركي',
  fxGyroRingLabel: 'حلقة جيرو',
  fxPyroWheelLabel: 'عجلة نارية',
  fxCryoLedLabel: 'دخان LED',
  catSubScenic: 'ديكورات مهرجانات',
  cyberApexName: 'Cyber Apex: المستقبل الحركي',
  cyberApexSub: 'بوابة سايبر عملاقة وحلقات Truss ومثلثات LED حركية وعجلات نارية',
  cyberApexHighlights: 'بوابة سايبر · حلقات Truss · مثلثات حركية · عجلات نارية',
  lostLands2025Name: 'Lost Lands 2025: القمة',
  lostLands2025Sub: 'ديكور ضخم مع شاشة قمر LED وليزرات زرقاء متقاطعة وقوس ألعاب نارية',
  lostLands2025Highlights: 'قوس عملاق · شاشة LED دائرية · ليزرات قوية · ألعاب نارية',
  circularHaloArenaName: 'حلبة الليزر الدائرية 360°',
  circularHaloArenaSub: 'ثريا ليزر دائرية معلّقة تطلق أشعة ثنائية اللون حول منصة DJ مركزية',
  circularHaloArenaHighlights: 'ثريا LED 360° · 16 وحدة ليزر · منصة DJ مركزية',
  lostLandsCraterName: 'Lost Lands: معبد الفوهة',
  lostLandsCraterSub: 'منصات متدرجة ومزهريات مضاءة ونظام ليزر وألعاب نارية كثيف',
  lostLandsCraterHighlights: '4 تماثيل · 8 مزهريات · Atom 58 & Spectrum 40 · بايرو قوي',
  lostLandsCanyonName: 'Lost Lands: وادي المزهريات',
  lostLandsCanyonSub: 'مدرج واسع محاط بعشر مزهريات لهب ومراوح ليزر وشرارات',
  lostLandsCanyonHighlights: '10 مزهريات معبد · BeamBar 10R & Atom 42 · شاشات LED',

  dualTitle: 'ربط شاشتين عن بُعد',
  dualDesc: 'اربط جهازين مباشرة عبر WebRTC: شاشة تعرض المسرح ثلاثي الأبعاد بدون أزرار، وجهازك الثاني كونسول تحكم كامل.',
  dualStartDisplay: 'بدء شاشة العرض',
  dualConnect: 'اتصال',
  pmTitle: 'إدارة المشاريع',
  pmSaveTab: 'حفظ وتصدير (.json)',
  pmLoadTab: 'تحميل واستيراد',
};

export const TRANSLATIONS: Record<AppLanguage, TranslationStrings> = {
  en: EN,
  fr: FR,
  de: DE,
  ar: AR,
};

export function normalizeLanguage(raw: string | null | undefined): AppLanguage {
  if (raw === 'fr' || raw === 'de' || raw === 'en' || raw === 'ar') return raw;
  return 'en';
}

export function loadStoredLanguage(): AppLanguage {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'en';
    return normalizeLanguage(window.localStorage.getItem(LANGUAGE_STORAGE_KEY));
  } catch {
    return 'en';
  }
}

export function saveStoredLanguage(lang: AppLanguage): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function getTranslations(lang: AppLanguage): TranslationStrings {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.en;
}
