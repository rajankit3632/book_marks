import React, { useState, useEffect } from 'react';
import {
  LegalDocId,
  LEGAL_DOCUMENTS,
  SUPPORT_EMAIL_CONFIG,
} from '../../data/legalPolicies';
import {
  FileText,
  Shield,
  Cookie,
  AlertTriangle,
  CheckCircle,
  Mail,
  Printer,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';

interface LegalViewerProps {
  initialDocId?: LegalDocId;
  onClose?: () => void;
  onDocChange?: (docId: LegalDocId) => void;
  isModal?: boolean;
}

export const LegalViewer: React.FC<LegalViewerProps> = ({
  initialDocId = 'terms',
  onClose,
  onDocChange,
  isModal = false,
}) => {
  const [activeDocId, setActiveDocId] = useState<LegalDocId>(initialDocId);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    setActiveDocId(initialDocId);
  }, [initialDocId]);

  const handleSelectDoc = (docId: LegalDocId) => {
    setActiveDocId(docId);
    onDocChange?.(docId);
  };

  const doc = LEGAL_DOCUMENTS[activeDocId] || LEGAL_DOCUMENTS.terms;

  const handlePrint = () => {
    window.print();
  };

  const handleCopyEmail = () => {
    try {
      navigator.clipboard.writeText(SUPPORT_EMAIL_CONFIG);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2500);
    } catch {}
  };

  const navItems: { id: LegalDocId; label: string; icon: React.ReactNode }[] = [
    { id: 'terms', label: 'Terms & Conditions', icon: <FileText className="w-4 h-4" /> },
    { id: 'privacy', label: 'Privacy Policy', icon: <Shield className="w-4 h-4" /> },
    { id: 'cookies', label: 'Cookie Policy', icon: <Cookie className="w-4 h-4" /> },
    { id: 'disclaimer', label: 'Disclaimer', icon: <AlertTriangle className="w-4 h-4" /> },
    { id: 'acceptable-use', label: 'Acceptable Use', icon: <CheckCircle className="w-4 h-4" /> },
    { id: 'contact', label: 'Contact & Support', icon: <Mail className="w-4 h-4" /> },
  ];

  return (
    <div className="flex flex-col md:flex-row min-h-[500px] max-h-[85vh] bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-xl">
      {/* Left Sidebar: Document Tabs */}
      <aside className="w-full md:w-64 shrink-0 bg-slate-50 dark:bg-slate-950/60 border-b md:border-b-0 md:border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between">
        <div>
          <div className="px-2 pb-3 mb-2 border-b border-slate-200 dark:border-slate-800">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Legal & Compliance
            </span>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              BOOKMARKS v1.0.0
            </p>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const active = activeDocId === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleSelectDoc(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold rounded-xl text-left transition-colors cursor-pointer ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <span className={active ? 'text-white' : 'text-slate-500 dark:text-slate-400'}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Support quick contact chip */}
        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-1.5 px-1">
          <div className="font-semibold text-slate-700 dark:text-slate-300">Need Assistance?</div>
          <p className="text-[10px] leading-relaxed">
            Reach our verified support desk for inquiries or issues.
          </p>
          <button
            onClick={handleCopyEmail}
            className="w-full flex items-center justify-between px-2 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-mono text-slate-700 dark:text-slate-300 hover:border-blue-400 transition-colors cursor-pointer"
            title="Copy support email"
          >
            <span className="truncate">{SUPPORT_EMAIL_CONFIG}</span>
            {copiedEmail ? (
              <Check className="w-3 h-3 text-emerald-500 shrink-0 ml-1" />
            ) : (
              <Copy className="w-3 h-3 text-slate-400 shrink-0 ml-1" />
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-white dark:bg-slate-900">
        {/* Header bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-white dark:bg-slate-900 sticky top-0 z-10">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
              {doc.title}
            </h2>
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <span>Last updated: {doc.lastUpdated}</span>
              <span>&bull;</span>
              <span>Version 1.0.0</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handlePrint}
              aria-label="Print document"
              title="Print document"
              className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
            </button>
            {isModal && onClose && (
              <button
                onClick={onClose}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              >
                Done
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 italic">
            {doc.subtitle}
          </p>

          {doc.sections.map((sec, sIdx) => (
            <section
              key={sIdx}
              className="space-y-3 pb-5 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0"
            >
              <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {sec.heading}
              </h3>

              {Array.isArray(sec.content) ? (
                sec.content.map((p, pIdx) => (
                  <p key={pIdx} className="text-xs sm:text-sm">
                    {p}
                  </p>
                ))
              ) : (
                <p className="text-xs sm:text-sm">{sec.content}</p>
              )}

              {sec.subsections && sec.subsections.length > 0 && (
                <div className="space-y-3 pl-2 sm:pl-3 border-l-2 border-slate-200 dark:border-slate-700 mt-3">
                  {sec.subsections.map((sub, subIdx) => (
                    <div key={subIdx} className="space-y-1.5">
                      <h4 className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-200">
                        {sub.title}
                      </h4>
                      {Array.isArray(sub.content) ? (
                        sub.content.map((subP, subPIdx) => (
                          <p
                            key={subPIdx}
                            className="text-xs text-slate-600 dark:text-slate-400 leading-normal"
                          >
                            {subP}
                          </p>
                        ))
                      ) : (
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {sub.content}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}

          {/* Document Footer note */}
          <div className="pt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <div className="font-semibold text-slate-700 dark:text-slate-300">
              Official Policy Archive
            </div>
            <p>
              This document is the official policy of BOOKMARKS. Questions regarding these guidelines may be directed to{' '}
              <a
                href={`mailto:${SUPPORT_EMAIL_CONFIG}`}
                className="text-blue-600 dark:text-blue-400 underline font-medium"
              >
                {SUPPORT_EMAIL_CONFIG}
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
