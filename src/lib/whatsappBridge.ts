import JSZip from 'jszip';
import type {
  PackMetadata,
  StickerCellState,
  WhatsAppStickerPackManifest,
} from '../types';
import { generateTrayIcon96 } from './imageProcessor';

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+)/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

export function slugifyPackName(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'stickergrid-pack'
  );
}

/**
 * Build a WhatsApp-compatible sticker pack manifest ready for future native wrappers
 * (Android ContentProvider / iOS StickerKit / Capacitor bridge).
 */
export function buildPackManifest(
  meta: PackMetadata,
  stickers: StickerCellState[]
): WhatsAppStickerPackManifest {
  const id = meta.identifier.trim() || `com.stickergridwa.${slugifyPackName(meta.packName)}`;
  return {
    identifier: id,
    name: meta.packName.trim() || 'StickerGrid Pack',
    publisher: meta.publisher.trim() || 'StickerGrid WA',
    tray_image_file: 'tray.png',
    tray_width: 96,
    tray_height: 96,
    image_data_version: '1',
    avoid_cache: false,
    publisher_website: '',
    privacy_policy_website: '',
    license_agreement_website: '',
    stickers: stickers.map((s, idx) => ({
      image_file: `${String(idx + 1).padStart(2, '0')}.png`,
      emojis: [s.emoji || '😄'],
      label: s.label,
      width: 512,
      height: 512,
      bytes: s.byteSize,
    })),
    generated_by: 'StickerGrid WA',
    generated_at: new Date().toISOString(),
  };
}

/**
 * Trigger a browser download for a Blob.
 */
function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadSingleStickerPng(sticker: StickerCellState, index: number): void {
  const fileName = `${String(index + 1).padStart(2, '0')}_${slugifyPackName(sticker.label)}.png`;
  triggerDownload(dataUrlToBlob(sticker.renderedDataUrl), fileName);
}

export async function downloadTrayIconPng(stickerDataUrl: string, packName: string): Promise<void> {
  const trayDataUrl = await generateTrayIcon96(stickerDataUrl);
  triggerDownload(dataUrlToBlob(trayDataUrl), `tray_${slugifyPackName(packName)}.png`);
}

export async function downloadStickerPackZip(
  meta: PackMetadata,
  stickers: StickerCellState[]
): Promise<{ filename: string; trayDataUrl: string; manifest: WhatsAppStickerPackManifest }> {
  const zip = new JSZip();

  for (let i = 0; i < stickers.length; i++) {
    const fileName = `${String(i + 1).padStart(2, '0')}.png`;
    zip.file(fileName, dataUrlToBlob(stickers[i].renderedDataUrl));
  }

  const coverIndex = Math.max(0, Math.min(stickers.length - 1, meta.trayStickerIndex));
  const trayDataUrl = await generateTrayIcon96(stickers[coverIndex].renderedDataUrl);
  zip.file('tray.png', dataUrlToBlob(trayDataUrl));

  const manifest = buildPackManifest(meta, stickers);
  zip.file('pack-manifest.json', JSON.stringify(manifest, null, 2));

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const filename = `${slugifyPackName(meta.packName)}-whatsapp-stickers.zip`;
  triggerDownload(zipBlob, filename);

  return { filename, trayDataUrl, manifest };
}

/**
 * Future native bridge placeholder (Capacitor / React Native / Web Share fallback).
 * Returns false in standard browsers so UI displays transparent instructions.
 */
export function isNativeWhatsAppBridgeAvailable(): boolean {
  const win = window as unknown as {
    StickerGridNativeBridge?: { importStickerPack?: (manifestJson: string) => Promise<boolean> };
  };
  return typeof win.StickerGridNativeBridge?.importStickerPack === 'function';
}
