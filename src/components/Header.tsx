import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Moon, Sun, X } from 'lucide-react';
import type { NavTab } from '../types';
import type { ThemeMode } from '../hooks/useTheme';

interface HeaderProps {
  siteTitle: string;
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  favoriteCount: number;
  isAdmin: boolean;
  isSignedIn: boolean;
}

const NAV_ITEMS: { id: NavTab; label: string }[] = [
  { id: 'direktori', label: 'Direktori' },
  { id: 'favorit', label: 'Favorit' },
  { id: 'kategori', label: 'Kategori' },
  { id: 'admin', label: 'Admin' },
];

export function Header({
  siteTitle,
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
  favoriteCount,
  isAdmin,
  isSignedIn,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (tab: NavTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 dark:border-slate-800/90 bg-white/85 dark:bg-[#0B1120]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Refined typographic wordmark */}
        <button
          type="button"
          onClick={() => handleNav('direktori')}
          className="group inline-flex items-baseline gap-[0.3em] font-display text-[15px] sm:text-[17px] leading-none whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded py-1"
        >
          {(() => {
            const title = (siteTitle || 'Dani App Web Project').trim();
            const match = title.match(/^(.+?)\s+(Web Project)$/i);
            if (match) {
              return (
                <>
                  <span className="font-extrabold tracking-[-0.03em] dark:tracking-[-0.02em] text-slate-900 dark:text-white">
                    {match[1]}
                  </span>
                  <span className="font-medium tracking-[-0.015em] dark:tracking-[-0.005em] text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-100 transition-colors duration-200">
                    {match[2]}
                  </span>
                </>
              );
            }
            const words = title.split(/\s+/);
            if (words.length >= 2) {
              const splitAt = Math.ceil(words.length / 2);
              return (
                <>
                  <span className="font-extrabold tracking-[-0.03em] dark:tracking-[-0.02em] text-slate-900 dark:text-white">
                    {words.slice(0, splitAt).join(' ')}
                  </span>
                  <span className="font-medium tracking-[-0.015em] dark:tracking-[-0.005em] text-slate-500 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-100 transition-colors duration-200">
                    {words.slice(splitAt).join(' ')}
                  </span>
                </>
              );
            }
            return (
              <span className="font-extrabold tracking-[-0.03em] dark:tracking-[-0.02em] text-slate-900 dark:text-white">
                {title}
              </span>
            );
          })()}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded ${
                  active
                    ? 'text-slate-900 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'favorit' && favoriteCount > 0 && (
                  <span className="ml-1.5 font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                    {favoriteCount}
                  </span>
                )}
                {active && (
                  <motion.span
                    layoutId="headerNavUnderline"
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-blue-600 dark:bg-blue-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Theme switch + single primary action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            title={theme === 'dark' ? 'Mode terang' : 'Mode gelap'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <AnimatePresence mode="wait" initial={false}>
              {theme === 'dark' ? (
                <motion.span
                  key="sun"
                  initial={{ opacity: 0, rotate: -45, scale: 0.8 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 45, scale: 0.8 }}
                  transition={{ duration: 0.16 }}
                  className="flex"
                >
                  <Sun className="h-4 w-4" />
                </motion.span>
              ) : (
                <motion.span
                  key="moon"
                  initial={{ opacity: 0, rotate: 45, scale: 0.8 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: -45, scale: 0.8 }}
                  transition={{ duration: 0.16 }}
                  className="flex"
                >
                  <Moon className="h-4 w-4" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          <button
            type="button"
            onClick={() => handleNav('admin')}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {isAdmin ? 'Kelola' : isSignedIn ? 'Akun Admin' : 'Masuk'}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Tutup menu' : 'Buka menu'}
            className="flex md:hidden h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Navigasi seluler"
            className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B1120] px-4 py-3"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => {
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.id === 'favorit' && favoriteCount > 0 && (
                      <span className="font-mono text-xs tabular-nums text-slate-500">
                        {favoriteCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
