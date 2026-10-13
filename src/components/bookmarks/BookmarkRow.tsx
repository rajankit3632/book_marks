import React, { useState } from 'react';
import { Bookmark } from '../../types/bookmark';
import { useBookmarks } from '../../context/BookmarkContext';
import { extractDomain } from '../../utils/urlHelper';
import {
  ExternalLink,
  Star,
  Pin,
  Edit2,
  Trash2,
  FileText,
  Link2,
  Globe,
  Tag,
  Folder,
} from 'lucide-react';

interface BookmarkRowProps {
  bookmark: Bookmark;
  onEdit: (b: Bookmark) => void;
  onDelete: (id: string, title: string) => void;
  onOpenNotes: (b: Bookmark) => void;
  onOpenRelated: (b: Bookmark) => void;
}

export const BookmarkRow: React.FC<BookmarkRowProps> = ({
  bookmark,
  onEdit,
  onDelete,
  onOpenNotes,
  onOpenRelated,
}) => {
  const {
    toggleFavorite,
    togglePin,
    openBookmark,
    selectedIds,
    toggleSelectId,
    setSelectedCategory,
    setSelectedTag,
  } = useBookmarks();

  const [faviconError, setFaviconError] = useState(false);
  const isSelected = selectedIds.includes(bookmark.id);
  const domain = extractDomain(bookmark.url);

  return (
    <div
      className={`group flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3.5 sm:px-4 py-3 bg-white dark:bg-slate-900 border rounded-xl transition-all duration-150 min-w-0 ${
        isSelected
          ? 'border-blue-500 shadow-xs ring-1 ring-blue-500/30 bg-blue-50/20 dark:bg-blue-950/20'
          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
      }`}
    >
      {/* Left: Checkbox + Favicon + Title & Domain */}
      <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
        <input
          type="checkbox"
          aria-label={`Select ${bookmark.title}`}
          checked={isSelected}
          onChange={() => toggleSelectId(bookmark.id)}
          className="w-4 h-4 rounded text-blue-600 border-slate-300 dark:border-slate-600 focus:ring-blue-500 cursor-pointer shrink-0 mt-0.5 sm:mt-0"
        />

        <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 border border-slate-200/80 dark:border-slate-700/80 overflow-hidden mt-0.5 sm:mt-0">
          {bookmark.favicon && !faviconError ? (
            <img
              src={bookmark.favicon}
              alt=""
              className="w-4 h-4 object-contain"
              onError={() => setFaviconError(true)}
              loading="lazy"
            />
          ) : (
            <Globe className="w-3.5 h-3.5 text-slate-400" />
          )}
        </div>

        <div className="bookmark-title-container min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              onClick={() => openBookmark(bookmark)}
              title={bookmark.title}
              className="bookmark-title text-sm font-semibold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 line-clamp-1 sm:line-clamp-2 text-left cursor-pointer min-w-0 flex-1 break-words leading-snug"
            >
              {bookmark.title}
            </button>
            {(bookmark.pinned || bookmark.favorite) && (
              <div className="flex items-center gap-1 shrink-0 ml-1">
                {bookmark.pinned && (
                  <Pin className="w-3 h-3 text-indigo-500 fill-indigo-500 shrink-0" aria-label="Pinned" />
                )}
                {bookmark.favorite && (
                  <Star className="w-3 h-3 text-amber-500 fill-amber-500 shrink-0" aria-label="Favorited" />
                )}
              </div>
            )}
          </div>
          <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5 block">
            {domain}
          </p>
        </div>
      </div>

      {/* Right container: Category/Tags on desktop + Action buttons */}
      <div className="flex items-center justify-between sm:justify-end gap-2.5 shrink-0 pt-2 sm:pt-0 border-t border-slate-100 dark:border-slate-800/80 sm:border-0 min-w-0">
        {/* Middle: Category & Tags badges */}
        <div className="flex items-center gap-1.5 shrink-0 min-w-0 max-w-[130px] sm:max-w-[180px] md:max-w-[240px]">
          {bookmark.category && (
            <button
              onClick={() => setSelectedCategory(bookmark.category)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/40 transition-colors truncate max-w-[100px] sm:max-w-[120px] cursor-pointer"
            >
              <Folder className="w-2.5 h-2.5 shrink-0" />
              <span className="truncate">{bookmark.category}</span>
            </button>
          )}

          {bookmark.tags?.slice(0, 2).map((t) => (
            <button
              key={t}
              onClick={() => setSelectedTag(t)}
              className="hidden md:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[11px] font-medium bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 transition-colors cursor-pointer truncate max-w-[70px]"
            >
              <Tag className="w-2 h-2 shrink-0" />
              <span className="truncate">#{t}</span>
            </button>
          ))}
        </div>

        {/* Right: Actions */}
        <div className="bookmark-header-actions flex items-center gap-0.5 sm:gap-1 shrink-0 ml-auto">
          <button
            onClick={() => togglePin(bookmark.id)}
            aria-label={bookmark.pinned ? 'Unpin' : 'Pin'}
            title={bookmark.pinned ? 'Unpin' : 'Pin'}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
              bookmark.pinned
                ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Pin className={`w-3.5 h-3.5 ${bookmark.pinned ? 'fill-indigo-500' : ''}`} />
          </button>

          <button
            onClick={() => toggleFavorite(bookmark.id)}
            aria-label={bookmark.favorite ? 'Unfavorite' : 'Favorite'}
            title={bookmark.favorite ? 'Unfavorite' : 'Favorite'}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
              bookmark.favorite
                ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/60'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${bookmark.favorite ? 'fill-amber-500' : ''}`} />
          </button>

          <button
            onClick={() => onOpenNotes(bookmark)}
            title="Notes"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
              bookmark.notes
                ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => onOpenRelated(bookmark)}
            title="Related bookmarks"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <Link2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => onEdit(bookmark)}
            title="Edit"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => onDelete(bookmark.id, bookmark.title)}
            title="Delete"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => openBookmark(bookmark)}
            title="Open in new tab"
            className="p-1.5 rounded-lg text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors ml-0.5 cursor-pointer shrink-0"
          >
            <ExternalLink className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
