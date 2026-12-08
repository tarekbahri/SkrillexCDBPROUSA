export const DEFAULT_SUPER_ADMIN_EMAIL = 'tarekbahri706@gmail.com';

export const MAX_ANNOUNCEMENT_LENGTH = 500;
export const MAX_COMPLAINT_SUBJECT_LENGTH = 120;
export const MAX_COMPLAINT_MESSAGE_LENGTH = 2000;
export const MIN_COMPLAINT_MESSAGE_LENGTH = 5;

export type ComplaintStatus = 'pending' | 'resolved';
export type ComplaintCategory = 'suggestion' | 'bug' | 'account' | 'other';

export interface ProfileRecord {
  id: string;
  email: string;
  is_banned: boolean;
  created_at: string;
}

export interface AppSettingsRecord {
  id: number;
  announcement: string;
  maintenance_mode: boolean;
  updated_at?: string;
}

export interface ComplaintRecord {
  id: string;
  user_id: string | null;
  user_email: string;
  subject: string;
  message: string;
  category: ComplaintCategory;
  status: ComplaintStatus;
  created_at: string;
}

export const DEFAULT_APP_SETTINGS: AppSettingsRecord = {
  id: 1,
  announcement: '',
  maintenance_mode: false,
};

export function normalizeEmail(raw: string | null | undefined): string {
  if (typeof raw !== 'string') return '';
  return raw.trim().toLowerCase();
}

export function resolveSuperAdminEmail(override?: string | null): string {
  const candidate = normalizeEmail(override);
  if (candidate && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(candidate)) {
    return candidate;
  }
  return DEFAULT_SUPER_ADMIN_EMAIL;
}

export function getClientSuperAdminEmail(): string {
  const envVal =
    typeof import.meta !== 'undefined'
      ? (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_SUPER_ADMIN_EMAIL
      : undefined;
  return resolveSuperAdminEmail(envVal);
}

export function isSuperAdminEmail(
  email: string | null | undefined,
  adminEmail: string = DEFAULT_SUPER_ADMIN_EMAIL
): boolean {
  const cleanUser = normalizeEmail(email);
  const cleanAdmin = resolveSuperAdminEmail(adminEmail);
  return cleanUser.length > 0 && cleanUser === cleanAdmin;
}

export function canToggleBanOnUser(input: {
  actorEmail: string | null | undefined;
  targetEmail: string | null | undefined;
  adminEmail?: string;
}): boolean {
  const superAdmin = resolveSuperAdminEmail(input.adminEmail);
  if (!isSuperAdminEmail(input.actorEmail, superAdmin)) return false;
  if (isSuperAdminEmail(input.targetEmail, superAdmin)) return false;
  return normalizeEmail(input.targetEmail).length > 0;
}

export type AccessGateState =
  | 'loading'
  | 'unauthenticated'
  | 'banned'
  | 'maintenance'
  | 'allowed';

export function resolveAccessGate(input: {
  loading: boolean;
  hasSession: boolean;
  sessionEmail?: string | null;
  isBanned: boolean;
  maintenanceMode: boolean;
  adminEmail?: string;
}): AccessGateState {
  if (input.loading) return 'loading';
  const superAdmin = resolveSuperAdminEmail(input.adminEmail);
  const isAdmin = input.hasSession && isSuperAdminEmail(input.sessionEmail, superAdmin);

  if (input.hasSession) {
    if (!isAdmin && input.isBanned) return 'banned';
    if (!isAdmin && input.maintenanceMode) return 'maintenance';
    return 'allowed';
  }

  if (input.maintenanceMode) return 'maintenance';
  return 'unauthenticated';
}

export function sanitizeAnnouncementText(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_ANNOUNCEMENT_LENGTH);
}

export function normalizeComplaintStatus(raw: unknown): ComplaintStatus {
  return raw === 'resolved' ? 'resolved' : 'pending';
}

export function normalizeComplaintCategory(raw: unknown): ComplaintCategory {
  if (raw === 'suggestion' || raw === 'bug' || raw === 'account' || raw === 'other') {
    return raw;
  }
  return 'other';
}

export interface ComplaintValidationResult {
  valid: boolean;
  subject: string;
  message: string;
  category: ComplaintCategory;
  errorCode?: 'message_required' | 'message_too_short' | 'message_too_long' | 'subject_too_long';
}

export function validateComplaintInput(input: {
  subject?: unknown;
  message?: unknown;
  category?: unknown;
}): ComplaintValidationResult {
  const subject = typeof input.subject === 'string' ? input.subject.trim() : '';
  const message = typeof input.message === 'string' ? input.message.trim() : '';
  const category = normalizeComplaintCategory(input.category);

  if (subject.length > MAX_COMPLAINT_SUBJECT_LENGTH) {
    return { valid: false, subject, message, category, errorCode: 'subject_too_long' };
  }
  if (!message) {
    return { valid: false, subject, message, category, errorCode: 'message_required' };
  }
  if (message.length < MIN_COMPLAINT_MESSAGE_LENGTH) {
    return { valid: false, subject, message, category, errorCode: 'message_too_short' };
  }
  if (message.length > MAX_COMPLAINT_MESSAGE_LENGTH) {
    return { valid: false, subject, message, category, errorCode: 'message_too_long' };
  }
  return { valid: true, subject, message, category };
}

export type ProfileFilterMode = 'all' | 'active' | 'banned';
export type ComplaintFilterMode = 'all' | 'pending' | 'resolved';

export function filterProfiles(
  profiles: readonly ProfileRecord[],
  query: string,
  mode: ProfileFilterMode
): ProfileRecord[] {
  const q = query.trim().toLowerCase();
  return profiles.filter((p) => {
    if (mode === 'active' && p.is_banned) return false;
    if (mode === 'banned' && !p.is_banned) return false;
    if (q && !p.email.toLowerCase().includes(q)) return false;
    return true;
  });
}

export function filterComplaints(
  complaints: readonly ComplaintRecord[],
  query: string,
  mode: ComplaintFilterMode
): ComplaintRecord[] {
  const q = query.trim().toLowerCase();
  return complaints.filter((c) => {
    if (mode === 'pending' && c.status !== 'pending') return false;
    if (mode === 'resolved' && c.status !== 'resolved') return false;
    if (
      q &&
      !c.user_email.toLowerCase().includes(q) &&
      !c.subject.toLowerCase().includes(q) &&
      !c.message.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });
}

export interface AdminMetrics {
  totalUsers: number;
  activeUsers: number;
  bannedUsers: number;
  totalComplaints: number;
  pendingComplaints: number;
  resolvedComplaints: number;
}

export function computeAdminMetrics(
  profiles: readonly ProfileRecord[],
  complaints: readonly ComplaintRecord[]
): AdminMetrics {
  let bannedUsers = 0;
  for (const p of profiles) {
    if (p.is_banned) bannedUsers += 1;
  }
  let resolvedComplaints = 0;
  for (const c of complaints) {
    if (c.status === 'resolved') resolvedComplaints += 1;
  }
  return {
    totalUsers: profiles.length,
    activeUsers: profiles.length - bannedUsers,
    bannedUsers,
    totalComplaints: complaints.length,
    pendingComplaints: complaints.length - resolvedComplaints,
    resolvedComplaints,
  };
}
