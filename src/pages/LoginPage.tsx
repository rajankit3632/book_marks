import React, { useState, useEffect } from 'react';
import { useBookmarks } from '../context/BookmarkContext';
import {
  getGoogleClientId,
  ensureGisLoaded,
  isGisLoaded,
} from '../services/googleAuth';
import {
  BookmarkCheck,
  AlertCircle,
  ExternalLink,
  Copy,
  Check,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { loginWithGoogle, isAuthenticating, loginError } = useBookmarks();

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const vercelOrigin = 'https://book-marks-one.vercel.app';

  // Pre-load Google Identity Services library on page load
  useEffect(() => {
    if (!isGisLoaded()) {
      ensureGisLoaded().then((ready) => {
        console.log('[Google Auth] GIS library pre-load status:', ready);
      });
    }
  }, []);

  const handleCopy = (text: string, key: string) => {
    try {
      navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    } catch {
      // Clipboard fallback
    }
  };

  const handleSignIn = async () => {
    const clientIdToUse = getGoogleClientId();
    console.log('[LoginPage] Initiating Google Sign-In with Client ID:', clientIdToUse);
    console.log('[LoginPage] Origin making request:', currentOrigin);

    await loginWithGoogle(clientIdToUse || undefined);
  };

  const isPopupClosedError = loginError?.toLowerCase().includes('popup') || loginError?.toLowerCase().includes('origin');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-center items-center px-4 py-8 relative overflow-hidden">
      {/* Subtle background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

      <main className="w-full max-w-md relative z-10 space-y-5">
        {/* Brand Header */}
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-500/20 mb-3 animate-scale-up">
            <BookmarkCheck className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white uppercase tracking-wider">
            Bookmarks
          </h1>
          <p className="text-xs font-bold text-blue-600 dark:text-blue-400 mt-1 tracking-widest uppercase">
            Save. Organize. Find.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 max-w-sm mx-auto">
            Your personal bookmarks, saved directly in your Google Drive without intermediate databases.
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-7 space-y-4">
          {/* Detailed Error Box if error occurs */}
          {loginError && (
            <div className="p-4 text-xs rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-900 leading-relaxed space-y-3">
              <div className="font-semibold flex items-center gap-2 text-rose-900 dark:text-rose-100">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
                <span>Google Sign-In Notice</span>
              </div>
              <p className="text-rose-700 dark:text-rose-300 text-[11px]">{loginError}</p>

              {/* Actionable Origin Helper inside Error */}
              {isPopupClosedError && (
                <div className="p-3 bg-white/95 dark:bg-slate-900/95 rounded-xl border border-rose-200 dark:border-rose-900 space-y-2.5 text-[11px]">
                  <div className="font-bold text-slate-800 dark:text-slate-200">
                    How to fix &quot;Error 401: invalid_client / no registered origin&quot;:
                  </div>
                  <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                    <p>
                      1. Open{' '}
                      <a
                        href="https://console.cloud.google.com/apis/credentials"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 dark:text-blue-400 font-semibold underline inline-flex items-center gap-0.5"
                      >
                        Google Cloud Console Credentials
                        <ExternalLink className="w-2.5 h-2.5 inline" />
                      </a>
                    </p>
                    <p>2. Click your OAuth 2.0 Web Client ID.</p>
                    <p>3. Under <strong>Authorized JavaScript origins</strong>, ensure both origins below are added:</p>
                  </div>

                  {/* Origin 1: Current development / preview origin */}
                  <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                    <div className="truncate">
                      <span className="text-[10px] text-slate-400 block">Current Environment Origin:</span>
                      <span className="font-mono text-slate-800 dark:text-slate-200 text-[11px] font-semibold select-all">
                        {currentOrigin}
                      </span>
                    </div>
                    <button
                      onClick={() => handleCopy(currentOrigin, 'error_current')}
                      className="px-2 py-1 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 rounded-md font-semibold text-[10px] shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer"
                      title="Copy origin"
                    >
                      {copiedKey === 'error_current' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Origin 2: Production Vercel origin */}
                  <div className="p-2 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                    <div className="truncate">
                      <span className="text-[10px] text-slate-400 block">Production Vercel Origin:</span>
                      <span className="font-mono text-slate-800 dark:text-slate-200 text-[11px] font-semibold select-all">
                        {vercelOrigin}
                      </span>
                    </div>
                    <button
                      onClick={() => handleCopy(vercelOrigin, 'error_vercel')}
                      className="px-2 py-1 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 rounded-md font-semibold text-[10px] shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer"
                      title="Copy origin"
                    >
                      {copiedKey === 'error_vercel' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-[10px] text-slate-500 italic">
                    Note: Changes in Google Cloud Console typically take 2 to 5 minutes to propagate.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Primary Google Login Button */}
          <button
            onClick={handleSignIn}
            disabled={isAuthenticating}
            className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold text-sm shadow-xs hover:bg-slate-50 dark:hover:bg-slate-750 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50"
          >
            {/* Official Google SVG Icon */}
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
            <span>{isAuthenticating ? 'Connecting to Google...' : 'Continue with Google'}</span>
          </button>
        </div>

        {/* Footer */}
        <p className="text-center text-[11px] text-slate-400 dark:text-slate-500">
          BOOKMARKS &bull; Save. Organize. Find. &bull; Stored exclusively in Google Drive
        </p>
      </main>
    </div>
  );
};
