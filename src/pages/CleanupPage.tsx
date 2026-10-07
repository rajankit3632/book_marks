import React, { useState, useMemo } from 'react';
import { useBookmarks } from '../context/BookmarkContext';
import { normalizeUrl, isValidUrl } from '../utils/urlHelper';
import { Bookmark } from '../types/bookmark';
import {
  Sparkles,
  Copy,
  FileQuestion,
  FolderX,
  Tag,
  AlertTriangle,
  Trash2,
  Edit2,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

interface CleanupPageProps {
  onEditBookmark: (b: Bookmark) => void;
  onOpenConfirmDelete: (id: string, title: string) => void;
}

export const CleanupPage: React.FC<CleanupPageProps> = ({
  onEditBookmark,
  onOpenConfirmDelete,
}) => {
  const { bookmarks, updateBookmark, deleteBookmark, addToast } = useBookmarks();

  const [activeTab, setActiveTab] = useState<
    'duplicates' | 'no-title' | 'no-category' | 'empty-tags' | 'invalid-url'
  >('duplicates');

  // 1. Duplicate URLs
  const duplicateGroups = useMemo(() => {
    const map = new Map<string, Bookmark[]>();
    bookmarks.forEach((b) => {
      const norm = normalizeUrl(b.url);
      const list = map.get(norm) || [];
      list.push(b);
      map.set(norm, list);
    });

    return Array.from(map.entries())
      .filter(([_, list]) => list.length > 1)
      .map(([url, list]) => ({ url, items: list }));
  }, [bookmarks]);

  // 2. Bookmarks without titles
  const noTitleBookmarks = useMemo(() => {
    return bookmarks.filter(
      (b) => !b.title || b.title.trim() === '' || b.title.toLowerCase() === 'untitled website'
    );
  }, [bookmarks]);

  // 3. Bookmarks without categories or marked Other
  const noCategoryBookmarks = useMemo(() => {
    return bookmarks.filter(
      (b) => !b.category || b.category.trim() === '' || b.category.toLowerCase() === 'other'
    );
  }, [bookmarks]);

  // 4. Bookmarks with empty or whitespace-only tags
  const emptyTagBookmarks = useMemo(() => {
    return bookmarks.filter((b) => b.tags.some((t) => !t || t.trim() === ''));
  }, [bookmarks]);

  // 5. Invalid URLs
  const invalidUrlBookmarks = useMemo(() => {
    return bookmarks.filter((b) => !isValidUrl(b.url));
  }, [bookmarks]);

  const handleCleanEmptyTags = async (b: Bookmark) => {
    const cleanTags = b.tags.map((t) => t.trim()).filter(Boolean);
    await updateBookmark({ ...b, tags: cleanTags });
    addToast('Cleaned empty tags for ' + b.title, 'success');
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Bookmark Cleanup Tools
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Audit your library to detect duplicate URLs, missing titles, untagged links, and invalid URLs.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('duplicates')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'duplicates'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
          }`}
        >
          <Copy className="w-3.5 h-3.5" />
          <span>Duplicate URLs ({duplicateGroups.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('no-title')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'no-title'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
          }`}
        >
          <FileQuestion className="w-3.5 h-3.5" />
          <span>Untitled Bookmarks ({noTitleBookmarks.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('no-category')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'no-category'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
          }`}
        >
          <FolderX className="w-3.5 h-3.5" />
          <span>Uncategorized ({noCategoryBookmarks.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('empty-tags')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'empty-tags'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          <span>Empty Tags ({emptyTagBookmarks.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('invalid-url')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'invalid-url'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Invalid URLs ({invalidUrlBookmarks.length})</span>
        </button>
      </div>

      {/* Tab Content */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
        {/* Tab 1: Duplicates */}
        {activeTab === 'duplicates' && (
          <div>
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Duplicate URL Groups
              </h3>
              <p className="text-xs text-slate-500">
                Bookmarks pointing to the exact same normalized destination. You can choose which duplicate to keep.
              </p>
            </div>

            {duplicateGroups.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 mb-2" />
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No duplicate URLs found!
                </div>
                <p className="text-xs text-slate-400 mt-0.5">Your library is perfectly deduplicated.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {duplicateGroups.map((group, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs font-mono text-slate-700 dark:text-slate-300 truncate">
                      <span className="truncate">{group.url}</span>
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-sans font-semibold text-[11px]">
                        {group.items.length} copies
                      </span>
                    </div>

                    <div className="space-y-2">
                      {group.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between p-2.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-slate-900 dark:text-white truncate">
                              {item.title}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Category: {item.category} &bull; Added:{' '}
                              {new Date(item.createdAt).toLocaleDateString()}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => onEditBookmark(item)}
                              className="p-1.5 text-slate-400 hover:text-blue-600 rounded-md hover:bg-slate-100 dark:hover:bg-slate-700"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onOpenConfirmDelete(item.id, item.title)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-rose-50 dark:hover:bg-rose-950/30"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Untitled */}
        {activeTab === 'no-title' && (
          <div>
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Bookmarks Without Titles
              </h3>
              <p className="text-xs text-slate-500">
                Bookmarks with placeholder or missing titles. Click edit to assign a descriptive name.
              </p>
            </div>

            {noTitleBookmarks.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 mb-2" />
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  All bookmarks have titles!
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {noTitleBookmarks.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 text-xs"
                  >
                    <div className="min-w-0 flex-1 truncate">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {item.url}
                      </div>
                      <div className="text-[11px] text-slate-400">Category: {item.category}</div>
                    </div>
                    <button
                      onClick={() => onEditBookmark(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Set Title</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Uncategorized */}
        {activeTab === 'no-category' && (
          <div>
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Uncategorized Bookmarks
              </h3>
              <p className="text-xs text-slate-500">
                Bookmarks filed under "Other". Organize them into specific folders for easier discovery.
              </p>
            </div>

            {noCategoryBookmarks.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 mb-2" />
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  All bookmarks are categorized!
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {noCategoryBookmarks.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 text-xs"
                  >
                    <div className="min-w-0 flex-1 truncate">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">{item.url}</div>
                    </div>
                    <button
                      onClick={() => onEditBookmark(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Assign Category</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Empty Tags */}
        {activeTab === 'empty-tags' && (
          <div>
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Bookmarks With Empty Tags
              </h3>
              <p className="text-xs text-slate-500">
                Remove empty or whitespace tags to keep your tag cloud clean.
              </p>
            </div>

            {emptyTagBookmarks.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 mb-2" />
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  No empty tags found!
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {emptyTagBookmarks.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800 text-xs"
                  >
                    <div className="min-w-0 flex-1 truncate">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {item.tags.length} total tag entries
                      </div>
                    </div>
                    <button
                      onClick={() => handleCleanEmptyTags(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold text-xs cursor-pointer"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Clean Empty Tags</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 5: Invalid URLs */}
        {activeTab === 'invalid-url' && (
          <div>
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Invalid or Malformed URLs
              </h3>
              <p className="text-xs text-slate-500">
                Bookmarks containing syntax errors that cannot be opened normally.
              </p>
            </div>

            {invalidUrlBookmarks.length === 0 ? (
              <div className="text-center py-12">
                <CheckCircle2 className="w-10 h-10 mx-auto text-emerald-500 mb-2" />
                <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  All URLs are valid HTTP/HTTPS links!
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {invalidUrlBookmarks.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between p-3 bg-rose-50/50 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-900 text-xs"
                  >
                    <div className="min-w-0 flex-1 truncate">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-rose-600 font-mono truncate">{item.url}</div>
                    </div>
                    <button
                      onClick={() => onEditBookmark(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold text-xs cursor-pointer"
                    >
                      <Edit2 className="w-3 h-3" />
                      <span>Fix URL</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
