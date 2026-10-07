import React from 'react';
import { useBookmarks } from '../context/BookmarkContext';
import {
  Sun,
  Moon,
  Laptop,
  User,
  HardDrive,
  Database,
  Info,
  LogOut,
  RefreshCw,
  Download,
  Upload,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

interface SettingsPageProps {
  onOpenImport: () => void;
  onOpenExport: () => void;
  onNavigateCleanup: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  onOpenImport,
  onOpenExport,
  onNavigateCleanup,
}) => {
  const {
    themeMode,
    setThemeMode,
    user,
    logout,
    syncState,
    manualSync,
    renameStorageFolder,
    bookmarks,
    dataset,
  } = useBookmarks();

  const [isEditingFolder, setIsEditingFolder] = React.useState(false);
  const [folderNameInput, setFolderNameInput] = React.useState('');
  const [isRenaming, setIsRenaming] = React.useState(false);

  const handleFolderRename = async () => {
    if (!folderNameInput.trim()) return;
    setIsRenaming(true);
    await renameStorageFolder(folderNameInput.trim());
    setIsRenaming(false);
    setIsEditingFolder(false);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Settings</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Manage your interface appearance, Google account connection, and Drive storage.
        </p>
      </div>

      {/* 1. Appearance Section */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <Sun className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">
            Appearance
          </h3>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Choose how Bookmarks looks on your screen.
        </p>

        <div className="grid grid-cols-3 gap-3 max-w-md">
          <button
            onClick={() => setThemeMode('light')}
            className={`flex flex-col items-center gap-2 p-3.5 rounded-xl border transition-all cursor-pointer ${
              themeMode === 'light'
                ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 ring-2 ring-blue-500/20'
                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Sun className="w-5 h-5" />
            <span className="text-xs font-semibold">Light</span>
          </button>

          <button
            onClick={() => setThemeMode('dark')}
            className={`flex flex-col items-center gap-2 p-3.5 rounded-xl border transition-all cursor-pointer ${
              themeMode === 'dark'
                ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 ring-2 ring-blue-500/20'
                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Moon className="w-5 h-5" />
            <span className="text-xs font-semibold">Dark</span>
          </button>

          <button
            onClick={() => setThemeMode('system')}
            className={`flex flex-col items-center gap-2 p-3.5 rounded-xl border transition-all cursor-pointer ${
              themeMode === 'system'
                ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 ring-2 ring-blue-500/20'
                : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300'
            }`}
          >
            <Laptop className="w-5 h-5" />
            <span className="text-xs font-semibold">System</span>
          </button>
        </div>
      </section>

      {/* 2. Account Section */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <User className="w-4 h-4 text-blue-500" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">
            Google Account
          </h3>
        </div>

        {user ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
            <div className="flex items-center gap-3">
              <img
                src={user.picture}
                alt={user.name}
                className="w-12 h-12 rounded-full border border-slate-200 dark:border-slate-600 object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    user.name
                  )}&background=2563eb&color=fff`;
                }}
              />
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">{user.name}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{user.email}</div>
                <div className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Authenticated via Google OAuth</span>
                </div>
              </div>
            </div>

            <button
              onClick={logout}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 rounded-xl transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        ) : (
          <p className="text-xs text-slate-500">Not currently signed in.</p>
        )}
      </section>

      {/* 3. Storage Section */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-emerald-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">
              Storage Source of Truth
            </h3>
          </div>
          <button
            onClick={manualSync}
            disabled={syncState.status === 'syncing'}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${syncState.status === 'syncing' ? 'animate-spin' : ''}`}
            />
            <span>Sync Now</span>
          </button>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          Your bookmark dataset is permanently stored in your personal Google Drive in JSON format.
        </p>

        {/* Folder rename banner if currently not "Bookmarks" */}
        {syncState.folderName && syncState.folderName !== 'Bookmarks' && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
            <div>
              <span className="font-bold">Google Drive Folder Notice:</span> Your storage folder is currently named{' '}
              <code className="font-mono font-bold bg-amber-100 dark:bg-amber-900/60 px-1.5 py-0.5 rounded">
                "{syncState.folderName}"
              </code>
              . Click to rename the existing folder to canonical <code className="font-mono font-bold">"Bookmarks"</code>.
            </div>
            <button
              onClick={() => renameStorageFolder('Bookmarks')}
              disabled={syncState.status === 'syncing'}
              className="shrink-0 px-3 py-1.5 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg transition-colors cursor-pointer shadow-xs disabled:opacity-50"
            >
              Rename to "Bookmarks"
            </button>
          </div>
        )}

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Storage Provider:</span>
            <span className="font-semibold text-slate-900 dark:text-white">Google Drive</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Target Path:</span>
            <span className="font-mono text-slate-800 dark:text-slate-200">
              My Drive/{syncState.folderName || 'Bookmarks'}/bookmark.json
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Drive Folder:</span>
            <div className="flex items-center gap-2">
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {syncState.folderName || 'Bookmarks'}
              </span>
              {!isEditingFolder ? (
                <button
                  onClick={() => {
                    setFolderNameInput(syncState.folderName || 'Bookmarks');
                    setIsEditingFolder(true);
                  }}
                  className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  Rename
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={folderNameInput}
                    onChange={(e) => setFolderNameInput(e.target.value)}
                    placeholder="Bookmarks"
                    className="px-2 py-0.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-white"
                  />
                  <button
                    onClick={handleFolderRename}
                    disabled={isRenaming}
                    className="px-2 py-0.5 text-xs font-semibold bg-blue-600 text-white rounded-md hover:bg-blue-700 cursor-pointer disabled:opacity-50"
                  >
                    {isRenaming ? 'Saving...' : 'Save'}
                  </button>
                  <button
                    onClick={() => setIsEditingFolder(false)}
                    className="px-1.5 py-0.5 text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Drive Folder ID:</span>
            <span className="font-mono text-slate-700 dark:text-slate-300">
              {syncState.folderId || 'Connecting...'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Drive File ID:</span>
            <span className="font-mono text-slate-700 dark:text-slate-300">
              {syncState.fileId || 'Connecting...'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Last Synced:</span>
            <span className="text-slate-800 dark:text-slate-200">
              {syncState.lastSyncedAt
                ? new Date(syncState.lastSyncedAt).toLocaleString()
                : 'Not synced yet'}
            </span>
          </div>
        </div>
      </section>

      {/* 4. Data Tools Section */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <Database className="w-4 h-4 text-purple-500" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">
            Data & Maintenance
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            onClick={onOpenExport}
            className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-blue-400 bg-slate-50/50 dark:bg-slate-800/40 text-left transition-all cursor-pointer"
          >
            <Download className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Export & Backup</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Download bookmark.json</div>
            </div>
          </button>

          <button
            onClick={onOpenImport}
            className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-blue-400 bg-slate-50/50 dark:bg-slate-800/40 text-left transition-all cursor-pointer"
          >
            <Upload className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Import Bookmarks</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Load from JSON backup</div>
            </div>
          </button>

          <button
            onClick={onNavigateCleanup}
            className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-blue-400 bg-slate-50/50 dark:bg-slate-800/40 text-left transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Cleanup Tools</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Find duplicates & missing tags</div>
            </div>
          </button>
        </div>
      </section>

      {/* 5. About Section */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <Info className="w-4 h-4 text-slate-500" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">
            About BOOKMARKS
          </h3>
        </div>

        <div className="text-xs text-slate-600 dark:text-slate-300 space-y-2">
          <div className="font-bold text-sm text-slate-900 dark:text-white">
            BOOKMARKS <span className="text-xs font-normal text-slate-400">&bull; v1.0.0</span>
          </div>
          <div className="text-blue-600 dark:text-blue-400 font-semibold uppercase tracking-wider text-[11px]">
            Save. Organize. Find.
          </div>
          <p className="leading-relaxed text-slate-500">
            A standalone personal bookmark manager designed for fast everyday productivity. Your bookmarks are saved directly into your own Google Drive account (<code className="font-mono">My Drive / bookmarks / bookmark.json</code>) without any intermediate database or third-party storage.
          </p>
        </div>
      </section>
    </div>
  );
};
