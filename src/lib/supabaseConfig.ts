import type { AppLanguage } from '../i18n/translations';

export const DEFAULT_SUPABASE_URL = 'https://supabase.co';
export const MIN_PASSWORD_LENGTH = 6;

export type AuthFormMode = 'signup' | 'login';

export interface SupabaseEnvSources {
  viteUrl?: string;
  nextUrl?: string;
  viteKey?: string;
  nextKey?: string;
}

export interface ResolvedSupabaseConfig {
  url: string;
  anonKey: string;
  hasCustomUrl: boolean;
  hasAnonKey: boolean;
  isValidUrl: boolean;
  isConfigured: boolean;
}

export function isValidSupabaseUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return Boolean(parsed.hostname);
    }
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function resolveSupabaseConfig(sources: SupabaseEnvSources): ResolvedSupabaseConfig {
  const viteUrl = (sources.viteUrl ?? '').trim();
  const nextUrl = (sources.nextUrl ?? '').trim();
  const viteKey = (sources.viteKey ?? '').trim();
  const nextKey = (sources.nextKey ?? '').trim();

  const rawUrl = viteUrl || nextUrl || DEFAULT_SUPABASE_URL;
  const anonKey = viteKey || nextKey || '';
  const validUrl = isValidSupabaseUrl(rawUrl);
  const url = validUrl ? rawUrl : DEFAULT_SUPABASE_URL;
  const hasCustomUrl = Boolean(viteUrl || nextUrl) && validUrl;
  const hasAnonKey = anonKey.length > 0;

  return {
    url,
    anonKey,
    hasCustomUrl,
    hasAnonKey,
    isValidUrl: validUrl,
    isConfigured: hasAnonKey && validUrl,
  };
}

export interface AuthValidationResult {
  valid: boolean;
  field?: 'email' | 'password';
  code?:
    | 'email_required'
    | 'email_invalid'
    | 'password_required'
    | 'password_too_short';
  message?: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const VALIDATION_COPY: Record<
  AppLanguage,
  {
    email_required: string;
    email_invalid: string;
    password_required: string;
    password_too_short: string;
  }
> = {
  en: {
    email_required: 'Please enter your email address.',
    email_invalid: 'Please enter a valid email address.',
    password_required: 'Please enter your password.',
    password_too_short: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
  },
  ar: {
    email_required: 'يرجى إدخال البريد الإلكتروني.',
    email_invalid: 'يرجى إدخال بريد إلكتروني صحيح.',
    password_required: 'يرجى إدخال كلمة المرور.',
    password_too_short: `يجب أن تتكون كلمة المرور من ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`,
  },
  fr: {
    email_required: 'Veuillez saisir votre adresse e-mail.',
    email_invalid: 'Veuillez saisir une adresse e-mail valide.',
    password_required: 'Veuillez saisir votre mot de passe.',
    password_too_short: `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`,
  },
  de: {
    email_required: 'Bitte gib deine E-Mail-Adresse ein.',
    email_invalid: 'Bitte gib eine gültige E-Mail-Adresse ein.',
    password_required: 'Bitte gib dein Passwort ein.',
    password_too_short: `Das Passwort muss mindestens ${MIN_PASSWORD_LENGTH} Zeichen lang sein.`,
  },
};

export function validateAuthForm(
  mode: AuthFormMode,
  email: string,
  password: string,
  language: AppLanguage = 'en'
): AuthValidationResult {
  const copy = VALIDATION_COPY[language] ?? VALIDATION_COPY.en;
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    return {
      valid: false,
      field: 'email',
      code: 'email_required',
      message: copy.email_required,
    };
  }

  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    return {
      valid: false,
      field: 'email',
      code: 'email_invalid',
      message: copy.email_invalid,
    };
  }

  if (!password) {
    return {
      valid: false,
      field: 'password',
      code: 'password_required',
      message: copy.password_required,
    };
  }

  if (mode === 'signup' && password.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      field: 'password',
      code: 'password_too_short',
      message: copy.password_too_short,
    };
  }

  return { valid: true };
}

export type SignUpOutcome = 'authenticated' | 'confirm_email' | 'already_exists';

export function classifySignUpOutcome(input: {
  hasSession: boolean;
  userIdentities?: readonly unknown[] | null;
}): SignUpOutcome {
  if (input.hasSession) return 'authenticated';
  if (Array.isArray(input.userIdentities) && input.userIdentities.length === 0) {
    return 'already_exists';
  }
  return 'confirm_email';
}

const AUTH_ERROR_COPY: Record<
  AppLanguage,
  {
    notConfigured: string;
    invalidCredentials: string;
    alreadyRegistered: string;
    emailNotConfirmed: string;
    weakPassword: string;
    invalidEmail: string;
    rateLimit: string;
    networkError: string;
    accountBanned: string;
    generic: string;
  }
> = {
  en: {
    notConfigured:
      'Supabase connection keys are missing. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_*) in your project environment settings.',
    invalidCredentials: 'Incorrect email or password. Please check your credentials and try again.',
    alreadyRegistered: 'An account with this email already exists. Switch to Log In to continue.',
    emailNotConfirmed: 'Your email is not confirmed yet. Open the confirmation link in your inbox, then log in.',
    weakPassword: `Password is too weak. Use at least ${MIN_PASSWORD_LENGTH} characters.`,
    invalidEmail: 'The email address format was rejected. Please enter a valid email.',
    rateLimit: 'Too many authentication attempts. Please wait a moment and try again.',
    networkError: 'Unable to reach Supabase right now. Check your network connection and project URL.',
    accountBanned: 'Your account has been suspended by administration.',
    generic: 'Authentication failed. Please try again.',
  },
  ar: {
    notConfigured:
      'مفاتيح الربط بـ Supabase غير مضافة بعد. يرجى إعداد VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY (أو NEXT_PUBLIC_SUPABASE_*) في متغيرات البيئة.',
    invalidCredentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة. يرجى التحقق والمحاولة مجدداً.',
    alreadyRegistered: 'يوجد حساب مسجّل بهذا البريد الإلكتروني بالفعل. انتقل إلى تسجيل الدخول للمتابعة.',
    emailNotConfirmed: 'لم يتم تأكيد البريد الإلكتروني بعد. افتح رابط التفعيل المرسل إليك ثم سجّل الدخول.',
    weakPassword: `كلمة المرور ضعيفة جداً. استخدم ${MIN_PASSWORD_LENGTH} أحرف على الأقل.`,
    invalidEmail: 'صيغة البريد الإلكتروني غير مقبولة. يرجى إدخال بريد صحيح.',
    rateLimit: 'عدد محاولات كبير خلال وقت قصير. انتظر لحظة ثم أعد المحاولة.',
    networkError: 'تعذّر الاتصال بخادم Supabase حالياً. تحقق من الإنترنت ورابط المشروع.',
    accountBanned: 'تم إيقاف حسابك من قبل الإدارة',
    generic: 'تعذّرت عملية المصادقة. يرجى المحاولة مرة أخرى.',
  },
  fr: {
    notConfigured:
      'Les clés Supabase sont manquantes. Configurez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY (ou NEXT_PUBLIC_SUPABASE_*) dans les variables d’environnement.',
    invalidCredentials: 'Adresse e-mail ou mot de passe incorrect. Veuillez réessayer.',
    alreadyRegistered: 'Un compte existe déjà avec cette adresse e-mail. Passez à la connexion.',
    emailNotConfirmed: 'Votre e-mail n’est pas encore confirmé. Ouvrez le lien reçu puis connectez-vous.',
    weakPassword: `Mot de passe trop faible. Utilisez au moins ${MIN_PASSWORD_LENGTH} caractères.`,
    invalidEmail: 'Format d’adresse e-mail invalide.',
    rateLimit: 'Trop de tentatives. Veuillez patienter un instant puis réessayer.',
    networkError: 'Impossible de joindre Supabase. Vérifiez votre connexion et l’URL du projet.',
    accountBanned: 'Votre compte a été suspendu par l’administration.',
    generic: 'Échec de l’authentification. Veuillez réessayer.',
  },
  de: {
    notConfigured:
      'Supabase-Verbindungsschlüssel fehlen. Füge VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY (oder NEXT_PUBLIC_SUPABASE_*) in den Umgebungsvariablen hinzu.',
    invalidCredentials: 'E-Mail oder Passwort ist falsch. Bitte prüfe deine Eingaben.',
    alreadyRegistered: 'Für diese E-Mail existiert bereits ein Konto. Wechsle zu Anmelden.',
    emailNotConfirmed: 'Deine E-Mail wurde noch nicht bestätigt. Öffne den Bestätigungslink im Postfach.',
    weakPassword: `Das Passwort ist zu schwach. Verwende mindestens ${MIN_PASSWORD_LENGTH} Zeichen.`,
    invalidEmail: 'Ungültiges E-Mail-Format.',
    rateLimit: 'Zu viele Versuche. Bitte warte kurz und versuche es erneut.',
    networkError: 'Supabase ist derzeit nicht erreichbar. Prüfe Verbindung und Projekt-URL.',
    accountBanned: 'Dein Konto wurde von der Verwaltung gesperrt.',
    generic: 'Authentifizierung fehlgeschlagen. Bitte versuche es erneut.',
  },
};

export function formatSupabaseAuthError(
  rawMessage: string | null | undefined,
  language: AppLanguage = 'en'
): string {
  const copy = AUTH_ERROR_COPY[language] ?? AUTH_ERROR_COPY.en;
  const msg = (rawMessage ?? '').trim().toLowerCase();

  if (!msg) return copy.generic;
  if (msg === 'supabase_not_configured') return copy.notConfigured;
  if (msg === 'account_banned' || msg.includes('user is banned') || msg.includes('account_banned')) {
    return copy.accountBanned;
  }
  if (msg.includes('invalid login credentials') || msg.includes('invalid_credentials')) {
    return copy.invalidCredentials;
  }
  if (
    msg.includes('user already registered') ||
    msg.includes('already exists') ||
    msg.includes('email_exists')
  ) {
    return copy.alreadyRegistered;
  }
  if (msg.includes('email not confirmed') || msg.includes('email_not_confirmed')) {
    return copy.emailNotConfirmed;
  }
  if (msg.includes('password should be at least') || msg.includes('weak_password')) {
    return copy.weakPassword;
  }
  if (msg.includes('unable to validate email') || msg.includes('invalid email')) {
    return copy.invalidEmail;
  }
  if (msg.includes('rate limit') || msg.includes('too many requests') || msg.includes('429')) {
    return copy.rateLimit;
  }
  if (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('load failed') ||
    msg.includes('fetch')
  ) {
    return copy.networkError;
  }
  return copy.generic;
}
