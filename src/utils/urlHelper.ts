/**
 * URL normalization and helper utilities for Bookmarks
 */

/**
 * Normalizes a URL for consistent storage and reliable duplicate comparison.
 * Trims whitespace, guarantees http/https scheme, lowercases host, strips trailing slash,
 * and strips common tracking query parameters (utm_*, ref, fbclid, etc.).
 */
export function normalizeUrl(rawUrl: string): string {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let urlStr = rawUrl.trim();

  // Prepend https:// if no scheme is provided
  if (!/^https?:\/\//i.test(urlStr)) {
    urlStr = `https://${urlStr}`;
  }

  try {
    const parsed = new URL(urlStr);
    parsed.protocol = parsed.protocol.toLowerCase();
    parsed.hostname = parsed.hostname.toLowerCase();

    // Strip common tracking parameters
    const paramsToStrip = [
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'fbclid',
      'gclid',
      'ref',
      'source',
      '_ga',
    ];
    paramsToStrip.forEach((param) => parsed.searchParams.delete(param));

    // Remove trailing slash from pathname if length > 1
    if (parsed.pathname.length > 1 && parsed.pathname.endsWith('/')) {
      parsed.pathname = parsed.pathname.slice(0, -1);
    }

    // If pathname is just "/" and no query/hash, omit trailing slash for root domain
    let result = parsed.toString();
    if (result.endsWith('/') && parsed.pathname === '/' && !parsed.search && !parsed.hash) {
      result = result.slice(0, -1);
    }

    return result;
  } catch {
    return urlStr;
  }
}

/**
 * Validates whether a string is a syntactically valid HTTP/HTTPS URL.
 */
export function isValidUrl(urlStr: string): boolean {
  if (!urlStr || typeof urlStr !== 'string') return false;
  try {
    const url = new URL(urlStr.startsWith('http://') || urlStr.startsWith('https://') ? urlStr : `https://${urlStr}`);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Extracts a friendly domain name from a URL (e.g., "github.com")
 */
export function extractDomain(urlStr: string): string {
  try {
    const parsed = new URL(urlStr.startsWith('http') ? urlStr : `https://${urlStr}`);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return urlStr;
  }
}

/**
 * Returns a high-res favicon URL via Google Favicon Service
 */
export function getFaviconUrl(urlStr: string): string {
  try {
    const domain = extractDomain(urlStr);
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`;
  } catch {
    return '';
  }
}

/**
 * Automatically suggests a readable bookmark title from a URL
 */
export function suggestTitleFromUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  try {
    const parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
    const domain = parsed.hostname.replace(/^www\./, '');
    const pathParts = parsed.pathname
      .split('/')
      .filter((p) => p.length > 0 && !/^\d+$/.test(p));

    // Capitalize domain without TLD
    const domainName = domain.split('.')[0];
    const friendlyDomain = domainName.charAt(0).toUpperCase() + domainName.slice(1);

    if (pathParts.length > 0) {
      const lastSegment = pathParts[pathParts.length - 1]
        .replace(/[-_]/g, ' ')
        .replace(/\.[a-zA-Z0-9]+$/, ''); // remove extensions like .html
      const friendlySegment = lastSegment
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ');

      if (friendlySegment.length > 1 && friendlySegment.toLowerCase() !== domainName.toLowerCase()) {
        return `${friendlySegment} — ${friendlyDomain}`;
      }
    }

    return friendlyDomain;
  } catch {
    return 'Saved Website';
  }
}
