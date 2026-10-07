import React, { useState, useEffect } from 'react';
import { Bookmark } from '../../types/bookmark';
import { useBookmarks } from '../../context/BookmarkContext';
import { X, FileText, Save } from 'lucide-react';

interface BookmarkNotesModalProps {
  bookmark: Bookmark | null;
  isOpen: boolean;
  onClose: () => void;
}

export const BookmarkNotesModal: React.FC<BookmarkNotesModalProps> = ({
  bookmark,
  isOpen,
  onClose,
}) => {
  const { updateBookmark } = useBookmarks();
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (bookmark) {
      setNotes(bookmark.notes || '');
    }
  }, [bookmark]);

  if (!isOpen || !bookmark) return null;

  const handleSave = async () => {
    setIsSaving(true);
    await updateBookmark({
      ...bookmark,
      notes: notes.trim(),
    });
    setIsSaving(false);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="notes-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-fade-in"
    >
      <div
        className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 id="notes-title" className="text-base font-bold text-slate-900 dark:text-white">
              Personal Notes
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

        <div className="py-2 text-xs text-slate-500 dark:text-slate-400 truncate">
          Website: <span className="font-semibold text-slate-800 dark:text-slate-200">{bookmark.title}</span>
        </div>

        <div className="my-3">
          <label htmlFor="notes-textarea" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Notes & Comments (saved to bookmarks.json in Google Drive)
          </label>
          <textarea
            id="notes-textarea"
            rows={6}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add personal reminders, interview tips, project references, or snippets for this bookmark..."
            className="w-full p-3 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none transition-all"
          />
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving...' : 'Save Notes'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
