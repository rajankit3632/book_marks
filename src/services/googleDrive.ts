import { BookmarkDataset, Bookmark } from '../types/bookmark';

const PRIMARY_FOLDER_NAME = 'bookmarks';
const FILE_NAME = 'bookmark.json';
const LEGACY_FILE_NAMES = ['placement-tracker.json', 'bookmarks.json'];

export interface DriveFileInfo {
  id: string;
  name: string;
  modifiedTime: string;
  etag?: string;
  size?: string;
}

export interface DriveInitResult {
  folderId: string;
  fileId: string;
  dataset: BookmarkDataset;
  etag: string;
  modifiedTime: string;
  isNew: boolean;
}

/**
 * Validates bookmark dataset structure to prevent corruption
 */
export function validateBookmarkDataset(data: any): BookmarkDataset {
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid bookmarks dataset: Expected a JSON object');
  }

  const version = typeof data.version === 'number' ? data.version : 1;
  const updatedAt = typeof data.updatedAt === 'string' ? data.updatedAt : new Date().toISOString();

  if (!Array.isArray(data.bookmarks)) {
    throw new Error('Invalid bookmarks dataset: Missing or non-array "bookmarks" field');
  }

  // Sanitize and validate bookmarks
  const validBookmarks: Bookmark[] = data.bookmarks
    .filter((b: any) => b && typeof b === 'object' && b.id && b.title && b.url)
    .map((b: any) => ({
      id: String(b.id),
      title: String(b.title || '').trim(),
      url: String(b.url || '').trim(),
      description: String(b.description || ''),
      category: String(b.category || 'Other'),
      tags: Array.isArray(b.tags) ? b.tags.map(String).filter((t: string) => t.trim().length > 0) : [],
      favicon: String(b.favicon || ''),
      favorite: Boolean(b.favorite),
      pinned: Boolean(b.pinned),
      notes: String(b.notes || ''),
      createdAt: typeof b.createdAt === 'string' ? b.createdAt : new Date().toISOString(),
      updatedAt: typeof b.updatedAt === 'string' ? b.updatedAt : new Date().toISOString(),
      lastOpenedAt: typeof b.lastOpenedAt === 'string' ? b.lastOpenedAt : null,
    }));

  return {
    version,
    updatedAt,
    bookmarks: validBookmarks,
  };
}

/**
 * Finds the "bookmarks" folder in My Drive (or legacy folders for backwards compatibility)
 */
export async function findBookmarksFolder(token: string): Promise<string | null> {
  const query = encodeURIComponent(
    `(name = '${PRIMARY_FOLDER_NAME}' or name = 'Bookmarks' or name = 'Placement Tracker') and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name)&pageSize=10`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    if (response.status === 401) throw new Error('Session expired. Please sign in again.');
    if (response.status === 403) throw new Error('Google Drive permission denied. Please grant Drive access.');
    throw new Error(`Failed to query Google Drive folder (${response.status})`);
  }

  const data = await response.json();
  if (data.files && data.files.length > 0) {
    // Prefer exact match for 'bookmarks' if multiple exist
    const exact = data.files.find((f: any) => f.name === PRIMARY_FOLDER_NAME);
    if (exact) return exact.id;

    // Next fallback: 'Bookmarks'
    const legacyBookmarks = data.files.find((f: any) => f.name === 'Bookmarks');
    if (legacyBookmarks) return legacyBookmarks.id;

    // Next fallback: 'Placement Tracker'
    const legacyPlacement = data.files.find((f: any) => f.name === 'Placement Tracker');
    if (legacyPlacement) return legacyPlacement.id;

    return data.files[0].id;
  }
  return null;
}

/**
 * Creates the "bookmarks" folder in My Drive
 */
export async function createBookmarksFolder(token: string): Promise<string> {
  const metadata = {
    name: PRIMARY_FOLDER_NAME,
    mimeType: 'application/vnd.google-apps.folder',
    parents: ['root'],
  };

  const response = await fetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(metadata),
  });

  if (!response.ok) {
    throw new Error(`Failed to create bookmarks folder in Google Drive (${response.status})`);
  }

  const data = await response.json();
  return data.id;
}

/**
 * Finds the "bookmark.json" file inside the specified folder, or legacy files if migration is needed
 */
export async function findBookmarksFile(folderId: string, token: string): Promise<DriveFileInfo | null> {
  const query = encodeURIComponent(
    `(name = '${FILE_NAME}' or name = '${LEGACY_FILE_NAMES[0]}' or name = '${LEGACY_FILE_NAMES[1]}') and '${folderId}' in parents and trashed = false`
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,modifiedTime,size)&pageSize=10`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error(`Failed to check for ${FILE_NAME} in Google Drive (${response.status})`);
  }

  const data = await response.json();
  if (data.files && data.files.length > 0) {
    // 1. Prefer exact match for canonical 'bookmark.json'
    const exact = data.files.find((f: any) => f.name === FILE_NAME);
    if (exact) {
      return {
        id: exact.id,
        name: exact.name,
        modifiedTime: exact.modifiedTime,
        size: exact.size,
      };
    }

    // 2. Fallback to existing 'placement-tracker.json' for migration
    const legacyPt = data.files.find((f: any) => f.name === 'placement-tracker.json');
    if (legacyPt) {
      return {
        id: legacyPt.id,
        name: legacyPt.name,
        modifiedTime: legacyPt.modifiedTime,
        size: legacyPt.size,
      };
    }

    // 3. Fallback to existing 'bookmarks.json'
    const legacyBm = data.files.find((f: any) => f.name === 'bookmarks.json');
    if (legacyBm) {
      return {
        id: legacyBm.id,
        name: legacyBm.name,
        modifiedTime: legacyBm.modifiedTime,
        size: legacyBm.size,
      };
    }

    const file = data.files[0];
    return {
      id: file.id,
      name: file.name,
      modifiedTime: file.modifiedTime,
      size: file.size,
    };
  }
  return null;
}

/**
 * Reads bookmark.json content directly from Google Drive
 */
export async function readBookmarksFile(
  fileId: string,
  token: string
): Promise<{ dataset: BookmarkDataset; etag: string; modifiedTime: string }> {
  // First fetch metadata to get modifiedTime and ETag
  const metaRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=id,name,modifiedTime`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!metaRes.ok) {
    if (metaRes.status === 404) throw new Error(`${FILE_NAME} file was not found in Google Drive`);
    throw new Error(`Failed to fetch file metadata (${metaRes.status})`);
  }

  const metaData = await metaRes.json();
  const modifiedTime = metaData.modifiedTime || new Date().toISOString();
  const etag = metaRes.headers.get('ETag') || modifiedTime;

  // Then fetch content
  const contentRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!contentRes.ok) {
    throw new Error(`Failed to read ${FILE_NAME} content (${contentRes.status})`);
  }

  const rawJson = await contentRes.json();
  const dataset = validateBookmarkDataset(rawJson);

  return { dataset, etag, modifiedTime };
}

/**
 * Creates bookmark.json inside the bookmarks folder using Drive multipart upload
 */
export async function createBookmarksFile(
  folderId: string,
  initialDataset: BookmarkDataset,
  token: string
): Promise<{ fileId: string; etag: string; modifiedTime: string }> {
  const metadata = {
    name: FILE_NAME,
    mimeType: 'application/json',
    parents: [folderId],
    description: 'Bookmarks data repository created by Bookmarks app',
  };

  const boundary = '-------bookmarks_boundary_' + Date.now();
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const body =
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) +
    delimiter +
    'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(initialDataset, null, 2) +
    closeDelimiter;

  const response = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to create ${FILE_NAME} in Google Drive (${response.status})`);
  }

  const data = await response.json();
  const etag = response.headers.get('ETag') || data.modifiedTime || new Date().toISOString();
  return {
    fileId: data.id,
    etag,
    modifiedTime: data.modifiedTime || new Date().toISOString(),
  };
}

/**
 * Updates bookmark.json in Google Drive with safe conflict checking
 */
export async function updateBookmarksFile(
  fileId: string,
  dataset: BookmarkDataset,
  token: string,
  knownModifiedTime?: string | null
): Promise<{ etag: string; modifiedTime: string }> {
  // Check if remote file was updated by another session
  if (knownModifiedTime) {
    try {
      const checkRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${fileId}?fields=id,modifiedTime`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (checkRes.ok) {
        const meta = await checkRes.json();
        if (meta.modifiedTime && meta.modifiedTime !== knownModifiedTime) {
          // Newer remote file detected!
          const remoteContent = await readBookmarksFile(fileId, token);
          const error: any = new Error('Remote file conflict detected');
          error.code = 'CONFLICT';
          error.remoteDataset = remoteContent.dataset;
          error.remoteModifiedTime = meta.modifiedTime;
          throw error;
        }
      }
    } catch (e: any) {
      if (e.code === 'CONFLICT') throw e;
      // Network error during conflict check, proceed with upload cautiously
    }
  }

  const content = JSON.stringify(dataset, null, 2);

  const response = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: content,
    }
  );

  if (!response.ok) {
    if (response.status === 401) throw new Error('Session expired. Please sign in again.');
    if (response.status === 403) throw new Error('Permission denied updating Google Drive file.');
    throw new Error(`Failed to update ${FILE_NAME} in Google Drive (${response.status})`);
  }

  const data = await response.json();
  const modifiedTime = data.modifiedTime || new Date().toISOString();
  const etag = response.headers.get('ETag') || modifiedTime;

  return { etag, modifiedTime };
}

/**
 * Initializes or loads the user's bookmarks folder and canonical bookmark.json file.
 * Safely migrates existing users from placement-tracker.json to bookmark.json without deleting old files.
 */
export async function initializeDriveBookmarks(token: string): Promise<DriveInitResult> {
  // 1. Check whether bookmarks folder exists
  let folderId = await findBookmarksFolder(token);
  let isNew = false;

  if (!folderId) {
    folderId = await createBookmarksFolder(token);
    isNew = true;
  }

  // 2. Check for bookmark.json (or existing legacy file) inside the folder
  let fileInfo = await findBookmarksFile(folderId, token);

  if (!fileInfo) {
    // 3. New user: Create initial canonical bookmark.json (do NOT create placement-tracker.json)
    const initialDataset: BookmarkDataset = {
      version: 1,
      updatedAt: new Date().toISOString(),
      bookmarks: [],
    };

    const created = await createBookmarksFile(folderId, initialDataset, token);
    return {
      folderId,
      fileId: created.fileId,
      dataset: initialDataset,
      etag: created.etag,
      modifiedTime: created.modifiedTime,
      isNew: true,
    };
  }

  // If canonical bookmark.json is already present, load it directly
  if (fileInfo.name === FILE_NAME) {
    const { dataset, etag, modifiedTime } = await readBookmarksFile(fileInfo.id, token);
    return {
      folderId,
      fileId: fileInfo.id,
      dataset,
      etag,
      modifiedTime,
      isNew: false,
    };
  }

  // Existing user with legacy file (e.g. placement-tracker.json):
  // Safely read the existing data, then create canonical bookmark.json as the active file.
  // Note: We do NOT delete placement-tracker.json.
  const { dataset } = await readBookmarksFile(fileInfo.id, token);
  const created = await createBookmarksFile(folderId, dataset, token);

  return {
    folderId,
    fileId: created.fileId,
    dataset,
    etag: created.etag,
    modifiedTime: created.modifiedTime,
    isNew: false,
  };
}
