export interface Bookmark {
  id: string;
  title: string;
  url: string;
  description: string;
  category: string;
  tags: string[];
  favicon: string;
  favorite: boolean;
  pinned: boolean;
  notes: string;
  createdAt: string; // ISO date string
  updatedAt: string; // ISO date string
  lastOpenedAt: string | null; // ISO date string or null
}

export interface BookmarkDataset {
  version: number;
  updatedAt: string;
  bookmarks: Bookmark[];
}

export interface GoogleUser {
  id: string;
  name: string;
  email: string;
  picture: string;
  isGuest?: boolean;
}

export type AuthMode = 'google' | 'guest';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'conflict' | 'offline';

export interface DriveSyncState {
  status: SyncStatus;
  lastSyncedAt: string | null;
  fileId: string | null;
  folderId: string | null;
  folderName: string | null;
  etag: string | null;
  remoteModifiedTime: string | null;
  version?: string | number | null;
  headRevisionId?: string | null;
  errorMessage: string | null;
  conflictData: BookmarkDataset | null;
}

export type SortOption =
  | 'recent_added'
  | 'oldest_added'
  | 'recent_updated'
  | 'alpha_asc'
  | 'alpha_desc'
  | 'recent_opened';

export type ViewMode = 'grid' | 'list';

export type ThemeMode = 'light' | 'dark' | 'system';

export type ActiveNavView =
  | 'all'
  | 'favorites'
  | 'pinned'
  | 'recent'
  | 'categories'
  | 'tags'
  | 'cleanup'
  | 'statistics'
  | 'settings'
  | 'legal';

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'warning' | 'error';
  message: string;
}

export const DEFAULT_CATEGORIES: string[] = [
  'Development',
  'Education',
  'AI',
  'Design',
  'Tools',
  'Social',
  'Entertainment',
  'News',
  'Finance',
  'Shopping',
  'Work',
  'Other',
];
