import { motion } from 'framer-motion';
import { ArrowRight, FolderKanban } from 'lucide-react';
import { getIconComponent } from '../lib/icons';
import type { AppItem, Category } from '../types';

interface CategoriesViewProps {
  categories: Category[];
  apps: AppItem[];
  onBrowseCategory: (categoryId: string) => void;
  onOpenApp: (appId: string) => void;
}

export function CategoriesView({
  categories,
  apps,
  onBrowseCategory,
  onOpenApp,
}: CategoriesViewProps) {
  const activeCategories = [...categories]
    .filter((cat) => cat.status === 'active')
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'id'));

  const appsByCategory = new Map<string, AppItem[]>();
  for (const app of apps) {
    if (app.status !== 'active') continue;
    const group = appsByCategory.get(app.categoryId) ?? [];
    group.push(app);
    appsByCategory.set(app.categoryId, group);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-8 max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          Kategori Aplikasi
        </h1>
        <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
          Telusuri seluruh tautan berdasarkan kelompok fungsi dan kebutuhan kerja.
        </p>
      </div>

      {activeCategories.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] px-6 py-16 text-center">
          <FolderKanban className="mx-auto h-7 w-7 text-slate-400 mb-3" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Belum ada kategori aktif yang tersedia.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {activeCategories.map((cat, idx) => {
            const Icon = getIconComponent(cat.icon);
            const catApps = (appsByCategory.get(cat.id) ?? []).sort(
              (a, b) => a.order - b.order || a.title.localeCompare(b.title, 'id'),
            );
            const previewApps = catApps.slice(0, 4);

            return (
              <motion.section
                key={cat.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200">
                      <Icon className="h-5 w-5" strokeWidth={1.8} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {cat.name}
                      </h2>
                      <p className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                        {catApps.length} aplikasi
                      </p>
                    </div>
                  </div>
                </div>

                {cat.description && (
                  <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {cat.description}
                  </p>
                )}

                <div className="mt-5 flex-1 divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-100 dark:border-slate-800/80">
                  {previewApps.length === 0 ? (
                    <p className="py-4 text-xs text-slate-400 dark:text-slate-500">
                      Belum ada aplikasi pada kategori ini.
                    </p>
                  ) : (
                    previewApps.map((app) => (
                      <a
                        key={app.id}
                        href={app.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onOpenApp(app.id)}
                        className="flex items-center justify-between gap-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                      >
                        <span className="truncate font-medium">{app.title}</span>
                        <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">
                          Buka
                        </span>
                      </a>
                    ))
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onBrowseCategory(cat.id)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer"
                  >
                    Lihat semua di {cat.name}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.section>
            );
          })}
        </div>
      )}
    </div>
  );
}
