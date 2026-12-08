import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SUPER_ADMIN_EMAIL,
  MAX_ANNOUNCEMENT_LENGTH,
  canToggleBanOnUser,
  computeAdminMetrics,
  filterComplaints,
  filterProfiles,
  isSuperAdminEmail,
  resolveAccessGate,
  resolveSuperAdminEmail,
  sanitizeAnnouncementText,
  validateComplaintInput,
} from './adminConfig';

test('isSuperAdminEmail matches owner email case-insensitively and ignores whitespace', () => {
  assert.equal(isSuperAdminEmail('Tarekbahri706@gmail.com'), true);
  assert.equal(isSuperAdminEmail('  tarekbahri706@GMAIL.COM  '), true);
  assert.equal(isSuperAdminEmail('other@studio.com'), false);
  assert.equal(isSuperAdminEmail(''), false);
  assert.equal(isSuperAdminEmail(null), false);
});

test('resolveSuperAdminEmail validates custom override and falls back safely', () => {
  assert.equal(resolveSuperAdminEmail('owner@cdbpro.app'), 'owner@cdbpro.app');
  assert.equal(resolveSuperAdminEmail('not-an-email'), DEFAULT_SUPER_ADMIN_EMAIL);
  assert.equal(resolveSuperAdminEmail(undefined), DEFAULT_SUPER_ADMIN_EMAIL);
});

test('canToggleBanOnUser allows Super Admin to ban regular users but blocks self-ban and non-admin actors', () => {
  assert.equal(
    canToggleBanOnUser({
      actorEmail: 'Tarekbahri706@gmail.com',
      targetEmail: 'user@studio.com',
    }),
    true
  );
  assert.equal(
    canToggleBanOnUser({
      actorEmail: 'tarekbahri706@gmail.com',
      targetEmail: 'TAREKBAHRI706@gmail.com',
    }),
    false
  );
  assert.equal(
    canToggleBanOnUser({
      actorEmail: 'user@studio.com',
      targetEmail: 'other@studio.com',
    }),
    false
  );
});

test('resolveAccessGate enforces loading, ban, maintenance, and Super Admin bypass correctly', () => {
  assert.equal(
    resolveAccessGate({
      loading: true,
      hasSession: false,
      isBanned: false,
      maintenanceMode: true,
    }),
    'loading'
  );
  assert.equal(
    resolveAccessGate({
      loading: false,
      hasSession: false,
      isBanned: false,
      maintenanceMode: false,
    }),
    'unauthenticated'
  );
  assert.equal(
    resolveAccessGate({
      loading: false,
      hasSession: false,
      isBanned: false,
      maintenanceMode: true,
    }),
    'maintenance'
  );
  assert.equal(
    resolveAccessGate({
      loading: false,
      hasSession: true,
      sessionEmail: 'user@studio.com',
      isBanned: true,
      maintenanceMode: false,
    }),
    'banned'
  );
  assert.equal(
    resolveAccessGate({
      loading: false,
      hasSession: true,
      sessionEmail: 'user@studio.com',
      isBanned: false,
      maintenanceMode: true,
    }),
    'maintenance'
  );
  // Super Admin always bypasses maintenance mode and cannot be locked out by ban flag
  assert.equal(
    resolveAccessGate({
      loading: false,
      hasSession: true,
      sessionEmail: 'Tarekbahri706@gmail.com',
      isBanned: true,
      maintenanceMode: true,
    }),
    'allowed'
  );
});

test('validateComplaintInput checks required fields, bounds, and normalizes category', () => {
  assert.equal(validateComplaintInput({ message: '   ' }).errorCode, 'message_required');
  assert.equal(validateComplaintInput({ message: 'hi' }).errorCode, 'message_too_short');
  assert.equal(
    validateComplaintInput({ subject: 'x'.repeat(121), message: 'Valid message here' }).errorCode,
    'subject_too_long'
  );
  const ok = validateComplaintInput({
    subject: '  Laser snap bug  ',
    message: '  Moving head alignment shifts slightly on save.  ',
    category: 'bug',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.subject, 'Laser snap bug');
  assert.equal(ok.category, 'bug');
  assert.equal(
    validateComplaintInput({ message: 'Hello team!', category: 'unknown' }).category,
    'other'
  );
});

test('sanitizeAnnouncementText collapses whitespace and caps length', () => {
  assert.equal(sanitizeAnnouncementText('  New   update\nsoon!  '), 'New update soon!');
  assert.equal(sanitizeAnnouncementText('a'.repeat(MAX_ANNOUNCEMENT_LENGTH + 50)).length, MAX_ANNOUNCEMENT_LENGTH);
  assert.equal(sanitizeAnnouncementText(null), '');
});

test('filterProfiles, filterComplaints, and computeAdminMetrics calculate accurate counts', () => {
  const profiles = [
    { id: '1', email: 'tarekbahri706@gmail.com', is_banned: false, created_at: '2026-01-01T00:00:00Z' },
    { id: '2', email: 'alice@studio.com', is_banned: false, created_at: '2026-01-02T00:00:00Z' },
    { id: '3', email: 'bob@studio.com', is_banned: true, created_at: '2026-01-03T00:00:00Z' },
  ];
  const complaints = [
    {
      id: 'c1',
      user_id: '2',
      user_email: 'alice@studio.com',
      subject: 'Export tip',
      message: 'Please add 60fps MP4 preset.',
      category: 'suggestion' as const,
      status: 'pending' as const,
      created_at: '2026-01-04T00:00:00Z',
    },
    {
      id: 'c2',
      user_id: '3',
      user_email: 'bob@studio.com',
      subject: 'Audio sync',
      message: 'Waveform zoom was fixed.',
      category: 'bug' as const,
      status: 'resolved' as const,
      created_at: '2026-01-05T00:00:00Z',
    },
  ];
  assert.equal(filterProfiles(profiles, 'bob', 'banned').length, 1);
  assert.equal(filterProfiles(profiles, '', 'active').length, 2);
  assert.equal(filterComplaints(complaints, 'mp4', 'pending').length, 1);
  assert.deepEqual(computeAdminMetrics(profiles, complaints), {
    totalUsers: 3,
    activeUsers: 2,
    bannedUsers: 1,
    totalComplaints: 2,
    pendingComplaints: 1,
    resolvedComplaints: 1,
  });
});
