import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { motion } from 'framer-motion';
import {
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { getIconComponent } from '../lib/icons';
import { seedInitialDirectory } from '../lib/seedData';
import {
  extractDomain,
  LIMITS,
  slugify,
  validateAdminInput,
  validateSettingsInput,
} from '../lib/validation';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  type AdminRecord,
  type AppCredential,
  type AppItem,
  type Category,
  type PortalSettings,
} from '../types';
import { AdminAppFormModal, type AppFormValues } from './AdminAppFormModal';
import { AdminCategoryModal, type CategoryFormValues } from './AdminCategoryModal';
import { AdminCredentialModal, type CredentialFormValues } from './AdminCredentialModal';
import { AppIconTile } from './AppIconTile';
import { Modal } from './Modal';

type AdminSection = 'apps' | 'categories' | 'passwords' | 'settings';

interface AdminViewProps {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  adminCheckLoading: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  apps: AppItem[];
  categories: Category[];
  settings: PortalSettings;
  onRefreshData: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function AdminView({
  user,
  authReady,
  isAdmin,
  adminCheckLoading,
  onSignIn,
  onSignOut,
  apps,
  categories,
  settings,
  onRefreshData,
  onNotify,
}: AdminViewProps) {
  const [section, setSection] = useState<AdminSection>('apps');
  const [signingIn, setSigningIn] = useState(false);

  // Apps Table Filters
  const [tableSearch, setTableSearch] = useState('');
  const [tableCategory, setTableCategory] = useState('all');
  const [tableStatus, setTableStatus] = useState<'all' | 'active' | 'archived'>('all');

  // Modals & Mutations
  const [appModalOpen, setAppModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<AppItem | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<
    | { type: 'app'; item: AppItem }
    | { type: 'category'; item: Category }
    | { type: 'credential'; item: AppCredential }
    | null
  >(null);
  const [submitting, setSubmitting] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Settings form state
  const [siteTitle, setSiteTitle] = useState(settings.siteTitle);
  const [siteTagline, setSiteTagline] = useState(settings.siteTagline);
  const [footerText, setFooterText] = useState(settings.footerText);
  const [savingSettings, setSavingSettings] = useState(false);

  // Additional Admin records
  const [adminsList, setAdminsList] = useState<AdminRecord[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);

  // App credentials (admin-only passwords)
  const [credentials, setCredentials] = useState<AppCredential[]>([]);
  const [loadingCredentials, setLoadingCredentials] = useState(false);
  const [credSearch, setCredSearch] = useState('');
  const [credModalOpen, setCredModalOpen] = useState(false);
  const [editingCredential, setEditingCredential] = useState<AppCredential | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSiteTitle(settings.siteTitle);
    setSiteTagline(settings.siteTagline);
    setFooterText(settings.footerText);
  }, [settings]);

  useEffect(() => {
    if (!isAdmin || section !== 'settings') return;
    let active = true;
    const loadAdmins = async () => {
      setLoadingAdmins(true);
      try {
        const snap = await getDocs(queryLimitAdmins());
        if (!active) return;
        const rows: AdminRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            uid: d.id,
            email: String(data.email ?? ''),
            displayName: String(data.displayName ?? ''),
            addedBy: String(data.addedBy ?? ''),
            createdAt: data.createdAt ?? null,
          };
        });
        setAdminsList(rows);
      } catch (err) {
        if (active) {
          handleFirestoreError(err, OperationType.LIST, 'admins');
        }
      } finally {
        if (active) setLoadingAdmins(false);
      }
    };
    void loadAdmins();
    return () => {
      active = false;
    };
  }, [isAdmin, section]);

  useEffect(() => {
    if (!isAdmin || section !== 'passwords') return;
    let active = true;
    const loadCredentials = async () => {
      setLoadingCredentials(true);
      try {
        const snap = await getDocs(query(collection(db, 'appCredentials'), limit(200)));
        if (!active) return;
        const rows: AppCredential[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            appId: String(data.appId ?? ''),
            label: String(data.label ?? ''),
            username: String(data.username ?? ''),
            password: String(data.password ?? ''),
            notes: String(data.notes ?? ''),
            createdAt: data.createdAt ?? null,
            updatedAt: data.updatedAt ?? null,
            createdBy: String(data.createdBy ?? ''),
          };
        });
        setCredentials(rows);
      } catch (err) {
        if (active) {
          handleFirestoreError(err, OperationType.LIST, 'appCredentials');
        }
      } finally {
        if (active) setLoadingCredentials(false);
      }
    };
    void loadCredentials();
    return () => {
      active = false;
    };
  }, [isAdmin, section]);

  const appMap = useMemo(() => new Map(apps.map((a) => [a.id, a])), [apps]);

  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories],
  );

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'id')),
    [categories],
  );

  const filteredCredentials = useMemo(() => {
    const q = credSearch.trim().toLowerCase();
    return credentials
      .filter((item) => {
        if (!q) return true;
        const linkedTitle = appMap.get(item.appId)?.title.toLowerCase() ?? '';
        return (
          item.label.toLowerCase().includes(q) ||
          item.username.toLowerCase().includes(q) ||
          item.notes.toLowerCase().includes(q) ||
          linkedTitle.includes(q)
        );
      })
      .sort((a, b) => a.label.localeCompare(b.label, 'id'));
  }, [credentials, credSearch, appMap]);

  const filteredApps = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return apps
      .filter((app) => {
        if (tableCategory !== 'all' && app.categoryId !== tableCategory) return false;
        if (tableStatus !== 'all' && app.status !== tableStatus) return false;
        if (!q) return true;
        const catName = categoryMap.get(app.categoryId)?.name.toLowerCase() ?? '';
        return (
          app.title.toLowerCase().includes(q) ||
          app.url.toLowerCase().includes(q) ||
          app.description.toLowerCase().includes(q) ||
          catName.includes(q)
        );
      })
      .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'id'));
  }, [apps, tableSearch, tableCategory, tableStatus, categoryMap]);

  const appCountsByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const app of apps) {
      counts.set(app.categoryId, (counts.get(app.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [apps]);

  const stats = useMemo(
    () => ({
      totalApps: apps.length,
      activeApps: apps.filter((a) => a.status === 'active').length,
      featuredApps: apps.filter((a) => a.featured).length,
      totalCategories: categories.length,
    }),
    [apps, categories],
  );

  const handleGoogleSignIn = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  const handleSaveApp = async (values: AppFormValues) => {
    if (!user) return;
    setSubmitting(true);
    try {
      const now = serverTimestamp();
      if (editingApp) {
        await updateDoc(doc(db, 'apps', editingApp.id), {
          title: values.title,
          description: values.description,
          url: values.url,
          categoryId: values.categoryId,
          icon: values.icon,
          accentColor: values.accentColor,
          imageUrl: values.imageUrl,
          featured: values.featured,
          status: values.status,
          order: values.order,
          updatedAt: now,
        });
        onNotify('success', `Aplikasi "${values.title}" berhasil diperbarui.`);
      } else {
        const baseId = slugify(values.title) || 'app';
        const appId = `${baseId}-${Date.now().toString(36)}`.slice(0, LIMITS.idMax);
        await setDoc(doc(db, 'apps', appId), {
          title: values.title,
          description: values.description,
          url: values.url,
          categoryId: values.categoryId,
          icon: values.icon,
          accentColor: values.accentColor,
          imageUrl: values.imageUrl,
          featured: values.featured,
          status: values.status,
          order: values.order,
          createdAt: now,
          updatedAt: now,
          createdBy: user.uid,
        });
        onNotify('success', `Aplikasi "${values.title}" berhasil ditambahkan.`);
      }
      setAppModalOpen(false);
      setEditingApp(null);
      await onRefreshData();
    } catch (err) {
      onNotify('error', 'Gagal menyimpan aplikasi. Periksa izin dan data isian.');
      handleFirestoreError(err, editingApp ? OperationType.UPDATE : OperationType.CREATE, 'apps');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickToggleApp = async (
    app: AppItem,
    patch: Partial<Pick<AppItem, 'featured' | 'status'>>,
  ) => {
    try {
      await updateDoc(doc(db, 'apps', app.id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      await onRefreshData();
      onNotify('success', `Status "${app.title}" diperbarui.`);
    } catch (err) {
      onNotify('error', 'Gagal memperbarui status aplikasi.');
      handleFirestoreError(err, OperationType.UPDATE, `apps/${app.id}`);
    }
  };

  const handleSaveCategory = async (values: CategoryFormValues) => {
    if (!user) return;
    setSubmitting(true);
    try {
      const now = serverTimestamp();
      if (editingCategory) {
        await updateDoc(doc(db, 'categories', editingCategory.id), {
          name: values.name,
          slug: values.slug,
          description: values.description,
          icon: values.icon,
          order: values.order,
          status: values.status,
          updatedAt: now,
        });
        onNotify('success', `Kategori "${values.name}" berhasil diperbarui.`);
      } else {
        const rawId = slugify(values.slug || values.name) || 'kategori';
        const existingIds = new Set(categories.map((c) => c.id));
        const categoryId = existingIds.has(rawId)
          ? `${rawId}-${Date.now().toString(36)}`
          : rawId;
        await setDoc(doc(db, 'categories', categoryId), {
          name: values.name,
          slug: values.slug,
          description: values.description,
          icon: values.icon,
          order: values.order,
          status: values.status,
          createdAt: now,
          updatedAt: now,
          createdBy: user.uid,
        });
        onNotify('success', `Kategori "${values.name}" berhasil ditambahkan.`);
      }
      setCategoryModalOpen(false);
      setEditingCategory(null);
      await onRefreshData();
    } catch (err) {
      onNotify('error', 'Gagal menyimpan kategori.');
      handleFirestoreError(
        err,
        editingCategory ? OperationType.UPDATE : OperationType.CREATE,
        'categories',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveCredential = async (values: CredentialFormValues) => {
    if (!user) return;
    setSubmitting(true);
    try {
      const now = serverTimestamp();
      if (editingCredential) {
        await updateDoc(doc(db, 'appCredentials', editingCredential.id), {
          appId: values.appId,
          label: values.label,
          username: values.username,
          password: values.password,
          notes: values.notes,
          updatedAt: now,
        });
        setCredentials((prev) =>
          prev.map((row) =>
            row.id === editingCredential.id
              ? { ...row, ...values }
              : row,
          ),
        );
        onNotify('success', `Informasi password "${values.label}" diperbarui.`);
      } else {
        const baseId = slugify(values.label) || 'akses';
        const credentialId = `${baseId}-${Date.now().toString(36)}`.slice(0, LIMITS.idMax);
        await setDoc(doc(db, 'appCredentials', credentialId), {
          appId: values.appId,
          label: values.label,
          username: values.username,
          password: values.password,
          notes: values.notes,
          createdAt: now,
          updatedAt: now,
          createdBy: user.uid,
        });
        setCredentials((prev) => [
          ...prev,
          {
            id: credentialId,
            appId: values.appId,
            label: values.label,
            username: values.username,
            password: values.password,
            notes: values.notes,
            createdAt: null,
            updatedAt: null,
            createdBy: user.uid,
          },
        ]);
        onNotify('success', `Informasi password "${values.label}" disimpan.`);
      }
      setCredModalOpen(false);
      setEditingCredential(null);
    } catch (err) {
      onNotify('error', 'Gagal menyimpan informasi password.');
      handleFirestoreError(
        err,
        editingCredential ? OperationType.UPDATE : OperationType.CREATE,
        'appCredentials',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyText = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      onNotify('success', `${label} disalin ke papan klip.`);
    } catch {
      onNotify('error', `Gagal menyalin ${label.toLowerCase()}.`);
    }
  };

  const handleToggleReveal = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      if (deleteTarget.type === 'app') {
        await deleteDoc(doc(db, 'apps', deleteTarget.item.id));
        onNotify('success', `Aplikasi "${deleteTarget.item.title}" dihapus.`);
      } else if (deleteTarget.type === 'category') {
        await deleteDoc(doc(db, 'categories', deleteTarget.item.id));
        onNotify('success', `Kategori "${deleteTarget.item.name}" dihapus.`);
      } else {
        await deleteDoc(doc(db, 'appCredentials', deleteTarget.item.id));
        setCredentials((prev) => prev.filter((row) => row.id !== deleteTarget.item.id));
        onNotify('success', `Informasi password "${deleteTarget.item.label}" dihapus.`);
      }
      setDeleteTarget(null);
      if (deleteTarget.type !== 'credential') {
        await onRefreshData();
      }
    } catch (err) {
      onNotify('error', 'Gagal menghapus data.');
      const targetCollection =
        deleteTarget.type === 'app'
          ? 'apps'
          : deleteTarget.type === 'category'
            ? 'categories'
            : 'appCredentials';
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `${targetCollection}/${deleteTarget.item.id}`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSeed = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedInitialDirectory(user.uid);
      await onRefreshData();
      onNotify('success', 'Data contoh berhasil dimuat (5 kategori & 10 aplikasi).');
    } catch (err) {
      onNotify('error', 'Gagal memuat data contoh.');
      console.error(err);
    } finally {
      setSeeding(false);
    }
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings: {
        siteTitle: settings.siteTitle,
        siteTagline: settings.siteTagline,
        footerText: settings.footerText,
      },
      categories: sortedCategories.map(({ id, name, slug, description, icon, order, status }) => ({
        id,
        name,
        slug,
        description,
        icon,
        order,
        status,
      })),
      apps: apps.map(
        ({ id, title, description, url, categoryId, icon, accentColor, imageUrl, featured, status, order }) => ({
          id,
          title,
          description,
          url,
          categoryId,
          icon,
          accentColor,
          imageUrl,
          featured,
          status,
          order,
        }),
      ),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const downloadUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `dani-app-web-project-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(downloadUrl);
    onNotify('success', 'Cadangan JSON berhasil diunduh.');
  };

  const handleSaveSettings = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    const error = validateSettingsInput({ siteTitle, siteTagline, footerText });
    if (error) {
      onNotify('error', error);
      return;
    }
    setSavingSettings(true);
    try {
      await setDoc(doc(db, 'settings', 'portal'), {
        siteTitle: siteTitle.trim(),
        siteTagline: siteTagline.trim(),
        footerText: footerText.trim(),
        updatedAt: serverTimestamp(),
        updatedBy: user.uid,
      });
      await onRefreshData();
      onNotify('success', 'Pengaturan portal berhasil disimpan.');
    } catch (err) {
      onNotify('error', 'Gagal menyimpan pengaturan portal.');
      handleFirestoreError(err, OperationType.WRITE, 'settings/portal');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddAdmin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!user) return;
    const error = validateAdminInput({
      uid: newAdminUid,
      email: newAdminEmail,
      displayName: newAdminName,
    });
    if (error) {
      onNotify('error', error);
      return;
    }
    setAddingAdmin(true);
    try {
      const uid = newAdminUid.trim();
      await setDoc(doc(db, 'admins', uid), {
        email: newAdminEmail.trim().toLowerCase(),
        displayName: newAdminName.trim(),
        addedBy: user.uid,
        createdAt: serverTimestamp(),
      });
      setAdminsList((prev) => [
        ...prev.filter((row) => row.uid !== uid),
        {
          uid,
          email: newAdminEmail.trim().toLowerCase(),
          displayName: newAdminName.trim(),
          addedBy: user.uid,
          createdAt: null,
        },
      ]);
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      onNotify('success', 'Administrator baru berhasil ditambahkan.');
    } catch (err) {
      onNotify('error', 'Gagal menambahkan administrator.');
      handleFirestoreError(err, OperationType.CREATE, 'admins');
    } finally {
      setAddingAdmin(false);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    try {
      await deleteDoc(doc(db, 'admins', uid));
      setAdminsList((prev) => prev.filter((row) => row.uid !== uid));
      onNotify('success', 'Akses administrator dicabut.');
    } catch (err) {
      onNotify('error', 'Gagal mencabut akses administrator.');
      handleFirestoreError(err, OperationType.DELETE, `admins/${uid}`);
    }
  };

  const handleCopyUid = async (uid: string) => {
    try {
      await navigator.clipboard.writeText(uid);
      onNotify('success', 'UID berhasil disalin.');
    } catch {
      onNotify('info', `UID: ${uid}`);
    }
  };

  if (!authReady || adminCheckLoading) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16">
        <div className="mx-auto max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center animate-pulse">
          <div className="mx-auto h-11 w-11 rounded-xl bg-slate-200 dark:bg-slate-800" />
          <div className="mx-auto mt-4 h-4 w-40 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="mx-auto mt-2 h-3 w-64 rounded bg-slate-100 dark:bg-slate-800/70" />
        </div>
      </div>
    );
  }

  // Not signed in view
  if (!user) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center"
        >
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-blue-200/80 dark:border-blue-500/25 bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Panel Admin
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Masuk dengan akun Google administrator untuk mengelola tautan aplikasi, kategori, dan pengaturan portal.
          </p>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={signingIn}
            className="mt-6 inline-flex w-full items-center justify-center gap-2.5 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {signingIn ? 'Membuka Google...' : 'Masuk dengan Google'}
          </button>
        </motion.div>
      </div>
    );
  }

  // Signed in but not admin
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="mx-auto max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Akses Terbatas
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Akun <span className="font-medium text-slate-900 dark:text-slate-100">{user.email}</span> belum terdaftar sebagai administrator.
          </p>
          <div className="mt-4 flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 px-3 py-2 text-left">
            <div className="min-w-0">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">UID Akun Anda</p>
              <p className="truncate font-mono text-xs text-slate-800 dark:text-slate-200">
                {user.uid}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopyUid(user.uid)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Salin UID"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            Keluar Akun
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Panel Admin
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Masuk sebagai <span className="text-slate-800 dark:text-slate-200 font-medium">{user.email}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {apps.length === 0 && categories.length === 0 && (
            <button
              type="button"
              onClick={handleSeed}
              disabled={seeding}
              className="inline-flex items-center gap-2 rounded-lg border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/10 px-3.5 py-2 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-500/20 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" />
              {seeding ? 'Memuat...' : 'Muat Data Contoh'}
            </button>
          )}
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Ekspor JSON
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar
          </button>
        </div>
      </div>

      {/* Flat 4-Column Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800 border-b border-slate-200 dark:border-slate-800">
        {[
          { label: 'Total Aplikasi', value: stats.totalApps },
          { label: 'Aplikasi Aktif', value: stats.activeApps },
          { label: 'Unggulan', value: stats.featuredApps },
          { label: 'Total Kategori', value: stats.totalCategories },
        ].map((metric) => (
          <div key={metric.label} className="py-5 px-4 first:pl-0">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {metric.label}
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {metric.value}
            </p>
          </div>
        ))}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="mt-6 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'apps', label: 'Daftar Aplikasi' },
              { id: 'categories', label: 'Kelola Kategori' },
              { id: 'passwords', label: 'Password Aplikasi' },
              { id: 'settings', label: 'Pengaturan' },
            ] as const
          ).map((tab) => {
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`relative pb-3 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
                {active && (
                  <motion.span
                    layoutId="adminTabLine"
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-blue-600 dark:bg-blue-400"
                  />
                )}
              </button>
            );
          })}
        </div>

        {section === 'apps' && (
          <button
            type="button"
            disabled={categories.length === 0}
            onClick={() => {
              setEditingApp(null);
              setAppModalOpen(true);
            }}
            className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
            title={categories.length === 0 ? 'Buat kategori terlebih dahulu' : undefined}
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Aplikasi
          </button>
        )}

        {section === 'categories' && (
          <button
            type="button"
            onClick={() => {
              setEditingCategory(null);
              setCategoryModalOpen(true);
            }}
            className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Kategori
          </button>
        )}

        {section === 'passwords' && (
          <button
            type="button"
            onClick={() => {
              setEditingCredential(null);
              setCredModalOpen(true);
            }}
            className="mb-2 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Password
          </button>
        )}
      </div>

      {/* SECTION: APPS */}
      {section === 'apps' && (
        <div className="mt-6 space-y-4">
          {/* Table Filter Row */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Cari aplikasi di tabel..."
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="flex items-center gap-2.5">
              <select
                value={tableCategory}
                onChange={(e) => setTableCategory(e.target.value)}
                aria-label="Filter kategori"
                className="h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <option value="all">Semua Kategori</option>
                {sortedCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>

              <select
                value={tableStatus}
                onChange={(e) => setTableStatus(e.target.value as 'all' | 'active' | 'archived')}
                aria-label="Filter status"
                className="h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <option value="all">Semua Status</option>
                <option value="active">Aktif</option>
                <option value="archived">Arsip</option>
              </select>
            </div>
          </div>

          {categories.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-6 py-12 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Belum ada kategori. Tambahkan kategori terlebih dahulu atau klik <span className="font-semibold">Muat Data Contoh</span> di atas.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSection('categories');
                  setEditingCategory(null);
                  setCategoryModalOpen(true);
                }}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Buat Kategori Pertama
              </button>
            </div>
          ) : filteredApps.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-6 py-12 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Tidak ada aplikasi yang sesuai filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
              <table className="w-full min-w-[700px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900/50 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4">Aplikasi</th>
                    <th className="py-3 px-4">Kategori</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Urutan</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  {filteredApps.map((app) => {
                    const cat = categoryMap.get(app.categoryId);
                    return (
                      <tr
                        key={app.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/35 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-0">
                            <AppIconTile
                              icon={app.icon}
                              accentColor={app.accentColor}
                              imageUrl={app.imageUrl}
                              title={app.title}
                              size="sm"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                  {app.title}
                                </p>
                                {app.featured && (
                                  <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400 shrink-0">
                                    Unggulan
                                  </span>
                                )}
                              </div>
                              <a
                                href={app.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 truncate max-w-[260px]"
                              >
                                {extractDomain(app.url)}
                                <ExternalLink className="h-3 w-3 shrink-0" />
                              </a>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {cat?.name ?? app.categoryId}
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <span
                            className={
                              app.status === 'active'
                                ? 'font-medium text-emerald-700 dark:text-emerald-400'
                                : 'font-medium text-slate-500 dark:text-slate-400'
                            }
                          >
                            {app.status === 'active' ? 'Aktif' : 'Arsip'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-slate-600 dark:text-slate-400">
                          {app.order}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => handleQuickToggleApp(app, { featured: !app.featured })}
                              title={app.featured ? 'Hapus dari unggulan' : 'Jadikan unggulan'}
                              aria-label={app.featured ? 'Hapus dari unggulan' : 'Jadikan unggulan'}
                              className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                                app.featured
                                  ? 'text-amber-500 bg-amber-50 dark:bg-amber-500/15'
                                  : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                              }`}
                            >
                              <Star className={`h-4 w-4 ${app.featured ? 'fill-current' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleQuickToggleApp(app, {
                                  status: app.status === 'active' ? 'archived' : 'active',
                                })
                              }
                              title={app.status === 'active' ? 'Arsipkan' : 'Aktifkan'}
                              aria-label={app.status === 'active' ? 'Arsipkan aplikasi' : 'Aktifkan aplikasi'}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              {app.status === 'active' ? (
                                <Eye className="h-4 w-4" />
                              ) : (
                                <EyeOff className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingApp(app);
                                setAppModalOpen(true);
                              }}
                              title="Edit"
                              aria-label={`Edit ${app.title}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget({ type: 'app', item: app })}
                              title="Hapus"
                              aria-label={`Hapus ${app.title}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SECTION: CATEGORIES */}
      {section === 'categories' && (
        <div className="mt-6">
          {sortedCategories.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-6 py-12 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Belum ada kategori. Klik <span className="font-semibold">Tambah Kategori</span> untuk mulai.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
              {sortedCategories.map((cat) => {
                const Icon = getIconComponent(cat.icon);
                const appCount = appCountsByCategory.get(cat.id) ?? 0;
                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/35 transition-colors"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
                        <Icon className="h-5 w-5" strokeWidth={1.8} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm">
                          <h3 className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {cat.name}
                          </h3>
                          {cat.status === 'hidden' && (
                            <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                              Tersembunyi
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                          <span className="font-mono">{cat.slug}</span>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="font-mono tabular-nums">{appCount} aplikasi</span>
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          <span className="font-mono tabular-nums">Urutan {cat.order}</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategory(cat);
                          setCategoryModalOpen(true);
                        }}
                        aria-label={`Edit kategori ${cat.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={appCount > 0}
                        title={
                          appCount > 0
                            ? 'Pindahkan atau hapus aplikasi di kategori ini terlebih dahulu'
                            : 'Hapus kategori'
                        }
                        aria-label={`Hapus kategori ${cat.name}`}
                        onClick={() => setDeleteTarget({ type: 'category', item: cat })}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION: PASSWORDS */}
      {section === 'passwords' && (
        <div className="mt-6 space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/50 px-4 py-3 text-xs text-slate-600 dark:text-slate-400">
            <Lock className="h-4 w-4 shrink-0 mt-0.5 text-slate-500 dark:text-slate-400" />
            <p className="leading-relaxed">
              Informasi di tab ini tersimpan terpisah dan hanya dapat dibaca oleh administrator terdaftar (tidak disertakan pada file Ekspor JSON). Hindari menyimpan kata sandi email utama atau perbankan di sini.
            </p>
          </div>

          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={credSearch}
              onChange={(e) => setCredSearch(e.target.value)}
              placeholder="Cari nama aplikasi, username, atau catatan..."
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>

          {loadingCredentials ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-3 animate-pulse">
              <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
              <div className="h-4 w-3/4 rounded bg-slate-100 dark:bg-slate-800/70" />
            </div>
          ) : filteredCredentials.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-6 py-12 text-center">
              <KeyRound className="mx-auto h-6 w-6 text-slate-400 mb-3" />
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {credentials.length === 0
                  ? 'Belum ada informasi password tersimpan'
                  : 'Tidak ada data yang cocok dengan pencarian'}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {credentials.length === 0
                  ? 'Klik Tambah Password untuk mencatat akun dan kode akses aplikasi secara terpusat.'
                  : 'Coba kata kunci lain untuk melihat catatan akses lainnya.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827]">
              {filteredCredentials.map((item) => {
                const linkedApp = item.appId ? appMap.get(item.appId) : undefined;
                const isRevealed = Boolean(revealedIds[item.id]);
                return (
                  <div
                    key={item.id}
                    className="p-5 hover:bg-slate-50/60 dark:hover:bg-slate-800/25 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        {linkedApp ? (
                          <AppIconTile
                            icon={linkedApp.icon}
                            accentColor={linkedApp.accentColor}
                            imageUrl={linkedApp.imageUrl}
                            title={linkedApp.title}
                            size="sm"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            <KeyRound className="h-4 w-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {item.label}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {linkedApp ? linkedApp.title : 'Umum / Layanan Lainnya'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCredential(item);
                            setCredModalOpen(true);
                          }}
                          aria-label={`Edit ${item.label}`}
                          title="Edit"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ type: 'credential', item })}
                          aria-label={`Hapus ${item.label}`}
                          title="Hapus"
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 sm:pl-12">
                      {/* Username field */}
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Username / Email
                          </p>
                          <p className="font-mono text-xs text-slate-800 dark:text-slate-200 truncate">
                            {item.username || '—'}
                          </p>
                        </div>
                        {item.username && (
                          <button
                            type="button"
                            onClick={() => handleCopyText(item.username, 'Username')}
                            aria-label="Salin username"
                            title="Salin username"
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Password field */}
                      <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 px-3 py-2">
                        <div className="min-w-0">
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Password / Kode Akses
                          </p>
                          <p className="font-mono text-xs text-slate-800 dark:text-slate-200 truncate">
                            {isRevealed ? item.password : '••••••••••••'}
                          </p>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleReveal(item.id)}
                            aria-label={isRevealed ? 'Sembunyikan password' : 'Tampilkan password'}
                            title={isRevealed ? 'Sembunyikan password' : 'Tampilkan password'}
                            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            {isRevealed ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyText(item.password, 'Password')}
                            aria-label="Salin password"
                            title="Salin password"
                            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {item.notes && (
                      <p className="mt-3 sm:pl-12 text-xs text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line">
                        {item.notes}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION: SETTINGS */}
      {section === 'settings' && (
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Portal Identity */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Identitas Portal
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Atur nama utama, deskripsi singkat, dan teks footer pada halaman publik.
            </p>
            <form onSubmit={handleSaveSettings} className="mt-5 space-y-4">
              <div>
                <label htmlFor="setting-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Nama Portal
                </label>
                <input
                  id="setting-title"
                  type="text"
                  required
                  maxLength={LIMITS.siteTitleMax}
                  value={siteTitle}
                  onChange={(e) => setSiteTitle(e.target.value)}
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label htmlFor="setting-tagline" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Deskripsi Halaman Utama
                </label>
                <textarea
                  id="setting-tagline"
                  rows={3}
                  maxLength={LIMITS.siteTaglineMax}
                  value={siteTagline}
                  onChange={(e) => setSiteTagline(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              <div>
                <label htmlFor="setting-footer" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Teks Footer
                </label>
                <input
                  id="setting-footer"
                  type="text"
                  maxLength={LIMITS.footerTextMax}
                  value={footerText}
                  onChange={(e) => setFooterText(e.target.value)}
                  className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan'}
              </button>
            </form>
          </section>

          {/* Admin Access List */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Administrator Terdaftar
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Admin utama ({BOOTSTRAPPED_ADMIN_EMAIL}) selalu memiliki akses penuh. Anda dapat menambahkan admin tambahan menggunakan UID akun Firebase mereka.
            </p>

            <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800 border-t border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between py-3 text-sm">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                    {BOOTSTRAPPED_ADMIN_EMAIL}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Admin utama</p>
                </div>
              </div>
              {loadingAdmins ? (
                <p className="py-3 text-xs text-slate-400">Memuat daftar admin...</p>
              ) : (
                adminsList.map((row) => (
                  <div key={row.uid} className="flex items-center justify-between gap-3 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                        {row.displayName || row.email}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {row.email} · <span className="font-mono">{row.uid.slice(0, 12)}…</span>
                      </p>
                    </div>
                    {row.uid !== user.uid && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAdmin(row.uid)}
                        aria-label={`Cabut akses ${row.email}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddAdmin} className="mt-5 space-y-3">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Tambah Admin Tambahan
              </p>
              <input
                type="text"
                required
                value={newAdminUid}
                onChange={(e) => setNewAdminUid(e.target.value)}
                placeholder="UID Firebase pengguna"
                className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="Email Google"
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
                <input
                  type="text"
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="Nama (opsional)"
                  className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="submit"
                disabled={addingAdmin}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" />
                {addingAdmin ? 'Menambahkan...' : 'Tambah Admin'}
              </button>
            </form>
          </section>
        </div>
      )}

      {/* App Create/Edit Modal */}
      <AdminAppFormModal
        open={appModalOpen}
        onClose={() => {
          setAppModalOpen(false);
          setEditingApp(null);
        }}
        editingApp={editingApp}
        categories={sortedCategories}
        defaultOrder={apps.length + 1}
        submitting={submitting}
        onSubmit={handleSaveApp}
      />

      {/* Category Create/Edit Modal */}
      <AdminCategoryModal
        open={categoryModalOpen}
        onClose={() => {
          setCategoryModalOpen(false);
          setEditingCategory(null);
        }}
        editingCategory={editingCategory}
        defaultOrder={categories.length + 1}
        submitting={submitting}
        onSubmit={handleSaveCategory}
      />

      {/* Credential Create/Edit Modal */}
      <AdminCredentialModal
        open={credModalOpen}
        onClose={() => {
          setCredModalOpen(false);
          setEditingCredential(null);
        }}
        editingCredential={editingCredential}
        apps={apps}
        submitting={submitting}
        onSubmit={handleSaveCredential}
      />

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Konfirmasi Penghapusan"
        maxWidthClass="max-w-sm"
      >
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Apakah Anda yakin ingin menghapus{' '}
          <span className="font-semibold text-slate-900 dark:text-white">
            {deleteTarget?.type === 'app'
              ? deleteTarget.item.title
              : deleteTarget?.type === 'category'
                ? deleteTarget.item.name
                : deleteTarget?.item.label}
          </span>
          ? Tindakan ini tidak dapat dibatalkan.
        </p>
        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            disabled={submitting}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirmDelete}
            disabled={submitting}
            className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Menghapus...' : 'Hapus Permanen'}
          </button>
        </div>
      </Modal>
    </div>
  );
}

function queryLimitAdmins() {
  return query(collection(db, 'admins'), limit(50));
}
