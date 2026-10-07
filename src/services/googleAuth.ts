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
            }) => void;
            error_callback?: (err: any) => void;
          }) => {
            requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
          };
          revoke?: (token: string, done: () => void) => void;
        };
      };
    };
  }
}

const DRIVE_FILE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const USERINFO_PROFILE_SCOPE = 'https://www.googleapis.com/auth/userinfo.profile';
const USERINFO_EMAIL_SCOPE = 'https://www.googleapis.com/auth/userinfo.email';

export const REQUIRED_SCOPES = [
  'openid',
  USERINFO_EMAIL_SCOPE,
  USERINFO_PROFILE_SCOPE,
  DRIVE_FILE_SCOPE,
].join(' ');

/**
 * Polls for Google Identity Services script availability
 */
async function waitForGis(timeoutMs = 4000): Promise<boolean> {
  const start = Date.now();
  while (!window.google?.accounts?.oauth2) {
    if (Date.now() - start > timeoutMs) return false;
    await new Promise((r) => setTimeout(r, 100));
  }
  return true;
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
 * Gets configured Google Client ID from environment or user setting
 */
export function getGoogleClientId(): string {
  const envClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  if (envClientId && typeof envClientId === 'string' && envClientId.trim() !== '') {
    return envClientId.trim();
  }
  try {
    return localStorage.getItem(CLIENT_ID_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

/**
 * Saves a user-provided Google Client ID
 */
export function setCustomClientId(clientId: string): void {
  try {
    if (clientId.trim()) {
      localStorage.setItem(CLIENT_ID_STORAGE_KEY, clientId.trim());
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
    throw new Error(`Failed to fetch user profile: ${response.status} ${response.statusText}`);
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
export async function requestGoogleSignIn(clientId: string): Promise<{ token: string; user: GoogleUser }> {
  const isLoaded = await waitForGis();
  if (!isLoaded || !window.google?.accounts?.oauth2) {
    throw new Error(
      'Google Identity Services client is not loaded yet. Please check your internet connection and refresh.'
    );
  }

  if (!clientId || !clientId.trim()) {
    throw new Error(
      'Google Client ID is missing. Please configure VITE_GOOGLE_CLIENT_ID or enter your OAuth Client ID.'
    );
  }

  return new Promise((resolve, reject) => {
    try {
      const tokenClient = window.google!.accounts!.oauth2!.initTokenClient({
        client_id: clientId.trim(),
        scope: REQUIRED_SCOPES,
        callback: async (resp) => {
          if (resp.error) {
            reject(new Error(resp.error_description || resp.error || 'Google Sign-In failed'));
            return;
          }

          if (!resp.access_token) {
            reject(new Error('No access token received from Google'));
            return;
          }

          try {
            const user = await fetchGoogleUserProfile(resp.access_token);
            const expiresIn = resp.expires_in || 3600;
            storeAuthSession(resp.access_token, user, expiresIn);
            resolve({ token: resp.access_token, user });
          } catch (err: any) {
            reject(new Error(err.message || 'Failed to fetch user profile with received token'));
          }
        },
        error_callback: (err) => {
          reject(new Error(err?.message || 'Google Sign-In was cancelled or failed'));
        },
      });

      tokenClient.requestAccessToken({ prompt: 'select_account' });
    } catch (err: any) {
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
