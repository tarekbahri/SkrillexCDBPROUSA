import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Ban,
  Check,
  CheckCircle2,
  Loader2,
  Megaphone,
  MessageSquareWarning,
  RefreshCw,
  RotateCcw,
  Search,
  Settings2,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { useI18n } from '../i18n/I18nContext';
import type { AppLanguage } from '../i18n/translations';
import {
  MAX_ANNOUNCEMENT_LENGTH,
  canToggleBanOnUser,
  computeAdminMetrics,
  filterComplaints,
  filterProfiles,
  isSuperAdminEmail,
  type ComplaintCategory,
  type ComplaintFilterMode,
  type ComplaintRecord,
  type ProfileFilterMode,
  type ProfileRecord,
} from '../lib/adminConfig';
import {
  adminDeleteComplaint,
  adminFetchComplaints,
  adminFetchProfiles,
  adminSaveAppSettings,
  adminSetUserBanned,
  adminUpdateComplaintStatus,
  fetchAppSettings,
} from '../lib/adminService';
import { getAppTheme, type AppThemeId } from '../theme/appTheme';
import { AdminBiometricSettingsCard } from './AdminBiometricSettingsCard';

type AdminTab = 'users' | 'complaints' | 'settings';

interface AdminDashboardModalProps {
  open: boolean;
  onClose: () => void;
  appTheme: AppThemeId;
  onBiometricDevicesChanged?: (count: number) => void;
  onLockAdminNow?: () => void;
}

const ADMIN_COPY: Record<
  AppLanguage,
  {
    title: string;
    ownerRole: string;
    memberRole: string;
    refreshBtn: string;
    closeLabel: string;
    tabs: Record<AdminTab, string>;
    sourceSupabase: string;
    sourceLocal: string;
    schemaHint: string;
    metrics: {
      totalUsers: string;
      activeUsers: string;
      bannedUsers: string;
      totalComplaints: string;
      pendingComplaints: string;
      resolvedComplaints: string;
    };
    users: {
      heading: string;
      subheading: string;
      searchPlaceholder: string;
      filters: Record<ProfileFilterMode, string>;
      colEmail: string;
      colRole: string;
      colJoined: string;
      colStatus: string;
      colAction: string;
      statusActive: string;
      statusBanned: string;
      banBtn: string;
      unbanBtn: string;
      protectedOwner: string;
      emptyTitle: string;
      emptyBody: string;
      bannedToast: string;
      unbannedToast: string;
    };
    complaints: {
      heading: string;
      subheading: string;
      searchPlaceholder: string;
      filters: Record<ComplaintFilterMode, string>;
      categories: Record<ComplaintCategory, string>;
      statusPending: string;
      statusResolved: string;
      resolveBtn: string;
      reopenBtn: string;
      deleteBtn: string;
      confirmDeleteBtn: string;
      cancelBtn: string;
      noSubject: string;
      emptyTitle: string;
      emptyBody: string;
      resolvedToast: string;
      reopenedToast: string;
      deletedToast: string;
    };
    settings: {
      heading: string;
      subheading: string;
      announcementTitle: string;
      announcementHint: string;
      announcementPlaceholder: string;
      previewLabel: string;
      saveBtn: string;
      savingBtn: string;
      clearBtn: string;
      maintenanceTitle: string;
      maintenanceHint: string;
      maintenanceOn: string;
      maintenanceOff: string;
      maintenanceBypassNote: string;
      savedToast: string;
      clearedToast: string;
    };
    loadError: string;
    actionError: string;
  }
> = {
  en: {
    title: 'Admin Dashboard',
    ownerRole: 'Super Admin',
    memberRole: 'Member',
    refreshBtn: 'Refresh',
    closeLabel: 'Close admin dashboard',
    tabs: {
      users: 'Users',
      complaints: 'Complaints & Support',
      settings: 'App Settings',
    },
    sourceSupabase: 'Connected to Supabase',
    sourceLocal: 'Connected to Studio Server',
    schemaHint:
      'One or more Supabase tables (profiles, complaints, app_settings) were not found. Run supabase/admin_schema.sql in your Supabase SQL Editor.',
    metrics: {
      totalUsers: 'Registered users',
      activeUsers: 'Active',
      bannedUsers: 'Banned',
      totalComplaints: 'Total tickets',
      pendingComplaints: 'Pending',
      resolvedComplaints: 'Resolved',
    },
    users: {
      heading: 'User Accounts',
      subheading: 'View registered accounts from profiles and ban or reinstate access.',
      searchPlaceholder: 'Search by email...',
      filters: { all: 'All', active: 'Active', banned: 'Banned' },
      colEmail: 'Email',
      colRole: 'Role',
      colJoined: 'Registered',
      colStatus: 'Status',
      colAction: 'Action',
      statusActive: 'Active',
      statusBanned: 'Banned',
      banBtn: 'Ban',
      unbanBtn: 'Unban',
      protectedOwner: 'Protected owner',
      emptyTitle: 'No matching users',
      emptyBody: 'Registered accounts will appear here as soon as users sign up.',
      bannedToast: 'User account banned.',
      unbannedToast: 'User account unbanned.',
    },
    complaints: {
      heading: 'Complaints & Support',
      subheading: 'Review incoming user reports and suggestions, resolve, or delete them.',
      searchPlaceholder: 'Search by email, subject, or message...',
      filters: { all: 'All', pending: 'Pending', resolved: 'Resolved' },
      categories: {
        suggestion: 'Suggestion',
        bug: 'Technical issue',
        account: 'Account',
        other: 'Other',
      },
      statusPending: 'Pending',
      statusResolved: 'Resolved',
      resolveBtn: 'Mark resolved',
      reopenBtn: 'Reopen',
      deleteBtn: 'Delete',
      confirmDeleteBtn: 'Confirm delete',
      cancelBtn: 'Cancel',
      noSubject: 'General message',
      emptyTitle: 'No complaints found',
      emptyBody: 'Messages sent via the Support button will appear here.',
      resolvedToast: 'Ticket marked as resolved.',
      reopenedToast: 'Ticket reopened.',
      deletedToast: 'Ticket deleted.',
    },
    settings: {
      heading: 'App Settings',
      subheading: 'Manage the global announcement banner and maintenance mode in app_settings.',
      announcementTitle: 'Global Announcement Banner',
      announcementHint: 'Leave empty to hide the banner. Visible at the top of the app for everyone.',
      announcementPlaceholder: 'Example: Scheduled server update tonight at 23:00 UTC...',
      previewLabel: 'Live banner preview',
      saveBtn: 'Save settings',
      savingBtn: 'Saving...',
      clearBtn: 'Clear banner',
      maintenanceTitle: 'Maintenance Mode',
      maintenanceHint:
        'Shows the maintenance screen to all visitors and regular users until disabled.',
      maintenanceOn: 'Enabled',
      maintenanceOff: 'Disabled',
      maintenanceBypassNote: 'Your Super Admin email keeps full access while maintenance is active.',
      savedToast: 'App settings updated.',
      clearedToast: 'Announcement cleared.',
    },
    loadError: 'Unable to load administration data.',
    actionError: 'Could not complete that action. Please try again.',
  },
  ar: {
    title: 'لوحة الإدارة (Admin)',
    ownerRole: 'المدير العام',
    memberRole: 'مستخدم',
    refreshBtn: 'تحديث',
    closeLabel: 'إغلاق لوحة الإدارة',
    tabs: {
      users: 'المستخدمون',
      complaints: 'الشكاوى والدعم',
      settings: 'إعدادات التطبيق',
    },
    sourceSupabase: 'متصل بـ Supabase',
    sourceLocal: 'متصل بخادم الاستوديو',
    schemaHint:
      'بعض جداول Supabase (profiles أو complaints أو app_settings) غير موجودة بعد. شغّل ملف supabase/admin_schema.sql داخل SQL Editor في Supabase.',
    metrics: {
      totalUsers: 'إجمالي المسجلين',
      activeUsers: 'نشط',
      bannedUsers: 'محظور',
      totalComplaints: 'إجمالي الشكاوى',
      pendingComplaints: 'قيد الانتظار',
      resolvedComplaints: 'تمت المعالجة',
    },
    users: {
      heading: 'المستخدمون المسجلون',
      subheading: 'عرض إيميلات وعدد الحسابات من جدول profiles مع إمكانية الحظر أو فك الحظر.',
      searchPlaceholder: 'ابحث بالبريد الإلكتروني...',
      filters: { all: 'الكل', active: 'نشط', banned: 'محظور' },
      colEmail: 'البريد الإلكتروني',
      colRole: 'الصلاحية',
      colJoined: 'تاريخ التسجيل',
      colStatus: 'الحالة',
      colAction: 'الإجراء',
      statusActive: 'نشط',
      statusBanned: 'محظور',
      banBtn: 'حظر',
      unbanBtn: 'فك الحظر',
      protectedOwner: 'مالك محمي',
      emptyTitle: 'لا يوجد مستخدمون مطابقون',
      emptyBody: 'ستظهر الحسابات هنا تلقائياً عند تسجيل المستخدمين.',
      bannedToast: 'تم حظر المستخدم بنجاح.',
      unbannedToast: 'تم فك الحظر عن المستخدم.',
    },
    complaints: {
      heading: 'الشكاوى والدعم',
      subheading: 'مراجعة جميع الشكاوى والاقتراحات من جدول complaints وتحديث حالتها أو حذفها.',
      searchPlaceholder: 'ابحث بالإيميل أو العنوان أو نص الشكوى...',
      filters: { all: 'الكل', pending: 'قيد الانتظار', resolved: 'تمت المعالجة' },
      categories: {
        suggestion: 'اقتراح',
        bug: 'مشكلة تقنية',
        account: 'الحساب',
        other: 'أخرى',
      },
      statusPending: 'قيد الانتظار',
      statusResolved: 'تمت المعالجة',
      resolveBtn: 'تمت المعالجة',
      reopenBtn: 'إعادة فتح',
      deleteBtn: 'حذف',
      confirmDeleteBtn: 'تأكيد الحذف',
      cancelBtn: 'إلغاء',
      noSubject: 'رسالة دعم عامة',
      emptyTitle: 'لا توجد شكاوى حالياً',
      emptyBody: 'ستظهر هنا أي شكوى أو اقتراح يرسله المستخدمون من زر الدعم.',
      resolvedToast: 'تم تحديث الحالة إلى تمت المعالجة.',
      reopenedToast: 'تمت إعادة فتح الشكوى.',
      deletedToast: 'تم حذف الشكوى.',
    },
    settings: {
      heading: 'إعدادات التطبيق',
      subheading: 'التحكم بالإعلان العام ووضع الصيانة مباشرة في جدول app_settings.',
      announcementTitle: 'شريط الإعلان العام',
      announcementHint: 'اترك الخانة فارغة لإخفاء الشريط. يظهر في أعلى التطبيق لجميع المستخدمين.',
      announcementPlaceholder: 'مثال: تحديث جديد للمسارح والليزر الليلة الساعة 10 مساءً...',
      previewLabel: 'معاينة الشريط',
      saveBtn: 'حفظ الإعلان والإعدادات',
      savingBtn: 'جاري الحفظ...',
      clearBtn: 'مسح الإعلان',
      maintenanceTitle: 'وضع الصيانة',
      maintenanceHint:
        'يعرض شاشة «التطبيق تحت الصيانة حالياً، سنعود قريباً» لجميع المستخدمين حتى إيقافه.',
      maintenanceOn: 'مفعّل',
      maintenanceOff: 'متوقف',
      maintenanceBypassNote: 'حساب المدير العام يواصل الدخول بشكل طبيعي أثناء وضع الصيانة.',
      savedToast: 'تم حفظ إعدادات التطبيق بنجاح.',
      clearedToast: 'تم مسح الإعلان العام.',
    },
    loadError: 'تعذّر تحميل بيانات الإدارة.',
    actionError: 'تعذّر تنفيذ الإجراء. يرجى المحاولة مرة أخرى.',
  },
  fr: {
    title: 'Panneau Admin',
    ownerRole: 'Super Admin',
    memberRole: 'Membre',
    refreshBtn: 'Actualiser',
    closeLabel: 'Fermer le panneau admin',
    tabs: {
      users: 'Utilisateurs',
      complaints: 'Réclamations',
      settings: 'Paramètres',
    },
    sourceSupabase: 'Connecté à Supabase',
    sourceLocal: 'Connecté au serveur Studio',
    schemaHint:
      'Certaines tables Supabase (profiles, complaints, app_settings) manquent. Exécutez supabase/admin_schema.sql dans Supabase SQL Editor.',
    metrics: {
      totalUsers: 'Inscrits',
      activeUsers: 'Actifs',
      bannedUsers: 'Bannis',
      totalComplaints: 'Total tickets',
      pendingComplaints: 'En attente',
      resolvedComplaints: 'Traités',
    },
    users: {
      heading: 'Comptes utilisateurs',
      subheading: 'Liste des comptes (profiles) avec action bannir / débannir.',
      searchPlaceholder: 'Rechercher par e-mail...',
      filters: { all: 'Tous', active: 'Actifs', banned: 'Bannis' },
      colEmail: 'E-mail',
      colRole: 'Rôle',
      colJoined: 'Inscription',
      colStatus: 'Statut',
      colAction: 'Action',
      statusActive: 'Actif',
      statusBanned: 'Banni',
      banBtn: 'Bannir',
      unbanBtn: 'Débannir',
      protectedOwner: 'Propriétaire protégé',
      emptyTitle: 'Aucun utilisateur',
      emptyBody: 'Les comptes inscrits apparaîtront ici.',
      bannedToast: 'Utilisateur banni.',
      unbannedToast: 'Utilisateur débanni.',
    },
    complaints: {
      heading: 'Réclamations & Support',
      subheading: 'Consulter, marquer comme traité ou supprimer les messages (complaints).',
      searchPlaceholder: 'Rechercher...',
      filters: { all: 'Tous', pending: 'En attente', resolved: 'Traités' },
      categories: {
        suggestion: 'Suggestion',
        bug: 'Bug',
        account: 'Compte',
        other: 'Autre',
      },
      statusPending: 'En attente',
      statusResolved: 'Traité',
      resolveBtn: 'Marquer traité',
      reopenBtn: 'Rouvrir',
      deleteBtn: 'Supprimer',
      confirmDeleteBtn: 'Confirmer',
      cancelBtn: 'Annuler',
      noSubject: 'Message général',
      emptyTitle: 'Aucune réclamation',
      emptyBody: 'Les messages envoyés depuis le bouton Support apparaîtront ici.',
      resolvedToast: 'Ticket marqué comme traité.',
      reopenedToast: 'Ticket rouvert.',
      deletedToast: 'Ticket supprimé.',
    },
    settings: {
      heading: 'Paramètres globaux',
      subheading: 'Annonce globale et mode maintenance (app_settings).',
      announcementTitle: 'Bannière d’annonce',
      announcementHint: 'Laissez vide pour masquer la bannière.',
      announcementPlaceholder: 'Ex: Mise à jour prévue ce soir...',
      previewLabel: 'Aperçu',
      saveBtn: 'Enregistrer',
      savingBtn: 'Enregistrement...',
      clearBtn: 'Effacer',
      maintenanceTitle: 'Mode maintenance',
      maintenanceHint: 'Affiche l’écran de maintenance à tous les utilisateurs sauf l’admin.',
      maintenanceOn: 'Activé',
      maintenanceOff: 'Désactivé',
      maintenanceBypassNote: 'Votre e-mail Super Admin conserve l’accès complet.',
      savedToast: 'Paramètres enregistrés.',
      clearedToast: 'Annonce effacée.',
    },
    loadError: 'Erreur de chargement des données admin.',
    actionError: 'Impossible d’effectuer cette action.',
  },
  de: {
    title: 'Admin-Dashboard',
    ownerRole: 'Super Admin',
    memberRole: 'Mitglied',
    refreshBtn: 'Aktualisieren',
    closeLabel: 'Admin-Dashboard schließen',
    tabs: {
      users: 'Benutzer',
      complaints: 'Support & Tickets',
      settings: 'App-Einstellungen',
    },
    sourceSupabase: 'Mit Supabase verbunden',
    sourceLocal: 'Mit Studio-Server verbunden',
    schemaHint:
      'Supabase-Tabellen (profiles, complaints, app_settings) fehlen. Führe supabase/admin_schema.sql im Supabase SQL Editor aus.',
    metrics: {
      totalUsers: 'Benutzer gesamt',
      activeUsers: 'Aktiv',
      bannedUsers: 'Gesperrt',
      totalComplaints: 'Tickets gesamt',
      pendingComplaints: 'Offen',
      resolvedComplaints: 'Erledigt',
    },
    users: {
      heading: 'Benutzerkonten',
      subheading: 'Registrierte Konten aus profiles verwalten, sperren oder entsperren.',
      searchPlaceholder: 'Nach E-Mail suchen...',
      filters: { all: 'Alle', active: 'Aktiv', banned: 'Gesperrt' },
      colEmail: 'E-Mail',
      colRole: 'Rolle',
      colJoined: 'Registriert',
      colStatus: 'Status',
      colAction: 'Aktion',
      statusActive: 'Aktiv',
      statusBanned: 'Gesperrt',
      banBtn: 'Sperren',
      unbanBtn: 'Entsperren',
      protectedOwner: 'Geschützter Inhaber',
      emptyTitle: 'Keine Benutzer gefunden',
      emptyBody: 'Registrierte Konten erscheinen hier automatisch.',
      bannedToast: 'Benutzer gesperrt.',
      unbannedToast: 'Benutzer entsperrt.',
    },
    complaints: {
      heading: 'Support & Beschwerden',
      subheading: 'Alle Nachrichten aus complaints prüfen, erledigen oder löschen.',
      searchPlaceholder: 'Suchen...',
      filters: { all: 'Alle', pending: 'Offen', resolved: 'Erledigt' },
      categories: {
        suggestion: 'Vorschlag',
        bug: 'Fehler',
        account: 'Konto',
        other: 'Sonstiges',
      },
      statusPending: 'Offen',
      statusResolved: 'Erledigt',
      resolveBtn: 'Als erledigt markieren',
      reopenBtn: 'Wieder öffnen',
      deleteBtn: 'Löschen',
      confirmDeleteBtn: 'Bestätigen',
      cancelBtn: 'Abbrechen',
      noSubject: 'Allgemeine Nachricht',
      emptyTitle: 'Keine Tickets vorhanden',
      emptyBody: 'Nachrichten über den Support-Button erscheinen hier.',
      resolvedToast: 'Ticket als erledigt markiert.',
      reopenedToast: 'Ticket wieder geöffnet.',
      deletedToast: 'Ticket gelöscht.',
    },
    settings: {
      heading: 'App-Einstellungen',
      subheading: 'Globales Hinweisbanner und Wartungsmodus in app_settings steuern.',
      announcementTitle: 'Globales Hinweisbanner',
      announcementHint: 'Leer lassen, um das Banner auszublenden.',
      announcementPlaceholder: 'Beispiel: Geplantes Update heute Abend...',
      previewLabel: 'Vorschau',
      saveBtn: 'Speichern',
      savingBtn: 'Speichern...',
      clearBtn: 'Leeren',
      maintenanceTitle: 'Wartungsmodus',
      maintenanceHint: 'Zeigt allen normalen Benutzern den Wartungsbildschirm.',
      maintenanceOn: 'Aktiv',
      maintenanceOff: 'Aus',
      maintenanceBypassNote: 'Das Super-Admin-Konto behält vollen Zugriff.',
      savedToast: 'Einstellungen gespeichert.',
      clearedToast: 'Hinweis entfernt.',
    },
    loadError: 'Admin-Daten konnten nicht geladen werden.',
    actionError: 'Aktion fehlgeschlagen. Bitte erneut versuchen.',
  },
};

function formatShortDate(iso: string, language: AppLanguage): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    const locale =
      language === 'ar' ? 'ar-TN' : language === 'fr' ? 'fr-FR' : language === 'de' ? 'de-DE' : 'en-US';
    return new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
    }).format(d);
  } catch {
    return '—';
  }
}

export const AdminDashboardModal: React.FC<AdminDashboardModalProps> = ({
  open,
  onClose,
  appTheme,
  onBiometricDevicesChanged,
  onLockAdminNow,
}) => {
  const { language } = useI18n();
  const { user, isAdmin, superAdminEmail, authProvider, appSettings, setAppSettingsDirect } =
    useAuth();
  const copy = ADMIN_COPY[language] ?? ADMIN_COPY.en;
  const theme = getAppTheme(appTheme);
  const isLight = theme.isLight;
  const isRtl = language === 'ar';

  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [loading, setLoading] = useState(false);
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [profiles, setProfiles] = useState<ProfileRecord[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<ProfileFilterMode>('all');
  const [busyUserId, setBusyUserId] = useState<string | null>(null);

  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [complaintSearch, setComplaintSearch] = useState('');
  const [complaintFilter, setComplaintFilter] = useState<ComplaintFilterMode>('all');
  const [busyComplaintId, setBusyComplaintId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [draftAnnouncement, setDraftAnnouncement] = useState(appSettings.announcement);
  const [draftMaintenance, setDraftMaintenance] = useState(appSettings.maintenance_mode);
  const [savingSettings, setSavingSettings] = useState(false);

  const flashToast = useCallback((text: string) => {
    setToastMsg(text);
  }, []);

  useEffect(() => {
    if (!toastMsg) return undefined;
    const id = window.setTimeout(() => setToastMsg(null), 3200);
    return () => window.clearTimeout(id);
  }, [toastMsg]);

  const loadAll = useCallback(async () => {
    if (!isAdmin) return;
    setLoading(true);
    setErrorMsg(null);
    setSchemaMissing(false);
    try {
      const [profilesRes, complaintsRes, settingsRes] = await Promise.all([
        adminFetchProfiles(),
        adminFetchComplaints(),
        fetchAppSettings(),
      ]);

      if (profilesRes.schemaMissing || complaintsRes.schemaMissing || settingsRes.schemaMissing) {
        setSchemaMissing(true);
      }
      let hadError = false;
      if (profilesRes.ok && profilesRes.data) {
        setProfiles(profilesRes.data);
      } else if (!profilesRes.schemaMissing) {
        hadError = true;
        setErrorMsg(copy.loadError);
      }
      if (complaintsRes.ok && complaintsRes.data) {
        setComplaints(complaintsRes.data);
      } else if (!complaintsRes.schemaMissing && !hadError) {
        setErrorMsg(copy.loadError);
      }
      if (settingsRes.data) {
        setAppSettingsDirect(settingsRes.data);
        setDraftAnnouncement(settingsRes.data.announcement);
        setDraftMaintenance(settingsRes.data.maintenance_mode);
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin, copy.loadError, setAppSettingsDirect]);

  useEffect(() => {
    if (!open || !isAdmin) return;
    void loadAll();
  }, [open, isAdmin, loadAll]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const metrics = useMemo(
    () => computeAdminMetrics(profiles, complaints),
    [profiles, complaints]
  );

  const visibleProfiles = useMemo(
    () => filterProfiles(profiles, userSearch, userFilter),
    [profiles, userSearch, userFilter]
  );

  const visibleComplaints = useMemo(
    () => filterComplaints(complaints, complaintSearch, complaintFilter),
    [complaints, complaintSearch, complaintFilter]
  );

  if (!open || !isAdmin) return null;

  const handleToggleBan = async (profile: ProfileRecord) => {
    if (
      !canToggleBanOnUser({
        actorEmail: user?.email,
        targetEmail: profile.email,
        adminEmail: superAdminEmail,
      })
    ) {
      return;
    }
    const nextBanned = !profile.is_banned;
    setBusyUserId(profile.id);
    setErrorMsg(null);
    try {
      const res = await adminSetUserBanned(profile, nextBanned);
      if (!res.ok || !res.data) {
        setErrorMsg(copy.actionError);
        return;
      }
      setProfiles((prev) => prev.map((p) => (p.id === profile.id ? res.data! : p)));
      flashToast(nextBanned ? copy.users.bannedToast : copy.users.unbannedToast);
    } finally {
      setBusyUserId(null);
    }
  };

  const handleToggleComplaintStatus = async (item: ComplaintRecord) => {
    const nextStatus = item.status === 'resolved' ? 'pending' : 'resolved';
    setBusyComplaintId(item.id);
    setErrorMsg(null);
    try {
      const res = await adminUpdateComplaintStatus(item.id, nextStatus);
      if (!res.ok || !res.data) {
        setErrorMsg(copy.actionError);
        return;
      }
      setComplaints((prev) => prev.map((c) => (c.id === item.id ? res.data! : c)));
      flashToast(
        nextStatus === 'resolved' ? copy.complaints.resolvedToast : copy.complaints.reopenedToast
      );
    } finally {
      setBusyComplaintId(null);
    }
  };

  const handleDeleteComplaint = async (id: string) => {
    setBusyComplaintId(id);
    setErrorMsg(null);
    try {
      const res = await adminDeleteComplaint(id);
      if (!res.ok) {
        setErrorMsg(copy.actionError);
        return;
      }
      setComplaints((prev) => prev.filter((c) => c.id !== id));
      setConfirmDeleteId(null);
      flashToast(copy.complaints.deletedToast);
    } finally {
      setBusyComplaintId(null);
    }
  };

  const handleSaveSettings = async (
    nextAnnouncement: string,
    nextMaintenance: boolean,
    customToast?: string
  ) => {
    setSavingSettings(true);
    setErrorMsg(null);
    try {
      const res = await adminSaveAppSettings({
        announcement: nextAnnouncement,
        maintenance_mode: nextMaintenance,
      });
      if (!res.ok || !res.data) {
        setErrorMsg(res.schemaMissing ? copy.schemaHint : copy.actionError);
        return;
      }
      setAppSettingsDirect(res.data);
      setDraftAnnouncement(res.data.announcement);
      setDraftMaintenance(res.data.maintenance_mode);
      flashToast(customToast ?? copy.settings.savedToast);
    } finally {
      setSavingSettings(false);
    }
  };

  const borderCls = isLight ? 'border-slate-200' : 'border-white/10';
  const mutedCls = isLight ? 'text-slate-600' : 'text-slate-400';
  const subtleSurface = isLight ? 'bg-slate-50' : 'bg-[#070b12]';
  const shellBg = isLight ? 'bg-white text-slate-950' : 'bg-[#0a0f18] text-slate-100';

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; count?: number }[] = [
    {
      id: 'users',
      label: copy.tabs.users,
      icon: <Users className="w-4 h-4 shrink-0" aria-hidden="true" />,
      count: metrics.totalUsers,
    },
    {
      id: 'complaints',
      label: copy.tabs.complaints,
      icon: <MessageSquareWarning className="w-4 h-4 shrink-0" aria-hidden="true" />,
      count: metrics.pendingComplaints,
    },
    {
      id: 'settings',
      label: copy.tabs.settings,
      icon: <Settings2 className="w-4 h-4 shrink-0" aria-hidden="true" />,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-dashboard-title"
      data-testid="admin-dashboard-modal"
      dir={isRtl ? 'rtl' : 'ltr'}
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 bg-black/75 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full max-w-6xl h-[92dvh] max-h-[820px] rounded-2xl border flex flex-col overflow-hidden ${shellBg} ${borderCls}`}
      >
        {/* Top Console Header */}
        <header className={`h-14 px-4 sm:px-6 border-b flex items-center justify-between gap-4 shrink-0 ${borderCls}`}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4.5 h-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex items-center gap-2 text-sm">
              <h2
                id="admin-dashboard-title"
                className="font-display font-bold text-sm sm:text-base truncate"
              >
                {copy.title}
              </h2>
              <span aria-hidden="true" className={`hidden md:inline ${mutedCls}`}>
                /
              </span>
              <span className={`hidden md:inline text-xs truncate ${mutedCls}`}>
                {copy.tabs[activeTab]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              dir="ltr"
              className={`hidden lg:inline font-mono-tabular text-xs pe-2 ${mutedCls}`}
            >
              {user?.email}
            </span>
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loading}
              className={`h-8 px-3 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                isLight
                  ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                  : 'border-white/14 text-slate-200 hover:bg-white/8'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span className="hidden sm:inline">{copy.refreshBtn}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.closeLabel}
              className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                isLight
                  ? 'text-slate-500 hover:text-slate-950 hover:bg-slate-100'
                  : 'text-slate-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* Mobile Tab Navigation */}
        <div
          role="tablist"
          aria-label="Admin sections"
          className={`flex md:hidden items-center gap-1 p-2 border-b overflow-x-auto no-scrollbar shrink-0 ${borderCls} ${subtleSurface}`}
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(item.id)}
                className={`h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? ''
                    : isLight
                    ? 'text-slate-600 hover:text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
                style={
                  active
                    ? { backgroundColor: theme.accentHex, color: theme.accentFgHex }
                    : undefined
                }
              >
                {item.icon}
                <span>{item.label}</span>
                {typeof item.count === 'number' && (
                  <span dir="ltr" className="font-mono-tabular text-[11px] opacity-85">
                    ({item.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Main Workspace: Sidebar (240px desktop) + Content Viewport */}
        <div className="flex-1 min-h-0 flex">
          <aside
            className={`hidden md:flex w-60 shrink-0 flex-col justify-between border-e p-4 ${borderCls} ${subtleSurface}`}
          >
            <nav role="tablist" aria-label="Admin navigation" className="space-y-1">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    data-testid={`admin-tab-${item.id}`}
                    aria-selected={active}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full h-10 px-3 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? isLight
                          ? 'bg-slate-900 text-white'
                          : 'bg-white/12 text-white'
                        : isLight
                        ? 'text-slate-600 hover:text-slate-950 hover:bg-slate-200/60'
                        : 'text-slate-400 hover:text-white hover:bg-white/6'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && (
                      <span
                        dir="ltr"
                        className={`font-mono-tabular text-xs shrink-0 ${
                          active ? 'opacity-90' : mutedCls
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className={`pt-4 border-t text-xs space-y-1 ${borderCls} ${mutedCls}`}>
              <p className="font-medium text-inherit">
                {authProvider === 'supabase' ? copy.sourceSupabase : copy.sourceLocal}
              </p>
              <p className="truncate">
                {copy.settings.maintenanceTitle}:{' '}
                <span
                  className={
                    appSettings.maintenance_mode
                      ? 'font-semibold text-amber-400'
                      : 'font-medium'
                  }
                >
                  {appSettings.maintenance_mode
                    ? copy.settings.maintenanceOn
                    : copy.settings.maintenanceOff}
                </span>
              </p>
            </div>
          </aside>

          {/* Content Area */}
          <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 space-y-6">
            {schemaMissing && (
              <div
                role="alert"
                className={`rounded-xl border px-4 py-3 text-xs leading-relaxed flex items-start gap-2.5 ${
                  isLight
                    ? 'bg-amber-50 border-amber-300 text-amber-950'
                    : 'bg-amber-500/10 border-amber-400/35 text-amber-100'
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" aria-hidden="true" />
                <span>{copy.schemaHint}</span>
              </div>
            )}

            {errorMsg && !schemaMissing && (
              <div
                role="alert"
                className={`rounded-xl border px-4 py-3 text-xs flex items-start gap-2.5 ${
                  isLight
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : 'bg-rose-500/12 border-rose-400/35 text-rose-200'
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMsg}</span>
              </div>
            )}

            {toastMsg && (
              <div
                role="status"
                aria-live="polite"
                data-testid="admin-toast"
                className={`rounded-xl border px-4 py-2.5 text-xs font-medium flex items-center gap-2 ${
                  isLight
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-emerald-500/12 border-emerald-400/35 text-emerald-200'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{toastMsg}</span>
              </div>
            )}

            {/* TAB 1: USERS */}
            {activeTab === 'users' && (
              <section aria-label={copy.users.heading} className="space-y-5">
                <div className="space-y-1">
                  <h3 className="font-display text-lg sm:text-xl font-bold">
                    {copy.users.heading}
                  </h3>
                  <p className={`text-xs sm:text-sm ${mutedCls}`}>{copy.users.subheading}</p>
                </div>

                {/* Single-elevation tabular stat strip */}
                <div
                  className={`grid grid-cols-3 border rounded-xl divide-x ${
                    isRtl ? 'divide-x-reverse' : ''
                  } ${borderCls} ${isLight ? 'divide-slate-200' : 'divide-white/10'}`}
                >
                  <div className="px-4 py-3">
                    <p className={`text-xs ${mutedCls}`}>{copy.metrics.totalUsers}</p>
                    <p
                      data-testid="admin-total-users-count"
                      className="font-mono-tabular text-xl sm:text-2xl font-bold mt-0.5"
                    >
                      <span dir="ltr" className="inline-block">
                        {metrics.totalUsers}
                      </span>
                    </p>
                  </div>
                  <div className="px-4 py-3">
                    <p className={`text-xs ${mutedCls}`}>{copy.metrics.activeUsers}</p>
                    <p className="font-mono-tabular text-xl sm:text-2xl font-bold mt-0.5 text-emerald-500">
                      <span dir="ltr" className="inline-block">
                        {metrics.activeUsers}
                      </span>
                    </p>
                  </div>
                  <div className="px-4 py-3">
                    <p className={`text-xs ${mutedCls}`}>{copy.metrics.bannedUsers}</p>
                    <p className="font-mono-tabular text-xl sm:text-2xl font-bold mt-0.5 text-rose-500">
                      <span dir="ltr" className="inline-block">
                        {metrics.bannedUsers}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Search + Segmented Status Filter */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search
                      className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 ${mutedCls}`}
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder={copy.users.searchPlaceholder}
                      aria-label={copy.users.searchPlaceholder}
                      className={`w-full h-9 ps-9 pe-3 rounded-lg border text-xs outline-none ${
                        isLight
                          ? 'bg-slate-50 border-slate-300 text-slate-950 focus:border-slate-900'
                          : 'bg-[#070b12] border-white/14 text-white focus:border-cyan-400'
                      }`}
                    />
                  </div>
                  <div
                    role="group"
                    aria-label="Filter users"
                    className={`flex items-center p-0.5 rounded-lg border self-start sm:self-auto ${borderCls} ${subtleSurface}`}
                  >
                    {(['all', 'active', 'banned'] as ProfileFilterMode[]).map((mode) => {
                      const active = userFilter === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setUserFilter(mode)}
                          className={`h-8 px-3 rounded-md text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                            active
                              ? isLight
                                ? 'bg-white text-slate-950 shadow-xs'
                                : 'bg-white/14 text-white'
                              : mutedCls
                          }`}
                        >
                          {copy.users.filters[mode]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Compact High-Density Users Table */}
                <div className={`border rounded-xl overflow-x-auto ${borderCls}`}>
                  {loading && profiles.length === 0 ? (
                    <div className="p-4 space-y-2.5">
                      {[0, 1, 2].map((i) => (
                        <div
                          key={i}
                          className={`h-10 rounded-lg animate-pulse ${
                            isLight ? 'bg-slate-100' : 'bg-white/6'
                          }`}
                        />
                      ))}
                    </div>
                  ) : visibleProfiles.length === 0 ? (
                    <div className="px-6 py-12 text-center space-y-1.5">
                      <p className="font-semibold text-sm">{copy.users.emptyTitle}</p>
                      <p className={`text-xs ${mutedCls}`}>{copy.users.emptyBody}</p>
                    </div>
                  ) : (
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr
                          className={`border-b text-start ${borderCls} ${subtleSurface} ${mutedCls}`}
                        >
                          <th className="py-2.5 px-4 font-semibold text-start">
                            {copy.users.colEmail}
                          </th>
                          <th className="py-2.5 px-4 font-semibold text-start">
                            {copy.users.colRole}
                          </th>
                          <th className="py-2.5 px-4 font-semibold text-start">
                            {copy.users.colJoined}
                          </th>
                          <th className="py-2.5 px-4 font-semibold text-start">
                            {copy.users.colStatus}
                          </th>
                          <th className="py-2.5 px-4 font-semibold text-end">
                            {copy.users.colAction}
                          </th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${isLight ? 'divide-slate-200' : 'divide-white/8'}`}>
                        {visibleProfiles.map((p) => {
                          const isOwner = isSuperAdminEmail(p.email, superAdminEmail);
                          const isBusy = busyUserId === p.id;
                          return (
                            <tr
                              key={p.id}
                              data-testid={`admin-user-row-${p.email}`}
                              className={
                                isLight ? 'hover:bg-slate-50/90' : 'hover:bg-white/[0.03]'
                              }
                            >
                              <td className="py-2.5 px-4 font-mono-tabular font-medium">
                                <span dir="ltr">{p.email}</span>
                              </td>
                              <td className={`py-2.5 px-4 ${isOwner ? 'text-amber-400 font-semibold' : mutedCls}`}>
                                {isOwner ? copy.ownerRole : copy.memberRole}
                              </td>
                              <td className={`py-2.5 px-4 font-mono-tabular whitespace-nowrap ${mutedCls}`}>
                                {formatShortDate(p.created_at, language)}
                              </td>
                              <td className="py-2.5 px-4 whitespace-nowrap font-medium">
                                {p.is_banned ? (
                                  <span className="text-rose-500">{copy.users.statusBanned}</span>
                                ) : (
                                  <span className="text-emerald-500">{copy.users.statusActive}</span>
                                )}
                              </td>
                              <td className="py-2.5 px-4 text-end whitespace-nowrap">
                                {isOwner ? (
                                  <span className={`text-[11px] ${mutedCls}`}>
                                    {copy.users.protectedOwner}
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    data-testid={`ban-toggle-${p.email}`}
                                    onClick={() => void handleToggleBan(p)}
                                    className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50 whitespace-nowrap ${
                                      p.is_banned
                                        ? isLight
                                          ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                          : 'border-emerald-500/45 bg-emerald-500/12 text-emerald-200 hover:bg-emerald-500/24'
                                        : isLight
                                        ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                                        : 'border-rose-500/45 bg-rose-500/12 text-rose-200 hover:bg-rose-500/24'
                                    }`}
                                  >
                                    {isBusy ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : p.is_banned ? (
                                      <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                                    ) : (
                                      <Ban className="w-3.5 h-3.5" aria-hidden="true" />
                                    )}
                                    <span>
                                      {p.is_banned ? copy.users.unbanBtn : copy.users.banBtn}
                                    </span>
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </section>
            )}

            {/* TAB 2: COMPLAINTS & SUPPORT */}
            {activeTab === 'complaints' && (
              <section aria-label={copy.complaints.heading} className="space-y-5">
                <div className="space-y-1">
                  <h3 className="font-display text-lg sm:text-xl font-bold">
                    {copy.complaints.heading}
                  </h3>
                  <p className={`text-xs sm:text-sm ${mutedCls}`}>{copy.complaints.subheading}</p>
                </div>

                <div
                  className={`grid grid-cols-3 border rounded-xl divide-x ${
                    isRtl ? 'divide-x-reverse' : ''
                  } ${borderCls} ${isLight ? 'divide-slate-200' : 'divide-white/10'}`}
                >
                  <div className="px-4 py-3">
                    <p className={`text-xs ${mutedCls}`}>{copy.metrics.totalComplaints}</p>
                    <p className="font-mono-tabular text-xl sm:text-2xl font-bold mt-0.5">
                      <span dir="ltr" className="inline-block">
                        {metrics.totalComplaints}
                      </span>
                    </p>
                  </div>
                  <div className="px-4 py-3">
                    <p className={`text-xs ${mutedCls}`}>{copy.metrics.pendingComplaints}</p>
                    <p className="font-mono-tabular text-xl sm:text-2xl font-bold mt-0.5 text-amber-500">
                      <span dir="ltr" className="inline-block">
                        {metrics.pendingComplaints}
                      </span>
                    </p>
                  </div>
                  <div className="px-4 py-3">
                    <p className={`text-xs ${mutedCls}`}>{copy.metrics.resolvedComplaints}</p>
                    <p className="font-mono-tabular text-xl sm:text-2xl font-bold mt-0.5 text-emerald-500">
                      <span dir="ltr" className="inline-block">
                        {metrics.resolvedComplaints}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-sm">
                    <Search
                      className={`w-4 h-4 absolute top-1/2 -translate-y-1/2 start-3 ${mutedCls}`}
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={complaintSearch}
                      onChange={(e) => setComplaintSearch(e.target.value)}
                      placeholder={copy.complaints.searchPlaceholder}
                      aria-label={copy.complaints.searchPlaceholder}
                      className={`w-full h-9 ps-9 pe-3 rounded-lg border text-xs outline-none ${
                        isLight
                          ? 'bg-slate-50 border-slate-300 text-slate-950 focus:border-slate-900'
                          : 'bg-[#070b12] border-white/14 text-white focus:border-cyan-400'
                      }`}
                    />
                  </div>
                  <div
                    role="group"
                    aria-label="Filter complaints"
                    className={`flex items-center p-0.5 rounded-lg border self-start sm:self-auto ${borderCls} ${subtleSurface}`}
                  >
                    {(['all', 'pending', 'resolved'] as ComplaintFilterMode[]).map((mode) => {
                      const active = complaintFilter === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setComplaintFilter(mode)}
                          className={`h-8 px-3 rounded-md text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                            active
                              ? isLight
                                ? 'bg-white text-slate-950 shadow-xs'
                                : 'bg-white/14 text-white'
                              : mutedCls
                          }`}
                        >
                          {copy.complaints.filters[mode]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div
                  className={`border rounded-xl divide-y overflow-hidden ${borderCls} ${
                    isLight ? 'divide-slate-200' : 'divide-white/10'
                  }`}
                >
                  {loading && complaints.length === 0 ? (
                    <div className="p-4 space-y-3">
                      {[0, 1].map((i) => (
                        <div
                          key={i}
                          className={`h-20 rounded-lg animate-pulse ${
                            isLight ? 'bg-slate-100' : 'bg-white/6'
                          }`}
                        />
                      ))}
                    </div>
                  ) : visibleComplaints.length === 0 ? (
                    <div className="px-6 py-12 text-center space-y-1.5">
                      <p className="font-semibold text-sm">{copy.complaints.emptyTitle}</p>
                      <p className={`text-xs ${mutedCls}`}>{copy.complaints.emptyBody}</p>
                    </div>
                  ) : (
                    visibleComplaints.map((item) => {
                      const isResolved = item.status === 'resolved';
                      const isBusy = busyComplaintId === item.id;
                      const isConfirmingDelete = confirmDeleteId === item.id;
                      return (
                        <article
                          key={item.id}
                          data-testid={`admin-complaint-${item.id}`}
                          className="p-4 sm:p-5 space-y-3"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className={`flex flex-wrap items-center gap-2 text-xs ${mutedCls}`}>
                                <span
                                  className={`font-semibold ${
                                    isResolved ? 'text-emerald-500' : 'text-amber-500'
                                  }`}
                                >
                                  {isResolved
                                    ? copy.complaints.statusResolved
                                    : copy.complaints.statusPending}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>{copy.complaints.categories[item.category]}</span>
                                <span aria-hidden="true">·</span>
                                <span dir="ltr" className="font-mono-tabular">
                                  {item.user_email}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">
                                  {formatShortDate(item.created_at, language)}
                                </span>
                              </div>
                              <h4 className="text-sm font-semibold">
                                {item.subject || copy.complaints.noSubject}
                              </h4>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={isBusy}
                                data-testid={`resolve-complaint-${item.id}`}
                                onClick={() => void handleToggleComplaintStatus(item)}
                                className={`h-8 px-3 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50 whitespace-nowrap ${
                                  isResolved
                                    ? isLight
                                      ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                                      : 'border-white/15 text-slate-200 hover:bg-white/8'
                                    : isLight
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                    : 'border-emerald-500/45 bg-emerald-500/12 text-emerald-200 hover:bg-emerald-500/24'
                                }`}
                              >
                                {isBusy ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : isResolved ? (
                                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                )}
                                <span>
                                  {isResolved
                                    ? copy.complaints.reopenBtn
                                    : copy.complaints.resolveBtn}
                                </span>
                              </button>

                              {isConfirmingDelete ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    data-testid={`confirm-delete-complaint-${item.id}`}
                                    onClick={() => void handleDeleteComplaint(item.id)}
                                    className="h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                                  >
                                    {copy.complaints.confirmDeleteBtn}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => setConfirmDeleteId(null)}
                                    className={`h-8 px-2.5 rounded-lg border text-xs font-medium cursor-pointer whitespace-nowrap ${
                                      isLight
                                        ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                                        : 'border-white/15 text-slate-300 hover:bg-white/8'
                                    }`}
                                  >
                                    {copy.complaints.cancelBtn}
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  data-testid={`delete-complaint-${item.id}`}
                                  onClick={() => setConfirmDeleteId(item.id)}
                                  aria-label={copy.complaints.deleteBtn}
                                  className={`h-8 px-2.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap ${
                                    isLight
                                      ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                                      : 'border-rose-500/35 text-rose-300 hover:bg-rose-500/15'
                                  }`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span className="hidden sm:inline">
                                    {copy.complaints.deleteBtn}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>

                          <p
                            className={`text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words ${
                              isLight ? 'text-slate-700' : 'text-slate-300'
                            }`}
                          >
                            {item.message}
                          </p>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            )}

            {/* TAB 3: APP SETTINGS */}
            {activeTab === 'settings' && (
              <section aria-label={copy.settings.heading} className="space-y-6 max-w-3xl">
                <div className="space-y-1">
                  <h3 className="font-display text-lg sm:text-xl font-bold">
                    {copy.settings.heading}
                  </h3>
                  <p className={`text-xs sm:text-sm ${mutedCls}`}>{copy.settings.subheading}</p>
                </div>

                {/* Global Announcement Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleSaveSettings(draftAnnouncement, draftMaintenance);
                  }}
                  className={`border rounded-xl p-5 space-y-4 ${borderCls}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <label
                        htmlFor="admin-announcement-input"
                        className="font-display text-sm sm:text-base font-bold flex items-center gap-2"
                      >
                        <Megaphone className="w-4 h-4 text-amber-400" aria-hidden="true" />
                        <span>{copy.settings.announcementTitle}</span>
                      </label>
                      <p className={`text-xs ${mutedCls}`}>{copy.settings.announcementHint}</p>
                    </div>
                    <span dir="ltr" className={`font-mono-tabular text-xs shrink-0 ${mutedCls}`}>
                      {draftAnnouncement.length} / {MAX_ANNOUNCEMENT_LENGTH}
                    </span>
                  </div>

                  <textarea
                    id="admin-announcement-input"
                    data-testid="admin-announcement-input"
                    rows={3}
                    maxLength={MAX_ANNOUNCEMENT_LENGTH}
                    value={draftAnnouncement}
                    onChange={(e) => setDraftAnnouncement(e.target.value)}
                    placeholder={copy.settings.announcementPlaceholder}
                    className={`w-full p-3 rounded-lg border text-sm leading-relaxed outline-none resize-y ${
                      isLight
                        ? 'bg-slate-50 border-slate-300 text-slate-950 placeholder:text-slate-400 focus:border-slate-900'
                        : 'bg-[#070b12] border-white/14 text-white placeholder:text-slate-500 focus:border-cyan-400'
                    }`}
                  />

                  {draftAnnouncement.trim() && (
                    <div className="space-y-1.5">
                      <p className={`text-[11px] font-medium ${mutedCls}`}>
                        {copy.settings.previewLabel}
                      </p>
                      <div
                        className={`rounded-lg border px-3 py-2 text-xs flex items-center gap-2 ${
                          isLight
                            ? 'bg-amber-50 border-amber-300 text-amber-950'
                            : 'bg-[#121622] border-amber-400/30 text-amber-50'
                        }`}
                      >
                        <Megaphone className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                        <span className="truncate">{draftAnnouncement.trim()}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="submit"
                      data-testid="admin-save-settings-btn"
                      disabled={savingSettings}
                      className="h-9 px-4 rounded-lg text-xs font-display font-bold inline-flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-90 disabled:opacity-60 whitespace-nowrap"
                      style={{ backgroundColor: theme.accentHex, color: theme.accentFgHex }}
                    >
                      {savingSettings && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>{savingSettings ? copy.settings.savingBtn : copy.settings.saveBtn}</span>
                    </button>

                    {(draftAnnouncement.trim().length > 0 ||
                      appSettings.announcement.trim().length > 0) && (
                      <button
                        type="button"
                        data-testid="admin-clear-announcement-btn"
                        disabled={savingSettings}
                        onClick={() => {
                          setDraftAnnouncement('');
                          void handleSaveSettings('', draftMaintenance, copy.settings.clearedToast);
                        }}
                        className={`h-9 px-3.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors disabled:opacity-50 whitespace-nowrap ${
                          isLight
                            ? 'border-slate-300 text-slate-700 hover:bg-slate-100'
                            : 'border-white/15 text-slate-200 hover:bg-white/8'
                        }`}
                      >
                        {copy.settings.clearBtn}
                      </button>
                    )}
                  </div>
                </form>

                {/* Maintenance Mode Switch */}
                <div
                  className={`border rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    draftMaintenance
                      ? isLight
                        ? 'border-amber-300 bg-amber-50/50'
                        : 'border-amber-400/40 bg-amber-500/[0.06]'
                      : borderCls
                  }`}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                      <h4 className="font-display text-sm sm:text-base font-bold">
                        {copy.settings.maintenanceTitle}
                      </h4>
                      <span aria-hidden="true" className={mutedCls}>
                        ·
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          draftMaintenance ? 'text-amber-500' : 'text-emerald-500'
                        }`}
                      >
                        {draftMaintenance
                          ? copy.settings.maintenanceOn
                          : copy.settings.maintenanceOff}
                      </span>
                    </div>
                    <p className={`text-xs leading-relaxed ${mutedCls}`}>
                      {copy.settings.maintenanceHint}
                    </p>
                    <p className={`text-[11px] ${mutedCls}`}>
                      {copy.settings.maintenanceBypassNote}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    data-testid="admin-maintenance-switch"
                    aria-checked={draftMaintenance}
                    aria-label={copy.settings.maintenanceTitle}
                    disabled={savingSettings}
                    onClick={() => {
                      const next = !draftMaintenance;
                      setDraftMaintenance(next);
                      void handleSaveSettings(draftAnnouncement, next);
                    }}
                    className={`relative w-12 h-7 rounded-full transition-colors shrink-0 cursor-pointer disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                      draftMaintenance
                        ? 'bg-amber-500'
                        : isLight
                        ? 'bg-slate-300'
                        : 'bg-white/20'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`block w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-150 ${
                        draftMaintenance
                          ? isRtl
                            ? '-translate-x-6'
                            : 'translate-x-6'
                          : isRtl
                          ? '-translate-x-1'
                          : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>

                {/* Super Admin Biometric Lock (Huawei Fingerprint / iPhone Face ID) */}
                <AdminBiometricSettingsCard
                  theme={theme}
                  isLight={isLight}
                  borderCls={borderCls}
                  mutedCls={mutedCls}
                  onDevicesChanged={onBiometricDevicesChanged}
                  onLockNow={onLockAdminNow}
                />
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
