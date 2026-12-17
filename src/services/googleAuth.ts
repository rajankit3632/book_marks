import { GoogleUser } from '../types/bookmark';

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: {
              access_token?: string;
              error?: string;
              expires_in?: number;
              error_description?: string;
              scope?: string;
            }) => void;
            error_callback?: (err: any) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
          };
          hasGrantedAllScopes?: (
            tokenResponse: { scope?: string },
            firstScope: string,
            ...restScopes: string[]
          ) => boolean;
          revoke?: (token: string, done: () => void) => void;
        };
      };
    };
  }
}

export const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
export const USERINFO_PROFILE_SCOPE = 'https://www.googleapis.com/auth/userinfo.profile';
export const USERINFO_EMAIL_SCOPE = 'https://www.googleapis.com/auth/userinfo.email';

/**
 * Minimal, non-sensitive Google OAuth 2.0 scopes required by BOOKMARKS:
 * - openid, userinfo.email, userinfo.profile: display signed-in user identity
 * - drive.file: non-sensitive, per-file access limited strictly to files/folders
 *   created or opened by this application (My Drive/Bookmarks/bookmark.json)
 */
export const REQUIRED_SCOPES = [
  'openid',
  USERINFO_EMAIL_SCOPE,
  USERINFO_PROFILE_SCOPE,
  DRIVE_FILE_SCOPE,
].join(' ');

/**
 * Normalizes and cleans Client ID strings
 */
export function cleanClientId(id: unknown): string {
  if (!id || typeof id !== 'string') return '';
  return id.trim().replace(/^["']|["']$/g, '').trim();
}

/**
 * Checks whether the Google Identity Services client is available
 */
export function isGisLoaded(): boolean {
  return typeof window !== 'undefined' && Boolean(window.google?.accounts?.oauth2);
}

/**
 * Ensures Google Identity Services client library is fully loaded in the browser
 */
export function ensureGisLoaded(timeoutMs = 6000): Promise<boolean> {
  if (isGisLoaded()) return Promise.resolve(true);

  return new Promise((resolve) => {
    let script = document.querySelector<HTMLScriptElement>(
      'script[src*="accounts.google.com/gsi/client"]'
    );
    if (!script) {
      script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    const start = Date.now();
    const interval = setInterval(() => {
      if (isGisLoaded()) {
        clearInterval(interval);
        resolve(true);
      } else if (Date.now() - start > timeoutMs) {
        clearInterval(interval);
        resolve(false);
      }
    }, 100);
  });
}

const TOKEN_STORAGE_KEY = 'bookmarks_oauth_access_token';
const USER_STORAGE_KEY = 'bookmarks_oauth_user';
const TOKEN_EXPIRY_KEY = 'bookmarks_oauth_expires_at';
const CLIENT_ID_STORAGE_KEY = 'bookmarks_custom_client_id';

let inMemoryToken: string | null = null;
let inMemoryUser: GoogleUser | null = null;
let inMemoryExpiresAt: number | null = null;

// Initialize from sessionStorage if present
try {
  const storedToken = sessionStorage.getItem(TOKEN_STORAGE_KEY);
  const storedUser = sessionStorage.getItem(USER_STORAGE_KEY);
  const storedExpiry = sessionStorage.getItem(TOKEN_EXPIRY_KEY);

  if (storedToken && storedExpiry && Number(storedExpiry) > Date.now()) {
    inMemoryToken = storedToken;
    inMemoryExpiresAt = Number(storedExpiry);
    if (storedUser) {
      inMemoryUser = JSON.parse(storedUser);
    }
  } else {
    // Clear expired
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_EXPIRY_KEY);
  }
} catch {
  // Session storage not available
}

/**
 * Gets configured Google Client ID.
 * Priority:
 * 1. User-customized Client ID from localStorage (if explicitly set by user in UI)
 * 2. Environment variable VITE_GOOGLE_CLIENT_ID
 */
export function getGoogleClientId(): string {
  try {
    const custom = cleanClientId(localStorage.getItem(CLIENT_ID_STORAGE_KEY) || '');
    if (custom) return custom;
  } catch {
    // localStorage not available
  }
  return cleanClientId(import.meta.env.VITE_GOOGLE_CLIENT_ID);
}

/**
 * Returns the default Client ID configured in environment variables
 */
export function getEnvClientId(): string {
  return cleanClientId(import.meta.env.VITE_GOOGLE_CLIENT_ID);
}

/**
 * Returns whether a custom Client ID is currently overriding the environment default
 */
export function hasCustomClientId(): boolean {
  try {
    return Boolean(cleanClientId(localStorage.getItem(CLIENT_ID_STORAGE_KEY) || ''));
  } catch {
    return false;
  }
}

/**
 * Clears custom Client ID override, reverting to environment default
 */
export function clearCustomClientId(): void {
  try {
    localStorage.removeItem(CLIENT_ID_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

/**
 * Saves a user-provided Google Client ID
 */
export function setCustomClientId(clientId: string): void {
  const cleaned = cleanClientId(clientId);
  try {
    if (cleaned) {
      localStorage.setItem(CLIENT_ID_STORAGE_KEY, cleaned);
    } else {
      localStorage.removeItem(CLIENT_ID_STORAGE_KEY);
    }
  } catch {
    // Local storage not available
  }
}

/**
 * Gets currently active access token if still valid
 */
export function getAccessToken(): string | null {
  if (inMemoryToken && inMemoryExpiresAt && Date.now() < inMemoryExpiresAt) {
    return inMemoryToken;
  }
  return null;
}

/**
 * Gets currently logged in user info
 */
export function getCurrentUser(): GoogleUser | null {
  return inMemoryUser;
}

/**
 * Fetches user profile from Google UserInfo endpoint with access token
 */
export async function fetchGoogleUserProfile(token: string): Promise<GoogleUser> {
  const response = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorBody = await response.text().catch(() => '');
    console.error('[Google UserInfo Error]:', response.status, errorBody);
    throw new Error(`Failed to fetch user profile (${response.status}): ${response.statusText}`);
  }

  const data = await response.json();
  const user: GoogleUser = {
    id: data.sub || data.id || 'google-user',
    name: data.name || data.given_name || 'Google User',
    email: data.email || 'user@example.com',
    picture:
      data.picture ||
      `https://ui-avatars.com/api/?name=${encodeURIComponent(data.name || 'User')}&background=2563eb&color=fff`,
  };

  return user;
}

/**
 * Stores token and user session securely in memory and session storage
 */
export function storeAuthSession(token: string, user: GoogleUser, expiresInSeconds = 3600): void {
  inMemoryToken = token;
  inMemoryUser = user;
  const expiresAt = Date.now() + (expiresInSeconds - 60) * 1000;
  inMemoryExpiresAt = expiresAt;

  try {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    sessionStorage.setItem(TOKEN_EXPIRY_KEY, expiresAt.toString());
  } catch {
    // Session storage fallback
  }
}

/**
 * Clears authentication session
 */
export function logoutGoogle(): void {
  const token = inMemoryToken;
  inMemoryToken = null;
  inMemoryUser = null;
  inMemoryExpiresAt = null;

  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_EXPIRY_KEY);
  } catch {
    // Ignore
  }

  if (token && window.google?.accounts?.oauth2?.revoke) {
    try {
      window.google.accounts.oauth2.revoke(token, () => {});
    } catch {
      // Ignore revoke errors
    }
  }
}

/**
 * Initiates Google OAuth popup using Google Identity Services (GIS)
 */
export async function requestGoogleSignIn(rawClientId: string): Promise<{ token: string; user: GoogleUser }> {
  const clientId = cleanClientId(rawClientId);

  if (!clientId) {
    const errorMsg =
      'Google Client ID is missing. Please configure VITE_GOOGLE_CLIENT_ID or enter your OAuth Client ID.';
    console.error('[Google OAuth Error]:', errorMsg);
    throw new Error(errorMsg);
  }

  // Ensure GIS library is available
  if (!isGisLoaded()) {
    const loaded = await ensureGisLoaded(5000);
    if (!loaded || !window.google?.accounts?.oauth2) {
      const errorMsg =
        'Google Identity Services client is not loaded yet. Please check your internet connection or disable browser extensions blocking accounts.google.com.';
      console.error('[Google OAuth Error]:', errorMsg);
      throw new Error(errorMsg);
    }
  }

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  console.log('[Google OAuth] Initializing Token Client for origin:', currentOrigin);

  return new Promise((resolve, reject) => {
    try {
      const tokenClient = window.google!.accounts!.oauth2!.initTokenClient({
        client_id: clientId,
        scope: REQUIRED_SCOPES,
        callback: async (resp) => {
          // Never log the raw response object because it contains access_token
          if (resp.error) {
            console.error('[Google OAuth] Authorization error:', resp.error, resp.error_description || '');
            let message = resp.error_description || resp.error || 'Google authorization failed.';
            if (resp.error === 'access_denied') {
              message =
                'Google access was denied or blocked. If you saw "has not completed the Google verification process", the OAuth app in Google Cloud Console is still in Testing mode (only listed Test users can sign in until published to In production). Otherwise, please approve Google Drive permission to sync bookmarks.';
            } else if (resp.error === 'idpiframe_initialization_failed') {
              message = `Google authorization initialization failed. Verify that "${currentOrigin}" is listed under "Authorized JavaScript origins" in Google Cloud Console.`;
            }
            reject(new Error(message));
            return;
          }

          if (!resp.access_token) {
            console.error('[Google OAuth] No access token received from Google.');
            reject(new Error('No access token received from Google'));
            return;
          }

          // Verify granular consent: ensure the user granted per-file Google Drive access
          const grantedDriveScope = window.google?.accounts?.oauth2?.hasGrantedAllScopes
            ? window.google.accounts.oauth2.hasGrantedAllScopes(resp, DRIVE_FILE_SCOPE)
            : !resp.scope || resp.scope.split(/\s+/).includes(DRIVE_FILE_SCOPE);

          if (!grantedDriveScope) {
            console.warn('[Google OAuth] Required drive.file scope was not granted.');
            reject(
              new Error(
                'Google Drive per-file permission (drive.file) was not granted. Please sign in again and allow access to files created by BOOKMARKS so your bookmarks can sync.'
              )
            );
            return;
          }

          try {
            const user = await fetchGoogleUserProfile(resp.access_token);
            const expiresIn = Number(resp.expires_in) || 3600;
            storeAuthSession(resp.access_token, user, expiresIn);
            resolve({ token: resp.access_token, user });
          } catch (err: any) {
            console.error('[Google OAuth] Profile fetch failure:', err?.message || 'Unknown error');
            reject(new Error(err.message || 'Failed to fetch user profile with received token'));
          }
        },
        error_callback: (err: any) => {
          console.error('[Google OAuth] error_callback triggered:', err?.type || 'unknown');
          let message = 'Google Sign-In failed.';
          if (err?.type === 'popup_closed') {
            message = `Google sign-in popup was closed before completing authorization. If Google showed "Access blocked: has not completed the Google verification process", the OAuth app in Google Cloud Console is in Testing mode — switch Audience to "In production" (or add the account under Test users). If you saw "Error 401: invalid_client / origin_mismatch", verify "${currentOrigin}" is under Authorized JavaScript origins.`;
          } else if (err?.type === 'popup_failed_to_open') {
            message = `Google sign-in popup was blocked by your browser. Please allow popups for ${currentOrigin} and try again.`;
          } else if (err?.message) {
            message = err.message;
          } else if (typeof err === 'string') {
            message = err;
          }
          reject(new Error(message));
        },
      });

      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err: any) {
      console.error('[Google OAuth] Exception invoking initTokenClient:', err?.message || 'Unknown error');
      reject(new Error(err?.message || 'Failed to initialize Google token client'));
    }
  });
}

/**
 * Allows setting a valid Google OAuth access token directly (e.g. for quick developer testing)
 */
export async function authenticateWithAccessToken(token: string): Promise<{ token: string; user: GoogleUser }> {
  if (!token || !token.trim()) {
    throw new Error('Access token cannot be empty');
  }

  const cleanToken = token.trim();
  const user = await fetchGoogleUserProfile(cleanToken);
  storeAuthSession(cleanToken, user, 3600);
  return { token: cleanToken, user };
}
