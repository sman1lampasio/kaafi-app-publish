import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { CategoriesView } from './components/CategoriesView';
import { DirectoryView } from './components/DirectoryView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FavoritesView } from './components/FavoritesView';
import { Header } from './components/Header';
import { ToastContainer } from './components/Toast';
import { AdminView } from './components/AdminView';
import { useLocalBookmarks } from './hooks/useLocalBookmarks';
import { useTheme } from './hooks/useTheme';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isQuotaExceededError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  DEFAULT_SETTINGS,
  type AccentColor,
  type AppItem,
  type AppStatus,
  type Category,
  type CategoryStatus,
  type NavTab,
  type PortalSettings,
  type SortOption,
  type ToastMessage,
  type ViewMode,
} from './types';

function mapCategoryDoc(id: string, data: Record<string, unknown>): Category {
  return {
    id,
    name: String(data.name ?? ''),
    slug: String(data.slug ?? id),
    description: String(data.description ?? ''),
    icon: String(data.icon ?? 'folder-kanban'),
    order: typeof data.order === 'number' ? data.order : 0,
    status: (data.status === 'hidden' ? 'hidden' : 'active') as CategoryStatus,
    createdAt: (data.createdAt as Category['createdAt']) ?? null,
    updatedAt: (data.updatedAt as Category['updatedAt']) ?? null,
    createdBy: String(data.createdBy ?? ''),
  };
}

function mapAppDoc(id: string, data: Record<string, unknown>): AppItem {
  return {
    id,
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    url: String(data.url ?? ''),
    categoryId: String(data.categoryId ?? ''),
    icon: String(data.icon ?? 'globe'),
    accentColor: (data.accentColor as AccentColor) ?? 'blue',
    imageUrl: String(data.imageUrl ?? ''),
    featured: Boolean(data.featured),
    status: (data.status === 'archived' ? 'archived' : 'active') as AppStatus,
    order: typeof data.order === 'number' ? data.order : 0,
    createdAt: (data.createdAt as AppItem['createdAt']) ?? null,
    updatedAt: (data.updatedAt as AppItem['updatedAt']) ?? null,
    createdBy: String(data.createdBy ?? ''),
  };
}

function AppContent() {
  const { theme, toggleTheme } = useTheme();
  const { favoriteIds, recentIds, toggleFavorite, recordRecent, isFavorite, clearRecent } =
    useLocalBookmarks();

  const [activeTab, setActiveTab] = useState<NavTab>('direktori');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [sortBy, setSortBy] = useState<SortOption>('order');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');

  // Firebase Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminCheckLoading, setAdminCheckLoading] = useState(true);

  // Firestore data state
  const [categories, setCategories] = useState<Category[]>([]);
  const [apps, setApps] = useState<AppItem[]>([]);
  const [settings, setSettings] = useState<PortalSettings>(DEFAULT_SETTINGS);
  const [dataLoading, setDataLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: ToastMessage['type'], text: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Startup connectivity test
  useEffect(() => {
    void testConnection();
  }, []);

  // Sync document title when portal settings change
  useEffect(() => {
    document.title = `${settings.siteTitle || 'Dani App Web Project'} — Direktori Tautan Aplikasi`;
  }, [settings.siteTitle]);

  // Auth listener & admin privilege check
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);

      if (!currentUser) {
        setIsAdmin(false);
        setAdminCheckLoading(false);
        return;
      }

      setAdminCheckLoading(true);
      const isPrimary =
        Boolean(currentUser.emailVerified) &&
        currentUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      if (isPrimary) {
        setIsAdmin(true);
        setAdminCheckLoading(false);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
        setIsAdmin(adminDoc.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setAdminCheckLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Load directory data from Firestore (public active-only vs admin all)
  const loadDirectoryData = useCallback(async () => {
    setDataLoading(true);
    setLoadError(null);
    try {
      const categoriesQuery = isAdmin
        ? query(collection(db, 'categories'), limit(100))
        : query(collection(db, 'categories'), where('status', '==', 'active'), limit(100));

      const appsQuery = isAdmin
        ? query(collection(db, 'apps'), limit(250))
        : query(collection(db, 'apps'), where('status', '==', 'active'), limit(250));

      const [catSnap, appSnap, settingsSnap] = await Promise.all([
        getDocs(categoriesQuery),
        getDocs(appsQuery),
        getDoc(doc(db, 'settings', 'portal')),
      ]);

      setCategories(
        catSnap.docs.map((d) => mapCategoryDoc(d.id, d.data() as Record<string, unknown>)),
      );
      setApps(appSnap.docs.map((d) => mapAppDoc(d.id, d.data() as Record<string, unknown>)));

      if (settingsSnap.exists()) {
        const sData = settingsSnap.data();
        setSettings({
          siteTitle: String(sData.siteTitle ?? DEFAULT_SETTINGS.siteTitle),
          siteTagline: String(sData.siteTagline ?? DEFAULT_SETTINGS.siteTagline),
          footerText: String(sData.footerText ?? DEFAULT_SETTINGS.footerText),
          updatedAt: sData.updatedAt ?? null,
          updatedBy: String(sData.updatedBy ?? ''),
        });
      }
    } catch (err) {
      if (isQuotaExceededError(err)) {
        setLoadError('Kuota harian database gratis telah tercapai. Silakan coba lagi besok.');
      } else {
        setLoadError('Gagal memuat data direktori. Silakan coba muat ulang.');
        handleFirestoreError(err, OperationType.LIST, 'directory');
      }
    } finally {
      setDataLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!authReady || adminCheckLoading) return;
    void loadDirectoryData();
  }, [authReady, adminCheckLoading, loadDirectoryData]);

  const handleSignIn = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('success', 'Berhasil masuk ke akun Google.');
    } catch (err) {
      console.error(err);
      notify('error', 'Proses masuk dibatalkan atau gagal.');
    }
  }, [notify]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      notify('info', 'Anda telah keluar dari akun.');
    } catch (err) {
      console.error(err);
      notify('error', 'Gagal keluar dari akun.');
    }
  }, [notify]);

  const handleCopyUrl = useCallback(
    async (url: string, title: string) => {
      try {
        await navigator.clipboard.writeText(url);
        notify('success', `Tautan ${title} disalin ke papan klip.`);
      } catch {
        notify('info', url);
      }
    },
    [notify],
  );

  const handleToggleFavoriteWithToast = useCallback(
    (appId: string) => {
      const wasFav = isFavorite(appId);
      toggleFavorite(appId);
      notify('info', wasFav ? 'Dihapus dari favorit.' : 'Disimpan ke favorit.');
    },
    [isFavorite, toggleFavorite, notify],
  );

  const handleBrowseCategory = useCallback((categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setSearchQuery('');
    setActiveTab('direktori');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      <Header
        siteTitle={settings.siteTitle}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        theme={theme}
        onToggleTheme={toggleTheme}
        favoriteCount={favoriteIds.length}
        isAdmin={isAdmin}
        isSignedIn={Boolean(user)}
      />

      <main className="flex-1">
        {loadError && activeTab !== 'admin' && (
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-6">
            <div className="rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300 flex items-center justify-between gap-4">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void loadDirectoryData()}
                className="text-xs font-semibold underline underline-offset-2 shrink-0 cursor-pointer"
              >
                Coba Lagi
              </button>
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {activeTab === 'direktori' && (
            <motion.div
              key="direktori"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <DirectoryView
                settings={settings}
                categories={categories}
                apps={apps}
                loading={dataLoading}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                selectedCategoryId={selectedCategoryId}
                onSelectCategory={setSelectedCategoryId}
                sortBy={sortBy}
                onSortChange={setSortBy}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                recentIds={recentIds}
                onClearRecent={clearRecent}
                isFavorite={isFavorite}
                onToggleFavorite={handleToggleFavoriteWithToast}
                onOpenApp={recordRecent}
                onCopyUrl={handleCopyUrl}
                onGoToAdmin={() => setActiveTab('admin')}
              />
            </motion.div>
          )}

          {activeTab === 'favorit' && (
            <motion.div
              key="favorit"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <FavoritesView
                favoriteIds={favoriteIds}
                apps={apps}
                categories={categories}
                onToggleFavorite={handleToggleFavoriteWithToast}
                onOpenApp={recordRecent}
                onCopyUrl={handleCopyUrl}
                onGoToDirectory={() => setActiveTab('direktori')}
              />
            </motion.div>
          )}

          {activeTab === 'kategori' && (
            <motion.div
              key="kategori"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <CategoriesView
                categories={categories}
                apps={apps}
                onBrowseCategory={handleBrowseCategory}
                onOpenApp={recordRecent}
              />
            </motion.div>
          )}

          {activeTab === 'admin' && (
            <motion.div
              key="admin"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              <AdminView
                user={user}
                authReady={authReady}
                isAdmin={isAdmin}
                adminCheckLoading={adminCheckLoading}
                onSignIn={handleSignIn}
                onSignOut={handleSignOut}
                apps={apps}
                categories={categories}
                settings={settings}
                onRefreshData={loadDirectoryData}
                onNotify={notify}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 py-7 mt-12">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <p>{settings.footerText || `${settings.siteTitle} · Direktori aplikasi terpusat.`}</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab('direktori')}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              Direktori
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('kategori')}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              Kategori
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
            >
              Admin
            </button>
          </div>
        </div>
      </footer>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <AppContent />
      </MotionConfig>
    </ErrorBoundary>
  );
}
