import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { LocalAdminStore } from './adminStore';

test('LocalAdminStore creates, resolves, deletes complaints and persists app_settings atomically', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cdbpro-admin-test-'));
  const filePath = path.join(dir, 'admin-state.json');

  try {
    const store = new LocalAdminStore({ dataFilePath: filePath });
    assert.deepEqual(
      {
        announcement: store.getSettings().announcement,
        maintenance_mode: store.getSettings().maintenance_mode,
      },
      { announcement: '', maintenance_mode: false }
    );

    const updated = store.updateSettings({
      announcement: '  Concert engine v2 live!  ',
      maintenance_mode: true,
    });
    assert.equal(updated.ok, true);
    if (updated.ok) {
      assert.equal(updated.settings.announcement, 'Concert engine v2 live!');
      assert.equal(updated.settings.maintenance_mode, true);
    }

    const bad = store.createComplaint({
      userId: 'u1',
      userEmail: 'user@studio.com',
      message: 'hi',
    });
    assert.equal(bad.ok, false);

    const created = store.createComplaint({
      userId: 'u1',
      userEmail: 'USER@studio.com',
      subject: 'DMX Export',
      message: 'Please include CSV fixture patch export.',
      category: 'suggestion',
    });
    assert.equal(created.ok, true);
    if (!created.ok) return;
    assert.equal(created.complaint.user_email, 'user@studio.com');
    assert.equal(created.complaint.status, 'pending');

    const resolved = store.updateComplaintStatus(created.complaint.id, 'resolved');
    assert.equal(resolved.ok, true);
    if (resolved.ok) {
      assert.equal(resolved.complaint.status, 'resolved');
    }

    // Reload from disk to verify persistence
    const reloaded = new LocalAdminStore({ dataFilePath: filePath });
    assert.equal(reloaded.getSettings().maintenance_mode, true);
    assert.equal(reloaded.getSettings().announcement, 'Concert engine v2 live!');
    assert.equal(reloaded.listComplaints().length, 1);
    assert.equal(reloaded.listComplaints()[0].status, 'resolved');

    const del = reloaded.deleteComplaint(created.complaint.id);
    assert.equal(del.ok, true);
    assert.equal(reloaded.listComplaints().length, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
