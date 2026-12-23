import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileArchive,
  FileJson,
  Loader2,
  Share2,
} from 'lucide-react';
import type { PackMetadata, StickerCellState } from '../types';
import { formatBytes } from '../lib/imageProcessor';
import {
  buildPackManifest,
  downloadSingleStickerPng,
  downloadStickerPackZip,
  downloadTrayIconPng,
} from '../lib/whatsappBridge';

interface Step4ExportPackProps {
  stickers: StickerCellState[];
  metadata: PackMetadata;
  onChangeMetadata: (patch: Partial<PackMetadata>) => void;
  onUpdateStickerMeta: (index: number, patch: { label?: string; emoji?: string }) => void;
  onOpenImportModal: () => void;
  onBack: () => void;
}

export const Step4ExportPack: React.FC<Step4ExportPackProps> = ({
  stickers,
  metadata,
  onChangeMetadata,
  onUpdateStickerMeta,
  onOpenImportModal,
  onBack,
}) => {
  const [isExportingZip, setIsExportingZip] = useState(false);
  const [lastZipFilename, setLastZipFilename] = useState<string | null>(null);
  const [showManifest, setShowManifest] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const manifest = useMemo(
    () => buildPackManifest(metadata, stickers),
    [metadata, stickers]
  );

  const totalBytes = useMemo(
    () => stickers.reduce((acc, s) => acc + s.byteSize, 0),
    [stickers]
  );

  const trayCover = stickers[metadata.trayStickerIndex] ?? stickers[0];

  const handleExportZip = async () => {
    setIsExportingZip(true);
    try {
      const { filename } = await downloadStickerPackZip(metadata, stickers);
      setLastZipFilename(filename);
    } finally {
      setIsExportingZip(false);
    }
  };

  const handleCopyManifest = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(manifest, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F2F4F8] sm:text-3xl">
            Export pacchetto WhatsApp
          </h1>
          <p className="mt-1 text-sm text-[#A7B0C0]">
            Imposta nome e autore, scegli l’icona del vassoio (<span className="font-mono text-[#E5E9F0]">96×96</span>) e scarica lo ZIP completo con <span className="font-mono text-[#E5E9F0]">01.png..09.png</span>, <span className="font-mono text-[#E5E9F0]">tray.png</span> e <span className="font-mono text-[#E5E9F0]">pack-manifest.json</span>.
          </p>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A7B0C0] transition-colors hover:text-[#F2F4F8]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Torna a Ritaglio & Trasparenza
        </button>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Left: Metadata & Primary ZIP Download */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-white/[0.08] bg-[#14171D] p-5 sm:p-6">
            <h2 className="mb-4 text-base font-semibold text-[#F2F4F8]">
              Metadati del pacchetto
            </h2>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="pack-name-input"
                  className="mb-1.5 block text-sm font-medium text-[#D6DCE6]"
                >
                  Nome pacchetto sticker
                </label>
                <input
                  id="pack-name-input"
                  type="text"
                  maxLength={60}
                  value={metadata.packName}
                  onChange={(e) => onChangeMetadata({ packName: e.target.value })}
                  placeholder="Es. Reazioni di Marco"
                  className="w-full rounded-lg border border-white/12 bg-[#0C0E12] px-3.5 py-2.5 text-sm text-[#F2F4F8] placeholder:text-[#5B6376] focus:border-[#22C55E] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="pack-author-input"
                  className="mb-1.5 block text-sm font-medium text-[#D6DCE6]"
                >
                  Autore
                </label>
                <input
                  id="pack-author-input"
                  type="text"
                  maxLength={60}
                  value={metadata.publisher}
                  onChange={(e) => onChangeMetadata({ publisher: e.target.value })}
                  placeholder="Es. Marco Rossi"
                  className="w-full rounded-lg border border-white/12 bg-[#0C0E12] px-3.5 py-2.5 text-sm text-[#F2F4F8] placeholder:text-[#5B6376] focus:border-[#22C55E] focus:outline-none"
                />
              </div>

              {/* Tray Icon Picker */}
              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium text-[#D6DCE6]">
                    Tray icon (<span className="font-mono text-xs text-[#9BA3B4]">tray.png · 96×96</span>)
                  </span>
                  {trayCover && (
                    <button
                      type="button"
                      onClick={() =>
                        void downloadTrayIconPng(trayCover.renderedDataUrl, metadata.packName)
                      }
                      className="text-xs font-medium text-[#22C55E] hover:underline"
                    >
                      Scarica tray.png
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <div className="checkerboard-sm flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-[#22C55E]/50 p-1">
                    {trayCover && (
                      <img
                        src={trayCover.renderedDataUrl}
                        alt="Anteprima tray icon"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain"
                      />
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {stickers.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onChangeMetadata({ trayStickerIndex: idx })}
                        className={`h-8 w-8 rounded border font-mono text-xs tabular-nums transition-colors ${
                          metadata.trayStickerIndex === idx
                            ? 'border-[#22C55E] bg-[#22C55E]/20 text-[#9BF0B8]'
                            : 'border-white/12 bg-[#0C0E12] text-[#9BA3B4] hover:border-white/30'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 space-y-2.5 border-t border-white/[0.08] pt-5">
              <div className="flex items-center justify-between text-xs text-[#9BA3B4]">
                <span>Contenuto archivio</span>
                <span className="font-mono tabular-nums text-[#E5E9F0]">
                  11 file · ~{formatBytes(totalBytes)}
                </span>
              </div>

              <button
                type="button"
                disabled={isExportingZip || stickers.length === 0}
                onClick={() => void handleExportZip()}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#22C55E] px-5 py-2.5 text-sm font-semibold text-[#061A0E] transition-colors hover:bg-[#1FB255] disabled:opacity-60"
              >
                {isExportingZip ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Generazione ZIP in corso…
                  </>
                ) : (
                  <>
                    <FileArchive className="h-4 w-4" aria-hidden="true" />
                    Scarica pacchetto ZIP
                  </>
                )}
              </button>

              {lastZipFilename && (
                <p className="flex items-center justify-center gap-1.5 text-xs text-[#9BF0B8]">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Scaricato: <span className="font-mono">{lastZipFilename}</span>
                </p>
              )}

              <button
                type="button"
                onClick={onOpenImportModal}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1C2029] px-4 py-2 text-sm font-medium text-[#F2F4F8] transition-colors hover:border-[#22C55E]/50 hover:bg-[#242936]"
              >
                <Share2 className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                Come importare su WhatsApp (iOS / Android)
              </button>
            </div>
          </div>

          {/* Manifest Inspector */}
          <div className="rounded-xl border border-white/[0.08] bg-[#14171D] p-5">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowManifest((v) => !v)}
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#F2F4F8] hover:text-[#22C55E]"
              >
                <FileJson className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
                {showManifest ? 'Nascondi pack-manifest.json' : 'Mostra pack-manifest.json'}
              </button>
              <button
                type="button"
                onClick={() => void handleCopyManifest()}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/12 px-2.5 py-1 text-xs font-medium text-[#CBD2DF] hover:bg-[#1C2029]"
              >
                {copiedJson ? (
                  <Check className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copiedJson ? 'Copiato' : 'Copia'}
              </button>
            </div>

            {showManifest && (
              <pre className="mt-3 max-h-64 overflow-auto rounded-lg border border-white/[0.07] bg-[#0C0E12] p-3 font-mono text-[11px] leading-relaxed text-[#A7B0C0]">
                {JSON.stringify(manifest, null, 2)}
              </pre>
            )}
          </div>
        </div>

        {/* Right: Realistic WhatsApp Chat Preview + Individual PNG List */}
        <div className="space-y-6 lg:col-span-7">
          {/* WhatsApp Chat Mock Preview */}
          <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0B141A]">
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#202C33] px-4 py-2.5">
              <div>
                <p className="text-sm font-semibold text-[#E9EDEF]">
                  Anteprima chat WhatsApp
                </p>
                <p className="text-xs text-[#8696A0]">
                  {metadata.packName || 'StickerGrid Pack'} · {metadata.publisher || 'StickerGrid WA'}
                </p>
              </div>
              <span className="font-mono text-xs text-[#8696A0]">
                512×512 PNG
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-5 px-6 py-6 sm:justify-around">
              {stickers.slice(0, 3).map((s, idx) => (
                <div
                  key={s.id}
                  className={`flex flex-col ${idx === 1 ? 'items-end' : 'items-start'}`}
                >
                  <img
                    src={s.renderedDataUrl}
                    alt={s.label}
                    referrerPolicy="no-referrer"
                    className="h-28 w-28 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] sm:h-32 sm:w-32"
                  />
                  <span className="mt-1 font-mono text-[10px] text-[#8696A0]">
                    14:0{idx + 2}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* All 9 Exportable PNGs */}
          <div className="rounded-xl border border-white/[0.08] bg-[#14171D] p-5">
            <h2 className="mb-4 text-base font-semibold text-[#F2F4F8]">
              I 9 file PNG trasparenti
            </h2>

            <div className="grid gap-3 sm:grid-cols-3">
              {stickers.map((s, idx) => (
                <div
                  key={s.id}
                  className="flex flex-col rounded-lg border border-white/[0.08] bg-[#0F1218] p-2.5"
                >
                  <div className="checkerboard-sm relative mb-2 aspect-square overflow-hidden rounded-md">
                    <img
                      src={s.renderedDataUrl}
                      alt={s.label}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain p-1.5"
                    />
                    <span className="absolute left-1.5 top-1.5 rounded bg-[#0C0E12]/80 px-1.5 py-0.5 font-mono text-[10px] text-[#E5E9F0]">
                      {String(idx + 1).padStart(2, '0')}.png
                    </span>
                  </div>

                  <div className="mb-2 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={s.emoji}
                      maxLength={4}
                      aria-label={`Emoji sticker ${idx + 1}`}
                      onChange={(e) =>
                        onUpdateStickerMeta(idx, { emoji: e.target.value })
                      }
                      className="w-9 shrink-0 rounded border border-white/12 bg-[#0C0E12] py-1 text-center text-sm focus:border-[#22C55E] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={s.label}
                      maxLength={24}
                      aria-label={`Nome sticker ${idx + 1}`}
                      onChange={(e) =>
                        onUpdateStickerMeta(idx, { label: e.target.value })
                      }
                      className="min-w-0 flex-1 rounded border border-white/12 bg-[#0C0E12] px-2 py-1 text-xs text-[#E5E9F0] focus:border-[#22C55E] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#8F98A9]">
                    <span className="font-mono tabular-nums">
                      {formatBytes(s.byteSize)}
                    </span>
                    <button
                      type="button"
                      onClick={() => downloadSingleStickerPng(s, idx)}
                      className="inline-flex items-center gap-1 font-medium text-[#22C55E] hover:underline"
                    >
                      <Download className="h-3 w-3" aria-hidden="true" />
                      PNG
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
