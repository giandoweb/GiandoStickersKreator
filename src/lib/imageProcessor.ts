import type { BgRemovalMethod, StickerCellState } from '../types';

export const STICKER_SIZE = 512;
export const TRAY_SIZE = 96;

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Impossibile leggere l’immagine caricata.'));
    img.src = src;
  });
}

export async function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Errore nella lettura del file.'));
    reader.readAsDataURL(file);
  });
}

export async function urlToDataUrl(url: string): Promise<string> {
  const response = await fetch(url);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Errore nel caricamento dell’immagine demo.'));
    reader.readAsDataURL(blob);
  });
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [255, 255, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Sample dominant background corner color from an image for auto chroma-key default.
 */
export async function detectDominantBackgroundColor(imageSrc: string): Promise<string> {
  const img = await loadImage(imageSrc);
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '#ffffff';
  ctx.drawImage(img, 0, 0, 64, 64);

  const samplePoints = [
    [2, 2],
    [61, 2],
    [2, 61],
    [61, 61],
    [32, 1],
    [32, 62],
  ];

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  for (const [x, y] of samplePoints) {
    const px = ctx.getImageData(x, y, 1, 1).data;
    rSum += px[0];
    gSum += px[1];
    bSum += px[2];
  }

  return rgbToHex(rSum / samplePoints.length, gSum / samplePoints.length, bSum / samplePoints.length);
}

/**
 * Slice a square (or rectangular) 3x3 image grid into 9 individual data URLs.
 * Supports optional outer margin inset (0..10%) and per-cell inner gutter trim (0..10%).
 */
export async function sliceGrid3x3(
  gridSrc: string,
  outerInsetPct = 0,
  gutterTrimPct = 0
): Promise<string[]> {
  const img = await loadImage(gridSrc);
  const naturalW = img.naturalWidth || img.width;
  const naturalH = img.naturalHeight || img.height;

  const side = Math.min(naturalW, naturalH);
  const baseX = (naturalW - side) / 2;
  const baseY = (naturalH - side) / 2;

  const outerInset = (side * Math.max(0, Math.min(10, outerInsetPct))) / 100;
  const usableSide = side - outerInset * 2;
  const cellSize = usableSide / 3;
  const trim = (cellSize * Math.max(0, Math.min(12, gutterTrimPct))) / 100;

  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = STICKER_SIZE;
  tileCanvas.height = STICKER_SIZE;
  const ctx = tileCanvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D non disponibile nel browser.');

  const tiles: string[] = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const sx = baseX + outerInset + col * cellSize + trim;
      const sy = baseY + outerInset + row * cellSize + trim;
      const sw = cellSize - trim * 2;
      const sh = cellSize - trim * 2;

      ctx.clearRect(0, 0, STICKER_SIZE, STICKER_SIZE);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, STICKER_SIZE, STICKER_SIZE);
      tiles.push(tileCanvas.toDataURL('image/png'));
    }
  }

  return tiles;
}

function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  // Weighted Euclidean distance (human eye sensitivity)
  return Math.sqrt(dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114);
}

/**
 * Remove background from ImageData in-place via either:
 * - 'flood': BFS connected-component removal starting from all 4 outer borders
 *   (preserves inner whites like eyes, teeth, espresso cups, and shirts!)
 * - 'global': Global chroma-key color distance removal
 */
export function removeBackgroundInPlace(
  imageData: ImageData,
  method: BgRemovalMethod,
  targetHex: string,
  tolerance: number,
  feather: number
): void {
  if (method === 'none') return;

  const { data, width, height } = imageData;
  const [tr, tg, tb] = hexToRgb(targetHex);
  // Map UI tolerance (0..100) to weighted RGB distance (0..165)
  const hardDist = (tolerance / 100) * 165;
  const softRange = Math.max(4, (feather / 100) * 90);
  const softDist = hardDist + softRange;

  if (method === 'global') {
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) continue;
      const d = colorDistance(data[i], data[i + 1], data[i + 2], tr, tg, tb);
      if (d <= hardDist) {
        data[i + 3] = 0;
      } else if (d < softDist) {
        const factor = (d - hardDist) / softRange;
        data[i + 3] = Math.round(data[i + 3] * factor * factor);
      }
    }
    return;
  }

  // BFS Flood fill from all perimeter pixels
  const total = width * height;
  const visited = new Uint8Array(total);
  const removed = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (x: number, y: number) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    visited[idx] = 1;
    const p = idx * 4;
    if (data[p + 3] < 20) {
      removed[idx] = 1;
      queue[tail++] = idx;
      return;
    }
    const d = colorDistance(data[p], data[p + 1], data[p + 2], tr, tg, tb);
    if (d <= hardDist) {
      removed[idx] = 1;
      data[p + 3] = 0;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryEnqueue(x, 0);
    tryEnqueue(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryEnqueue(0, y);
    tryEnqueue(width - 1, y);
  }

  while (head < tail) {
    const curr = queue[head++];
    const cx = curr % width;
    const cy = (curr - cx) / width;

    if (cx > 0) tryEnqueue(cx - 1, cy);
    if (cx < width - 1) tryEnqueue(cx + 1, cy);
    if (cy > 0) tryEnqueue(cx, cy - 1);
    if (cy < height - 1) tryEnqueue(cx, cy + 1);
  }

  // Subtle 1px anti-aliasing feather pass along border pixels adjacent to removed background
  if (feather > 0) {
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        if (removed[idx]) continue;
        const p = idx * 4;
        if (data[p + 3] === 0) continue;

        const touchesRemoved =
          removed[idx - 1] ||
          removed[idx + 1] ||
          removed[idx - width] ||
          removed[idx + width];

        if (touchesRemoved) {
          const d = colorDistance(data[p], data[p + 1], data[p + 2], tr, tg, tb);
          if (d < softDist) {
            const factor = Math.max(0.15, (d - hardDist * 0.6) / (softDist - hardDist * 0.6));
            data[p + 3] = Math.round(data[p + 3] * Math.min(1, factor));
          }
        }
      }
    }
  }
}

/**
 * Draw crisp circular white die-cut sticker outline behind the foreground alpha silhouette.
 */
function buildOutlinedCanvas(
  fgCanvas: HTMLCanvasElement,
  strokeWidth: number,
  strokeColor: string
): HTMLCanvasElement {
  const out = document.createElement('canvas');
  out.width = STICKER_SIZE;
  out.height = STICKER_SIZE;
  const ctx = out.getContext('2d');
  if (!ctx) return fgCanvas;

  if (strokeWidth <= 0) {
    ctx.drawImage(fgCanvas, 0, 0);
    return out;
  }

  // Build solid-colored silhouette of the foreground
  const sil = document.createElement('canvas');
  sil.width = STICKER_SIZE;
  sil.height = STICKER_SIZE;
  const sCtx = sil.getContext('2d');
  if (!sCtx) return fgCanvas;

  sCtx.drawImage(fgCanvas, 0, 0);
  sCtx.globalCompositeOperation = 'source-in';
  sCtx.fillStyle = strokeColor;
  sCtx.fillRect(0, 0, STICKER_SIZE, STICKER_SIZE);

  // Stamp radially across two rings for smooth crisp contour with zero stair-stepping
  const steps = Math.max(16, Math.round(strokeWidth * 2.5));
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    ctx.drawImage(sil, Math.cos(angle) * strokeWidth, Math.sin(angle) * strokeWidth);
  }
  if (strokeWidth > 5) {
    const innerR = strokeWidth * 0.55;
    const innerSteps = 12;
    for (let i = 0; i < innerSteps; i++) {
      const angle = (i / innerSteps) * Math.PI * 2;
      ctx.drawImage(sil, Math.cos(angle) * innerR, Math.sin(angle) * innerR);
    }
  }

  // Composite crisp original artwork on top
  ctx.drawImage(fgCanvas, 0, 0);
  return out;
}

/**
 * Render a single sticker cell into a final 512x512 transparent PNG canvas.
 */
export async function renderStickerCell(
  cell: Pick<
    StickerCellState,
    | 'rawDataUrl'
    | 'offsetX'
    | 'offsetY'
    | 'zoom'
    | 'bgMethod'
    | 'bgColor'
    | 'tolerance'
    | 'feather'
    | 'outlineEnabled'
    | 'outlineWidth'
    | 'outlineColor'
    | 'strokes'
  >
): Promise<{ dataUrl: string; canvas: HTMLCanvasElement; byteSize: number }> {
  const img = await loadImage(cell.rawDataUrl);

  // Base positioned source canvas (original RGB preserved so Restore brush always works)
  const originalCanvas = document.createElement('canvas');
  originalCanvas.width = STICKER_SIZE;
  originalCanvas.height = STICKER_SIZE;
  const oCtx = originalCanvas.getContext('2d');
  if (!oCtx) throw new Error('Canvas 2D non disponibile.');

  const safeMargin = cell.outlineEnabled ? Math.min(28, cell.outlineWidth + 6) : 12;
  const baseDrawSize = STICKER_SIZE - safeMargin * 2;
  const drawSize = baseDrawSize * cell.zoom;
  const dx = (STICKER_SIZE - drawSize) / 2 + cell.offsetX;
  const dy = (STICKER_SIZE - drawSize) / 2 + cell.offsetY;

  oCtx.drawImage(img, dx, dy, drawSize, drawSize);

  // Foreground canvas after automatic background removal
  const fgCanvas = document.createElement('canvas');
  fgCanvas.width = STICKER_SIZE;
  fgCanvas.height = STICKER_SIZE;
  const fCtx = fgCanvas.getContext('2d');
  if (!fCtx) throw new Error('Canvas 2D non disponibile.');

  fCtx.drawImage(originalCanvas, 0, 0);

  if (cell.bgMethod !== 'none') {
    const imgData = fCtx.getImageData(0, 0, STICKER_SIZE, STICKER_SIZE);
    removeBackgroundInPlace(
      imgData,
      cell.bgMethod,
      cell.bgColor,
      cell.tolerance,
      cell.feather
    );
    fCtx.putImageData(imgData, 0, 0);
  }

  // Apply manual Erase / Restore brush strokes in chronological order
  if (cell.strokes.length > 0) {
    for (const stroke of cell.strokes) {
      if (stroke.points.length === 0) continue;

      if (stroke.mode === 'erase') {
        fCtx.save();
        fCtx.globalCompositeOperation = 'destination-out';
        fCtx.lineCap = 'round';
        fCtx.lineJoin = 'round';
        fCtx.lineWidth = stroke.size;
        fCtx.strokeStyle = 'rgba(0,0,0,1)';
        fCtx.fillStyle = 'rgba(0,0,0,1)';
        if (stroke.points.length === 1) {
          const pt = stroke.points[0];
          fCtx.beginPath();
          fCtx.arc(pt.x, pt.y, stroke.size / 2, 0, Math.PI * 2);
          fCtx.fill();
        } else {
          fCtx.beginPath();
          fCtx.moveTo(stroke.points[0].x, stroke.points[0].y);
          for (let i = 1; i < stroke.points.length; i++) {
            fCtx.lineTo(stroke.points[i].x, stroke.points[i].y);
          }
          fCtx.stroke();
        }
        fCtx.restore();
      } else {
        // Restore pixels from the untouched originalCanvas using a clipped mask
        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = STICKER_SIZE;
        maskCanvas.height = STICKER_SIZE;
        const mCtx = maskCanvas.getContext('2d');
        if (mCtx) {
          mCtx.lineCap = 'round';
          mCtx.lineJoin = 'round';
          mCtx.lineWidth = stroke.size;
          mCtx.strokeStyle = '#ffffff';
          mCtx.fillStyle = '#ffffff';
          if (stroke.points.length === 1) {
            const pt = stroke.points[0];
            mCtx.beginPath();
            mCtx.arc(pt.x, pt.y, stroke.size / 2, 0, Math.PI * 2);
            mCtx.fill();
          } else {
            mCtx.beginPath();
            mCtx.moveTo(stroke.points[0].x, stroke.points[0].y);
            for (let i = 1; i < stroke.points.length; i++) {
              mCtx.lineTo(stroke.points[i].x, stroke.points[i].y);
            }
            mCtx.stroke();
          }
          mCtx.globalCompositeOperation = 'source-in';
          mCtx.drawImage(originalCanvas, 0, 0);
          fCtx.drawImage(maskCanvas, 0, 0);
        }
      }
    }
  }

  // Optional WhatsApp white die-cut outline
  const finalCanvas =
    cell.outlineEnabled && cell.outlineWidth > 0
      ? buildOutlinedCanvas(fgCanvas, cell.outlineWidth, cell.outlineColor)
      : fgCanvas;

  const dataUrl = finalCanvas.toDataURL('image/png');
  // Estimate binary PNG size from base64 length
  const base64Length = dataUrl.length - 'data:image/png;base64,'.length;
  const byteSize = Math.round((base64Length * 3) / 4);

  return { dataUrl, canvas: finalCanvas, byteSize };
}

/**
 * Downscale a 512x512 sticker PNG data URL to a crisp 96x96 tray icon PNG data URL.
 */
export async function generateTrayIcon96(stickerDataUrl: string): Promise<string> {
  const img = await loadImage(stickerDataUrl);
  const canvas = document.createElement('canvas');
  canvas.width = TRAY_SIZE;
  canvas.height = TRAY_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D non disponibile.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, TRAY_SIZE, TRAY_SIZE);
  ctx.drawImage(img, 0, 0, TRAY_SIZE, TRAY_SIZE);
  return canvas.toDataURL('image/png');
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
}
