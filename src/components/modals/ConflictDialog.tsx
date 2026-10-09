import React from 'react';
import { useBookmarks } from '../../context/BookmarkContext';
import { AlertTriangle, GitMerge, Download, UploadCloud } from 'lucide-react';

export const ConflictDialog: React.FC = () => {
  const { syncState, resolveConflict, bookmarks, isGuest } = useBookmarks();

  if (isGuest || syncState.status !== 'conflict' || !syncState.conflictData) return null;

  const remoteCount = syncState.conflictData.bookmarks.length;
  const localCount = bookmarks.length;

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="conflict-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in"
    >
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-amber-500/40 p-6 overflow-hidden">
        <div className="flex items-start gap-3.5 mb-4">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>

          <div>
            <h3 id="conflict-title" className="text-base font-bold text-slate-900 dark:text-white">
              Google Drive Sync Conflict Detected
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              A newer version of <code className="font-mono">bookmark.json</code> was saved on Google Drive from another tab, device, or session.
            </p>
          </div>
        </div>

        {/* Comparison card */}
        <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-xs mb-5">
          <div>
            <div className="font-semibold text-slate-800 dark:text-slate-200">Current Local Tab</div>
            <div className="text-slate-500 mt-0.5">{localCount} bookmarks</div>
          </div>
          <div>
            <div className="font-semibold text-slate-800 dark:text-slate-200">Remote on Google Drive</div>
            <div className="text-slate-500 mt-0.5">{remoteCount} bookmarks</div>
            <div className="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5">
              Updated {syncState.remoteModifiedTime ? new Date(syncState.remoteModifiedTime).toLocaleTimeString() : 'recently'}
            </div>
          </div>
        </div>

        {/* Resolution Options */}
        <div className="space-y-2">
          {/* Option 1: Merge (Recommended) */}
          <button
            onClick={() => resolveConflict('merge')}
            className="w-full flex items-center justify-between p-3 rounded-xl border border-blue-500/40 bg-blue-50/50 dark:bg-blue-950/40 hover:bg-blue-100/60 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <GitMerge className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <div>
                <div className="text-xs font-bold text-blue-900 dark:text-blue-200">
                  Merge Datasets (Recommended)
                </div>
                <div className="text-[11px] text-blue-700 dark:text-blue-300">
                  Unites bookmarks from both versions, keeping the latest updates without losing bookmarks.
                </div>
              </div>
            </div>
          </button>

          {/* Option 2: Keep Remote from Drive */}
          <button
            onClick={() => resolveConflict('remote')}
            className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <Download className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Load Google Drive Version ({remoteCount} bookmarks)
                </div>
                <div className="text-[11px] text-slate-500">
                  Discards local tab unsaved changes and reloads the newer version from Drive.
                </div>
              </div>
            </div>
          </button>

          {/* Option 3: Overwrite Drive with Local */}
          <button
            onClick={() => resolveConflict('local')}
            className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <UploadCloud className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Overwrite Remote with Local ({localCount} bookmarks)
                </div>
                <div className="text-[11px] text-slate-500">
                  Replaces the file on Google Drive with your current tab data.
                </div>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
