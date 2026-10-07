import React, { useMemo } from 'react';
import { useBookmarks } from '../context/BookmarkContext';
import { extractDomain } from '../utils/urlHelper';
import {
  BarChart3,
  Bookmark,
  Star,
  Pin,
  Folder,
  Tag,
  Clock,
  Globe,
  TrendingUp,
} from 'lucide-react';

export const StatisticsPage: React.FC = () => {
  const { bookmarks, categories, allTags } = useBookmarks();

  const total = bookmarks.length;
  const favorites = bookmarks.filter((b) => b.favorite).length;
  const pinned = bookmarks.filter((b) => b.pinned).length;

  // Category counts
  const categoryStats = useMemo(() => {
    const map = new Map<string, number>();
    bookmarks.forEach((b) => {
      const c = b.category || 'Other';
      map.set(c, (map.get(c) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, count]) => ({
        name,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [bookmarks, total]);

  // Top domains
  const topDomains = useMemo(() => {
    const map = new Map<string, number>();
    bookmarks.forEach((b) => {
      const domain = extractDomain(b.url);
      if (domain) {
        map.set(domain, (map.get(domain) || 0) + 1);
      }
    });
    return Array.from(map.entries())
      .map(([domain, count]) => ({ domain, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [bookmarks]);

  // Activity breakdown (last 7 days, last 30 days)
  const recentAddedStats = useMemo(() => {
    const now = Date.now();
    const last7Days = bookmarks.filter(
      (b) => now - new Date(b.createdAt).getTime() <= 7 * 24 * 3600 * 1000
    ).length;
    const last30Days = bookmarks.filter(
      (b) => now - new Date(b.createdAt).getTime() <= 30 * 24 * 3600 * 1000
    ).length;
    const opened = bookmarks.filter((b) => Boolean(b.lastOpenedAt)).length;

    return { last7Days, last30Days, opened };
  }, [bookmarks]);

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Library Analytics & Statistics
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live calculated metrics from your Google Drive bookmark dataset.
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Total Bookmarks</span>
            <Bookmark className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white">{total}</div>
          <div className="text-[11px] text-slate-400 mt-1">Saved websites</div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Favorites</span>
            <Star className="w-4 h-4 text-amber-500 fill-amber-500/20" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white">{favorites}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {total > 0 ? `${Math.round((favorites / total) * 100)}% of total` : '0%'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Pinned</span>
            <Pin className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white">{pinned}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            {total > 0 ? `${Math.round((pinned / total) * 100)}% of total` : '0%'}
          </div>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold">Unique Tags</span>
            <Tag className="w-4 h-4 text-violet-500" />
          </div>
          <div className="text-3xl font-extrabold text-slate-900 dark:text-white">
            {allTags.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Organizing tags</div>
        </div>
      </div>

      {/* Grid: Categories Breakdown & Top Tags */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most Used Categories */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Folder className="w-4 h-4 text-blue-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Category Distribution
              </h3>
            </div>
            <span className="text-xs text-slate-400">{categoryStats.length} categories used</span>
          </div>

          <div className="space-y-3 pt-2">
            {categoryStats.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No categories to display yet.</p>
            ) : (
              categoryStats.map((cat) => (
                <div key={cat.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">{cat.name}</span>
                    <span className="text-slate-500 font-mono">
                      {cat.count} ({cat.percentage}%)
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all duration-500"
                      style={{ width: `${cat.percentage}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Most Used Tags & Top Domains */}
        <div className="space-y-6">
          {/* Most Used Tags */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-violet-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Most Used Tags</h3>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {allTags.length === 0 ? (
                <p className="text-xs text-slate-400 py-4">No tags added to bookmarks yet.</p>
              ) : (
                allTags.slice(0, 15).map(({ tag, count }) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800/60"
                  >
                    <span>#{tag}</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-white dark:bg-violet-900/60 font-mono">
                      {count}
                    </span>
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Top Domains */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-emerald-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Top Domains</h3>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              {topDomains.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 col-span-2">No bookmarks saved yet.</p>
              ) : (
                topDomains.map(({ domain, count }) => (
                  <div
                    key={domain}
                    className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 truncate"
                  >
                    <span className="font-mono text-slate-700 dark:text-slate-300 truncate mr-2">
                      {domain}
                    </span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                      {count}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
