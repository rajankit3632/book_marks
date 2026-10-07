import { BookmarkDataset, Bookmark } from '../types/bookmark';

export const PRIMARY_FOLDER_NAME = 'Bookmarks';
export const FILE_NAME = 'bookmark.json';
export const LEGACY_FILE_NAMES = ['placement-tracker.json', 'bookmarks.json'];

export interface DriveFileInfo {
  id: string;
  name: string;
  modifiedTime: string;
  etag?: string;
  size?: string;
}

export interface DriveInitResult {
  folderId: string;
  folderName: string;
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
): Promise<{ dataset: BookmarkDataset; etag: string; modifiedTime: string }> {
  // First fetch metadata to get modifiedTime and ETag
  const metaRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?fields=id,name,modifiedTime`,
    {
      headers: { Authorization: `Bearer ${token}` },
    }
  );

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
 * Creates bookmark.json inside the target folder using Drive multipart upload.
 * Only called when bookmark.json does not already exist.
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
 * Updates bookmark.json in Google Drive using files.update (PATCH uploadType=media)
 * Reuses existing fileId and does NOT create a new file.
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
      isNew: true,
    };
  }

  // Case B: Exactly ONE bookmark.json exists, and NO legacy or duplicate files exist
  if (canonicalFiles.length === 1 && legacyPtFiles.length === 0 && legacyBmFiles.length === 0) {
    const singleFile = canonicalFiles[0];
    const { dataset, etag, modifiedTime } = await readBookmarksFile(singleFile.id, token);
    return {
      folderId,
      folderName,
      fileId: singleFile.id,
      dataset,
      etag,
      modifiedTime,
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

  if (primaryCanonical) {
    // Update existing canonical bookmark.json via files.update (DO NOT create duplicate)
    const updateRes = await updateBookmarksFile(
      primaryCanonical.id,
      consolidatedDataset,
      token,
      null
    );
    finalFileId = primaryCanonical.id;
    finalEtag = updateRes.etag;
    finalModifiedTime = updateRes.modifiedTime;
  } else {
    // No bookmark.json existed yet (only placement-tracker.json existed)
    // Create ONE canonical bookmark.json with the merged data
    const createRes = await createBookmarksFile(folderId, consolidatedDataset, token);
    finalFileId = createRes.fileId;
    finalEtag = createRes.etag;
    finalModifiedTime = createRes.modifiedTime;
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
    isNew: false,
  };
}
