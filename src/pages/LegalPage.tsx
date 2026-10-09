import React from 'react';
import { LegalViewer } from '../components/legal/LegalViewer';
import { LegalDocId } from '../data/legalPolicies';
import { ArrowLeft } from 'lucide-react';
import { useBookmarks } from '../context/BookmarkContext';

interface LegalPageProps {
  initialDocId?: LegalDocId;
}

export const LegalPage: React.FC<LegalPageProps> = ({ initialDocId = 'terms' }) => {
  const { setActiveNavView } = useBookmarks();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={() => setActiveNavView('all')}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Bookmarks</span>
        </button>
      </div>

      <LegalViewer initialDocId={initialDocId} isModal={false} />
    </div>
  );
};
