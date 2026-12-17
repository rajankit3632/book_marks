import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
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
  threeWayMergeDatasets,
  areDatasetsContentEqual,
  KnownRemoteVersion,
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
  bulkAddTags: (ids: string[], tags: string[]) => Promise<boolean>;
  bulkRemoveTag: (ids: string[], tag: string) => Promise<boolean>;

  // Category management
  createCategory: (name: string) => void;
  createCategoriesBulk: (names: string[]) => void;
  renameCategory: (oldName: string, newName: string) => Promise<boolean>;
  deleteCategory: (name: string, replacement: string) => Promise<boolean>;

  // Import / Export
  importBookmarksData: (
    incoming: Bookmark[],
    mode: 'skip' | 'add',
    newCategoriesToCreate?: string[]
  ) => Promise<{ imported: number; skipped: number; total: number; failed: number }>;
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

  // Drive file version tracking & write queue serialization
  const remoteVersionRef = useRef<KnownRemoteVersion>({
    modifiedTime: null,
    version: null,
    headRevisionId: null,
    etag: null,
  });
  const lastSyncedDatasetRef = useRef<BookmarkDataset | null>(null);
  const pendingDatasetRef = useRef<BookmarkDataset | null>(null);
  const isWritingRef = useRef<boolean>(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const tabIdRef = useRef<string>(
    `tab_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
  );
  const syncChannelRef = useRef<BroadcastChannel | null>(null);

  // Serialized writer: executes Drive writes one at a time, preventing race conditions
  const executeNextDriveWrite = useCallback(async () => {
    if (isWritingRef.current) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncState((prev) => ({
        ...prev,
        status: 'offline',
        errorMessage: 'Working offline. Changes are saved locally on this device.',
      }));
      return;
    }

    const currentFileId = syncState.fileId;
    const currentToken = token;
    if (!currentFileId || !currentToken) return;

    const datasetToSave = pendingDatasetRef.current;
    if (!datasetToSave) return;

    pendingDatasetRef.current = null;
    isWritingRef.current = true;
    setSyncState((prev) => ({ ...prev, status: 'syncing', errorMessage: null }));

    try {
      const result = await updateBookmarksFile(
        currentFileId,
        datasetToSave,
        currentToken,
        remoteVersionRef.current,
        false
      );

      const confirmedVersion: KnownRemoteVersion = {
        modifiedTime: result.modifiedTime,
        version: result.version,
        headRevisionId: result.headRevisionId,
        etag: result.etag,
      };

      remoteVersionRef.current = confirmedVersion;
      lastSyncedDatasetRef.current = datasetToSave;

      try {
        localStorage.setItem(
          'bookmarks_drive_confirmed_version',
          JSON.stringify(confirmedVersion)
        );
        localStorage.removeItem('bookmarks_local_working_copy');
      } catch {}

      setSyncState((prev) => ({
        ...prev,
        status: 'synced',
        etag: result.etag,
        remoteModifiedTime: result.modifiedTime,
        version: result.version,
        headRevisionId: result.headRevisionId,
        lastSyncedAt: new Date().toISOString(),
        conflictData: null,
        errorMessage: null,
      }));

      // Broadcast saved event to other open tabs
      if (syncChannelRef.current) {
        try {
          syncChannelRef.current.postMessage({
            type: 'DRIVE_FILE_SAVED',
            tabId: tabIdRef.current,
            fileId: currentFileId,
            version: confirmedVersion,
            dataset: datasetToSave,
          });
        } catch {}
      }
    } catch (err: any) {
      if (err.code === 'CONFLICT') {
        console.log('[Drive Sync] External remote change detected. Attempting safe 3-way merge...');
        const remoteDataset = err.remoteDataset as BookmarkDataset;
        const remoteMeta = err.remoteMetadata;

        const mergeResult = threeWayMergeDatasets(
          lastSyncedDatasetRef.current,
          datasetToSave,
          remoteDataset
        );

        if (!mergeResult.hasUnresolvableConflict) {
          // Automatic safe resolution: no contradictory edits
          console.log('[Drive Sync] Safe 3-way merge succeeded without conflict.');
          setDataset(mergeResult.merged);

          const newRemoteVersion: KnownRemoteVersion = {
            modifiedTime: remoteMeta?.modifiedTime || err.remoteModifiedTime,
            version: remoteMeta?.version,
            headRevisionId: remoteMeta?.headRevisionId,
            etag: remoteMeta?.etag,
          };
          remoteVersionRef.current = newRemoteVersion;

          try {
            const saveMergedRes = await updateBookmarksFile(
              currentFileId,
              mergeResult.merged,
              currentToken,
              newRemoteVersion,
              true // force save merged dataset
            );

            const confirmedVersion: KnownRemoteVersion = {
              modifiedTime: saveMergedRes.modifiedTime,
              version: saveMergedRes.version,
              headRevisionId: saveMergedRes.headRevisionId,
              etag: saveMergedRes.etag,
            };

            remoteVersionRef.current = confirmedVersion;
            lastSyncedDatasetRef.current = mergeResult.merged;

            setSyncState((prev) => ({
              ...prev,
              status: 'synced',
              etag: saveMergedRes.etag,
              remoteModifiedTime: saveMergedRes.modifiedTime,
              version: saveMergedRes.version,
              headRevisionId: saveMergedRes.headRevisionId,
              lastSyncedAt: new Date().toISOString(),
              conflictData: null,
              errorMessage: null,
            }));

            addToast('Safely merged and synced changes with Google Drive', 'info');

            if (syncChannelRef.current) {
              try {
                syncChannelRef.current.postMessage({
                  type: 'DRIVE_FILE_SAVED',
                  tabId: tabIdRef.current,
                  fileId: currentFileId,
                  version: confirmedVersion,
                  dataset: mergeResult.merged,
                });
              } catch {}
            }
          } catch (mergeSaveErr: any) {
            console.error('Failed to save merged dataset to Drive:', mergeSaveErr);
            setSyncState((prev) => ({
              ...prev,
              status: 'conflict',
              conflictData: remoteDataset,
              remoteModifiedTime: err.remoteModifiedTime,
              errorMessage: 'A newer version of your bookmarks exists on Google Drive.',
            }));
            addToast('Google Drive sync conflict detected.', 'warning');
          }
        } else {
          // Genuine unresolvable conflict: prompt user
          setSyncState((prev) => ({
            ...prev,
            status: 'conflict',
            conflictData: remoteDataset,
            remoteModifiedTime: err.remoteModifiedTime,
            errorMessage: 'A newer version of your bookmarks exists on Google Drive.',
          }));
          addToast('Google Drive sync conflict detected.', 'warning');
        }
      } else {
        const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
        setSyncState((prev) => ({
          ...prev,
          status: isOffline ? 'offline' : 'error',
          errorMessage: err.message || 'Unable to sync with Google Drive. Changes saved locally.',
        }));

        // Preserve datasetToSave in pending so it can retry automatically when online
        pendingDatasetRef.current = datasetToSave;
        addToast(
          isOffline
            ? 'Offline: changes saved locally on this device.'
            : 'Google Drive sync paused. Your changes are saved safely on this device.',
          'warning'
        );
      }
    } finally {
      isWritingRef.current = false;
      // If user queued newer changes during the save, execute them immediately
      if (pendingDatasetRef.current !== null) {
        executeNextDriveWrite();
      }
    }
  }, [syncState.fileId, token, addToast]);

  // Queues save with debouncing to coalesce rapid keystrokes/mutations into a single write
  const queueSaveToDrive = useCallback(
    async (newDataset: BookmarkDataset, immediate: boolean = false): Promise<boolean> => {
      if (isGuest) {
        saveGuestBookmarks(newDataset);
        return true;
      }

      try {
        localStorage.setItem('bookmarks_local_working_copy', JSON.stringify(newDataset));
      } catch {}

      pendingDatasetRef.current = newDataset;

      if (!token || !syncState.fileId) {
        return false;
      }

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }

      if (immediate) {
        await executeNextDriveWrite();
      } else {
        debounceTimerRef.current = setTimeout(() => {
          debounceTimerRef.current = null;
          executeNextDriveWrite();
        }, 350);
      }

      return true;
    },
    [isGuest, token, syncState.fileId, executeNextDriveWrite]
  );

  // Sync to Drive helper (delegates to queue with immediate execution)
  const syncDatasetToDrive = useCallback(
    async (newDataset: BookmarkDataset): Promise<boolean> => {
      return queueSaveToDrive(newDataset, true);
    },
    [queueSaveToDrive]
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
            finalDataset = {
              ...prevLocal,
              updatedAt: new Date().toISOString(),
            };
            needsDriveUpdate = true;
            return finalDataset;
          } else if (prevLocal.bookmarks.length > 0 && driveData.dataset.bookmarks.length > 0) {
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
        let activeVersion = driveData.version;
        let activeHeadRevisionId = driveData.headRevisionId;

        if (needsDriveUpdate) {
          try {
            const upRes = await updateBookmarksFile(
              driveData.fileId,
              finalDataset,
              authToken,
              null,
              true
            );
            activeEtag = upRes.etag;
            activeModifiedTime = upRes.modifiedTime;
            activeVersion = upRes.version;
            activeHeadRevisionId = upRes.headRevisionId;
          } catch (syncErr) {
            console.warn('Failed to upload merged local data to Google Drive:', syncErr);
          }
        }

        const confirmedVersion: KnownRemoteVersion = {
          modifiedTime: activeModifiedTime,
          version: activeVersion,
          headRevisionId: activeHeadRevisionId,
          etag: activeEtag,
        };

        remoteVersionRef.current = confirmedVersion;
        lastSyncedDatasetRef.current = finalDataset;

        setSyncState({
          status: 'synced',
          lastSyncedAt: new Date().toISOString(),
          fileId: driveData.fileId,
          folderId: driveData.folderId,
          folderName: driveData.folderName,
          etag: activeEtag,
          remoteModifiedTime: activeModifiedTime,
          version: activeVersion,
          headRevisionId: activeHeadRevisionId,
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
        const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
        setSyncState((prev) => ({
          ...prev,
          status: isOffline ? 'offline' : 'error',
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
        remoteVersionRef.current,
        true
      );

      const confirmedVersion: KnownRemoteVersion = {
        modifiedTime: result.modifiedTime,
        version: result.version,
        headRevisionId: result.headRevisionId,
        etag: result.etag,
      };

      remoteVersionRef.current = confirmedVersion;
      lastSyncedDatasetRef.current = mergedDataset;

      // Update state once confirmed by Drive
      setDataset(mergedDataset);
      setSyncState((prev) => ({
        ...prev,
        status: 'synced',
        etag: result.etag,
        remoteModifiedTime: result.modifiedTime,
        version: result.version,
        headRevisionId: result.headRevisionId,
        lastSyncedAt: new Date().toISOString(),
      }));

      // Transfer confirmed successful: safely clear local guest data
      clearGuestBookmarks();
      setPendingGuestDataset(null);
      setIsTransferModalOpen(false);

      if (syncChannelRef.current) {
        try {
          syncChannelRef.current.postMessage({
            type: 'DRIVE_FILE_SAVED',
            tabId: tabIdRef.current,
            fileId: syncState.fileId,
            version: confirmedVersion,
            dataset: mergedDataset,
          });
        } catch {}
      }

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
  }, [pendingGuestDataset, token, syncState.fileId, dataset, addToast]);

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
    remoteVersionRef.current = {
      modifiedTime: null,
      version: null,
      headRevisionId: null,
      etag: null,
    };
    lastSyncedDatasetRef.current = null;
    pendingDatasetRef.current = null;
    try {
      localStorage.removeItem('bookmarks_local_working_copy');
      localStorage.removeItem('bookmarks_drive_confirmed_version');
    } catch {}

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
      version: null,
      headRevisionId: null,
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

      const {
        dataset: remoteDataset,
        etag,
        modifiedTime,
        version,
        headRevisionId,
      } = await readBookmarksFile(syncState.fileId, token);

      const confirmedVersion: KnownRemoteVersion = {
        modifiedTime,
        version,
        headRevisionId,
        etag,
      };

      let finalDataset = remoteDataset;
      let needsUpload = false;

      const localWorking = pendingDatasetRef.current || dataset;
      if (localWorking.bookmarks.length > 0 && !areDatasetsContentEqual(localWorking, remoteDataset)) {
        const mergeResult = threeWayMergeDatasets(
          lastSyncedDatasetRef.current,
          localWorking,
          remoteDataset
        );
        finalDataset = mergeResult.merged;
        if (!areDatasetsContentEqual(finalDataset, remoteDataset)) {
          needsUpload = true;
        }
      }

      setDataset(finalDataset);
      pendingDatasetRef.current = null;

      if (needsUpload) {
        const upRes = await updateBookmarksFile(
          syncState.fileId,
          finalDataset,
          token,
          confirmedVersion,
          true
        );
        const newConfirmed: KnownRemoteVersion = {
          modifiedTime: upRes.modifiedTime,
          version: upRes.version,
          headRevisionId: upRes.headRevisionId,
          etag: upRes.etag,
        };
        remoteVersionRef.current = newConfirmed;
        lastSyncedDatasetRef.current = finalDataset;

        setSyncState((prev) => ({
          ...prev,
          status: 'synced',
          lastSyncedAt: new Date().toISOString(),
          folderName: currentFolderName,
          etag: upRes.etag,
          remoteModifiedTime: upRes.modifiedTime,
          version: upRes.version,
          headRevisionId: upRes.headRevisionId,
          conflictData: null,
          errorMessage: null,
        }));
      } else {
        remoteVersionRef.current = confirmedVersion;
        lastSyncedDatasetRef.current = remoteDataset;

        setSyncState((prev) => ({
          ...prev,
          status: 'synced',
          lastSyncedAt: new Date().toISOString(),
          folderName: currentFolderName,
          etag,
          remoteModifiedTime: modifiedTime,
          version,
          headRevisionId,
          conflictData: null,
          errorMessage: null,
        }));
      }

      addToast('Bookmarks synced successfully from Google Drive', 'success');
    } catch (err: any) {
      const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
      setSyncState((prev) => ({
        ...prev,
        status: isOffline ? 'offline' : 'error',
        errorMessage: err.message || 'Unable to sync with Google Drive',
      }));
      addToast(isOffline ? 'Working offline.' : 'Failed to sync with Google Drive', 'error');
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
    pendingDatasetRef.current = null;

    try {
      setSyncState((prev) => ({ ...prev, status: 'syncing' }));
      const result = await updateBookmarksFile(
        syncState.fileId,
        targetDataset,
        token,
        null,
        true
      );

      const confirmedVersion: KnownRemoteVersion = {
        modifiedTime: result.modifiedTime,
        version: result.version,
        headRevisionId: result.headRevisionId,
        etag: result.etag,
      };

      remoteVersionRef.current = confirmedVersion;
      lastSyncedDatasetRef.current = targetDataset;

      setSyncState((prev) => ({
        ...prev,
        status: 'synced',
        conflictData: null,
        remoteModifiedTime: result.modifiedTime,
        version: result.version,
        headRevisionId: result.headRevisionId,
        etag: result.etag,
        lastSyncedAt: new Date().toISOString(),
        errorMessage: null,
      }));

      if (syncChannelRef.current) {
        try {
          syncChannelRef.current.postMessage({
            type: 'DRIVE_FILE_SAVED',
            tabId: tabIdRef.current,
            fileId: syncState.fileId,
            version: confirmedVersion,
            dataset: targetDataset,
          });
        } catch {}
      }

      addToast('Conflict resolved and synced to Google Drive', 'success');
    } catch (err: any) {
      console.error('Failed to save resolved conflict to Drive:', err);
      setSyncState((prev) => ({
        ...prev,
        status: 'error',
        errorMessage: err.message || 'Failed to save resolved bookmarks to Google Drive',
      }));
      addToast('Failed to save resolved bookmarks to Drive', 'error');
    }
  };

  // Cross-tab coordination & online/offline listeners
  useEffect(() => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('bookmarks_drive_sync_channel');
        syncChannelRef.current = channel;

        channel.onmessage = (event) => {
          const data = event.data;
          if (!data || data.tabId === tabIdRef.current) return;
          if (!syncState.fileId || data.fileId !== syncState.fileId) return;

          if (data.type === 'DRIVE_FILE_SAVED') {
            console.log('[Cross-Tab Sync] Received update from another tab');
            if (!pendingDatasetRef.current && !isWritingRef.current) {
              setDataset(data.dataset);
              lastSyncedDatasetRef.current = data.dataset;
              remoteVersionRef.current = data.version;
              setSyncState((prev) => ({
                ...prev,
                status: 'synced',
                etag: data.version.etag,
                remoteModifiedTime: data.version.modifiedTime,
                version: data.version.version,
                headRevisionId: data.version.headRevisionId,
                lastSyncedAt: new Date().toISOString(),
                conflictData: null,
              }));
            } else if (pendingDatasetRef.current) {
              const merged = threeWayMergeDatasets(
                lastSyncedDatasetRef.current,
                pendingDatasetRef.current,
                data.dataset
              );
              setDataset(merged.merged);
              lastSyncedDatasetRef.current = data.dataset;
              remoteVersionRef.current = data.version;
              queueSaveToDrive(merged.merged, false);
            }
          }
        };
      }
    } catch (e) {
      console.warn('BroadcastChannel initialization error:', e);
    }

    const handleOnline = () => {
      console.log('[Network] Back online');
      if (pendingDatasetRef.current) {
        executeNextDriveWrite();
      } else {
        setSyncState((prev) => (prev.status === 'offline' ? { ...prev, status: 'synced' } : prev));
      }
    };

    const handleOffline = () => {
      console.log('[Network] Went offline');
      setSyncState((prev) => ({
        ...prev,
        status: 'offline',
        errorMessage: 'Working offline. Changes are saved locally on this device.',
      }));
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      if (syncChannelRef.current) {
        syncChannelRef.current.close();
        syncChannelRef.current = null;
      }
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncState.fileId, queueSaveToDrive, executeNextDriveWrite]);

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
    queueSaveToDrive(updatedDataset);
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
    queueSaveToDrive(newDataset);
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
    queueSaveToDrive(newDataset, true);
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
    queueSaveToDrive(newDataset);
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
    queueSaveToDrive(newDataset);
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
    queueSaveToDrive(newDataset);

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
    const cleanInput = newCategory.trim();
    if (!cleanInput || ids.length === 0) return false;

    const existingMatch = categories.find(
      (c) => c.toLowerCase() === cleanInput.toLowerCase()
    );
    const resolvedCategory = existingMatch || cleanInput;

    if (!existingMatch) {
      const updatedCustom = [...customCategories, resolvedCategory];
      setCustomCategories(updatedCustom);
      try {
        localStorage.setItem(LOCAL_STORAGE_CUSTOM_CATS, JSON.stringify(updatedCustom));
      } catch {}
    }

    const now = new Date().toISOString();
    const set = new Set(ids);
    let targetCount = 0;

    const updatedList = dataset.bookmarks.map((b) => {
      if (!set.has(b.id)) return b;
      targetCount += 1;
      return { ...b, category: resolvedCategory, updatedAt: now };
    });

    if (targetCount === 0) return false;

    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedList,
    };

    setDataset(newDataset);
    await syncDatasetToDrive(newDataset);
    addToast(
      `Moved ${targetCount} bookmark${targetCount === 1 ? '' : 's'} to "${resolvedCategory}"`,
      'success'
    );
    return true;
  };

  const bulkAddTags = async (ids: string[], tags: string[]): Promise<boolean> => {
    if (!ids.length || !tags.length) return false;

    const normalizedSet = new Set<string>();
    const cleanTags: string[] = [];
    for (const raw of tags) {
      const normalized = raw.trim().replace(/^#+/, '').trim().toLowerCase();
      if (normalized && !normalizedSet.has(normalized)) {
        normalizedSet.add(normalized);
        cleanTags.push(normalized);
      }
    }

    if (cleanTags.length === 0) return false;

    const now = new Date().toISOString();
    const idSet = new Set(ids);
    let targetCount = 0;

    const updatedList = dataset.bookmarks.map((b) => {
      if (!idSet.has(b.id)) return b;
      targetCount += 1;

      const existingLower = new Set(b.tags.map((t) => t.trim().toLowerCase()));
      const newTagsForBookmark = cleanTags.filter((t) => !existingLower.has(t));
      if (newTagsForBookmark.length === 0) {
        return b;
      }

      return {
        ...b,
        tags: [...b.tags, ...newTagsForBookmark],
        updatedAt: now,
      };
    });

    if (targetCount === 0) return false;

    const newDataset: BookmarkDataset = {
      ...dataset,
      updatedAt: now,
      bookmarks: updatedList,
    };

    setDataset(newDataset);
    await syncDatasetToDrive(newDataset);

    if (cleanTags.length === 1) {
      addToast(
        `Added #${cleanTags[0]} to ${targetCount} bookmark${targetCount === 1 ? '' : 's'}`,
        'success'
      );
    } else {
      addToast(
        `Added ${cleanTags.length} tags to ${targetCount} bookmark${targetCount === 1 ? '' : 's'}`,
        'success'
      );
    }
    return true;
  };

  const bulkAddTag = async (ids: string[], tag: string): Promise<boolean> => {
    return bulkAddTags(ids, [tag]);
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
    if (!clean || categories.some((c) => c.toLowerCase() === clean.toLowerCase())) return;
    const updated = [...customCategories, clean];
    setCustomCategories(updated);
    try {
      localStorage.setItem(LOCAL_STORAGE_CUSTOM_CATS, JSON.stringify(updated));
    } catch {}
    addToast(`Category "${clean}" created`, 'success');
  };

  const createCategoriesBulk = (names: string[]) => {
    if (!names || names.length === 0) return;
    const currentSet = new Set(categories.map((c) => c.toLowerCase()));
    const toAdd: string[] = [];
    names.forEach((n) => {
      const clean = n.trim();
      if (clean && !currentSet.has(clean.toLowerCase()) && !toAdd.some((a) => a.toLowerCase() === clean.toLowerCase())) {
        toAdd.push(clean);
      }
    });
    if (toAdd.length === 0) return;
    const updated = [...customCategories, ...toAdd];
    setCustomCategories(updated);
    try {
      localStorage.setItem(LOCAL_STORAGE_CUSTOM_CATS, JSON.stringify(updated));
    } catch {}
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
    mode: 'skip' | 'add',
    newCategoriesToCreate?: string[]
  ): Promise<{ imported: number; skipped: number; total: number; failed: number }> => {
    // 1. Create any requested new categories first
    if (newCategoriesToCreate && newCategoriesToCreate.length > 0) {
      createCategoriesBulk(newCategoriesToCreate);
    }

    const existingUrlSet = new Set(dataset.bookmarks.map((b) => normalizeUrl(b.url)));
    const toAdd: Bookmark[] = [];
    let skipped = 0;
    let failed = 0;

    const now = new Date().toISOString();

    for (const b of incoming) {
      try {
        if (!b || !b.url) {
          failed++;
          continue;
        }
        const norm = normalizeUrl(b.url);
        if (!norm) {
          failed++;
          continue;
        }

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
      } catch {
        failed++;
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

    return {
      imported: toAdd.length,
      skipped,
      total: incoming.length,
      failed,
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
        bulkAddTags,
        bulkRemoveTag,
        createCategory,
        createCategoriesBulk,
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
