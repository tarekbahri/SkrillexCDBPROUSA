import {
  base64UrlDecode,
  base64UrlEncode,
  classifyWebAuthnError,
  inferBiometricHintFromUA,
  normalizeDeviceLabel,
  parseAuthenticatorData,
  toArrayBuffer,
  verifyAssertionWithWebCrypto,
  verifyClientDataJson,
  type BiometricErrorCode,
  type BiometricKindHint,
} from './biometricHelpers';
import { getActiveSupabaseClient, getAuthProviderMode, getInMemoryLocalToken } from './supabaseClient';

export {
  base64UrlDecode,
  base64UrlEncode,
  classifyWebAuthnError,
  derToP1363Signature,
  inferBiometricHintFromUA,
  normalizeDeviceLabel,
  parseAuthenticatorData,
  verifyAssertionWithWebCrypto,
  verifyClientDataJson,
  type BiometricErrorCode,
  type BiometricKindHint,
  type ParsedAuthenticatorData,
} from './biometricHelpers';

export interface AdminBiometricDevice {
  id: string;
  credentialId: string;
  deviceLabel: string;
  hint: BiometricKindHint;
  algorithm: number;
  createdAt: string;
  lastUsedAt: string | null;
  /** Present in browser metadata for Web Crypto assertion checks when no /api backend is attached. */
  publicKeySpki?: string;
}

export interface BiometricEnvironmentInfo {
  supported: boolean;
  secureContext: boolean;
  inIframe: boolean;
  platformAvailable: boolean;
  hint: BiometricKindHint;
  suggestedLabel: string;
}

export interface BiometricActionResult<T = void> {
  ok: boolean;
  data?: T;
  errorCode?: BiometricErrorCode;
}

const LOCAL_DEVICE_CACHE_PREFIX = 'cdbpro.admin.biometric.devices.v1:';
const MAX_DEVICES_PER_ADMIN = 12;

export async function detectBiometricEnvironment(): Promise<BiometricEnvironmentInfo> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      supported: false,
      secureContext: false,
      inIframe: false,
      platformAvailable: false,
      hint: 'biometric',
      suggestedLabel: 'Trusted Device',
    };
  }
  const { hint, suggestedLabel } = inferBiometricHintFromUA(
    navigator.userAgent || '',
    navigator.maxTouchPoints || 0
  );
  const secureContext = Boolean(window.isSecureContext);
  let inIframe = false;
  try {
    inIframe = window.self !== window.top;
  } catch {
    inIframe = true;
  }
  const supported =
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator.credentials?.create === 'function' &&
    typeof navigator.credentials?.get === 'function';

  let platformAvailable = false;
  if (
    supported &&
    secureContext &&
    typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function'
  ) {
    try {
      platformAvailable =
        await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    } catch {
      platformAvailable = false;
    }
  }

  return {
    supported,
    secureContext,
    inIframe,
    platformAvailable,
    hint,
    suggestedLabel,
  };
}

function getCacheKey(adminEmail: string): string {
  return `${LOCAL_DEVICE_CACHE_PREFIX}${adminEmail.trim().toLowerCase()}`;
}

function readBrowserDeviceRegistry(adminEmail: string): AdminBiometricDevice[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getCacheKey(adminEmail));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is AdminBiometricDevice =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as AdminBiometricDevice).id === 'string' &&
        typeof (item as AdminBiometricDevice).credentialId === 'string' &&
        typeof (item as AdminBiometricDevice).deviceLabel === 'string'
    );
  } catch {
    return [];
  }
}

function writeBrowserDeviceRegistry(adminEmail: string, devices: AdminBiometricDevice[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getCacheKey(adminEmail),
      JSON.stringify(devices.slice(0, MAX_DEVICES_PER_ADMIN))
    );
  } catch {
    // Ignore private-browsing storage errors
  }
}

function isSupabaseMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = (error.code ?? '').trim();
  const msg = (error.message ?? '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    (msg.includes('relation') && msg.includes('does not exist')) ||
    msg.includes('could not find the table')
  );
}

function localAuthHeaders(): Record<string, string> {
  const token = getInMemoryLocalToken();
  return token
    ? {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      }
    : {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      };
}

export async function listAdminBiometricDevices(
  adminEmail: string
): Promise<BiometricActionResult<AdminBiometricDevice[]>> {
  const mode = getAuthProviderMode();
  if (mode === 'local') {
    try {
      const res = await fetch('/api/admin/biometric/devices', {
        method: 'GET',
        headers: localAuthHeaders(),
        cache: 'no-store',
      });
      if (!res.ok) {
        return { ok: false, data: [], errorCode: 'generic' };
      }
      const body = (await res.json()) as { devices?: AdminBiometricDevice[] };
      return { ok: true, data: Array.isArray(body.devices) ? body.devices : [] };
    } catch {
      return { ok: false, data: [], errorCode: 'network_error' };
    }
  }

  const localDevices = readBrowserDeviceRegistry(adminEmail);
  const client = getActiveSupabaseClient();
  if (mode === 'supabase' && client) {
    try {
      const { data, error } = await client
        .from('admin_biometric_devices')
        .select('id, credential_id, device_label, biometric_hint, algorithm, public_key_spki, created_at, last_used_at')
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        const mapped: AdminBiometricDevice[] = data.map((row) => ({
          id: String(row.id),
          credentialId: String(row.credential_id),
          deviceLabel: String(row.device_label),
          hint:
            row.biometric_hint === 'face' || row.biometric_hint === 'fingerprint'
              ? row.biometric_hint
              : 'biometric',
          algorithm: typeof row.algorithm === 'number' ? row.algorithm : -7,
          publicKeySpki:
            typeof row.public_key_spki === 'string' && row.public_key_spki
              ? row.public_key_spki
              : undefined,
          createdAt: String(row.created_at ?? new Date().toISOString()),
          lastUsedAt: row.last_used_at ? String(row.last_used_at) : null,
        }));
        writeBrowserDeviceRegistry(adminEmail, mapped);
        return { ok: true, data: mapped };
      }
      if (error && !isSupabaseMissingTableError(error)) {
        return { ok: true, data: localDevices };
      }
    } catch {
      return { ok: true, data: localDevices };
    }
  }
  return { ok: true, data: localDevices };
}

export async function registerAdminBiometricDevice(params: {
  adminId: string;
  adminEmail: string;
  customLabel?: string;
}): Promise<BiometricActionResult<AdminBiometricDevice>> {
  const env = await detectBiometricEnvironment();
  if (!env.secureContext) {
    return { ok: false, errorCode: 'insecure_context' };
  }
  if (!env.supported) {
    return { ok: false, errorCode: 'unsupported' };
  }

  const mode = getAuthProviderMode();
  const label = normalizeDeviceLabel(params.customLabel, env.suggestedLabel);
  const existingRes = await listAdminBiometricDevices(params.adminEmail);
  const existingDevices = existingRes.data ?? [];

  let challengeB64 = '';
  let challengeToken = '';
  if (mode === 'local') {
    try {
      const chRes = await fetch('/api/admin/biometric/challenge', {
        method: 'POST',
        headers: localAuthHeaders(),
        cache: 'no-store',
        body: JSON.stringify({ purpose: 'register' }),
      });
      if (!chRes.ok) return { ok: false, errorCode: 'generic' };
      const chData = (await chRes.json()) as { challenge?: string; challengeId?: string };
      if (!chData.challenge || !chData.challengeId) {
        return { ok: false, errorCode: 'generic' };
      }
      challengeB64 = chData.challenge;
      challengeToken = chData.challengeId;
    } catch {
      return { ok: false, errorCode: 'network_error' };
    }
  } else {
    const rand = new Uint8Array(32);
    window.crypto.getRandomValues(rand);
    challengeB64 = base64UrlEncode(rand);
  }

  const rpId = window.location.hostname;
  const userIdBytes = new TextEncoder().encode(params.adminId.slice(0, 64));

  let credential: PublicKeyCredential | null = null;
  try {
    credential = (await navigator.credentials.create({
      publicKey: {
        challenge: toArrayBuffer(base64UrlDecode(challengeB64)),
        rp: {
          name: 'CDBPRO Admin',
          id: rpId,
        },
        user: {
          id: toArrayBuffer(userIdBytes),
          name: params.adminEmail.trim().toLowerCase(),
          displayName: 'CDBPRO Owner',
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 }, // ES256 (iPhone Face ID & Android Fingerprint)
          { type: 'public-key', alg: -257 }, // RS256 fallback
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        excludeCredentials: existingDevices.map((d) => ({
          type: 'public-key' as const,
          id: toArrayBuffer(base64UrlDecode(d.credentialId)),
          transports: ['internal' as const],
        })),
        timeout: 60_000,
        attestation: 'none',
      },
    })) as PublicKeyCredential | null;
  } catch (err) {
    return { ok: false, errorCode: classifyWebAuthnError(err, env.inIframe) };
  }

  if (!credential) {
    return { ok: false, errorCode: 'cancelled' };
  }

  const attestation = credential.response as AuthenticatorAttestationResponse & {
    getPublicKey?: () => ArrayBuffer | null;
    getPublicKeyAlgorithm?: () => number;
  };
  const credentialId = base64UrlEncode(credential.rawId);
  const clientDataJSON = base64UrlEncode(attestation.clientDataJSON);
  const publicKeyBuf =
    typeof attestation.getPublicKey === 'function' ? attestation.getPublicKey() : null;
  const algorithm =
    typeof attestation.getPublicKeyAlgorithm === 'function'
      ? attestation.getPublicKeyAlgorithm()
      : -7;
  const publicKeySpki = publicKeyBuf ? base64UrlEncode(publicKeyBuf) : '';

  if (mode === 'local') {
    try {
      const saveRes = await fetch('/api/admin/biometric/register', {
        method: 'POST',
        headers: localAuthHeaders(),
        cache: 'no-store',
        body: JSON.stringify({
          challengeId: challengeToken,
          credentialId,
          deviceLabel: label,
          hint: env.hint,
          clientDataJSON,
          publicKeySpki,
          algorithm,
          origin: window.location.origin,
        }),
      });
      if (!saveRes.ok) {
        return {
          ok: false,
          errorCode: saveRes.status === 409 ? 'already_registered' : 'invalid_assertion',
        };
      }
      const body = (await saveRes.json()) as { device?: AdminBiometricDevice };
      if (!body.device) return { ok: false, errorCode: 'generic' };
      return { ok: true, data: body.device };
    } catch {
      return { ok: false, errorCode: 'network_error' };
    }
  }

  // Verify registration clientDataJSON locally before saving
  const okClient = verifyClientDataJson(new Uint8Array(attestation.clientDataJSON), {
    type: 'webauthn.create',
    challenge: challengeB64,
    origin: window.location.origin,
  });
  if (!okClient) {
    return { ok: false, errorCode: 'invalid_assertion' };
  }

  const created: AdminBiometricDevice = {
    id:
      typeof window.crypto.randomUUID === 'function'
        ? window.crypto.randomUUID()
        : `dev-${Date.now()}`,
    credentialId,
    deviceLabel: label,
    hint: env.hint,
    algorithm,
    publicKeySpki: publicKeySpki || undefined,
    createdAt: new Date().toISOString(),
    lastUsedAt: null,
  };

  const nextList = [created, ...existingDevices.filter((d) => d.credentialId !== credentialId)];
  writeBrowserDeviceRegistry(params.adminEmail, nextList);

  const client = getActiveSupabaseClient();
  if (mode === 'supabase' && client) {
    try {
      const { data } = await client
        .from('admin_biometric_devices')
        .insert({
          admin_id: params.adminId,
          admin_email: params.adminEmail.trim().toLowerCase(),
          credential_id: credentialId,
          device_label: label,
          biometric_hint: env.hint,
          algorithm,
          public_key_spki: publicKeySpki || '',
        })
        .select('id, created_at')
        .maybeSingle();
      if (data?.id) {
        created.id = String(data.id);
        if (data.created_at) created.createdAt = String(data.created_at);
        writeBrowserDeviceRegistry(params.adminEmail, [
          created,
          ...existingDevices.filter((d) => d.credentialId !== credentialId),
        ]);
      }
    } catch {
      // Optional table sync: local non-secret credential metadata remains usable on this device
    }
  }

  return { ok: true, data: created };
}

export async function verifyAdminBiometric(params: {
  adminEmail: string;
}): Promise<BiometricActionResult<{ deviceLabel: string }>> {
  const env = await detectBiometricEnvironment();
  if (!env.secureContext) {
    return { ok: false, errorCode: 'insecure_context' };
  }
  if (!env.supported) {
    return { ok: false, errorCode: 'unsupported' };
  }

  const devicesRes = await listAdminBiometricDevices(params.adminEmail);
  const devices = devicesRes.data ?? [];
  if (devices.length === 0) {
    return { ok: false, errorCode: 'no_devices' };
  }

  const mode = getAuthProviderMode();
  let challengeB64 = '';
  let challengeToken = '';
  if (mode === 'local') {
    try {
      const chRes = await fetch('/api/admin/biometric/challenge', {
        method: 'POST',
        headers: localAuthHeaders(),
        cache: 'no-store',
        body: JSON.stringify({ purpose: 'verify' }),
      });
      if (!chRes.ok) return { ok: false, errorCode: 'generic' };
      const chData = (await chRes.json()) as { challenge?: string; challengeId?: string };
      if (!chData.challenge || !chData.challengeId) {
        return { ok: false, errorCode: 'generic' };
      }
      challengeB64 = chData.challenge;
      challengeToken = chData.challengeId;
    } catch {
      return { ok: false, errorCode: 'network_error' };
    }
  } else {
    const rand = new Uint8Array(32);
    window.crypto.getRandomValues(rand);
    challengeB64 = base64UrlEncode(rand);
  }

  let assertion: PublicKeyCredential | null = null;
  try {
    assertion = (await navigator.credentials.get({
      publicKey: {
        challenge: toArrayBuffer(base64UrlDecode(challengeB64)),
        rpId: window.location.hostname,
        allowCredentials: devices.map((d) => ({
          type: 'public-key' as const,
          id: toArrayBuffer(base64UrlDecode(d.credentialId)),
          transports: ['internal' as const],
        })),
        userVerification: 'required',
        timeout: 60_000,
      },
    })) as PublicKeyCredential | null;
  } catch (err) {
    return { ok: false, errorCode: classifyWebAuthnError(err, env.inIframe) };
  }

  if (!assertion) {
    return { ok: false, errorCode: 'cancelled' };
  }

  const response = assertion.response as AuthenticatorAssertionResponse;
  const credentialId = base64UrlEncode(assertion.rawId);

  if (mode === 'local') {
    try {
      const verifyRes = await fetch('/api/admin/biometric/verify', {
        method: 'POST',
        headers: localAuthHeaders(),
        cache: 'no-store',
        body: JSON.stringify({
          challengeId: challengeToken,
          credentialId,
          authenticatorData: base64UrlEncode(response.authenticatorData),
          clientDataJSON: base64UrlEncode(response.clientDataJSON),
          signature: base64UrlEncode(response.signature),
          origin: window.location.origin,
          rpId: window.location.hostname,
        }),
      });
      if (!verifyRes.ok) {
        return { ok: false, errorCode: 'invalid_assertion' };
      }
      const body = (await verifyRes.json()) as { deviceLabel?: string };
      return { ok: true, data: { deviceLabel: body.deviceLabel ?? 'Trusted Device' } };
    } catch {
      return { ok: false, errorCode: 'network_error' };
    }
  }

  const matched = devices.find((d) => d.credentialId === credentialId);
  if (!matched) {
    return { ok: false, errorCode: 'invalid_assertion' };
  }

  const authDataBytes = new Uint8Array(response.authenticatorData);
  const clientDataBytes = new Uint8Array(response.clientDataJSON);
  const sigBytes = new Uint8Array(response.signature);

  if (matched.publicKeySpki) {
    const validSig = await verifyAssertionWithWebCrypto({
      authenticatorData: authDataBytes,
      clientDataJSON: clientDataBytes,
      signature: sigBytes,
      publicKeySpki: base64UrlDecode(matched.publicKeySpki),
      algorithm: matched.algorithm,
      expectedChallenge: challengeB64,
      expectedOrigin: window.location.origin,
      expectedRpId: window.location.hostname,
    });
    if (!validSig) {
      return { ok: false, errorCode: 'invalid_assertion' };
    }
  } else {
    const okClient = verifyClientDataJson(clientDataBytes, {
      type: 'webauthn.get',
      challenge: challengeB64,
      origin: window.location.origin,
    });
    const parsed = parseAuthenticatorData(authDataBytes);
    if (!okClient || !parsed || !parsed.userPresent || !parsed.userVerified) {
      return { ok: false, errorCode: 'invalid_assertion' };
    }
  }

  const nowIso = new Date().toISOString();
  writeBrowserDeviceRegistry(
    params.adminEmail,
    devices.map((d) => (d.id === matched.id ? { ...d, lastUsedAt: nowIso } : d))
  );

  const client = getActiveSupabaseClient();
  if (mode === 'supabase' && client) {
    try {
      await client
        .from('admin_biometric_devices')
        .update({ last_used_at: nowIso })
        .eq('credential_id', credentialId);
    } catch {
      // Non-fatal timestamp update
    }
  }

  return { ok: true, data: { deviceLabel: matched.deviceLabel } };
}

export async function removeAdminBiometricDevice(params: {
  adminEmail: string;
  deviceId: string;
  credentialId: string;
}): Promise<BiometricActionResult> {
  const mode = getAuthProviderMode();
  if (mode === 'local') {
    try {
      const res = await fetch(
        `/api/admin/biometric/devices/${encodeURIComponent(params.deviceId)}`,
        {
          method: 'DELETE',
          headers: localAuthHeaders(),
          cache: 'no-store',
        }
      );
      return res.ok ? { ok: true } : { ok: false, errorCode: 'generic' };
    } catch {
      return { ok: false, errorCode: 'network_error' };
    }
  }

  const existing = readBrowserDeviceRegistry(params.adminEmail);
  writeBrowserDeviceRegistry(
    params.adminEmail,
    existing.filter((d) => d.id !== params.deviceId && d.credentialId !== params.credentialId)
  );

  const client = getActiveSupabaseClient();
  if (mode === 'supabase' && client) {
    try {
      await client
        .from('admin_biometric_devices')
        .delete()
        .eq('credential_id', params.credentialId);
    } catch {
      // Local device list already updated
    }
  }
  return { ok: true };
}
