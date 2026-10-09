import { BookmarkDataset } from '../types/bookmark';

export const GUEST_STORAGE_KEY = 'bookmarks-guest-data';
export const GUEST_SESSION_KEY = 'bookmarks_is_guest';

export const INITIAL_GUEST_DATASET: BookmarkDataset = {
  version: 1,
  updatedAt: new Date().toISOString(),
  bookmarks: [
    {
      id: 'bm_guest_welcome_1',
      title: 'Google AI Studio',
      url: 'https://aistudio.google.com',
      description: 'Prototype and experiment with Gemini models in the browser.',
      category: 'AI',
      tags: ['ai', 'google', 'tools'],
      favicon: 'https://www.google.com/s2/favicons?domain=aistudio.google.com&sz=128',
      favorite: true,
      pinned: true,
      notes: 'Great tool for building and testing AI workflows.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastOpenedAt: null,
    },
    {
      id: 'bm_guest_welcome_2',
      title: 'GitHub',
      url: 'https://github.com',
      description: 'The world\'s leading software development and version control platform.',
      category: 'Development',
      tags: ['git', 'code', 'open-source'],
      favicon: 'https://www.google.com/s2/favicons?domain=github.com&sz=128',
      favorite: false,
      pinned: false,
      notes: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastOpenedAt: null,
    },
    {
      id: 'bm_guest_welcome_3',
      title: 'MDN Web Docs',
      url: 'https://developer.mozilla.org',
      description: 'Comprehensive documentation and references for web technologies.',
      category: 'Education',
      tags: ['web', 'javascript', 'documentation'],
      favicon: 'https://www.google.com/s2/favicons?domain=developer.mozilla.org&sz=128',
      favorite: true,
      pinned: false,
      notes: 'Essential reference for CSS, HTML, and Web APIs.',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastOpenedAt: null,
    },
  ],
};

/**
 * Loads guest bookmarks dataset from localStorage.
 * If none exists, initializes with initial starter bookmarks.
 */
export function loadGuestBookmarks(): BookmarkDataset {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.bookmarks)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[Guest Storage] Error loading guest data from localStorage:', err);
  }
  // Fallback to initial starter bookmarks
  saveGuestBookmarks(INITIAL_GUEST_DATASET);
  return INITIAL_GUEST_DATASET;
}

/**
 * Saves guest bookmarks dataset into localStorage.
 */
export function saveGuestBookmarks(dataset: BookmarkDataset): void {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(dataset));
  } catch (err) {
    console.error('[Guest Storage] Error saving guest bookmarks to localStorage:', err);
  }
}

/**
 * Clears guest bookmarks from localStorage
 */
export function clearGuestBookmarks(): void {
  try {
    localStorage.removeItem(GUEST_STORAGE_KEY);
  } catch {}
}

/**
 * Checks if current user is guest from storage
 */
export function isGuestSessionActive(): boolean {
  try {
    return localStorage.getItem(GUEST_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

/**
 * Sets guest session flag in storage
 */
export function setGuestSessionActive(active: boolean): void {
  try {
    if (active) {
      localStorage.setItem(GUEST_SESSION_KEY, 'true');
    } else {
      localStorage.removeItem(GUEST_SESSION_KEY);
    }
  } catch {}
}

/**
 * Checks if guest dataset exists and has bookmarks
 */
export function hasGuestBookmarks(): boolean {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed?.bookmarks) && parsed.bookmarks.length > 0;
  } catch {
    return false;
  }
}

/**
 * Normalizes URL for duplicate detection
 */
function normalizeBookmarkUrl(url: string): string {
  try {
    const parsed = new URL(url.trim());
    let path = parsed.pathname;
    if (path.length > 1 && path.endsWith('/')) {
      path = path.slice(0, -1);
    }
    return `${parsed.protocol}//${parsed.hostname.toLowerCase()}${parsed.port ? ':' + parsed.port : ''}${path}${parsed.search}`;
  } catch {
    return url.trim().toLowerCase().replace(/\/+$/, '');
  }
}

/**
 * Merges guest bookmarks into an existing Google Drive dataset safely:
 * - Preserves existing Google Drive bookmarks
 * - Avoids creating duplicate links with identical URLs
 * - Merges new tags if URL already exists
 * - Retains custom categories, notes, favicons, pinned/favorite state
 */
export function mergeGuestBookmarksIntoDrive(
  guestData: BookmarkDataset,
  driveData: BookmarkDataset
): {
  mergedDataset: BookmarkDataset;
  addedCount: number;
  mergedCount: number;
} {
  const existingMapByUrl = new Map<string, number>();
  const mergedBookmarks = [...driveData.bookmarks];

  mergedBookmarks.forEach((b, idx) => {
    if (b.url) {
      existingMapByUrl.set(normalizeBookmarkUrl(b.url), idx);
    }
  });

  let addedCount = 0;
  let mergedCount = 0;

  guestData.bookmarks.forEach((guestItem) => {
    if (!guestItem || !guestItem.url) return;
    const normUrl = normalizeBookmarkUrl(guestItem.url);

    if (existingMapByUrl.has(normUrl)) {
      // Already exists in Google Drive dataset: merge tags and notes without duplicating card
      const existingIdx = existingMapByUrl.get(normUrl)!;
      const target = mergedBookmarks[existingIdx];
      const combinedTags = Array.from(new Set([...(target.tags || []), ...(guestItem.tags || [])]));
      const combinedNotes = target.notes
        ? target.notes
        : guestItem.notes || '';

      mergedBookmarks[existingIdx] = {
        ...target,
        tags: combinedTags,
        notes: combinedNotes,
        favorite: target.favorite || guestItem.favorite,
        pinned: target.pinned || guestItem.pinned,
        updatedAt: new Date().toISOString(),
      };
      mergedCount++;
    } else {
      // New bookmark from guest session: add to dataset
      // Ensure unique ID that doesn't conflict
      const newId = guestItem.id.startsWith('bm_') ? `bm_transferred_${Date.now()}_${Math.random().toString(36).substring(2, 7)}` : guestItem.id;
      mergedBookmarks.unshift({
        ...guestItem,
        id: newId,
        updatedAt: new Date().toISOString(),
      });
      existingMapByUrl.set(normUrl, 0);
      addedCount++;
    }
  });

  const mergedDataset: BookmarkDataset = {
    version: Math.max(driveData.version || 1, guestData.version || 1),
    updatedAt: new Date().toISOString(),
    bookmarks: mergedBookmarks,
  };

  return {
    mergedDataset,
    addedCount,
    mergedCount,
  };
}
