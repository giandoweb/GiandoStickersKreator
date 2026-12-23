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

export function downloadManifestJson(
  meta: PackMetadata,
  stickers: StickerCellState[]
): void {
  const manifest = buildPackManifest(meta, stickers);
  const blob = new Blob([JSON.stringify(manifest, null, 2)], {
    type: 'application/json',
  });
  triggerDownload(blob, `pack-manifest-${slugifyPackName(meta.packName)}.json`);
}

function stickersToFiles(stickers: StickerCellState[]): File[] {
  return stickers.map((s, idx) => {
    const fileName = `${String(idx + 1).padStart(2, '0')}_${slugifyPackName(s.label)}.png`;
    const blob = dataUrlToBlob(s.renderedDataUrl);
    return new File([blob], fileName, { type: 'image/png' });
  });
}

/**
 * Checks whether the current browser/device supports sharing PNG files natively
 * via Web Share API Level 2 (works on Android Chrome and iOS Safari).
 */
export function canShareFilesNatively(): boolean {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return false;
  }
  if (typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    const testFile = new File([new Uint8Array([137, 80, 78, 71])], 'test.png', {
      type: 'image/png',
    });
    return navigator.canShare({ files: [testFile] });
  } catch {
    return false;
  }
}

export type NativeShareOutcome =
  | { status: 'shared' }
  | { status: 'cancelled' }
  | { status: 'unsupported'; message: string }
  | { status: 'error'; message: string };

/**
 * One-tap mobile flow: opens the OS native share sheet with all 9 transparent PNGs
 * so the user can send them directly to Sticker Maker, Personal Stickers for WhatsApp,
 * Gallery/Photos, or WhatsApp in a single action without unzipping.
 */
export async function shareAllStickersNative(
  meta: PackMetadata,
  stickers: StickerCellState[],
  includeTray = false
): Promise<NativeShareOutcome> {
  if (stickers.length === 0) {
    return { status: 'unsupported', message: 'Nessuno sticker pronto da condividere.' };
  }
  if (!canShareFilesNatively()) {
    return {
      status: 'unsupported',
      message:
        'La condivisione diretta di file non è supportata su questo browser. Usa il salvataggio rapido dei 9 PNG oppure lo ZIP.',
    };
  }

  try {
    const files = stickersToFiles(stickers);
    if (includeTray) {
      const coverIndex = Math.max(0, Math.min(stickers.length - 1, meta.trayStickerIndex));
      const trayUrl = await generateTrayIcon96(stickers[coverIndex].renderedDataUrl);
      files.push(new File([dataUrlToBlob(trayUrl)], 'tray.png', { type: 'image/png' }));
    }

    if (!navigator.canShare({ files })) {
      return {
        status: 'unsupported',
        message:
          'Questo dispositivo non permette di condividere 9 PNG in blocco. Prova a salvare i PNG singolarmente o usa lo ZIP.',
      };
    }

    await navigator.share({
      title: meta.packName.trim() || 'StickerGrid Pack',
      text: `${meta.packName.trim() || 'Pacchetto sticker'} — ${stickers.length} sticker trasparenti 512×512 per WhatsApp`,
      files,
    });
    return { status: 'shared' };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { status: 'cancelled' };
    }
    return {
      status: 'error',
      message:
        err instanceof Error
          ? err.message
          : 'Impossibile aprire il menu di condivisione del dispositivo.',
    };
  }
}

export async function shareSingleStickerNative(
  sticker: StickerCellState,
  index: number
): Promise<NativeShareOutcome> {
  if (!canShareFilesNatively()) {
    downloadSingleStickerPng(sticker, index);
    return { status: 'shared' };
  }
  try {
    const fileName = `${String(index + 1).padStart(2, '0')}_${slugifyPackName(sticker.label)}.png`;
    const file = new File([dataUrlToBlob(sticker.renderedDataUrl)], fileName, {
      type: 'image/png',
    });
    await navigator.share({
      title: sticker.label,
      files: [file],
    });
    return { status: 'shared' };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { status: 'cancelled' };
    }
    downloadSingleStickerPng(sticker, index);
    return { status: 'shared' };
  }
}

/**
 * Downloads all 9 transparent PNGs one after another without ZIP compression,
 * ideal on smartphones where extracting ZIP archives is inconvenient.
 */
export async function downloadAllStickersSequential(
  stickers: StickerCellState[],
  onProgress?: (done: number, total: number) => void
): Promise<void> {
  const total = stickers.length;
  for (let i = 0; i < total; i++) {
    downloadSingleStickerPng(stickers[i], i);
    onProgress?.(i + 1, total);
    if (i < total - 1) {
      await new Promise((resolve) => setTimeout(resolve, 350));
    }
  }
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
 * Future native bridge placeholder (Capacitor / React Native / Android-iOS wrapper).
 * Returns false in standard browsers so UI displays honest instructions and Web Share flow.
 */
export function isNativeWhatsAppBridgeAvailable(): boolean {
  const win = window as unknown as {
    StickerGridNativeBridge?: { importStickerPack?: (manifestJson: string) => Promise<boolean> };
  };
  return typeof win.StickerGridNativeBridge?.importStickerPack === 'function';
}

export async function tryImportViaNativeBridge(
  meta: PackMetadata,
  stickers: StickerCellState[]
): Promise<boolean> {
  const win = window as unknown as {
    StickerGridNativeBridge?: { importStickerPack?: (manifestJson: string) => Promise<boolean> };
  };
  if (typeof win.StickerGridNativeBridge?.importStickerPack !== 'function') {
    return false;
  }
  const manifest = buildPackManifest(meta, stickers);
  return win.StickerGridNativeBridge.importStickerPack(JSON.stringify(manifest));
}
