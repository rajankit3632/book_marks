import React from 'react';
import { useBookmarks } from '../../context/BookmarkContext';
import { LegalDocId } from '../../data/legalPolicies';
import { ShieldCheck, HardDrive, Cloud } from 'lucide-react';

interface FooterProps {
  onOpenLegal: (docId: LegalDocId) => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenLegal }) => {
  const { isGuest, syncState } = useBookmarks();

  return (
    <footer className="mt-12 pt-8 pb-10 border-t border-slate-200 dark:border-slate-800/80 text-xs text-slate-500 dark:text-slate-400">
      <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left: Brand & Tagline */}
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
          <div className="flex items-center gap-1.5 font-bold tracking-wider uppercase text-slate-800 dark:text-slate-200 text-xs">
            <span className="w-2 h-2 rounded-full bg-blue-600 inline-block" />
            <span>BOOKMARKS</span>
          </div>
          <span className="hidden sm:inline text-slate-300 dark:text-slate-700">&bull;</span>
          <span className="text-[11px] text-slate-500">Save. Organize. Find.</span>
          <span className="hidden sm:inline text-slate-300 dark:text-slate-700">&bull;</span>
          <div className="inline-flex items-center gap-1 text-[11px]">
            {isGuest ? (
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                <HardDrive className="w-3 h-3" />
                <span>Guest Mode (Local Device)</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                <Cloud className="w-3 h-3" />
                <span>Google Drive ({syncState.folderName || 'Bookmarks'})</span>
              </span>
            )}
          </div>
        </div>

        {/* Right: Legal & Policy Links */}
        <nav aria-label="Legal and support links" className="flex items-center flex-wrap justify-center gap-x-4 gap-y-2 text-[11px]">
          <button
            onClick={() => onOpenLegal('terms')}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            Terms & Conditions
          </button>
          <button
            onClick={() => onOpenLegal('privacy')}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            Privacy Policy
          </button>
          <button
            onClick={() => onOpenLegal('cookies')}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            Cookie Policy
          </button>
          <button
            onClick={() => onOpenLegal('disclaimer')}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            Disclaimer
          </button>
          <button
            onClick={() => onOpenLegal('acceptable-use')}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            Acceptable Use
          </button>
          <button
            onClick={() => onOpenLegal('contact')}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer font-medium text-slate-700 dark:text-slate-300"
          >
            Contact & Support
          </button>
        </nav>
      </div>

      <div className="max-w-7xl mx-auto px-4 mt-4 pt-3 border-t border-slate-100 dark:border-slate-850 flex flex-col sm:flex-row items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 gap-2">
        <p>
          &copy; {new Date().getFullYear()} BOOKMARKS. All rights reserved. Zero third-party tracking.
        </p>
        <p className="flex items-center gap-1 font-mono">
          <ShieldCheck className="w-3 h-3 text-emerald-500" />
          <span>Restricted drive.file OAuth scope &bull; No remote DB</span>
        </p>
      </div>
    </footer>
  );
};
