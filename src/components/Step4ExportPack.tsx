import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  FileArchive,
  FileJson,
  Info,
  Loader2,
  Share2,
  Smartphone,
} from 'lucide-react';
import type { PackMetadata, StickerCellState } from '../types';
import { formatBytes } from '../lib/imageProcessor';
import {
  buildPackManifest,
  canShareFilesNatively,
  downloadAllStickersSequential,
  downloadManifestJson,
  downloadSingleStickerPng,
  downloadStickerPackZip,
  downloadTrayIconPng,
  isNativeWhatsAppBridgeAvailable,
  shareAllStickersNative,
  shareSingleStickerNative,
  tryImportViaNativeBridge,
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
  const [isSharingAll, setIsSharingAll] = useState(false);
  const [isDownloadingAll, setIsDownloadingAll] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<{ done: number; total: number } | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    type: 'ok' | 'info' | 'warn';
    text: string;
  } | null>(null);
  const [lastZipFilename, setLastZipFilename] = useState<string | null>(null);
  const [showManifest, setShowManifest] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const supportsNativeShare = useMemo(() => canShareFilesNatively(), []);
  const hasNativeBridge = useMemo(() => isNativeWhatsAppBridgeAvailable(), []);

  const manifest = useMemo(
    () => buildPackManifest(metadata, stickers),
    [metadata, stickers]
  );

  const totalBytes = useMemo(
    () => stickers.reduce((acc, s) => acc + s.byteSize, 0),
    [stickers]
  );

  const trayCover = stickers[metadata.trayStickerIndex] ?? stickers[0];

  const handleOneTapImport = async () => {
    setActionFeedback(null);
    if (hasNativeBridge) {
      setIsSharingAll(true);
      try {
        const ok = await tryImportViaNativeBridge(metadata, stickers);
        setActionFeedback(
          ok
            ? { type: 'ok', text: 'Pacchetto inviato direttamente a WhatsApp.' }
            : { type: 'warn', text: 'Importazione nativa annullata o non riuscita.' }
        );
      } finally {
        setIsSharingAll(false);
      }
      return;
    }

    // Standard smartphone browser flow: native Web Share sheet with all 9 PNGs
    if (supportsNativeShare) {
      setIsSharingAll(true);
      try {
        const res = await shareAllStickersNative(metadata, stickers, false);
        if (res.status === 'shared') {
          setActionFeedback({
            type: 'ok',
            text: 'Tutti i 9 sticker condivisi! Scegli Sticker Maker, Galleria o WhatsApp dal menu del telefono.',
          });
        } else if (res.status === 'unsupported' || res.status === 'error') {
          setActionFeedback({
            type: 'warn',
            text: res.message,
          });
        }
      } finally {
        setIsSharingAll(false);
      }
      return;
    }

    // Desktop / browser without Web Share files: open sequential save + explain
    await handleDownloadAllSequential();
  };

  const handleDownloadAllSequential = async () => {
    if (stickers.length === 0) return;
    setActionFeedback(null);
    setIsDownloadingAll(true);
    setDownloadProgress({ done: 0, total: stickers.length });
    try {
      await downloadAllStickersSequential(stickers, (done, total) => {
        setDownloadProgress({ done, total });
      });
      setActionFeedback({
        type: 'ok',
        text: `Avviato il salvataggio dei ${stickers.length} PNG senza ZIP (pronti nella Galleria/Download).`,
      });
    } finally {
      setIsDownloadingAll(false);
      setTimeout(() => setDownloadProgress(null), 2000);
    }
  };

  const handleExportZip = async () => {
    setIsExportingZip(true);
    setActionFeedback(null);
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
    <div className="mx-auto max-w-[1360px] px-4 pb-24 pt-6 sm:px-6 sm:pb-12 sm:pt-8 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F2F4F8] sm:text-3xl">
            Export pacchetto WhatsApp
          </h1>
          <p className="mt-1 text-sm text-[#A7B0C0]">
            Ottimizzato per smartphone: invia tutti i 9 sticker con un tocco oppure salvali senza scompattare ZIP.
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

      {/* Primary Smartphone One-Tap Action Card (always first above the fold!) */}
      <section className="mb-7 rounded-xl border border-[#22C55E]/30 bg-[#121B17] p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#9BF0B8]">
              <Smartphone className="h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
              <span>Modalità rapida smartphone (senza ZIP)</span>
            </div>
            <h2 className="text-xl font-semibold text-[#F2F4F8]">
              Invia tutti i 9 sticker in un solo tocco
            </h2>
            <p className="text-sm leading-relaxed text-[#B6C2BC]">
              {hasNativeBridge
                ? 'App nativa rilevata: premi il pulsante per aggiungere subito l’intero pacchetto a WhatsApp.'
                : supportsNativeShare
                ? 'Apre subito il menu di condivisione del telefono con tutti i 9 PNG trasparenti insieme: scegli Sticker Maker / Personal Stickers per creare il pacchetto su WhatsApp oppure salvali in Galleria.'
                : 'Su questo browser la condivisione diretta non è disponibile: puoi scaricare subito tutti i 9 PNG in sequenza senza ZIP (oppure aprire questo sito da iPhone/Android per il menu di condivisione nativo).'}
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row lg:flex-col xl:flex-row">
            <button
              type="button"
              disabled={isSharingAll || stickers.length === 0}
              onClick={() => void handleOneTapImport()}
              className="inline-flex min-h-[50px] items-center justify-center gap-2.5 whitespace-nowrap rounded-lg bg-[#22C55E] px-5 py-3 text-sm font-semibold text-[#061A0E] transition-colors hover:bg-[#1FB255] disabled:opacity-60"
            >
              {isSharingAll ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Share2 className="h-4 w-4" aria-hidden="true" />
              )}
              {hasNativeBridge
                ? 'Aggiungi a WhatsApp'
                : supportsNativeShare
                ? 'Condividi 9 sticker (1 tocco)'
                : isDownloadingAll && downloadProgress
                ? `Salvataggio ${downloadProgress.done}/${downloadProgress.total}…`
                : 'Salva i 9 PNG (no ZIP)'}
            </button>

            <button
              type="button"
              disabled={isDownloadingAll || stickers.length === 0}
              onClick={() => void handleDownloadAllSequential()}
              className="inline-flex min-h-[50px] items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-white/15 bg-[#19221E] px-4 py-3 text-sm font-medium text-[#E5E9F0] transition-colors hover:bg-[#222D28] disabled:opacity-60"
            >
              {isDownloadingAll ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#22C55E]" aria-hidden="true" />
              ) : (
                <Download className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
              )}
              {isDownloadingAll && downloadProgress
                ? `${downloadProgress.done}/${downloadProgress.total} salvati…`
                : 'Scarica tutti senza ZIP'}
            </button>
          </div>
        </div>

        <p className="mt-3.5 flex items-start gap-2 text-xs text-[#9AB0A3]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22C55E]" aria-hidden="true" />
          <span>
            Nota trasparente: dal solo browser web WhatsApp non permette l’aggiunta silenziosa
            automatica del pacchetto (serve un’app nativa). La condivisione nativa dei 9 PNG è il
            modo più veloce e universale su Android e iPhone senza estrarre archivi ZIP.
          </span>
        </p>

        {actionFeedback && (
          <div
            role="status"
            className={`mt-3.5 rounded-lg border px-3.5 py-2.5 text-sm ${
              actionFeedback.type === 'ok'
                ? 'border-[#22C55E]/35 bg-[#22C55E]/10 text-[#C8F5D8]'
                : 'border-amber-500/35 bg-amber-500/10 text-amber-100'
            }`}
          >
            {actionFeedback.text}
          </div>
        )}
      </section>

      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Left: Metadata, ZIP Archive & Clear JSON Guide */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-white/[0.08] bg-[#14171D] p-5 sm:p-6">
            <h2 className="mb-4 text-base font-semibold text-[#F2F4F8]">
              Metadati & pacchetto ZIP (PC)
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
                        className={`h-9 w-9 rounded border font-mono text-xs tabular-nums transition-colors ${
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
                <span>Archivio ZIP completo (PC / backup)</span>
                <span className="font-mono tabular-nums text-[#E5E9F0]">
                  11 file · ~{formatBytes(totalBytes)}
                </span>
              </div>

              <button
                type="button"
                disabled={isExportingZip || stickers.length === 0}
                onClick={() => void handleExportZip()}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1C2029] px-5 py-2.5 text-sm font-semibold text-[#F2F4F8] transition-colors hover:border-[#22C55E]/50 hover:bg-[#242936] disabled:opacity-60"
              >
                {isExportingZip ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Generazione ZIP in corso…
                  </>
                ) : (
                  <>
                    <FileArchive className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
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
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium text-[#A7B0C0] underline decoration-white/20 underline-offset-4 transition-colors hover:text-[#F2F4F8]"
              >
                Guida passo-passo Android e iPhone
              </button>
            </div>
          </div>

          {/* Clear Explanation of pack-manifest.json */}
          <div className="rounded-xl border border-white/[0.08] bg-[#14171D] p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <FileJson className="h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-[#F2F4F8]">
                  A cosa serve il file <span className="font-mono text-sm">pack-manifest.json</span>?
                </h2>
              </div>
            </div>

            <div className="space-y-3 text-sm leading-relaxed text-[#B1BACB]">
              <p>
                <strong className="font-semibold text-[#F2F4F8]">Per l’uso normale su telefono non ti serve:</strong>{' '}
                puoi ignorarlo e usare direttamente i 9 file PNG (o il tasto{' '}
                <em>Condividi 9 sticker</em>) con WhatsApp o Sticker Maker.
              </p>
              <p>
                È invece la <strong className="font-semibold text-[#F2F4F8]">scheda tecnica del pacchetto</strong>{' '}
                pensata per chi vuole trasformare gli sticker in una{' '}
                <strong className="font-semibold text-[#F2F4F8]">vera app nativa Android o iOS</strong>{' '}
                (oppure automatizzare l’importazione via codice). Contiene nome, autore, ID univoco,
                nome della <span className="font-mono text-xs text-[#E5E9F0]">tray.png</span>,
                l’elenco ordinato di <span className="font-mono text-xs text-[#E5E9F0]">01.png..09.png</span>{' '}
                e le emoji associate a ogni sticker.
              </p>
              <p className="text-xs text-[#8F98A9]">
                <strong>Come si usa se sviluppi un’app:</strong> metti i 9 PNG, <span className="font-mono">tray.png</span> e{' '}
                <span className="font-mono">pack-manifest.json</span> nella stessa cartella assets del progetto Android
                (<em>WhatsApp Sticker ContentProvider</em>) o iOS (<em>StickerKit</em> / Capacitor): l’app leggerà
                automaticamente tutto il pacchetto da quel file.
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={() => setShowManifest((v) => !v)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/12 bg-[#1C2029] px-3 py-1.5 text-xs font-medium text-[#E5E9F0] hover:bg-[#252A36]"
              >
                {showManifest ? 'Nascondi anteprima' : 'Mostra JSON'}
              </button>
              <button
                type="button"
                onClick={() => void handleCopyManifest()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/12 bg-[#1C2029] px-3 py-1.5 text-xs font-medium text-[#E5E9F0] hover:bg-[#252A36]"
              >
                {copiedJson ? (
                  <Check className="h-3.5 w-3.5 text-[#22C55E]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {copiedJson ? 'Copiato' : 'Copia JSON'}
              </button>
              <button
                type="button"
                onClick={() => downloadManifestJson(metadata, stickers)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/12 bg-[#1C2029] px-3 py-1.5 text-xs font-medium text-[#E5E9F0] hover:bg-[#252A36]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Scarica JSON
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
                    className="h-24 w-24 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] sm:h-32 sm:w-32"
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
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#F2F4F8]">
                I 9 file PNG trasparenti
              </h2>
              <span className="text-xs text-[#8F98A9]">
                Tocca «Condividi» o «PNG» per salvare sul telefono
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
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

                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#8F98A9]">
                    <span className="font-mono tabular-nums">
                      {formatBytes(s.byteSize)}
                    </span>
                    <div className="flex items-center gap-2.5">
                      {supportsNativeShare && (
                        <button
                          type="button"
                          onClick={() => void shareSingleStickerNative(s, idx)}
                          className="inline-flex min-h-[28px] items-center gap-1 font-medium text-[#CBD2DF] hover:text-[#22C55E]"
                        >
                          <Share2 className="h-3 w-3" aria-hidden="true" />
                          Invia
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => downloadSingleStickerPng(s, idx)}
                        className="inline-flex min-h-[28px] items-center gap-1 font-medium text-[#22C55E] hover:underline"
                      >
                        <Download className="h-3 w-3" aria-hidden="true" />
                        PNG
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Compact thumb-friendly sticky bar on mobile only (stays well under 15% height cap) */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#0C0E12]/95 px-4 py-2.5 backdrop-blur-md sm:hidden">
        <button
          type="button"
          disabled={isSharingAll || isDownloadingAll || stickers.length === 0}
          onClick={() => void handleOneTapImport()}
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2.5 text-sm font-semibold text-[#061A0E] disabled:opacity-60"
        >
          {isSharingAll || isDownloadingAll ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Share2 className="h-4 w-4" aria-hidden="true" />
          )}
          {hasNativeBridge
            ? 'Aggiungi a WhatsApp'
            : supportsNativeShare
            ? 'Condividi 9 sticker (1 tocco)'
            : 'Salva i 9 PNG (no ZIP)'}
        </button>
      </div>
    </div>
  );
};
