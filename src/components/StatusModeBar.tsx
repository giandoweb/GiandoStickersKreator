import React from 'react';
import { HardDrive, KeyRound, ShieldCheck } from 'lucide-react';
import type { AppMode, KeyTestResult, StepId } from '../types';

interface StatusModeBarProps {
  mode: AppMode;
  hasApiKey: boolean;
  keyTestResult: KeyTestResult | null;
  onJumpToKey: () => void;
  onUploadGridDirect: () => void;
  currentStep: StepId;
}

export const StatusModeBar: React.FC<StatusModeBarProps> = ({
  mode,
  hasApiKey,
  keyTestResult,
  onJumpToKey,
  onUploadGridDirect,
  currentStep,
}) => {
  const isAiActive = mode === 'ai-byok' && hasApiKey;

  return (
    <section
      aria-label="Stato e modalità di elaborazione"
      className="border-b border-white/[0.07] bg-[#101319]"
    >
      <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2.5 text-xs sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#A7B0C0]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#E5E9F0]">
            {isAiActive ? (
              <KeyRound className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
            ) : (
              <HardDrive className="h-3.5 w-3.5 text-[#F59E0B]" aria-hidden="true" />
            )}
            {isAiActive
              ? 'Modalità AI (chiave BYOK personale)'
              : 'Modalità Locale (zero crediti AI)'}
          </span>
          <span aria-hidden="true" className="text-[#4A5263]">
            ·
          </span>
          <span>
            {isAiActive
              ? keyTestResult?.valid
                ? 'Chiave verificata nel browser'
                : 'Chiave salvata solo in localStorage'
              : 'Ritaglio 3×3, trasparenza, bordo bianco ed export ZIP offline'}
          </span>
          <span aria-hidden="true" className="hidden text-[#4A5263] sm:inline">
            ·
          </span>
          <span className="hidden items-center gap-1 text-[#8A94A6] sm:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
            Nessun server intermedio
          </span>
        </div>

        <div className="flex items-center gap-4">
          {currentStep !== 1 && (
            <button
              type="button"
              onClick={onJumpToKey}
              className="whitespace-nowrap font-medium text-[#A7B0C0] underline decoration-white/20 underline-offset-4 transition-colors hover:text-[#F2F4F8] hover:decoration-[#22C55E]"
            >
              {hasApiKey ? 'Gestisci chiave AI' : 'Inserisci chiave AI'}
            </button>
          )}
          <button
            type="button"
            onClick={onUploadGridDirect}
            className="whitespace-nowrap font-medium text-[#22C55E] transition-opacity hover:opacity-85"
          >
            Carica griglia 3×3 pronta
          </button>
        </div>
      </div>
    </section>
  );
};
