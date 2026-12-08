import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function deriveScryptKey(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, SCRYPT_KEY_LENGTH, SCRYPT_OPTIONS, (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey);
    });
  });
}

export const MIN_PASSWORD_LENGTH = 6;
export const MAX_PASSWORD_LENGTH = 128;
export const MAX_EMAIL_LENGTH = 254;
export const SESSION_TTL_SECONDS = 60 * 60 * 24; // 24 hours

const SCRYPT_KEY_LENGTH = 64;
const SCRYPT_OPTIONS: crypto.ScryptOptions = { N: 16384, r: 8, p: 1 };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DUMMY_SALT_HEX = '0123456789abcdef0123456789abcdef';

export interface StoredUserRecord {
  id: string;
  email: string;
  saltHex: string;
  hashHex: string;
  createdAt: string;
  isBanned?: boolean;
}

export interface PublicAuthUser {
  id: string;
  email: string;
  created_at: string;
}

export interface PublicProfileRecord {
  id: string;
  email: string;
  is_banned: boolean;
  created_at: string;
}

export interface IssuedAuthSession {
  access_token: string;
  token_type: 'bearer';
  expires_at: number;
  user: PublicAuthUser;
}

export interface AuthActionResult {
  ok: boolean;
  status: number;
  session?: IssuedAuthSession;
  error?: string;
}

export interface AuthStoreOptions {
  dataFilePath?: string;
  signingSecret?: string;
  ttlSeconds?: number;
  now?: () => number;
}

interface TokenPayload {
  sub: string;
  email: string;
  jti: string;
  iat: number;
  exp: number;
}

function toBase64Url(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function fromBase64Url(input: string): Buffer | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) return null;
  const padded = input + '='.repeat((4 - (input.length % 4)) % 4);
  const base64 = padded.replace(/-/g, '+').replace(/_/g, '/');
  try {
    return Buffer.from(base64, 'base64');
  } catch {
    return null;
  }
}

export function normalizeAndValidateEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const normalized = raw.trim().toLowerCase();
  if (!normalized || normalized.length > MAX_EMAIL_LENGTH) return null;
  if (!EMAIL_PATTERN.test(normalized)) return null;
  return normalized;
}

export function validateRawPassword(
  raw: unknown,
  requireMinLength: boolean
): { valid: true; password: string } | { valid: false; error: string } {
  if (typeof raw !== 'string' || raw.length === 0) {
    return { valid: false, error: 'Invalid login credentials' };
  }
  if (raw.length > MAX_PASSWORD_LENGTH) {
    return { valid: false, error: 'Password is too long' };
  }
  if (requireMinLength && raw.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      error: `Password should be at least ${MIN_PASSWORD_LENGTH} characters`,
    };
  }
  return { valid: true, password: raw };
}

export async function hashPassword(password: string, saltHex?: string): Promise<{
  saltHex: string;
  hashHex: string;
}> {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const derived = await deriveScryptKey(password, salt);
  return { saltHex: salt, hashHex: derived.toString('hex') };
}

export async function verifyPassword(
  password: string,
  saltHex: string,
  expectedHashHex: string
): Promise<boolean> {
  const derived = await deriveScryptKey(password, saltHex);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function extractBearerToken(authHeader: unknown): string | null {
  if (typeof authHeader !== 'string') return null;
  const trimmed = authHeader.trim();
  if (!trimmed.toLowerCase().startsWith('bearer ')) return null;
  const token = trimmed.slice(7).trim();
  if (!token || token.length > 4096) return null;
  return token;
}

export function isValidPublicSupabaseUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return Boolean(parsed.hostname);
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

export function resolveRuntimeSupabasePublicConfig(
  env: Record<string, string | undefined>
): { mode: 'supabase'; url: string; anonKey: string } | { mode: 'local' } {
  const rawUrl = (
    env.VITE_SUPABASE_URL ||
    env.NEXT_PUBLIC_SUPABASE_URL ||
    env.SUPABASE_URL ||
    ''
  ).trim();
  const anonKey = (
    env.VITE_SUPABASE_ANON_KEY ||
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    env.SUPABASE_ANON_KEY ||
    env.SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();

  const candidateUrl = rawUrl || 'https://supabase.co';
  if (anonKey && isValidPublicSupabaseUrl(candidateUrl)) {
    return { mode: 'supabase', url: candidateUrl, anonKey };
  }
  return { mode: 'local' };
}

export class SlidingWindowRateLimiter {
  private readonly hits = new Map<string, number[]>();
  private readonly maxRequests: number;
  private readonly windowMs: number;
  private readonly now: () => number;

  constructor(maxRequests = 25, windowMs = 60_000, now: () => number = () => Date.now()) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.now = now;
  }

  allow(key: string): boolean {
    const current = this.now();
    const cutoff = current - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((ts) => ts > cutoff);
    if (recent.length >= this.maxRequests) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(current);
    this.hits.set(key, recent);
    if (this.hits.size > 1000) {
      for (const [k, list] of this.hits.entries()) {
        if (list.every((ts) => ts <= cutoff)) {
          this.hits.delete(k);
        }
      }
    }
    return true;
  }
}

export class LocalAuthStore {
  private readonly usersByEmail = new Map<string, StoredUserRecord>();
  private readonly usersById = new Map<string, StoredUserRecord>();
  private readonly revokedJti = new Map<string, number>();
  private readonly dataFilePath: string | null;
  private readonly signingKey: Buffer;
  private readonly ttlSeconds: number;
  private readonly now: () => number;

  constructor(options: AuthStoreOptions = {}) {
    this.dataFilePath = options.dataFilePath ? path.resolve(options.dataFilePath) : null;
    const secret = (options.signingSecret ?? '').trim();
    this.signingKey = secret
      ? crypto.createHash('sha256').update(secret).digest()
      : crypto.randomBytes(32);
    this.ttlSeconds = options.ttlSeconds ?? SESSION_TTL_SECONDS;
    this.now = options.now ?? (() => Date.now());
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    if (!this.dataFilePath) return;
    try {
      if (!fs.existsSync(this.dataFilePath)) return;
      const raw = fs.readFileSync(this.dataFilePath, 'utf8');
      const parsed = JSON.parse(raw) as unknown;
      if (!Array.isArray(parsed)) return;
      for (const item of parsed) {
        if (
          item &&
          typeof item === 'object' &&
          typeof (item as StoredUserRecord).id === 'string' &&
          typeof (item as StoredUserRecord).email === 'string' &&
          typeof (item as StoredUserRecord).saltHex === 'string' &&
          typeof (item as StoredUserRecord).hashHex === 'string' &&
          typeof (item as StoredUserRecord).createdAt === 'string'
        ) {
          const rec = item as StoredUserRecord;
          const cleanEmail = rec.email.trim().toLowerCase();
          const hydrated: StoredUserRecord = {
            ...rec,
            email: cleanEmail,
            isBanned: Boolean(rec.isBanned),
          };
          this.usersByEmail.set(cleanEmail, hydrated);
          this.usersById.set(rec.id, hydrated);
        }
      }
    } catch {
      // Ignore corrupt or unreadable store file and start clean in memory
    }
  }

  private persistToDisk(): void {
    if (!this.dataFilePath) return;
    const dir = path.dirname(this.dataFilePath);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const records = Array.from(this.usersByEmail.values());
    const tmpPath = `${this.dataFilePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(records, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpPath, this.dataFilePath);
  }

  private pruneRevoked(): void {
    const nowSec = Math.floor(this.now() / 1000);
    for (const [jti, exp] of this.revokedJti.entries()) {
      if (exp <= nowSec) {
        this.revokedJti.delete(jti);
      }
    }
  }

  private toPublicUser(rec: StoredUserRecord): PublicAuthUser {
    return {
      id: rec.id,
      email: rec.email,
      created_at: rec.createdAt,
    };
  }

  private issueSession(rec: StoredUserRecord): IssuedAuthSession {
    const iat = Math.floor(this.now() / 1000);
    const exp = iat + this.ttlSeconds;
    const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload: TokenPayload = {
      sub: rec.id,
      email: rec.email,
      jti: crypto.randomUUID(),
      iat,
      exp,
    };
    const encodedPayload = toBase64Url(JSON.stringify(payload));
    const signingInput = `${header}.${encodedPayload}`;
    const signature = toBase64Url(
      crypto.createHmac('sha256', this.signingKey).update(signingInput).digest()
    );
    return {
      access_token: `${signingInput}.${signature}`,
      token_type: 'bearer',
      expires_at: exp,
      user: this.toPublicUser(rec),
    };
  }

  private parseAndVerifyToken(token: string): TokenPayload | null {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, encodedPayload, encodedSig] = parts;
    const signingInput = `${header}.${encodedPayload}`;
    const expectedSig = crypto
      .createHmac('sha256', this.signingKey)
      .update(signingInput)
      .digest();
    const providedSig = fromBase64Url(encodedSig);
    if (!providedSig || providedSig.length !== expectedSig.length) return null;
    if (!crypto.timingSafeEqual(providedSig, expectedSig)) return null;

    const payloadBuf = fromBase64Url(encodedPayload);
    if (!payloadBuf) return null;
    try {
      const payload = JSON.parse(payloadBuf.toString('utf8')) as Partial<TokenPayload>;
      if (
        typeof payload.sub !== 'string' ||
        typeof payload.email !== 'string' ||
        typeof payload.jti !== 'string' ||
        typeof payload.iat !== 'number' ||
        typeof payload.exp !== 'number'
      ) {
        return null;
      }
      const nowSec = Math.floor(this.now() / 1000);
      if (payload.exp <= nowSec) return null;
      this.pruneRevoked();
      if (this.revokedJti.has(payload.jti)) return null;
      return payload as TokenPayload;
    } catch {
      return null;
    }
  }

  async signUp(rawEmail: unknown, rawPassword: unknown): Promise<AuthActionResult> {
    const email = normalizeAndValidateEmail(rawEmail);
    if (!email) {
      return { ok: false, status: 400, error: 'Invalid email' };
    }
    const pw = validateRawPassword(rawPassword, true);
    if (!pw.valid) {
      return { ok: false, status: 400, error: pw.error };
    }
    if (this.usersByEmail.has(email)) {
      return { ok: false, status: 409, error: 'User already registered' };
    }

    const { saltHex, hashHex } = await hashPassword(pw.password);
    // Re-check after async scrypt in case two identical signups raced
    if (this.usersByEmail.has(email)) {
      return { ok: false, status: 409, error: 'User already registered' };
    }

    const record: StoredUserRecord = {
      id: crypto.randomUUID(),
      email,
      saltHex,
      hashHex,
      createdAt: new Date(this.now()).toISOString(),
      isBanned: false,
    };
    this.usersByEmail.set(email, record);
    this.usersById.set(record.id, record);
    try {
      this.persistToDisk();
    } catch {
      // Non-fatal in read-only containers; user stays active in memory
    }

    return {
      ok: true,
      status: 201,
      session: this.issueSession(record),
    };
  }

  async signIn(
    rawEmail: unknown,
    rawPassword: unknown,
    superAdminEmail?: string
  ): Promise<AuthActionResult> {
    const email = normalizeAndValidateEmail(rawEmail);
    if (!email) {
      return { ok: false, status: 400, error: 'Invalid email' };
    }
    const pw = validateRawPassword(rawPassword, false);
    if (!pw.valid) {
      return { ok: false, status: 401, error: 'Invalid login credentials' };
    }

    const record = this.usersByEmail.get(email);
    if (!record) {
      // Run dummy scrypt to keep response timing consistent with existing users
      await hashPassword(pw.password, DUMMY_SALT_HEX);
      return { ok: false, status: 401, error: 'Invalid login credentials' };
    }

    const matched = await verifyPassword(pw.password, record.saltHex, record.hashHex);
    if (!matched) {
      return { ok: false, status: 401, error: 'Invalid login credentials' };
    }

    const cleanAdmin = (superAdminEmail ?? '').trim().toLowerCase();
    const isProtectedAdmin = Boolean(cleanAdmin) && record.email === cleanAdmin;
    if (record.isBanned && !isProtectedAdmin) {
      return { ok: false, status: 403, error: 'account_banned' };
    }

    return {
      ok: true,
      status: 200,
      session: this.issueSession(record),
    };
  }

  verifyAccessToken(token: string, options?: { allowBanned?: boolean; superAdminEmail?: string }): PublicAuthUser | null {
    const payload = this.parseAndVerifyToken(token);
    if (!payload) return null;
    const record = this.usersById.get(payload.sub);
    if (!record || record.email !== payload.email) return null;
    const cleanAdmin = (options?.superAdminEmail ?? '').trim().toLowerCase();
    const isProtectedAdmin = Boolean(cleanAdmin) && record.email === cleanAdmin;
    if (!options?.allowBanned && record.isBanned && !isProtectedAdmin) return null;
    return this.toPublicUser(record);
  }

  getProfileById(userId: string): PublicProfileRecord | null {
    const rec = this.usersById.get(userId);
    if (!rec) return null;
    return {
      id: rec.id,
      email: rec.email,
      is_banned: Boolean(rec.isBanned),
      created_at: rec.createdAt,
    };
  }

  listProfiles(): PublicProfileRecord[] {
    return Array.from(this.usersByEmail.values())
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((rec) => ({
        id: rec.id,
        email: rec.email,
        is_banned: Boolean(rec.isBanned),
        created_at: rec.createdAt,
      }));
  }

  setUserBanned(
    userId: string,
    isBanned: boolean,
    superAdminEmail: string
  ): { ok: true; profile: PublicProfileRecord } | { ok: false; status: number; error: string } {
    const rec = this.usersById.get(userId);
    if (!rec) {
      return { ok: false, status: 404, error: 'User not found' };
    }
    const cleanAdmin = superAdminEmail.trim().toLowerCase();
    if (cleanAdmin && rec.email === cleanAdmin && isBanned) {
      return { ok: false, status: 400, error: 'Cannot ban Super Admin account' };
    }
    rec.isBanned = Boolean(isBanned);
    try {
      this.persistToDisk();
    } catch {
      // Non-fatal in read-only containers
    }
    return {
      ok: true,
      profile: {
        id: rec.id,
        email: rec.email,
        is_banned: Boolean(rec.isBanned),
        created_at: rec.createdAt,
      },
    };
  }

  async verifyPasswordForUserId(userId: string, rawPassword: unknown): Promise<boolean> {
    const pw = validateRawPassword(rawPassword, false);
    const rec = this.usersById.get(userId);
    if (!pw.valid || !rec) {
      await hashPassword(pw.valid ? pw.password : 'dummy-password-check', DUMMY_SALT_HEX);
      return false;
    }
    return verifyPassword(pw.password, rec.saltHex, rec.hashHex);
  }

  revokeAccessToken(token: string): boolean {
    const payload = this.parseAndVerifyToken(token);
    if (!payload) return false;
    this.revokedJti.set(payload.jti, payload.exp);
    return true;
  }
}
