import { useEffect, useState } from 'react';
import { ACCENT_STYLES, ICON_OPTIONS } from '../lib/icons';
import { ALLOWED_ACCENTS, LIMITS, validateAppInput } from '../lib/validation';
import type { AccentColor, AppItem, AppStatus, Category } from '../types';
import { AppIconTile } from './AppIconTile';
import { Modal } from './Modal';

export interface AppFormValues {
  title: string;
  description: string;
  url: string;
  categoryId: string;
  icon: string;
  accentColor: AccentColor;
  imageUrl: string;
  featured: boolean;
  status: AppStatus;
  order: number;
}

interface AdminAppFormModalProps {
  open: boolean;
  onClose: () => void;
  editingApp: AppItem | null;
  categories: Category[];
  defaultOrder: number;
  submitting: boolean;
  onSubmit: (values: AppFormValues) => Promise<void>;
}

export function AdminAppFormModal({
  open,
  onClose,
  editingApp,
  categories,
  defaultOrder,
  submitting,
  onSubmit,
}: AdminAppFormModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState('https://');
  const [categoryId, setCategoryId] = useState('');
  const [icon, setIcon] = useState('globe');
  const [accentColor, setAccentColor] = useState<AccentColor>('blue');
  const [imageUrl, setImageUrl] = useState('');
  const [featured, setFeatured] = useState(false);
  const [status, setStatus] = useState<AppStatus>('active');
  const [order, setOrder] = useState(1);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingApp) {
      setTitle(editingApp.title);
      setDescription(editingApp.description);
      setUrl(editingApp.url);
      setCategoryId(editingApp.categoryId);
      setIcon(editingApp.icon);
      setAccentColor(editingApp.accentColor);
      setImageUrl(editingApp.imageUrl);
      setFeatured(editingApp.featured);
      setStatus(editingApp.status);
      setOrder(editingApp.order);
    } else {
      setTitle('');
      setDescription('');
      setUrl('https://');
      setCategoryId(categories[0]?.id ?? '');
      setIcon('globe');
      setAccentColor('blue');
      setImageUrl('');
      setFeatured(false);
      setStatus('active');
      setOrder(defaultOrder);
    }
    setFormError(null);
  }, [open, editingApp, categories, defaultOrder]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanedOrder = Number.isFinite(order) ? Math.round(order) : 0;
    const error = validateAppInput({
      title,
      description,
      url,
      categoryId,
      icon,
      accentColor,
      imageUrl,
      order: cleanedOrder,
    });
    if (error) {
      setFormError(error);
      return;
    }
    setFormError(null);
    await onSubmit({
      title: title.trim(),
      description: description.trim(),
      url: url.trim(),
      categoryId,
      icon,
      accentColor,
      imageUrl: imageUrl.trim(),
      featured,
      status,
      order: cleanedOrder,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingApp ? 'Edit Aplikasi' : 'Tambah Aplikasi Baru'}
      description="Pastikan alamat URL diawali https:// atau http:// dan pilih kategori yang sesuai."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {formError && (
          <div className="rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
            {formError}
          </div>
        )}

        {/* Live Preview Row */}
        <div className="flex items-center gap-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 p-3.5">
          <AppIconTile
            icon={icon}
            accentColor={accentColor}
            imageUrl={imageUrl.trim()}
            title={title || 'Aplikasi'}
            size="md"
          />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {title.trim() || 'Nama Aplikasi'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {description.trim() || 'Pratinjau deskripsi singkat aplikasi.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="app-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Nama Aplikasi
            </label>
            <input
              id="app-title"
              type="text"
              required
              maxLength={LIMITS.appTitleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Google Drive"
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="app-url" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              URL Aplikasi
            </label>
            <input
              id="app-url"
              type="url"
              required
              maxLength={LIMITS.appUrlMax}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://contoh-aplikasi.com"
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="app-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Deskripsi Singkat
            </label>
            <textarea
              id="app-desc"
              rows={2}
              maxLength={LIMITS.appDescriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Jelaskan kegunaan utama aplikasi secara ringkas..."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 resize-none"
            />
            <p className="mt-1 text-right font-mono text-[11px] tabular-nums text-slate-400">
              {description.length}/{LIMITS.appDescriptionMax}
            </p>
          </div>

          <div>
            <label htmlFor="app-category" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Kategori
            </label>
            <select
              id="app-category"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                  {cat.status === 'hidden' ? ' (Tersembunyi)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="app-status" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Status
              </label>
              <select
                id="app-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as AppStatus)}
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              >
                <option value="active">Aktif</option>
                <option value="archived">Arsip</option>
              </select>
            </div>
            <div>
              <label htmlFor="app-order" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Urutan
              </label>
              <input
                id="app-order"
                type="number"
                min={LIMITS.appOrderMin}
                max={LIMITS.appOrderMax}
                value={order}
                onChange={(e) => setOrder(Number(e.target.value))}
                className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="app-image-url" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              URL Logo / Favicon (Opsional)
            </label>
            <input
              id="app-image-url"
              type="url"
              maxLength={LIMITS.appImageUrlMax}
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Kosongkan untuk memakai ikon pilihan di bawah"
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
            />
          </div>
        </div>

        {/* Accent Color Picker */}
        <div>
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
            Warna Aksen Ikon
          </span>
          <div className="flex flex-wrap gap-2">
            {ALLOWED_ACCENTS.map((color) => {
              const info = ACCENT_STYLES[color];
              const selected = accentColor === color;
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => setAccentColor(color)}
                  className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-400 dark:bg-blue-500/15 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${info.swatch}`} />
                  {info.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Icon Picker Grid */}
        <div>
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
            Pilih Ikon
          </span>
          <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 max-h-40 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 p-2 bg-slate-50/60 dark:bg-slate-900/40">
            {ICON_OPTIONS.map(({ name, label, Component }) => {
              const selected = icon === name;
              return (
                <button
                  key={name}
                  type="button"
                  title={label}
                  aria-label={label}
                  onClick={() => setIcon(name)}
                  className={`flex h-9 w-full items-center justify-center rounded-md border transition-colors cursor-pointer ${
                    selected
                      ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Component className="h-4 w-4" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Featured Checkbox */}
        <label className="flex items-center gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={featured}
            onChange={(e) => setFeatured(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm text-slate-700 dark:text-slate-300">
            Tandai sebagai aplikasi unggulan di bagian atas direktori
          </span>
        </label>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'Menyimpan...'
              : editingApp
                ? 'Simpan Perubahan'
                : 'Tambahkan Aplikasi'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
