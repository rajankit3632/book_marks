/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { BookmarkProvider, useBookmarks } from './context/BookmarkContext';
import { LoginPage } from './pages/LoginPage';
import { CleanupPage } from './pages/CleanupPage';
import { StatisticsPage } from './pages/StatisticsPage';
import { SettingsPage } from './pages/SettingsPage';
import { LegalPage } from './pages/LegalPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { Footer } from './components/common/Footer';
import { StatsCards } from './components/common/StatsCards';
import { EmptyState } from './components/common/EmptyState';
import { ToastContainer } from './components/common/Toast';
import { BookmarkCard } from './components/bookmarks/BookmarkCard';
import { BookmarkRow } from './components/bookmarks/BookmarkRow';
import { BulkActionBar } from './components/bookmarks/BulkActionBar';
import { BookmarkModal } from './components/bookmarks/BookmarkModal';
import { BookmarkNotesModal } from './components/bookmarks/BookmarkNotesModal';
import { RelatedBookmarksModal } from './components/bookmarks/RelatedBookmarksModal';
import { ConfirmDialog } from './components/modals/ConfirmDialog';
import { CategoryManagerModal } from './components/modals/CategoryManagerModal';
import { ImportModal } from './components/modals/ImportModal';
import { ExportModal } from './components/modals/ExportModal';
import { ConflictDialog } from './components/modals/ConflictDialog';
import { GuestDrivePromptModal } from './components/modals/GuestDrivePromptModal';
import { GuestTransferModal } from './components/modals/GuestTransferModal';
import { LegalModal } from './components/legal/LegalModal';
import { LegalViewer } from './components/legal/LegalViewer';
import { LegalDocId } from './data/legalPolicies';
import { Bookmark, SortOption } from './types/bookmark';
import {
  ArrowUpDown,
  FilterX,
  Pin,
  Folder,
  Tag,
  Plus,
  Info,
  HardDrive,
  BookmarkCheck,
  ArrowLeft,
  Sun,
  Moon,
} from 'lucide-react';

function getPublicLegalDocFromPath(pathname: string): LegalDocId | null {
  const normalized = pathname.replace(/\/+$/, '').toLowerCase();
  switch (normalized) {
    case '/privacy':
    case '/privacy-policy':
      return 'privacy';
    case '/terms':
    case '/terms-of-service':
      return 'terms';
    case '/cookies':
    case '/cookie-policy':
      return 'cookies';
    case '/disclaimer':
      return 'disclaimer';
    case '/acceptable-use':
      return 'acceptable-use';
    case '/contact':
    case '/support':
      return 'contact';
    default:
      return null;
  }
}

const DashboardContent: React.FC = () => {
  const {
    user,
    isGuest,
    isDark,
    toggleTheme,
    activeNavView,
    setActiveNavView,
    filteredBookmarks,
    bookmarks,
    viewMode,
    sortOption,
    setSortOption,
    selectedCategory,
    setSelectedCategory,
    selectedTag,
    setSelectedTag,
    searchQuery,
    clearFilters,
    deleteBookmark,
    bulkDelete,
    loginWithGoogle,
    isGuestDrivePromptOpen,
    closeGuestDrivePrompt,
    isTransferModalOpen,
    transferModalInfo,
    executeTransferGuestBookmarks,
    startFreshDriveBookmarks,
    cancelGuestTransfer,
    legalModalState,
    openLegalModal,
    closeLegalModal,
  } = useBookmarks();

  // Track direct public legal routes (/privacy, /terms, etc.) so they remain publicly accessible without login
  const [publicLegalDoc, setPublicLegalDoc] = useState<LegalDocId | null>(() =>
    typeof window !== 'undefined' ? getPublicLegalDocFromPath(window.location.pathname) : null
  );

  useEffect(() => {
    const handlePopState = () => {
      setPublicLegalDoc(getPublicLegalDocFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Mobile navigation drawer state
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [bookmarkToEdit, setBookmarkToEdit] = useState<Bookmark | null>(null);
  const [notesModalBookmark, setNotesModalBookmark] = useState<Bookmark | null>(null);
  const [relatedModalBookmark, setRelatedModalBookmark] = useState<Bookmark | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  // Confirm delete dialog state
  const [deleteConfirmInfo, setDeleteConfirmInfo] = useState<{
    isOpen: boolean;
    id?: string;
    title?: string;
    isBulk?: boolean;
    bulkIds?: string[];
  }>({ isOpen: false });

  // Serve direct public legal pages (/privacy, /terms, etc.) without requiring authentication
  if (publicLegalDoc) {
    const handleExitPublicLegal = () => {
      try {
        window.history.pushState({}, '', '/');
      } catch {
        // Fallback
      }
      setPublicLegalDoc(null);
    };

    const handlePublicDocChange = (docId: LegalDocId) => {
      setPublicLegalDoc(docId);
      try {
        window.history.replaceState({}, '', `/${docId}`);
      } catch {
        // Fallback
      }
    };

    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
        <header className="w-full border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                handleExitPublicLegal();
              }}
              className="flex items-center gap-2 font-bold text-sm tracking-tight uppercase text-slate-900 dark:text-white"
            >
              <span className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                <BookmarkCheck className="w-4 h-4" />
              </span>
              <span>BOOKMARKS</span>
            </a>

            <div className="flex items-center gap-2">
              <button
                onClick={handleExitPublicLegal}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{user ? 'Back to Bookmarks' : 'Back to Sign In'}</span>
              </button>
              <button
                onClick={toggleTheme}
                type="button"
                aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
              >
                {isDark ? (
                  <Moon className="w-4 h-4 text-amber-300 fill-amber-300/30" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-500 fill-amber-500/30" />
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <LegalViewer
            initialDocId={publicLegalDoc}
            onDocChange={handlePublicDocChange}
            isModal={false}
          />
        </main>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  const handleOpenEdit = (b: Bookmark) => {
    setBookmarkToEdit(b);
  };

  const handleOpenDeleteConfirm = (id: string, title: string) => {
    setDeleteConfirmInfo({
      isOpen: true,
      id,
      title,
      isBulk: false,
    });
  };

  const handleOpenBulkDeleteConfirm = (ids: string[]) => {
    setDeleteConfirmInfo({
      isOpen: true,
      isBulk: true,
      bulkIds: ids,
    });
  };

  const handleExecuteDelete = async () => {
    if (deleteConfirmInfo.isBulk && deleteConfirmInfo.bulkIds) {
      await bulkDelete(deleteConfirmInfo.bulkIds);
    } else if (deleteConfirmInfo.id) {
      await deleteBookmark(deleteConfirmInfo.id);
    }
    setDeleteConfirmInfo({ isOpen: false });
  };

  // Pinned items to showcase at top on default view
  const pinnedItems =
    activeNavView === 'all' && !searchQuery && !selectedCategory && !selectedTag
      ? bookmarks.filter((b) => b.pinned)
      : [];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col md:flex-row text-slate-900 dark:text-slate-100">
      {/* Sidebar */}
      <Sidebar
        isOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
        onOpenImport={() => setIsImportModalOpen(true)}
        onOpenExport={() => setIsExportModalOpen(true)}
        onOpenCategoryManager={() => setIsCategoryModalOpen(true)}
      />

      {/* Main Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Header */}
        <Header
          onOpenAddModal={() => {
            setBookmarkToEdit(null);
            setIsAddModalOpen(true);
          }}
          onOpenImport={() => setIsImportModalOpen(true)}
          onToggleMobileMenu={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          isMobileMenuOpen={isMobileMenuOpen}
        />

        {/* Content Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-24">
          {/* Subtle Guest Mode Banner (Requirement 4 & 5) */}
          {isGuest && (
            <div className="mb-5 p-3 sm:p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200 shadow-xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span className="truncate sm:overflow-visible">
                  <strong className="font-semibold">Guest mode</strong> — your bookmarks are stored only on this device.
                </span>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-300 shrink-0 font-mono">
                <HardDrive className="w-3.5 h-3.5" />
                <span>bookmarks-guest-data</span>
              </div>
            </div>
          )}

          {/* Subpages Routing */}
          {activeNavView === 'cleanup' ? (
            <CleanupPage
              onEditBookmark={handleOpenEdit}
              onOpenConfirmDelete={handleOpenDeleteConfirm}
            />
          ) : activeNavView === 'statistics' ? (
            <StatisticsPage />
          ) : activeNavView === 'settings' ? (
            <SettingsPage
              onOpenImport={() => setIsImportModalOpen(true)}
              onOpenExport={() => setIsExportModalOpen(true)}
              onNavigateCleanup={() => setActiveNavView('cleanup')}
            />
          ) : activeNavView === 'legal' ? (
            <LegalPage />
          ) : (activeNavView === 'all' ||
              activeNavView === 'favorites' ||
              activeNavView === 'pinned' ||
              activeNavView === 'recent' ||
              activeNavView === 'categories' ||
              activeNavView === 'tags') ? (
            /* Main Bookmarks Dashboard */
            <>
              {/* Stats Cards Top Section */}
              <StatsCards />

              {/* Filter and Sort Toolbar */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-xs mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Active Filter Chips */}
                <div className="flex items-center gap-2 flex-wrap min-w-0">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Showing:
                  </span>

                  {selectedCategory && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                      <Folder className="w-3 h-3" />
                      <span>{selectedCategory}</span>
                      <button
                        onClick={() => setSelectedCategory(null)}
                        className="ml-1 hover:text-blue-900 dark:hover:text-white"
                      >
                        &times;
                      </button>
                    </span>
                  )}

                  {selectedTag && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800">
                      <Tag className="w-3 h-3" />
                      <span>#{selectedTag}</span>
                      <button
                        onClick={() => setSelectedTag(null)}
                        className="ml-1 hover:text-violet-900 dark:hover:text-white"
                      >
                        &times;
                      </button>
                    </span>
                  )}

                  {searchQuery && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      <span>"{searchQuery}"</span>
                    </span>
                  )}

                  {!selectedCategory && !selectedTag && !searchQuery && (
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      {activeNavView === 'favorites'
                        ? 'All Favorites'
                        : activeNavView === 'pinned'
                        ? 'All Pinned'
                        : activeNavView === 'recent'
                        ? 'Recent'
                        : 'All Bookmarks'}{' '}
                      ({filteredBookmarks.length})
                    </span>
                  )}

                  {(selectedCategory || selectedTag || searchQuery) && (
                    <button
                      onClick={clearFilters}
                      className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer ml-1"
                    >
                      <FilterX className="w-3 h-3" />
                      <span>Clear filters</span>
                    </button>
                  )}
                </div>

                {/* Sort Option Selector */}
                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                  <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-xs text-slate-500">Sort:</span>
                  <select
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value as SortOption)}
                    className="text-xs py-1.5 px-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
                  >
                    <option value="recent_added">Recently Added</option>
                    <option value="oldest_added">Oldest Added</option>
                    <option value="recent_updated">Recently Updated</option>
                    <option value="alpha_asc">Alphabetical (A - Z)</option>
                    <option value="alpha_desc">Alphabetical (Z - A)</option>
                    <option value="recent_opened">Recently Opened</option>
                  </select>
                </div>
              </div>

              {/* Dedicated Pinned Showcase (shown on main all-view when pinned exist) */}
              {pinnedItems.length > 0 && (
                <section className="mb-8">
                  <div className="flex items-center gap-2 mb-3">
                    <Pin className="w-4 h-4 text-indigo-500 fill-indigo-500" />
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      Pinned Links ({pinnedItems.length})
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {pinnedItems.map((b) => (
                      <BookmarkCard
                        key={`pinned_${b.id}`}
                        bookmark={b}
                        onEdit={handleOpenEdit}
                        onDelete={handleOpenDeleteConfirm}
                        onOpenNotes={(item) => setNotesModalBookmark(item)}
                        onOpenRelated={(item) => setRelatedModalBookmark(item)}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Main Bookmarks Collection */}
              <section>
                {pinnedItems.length > 0 && (
                  <div className="flex items-center gap-2 mb-3">
                    <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                      All Saved Bookmarks
                    </h2>
                  </div>
                )}

                {/* Empty State checks */}
                {filteredBookmarks.length === 0 ? (
                  <EmptyState
                    type={
                      searchQuery
                        ? 'no-results'
                        : activeNavView === 'favorites'
                        ? 'no-favorites'
                        : activeNavView === 'pinned'
                        ? 'no-pinned'
                        : selectedCategory
                        ? 'no-category'
                        : selectedTag
                        ? 'no-tag'
                        : 'no-bookmarks'
                    }
                    searchTerm={searchQuery}
                    categoryName={selectedCategory || undefined}
                    tagName={selectedTag || undefined}
                    onClearFilters={clearFilters}
                    onAddBookmark={() => {
                      setBookmarkToEdit(null);
                      setIsAddModalOpen(true);
                    }}
                    onOpenImport={() => setIsImportModalOpen(true)}
                  />
                ) : viewMode === 'grid' ? (
                  /* Grid Card View */
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredBookmarks.map((b) => (
                      <BookmarkCard
                        key={b.id}
                        bookmark={b}
                        onEdit={handleOpenEdit}
                        onDelete={handleOpenDeleteConfirm}
                        onOpenNotes={(item) => setNotesModalBookmark(item)}
                        onOpenRelated={(item) => setRelatedModalBookmark(item)}
                      />
                    ))}
                  </div>
                ) : (
                  /* List Row View */
                  <div className="space-y-2">
                    {filteredBookmarks.map((b) => (
                      <BookmarkRow
                        key={b.id}
                        bookmark={b}
                        onEdit={handleOpenEdit}
                        onDelete={handleOpenDeleteConfirm}
                        onOpenNotes={(item) => setNotesModalBookmark(item)}
                        onOpenRelated={(item) => setRelatedModalBookmark(item)}
                      />
                    ))}
                  </div>
                )}
              </section>
            </>
          ) : (
            <NotFoundPage />
          )}
        </main>

        {/* Global Footer with Legal Policies */}
        <Footer onOpenLegal={(docId) => openLegalModal(docId)} />
      </div>

      {/* Floating Bulk Action Bar */}
      <BulkActionBar onConfirmBulkDelete={handleOpenBulkDeleteConfirm} />

      {/* Add / Edit Bookmark Modal */}
      <BookmarkModal
        isOpen={isAddModalOpen || Boolean(bookmarkToEdit)}
        bookmarkToEdit={bookmarkToEdit}
        onClose={() => {
          setIsAddModalOpen(false);
          setBookmarkToEdit(null);
        }}
      />

      {/* Notes Modal */}
      <BookmarkNotesModal
        bookmark={notesModalBookmark}
        isOpen={Boolean(notesModalBookmark)}
        onClose={() => setNotesModalBookmark(null)}
      />

      {/* Related Bookmarks Modal */}
      <RelatedBookmarksModal
        bookmark={relatedModalBookmark}
        isOpen={Boolean(relatedModalBookmark)}
        onClose={() => setRelatedModalBookmark(null)}
        onSelectBookmark={(item) => setBookmarkToEdit(item)}
      />

      {/* Category Manager Modal */}
      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
      />

      {/* Import Modal */}
      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
      />

      {/* Export Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={deleteConfirmInfo.isOpen}
        title={
          deleteConfirmInfo.isBulk
            ? `Delete ${deleteConfirmInfo.bulkIds?.length || 0} bookmarks?`
            : 'Delete bookmark?'
        }
        message={
          deleteConfirmInfo.isBulk
            ? `Are you sure you want to delete ${deleteConfirmInfo.bulkIds?.length} bookmarks? This action cannot be undone.`
            : `Are you sure you want to delete "${deleteConfirmInfo.title}"? This action cannot be undone.`
        }
        confirmText="Delete"
        cancelText="Cancel"
        isDestructive={true}
        onConfirm={handleExecuteDelete}
        onCancel={() => setDeleteConfirmInfo({ isOpen: false })}
      />

      {/* Drive Conflict Resolution Dialog */}
      <ConflictDialog />

      {/* Guest Drive Sync Prompt Modal */}
      <GuestDrivePromptModal
        isOpen={isGuestDrivePromptOpen}
        onClose={closeGuestDrivePrompt}
        onContinueWithGoogle={() => loginWithGoogle()}
      />

      {/* Guest Transfer to Drive Modal */}
      <GuestTransferModal
        isOpen={isTransferModalOpen}
        guestCount={transferModalInfo.guestCount}
        driveCount={transferModalInfo.driveCount}
        onTransfer={executeTransferGuestBookmarks}
        onStartFresh={startFreshDriveBookmarks}
        onCancel={cancelGuestTransfer}
      />

      {/* Legal Document Modal */}
      <LegalModal
        isOpen={legalModalState.isOpen}
        initialDocId={legalModalState.docId}
        onClose={closeLegalModal}
      />

      {/* Toast Notifications Container */}
      <ToastContainer />
    </div>
  );
};

export default function App() {
  return (
    <BookmarkProvider>
      <DashboardContent />
    </BookmarkProvider>
  );
}
