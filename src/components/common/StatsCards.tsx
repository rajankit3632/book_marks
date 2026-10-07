import React from 'react';
import { useBookmarks } from '../../context/BookmarkContext';
import { Bookmark, Star, Pin, Folder, Clock } from 'lucide-react';

export const StatsCards: React.FC = () => {
  const { bookmarks, categories } = useBookmarks();

  const total = bookmarks.length;
  const favorites = bookmarks.filter((b) => b.favorite).length;
  const pinned = bookmarks.filter((b) => b.pinned).length;

  // Recently added in last 7 days
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const recentAdded = bookmarks.filter(
    (b) => new Date(b.createdAt).getTime() >= sevenDaysAgo
  ).length;

  const usedCategoriesCount = new Set(
    bookmarks.map((b) => b.category.trim()).filter(Boolean)
  ).size;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-6">
      {/* Total Bookmarks */}
      <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
          <span className="text-xs font-medium">Total</span>
          <div className="p-1 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400">
            <Bookmark className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {total}
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          Saved links
        </p>
      </div>

      {/* Favorites */}
      <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
          <span className="text-xs font-medium">Favorites</span>
          <div className="p-1 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-500">
            <Star className="w-3.5 h-3.5 fill-amber-500/20" />
          </div>
        </div>
        <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {favorites}
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          Starred items
        </p>
      </div>

      {/* Pinned */}
      <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
          <span className="text-xs font-medium">Pinned</span>
          <div className="p-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-500">
            <Pin className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {pinned}
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          Priority links
        </p>
      </div>

      {/* Categories */}
      <div className="bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
          <span className="text-xs font-medium">Categories</span>
          <div className="p-1 rounded-lg bg-violet-50 dark:bg-violet-950/50 text-violet-500">
            <Folder className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {usedCategoriesCount > 0 ? usedCategoriesCount : categories.length}
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          Organized groups
        </p>
      </div>

      {/* Recently Added */}
      <div className="col-span-2 sm:col-span-1 bg-white dark:bg-slate-900 rounded-xl p-4 border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
        <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-1.5">
          <span className="text-xs font-medium">Recent</span>
          <div className="p-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-500">
            <Clock className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {recentAdded}
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
          Added this week
        </p>
      </div>
    </div>
  );
};
