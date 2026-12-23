import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  FileArchive,
  Info,
  Smartphone,
  X,
} from 'lucide-react';
import type { PackMetadata, StickerCellState } from '../types';
import { buildPackManifest, downloadStickerPackZip } from '../lib/whatsappBridge';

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
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl border border-white/12 bg-[#14171D] p-6 shadow-2xl"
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
              Come aggiungere il tuo pacchetto su iOS, Android o desktop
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
            <strong>Limite dei browser web:</strong> un sito statico (es. GitHub Pages) non può
            iniettare automaticamente un pacchetto dentro WhatsApp su iOS e Android perché WhatsApp
            accetta l’importazione diretta soltanto da app native autorizzate.
          </p>
        </div>

        <div className="space-y-4 text-sm text-[#CBD2DF]">
          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
            <div>
              <h3 className="font-semibold text-[#F2F4F8]">Android</h3>
              <p className="mt-0.5 text-[#9BA3B4]">
                Scarica ed estrai lo ZIP. Usa un’app gratuita come <em>Sticker Maker</em> o{' '}
                <em>Personal Stickers for WhatsApp</em>, seleziona i file{' '}
                <span className="font-mono text-[#E5E9F0]">01.png..09.png</span> e premi «Aggiungi a
                WhatsApp».
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-[#22C55E]" aria-hidden="true" />
            <div>
              <h3 className="font-semibold text-[#F2F4F8]">iPhone (iOS) & WhatsApp Web</h3>
              <p className="mt-0.5 text-[#9BA3B4]">
                Salva i 9 PNG trasparenti su File/Foto e importali in <em>Sticker Maker Studio</em>,
                oppure invia i PNG direttamente su WhatsApp Web (icona sticker → «Crea»).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Code2 className="mt-0.5 h-4 w-4 shrink-0 text-[#9BA3B4]" aria-hidden="true" />
            <div>
              <h3 className="font-semibold text-[#F2F4F8]">
                Predisposizione per app nativa futura
              </h3>
              <p className="mt-0.5 text-[#9BA3B4]">
                Lo ZIP include già <span className="font-mono text-[#E5E9F0]">tray.png (96×96)</span>{' '}
                e <span className="font-mono text-[#E5E9F0]">pack-manifest.json</span> compatibile
                con lo schema Android ContentProvider / iOS StickerKit, pronto per un eventuale
                wrapper Capacitor o React Native tramite{' '}
                <span className="font-mono text-[#E5E9F0]">src/lib/whatsappBridge.ts</span>.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-5">
          <button
            type="button"
            disabled={!hasStickers || downloading}
            onClick={() => void handleDownloadZip()}
            className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2 text-sm font-semibold text-[#061A0E] transition-colors hover:bg-[#1FB255] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <FileArchive className="h-4 w-4" aria-hidden="true" />
            {downloading ? 'Creazione ZIP…' : hasStickers ? 'Scarica ZIP pronto' : 'Ritaglia prima i 9 sticker'}
          </button>
          <button
            type="button"
            disabled={!hasStickers}
            onClick={() => void handleCopyMetadata()}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1C2029] px-4 py-2 text-sm font-medium text-[#E5E9F0] transition-colors hover:bg-[#252A36] disabled:cursor-not-allowed disabled:opacity-45"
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
