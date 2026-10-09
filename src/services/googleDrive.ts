import { BookmarkDataset, Bookmark } from '../types/bookmark';

export const PRIMARY_FOLDER_NAME = 'Bookmarks';
export const FILE_NAME = 'bookmark.json';
export const LEGACY_FILE_NAMES = ['placement-tracker.json', 'bookmarks.json'];

export interface DriveFileInfo {
  id: string;
  name: string;
  modifiedTime: string;
  version?: string | number;
  headRevisionId?: string;
  etag?: string;
  size?: string;
  md5Checksum?: string;
}

export interface DriveInitResult {
  folderId: string;
  folderName: string;
  fileId: string;
  dataset: BookmarkDataset;
  etag: string;
  modifiedTime: string;
  version?: string | number;
  headRevisionId?: string;
  isNew: boolean;
}

export interface KnownRemoteVersion {
  modifiedTime?: string | null;
  version?: string | number | null;
  headRevisionId?: string | null;
  etag?: string | null;
}

export interface DriveUpdateResult {
  etag: string;
  modifiedTime: string;
  version?: string | number;
  headRevisionId?: string;
}

export interface ThreeWayMergeResult {
  merged: BookmarkDataset;
  hasUnresolvableConflict: boolean;
  addedLocally: number;
  addedRemotely: number;
  updatedLocally: number;
  updatedRemotely: number;
  deletedLocally: number;
  deletedRemotely: number;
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
 * Safely merges two bookmark datasets:
 * - Keeps all unique bookmarks from both sides
 * - On ID conflict, prefers the bookmark with the newer updatedAt timestamp
 * - Ensures no local or remote bookmark is lost
 */
export function mergeDatasets(local: BookmarkDataset, remote: BookmarkDataset): BookmarkDataset {
  const map = new Map<string, Bookmark>();

  // 1. Add all remote bookmarks
  (remote.bookmarks || []).forEach((b) => {
    if (b && b.id) {
      map.set(b.id, b);
    }
  });

  // 2. Add or merge local bookmarks
  (local.bookmarks || []).forEach((localB) => {
    if (!localB || !localB.id) return;
    const remoteB = map.get(localB.id);
    if (!remoteB) {
      map.set(localB.id, localB);
    } else {
      const localTime = new Date(localB.updatedAt).getTime() || 0;
      const remoteTime = new Date(remoteB.updatedAt).getTime() || 0;
      if (localTime >= remoteTime) {
        map.set(localB.id, localB);
      }
    }
  });

  return {
    version: Math.max(local.version || 1, remote.version || 1),
    updatedAt: new Date().toISOString(),
    bookmarks: Array.from(map.values()),
  };
}

/**
 * Checks if two bookmarks have identical content fields (ignoring non-substantive discrepancies).
 */
export function areBookmarksEqual(a: Bookmark, b: Bookmark): boolean {
  if (a.id !== b.id) return false;
  if (a.url !== b.url) return false;
  if (a.title !== b.title) return false;
  if ((a.description || '') !== (b.description || '')) return false;
  if ((a.category || '') !== (b.category || '')) return false;
  if (Boolean(a.favorite) !== Boolean(b.favorite)) return false;
  if (Boolean(a.pinned) !== Boolean(b.pinned)) return false;
  if ((a.notes || '') !== (b.notes || '')) return false;
  const aTags = (a.tags || []).slice().sort().join(',');
  const bTags = (b.tags || []).slice().sort().join(',');
  return aTags === bTags;
}

/**
 * Fast content equality check between two bookmark datasets to avoid false conflicts.
 */
export function areDatasetsContentEqual(a: BookmarkDataset, b: BookmarkDataset): boolean {
  if (!a || !b) return false;
  if (a.bookmarks.length !== b.bookmarks.length) return false;

  const aMap = new Map<string, Bookmark>();
  a.bookmarks.forEach((item) => aMap.set(item.id, item));

  for (const bItem of b.bookmarks) {
    const aItem = aMap.get(bItem.id);
    if (!aItem) return false;
    if (!areBookmarksEqual(aItem, bItem)) return false;
  }
  return true;
}

/**
 * True 3-Way Merge between:
 * - base: last confirmed synced version
 * - local: local tab modifications
 * - remote: latest remote version on Google Drive
 *
 * Preserves additions from both sides, respects clean deletions, unions tags,
 * and only raises hasUnresolvableConflict if both sides concurrently modified
 * core fields of the same bookmark in conflicting ways.
 */
export function threeWayMergeDatasets(
  base: BookmarkDataset | null,
  local: BookmarkDataset,
  remote: BookmarkDataset
): ThreeWayMergeResult {
  if (!base) {
    const merged = mergeDatasets(local, remote);
    return {
      merged,
      hasUnresolvableConflict: false,
      addedLocally: 0,
      addedRemotely: 0,
      updatedLocally: 0,
      updatedRemotely: 0,
      deletedLocally: 0,
      deletedRemotely: 0,
    };
  }

  const baseMap = new Map<string, Bookmark>();
  (base.bookmarks || []).forEach((b) => baseMap.set(b.id, b));

  const localMap = new Map<string, Bookmark>();
  (local.bookmarks || []).forEach((b) => localMap.set(b.id, b));

  const remoteMap = new Map<string, Bookmark>();
  (remote.bookmarks || []).forEach((b) => remoteMap.set(b.id, b));

  const allIds = new Set<string>([
    ...baseMap.keys(),
    ...localMap.keys(),
    ...remoteMap.keys(),
  ]);

  const mergedBookmarks: Bookmark[] = [];
  let hasUnresolvableConflict = false;
  let addedLocally = 0;
  let addedRemotely = 0;
  let updatedLocally = 0;
  let updatedRemotely = 0;
  let deletedLocally = 0;
  let deletedRemotely = 0;

  for (const id of allIds) {
    const inBase = baseMap.get(id);
    const inLocal = localMap.get(id);
    const inRemote = remoteMap.get(id);

    // Case 1: Exists in base, local, and remote
    if (inBase && inLocal && inRemote) {
      const localChanged = !areBookmarksEqual(inBase, inLocal);
      const remoteChanged = !areBookmarksEqual(inBase, inRemote);

      if (!localChanged && !remoteChanged) {
        // Neither modified: keep as is
        mergedBookmarks.push(inLocal);
      } else if (localChanged && !remoteChanged) {
        // Only local modified: keep local modification
        mergedBookmarks.push(inLocal);
        updatedLocally++;
      } else if (!localChanged && remoteChanged) {
        // Only remote modified: accept remote modification
        mergedBookmarks.push(inRemote);
        updatedRemotely++;
      } else {
        // Both modified
        if (areBookmarksEqual(inLocal, inRemote)) {
          mergedBookmarks.push(inLocal);
        } else {
          // Merge properties safely
          const localTime = new Date(inLocal.updatedAt).getTime() || 0;
          const remoteTime = new Date(inRemote.updatedAt).getTime() || 0;

          // Merge tags safely
          const mergedTags = Array.from(
            new Set([...(inLocal.tags || []), ...(inRemote.tags || [])])
          );

          const mergedBookmark: Bookmark = {
            id,
            url: inLocal.url !== inBase.url ? inLocal.url : inRemote.url,
            title: inLocal.title !== inBase.title ? inLocal.title : inRemote.title,
            description:
              inLocal.description !== inBase.description
                ? inLocal.description
                : inRemote.description,
            category:
              inLocal.category !== inBase.category
                ? inLocal.category
                : inRemote.category,
            tags: mergedTags,
            favicon: inLocal.favicon || inRemote.favicon,
            favorite:
              inLocal.favorite !== inBase.favorite
                ? inLocal.favorite
                : inRemote.favorite,
            pinned:
              inLocal.pinned !== inBase.pinned ? inLocal.pinned : inRemote.pinned,
            notes: inLocal.notes !== inBase.notes ? inLocal.notes : inRemote.notes,
            createdAt: inBase.createdAt || inLocal.createdAt,
            updatedAt: localTime >= remoteTime ? inLocal.updatedAt : inRemote.updatedAt,
            lastOpenedAt: inLocal.lastOpenedAt || inRemote.lastOpenedAt,
          };

          // Check if both made conflicting changes to the core URL
          if (
            inLocal.url !== inBase.url &&
            inRemote.url !== inBase.url &&
            inLocal.url !== inRemote.url
          ) {
            hasUnresolvableConflict = true;
          }

          mergedBookmarks.push(mergedBookmark);
          updatedLocally++;
          updatedRemotely++;
        }
      }
    }
    // Case 2: In base, deleted in local, still in remote
    else if (inBase && !inLocal && inRemote) {
      const remoteChanged = !areBookmarksEqual(inBase, inRemote);
      if (remoteChanged) {
        // Remote modified after base: preserve remote edit to prevent accidental data loss
        mergedBookmarks.push(inRemote);
      } else {
        // Local deleted, remote untouched: respect local deletion
        deletedLocally++;
      }
    }
    // Case 3: In base, in local, deleted in remote
    else if (inBase && inLocal && !inRemote) {
      const localChanged = !areBookmarksEqual(inBase, inLocal);
      if (localChanged) {
        // Local modified after base: preserve local modification
        mergedBookmarks.push(inLocal);
      } else {
        // Remote deleted, local untouched: respect remote deletion
        deletedRemotely++;
      }
    }
    // Case 4: Not in base, added in both local and remote
    else if (!inBase && inLocal && inRemote) {
      if (areBookmarksEqual(inLocal, inRemote)) {
        mergedBookmarks.push(inLocal);
      } else {
        const localTime = new Date(inLocal.updatedAt).getTime() || 0;
        const remoteTime = new Date(inRemote.updatedAt).getTime() || 0;
        mergedBookmarks.push(localTime >= remoteTime ? inLocal : inRemote);
      }
    }
    // Case 5: Added only in local
    else if (!inBase && inLocal && !inRemote) {
      mergedBookmarks.push(inLocal);
      addedLocally++;
    }
    // Case 6: Added only in remote
    else if (!inBase && !inLocal && inRemote) {
      mergedBookmarks.push(inRemote);
      addedRemotely++;
    }
  }

  return {
    merged: {
      version: Math.max(local.version || 1, remote.version || 1),
      updatedAt: new Date().toISOString(),
      bookmarks: mergedBookmarks,
    },
    hasUnresolvableConflict,
    addedLocally,
    addedRemotely,
    updatedLocally,
    updatedRemotely,
    deletedLocally,
    deletedRemotely,
  };
}

/**
 * Checks whether remote Google Drive metadata indicates a newer file revision
 * compared to our known remote version.
 */
export function hasRemoteVersionChanged(
  known: KnownRemoteVersion | string,
  remote: {
    modifiedTime: string;
    version?: string | number;
    headRevisionId?: string;
    etag?: string;
  }
): boolean {
  if (typeof known === 'string') {
    if (!known || !remote.modifiedTime) return false;
    const knownMs = new Date(known).getTime();
    const remoteMs = new Date(remote.modifiedTime).getTime();
    return Math.abs(knownMs - remoteMs) > 1000;
  }

  // Head revision ID is the most definitive revision indicator in Drive v3
  if (known.headRevisionId && remote.headRevisionId) {
    return known.headRevisionId !== remote.headRevisionId;
  }

  // Version number comparison
  if (known.version != null && remote.version != null) {
    return String(known.version) !== String(remote.version);
  }

  // ETag comparison
  if (known.etag && remote.etag && known.etag !== '*' && remote.etag !== '*') {
    const cleanKnown = known.etag.replace(/^"|"$/g, '').replace(/^W\//, '');
    const cleanRemote = remote.etag.replace(/^"|"$/g, '').replace(/^W\//, '');
    if (cleanKnown !== cleanRemote) {
      if (known.modifiedTime && remote.modifiedTime) {
        const knownMs = new Date(known.modifiedTime).getTime();
        const remoteMs = new Date(remote.modifiedTime).getTime();
        return Math.abs(knownMs - remoteMs) > 1000;
      }
      return true;
    }
    return false;
  }

  // Fallback to modifiedTime with 1s clock skew tolerance
  if (known.modifiedTime && remote.modifiedTime) {
    const knownMs = new Date(known.modifiedTime).getTime();
    const remoteMs = new Date(remote.modifiedTime).getTime();
    return Math.abs(knownMs - remoteMs) > 1000;
  }

  return false;
}

/**
 * Safely parses Google Drive API error responses to extract Google's actual error message.
 */
export async function parseDriveApiError(
  response: Response,
  defaultMessage: string
): Promise<string> {
  let errorDetail = '';
  try {
    const errorJson = await response.json();
    if (errorJson?.error?.message) {
      errorDetail = errorJson.error.message;
    }
  } catch {
    // Response body not JSON
  }

  if (response.status === 401) {
    return 'Google session expired or token revoked. Please sign in again.';
  }
  if (response.status === 403) {
    if (errorDetail.toLowerCase().includes('quota') || errorDetail.toLowerCase().includes('rate')) {
      return 'Google Drive storage quota exceeded or API rate limit reached.';
    }
    return errorDetail || 'Google Drive permission denied. Please grant Drive file access.';
  }
  if (response.status === 404) {
    return errorDetail || 'Requested file or folder was not found on Google Drive.';
  }
  if (response.status === 400) {
    return errorDetail
      ? `Invalid Google Drive request: ${errorDetail}`
      : 'Invalid Google Drive request (400).';
  }

  return errorDetail
    ? `${defaultMessage}: ${errorDetail}`
    : `${defaultMessage} (${response.status})`;
}

/**
 * Fetches full metadata for a file in Google Drive.
 * Request only valid fields supported by Drive API v3 (etag is not a field in v3).
 */
export async function getDriveFileMetadata(
  fileId: string,
  token: string
): Promise<DriveFileInfo> {
  if (!fileId || typeof fileId !== 'string' || !fileId.trim()) {
    throw new Error('Invalid file ID provided for Google Drive metadata request.');
  }
  const cleanId = fileId.trim();
  const url = `https://www.googleapis.com/drive/v3/files/${cleanId}?fields=id,name,modifiedTime,version,headRevisionId,size,md5Checksum,trashed`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const errorMsg = await parseDriveApiError(res, 'Failed to fetch file metadata');
    throw new Error(errorMsg);
  }
  const data = await res.json();
  const etag = res.headers.get('ETag') || data.modifiedTime;
  return {
    ...data,
    etag,
  };
}

/**
 * Fetches Google Drive folder metadata by its exact FOLDER ID.
 * Returns { id, name } or null if not found.
 */
export async function getDriveFolderMetadata(
  folderId: string,
  token: string
): Promise<{ id: string; name: string } | null> {
  try {
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files/${folderId}?fields=id,name,trashed`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (!response.ok) return null;
    const data = await response.json();
    if (data.trashed) return null;
    return { id: data.id, name: data.name };
  } catch {
    return null;
  }
}

/**
 * Renames an existing Google Drive folder using its FOLDER ID via files.update.
 * Does NOT create a new folder.
 * Keeps folder ID unchanged and files inside remain in place.
 */
export async function renameDriveFolder(
  folderId: string,
  newName: string,
  token: string
): Promise<{ id: string; name: string }> {
  const trimmed = newName.trim();
  if (!trimmed) {
    throw new Error('Folder name cannot be empty');
  }

  const response = await fetch(
    `https://www.googleapis.com/drive/v3/files/${folderId}?fields=id,name`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: trimmed }),
    }
  );

  if (!response.ok) {
    if (response.status === 401) throw new Error('Session expired. Please sign in again.');
    if (response.status === 403) throw new Error('Google Drive permission denied to rename folder.');
    throw new Error(`Failed to rename Google Drive folder (${response.status})`);
  }

  const data = await response.json();
  return { id: data.id, name: data.name };
}

/**
 * Finds the Bookmarks folder in My Drive by looking for "Bookmarks", "bookmarks", or "Placement Tracker".
 * Returns { id, name } or null if not found.
 */
export async function findBookmarksFolder(token: string): Promise<{ id: string; name: string } | null> {
  const query = encodeURIComponent(
    `(name = '${PRIMARY_FOLDER_NAME}' or name = 'bookmarks' or name = 'Placement Tracker') and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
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
    // 1. Prefer exact match for 'Bookmarks'
    const exact = data.files.find((f: any) => f.name === PRIMARY_FOLDER_NAME);
    if (exact) return { id: exact.id, name: exact.name };

    // 2. Next: lowercase 'bookmarks'
    const lower = data.files.find((f: any) => f.name === 'bookmarks');
    if (lower) return { id: lower.id, name: lower.name };

    // 3. Next: 'Placement Tracker'
    const placement = data.files.find((f: any) => f.name === 'Placement Tracker');
    if (placement) return { id: placement.id, name: placement.name };

    return { id: data.files[0].id, name: data.files[0].name };
  }
  return null;
}

/**
 * Creates the "Bookmarks" folder in My Drive root.
 */
export async function createBookmarksFolder(token: string): Promise<{ id: string; name: string }> {
  const metadata = {
    name: PRIMARY_FOLDER_NAME,
    mimeType: 'application/vnd.google-apps.folder',
    parents: ['root'],
  };

  const response = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(metadata),
  });

  if (!response.ok) {
    throw new Error(`Failed to create ${PRIMARY_FOLDER_NAME} folder in Google Drive (${response.status})`);
  }

  const data = await response.json();
  return { id: data.id, name: data.name };
}

/**
 * Deletes a file permanently from Google Drive by its fileId.
 */
export async function deleteDriveFile(fileId: string, token: string): Promise<boolean> {
  try {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    return res.ok;
  } catch (err) {
    console.warn(`Failed to delete obsolete file ${fileId}:`, err);
    return false;
  }
}

/**
 * Lists all bookmark-related JSON files inside the folder:
 * name = 'bookmark.json' or 'placement-tracker.json' or 'bookmarks.json'
 * and '<FOLDER_ID>' in parents and trashed = false
 */
export async function listTargetFiles(folderId: string, token: string): Promise<DriveFileInfo[]> {
  const query = encodeURIComponent(
    `'${folderId}' in parents and trashed = false and (name = '${FILE_NAME}' or name = 'placement-tracker.json' or name = 'bookmarks.json')`
  );
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,modifiedTime,size)&pageSize=30`;

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    throw new Error(`Failed to check files in Google Drive folder (${response.status})`);
  }

  const data = await response.json();
  return (data.files || []).map((f: any) => ({
    id: f.id,
    name: f.name,
    modifiedTime: f.modifiedTime,
    size: f.size,
  }));
}

/**
 * Reads bookmark.json content directly from Google Drive.
 */
export async function readBookmarksFile(
  fileId: string,
  token: string
): Promise<{
  dataset: BookmarkDataset;
  etag: string;
  modifiedTime: string;
  version?: string | number;
  headRevisionId?: string;
}> {
  if (!fileId || typeof fileId !== 'string' || !fileId.trim()) {
    throw new Error('Invalid file ID provided to read bookmarks file.');
  }
  const cleanId = fileId.trim();

  // First fetch metadata to get modifiedTime, version, and headRevisionId
  const metaRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${cleanId}?fields=id,name,modifiedTime,version,headRevisionId,size`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  if (!metaRes.ok) {
    const errorMsg = await parseDriveApiError(metaRes, 'Failed to fetch file metadata');
    throw new Error(errorMsg);
  }

  const metaData = await metaRes.json();
  const modifiedTime = metaData.modifiedTime || new Date().toISOString();
  const version = metaData.version;
  const headRevisionId = metaData.headRevisionId;
  const etag = metaRes.headers.get('ETag') || modifiedTime;

  // Then fetch content
  const contentRes = await fetch(`https://www.googleapis.com/drive/v3/files/${cleanId}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!contentRes.ok) {
    const errorMsg = await parseDriveApiError(contentRes, `Failed to read ${FILE_NAME} content`);
    throw new Error(errorMsg);
  }

  const rawJson = await contentRes.json();
  const dataset = validateBookmarkDataset(rawJson);

  return { dataset, etag, modifiedTime, version, headRevisionId };
}

/**
 * Creates bookmark.json inside the target folder using Drive multipart upload.
 * Only called when bookmark.json does not already exist.
 */
export async function createBookmarksFile(
  folderId: string,
  initialDataset: BookmarkDataset,
  token: string
): Promise<{
  fileId: string;
  etag: string;
  modifiedTime: string;
  version?: string | number;
  headRevisionId?: string;
}> {
  if (!folderId || typeof folderId !== 'string' || !folderId.trim()) {
    throw new Error('Invalid folder ID provided to create bookmarks file.');
  }
  const cleanFolderId = folderId.trim();
  const metadata = {
    name: FILE_NAME,
    mimeType: 'application/json',
    parents: [cleanFolderId],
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
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime,version,headRevisionId',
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
    const errorMsg = await parseDriveApiError(response, `Failed to create ${FILE_NAME} in Google Drive`);
    throw new Error(errorMsg);
  }

  const data = await response.json();
  let modifiedTime = data.modifiedTime;
  let version = data.version;
  let headRevisionId = data.headRevisionId;
  let etag = response.headers.get('ETag') || data.etag || '';

  // Confirm metadata if essential fields were omitted by upload proxy
  if (!modifiedTime || version == null) {
    try {
      const confirmed = await getDriveFileMetadata(data.id, token);
      modifiedTime = confirmed.modifiedTime || modifiedTime;
      version = confirmed.version != null ? confirmed.version : version;
      headRevisionId = confirmed.headRevisionId || headRevisionId;
      etag = confirmed.etag || etag;
    } catch {
      // Fallback
    }
  }

  modifiedTime = modifiedTime || new Date().toISOString();
  etag = etag || modifiedTime;

  return {
    fileId: data.id,
    etag,
    modifiedTime,
    version,
    headRevisionId,
  };
}

/**
 * Updates bookmark.json in Google Drive using files.update (PATCH uploadType=media)
 * Reuses existing fileId and does NOT create a new file.
 * Accurately tracks remote revision and avoids false conflicts.
 */
export async function updateBookmarksFile(
  fileId: string,
  dataset: BookmarkDataset,
  token: string,
  knownVersion?: KnownRemoteVersion | string | null,
  force: boolean = false
): Promise<DriveUpdateResult> {
  if (!fileId || typeof fileId !== 'string' || !fileId.trim()) {
    throw new Error('Invalid file ID provided to update Google Drive file.');
  }
  const cleanId = fileId.trim();

  // Check if remote file was updated by another session or device
  if (knownVersion && !force) {
    try {
      const remoteMeta = await getDriveFileMetadata(cleanId, token);
      if (hasRemoteVersionChanged(knownVersion, remoteMeta)) {
        // Version differs on Drive. Inspect content to check for real difference.
        const remoteContent = await readBookmarksFile(cleanId, token);
        if (!areDatasetsContentEqual(remoteContent.dataset, dataset)) {
          // True external modification detected!
          const error: any = new Error('Remote file conflict detected');
          error.code = 'CONFLICT';
          error.remoteDataset = remoteContent.dataset;
          error.remoteMetadata = remoteMeta;
          error.remoteModifiedTime = remoteMeta.modifiedTime;
          throw error;
        }
      }
    } catch (e: any) {
      if (e.code === 'CONFLICT') throw e;
      // Network check issue: proceed cautiously
    }
  }

  const content = JSON.stringify(dataset, null, 2);

  const response = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files/${cleanId}?uploadType=media&fields=id,name,modifiedTime,version,headRevisionId`,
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
    const errorMsg = await parseDriveApiError(response, `Failed to update ${FILE_NAME} in Google Drive`);
    throw new Error(errorMsg);
  }

  const data = await response.json();
  let modifiedTime = data.modifiedTime;
  let version = data.version;
  let headRevisionId = data.headRevisionId;
  let etag = response.headers.get('ETag') || data.etag || '';

  // Confirm server metadata if upload response lacked full fields
  if (!modifiedTime || version == null) {
    try {
      const confirmed = await getDriveFileMetadata(cleanId, token);
      modifiedTime = confirmed.modifiedTime || modifiedTime;
      version = confirmed.version != null ? confirmed.version : version;
      headRevisionId = confirmed.headRevisionId || headRevisionId;
      etag = confirmed.etag || etag;
    } catch {
      // Fallback
    }
  }

  modifiedTime = modifiedTime || new Date().toISOString();
  etag = etag || modifiedTime;

  return { etag, modifiedTime, version, headRevisionId };
}

/**
 * Initializes or loads the user's Bookmarks folder and canonical bookmark.json file:
 * 1. Identifies existing Google Drive folder by ID.
 * 2. If folder is named "Placement Tracker" or "bookmarks", renames it to "Bookmarks" via drive.files.update
 *    keeping the same folder ID.
 * 3. Finds all JSON files inside the folder (eliminating duplicates).
 * 4. Merges all data from multiple bookmark.json or placement-tracker.json files to preserve all bookmarks.
 * 5. Updates or creates ONE canonical bookmark.json.
 * 6. Only after data preservation is verified, safely deletes obsolete duplicate files.
 */
export async function initializeDriveBookmarks(token: string): Promise<DriveInitResult> {
  // 1. Identify or create Bookmarks folder
  let folderInfo = await findBookmarksFolder(token);
  let isNew = false;

  if (!folderInfo) {
    folderInfo = await createBookmarksFolder(token);
    isNew = true;
  } else if (folderInfo.name !== PRIMARY_FOLDER_NAME) {
    // Existing folder found with old name (e.g. "Placement Tracker" or "bookmarks")
    // Rename existing folder by its FOLDER ID via drive.files.update without creating a new folder
    try {
      folderInfo = await renameDriveFolder(folderInfo.id, PRIMARY_FOLDER_NAME, token);
    } catch (renameErr) {
      console.warn('Could not auto-rename existing folder, keeping current name:', renameErr);
    }
  }

  const folderId = folderInfo.id;
  const folderName = folderInfo.name;

  // 2. Search for existing JSON files inside the target folder:
  // name = 'bookmark.json' and '<FOLDER_ID>' in parents and trashed = false
  const existingFiles = await listTargetFiles(folderId, token);

  const canonicalFiles = existingFiles.filter((f) => f.name === FILE_NAME);
  const legacyPtFiles = existingFiles.filter((f) => f.name === 'placement-tracker.json');
  const legacyBmFiles = existingFiles.filter((f) => f.name === 'bookmarks.json');

  // Case A: No JSON files exist inside folder -> Brand new user
  if (existingFiles.length === 0) {
    const initialDataset: BookmarkDataset = {
      version: 1,
      updatedAt: new Date().toISOString(),
      bookmarks: [],
    };

    const created = await createBookmarksFile(folderId, initialDataset, token);
    return {
      folderId,
      folderName,
      fileId: created.fileId,
      dataset: initialDataset,
      etag: created.etag,
      modifiedTime: created.modifiedTime,
      version: created.version,
      headRevisionId: created.headRevisionId,
      isNew: true,
    };
  }

  // Case B: Exactly ONE bookmark.json exists, and NO legacy or duplicate files exist
  if (canonicalFiles.length === 1 && legacyPtFiles.length === 0 && legacyBmFiles.length === 0) {
    const singleFile = canonicalFiles[0];
    const { dataset, etag, modifiedTime, version, headRevisionId } = await readBookmarksFile(singleFile.id, token);
    return {
      folderId,
      folderName,
      fileId: singleFile.id,
      dataset,
      etag,
      modifiedTime,
      version,
      headRevisionId,
      isNew: false,
    };
  }

  // Case C: Multiple files exist (e.g. duplicate bookmark.json, bookmark.json, placement-tracker.json)
  // Safely read and merge datasets from ALL available files to ensure zero data loss
  console.log(`[Drive Storage] Consolidating ${existingFiles.length} files in folder ${folderName}`);
  let consolidatedDataset: BookmarkDataset = {
    version: 1,
    updatedAt: new Date().toISOString(),
    bookmarks: [],
  };

  // Sort canonical files by modifiedTime descending so the freshest is primary
  canonicalFiles.sort((a, b) => new Date(b.modifiedTime).getTime() - new Date(a.modifiedTime).getTime());
  const primaryCanonical = canonicalFiles.length > 0 ? canonicalFiles[0] : null;

  for (const file of existingFiles) {
    try {
      const readRes = await readBookmarksFile(file.id, token);
      consolidatedDataset = mergeDatasets(consolidatedDataset, readRes.dataset);
    } catch (readErr) {
      console.warn(`Could not read file ${file.name} (${file.id}):`, readErr);
    }
  }

  let finalFileId: string;
  let finalEtag: string;
  let finalModifiedTime: string;
  let finalVersion: string | number | undefined;
  let finalHeadRevisionId: string | undefined;

  if (primaryCanonical) {
    // Update existing canonical bookmark.json via files.update (DO NOT create duplicate)
    const updateRes = await updateBookmarksFile(
      primaryCanonical.id,
      consolidatedDataset,
      token,
      null,
      true
    );
    finalFileId = primaryCanonical.id;
    finalEtag = updateRes.etag;
    finalModifiedTime = updateRes.modifiedTime;
    finalVersion = updateRes.version;
    finalHeadRevisionId = updateRes.headRevisionId;
  } else {
    // No bookmark.json existed yet (only placement-tracker.json existed)
    // Create ONE canonical bookmark.json with the merged data
    const createRes = await createBookmarksFile(folderId, consolidatedDataset, token);
    finalFileId = createRes.fileId;
    finalEtag = createRes.etag;
    finalModifiedTime = createRes.modifiedTime;
    finalVersion = createRes.version;
    finalHeadRevisionId = createRes.headRevisionId;
  }

  // Verification step: Ensure the canonical file can be read and verified
  try {
    const verifyRes = await readBookmarksFile(finalFileId, token);
    if (verifyRes.dataset.bookmarks.length >= consolidatedDataset.bookmarks.length) {
      // Data preservation confirmed!
      // Safely delete obsolete duplicates:
      // 1. Extra duplicate bookmark.json files (excluding finalFileId)
      for (const extra of canonicalFiles) {
        if (extra.id !== finalFileId) {
          await deleteDriveFile(extra.id, token);
        }
      }
      // 2. Obsolete placement-tracker.json and bookmarks.json files
      for (const legacy of [...legacyPtFiles, ...legacyBmFiles]) {
        if (legacy.id !== finalFileId) {
          await deleteDriveFile(legacy.id, token);
        }
      }
    }
  } catch (verifyErr) {
    console.warn('Verification check encountered issue, retained legacy files safely:', verifyErr);
  }

  return {
    folderId,
    folderName,
    fileId: finalFileId,
    dataset: consolidatedDataset,
    etag: finalEtag,
    modifiedTime: finalModifiedTime,
    version: finalVersion,
    headRevisionId: finalHeadRevisionId,
    isNew: false,
  };
}
