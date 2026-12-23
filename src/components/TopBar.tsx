import React from 'react';
import { Check, Share2 } from 'lucide-react';
import type { StepId } from '../types';

interface TopBarProps {
  currentStep: StepId;
  onSelectStep: (step: StepId) => void;
  hasGrid: boolean;
  hasStickers: boolean;
  onOpenImportModal: () => void;
}

const STEPS: Array<{ id: StepId; label: string; shortLabel: string }> = [
  { id: 1, label: '1. Chiave & Foto', shortLabel: '1. Foto' },
  { id: 2, label: '2. Stile & Griglia', shortLabel: '2. Griglia' },
  { id: 3, label: '3. Ritaglio', shortLabel: '3. Ritaglio' },
  { id: 4, label: '4. Export', shortLabel: '4. Export' },
];

export const TopBar: React.FC<TopBarProps> = ({
  currentStep,
  onSelectStep,
  hasGrid,
  hasStickers,
  onOpenImportModal,
}) => {
  const canNavigate = (id: StepId) => {
    if (id === 1 || id === 2) return true;
    if (id === 3) return hasStickers || hasGrid;
    if (id === 4) return hasStickers;
    return false;
  };

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0C0E12]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Single brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectStep(1)}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-left text-lg font-semibold tracking-tight text-[#F2F4F8] transition-opacity hover:opacity-90"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="2" y="2" width="5.5" height="5.5" rx="1.2" fill="#22C55E" />
            <rect x="9.25" y="2" width="5.5" height="5.5" rx="1.2" fill="#F2F4F8" fillOpacity="0.85" />
            <rect x="16.5" y="2" width="5.5" height="5.5" rx="1.2" fill="#F2F4F8" fillOpacity="0.4" />
            <rect x="2" y="9.25" width="5.5" height="5.5" rx="1.2" fill="#F2F4F8" fillOpacity="0.4" />
            <rect x="9.25" y="9.25" width="5.5" height="5.5" rx="1.2" fill="#22C55E" />
            <rect x="16.5" y="9.25" width="5.5" height="5.5" rx="1.2" fill="#F2F4F8" fillOpacity="0.85" />
            <rect x="2" y="16.5" width="5.5" height="5.5" rx="1.2" fill="#F2F4F8" fillOpacity="0.85" />
            <rect x="9.25" y="16.5" width="5.5" height="5.5" rx="1.2" fill="#F2F4F8" fillOpacity="0.4" />
            <rect x="16.5" y="16.5" width="5.5" height="5.5" rx="1.2" fill="#22C55E" />
          </svg>
          <span>StickerGrid WA</span>
        </button>

        {/* Zone 2: Clean single-line stepper links */}
        <nav
          aria-label="Passaggi creazione sticker"
          className="hidden items-center gap-1 md:flex lg:gap-2"
        >
          {STEPS.map((step) => {
            const active = currentStep === step.id;
            const completed = currentStep > step.id && canNavigate(step.id);
            const enabled = canNavigate(step.id);
            return (
              <button
                key={step.id}
                type="button"
                disabled={!enabled}
                onClick={() => enabled && onSelectStep(step.id)}
                className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'text-[#F2F4F8]'
                    : enabled
                    ? 'text-[#9BA3B4] hover:text-[#F2F4F8]'
                    : 'cursor-not-allowed text-[#51596B]'
                }`}
              >
                {completed && (
                  <Check className="h-3.5 w-3.5 shrink-0 text-[#22C55E]" aria-hidden="true" />
                )}
                <span>{step.label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 -bottom-[11px] h-[2px] bg-[#22C55E]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={onOpenImportModal}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#22C55E] px-4 py-2 text-sm font-semibold text-[#061A0E] transition-colors hover:bg-[#1FB255]"
        >
          <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Importa su WA</span>
          <span className="sm:hidden">Importa</span>
        </button>
      </div>

      {/* Compact mobile stepper row */}
      <nav
        aria-label="Passaggi creazione sticker mobile"
        className="flex items-center justify-between border-t border-white/[0.06] px-2 py-1 md:hidden"
      >
        {STEPS.map((step) => {
          const active = currentStep === step.id;
          const enabled = canNavigate(step.id);
          return (
            <button
              key={step.id}
              type="button"
              disabled={!enabled}
              onClick={() => enabled && onSelectStep(step.id)}
              className={`min-h-[36px] flex-1 whitespace-nowrap px-1.5 text-center text-xs font-medium transition-colors ${
                active
                  ? 'text-[#22C55E]'
                  : enabled
                  ? 'text-[#9BA3B4]'
                  : 'cursor-not-allowed text-[#4A5263]'
              }`}
            >
              {step.shortLabel}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
