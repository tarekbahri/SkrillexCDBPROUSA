import type { AppLanguage } from '../i18n/translations';

export interface AuthLandingCopy {
  navCapabilities: string;
  navWorkflow: string;
  navShowcase: string;
  navLogin: string;
  navSignup: string;
  kickerLeft: string;
  kickerRight: string;
  heroTitle: string;
  heroSubtitle: string;
  tabSignUp: string;
  tabLogIn: string;
  signUpHeading: string;
  signUpSubheading: string;
  logInHeading: string;
  logInSubheading: string;
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholderSignUp: string;
  passwordPlaceholderLogIn: string;
  showPasswordLabel: string;
  hidePasswordLabel: string;
  passwordHint: string;
  passwordReady: string;
  signUpCta: string;
  signUpBusy: string;
  logInCta: string;
  logInBusy: string;
  switchToLoginPrompt: string;
  switchToLoginAction: string;
  switchToSignUpPrompt: string;
  switchToSignUpAction: string;
  confirmEmailTitle: string;
  confirmEmailBody: string;
  confirmEmailAction: string;
  formFootnote: string;
  formFootnoteLocal: string;
  loadingSession: string;
  logoutLabel: string;
  logoutBusyLabel: string;
  signedInAs: string;
  stats: Array<{ value: string; label: string }>;
  scenes: Array<{
    index: string;
    label: string;
    title: string;
    caption: string;
  }>;
  capabilitiesTitle: string;
  capabilitiesSubtitle: string;
  capabilities: Array<{
    num: string;
    title: string;
    body: string;
    detail: string;
  }>;
  workflowTitle: string;
  workflowSteps: Array<{
    num: string;
    title: string;
    body: string;
  }>;
  footerThemeLabel: string;
  footerCta: string;
  footerRights: string;
}

export const AUTH_COPY: Record<AppLanguage, AuthLandingCopy> = {
  en: {
    navCapabilities: 'Capabilities',
    navWorkflow: 'Workflow',
    navShowcase: 'Stage Preview',
    navLogin: 'Log In',
    navSignup: 'Sign Up',
    kickerLeft: 'Concert Design Builder Pro',
    kickerRight: '3D Stage & Laser Studio',
    heroTitle: 'Build Arena Stages. Direct Every Laser & Cue.',
    heroSubtitle:
      'Design modular box trusses, photorealistic DJ & FOH hardware, curved LED video walls, KVANT laser rigs, and beat-synced timecode shows directly in 3D.',
    tabSignUp: 'Sign Up',
    tabLogIn: 'Log In',
    signUpHeading: 'Create your studio account',
    signUpSubheading: 'Open the 3D Stage Builder immediately after signing up.',
    logInHeading: 'Welcome back',
    logInSubheading: 'Log in to return straight to the 3D Stage Builder.',
    emailLabel: 'Email address',
    emailPlaceholder: 'designer@studio.com',
    passwordLabel: 'Password',
    passwordPlaceholderSignUp: 'Create a password (6+ chars)',
    passwordPlaceholderLogIn: 'Enter your password',
    showPasswordLabel: 'Show password',
    hidePasswordLabel: 'Hide password',
    passwordHint: 'At least 6 characters',
    passwordReady: 'Password length ready',
    signUpCta: 'Create Account & Start',
    signUpBusy: 'Creating account...',
    logInCta: 'Log In & Open Builder',
    logInBusy: 'Signing in...',
    switchToLoginPrompt: 'Already have an account?',
    switchToLoginAction: 'Log in',
    switchToSignUpPrompt: 'New to CDBPRO?',
    switchToSignUpAction: 'Create an account',
    confirmEmailTitle: 'Confirm your email address',
    confirmEmailBody:
      'We sent a confirmation link to your inbox. Open it to activate your account, or log in once confirmed.',
    confirmEmailAction: 'Go to Log In',
    formFootnote: 'Protected workspace · Powered by Supabase Auth',
    formFootnoteLocal: 'Protected workspace · Server-verified Studio Auth',
    loadingSession: 'Verifying studio session...',
    logoutLabel: 'Logout',
    logoutBusyLabel: 'Exiting...',
    signedInAs: 'Signed in as',
    stats: [
      { value: '14', label: 'Stage Presets' },
      { value: '24+', label: 'Laser Projectors' },
      { value: '10', label: 'Venue Floors' },
      { value: '4K', label: 'WebM & PNG Export' },
    ],
    scenes: [
      {
        index: '01',
        label: 'Mainstage',
        title: '01. Mainstage & Lasers',
        caption: 'Volumetric KVANT laser arrays, fireworks & synced crowd wristbands',
      },
      {
        index: '02',
        label: 'Rigging',
        title: '02. Truss & Rigging',
        caption: 'Modular F34/F33 box trusses, StageDex risers & auto L↔R mirror build',
      },
      {
        index: '03',
        label: 'Console',
        title: '03. Live DMX Console',
        caption: '6-channel faders, grandMA3 & FOH rigs, XY aim & wireless dual-screen',
      },
      {
        index: '04',
        label: 'Pyro FX',
        title: '04. Pyro & Cryo Finale',
        caption: 'Multi-axis flame cannons, CO2 cryo jets, spark wheels & drop macros',
      },
    ],
    capabilitiesTitle: 'Built for Live Production & Previsualization',
    capabilitiesSubtitle:
      'Every stage structure, fixture, video loop, and timecode cue lives inside one interactive browser studio.',
    capabilities: [
      {
        num: '01.',
        title: 'Touring DJ Booths & FOH Hardware',
        body: 'Place accurate CDJ-3000 players, DJM-A9 mixers, line-array PA hangs, subwoofers, and grandMA3 or Resolume desks.',
        detail: '7 builder layers · Smart snap · 3D gizmo · Custom GLB import',
      },
      {
        num: '02.',
        title: 'Curved LED Video Walls & Custom Loops',
        body: 'Map unified MP4 video loops, images, and artist logos seamlessly across curved wings, cubes, hexagons, and DJ fronts.',
        detail: 'Unified wall UV mapping · Live VJ stream sync',
      },
      {
        num: '03.',
        title: 'Multi-Track Timecode Show Editor',
        body: 'Program fixture colors, laser motifs, pyro bursts, and cinema camera moves against real audio waveforms and BPM grids.',
        detail: 'Drag, split & zoom clips · Export Stage Plot PDF & 4K capture',
      },
    ],
    workflowTitle: 'From Account to Full Stage in Three Steps',
    workflowSteps: [
      {
        num: '01',
        title: 'Create Account',
        body: 'Sign up with email and password and enter the protected 3D workspace immediately.',
      },
      {
        num: '02',
        title: 'Build & Calibrate',
        body: 'Start from a blank arena or 14 ready presets, then align mirrors, occlusion, and DMX patches.',
      },
      {
        num: '03',
        title: 'Run Live or Record',
        body: 'Sequence tracks on the timecode timeline, link a second display, or record 4K show captures.',
      },
    ],
    footerThemeLabel: 'Theme',
    footerCta: 'Create Account',
    footerRights: 'CDBPRO — Concert Design Builder Pro',
  },
  ar: {
    navCapabilities: 'الإمكانيات',
    navWorkflow: 'آلية العمل',
    navShowcase: 'معاينة المسرح',
    navLogin: 'تسجيل الدخول',
    navSignup: 'إنشاء حساب',
    kickerLeft: 'Concert Design Builder Pro',
    kickerRight: 'استوديو تصميم المسارح والليزر 3D',
    heroTitle: 'صمّم مسارح الحفلات. أخرج كل شعاع ليزر وإيقاع.',
    heroSubtitle:
      'ابنِ هياكل التراس الاحترافية، وأجهزة الـ DJ والـ FOH الواقعية، وشاشات LED المنحنية، وأنظمة ليزر KVANT، وعروض Timecode متزامنة مع الموسيقى مباشرة بصيغة ثلاثية الأبعاد.',
    tabSignUp: 'إنشاء حساب',
    tabLogIn: 'تسجيل الدخول',
    signUpHeading: 'أنشئ حساب الاستوديو الخاص بك',
    signUpSubheading: 'ابدأ التصميم في أداة البناء ثلاثية الأبعاد فور إنشاء الحساب.',
    logInHeading: 'مرحباً بعودتك',
    logInSubheading: 'سجّل الدخول للانتقال مباشرة إلى أداة تصميم المسارح.',
    emailLabel: 'البريد الإلكتروني',
    emailPlaceholder: 'name@studio.com',
    passwordLabel: 'كلمة المرور',
    passwordPlaceholderSignUp: 'أنشئ كلمة مرور (6 أحرف على الأقل)',
    passwordPlaceholderLogIn: 'أدخل كلمة المرور',
    showPasswordLabel: 'إظهار كلمة المرور',
    hidePasswordLabel: 'إخفاء كلمة المرور',
    passwordHint: '6 أحرف على الأقل',
    passwordReady: 'طول كلمة المرور مناسب',
    signUpCta: 'إنشاء حساب وبدء التصميم',
    signUpBusy: 'جارٍ إنشاء الحساب...',
    logInCta: 'تسجيل الدخول إلى الاستوديو',
    logInBusy: 'جارٍ تسجيل الدخول...',
    switchToLoginPrompt: 'لديك حساب بالفعل؟',
    switchToLoginAction: 'تسجيل الدخول',
    switchToSignUpPrompt: 'مستخدم جديد في CDBPRO؟',
    switchToSignUpAction: 'إنشاء حساب جديد',
    confirmEmailTitle: 'يرجى تأكيد بريدك الإلكتروني',
    confirmEmailBody:
      'أرسلنا رابط التفعيل إلى بريدك الإلكتروني. افتح الرابط لتفعيل حسابك، ثم سجّل الدخول للبدء فوراً.',
    confirmEmailAction: 'الانتقال لتسجيل الدخول',
    formFootnote: 'مساحة عمل محمية · مربوطة بـ Supabase Auth',
    formFootnoteLocal: 'مساحة عمل محمية · مصادقة آمنة على الخادم',
    loadingSession: 'جارٍ التحقق من الجلسة...',
    logoutLabel: 'خروج',
    logoutBusyLabel: 'جارٍ الخروج...',
    signedInAs: 'مسجّل الدخول بـ',
    stats: [
      { value: '14', label: 'مسرحاً جاهزاً' },
      { value: '24+', label: 'جهاز ليزر' },
      { value: '10', label: 'أرضيات واقعية' },
      { value: '4K', label: 'تصدير فيديو وصور' },
    ],
    scenes: [
      {
        index: '01',
        label: 'الرئيسي',
        title: '01. المسرح الرئيسي والليزر',
        caption: 'مصفوفات ليزر KVANT حجمية، ألعاب نارية وأساور جماهيرية متزامنة',
      },
      {
        index: '02',
        label: 'الهياكل',
        title: '02. هياكل التراس والتعليق',
        caption: 'جسور F34/F33 ومنصات StageDex مع بناء متناظر تلقائي يمين ويسار',
      },
      {
        index: '03',
        label: 'الكونسول',
        title: '03. لوحة تحكم DMX حية',
        caption: '6 قنوات تحكم، أجهزة grandMA3 وتوجيه XY وربط لاسلكي لشاشتين',
      },
      {
        index: '04',
        label: 'المؤثرات',
        title: '04. النار والـ Cryo والختام',
        caption: 'مدافع اللهب وأعمدة CO2 Cryo وعجلات الشرار وأزرار Drop الفورية',
      },
    ],
    capabilitiesTitle: 'مصمّم للإنتاج الحي والمعاينة الهندسية',
    capabilitiesSubtitle:
      'كل هيكل مسرحي وجهاز إضاءة وفيديو شاشة ومقطع تايم كود يعمل داخل استوديو تفاعلي واحد.',
    capabilities: [
      {
        num: '01.',
        title: 'أجهزة DJ وكونسولات FOH واقعية',
        body: 'ضع مشغلات CDJ-3000 وميكسر DJM-A9 وسماعات Line Array والسبوفر وكونسولات grandMA3 وResolume بتفاصيل دقيقة.',
        detail: '7 طبقات تحكم · التقاط ذكي · محاور 3D · استيراد ملفات GLB',
      },
      {
        num: '02.',
        title: 'شاشات LED منحنية وفيديوهات مخصصة',
        body: 'وزّع فيديوهات MP4 والصور وشعار الفنان بسلاسة على الأجنحة المنحنية والمكعبات والأشكال السداسية.',
        detail: 'توزيع UV موحّد للشاشة · بث VJ مباشر',
      },
      {
        num: '03.',
        title: 'محرر Timecode متعدد المسارات',
        body: 'برمج الألوان وأشكال الليزر والنار وحركة الكاميرا السينمائية بدقة على موجات الصوت وشبكة الإيقاع BPM.',
        detail: 'قص وتحريك وتمديد المقاطع · تقارير Stage Plot PDF وتصوير 4K',
      },
    ],
    workflowTitle: 'من إنشاء الحساب إلى عرض متكامل في ثلاث خطوات',
    workflowSteps: [
      {
        num: '01',
        title: 'أنشئ حسابك',
        body: 'سجّل بالبريد الإلكتروني وكلمة المرور للدخول الفوري إلى بيئة العمل المحمية.',
      },
      {
        num: '02',
        title: 'ابنِ وعاير المسرح',
        body: 'ابدأ من مساحة فارغة أو من 14 مسرحاً جاهزاً واضبط المرايا وقنوات DMX.',
      },
      {
        num: '03',
        title: 'شغّل العرض أو سجّله',
        body: 'نسّق العرض على التايم كود، اربط شاشة عرض ثانية، أو التقط فيديو 4K.',
      },
    ],
    footerThemeLabel: 'المظهر',
    footerCta: 'إنشاء حساب',
    footerRights: 'CDBPRO — Concert Design Builder Pro',
  },
  fr: {
    navCapabilities: 'Fonctionnalités',
    navWorkflow: 'Parcours',
    navShowcase: 'Aperçu',
    navLogin: 'Connexion',
    navSignup: 'Inscription',
    kickerLeft: 'Concert Design Builder Pro',
    kickerRight: 'Studio Scène 3D & Laser',
    heroTitle: 'Créez vos Scènes. Dirigez chaque Laser & Cue.',
    heroSubtitle:
      'Assemblez ponts modulaires, régies DJ & FOH réalistes, murs LED courbes, lasers KVANT et shows timecode synchronisés au rythme directement en 3D.',
    tabSignUp: 'Inscription',
    tabLogIn: 'Connexion',
    signUpHeading: 'Créez votre compte studio',
    signUpSubheading: 'Accédez immédiatement à l’éditeur de scène 3D après inscription.',
    logInHeading: 'Bon retour',
    logInSubheading: 'Connectez-vous pour retrouver directement le Builder 3D.',
    emailLabel: 'Adresse e-mail',
    emailPlaceholder: 'designer@studio.com',
    passwordLabel: 'Mot de passe',
    passwordPlaceholderSignUp: 'Créez un mot de passe (6+ car.)',
    passwordPlaceholderLogIn: 'Saisissez votre mot de passe',
    showPasswordLabel: 'Afficher le mot de passe',
    hidePasswordLabel: 'Masquer le mot de passe',
    passwordHint: 'Au moins 6 caractères',
    passwordReady: 'Longueur valide',
    signUpCta: 'Créer un compte & Démarrer',
    signUpBusy: 'Création du compte...',
    logInCta: 'Se connecter au Builder',
    logInBusy: 'Connexion...',
    switchToLoginPrompt: 'Vous avez déjà un compte ?',
    switchToLoginAction: 'Connexion',
    switchToSignUpPrompt: 'Nouveau sur CDBPRO ?',
    switchToSignUpAction: 'Créer un compte',
    confirmEmailTitle: 'Confirmez votre adresse e-mail',
    confirmEmailBody:
      'Un lien de confirmation a été envoyé dans votre boîte de réception. Validez-le puis connectez-vous.',
    confirmEmailAction: 'Aller à la connexion',
    formFootnote: 'Espace protégé · Authentification Supabase',
    formFootnoteLocal: 'Espace protégé · Authentification serveur Studio',
    loadingSession: 'Vérification de la session...',
    logoutLabel: 'Déconnexion',
    logoutBusyLabel: 'Sortie...',
    signedInAs: 'Connecté en tant que',
    stats: [
      { value: '14', label: 'Scènes Prêtes' },
      { value: '24+', label: 'Lasers Pro' },
      { value: '10', label: 'Sols PBR' },
      { value: '4K', label: 'Export WebM/PNG' },
    ],
    scenes: [
      {
        index: '01',
        label: 'Mainstage',
        title: '01. Scène Principale & Lasers',
        caption: 'Réseaux laser KVANT volumétriques, artifices et bracelets LED synchronisés',
      },
      {
        index: '02',
        label: 'Rigging',
        title: '02. Ponts & Structure',
        caption: 'Ponts F34/F33, praticables StageDex et construction miroir G↔D',
      },
      {
        index: '03',
        label: 'Console',
        title: '03. Console DMX Live',
        caption: 'Faders 6 canaux, pupitres grandMA3, visée XY et double écran sans fil',
      },
      {
        index: '04',
        label: 'Pyro FX',
        title: '04. Final Pyro & Cryo',
        caption: 'Lance-flammes, jets CO2 cryo, roues d’étincelles et macros drop',
      },
    ],
    capabilitiesTitle: 'Pensé pour la Production Live & la Prévisualisation',
    capabilitiesSubtitle:
      'Chaque structure, projecteur, boucle vidéo et cue timecode réunis dans un seul studio 3D.',
    capabilities: [
      {
        num: '01.',
        title: 'Régies DJ & Pupitres FOH Réalistes',
        body: 'Intégrez CDJ-3000, mixeurs DJM-A9, enceintes Line Array, caissons et pupitres grandMA3 ou Resolume.',
        detail: '7 calques · Aimantage · Gizmo 3D · Import GLB',
      },
      {
        num: '02.',
        title: 'Murs LED Courbes & Boucles MP4',
        body: 'Projetez vos vidéos MP4, visuels et logos artiste sans couture sur ailes courbes, cubes et hexagones.',
        detail: 'Mapping UV unifié · Flux VJ en direct',
      },
      {
        num: '03.',
        title: 'Éditeur Timecode Multipiste',
        body: 'Programmez couleurs, motifs laser, pyro et caméras sur la forme d’onde audio réelle et la grille BPM.',
        detail: 'Découpe & glisser-déposer · PDF Stage Plot & capture 4K',
      },
    ],
    workflowTitle: 'Du Compte au Show Complet en Trois Étapes',
    workflowSteps: [
      {
        num: '01',
        title: 'Créer un compte',
        body: 'Inscrivez-vous par e-mail et ouvrez instantanément l’espace 3D protégé.',
      },
      {
        num: '02',
        title: 'Construire & Calibrer',
        body: 'Partez de zéro ou de 14 scènes prêtes, puis réglez miroirs, occlusion et patch DMX.',
      },
      {
        num: '03',
        title: 'Jouer ou Enregistrer',
        body: 'Séquencez sur la timeline, liez un second écran ou enregistrez vos shows en 4K.',
      },
    ],
    footerThemeLabel: 'Thème',
    footerCta: 'Créer un compte',
    footerRights: 'CDBPRO — Concert Design Builder Pro',
  },
  de: {
    navCapabilities: 'Funktionen',
    navWorkflow: 'Ablauf',
    navShowcase: 'Vorschau',
    navLogin: 'Anmelden',
    navSignup: 'Registrieren',
    kickerLeft: 'Concert Design Builder Pro',
    kickerRight: '3D-Bühnen- & Laser-Studio',
    heroTitle: 'Baue Arena-Bühnen. Steuere jeden Laser & Cue.',
    heroSubtitle:
      'Konstruiere modulare Traversen, fotorealistische DJ- & FOH-Hardware, gebogene LED-Wände, KVANT-Laser und taktgenaue Timecode-Shows direkt in 3D.',
    tabSignUp: 'Registrieren',
    tabLogIn: 'Anmelden',
    signUpHeading: 'Studio-Konto erstellen',
    signUpSubheading: 'Starte direkt nach der Registrierung im 3D Stage Builder.',
    logInHeading: 'Willkommen zurück',
    logInSubheading: 'Melde dich an, um direkt zum 3D Stage Builder zurückzukehren.',
    emailLabel: 'E-Mail-Adresse',
    emailPlaceholder: 'designer@studio.com',
    passwordLabel: 'Passwort',
    passwordPlaceholderSignUp: 'Passwort wählen (mind. 6 Zeichen)',
    passwordPlaceholderLogIn: 'Passwort eingeben',
    showPasswordLabel: 'Passwort anzeigen',
    hidePasswordLabel: 'Passwort verbergen',
    passwordHint: 'Mindestens 6 Zeichen',
    passwordReady: 'Passwortlänge erfüllt',
    signUpCta: 'Konto erstellen & Starten',
    signUpBusy: 'Konto wird erstellt...',
    logInCta: 'Anmelden & Builder öffnen',
    logInBusy: 'Anmeldung läuft...',
    switchToLoginPrompt: 'Bereits ein Konto?',
    switchToLoginAction: 'Anmelden',
    switchToSignUpPrompt: 'Neu bei CDBPRO?',
    switchToSignUpAction: 'Konto erstellen',
    confirmEmailTitle: 'E-Mail-Adresse bestätigen',
    confirmEmailBody:
      'Wir haben dir einen Bestätigungslink gesendet. Öffne ihn zur Aktivierung und melde dich danach an.',
    confirmEmailAction: 'Zur Anmeldung',
    formFootnote: 'Geschützter Arbeitsbereich · Supabase Auth',
    formFootnoteLocal: 'Geschützter Arbeitsbereich · Serverseitige Studio Auth',
    loadingSession: 'Sitzung wird geprüft...',
    logoutLabel: 'Abmelden',
    logoutBusyLabel: 'Abmelden...',
    signedInAs: 'Angemeldet als',
    stats: [
      { value: '14', label: 'Bühnen-Presets' },
      { value: '24+', label: 'Laser-Modelle' },
      { value: '10', label: 'PBR-Böden' },
      { value: '4K', label: 'WebM & PNG' },
    ],
    scenes: [
      {
        index: '01',
        label: 'Mainstage',
        title: '01. Mainstage & Laser',
        caption: 'Volumetrische KVANT-Laserarrays, Feuerwerk & LED-Armbänder',
      },
      {
        index: '02',
        label: 'Rigging',
        title: '02. Truss & Rigging',
        caption: 'Modulare F34/F33-Traversen, StageDex-Podeste & L↔R-Spiegelbau',
      },
      {
        index: '03',
        label: 'Konsole',
        title: '03. Live-DMX-Konsole',
        caption: '6-Kanal-Fader, grandMA3-Pulte, XY-Aim & kabelloser Dual-Screen',
      },
      {
        index: '04',
        label: 'Pyro FX',
        title: '04. Pyro & Cryo Finale',
        caption: 'Flammenwerfer, CO2-Cryo-Jets, Funkenräder & Drop-Makros',
      },
    ],
    capabilitiesTitle: 'Entwickelt für Live-Produktion & Previs',
    capabilitiesSubtitle:
      'Jede Traverse, jeder Scheinwerfer, Videoloop und Timecode-Cue in einem interaktiven 3D-Studio.',
    capabilities: [
      {
        num: '01.',
        title: 'Touring-DJ-Booths & FOH-Hardware',
        body: 'Platziere präzise CDJ-3000 Player, DJM-A9 Mixer, Line-Array-PA, Subwoofer sowie grandMA3- & Resolume-Pulte.',
        detail: '7 Ebenen · Smart Snap · 3D-Gizmo · GLB-Import',
      },
      {
        num: '02.',
        title: 'Gebogene LED-Wände & MP4-Loops',
        body: 'Mappe eigene MP4-Videos, Bilder und Artist-Logos nahtlos über Curved Wings, Cubes und Hexagone.',
        detail: 'Nahtloses UV-Mapping · Live-VJ-Stream',
      },
      {
        num: '03.',
        title: 'Mehrspur-Timecode-Editor',
        body: 'Programmiere Farben, Lasermotive, Pyro und Kamerafahrten exakt auf Audio-Wellenform und BPM-Raster.',
        detail: 'Schneiden & Verschieben · Stage-Plot-PDF & 4K-Aufnahme',
      },
    ],
    workflowTitle: 'In Drei Schritten zur Fertigen Show',
    workflowSteps: [
      {
        num: '01',
        title: 'Konto erstellen',
        body: 'Mit E-Mail und Passwort registrieren und sofort im geschützten 3D-Studio starten.',
      },
      {
        num: '02',
        title: 'Bauen & Kalibrieren',
        body: 'Leer starten oder aus 14 Presets wählen, dann Spiegel, Okklusion und DMX ausrichten.',
      },
      {
        num: '03',
        title: 'Live fahren & aufnehmen',
        body: 'Auf der Timeline sequenzieren, Zweitdisplay koppeln oder 4K-Videos exportieren.',
      },
    ],
    footerThemeLabel: 'Design',
    footerCta: 'Konto erstellen',
    footerRights: 'CDBPRO — Concert Design Builder Pro',
  },
};
