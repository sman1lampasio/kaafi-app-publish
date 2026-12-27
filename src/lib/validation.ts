import type { AccentColor } from '../types';

export const LIMITS = {
  categoryNameMin: 1,
  categoryNameMax: 50,
  categorySlugMax: 60,
  categoryDescriptionMax: 180,
  categoryOrderMin: 0,
  categoryOrderMax: 999,
  appTitleMin: 1,
  appTitleMax: 80,
  appDescriptionMax: 240,
  appUrlMax: 500,
  appImageUrlMax: 500,
  appOrderMin: 0,
  appOrderMax: 9999,
  iconMax: 40,
  idMax: 128,
  siteTitleMin: 1,
  siteTitleMax: 50,
  siteTaglineMax: 180,
  footerTextMax: 140,
  adminEmailMax: 160,
  adminDisplayNameMax: 100,
  credLabelMin: 1,
  credLabelMax: 80,
  credUsernameMax: 160,
  credPasswordMin: 1,
  credPasswordMax: 240,
  credNotesMax: 500,
} as const;

export const PATTERNS = {
  id: /^[a-zA-Z0-9_-]+$/,
  slug: /^[a-z0-9-]+$/,
  icon: /^[a-zA-Z0-9-]+$/,
  httpUrl: /^https?:\/\/.+/,
  email: /^.+@.+\..+$/,
} as const;

export const ALLOWED_ACCENTS: readonly AccentColor[] = [
  'blue',
  'emerald',
  'amber',
  'rose',
  'slate',
  'cyan',
  'indigo',
  'teal',
];

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, LIMITS.categorySlugMax);
}

export function extractDomain(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function validateAppInput(input: {
  title: string;
  description: string;
  url: string;
  categoryId: string;
  icon: string;
  accentColor: AccentColor;
  imageUrl: string;
  order: number;
}): string | null {
  const title = input.title.trim();
  const description = input.description.trim();
  const url = input.url.trim();
  const imageUrl = input.imageUrl.trim();

  if (title.length < LIMITS.appTitleMin || title.length > LIMITS.appTitleMax) {
    return `Nama aplikasi harus diisi (${LIMITS.appTitleMin}–${LIMITS.appTitleMax} karakter).`;
  }
  if (description.length > LIMITS.appDescriptionMax) {
    return `Deskripsi maksimal ${LIMITS.appDescriptionMax} karakter.`;
  }
  if (!url || url.length > LIMITS.appUrlMax || !PATTERNS.httpUrl.test(url)) {
    return 'URL aplikasi harus diawali dengan https:// atau http://.';
  }
  if (!input.categoryId || !PATTERNS.id.test(input.categoryId)) {
    return 'Pilih kategori yang valid terlebih dahulu.';
  }
  if (!input.icon || input.icon.length > LIMITS.iconMax || !PATTERNS.icon.test(input.icon)) {
    return 'Ikon tidak valid.';
  }
  if (!ALLOWED_ACCENTS.includes(input.accentColor)) {
    return 'Warna aksen tidak valid.';
  }
  if (imageUrl && (imageUrl.length > LIMITS.appImageUrlMax || !PATTERNS.httpUrl.test(imageUrl))) {
    return 'URL gambar opsional harus diawali dengan https:// atau http://.';
  }
  if (
    !Number.isFinite(input.order) ||
    input.order < LIMITS.appOrderMin ||
    input.order > LIMITS.appOrderMax
  ) {
    return `Urutan harus antara ${LIMITS.appOrderMin} dan ${LIMITS.appOrderMax}.`;
  }
  return null;
}

export function validateCategoryInput(input: {
  name: string;
  slug: string;
  description: string;
  icon: string;
  order: number;
}): string | null {
  const name = input.name.trim();
  const slug = input.slug.trim();
  const description = input.description.trim();

  if (name.length < LIMITS.categoryNameMin || name.length > LIMITS.categoryNameMax) {
    return `Nama kategori harus diisi (${LIMITS.categoryNameMin}–${LIMITS.categoryNameMax} karakter).`;
  }
  if (!slug || slug.length > LIMITS.categorySlugMax || !PATTERNS.slug.test(slug)) {
    return 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung (-).';
  }
  if (description.length > LIMITS.categoryDescriptionMax) {
    return `Deskripsi kategori maksimal ${LIMITS.categoryDescriptionMax} karakter.`;
  }
  if (!input.icon || input.icon.length > LIMITS.iconMax || !PATTERNS.icon.test(input.icon)) {
    return 'Ikon kategori tidak valid.';
  }
  if (
    !Number.isFinite(input.order) ||
    input.order < LIMITS.categoryOrderMin ||
    input.order > LIMITS.categoryOrderMax
  ) {
    return `Urutan harus antara ${LIMITS.categoryOrderMin} dan ${LIMITS.categoryOrderMax}.`;
  }
  return null;
}

export function validateSettingsInput(input: {
  siteTitle: string;
  siteTagline: string;
  footerText: string;
}): string | null {
  const siteTitle = input.siteTitle.trim();
  const siteTagline = input.siteTagline.trim();
  const footerText = input.footerText.trim();

  if (siteTitle.length < LIMITS.siteTitleMin || siteTitle.length > LIMITS.siteTitleMax) {
    return `Nama portal harus diisi (${LIMITS.siteTitleMin}–${LIMITS.siteTitleMax} karakter).`;
  }
  if (siteTagline.length > LIMITS.siteTaglineMax) {
    return `Subjudul portal maksimal ${LIMITS.siteTaglineMax} karakter.`;
  }
  if (footerText.length > LIMITS.footerTextMax) {
    return `Teks footer maksimal ${LIMITS.footerTextMax} karakter.`;
  }
  return null;
}

export function validateAdminInput(input: {
  uid: string;
  email: string;
  displayName: string;
}): string | null {
  const uid = input.uid.trim();
  const email = input.email.trim();
  const displayName = input.displayName.trim();

  if (!uid || uid.length > LIMITS.idMax || !PATTERNS.id.test(uid)) {
    return 'UID pengguna hanya boleh berisi huruf, angka, garis bawah, atau tanda hubung.';
  }
  if (!email || email.length > LIMITS.adminEmailMax || !PATTERNS.email.test(email)) {
    return 'Masukkan alamat email yang valid.';
  }
  if (displayName.length > LIMITS.adminDisplayNameMax) {
    return `Nama tampilan maksimal ${LIMITS.adminDisplayNameMax} karakter.`;
  }
  return null;
}

export function validateCredentialInput(input: {
  appId: string;
  label: string;
  username: string;
  password: string;
  notes: string;
}): string | null {
  const appId = input.appId.trim();
  const label = input.label.trim();
  const username = input.username.trim();
  const password = input.password;
  const notes = input.notes.trim();

  if (appId && (appId.length > LIMITS.idMax || !PATTERNS.id.test(appId))) {
    return 'Referensi aplikasi tidak valid.';
  }
  if (label.length < LIMITS.credLabelMin || label.length > LIMITS.credLabelMax) {
    return `Nama akun/aplikasi harus diisi (${LIMITS.credLabelMin}–${LIMITS.credLabelMax} karakter).`;
  }
  if (username.length > LIMITS.credUsernameMax) {
    return `Username/email maksimal ${LIMITS.credUsernameMax} karakter.`;
  }
  if (password.length < LIMITS.credPasswordMin || password.length > LIMITS.credPasswordMax) {
    return `Password harus diisi (${LIMITS.credPasswordMin}–${LIMITS.credPasswordMax} karakter).`;
  }
  if (notes.length > LIMITS.credNotesMax) {
    return `Catatan maksimal ${LIMITS.credNotesMax} karakter.`;
  }
  return null;
}
