import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { AdminBiometricStore } from './biometricStore.ts';

function toB64Url(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

test('AdminBiometricStore registers device, verifies ES256 assertion, blocks replay, and persists to disk', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cdbpro-bio-'));
  const filePath = path.join(tmpDir, 'biometrics.json');
  const adminEmail = 'tarekbahri706@gmail.com';
  const origin = 'https://cdbpro.vercel.app';
  const rpId = 'cdbpro.vercel.app';

  const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const spkiB64 = toB64Url(publicKey.export({ format: 'der', type: 'spki' }));
  const credentialId = toB64Url(crypto.randomBytes(32));

  try {
    let clock = 1_700_000_000_000;
    const store = new AdminBiometricStore({ dataFilePath: filePath, now: () => clock });

    // Register Huawei device
    const regCh = store.issueChallenge(adminEmail, 'register');
    const regClientData = toB64Url(
      Buffer.from(
        JSON.stringify({ type: 'webauthn.create', challenge: regCh.challenge, origin }),
        'utf8'
      )
    );
    const regRes = store.registerDevice({
      adminEmail,
      challengeId: regCh.challengeId,
      credentialId,
      deviceLabel: 'Huawei P50 (Fingerprint)',
      hint: 'fingerprint',
      clientDataJSON: regClientData,
      publicKeySpki: spkiB64,
      algorithm: -7,
      expectedOrigin: origin,
    });
    assert.equal(regRes.ok, true);
    assert.equal(regRes.device?.hint, 'fingerprint');

    // Replay same registration challenge must fail
    const replayReg = store.registerDevice({
      adminEmail,
      challengeId: regCh.challengeId,
      credentialId: toB64Url(crypto.randomBytes(32)),
      deviceLabel: 'Replay',
      hint: 'fingerprint',
      clientDataJSON: regClientData,
      publicKeySpki: spkiB64,
      algorithm: -7,
      expectedOrigin: origin,
    });
    assert.equal(replayReg.ok, false);

    // Reload from disk to confirm atomic persistence
    const reloaded = new AdminBiometricStore({ dataFilePath: filePath, now: () => clock });
    assert.equal(reloaded.listDevices(adminEmail).length, 1);

    // Verify valid ES256 assertion
    const verCh = reloaded.issueChallenge(adminEmail, 'verify');
    const rpIdHash = crypto.createHash('sha256').update(rpId).digest();
    const authData = Buffer.concat([rpIdHash, Buffer.from([0x05, 0, 0, 0, 1])]);
    const clientDataBuf = Buffer.from(
      JSON.stringify({ type: 'webauthn.get', challenge: verCh.challenge, origin }),
      'utf8'
    );
    const clientHash = crypto.createHash('sha256').update(clientDataBuf).digest();
    const signer = crypto.createSign('SHA256');
    signer.update(Buffer.concat([authData, clientHash]));
    signer.end();
    const sig = signer.sign(privateKey);

    const verRes = reloaded.verifyAssertion({
      adminEmail,
      challengeId: verCh.challengeId,
      credentialId,
      authenticatorData: toB64Url(authData),
      clientDataJSON: toB64Url(clientDataBuf),
      signature: toB64Url(sig),
      expectedOrigin: origin,
      expectedRpId: rpId,
    });
    assert.equal(verRes.ok, true);
    assert.equal(verRes.deviceLabel, 'Huawei P50 (Fingerprint)');

    // Replay same verify challenge must fail
    const replayVer = reloaded.verifyAssertion({
      adminEmail,
      challengeId: verCh.challengeId,
      credentialId,
      authenticatorData: toB64Url(authData),
      clientDataJSON: toB64Url(clientDataBuf),
      signature: toB64Url(sig),
      expectedOrigin: origin,
      expectedRpId: rpId,
    });
    assert.equal(replayVer.ok, false);

    // Expired challenge must fail
    const expCh = reloaded.issueChallenge(adminEmail, 'verify');
    clock += 5 * 60 * 1000;
    const expRes = reloaded.verifyAssertion({
      adminEmail,
      challengeId: expCh.challengeId,
      credentialId,
      authenticatorData: toB64Url(authData),
      clientDataJSON: toB64Url(clientDataBuf),
      signature: toB64Url(sig),
      expectedOrigin: origin,
      expectedRpId: rpId,
    });
    assert.equal(expRes.ok, false);

    // Non-owner removal must fail; owner removal must succeed
    const devId = regRes.device!.id;
    assert.equal(reloaded.removeDevice('other@studio.com', devId).ok, false);
    assert.equal(reloaded.removeDevice(adminEmail, devId).ok, true);
    assert.equal(reloaded.listDevices(adminEmail).length, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
