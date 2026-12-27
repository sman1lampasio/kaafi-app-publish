import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Bookmark, Check, Copy } from 'lucide-react';
import { extractDomain } from '../lib/validation';
import type { AppItem, Category, ViewMode } from '../types';
import { AppIconTile } from './AppIconTile';

interface AppCardProps {
  app: AppItem;
  category?: Category;
  viewMode: ViewMode;
  isFavorite: boolean;
  onToggleFavorite: (appId: string) => void;
  onOpenApp: (appId: string) => void;
  onCopyUrl: (url: string, title: string) => void;
  index?: number;
}

export function AppCard({
  app,
  category,
  viewMode,
  isFavorite,
  onToggleFavorite,
  onOpenApp,
  onCopyUrl,
  index = 0,
}: AppCardProps) {
  const [copied, setCopied] = useState(false);
  const domain = extractDomain(app.url);

  const handleCopy = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    onCopyUrl(app.url, app.title);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleFavorite = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    onToggleFavorite(app.id);
  };

  if (viewMode === 'list') {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98 }}
        transition={{ duration: 0.18, delay: Math.min(index * 0.02, 0.12), ease: [0.16, 1, 0.3, 1] }}
        className="group flex items-center gap-4 px-4 py-3.5 bg-white dark:bg-[#111827] hover:bg-slate-50/90 dark:hover:bg-slate-800/45 transition-colors"
      >
        <a
          href={app.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onOpenApp(app.id)}
          className="flex min-w-0 flex-1 items-center gap-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
        >
          <AppIconTile
            icon={app.icon}
            accentColor={app.accentColor}
            imageUrl={app.imageUrl}
            title={app.title}
            size="sm"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {app.title}
              </h3>
              {app.featured && (
                <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400 shrink-0">
                  Unggulan
                </span>
              )}
            </div>
            <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
              {app.description || domain}
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 shrink-0 whitespace-nowrap">
            <span>{category?.name ?? 'Umum'}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
            <span className="font-mono text-[11px]">{domain}</span>
          </div>
        </a>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleFavorite}
            aria-label={isFavorite ? `Hapus ${app.title} dari favorit` : `Simpan ${app.title} ke favorit`}
            title={isFavorite ? 'Hapus dari favorit' : 'Simpan ke favorit'}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isFavorite
                ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/15'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Salin tautan ${app.title}`}
            title="Salin tautan"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
          <a
            href={app.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onOpenApp(app.id)}
            aria-label={`Buka ${app.title}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowUpRight className="h-4 w-4" />
          </a>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.22, delay: Math.min(index * 0.025, 0.16), ease: [0.16, 1, 0.3, 1] }}
      className="group relative flex flex-col rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-slate-300 dark:hover:border-slate-700"
    >
      <div className="flex items-start justify-between gap-3">
        <AppIconTile
          icon={app.icon}
          accentColor={app.accentColor}
          imageUrl={app.imageUrl}
          title={app.title}
          size="md"
        />

        <div className="flex items-center gap-0.5 -mr-1.5 -mt-1">
          <button
            type="button"
            onClick={handleFavorite}
            aria-label={isFavorite ? `Hapus ${app.title} dari favorit` : `Simpan ${app.title} ke favorit`}
            title={isFavorite ? 'Hapus dari favorit' : 'Simpan ke favorit'}
            className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isFavorite
                ? 'text-blue-600 dark:text-blue-400'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Salin tautan ${app.title}`}
            title="Salin tautan"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      <a
        href={app.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => onOpenApp(app.id)}
        className="mt-4 flex flex-1 flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-lg"
      >
        <div className="flex items-center gap-2">
          <h3 className="text-[15px] font-semibold tracking-tight text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors truncate">
            {app.title}
          </h3>
          {app.featured && (
            <span className="text-[11px] font-medium text-blue-600 dark:text-blue-400 shrink-0">
              Unggulan
            </span>
          )}
        </div>

        <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-2 flex-1">
          {app.description || `Tautan aplikasi menuju ${domain}.`}
        </p>

        <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0 text-xs text-slate-500 dark:text-slate-400">
            <span className="truncate">{category?.name ?? 'Umum'}</span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700 shrink-0">·</span>
            <span className="truncate font-mono text-[11px]">{domain}</span>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0 transition-colors">
            Buka
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        </div>
      </a>
    </motion.article>
  );
}
