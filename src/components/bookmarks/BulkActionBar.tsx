import React, { useState } from 'react';
import { useBookmarks } from '../../context/BookmarkContext';
import { BulkMoveModal } from '../modals/BulkMoveModal';
import { BulkTagModal } from '../modals/BulkTagModal';
import {
  X,
  Trash2,
  Star,
  Pin,
  Folder,
  Tag,
  CheckSquare,
  Square,
} from 'lucide-react';

interface BulkActionBarProps {
  onConfirmBulkDelete: (ids: string[]) => void;
}

export const BulkActionBar: React.FC<BulkActionBarProps> = ({
  onConfirmBulkDelete,
}) => {
  const {
    selectedIds,
    selectAllCurrent,
    clearSelection,
    filteredBookmarks,
    bulkFavorite,
    bulkPin,
  } = useBookmarks();

  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const [tagModalOpen, setTagModalOpen] = useState(false);

  if (selectedIds.length === 0) return null;

  const isAllSelected =
    filteredBookmarks.length > 0 &&
    filteredBookmarks.every((b) => selectedIds.includes(b.id));

  return (
    <>
      <div
        role="region"
        aria-label="Bulk actions toolbar"
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-300 dark:border-slate-700 shadow-2xl rounded-2xl px-4 py-2.5 flex items-center gap-3 animate-slide-up max-w-[95vw] overflow-x-auto"
      >
        {/* Selected Counter & Toggle Select All */}
        <div className="flex items-center gap-2 pr-3 border-r border-slate-200 dark:border-slate-700 shrink-0">
          <button
            type="button"
            onClick={isAllSelected ? clearSelection : selectAllCurrent}
            aria-label={isAllSelected ? 'Deselect all' : 'Select all'}
            className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer"
          >
            {isAllSelected ? (
              <CheckSquare className="w-4 h-4 text-blue-600" />
            ) : (
              <Square className="w-4 h-4 text-slate-400" />
            )}
            <span>{selectedIds.length} selected</span>
          </button>

          <button
            type="button"
            onClick={clearSelection}
            aria-label="Clear selection"
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap shrink-0">
          {/* Favorite */}
          <button
            type="button"
            onClick={() => bulkFavorite(selectedIds, true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-slate-700 dark:text-slate-300 hover:bg-amber-50 hover:text-amber-700 dark:hover:bg-amber-950/40 transition-colors cursor-pointer"
          >
            <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500/30" />
            <span>Favorite</span>
          </button>

          {/* Unfavorite */}
          <button
            type="button"
            onClick={() => bulkFavorite(selectedIds, false)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Star className="w-3.5 h-3.5 text-slate-400" />
            <span>Unfavorite</span>
          </button>

          {/* Pin */}
          <button
            type="button"
            onClick={() => bulkPin(selectedIds, true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-slate-700 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer"
          >
            <Pin className="w-3.5 h-3.5 text-indigo-500" />
            <span>Pin</span>
          </button>

          {/* Unpin */}
          <button
            type="button"
            onClick={() => bulkPin(selectedIds, false)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Pin className="w-3.5 h-3.5 text-slate-400" />
            <span>Unpin</span>
          </button>

          {/* Move to Category Modal Trigger */}
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={moveModalOpen}
            onClick={() => {
              setTagModalOpen(false);
              setMoveModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-slate-700 dark:text-slate-300 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/40 dark:hover:text-blue-300 transition-colors cursor-pointer"
          >
            <Folder className="w-3.5 h-3.5 text-blue-500" />
            <span>Move</span>
          </button>

          {/* Add Tags Modal Trigger */}
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={tagModalOpen}
            onClick={() => {
              setMoveModalOpen(false);
              setTagModalOpen(true);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg text-slate-700 dark:text-slate-300 hover:bg-violet-50 hover:text-violet-700 dark:hover:bg-violet-950/40 dark:hover:text-violet-300 transition-colors cursor-pointer"
          >
            <Tag className="w-3.5 h-3.5 text-violet-500" />
            <span>Add Tag</span>
          </button>

          {/* Bulk Delete */}
          <button
            type="button"
            onClick={() => onConfirmBulkDelete(selectedIds)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60 transition-colors cursor-pointer ml-1"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            <span>Delete ({selectedIds.length})</span>
          </button>
        </div>
      </div>

      {/* Rendered outside the transformed/overflow-clipped toolbar */}
      <BulkMoveModal
        isOpen={moveModalOpen && selectedIds.length > 0}
        selectedIds={selectedIds}
        onClose={() => setMoveModalOpen(false)}
      />

      <BulkTagModal
        isOpen={tagModalOpen && selectedIds.length > 0}
        selectedIds={selectedIds}
        onClose={() => setTagModalOpen(false)}
      />
    </>
  );
};
