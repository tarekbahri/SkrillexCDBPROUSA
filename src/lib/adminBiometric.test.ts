import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  base64UrlDecode,
  base64UrlEncode,
  classifyWebAuthnError,
  derToP1363Signature,
  inferBiometricHintFromUA,
  normalizeDeviceLabel,
  parseAuthenticatorData,
  verifyAssertionWithWebCrypto,
  verifyClientDataJson,
} from './biometricHelpers.ts';

test('base64UrlEncode and base64UrlDecode round-trip arbitrary bytes cleanly', () => {
  const bytes = new Uint8Array([0, 1, 2, 250, 251, 252, 253, 254, 255, 62, 63]);
  const encoded = base64UrlEncode(bytes);
  assert.equal(encoded.includes('+'), false);
  assert.equal(encoded.includes('/'), false);
  assert.equal(encoded.includes('='), false);
  assert.deepEqual(base64UrlDecode(encoded), bytes);
});

test('inferBiometricHintFromUA maps iPhone to face and Huawei/Android to fingerprint', () => {
  const iphone = inferBiometricHintFromUA(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15'
  );
  assert.equal(iphone.hint, 'face');
  assert.match(iphone.suggestedLabel, /iPhone/i);

  const huawei = inferBiometricHintFromUA(
    'Mozilla/5.0 (Linux; Android 12; HUAWEI NOH-NX9) AppleWebKit/537.36 Chrome/120.0'
  );
  assert.equal(huawei.hint, 'fingerprint');
  assert.match(huawei.suggestedLabel, /Huawei/i);

  const android = inferBiometricHintFromUA(
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/124.0'
  );
  assert.equal(android.hint, 'fingerprint');
});

test('normalizeDeviceLabel strips control characters and clamps length', () => {
  assert.equal(normalizeDeviceLabel('  Huawei\t\nMate  ', 'Fallback'), 'Huawei Mate');
  assert.equal(normalizeDeviceLabel('   ', 'iPhone (Face ID)'), 'iPhone (Face ID)');
  assert.equal(normalizeDeviceLabel('A'.repeat(120), 'Fallback').length, 60);
});

test('classifyWebAuthnError maps iframe policy, cancellation, duplicate, and unsupported errors', () => {
  assert.equal(classifyWebAuthnError({ name: 'NotAllowedError', message: 'User cancelled' }, false), 'cancelled');
  assert.equal(
    classifyWebAuthnError({ name: 'NotAllowedError', message: 'publickey-credentials-get not enabled' }, false),
    'iframe_blocked'
  );
  assert.equal(classifyWebAuthnError({ name: 'NotAllowedError', message: '' }, true), 'iframe_blocked');
  assert.equal(classifyWebAuthnError({ name: 'InvalidStateError' }, false), 'already_registered');
  assert.equal(classifyWebAuthnError({ name: 'NotSupportedError' }, false), 'unsupported');
});

test('parseAuthenticatorData extracts UP, UV flags and big-endian signCount', () => {
  const buf = new Uint8Array(37);
  buf[0] = 0xab;
  buf[32] = 0x05; // UP (0x01) + UV (0x04)
  buf[33] = 0x00;
  buf[34] = 0x00;
  buf[35] = 0x01;
  buf[36] = 0x02; // 258
  const parsed = parseAuthenticatorData(buf);
  assert.ok(parsed);
  assert.equal(parsed.userPresent, true);
  assert.equal(parsed.userVerified, true);
  assert.equal(parsed.signCount, 258);
  assert.equal(parseAuthenticatorData(new Uint8Array(10)), null);
});

test('verifyClientDataJson validates type, challenge, and origin strictly', () => {
  const bytes = new TextEncoder().encode(
    JSON.stringify({
      type: 'webauthn.get',
      challenge: 'abc-123',
      origin: 'https://cdbpro.vercel.app',
    })
  );
  assert.equal(
    verifyClientDataJson(bytes, {
      type: 'webauthn.get',
      challenge: 'abc-123',
      origin: 'https://cdbpro.vercel.app',
    }),
    true
  );
  assert.equal(
    verifyClientDataJson(bytes, {
      type: 'webauthn.get',
      challenge: 'wrong',
      origin: 'https://cdbpro.vercel.app',
    }),
    false
  );
  assert.equal(
    verifyClientDataJson(bytes, {
      type: 'webauthn.get',
      challenge: 'abc-123',
      origin: 'https://evil.example',
    }),
    false
  );
});

test('verifyAssertionWithWebCrypto verifies real ES256 WebAuthn assertion and rejects tampering', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const spki = new Uint8Array(publicKey.export({ format: 'der', type: 'spki' }));
  const rpId = 'cdbpro.vercel.app';
  const origin = 'https://cdbpro.vercel.app';
  const challenge = base64UrlEncode(crypto.randomBytes(32));

  const rpIdHash = crypto.createHash('sha256').update(rpId).digest();
  const authData = Buffer.concat([rpIdHash, Buffer.from([0x05, 0, 0, 0, 1])]);
  const clientData = Buffer.from(
    JSON.stringify({ type: 'webauthn.get', challenge, origin }),
    'utf8'
  );
  const clientHash = crypto.createHash('sha256').update(clientData).digest();
  const signedBytes = Buffer.concat([authData, clientHash]);

  const signer = crypto.createSign('SHA256');
  signer.update(signedBytes);
  signer.end();
  const derSig = new Uint8Array(signer.sign(privateKey));

  const p1363 = derToP1363Signature(derSig, 32);
  assert.ok(p1363 && p1363.length === 64);

  const ok = await verifyAssertionWithWebCrypto({
    authenticatorData: new Uint8Array(authData),
    clientDataJSON: new Uint8Array(clientData),
    signature: derSig,
    publicKeySpki: spki,
    algorithm: -7,
    expectedChallenge: challenge,
    expectedOrigin: origin,
    expectedRpId: rpId,
  });
  assert.equal(ok, true);

  // Tamper UV flag off -> must reject
  const noUvAuth = new Uint8Array(authData);
  noUvAuth[32] = 0x01; // UP only, no UV
  const rejectedNoUv = await verifyAssertionWithWebCrypto({
    authenticatorData: noUvAuth,
    clientDataJSON: new Uint8Array(clientData),
    signature: derSig,
    publicKeySpki: spki,
    algorithm: -7,
    expectedChallenge: challenge,
    expectedOrigin: origin,
    expectedRpId: rpId,
  });
  assert.equal(rejectedNoUv, false);
});
