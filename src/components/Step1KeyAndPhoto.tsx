import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Eye,
  EyeOff,
  Grid3x3,
  ImagePlus,
  KeyRound,
  Loader2,
  Lock,
  Trash2,
  Upload,
} from 'lucide-react';
import { DEMO_ASSETS } from '../data/presets';
import type { GeminiImageModel, KeyTestResult } from '../types';
import { fileToDataUrl, urlToDataUrl } from '../lib/imageProcessor';

interface Step1KeyAndPhotoProps {
  sourcePhotoUrl: string | null;
  sourcePhotoName: string;
  onSetSourcePhoto: (url: string, name: string) => void;
  onClearSourcePhoto: () => void;
  onUploadReadyGrid: (gridUrl: string, name: string) => void;
  onSelectDemoGrid: (demoId: string) => void;
  apiKey: string;
  onSaveApiKey: (key: string) => void;
  onClearApiKey: () => void;
  model: GeminiImageModel;
  onChangeModel: (model: GeminiImageModel) => void;
  onTestKey: (keyToTest: string) => Promise<void>;
  isTestingKey: boolean;
  keyTestResult: KeyTestResult | null;
  onContinue: () => void;
}

export const Step1KeyAndPhoto: React.FC<Step1KeyAndPhotoProps> = ({
  sourcePhotoUrl,
  sourcePhotoName,
  onSetSourcePhoto,
  onClearSourcePhoto,
  onUploadReadyGrid,
  onSelectDemoGrid,
  apiKey,
  onSaveApiKey,
  onClearApiKey,
  model,
  onChangeModel,
  onTestKey,
  isTestingKey,
  keyTestResult,
  onContinue,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const gridInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [keyDraft, setKeyDraft] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [keySavedFlash, setKeySavedFlash] = useState(false);

  const validateAndLoadFile = async (
    file: File,
    target: 'photo' | 'grid'
  ) => {
    setUploadError(null);
    const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      setUploadError('Formato non supportato. Carica un file JPG, PNG o WEBP.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setUploadError('File troppo pesante (massimo 15 MB).');
      return;
    }
    try {
      const dataUrl = await fileToDataUrl(file);
      if (target === 'photo') {
        onSetSourcePhoto(dataUrl, file.name);
      } else {
        onUploadReadyGrid(dataUrl, file.name);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Errore nel caricamento.');
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void validateAndLoadFile(file, 'photo');
    }
  };

  const handleSaveKeyClick = () => {
    onSaveApiKey(keyDraft.trim());
    setKeySavedFlash(true);
    setTimeout(() => setKeySavedFlash(false), 1800);
  };

  const handleClearKeyClick = () => {
    setKeyDraft('');
    onClearApiKey();
  };

  const handleUseSamplePortrait = async () => {
    setUploadError(null);
    try {
      const dataUrl = await urlToDataUrl(DEMO_ASSETS.samplePortrait.url);
      onSetSourcePhoto(dataUrl, DEMO_ASSETS.samplePortrait.name);
    } catch {
      setUploadError('Impossibile caricare la foto di esempio.');
    }
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      {/* Compact studio header */}
      <div className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight text-[#F2F4F8] sm:text-4xl">
          Crea il tuo pacchetto da 9 sticker per WhatsApp
        </h1>
        <p className="mt-2.5 text-base leading-relaxed text-[#A7B0C0]">
          Carica una foto per generare una griglia 3×3 con la tua Gemini API Key personale, oppure
          carica direttamente una griglia già pronta per ritagliarla ed esportarla gratis in locale.
        </p>
      </div>

      {/* Main balanced 2-column split */}
      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Column 1: Photo Upload + Ready 3x3 grid shortcut */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-white/[0.08] bg-[#14171D] p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-semibold text-[#F2F4F8]">
                  Foto di partenza
                </h2>
                <p className="text-sm text-[#8F98A9]">
                  JPG, PNG o WEBP · Un volto ben illuminato migliora la coerenza dei 9 sticker
                </p>
              </div>
              {sourcePhotoUrl && (
                <button
                  type="button"
                  onClick={onClearSourcePhoto}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[#C5CCD9] transition-colors hover:border-red-400/40 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Rimuovi
                </button>
              )}
            </div>

            {sourcePhotoUrl ? (
              <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="aspect-square w-full max-w-[220px] shrink-0 overflow-hidden rounded-lg border border-white/10 bg-[#0C0E12]">
                  <img
                    src={sourcePhotoUrl}
                    alt={sourcePhotoName || 'Foto caricata'}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col gap-3">
                  <div>
                    <p className="text-sm font-medium text-[#F2F4F8] truncate">
                      {sourcePhotoName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#8F98A9]">
                      Foto pronta in memoria locale sul dispositivo
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/12 bg-[#1C2029] px-4 py-2 text-sm font-medium text-[#E5E9F0] transition-colors hover:bg-[#252A36]"
                    >
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      Cambia foto
                    </button>
                    <button
                      type="button"
                      onClick={onContinue}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2 text-sm font-semibold text-[#061A0E] transition-colors hover:bg-[#1FB255]"
                    >
                      Vai a Stile & Griglia
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center rounded-lg border border-dashed px-6 py-10 text-center transition-colors ${
                  isDragging
                    ? 'border-[#22C55E] bg-[#22C55E]/[0.06]'
                    : 'border-white/15 bg-[#0F1218] hover:border-white/25'
                }`}
              >
                <ImagePlus className="mb-3 h-9 w-9 text-[#22C55E]" aria-hidden="true" />
                <p className="text-base font-medium text-[#F2F4F8]">
                  Trascina qui la tua foto
                </p>
                <p className="mt-1 text-sm text-[#8F98A9]">
                  oppure scegli dalla galleria o scatta un selfie rapido
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2 text-sm font-semibold text-[#061A0E] transition-colors hover:bg-[#1FB255]"
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    Scegli foto
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/12 bg-[#1C2029] px-4 py-2 text-sm font-medium text-[#E5E9F0] transition-colors hover:bg-[#252A36]"
                  >
                    <Camera className="h-4 w-4" aria-hidden="true" />
                    Fotocamera
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleUseSamplePortrait()}
                    className="inline-flex min-h-[40px] items-center gap-2 px-3 py-2 text-sm font-medium text-[#A7B0C0] underline decoration-white/20 underline-offset-4 transition-colors hover:text-[#F2F4F8]"
                  >
                    Usa ritratto demo
                  </button>
                </div>
              </div>
            )}

            {uploadError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-200"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                <span>{uploadError}</span>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void validateAndLoadFile(file, 'photo');
                e.target.value = '';
              }}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="user"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void validateAndLoadFile(file, 'photo');
                e.target.value = '';
              }}
            />
            <input
              ref={gridInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void validateAndLoadFile(file, 'grid');
                e.target.value = '';
              }}
            />
          </div>

          {/* Local Mode / Ready 3x3 Grid section */}
          <div className="rounded-xl border border-white/[0.08] bg-[#14171D] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[#F2F4F8]">
                  Senza chiave AI? Parti da una griglia 3×3
                </h2>
                <p className="mt-0.5 text-sm text-[#8F98A9]">
                  Usa subito ritaglio, trasparenza, bordo bianco ed export ZIP in Modalità Locale
                </p>
              </div>
              <button
                type="button"
                onClick={() => gridInputRef.current?.click()}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-2 rounded-lg border border-white/12 bg-[#1C2029] px-4 py-2 text-sm font-medium text-[#E5E9F0] transition-colors hover:border-[#22C55E]/50 hover:bg-[#242936]"
              >
                <Grid3x3 className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                Carica griglia 3×3
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {DEMO_ASSETS.demoGrids.map((demo) => (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => onSelectDemoGrid(demo.id)}
                  className="group flex items-center gap-3.5 rounded-lg border border-white/[0.08] bg-[#0F1218] p-3 text-left transition-colors hover:border-[#22C55E]/50 hover:bg-[#151922]"
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-md bg-white">
                    <img
                      src={demo.url}
                      alt={demo.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#F2F4F8]">
                      {demo.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#8F98A9]">
                      {demo.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Column 2: BYOK Gemini API Key Panel */}
        <aside className="rounded-xl border border-white/[0.08] bg-[#14171D] p-5 sm:p-6 lg:col-span-5">
          <div className="mb-4 flex items-start gap-3">
            <KeyRound className="mt-0.5 h-5 w-5 shrink-0 text-[#22C55E]" aria-hidden="true" />
            <div>
              <h2 className="text-lg font-semibold text-[#F2F4F8]">
                BYOK — Chiave AI personale
              </h2>
              <p className="mt-0.5 text-sm text-[#8F98A9]">
                Opzionale · Zero costi centralizzati
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="gemini-byok-input"
                className="mb-1.5 block text-sm font-medium text-[#D6DCE6]"
              >
                Gemini API Key
              </label>
              <div className="relative">
                <input
                  id="gemini-byok-input"
                  type={showKey ? 'text' : 'password'}
                  value={keyDraft}
                  onChange={(e) => setKeyDraft(e.target.value)}
                  placeholder="AIzaSy..."
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full rounded-lg border border-white/12 bg-[#0C0E12] py-2.5 pl-3.5 pr-11 font-mono text-sm text-[#F2F4F8] placeholder:text-[#586073] focus:border-[#22C55E] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? 'Nascondi chiave' : 'Mostra chiave'}
                  className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-[#8F98A9] hover:text-[#F2F4F8]"
                >
                  {showKey ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="gemini-model-select"
                className="mb-1.5 block text-sm font-medium text-[#D6DCE6]"
              >
                Modello generazione immagine
              </label>
              <select
                id="gemini-model-select"
                value={model}
                onChange={(e) => onChangeModel(e.target.value as GeminiImageModel)}
                className="w-full rounded-lg border border-white/12 bg-[#0C0E12] px-3.5 py-2.5 text-sm text-[#F2F4F8] focus:border-[#22C55E] focus:outline-none"
              >
                <option value="gemini-3.1-flash-lite-image">
                  gemini-3.1-flash-lite-image (Consigliato, rapido)
                </option>
                <option value="gemini-nano-banana-3">
                  gemini-nano-banana-3 (Alta definizione 2K)
                </option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleSaveKeyClick}
                className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#22C55E] px-4 py-2 text-sm font-semibold text-[#061A0E] transition-colors hover:bg-[#1FB255]"
              >
                {keySavedFlash ? 'Salvata' : 'Salva localmente'}
              </button>
              <button
                type="button"
                disabled={isTestingKey || !keyDraft.trim()}
                onClick={() => {
                  const trimmed = keyDraft.trim();
                  if (trimmed !== apiKey) {
                    onSaveApiKey(trimmed);
                  }
                  void onTestKey(trimmed);
                }}
                className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-white/12 bg-[#1C2029] px-4 py-2 text-sm font-medium text-[#E5E9F0] transition-colors hover:bg-[#252A36] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isTestingKey && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Testa chiave
              </button>
              {(apiKey || keyDraft) && (
                <button
                  type="button"
                  onClick={handleClearKeyClick}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-[#9BA3B4] transition-colors hover:text-red-300"
                >
                  Cancella
                </button>
              )}
            </div>

            {keyTestResult && (
              <div
                role="status"
                className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm ${
                  keyTestResult.valid
                    ? 'border-[#22C55E]/30 bg-[#22C55E]/10 text-[#C8F5D8]'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-100'
                }`}
              >
                {keyTestResult.valid ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                )}
                <span className="leading-snug">{keyTestResult.message}</span>
              </div>
            )}

            <hr className="border-white/[0.08]" />

            <div className="space-y-2.5 text-xs leading-relaxed text-[#9BA3B4]">
              <p className="flex items-start gap-2">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22C55E]" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-[#E5E9F0]">Privacy locale:</strong> la chiave
                  viene salvata solo nel tuo browser (<span className="font-mono">localStorage</span>) e
                  chiamata direttamente verso <span className="font-mono">generativelanguage.googleapis.com</span>.
                  Non viene mai inviata a server di terze parti.
                </span>
              </p>
              <p>
                Puoi creare una chiave personale su Google AI Studio. Se non hai una chiave o
                esaurisci la quota, l’app resta completamente usabile in Modalità Locale per
                ritagliare, scontornare ed esportare una griglia 3×3.
              </p>
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={onContinue}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1C2029] px-4 py-2.5 text-sm font-semibold text-[#F2F4F8] transition-colors hover:border-[#22C55E]/50 hover:bg-[#232834]"
              >
                Prosegui allo Step 2 · Stile & Griglia 3×3
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
