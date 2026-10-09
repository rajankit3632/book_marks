import React, { useState } from 'react';
import { useBookmarks } from '../context/BookmarkContext';
import { ConfirmDialog } from '../components/modals/ConfirmDialog';
import { LegalModal } from '../components/legal/LegalModal';
import { LegalDocId, SUPPORT_EMAIL_CONFIG } from '../data/legalPolicies';
import {
  Sun,
  Moon,
  Laptop,
  User,
  HardDrive,
  RefreshCw,
  LogOut,
  Upload,
  Download,
  Database,
  Sparkles,
  Info,
  CheckCircle2,
  Trash2,
  Shield,
  FileText,
  Cookie,
  AlertTriangle,
  Mail,
  Copy,
  Check,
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
    user,
    isGuest,
    logout,
    clearGuestData,
    loginWithGoogle,
    isAuthenticating,
    themeMode,
    setThemeMode,
    syncState,
    manualSync,
    renameStorageFolder,
    bookmarks,
  } = useBookmarks();

  const [folderNameInput, setFolderNameInput] = useState(syncState.folderName || 'Bookmarks');
  const [isEditingFolder, setIsEditingFolder] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);

  // Clear guest data confirmation
  const [isClearGuestConfirmOpen, setIsClearGuestConfirmOpen] = useState(false);

  // Legal modal state
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [selectedLegalDoc, setSelectedLegalDoc] = useState<LegalDocId>('terms');
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleFolderRename = async () => {
    if (!folderNameInput.trim()) return;
    setIsRenaming(true);
    try {
      const success = await renameStorageFolder(folderNameInput.trim());
      if (success) {
        setIsEditingFolder(false);
      }
    } finally {
      setIsRenaming(false);
    }
  };

  const handleOpenDoc = (docId: LegalDocId) => {
    setSelectedLegalDoc(docId);
    setLegalModalOpen(true);
  };

  const handleCopyEmail = () => {
    try {
      navigator.clipboard.writeText(SUPPORT_EMAIL_CONFIG);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2500);
    } catch {}
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12 animate-fade-in">
      {/* Page Title */}
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Settings
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your interface appearance, Google Drive sync, local guest data, and compliance policies.
        </p>
      </div>

      {/* 1. Theme Appearance Section */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <Sun className="w-4 h-4 text-amber-500" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">
            Appearance
          </h3>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300">
          Choose your preferred interface theme. Changes persist across application sessions.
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
            {isGuest ? 'Guest Session' : 'Google Account'}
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
                <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>{user.name}</span>
                  {isGuest && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                      Guest Mode
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">{user.email}</div>
                {isGuest ? (
                  <div className="inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 font-medium mt-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Bookmarks saved only on this device (localStorage)</span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-1">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Authenticated via Google OAuth</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {isGuest && (
                <button
                  onClick={() => setIsClearGuestConfirmOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/60 rounded-xl transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear Guest Data</span>
                </button>
              )}

              <button
                onClick={logout}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 bg-slate-100 dark:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{isGuest ? 'Exit Guest Mode' : 'Sign Out'}</span>
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">Not currently signed in.</p>
        )}

        {/* Clear Option to Connect Google Drive when in Guest Mode (Requirement 6) */}
        {isGuest && (
          <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-blue-900 dark:text-blue-200">
            <div>
              <div className="font-bold flex items-center gap-1.5 text-blue-950 dark:text-blue-100">
                <span>Want to sync across devices?</span>
              </div>
              <p className="text-blue-700 dark:text-blue-300 text-[11px] mt-0.5">
                Sign in with Google to use Google Drive sync. You can transfer your existing guest bookmarks.
              </p>
            </div>

            <button
              onClick={() => loginWithGoogle()}
              disabled={isAuthenticating}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50"
            >
              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 48 48">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              <span>{isAuthenticating ? 'Connecting...' : 'Sign in with Google'}</span>
            </button>
          </div>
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
          {!isGuest && (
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
          )}
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {isGuest
            ? 'Guest bookmarks are stored in your browser storage (localStorage) and never uploaded to any server or Google account.'
            : 'Your bookmark dataset is permanently stored in your personal Google Drive in JSON format.'}
        </p>

        {isGuest ? (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Storage Provider:</span>
              <span className="font-semibold text-slate-900 dark:text-white">Browser Local Storage (Guest)</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Storage Key:</span>
              <span className="font-mono text-slate-800 dark:text-slate-200">bookmarks-guest-data</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Bookmarks in Local Memory:</span>
              <span className="font-bold text-slate-900 dark:text-white">{bookmarks.length}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Google Drive:</span>
              <span className="text-slate-500 italic">Not connected (Guest mode active)</span>
            </div>
          </div>
        ) : (
          <>
            {/* Error or Reconnect Alert Banner */}
            {syncState.status === 'error' && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-900 dark:text-rose-200">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Google Drive Sync Issue:</span>{' '}
                    <span>{syncState.errorMessage || 'Failed to connect to Google Drive.'}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={manualSync}
                    className="px-3 py-1.5 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-colors cursor-pointer shadow-xs"
                  >
                    Retry Sync
                  </button>
                  {syncState.errorMessage?.toLowerCase().includes('expired') && (
                    <button
                      onClick={() => loginWithGoogle()}
                      className="px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors cursor-pointer shadow-xs"
                    >
                      Reconnect Account
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Offline Alert Banner */}
            {syncState.status === 'offline' && (
              <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-800 dark:text-slate-200">
                <div className="flex items-center gap-2.5">
                  <span className="font-bold">Offline:</span> You are currently working offline. All bookmarks are saved safely on your device and will sync automatically when back online.
                </div>
                <button
                  onClick={manualSync}
                  className="shrink-0 px-3 py-1.5 text-xs font-semibold bg-slate-700 hover:bg-slate-800 text-white dark:bg-slate-700 dark:hover:bg-slate-600 rounded-lg transition-colors cursor-pointer"
                >
                  Check Connection
                </button>
              </div>
            )}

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
                  {syncState.folderId
                    ? syncState.folderId
                    : syncState.status === 'syncing'
                    ? 'Connecting...'
                    : syncState.status === 'error'
                    ? 'Failed to connect'
                    : 'Not connected'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Drive File ID:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {syncState.fileId
                    ? syncState.fileId
                    : syncState.status === 'syncing'
                    ? 'Connecting...'
                    : syncState.status === 'error'
                    ? 'Failed to connect'
                    : 'Not connected'}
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
          </>
        )}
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

      {/* 5. Legal & Policies Section (Requirement 1 & 2) */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">
            Legal & Compliance Policies
          </h3>
        </div>

        <p className="text-xs text-slate-600 dark:text-slate-300">
          Review our legal terms, privacy commitments, acceptable use standards, and cookies policy.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <button
            onClick={() => handleOpenDoc('terms')}
            className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-blue-400 bg-slate-50/50 dark:bg-slate-800/40 text-left transition-all cursor-pointer"
          >
            <FileText className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Terms & Conditions</div>
              <div className="text-[11px] text-slate-500 mt-0.5">User rights & service terms</div>
            </div>
          </button>

          <button
            onClick={() => handleOpenDoc('privacy')}
            className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-blue-400 bg-slate-50/50 dark:bg-slate-800/40 text-left transition-all cursor-pointer"
          >
            <Shield className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Privacy Policy</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Google Drive & data autonomy</div>
            </div>
          </button>

          <button
            onClick={() => handleOpenDoc('cookies')}
            className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-blue-400 bg-slate-50/50 dark:bg-slate-800/40 text-left transition-all cursor-pointer"
          >
            <Cookie className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Cookie Policy</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Web storage documentation</div>
            </div>
          </button>

          <button
            onClick={() => handleOpenDoc('disclaimer')}
            className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-blue-400 bg-slate-50/50 dark:bg-slate-800/40 text-left transition-all cursor-pointer"
          >
            <AlertTriangle className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Disclaimer</div>
              <div className="text-[11px] text-slate-500 mt-0.5">External links & service limits</div>
            </div>
          </button>

          <button
            onClick={() => handleOpenDoc('acceptable-use')}
            className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-blue-400 bg-slate-50/50 dark:bg-slate-800/40 text-left transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Acceptable Use</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Security & lawful usage rules</div>
            </div>
          </button>

          <button
            onClick={() => handleOpenDoc('contact')}
            className="flex items-start gap-3 p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 hover:border-blue-400 bg-slate-50/50 dark:bg-slate-800/40 text-left transition-all cursor-pointer"
          >
            <Mail className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white">Contact & Support</div>
              <div className="text-[11px] text-slate-500 mt-0.5">Direct project desk & FAQs</div>
            </div>
          </button>
        </div>
      </section>

      {/* 6. Support & Contact Details Section */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
          <Mail className="w-4 h-4 text-blue-500" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider text-xs">
            Help & Project Support
          </h3>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60">
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Official Support Contact
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Configurable support mailbox for user inquiries & troubleshooting:
            </div>
            <div className="font-mono text-xs font-semibold text-blue-600 dark:text-blue-400 mt-1 select-all">
              {SUPPORT_EMAIL_CONFIG}
            </div>
            <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 italic">
              * Note: Configurable placeholder. Replace with your registered support domain in production.
            </div>
          </div>

          <button
            onClick={handleCopyEmail}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
          >
            {copiedEmail ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span>Copy Email</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* 7. About Section */}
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
            A standalone personal bookmark manager designed for fast everyday productivity. Your bookmarks are saved directly into your own Google Drive account (<code className="font-mono">My Drive / bookmarks / bookmark.json</code>) without any intermediate database or third-party storage. Guest mode stores bookmarks directly on your local device.
          </p>
        </div>
      </section>

      {/* Clear Guest Data Confirm Dialog */}
      <ConfirmDialog
        isOpen={isClearGuestConfirmOpen}
        title="Clear Guest Data?"
        message="Are you sure you want to permanently delete all guest bookmarks stored on this device? This action cannot be undone."
        confirmText="Clear Data"
        cancelText="Cancel"
        isDestructive={true}
        onConfirm={() => {
          clearGuestData();
          setIsClearGuestConfirmOpen(false);
        }}
        onCancel={() => setIsClearGuestConfirmOpen(false)}
      />

      {/* Legal Modal */}
      <LegalModal
        isOpen={legalModalOpen}
        initialDocId={selectedLegalDoc}
        onClose={() => setLegalModalOpen(false)}
      />
    </div>
  );
};
