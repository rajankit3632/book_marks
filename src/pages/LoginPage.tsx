import React, { useState, useEffect } from 'react';
import { useBookmarks } from '../context/BookmarkContext';
import {
  getGoogleClientId,
  ensureGisLoaded,
  isGisLoaded,
} from '../services/googleAuth';
import { LegalModal } from '../components/legal/LegalModal';
import { LegalDocId } from '../data/legalPolicies';
import {
  BookmarkCheck,
  AlertCircle,
  ExternalLink,
  Copy,
  Check,
  User,
  Shield,
  Sun,
  Moon,
  Lock,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const {
    loginWithGoogle,
    loginAsGuest,
    isAuthenticating,
    loginError,
    themeMode,
    isDark,
    toggleTheme,
    hasAcceptedConsent,
    acceptConsent,
  } = useBookmarks();

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [agreeChecked, setAgreeChecked] = useState<boolean>(() => hasAcceptedConsent);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocId>('terms');
  const [consentWarning, setConsentWarning] = useState(false);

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

  const handleOpenDoc = (docId: LegalDocId) => {
    setActiveLegalDoc(docId);
    setLegalModalOpen(true);
  };

  const handleSignIn = async () => {
    if (!agreeChecked && !hasAcceptedConsent) {
      setConsentWarning(true);
      return;
    }
    setConsentWarning(false);
    acceptConsent();

    const clientIdToUse = getGoogleClientId();
    await loginWithGoogle(clientIdToUse || undefined);
  };

  const handleGuestSignIn = () => {
    if (!agreeChecked && !hasAcceptedConsent) {
      setConsentWarning(true);
      return;
    }
    setConsentWarning(false);
    acceptConsent();
    loginAsGuest();
  };

  const isOAuthConfigError =
    loginError?.toLowerCase().includes('popup') ||
    loginError?.toLowerCase().includes('origin') ||
    loginError?.toLowerCase().includes('verification') ||
    loginError?.toLowerCase().includes('denied') ||
    loginError?.toLowerCase().includes('blocked');

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between items-center px-4 py-6 relative overflow-hidden">
      {/* Top Bar with Theme Toggle */}
      <header className="w-full max-w-4xl flex items-center justify-between z-20">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
            <BookmarkCheck className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm tracking-tight uppercase">BOOKMARKS</span>
        </div>

        <button
          onClick={toggleTheme}
          type="button"
          aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs transition-colors cursor-pointer"
        >
          {isDark ? (
            <Moon className="w-4 h-4 text-amber-300 fill-amber-300/30" />
          ) : (
            <Sun className="w-4 h-4 text-amber-500 fill-amber-500/30" />
          )}
        </button>
      </header>

      {/* Subtle background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Center Main Card */}
      <main className="w-full max-w-md relative z-10 space-y-5 my-auto py-4">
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
            Your personal bookmarks, saved directly in your Google Drive or locally on this device.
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

              {/* Actionable OAuth Configuration Helper inside Error */}
              {isOAuthConfigError && (
                <div className="p-3 bg-white/95 dark:bg-slate-900/95 rounded-xl border border-rose-200 dark:border-rose-900 space-y-2.5 text-[11px]">
                  <div className="font-bold text-slate-800 dark:text-slate-200">
                    Troubleshooting Google Sign-In in Google Cloud Console:
                  </div>
                  <div className="space-y-1.5 text-slate-600 dark:text-slate-300">
                    <p>
                      <strong>If Google showed &quot;Access blocked: has not completed the Google verification process&quot;:</strong>{' '}
                      Open{' '}
                      <a
                        href="https://console.cloud.google.com/auth/audience"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 dark:text-blue-400 font-semibold underline inline-flex items-center gap-0.5"
                      >
                        Google Auth Platform &rarr; Audience
                        <ExternalLink className="w-2.5 h-2.5 inline" />
                      </a>{' '}
                      and either publish the app from <strong>Testing</strong> to <strong>In production</strong> (all requested scopes are non-sensitive) or add the user under <strong>Test users</strong>.
                    </p>
                    <p>
                      <strong>If Google showed &quot;Error 401: invalid_client / origin_mismatch&quot;:</strong>{' '}
                      Open{' '}
                      <a
                        href="https://console.cloud.google.com/apis/credentials"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-600 dark:text-blue-400 font-semibold underline inline-flex items-center gap-0.5"
                      >
                        Credentials
                        <ExternalLink className="w-2.5 h-2.5 inline" />
                      </a>{' '}
                      &rarr; your OAuth 2.0 Web Client ID &rarr; add these under <strong>Authorized JavaScript origins</strong>:
                    </p>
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

          {/* Separator OR */}
          <div className="relative flex items-center justify-center my-3">
            <div className="border-t border-slate-200 dark:border-slate-800 w-full" />
            <span className="bg-white dark:bg-slate-900 px-3 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest absolute">
              OR
            </span>
          </div>

          {/* Continue as Guest Button (Requirement 1 & 3) */}
          <button
            onClick={handleGuestSignIn}
            disabled={isAuthenticating}
            type="button"
            className="w-full flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-sm shadow-xs active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50"
          >
            <User className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>Continue as Guest</span>
          </button>

          {/* Consent Checkbox & Legal Notice (Section 2) */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
            <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-600 dark:text-slate-400 select-none">
              <input
                type="checkbox"
                checked={agreeChecked}
                onChange={(e) => {
                  setAgreeChecked(e.target.checked);
                  if (e.target.checked) {
                    setConsentWarning(false);
                    acceptConsent();
                  }
                }}
                className="mt-0.5 w-4 h-4 text-blue-600 rounded border-slate-300 dark:border-slate-700 focus:ring-blue-500/20 cursor-pointer"
              />
              <span className="leading-snug">
                I agree to the{' '}
                <a
                  href="/terms"
                  onClick={(e) => {
                    e.preventDefault();
                    handleOpenDoc('terms');
                  }}
                  className="text-blue-600 dark:text-blue-400 font-semibold hover:underline inline cursor-pointer"
                >
                  Terms and Conditions
                </a>{' '}
                and{' '}
                <a
                  href="/privacy"
                  onClick={(e) => {
                    e.preventDefault();
                    handleOpenDoc('privacy');
                  }}
                  className="text-blue-600 dark:text-blue-400 font-semibold hover:underline inline cursor-pointer"
                >
                  Privacy Policy
                </a>
                .
              </span>
            </label>

            {consentWarning && (
              <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900 text-[11px] flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>Please acknowledge the Terms and Privacy Policy to continue.</span>
              </div>
            )}

            <p className="text-[11px] text-slate-400 dark:text-slate-500 text-center leading-normal">
              By signing in or continuing as a guest, your bookmarks are stored safely without third-party tracking.
            </p>
          </div>
        </div>

        {/* Feature badges */}
        <div className="grid grid-cols-2 gap-2 text-center text-[11px] text-slate-500 dark:text-slate-400">
          <div className="p-2 rounded-xl bg-white/70 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 flex items-center justify-center gap-1.5">
            <Lock className="w-3 h-3 text-emerald-500" />
            <span>Private Google Drive</span>
          </div>
          <div className="p-2 rounded-xl bg-white/70 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60 flex items-center justify-center gap-1.5">
            <Shield className="w-3 h-3 text-blue-500" />
            <span>Local Device Guest Mode</span>
          </div>
        </div>
      </main>

      {/* Footer with Links to all 6 Legal & Support Pages */}
      <footer className="w-full max-w-2xl text-center z-10 pt-4 pb-2 space-y-2">
        <nav aria-label="Footer legal links" className="flex items-center flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <a
            href="/terms"
            onClick={(e) => {
              e.preventDefault();
              handleOpenDoc('terms');
            }}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            Terms
          </a>
          <span>&bull;</span>
          <a
            href="/privacy"
            onClick={(e) => {
              e.preventDefault();
              handleOpenDoc('privacy');
            }}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            Privacy Policy
          </a>
          <span>&bull;</span>
          <a
            href="/cookies"
            onClick={(e) => {
              e.preventDefault();
              handleOpenDoc('cookies');
            }}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            Cookies
          </a>
          <span>&bull;</span>
          <a
            href="/disclaimer"
            onClick={(e) => {
              e.preventDefault();
              handleOpenDoc('disclaimer');
            }}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            Disclaimer
          </a>
          <span>&bull;</span>
          <a
            href="/acceptable-use"
            onClick={(e) => {
              e.preventDefault();
              handleOpenDoc('acceptable-use');
            }}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            Acceptable Use
          </a>
          <span>&bull;</span>
          <a
            href="/contact"
            onClick={(e) => {
              e.preventDefault();
              handleOpenDoc('contact');
            }}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer font-medium text-slate-700 dark:text-slate-300"
          >
            Support
          </a>
        </nav>

        <p className="text-[11px] text-slate-400 dark:text-slate-500">
          &copy; {new Date().getFullYear()} BOOKMARKS &bull; Save. Organize. Find. &bull; Stored in Google Drive or local device
        </p>
      </footer>

      {/* Accessible Legal Document Modal */}
      <LegalModal
        isOpen={legalModalOpen}
        initialDocId={activeLegalDoc}
        onClose={() => setLegalModalOpen(false)}
      />
    </div>
  );
};
