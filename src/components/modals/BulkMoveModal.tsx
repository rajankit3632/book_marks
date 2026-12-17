import React, { useState, useEffect, useMemo } from 'react';
import { useBookmarks } from '../../context/BookmarkContext';
import {
  X,
  Folder,
  Search,
  Plus,
  Check,
  Loader2,
  AlertCircle,
  FolderPlus,
} from 'lucide-react';

interface BulkMoveModalProps {
  isOpen: boolean;
  selectedIds: string[];
  onClose: () => void;
}

export const BulkMoveModal: React.FC<BulkMoveModalProps> = ({
  isOpen,
  selectedIds,
  onClose,
}) => {
  const {
    bookmarks,
    categories,
    createCategory,
    bulkChangeCategory,
  } = useBookmarks();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Compute current categories of selected bookmarks
  const selectedBookmarks = useMemo(() => {
    const idSet = new Set(selectedIds);
    return bookmarks.filter((b) => idSet.has(b.id));
  }, [bookmarks, selectedIds]);

  const currentCategoriesSet = useMemo(() => {
    return new Set(selectedBookmarks.map((b) => b.category.trim().toLowerCase()));
  }, [selectedBookmarks]);

  const currentCategoryLabel = useMemo(() => {
    const unique = Array.from(
      new Set(selectedBookmarks.map((b) => b.category.trim()).filter(Boolean))
    );
    if (unique.length === 0) return '';
    if (unique.length === 1) return unique[0];
    if (unique.length <= 3) return unique.join(', ');
    return `${unique.slice(0, 2).join(', ')} +${unique.length - 2} more`;
  }, [selectedBookmarks]);

  // Reset modal state whenever opened
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setNewCategoryName('');
      setCreateError(null);
      setSubmitError(null);
      setIsSubmitting(false);

      // Default to pre-selecting current single category if all selected share one, else empty
      const unique = Array.from(
        new Set(
          bookmarks
            .filter((b) => selectedIds.includes(b.id))
            .map((b) => b.category.trim())
            .filter(Boolean)
        )
      );
      setSelectedCategory(unique.length === 1 ? unique[0] : '');
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    bookmarks.forEach((b) => {
      const key = b.category.trim().toLowerCase();
      map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }, [bookmarks]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter((c) => c.toLowerCase().includes(q));
  }, [categories, searchQuery]);

  const trimmedSearch = searchQuery.trim();
  const hasExactSearchMatch = useMemo(() => {
    if (!trimmedSearch) return true;
    return categories.some((c) => c.toLowerCase() === trimmedSearch.toLowerCase());
  }, [categories, trimmedSearch]);

  if (!isOpen) return null;

  const handleCreateCategory = (nameToCreate: string) => {
    const clean = nameToCreate.trim();
    setCreateError(null);
    if (!clean) {
      setCreateError('Please enter a category name.');
      return;
    }

    const existing = categories.find((c) => c.toLowerCase() === clean.toLowerCase());
    if (existing) {
      setSelectedCategory(existing);
      setNewCategoryName('');
      setCreateError(`"${existing}" already exists and has been selected.`);
      return;
    }

    createCategory(clean);
    setSelectedCategory(clean);
    setNewCategoryName('');
    setSearchQuery('');
  };

  const handleCreateFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleCreateCategory(newCategoryName);
  };

  const handleConfirmMove = async () => {
    if (!selectedCategory || selectedIds.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const ok = await bulkChangeCategory(selectedIds, selectedCategory);
      if (ok) {
        onClose();
      } else {
        setSubmitError('Unable to move the selected bookmarks. Please try again.');
      }
    } catch (err: any) {
      setSubmitError(err?.message || 'An error occurred while moving bookmarks.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-move-modal-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[85vh] flex flex-col animate-scale-up"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Folder className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="bulk-move-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white leading-tight"
              >
                Move to Category
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {selectedBookmarks.length} bookmark{selectedBookmarks.length === 1 ? '' : 's'} selected
                {currentCategoryLabel ? ` · Currently: ${currentCategoryLabel}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close move modal"
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Inline Create Controls */}
        <div className="px-5 pt-4 pb-3 space-y-3 border-b border-slate-100 dark:border-slate-800/80">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search categories..."
              aria-label="Search categories"
              className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear category search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Inline Create New Category */}
          <form onSubmit={handleCreateFormSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <FolderPlus className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => {
                  setNewCategoryName(e.target.value);
                  if (createError) setCreateError(null);
                }}
                placeholder="New category name..."
                aria-label="New category name"
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
            <button
              type="submit"
              disabled={!newCategoryName.trim() || isSubmitting}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 dark:hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create</span>
            </button>
          </form>

          {createError && (
            <p className="text-xs text-blue-600 dark:text-blue-400">{createError}</p>
          )}
        </div>

        {/* Category List */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-1.5 min-h-[160px]">
          {filteredCategories.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {trimmedSearch
                  ? `No categories match "${trimmedSearch}".`
                  : 'No categories available yet.'}
              </p>
              {trimmedSearch && !hasExactSearchMatch && (
                <button
                  type="button"
                  onClick={() => handleCreateCategory(trimmedSearch)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 rounded-xl hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create "{trimmedSearch}"</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {filteredCategories.map((cat) => {
                const isSelected =
                  selectedCategory.toLowerCase() === cat.toLowerCase();
                const count = categoryCounts.get(cat.toLowerCase()) || 0;
                const isCurrentForAll =
                  currentCategoriesSet.size === 1 &&
                  currentCategoriesSet.has(cat.toLowerCase());

                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50/80 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                      <Folder
                        className={`w-4 h-4 shrink-0 ${
                          isSelected
                            ? 'text-blue-600 dark:text-blue-400'
                            : 'text-slate-400'
                        }`}
                      />
                      <span className="text-sm font-medium truncate">{cat}</span>
                      {isCurrentForAll && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                          Current
                        </span>
                      )}
                    </div>

                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0 ml-2">
                      {count}
                    </span>
                  </button>
                );
              })}

              {trimmedSearch && !hasExactSearchMatch && (
                <button
                  type="button"
                  onClick={() => handleCreateCategory(trimmedSearch)}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 rounded-xl border border-dashed border-blue-300 dark:border-blue-800 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create and select "{trimmedSearch}"</span>
                </button>
              )}
            </>
          )}
        </div>

        {/* Error Banner */}
        {submitError && (
          <div className="mx-5 mb-2 p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 flex items-center justify-between gap-3">
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
            {selectedCategory ? (
              <span>
                Destination:{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {selectedCategory}
                </strong>
              </span>
            ) : (
              'Select a category'
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded-xl transition-colors disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!selectedCategory || isSubmitting}
              onClick={handleConfirmMove}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isSubmitting ? 'Moving...' : 'Move to Category'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
