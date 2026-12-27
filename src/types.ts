import type { Timestamp } from 'firebase/firestore';

export type AccentColor =
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'slate'
  | 'cyan'
  | 'indigo'
  | 'teal';

export type AppStatus = 'active' | 'archived';
export type CategoryStatus = 'active' | 'hidden';
export type NavTab = 'direktori' | 'favorit' | 'kategori' | 'admin';
export type SortOption = 'order' | 'title' | 'newest';
export type ViewMode = 'grid' | 'list';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  order: number;
  status: CategoryStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  createdBy: string;
}

export interface AppItem {
  id: string;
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
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  createdBy: string;
}

export interface PortalSettings {
  siteTitle: string;
  siteTagline: string;
  footerText: string;
  updatedAt: Timestamp | null;
  updatedBy: string;
}

export interface AdminRecord {
  uid: string;
  email: string;
  displayName: string;
  addedBy: string;
  createdAt: Timestamp | null;
}

export interface AppCredential {
  id: string;
  appId: string;
  label: string;
  username: string;
  password: string;
  notes: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
  createdBy: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export const DEFAULT_SETTINGS: PortalSettings = {
  siteTitle: 'Dani App Web Project',
  siteTagline: 'Akses cepat ke seluruh aplikasi kerja, belajar, dan layanan digital dalam satu direktori yang rapi.',
  footerText: 'Dani App Web Project · Direktori aplikasi terpusat.',
  updatedAt: null,
  updatedBy: '',
};

export const BOOTSTRAPPED_ADMIN_EMAIL = 'hamdani.sma3@gmail.com';
