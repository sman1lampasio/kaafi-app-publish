import {
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  Cloud,
  Code2,
  Compass,
  Cpu,
  Database,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Globe,
  GraduationCap,
  Headphones,
  Image,
  Kanban,
  Layers,
  LayoutGrid,
  Mail,
  MessageSquare,
  Palette,
  PenTool,
  Presentation,
  Server,
  Settings,
  Shield,
  ShoppingBag,
  Terminal,
  Video,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { AccentColor } from '../types';

export interface IconOption {
  name: string;
  label: string;
  Component: LucideIcon;
}

export const ICON_OPTIONS: IconOption[] = [
  { name: 'layout-grid', label: 'Grid', Component: LayoutGrid },
  { name: 'globe', label: 'Web', Component: Globe },
  { name: 'briefcase', label: 'Kerja', Component: Briefcase },
  { name: 'file-text', label: 'Dokumen', Component: FileText },
  { name: 'file-spreadsheet', label: 'Tabel', Component: FileSpreadsheet },
  { name: 'presentation', label: 'Presentasi', Component: Presentation },
  { name: 'calendar', label: 'Kalender', Component: Calendar },
  { name: 'kanban', label: 'Proyek', Component: Kanban },
  { name: 'folder-kanban', label: 'Folder', Component: FolderKanban },
  { name: 'message-square', label: 'Pesan', Component: MessageSquare },
  { name: 'mail', label: 'Surat', Component: Mail },
  { name: 'video', label: 'Video', Component: Video },
  { name: 'headphones', label: 'Audio', Component: Headphones },
  { name: 'palette', label: 'Desain', Component: Palette },
  { name: 'pen-tool', label: 'Ilustrasi', Component: PenTool },
  { name: 'image', label: 'Gambar', Component: Image },
  { name: 'code-2', label: 'Kode', Component: Code2 },
  { name: 'terminal', label: 'Terminal', Component: Terminal },
  { name: 'database', label: 'Basis Data', Component: Database },
  { name: 'server', label: 'Server', Component: Server },
  { name: 'cloud', label: 'Cloud', Component: Cloud },
  { name: 'cpu', label: 'Sistem', Component: Cpu },
  { name: 'bar-chart-3', label: 'Analitik', Component: BarChart3 },
  { name: 'wallet', label: 'Keuangan', Component: Wallet },
  { name: 'shopping-bag', label: 'Niaga', Component: ShoppingBag },
  { name: 'book-open', label: 'Buku', Component: BookOpen },
  { name: 'graduation-cap', label: 'Akademik', Component: GraduationCap },
  { name: 'compass', label: 'Jelajah', Component: Compass },
  { name: 'layers', label: 'Lapisan', Component: Layers },
  { name: 'shield', label: 'Keamanan', Component: Shield },
  { name: 'wrench', label: 'Utilitas', Component: Wrench },
  { name: 'settings', label: 'Setelan', Component: Settings },
];

const ICON_MAP: Record<string, LucideIcon> = Object.fromEntries(
  ICON_OPTIONS.map((opt) => [opt.name, opt.Component]),
);

export function getIconComponent(name: string): LucideIcon {
  return ICON_MAP[name] ?? LayoutGrid;
}

export const ACCENT_STYLES: Record<
  AccentColor,
  { label: string; tile: string; swatch: string }
> = {
  blue: {
    label: 'Biru',
    tile: 'bg-blue-50 text-blue-700 border-blue-200/80 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-400/20',
    swatch: 'bg-blue-600',
  },
  indigo: {
    label: 'Nila',
    tile: 'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-400/20',
    swatch: 'bg-indigo-600',
  },
  cyan: {
    label: 'Sian',
    tile: 'bg-cyan-50 text-cyan-700 border-cyan-200/80 dark:bg-cyan-500/15 dark:text-cyan-300 dark:border-cyan-400/20',
    swatch: 'bg-cyan-600',
  },
  teal: {
    label: 'Toska',
    tile: 'bg-teal-50 text-teal-700 border-teal-200/80 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-400/20',
    swatch: 'bg-teal-600',
  },
  emerald: {
    label: 'Hijau',
    tile: 'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-400/20',
    swatch: 'bg-emerald-600',
  },
  amber: {
    label: 'Amber',
    tile: 'bg-amber-50 text-amber-800 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-400/20',
    swatch: 'bg-amber-600',
  },
  rose: {
    label: 'Merah',
    tile: 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-400/20',
    swatch: 'bg-rose-600',
  },
  slate: {
    label: 'Netral',
    tile: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
    swatch: 'bg-slate-600',
  },
};
