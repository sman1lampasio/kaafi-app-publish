import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import type { FirestoreErrorInfo } from '../lib/firebase';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  errorMessage: string;
  isQuota: boolean;
  isPermission: boolean;
}

function parseError(error: Error): { message: string; isQuota: boolean; isPermission: boolean } {
  try {
    const parsed = JSON.parse(error.message) as Partial<FirestoreErrorInfo>;
    if (parsed && typeof parsed.error === 'string') {
      const lower = parsed.error.toLowerCase();
      return {
        message: parsed.error,
        isQuota: lower.includes('quota exceeded') || lower.includes('resource-exhausted'),
        isPermission: lower.includes('permission') || lower.includes('insufficient'),
      };
    }
  } catch {
    // Plain error message
  }
  const lower = error.message.toLowerCase();
  return {
    message: error.message || 'Terjadi kesalahan yang tidak terduga.',
    isQuota: lower.includes('quota exceeded') || lower.includes('resource-exhausted'),
    isPermission: lower.includes('permission') || lower.includes('insufficient'),
  };
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
    isQuota: false,
    isPermission: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    const parsed = parseError(error);
    return {
      hasError: true,
      errorMessage: parsed.message,
      isQuota: parsed.isQuota,
      isPermission: parsed.isPermission,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Application Error:', error, errorInfo);
  }

  private handleReload = () => {
    this.setState({ hasError: false, errorMessage: '', isQuota: false, isPermission: false });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-semibold tracking-tight mb-2">
              {this.state.isQuota
                ? 'Kuota Database Tercapai'
                : this.state.isPermission
                  ? 'Akses Tidak Diizinkan'
                  : 'Terjadi Kendala Aplikasi'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
              {this.state.isQuota
                ? 'Batas harian penggunaan database gratis telah tercapai. Kuota akan direset keesokan harinya.'
                : this.state.isPermission
                  ? 'Permintaan ditolak oleh aturan keamanan database. Pastikan Anda masuk dengan akun admin yang terdaftar.'
                  : this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
