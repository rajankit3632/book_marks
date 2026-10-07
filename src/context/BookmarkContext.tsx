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
} from '../services/googleDrive';
import { normalizeUrl, getFaviconUrl } from '../utils/urlHelper';

interface BookmarkContextType {
  // Auth
  user: GoogleUser | null;
  token: string | null;
  isAuthenticating: boolean;
  loginError: string | null;
  loginWithGoogle: (clientId?: string) => Promise<boolean>;
  loginWithDirectToken: (token: string) => Promise<boolean>;
  logout: () => void;

  // Sync
  syncState: DriveSyncState;
  manualSync: () => Promise<void>;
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
  const [user, setUser] = useState<GoogleUser | null>(getCurrentUser());
  const [token, setToken] = useState<string | null>(getAccessToken());
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Sync state
  const [syncState, setSyncState] = useState<DriveSyncState>({
    status: 'idle',
    lastSyncedAt: null,
    fileId: null,
    folderId: null,
    etag: null,
    remoteModifiedTime: null,
    errorMessage: null,
    conflictData: null,
  });

  // Dataset
  const [dataset, setDataset] = useState<BookmarkDataset>({
    version: 1,
    updatedAt: new Date().toISOString(),
    bookmarks: [],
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
      return (localStorage.getItem(LOCAL_STORAGE_THEME) as ThemeMode) || 'system';
    } catch {
      return 'system';
    }
  });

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

  // Theme application
  const setThemeMode = useCallback((mode: ThemeMode) => {
    setThemeModeState(mode);
    try {
      localStorage.setItem(LOCAL_STORAGE_THEME, mode);
    } catch {}
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    const isDark =
      themeMode === 'dark' ||
      (themeMode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [themeMode]);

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

  // Sync to Drive internal helper
  const syncDatasetToDrive = useCallback(
    async (newDataset: BookmarkDataset): Promise<boolean> => {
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
    [token, syncState.fileId, syncState.remoteModifiedTime, addToast]
  );

  // Load from Google Drive on login
  const loadDataFromDrive = useCallback(
    async (authToken: string) => {
      setSyncState((prev) => ({ ...prev, status: 'syncing', errorMessage: null }));
      try {
        const driveData = await initializeDriveBookmarks(authToken);
        setDataset(driveData.dataset);
        setSyncState({
          status: 'synced',
          lastSyncedAt: new Date().toISOString(),
          fileId: driveData.fileId,
          folderId: driveData.folderId,
          etag: driveData.etag,
          remoteModifiedTime: driveData.modifiedTime,
          errorMessage: null,
          conflictData: null,
        });

        if (driveData.isNew) {
          addToast('Created "Placement Tracker" folder & placement-tracker.json in your Google Drive!', 'info');
        } else {
          addToast(`Loaded ${driveData.dataset.bookmarks.length} bookmarks from Google Drive`, 'success');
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
      const clientId = (customClientId && customClientId.trim()) ? customClientId.trim() : getGoogleClientId();
      console.log('[Google Auth] Starting login flow with Client ID:', clientId);
      const authResult = await requestGoogleSignIn(clientId);
      setUser(authResult.user);
      setToken(authResult.token);
      await loadDataFromDrive(authResult.token);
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

  const logout = () => {
    logoutGoogle();
    setUser(null);
    setToken(null);
    setDataset({ version: 1, updatedAt: new Date().toISOString(), bookmarks: [] });
    setSelectedIds([]);
    setSyncState({
      status: 'idle',
      lastSyncedAt: null,
      fileId: null,
      folderId: null,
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
      const { dataset: remoteDataset, etag, modifiedTime } = await readBookmarksFile(
        syncState.fileId,
        token
      );
      setDataset(remoteDataset);
      setSyncState((prev) => ({
        ...prev,
        status: 'synced',
        lastSyncedAt: new Date().toISOString(),
        etag,
        remoteModifiedTime: modifiedTime,
        conflictData: null,
      }));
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
      // Merge: unite bookmarks by ID, prefer newer updatedAt
      const map = new Map<string, Bookmark>();
      syncState.conflictData.bookmarks.forEach((b) => map.set(b.id, b));
      dataset.bookmarks.forEach((localB) => {
        const remoteB = map.get(localB.id);
        if (!remoteB) {
          map.set(localB.id, localB);
        } else {
          // Keep newer
          if (new Date(localB.updatedAt) >= new Date(remoteB.updatedAt)) {
            map.set(localB.id, localB);
          }
        }
      });

      targetDataset = {
        version: 1,
        updatedAt: new Date().toISOString(),
        bookmarks: Array.from(map.values()),
      };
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
    downloadAnchor.setAttribute('download', 'placement-tracker.json');
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    addToast('Exported placement-tracker.json', 'success');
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
        isAuthenticating,
        loginError,
        loginWithGoogle,
        loginWithDirectToken,
        logout,
        syncState,
        manualSync,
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
