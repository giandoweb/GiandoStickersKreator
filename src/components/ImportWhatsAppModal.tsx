import React, { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Download,
  FileArchive,
  Info,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import type { PackMetadata, StickerCellState } from '../types';
import {
  buildPackManifest,
  canShareFilesNatively,
  downloadAllStickersSequential,
  downloadStickerPackZip,
  shareAllStickersNative,
} from '../lib/whatsappBridge';

interface ImportWhatsAppModalProps {
  open: boolean;
  onClose: () => void;
  metadata: PackMetadata;
  stickers: StickerCellState[];
}

export const ImportWhatsAppModal: React.FC<ImportWhatsAppModalProps> = ({
  open,
  onClose,
  metadata,
  stickers,
}) => {
  const [copiedMeta, setCopiedMeta] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const supportsNativeShare = useMemo(() => canShareFilesNatively(), []);

  if (!open) return null;

  const hasStickers = stickers.length > 0;

  const handleCopyMetadata = async () => {
    const manifest = buildPackManifest(metadata, stickers);
    const summary = [
      `Pacchetto: ${manifest.name}`,
      `Autore: ${manifest.publisher}`,
      `ID: ${manifest.identifier}`,
      `Sticker (${manifest.stickers.length}): ${manifest.stickers
        .map((s) => `${s.image_file} ${s.emojis.join('')} (${s.label})`)
        .join(', ')}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopiedMeta(true);
      setTimeout(() => setCopiedMeta(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleOneTapShare = async () => {
    if (!hasStickers) return;
    setShareNote(null);
    if (supportsNativeShare) {
      setSharing(true);
      try {
        const res = await shareAllStickersNative(metadata, stickers, false);
        if (res.status === 'shared') {
          setShareNote('Menu di condivisione aperto con tutti i 9 PNG.');
        } else if (res.status === 'unsupported' || res.status === 'error') {
          setShareNote(res.message);
        }
      } finally {
        setSharing(false);
      }
      return;
    }

    setDownloading(true);
    try {
      await downloadAllStickersSequential(stickers);
      setShareNote('Avviato il salvataggio dei 9 PNG senza ZIP.');
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadZip = async () => {
    if (!hasStickers) return;
    setDownloading(true);
    try {
      await downloadStickerPackZip(metadata, stickers);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-wa-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-white/12 bg-[#14171D] p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2
              id="import-wa-title"
              className="text-xl font-semibold text-[#F2F4F8]"
            >
              Importa su WhatsApp
            </h2>
            <p className="mt-1 text-sm text-[#9BA3B4]">
              Il modo più rapido su iPhone, Android e PC
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi finestra"
            className="rounded-lg p-1.5 text-[#8F98A9] transition-colors hover:bg-white/5 hover:text-[#F2F4F8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mb-5 flex items-start gap-2.5 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3.5 py-3 text-sm text-amber-100">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong>Limite dei browser web:</strong> nessun sito web statico può iniettare da solo
            un intero pacchetto dentro WhatsApp (WhatsApp consente l’importazione diretta solo da
            app native). Per evitare lo ZIP su smartphone, usa il pulsante{' '}
            <strong>Condividi 9 sticker</strong> qui sotto.
          </p>
        </div>

        <div className="space-y-4 text-sm text-[#CBD2DF]">
          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
            <div>
              <h3 className="font-semibold text-[#F2F4F8]">Android (senza ZIP)</h3>
              <p className="mt-0.5 text-[#9BA3B4]">
                Premi <strong>Condividi 9 sticker</strong> → scegli <em>Sticker Maker</em>,{' '}
                <em>Personal Stickers for WhatsApp</em> oppure <em>Salva in Galleria</em> e poi
                aggiungi il pacchetto su WhatsApp.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
            <div>
              <h3 className="font-semibold text-[#F2F4F8]">iPhone (iOS) & WhatsApp Web</h3>
              <p className="mt-0.5 text-[#9BA3B4]">
                Premi <strong>Condividi 9 sticker</strong> → <em>Salva 9 immagini</em> (vanno tutte
                insieme in Foto, zero ZIP) e importale in <em>Sticker Maker Studio</em>, oppure
                carica i PNG direttamente in WhatsApp Web (icona sticker → «Crea»).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Code2 className="mt-0.5 h-4 w-4 shrink-0 text-[#9BA3B4]" aria-hidden="true" />
            <div>
              <h3 className="font-semibold text-[#F2F4F8]">
                A cosa serve <span className="font-mono text-xs">pack-manifest.json</span>
              </h3>
              <p className="mt-0.5 text-[#9BA3B4]">
                Per usare gli sticker su telefono <strong>non ti serve</strong>. È la scheda tecnica
                (nome, autore, <span className="font-mono text-xs">tray.png</span>, elenco{' '}
                <span className="font-mono text-xs">01.png..09.png</span> ed emoji) pensata per
                futuri sviluppatori o wrapper nativi Android/iOS tramite{' '}
                <span className="font-mono text-xs text-[#E5E9F0]">src/lib/whatsappBridge.ts</span>.
              </p>
            </div>
          </div>
        </div>

        {shareNote && (
          <p className="mt-4 rounded-lg border border-[#22C55E]/30 bg-[#22C55E]/10 px-3 py-2 text-xs text-[#C8F5D8]">
            {shareNote}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2.5 border-t border-white/[0.08] pt-5 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            disabled={!hasStickers || sharing || downloading}
            onClick={() => void handleOneTapShare()}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2.5 text-sm font-semibold text-[#061A0E] transition-colors hover:bg-[#1FB255] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {supportsNativeShare ? (
              <Share2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            {!hasStickers
              ? 'Ritaglia prima i 9 sticker'
              : sharing
              ? 'Apertura menu…'
              : supportsNativeShare
              ? 'Condividi 9 sticker (1 tocco)'
              : 'Salva i 9 PNG (no ZIP)'}
          </button>

          <button
            type="button"
            disabled={!hasStickers || downloading}
            onClick={() => void handleDownloadZip()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1C2029] px-4 py-2 text-sm font-medium text-[#E5E9F0] transition-colors hover:bg-[#252A36] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <FileArchive className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
            ZIP (PC)
          </button>

          <button
            type="button"
            disabled={!hasStickers}
            onClick={() => void handleCopyMetadata()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1C2029] px-4 py-2 text-sm font-medium text-[#E5E9F0] transition-colors hover:bg-[#252A36] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {copiedMeta ? (
              <Check className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
            ) : (
              <Copy className="h-4 w-4" aria-hidden="true" />
            )}
            {copiedMeta ? 'Copiato!' : 'Copia metadati'}
          </button>
        </div>
      </div>
    </div>
  );
};
