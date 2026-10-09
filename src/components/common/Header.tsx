import React, { useRef, useEffect } from 'react';
import { useBookmarks } from '../../context/BookmarkContext';
import {
  Search,
  Plus,
  LayoutGrid,
  List,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Menu,
  X,
  Cloud,
  CloudOff,
  Sun,
  Moon,
  Settings,
  HardDrive,
  UserCheck,
  FileCode,
} from 'lucide-react';

interface HeaderProps {
  onOpenAddModal: () => void;
  onOpenImport: () => void;
  onToggleMobileMenu: () => void;
  isMobileMenuOpen: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenAddModal,
  onOpenImport,
  onToggleMobileMenu,
  isMobileMenuOpen,
}) => {
  const {
    searchQuery,
    setSearchQuery,
    viewMode,
    setViewMode,
    syncState,
    manualSync,
    activeNavView,
    setActiveNavView,
    selectedCategory,
    selectedTag,
    isDark,
    toggleTheme,
    user,
    isGuest,
    openGuestDrivePrompt,
  } = useBookmarks();

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut Ctrl/Cmd + K to focus search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const getPageTitle = () => {
    if (searchQuery) return 'Search Results';
    if (selectedCategory) return `Category: ${selectedCategory}`;
    if (selectedTag) return `Tag: #${selectedTag}`;
    switch (activeNavView) {
      case 'favorites':
        return 'Favorites';
      case 'pinned':
        return 'Pinned Bookmarks';
      case 'recent':
        return 'Recent Bookmarks';
      case 'categories':
        return 'Categories';
      case 'tags':
        return 'Tags';
      case 'cleanup':
        return 'Cleanup Tools';
      case 'statistics':
        return 'Statistics';
      case 'settings':
        return 'Settings';
      default:
        return 'Bookmarks';
    }
  };

  const getPageSubtitle = () => {
    if (searchQuery) return `Showing matches for "${searchQuery}"`;
    if (selectedCategory) return `All bookmarks filed under ${selectedCategory}`;
    if (selectedTag) return `Bookmarks tagged with #${selectedTag}`;
    switch (activeNavView) {
      case 'favorites':
        return 'Quick access to your starred websites';
      case 'pinned':
        return 'High-priority links kept at the top';
      case 'recent':
        return 'Recently added and opened websites';
      case 'cleanup':
        return 'Review and fix duplicate links and missing data';
      case 'statistics':
        return 'Insights into your bookmark library';
      case 'settings':
        return 'Manage preferences and Google Drive storage';
      default:
        return 'All your saved links in one place.';
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Mobile hamburger & Titles */}
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleMobileMenu}
            aria-label={isMobileMenuOpen ? 'Close navigation' : 'Open navigation'}
            className="md:hidden p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          >
            {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {getPageTitle()}
              </h1>
              {/* Drive Sync Status or Guest Indicator (Requirement 4 & 5) */}
              {isGuest ? (
                <button
                  type="button"
                  onClick={openGuestDrivePrompt}
                  title="Guest mode — your bookmarks are stored only on this device. Click to sign in with Google."
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full border border-amber-500/30 bg-amber-50 hover:bg-amber-100/80 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 transition-colors cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Guest Mode (Local Only)</span>
                </button>
              ) : (
                <button
                  onClick={manualSync}
                  title="Google Drive sync status. Click to refresh."
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full border transition-all cursor-pointer"
                  style={{
                    borderColor:
                      syncState.status === 'syncing'
                        ? 'rgba(59, 130, 246, 0.3)'
                        : syncState.status === 'synced'
                        ? 'rgba(16, 185, 129, 0.3)'
                        : syncState.status === 'conflict'
                        ? 'rgba(245, 158, 11, 0.3)'
                        : syncState.status === 'offline'
                        ? 'rgba(148, 163, 184, 0.3)'
                        : 'rgba(239, 68, 68, 0.3)',
                  }}
                >
                  {syncState.status === 'syncing' && (
                    <>
                      <RefreshCw className="w-3 h-3 text-blue-500 animate-spin" />
                      <span className="text-blue-600 dark:text-blue-400">Syncing...</span>
                    </>
                  )}
                  {syncState.status === 'synced' && (
                    <>
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      <span className="text-emerald-700 dark:text-emerald-400">Google Drive synced</span>
                    </>
                  )}
                  {syncState.status === 'conflict' && (
                    <>
                      <AlertTriangle className="w-3 h-3 text-amber-500" />
                      <span className="text-amber-700 dark:text-amber-400">Sync conflict</span>
                    </>
                  )}
                  {syncState.status === 'offline' && (
                    <>
                      <CloudOff className="w-3 h-3 text-slate-500" />
                      <span className="text-slate-600 dark:text-slate-400">Offline</span>
                    </>
                  )}
                  {syncState.status === 'error' && (
                    <>
                      <Cloud className="w-3 h-3 text-rose-500" />
                      <span className="text-rose-700 dark:text-rose-400">Sync error</span>
                    </>
                  )}
                </button>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {getPageSubtitle()}
            </p>
            {/* Subtle guest message (Requirement 4 & 5) */}
            {isGuest && (
              <button
                type="button"
                onClick={openGuestDrivePrompt}
                className="text-[11px] font-medium text-amber-600 dark:text-amber-400 sm:hidden mt-0.5 text-left hover:underline cursor-pointer"
              >
                Guest mode — bookmarks stored on this device. Tap to sync with Drive.
              </button>
            )}
          </div>
        </div>

        {/* Right: Search bar & Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Global Search Bar */}
          <div className="relative flex-1 md:w-64 lg:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search bookmarks... (⌘K)"
              className="w-full pl-9 pr-8 py-2 text-sm bg-slate-100 dark:bg-slate-800/80 border border-transparent focus:border-blue-500 dark:focus:border-blue-500 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Grid / List View Toggle */}
          <div className="hidden sm:flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700/60">
            <button
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              title="Grid view"
              className={`p-1.5 rounded-md transition-all cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              aria-label="List view"
              title="List view"
              className={`p-1.5 rounded-md transition-all cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          {/* Theme Toggle Button: Accessible on Desktop & Mobile */}
          <button
            onClick={toggleTheme}
            type="button"
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80 transition-colors cursor-pointer shrink-0"
          >
            {isDark ? (
              <Moon className="w-4 h-4 text-amber-300 fill-amber-300/30 transition-transform duration-200" />
            ) : (
              <Sun className="w-4 h-4 text-amber-500 fill-amber-500/30 transition-transform duration-200" />
            )}
          </button>

          {/* Settings Shortcut Button */}
          <button
            onClick={() => setActiveNavView('settings')}
            type="button"
            title="Settings"
            aria-label="Settings"
            className="hidden sm:flex p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80 transition-colors cursor-pointer shrink-0"
          >
            <Settings className="w-4 h-4" />
          </button>

          {/* User Profile Avatar (Quick Link to Settings) */}
          {user && (
            <button
              onClick={() => setActiveNavView('settings')}
              title={`${user.name} (${user.email}) - Settings`}
              aria-label="Profile and Settings"
              className="hidden lg:flex items-center shrink-0 cursor-pointer rounded-full p-0.5 border border-slate-200 dark:border-slate-700 hover:ring-2 hover:ring-blue-500 transition-all"
            >
              <img
                src={user.picture}
                alt={user.name}
                className="w-7 h-7 rounded-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                    user.name
                  )}&background=2563eb&color=fff`;
                }}
              />
            </button>
          )}

          {/* Import Chrome Bookmarks button (Requirement 1) */}
          <button
            onClick={onOpenImport}
            title="Import bookmarks from Google Chrome export file"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200/80 dark:border-slate-700/80 rounded-lg transition-all whitespace-nowrap cursor-pointer shrink-0"
          >
            <FileCode className="w-4 h-4 text-sky-500" />
            <span className="hidden md:inline">Import Chrome Bookmarks</span>
            <span className="hidden sm:inline md:hidden">Import Chrome</span>
            <span className="sm:hidden">Import</span>
          </button>

          {/* + Add Bookmark button */}
          <button
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg shadow-sm hover:shadow transition-all whitespace-nowrap cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">Add Bookmark</span>
            <span className="sm:hidden">Add</span>
          </button>
        </div>
      </div>
    </header>
  );
};
