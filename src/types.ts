export type StepId = 1 | 2 | 3 | 4;

export type AppMode = 'ai-byok' | 'local';

export type BgRemovalMethod = 'flood' | 'global' | 'none';

export type BrushMode = 'erase' | 'restore';

export type GeminiImageModel =
  | 'gemini-3.1-flash-lite-image'
  | 'gemini-nano-banana-3';

export interface StickerStylePreset {
  id: string;
  name: string;
  subtitle: string;
  promptDirective: string;
  swatches: [string, string, string];
  suggestedOutline: boolean;
  defaultStrokeWidth: number;
}

export interface StickerExpressionItem {
  index: number; // 0..8
  label: string;
  emoji: string;
  scenePrompt: string;
}

export interface ExpressionPackPreset {
  id: string;
  name: string;
  description: string;
  items: StickerExpressionItem[];
}

export interface BrushStroke {
  mode: BrushMode;
  size: number; // in 512px output coordinates
  points: Array<{ x: number; y: number }>;
}

export interface StickerCellState {
  id: number; // 1..9
  label: string;
  emoji: string;
  rawDataUrl: string; // sliced square tile
  renderedDataUrl: string; // processed 512x512 transparent PNG
  byteSize: number;
  offsetX: number; // -150..150 px in 512 space
  offsetY: number; // -150..150 px in 512 space
  zoom: number; // 0.6..2.0
  bgMethod: BgRemovalMethod;
  bgColor: string; // hex e.g. #ffffff or #00ff00
  tolerance: number; // 0..100
  feather: number; // 0..30
  outlineEnabled: boolean;
  outlineWidth: number; // 0..24 px
  outlineColor: string;
  strokes: BrushStroke[];
  editedManually: boolean;
}

export interface PackMetadata {
  packName: string;
  publisher: string;
  identifier: string;
  trayStickerIndex: number; // 0..8
}

export interface KeyTestResult {
  valid: boolean;
  message: string;
  availableImageModels: string[];
  checkedAt: number;
}

export interface WhatsAppStickerManifestItem {
  image_file: string;
  emojis: string[];
  label: string;
  width: 512;
  height: 512;
  bytes: number;
}

export interface WhatsAppStickerPackManifest {
  identifier: string;
  name: string;
  publisher: string;
  tray_image_file: string;
  tray_width: 96;
  tray_height: 96;
  image_data_version: string;
  avoid_cache: boolean;
  publisher_website: string;
  privacy_policy_website: string;
  license_agreement_website: string;
  stickers: WhatsAppStickerManifestItem[];
  generated_by: string;
  generated_at: string;
}
