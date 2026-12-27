import { useEffect, useState } from 'react';
import { ICON_OPTIONS } from '../lib/icons';
import { LIMITS, slugify, validateCategoryInput } from '../lib/validation';
import type { Category, CategoryStatus } from '../types';
import { Modal } from './Modal';

export interface CategoryFormValues {
  name: string;
  slug: string;
  description: string;
  icon: string;
  order: number;
  status: CategoryStatus;
}

interface AdminCategoryModalProps {
  open: boolean;
  onClose: () => void;
  editingCategory: Category | null;
  defaultOrder: number;
  submitting: boolean;
  onSubmit: (values: CategoryFormValues) => Promise<void>;
}

export function AdminCategoryModal({
  open,
  onClose,
  editingCategory,
  defaultOrder,
  submitting,
  onSubmit,
}: AdminCategoryModalProps) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [description, setDescription] = useState('');
  const [icon, setIcon] = useState('folder-kanban');
  const [order, setOrder] = useState(1);
  const [status, setStatus] = useState<CategoryStatus>('active');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingCategory) {
      setName(editingCategory.name);
      setSlug(editingCategory.slug);
      setSlugEdited(true);
      setDescription(editingCategory.description);
      setIcon(editingCategory.icon);
      setOrder(editingCategory.order);
      setStatus(editingCategory.status);
    } else {
      setName('');
      setSlug('');
      setSlugEdited(false);
      setDescription('');
      setIcon('folder-kanban');
      setOrder(defaultOrder);
      setStatus('active');
    }
    setFormError(null);
  }, [open, editingCategory, defaultOrder]);

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slugEdited) {
      setSlug(slugify(value));
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanedSlug = slugify(slug || name);
    const cleanedOrder = Number.isFinite(order) ? Math.round(order) : 0;
    const error = validateCategoryInput({
      name,
      slug: cleanedSlug,
      description,
      icon,
      order: cleanedOrder,
    });
    if (error) {
      setFormError(error);
      return;
    }
    setFormError(null);
    await onSubmit({
      name: name.trim(),
      slug: cleanedSlug,
      description: description.trim(),
      icon,
      order: cleanedOrder,
      status,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingCategory ? 'Edit Kategori' : 'Tambah Kategori Baru'}
      description="Kategori mengelompokkan aplikasi agar mudah ditemukan oleh pengunjung."
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
            {formError}
          </div>
        )}

        <div>
          <label htmlFor="cat-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Nama Kategori
          </label>
          <input
            id="cat-name"
            type="text"
            required
            maxLength={LIMITS.categoryNameMax}
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Contoh: Akademik"
            className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
          />
        </div>

        <div>
          <label htmlFor="cat-slug" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Slug Kategori
          </label>
          <input
            id="cat-slug"
            type="text"
            required
            maxLength={LIMITS.categorySlugMax}
            value={slug}
            onChange={(e) => {
              setSlugEdited(true);
              setSlug(e.target.value.toLowerCase());
            }}
            placeholder="akademik"
            className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
          />
        </div>

        <div>
          <label htmlFor="cat-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Deskripsi
          </label>
          <textarea
            id="cat-desc"
            rows={2}
            maxLength={LIMITS.categoryDescriptionMax}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Deskripsi singkat aplikasi dalam kategori ini..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="cat-status" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Visibilitas
            </label>
            <select
              id="cat-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as CategoryStatus)}
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            >
              <option value="active">Publik</option>
              <option value="hidden">Tersembunyi</option>
            </select>
          </div>
          <div>
            <label htmlFor="cat-order" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Urutan
            </label>
            <input
              id="cat-order"
              type="number"
              min={LIMITS.categoryOrderMin}
              max={LIMITS.categoryOrderMax}
              value={order}
              onChange={(e) => setOrder(Number(e.target.value))}
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 font-mono text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
            Ikon Kategori
          </span>
          <div className="grid grid-cols-6 sm:grid-cols-8 gap-1.5 max-h-36 overflow-y-auto rounded-lg border border-slate-200 dark:border-slate-800 p-2 bg-slate-50/60 dark:bg-slate-900/40">
            {ICON_OPTIONS.map(({ name: iconName, label, Component }) => (
              <button
                key={iconName}
                type="button"
                title={label}
                aria-label={label}
                onClick={() => setIcon(iconName)}
                className={`flex h-9 w-full items-center justify-center rounded-md border transition-colors cursor-pointer ${
                  icon === iconName
                    ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Component className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 dark:border-slate-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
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
              : editingCategory
                ? 'Simpan Kategori'
                : 'Tambah Kategori'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
