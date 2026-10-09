import React from 'react';
import { Bookmark, Star, Pin, Search, Plus, FilterX, Upload } from 'lucide-react';

interface EmptyStateProps {
  type: 'no-bookmarks' | 'no-favorites' | 'no-pinned' | 'no-results' | 'no-category' | 'no-tag';
  onAddBookmark?: () => void;
  onOpenImport?: () => void;
  onClearFilters?: () => void;
  searchTerm?: string;
  categoryName?: string;
  tagName?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  type,
  onAddBookmark,
  onOpenImport,
  onClearFilters,
  searchTerm,
  categoryName,
  tagName,
}) => {
  if (type === 'no-favorites') {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center mb-4">
          <Star className="w-7 h-7 fill-amber-500/20" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
          No favorite bookmarks yet.
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
          Click the star icon on any bookmark card to keep your most loved websites handy right here.
        </p>
      </div>
    );
  }

  if (type === 'no-pinned') {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500 flex items-center justify-center mb-4">
          <Pin className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
          No pinned bookmarks yet.
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
          Pin essential everyday links so they remain highlighted at the top of your dashboard.
        </p>
      </div>
    );
  }

  if (type === 'no-results') {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-4">
          <Search className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
          No bookmarks found.
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-5">
          {searchTerm
            ? `No bookmarks match "${searchTerm}". Try another search or clear your filters.`
            : 'Try adjusting your search query or active filters to find what you need.'}
        </p>
        {onClearFilters && (
          <button
            onClick={onClearFilters}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
          >
            <FilterX className="w-4 h-4 text-slate-500" />
            <span>Clear filters</span>
          </button>
        )}
      </div>
    );
  }

  if (type === 'no-category') {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-violet-50 dark:bg-violet-950/40 text-violet-500 flex items-center justify-center mb-4">
          <Bookmark className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
          No bookmarks in {categoryName || 'this category'}.
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm mb-5">
          Save websites with this category to see them collected here.
        </p>
        {onAddBookmark && (
          <button
            onClick={onAddBookmark}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Bookmark to {categoryName}</span>
          </button>
        )}
      </div>
    );
  }

  if (type === 'no-tag') {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-500 flex items-center justify-center mb-4">
          <Bookmark className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
          No bookmarks tagged #{tagName}.
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
          Add #{tagName} to your bookmarks to group them together.
        </p>
      </div>
    );
  }

  // Default: no bookmarks yet
  return (
    <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4">
        <Bookmark className="w-8 h-8" />
      </div>
      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
        No bookmarks yet.
      </h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mb-6 leading-relaxed">
        Save your first website to get started. Your links will be automatically synced and safely stored in your Google Drive.
      </p>
      <div className="flex items-center gap-3 flex-wrap justify-center">
        {onAddBookmark && (
          <button
            onClick={onAddBookmark}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Bookmark</span>
          </button>
        )}
        {onOpenImport && (
          <button
            onClick={onOpenImport}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Upload className="w-4 h-4 text-sky-500" />
            <span>Import Chrome Bookmarks</span>
          </button>
        )}
      </div>
    </div>
  );
};
