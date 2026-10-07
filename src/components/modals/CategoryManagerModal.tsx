import React, { useState } from 'react';
import { useBookmarks } from '../../context/BookmarkContext';
import {
  X,
  Folder,
  Plus,
  Edit2,
  Trash2,
  Check,
  AlertTriangle,
} from 'lucide-react';

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    categories,
    createCategory,
    renameCategory,
    deleteCategory,
    bookmarks,
  } = useBookmarks();

  const [newCatName, setNewCatName] = useState('');
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editingNewName, setEditingNewName] = useState('');
  const [deletingCat, setDeletingCat] = useState<string | null>(null);
  const [replacementCat, setReplacementCat] = useState('Other');

  if (!isOpen) return null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCatName.trim()) {
      createCategory(newCatName.trim());
      setNewCatName('');
    }
  };

  const handleStartEdit = (cat: string) => {
    setEditingCat(cat);
    setEditingNewName(cat);
  };

  const handleSaveEdit = async () => {
    if (editingCat && editingNewName.trim()) {
      await renameCategory(editingCat, editingNewName.trim());
      setEditingCat(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (deletingCat) {
      await deleteCategory(deletingCat, replacementCat);
      setDeletingCat(null);
    }
  };

  const getCount = (catName: string) => {
    return bookmarks.filter((b) => b.category.toLowerCase() === catName.toLowerCase()).length;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="category-manager-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-fade-in"
    >
      <div
        className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 overflow-hidden max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Folder className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 id="category-manager-title" className="text-base font-bold text-slate-900 dark:text-white">
              Manage Categories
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

        {/* Create New Category Form */}
        <form onSubmit={handleCreate} className="my-3 flex gap-2">
          <input
            type="text"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Add new category (e.g., Reading List)..."
            className="flex-1 px-3 py-2 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </form>

        {/* Delete Category Confirmation Dialog inside modal */}
        {deletingCat && (
          <div className="p-3.5 mb-3 rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-950/40 text-rose-950 dark:text-rose-200 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>Delete Category "{deletingCat}"?</span>
            </div>
            <p className="text-xs text-rose-800 dark:text-rose-300">
              {getCount(deletingCat)} bookmarks are currently filed under "{deletingCat}". Choose where to move them:
            </p>
            <div className="flex items-center gap-2">
              <select
                value={replacementCat}
                onChange={(e) => setReplacementCat(e.target.value)}
                className="text-xs px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
              >
                {categories
                  .filter((c) => c !== deletingCat)
                  .map((c) => (
                    <option key={c} value={c}>
                      Move to {c}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-3 py-1.5 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg cursor-pointer"
              >
                Delete & Reassign
              </button>
              <button
                type="button"
                onClick={() => setDeletingCat(null)}
                className="px-2 py-1.5 text-xs text-slate-600 dark:text-slate-400 hover:underline cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Categories List */}
        <div className="flex-1 overflow-y-auto space-y-1.5 my-2 pr-1">
          {categories.map((cat) => {
            const count = getCount(cat);
            const isEditingThis = editingCat === cat;

            return (
              <div
                key={cat}
                className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
              >
                {isEditingThis ? (
                  <div className="flex items-center gap-2 flex-1 mr-2">
                    <input
                      type="text"
                      autoFocus
                      value={editingNewName}
                      onChange={(e) => setEditingNewName(e.target.value)}
                      className="flex-1 px-2.5 py-1 text-xs bg-white dark:bg-slate-800 border border-blue-500 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveEdit}
                      className="p-1.5 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-md cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCat(null)}
                      className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-md cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                      {cat}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">
                      {count} link{count !== 1 ? 's' : ''}
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-1">
                  {!isEditingThis && (
                    <button
                      type="button"
                      onClick={() => handleStartEdit(cat)}
                      title="Rename category"
                      className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {cat !== 'Other' && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeletingCat(cat);
                        setReplacementCat('Other');
                      }}
                      title="Delete category"
                      className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
