import React, { useState } from 'react';
import {
  getGoogleClientId,
  setCustomClientId,
  clearCustomClientId,
  hasCustomClientId,
} from '../../services/googleAuth';
import {
  Key,
  Copy,
  Check,
  ExternalLink,
  X,
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';

interface OAuthSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OAuthSettingsModal: React.FC<OAuthSettingsModalProps> = ({ isOpen, onClose }) => {
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const vercelOrigin = 'https://book-marks-one.vercel.app';

  const [inputClientId, setInputClientId] = useState<string>(() => getGoogleClientId() || '');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!isOpen) return null;

  const handleCopy = (text: string, key: string) => {
    try {
      navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    } catch {}
  };

  const handleSave = () => {
    setCustomClientId(inputClientId.trim());
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleReset = () => {
    clearCustomClientId();
    setInputClientId(getGoogleClientId() || '');
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="oauth-settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in"
    >
      <div onClick={onClose} className="fixed inset-0" aria-hidden="true" />

      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 z-10 animate-scale-up space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 id="oauth-settings-title" className="text-base font-bold text-slate-900 dark:text-white">
                Google OAuth Setup
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Configure your Web Client ID and authorized origins.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close"
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step 1: Authorized JavaScript Origins */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            1. Authorized JavaScript Origins in Google Cloud Console
          </label>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Add both origins below under <strong>Authorized JavaScript origins</strong> in your OAuth 2.0 Web Client ID:
          </p>

          <div className="space-y-1.5 text-xs font-mono">
            {/* Current Environment Origin */}
            <div className="p-2.5 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
              <div className="truncate min-w-0">
                <span className="text-[10px] text-slate-400 block font-sans">Current Environment Origin:</span>
                <span className="text-slate-900 dark:text-white font-semibold truncate block select-all">
                  {currentOrigin}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(currentOrigin, 'current_origin')}
                className="px-2.5 py-1 bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg text-[11px] font-sans font-semibold border border-slate-200 dark:border-slate-600 shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                {copiedKey === 'current_origin' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-slate-400" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            {/* Production Vercel Origin */}
            <div className="p-2.5 bg-slate-50 dark:bg-slate-800/80 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
              <div className="truncate min-w-0">
                <span className="text-[10px] text-slate-400 block font-sans">Production Vercel Origin:</span>
                <span className="text-slate-900 dark:text-white font-semibold truncate block select-all">
                  {vercelOrigin}
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(vercelOrigin, 'vercel_origin')}
                className="px-2.5 py-1 bg-white dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-lg text-[11px] font-sans font-semibold border border-slate-200 dark:border-slate-600 shrink-0 inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                {copiedKey === 'vercel_origin' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-500" />
                    <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3 text-slate-400" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <a
            href="https://console.cloud.google.com/apis/credentials"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:underline font-semibold"
          >
            <span>Open Google Cloud Credentials Console</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Step 2: Google Client ID Input */}
        <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            2. Google OAuth Web Client ID
          </label>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Paste your Client ID (ending with <code className="font-mono">.apps.googleusercontent.com</code>):
          </p>

          <input
            type="text"
            value={inputClientId}
            onChange={(e) => setInputClientId(e.target.value)}
            placeholder="e.g. 123456789-abcdef.apps.googleusercontent.com"
            className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="text-[11px] text-slate-500">
              {hasCustomClientId() ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  Custom Client ID saved in browser storage
                </span>
              ) : (
                <span>Using environment variable default</span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {hasCustomClientId() && (
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3 py-1.5 text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer"
                >
                  Reset
                </button>
              )}
              <button
                type="button"
                onClick={handleSave}
                className="px-4 py-1.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer"
              >
                Save Client ID
              </button>
            </div>
          </div>

          {saveSuccess && (
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
              <span>Google Client ID updated successfully!</span>
            </div>
          )}
        </div>

        {/* Note on Guest mode */}
        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
          <span>
            <strong>No credentials right now?</strong> You can click <strong>Continue as Guest</strong> to use all bookmark features offline immediately on your local device without any Google configuration.
          </span>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
