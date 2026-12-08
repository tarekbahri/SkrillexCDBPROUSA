import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const MAX_ANNOUNCEMENT_LENGTH = 500;
export const MAX_COMPLAINT_SUBJECT_LENGTH = 120;
export const MAX_COMPLAINT_MESSAGE_LENGTH = 2000;
export const MIN_COMPLAINT_MESSAGE_LENGTH = 5;

export type StoredComplaintStatus = 'pending' | 'resolved';
export type StoredComplaintCategory = 'suggestion' | 'bug' | 'account' | 'other';

export interface StoredAppSettings {
  id: number;
  announcement: string;
  maintenance_mode: boolean;
  updated_at: string;
}

export interface StoredComplaint {
  id: string;
  user_id: string | null;
  user_email: string;
  subject: string;
  message: string;
  category: StoredComplaintCategory;
  status: StoredComplaintStatus;
  created_at: string;
}

interface PersistedAdminState {
  settings: StoredAppSettings;
  complaints: StoredComplaint[];
}

export interface AdminStoreOptions {
  dataFilePath?: string;
  now?: () => number;
}

function normalizeCategory(raw: unknown): StoredComplaintCategory {
  if (raw === 'suggestion' || raw === 'bug' || raw === 'account' || raw === 'other') {
    return raw;
  }
  return 'other';
}

function normalizeStatus(raw: unknown): StoredComplaintStatus | null {
  if (raw === 'pending' || raw === 'resolved') return raw;
  return null;
}

export class LocalAdminStore {
  private settings: StoredAppSettings;
  private complaints: StoredComplaint[] = [];
  private readonly dataFilePath: string | null;
  private readonly now: () => number;

  constructor(options: AdminStoreOptions = {}) {
    this.dataFilePath = options.dataFilePath ? path.resolve(options.dataFilePath) : null;
    this.now = options.now ?? (() => Date.now());
    this.settings = {
      id: 1,
      announcement: '',
      maintenance_mode: false,
      updated_at: new Date(this.now()).toISOString(),
    };
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    if (!this.dataFilePath) return;
    try {
      if (!fs.existsSync(this.dataFilePath)) return;
      const raw = fs.readFileSync(this.dataFilePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedAdminState>;
      if (parsed.settings && typeof parsed.settings === 'object') {
        const announcement =
          typeof parsed.settings.announcement === 'string'
            ? parsed.settings.announcement.replace(/\s+/g, ' ').trim().slice(0, MAX_ANNOUNCEMENT_LENGTH)
            : '';
        this.settings = {
          id: 1,
          announcement,
          maintenance_mode: Boolean(parsed.settings.maintenance_mode),
          updated_at:
            typeof parsed.settings.updated_at === 'string'
              ? parsed.settings.updated_at
              : new Date(this.now()).toISOString(),
        };
      }
      if (Array.isArray(parsed.complaints)) {
        this.complaints = parsed.complaints
          .filter(
            (item): item is StoredComplaint =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof item.id === 'string' &&
              typeof item.user_email === 'string' &&
              typeof item.message === 'string' &&
              typeof item.created_at === 'string'
          )
          .map((item) => ({
            id: item.id,
            user_id: typeof item.user_id === 'string' ? item.user_id : null,
            user_email: item.user_email.trim().toLowerCase(),
            subject:
              typeof item.subject === 'string'
                ? item.subject.trim().slice(0, MAX_COMPLAINT_SUBJECT_LENGTH)
                : '',
            message: item.message.trim().slice(0, MAX_COMPLAINT_MESSAGE_LENGTH),
            category: normalizeCategory(item.category),
            status: item.status === 'resolved' ? 'resolved' : 'pending',
            created_at: item.created_at,
          }));
      }
    } catch {
      // Ignore corrupt store file and keep clean defaults
    }
  }

  private persistToDisk(): void {
    if (!this.dataFilePath) return;
    const dir = path.dirname(this.dataFilePath);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const payload: PersistedAdminState = {
      settings: this.settings,
      complaints: this.complaints,
    };
    const tmpPath = `${this.dataFilePath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmpPath, this.dataFilePath);
  }

  getSettings(): StoredAppSettings {
    return { ...this.settings };
  }

  updateSettings(input: {
    announcement?: unknown;
    maintenance_mode?: unknown;
  }): { ok: true; settings: StoredAppSettings } | { ok: false; status: number; error: string } {
    let nextAnnouncement = this.settings.announcement;
    let nextMaintenance = this.settings.maintenance_mode;

    if (input.announcement !== undefined) {
      if (typeof input.announcement !== 'string') {
        return { ok: false, status: 400, error: 'Invalid announcement text' };
      }
      nextAnnouncement = input.announcement
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, MAX_ANNOUNCEMENT_LENGTH);
    }

    if (input.maintenance_mode !== undefined) {
      if (typeof input.maintenance_mode !== 'boolean') {
        return { ok: false, status: 400, error: 'Invalid maintenance_mode value' };
      }
      nextMaintenance = input.maintenance_mode;
    }

    this.settings = {
      id: 1,
      announcement: nextAnnouncement,
      maintenance_mode: nextMaintenance,
      updated_at: new Date(this.now()).toISOString(),
    };
    try {
      this.persistToDisk();
    } catch {
      // Non-fatal on read-only FS
    }
    return { ok: true, settings: this.getSettings() };
  }

  listComplaints(): StoredComplaint[] {
    return this.complaints
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((c) => ({ ...c }));
  }

  createComplaint(input: {
    userId: string;
    userEmail: string;
    subject?: unknown;
    message?: unknown;
    category?: unknown;
  }): { ok: true; complaint: StoredComplaint } | { ok: false; status: number; error: string } {
    const subject = typeof input.subject === 'string' ? input.subject.trim() : '';
    const message = typeof input.message === 'string' ? input.message.trim() : '';
    if (subject.length > MAX_COMPLAINT_SUBJECT_LENGTH) {
      return { ok: false, status: 400, error: 'Subject is too long' };
    }
    if (message.length < MIN_COMPLAINT_MESSAGE_LENGTH) {
      return { ok: false, status: 400, error: 'Message is too short' };
    }
    if (message.length > MAX_COMPLAINT_MESSAGE_LENGTH) {
      return { ok: false, status: 400, error: 'Message is too long' };
    }

    const complaint: StoredComplaint = {
      id: crypto.randomUUID(),
      user_id: input.userId,
      user_email: input.userEmail.trim().toLowerCase(),
      subject,
      message,
      category: normalizeCategory(input.category),
      status: 'pending',
      created_at: new Date(this.now()).toISOString(),
    };
    this.complaints.unshift(complaint);
    try {
      this.persistToDisk();
    } catch {
      // Non-fatal on read-only FS
    }
    return { ok: true, complaint: { ...complaint } };
  }

  updateComplaintStatus(
    id: string,
    rawStatus: unknown
  ): { ok: true; complaint: StoredComplaint } | { ok: false; status: number; error: string } {
    const status = normalizeStatus(rawStatus);
    if (!status) {
      return { ok: false, status: 400, error: 'Invalid complaint status' };
    }
    const target = this.complaints.find((c) => c.id === id);
    if (!target) {
      return { ok: false, status: 404, error: 'Complaint not found' };
    }
    target.status = status;
    try {
      this.persistToDisk();
    } catch {
      // Non-fatal on read-only FS
    }
    return { ok: true, complaint: { ...target } };
  }

  deleteComplaint(id: string): { ok: boolean; status: number; error?: string } {
    const idx = this.complaints.findIndex((c) => c.id === id);
    if (idx === -1) {
      return { ok: false, status: 404, error: 'Complaint not found' };
    }
    this.complaints.splice(idx, 1);
    try {
      this.persistToDisk();
    } catch {
      // Non-fatal on read-only FS
    }
    return { ok: true, status: 200 };
  }
}
