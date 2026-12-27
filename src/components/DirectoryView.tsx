import { useEffect, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Clock,
  LayoutGrid,
  List,
  Search,
  X,
} from 'lucide-react';
import type {
  AppItem,
  Category,
  PortalSettings,
  SortOption,
  ViewMode,
} from '../types';
import { AppCard } from './AppCard';
import { AppIconTile } from './AppIconTile';

interface DirectoryViewProps {
  settings: PortalSettings;
  categories: Category[];
  apps: AppItem[];
  loading: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  recentIds: string[];
  onClearRecent: () => void;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
  onOpenApp: (id: string) => void;
  onCopyUrl: (url: string, title: string) => void;
  onGoToAdmin: () => void;
}

export function DirectoryView({
  settings,
  categories,
  apps,
  loading,
  searchQuery,
  onSearchChange,
  selectedCategoryId,
  onSelectCategory,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  recentIds,
  onClearRecent,
  isFavorite,
  onToggleFavorite,
  onOpenApp,
  onCopyUrl,
  onGoToAdmin,
}: DirectoryViewProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.key === '/' && !isTyping) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const cat of categories) {
      map.set(cat.id, cat);
    }
    return map;
  }, [categories]);

  const activeCategories = useMemo(
    () =>
      [...categories]
        .filter((cat) => cat.status === 'active')
        .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'id')),
    [categories],
  );

  const visibleApps = useMemo(
    () => apps.filter((app) => app.status === 'active'),
    [apps],
  );

  const countsByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const app of visibleApps) {
      counts.set(app.categoryId, (counts.get(app.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [visibleApps]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = visibleApps.filter((app) => {
      if (selectedCategoryId !== 'all' && app.categoryId !== selectedCategoryId) {
        return false;
      }
      if (!q) return true;
      const catName = categoryMap.get(app.categoryId)?.name.toLowerCase() ?? '';
      return (
        app.title.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q) ||
        app.url.toLowerCase().includes(q) ||
        catName.includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title, 'id');
      }
      if (sortBy === 'newest') {
        const tA = a.createdAt?.toMillis() ?? 0;
        const tB = b.createdAt?.toMillis() ?? 0;
        return tB - tA || a.order - b.order;
      }
      return a.order - b.order || a.title.localeCompare(b.title, 'id');
    });
  }, [visibleApps, selectedCategoryId, searchQuery, sortBy, categoryMap]);

  const featuredApps = useMemo(() => {
    if (selectedCategoryId !== 'all' || searchQuery.trim()) return [];
    return filteredApps.filter((app) => app.featured);
  }, [filteredApps, selectedCategoryId, searchQuery]);

  const recentApps = useMemo(() => {
    if (searchQuery.trim() || selectedCategoryId !== 'all') return [];
    const byId = new Map(visibleApps.map((app) => [app.id, app]));
    return recentIds.map((id) => byId.get(id)).filter((app): app is AppItem => Boolean(app));
  }, [recentIds, visibleApps, searchQuery, selectedCategoryId]);

  const regularApps = useMemo(() => {
    if (featuredApps.length === 0) return filteredApps;
    const featuredSet = new Set(featuredApps.map((a) => a.id));
    return filteredApps.filter((a) => !featuredSet.has(a.id));
  }, [filteredApps, featuredApps]);

  const hasQueryOrFilter = searchQuery.trim().length > 0 || selectedCategoryId !== 'all';

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Compact Workspace Hero & Search */}
      <section className="mb-8 sm:mb-10">
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            Katalog tautan aplikasi dalam satu tempat
          </h1>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-xl">
            {settings.siteTagline}
          </p>
        </div>

        {/* Live Search Field */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3 max-w-2xl">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari nama aplikasi, fungsi, kategori, atau domain..."
              aria-label="Cari aplikasi"
              className="w-full h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] pl-10 pr-20 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-blue-500 dark:focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-colors"
            />
            <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Bersihkan pencarian"
                  className="flex h-6 w-6 items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-block rounded border border-slate-200 dark:border-slate-700 px-1.5 py-0.5 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                  ⌘K
                </kbd>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Filter Bar & Toolbar */}
      <section
        aria-label="Filter dan pengurutan"
        className="mb-7 flex flex-col gap-4 border-b border-slate-200 dark:border-slate-800 pb-4 lg:flex-row lg:items-center lg:justify-between"
      >
        {/* Scrollable Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0 -mx-1 px-1">
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className={`relative px-3.5 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategoryId === 'all'
                ? 'text-slate-900 dark:text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {selectedCategoryId === 'all' && (
              <motion.span
                layoutId="categoryFilterPill"
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 rounded-lg bg-slate-200/75 dark:bg-slate-800"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              Semua
              <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {visibleApps.length}
              </span>
            </span>
          </button>

          {activeCategories.map((cat) => {
            const active = selectedCategoryId === cat.id;
            const count = countsByCategory.get(cat.id) ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`relative px-3.5 py-1.5 text-sm font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="categoryFilterPill"
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 rounded-lg bg-slate-200/75 dark:bg-slate-800"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {cat.name}
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {count}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Sort & View Toggle */}
        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              Urutkan
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
            >
              <option value="order">Prioritas</option>
              <option value="title">Nama A–Z</option>
              <option value="newest">Terbaru</option>
            </select>
          </div>

          <div
            role="group"
            aria-label="Mode tampilan"
            className="flex items-center gap-0.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-0.5"
          >
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              aria-label="Tampilan grid"
              aria-pressed={viewMode === 'grid'}
              className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-slate-900 text-white dark:bg-slate-700'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('list')}
              aria-label="Tampilan daftar"
              aria-pressed={viewMode === 'list'}
              className={`flex h-7 w-7 items-center justify-center rounded-md transition-colors cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-slate-900 text-white dark:bg-slate-700'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Loading Skeleton */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 animate-pulse"
            >
              <div className="h-11 w-11 rounded-lg bg-slate-200/80 dark:bg-slate-800" />
              <div className="mt-4 h-4 w-1/2 rounded bg-slate-200/80 dark:bg-slate-800" />
              <div className="mt-2 h-3 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
              <div className="mt-1.5 h-3 w-4/5 rounded bg-slate-100 dark:bg-slate-800/70" />
              <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex justify-between">
                <div className="h-3 w-28 rounded bg-slate-100 dark:bg-slate-800/70" />
                <div className="h-3 w-10 rounded bg-slate-100 dark:bg-slate-800/70" />
              </div>
            </div>
          ))}
        </div>
      ) : visibleApps.length === 0 ? (
        /* Completely Empty Database State */
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-6 py-16 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
            <LayoutGrid className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Direktori masih kosong
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-400">
            Belum ada tautan aplikasi yang dipublikasikan. Masuk ke Panel Admin untuk menambahkan aplikasi atau memuat data contoh.
          </p>
          <button
            type="button"
            onClick={onGoToAdmin}
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 text-sm font-medium transition-colors cursor-pointer"
          >
            Buka Panel Admin
          </button>
        </div>
      ) : filteredApps.length === 0 ? (
        /* Empty Search Result State */
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-6 py-14 text-center">
          <Search className="mx-auto h-7 w-7 text-slate-400 dark:text-slate-500 mb-3" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Tidak ada aplikasi yang cocok
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            Coba kata kunci lain atau tampilkan semua kategori.
          </p>
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              onSelectCategory('all');
            }}
            className="mt-5 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {/* Recently Opened Strip */}
          {recentApps.length > 0 && (
            <section aria-label="Baru dibuka">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5" />
                  Baru dibuka
                </h2>
                <button
                  type="button"
                  onClick={onClearRecent}
                  className="text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                >
                  Hapus riwayat
                </button>
              </div>
              <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
                {recentApps.map((app) => (
                  <a
                    key={app.id}
                    href={app.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onOpenApp(app.id)}
                    className="group flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-3 py-2 shrink-0 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                  >
                    <AppIconTile
                      icon={app.icon}
                      accentColor={app.accentColor}
                      imageUrl={app.imageUrl}
                      title={app.title}
                      size="sm"
                    />
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {app.title}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* Featured Section */}
          {featuredApps.length > 0 && (
            <section aria-label="Aplikasi unggulan">
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="font-display text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                  Aplikasi Unggulan
                </h2>
                <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                  {featuredApps.length}
                </span>
              </div>
              <motion.div
                layout
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
                    : 'divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800'
                }
              >
                <AnimatePresence mode="popLayout">
                  {featuredApps.map((app, index) => (
                    <AppCard
                      key={app.id}
                      app={app}
                      category={categoryMap.get(app.categoryId)}
                      viewMode={viewMode}
                      isFavorite={isFavorite(app.id)}
                      onToggleFavorite={onToggleFavorite}
                      onOpenApp={onOpenApp}
                      onCopyUrl={onCopyUrl}
                      index={index}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            </section>
          )}

          {/* Main Directory Section */}
          {regularApps.length > 0 && (
            <section aria-label="Daftar aplikasi">
              <div className="mb-4 flex items-baseline justify-between">
                <h2 className="font-display text-base font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                  {hasQueryOrFilter
                    ? selectedCategoryId !== 'all'
                      ? categoryMap.get(selectedCategoryId)?.name ?? 'Hasil Filter'
                      : 'Hasil Pencarian'
                    : featuredApps.length > 0
                      ? 'Semua Aplikasi Lainnya'
                      : 'Semua Aplikasi'}
                </h2>
                <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
                  {regularApps.length} aplikasi
                </span>
              </div>

              <motion.div
                layout
                className={
                  viewMode === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4'
                    : 'divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800'
                }
              >
                <AnimatePresence mode="popLayout">
                  {regularApps.map((app, index) => (
                    <AppCard
                      key={app.id}
                      app={app}
                      category={categoryMap.get(app.categoryId)}
                      viewMode={viewMode}
                      isFavorite={isFavorite(app.id)}
                      onToggleFavorite={onToggleFavorite}
                      onOpenApp={onOpenApp}
                      onCopyUrl={onCopyUrl}
                      index={index}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
