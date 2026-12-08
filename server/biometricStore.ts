import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export type BiometricKindHint = 'face' | 'fingerprint' | 'biometric';

export interface StoredBiometricDevice {
  id: string;
  adminEmail: string;
  credentialId: string;
  deviceLabel: string;
  hint: BiometricKindHint;
  algorithm: number;
  publicKeySpki: string;
  signCount: number;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface PublicBiometricDevice {
  id: string;
  credentialId: string;
  deviceLabel: string;
  hint: BiometricKindHint;
  algorithm: number;
  createdAt: string;
  lastUsedAt: string | null;
}

interface PendingChallenge {
  challenge: string;
  adminEmail: string;
  purpose: 'register' | 'verify';
  expiresAt: number;
}

export interface BiometricStoreOptions {
  dataFilePath?: string;
  challengeTtlMs?: number;
  now?: () => number;
}

const DEFAULT_CHALLENGE_TTL_MS = 2 * 60 * 1000;
const MAX_DEVICES_PER_ADMIN = 12;
const MAX_LABEL_LENGTH = 60;
const MAX_CREDENTIAL_ID_LENGTH = 1024;
const MAX_SPKI_LENGTH = 4096;

function toBase64Url(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(encoded: string): Buffer | null {
  if (typeof encoded !== 'string' || !encoded.trim()) return null;
  const clean = encoded.trim();
  if (!/^[A-Za-z0-9_-]+={0,2}$/.test(clean)) return null;
  const normalized = clean.replace(/-/g, '+').replace(/_/g, '/');
  const pad = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(pad), 'base64');
}

function sanitizeLabel(raw: unknown): string {
  if (typeof raw !== 'string') return 'Trusted Device';
  const cleaned = raw
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return (cleaned || 'Trusted Device').slice(0, MAX_LABEL_LENGTH);
}

function sanitizeHint(raw: unknown): BiometricKindHint {
  if (raw === 'face' || raw === 'fingerprint') return raw;
  return 'biometric';
}

function toPublic(rec: StoredBiometricDevice): PublicBiometricDevice {
  return {
    id: rec.id,
    credentialId: rec.credentialId,
    deviceLabel: rec.deviceLabel,
    hint: rec.hint,
    algorithm: rec.algorithm,
    createdAt: rec.createdAt,
    lastUsedAt: rec.lastUsedAt,
  };
}

function verifyClientData(
  rawB64: string,
  expectedType: 'webauthn.create' | 'webauthn.get',
  expectedChallenge: string,
  expectedOrigin: string
): Buffer | null {
  const buf = fromBase64Url(rawB64);
  if (!buf || buf.length < 16 || buf.length > 4096) return null;
  try {
    const parsed = JSON.parse(buf.toString('utf8')) as {
      type?: unknown;
      challenge?: unknown;
      origin?: unknown;
    };
    if (
      parsed.type !== expectedType ||
      parsed.challenge !== expectedChallenge ||
      typeof parsed.origin !== 'string' ||
      parsed.origin !== expectedOrigin
    ) {
      return null;
    }
    return buf;
  } catch {
    return null;
  }
}

export class AdminBiometricStore {
  private readonly devices = new Map<string, StoredBiometricDevice>();
  private readonly challenges = new Map<string, PendingChallenge>();
  private readonly dataFilePath: string | null;
  private readonly challengeTtlMs: number;
  private readonly now: () => number;

  constructor(options: BiometricStoreOptions = {}) {
    this.dataFilePath = options.dataFilePath ? path.resolve(options.dataFilePath) : null;
    this.challengeTtlMs = options.challengeTtlMs ?? DEFAULT_CHALLENGE_TTL_MS;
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
          typeof (item as StoredBiometricDevice).id === 'string' &&
          typeof (item as StoredBiometricDevice).adminEmail === 'string' &&
          typeof (item as StoredBiometricDevice).credentialId === 'string'
        ) {
          const rec = item as StoredBiometricDevice;
          this.devices.set(rec.id, {
            id: rec.id,
            adminEmail: rec.adminEmail.trim().toLowerCase(),
            credentialId: rec.credentialId,
            deviceLabel: sanitizeLabel(rec.deviceLabel),
            hint: sanitizeHint(rec.hint),
            algorithm: rec.algorithm === -257 ? -257 : -7,
            publicKeySpki: typeof rec.publicKeySpki === 'string' ? rec.publicKeySpki : '',
            signCount: typeof rec.signCount === 'number' && rec.signCount >= 0 ? rec.signCount : 0,
            createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : new Date(this.now()).toISOString(),
            lastUsedAt: typeof rec.lastUsedAt === 'string' ? rec.lastUsedAt : null,
          });
        }
      }
    } catch {
      // Ignore corrupt or unreadable optional file
    }
  }

  private persistToDisk(): void {
    if (!this.dataFilePath) return;
    try {
      const dir = path.dirname(this.dataFilePath);
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      const tmp = `${this.dataFilePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
      const payload = JSON.stringify(Array.from(this.devices.values()), null, 2);
      fs.writeFileSync(tmp, payload, { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(tmp, this.dataFilePath);
    } catch {
      // Non-fatal in read-only containers
    }
  }

  private pruneChallenges(): void {
    const current = this.now();
    for (const [id, item] of this.challenges.entries()) {
      if (item.expiresAt <= current) {
        this.challenges.delete(id);
      }
    }
  }

  issueChallenge(adminEmail: string, purpose: 'register' | 'verify'): {
    challengeId: string;
    challenge: string;
  } {
    this.pruneChallenges();
    if (this.challenges.size > 200) {
      const oldestKey = this.challenges.keys().next().value;
      if (oldestKey) this.challenges.delete(oldestKey);
    }
    const challengeId = crypto.randomUUID();
    const challenge = toBase64Url(crypto.randomBytes(32));
    this.challenges.set(challengeId, {
      challenge,
      adminEmail: adminEmail.trim().toLowerCase(),
      purpose,
      expiresAt: this.now() + this.challengeTtlMs,
    });
    return { challengeId, challenge };
  }

  private consumeChallenge(
    challengeId: unknown,
    adminEmail: string,
    expectedPurpose: 'register' | 'verify'
  ): string | null {
    if (typeof challengeId !== 'string' || !challengeId.trim()) return null;
    this.pruneChallenges();
    const entry = this.challenges.get(challengeId.trim());
    // Always consume immediately to prevent replay attacks
    this.challenges.delete(challengeId.trim());
    if (!entry) return null;
    if (entry.purpose !== expectedPurpose) return null;
    if (entry.adminEmail !== adminEmail.trim().toLowerCase()) return null;
    if (entry.expiresAt <= this.now()) return null;
    return entry.challenge;
  }

  listDevices(adminEmail: string): PublicBiometricDevice[] {
    const clean = adminEmail.trim().toLowerCase();
    return Array.from(this.devices.values())
      .filter((d) => d.adminEmail === clean)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(toPublic);
  }

  registerDevice(input: {
    adminEmail: string;
    challengeId: unknown;
    credentialId: unknown;
    deviceLabel: unknown;
    hint: unknown;
    clientDataJSON: unknown;
    publicKeySpki: unknown;
    algorithm: unknown;
    expectedOrigin: string;
  }): { ok: boolean; status: number; device?: PublicBiometricDevice; error?: string } {
    const cleanEmail = input.adminEmail.trim().toLowerCase();
    const challenge = this.consumeChallenge(input.challengeId, cleanEmail, 'register');
    if (!challenge) {
      return { ok: false, status: 400, error: 'Invalid or expired challenge' };
    }
    if (
      typeof input.credentialId !== 'string' ||
      input.credentialId.length < 16 ||
      input.credentialId.length > MAX_CREDENTIAL_ID_LENGTH ||
      !fromBase64Url(input.credentialId)
    ) {
      return { ok: false, status: 400, error: 'Invalid credential identifier' };
    }
    if (typeof input.clientDataJSON !== 'string') {
      return { ok: false, status: 400, error: 'Missing clientDataJSON' };
    }
    const clientBuf = verifyClientData(
      input.clientDataJSON,
      'webauthn.create',
      challenge,
      input.expectedOrigin
    );
    if (!clientBuf) {
      return { ok: false, status: 400, error: 'Invalid registration payload' };
    }

    const existingForAdmin = Array.from(this.devices.values()).filter(
      (d) => d.adminEmail === cleanEmail
    );
    if (existingForAdmin.some((d) => d.credentialId === input.credentialId)) {
      return { ok: false, status: 409, error: 'Device already registered' };
    }
    if (existingForAdmin.length >= MAX_DEVICES_PER_ADMIN) {
      return { ok: false, status: 400, error: 'Maximum biometric devices reached' };
    }

    const algorithm = input.algorithm === -257 ? -257 : -7;
    if (
      typeof input.publicKeySpki !== 'string' ||
      input.publicKeySpki.length < 32 ||
      input.publicKeySpki.length > MAX_SPKI_LENGTH
    ) {
      return { ok: false, status: 400, error: 'Public key is required' };
    }
    const spkiBuf = fromBase64Url(input.publicKeySpki);
    if (!spkiBuf) {
      return { ok: false, status: 400, error: 'Invalid public key encoding' };
    }
    // Validate the SPKI key parses cleanly with node:crypto before saving
    try {
      crypto.createPublicKey({ key: spkiBuf, format: 'der', type: 'spki' });
    } catch {
      return { ok: false, status: 400, error: 'Unsupported public key format' };
    }

    const record: StoredBiometricDevice = {
      id: crypto.randomUUID(),
      adminEmail: cleanEmail,
      credentialId: input.credentialId.trim(),
      deviceLabel: sanitizeLabel(input.deviceLabel),
      hint: sanitizeHint(input.hint),
      algorithm,
      publicKeySpki: input.publicKeySpki.trim(),
      signCount: 0,
      createdAt: new Date(this.now()).toISOString(),
      lastUsedAt: null,
    };

    this.devices.set(record.id, record);
    this.persistToDisk();
    return { ok: true, status: 201, device: toPublic(record) };
  }

  verifyAssertion(input: {
    adminEmail: string;
    challengeId: unknown;
    credentialId: unknown;
    authenticatorData: unknown;
    clientDataJSON: unknown;
    signature: unknown;
    expectedOrigin: string;
    expectedRpId: string;
  }): { ok: boolean; status: number; deviceLabel?: string; error?: string } {
    const cleanEmail = input.adminEmail.trim().toLowerCase();
    const challenge = this.consumeChallenge(input.challengeId, cleanEmail, 'verify');
    if (!challenge) {
      return { ok: false, status: 401, error: 'Invalid or expired challenge' };
    }
    if (typeof input.credentialId !== 'string' || !input.credentialId.trim()) {
      return { ok: false, status: 401, error: 'Invalid credential' };
    }
    const cleanCredentialId = input.credentialId.trim();

    const record = Array.from(this.devices.values()).find(
      (d) => d.adminEmail === cleanEmail && d.credentialId === cleanCredentialId
    );
    if (!record || !record.publicKeySpki) {
      return { ok: false, status: 401, error: 'Unknown device' };
    }

    if (
      typeof input.authenticatorData !== 'string' ||
      typeof input.clientDataJSON !== 'string' ||
      typeof input.signature !== 'string'
    ) {
      return { ok: false, status: 400, error: 'Incomplete assertion' };
    }

    const clientBuf = verifyClientData(
      input.clientDataJSON,
      'webauthn.get',
      challenge,
      input.expectedOrigin
    );
    if (!clientBuf) {
      return { ok: false, status: 401, error: 'Challenge or origin mismatch' };
    }

    const authDataBuf = fromBase64Url(input.authenticatorData);
    const sigBuf = fromBase64Url(input.signature);
    const spkiBuf = fromBase64Url(record.publicKeySpki);
    if (!authDataBuf || authDataBuf.length < 37 || !sigBuf || !spkiBuf) {
      return { ok: false, status: 401, error: 'Malformed assertion data' };
    }

    // Verify rpIdHash matches SHA-256(expectedRpId)
    const rpIdHash = authDataBuf.subarray(0, 32);
    const expectedRpIdHash = crypto.createHash('sha256').update(input.expectedRpId).digest();
    if (!crypto.timingSafeEqual(rpIdHash, expectedRpIdHash)) {
      return { ok: false, status: 401, error: 'RP ID mismatch' };
    }

    // Require BOTH User Present (UP = 0x01) AND User Verified (UV = 0x04 — fingerprint/Face ID)
    const flags = authDataBuf[32];
    const userPresent = (flags & 0x01) !== 0;
    const userVerified = (flags & 0x04) !== 0;
    if (!userPresent || !userVerified) {
      return { ok: false, status: 401, error: 'Biometric user verification required' };
    }

    const signCount = authDataBuf.readUInt32BE(33);
    if (record.signCount > 0 && signCount > 0 && signCount <= record.signCount) {
      return { ok: false, status: 401, error: 'Authenticator counter anomaly' };
    }

    const clientDataHash = crypto.createHash('sha256').update(clientBuf).digest();
    const signedPayload = Buffer.concat([authDataBuf, clientDataHash]);

    try {
      const publicKey = crypto.createPublicKey({ key: spkiBuf, format: 'der', type: 'spki' });
      const verifier = crypto.createVerify('SHA256');
      verifier.update(signedPayload);
      verifier.end();
      const verified = verifier.verify(publicKey, sigBuf);
      if (!verified) {
        return { ok: false, status: 401, error: 'Signature verification failed' };
      }
    } catch {
      return { ok: false, status: 401, error: 'Signature verification failed' };
    }

    record.signCount = signCount > record.signCount ? signCount : record.signCount;
    record.lastUsedAt = new Date(this.now()).toISOString();
    this.persistToDisk();

    return { ok: true, status: 200, deviceLabel: record.deviceLabel };
  }

  removeDevice(adminEmail: string, deviceId: string): { ok: boolean; status: number; error?: string } {
    const cleanEmail = adminEmail.trim().toLowerCase();
    const existing = this.devices.get(deviceId.trim());
    if (!existing || existing.adminEmail !== cleanEmail) {
      return { ok: false, status: 404, error: 'Device not found' };
    }
    this.devices.delete(existing.id);
    this.persistToDisk();
    return { ok: true, status: 200 };
  }
}
