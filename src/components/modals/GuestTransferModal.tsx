import React, { useState } from 'react';
import { ArrowRightLeft, HardDrive, Cloud, AlertCircle, CheckCircle2 } from 'lucide-react';

interface GuestTransferModalProps {
  isOpen: boolean;
  guestCount: number;
  driveCount: number;
  onTransfer: () => Promise<void>;
  onStartFresh: () => void;
  onCancel: () => void;
}

export const GuestTransferModal: React.FC<GuestTransferModalProps> = ({
  isOpen,
  guestCount,
  driveCount,
  onTransfer,
  onStartFresh,
  onCancel,
}) => {
  const [isTransferring, setIsTransferring] = useState(false);

  if (!isOpen) return null;

  const handleTransferClick = async () => {
    setIsTransferring(true);
    try {
      await onTransfer();
    } finally {
      setIsTransferring(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in"
    >
      <div onClick={!isTransferring ? onCancel : undefined} className="fixed inset-0" aria-hidden="true" />

      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-7 z-10 animate-scale-up space-y-5">
        {/* Header */}
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-xs">
            <ArrowRightLeft className="w-5 h-5" />
          </div>
          <div>
            <h3 id="transfer-modal-title" className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Transfer Guest Bookmarks?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Would you like to transfer your guest bookmarks to Google Drive?
            </p>
          </div>
        </div>

        {/* Data summary comparison */}
        <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-semibold">
              <HardDrive className="w-3.5 h-3.5" />
              <span>Guest Storage</span>
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {guestCount} {guestCount === 1 ? 'bookmark' : 'bookmarks'}
            </div>
            <div className="text-[11px] text-slate-500">Stored on this device</div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-semibold">
              <Cloud className="w-3.5 h-3.5" />
              <span>Google Drive</span>
            </div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              {driveCount} {driveCount === 1 ? 'bookmark' : 'bookmarks'}
            </div>
            <div className="text-[11px] text-slate-500">In My Drive/bookmarks</div>
          </div>
        </div>

        {/* Guidance Notice */}
        <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 text-xs text-blue-900 dark:text-blue-200 space-y-1.5 leading-relaxed">
          <div className="font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>Safe merge guarantee</span>
          </div>
          <p className="text-[11px]">
            Transferring merges guest bookmarks into Google Drive without overwriting your existing Drive bookmarks or creating duplicate URLs. Folders, tags, and notes are preserved.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={isTransferring}
            onClick={onCancel}
            className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={isTransferring}
            onClick={onStartFresh}
            className="w-full sm:w-auto px-4 py-2.5 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-800 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            Start Fresh
          </button>

          <button
            type="button"
            disabled={isTransferring}
            onClick={handleTransferClick}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            {isTransferring ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Transferring...</span>
              </>
            ) : (
              <span>Transfer Guest Bookmarks</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
