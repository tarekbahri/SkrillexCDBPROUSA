export type BiometricKindHint = 'face' | 'fingerprint' | 'biometric';

export type BiometricErrorCode =
  | 'unsupported'
  | 'insecure_context'
  | 'iframe_blocked'
  | 'cancelled'
  | 'already_registered'
  | 'no_devices'
  | 'invalid_assertion'
  | 'network_error'
  | 'generic';

export interface ParsedAuthenticatorData {
  rpIdHash: Uint8Array;
  flags: number;
  userPresent: boolean;
  userVerified: boolean;
  signCount: number;
}

const MAX_DEVICE_LABEL_LENGTH = 60;

export function base64UrlEncode(input: ArrayBuffer | Uint8Array): string {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlDecode(encoded: string): Uint8Array {
  const clean = encoded.trim().replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (clean.length % 4)) % 4;
  const padded = clean + '='.repeat(padLen);
  if (typeof atob === 'function') {
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  }
  return new Uint8Array(Buffer.from(padded, 'base64'));
}

export function normalizeDeviceLabel(raw: string | null | undefined, fallback: string): string {
  const cleaned = (raw ?? '')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const base = cleaned || fallback.trim() || 'Trusted Device';
  return base.slice(0, MAX_DEVICE_LABEL_LENGTH);
}

export function inferBiometricHintFromUA(
  userAgent: string,
  maxTouchPoints = 0
): {
  hint: BiometricKindHint;
  suggestedLabel: string;
} {
  const ua = (userAgent || '').toLowerCase();
  if (/iphone/.test(ua)) {
    return { hint: 'face', suggestedLabel: 'iPhone (Face ID)' };
  }
  if (/ipad/.test(ua) || (/macintosh/.test(ua) && maxTouchPoints > 1)) {
    return { hint: 'face', suggestedLabel: 'iPad (Face ID / Touch ID)' };
  }
  if (/huawei|honor|harmonyos|hmscore/.test(ua)) {
    return { hint: 'fingerprint', suggestedLabel: 'Huawei (Fingerprint)' };
  }
  if (/samsung|sm-/.test(ua)) {
    return { hint: 'fingerprint', suggestedLabel: 'Samsung (Fingerprint)' };
  }
  if (/android/.test(ua)) {
    return { hint: 'fingerprint', suggestedLabel: 'Android (Fingerprint)' };
  }
  if (/macintosh|mac os x/.test(ua)) {
    return { hint: 'fingerprint', suggestedLabel: 'Mac (Touch ID)' };
  }
  if (/windows/.test(ua)) {
    return { hint: 'biometric', suggestedLabel: 'Windows Hello' };
  }
  return { hint: 'biometric', suggestedLabel: 'Trusted Device' };
}

export function classifyWebAuthnError(err: unknown, inIframe = false): BiometricErrorCode {
  if (!err || typeof err !== 'object') return 'generic';
  const name = String((err as { name?: unknown }).name ?? '');
  const message = String((err as { message?: unknown }).message ?? '').toLowerCase();

  if (name === 'NotAllowedError') {
    if (
      inIframe ||
      message.includes('publickey-credentials') ||
      message.includes('permissions policy') ||
      message.includes('cross-origin') ||
      message.includes('feature is not enabled')
    ) {
      return 'iframe_blocked';
    }
    return 'cancelled';
  }
  if (name === 'SecurityError') {
    return inIframe ? 'iframe_blocked' : 'insecure_context';
  }
  if (name === 'InvalidStateError') {
    return 'already_registered';
  }
  if (name === 'NotSupportedError') {
    return 'unsupported';
  }
  if (name === 'AbortError') {
    return 'cancelled';
  }
  if (message.includes('fetch') || message.includes('network')) {
    return 'network_error';
  }
  return 'generic';
}

export function parseAuthenticatorData(data: Uint8Array): ParsedAuthenticatorData | null {
  if (data.length < 37) return null;
  const rpIdHash = data.slice(0, 32);
  const flags = data[32];
  const signCount =
    ((data[33] << 24) | (data[34] << 16) | (data[35] << 8) | data[36]) >>> 0;
  return {
    rpIdHash,
    flags,
    userPresent: (flags & 0x01) !== 0,
    userVerified: (flags & 0x04) !== 0,
    signCount,
  };
}

export function verifyClientDataJson(
  rawBytes: Uint8Array,
  expected: {
    type: 'webauthn.create' | 'webauthn.get';
    challenge: string;
    origin: string;
  }
): boolean {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(rawBytes);
    const parsed = JSON.parse(text) as {
      type?: unknown;
      challenge?: unknown;
      origin?: unknown;
    };
    return (
      parsed.type === expected.type &&
      parsed.challenge === expected.challenge &&
      parsed.origin === expected.origin
    );
  } catch {
    return false;
  }
}

/**
 * Converts an ASN.1 DER encoded ECDSA signature (returned by WebAuthn authenticators)
 * into IEEE P1363 raw (r || s) format expected by Web Crypto `crypto.subtle.verify`.
 */
export function derToP1363Signature(der: Uint8Array, componentBytes = 32): Uint8Array | null {
  if (der.length < 8 || der[0] !== 0x30) return null;
  let offset = 1;
  let seqLen = der[offset++];
  if (seqLen & 0x80) {
    const lenBytes = seqLen & 0x7f;
    if (lenBytes === 0 || lenBytes > 2 || offset + lenBytes > der.length) return null;
    seqLen = 0;
    for (let i = 0; i < lenBytes; i += 1) {
      seqLen = (seqLen << 8) | der[offset++];
    }
  }
  if (offset + seqLen !== der.length) return null;

  const readInt = (): Uint8Array | null => {
    if (offset >= der.length || der[offset++] !== 0x02) return null;
    if (offset >= der.length) return null;
    let len = der[offset++];
    if (len & 0x80) {
      const lenBytes = len & 0x7f;
      if (lenBytes !== 1 || offset >= der.length) return null;
      len = der[offset++];
    }
    if (len === 0 || offset + len > der.length) return null;
    let slice = der.slice(offset, offset + len);
    offset += len;
    while (slice.length > componentBytes && slice[0] === 0x00) {
      slice = slice.slice(1);
    }
    if (slice.length > componentBytes) return null;
    const out = new Uint8Array(componentBytes);
    out.set(slice, componentBytes - slice.length);
    return out;
  };

  const r = readInt();
  const s = readInt();
  if (!r || !s || offset !== der.length) return null;

  const combined = new Uint8Array(componentBytes * 2);
  combined.set(r, 0);
  combined.set(s, componentBytes);
  return combined;
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

export async function verifyAssertionWithWebCrypto(params: {
  authenticatorData: Uint8Array;
  clientDataJSON: Uint8Array;
  signature: Uint8Array;
  publicKeySpki: Uint8Array;
  algorithm: number;
  expectedChallenge: string;
  expectedOrigin: string;
  expectedRpId: string;
}): Promise<boolean> {
  if (typeof globalThis.crypto?.subtle === 'undefined') return false;
  const okClient = verifyClientDataJson(params.clientDataJSON, {
    type: 'webauthn.get',
    challenge: params.expectedChallenge,
    origin: params.expectedOrigin,
  });
  if (!okClient) return false;

  const parsedAuth = parseAuthenticatorData(params.authenticatorData);
  if (!parsedAuth || !parsedAuth.userPresent || !parsedAuth.userVerified) {
    return false;
  }

  const subtle = globalThis.crypto.subtle;
  const expectedRpHash = new Uint8Array(
    await subtle.digest('SHA-256', toArrayBuffer(new TextEncoder().encode(params.expectedRpId)))
  );
  if (!bytesEqual(parsedAuth.rpIdHash, expectedRpHash)) {
    return false;
  }

  const clientHash = new Uint8Array(
    await subtle.digest('SHA-256', toArrayBuffer(params.clientDataJSON))
  );
  const signedData = new Uint8Array(params.authenticatorData.length + clientHash.length);
  signedData.set(params.authenticatorData, 0);
  signedData.set(clientHash, params.authenticatorData.length);

  try {
    if (params.algorithm === -7) {
      const p1363 = derToP1363Signature(params.signature, 32);
      if (!p1363) return false;
      const key = await subtle.importKey(
        'spki',
        toArrayBuffer(params.publicKeySpki),
        { name: 'ECDSA', namedCurve: 'P-256' },
        false,
        ['verify']
      );
      return await subtle.verify(
        { name: 'ECDSA', hash: 'SHA-256' },
        key,
        toArrayBuffer(p1363),
        toArrayBuffer(signedData)
      );
    }
    if (params.algorithm === -257) {
      const key = await subtle.importKey(
        'spki',
        toArrayBuffer(params.publicKeySpki),
        { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
        false,
        ['verify']
      );
      return await subtle.verify(
        { name: 'RSASSA-PKCS1-v1_5' },
        key,
        toArrayBuffer(params.signature),
        toArrayBuffer(signedData)
      );
    }
  } catch {
    return false;
  }
  return false;
}
