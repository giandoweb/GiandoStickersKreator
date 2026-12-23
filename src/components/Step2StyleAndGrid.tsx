import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Grid3x3,
  Loader2,
  Scissors,
  Sparkles,
  Upload,
} from 'lucide-react';
import { DEMO_ASSETS, EXPRESSION_PACKS, STICKER_STYLES } from '../data/presets';
import { fileToDataUrl } from '../lib/imageProcessor';

interface Step2StyleAndGridProps {
  sourcePhotoUrl: string | null;
  hasApiKey: boolean;
  selectedStyleId: string;
  onSelectStyle: (id: string) => void;
  selectedPackId: string;
  onSelectPack: (id: string) => void;
  customPrompt: string;
  onChangeCustomPrompt: (value: string) => void;
  gridBgHex: '#ffffff' | '#00ff00';
  onChangeGridBgHex: (hex: '#ffffff' | '#00ff00') => void;
  gridImageUrl: string | null;
  gridSourceLabel: string;
  outerInsetPct: number;
  onChangeOuterInsetPct: (v: number) => void;
  gutterTrimPct: number;
  onChangeGutterTrimPct: (v: number) => void;
  isGenerating: boolean;
  generationError: string | null;
  onGenerateWithAi: () => Promise<void>;
  onUploadReadyGrid: (url: string, name: string) => void;
  onSelectDemoGrid: (demoId: string) => void;
  onSliceAndContinue: () => Promise<void>;
  isSlicing: boolean;
  onBack: () => void;
}

export const Step2StyleAndGrid: React.FC<Step2StyleAndGridProps> = ({
  sourcePhotoUrl,
  hasApiKey,
  selectedStyleId,
  onSelectStyle,
  selectedPackId,
  onSelectPack,
  customPrompt,
  onChangeCustomPrompt,
  gridBgHex,
  onChangeGridBgHex,
  gridImageUrl,
  gridSourceLabel,
  outerInsetPct,
  onChangeOuterInsetPct,
  gutterTrimPct,
  onChangeGutterTrimPct,
  isGenerating,
  generationError,
  onGenerateWithAi,
  onUploadReadyGrid,
  onSelectDemoGrid,
  onSliceAndContinue,
  isSlicing,
  onBack,
}) => {
  const [showGuides, setShowGuides] = useState(true);
  const gridInputRef = useRef<HTMLInputElement>(null);

  const selectedPack =
    EXPRESSION_PACKS.find((p) => p.id === selectedPackId) ?? EXPRESSION_PACKS[0];

  const handleReadyGridFile = async (file: File) => {
    try {
      const url = await fileToDataUrl(file);
      onUploadReadyGrid(url, file.name);
    } catch {
      // Handled upstream
    }
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F2F4F8] sm:text-3xl">
            Stile & Griglia 3×3
          </h1>
          <p className="mt-1 text-sm text-[#A7B0C0]">
            Scegli stile grafico ed espressioni per generare 9 sticker in una singola immagine quadrata, oppure carica una griglia pronta.
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A7B0C0] transition-colors hover:text-[#F2F4F8]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Torna a Chiave & Foto
        </button>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Left: Style, Pack & Custom Prompt Controls */}
        <div className="space-y-6 lg:col-span-6">
          {/* Style Selector (8 presets) */}
          <div className="rounded-xl border border-white/[0.08] bg-[#14171D] p-5">
            <h2 className="mb-3.5 text-base font-semibold text-[#F2F4F8]">
              1. Stile artistico
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {STICKER_STYLES.map((style) => {
                const active = style.id === selectedStyleId;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => onSelectStyle(style.id)}
                    className={`flex flex-col rounded-lg border p-3 text-left transition-colors ${
                      active
                        ? 'border-[#22C55E] bg-[#22C55E]/[0.08]'
                        : 'border-white/[0.08] bg-[#0F1218] hover:border-white/20'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1" aria-hidden="true">
                        {style.swatches.map((hex, i) => (
                          <span
                            key={i}
                            className="h-3 w-3 rounded-sm border border-white/10"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                      {active && (
                        <span className="text-[11px] font-medium text-[#22C55E]">
                          Attivo
                        </span>
                      )}
                    </div>
                    <span className="text-sm font-semibold text-[#F2F4F8]">
                      {style.name}
                    </span>
                    <span className="mt-0.5 text-xs text-[#8F98A9]">
                      {style.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Expression Pack Selector */}
          <div className="rounded-xl border border-white/[0.08] bg-[#14171D] p-5">
            <h2 className="mb-3.5 text-base font-semibold text-[#F2F4F8]">
              2. Pack di 9 espressioni
            </h2>
            <div className="space-y-2">
              {EXPRESSION_PACKS.map((pack) => {
                const active = pack.id === selectedPackId;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => onSelectPack(pack.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#22C55E] bg-[#22C55E]/[0.08]'
                        : 'border-white/[0.08] bg-[#0F1218] hover:border-white/20'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F2F4F8]">
                        {pack.name}
                      </p>
                      <p className="truncate text-xs text-[#8F98A9]">
                        {pack.description}
                      </p>
                    </div>
                    <span className="shrink-0 text-base tracking-tight" aria-hidden="true">
                      {pack.items.slice(0, 3).map((i) => i.emoji).join('')}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Quiet preview of the 9 labels inside selected pack */}
            <div className="mt-3.5 border-t border-white/[0.07] pt-3">
              <p className="mb-2 text-xs text-[#8F98A9]">
                Le 9 scene previste in griglia:
              </p>
              <div className="grid grid-cols-3 gap-x-3 gap-y-1 text-xs text-[#CBD2DF]">
                {selectedPack.items.map((item) => (
                  <span key={item.index} className="truncate">
                    <span className="mr-1 font-mono text-[#6E7789]">
                      {item.index + 1}.
                    </span>
                    {item.label}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Custom prompt + Background color + Generate button */}
          <div className="rounded-xl border border-white/[0.08] bg-[#14171D] p-5">
            <label
              htmlFor="custom-prompt-input"
              className="mb-1.5 block text-sm font-semibold text-[#F2F4F8]"
            >
              3. Dettagli aggiuntivi (opzionale)
            </label>
            <textarea
              id="custom-prompt-input"
              rows={2}
              value={customPrompt}
              onChange={(e) => onChangeCustomPrompt(e.target.value)}
              placeholder="Es. aggiungi occhiali da sole scuri, cappello da chef o brevi battute in italiano"
              className="w-full rounded-lg border border-white/12 bg-[#0C0E12] px-3.5 py-2.5 text-sm text-[#F2F4F8] placeholder:text-[#5B6376] focus:border-[#22C55E] focus:outline-none"
            />

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#CBD2DF]">
                Sfondo griglia (per scontorno pulito)
              </span>
              <div className="inline-flex rounded-lg bg-[#0C0E12] p-1">
                <button
                  type="button"
                  onClick={() => onChangeGridBgHex('#ffffff')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    gridBgHex === '#ffffff'
                      ? 'bg-[#22C55E] text-[#061A0E]'
                      : 'text-[#9BA3B4] hover:text-[#F2F4F8]'
                  }`}
                >
                  Bianco puro
                </button>
                <button
                  type="button"
                  onClick={() => onChangeGridBgHex('#00ff00')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    gridBgHex === '#00ff00'
                      ? 'bg-[#22C55E] text-[#061A0E]'
                      : 'text-[#9BA3B4] hover:text-[#F2F4F8]'
                  }`}
                >
                  Chroma verde
                </button>
              </div>
            </div>

            {generationError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-3 text-sm text-red-100"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                <div>
                  <p className="leading-snug">{generationError}</p>
                  <button
                    type="button"
                    onClick={() => gridInputRef.current?.click()}
                    className="mt-1.5 text-xs font-semibold text-[#22C55E] underline underline-offset-4"
                  >
                    Carica invece una griglia 3×3 in Modalità Locale
                  </button>
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                disabled={isGenerating || !hasApiKey || !sourcePhotoUrl}
                onClick={() => void onGenerateWithAi()}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2.5 text-sm font-semibold text-[#061A0E] transition-colors hover:bg-[#1FB255] disabled:cursor-not-allowed disabled:bg-[#24332A] disabled:text-[#7D9C89]"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Generazione 3×3 in corso…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Genera griglia 3×3 con AI
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => gridInputRef.current?.click()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/12 bg-[#1C2029] px-4 py-2.5 text-sm font-medium text-[#E5E9F0] transition-colors hover:bg-[#252A36]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Carica griglia
              </button>
            </div>

            {(!hasApiKey || !sourcePhotoUrl) && (
              <p className="mt-2.5 text-xs text-[#8F98A9]">
                {!hasApiKey && !sourcePhotoUrl
                  ? 'Per generare con AI inserisci la tua Gemini API Key e carica una foto nello Step 1. In alternativa usa le griglie demo a destra.'
                  : !hasApiKey
                  ? 'Nessuna chiave AI configurata: la generazione AI è disattivata. Usa “Carica griglia” o le demo in Modalità Locale.'
                  : 'Carica una foto di riferimento nello Step 1 per generare sticker coerenti con il soggetto.'}
              </p>
            )}
          </div>
        </div>

        {/* Right: 3x3 Grid Preview & Slicer Guide */}
        <div className="lg:sticky lg:top-24 lg:col-span-6">
          <div className="rounded-xl border border-white/[0.08] bg-[#14171D] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-[#F2F4F8]">
                  Anteprima Griglia 3×3
                </h2>
                <p className="truncate text-xs text-[#8F98A9]">
                  {gridImageUrl
                    ? gridSourceLabel || 'Griglia caricata'
                    : 'Nessuna griglia generata o caricata'}
                </p>
              </div>
              {gridImageUrl && (
                <button
                  type="button"
                  onClick={() => setShowGuides((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-2.5 py-1 text-xs font-medium text-[#C5CCD9] transition-colors hover:border-white/25 hover:text-[#F2F4F8]"
                >
                  <Grid3x3 className="h-3.5 w-3.5" aria-hidden="true" />
                  {showGuides ? 'Nascondi guide' : 'Mostra guide'}
                </button>
              )}
            </div>

            {gridImageUrl ? (
              <>
                <div className="relative mx-auto aspect-square w-full max-w-[540px] overflow-hidden rounded-lg border border-white/10 bg-white">
                  <img
                    src={gridImageUrl}
                    alt="Griglia 3x3 sticker"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                  {showGuides && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3"
                      style={{ padding: `${outerInsetPct}%` }}
                    >
                      {Array.from({ length: 9 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="relative"
                          style={{ padding: `${gutterTrimPct}%` }}
                        >
                          <div className="h-full w-full border border-dashed border-[#22C55E]/90 bg-[#22C55E]/[0.05]">
                            <span className="absolute left-1.5 top-1.5 rounded bg-[#0C0E12]/80 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#F2F4F8]">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Slicing inset controls */}
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-[#CBD2DF]">Margine esterno</span>
                      <span className="font-mono tabular-nums text-[#9BA3B4]">
                        {outerInsetPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={8}
                      step={0.5}
                      value={outerInsetPct}
                      onChange={(e) => onChangeOuterInsetPct(Number(e.target.value))}
                      className="studio-slider w-full"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-[#CBD2DF]">Taglio interno cella</span>
                      <span className="font-mono tabular-nums text-[#9BA3B4]">
                        {gutterTrimPct}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={10}
                      step={0.5}
                      value={gutterTrimPct}
                      onChange={(e) => onChangeGutterTrimPct(Number(e.target.value))}
                      className="studio-slider w-full"
                    />
                  </div>
                </div>

                <div className="mt-5">
                  <button
                    type="button"
                    disabled={isSlicing}
                    onClick={() => void onSliceAndContinue()}
                    className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#22C55E] px-5 py-2.5 text-sm font-semibold text-[#061A0E] transition-colors hover:bg-[#1FB255] disabled:opacity-60"
                  >
                    {isSlicing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Ritaglio e scontorno in corso…
                      </>
                    ) : (
                      <>
                        <Scissors className="h-4 w-4" aria-hidden="true" />
                        Ritaglia in 9 sticker trasparenti
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <div className="flex aspect-square flex-col items-center justify-center rounded-lg border border-dashed border-white/15 bg-[#0F1218] p-8 text-center">
                {isGenerating ? (
                  <>
                    <Loader2 className="mb-3 h-10 w-10 animate-spin text-[#22C55E]" aria-hidden="true" />
                    <p className="text-base font-medium text-[#F2F4F8]">
                      Sto creando la griglia 3×3…
                    </p>
                    <p className="mt-1.5 max-w-xs text-sm text-[#8F98A9]">
                      La generazione di 9 sticker coerenti richiede in genere 15–35 secondi.
                    </p>
                  </>
                ) : (
                  <>
                    <Grid3x3 className="mb-3 h-10 w-10 text-[#4F586A]" aria-hidden="true" />
                    <p className="text-base font-medium text-[#F2F4F8]">
                      Qui apparirà la tua griglia 3×3
                    </p>
                    <p className="mt-1.5 max-w-sm text-sm text-[#8F98A9]">
                      Genera con AI usando la tua chiave oppure prova subito una griglia demo in Modalità Locale.
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                      {DEMO_ASSETS.demoGrids.map((demo) => (
                        <button
                          key={demo.id}
                          type="button"
                          onClick={() => onSelectDemoGrid(demo.id)}
                          className="rounded-lg border border-white/12 bg-[#1C2029] px-3.5 py-2 text-xs font-medium text-[#E5E9F0] transition-colors hover:border-[#22C55E]/50 hover:bg-[#252A36]"
                        >
                          Prova: {demo.title}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            <input
              ref={gridInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleReadyGridFile(file);
                e.target.value = '';
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
