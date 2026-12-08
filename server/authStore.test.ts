import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  LocalAuthStore,
  SlidingWindowRateLimiter,
  extractBearerToken,
  resolveRuntimeSupabasePublicConfig,
} from './authStore.ts';

test('LocalAuthStore signs up, hashes password without plaintext, verifies token, and rejects duplicates', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cdbpro-auth-'));
  const dataFile = path.join(tmpDir, 'users.json');
  try {
    const store = new LocalAuthStore({
      dataFilePath: dataFile,
      signingSecret: 'unit-test-signing-key',
    });

    const created = await store.signUp('Designer@Studio.com', 'StageLight99!');
    assert.equal(created.ok, true);
    assert.equal(created.status, 201);
    assert.ok(created.session?.access_token);
    assert.equal(created.session?.user.email, 'designer@studio.com');

    // Disk file must never contain plaintext password
    const persisted = fs.readFileSync(dataFile, 'utf8');
    assert.equal(persisted.includes('StageLight99!'), false);
    assert.equal(persisted.includes('designer@studio.com'), true);

    // Token verification succeeds
    const verified = store.verifyAccessToken(created.session.access_token);
    assert.equal(verified?.email, 'designer@studio.com');

    // Duplicate email rejected with 409
    const dup = await store.signUp('designer@studio.com', 'AnotherPass123');
    assert.equal(dup.ok, false);
    assert.equal(dup.status, 409);
    assert.equal(dup.error, 'User already registered');

    // Reload from disk and verify login still works
    const reloaded = new LocalAuthStore({
      dataFilePath: dataFile,
      signingSecret: 'unit-test-signing-key',
    });
    const wrongPw = await reloaded.signIn('designer@studio.com', 'WrongPass');
    assert.equal(wrongPw.ok, false);
    assert.equal(wrongPw.status, 401);

    const goodPw = await reloaded.signIn('designer@studio.com', 'StageLight99!');
    assert.equal(goodPw.ok, true);
    assert.equal(goodPw.status, 200);
    assert.equal(goodPw.session?.user.email, 'designer@studio.com');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('LocalAuthStore validates input bounds and revokes/expires tokens properly', async () => {
  let clockMs = 1_700_000_000_000;
  const store = new LocalAuthStore({
    signingSecret: 'unit-test-clock-secret',
    ttlSeconds: 60,
    now: () => clockMs,
  });

  const badEmail = await store.signUp('not-an-email', 'secret123');
  assert.equal(badEmail.ok, false);
  assert.equal(badEmail.status, 400);

  const shortPw = await store.signUp('ok@studio.com', '12345');
  assert.equal(shortPw.ok, false);
  assert.equal(shortPw.status, 400);

  const created = await store.signUp('ok@studio.com', 'secret123');
  assert.equal(created.ok, true);
  const token = created.session!.access_token;

  // Tampered token rejected
  assert.equal(store.verifyAccessToken(`${token}tamper`), null);

  // Revoked token rejected immediately
  assert.equal(store.revokeAccessToken(token), true);
  assert.equal(store.verifyAccessToken(token), null);

  // Fresh token expires after TTL
  const loggedIn = await store.signIn('ok@studio.com', 'secret123');
  const freshToken = loggedIn.session!.access_token;
  assert.ok(store.verifyAccessToken(freshToken));
  clockMs += 61_000;
  assert.equal(store.verifyAccessToken(freshToken), null);
});

test('extractBearerToken parses only valid Authorization Bearer headers', () => {
  assert.equal(extractBearerToken('Bearer abc.def.ghi'), 'abc.def.ghi');
  assert.equal(extractBearerToken('bearer token-123'), 'token-123');
  assert.equal(extractBearerToken('Basic dXNlcjpwYXNz'), null);
  assert.equal(extractBearerToken('Bearer '), null);
  assert.equal(extractBearerToken(undefined), null);
});

test('resolveRuntimeSupabasePublicConfig supports standard & publishable public env aliases', () => {
  assert.deepEqual(resolveRuntimeSupabasePublicConfig({}), { mode: 'local' });

  assert.deepEqual(
    resolveRuntimeSupabasePublicConfig({
      VITE_SUPABASE_URL: 'https://proj.supabase.co',
      VITE_SUPABASE_ANON_KEY: 'anon-123',
    }),
    { mode: 'supabase', url: 'https://proj.supabase.co', anonKey: 'anon-123' }
  );

  assert.deepEqual(
    resolveRuntimeSupabasePublicConfig({
      SUPABASE_URL: 'https://proj2.supabase.co',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY: 'sb_publishable_xyz',
    }),
    { mode: 'supabase', url: 'https://proj2.supabase.co', anonKey: 'sb_publishable_xyz' }
  );

  // Never activates on unsafe URL scheme
  assert.deepEqual(
    resolveRuntimeSupabasePublicConfig({
      VITE_SUPABASE_URL: 'javascript:alert(1)',
      VITE_SUPABASE_ANON_KEY: 'anon-123',
    }),
    { mode: 'local' }
  );
});

test('SlidingWindowRateLimiter enforces per-key request quota and resets after window', () => {
  let now = 10_000;
  const limiter = new SlidingWindowRateLimiter(2, 1_000, () => now);
  assert.equal(limiter.allow('1.2.3.4'), true);
  assert.equal(limiter.allow('1.2.3.4'), true);
  assert.equal(limiter.allow('1.2.3.4'), false);
  assert.equal(limiter.allow('5.6.7.8'), true);
  now += 1_001;
  assert.equal(limiter.allow('1.2.3.4'), true);
});
