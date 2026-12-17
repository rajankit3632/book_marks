import React, { useState, useEffect, useMemo } from 'react';
import { useBookmarks } from '../../context/BookmarkContext';
import {
  X,
  Tag,
  Search,
  Plus,
  Check,
  Loader2,
  AlertCircle,
  Hash,
} from 'lucide-react';

interface BulkTagModalProps {
  isOpen: boolean;
  selectedIds: string[];
  onClose: () => void;
}

const normalizeTagName = (raw: string): string =>
  raw.trim().replace(/^#+/, '').trim().toLowerCase();

export const BulkTagModal: React.FC<BulkTagModalProps> = ({
  isOpen,
  selectedIds,
  onClose,
}) => {
  const { bookmarks, allTags, bulkAddTags } = useBookmarks();

  const [searchQuery, setSearchQuery] = useState('');
  const [newTagInput, setNewTagInput] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [createdSessionTags, setCreatedSessionTags] = useState<string[]>([]);
  const [createHint, setCreateHint] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedBookmarks = useMemo(() => {
    const idSet = new Set(selectedIds);
    return bookmarks.filter((b) => idSet.has(b.id));
  }, [bookmarks, selectedIds]);

  // Reset modal state on open
  useEffect(() => {
    if (isOpen) {
      setSearchQuery('');
      setNewTagInput('');
      setSelectedTags([]);
      setCreatedSessionTags([]);
      setCreateHint(null);
      setSubmitError(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  // Escape key handler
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

  // Combine existing tags from dataset with newly created tags in this modal session
  const combinedTags = useMemo(() => {
    const existingMap = new Map<string, number>();
    allTags.forEach((item) => {
      existingMap.set(item.tag, item.count);
    });

    const list: { tag: string; count: number; isNew: boolean }[] = [];
    // Put newly created tags at top for visibility
    for (const t of createdSessionTags) {
      if (!existingMap.has(t)) {
        list.push({ tag: t, count: 0, isNew: true });
      }
    }
    for (const item of allTags) {
      list.push({ tag: item.tag, count: item.count, isNew: false });
    }
    return list;
  }, [allTags, createdSessionTags]);

  // Track how many of the selected bookmarks already have each tag
  const selectedBookmarksTagUsage = useMemo(() => {
    const map = new Map<string, number>();
    selectedBookmarks.forEach((b) => {
      const seenOnBookmark = new Set<string>();
      b.tags.forEach((t) => {
        const clean = normalizeTagName(t);
        if (clean && !seenOnBookmark.has(clean)) {
          seenOnBookmark.add(clean);
          map.set(clean, (map.get(clean) || 0) + 1);
        }
      });
    });
    return map;
  }, [selectedBookmarks]);

  const filteredTags = useMemo(() => {
    const q = normalizeTagName(searchQuery);
    if (!q) return combinedTags;
    return combinedTags.filter((item) => item.tag.includes(q));
  }, [combinedTags, searchQuery]);

  const normalizedSearch = normalizeTagName(searchQuery);
  const searchMatchesExisting = useMemo(() => {
    if (!normalizedSearch) return true;
    return combinedTags.some((item) => item.tag === normalizedSearch);
  }, [combinedTags, normalizedSearch]);

  if (!isOpen) return null;

  const toggleTagSelection = (tag: string) => {
    const clean = normalizeTagName(tag);
    if (!clean) return;
    setSelectedTags((prev) =>
      prev.includes(clean) ? prev.filter((t) => t !== clean) : [...prev, clean]
    );
  };

  const handleCreateTags = (rawInput: string) => {
    setCreateHint(null);
    const parts = rawInput
      .split(',')
      .map(normalizeTagName)
      .filter(Boolean);

    if (parts.length === 0) {
      setCreateHint('Enter a valid tag name.');
      return;
    }

    const existingTagSet = new Set(combinedTags.map((t) => t.tag));
    const newlyCreated: string[] = [];
    const toSelect: string[] = [];

    for (const tag of parts) {
      if (!existingTagSet.has(tag) && !newlyCreated.includes(tag)) {
        newlyCreated.push(tag);
      }
      if (!toSelect.includes(tag)) {
        toSelect.push(tag);
      }
    }

    if (newlyCreated.length > 0) {
      setCreatedSessionTags((prev) => [...newlyCreated, ...prev]);
    } else {
      setCreateHint(`Selected existing tag #${toSelect[0]}.`);
    }

    setSelectedTags((prev) => {
      const next = [...prev];
      for (const tag of toSelect) {
        if (!next.includes(tag)) next.push(tag);
      }
      return next;
    });

    setNewTagInput('');
  };

  const handleCreateFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleCreateTags(newTagInput);
  };

  const handleConfirmAddTags = async () => {
    if (selectedTags.length === 0 || selectedIds.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const ok = await bulkAddTags(selectedIds, selectedTags);
      if (ok) {
        onClose();
      } else {
        setSubmitError('Unable to add tags to the selected bookmarks.');
      }
    } catch (err: any) {
      setSubmitError(err?.message || 'An error occurred while adding tags.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bulk-tag-modal-title"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[85vh] flex flex-col animate-scale-up"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
              <Tag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3
                id="bulk-tag-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white leading-tight"
              >
                Add Tags
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Apply tags to {selectedBookmarks.length} selected bookmark
                {selectedBookmarks.length === 1 ? '' : 's'}. Existing tags are preserved.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close add tags modal"
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Selected Tags Chips Preview */}
        <div className="px-5 py-3 bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Selected Tags ({selectedTags.length})
            </span>
            {selectedTags.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedTags([])}
                className="text-[11px] font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>

          {selectedTags.length === 0 ? (
            <p className="text-xs text-slate-400 dark:text-slate-500 italic">
              No tags selected yet. Pick from existing tags or create new ones below.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {selectedTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200 border border-violet-200 dark:border-violet-800"
                >
                  <span>#{tag}</span>
                  <button
                    type="button"
                    onClick={() => toggleTagSelection(tag)}
                    aria-label={`Remove selected tag ${tag}`}
                    className="p-0.5 rounded hover:bg-violet-200/70 dark:hover:bg-violet-800/70 text-violet-600 dark:text-violet-300 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Search & Create Tag Controls */}
        <div className="px-5 pt-3.5 pb-3 space-y-2.5 border-b border-slate-100 dark:border-slate-800/80">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search existing tags..."
              aria-label="Search existing tags"
              className="w-full pl-9 pr-8 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear tag search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Create New Tag Form */}
          <form onSubmit={handleCreateFormSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Hash className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={newTagInput}
                onChange={(e) => {
                  setNewTagInput(e.target.value);
                  if (createHint) setCreateHint(null);
                }}
                placeholder="Create new tag (e.g., research, docs)..."
                aria-label="Create new tag"
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
              />
            </div>
            <button
              type="submit"
              disabled={!normalizeTagName(newTagInput) || isSubmitting}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 dark:hover:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create</span>
            </button>
          </form>

          {createHint && (
            <p className="text-xs text-violet-600 dark:text-violet-400">{createHint}</p>
          )}
        </div>

        {/* Existing Tags List */}
        <div className="flex-1 overflow-y-auto px-5 py-3 space-y-1.5 min-h-[160px]">
          {filteredTags.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {normalizedSearch
                  ? `No existing tags match "#${normalizedSearch}".`
                  : 'No existing tags yet. Create a new tag above.'}
              </p>
              {normalizedSearch && !searchMatchesExisting && (
                <button
                  type="button"
                  onClick={() => {
                    handleCreateTags(normalizedSearch);
                    setSearchQuery('');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-violet-50 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 rounded-xl hover:bg-violet-100 dark:hover:bg-violet-900/50 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create and select "#{normalizedSearch}"</span>
                </button>
              )}
            </div>
          ) : (
            <>
              {filteredTags.map(({ tag, count, isNew }) => {
                const isSelected = selectedTags.includes(tag);
                const usageOnSelected = selectedBookmarksTagUsage.get(tag) || 0;
                const alreadyOnAllSelected =
                  selectedBookmarks.length > 0 &&
                  usageOnSelected === selectedBookmarks.length;

                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTagSelection(tag)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'border-violet-500 bg-violet-50/80 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-violet-600 border-violet-600 text-white'
                            : 'border-slate-300 dark:border-slate-600'
                        }`}
                      >
                        {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                      </span>
                      <span className="text-sm font-medium truncate">#{tag}</span>
                      {isNew && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 shrink-0">
                          New
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      {alreadyOnAllSelected ? (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                          Already applied
                        </span>
                      ) : usageOnSelected > 0 ? (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                          On {usageOnSelected}/{selectedBookmarks.length}
                        </span>
                      ) : null}
                      {!isNew && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                          {count}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}

              {normalizedSearch && !searchMatchesExisting && (
                <button
                  type="button"
                  onClick={() => {
                    handleCreateTags(normalizedSearch);
                    setSearchQuery('');
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/30 rounded-xl border border-dashed border-violet-300 dark:border-violet-800 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create and select "#{normalizedSearch}"</span>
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
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {selectedTags.length > 0
              ? `${selectedTags.length} tag${selectedTags.length === 1 ? '' : 's'} ready`
              : 'Select 1 or more tags'}
          </span>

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
              disabled={selectedTags.length === 0 || isSubmitting}
              onClick={handleConfirmAddTags}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-violet-600 hover:bg-violet-700 text-white rounded-xl shadow-xs disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {isSubmitting
                  ? 'Adding...'
                  : selectedTags.length > 0
                  ? `Add Tags (${selectedTags.length})`
                  : 'Add Tags'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
