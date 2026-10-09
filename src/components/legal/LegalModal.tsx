import React, { useEffect } from 'react';
import { LegalViewer } from './LegalViewer';
import { LegalDocId } from '../../data/legalPolicies';
import { X } from 'lucide-react';

interface LegalModalProps {
  isOpen: boolean;
  initialDocId?: LegalDocId;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  initialDocId = 'terms',
  onClose,
}) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 md:p-8 bg-slate-900/60 backdrop-blur-xs animate-fade-in"
    >
      <div
        onClick={onClose}
        className="fixed inset-0"
        aria-hidden="true"
      />

      <div className="relative w-full max-w-5xl z-10 animate-scale-up">
        <button
          onClick={onClose}
          aria-label="Close modal"
          className="absolute -top-3 -right-3 z-20 w-8 h-8 rounded-full bg-slate-800 text-white hover:bg-slate-700 flex items-center justify-center shadow-md cursor-pointer transition-transform hover:scale-105"
        >
          <X className="w-4 h-4" />
        </button>

        <LegalViewer
          initialDocId={initialDocId}
          onClose={onClose}
          isModal={true}
        />
      </div>
    </div>
  );
};
