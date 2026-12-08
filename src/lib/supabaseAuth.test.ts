import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SUPABASE_URL,
  classifySignUpOutcome,
  formatSupabaseAuthError,
  isValidSupabaseUrl,
  resolveSupabaseConfig,
  validateAuthForm,
} from './supabaseConfig';

test('resolveSupabaseConfig follows VITE > NEXT_PUBLIC > fallback priority', () => {
  const empty = resolveSupabaseConfig({});
  assert.equal(empty.url, DEFAULT_SUPABASE_URL);
  assert.equal(empty.anonKey, '');
  assert.equal(empty.hasCustomUrl, false);
  assert.equal(empty.hasAnonKey, false);
  assert.equal(empty.isConfigured, false);

  const nextOnly = resolveSupabaseConfig({
    nextUrl: 'https://abc.supabase.co',
    nextKey: 'next-anon-key',
  });
  assert.equal(nextOnly.url, 'https://abc.supabase.co');
  assert.equal(nextOnly.anonKey, 'next-anon-key');
  assert.equal(nextOnly.hasCustomUrl, true);
  assert.equal(nextOnly.isConfigured, true);

  const both = resolveSupabaseConfig({
    viteUrl: '  https://vite.supabase.co  ',
    nextUrl: 'https://next.supabase.co',
    viteKey: '  vite-anon-key ',
    nextKey: 'next-anon-key',
  });
  assert.equal(both.url, 'https://vite.supabase.co');
  assert.equal(both.anonKey, 'vite-anon-key');
  assert.equal(both.isConfigured, true);

  const keyWithFallbackUrl = resolveSupabaseConfig({
    viteKey: 'anon-only-key',
  });
  assert.equal(keyWithFallbackUrl.url, 'https://supabase.co');
  assert.equal(keyWithFallbackUrl.hasCustomUrl, false);
  assert.equal(keyWithFallbackUrl.isConfigured, true);
});

test('isValidSupabaseUrl blocks unsafe schemes and allows https and localhost', () => {
  assert.equal(isValidSupabaseUrl('https://xyz.supabase.co'), true);
  assert.equal(isValidSupabaseUrl('http://localhost:54321'), true);
  assert.equal(isValidSupabaseUrl('http://127.0.0.1:54321'), true);
  assert.equal(isValidSupabaseUrl('javascript:alert(1)'), false);
  assert.equal(isValidSupabaseUrl('data:text/html,hi'), false);
  assert.equal(isValidSupabaseUrl('http://remote.example.com'), false);
  assert.equal(isValidSupabaseUrl('not-a-url'), false);

  const unsafe = resolveSupabaseConfig({
    viteUrl: 'javascript:alert(1)',
    viteKey: 'test-key',
  });
  assert.equal(unsafe.isValidUrl, false);
  assert.equal(unsafe.isConfigured, false);
  assert.equal(unsafe.url, DEFAULT_SUPABASE_URL);
});

test('validateAuthForm checks email format and password rules per mode', () => {
  assert.equal(validateAuthForm('signup', '', 'secret123', 'en').code, 'email_required');
  assert.equal(validateAuthForm('signup', 'bad-email', 'secret123', 'ar').code, 'email_invalid');
  assert.equal(validateAuthForm('signup', 'user@studio.com', '', 'en').code, 'password_required');
  assert.equal(validateAuthForm('signup', 'user@studio.com', '12345', 'en').code, 'password_too_short');
  assert.equal(validateAuthForm('signup', 'user@studio.com', '123456', 'en').valid, true);

  // Login accepts any non-empty password so legacy accounts aren't blocked client-side
  assert.equal(validateAuthForm('login', 'user@studio.com', '1234', 'en').valid, true);
  assert.equal(validateAuthForm('login', 'user@studio.com', '', 'ar').code, 'password_required');
});

test('classifySignUpOutcome distinguishes active session, duplicate account, and confirmation', () => {
  assert.equal(classifySignUpOutcome({ hasSession: true, userIdentities: [] }), 'authenticated');
  assert.equal(classifySignUpOutcome({ hasSession: false, userIdentities: [] }), 'already_exists');
  assert.equal(
    classifySignUpOutcome({ hasSession: false, userIdentities: [{ id: '1' }] }),
    'confirm_email'
  );
  assert.equal(classifySignUpOutcome({ hasSession: false, userIdentities: null }), 'confirm_email');
});

test('formatSupabaseAuthError returns safe localized messages without exposing raw error text', () => {
  const arCreds = formatSupabaseAuthError('Invalid login credentials', 'ar');
  assert.ok(arCreds.includes('غير صحيحة'));

  const enExists = formatSupabaseAuthError('User already registered', 'en');
  assert.ok(enExists.toLowerCase().includes('already exists'));

  const arMissing = formatSupabaseAuthError('supabase_not_configured', 'ar');
  assert.ok(arMissing.includes('VITE_SUPABASE_URL'));

  const unknown = formatSupabaseAuthError('SECRET_TOKEN_12345 internal stack', 'en');
  assert.ok(!unknown.includes('SECRET_TOKEN_12345'));
});
