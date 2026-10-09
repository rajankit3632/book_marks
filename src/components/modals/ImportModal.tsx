import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useBookmarks } from '../../context/BookmarkContext';
import { Bookmark } from '../../types/bookmark';
import { normalizeUrl } from '../../utils/urlHelper';
import {
  parseChromeBookmarksHtml,
  ChromeParsedItem,
  ChromeParseSummary,
} from '../../utils/chromeBookmarkParser';
import {
  X,
  Upload,
  FileCode,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Folder,
  Tag,
  Check,
  ChevronDown,
  ChevronRight,
  RefreshCw,
  ExternalLink,
  Plus,
  HelpCircle,
  FileText,
  Search,
} from 'lucide-react';

export type ImportTabMode = 'chrome' | 'json';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: ImportTabMode;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'chrome',
}) => {
  const {
    importBookmarksData,
    bookmarks,
    categories,
    isGuest,
    syncState,
    addToast,
  } = useBookmarks();

  const [activeTab, setActiveTab] = useState<ImportTabMode>(initialTab);

  // Sync tab if initialTab changes
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // File upload state
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [selectedFileSize, setSelectedFileSize] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Raw file contents
  const [rawText, setRawText] = useState('');

  // Chrome analysis state
  const [chromeSummary, setChromeSummary] = useState<ChromeParseSummary | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());

  // Category mapping & new categories
  const [categoryMapping, setCategoryMapping] = useState<Record<string, string>>({});
  const [createMissingCategories, setCreateMissingCategories] = useState(true);

  // Duplicate mode: 'skip' | 'add'
  const [duplicateMode, setDuplicateMode] = useState<'skip' | 'add'>('skip');

  // Preview filtering / search
  const [previewFilter, setPreviewFilter] = useState<'all' | 'valid' | 'duplicates' | 'invalid'>('all');
  const [previewSearch, setPreviewSearch] = useState('');

  // Execution state
  const [isImporting, setIsImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successSummary, setSuccessSummary] = useState<{
    imported: number;
    skipped: number;
    failed: number;
    total: number;
  } | null>(null);

  // JSON Analysis state (for JSON tab)
  const [jsonAnalyzed, setJsonAnalyzed] = useState<{
    valid: Bookmark[];
    invalidCount: number;
    duplicateCount: number;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset local state when modal closes
  const handleReset = () => {
    setSelectedFileName(null);
    setSelectedFileSize(null);
    setRawText('');
    setChromeSummary(null);
    setSelectedItemIds(new Set());
    setCategoryMapping({});
    setCreateMissingCategories(true);
    setDuplicateMode('skip');
    setPreviewFilter('all');
    setPreviewSearch('');
    setErrorMsg(null);
    setSuccessSummary(null);
    setJsonAnalyzed(null);
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  // Set of existing bookmark normalized URLs
  const existingUrlSet = useMemo(
    () => new Set(bookmarks.map((b) => normalizeUrl(b.url))),
    [bookmarks]
  );

  // Identify Chrome items that duplicate existing bookmarks
  const isDuplicateUrl = (normUrl: string) => existingUrlSet.has(normUrl);

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Analyze HTML File
  const analyzeChromeHtml = (htmlContent: string, fileName: string, fileSize: number) => {
    setErrorMsg(null);
    setSuccessSummary(null);
    setSelectedFileName(fileName);
    setSelectedFileSize(formatFileSize(fileSize));
    setRawText(htmlContent);

    try {
      const summary = parseChromeBookmarksHtml(htmlContent);

      if (summary.totalFound === 0) {
        setErrorMsg('No bookmarks found in the uploaded file. Please confirm this is an exported Chrome HTML file.');
        setChromeSummary(null);
        return;
      }

      setChromeSummary(summary);

      // Pre-select all valid items by default
      const initialSelected = new Set<string>();
      summary.validItems.forEach((item) => initialSelected.add(item.id));
      setSelectedItemIds(initialSelected);

      // Initialize default category mappings for detected folders
      const initialMapping: Record<string, string> = {};
      const knownLowerMap = new Map(categories.map((c) => [c.toLowerCase(), c]));

      summary.foldersFound.forEach((folder) => {
        const lower = folder.toLowerCase();
        if (knownLowerMap.has(lower)) {
          initialMapping[folder] = knownLowerMap.get(lower)!;
        } else {
          initialMapping[folder] = folder; // Use folder as category name if creating new
        }
      });
      setCategoryMapping(initialMapping);
    } catch (err: any) {
      setErrorMsg(`Failed to parse HTML file: ${err.message || 'Unknown parsing error'}`);
      setChromeSummary(null);
    }
  };

  // Analyze JSON File
  const analyzeJson = (jsonString: string, fileName: string, fileSize: number) => {
    setErrorMsg(null);
    setSuccessSummary(null);
    setSelectedFileName(fileName);
    setSelectedFileSize(formatFileSize(fileSize));
    setRawText(jsonString);

    try {
      const parsed = JSON.parse(jsonString);
      const rawList: any[] = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.bookmarks)
        ? parsed.bookmarks
        : [];

      if (rawList.length === 0) {
        setErrorMsg('No bookmarks found in JSON. Format should be a list of bookmarks or { "bookmarks": [...] }');
        setJsonAnalyzed(null);
        return;
      }

      const valid: Bookmark[] = [];
      let invalidCount = 0;
      let duplicateCount = 0;

      rawList.forEach((item) => {
        if (!item || typeof item !== 'object' || !item.url || !item.title) {
          invalidCount++;
          return;
        }

        const normUrl = normalizeUrl(item.url);
        if (existingUrlSet.has(normUrl)) {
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

      setJsonAnalyzed({
        valid,
        invalidCount,
        duplicateCount,
      });
    } catch (e: any) {
      setErrorMsg('Invalid JSON format: ' + e.message);
      setJsonAnalyzed(null);
    }
  };

  const handleFile = (file: File) => {
    const isHtml =
      file.name.toLowerCase().endsWith('.html') ||
      file.name.toLowerCase().endsWith('.htm') ||
      file.type === 'text/html';
    const isJson =
      file.name.toLowerCase().endsWith('.json') ||
      file.type === 'application/json';

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = (e.target?.result as string) || '';
      if (isHtml || activeTab === 'chrome') {
        setActiveTab('chrome');
        analyzeChromeHtml(content, file.name, file.size);
      } else if (isJson || activeTab === 'json') {
        setActiveTab('json');
        analyzeJson(content, file.name, file.size);
      } else {
        // Fallback detection
        if (content.includes('<!DOCTYPE NETSCAPE-Bookmark-file-1>') || content.includes('<DL>') || content.includes('<H3>')) {
          setActiveTab('chrome');
          analyzeChromeHtml(content, file.name, file.size);
        } else {
          setActiveTab('json');
          analyzeJson(content, file.name, file.size);
        }
      }
    };
    reader.readAsText(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  // Toggle item selection
  const toggleItemSelect = (id: string) => {
    setSelectedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectAllValid = () => {
    if (!chromeSummary) return;
    const next = new Set<string>();
    chromeSummary.validItems.forEach((item) => next.add(item.id));
    setSelectedItemIds(next);
  };

  const deselectAllValid = () => {
    setSelectedItemIds(new Set());
  };

  // Compute counts for Chrome
  const chromeStats = useMemo(() => {
    if (!chromeSummary) return null;
    let duplicateCount = 0;
    chromeSummary.validItems.forEach((item) => {
      if (isDuplicateUrl(item.normalizedUrl)) {
        duplicateCount++;
      }
    });

    return {
      totalFound: chromeSummary.totalFound,
      validCount: chromeSummary.validItems.length,
      invalidCount: chromeSummary.invalidItems.length,
      duplicateCount,
      foldersCount: chromeSummary.foldersFound.length,
      selectedCount: selectedItemIds.size,
    };
  }, [chromeSummary, selectedItemIds, bookmarks]);

  // Filtered list of items for preview
  const filteredChromeItems = useMemo(() => {
    if (!chromeSummary) return [];
    let list = chromeSummary.validItems;

    if (previewFilter === 'duplicates') {
      list = list.filter((item) => isDuplicateUrl(item.normalizedUrl));
    }

    if (previewSearch.trim()) {
      const q = previewSearch.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.url.toLowerCase().includes(q) ||
          item.suggestedCategory.toLowerCase().includes(q) ||
          item.folderPath.some((f) => f.toLowerCase().includes(q))
      );
    }

    return list;
  }, [chromeSummary, previewFilter, previewSearch, bookmarks]);

  // Execute Import Chrome Bookmarks
  const handleExecuteChromeImport = async () => {
    if (!chromeSummary || selectedItemIds.size === 0) return;

    setIsImporting(true);
    setErrorMsg(null);

    try {
      const selectedItems = chromeSummary.validItems.filter((item) =>
        selectedItemIds.has(item.id)
      );

      // Collect new categories that user opted to create
      const newCategoriesToCreate: string[] = [];
      const knownLower = new Set(categories.map((c) => c.toLowerCase()));

      // Map items to Bookmark data model
      const bookmarksToImport: Bookmark[] = selectedItems.map((item) => {
        let finalCategory = categoryMapping[item.suggestedCategory] || item.suggestedCategory || 'Other';
        finalCategory = finalCategory.trim() || 'Other';

        if (createMissingCategories && !knownLower.has(finalCategory.toLowerCase()) && !newCategoriesToCreate.includes(finalCategory)) {
          newCategoriesToCreate.push(finalCategory);
        }

        // Preserve full nested folder hierarchy in description/notes if multiple folders deep
        let notes = '';
        if (item.folderPath.length > 1) {
          notes = `Imported from Chrome: ${item.folderPath.join(' / ')}`;
        }

        return {
          id: item.id,
          title: item.title,
          url: item.normalizedUrl,
          description: '',
          category: finalCategory,
          tags: item.tags,
          favicon: item.icon || '',
          favorite: false,
          pinned: false,
          notes,
          createdAt: item.dateAdded || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          lastOpenedAt: null,
        };
      });

      const res = await importBookmarksData(
        bookmarksToImport,
        duplicateMode,
        newCategoriesToCreate
      );

      setSuccessSummary({
        imported: res.imported,
        skipped: res.skipped,
        failed: res.failed + chromeSummary.invalidItems.length,
        total: chromeSummary.totalFound,
      });

      addToast(
        `Import complete: ${res.imported} imported, ${res.skipped} skipped, ${res.failed + chromeSummary.invalidItems.length} failed.`,
        'success'
      );
    } catch (err: any) {
      console.error('Import failed:', err);
      setErrorMsg(
        err.message || 'Failed to save imported bookmarks. Your selections have been preserved so you can retry.'
      );
    } finally {
      setIsImporting(false);
    }
  };

  // Execute JSON Import
  const handleExecuteJsonImport = async () => {
    if (!jsonAnalyzed || jsonAnalyzed.valid.length === 0) return;

    setIsImporting(true);
    setErrorMsg(null);

    try {
      const res = await importBookmarksData(jsonAnalyzed.valid, duplicateMode);
      setSuccessSummary({
        imported: res.imported,
        skipped: res.skipped,
        failed: res.failed + jsonAnalyzed.invalidCount,
        total: jsonAnalyzed.valid.length + jsonAnalyzed.invalidCount,
      });

      addToast(
        `Import complete: ${res.imported} imported, ${res.skipped} skipped, ${res.failed + jsonAnalyzed.invalidCount} failed.`,
        'success'
      );
    } catch (err: any) {
      setErrorMsg(
        err.message || 'Failed to import JSON bookmarks. Please retry.'
      );
    } finally {
      setIsImporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in"
    >
      <div
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col text-slate-900 dark:text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h3 id="import-title" className="text-base font-bold">
                Import Bookmarks
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isGuest
                  ? 'Import bookmarks into your local device session'
                  : 'Import and sync directly to My Drive/Bookmarks/bookmark.json'}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            aria-label="Close"
            className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Format Selector Tabs */}
        {!successSummary && (
          <div className="flex border-b border-slate-200 dark:border-slate-800 px-6 pt-3 gap-2 shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
            <button
              onClick={() => {
                setActiveTab('chrome');
                handleReset();
              }}
              className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'chrome'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>Google Chrome HTML Export</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('json');
                handleReset();
              }}
              className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'json'
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>JSON Backup File</span>
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {/* Success Summary View */}
          {successSummary ? (
            <div className="py-6 text-center space-y-4 animate-fade-in">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto shadow-sm">
                <CheckCircle2 className="w-7 h-7" />
              </div>

              <div>
                <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                  Import Complete
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                  {isGuest
                    ? 'Your imported bookmarks are saved locally on this device.'
                    : 'Your imported bookmarks have been successfully synced and confirmed in Google Drive.'}
                </p>
              </div>

              {/* Exact real counts breakdown */}
              <div className="grid grid-cols-3 gap-3 max-w-md mx-auto pt-2">
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                  <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                    {successSummary.imported}
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                    Imported
                  </div>
                </div>

                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800/60">
                  <div className="text-xl font-bold text-amber-600 dark:text-amber-400">
                    {successSummary.skipped}
                  </div>
                  <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    Skipped (Duplicates)
                  </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                  <div className="text-xl font-bold text-slate-600 dark:text-slate-400">
                    {successSummary.failed}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    Failed / Unsafe
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-center">
                <button
                  type="button"
                  onClick={handleClose}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition-all cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Chrome Instructions Banner */}
              {activeTab === 'chrome' && !chromeSummary && (
                <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 flex items-start gap-3 text-xs text-blue-900 dark:text-blue-200">
                  <HelpCircle className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-bold text-blue-950 dark:text-blue-100">
                      How to export bookmarks from Google Chrome:
                    </div>
                    <p className="text-blue-800 dark:text-blue-300 leading-relaxed">
                      In Chrome, click the three-dot menu (⋮) → <strong>Bookmarks and lists</strong> → <strong>Bookmark manager</strong> (or press <kbd className="px-1 py-0.5 rounded bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-800 font-mono text-[10px]">Ctrl+Shift+O</kbd> / <kbd className="px-1 py-0.5 rounded bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-800 font-mono text-[10px]">⌘+Option+B</kbd>). Click the three-dot menu at top-right of the page and select <strong>Export bookmarks</strong>.
                    </p>
                  </div>
                </div>
              )}

              {/* Upload Dropzone */}
              {!selectedFileName ? (
                <div
                  onDrop={handleDrop}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                    isDragOver
                      ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/30'
                      : 'border-slate-300 dark:border-slate-700 hover:border-blue-400 bg-slate-50/50 dark:bg-slate-800/30'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={activeTab === 'chrome' ? '.html,.htm,text/html' : '.json,application/json'}
                    onChange={handleFileInputChange}
                    className="hidden"
                  />
                  <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-950/80 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-3 shadow-xs">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                    {activeTab === 'chrome'
                      ? 'Select or drag & drop your Chrome bookmarks HTML file'
                      : 'Select or drag & drop your JSON backup file'}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {activeTab === 'chrome'
                      ? 'Supports bookmarks_*.html exported directly from Chrome'
                      : 'Supports bookmark.json or exported JSON datasets'}
                  </p>
                  <button
                    type="button"
                    className="mt-4 px-3.5 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
                  >
                    Browse File
                  </button>
                </div>
              ) : (
                /* Selected File Card with Cancel/Reselect */
                <div className="p-3.5 rounded-xl bg-slate-100/80 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <FileCode className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {selectedFileName}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {selectedFileSize} • Local browser parsing (zero upload)
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="shrink-0 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                  >
                    Reselect File
                  </button>
                </div>
              )}

              {/* Error Alert */}
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 flex items-start gap-2.5 text-xs text-rose-900 dark:text-rose-200 animate-shake">
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <span className="font-semibold">Import Issue:</span> {errorMsg}
                  </div>
                </div>
              )}

              {/* CHROME PREVIEW & SETTINGS VIEW */}
              {chromeSummary && chromeStats && (
                <div className="space-y-4 pt-1 animate-fade-in">
                  {/* Summary Metric Pills */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                    <div className="p-2.5 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
                      <div className="text-base font-bold text-slate-900 dark:text-white">
                        {chromeStats.totalFound}
                      </div>
                      <div className="text-[11px] text-slate-500">Total Found</div>
                    </div>

                    <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                      <div className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                        {chromeStats.validCount}
                      </div>
                      <div className="text-[11px] text-emerald-800 dark:text-emerald-300">Valid Web Links</div>
                    </div>

                    <div className="p-2.5 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800/60">
                      <div className="text-base font-bold text-amber-600 dark:text-amber-400">
                        {chromeStats.duplicateCount}
                      </div>
                      <div className="text-[11px] text-amber-800 dark:text-amber-300">Existing Duplicates</div>
                    </div>

                    <div className="p-2.5 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700">
                      <div className="text-base font-bold text-purple-600 dark:text-purple-400">
                        {chromeStats.foldersCount}
                      </div>
                      <div className="text-[11px] text-slate-500">Folders Found</div>
                    </div>
                  </div>

                  {/* Duplicate Handling Radio */}
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                    <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                      Duplicate URL Strategy
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <label className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-all ${
                        duplicateMode === 'skip'
                          ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100 ring-1 ring-blue-500/20'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300'
                      }`}>
                        <input
                          type="radio"
                          name="dupStrategy"
                          value="skip"
                          checked={duplicateMode === 'skip'}
                          onChange={() => setDuplicateMode('skip')}
                          className="mt-0.5 text-blue-600 focus:ring-blue-500"
                        />
                        <div>
                          <div className="font-semibold">Skip duplicates (Recommended)</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            Ignore links that already exist in your library ({chromeStats.duplicateCount})
                          </div>
                        </div>
                      </label>

                      <label className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-all ${
                        duplicateMode === 'add'
                          ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100 ring-1 ring-blue-500/20'
                          : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300'
                      }`}>
                        <input
                          type="radio"
                          name="dupStrategy"
                          value="add"
                          checked={duplicateMode === 'add'}
                          onChange={() => setDuplicateMode('add')}
                          className="mt-0.5 text-blue-600 focus:ring-blue-500"
                        />
                        <div>
                          <div className="font-semibold">Import all anyway</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            Keep duplicate records even if the URL matches an existing bookmark
                          </div>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Folder / Category Mapping Section */}
                  {chromeSummary.foldersFound.length > 0 && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <div className="font-bold flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
                          <Folder className="w-3.5 h-3.5 text-blue-500" />
                          <span>Folder to Category Mapping</span>
                        </div>
                        <label className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={createMissingCategories}
                            onChange={(e) => setCreateMissingCategories(e.target.checked)}
                            className="rounded text-blue-600 focus:ring-blue-500"
                          />
                          <span>Create missing categories automatically</span>
                        </label>
                      </div>

                      <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
                        {chromeSummary.foldersFound.slice(0, 8).map((folder) => {
                          const target = categoryMapping[folder] || folder;
                          return (
                            <div
                              key={folder}
                              className="flex items-center justify-between gap-2 p-1.5 bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700/70"
                            >
                              <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300 truncate max-w-[200px]">
                                {folder}
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[10px] text-slate-400">maps to →</span>
                                <select
                                  value={target}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setCategoryMapping((prev) => ({ ...prev, [folder]: val }));
                                  }}
                                  className="text-[11px] py-0.5 px-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-800 dark:text-slate-200"
                                >
                                  <option value={folder}>"{folder}" (New Category)</option>
                                  {categories.map((c) => (
                                    <option key={c} value={c}>
                                      {c}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Bookmark Selection Preview Toolbar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                      <div className="font-bold flex items-center gap-2">
                        <span>Preview & Select ({selectedItemIds.size} of {chromeSummary.validItems.length} selected)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={selectAllValid}
                          className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          Select All
                        </button>
                        <span className="text-slate-300 dark:text-slate-700">•</span>
                        <button
                          type="button"
                          onClick={deselectAllValid}
                          className="text-[11px] font-semibold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 hover:underline cursor-pointer"
                        >
                          Deselect All
                        </button>
                      </div>
                    </div>

                    {/* Filter & Search Bar */}
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1">
                        <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={previewSearch}
                          onChange={(e) => setPreviewSearch(e.target.value)}
                          placeholder="Search preview bookmarks..."
                          className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                      </div>

                      <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 text-xs shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewFilter('all')}
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                            previewFilter === 'all'
                              ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-2xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          All ({chromeSummary.validItems.length})
                        </button>
                        {chromeStats.duplicateCount > 0 && (
                          <button
                            type="button"
                            onClick={() => setPreviewFilter('duplicates')}
                            className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                              previewFilter === 'duplicates'
                                ? 'bg-white dark:bg-slate-700 text-amber-600 dark:text-amber-400 shadow-2xs'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            Duplicates ({chromeStats.duplicateCount})
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Scrollable Bookmarks Preview List */}
                    <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto bg-slate-50/30 dark:bg-slate-900/40">
                      {filteredChromeItems.length === 0 ? (
                        <div className="p-4 text-center text-xs text-slate-400 italic">
                          No bookmarks match your preview filter.
                        </div>
                      ) : (
                        filteredChromeItems.map((item) => {
                          const isSelected = selectedItemIds.has(item.id);
                          const isDup = isDuplicateUrl(item.normalizedUrl);

                          return (
                            <div
                              key={item.id}
                              onClick={() => toggleItemSelect(item.id)}
                              className={`p-2.5 flex items-start gap-2.5 text-xs hover:bg-slate-100/60 dark:hover:bg-slate-800/60 cursor-pointer transition-colors ${
                                isSelected ? 'bg-blue-50/30 dark:bg-blue-950/20' : ''
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => {}} // Controlled by container click
                                className="mt-1 rounded text-blue-600 focus:ring-blue-500 cursor-pointer"
                              />

                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-slate-900 dark:text-white truncate">
                                    {item.title}
                                  </span>
                                  {isDup && (
                                    <span className="shrink-0 px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                                      Duplicate
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5 font-mono">
                                  {item.url}
                                </div>
                                {item.folderPath.length > 0 && (
                                  <div className="text-[10px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-1">
                                    <Folder className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                                    <span className="truncate">{item.folderPath.join(' / ')}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Invalid bookmarks notice if any */}
                  {chromeSummary.invalidItems.length > 0 && (
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/60 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <span>
                          {chromeSummary.invalidItems.length} unsafe or malformed entries were automatically filtered out (e.g., javascript: links).
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* JSON TAB CONTENT */}
              {activeTab === 'json' && jsonAnalyzed && (
                <div className="space-y-3 pt-1 animate-fade-in">
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/30 rounded-xl border border-emerald-200 dark:border-emerald-800/60">
                      <div className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                        {jsonAnalyzed.valid.length}
                      </div>
                      <div className="text-[11px] text-slate-500">Valid Links</div>
                    </div>

                    <div className="p-2.5 bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800/60">
                      <div className="text-base font-bold text-amber-600 dark:text-amber-400">
                        {jsonAnalyzed.duplicateCount}
                      </div>
                      <div className="text-[11px] text-slate-500">Duplicates</div>
                    </div>

                    <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                      <div className="text-base font-bold text-rose-600 dark:text-rose-400">
                        {jsonAnalyzed.invalidCount}
                      </div>
                      <div className="text-[11px] text-slate-500">Invalid Links</div>
                    </div>
                  </div>

                  {/* Duplicate Strategy for JSON */}
                  {jsonAnalyzed.duplicateCount > 0 && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                      <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                        Duplicate Strategy
                      </label>
                      <div className="flex gap-4 text-xs">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="radio"
                            name="jsonDup"
                            value="skip"
                            checked={duplicateMode === 'skip'}
                            onChange={() => setDuplicateMode('skip')}
                            className="text-blue-600 focus:ring-blue-500"
                          />
                          <span>Skip duplicates ({jsonAnalyzed.duplicateCount})</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="radio"
                            name="jsonDup"
                            value="add"
                            checked={duplicateMode === 'add'}
                            onChange={() => setDuplicateMode('add')}
                            className="text-blue-600 focus:ring-blue-500"
                          />
                          <span>Import all</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer Actions */}
        {!successSummary && (
          <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
            <button
              type="button"
              onClick={handleClose}
              disabled={isImporting}
              className="px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              Cancel
            </button>

            {activeTab === 'chrome' ? (
              <button
                type="button"
                disabled={!chromeSummary || selectedItemIds.size === 0 || isImporting}
                onClick={handleExecuteChromeImport}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
              >
                {isImporting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Importing & Syncing...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>
                      Import {selectedItemIds.size}{' '}
                      {selectedItemIds.size === 1 ? 'Bookmark' : 'Bookmarks'}
                    </span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                disabled={!jsonAnalyzed || jsonAnalyzed.valid.length === 0 || isImporting}
                onClick={handleExecuteJsonImport}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl shadow-sm hover:shadow transition-all cursor-pointer"
              >
                {isImporting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Importing...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-3.5 h-3.5" />
                    <span>Import JSON Bookmarks</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
