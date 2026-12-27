import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark } from 'lucide-react';
import type { AppItem, Category } from '../types';
import { AppCard } from './AppCard';

interface FavoritesViewProps {
  favoriteIds: string[];
  apps: AppItem[];
  categories: Category[];
  onToggleFavorite: (appId: string) => void;
  onOpenApp: (appId: string) => void;
  onCopyUrl: (url: string, title: string) => void;
  onGoToDirectory: () => void;
}

export function FavoritesView({
  favoriteIds,
  apps,
  categories,
  onToggleFavorite,
  onOpenApp,
  onCopyUrl,
  onGoToDirectory,
}: FavoritesViewProps) {
  const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));
  const appMap = new Map(apps.filter((a) => a.status === 'active').map((a) => [a.id, a]));
  const favoriteApps = favoriteIds
    .map((id) => appMap.get(id))
    .filter((app): app is AppItem => Boolean(app));

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Aplikasi Favorit
          </h1>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
            Pintasan aplikasi yang Anda simpan pada perangkat ini untuk akses lebih cepat.
          </p>
        </div>
        {favoriteApps.length > 0 && (
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {favoriteApps.length} tersimpan
          </span>
        )}
      </div>

      {favoriteApps.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-6 py-16 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500">
            <Bookmark className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Belum ada aplikasi favorit
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-slate-500 dark:text-slate-400">
            Klik ikon penanda buku pada kartu aplikasi di Direktori untuk menyimpannya di sini.
          </p>
          <button
            type="button"
            onClick={onGoToDirectory}
            className="mt-6 inline-flex items-center justify-center rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white px-5 py-2.5 text-sm font-medium transition-colors cursor-pointer"
          >
            Jelajahi Direktori
          </button>
        </div>
      ) : (
        <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {favoriteApps.map((app, index) => (
              <AppCard
                key={app.id}
                app={app}
                category={categoryMap.get(app.categoryId)}
                viewMode="grid"
                isFavorite
                onToggleFavorite={onToggleFavorite}
                onOpenApp={onOpenApp}
                onCopyUrl={onCopyUrl}
                index={index}
              />
            ))}
          </AnimatePresence>
        </motion.div>
      )}
    </div>
  );
}
