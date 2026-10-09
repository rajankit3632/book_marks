import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';
import {
  Bookmark,
  BookmarkDataset,
  GoogleUser,
  DriveSyncState,
  SortOption,
  ViewMode,
  ThemeMode,
  ActiveNavView,
  ToastMessage,
  DEFAULT_CATEGORIES,
} from '../types/bookmark';
import {
  getCurrentUser,
  getAccessToken,
  requestGoogleSignIn,
  authenticateWithAccessToken,
  logoutGoogle,
  getGoogleClientId,
} from '../services/googleAuth';
import {
  initializeDriveBookmarks,
  updateBookmarksFile,
  readBookmarksFile,
  renameDriveFolder,
  getDriveFolderMetadata,
  mergeDatasets,
} from '../services/googleDrive';
import {
  loadGuestBookmarks,
  saveGuestBookmarks,
  clearGuestBookmarks,
  isGuestSessionActive,
  setGuestSessionActive,
  hasGuestBookmarks,
  mergeGuestBookmarksIntoDrive,
} from '../services/guestStorage';
import {
  LegalDocId,
  getStoredLegalConsent,
  saveStoredLegalConsent,
  LEGAL_CONSENT_VERSION,
} from '../data/legalPolicies';
import { normalizeUrl, getFaviconUrl } from '../utils/urlHelper';

interface BookmarkContextType {
  // Auth
  user: GoogleUser | null;
  token: string | null;
  isGuest: boolean;
  isAuthenticating: boolean;
  loginError: string | null;
  loginWithGoogle: (clientId?: string) => Promise<boolean>;
  loginWithDirectToken: (token: string) => Promise<boolean>;
  loginAsGuest: () => void;
  logout: () => void;
  clearGuestData: () => void;

  // Guest Drive Prompt & Transfer
  isGuestDrivePromptOpen: boolean;
  openGuestDrivePrompt: () => void;
  closeGuestDrivePrompt: () => void;
  isTransferModalOpen: boolean;
  transferModalInfo: { guestCount: number; driveCount: number };
  executeTransferGuestBookmarks: () => Promise<void>;
  startFreshDriveBookmarks: () => void;
  cancelGuestTransfer: () => void;

  // Legal Modal & Consent
  legalModalState: { isOpen: boolean; docId: LegalDocId };
  openLegalModal: (docId: LegalDocId) => void;
  closeLegalModal: () => void;
  hasAcceptedConsent: boolean;
  acceptConsent: () => void;

  // Sync
  syncState: DriveSyncState;
  manualSync: () => Promise<void>;
  renameStorageFolder: (newName: string) => Promise<boolean>;
  resolveConflict: (strategy: 'local' | 'remote' | 'merge') => Promise<void>;

  // Data
  dataset: BookmarkDataset;
  bookmarks: Bookmark[];
  filteredBookmarks: Bookmark[];
  categories: string[];
  allTags: { tag: string; count: number }[];

  // Navigation & Filters
  activeNavView: ActiveNavView;
  setActiveNavView: (view: ActiveNavView) => void;
  selectedCategory: string | null;
  setSelectedCategory: (cat: string | null) => void;
  selectedTag: string | null;
  setSelectedTag: (tag: string | null) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  sortOption: SortOption;
  setSortOption: (sort: SortOption) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  themeMode: ThemeMode;
  setThemeMode: (theme: ThemeMode) => void;
  isDark: boolean;
  toggleTheme: () => void;
  clearFilters: () => void;

  // Selection
  selectedIds: string[];
  toggleSelectId: (id: string) => void;
  selectAllCurrent: () => void;
  clearSelection: () => void;

  // CRUD
  addBookmark: (
    bookmarkData: Omit<Bookmark, 'id' | 'createdAt' | 'updatedAt' | 'lastOpenedAt' | 'favicon'> & {
      favicon?: string;
    }
  ) => Promise<{ success: boolean; isDuplicate?: boolean; existingBookmark?: Bookmark }>;
  updateBookmark: (bookmark: Bookmark) => Promise<boolean>;
  deleteBookmark: (id: string) => Promise<boolean>;
  toggleFavorite: (id: string) => Promise<boolean>;
  togglePin: (id: string) => Promise<boolean>;
  openBookmark: (bookmark: Bookmark) => void;

  // Bulk actions
  bulkDelete: (ids: string[]) => Promise<boolean>;
  bulkFavorite: (ids: string[], isFavorite: boolean) => Promise<boolean>;
  bulkPin: (ids: string[], isPinned: boolean) => Promise<boolean>;
  bulkChangeCategory: (ids: string[], newCategory: string) => Promise<boolean>;
  bulkAddTag: (ids: string[], tag: string) => Promise<boolean>;
  bulkRemoveTag: (ids: string[], tag: string) => Promise<boolean>;

  // Category management
  createCategory: (name: string) => void;
  renameCategory: (oldName: string, newName: string) => Promise<boolean>;
  deleteCategory: (name: string, replacement: string) => Promise<boolean>;

  // Import / Export
  importBookmarksData: (
    incoming: Bookmark[],
    mode: 'skip' | 'add'
  ) => Promise<{ imported: number; skipped: number; total: number }>;
  exportBookmarksData: () => void;

  // Toasts
  toasts: ToastMessage[];
  addToast: (message: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  removeToast: (id: string) => void;
}

const BookmarkContext = createContext<BookmarkContextType | undefined>(undefined);

const LOCAL_STORAGE_THEME = 'bookmarks_ui_theme';
const LOCAL_STORAGE_VIEW = 'bookmarks_ui_view_mode';
const LOCAL_STORAGE_SORT = 'bookmarks_ui_sort_option';
const LOCAL_STORAGE_CUSTOM_CATS = 'bookmarks_custom_categories';

export const BookmarkProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Auth state
  const [isGuest, setIsGuestState] = useState<boolean>(() => isGuestSessionActive());
  const [user, setUser] = useState<GoogleUser | null>(() => {
    if (isGuestSessionActive()) {
      return {
        id: 'guest-local-user',
        name: 'Guest User',
        email: 'Local Device Storage',
        picture: `https://ui-avatars.com/api/?name=Guest+User&background=64748b&color=fff`,
        isGuest: true,
      };
    }
    return getCurrentUser();
  });
  const [token, setToken] = useState<string | null>(() => {
    if (isGuestSessionActive()) return null;
    return getAccessToken();
  });
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Sync state
  const [syncState, setSyncState] = useState<DriveSyncState>(() => ({
    status: 'idle',
    lastSyncedAt: null,
    fileId: localStorage.getItem('bookmarks_drive_file_id') || null,
    folderId: localStorage.getItem('bookmarks_drive_folder_id') || null,
    folderName: localStorage.getItem('bookmarks_drive_folder_name') || null,
    etag: null,
    remoteModifiedTime: null,
    errorMessage: null,
    conflictData: null,
  }));

  // Dataset
  const [dataset, setDataset] = useState<BookmarkDataset>(() => {
    if (isGuestSessionActive()) {
      return loadGuestBookmarks();
    }
    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      bookmarks: [],
    };
  });

  // UI state preferences
  const [activeNavView, setActiveNavView] = useState<ActiveNavView>('all');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [customCategories, setCustomCategories] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_CUSTOM_CATS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [sortOption, setSortOptionState] = useState<SortOption>(() => {
    try {
      return (localStorage.getItem(LOCAL_STORAGE_SORT) as SortOption) || 'recent_added';
    } catch {
      return 'recent_added';
    }
  });

  const [viewMode, setViewModeState] = useState<ViewMode>(() => {
    try {
      return (localStorage.getItem(LOCAL_STORAGE_VIEW) as ViewMode) || 'grid';
    } catch {
      return 'grid';
    }
  });

  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    try {
      const saved = (localStorage.getItem(LOCAL_STORAGE_THEME) || localStorage.getItem('bookmarks_theme')) as ThemeMode;
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        return saved;
      }
      return 'system';
    } catch {
      return 'system';
    }
  });

  // Track system preference for smooth auto-adaptation when mode is 'system'
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => {
      setSystemPrefersDark(e.matches);
    };
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  // Compute resolved dark mode state
  const isDark = themeMode === 'dark' || (themeMode === 'system' && systemPrefersDark);

  // Apply dark class to document root immediately
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Set explicit theme and persist to localStorage
  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    try {
      localStorage.setItem('bookmarks_theme', mode);
      localStorage.setItem(LOCAL_STORAGE_THEME, mode);
    } catch {}
  }, []);

  // Quick toggle between Light and Dark mode for the header button
  const toggleTheme = useCallback(() => {
    const nextMode: ThemeMode = isDark ? 'light' : 'dark';
    setThemeMode(nextMode);
  }, [isDark, setThemeMode]);

  // Toast system
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((message: string, type: 'success' | 'info' | 'warning' | 'error' = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist view and sort preferences
  const setViewMode = useCallback((mode: ViewMode) => {
    setViewModeState(mode);
    try {
      localStorage.setItem(LOCAL_STORAGE_VIEW, mode);
    } catch {}
  }, []);

  const setSortOption = useCallback((sort: SortOption) => {
    setSortOptionState(sort);
    try {
      localStorage.setItem(LOCAL_STORAGE_SORT, sort);
    } catch {}
  }, []);

  // Sync to Drive internal helper (or save to localStorage if Guest)
  const syncDatasetToDrive = useCallback(
    async (newDataset: BookmarkDataset): Promise<boolean> => {
      // If user is Guest, store in local device storage only (Requirement 4)
      if (isGuest) {
        saveGuestBookmarks(newDataset);
        return true;
      }

      if (!token || !syncState.fileId) {
        return false;
      }

      setSyncState((prev) => ({ ...prev, status: 'syncing', errorMessage: null }));

      try {
        const result = await updateBookmarksFile(
          syncState.fileId,
          newDataset,
          token,
          syncState.remoteModifiedTime
        );

        setSyncState((prev) => ({
          ...prev,
          status: 'synced',
          etag: result.etag,
          remoteModifiedTime: result.modifiedTime,
          lastSyncedAt: new Date().toISOString(),
          conflictData: null,
          errorMessage: null,
        }));
        return true;
      } catch (err: any) {
        if (err.code === 'CONFLICT') {
          setSyncState((prev) => ({
            ...prev,
            status: 'conflict',
            conflictData: err.remoteDataset,
            remoteModifiedTime: err.remoteModifiedTime,
            errorMessage: 'A newer version of your bookmarks exists on Google Drive.',
          }));
          addToast('Google Drive sync conflict detected.', 'warning');
        } else {
          setSyncState((prev) => ({
            ...prev,
            status: 'error',
            errorMessage: err.message || 'Unable to sync with Google Drive. Please check your connection and try again.',
          }));
          addToast('Unable to sync with Google Drive. Please check your connection.', 'error');
        }
        return false;
      }
    },
    [isGuest, token, syncState.fileId, syncState.remoteModifiedTime, addToast]
  );

  // Load from Google Drive on login
  const loadDataFromDrive = useCallback(
    async (authToken: string) => {
      setSyncState((prev) => ({ ...prev, status: 'syncing', errorMessage: null }));
      try {
        const driveData = await initializeDriveBookmarks(authToken);

        // Store and reuse folder ID, folder name, and file ID (Requirement 10)
        localStorage.setItem('bookmarks_drive_folder_id', driveData.folderId);
        localStorage.setItem('bookmarks_drive_folder_name', driveData.folderName);
        localStorage.setItem('bookmarks_drive_file_id', driveData.fileId);

        let finalDataset = driveData.dataset;
        let needsDriveUpdate = false;

        // Requirement 13: If local data has 1 bookmark and Google Drive has 0 bookmarks,
        // do NOT automatically overwrite the local data with the empty Drive version.
        // Use "Merge Datasets" behavior to preserve local bookmarks and remote bookmarks.
        setDataset((prevLocal) => {
          if (prevLocal.bookmarks.length > 0 && driveData.dataset.bookmarks.length === 0) {
            // Local has bookmarks, Drive is empty -> Preserve local and upload to Drive
            finalDataset = {
              ...prevLocal,
              updatedAt: new Date().toISOString(),
            };
            needsDriveUpdate = true;
            return finalDataset;
          } else if (prevLocal.bookmarks.length > 0 && driveData.dataset.bookmarks.length > 0) {
            // Both have bookmarks -> Merge
            finalDataset = mergeDatasets(prevLocal, driveData.dataset);
            if (finalDataset.bookmarks.length !== driveData.dataset.bookmarks.length) {
              needsDriveUpdate = true;
            }
            return finalDataset;
          }
          finalDataset = driveData.dataset;
          return driveData.dataset;
        });

        let activeEtag = driveData.etag;
        let activeModifiedTime = driveData.modifiedTime;

        if (needsDriveUpdate) {
          try {
            const upRes = await updateBookmarksFile(driveData.fileId, finalDataset, authToken, null);
            activeEtag = upRes.etag;
            activeModifiedTime = upRes.modifiedTime;
          } catch (syncErr) {
            console.warn('Failed to upload merged local data to Google Drive:', syncErr);
          }
        }

        setSyncState({
          status: 'synced',
          lastSyncedAt: new Date().toISOString(),
          fileId: driveData.fileId,
          folderId: driveData.folderId,
          folderName: driveData.folderName,
          etag: activeEtag,
          remoteModifiedTime: activeModifiedTime,
          errorMessage: null,
          conflictData: null,
        });

        if (driveData.isNew) {
          addToast(`Created "${driveData.folderName}" folder & bookmark.json in your Google Drive!`, 'info');
        } else {
          addToast(`Loaded ${finalDataset.bookmarks.length} bookmarks from Google Drive`, 'success');
        }
      } catch (err: any) {
        console.error('Failed to initialize Drive data:', err);
        setSyncState((prev) => ({
          ...prev,
          status: 'error',
          errorMessage: err.message || 'Failed to initialize Google Drive storage.',
        }));
        addToast(err.message || 'Failed to load bookmarks from Google Drive', 'error');
      }
    },
    [addToast]
  );

  // Guest Drive Prompt Modal state
  const [isGuestDrivePromptOpen, setIsGuestDrivePromptOpen] = useState(false);
  const openGuestDrivePrompt = useCallback(() => setIsGuestDrivePromptOpen(true), []);
  const closeGuestDrivePrompt = useCallback(() => setIsGuestDrivePromptOpen(false), []);

  // Guest Transfer to Drive state
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [pendingGuestDataset, setPendingGuestDataset] = useState<BookmarkDataset | null>(null);

  // Legal Modal & Consent state
  const [legalModalState, setLegalModalState] = useState<{ isOpen: boolean; docId: LegalDocId }>({
    isOpen: false,
    docId: 'terms',
  });
  const openLegalModal = useCallback((docId: LegalDocId) => {
    setLegalModalState({ isOpen: true, docId });
  }, []);
  const closeLegalModal = useCallback(() => {
    setLegalModalState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const [hasAcceptedConsent, setHasAcceptedConsent] = useState<boolean>(() => {
    const stored = getStoredLegalConsent();
    return Boolean(stored && stored.accepted && stored.version === LEGAL_CONSENT_VERSION);
  });
  const acceptConsent = useCallback(() => {
    saveStoredLegalConsent(true);
    setHasAcceptedConsent(true);
  }, []);

  // Initial load if token exists in session
  useEffect(() => {
    if (token && user) {
      loadDataFromDrive(token);
    }
  }, [token, user, loadDataFromDrive]);

  // Auth actions
  const loginWithGoogle = async (customClientId?: string): Promise<boolean> => {
    setIsAuthenticating(true);
    setLoginError(null);
    try {
      // Check if user currently has guest bookmarks to offer transfer
      const hasGuest = hasGuestBookmarks();
      const guestDataBeforeLogin = hasGuest ? loadGuestBookmarks() : null;

      // Clear any guest state
      setIsGuestState(false);
      setGuestSessionActive(false);

      const clientId = (customClientId && customClientId.trim()) ? customClientId.trim() : getGoogleClientId();
      console.log('[Google Auth] Starting login flow with Client ID:', clientId);
      const authResult = await requestGoogleSignIn(clientId);
      setUser(authResult.user);
      setToken(authResult.token);
      await loadDataFromDrive(authResult.token);

      // If user had guest bookmarks, prompt transfer dialog (Requirement 6)
      if (guestDataBeforeLogin && guestDataBeforeLogin.bookmarks.length > 0) {
        setPendingGuestDataset(guestDataBeforeLogin);
        setIsTransferModalOpen(true);
      }
      return true;
    } catch (err: any) {
      console.error('[Google Auth] Sign-in failed with error:', err);
      const msg = err?.message || 'Google sign-in failed.';
      setLoginError(msg);
      addToast(msg, 'error');
      return false;
    } finally {
      setIsAuthenticating(false);
    }
  };

  const loginWithDirectToken = async (accessTokenStr: string): Promise<boolean> => {
    setIsAuthenticating(true);
    setLoginError(null);
    try {
      // Clear any guest state
      setIsGuestState(false);
      setGuestSessionActive(false);

      const authResult = await authenticateWithAccessToken(accessTokenStr);
      setUser(authResult.user);
      setToken(authResult.token);
      await loadDataFromDrive(authResult.token);
      return true;
    } catch (err: any) {
      setLoginError(err.message || 'Authentication with token failed.');
      addToast(err.message || 'Authentication with token failed.', 'error');
      return false;
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Guest login action (Requirement 3 & 4)
  const loginAsGuest = useCallback(() => {
    setIsAuthenticating(false);
    setLoginError(null);
    setIsGuestState(true);
    setGuestSessionActive(true);

    const guestUser: GoogleUser = {
      id: 'guest-local-user',
      name: 'Guest User',
      email: 'Local Device Storage',
      picture: `https://ui-avatars.com/api/?name=Guest+User&background=64748b&color=fff`,
      isGuest: true,
    };
    setUser(guestUser);
    setToken(null);

    // Load guest bookmarks from localStorage
    const guestData = loadGuestBookmarks();
    setDataset(guestData);

    // Set sync state to offline / local-only
    setSyncState({
      status: 'synced',
      lastSyncedAt: new Date().toISOString(),
      fileId: null,
      folderId: null,
      folderName: 'Local Storage',
      etag: null,
      remoteModifiedTime: null,
      errorMessage: null,
      conflictData: null,
    });

    addToast('Welcome! Signed in as Guest. Your bookmarks are saved on this device.', 'info');
  }, [addToast]);

  // Transfer actions (Requirement 6)
  const transferModalInfo = useMemo(() => ({
    guestCount: pendingGuestDataset?.bookmarks.length || 0,
    driveCount: dataset.bookmarks.length,
  }), [pendingGuestDataset, dataset.bookmarks.length]);

  const executeTransferGuestBookmarks = useCallback(async () => {
    if (!pendingGuestDataset || !token || !syncState.fileId) {
      setIsTransferModalOpen(false);
      return;
    }
    try {
      const { mergedDataset, addedCount, mergedCount } = mergeGuestBookmarksIntoDrive(
        pendingGuestDataset,
        dataset
      );

      // Save merged dataset to Google Drive
      const result = await updateBookmarksFile(
        syncState.fileId,
        mergedDataset,
        token,
        syncState.remoteModifiedTime
      );

      // Update state once confirmed by Drive
      setDataset(mergedDataset);
      setSyncState((prev) => ({
        ...prev,
        status: 'synced',
        etag: result.etag,
        remoteModifiedTime: result.modifiedTime,
        lastSyncedAt: new Date().toISOString(),
      }));

      // Transfer confirmed successful: safely clear local guest data
      clearGuestBookmarks();
      setPendingGuestDataset(null);
      setIsTransferModalOpen(false);

      addToast(
        `Successfully transferred ${addedCount} bookmarks to Google Drive (${mergedCount} merged)`,
        'success'
      );
    } catch (err: any) {
      console.error('Failed to transfer bookmarks to Google Drive:', err);
      addToast(
        `Google Drive transfer failed: ${err.message || 'Error'}. Guest bookmarks preserved on device.`,
        'error'
      );
    }
  }, [pendingGuestDataset, token, syncState, dataset, addToast]);

  const startFreshDriveBookmarks = useCallback(() => {
    setPendingGuestDataset(null);
    setIsTransferModalOpen(false);
    addToast('Loaded Google Drive bookmarks. Guest data preserved on this device.', 'info');
  }, [addToast]);

  const cancelGuestTransfer = useCallback(() => {
    setPendingGuestDataset(null);
    setIsTransferModalOpen(false);
    // Retain guest session
    logoutGoogle();
    loginAsGuest();
    addToast('Cancelled sign-in. Retained Guest Mode session.', 'info');
  }, [loginAsGuest, addToast]);

  // Clear guest data action (Requirement 7)
  const clearGuestData = useCallback(() => {
    clearGuestBookmarks();
    if (isGuest) {
      setDataset({
        version: 1,
        updatedAt: new Date().toISOString(),
        bookmarks: [],
      });
    }
    addToast('Permanently deleted all guest bookmarks stored on this device.', 'info');
  }, [isGuest, addToast]);

  const logout = () => {
    if (isGuest) {
      setIsGuestState(false);
      setGuestSessionActive(false);
      setUser(null);
      setToken(null);
      setDataset({ version: 1, updatedAt: new Date().toISOString(), bookmarks: [] });
      setSelectedIds([]);
      addToast('Exited Guest mode', 'info');
      return;
    }

    logoutGoogle();
    setUser(null);
    setToken(null);
    setDataset({ version: 1, updatedAt: new Date().toISOString(), bookmarks: [] });
    setSelectedIds([]);
    localStorage.removeItem('bookmarks_drive_folder_id');
    localStorage.removeItem('bookmarks_drive_file_id');
    localStorage.removeItem('bookmarks_drive_folder_name');
    setSyncState({
      status: 'idle',
      lastSyncedAt: null,
      fileId: null,
      folderId: null,
      folderName: null,
      etag: null,
      remoteModifiedTime: null,
      errorMessage: null,
      conflictData: null,
    });
    addToast('Signed out of Google account', 'info');
  };

  // Manual sync
  const manualSync = async () => {
    if (!token || !syncState.fileId) return;
    setSyncState((prev) => ({ ...prev, status: 'syncing', errorMessage: null }));
    try {
      // Refresh folder metadata from Google Drive to reflect any changes on Drive
      let currentFolderName = syncState.folderName;
      if (syncState.folderId) {
        const folderMeta = await getDriveFolderMetadata(syncState.folderId, token);
        if (folderMeta) {
          currentFolderName = folderMeta.name;
          localStorage.setItem('bookmarks_drive_folder_name', folderMeta.name);
        }
      }

      const { dataset: remoteDataset, etag, modifiedTime } = await readBookmarksFile(
        syncState.fileId,
        token
      );

      let finalDataset = remoteDataset;
      let needsUpload = false;

      // Safe conflict / merge:
      if (dataset.bookmarks.length > 0 && remoteDataset.bookmarks.length === 0) {
        // Local has bookmarks, Drive is empty -> Preserve local and upload
        finalDataset = {
          ...dataset,
          updatedAt: new Date().toISOString(),
        };
        needsUpload = true;
      } else if (dataset.bookmarks.length > 0 && remoteDataset.bookmarks.length > 0) {
        finalDataset = mergeDatasets(dataset, remoteDataset);
        if (finalDataset.bookmarks.length !== remoteDataset.bookmarks.length) {
          needsUpload = true;
        }
      }

      setDataset(finalDataset);

      if (needsUpload) {
        const upRes = await updateBookmarksFile(syncState.fileId, finalDataset, token, null);
        setSyncState((prev) => ({
          ...prev,
          status: 'synced',
          lastSyncedAt: new Date().toISOString(),
          folderName: currentFolderName,
          etag: upRes.etag,
          remoteModifiedTime: upRes.modifiedTime,
          conflictData: null,
        }));
      } else {
        setSyncState((prev) => ({
          ...prev,
          status: 'synced',
          lastSyncedAt: new Date().toISOString(),
          folderName: currentFolderName,
          etag,
          remoteModifiedTime: modifiedTime,
          conflictData: null,
        }));
      }

      addToast('Bookmarks synced successfully from Google Drive', 'success');
    } catch (err: any) {
      setSyncState((prev) => ({
        ...prev,
        status: 'error',
        errorMessage: err.message || 'Unable to sync with Google Drive',
      }));
      addToast('Failed to sync with Google Drive', 'error');
    }
  };

  // Renames existing folder by its FOLDER ID via drive.files.update (PATCH)
  const renameStorageFolder = async (newName: string): Promise<boolean> => {
    if (!token || !syncState.folderId) {
      addToast('Not connected to Google Drive', 'error');
      return false;
    }

    const trimmed = newName.trim();
    if (!trimmed) {
      addToast('Folder name cannot be empty', 'error');
      return false;
    }

    try {
      setSyncState((prev) => ({ ...prev, status: 'syncing' }));
      // 1. Rename existing folder by its FOLDER ID via Google Drive API (files.update)
      const renamed = await renameDriveFolder(syncState.folderId, trimmed, token);

      // 2. Refresh/reload actual Google Drive folder metadata to verify
      const refreshedMeta = await getDriveFolderMetadata(renamed.id, token);
      const actualName = refreshedMeta ? refreshedMeta.name : renamed.name;

      // 3. Update syncState and localStorage
      localStorage.setItem('bookmarks_drive_folder_name', actualName);
      setSyncState((prev) => ({
        ...prev,
        status: 'synced',
        folderName: actualName,
      }));

      addToast(`Renamed Google Drive folder to "${actualName}"`, 'success');
      return true;
    } catch (err: any) {
      console.error('Failed to rename Google Drive folder:', err);
      setSyncState((prev) => ({
        ...prev,
        status: 'error',
        errorMessage: err.message || 'Failed to rename Google Drive folder',
      }));
      addToast(err.message || 'Failed to rename Google Drive folder', 'error');
      return false;
    }
  };

  // Conflict resolution
  const resolveConflict = async (strategy: 'local' | 'remote' | 'merge') => {
    if (!syncState.conflictData || !token || !syncState.fileId) return;

    let targetDataset: BookmarkDataset;

    if (strategy === 'remote') {
      targetDataset = syncState.conflictData;
    } else if (strategy === 'local') {
      targetDataset = {
        ...dataset,
        updatedAt: new Date().toISOString(),
      };
    } else {
      // Merge: unite bookmarks by ID using mergeDatasets
      targetDataset = mergeDatasets(dataset, syncState.conflictData);
    }

    setDataset(targetDataset);
    // Overwrite remote with force
    try {
      const result = await updateBookmarksFile(syncState.fileId, targetDataset, token, null);
      setSyncState((prev) => ({
        ...prev,
        status: 'synced',
        conflictData: null,
        remoteModifiedTime: result.modifiedTime,
        etag: result.etag,
        lastSyncedAt: new Date().toISOString(),
        errorMessage: null,
      }));
      addToast('Conflict resolved and synced to Google Drive', 'success');
    } catch (err: any) {
      addToast('Failed to save resolved bookmarks to Drive', 'error');
    }
  };

  // Selection methods
  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const clearSelection = () => {
    setSelectedIds([]);
  };

  // Categories & Tags computed
  const categories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    customCategories.forEach((c) => set.add(c));
    dataset.bookmarks.forEach((b) => {
      if (b.category && b.category.trim()) set.add(b.category.trim());
    });
    return Array.from(set);
  }, [dataset.bookmarks, customCategories]);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    dataset.bookmarks.forEach((b) => {
      b.tags.forEach((tag) => {
        const normalized = tag.toLowerCase().trim();
        if (normalized) {
          counts.set(normalized, (counts.get(normalized) || 0) + 1);
        }
      });
    });
    return Array.from(counts.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
  }, [dataset.bookmarks]);

  // CRUD Operations
  const addBookmark = async (
    data: Omit<Bookmark, 'id' | 'createdAt' | 'updatedAt' | 'lastOpenedAt' | 'favicon'> & {
      favicon?: string;
    }
  ): Promise<{ success: boolean; isDuplicate?: boolean; existingBookmark?: Bookmark }> => {
    const normalizedNewUrl = normalizeUrl(data.url);

    // Duplicate URL detection
    const existing = dataset.bookmarks.find((b) => normalizeUrl(b.url) === normalizedNewUrl);

    const now = new Date().toISOString();
    const newBookmark: Bookmark = {
      id: `bm_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      title: data.title.trim() || 'Untitled Website',
      url: normalizedNewUrl,
      description: data.description.trim(),
      category: data.category.trim() || 'Other',
      tags: data.tags.map((t) => t.trim().toLowerCase()).filter(Boolean),
      favicon: data.favicon || getFaviconUrl(normalizedNewUrl),
      favorite: Boolean(data.favorite),
      pinned: Boolean(data.pinned),
      notes: data.notes.trim(),
      createdAt: now,
      updatedAt: now,
      lastOpenedAt: null,
    };

    const updatedDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: [newBookmark, ...dataset.bookmarks],
    };

    setDataset(updatedDataset);
    syncDatasetToDrive(updatedDataset);
    addToast(`Saved "${newBookmark.title}"`, 'success');

    return {
      success: true,
      isDuplicate: Boolean(existing),
      existingBookmark: existing,
    };
  };

  const updateBookmark = async (updated: Bookmark): Promise<boolean> => {
    const now = new Date().toISOString();
    const cleanUpdated: Bookmark = {
      ...updated,
      url: normalizeUrl(updated.url),
      favicon: updated.favicon || getFaviconUrl(normalizeUrl(updated.url)),
      updatedAt: now,
    };

    const updatedList = dataset.bookmarks.map((b) => (b.id === cleanUpdated.id ? cleanUpdated : b));
    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedList,
    };

    setDataset(newDataset);
    syncDatasetToDrive(newDataset);
    addToast('Bookmark updated', 'success');
    return true;
  };

  const deleteBookmark = async (id: string): Promise<boolean> => {
    const now = new Date().toISOString();
    const updatedList = dataset.bookmarks.filter((b) => b.id !== id);
    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedList,
    };

    setDataset(newDataset);
    setSelectedIds((prev) => prev.filter((item) => item !== id));
    syncDatasetToDrive(newDataset);
    addToast('Bookmark deleted', 'info');
    return true;
  };

  const toggleFavorite = async (id: string): Promise<boolean> => {
    const target = dataset.bookmarks.find((b) => b.id === id);
    if (!target) return false;

    const newFav = !target.favorite;
    const now = new Date().toISOString();
    const updatedList = dataset.bookmarks.map((b) =>
      b.id === id ? { ...b, favorite: newFav, updatedAt: now } : b
    );

    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedList,
    };

    setDataset(newDataset);
    syncDatasetToDrive(newDataset);
    addToast(newFav ? 'Added to favorites' : 'Removed from favorites', 'info');
    return true;
  };

  const togglePin = async (id: string): Promise<boolean> => {
    const target = dataset.bookmarks.find((b) => b.id === id);
    if (!target) return false;

    const newPin = !target.pinned;
    const now = new Date().toISOString();
    const updatedList = dataset.bookmarks.map((b) =>
      b.id === id ? { ...b, pinned: newPin, updatedAt: now } : b
    );

    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedList,
    };

    setDataset(newDataset);
    syncDatasetToDrive(newDataset);
    addToast(newPin ? 'Bookmark pinned' : 'Bookmark unpinned', 'info');
    return true;
  };

  const openBookmark = (bookmark: Bookmark) => {
    const now = new Date().toISOString();
    const updatedList = dataset.bookmarks.map((b) =>
      b.id === bookmark.id ? { ...b, lastOpenedAt: now } : b
    );

    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedList,
    };

    setDataset(newDataset);
    syncDatasetToDrive(newDataset);

    // Open link in new browser tab
    window.open(bookmark.url, '_blank', 'noopener,noreferrer');
  };

  // Bulk actions
  const bulkDelete = async (ids: string[]): Promise<boolean> => {
    if (ids.length === 0) return false;
    const now = new Date().toISOString();
    const set = new Set(ids);
    const updatedList = dataset.bookmarks.filter((b) => !set.has(b.id));

    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedList,
    };

    setDataset(newDataset);
    setSelectedIds([]);
    syncDatasetToDrive(newDataset);
    addToast(`Deleted ${ids.length} bookmark${ids.length > 1 ? 's' : ''}`, 'info');
    return true;
  };

  const bulkFavorite = async (ids: string[], isFavorite: boolean): Promise<boolean> => {
    const now = new Date().toISOString();
    const set = new Set(ids);
    const updatedList = dataset.bookmarks.map((b) =>
      set.has(b.id) ? { ...b, favorite: isFavorite, updatedAt: now } : b
    );

    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedList,
    };

    setDataset(newDataset);
    syncDatasetToDrive(newDataset);
    addToast(
      isFavorite ? `Added ${ids.length} to favorites` : `Removed ${ids.length} from favorites`,
      'info'
    );
    return true;
  };

  const bulkPin = async (ids: string[], isPinned: boolean): Promise<boolean> => {
    const now = new Date().toISOString();
    const set = new Set(ids);
    const updatedList = dataset.bookmarks.map((b) =>
      set.has(b.id) ? { ...b, pinned: isPinned, updatedAt: now } : b
    );

    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedList,
    };

    setDataset(newDataset);
    syncDatasetToDrive(newDataset);
    addToast(
      isPinned ? `Pinned ${ids.length} bookmarks` : `Unpinned ${ids.length} bookmarks`,
      'info'
    );
    return true;
  };

  const bulkChangeCategory = async (ids: string[], newCategory: string): Promise<boolean> => {
    const now = new Date().toISOString();
    const set = new Set(ids);
    const updatedList = dataset.bookmarks.map((b) =>
      set.has(b.id) ? { ...b, category: newCategory, updatedAt: now } : b
    );

    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedList,
    };

    setDataset(newDataset);
    syncDatasetToDrive(newDataset);
    addToast(`Moved ${ids.length} bookmarks to "${newCategory}"`, 'info');
    return true;
  };

  const bulkAddTag = async (ids: string[], tag: string): Promise<boolean> => {
    const cleanTag = tag.trim().toLowerCase();
    if (!cleanTag) return false;
    const now = new Date().toISOString();
    const set = new Set(ids);

    const updatedList = dataset.bookmarks.map((b) => {
      if (!set.has(b.id)) return b;
      if (b.tags.includes(cleanTag)) return b;
      return { ...b, tags: [...b.tags, cleanTag], updatedAt: now };
    });

    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedList,
    };

    setDataset(newDataset);
    syncDatasetToDrive(newDataset);
    addToast(`Added #${cleanTag} to ${ids.length} bookmarks`, 'info');
    return true;
  };

  const bulkRemoveTag = async (ids: string[], tag: string): Promise<boolean> => {
    const cleanTag = tag.trim().toLowerCase();
    const now = new Date().toISOString();
    const set = new Set(ids);

    const updatedList = dataset.bookmarks.map((b) => {
      if (!set.has(b.id)) return b;
      return { ...b, tags: b.tags.filter((t) => t !== cleanTag), updatedAt: now };
    });

    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedList,
    };

    setDataset(newDataset);
    syncDatasetToDrive(newDataset);
    addToast(`Removed #${cleanTag} from selected bookmarks`, 'info');
    return true;
  };

  // Category management
  const createCategory = (name: string) => {
    const clean = name.trim();
    if (!clean || categories.includes(clean)) return;
    const updated = [...customCategories, clean];
    setCustomCategories(updated);
    try {
      localStorage.setItem(LOCAL_STORAGE_CUSTOM_CATS, JSON.stringify(updated));
    } catch {}
    addToast(`Category "${clean}" created`, 'success');
  };

  const renameCategory = async (oldName: string, newName: string): Promise<boolean> => {
    const cleanNew = newName.trim();
    if (!cleanNew || oldName === cleanNew) return false;

    const now = new Date().toISOString();
    const updatedBookmarks = dataset.bookmarks.map((b) =>
      b.category.toLowerCase() === oldName.toLowerCase() ? { ...b, category: cleanNew, updatedAt: now } : b
    );

    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedBookmarks,
    };

    // Update custom categories
    const nextCustom = customCategories
      .map((c) => (c.toLowerCase() === oldName.toLowerCase() ? cleanNew : c))
      .filter((c, idx, arr) => arr.indexOf(c) === idx);
    setCustomCategories(nextCustom);
    try {
      localStorage.setItem(LOCAL_STORAGE_CUSTOM_CATS, JSON.stringify(nextCustom));
    } catch {}

    setDataset(newDataset);
    if (selectedCategory && selectedCategory.toLowerCase() === oldName.toLowerCase()) {
      setSelectedCategory(cleanNew);
    }

    syncDatasetToDrive(newDataset);
    addToast(`Renamed category to "${cleanNew}"`, 'success');
    return true;
  };

  const deleteCategory = async (name: string, replacement: string): Promise<boolean> => {
    const now = new Date().toISOString();
    const cleanReplacement = replacement.trim() || 'Other';

    const updatedBookmarks = dataset.bookmarks.map((b) =>
      b.category.toLowerCase() === name.toLowerCase()
        ? { ...b, category: cleanReplacement, updatedAt: now }
        : b
    );

    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedBookmarks,
    };

    const nextCustom = customCategories.filter((c) => c.toLowerCase() !== name.toLowerCase());
    setCustomCategories(nextCustom);
    try {
      localStorage.setItem(LOCAL_STORAGE_CUSTOM_CATS, JSON.stringify(nextCustom));
    } catch {}

    setDataset(newDataset);
    if (selectedCategory && selectedCategory.toLowerCase() === name.toLowerCase()) {
      setSelectedCategory(null);
    }

    syncDatasetToDrive(newDataset);
    addToast(`Deleted category "${name}". Bookmarks moved to "${cleanReplacement}".`, 'info');
    return true;
  };

  // Import / Export
  const importBookmarksData = async (
    incoming: Bookmark[],
    mode: 'skip' | 'add'
  ): Promise<{ imported: number; skipped: number; total: number }> => {
    const existingUrlSet = new Set(dataset.bookmarks.map((b) => normalizeUrl(b.url)));
    const toAdd: Bookmark[] = [];
    let skipped = 0;

    const now = new Date().toISOString();

    for (const b of incoming) {
      const norm = normalizeUrl(b.url);
      if (mode === 'skip' && existingUrlSet.has(norm)) {
        skipped++;
      } else {
        toAdd.push({
          ...b,
          id: b.id || `bm_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
          url: norm,
          favicon: b.favicon || getFaviconUrl(norm),
          createdAt: b.createdAt || now,
          updatedAt: now,
          lastOpenedAt: b.lastOpenedAt || null,
        });
        existingUrlSet.add(norm);
      }
    }

    const updatedBookmarks = [...toAdd, ...dataset.bookmarks];
    const newDataset: BookmarkDataset = {
      version: 1,
      updatedAt: now,
      bookmarks: updatedBookmarks,
    };

    setDataset(newDataset);
    await syncDatasetToDrive(newDataset);
    addToast(`Imported ${toAdd.length} bookmark${toAdd.length > 1 ? 's' : ''}`, 'success');

    return {
      imported: toAdd.length,
      skipped,
      total: incoming.length,
    };
  };

  const exportBookmarksData = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(dataset, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', 'bookmark.json');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    addToast('Exported bookmark.json', 'success');
  };

  // Filter & Search Logic
  const filteredBookmarks = useMemo(() => {
    let result = [...dataset.bookmarks];

    // Filter by view type
    if (activeNavView === 'favorites') {
      result = result.filter((b) => b.favorite);
    } else if (activeNavView === 'pinned') {
      result = result.filter((b) => b.pinned);
    } else if (activeNavView === 'recent') {
      // Recent view will be sorted by recency below
    }

    // Category filter
    if (selectedCategory) {
      result = result.filter(
        (b) => b.category.toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    // Tag filter
    if (selectedTag) {
      result = result.filter((b) =>
        b.tags.some((t) => t.toLowerCase() === selectedTag.toLowerCase())
      );
    }

    // Search filter across title, url, description, category, tags, notes
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.url.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q) ||
          b.notes.toLowerCase().includes(q) ||
          b.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    // Sorting
    result.sort((a, b) => {
      switch (sortOption) {
        case 'recent_added':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'oldest_added':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'recent_updated':
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        case 'alpha_asc':
          return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' });
        case 'alpha_desc':
          return b.title.localeCompare(a.title, undefined, { sensitivity: 'base' });
        case 'recent_opened':
          if (!a.lastOpenedAt && !b.lastOpenedAt) return 0;
          if (!a.lastOpenedAt) return 1;
          if (!b.lastOpenedAt) return -1;
          return new Date(b.lastOpenedAt).getTime() - new Date(a.lastOpenedAt).getTime();
        default:
          return 0;
      }
    });

    return result;
  }, [
    dataset.bookmarks,
    activeNavView,
    selectedCategory,
    selectedTag,
    searchQuery,
    sortOption,
  ]);

  const selectAllCurrent = () => {
    setSelectedIds(filteredBookmarks.map((b) => b.id));
  };

  const clearFilters = () => {
    setSelectedCategory(null);
    setSelectedTag(null);
    setSearchQuery('');
  };

  return (
    <BookmarkContext.Provider
      value={{
        user,
        token,
        isGuest,
        isAuthenticating,
        loginError,
        loginWithGoogle,
        loginWithDirectToken,
        loginAsGuest,
        logout,
        clearGuestData,
        isGuestDrivePromptOpen,
        openGuestDrivePrompt,
        closeGuestDrivePrompt,
        isTransferModalOpen,
        transferModalInfo,
        executeTransferGuestBookmarks,
        startFreshDriveBookmarks,
        cancelGuestTransfer,
        legalModalState,
        openLegalModal,
        closeLegalModal,
        hasAcceptedConsent,
        acceptConsent,
        syncState,
        manualSync,
        renameStorageFolder,
        resolveConflict,
        dataset,
        bookmarks: dataset.bookmarks,
        filteredBookmarks,
        categories,
        allTags,
        activeNavView,
        setActiveNavView,
        selectedCategory,
        setSelectedCategory,
        selectedTag,
        setSelectedTag,
        searchQuery,
        setSearchQuery,
        sortOption,
        setSortOption,
        viewMode,
        setViewMode,
        themeMode,
        setThemeMode,
        isDark,
        toggleTheme,
        clearFilters,
        selectedIds,
        toggleSelectId,
        selectAllCurrent,
        clearSelection,
        addBookmark,
        updateBookmark,
        deleteBookmark,
        toggleFavorite,
        togglePin,
        openBookmark,
        bulkDelete,
        bulkFavorite,
        bulkPin,
        bulkChangeCategory,
        bulkAddTag,
        bulkRemoveTag,
        createCategory,
        renameCategory,
        deleteCategory,
        importBookmarksData,
        exportBookmarksData,
        toasts,
        addToast,
        removeToast,
      }}
    >
      {children}
    </BookmarkContext.Provider>
  );
};

export const useBookmarks = (): BookmarkContextType => {
  const context = useContext(BookmarkContext);
  if (!context) {
    throw new Error('useBookmarks must be used within a BookmarkProvider');
  }
  return context;
};
