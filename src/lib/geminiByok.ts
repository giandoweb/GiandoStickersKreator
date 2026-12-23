import type {
  ExpressionPackPreset,
  GeminiImageModel,
  KeyTestResult,
  StickerStylePreset,
} from '../types';
import { buildGridPrompt } from '../data/presets';

export const API_KEY_STORAGE_KEY = 'stickergrid_wa_gemini_key';
export const API_MODEL_STORAGE_KEY = 'stickergrid_wa_gemini_model';

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

export function loadStoredApiKey(): string {
  try {
    return window.localStorage.getItem(API_KEY_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveStoredApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      window.localStorage.setItem(API_KEY_STORAGE_KEY, trimmed);
    } else {
      window.localStorage.removeItem(API_KEY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredApiKey(): void {
  try {
    window.localStorage.removeItem(API_KEY_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function loadStoredModel(): GeminiImageModel {
  try {
    const value = window.localStorage.getItem(API_MODEL_STORAGE_KEY);
    if (value === 'gemini-nano-banana-3' || value === 'gemini-3.1-flash-lite-image') {
      return value;
    }
  } catch {
    // Ignore
  }
  return 'gemini-3.1-flash-lite-image';
}

export function saveStoredModel(model: GeminiImageModel): void {
  try {
    window.localStorage.setItem(API_MODEL_STORAGE_KEY, model);
  } catch {
    // Ignore
  }
}

function parseDataUrl(dataUrl: string): { mimeType: string; base64: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Formato immagine non valido. Ricarica la foto in JPG, PNG o WEBP.');
  }
  return { mimeType: match[1], base64: match[2] };
}

function extractErrorMessage(status: number, bodyText: string): string {
  let detail = '';
  try {
    const parsed = JSON.parse(bodyText);
    detail = parsed?.error?.message || parsed?.message || '';
  } catch {
    detail = bodyText.slice(0, 180);
  }

  if (status === 400 && /API_KEY_INVALID|invalid.*key/i.test(detail)) {
    return 'Chiave API non valida. Controlla di aver copiato l’intera Gemini API Key da Google AI Studio.';
  }
  if (status === 403) {
    return 'Accesso negato (403): verifica che la chiave sia attiva e abbia i permessi per la Gemini API.';
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(detail)) {
    return 'Quota esaurita (429): il modello scelto richiede crediti/piano attivo sulla tua chiave. Puoi comunque usare la Modalità Locale con una griglia 3×3 pronta.';
  }
  if (status === 404) {
    return `Modello non disponibile su questa chiave (404). ${detail ? `Dettaglio: ${detail}` : ''}`.trim();
  }
  return `Errore Gemini (${status})${detail ? `: ${detail}` : '.'}`;
}

export async function testGeminiApiKey(apiKey: string): Promise<KeyTestResult> {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    return {
      valid: false,
      message: 'Inserisci una Gemini API Key prima di avviare il test.',
      availableImageModels: [],
      checkedAt: Date.now(),
    };
  }

  try {
    const res = await fetch(`${GEMINI_API_BASE}/models?pageSize=100`, {
      method: 'GET',
      headers: {
        'x-goog-api-key': trimmed,
      },
    });

    const text = await res.text();
    if (!res.ok) {
      return {
        valid: false,
        message: extractErrorMessage(res.status, text),
        availableImageModels: [],
        checkedAt: Date.now(),
      };
    }

    const data = JSON.parse(text) as {
      models?: Array<{ name?: string; displayName?: string }>;
    };

    const models = (data.models ?? [])
      .map((m) => (m.name ?? '').replace(/^models\//, ''))
      .filter(Boolean);

    const imageModels = models.filter((name) =>
      /flash-lite-image|nano-banana|pro-image|imagen|flash-image/i.test(name)
    );

    const preferredFound = imageModels.filter((name) =>
      ['gemini-3.1-flash-lite-image', 'gemini-nano-banana-3', 'gemini-3-pro-image'].includes(name)
    );

    return {
      valid: true,
      message:
        preferredFound.length > 0
          ? `Chiave valida! Modelli immagine rilevati: ${preferredFound.join(', ')}.`
          : `Chiave valida! Connessa a ${models.length} modelli Gemini. Se la generazione immagine segnala 403/429, attiva la fatturazione sulla chiave.`,
      availableImageModels: imageModels,
      checkedAt: Date.now(),
    };
  } catch (error) {
    const msg = error instanceof Error ? error.message : 'Errore di rete.';
    return {
      valid: false,
      message: `Impossibile contattare Google API: ${msg}`,
      availableImageModels: [],
      checkedAt: Date.now(),
    };
  }
}

export interface GenerateGridParams {
  apiKey: string;
  model: GeminiImageModel;
  sourceImageDataUrl: string;
  style: StickerStylePreset;
  pack: ExpressionPackPreset;
  customPrompt: string;
  backgroundHex: '#ffffff' | '#00ff00';
}

export interface GenerateGridResult {
  imageDataUrl: string;
  usedModel: string;
}

function extractImageFromInteractionResponse(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as {
    output_image?: { data?: string; mime_type?: string };
    steps?: Array<{
      type?: string;
      content?: Array<{ type?: string; data?: string; mime_type?: string }>;
    }>;
  };

  if (obj.output_image?.data) {
    const mime = obj.output_image.mime_type || 'image/png';
    return `data:${mime};base64,${obj.output_image.data}`;
  }

  for (const step of obj.steps ?? []) {
    if (step.type === 'model_output') {
      for (const block of step.content ?? []) {
        if (block.type === 'image' && block.data) {
          const mime = block.mime_type || 'image/png';
          return `data:${mime};base64,${block.data}`;
        }
      }
    }
  }

  return null;
}

function extractImageFromGenerateContentResponse(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object') return null;
  const obj = payload as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          inlineData?: { data?: string; mimeType?: string };
          inline_data?: { data?: string; mime_type?: string };
        }>;
      };
    }>;
  };

  for (const candidate of obj.candidates ?? []) {
    for (const part of candidate.content?.parts ?? []) {
      const data = part.inlineData?.data ?? part.inline_data?.data;
      const mime = part.inlineData?.mimeType ?? part.inline_data?.mime_type ?? 'image/png';
      if (data) {
        return `data:${mime};base64,${data}`;
      }
    }
  }

  return null;
}

export async function generateStickerGridImage({
  apiKey,
  model,
  sourceImageDataUrl,
  style,
  pack,
  customPrompt,
  backgroundHex,
}: GenerateGridParams): Promise<GenerateGridResult> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error(
      'Nessuna Gemini API Key configurata. Inserisci la tua chiave nello Step 1 oppure passa alla Modalità Locale caricando una griglia 3×3.'
    );
  }

  const { mimeType, base64 } = parseDataUrl(sourceImageDataUrl);
  const prompt = buildGridPrompt(style, pack, customPrompt, backgroundHex);

  const responseFormat: Record<string, string> = {
    type: 'image',
    aspect_ratio: '1:1',
  };
  if (model === 'gemini-nano-banana-3') {
    responseFormat.image_size = '2K';
  }

  // Primary call via Gemini Interactions API REST endpoint directly from user's browser (BYOK)
  const interactionRes = await fetch(`${GEMINI_API_BASE}/interactions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': trimmedKey,
    },
    body: JSON.stringify({
      model,
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: base64,
        },
        {
          type: 'text',
          text: prompt,
        },
      ],
      response_format: responseFormat,
      store: false,
    }),
  });

  if (interactionRes.ok) {
    const json = await interactionRes.json();
    const extracted = extractImageFromInteractionResponse(json);
    if (extracted) {
      return { imageDataUrl: extracted, usedModel: model };
    }
  }

  const interactionErrText = await interactionRes.text().catch(() => '');

  // If quota or key invalid, surface directly without redundant retry
  if (
    interactionRes.status === 401 ||
    interactionRes.status === 403 ||
    interactionRes.status === 429
  ) {
    throw new Error(extractErrorMessage(interactionRes.status, interactionErrText));
  }

  // Compatibility fallback for older browser-accessible generateContent image endpoints
  const gcRes = await fetch(`${GEMINI_API_BASE}/models/${model}:generateContent`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': trimmedKey,
    },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [
            { inline_data: { mime_type: mimeType, data: base64 } },
            { text: prompt },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ['IMAGE'],
      },
    }),
  });

  if (!gcRes.ok) {
    const gcErrText = await gcRes.text().catch(() => '');
    throw new Error(
      extractErrorMessage(
        gcRes.status,
        gcErrText || interactionErrText
      )
    );
  }

  const gcJson = await gcRes.json();
  const extractedGc = extractImageFromGenerateContentResponse(gcJson);
  if (!extractedGc) {
    throw new Error(
      'La risposta del modello non contiene un’immagine. Prova a semplificare il prompt o cambia stile/modello.'
    );
  }

  return { imageDataUrl: extractedGc, usedModel: model };
}
