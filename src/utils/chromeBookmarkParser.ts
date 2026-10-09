/**
 * Parser for Google Chrome bookmarks HTML export files (NETSCAPE-Bookmark-file-1).
 * Safe local DOMParser-based parsing with folder hierarchy tracking, date conversion,
 * URL validation, and sanitization against unsafe URL schemes (e.g., javascript:, data:).
 */
import { Bookmark } from '../types/bookmark';
import { normalizeUrl, isValidUrl, getFaviconUrl } from './urlHelper';

export interface ChromeParsedItem {
  id: string;
  title: string;
  url: string;
  normalizedUrl: string;
  folderPath: string[]; // e.g. ["Bookmarks bar", "Development", "Tools"]
  suggestedCategory: string; // resolved category from path
  tags: string[]; // auto-derived tags from nested folders
  dateAdded: string; // ISO date string
  icon?: string;
  isValid: boolean;
  invalidReason?: string;
}

export interface ChromeParseSummary {
  totalFound: number;
  validItems: ChromeParsedItem[];
  invalidItems: { title: string; url: string; reason: string }[];
  foldersFound: string[];
}

/**
 * Checks if a URL scheme is considered dangerous or executable in web contexts.
 */
export function isUnsafeUrlScheme(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return true;
  const trimmed = rawUrl.trim().toLowerCase();
  if (
    trimmed.startsWith('javascript:') ||
    trimmed.startsWith('vbscript:') ||
    trimmed.startsWith('data:text/html') ||
    trimmed.startsWith('file:') ||
    trimmed.startsWith('blob:')
  ) {
    return true;
  }
  return false;
}

/**
 * Converts Chrome's ADD_DATE attribute (Unix timestamp in seconds) or microsecond timestamp to ISO string.
 */
function parseChromeAddDate(rawDateAttr: string | null): string {
  if (!rawDateAttr) return new Date().toISOString();
  try {
    const num = parseInt(rawDateAttr, 10);
    if (isNaN(num) || num <= 0) return new Date().toISOString();

    // Chrome timestamp can be in seconds (Unix epoch) or Windows epoch/microseconds
    // Standard Chrome bookmark export uses seconds (e.g. 1718000000)
    // Microseconds since 1601 is in Chrome internal SQLite, but HTML export uses standard Unix seconds.
    let dateMs = num * 1000;
    if (num > 10000000000000) {
      // Milliseconds or microseconds
      dateMs = Math.floor(num / 1000);
    }
    const d = new Date(dateMs);
    if (isNaN(d.getTime())) return new Date().toISOString();
    return d.toISOString();
  } catch {
    return new Date().toISOString();
  }
}

/**
 * Safely parses Chrome HTML bookmark export content in the browser using DOMParser.
 * Does not execute any scripts or embed content.
 */
export function parseChromeBookmarksHtml(htmlString: string): ChromeParseSummary {
  const parser = new DOMParser();
  // Parse as text/html
  const doc = parser.parseFromString(htmlString, 'text/html');

  const validItems: ChromeParsedItem[] = [];
  const invalidItems: { title: string; url: string; reason: string }[] = [];
  const foldersSet = new Set<string>();

  // In Netscape bookmark files:
  // Folders are represented by <DT><H3 ...>Folder Name</H3><DL>...</DL>
  // Bookmarks are represented by <DT><A HREF="..." ...>Title</A>
  // Sometimes DL contains DTs directly, or p tags.

  const currentPath: string[] = [];

  function traverseNode(node: Node) {
    for (let i = 0; i < node.childNodes.length; i++) {
      const child = node.childNodes[i];

      if (child.nodeType !== Node.ELEMENT_NODE) {
        continue;
      }

      const el = child as HTMLElement;
      const tagName = el.tagName.toUpperCase();

      if (tagName === 'H3') {
        // Folder title!
        const folderName = el.textContent?.trim() || 'Imported Folder';
        // Avoid adding system placeholder root names like "Bookmarks" or "Bookmarks bar" as deep nested if empty
        if (folderName) {
          foldersSet.add(folderName);
        }
      } else if (tagName === 'DT') {
        // DT can contain an <H3> (indicating start of a folder) and an adjacent <DL>, OR an <A> bookmark.
        const h3 = el.querySelector(':scope > H3, :scope > h3');
        if (h3) {
          const folderName = h3.textContent?.trim() || 'Imported';
          currentPath.push(folderName);
          foldersSet.add(folderName);

          // Find child DL within DT or immediate sibling
          const childDl = el.querySelector(':scope > DL, :scope > dl');
          if (childDl) {
            traverseNode(childDl);
          } else {
            // Check next siblings for DL
            let next = el.nextElementSibling;
            while (next && next.tagName.toUpperCase() !== 'DL' && next.tagName.toUpperCase() !== 'DT') {
              next = next.nextElementSibling;
            }
            if (next && next.tagName.toUpperCase() === 'DL') {
              traverseNode(next);
            }
          }

          currentPath.pop();
          continue;
        }

        // Check if DT contains an anchor <A>
        const anchor = el.querySelector(':scope > A, :scope > a');
        if (anchor) {
          processAnchor(anchor as HTMLAnchorElement);
        }

        // Also check if there's any nested content
        traverseNode(el);
      } else if (tagName === 'DL') {
        traverseNode(el);
      } else if (tagName === 'A') {
        processAnchor(el as HTMLAnchorElement);
      } else {
        // Any other container (body, p, etc.)
        traverseNode(el);
      }
    }
  }

  function processAnchor(a: HTMLAnchorElement) {
    const rawHref = a.getAttribute('href') || '';
    const rawTitle = a.textContent?.trim() || a.getAttribute('title')?.trim() || '';
    const addDateAttr = a.getAttribute('add_date') || a.getAttribute('ADD_DATE');
    const iconAttr = a.getAttribute('icon') || a.getAttribute('ICON');

    // 1. Safety check
    if (!rawHref.trim()) {
      invalidItems.push({
        title: rawTitle || 'Empty URL',
        url: '',
        reason: 'Missing URL',
      });
      return;
    }

    if (isUnsafeUrlScheme(rawHref)) {
      invalidItems.push({
        title: rawTitle || rawHref,
        url: rawHref,
        reason: 'Unsafe URL scheme (e.g. javascript:, file:)',
      });
      return;
    }

    if (!isValidUrl(rawHref)) {
      invalidItems.push({
        title: rawTitle || rawHref,
        url: rawHref,
        reason: 'Invalid web address format',
      });
      return;
    }

    // 2. Normalization & folder path cleaning
    const normUrl = normalizeUrl(rawHref);
    const dateAdded = parseChromeAddDate(addDateAttr);

    // Filter out root wrappers like "Bookmarks bar", "Bookmarks", "Other bookmarks", "Mobile bookmarks"
    // to pick the most meaningful category
    const meaningfulFolders = currentPath.filter(
      (f) =>
        f.toLowerCase() !== 'bookmarks bar' &&
        f.toLowerCase() !== 'bookmarks' &&
        f.toLowerCase() !== 'other bookmarks' &&
        f.toLowerCase() !== 'mobile bookmarks'
    );

    let suggestedCategory = 'Other';
    if (meaningfulFolders.length > 0) {
      // Top meaningful folder as primary category
      suggestedCategory = meaningfulFolders[meaningfulFolders.length - 1];
    } else if (currentPath.length > 0) {
      suggestedCategory = currentPath[currentPath.length - 1];
    }

    // Derive tags from any remaining nested folder names or hierarchy
    const tags = meaningfulFolders
      .map((f) => f.toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/^-+|-+$/g, ''))
      .filter((t) => t.length > 1);

    const title = rawTitle || normUrl;

    validItems.push({
      id: `bm_chrome_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      title,
      url: normUrl,
      normalizedUrl: normUrl,
      folderPath: [...currentPath],
      suggestedCategory,
      tags: Array.from(new Set(tags)),
      dateAdded,
      icon: iconAttr && iconAttr.startsWith('data:image') ? iconAttr : undefined,
      isValid: true,
    });
  }

  // If there are DLs in doc, traverse from top DL or body
  const body = doc.body;
  if (body) {
    traverseNode(body);
  }

  // De-duplicate items that might have been processed twice by recursive fallback
  const seenMap = new Map<string, ChromeParsedItem>();
  for (const item of validItems) {
    const key = `${item.normalizedUrl}::${item.title}::${item.folderPath.join('/')}`;
    if (!seenMap.has(key)) {
      seenMap.set(key, item);
    }
  }

  const finalValid = Array.from(seenMap.values());

  return {
    totalFound: finalValid.length + invalidItems.length,
    validItems: finalValid,
    invalidItems,
    foldersFound: Array.from(foldersSet),
  };
}
