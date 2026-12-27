import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import type { AccentColor } from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

interface SeedCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon: string;
  order: number;
}

interface SeedApp {
  id: string;
  title: string;
  description: string;
  url: string;
  categoryId: string;
  icon: string;
  accentColor: AccentColor;
  featured: boolean;
  order: number;
}

const SEED_CATEGORIES: SeedCategory[] = [
  {
    id: 'produktivitas',
    name: 'Produktivitas',
    slug: 'produktivitas',
    description: 'Pengolah dokumen, kalender, catatan, dan manajemen tugas harian.',
    icon: 'briefcase',
    order: 1,
  },
  {
    id: 'komunikasi',
    name: 'Komunikasi',
    slug: 'komunikasi',
    description: 'Layanan surat elektronik, rapat daring, dan diskusi tim.',
    icon: 'message-square',
    order: 2,
  },
  {
    id: 'desain-media',
    name: 'Desain & Media',
    slug: 'desain-media',
    description: 'Alat perancangan antarmuka, grafis, presentasi, dan aset visual.',
    icon: 'palette',
    order: 3,
  },
  {
    id: 'pengembangan',
    name: 'Pengembangan',
    slug: 'pengembangan',
    description: 'Repositori kode, dokumentasi teknis, dan konsol cloud.',
    icon: 'code-2',
    order: 4,
  },
  {
    id: 'keuangan-data',
    name: 'Keuangan & Data',
    slug: 'keuangan-data',
    description: 'Pelaporan, lembar kerja, analitik, dan pemantauan anggaran.',
    icon: 'bar-chart-3',
    order: 5,
  },
];

const SEED_APPS: SeedApp[] = [
  {
    id: 'google-workspace-drive',
    title: 'Google Drive',
    description: 'Penyimpanan cloud terpusat untuk dokumen kerja, berkas bersama, dan arsip tim.',
    url: 'https://drive.google.com',
    categoryId: 'produktivitas',
    icon: 'cloud',
    accentColor: 'blue',
    featured: true,
    order: 1,
  },
  {
    id: 'notion-workspace',
    title: 'Notion',
    description: 'Ruang kerja terpadu untuk catatan, wiki internal, SOP, dan papan tugas proyek.',
    url: 'https://www.notion.so',
    categoryId: 'produktivitas',
    icon: 'file-text',
    accentColor: 'slate',
    featured: true,
    order: 2,
  },
  {
    id: 'google-calendar',
    title: 'Google Calendar',
    description: 'Penjadwalan rapat, tenggat waktu proyek, dan pengingat agenda harian.',
    url: 'https://calendar.google.com',
    categoryId: 'produktivitas',
    icon: 'calendar',
    accentColor: 'cyan',
    featured: false,
    order: 3,
  },
  {
    id: 'gmail-mail',
    title: 'Gmail',
    description: 'Layanan surat elektronik resmi untuk korespondensi internal maupun eksternal.',
    url: 'https://mail.google.com',
    categoryId: 'komunikasi',
    icon: 'mail',
    accentColor: 'rose',
    featured: false,
    order: 4,
  },
  {
    id: 'google-meet',
    title: 'Google Meet',
    description: 'Konferensi video dan rapat daring lintas divisi secara cepat.',
    url: 'https://meet.google.com',
    categoryId: 'komunikasi',
    icon: 'video',
    accentColor: 'emerald',
    featured: false,
    order: 5,
  },
  {
    id: 'figma-design',
    title: 'Figma',
    description: 'Kolaborasi desain UI/UX, prototipe interaktif, dan sistem komponen.',
    url: 'https://www.figma.com',
    categoryId: 'desain-media',
    icon: 'pen-tool',
    accentColor: 'indigo',
    featured: true,
    order: 6,
  },
  {
    id: 'canva-studio',
    title: 'Canva',
    description: 'Pembuatan materi publikasi, poster, presentasi, dan konten sosial media.',
    url: 'https://www.canva.com',
    categoryId: 'desain-media',
    icon: 'presentation',
    accentColor: 'teal',
    featured: false,
    order: 7,
  },
  {
    id: 'github-repo',
    title: 'GitHub',
    description: 'Manajemen kode sumber, peninjauan pull request, dan alur kerja CI/CD.',
    url: 'https://github.com',
    categoryId: 'pengembangan',
    icon: 'code-2',
    accentColor: 'slate',
    featured: true,
    order: 8,
  },
  {
    id: 'firebase-console',
    title: 'Firebase Console',
    description: 'Pengelolaan autentikasi, basis data Firestore, dan hosting aplikasi.',
    url: 'https://console.firebase.google.com',
    categoryId: 'pengembangan',
    icon: 'database',
    accentColor: 'amber',
    featured: false,
    order: 9,
  },
  {
    id: 'google-sheets',
    title: 'Google Sheets',
    description: 'Pengolahan anggaran, rekap data operasional, dan laporan berkala.',
    url: 'https://sheets.google.com',
    categoryId: 'keuangan-data',
    icon: 'file-spreadsheet',
    accentColor: 'emerald',
    featured: false,
    order: 10,
  },
];

export async function seedInitialDirectory(adminUid: string): Promise<void> {
  const batch = writeBatch(db);
  const now = serverTimestamp();

  for (const cat of SEED_CATEGORIES) {
    batch.set(doc(db, 'categories', cat.id), {
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      icon: cat.icon,
      order: cat.order,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      createdBy: adminUid,
    });
  }

  for (const app of SEED_APPS) {
    batch.set(doc(db, 'apps', app.id), {
      title: app.title,
      description: app.description,
      url: app.url,
      categoryId: app.categoryId,
      icon: app.icon,
      accentColor: app.accentColor,
      imageUrl: '',
      featured: app.featured,
      status: 'active',
      order: app.order,
      createdAt: now,
      updatedAt: now,
      createdBy: adminUid,
    });
  }

  batch.set(doc(db, 'settings', 'portal'), {
    siteTitle: 'Dani App Web Project',
    siteTagline: 'Akses cepat ke seluruh aplikasi kerja, belajar, dan layanan digital dalam satu direktori yang rapi.',
    footerText: 'Dani App Web Project · Direktori aplikasi terpusat.',
    updatedAt: now,
    updatedBy: adminUid,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
  }
}
