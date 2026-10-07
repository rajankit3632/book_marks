import React, { useState, useRef } from 'react';
import { useBookmarks } from '../../context/BookmarkContext';
import { Bookmark } from '../../types/bookmark';
import { normalizeUrl } from '../../utils/urlHelper';
import {
  X,
  Upload,
  FileCode,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  FileText,
} from 'lucide-react';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({ isOpen, onClose }) => {
  const { importBookmarksData, bookmarks } = useBookmarks();

  const [rawText, setRawText] = useState('');
  const [analyzed, setAnalyzed] = useState<{
    valid: Bookmark[];
    invalidCount: number;
    duplicateCount: number;
  } | null>(null);
  const [duplicateMode, setDuplicateMode] = useState<'skip' | 'add'>('skip');
  const [isImporting, setIsImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const analyzeContent = (jsonString: string) => {
    setErrorMsg(null);
    try {
      const parsed = JSON.parse(jsonString);
      const rawList: any[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.bookmarks)
        ? parsed.bookmarks
        : [];

      if (rawList.length === 0) {
        setErrorMsg('No bookmarks found in JSON. Format should be a list of bookmarks or { "bookmarks": [...] }');
        setAnalyzed(null);
        return;
      }

      const existingUrls = new Set(bookmarks.map((b) => normalizeUrl(b.url)));
      const valid: Bookmark[] = [];
      let invalidCount = 0;
      let duplicateCount = 0;

      rawList.forEach((item) => {
        if (!item || typeof item !== 'object' || !item.url || !item.title) {
          invalidCount++;
          return;
        }

        const normUrl = normalizeUrl(item.url);
        if (existingUrls.has(normUrl)) {
          duplicateCount++;
        }

        valid.push({
          id: item.id || `bm_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
          title: String(item.title).trim(),
          url: normUrl,
          description: String(item.description || ''),
          category: String(item.category || 'Other'),
          tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
          favicon: String(item.favicon || ''),
          favorite: Boolean(item.favorite),
          pinned: Boolean(item.pinned),
          notes: String(item.notes || ''),
          createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
          updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
          lastOpenedAt: typeof item.lastOpenedAt === 'string' ? item.lastOpenedAt : null,
        });
      });

      setAnalyzed({
        valid,
        invalidCount,
        duplicateCount,
      });
    } catch (e: any) {
      setErrorMsg('Invalid JSON format: ' + e.message);
      setAnalyzed(null);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      setRawText(content);
      analyzeContent(content);
    };
    reader.readAsText(file);
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setRawText(text);
    if (text.trim()) {
      analyzeContent(text);
    } else {
      setAnalyzed(null);
      setErrorMsg(null);
    }
  };

  const handleExecuteImport = async () => {
    if (!analyzed || analyzed.valid.length === 0) return;

    setIsImporting(true);
    try {
      await importBookmarksData(analyzed.valid, duplicateMode);
      onClose();
    } catch (e: any) {
      setErrorMsg('Failed to import: ' + e.message);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs animate-fade-in"
    >
      <div
        className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 overflow-hidden max-h-[88vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Upload className="w-5 h-5 text-sky-500" />
            <h3 id="import-title" className="text-base font-bold text-slate-900 dark:text-white">
              Import Bookmarks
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

        <p className="text-xs text-slate-500 dark:text-slate-400 my-2">
          Import your bookmarks from a JSON backup file. All bookmarks will be saved to your Google Drive.
        </p>

        {/* File Drop / Select Area */}
        <div className="space-y-3 flex-1 overflow-y-auto pr-1">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileUpload}
            className="hidden"
          />

          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 rounded-xl p-6 text-center cursor-pointer bg-slate-50/50 dark:bg-slate-800/30 transition-colors"
          >
            <FileCode className="w-8 h-8 mx-auto text-blue-500 mb-2" />
            <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Click to upload placement-tracker.json or JSON backup
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Supports standard JSON bookmark exports
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Or paste JSON directly:
            </label>
            <textarea
              rows={4}
              value={rawText}
              onChange={handleTextChange}
              placeholder='[ { "title": "Example", "url": "https://example.com" } ]'
              className="w-full p-2.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 p-3 text-xs rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Analysis Results */}
          {analyzed && (
            <div className="p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 space-y-3">
              <div className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                File Analysis
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                    {analyzed.valid.length}
                  </div>
                  <div className="text-[11px] text-slate-500">Valid links</div>
                </div>

                <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="text-lg font-bold text-amber-600 dark:text-amber-400">
                    {analyzed.duplicateCount}
                  </div>
                  <div className="text-[11px] text-slate-500">Duplicates</div>
                </div>

                <div className="p-2 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                  <div className="text-lg font-bold text-rose-600 dark:text-rose-400">
                    {analyzed.invalidCount}
                  </div>
                  <div className="text-[11px] text-slate-500">Invalid links</div>
                </div>
              </div>

              {/* Duplicate Handling Options */}
              {analyzed.duplicateCount > 0 && (
                <div className="pt-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    How should duplicate URLs be handled?
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="radio"
                        name="dupMode"
                        value="skip"
                        checked={duplicateMode === 'skip'}
                        onChange={() => setDuplicateMode('skip')}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <span>Skip duplicates ({analyzed.duplicateCount})</span>
                    </label>

                    <label className="flex items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="radio"
                        name="dupMode"
                        value="add"
                        checked={duplicateMode === 'add'}
                        onChange={() => setDuplicateMode('add')}
                        className="text-blue-600 focus:ring-blue-500"
                      />
                      <span>Add anyway</span>
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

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
            disabled={!analyzed || analyzed.valid.length === 0 || isImporting}
            onClick={handleExecuteImport}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg shadow-sm transition-all cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>
              {isImporting
                ? 'Importing...'
                : `Import ${
                    analyzed
                      ? duplicateMode === 'skip'
                        ? analyzed.valid.length - analyzed.duplicateCount
                        : analyzed.valid.length
                      : 0
                  } Bookmarks`}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
