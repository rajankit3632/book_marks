import React from 'react';
import { useBookmarks } from '../context/BookmarkContext';
import { BookmarkX, Home, ArrowLeft } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  const { setActiveNavView, clearFilters } = useBookmarks();

  const handleReturnHome = () => {
    clearFilters();
    setActiveNavView('all');
  };

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6 sm:p-12 animate-fade-in">
      <div className="w-16 h-16 rounded-3xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center mb-4 shadow-inner">
        <BookmarkX className="w-8 h-8" />
      </div>

      <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
        Page Not Found
      </h1>

      <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mt-2 mb-6 leading-relaxed">
        The view or section you requested does not exist or has been moved. You can return safely to your bookmarks dashboard.
      </p>

      <div className="flex items-center gap-3">
        <button
          onClick={handleReturnHome}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
        >
          <Home className="w-4 h-4" />
          <span>Go to Bookmarks</span>
        </button>
      </div>
    </div>
  );
};
