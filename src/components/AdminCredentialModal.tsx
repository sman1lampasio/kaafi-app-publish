import { useEffect, useState } from 'react';
import { Eye, EyeOff, RefreshCw } from 'lucide-react';
import { LIMITS, validateCredentialInput } from '../lib/validation';
import type { AppCredential, AppItem } from '../types';
import { Modal } from './Modal';

export interface CredentialFormValues {
  appId: string;
  label: string;
  username: string;
  password: string;
  notes: string;
}

interface AdminCredentialModalProps {
  open: boolean;
  onClose: () => void;
  editingCredential: AppCredential | null;
  apps: AppItem[];
  submitting: boolean;
  onSubmit: (values: CredentialFormValues) => Promise<void>;
}

function generateStrongPassword(length = 14): string {
  const charset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*';
  const randomValues = new Uint32Array(length);
  crypto.getRandomValues(randomValues);
  let result = '';
  for (let i = 0; i < length; i += 1) {
    result += charset[randomValues[i] % charset.length];
  }
  return result;
}

export function AdminCredentialModal({
  open,
  onClose,
  editingCredential,
  apps,
  submitting,
  onSubmit,
}: AdminCredentialModalProps) {
  const [appId, setAppId] = useState('');
  const [label, setLabel] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [notes, setNotes] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingCredential) {
      setAppId(editingCredential.appId);
      setLabel(editingCredential.label);
      setUsername(editingCredential.username);
      setPassword(editingCredential.password);
      setNotes(editingCredential.notes);
    } else {
      setAppId('');
      setLabel('');
      setUsername('');
      setPassword('');
      setNotes('');
    }
    setShowPassword(false);
    setFormError(null);
  }, [open, editingCredential]);

  const handleSelectApp = (selectedId: string) => {
    setAppId(selectedId);
    if (selectedId && !label.trim()) {
      const matched = apps.find((item) => item.id === selectedId);
      if (matched) setLabel(matched.title);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const error = validateCredentialInput({
      appId,
      label,
      username,
      password,
      notes,
    });
    if (error) {
      setFormError(error);
      return;
    }
    setFormError(null);
    await onSubmit({
      appId: appId.trim(),
      label: label.trim(),
      username: username.trim(),
      password,
      notes: notes.trim(),
    });
  };

  const sortedApps = [...apps].sort((a, b) => a.title.localeCompare(b.title, 'id'));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingCredential ? 'Edit Informasi Password' : 'Tambah Informasi Password'}
      description="Catatan ini tersimpan terpisah dan hanya dapat dibaca oleh akun admin terdaftar."
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
            {formError}
          </div>
        )}

        <div>
          <label
            htmlFor="cred-app"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Tautkan ke Aplikasi (Opsional)
          </label>
          <select
            id="cred-app"
            value={appId}
            onChange={(e) => handleSelectApp(e.target.value)}
            className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500"
          >
            <option value="">Umum / Layanan Lainnya</option>
            {sortedApps.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="cred-label"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Nama Aplikasi / Akun
          </label>
          <input
            id="cred-label"
            type="text"
            required
            maxLength={LIMITS.credLabelMax}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Contoh: Admin Panel Akademik"
            className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
          />
        </div>

        <div>
          <label
            htmlFor="cred-username"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Username / Email (Opsional)
          </label>
          <input
            id="cred-username"
            type="text"
            autoComplete="off"
            maxLength={LIMITS.credUsernameMax}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Contoh: admin@sekolah.sch.id"
            className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="cred-password"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Password / Kode Akses
            </label>
            <button
              type="button"
              onClick={() => {
                setPassword(generateStrongPassword());
                setShowPassword(true);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              <RefreshCw className="h-3 w-3" />
              Buat acak
            </button>
          </div>
          <div className="relative">
            <input
              id="cred-password"
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="new-password"
              maxLength={LIMITS.credPasswordMax}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password atau kode akses"
              className="w-full h-10 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-3 pr-10 font-mono text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div>
          <label
            htmlFor="cred-notes"
            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
          >
            Catatan Tambahan (Opsional)
          </label>
          <textarea
            id="cred-notes"
            rows={2}
            maxLength={LIMITS.credNotesMax}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Misalnya: peran akun, instruksi reset, atau jadwal penggantian..."
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500 resize-none"
          />
          <p className="mt-1 text-right font-mono text-[11px] tabular-nums text-slate-400">
            {notes.length}/{LIMITS.credNotesMax}
          </p>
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
              : editingCredential
                ? 'Simpan Perubahan'
                : 'Simpan Informasi'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
