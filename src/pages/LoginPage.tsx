import React, { useState } from 'react';
import { useBookmarks } from '../context/BookmarkContext';
import { getGoogleClientId, setCustomClientId } from '../services/googleAuth';
import {
  BookmarkCheck,
  Shield,
  HardDrive,
  Sparkles,
  HelpCircle,
  Key,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { loginWithGoogle, loginWithDirectToken, isAuthenticating, loginError } = useBookmarks();

  const envClientId = getGoogleClientId();
  const [customClientIdInput, setCustomClientIdInput] = useState(envClientId);
  const [directTokenInput, setDirectTokenInput] = useState('');
  const [showAdvancedAuth, setShowAdvancedAuth] = useState(!envClientId);
  const [showSetupGuide, setShowSetupGuide] = useState(false);

  const handleSignIn = async () => {
    if (customClientIdInput.trim() && customClientIdInput !== envClientId) {
      setCustomClientId(customClientIdInput.trim());
    }
    await loginWithGoogle(customClientIdInput.trim() || undefined);
  };

  const handleDirectTokenSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (directTokenInput.trim()) {
      await loginWithDirectToken(directTokenInput.trim());
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-center items-center px-4 py-12 relative overflow-hidden">
      {/* Subtle background glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-blue-500/10 dark:bg-blue-500/5 rounded-full blur-3xl pointer-events-none" />

      <main className="w-full max-w-md relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-500/20 mb-4 animate-scale-up">
            <BookmarkCheck className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white uppercase">
            Bookmarks
          </h1>
          <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 mt-1 tracking-wider uppercase">
            Save. Organize. Find.
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 max-w-xs mx-auto">
            Your personal bookmark manager, securely stored in your own Google Drive.
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-6 sm:p-8 space-y-6">
          {loginError && (
            <div className="p-3 text-xs rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-900 leading-relaxed">
              {loginError}
            </div>
          )}

          {/* Primary Google Login Button */}
          <button
            onClick={handleSignIn}
            disabled={isAuthenticating}
            className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-semibold text-sm shadow-xs hover:bg-slate-50 dark:hover:bg-slate-700/80 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-50"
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
            <span>{isAuthenticating ? 'Signing in...' : 'Continue with Google'}</span>
          </button>

          {/* Value Propositions */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs text-slate-600 dark:text-slate-400">
            {envClientId && (
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-medium">
                <Shield className="w-4 h-4 shrink-0" />
                <span>Google OAuth 2.0 Web Client configured</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-blue-500 shrink-0" />
              <span>Direct storage in <strong>My Drive/bookmarks/bookmarks.json</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>100% private: no third-party database or trackers</span>
            </div>
          </div>

          {/* Advanced / Developer Options Toggle */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => setShowAdvancedAuth(!showAdvancedAuth)}
              className="w-full flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <span>OAuth Client ID & Access Options</span>
              {showAdvancedAuth ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showAdvancedAuth && (
              <div className="mt-4 space-y-4 text-xs">
                {/* Google Client ID config */}
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    Google OAuth Client ID
                  </label>
                  <input
                    type="text"
                    value={customClientIdInput}
                    onChange={(e) => setCustomClientIdInput(e.target.value)}
                    placeholder="xxxx-xxxx.apps.googleusercontent.com"
                    className="w-full p-2.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Defaults to VITE_GOOGLE_CLIENT_ID or your saved Client ID.
                  </p>
                </div>

                {/* Direct Google Access Token login option */}
                <form onSubmit={handleDirectTokenSignIn} className="pt-2 border-t border-slate-100 dark:border-slate-800">
                  <label className="block text-slate-700 dark:text-slate-300 font-semibold mb-1">
                    Or Enter Google OAuth Access Token
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={directTokenInput}
                      onChange={(e) => setDirectTokenInput(e.target.value)}
                      placeholder="ya29.a0Ac..."
                      className="flex-1 p-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isAuthenticating || !directTokenInput.trim()}
                      className="px-3 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold rounded-xl text-xs cursor-pointer"
                    >
                      Connect
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Useful for immediate testing without Google Cloud Console setup.
                  </p>
                </form>

                {/* Setup Guide Link */}
                <button
                  type="button"
                  onClick={() => setShowSetupGuide(!showSetupGuide)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>{showSetupGuide ? 'Hide Google Cloud Setup Guide' : 'View Google Cloud Setup Guide'}</span>
                </button>

                {showSetupGuide && (
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-2 text-[11px] text-slate-600 dark:text-slate-300">
                    <div className="font-bold text-slate-900 dark:text-white">Quick Google Cloud Setup:</div>
                    <ol className="list-decimal list-inside space-y-1">
                      <li>Go to Google Cloud Console &gt; APIs & Services</li>
                      <li>Enable <strong>Google Drive API</strong></li>
                      <li>Configure OAuth Consent Screen (External / Internal)</li>
                      <li>Create Credentials &gt; OAuth 2.0 Client ID (Web Application)</li>
                      <li>Add your app origin to <em>Authorized JavaScript origins</em></li>
                      <li>Paste Client ID above or in <code className="font-mono">.env.example</code></li>
                    </ol>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-[11px] text-slate-400 dark:text-slate-500 mt-6">
          BOOKMARKS &bull; Save. Organize. Find. &bull; Stored exclusively in Google Drive
        </p>
      </main>
    </div>
  );
};
