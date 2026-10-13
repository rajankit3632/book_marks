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

interface BookmarkCardProps {
  bookmark: Bookmark;
  onEdit: (b: Bookmark) => void;
  onDelete: (id: string, title: string) => void;
  onOpenNotes: (b: Bookmark) => void;
  onOpenRelated: (b: Bookmark) => void;
}

export const BookmarkCard: React.FC<BookmarkCardProps> = ({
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
      className={`group relative bg-white dark:bg-slate-900 rounded-2xl border transition-all duration-200 flex flex-col justify-between overflow-hidden min-w-0 ${
        isSelected
          ? 'border-blue-500 shadow-md ring-2 ring-blue-500/20'
          : bookmark.pinned
          ? 'border-indigo-300 dark:border-indigo-800/80 shadow-xs hover:shadow-md hover:border-indigo-400'
          : 'border-slate-200 dark:border-slate-800 shadow-xs hover:shadow-md hover:border-slate-300 dark:hover:border-slate-700'
      }`}
    >
      {/* Top Bar: Selection Checkbox & Priority badges & Fast Pin/Star */}
      <div className="p-4 pb-2 flex-1 flex flex-col min-w-0">
        <div className="bookmark-card-header flex items-start justify-between gap-3 mb-2.5 min-w-0 w-full">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            {/* Multi-select checkbox */}
            <input
              type="checkbox"
              aria-label={`Select ${bookmark.title}`}
              checked={isSelected}
              onChange={() => toggleSelectId(bookmark.id)}
              className="w-4 h-4 rounded text-blue-600 border-slate-300 dark:border-slate-600 focus:ring-blue-500 cursor-pointer shrink-0 mt-0.5"
            />

            {/* Favicon / Globe */}
            <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 border border-slate-200/80 dark:border-slate-700/80 overflow-hidden mt-0.5">
              {bookmark.favicon && !faviconError ? (
                <img
                  src={bookmark.favicon}
                  alt=""
                  className="w-5 h-5 object-contain"
                  onError={() => setFaviconError(true)}
                  loading="lazy"
                />
              ) : (
                <Globe className="w-4 h-4 text-slate-400" />
              )}
            </div>

            {/* Title & Domain Container */}
            <div className="bookmark-title-container min-w-0 flex-1">
              <button
                onClick={() => openBookmark(bookmark)}
                title={bookmark.title}
                className="bookmark-title text-sm font-bold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 text-left block leading-snug group-hover:underline cursor-pointer line-clamp-2 w-full break-words"
              >
                {bookmark.title}
              </button>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate block mt-0.5">
                {domain}
              </span>
            </div>
          </div>

          {/* Quick Favorite & Pin Toggles (Header Actions) */}
          <div className="bookmark-header-actions flex items-center gap-1 shrink-0 ml-1.5">
            <button
              onClick={() => togglePin(bookmark.id)}
              aria-label={bookmark.pinned ? 'Unpin bookmark' : 'Pin bookmark'}
              title={bookmark.pinned ? 'Unpin bookmark' : 'Pin bookmark'}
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
              aria-label={bookmark.favorite ? 'Remove from favorites' : 'Add to favorites'}
              title={bookmark.favorite ? 'Remove from favorites' : 'Add to favorites'}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                bookmark.favorite
                  ? 'text-amber-500 bg-amber-50 dark:bg-amber-950/60'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${bookmark.favorite ? 'fill-amber-500' : ''}`} />
            </button>
          </div>
        </div>

        {/* Description */}
        {bookmark.description ? (
          <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed mb-3 break-words min-w-0">
            {bookmark.description}
          </p>
        ) : (
          <p className="text-xs text-slate-400 dark:text-slate-500 italic mb-3 min-w-0">
            No description provided.
          </p>
        )}

        {/* URL Display */}
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 min-w-0 truncate mb-3">
          <span className="truncate min-w-0 flex-1">{bookmark.url}</span>
        </div>

        {/* Category & Tags Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 mt-auto min-w-0">
          {bookmark.category && (
            <button
              onClick={() => setSelectedCategory(bookmark.category)}
              title={`Filter by ${bookmark.category}`}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-950/40 dark:hover:text-blue-300 transition-colors cursor-pointer max-w-full truncate"
            >
              <Folder className="w-2.5 h-2.5 shrink-0" />
              <span className="truncate">{bookmark.category}</span>
            </button>
          )}

          {bookmark.tags &&
            bookmark.tags.map((t) => (
              <button
                key={t}
                onClick={() => setSelectedTag(t)}
                title={`Filter by #${t}`}
                className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-medium bg-blue-50/80 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 transition-colors cursor-pointer max-w-full truncate"
              >
                <Tag className="w-2.5 h-2.5 shrink-0" />
                <span className="truncate">#{t}</span>
              </button>
            ))}
        </div>
      </div>

      {/* Bottom Actions Bar */}
      <div className="px-4 py-2.5 bg-slate-50/70 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 min-w-0 gap-2">
        <div className="flex items-center gap-1">
          {/* Notes indicator/trigger */}
          <button
            onClick={() => onOpenNotes(bookmark)}
            title={bookmark.notes ? `View Notes: "${bookmark.notes.slice(0, 30)}..."` : 'Add personal notes'}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              bookmark.notes
                ? 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 font-semibold'
                : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
          </button>

          {/* Related bookmarks button */}
          <button
            onClick={() => onOpenRelated(bookmark)}
            title="Find related bookmarks"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
          </button>

          {/* Edit button */}
          <button
            onClick={() => onEdit(bookmark)}
            title="Edit bookmark"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>

          {/* Delete button */}
          <button
            onClick={() => onDelete(bookmark.id, bookmark.title)}
            title="Delete bookmark"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Primary Open in New Tab Button */}
        <button
          onClick={() => openBookmark(bookmark)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 transition-colors cursor-pointer"
        >
          <span>Open</span>
          <ExternalLink className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
};
