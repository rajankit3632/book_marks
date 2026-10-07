import React, { useMemo } from 'react';
import { Bookmark } from '../../types/bookmark';
import { useBookmarks } from '../../context/BookmarkContext';
import { X, ExternalLink, Tag, Folder, Link2 } from 'lucide-react';

interface RelatedBookmarksModalProps {
  bookmark: Bookmark | null;
  isOpen: boolean;
  onClose: () => void;
  onSelectBookmark: (b: Bookmark) => void;
}

export const RelatedBookmarksModal: React.FC<RelatedBookmarksModalProps> = ({
  bookmark,
  isOpen,
  onClose,
  onSelectBookmark,
}) => {
  const { bookmarks, openBookmark } = useBookmarks();

  const related = useMemo(() => {
    if (!bookmark) return [];

    const targetTags = new Set(bookmark.tags.map((t) => t.toLowerCase()));
    const otherBookmarks = bookmarks.filter((b) => b.id !== bookmark.id);

    // Score relatedness
    const scored = otherBookmarks.map((item) => {
      let score = 0;
      // Same category: +2 points
      if (item.category.toLowerCase() === bookmark.category.toLowerCase()) {
        score += 2;
      }
      // Matching tags: +3 points per match
      item.tags.forEach((tag) => {
        if (targetTags.has(tag.toLowerCase())) {
          score += 3;
        }
      });
      return { bookmark: item, score };
    });

    return scored
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 8)
      .map((s) => s.bookmark);
  }, [bookmark, bookmarks]);

  if (!isOpen || !bookmark) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="related-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-fade-in"
    >
      <div
        className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 overflow-hidden max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Link2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 id="related-title" className="text-base font-bold text-slate-900 dark:text-white">
              Related Bookmarks
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-2.5 text-xs text-slate-500 dark:text-slate-400">
          Showing websites related to <span className="font-semibold text-slate-800 dark:text-slate-200">"{bookmark.title}"</span> based on category ({bookmark.category}) and matching tags.
        </div>

        <div className="flex-1 overflow-y-auto space-y-2.5 my-2 pr-1">
          {related.length === 0 ? (
            <div className="text-center py-10 text-sm text-slate-400">
              No related bookmarks found in the same category or with matching tags.
            </div>
          ) : (
            related.map((item) => (
              <div
                key={item.id}
                className="group p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800 hover:border-blue-300 dark:hover:border-blue-500/40 transition-all flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <img
                      src={item.favicon}
                      alt=""
                      className="w-4 h-4 shrink-0 rounded"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                    <button
                      onClick={() => {
                        onSelectBookmark(item);
                        onClose();
                      }}
                      className="text-sm font-semibold text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 truncate text-left cursor-pointer"
                    >
                      {item.title}
                    </button>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {item.url}
                  </p>

                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded bg-slate-200/60 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300">
                      <Folder className="w-2.5 h-2.5" />
                      {item.category}
                    </span>
                    {item.tags.slice(0, 3).map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 font-medium"
                      >
                        <Tag className="w-2 h-2" />
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => openBookmark(item)}
                  title="Open in new tab"
                  className="p-2 rounded-lg text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 hover:bg-slate-200/50 dark:hover:bg-slate-700 transition-colors shrink-0 cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
