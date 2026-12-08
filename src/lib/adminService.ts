import {
  DEFAULT_APP_SETTINGS,
  getClientSuperAdminEmail,
  isSuperAdminEmail,
  normalizeComplaintCategory,
  normalizeComplaintStatus,
  normalizeEmail,
  resolveSuperAdminEmail,
  sanitizeAnnouncementText,
  validateComplaintInput,
  type AppSettingsRecord,
  type ComplaintCategory,
  type ComplaintRecord,
  type ComplaintStatus,
  type ProfileRecord,
} from './adminConfig';
import {
  getActiveSupabaseClient,
  getAuthProviderMode,
  getInMemoryLocalToken,
  getRuntimeSuperAdminEmail,
  initializeAuthRuntime,
} from './supabaseClient';

export interface ServiceResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  schemaMissing?: boolean;
}

export function getEffectiveSuperAdminEmail(): string {
  const runtime = getRuntimeSuperAdminEmail();
  if (runtime) return resolveSuperAdminEmail(runtime);
  return getClientSuperAdminEmail();
}

function isMissingRelationError(message: string | undefined, code?: string): boolean {
  if (code === '42P01' || code === 'PGRST205') return true;
  const lower = (message ?? '').toLowerCase();
  return (
    lower.includes('does not exist') ||
    lower.includes('could not find the table') ||
    lower.includes('relation')
  );
}

async function fetchLocalApi<T>(
  url: string,
  init: RequestInit = {},
  requireToken = true
): Promise<ServiceResult<T>> {
  const token = getInMemoryLocalToken();
  if (requireToken && !token) {
    return { ok: false, error: 'unauthorized' };
  }
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  try {
    const res = await fetch(url, {
      ...init,
      headers: { ...headers, ...(init.headers as Record<string, string> | undefined) },
      cache: 'no-store',
    });
    const payload = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
    } & Record<string, unknown>;
    if (!res.ok || payload.ok === false) {
      return {
        ok: false,
        error: payload.error || (res.status === 403 ? 'forbidden' : 'request_failed'),
      };
    }
    return { ok: true, data: payload as unknown as T };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'network_error',
    };
  }
}

function mapProfileRow(row: Record<string, unknown>): ProfileRecord {
  return {
    id: String(row.id ?? ''),
    email: normalizeEmail(typeof row.email === 'string' ? row.email : ''),
    is_banned: Boolean(row.is_banned),
    created_at:
      typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
  };
}

function mapComplaintRow(row: Record<string, unknown>): ComplaintRecord {
  return {
    id: String(row.id ?? ''),
    user_id: typeof row.user_id === 'string' ? row.user_id : null,
    user_email: normalizeEmail(typeof row.user_email === 'string' ? row.user_email : ''),
    subject: typeof row.subject === 'string' ? row.subject : '',
    message: typeof row.message === 'string' ? row.message : '',
    category: normalizeComplaintCategory(row.category),
    status: normalizeComplaintStatus(row.status),
    created_at:
      typeof row.created_at === 'string' ? row.created_at : new Date().toISOString(),
  };
}

function mapAppSettingsRow(row: Record<string, unknown> | null | undefined): AppSettingsRecord {
  if (!row) return { ...DEFAULT_APP_SETTINGS };
  return {
    id: typeof row.id === 'number' ? row.id : 1,
    announcement: sanitizeAnnouncementText(row.announcement),
    maintenance_mode: Boolean(row.maintenance_mode),
    updated_at: typeof row.updated_at === 'string' ? row.updated_at : undefined,
  };
}

export async function fetchAppSettings(): Promise<ServiceResult<AppSettingsRecord>> {
  const mode =
    getAuthProviderMode() === 'unconfigured'
      ? await initializeAuthRuntime()
      : getAuthProviderMode();

  if (mode === 'local') {
    const res = await fetchLocalApi<{ settings?: Record<string, unknown> }>(
      '/api/app-settings',
      { method: 'GET' },
      false
    );
    if (!res.ok) return { ok: false, data: { ...DEFAULT_APP_SETTINGS }, error: res.error };
    return { ok: true, data: mapAppSettingsRow(res.data?.settings) };
  }

  const client = getActiveSupabaseClient();
  if (!client) {
    return { ok: true, data: { ...DEFAULT_APP_SETTINGS } };
  }

  try {
    const { data, error } = await client
      .from('app_settings')
      .select('id, announcement, maintenance_mode, updated_at')
      .eq('id', 1)
      .maybeSingle();

    if (error) {
      return {
        ok: false,
        data: { ...DEFAULT_APP_SETTINGS },
        error: error.message,
        schemaMissing: isMissingRelationError(error.message, error.code),
      };
    }

    if (!data) {
      // Fallback: read first row in case user seeded app_settings with another id
      const firstRes = await client
        .from('app_settings')
        .select('id, announcement, maintenance_mode, updated_at')
        .limit(1)
        .maybeSingle();
      if (firstRes.error) {
        return { ok: true, data: { ...DEFAULT_APP_SETTINGS } };
      }
      return {
        ok: true,
        data: mapAppSettingsRow(firstRes.data as Record<string, unknown> | null),
      };
    }

    return { ok: true, data: mapAppSettingsRow(data as Record<string, unknown>) };
  } catch (err) {
    return {
      ok: false,
      data: { ...DEFAULT_APP_SETTINGS },
      error: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function checkAndEnsureUserProfile(input: {
  userId: string;
  email?: string | null;
}): Promise<ServiceResult<{ isBanned: boolean; isAdmin: boolean; profile: ProfileRecord | null }>> {
  const cleanEmail = normalizeEmail(input.email);
  const superAdminEmail = getEffectiveSuperAdminEmail();
  const isAdmin = isSuperAdminEmail(cleanEmail, superAdminEmail);

  const mode = getAuthProviderMode();
  if (mode === 'local') {
    const res = await fetchLocalApi<{
      profile?: Record<string, unknown>;
      isAdmin?: boolean;
    }>('/api/profile/me', { method: 'GET' }, true);
    if (!res.ok) {
      return {
        ok: false,
        data: { isBanned: res.error === 'account_banned' && !isAdmin, isAdmin, profile: null },
        error: res.error,
      };
    }
    const profile = res.data?.profile ? mapProfileRow(res.data.profile) : null;
    const effectiveAdmin = Boolean(res.data?.isAdmin) || isAdmin;
    return {
      ok: true,
      data: {
        isBanned: effectiveAdmin ? false : Boolean(profile?.is_banned),
        isAdmin: effectiveAdmin,
        profile,
      },
    };
  }

  const client = getActiveSupabaseClient();
  if (!client || !input.userId) {
    return { ok: true, data: { isBanned: false, isAdmin, profile: null } };
  }

  try {
    const { data, error } = await client
      .from('profiles')
      .select('id, email, is_banned, created_at')
      .eq('id', input.userId)
      .maybeSingle();

    if (error) {
      return {
        ok: false,
        data: { isBanned: false, isAdmin, profile: null },
        error: error.message,
        schemaMissing: isMissingRelationError(error.message, error.code),
      };
    }

    if (data) {
      const profile = mapProfileRow(data as Record<string, unknown>);
      return {
        ok: true,
        data: {
          isBanned: isAdmin ? false : profile.is_banned,
          isAdmin,
          profile,
        },
      };
    }

    // Create missing profile row safely (never overwrites existing is_banned)
    if (cleanEmail) {
      const insertRes = await client
        .from('profiles')
        .insert({ id: input.userId, email: cleanEmail, is_banned: false })
        .select('id, email, is_banned, created_at')
        .maybeSingle();

      if (!insertRes.error && insertRes.data) {
        const profile = mapProfileRow(insertRes.data as Record<string, unknown>);
        return {
          ok: true,
          data: { isBanned: isAdmin ? false : profile.is_banned, isAdmin, profile },
        };
      }
    }

    return { ok: true, data: { isBanned: false, isAdmin, profile: null } };
  } catch (err) {
    return {
      ok: false,
      data: { isBanned: false, isAdmin, profile: null },
      error: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function submitUserComplaint(input: {
  userId: string;
  userEmail: string;
  subject: string;
  message: string;
  category: ComplaintCategory;
}): Promise<ServiceResult<ComplaintRecord>> {
  const validation = validateComplaintInput(input);
  if (!validation.valid) {
    return { ok: false, error: validation.errorCode ?? 'invalid_input' };
  }

  const mode = getAuthProviderMode();
  if (mode === 'local') {
    const res = await fetchLocalApi<{ complaint?: Record<string, unknown> }>(
      '/api/complaints',
      {
        method: 'POST',
        body: JSON.stringify({
          subject: validation.subject,
          message: validation.message,
          category: validation.category,
        }),
      },
      true
    );
    if (!res.ok || !res.data?.complaint) {
      return { ok: false, error: res.error ?? 'submit_failed' };
    }
    return { ok: true, data: mapComplaintRow(res.data.complaint) };
  }

  const client = getActiveSupabaseClient();
  if (!client) {
    return { ok: false, error: 'supabase_not_configured' };
  }

  try {
    const cleanEmail = normalizeEmail(input.userEmail);
    const { data, error } = await client
      .from('complaints')
      .insert({
        user_id: input.userId,
        user_email: cleanEmail,
        subject: validation.subject,
        message: validation.message,
        category: validation.category,
        status: 'pending',
      })
      .select('id, user_id, user_email, subject, message, category, status, created_at')
      .single();

    if (error) {
      return {
        ok: false,
        error: error.message,
        schemaMissing: isMissingRelationError(error.message, error.code),
      };
    }
    return { ok: true, data: mapComplaintRow(data as Record<string, unknown>) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function adminFetchProfiles(): Promise<ServiceResult<ProfileRecord[]>> {
  const mode = getAuthProviderMode();
  if (mode === 'local') {
    const res = await fetchLocalApi<{ profiles?: Record<string, unknown>[] }>(
      '/api/admin/users',
      { method: 'GET' },
      true
    );
    if (!res.ok) return { ok: false, error: res.error ?? 'fetch_failed' };
    return {
      ok: true,
      data: Array.isArray(res.data?.profiles) ? res.data.profiles.map(mapProfileRow) : [],
    };
  }

  const client = getActiveSupabaseClient();
  if (!client) return { ok: false, error: 'supabase_not_configured' };

  try {
    const { data, error } = await client
      .from('profiles')
      .select('id, email, is_banned, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      return {
        ok: false,
        error: error.message,
        schemaMissing: isMissingRelationError(error.message, error.code),
      };
    }
    return {
      ok: true,
      data: Array.isArray(data)
        ? data.map((row) => mapProfileRow(row as Record<string, unknown>))
        : [],
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function adminSetUserBanned(
  profile: ProfileRecord,
  nextBanned: boolean
): Promise<ServiceResult<ProfileRecord>> {
  if (isSuperAdminEmail(profile.email, getEffectiveSuperAdminEmail()) && nextBanned) {
    return { ok: false, error: 'cannot_ban_super_admin' };
  }

  const mode = getAuthProviderMode();
  if (mode === 'local') {
    const res = await fetchLocalApi<{ profile?: Record<string, unknown> }>(
      `/api/admin/users/${encodeURIComponent(profile.id)}/ban`,
      {
        method: 'PATCH',
        body: JSON.stringify({ is_banned: nextBanned }),
      },
      true
    );
    if (!res.ok || !res.data?.profile) {
      return { ok: false, error: res.error ?? 'update_failed' };
    }
    return { ok: true, data: mapProfileRow(res.data.profile) };
  }

  const client = getActiveSupabaseClient();
  if (!client) return { ok: false, error: 'supabase_not_configured' };

  try {
    const { data, error } = await client
      .from('profiles')
      .update({ is_banned: nextBanned })
      .eq('id', profile.id)
      .select('id, email, is_banned, created_at')
      .single();

    if (error) {
      return {
        ok: false,
        error: error.message,
        schemaMissing: isMissingRelationError(error.message, error.code),
      };
    }
    return { ok: true, data: mapProfileRow(data as Record<string, unknown>) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function adminFetchComplaints(): Promise<ServiceResult<ComplaintRecord[]>> {
  const mode = getAuthProviderMode();
  if (mode === 'local') {
    const res = await fetchLocalApi<{ complaints?: Record<string, unknown>[] }>(
      '/api/admin/complaints',
      { method: 'GET' },
      true
    );
    if (!res.ok) return { ok: false, error: res.error ?? 'fetch_failed' };
    return {
      ok: true,
      data: Array.isArray(res.data?.complaints)
        ? res.data.complaints.map(mapComplaintRow)
        : [],
    };
  }

  const client = getActiveSupabaseClient();
  if (!client) return { ok: false, error: 'supabase_not_configured' };

  try {
    const { data, error } = await client
      .from('complaints')
      .select('id, user_id, user_email, subject, message, category, status, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      return {
        ok: false,
        error: error.message,
        schemaMissing: isMissingRelationError(error.message, error.code),
      };
    }
    return {
      ok: true,
      data: Array.isArray(data)
        ? data.map((row) => mapComplaintRow(row as Record<string, unknown>))
        : [],
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function adminUpdateComplaintStatus(
  id: string,
  status: ComplaintStatus
): Promise<ServiceResult<ComplaintRecord>> {
  const mode = getAuthProviderMode();
  if (mode === 'local') {
    const res = await fetchLocalApi<{ complaint?: Record<string, unknown> }>(
      `/api/admin/complaints/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      true
    );
    if (!res.ok || !res.data?.complaint) {
      return { ok: false, error: res.error ?? 'update_failed' };
    }
    return { ok: true, data: mapComplaintRow(res.data.complaint) };
  }

  const client = getActiveSupabaseClient();
  if (!client) return { ok: false, error: 'supabase_not_configured' };

  try {
    const { data, error } = await client
      .from('complaints')
      .update({ status })
      .eq('id', id)
      .select('id, user_id, user_email, subject, message, category, status, created_at')
      .single();

    if (error) {
      return {
        ok: false,
        error: error.message,
        schemaMissing: isMissingRelationError(error.message, error.code),
      };
    }
    return { ok: true, data: mapComplaintRow(data as Record<string, unknown>) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function adminDeleteComplaint(id: string): Promise<ServiceResult<true>> {
  const mode = getAuthProviderMode();
  if (mode === 'local') {
    const res = await fetchLocalApi<Record<string, unknown>>(
      `/api/admin/complaints/${encodeURIComponent(id)}`,
      { method: 'DELETE' },
      true
    );
    if (!res.ok) return { ok: false, error: res.error ?? 'delete_failed' };
    return { ok: true, data: true };
  }

  const client = getActiveSupabaseClient();
  if (!client) return { ok: false, error: 'supabase_not_configured' };

  try {
    const { error } = await client.from('complaints').delete().eq('id', id);
    if (error) {
      return {
        ok: false,
        error: error.message,
        schemaMissing: isMissingRelationError(error.message, error.code),
      };
    }
    return { ok: true, data: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'network_error',
    };
  }
}

export async function adminSaveAppSettings(input: {
  announcement: string;
  maintenance_mode: boolean;
}): Promise<ServiceResult<AppSettingsRecord>> {
  const cleanAnnouncement = sanitizeAnnouncementText(input.announcement);
  const maintenanceMode = Boolean(input.maintenance_mode);

  const mode = getAuthProviderMode();
  if (mode === 'local') {
    const res = await fetchLocalApi<{ settings?: Record<string, unknown> }>(
      '/api/admin/settings',
      {
        method: 'PATCH',
        body: JSON.stringify({
          announcement: cleanAnnouncement,
          maintenance_mode: maintenanceMode,
        }),
      },
      true
    );
    if (!res.ok || !res.data?.settings) {
      return { ok: false, error: res.error ?? 'save_failed' };
    }
    return { ok: true, data: mapAppSettingsRow(res.data.settings) };
  }

  const client = getActiveSupabaseClient();
  if (!client) return { ok: false, error: 'supabase_not_configured' };

  try {
    const { data, error } = await client
      .from('app_settings')
      .upsert(
        {
          id: 1,
          announcement: cleanAnnouncement,
          maintenance_mode: maintenanceMode,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select('id, announcement, maintenance_mode, updated_at')
      .single();

    if (error) {
      return {
        ok: false,
        error: error.message,
        schemaMissing: isMissingRelationError(error.message, error.code),
      };
    }
    return { ok: true, data: mapAppSettingsRow(data as Record<string, unknown>) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'network_error',
    };
  }
}
