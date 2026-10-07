import React, { useState, useEffect } from 'react';
import { Bookmark } from '../../types/bookmark';
import { useBookmarks } from '../../context/BookmarkContext';
import {
  suggestTitleFromUrl,
  isValidUrl,
  normalizeUrl,
  getFaviconUrl,
} from '../../utils/urlHelper';
import {
  X,
  Plus,
  Sparkles,
  Star,
  Pin,
  AlertTriangle,
  Folder,
  Tag,
  ExternalLink,
} from 'lucide-react';

interface BookmarkModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookmarkToEdit?: Bookmark | null;
}

export const BookmarkModal: React.FC<BookmarkModalProps> = ({
  isOpen,
  onClose,
  bookmarkToEdit,
}) => {
  const {
    addBookmark,
    updateBookmark,
    categories,
    createCategory,
    bookmarks,
    openBookmark,
  } = useBookmarks();

  const isEditing = Boolean(bookmarkToEdit);

  // Form states
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Development');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isAddingNewCategory, setIsAddingNewCategory] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [currentTagInput, setCurrentTagInput] = useState('');
  const [notes, setNotes] = useState('');
  const [favorite, setFavorite] = useState(false);
  const [pinned, setPinned] = useState(false);

  // Validation & Duplicate states
  const [urlError, setUrlError] = useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<Bookmark | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Populate fields on edit or reset on create
  useEffect(() => {
    if (bookmarkToEdit) {
      setUrl(bookmarkToEdit.url);
      setTitle(bookmarkToEdit.title);
      setDescription(bookmarkToEdit.description || '');
      setCategory(bookmarkToEdit.category || 'Development');
      setTags(bookmarkToEdit.tags || []);
      setNotes(bookmarkToEdit.notes || '');
      setFavorite(Boolean(bookmarkToEdit.favorite));
      setPinned(Boolean(bookmarkToEdit.pinned));
      setUrlError(null);
      setDuplicateWarning(null);
    } else {
      setUrl('');
      setTitle('');
      setDescription('');
      setCategory(categories[0] || 'Development');
      setTags([]);
      setNotes('');
      setFavorite(false);
      setPinned(false);
      setUrlError(null);
      setDuplicateWarning(null);
    }
    setIsAddingNewCategory(false);
    setNewCategoryName('');
  }, [bookmarkToEdit, isOpen, categories]);

  // Check duplicates and suggest title as URL changes
  const handleUrlBlur = () => {
    if (!url.trim()) return;

    if (!isValidUrl(url)) {
      setUrlError('Please enter a valid HTTP or HTTPS website URL.');
      return;
    }
    setUrlError(null);

    // Auto-suggest title if title is empty
    if (!title.trim()) {
      const suggested = suggestTitleFromUrl(url);
      if (suggested) {
        setTitle(suggested);
      }
    }

    // Check duplicate URL (only when not editing the same bookmark)
    const normalized = normalizeUrl(url);
    const existing = bookmarks.find(
      (b) => normalizeUrl(b.url) === normalized && b.id !== bookmarkToEdit?.id
    );

    if (existing) {
      setDuplicateWarning(existing);
    } else {
      setDuplicateWarning(null);
    }
  };

  const handleSuggestTitle = () => {
    if (url.trim()) {
      const suggested = suggestTitleFromUrl(url);
      if (suggested) {
        setTitle(suggested);
      }
    }
  };

  const handleAddTag = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter' && e.key !== ',') return;
    e.preventDefault();

    const clean = currentTagInput.replace(/,/g, '').trim().toLowerCase();
    if (clean && !tags.includes(clean)) {
      setTags([...tags, clean]);
      setCurrentTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  const handleSaveNewCategory = () => {
    const clean = newCategoryName.trim();
    if (clean) {
      createCategory(clean);
      setCategory(clean);
      setIsAddingNewCategory(false);
      setNewCategoryName('');
    }
  };

  const handleSubmit = async (e: React.FormEvent, forceAddAnyway = false) => {
    e.preventDefault();

    if (!url.trim()) {
      setUrlError('Website URL is required.');
      return;
    }

    if (!isValidUrl(url)) {
      setUrlError('Please enter a valid HTTP or HTTPS website URL.');
      return;
    }

    // If duplicate detected and user hasn't chosen force add
    if (duplicateWarning && !forceAddAnyway) {
      return;
    }

    setIsSubmitting(true);

    try {
      if (isEditing && bookmarkToEdit) {
        await updateBookmark({
          ...bookmarkToEdit,
          url: normalizeUrl(url),
          title: title.trim() || 'Untitled Website',
          description: description.trim(),
          category: category.trim() || 'Other',
          tags,
          notes: notes.trim(),
          favorite,
          pinned,
          favicon: bookmarkToEdit.favicon || getFaviconUrl(url),
        });
      } else {
        await addBookmark({
          url: normalizeUrl(url),
          title: title.trim() || suggestTitleFromUrl(url) || 'Untitled Website',
          description: description.trim(),
          category: category.trim() || 'Other',
          tags,
          notes: notes.trim(),
          favorite,
          pinned,
        });
      }

      onClose();
    } catch (err: any) {
      console.error('Error saving bookmark:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-headline"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-fade-in"
    >
      <div
        className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 overflow-hidden max-h-[92vh] flex flex-col animate-scale-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 id="modal-headline" className="text-lg font-bold text-slate-900 dark:text-white">
              {isEditing ? 'Edit Bookmark' : 'Add Bookmark'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {isEditing
                ? 'Update bookmark information and sync to Google Drive.'
                : 'Save website to bookmarks.json in your Google Drive.'}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={(e) => handleSubmit(e, false)} className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {/* Duplicate Bookmark Warning Banner */}
          {duplicateWarning && (
            <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-50/80 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 flex flex-col gap-2.5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <span className="font-bold">Duplicate bookmark detected!</span> You already have this URL saved as{' '}
                  <span className="font-semibold">"{duplicateWarning.title}"</span> in{' '}
                  <span className="font-semibold">"{duplicateWarning.category}"</span>.
                </div>
              </div>
              <div className="flex items-center gap-2 pl-7 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    openBookmark(duplicateWarning);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 shadow-xs hover:bg-slate-50 cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Open Existing</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => handleSubmit(e, true)}
                  className="px-2.5 py-1 text-xs font-semibold rounded-md bg-amber-600 hover:bg-amber-700 text-white shadow-xs cursor-pointer"
                >
                  Add Anyway
                </button>
                <button
                  type="button"
                  onClick={() => setDuplicateWarning(null)}
                  className="px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Dismiss Warning
                </button>
              </div>
            </div>
          )}

          {/* URL Input */}
          <div>
            <label htmlFor="bookmark-url" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              URL <span className="text-rose-500">*</span>
            </label>
            <input
              id="bookmark-url"
              type="text"
              required
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                setUrlError(null);
              }}
              onBlur={handleUrlBlur}
              placeholder="https://example.com/docs"
              className={`w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all ${
                urlError
                  ? 'border-rose-500 focus:border-rose-500'
                  : 'border-slate-200 dark:border-slate-700 focus:border-blue-500'
              }`}
            />
            {urlError && <p className="text-xs text-rose-500 mt-1">{urlError}</p>}
          </div>

          {/* Title Input with Auto-Suggest */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="bookmark-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Title
              </label>
              {url.trim() && (
                <button
                  type="button"
                  onClick={handleSuggestTitle}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Suggest Title</span>
                </button>
              )}
            </div>
            <input
              id="bookmark-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title for this website"
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          {/* Category Dropdown + Inline New */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="bookmark-category" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Category
              </label>
              <button
                type="button"
                onClick={() => setIsAddingNewCategory(!isAddingNewCategory)}
                className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                {isAddingNewCategory ? 'Choose Existing' : '+ New Category'}
              </button>
            </div>

            {isAddingNewCategory ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Enter category name..."
                  className="flex-1 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                />
                <button
                  type="button"
                  onClick={handleSaveNewCategory}
                  className="px-3 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs cursor-pointer"
                >
                  Create
                </button>
              </div>
            ) : (
              <div className="relative">
                <Folder className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <select
                  id="bookmark-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer appearance-none"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Description */}
          <div>
            <label htmlFor="bookmark-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Description
            </label>
            <input
              id="bookmark-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short summary of what this website provides..."
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
            />
          </div>

          {/* Tags Chips Manager */}
          <div>
            <label htmlFor="bookmark-tag-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Tags
            </label>
            <div className="p-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800/80 flex flex-wrap items-center gap-1.5">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100/70 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60"
                >
                  <Tag className="w-2.5 h-2.5" />
                  <span>#{t}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(t)}
                    aria-label={`Remove tag ${t}`}
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-900 dark:hover:text-white rounded-full ml-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              <input
                id="bookmark-tag-input"
                type="text"
                value={currentTagInput}
                onChange={(e) => setCurrentTagInput(e.target.value)}
                onKeyDown={handleAddTag}
                placeholder={tags.length === 0 ? 'Type tag and press Enter...' : 'Add more...'}
                className="flex-1 min-w-[120px] bg-transparent text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none py-1 px-1"
              />
              {currentTagInput.trim() && (
                <button
                  type="button"
                  onClick={handleAddTag}
                  className="px-2 py-0.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700 rounded-md cursor-pointer"
                >
                  Add
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Press Enter or comma to add each tag.</p>
          </div>

          {/* Personal Notes */}
          <div>
            <label htmlFor="bookmark-notes" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Notes
            </label>
            <textarea
              id="bookmark-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Personal notes, key highlights, or usage instructions..."
              className="w-full px-3.5 py-2 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none transition-all"
            />
          </div>

          {/* Options: Favorite & Pinned toggles */}
          <div className="flex items-center gap-6 pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={favorite}
                onChange={(e) => setFavorite(e.target.checked)}
                className="w-4 h-4 text-amber-500 rounded border-slate-300 dark:border-slate-600 focus:ring-amber-500"
              />
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                <Star className={`w-3.5 h-3.5 ${favorite ? 'text-amber-500 fill-amber-500' : 'text-slate-400'}`} />
                <span>Mark as Favorite</span>
              </span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="w-4 h-4 text-indigo-500 rounded border-slate-300 dark:border-slate-600 focus:ring-indigo-500"
              />
              <span className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                <Pin className={`w-3.5 h-3.5 ${pinned ? 'text-indigo-500 fill-indigo-500' : 'text-slate-400'}`} />
                <span>Keep Pinned</span>
              </span>
            </label>
          </div>
        </form>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={(e) => handleSubmit(e, Boolean(duplicateWarning))}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 rounded-lg shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{isSubmitting ? 'Saving...' : isEditing ? 'Update Bookmark' : 'Save Bookmark'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
