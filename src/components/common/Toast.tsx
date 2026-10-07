import React from 'react';
import { useBookmarks } from '../../context/BookmarkContext';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useBookmarks();

  if (toasts.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Notifications"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none max-w-sm w-full"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl shadow-lg border backdrop-blur-md transition-all duration-200 animate-slide-up ${
            toast.type === 'success'
              ? 'bg-white/95 dark:bg-slate-900/95 border-emerald-500/30 text-emerald-900 dark:text-emerald-200 shadow-emerald-500/10'
              : toast.type === 'error'
              ? 'bg-white/95 dark:bg-slate-900/95 border-rose-500/30 text-rose-900 dark:text-rose-200 shadow-rose-500/10'
              : toast.type === 'warning'
              ? 'bg-white/95 dark:bg-slate-900/95 border-amber-500/30 text-amber-900 dark:text-amber-200 shadow-amber-500/10'
              : 'bg-white/95 dark:bg-slate-900/95 border-blue-500/30 text-slate-900 dark:text-slate-100 shadow-blue-500/10'
          }`}
        >
          <div className="shrink-0 mt-0.5">
            {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
            {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400" />}
            {toast.type === 'warning' && <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400" />}
            {toast.type === 'info' && <Info className="w-5 h-5 text-blue-600 dark:text-blue-400" />}
          </div>

          <p className="text-sm font-medium flex-1 leading-snug">{toast.message}</p>

          <button
            onClick={() => removeToast(toast.id)}
            aria-label="Dismiss notification"
            className="shrink-0 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded p-0.5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};
