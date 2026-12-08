import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  Maximize2,
} from 'lucide-react';
import promoHardwareImg from '../assets/images/promo_hardware_dj_rig_1796579951259.jpg';
import promoLedWallsImg from '../assets/images/promo_led_video_walls_1796581198218.jpg';
import promoTimecodeImg from '../assets/images/promo_timecode_previs_1796579951656.jpg';
import promoSunsetLagoonImg from '../assets/images/promo_sunset_lagoon_1796432520181.jpg';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import { SUPPORTED_LANGUAGES, type AppLanguage } from '../i18n/translations';
import {
  MIN_PASSWORD_LENGTH,
  formatSupabaseAuthError,
  validateAuthForm,
  type AuthFormMode,
} from '../lib/supabaseConfig';
import { APP_THEMES, getAppTheme, type AppThemeId } from '../theme/appTheme';
import { AnnouncementBanner } from './AnnouncementBanner';
import { AUTH_COPY } from './authCopy';
import {
  ContinuousFilmstripSection,
  FullscreenPromoTheater,
  HeroReelDirectorBar,
  HeroShowreelBackdrop,
  PROMO_REEL_FRAMES,
  PROMO_SCENE_DURATION_MS,
  useLandingBgmState,
} from './LandingPromoReel';

interface AuthLandingPageProps {
  appTheme: AppThemeId;
  onChangeAppTheme: (theme: AppThemeId) => void;
}

const RESET_COPY: Record<
  AppLanguage,
  {
    forgotLink: string;
    heading: string;
    subheading: string;
    sendCta: string;
    sendingCta: string;
    backToLogin: string;
    sentTitle: string;
    sentBody: string;
    localNotice: string;
  }
> = {
  en: {
    forgotLink: 'Forgot password?',
    heading: 'Reset your password',
    subheading: 'Enter your account email and we will send a secure reset link.',
    sendCta: 'Send Reset Link',
    sendingCta: 'Sending link...',
    backToLogin: 'Back to Log In',
    sentTitle: 'Reset link sent',
    sentBody: 'Check your inbox (and spam folder) to choose a new password.',
    localNotice:
      'Email reset links send automatically when connected to Supabase. In local preview mode, ask the workspace owner to restart/reset local accounts or switch to Sign Up if you have not registered yet.',
  },
  ar: {
    forgotLink: 'نسيت كلمة السر؟',
    heading: 'استعادة كلمة المرور',
    subheading: 'أدخل بريدك الإلكتروني المسجّل وسنرسل لك رابطاً آمناً لتعيين كلمة سر جديدة.',
    sendCta: 'إرسال رابط الاستعادة',
    sendingCta: 'جارٍ الإرسال...',
    backToLogin: 'العودة لتسجيل الدخول',
    sentTitle: 'تم إرسال رابط الاستعادة',
    sentBody: 'تحقق من بريدك الوارد (أو الرسائل غير المرغوب فيها) لاختيار كلمة مرور جديدة.',
    localNotice:
      'روابط استعادة كلمة السر عبر البريد تعمل تلقائياً عند الربط بـ Supabase (على Vercel). في وضع المعاينة المحلية لا يوجد خادم بريد؛ يمكنك إنشاء حساب جديد بعد إعادة ضبط المعاينة أو تسجيل الدخول بعد التفعيل على Supabase.',
  },
  fr: {
    forgotLink: 'Mot de passe oublié ?',
    heading: 'Réinitialiser le mot de passe',
    subheading: 'Saisissez votre e-mail pour recevoir un lien sécurisé de réinitialisation.',
    sendCta: 'Envoyer le lien',
    sendingCta: 'Envoi...',
    backToLogin: 'Retour à la connexion',
    sentTitle: 'Lien envoyé',
    sentBody: 'Vérifiez votre boîte de réception pour définir un nouveau mot de passe.',
    localNotice:
      'Les liens de réinitialisation par e-mail fonctionnent automatiquement avec Supabase. En aperçu local, aucun serveur mail n’est connecté.',
  },
  de: {
    forgotLink: 'Passwort vergessen?',
    heading: 'Passwort zurücksetzen',
    subheading: 'Gib deine E-Mail-Adresse ein, um einen sicheren Reset-Link zu erhalten.',
    sendCta: 'Reset-Link senden',
    sendingCta: 'Wird gesendet...',
    backToLogin: 'Zurück zum Login',
    sentTitle: 'Link gesendet',
    sentBody: 'Prüfe dein Postfach, um ein neues Passwort festzulegen.',
    localNotice:
      'E-Mail-Reset-Links funktionieren automatisch mit Supabase. In der lokalen Vorschau ist kein Mailserver aktiv.',
  },
};

const CAPABILITY_IMAGES = [
  promoHardwareImg,
  promoLedWallsImg,
  promoTimecodeImg,
  promoSunsetLagoonImg,
];

const EXTRA_LANDING_COPY: Record<
  AppLanguage,
  {
    navGallery: string;
    fourthCap: { num: string; title: string; body: string; detail: string };
    closingTitle: string;
    closingBody: string;
    closingCta: string;
  }
> = {
  en: {
    navGallery: 'Gallery',
    fourthCap: {
      num: '04.',
      title: '10 Venues & Atmosphere Engine',
      body: 'Stage open-air sunset festivals, black-box arenas, or waterfront mainstages with dynamic fog density, starfields, and sky gradients.',
      detail: 'Real-time day-to-night lighting & haze control',
    },
    closingTitle: 'Step onto your 3D stage.',
    closingBody:
      'Create a free studio account to open the full stage builder immediately — no install required.',
    closingCta: 'Create Account & Start',
  },
  ar: {
    navGallery: 'المعرض',
    fourthCap: {
      num: '04.',
      title: '10 ساحات ومحرك أجواء متكامل',
      body: 'صمّم مهرجانات مفتوحة عند الغروب أو صالات مغلقة أو مسارح ساحلية مع تحكم كامل بالضباب والنجوم وتدرّجات السماء.',
      detail: 'تغيير فوري للإضاءة من النهار إلى الليل',
    },
    closingTitle: 'ابدأ بناء مسرحك ثلاثي الأبعاد الآن.',
    closingBody:
      'أنشئ حساب الاستوديو خلال ثوانٍ للدخول الفوري إلى أداة التصميم الكاملة مباشرة من المتصفح.',
    closingCta: 'إنشاء حساب والبدء',
  },
  fr: {
    navGallery: 'Galerie',
    fourthCap: {
      num: '04.',
      title: '10 Lieux & Moteur d’Atmosphère',
      body: 'Créez des festivals en plein air, des arènes indoor ou des scènes côtières avec brouillard volumétrique et ciels évolutifs.',
      detail: 'Contrôle en temps réel jour-nuit et brume',
    },
    closingTitle: 'Prenez place sur votre scène 3D.',
    closingBody:
      'Créez votre compte studio pour ouvrir immédiatement l’éditeur complet dans votre navigateur.',
    closingCta: 'Créer un compte',
  },
  de: {
    navGallery: 'Galerie',
    fourthCap: {
      num: '04.',
      title: '10 Venues & Atmosphären-Engine',
      body: 'Inszeniere Open-Air-Festivals, Arenen oder Uferbühnen mit dynamischem Nebel, Sternenhimmel und Tageszeit-Übergängen.',
      detail: 'Echtzeit-Tag/Nacht-Licht & Haze-Steuerung',
    },
    closingTitle: 'Betritt deine 3D-Bühne.',
    closingBody:
      'Erstelle ein Studio-Konto und öffne den kompletten Stage Builder sofort im Browser.',
    closingCta: 'Konto erstellen & starten',
  },
};

const HERO_SCENE_COUNT = 6;

export const AuthLandingPage: React.FC<AuthLandingPageProps> = ({
  appTheme,
  onChangeAppTheme,
}) => {
  const { language, setLanguage } = useI18n();
  const { signUp, signIn, requestPasswordReset, authProvider, appSettings } = useAuth();
  const bgmState = useLandingBgmState();

  const copy = AUTH_COPY[language] ?? AUTH_COPY.en;
  const extra = EXTRA_LANDING_COPY[language] ?? EXTRA_LANDING_COPY.en;
  const resetCopy = RESET_COPY[language] ?? RESET_COPY.en;
  const theme = getAppTheme(appTheme);
  const isLight = theme.isLight;
  const isAr = language === 'ar';

  const [mode, setMode] = useState<AuthFormMode>('signup');
  const [resetMode, setResetMode] = useState(false);
  const [resetSentEmail, setResetSentEmail] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldError, setFieldError] = useState<{
    field: 'email' | 'password';
    message: string;
  } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  const [activeScene, setActiveScene] = useState(0);
  const [sceneCycleKey, setSceneCycleKey] = useState(0);
  const [reelPaused, setReelPaused] = useState(false);
  const [theaterOpen, setTheaterOpen] = useState(false);
  const [theaterStartIndex, setTheaterStartIndex] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  // Automatic Ken Burns promotional film cycling synced to PROMO_SCENE_DURATION_MS
  useEffect(() => {
    if (reelPaused || theaterOpen) return undefined;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return undefined;
    }
    const id = window.setInterval(() => {
      setActiveScene((prev) => (prev + 1) % HERO_SCENE_COUNT);
      setSceneCycleKey((k) => k + 1);
    }, PROMO_SCENE_DURATION_MS);
    return () => window.clearInterval(id);
  }, [reelPaused, theaterOpen]);

  const handleSelectScene = (index: number) => {
    setActiveScene(index % HERO_SCENE_COUNT);
    setSceneCycleKey((k) => k + 1);
  };

  const openTheaterAt = (frameIndex: number) => {
    setTheaterStartIndex(frameIndex);
    setTheaterOpen(true);
  };

  const switchMode = (nextMode: AuthFormMode, focusEmail = false) => {
    setMode(nextMode);
    setResetMode(false);
    setResetSentEmail(null);
    setFieldError(null);
    setFormError(null);
    setConfirmationEmail(null);
    setPassword('');
    if (focusEmail) {
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      window.setTimeout(() => {
        emailInputRef.current?.focus();
      }, 80);
    }
  };

  const scrollToSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    setFieldError(null);
    setFormError(null);
    setConfirmationEmail(null);
    setResetSentEmail(null);

    if (resetMode) {
      const clean = email.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
        const emailCheck = validateAuthForm('login', clean, 'placeholder', language);
        setFieldError({
          field: 'email',
          message: emailCheck.message || formatSupabaseAuthError('invalid email', language),
        });
        return;
      }
      setSubmitting(true);
      try {
        const res = await requestPasswordReset(clean);
        if (!res.ok) {
          if (res.errorCode === 'local_reset_unavailable') {
            setFormError(resetCopy.localNotice);
          } else {
            setFormError(formatSupabaseAuthError(res.errorCode, language));
          }
          return;
        }
        setResetSentEmail(clean);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const validation = validateAuthForm(mode, email, password, language);
    if (!validation.valid && validation.field && validation.message) {
      setFieldError({ field: validation.field, message: validation.message });
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const res = await signUp(email, password);
        if (!res.ok) {
          setFormError(formatSupabaseAuthError(res.errorCode, language));
          return;
        }
        if (res.outcome === 'confirm_email') {
          setConfirmationEmail(email.trim());
          setPassword('');
          return;
        }
        // Authenticated session opens Builder immediately & fades out landing song
        setPassword('');
      } else {
        const res = await signIn(email, password);
        if (!res.ok) {
          setFormError(formatSupabaseAuthError(res.errorCode, language));
          return;
        }
        setPassword('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const markImageBroken = (key: string) => {
    setBrokenImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const borderColor = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.11)';
  const subtleBorder = isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(255, 255, 255, 0.08)';
  const mutedText = isLight ? 'text-slate-600' : 'text-slate-400';
  const bodyText = isLight ? 'text-slate-700' : 'text-slate-300';
  const headingText = isLight ? 'text-slate-950' : 'text-white';
  const inputSurface = isLight
    ? 'bg-slate-50 text-slate-950 placeholder:text-slate-400 border-slate-300 focus:border-sky-600'
    : 'bg-[#050810] text-slate-100 placeholder:text-slate-500 border-white/15 focus:border-cyan-400';

  const currentHeroFrame = PROMO_REEL_FRAMES[activeScene] ?? PROMO_REEL_FRAMES[0];
  const currentHeroCopy = currentHeroFrame.copy[language] ?? currentHeroFrame.copy.en;
  const passwordMeetsLength = password.length >= MIN_PASSWORD_LENGTH;
  const allCapabilities = [...copy.capabilities, extra.fourthCap];

  return (
    <div
      ref={scrollContainerRef}
      data-testid="auth-landing-page"
      className="w-full h-dvh overflow-y-auto overflow-x-hidden console-scroll select-text"
      style={{
        backgroundColor: theme.bgHex,
        color: isLight ? '#0f172a' : '#f1f5f9',
      }}
    >
      <AnnouncementBanner message={appSettings.announcement} appTheme={appTheme} />

      {/* Clean Single-Row 3-Zone Opaque Top Navigation Bar (zero ghost-bleed on mobile) */}
      <header
        className="sticky top-0 z-30 w-full border-b safe-area-header"
        style={{
          backgroundColor: isLight ? '#f8fafc' : '#070a12',
          borderColor,
        }}
      >
        <div className="max-w-7xl mx-auto h-14 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 lg:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            dir="ltr"
            className={`font-display text-xl font-bold tracking-wider whitespace-nowrap shrink-0 ${headingText}`}
          >
            CDB<span style={{ color: theme.accentHex }}>PRO</span>
          </a>

          {/* Zone 2: 4 Clean Single-Line Text Links */}
          <nav
            aria-label="Landing Navigation"
            className={`hidden md:flex items-center gap-7 text-sm font-medium ${mutedText}`}
          >
            <button
              type="button"
              onClick={() => scrollToSection('showcase')}
              className="hover:underline underline-offset-4 hover:text-current transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.navShowcase}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('gallery')}
              className="hover:underline underline-offset-4 hover:text-current transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {extra.navGallery}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('capabilities')}
              className="hover:underline underline-offset-4 hover:text-current transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.navCapabilities}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('workflow')}
              className="hover:underline underline-offset-4 hover:text-current transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copy.navWorkflow}
            </button>
          </nav>

          {/* Zone 3: Language Switcher + Primary Auth Mode Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              role="group"
              aria-label="Language"
              className={`flex items-center p-0.5 rounded-lg border ${
                isLight ? 'bg-slate-100 border-slate-300' : 'bg-white/5 border-white/12'
              }`}
            >
              {SUPPORTED_LANGUAGES.map((item) => {
                const active = language === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => setLanguage(item.code)}
                    aria-pressed={active}
                    aria-label={item.nativeName}
                    className={`px-2 h-7 rounded-md text-[11px] font-display font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? ''
                        : isLight
                        ? 'text-slate-600 hover:text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                    style={
                      active
                        ? { backgroundColor: theme.accentHex, color: theme.accentFgHex }
                        : undefined
                    }
                  >
                    {item.shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => switchMode(mode === 'signup' ? 'login' : 'signup', true)}
              className={`hidden sm:inline-flex items-center justify-center px-3.5 h-8 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isLight
                  ? 'border-slate-300 text-slate-800 hover:bg-slate-100'
                  : 'border-white/15 text-slate-100 hover:bg-white/10'
              }`}
            >
              {mode === 'signup' ? copy.navLogin : copy.navSignup}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* FULL-BLEED CINEMATIC MOTION SHOWREEL HERO */}
        <section
          id="showcase"
          className="relative w-full overflow-hidden text-white"
        >
          {/* Living Full-Bleed Ken Burns Concert Showreel Background */}
          <HeroShowreelBackdrop
            activeIndex={activeScene}
            isPaused={reelPaused || theaterOpen}
            accentHex={theme.accentHex}
            brokenImages={brokenImages}
            onImageError={markImageBroken}
          />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 lg:min-h-[calc(100dvh-3.5rem)] flex flex-col justify-center">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-10">
              {/* Left Column: Monumental Typography + Animated Cinema Reel + Director Controller */}
              <div className="lg:col-span-7 flex flex-col gap-4 sm:gap-5 min-w-0">
                <div className="space-y-2.5 sm:space-y-3">
                  <p className="flex flex-wrap items-center gap-2 text-xs sm:text-[13px] font-medium text-slate-200">
                    <span
                      className="font-semibold"
                      style={{ color: isLight ? '#38bdf8' : theme.accentHex }}
                    >
                      {copy.kickerLeft}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-slate-300">{copy.kickerRight}</span>
                  </p>

                  <h1
                    className="font-display font-bold tracking-tight [text-wrap:balance] max-w-2xl text-white drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)]"
                    style={{
                      fontSize: 'clamp(1.95rem, 3.25vw, 3.05rem)',
                      lineHeight: isAr ? 1.2 : 1.07,
                    }}
                  >
                    {copy.heroTitle}
                  </h1>

                  <p className="text-sm sm:text-[15px] leading-relaxed max-w-2xl text-slate-200/90">
                    {copy.heroSubtitle}
                  </p>
                </div>

                {/* Focused Widescreen Promo Reel Frame (crisp moving cinema screen over atmospheric backdrop) */}
                <button
                  type="button"
                  onClick={() => openTheaterAt(activeScene)}
                  aria-label={`${currentHeroCopy.title} — ${copy.navShowcase}`}
                  className="group relative w-full aspect-[16/9] max-h-[210px] sm:max-h-[265px] lg:max-h-[275px] rounded-xl overflow-hidden border border-white/22 bg-black/55 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white shadow-[0_20px_56px_rgba(0,0,0,0.62)]"
                >
                  {PROMO_REEL_FRAMES.slice(0, HERO_SCENE_COUNT).map((frame, idx) => {
                    const key = `card-${frame.id}`;
                    const isActive = idx === activeScene;
                    const frameCopy = frame.copy[language] ?? frame.copy.en;
                    if (brokenImages[key]) {
                      return isActive ? (
                        <div
                          key={key}
                          className="absolute inset-0 flex items-center justify-center p-6"
                          style={{
                            background: `linear-gradient(135deg, #070b14, ${theme.accentHex}30)`,
                          }}
                        >
                          <span className="font-display text-base font-bold text-white">
                            {frameCopy.title}
                          </span>
                        </div>
                      ) : null;
                    }
                    return (
                      <div
                        key={key}
                        className={`absolute inset-0 transition-opacity duration-900 ease-out ${
                          isActive ? 'opacity-100' : 'opacity-0 pointer-events-none'
                        }`}
                      >
                        <img
                          key={isActive ? `card-${frame.id}-${sceneCycleKey}` : frame.id}
                          src={frame.src}
                          alt={frameCopy.title}
                          referrerPolicy="no-referrer"
                          onError={() => markImageBroken(key)}
                          className={`w-full h-full object-cover ${
                            isActive
                              ? `cdbpro-kb-active cdbpro-kb-${frame.motionVariant}`
                              : 'scale-105'
                          } ${reelPaused || theaterOpen ? 'cdbpro-kb-paused' : ''}`}
                        />
                      </div>
                    );
                  })}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/72 via-transparent to-black/20"
                  />
                  <span className="absolute top-3 right-3 w-9 h-9 rounded-lg bg-black/55 border border-white/25 text-white flex items-center justify-center opacity-85 group-hover:opacity-100 group-hover:scale-105 transition-all">
                    <Maximize2 className="w-4 h-4" aria-hidden="true" />
                  </span>
                </button>

                {/* Synced Director's Reel Controller Bar */}
                <HeroReelDirectorBar
                  language={language}
                  activeIndex={activeScene}
                  sceneCycleKey={sceneCycleKey}
                  isPaused={reelPaused || theaterOpen}
                  accentHex={isLight ? '#38bdf8' : theme.accentHex}
                  bgmState={bgmState}
                  onSelectScene={handleSelectScene}
                  onTogglePause={() => setReelPaused((p) => !p)}
                  onOpenFullscreen={() => openTheaterAt(activeScene)}
                />
              </div>

              {/* Right Column: Elevated Sign Up / Log In Studio Card */}
              <div className="lg:col-span-5 flex flex-col justify-center">
                <div
                  className={`w-full rounded-xl border p-6 sm:p-8 flex flex-col gap-5 backdrop-blur-xl shadow-[0_24px_64px_rgba(0,0,0,0.55)] ${
                    isLight
                      ? 'bg-white/96 text-slate-900 border-white/80'
                      : 'bg-[#080c16]/88 text-slate-100 border-white/15'
                  }`}
                >
                  {/* Segmented Mode Switcher: Sign Up (Default) | Log In */}
                  <div
                    role="tablist"
                    aria-label="Authentication mode"
                    className={`grid grid-cols-2 gap-1 p-1 rounded-lg ${
                      isLight ? 'bg-slate-100' : 'bg-[#04070e]'
                    }`}
                  >
                    <button
                      type="button"
                      role="tab"
                      id="tab-signup"
                      aria-selected={mode === 'signup'}
                      aria-controls="auth-panel"
                      onClick={() => switchMode('signup')}
                      className={`h-10 rounded-md text-xs sm:text-sm font-display font-bold tracking-wide transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        mode === 'signup'
                          ? 'shadow-sm'
                          : isLight
                          ? 'text-slate-600 hover:text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                      style={
                        mode === 'signup'
                          ? { backgroundColor: theme.accentHex, color: theme.accentFgHex }
                          : undefined
                      }
                    >
                      {copy.tabSignUp}
                    </button>
                    <button
                      type="button"
                      role="tab"
                      id="tab-login"
                      aria-selected={mode === 'login'}
                      aria-controls="auth-panel"
                      onClick={() => switchMode('login')}
                      className={`h-10 rounded-md text-xs sm:text-sm font-display font-bold tracking-wide transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        mode === 'login'
                          ? 'shadow-sm'
                          : isLight
                          ? 'text-slate-600 hover:text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                      style={
                        mode === 'login'
                          ? { backgroundColor: theme.accentHex, color: theme.accentFgHex }
                          : undefined
                      }
                    >
                      {copy.tabLogIn}
                    </button>
                  </div>

                  {/* Form Panel */}
                  <div
                    id="auth-panel"
                    role="tabpanel"
                    aria-labelledby={mode === 'signup' ? 'tab-signup' : 'tab-login'}
                    className="flex flex-col gap-5"
                  >
                    <div>
                      <h2
                        className={`font-display text-xl sm:text-2xl font-bold tracking-tight ${headingText}`}
                      >
                        {resetMode
                          ? resetCopy.heading
                          : mode === 'signup'
                          ? copy.signUpHeading
                          : copy.logInHeading}
                      </h2>
                      <p className={`mt-1 text-xs sm:text-sm leading-relaxed ${mutedText}`}>
                        {resetMode
                          ? resetCopy.subheading
                          : mode === 'signup'
                          ? copy.signUpSubheading
                          : copy.logInSubheading}
                      </p>
                    </div>

                    {/* Password Reset Sent Confirmation */}
                    {resetSentEmail && (
                      <div
                        role="status"
                        data-testid="password-reset-sent"
                        className={`p-4 rounded-lg border text-xs sm:text-sm space-y-2 ${
                          isLight
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-emerald-500/10 border-emerald-400/35 text-emerald-100'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <MailCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                          <div className="space-y-1 min-w-0">
                            <p className="font-semibold">{resetCopy.sentTitle}</p>
                            <p className="text-xs opacity-90 leading-relaxed">
                              {resetCopy.sentBody}
                            </p>
                            <p
                              dir="ltr"
                              className="text-xs font-mono-tabular font-medium truncate"
                            >
                              {resetSentEmail}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Email Confirmation Success State */}
                    {confirmationEmail && (
                      <div
                        role="status"
                        className={`p-4 rounded-lg border text-xs sm:text-sm space-y-2.5 ${
                          isLight
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-emerald-500/10 border-emerald-400/35 text-emerald-100'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <MailCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                          <div className="space-y-1 min-w-0">
                            <p className="font-semibold">{copy.confirmEmailTitle}</p>
                            <p className="text-xs opacity-90 leading-relaxed">
                              {copy.confirmEmailBody}
                            </p>
                            <p
                              dir="ltr"
                              className="text-xs font-mono-tabular font-medium truncate"
                            >
                              {confirmationEmail}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => switchMode('login', true)}
                          className="text-xs font-semibold underline underline-offset-4 cursor-pointer hover:opacity-80"
                          style={{ color: isLight ? '#047857' : '#6ee7b7' }}
                        >
                          {copy.confirmEmailAction}
                        </button>
                      </div>
                    )}

                    {/* Form-level Error Alert */}
                    {formError && (
                      <div
                        role="alert"
                        className={`p-3.5 rounded-lg border text-xs leading-relaxed flex items-start gap-2.5 ${
                          isLight
                            ? 'bg-rose-50 border-rose-200 text-rose-800'
                            : 'bg-rose-500/12 border-rose-400/40 text-rose-200'
                        }`}
                      >
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                        <span>{formError}</span>
                      </div>
                    )}

                    {/* Email & Password Form */}
                    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="auth-email"
                          className={`text-xs font-semibold ${bodyText}`}
                        >
                          {copy.emailLabel}
                        </label>
                        <input
                          ref={emailInputRef}
                          id="auth-email"
                          name="email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          dir="ltr"
                          required
                          disabled={submitting}
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (fieldError?.field === 'email') setFieldError(null);
                            if (formError) setFormError(null);
                          }}
                          placeholder={copy.emailPlaceholder}
                          aria-invalid={fieldError?.field === 'email'}
                          aria-describedby={
                            fieldError?.field === 'email' ? 'auth-email-error' : undefined
                          }
                          className={`w-full h-11 px-3.5 rounded-lg border text-sm outline-none transition-colors ${inputSurface} ${
                            fieldError?.field === 'email'
                              ? 'border-rose-400 focus:border-rose-400'
                              : ''
                          } ${isAr ? 'text-right placeholder:text-right' : 'text-left'}`}
                        />
                        {fieldError?.field === 'email' && (
                          <p
                            id="auth-email-error"
                            role="alert"
                            className={`text-xs flex items-center gap-1.5 ${
                              isLight ? 'text-rose-700' : 'text-rose-300'
                            }`}
                          >
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{fieldError.message}</span>
                          </p>
                        )}
                      </div>

                      {!resetMode && (
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <label
                              htmlFor="auth-password"
                              className={`text-xs font-semibold ${bodyText}`}
                            >
                              {copy.passwordLabel}
                            </label>
                            {mode === 'login' && (
                              <button
                                type="button"
                                data-testid="forgot-password-btn"
                                onClick={() => {
                                  setResetMode(true);
                                  setResetSentEmail(null);
                                  setFieldError(null);
                                  setFormError(null);
                                  setPassword('');
                                }}
                                className="text-[11px] font-semibold underline underline-offset-4 hover:opacity-80 cursor-pointer whitespace-nowrap"
                                style={{ color: theme.accentHex }}
                              >
                                {resetCopy.forgotLink}
                              </button>
                            )}
                          </div>
                          <div className="relative">
                            <input
                              id="auth-password"
                              name="password"
                              type={showPassword ? 'text' : 'password'}
                              autoComplete={
                                mode === 'signup' ? 'new-password' : 'current-password'
                              }
                              required
                              minLength={mode === 'signup' ? MIN_PASSWORD_LENGTH : undefined}
                              disabled={submitting}
                              value={password}
                              onChange={(e) => {
                                setPassword(e.target.value);
                                if (fieldError?.field === 'password') setFieldError(null);
                                if (formError) setFormError(null);
                              }}
                              placeholder={
                                mode === 'signup'
                                  ? copy.passwordPlaceholderSignUp
                                  : copy.passwordPlaceholderLogIn
                              }
                              aria-invalid={fieldError?.field === 'password'}
                              aria-describedby={
                                fieldError?.field === 'password'
                                  ? 'auth-password-error'
                                  : mode === 'signup'
                                  ? 'auth-password-hint'
                                  : undefined
                              }
                              className={`w-full h-11 rounded-lg border text-sm outline-none transition-colors ${
                                isAr ? 'pr-3.5 pl-11 text-right' : 'pl-3.5 pr-11 text-left'
                              } ${inputSurface} ${
                                fieldError?.field === 'password'
                                  ? 'border-rose-400 focus:border-rose-400'
                                  : ''
                              }`}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword((prev) => !prev)}
                              aria-label={
                                showPassword ? copy.hidePasswordLabel : copy.showPasswordLabel
                              }
                              title={
                                showPassword ? copy.hidePasswordLabel : copy.showPasswordLabel
                              }
                              className={`absolute top-1/2 -translate-y-1/2 ${
                                isAr ? 'left-1' : 'right-1'
                              } w-9 h-9 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                                isLight
                                  ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/70'
                                  : 'text-slate-400 hover:text-white hover:bg-white/10'
                              }`}
                            >
                              {showPassword ? (
                                <EyeOff className="w-4 h-4 shrink-0" />
                              ) : (
                                <Eye className="w-4 h-4 shrink-0" />
                              )}
                            </button>
                          </div>

                          {fieldError?.field === 'password' ? (
                            <p
                              id="auth-password-error"
                              role="alert"
                              className={`text-xs flex items-center gap-1.5 ${
                                isLight ? 'text-rose-700' : 'text-rose-300'
                              }`}
                            >
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{fieldError.message}</span>
                            </p>
                          ) : (
                            mode === 'signup' && (
                              <p
                                id="auth-password-hint"
                                className={`text-xs flex items-center gap-1.5 ${
                                  passwordMeetsLength
                                    ? isLight
                                      ? 'text-emerald-700'
                                      : 'text-emerald-300'
                                    : mutedText
                                }`}
                              >
                                {passwordMeetsLength && (
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                )}
                                <span>
                                  {passwordMeetsLength ? copy.passwordReady : copy.passwordHint}
                                </span>
                              </p>
                            )
                          )}
                        </div>
                      )}

                      {/* Primary Submit CTA (suppresses audio unlock since entering Builder stops music) */}
                      <button
                        type="submit"
                        disabled={submitting}
                        data-bgm-suppress-unlock="true"
                        className="mt-1 w-full h-11 px-4 rounded-lg font-display text-sm font-bold tracking-wide flex items-center justify-center gap-2 transition-opacity hover:opacity-92 disabled:opacity-65 cursor-pointer disabled:cursor-wait whitespace-nowrap"
                        style={{
                          backgroundColor: theme.accentHex,
                          color: theme.accentFgHex,
                        }}
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                            <span>
                              {resetMode
                                ? resetCopy.sendingCta
                                : mode === 'signup'
                                ? copy.signUpBusy
                                : copy.logInBusy}
                            </span>
                          </>
                        ) : (
                          <>
                            <span>
                              {resetMode
                                ? resetCopy.sendCta
                                : mode === 'signup'
                                ? copy.signUpCta
                                : copy.logInCta}
                            </span>
                            <ArrowRight
                              className={`w-4 h-4 shrink-0 ${isAr ? 'rotate-180' : ''}`}
                            />
                          </>
                        )}
                      </button>

                      {resetMode && (
                        <button
                          type="button"
                          data-testid="back-to-login-btn"
                          onClick={() => {
                            setResetMode(false);
                            setResetSentEmail(null);
                            setFormError(null);
                            setFieldError(null);
                          }}
                          className={`w-full h-9 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                            isLight
                              ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                              : 'border-white/15 text-slate-300 hover:bg-white/8'
                          }`}
                        >
                          {resetCopy.backToLogin}
                        </button>
                      )}
                    </form>

                    {/* Inline Mode Switch Link */}
                    <div
                      className="pt-4 border-t flex items-center justify-center gap-1.5 text-xs sm:text-sm"
                      style={{ borderColor: subtleBorder }}
                    >
                      <span className={mutedText}>
                        {mode === 'signup'
                          ? copy.switchToLoginPrompt
                          : copy.switchToSignUpPrompt}
                      </span>
                      <button
                        type="button"
                        onClick={() => switchMode(mode === 'signup' ? 'login' : 'signup', true)}
                        className="font-semibold underline underline-offset-4 hover:opacity-85 cursor-pointer whitespace-nowrap"
                        style={{ color: theme.accentHex }}
                      >
                        {mode === 'signup'
                          ? copy.switchToLoginAction
                          : copy.switchToSignUpAction}
                      </button>
                    </div>

                    {/* Quiet unboxed security footnote */}
                    <p className={`text-[11px] text-center ${mutedText}`}>
                      {authProvider === 'local' ? copy.formFootnoteLocal : copy.formFootnote}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Full-Width 4-Column Quantitative Specs Strip Directly Below Hero Split */}
        <section
          aria-label="Studio Specifications"
          className="border-t"
          style={{
            backgroundColor: theme.panelHex,
            borderColor: subtleBorder,
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-8 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {copy.stats.map((stat) => (
              <div key={stat.label} className="min-w-0">
                <div
                  dir="ltr"
                  className={`font-mono-tabular text-2xl sm:text-3xl font-semibold tracking-tight ${
                    isAr ? 'text-right' : 'text-left'
                  } ${headingText}`}
                >
                  {stat.value}
                </div>
                <div className={`text-xs sm:text-sm mt-1 ${mutedText}`}>{stat.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Continuous Horizontal Moving Promotional Filmstrip */}
        <ContinuousFilmstripSection
          language={language}
          isLight={isLight}
          accentHex={theme.accentHex}
          panelHex={theme.panelHex}
          borderColor={borderColor}
          subtleBorder={subtleBorder}
          brokenImages={brokenImages}
          onImageError={markImageBroken}
          onOpenFrame={openTheaterAt}
        />

        {/* Asymmetric 4-Card Editorial Capabilities Bento Grid */}
        <section
          id="capabilities"
          className="border-t py-14 sm:py-20"
          style={{ borderColor: subtleBorder }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="max-w-2xl space-y-2">
              <h2
                className={`font-display text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance] ${headingText}`}
              >
                {copy.capabilitiesTitle}
              </h2>
              <p className={`text-sm sm:text-[15px] leading-relaxed ${mutedText}`}>
                {copy.capabilitiesSubtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {allCapabilities.map((cap, idx) => {
                const key = `cap-${idx}`;
                const spanClass =
                  idx === 0 || idx === 3 ? 'lg:col-span-7' : 'lg:col-span-5';
                return (
                  <article
                    key={cap.num}
                    className={`group ${spanClass} rounded-xl border overflow-hidden flex flex-col justify-between`}
                    style={{
                      backgroundColor: theme.panelHex,
                      borderColor,
                    }}
                  >
                    <div className="relative w-full aspect-[16/9] lg:h-72 lg:aspect-auto overflow-hidden bg-black/40">
                      {brokenImages[key] ? (
                        <div
                          className="w-full h-full flex items-center justify-center p-4 text-center"
                          style={{
                            background: `linear-gradient(135deg, ${theme.panelAltHex}, ${theme.accentHex}20)`,
                          }}
                        >
                          <span className="font-display text-sm font-semibold">
                            {cap.title}
                          </span>
                        </div>
                      ) : (
                        <img
                          src={CAPABILITY_IMAGES[idx]}
                          alt={cap.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          onError={() => markImageBroken(key)}
                          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        />
                      )}
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <h3
                          className={`font-display text-lg sm:text-xl font-bold ${headingText}`}
                        >
                          <span
                            className="font-mono-tabular me-1.5"
                            style={{ color: theme.accentHex }}
                          >
                            {cap.num}
                          </span>{' '}
                          {cap.title}
                        </h3>
                        <p className={`text-sm leading-relaxed ${bodyText}`}>{cap.body}</p>
                      </div>
                      <p
                        className={`text-xs pt-3 border-t ${mutedText}`}
                        style={{ borderColor: subtleBorder }}
                      >
                        {cap.detail}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Three-Step Workflow Strip */}
        <section
          id="workflow"
          className="border-t py-14 sm:py-18"
          style={{ borderColor: subtleBorder }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <h2
              className={`font-display text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance] ${headingText}`}
            >
              {copy.workflowTitle}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
              {copy.workflowSteps.map((step) => (
                <div
                  key={step.num}
                  className="pt-4 border-t space-y-2"
                  style={{ borderColor }}
                >
                  <div
                    dir="ltr"
                    className={`font-mono-tabular text-xs font-semibold ${
                      isAr ? 'text-right' : 'text-left'
                    }`}
                    style={{ color: theme.accentHex }}
                  >
                    {step.num}
                  </div>
                  <h3 className={`font-display text-lg font-bold ${headingText}`}>
                    {step.title}
                  </h3>
                  <p className={`text-sm leading-relaxed ${mutedText}`}>{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Quiet Closing Conversion Band */}
        <section
          className="border-t py-14 sm:py-16"
          style={{
            backgroundColor: theme.panelAltHex,
            borderColor: subtleBorder,
          }}
        >
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <h2
                className={`font-display text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance] ${headingText}`}
              >
                {extra.closingTitle}
              </h2>
              <p className={`text-sm sm:text-[15px] leading-relaxed ${mutedText}`}>
                {extra.closingBody}
              </p>
            </div>
            <button
              type="button"
              onClick={() => switchMode('signup', true)}
              className="h-11 px-6 rounded-lg font-display text-sm font-bold tracking-wide inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-90 self-start sm:self-auto"
              style={{
                backgroundColor: theme.accentHex,
                color: theme.accentFgHex,
              }}
            >
              <span>{extra.closingCta}</span>
              <ArrowRight className={`w-4 h-4 shrink-0 ${isAr ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </section>
      </main>

      {/* Quiet Studio Footer */}
      <footer
        className="border-t py-8 safe-area-bottom"
        style={{
          backgroundColor: theme.panelHex,
          borderColor,
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 pr-14 sm:pr-8">
          <div className={`text-xs ${mutedText}`}>{copy.footerRights}</div>

          {/* 5 Studio Theme Swatches */}
          <div
            role="group"
            aria-label={copy.footerThemeLabel}
            className="flex items-center gap-2"
          >
            <span className={`text-xs ${mutedText}`}>{copy.footerThemeLabel}</span>
            {APP_THEMES.map((item) => {
              const active = item.id === appTheme;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeAppTheme(item.id)}
                  aria-pressed={active}
                  aria-label={isAr ? item.labelAr : item.label}
                  title={isAr ? item.labelAr : item.label}
                  className={`w-5 h-5 rounded-full cursor-pointer transition-transform ${
                    active ? 'scale-110' : 'opacity-75 hover:opacity-100 hover:scale-105'
                  }`}
                  style={{
                    background: item.swatch,
                    border: '1px solid rgba(255,255,255,0.45)',
                    boxShadow: active ? `0 0 0 2px ${item.accentHex}` : undefined,
                  }}
                />
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => switchMode('signup', true)}
            className="text-xs font-display font-bold underline underline-offset-4 cursor-pointer whitespace-nowrap"
            style={{ color: theme.accentHex }}
          >
            {copy.footerCta}
          </button>
        </div>
      </footer>

      {/* Distraction-Free Fullscreen Promotional Showreel Theater */}
      <FullscreenPromoTheater
        open={theaterOpen}
        initialIndex={theaterStartIndex}
        language={language}
        accentHex={isLight ? '#38bdf8' : theme.accentHex}
        accentFgHex={isLight ? '#020617' : theme.accentFgHex}
        bgmState={bgmState}
        onClose={() => setTheaterOpen(false)}
        onStartBuilding={() => {
          setTheaterOpen(false);
          switchMode('signup', true);
        }}
      />
    </div>
  );
};
