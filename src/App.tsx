import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TopBar } from './components/TopBar';
import { StatusModeBar } from './components/StatusModeBar';
import { Step1KeyAndPhoto } from './components/Step1KeyAndPhoto';
import { Step2StyleAndGrid } from './components/Step2StyleAndGrid';
import { Step3SliceAndEdit } from './components/Step3SliceAndEdit';
import { Step4ExportPack } from './components/Step4ExportPack';
import { ImportWhatsAppModal } from './components/ImportWhatsAppModal';
import { DEMO_ASSETS, EXPRESSION_PACKS, STICKER_STYLES } from './data/presets';
import {
  clearStoredApiKey,
  generateStickerGridImage,
  loadStoredApiKey,
  loadStoredModel,
  saveStoredApiKey,
  saveStoredModel,
  testGeminiApiKey,
} from './lib/geminiByok';
import {
  detectDominantBackgroundColor,
  fileToDataUrl,
  renderStickerCell,
  sliceGrid3x3,
  urlToDataUrl,
} from './lib/imageProcessor';
import type {
  GeminiImageModel,
  KeyTestResult,
  PackMetadata,
  StepId,
  StickerCellState,
} from './types';

export default function App() {
  const [currentStep, setCurrentStep] = useState<StepId>(1);
  const [importModalOpen, setImportModalOpen] = useState(false);

  // BYOK Key state (localStorage only — zero centralized cost)
  const [apiKey, setApiKey] = useState<string>(() => loadStoredApiKey());
  const [model, setModel] = useState<GeminiImageModel>(() => loadStoredModel());
  const [isTestingKey, setIsTestingKey] = useState(false);
  const [keyTestResult, setKeyTestResult] = useState<KeyTestResult | null>(null);

  // Source photo & grid state
  const [sourcePhotoUrl, setSourcePhotoUrl] = useState<string | null>(null);
  const [sourcePhotoName, setSourcePhotoName] = useState('');
  const [selectedStyleId, setSelectedStyleId] = useState<string>(STICKER_STYLES[0].id);
  const [selectedPackId, setSelectedPackId] = useState<string>(EXPRESSION_PACKS[0].id);
  const [customPrompt, setCustomPrompt] = useState('');
  const [gridBgHex, setGridBgHex] = useState<'#ffffff' | '#00ff00'>('#ffffff');

  const [gridImageUrl, setGridImageUrl] = useState<string | null>(null);
  const [gridSourceLabel, setGridSourceLabel] = useState('');
  const [outerInsetPct, setOuterInsetPct] = useState(0);
  const [gutterTrimPct, setGutterTrimPct] = useState(0);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [isSlicing, setIsSlicing] = useState(false);
  const [isProcessingAll, setIsProcessingAll] = useState(false);

  // Sliced & edited 9 stickers
  const [stickers, setStickers] = useState<StickerCellState[]>([]);
  const [selectedStickerIndex, setSelectedStickerIndex] = useState(0);

  // Export pack metadata
  const [metadata, setMetadata] = useState<PackMetadata>({
    packName: 'Il mio Pack Sticker',
    publisher: 'StickerGrid WA',
    identifier: '',
    trayStickerIndex: 0,
  });

  // Hidden file input for StatusModeBar quick "Carica griglia 3x3 pronta" button
  const quickGridInputRef = useRef<HTMLInputElement>(null);

  const hasApiKey = apiKey.trim().length > 0;
  const appMode = hasApiKey ? 'ai-byok' : 'local';

  // Persist API key & model only in localStorage
  const handleSaveApiKey = (newKey: string) => {
    setApiKey(newKey);
    saveStoredApiKey(newKey);
    setKeyTestResult(null);
  };

  const handleClearApiKey = () => {
    setApiKey('');
    clearStoredApiKey();
    setKeyTestResult(null);
  };

  const handleChangeModel = (nextModel: GeminiImageModel) => {
    setModel(nextModel);
    saveStoredModel(nextModel);
  };

  const handleTestKey = async (keyToTest: string) => {
    setIsTestingKey(true);
    try {
      const result = await testGeminiApiKey(keyToTest);
      setKeyTestResult(result);
    } finally {
      setIsTestingKey(false);
    }
  };

  const sliceAndProcessGrid = useCallback(
    async (
      targetGridUrl: string,
      opts?: {
        styleId?: string;
        packId?: string;
        bgColor?: string;
        tolerance?: number;
        outerInset?: number;
        gutterTrim?: number;
      }
    ) => {
      setIsSlicing(true);
      try {
        const style =
          STICKER_STYLES.find((s) => s.id === (opts?.styleId ?? selectedStyleId)) ??
          STICKER_STYLES[0];
        const pack =
          EXPRESSION_PACKS.find((p) => p.id === (opts?.packId ?? selectedPackId)) ??
          EXPRESSION_PACKS[0];

        const rawTiles = await sliceGrid3x3(
          targetGridUrl,
          opts?.outerInset ?? outerInsetPct,
          opts?.gutterTrim ?? gutterTrimPct
        );

        const detectedBg =
          opts?.bgColor ?? (await detectDominantBackgroundColor(targetGridUrl));

        const renderedList: StickerCellState[] = await Promise.all(
          rawTiles.map(async (rawDataUrl, idx) => {
            const expr = pack.items[idx] ?? {
              label: `Sticker ${idx + 1}`,
              emoji: '😄',
            };
            const base: StickerCellState = {
              id: idx + 1,
              label: expr.label,
              emoji: expr.emoji,
              rawDataUrl,
              renderedDataUrl: rawDataUrl,
              byteSize: 0,
              offsetX: 0,
              offsetY: 0,
              zoom: 1,
              bgMethod: 'flood',
              bgColor: detectedBg,
              tolerance: opts?.tolerance ?? 24,
              feather: 10,
              outlineEnabled: style.suggestedOutline,
              outlineWidth: style.defaultStrokeWidth,
              outlineColor: '#ffffff',
              strokes: [],
              editedManually: false,
            };
            const rendered = await renderStickerCell(base);
            return {
              ...base,
              renderedDataUrl: rendered.dataUrl,
              byteSize: rendered.byteSize,
            };
          })
        );

        setStickers(renderedList);
        setSelectedStickerIndex(0);
        setCurrentStep(3);
      } catch (err) {
        setGenerationError(
          err instanceof Error ? err.message : 'Errore durante il ritaglio della griglia 3×3.'
        );
      } finally {
        setIsSlicing(false);
      }
    },
    [selectedStyleId, selectedPackId, outerInsetPct, gutterTrimPct]
  );

  const handleUploadReadyGrid = (url: string, name: string) => {
    setGenerationError(null);
    setGridImageUrl(url);
    setGridSourceLabel(`Griglia locale: ${name}`);
    setOuterInsetPct(0);
    setGutterTrimPct(0);
    setCurrentStep(2);
  };

  const handleSelectDemoGrid = async (demoId: string) => {
    const demo = DEMO_ASSETS.demoGrids.find((d) => d.id === demoId);
    if (!demo) return;
    setGenerationError(null);
    try {
      const dataUrl = await urlToDataUrl(demo.url);
      setSelectedStyleId(demo.styleId);
      setSelectedPackId(demo.packId);
      setGridImageUrl(dataUrl);
      setGridSourceLabel(`Demo locale: ${demo.title}`);
      setOuterInsetPct(0);
      setGutterTrimPct(0);
      setMetadata((prev) => ({
        ...prev,
        packName: demo.packName,
        publisher: demo.publisher,
      }));
      await sliceAndProcessGrid(dataUrl, {
        styleId: demo.styleId,
        packId: demo.packId,
        bgColor: demo.bgColor,
        tolerance: demo.tolerance,
        outerInset: 0,
        gutterTrim: 0,
      });
    } catch {
      setGenerationError('Impossibile caricare la griglia demo.');
    }
  };

  const handleGenerateWithAi = async () => {
    if (!sourcePhotoUrl || !hasApiKey) return;
    setIsGenerating(true);
    setGenerationError(null);

    try {
      const style =
        STICKER_STYLES.find((s) => s.id === selectedStyleId) ?? STICKER_STYLES[0];
      const pack =
        EXPRESSION_PACKS.find((p) => p.id === selectedPackId) ?? EXPRESSION_PACKS[0];

      const result = await generateStickerGridImage({
        apiKey,
        model,
        sourceImageDataUrl: sourcePhotoUrl,
        style,
        pack,
        customPrompt,
        backgroundHex: gridBgHex,
      });

      setGridImageUrl(result.imageDataUrl);
      setGridSourceLabel(`Generata con ${result.usedModel} · ${style.name}`);
      setOuterInsetPct(0);
      setGutterTrimPct(0);
      setMetadata((prev) => ({
        ...prev,
        packName: prev.packName === 'Il mio Pack Sticker' ? pack.name : prev.packName,
      }));
    } catch (err) {
      setGenerationError(
        err instanceof Error
          ? err.message
          : 'Errore nella generazione con la chiave AI personale.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  // Re-render a single sticker smoothly when its editing parameters change
  const renderTimersRef = useRef<Record<number, number>>({});
  const handleUpdateSticker = useCallback(
    (index: number, patch: Partial<StickerCellState>) => {
      setStickers((prev) => {
        const next = [...prev];
        const current = next[index];
        if (!current) return prev;
        const updated = { ...current, ...patch };
        next[index] = updated;

        const requiresRerender =
          'offsetX' in patch ||
          'offsetY' in patch ||
          'zoom' in patch ||
          'bgMethod' in patch ||
          'bgColor' in patch ||
          'tolerance' in patch ||
          'feather' in patch ||
          'outlineEnabled' in patch ||
          'outlineWidth' in patch ||
          'outlineColor' in patch ||
          'strokes' in patch;

        if (requiresRerender) {
          window.clearTimeout(renderTimersRef.current[index]);
          renderTimersRef.current[index] = window.setTimeout(() => {
            void renderStickerCell(updated).then((res) => {
              setStickers((latest) => {
                const copy = [...latest];
                if (!copy[index]) return latest;
                copy[index] = {
                  ...copy[index],
                  renderedDataUrl: res.dataUrl,
                  byteSize: res.byteSize,
                };
                return copy;
              });
            });
          }, 45);
        }

        return next;
      });
    },
    []
  );

  // Apply background removal & outline settings of the active sticker to all 9 cells
  const handleApplyStyleToAll = useCallback(
    async (sourceIndex: number) => {
      const source = stickers[sourceIndex];
      if (!source) return;
      setIsProcessingAll(true);
      try {
        const updatedList = await Promise.all(
          stickers.map(async (item) => {
            const merged: StickerCellState = {
              ...item,
              bgMethod: source.bgMethod,
              bgColor: source.bgColor,
              tolerance: source.tolerance,
              feather: source.feather,
              outlineEnabled: source.outlineEnabled,
              outlineWidth: source.outlineWidth,
              outlineColor: source.outlineColor,
            };
            const res = await renderStickerCell(merged);
            return {
              ...merged,
              renderedDataUrl: res.dataUrl,
              byteSize: res.byteSize,
            };
          })
        );
        setStickers(updatedList);
      } finally {
        setIsProcessingAll(false);
      }
    },
    [stickers]
  );

  // Cleanup pending render timers on unmount
  useEffect(() => {
    const timers = renderTimersRef.current;
    return () => {
      Object.values(timers).forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const handleSelectStep = (step: StepId) => {
    if (step === 3 && stickers.length === 0 && gridImageUrl) {
      void sliceAndProcessGrid(gridImageUrl);
      return;
    }
    setCurrentStep(step);
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#0C0E12] text-[#F2F4F8]">
      <TopBar
        currentStep={currentStep}
        onSelectStep={handleSelectStep}
        hasGrid={Boolean(gridImageUrl)}
        hasStickers={stickers.length > 0}
        onOpenImportModal={() => setImportModalOpen(true)}
      />

      <StatusModeBar
        mode={appMode}
        hasApiKey={hasApiKey}
        keyTestResult={keyTestResult}
        currentStep={currentStep}
        onJumpToKey={() => setCurrentStep(1)}
        onUploadGridDirect={() => quickGridInputRef.current?.click()}
      />

      <main className="flex-1">
        {currentStep === 1 && (
          <Step1KeyAndPhoto
            sourcePhotoUrl={sourcePhotoUrl}
            sourcePhotoName={sourcePhotoName}
            onSetSourcePhoto={(url, name) => {
              setSourcePhotoUrl(url);
              setSourcePhotoName(name);
            }}
            onClearSourcePhoto={() => {
              setSourcePhotoUrl(null);
              setSourcePhotoName('');
            }}
            onUploadReadyGrid={handleUploadReadyGrid}
            onSelectDemoGrid={(id) => void handleSelectDemoGrid(id)}
            apiKey={apiKey}
            onSaveApiKey={handleSaveApiKey}
            onClearApiKey={handleClearApiKey}
            model={model}
            onChangeModel={handleChangeModel}
            onTestKey={handleTestKey}
            isTestingKey={isTestingKey}
            keyTestResult={keyTestResult}
            onContinue={() => setCurrentStep(2)}
          />
        )}

        {currentStep === 2 && (
          <Step2StyleAndGrid
            sourcePhotoUrl={sourcePhotoUrl}
            hasApiKey={hasApiKey}
            selectedStyleId={selectedStyleId}
            onSelectStyle={setSelectedStyleId}
            selectedPackId={selectedPackId}
            onSelectPack={setSelectedPackId}
            customPrompt={customPrompt}
            onChangeCustomPrompt={setCustomPrompt}
            gridBgHex={gridBgHex}
            onChangeGridBgHex={setGridBgHex}
            gridImageUrl={gridImageUrl}
            gridSourceLabel={gridSourceLabel}
            outerInsetPct={outerInsetPct}
            onChangeOuterInsetPct={setOuterInsetPct}
            gutterTrimPct={gutterTrimPct}
            onChangeGutterTrimPct={setGutterTrimPct}
            isGenerating={isGenerating}
            generationError={generationError}
            onGenerateWithAi={handleGenerateWithAi}
            onUploadReadyGrid={handleUploadReadyGrid}
            onSelectDemoGrid={(id) => void handleSelectDemoGrid(id)}
            onSliceAndContinue={async () => {
              if (gridImageUrl) {
                await sliceAndProcessGrid(gridImageUrl);
              }
            }}
            isSlicing={isSlicing}
            onBack={() => setCurrentStep(1)}
          />
        )}

        {currentStep === 3 && (
          <Step3SliceAndEdit
            stickers={stickers}
            selectedIndex={selectedStickerIndex}
            onSelectIndex={setSelectedStickerIndex}
            onUpdateSticker={handleUpdateSticker}
            onApplyStyleToAll={(idx) => void handleApplyStyleToAll(idx)}
            isProcessingAll={isProcessingAll}
            onBack={() => setCurrentStep(2)}
            onContinue={() => setCurrentStep(4)}
          />
        )}

        {currentStep === 4 && (
          <Step4ExportPack
            stickers={stickers}
            metadata={metadata}
            onChangeMetadata={(patch) =>
              setMetadata((prev) => ({ ...prev, ...patch }))
            }
            onUpdateStickerMeta={(idx, patch) => handleUpdateSticker(idx, patch)}
            onOpenImportModal={() => setImportModalOpen(true)}
            onBack={() => setCurrentStep(3)}
          />
        )}
      </main>

      <footer className="border-t border-white/[0.06] bg-[#0C0E12] py-5">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#7E8799] sm:px-6 lg:px-8">
          <span>StickerGrid WA · Web app statica BYOK pronta per GitHub Pages</span>
          <span>Elaborazione locale via HTML5 Canvas · PNG 512×512 trasparenti</span>
        </div>
      </footer>

      <ImportWhatsAppModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        metadata={metadata}
        stickers={stickers}
      />

      {/* Global quick-upload input for StatusModeBar */}
      <input
        ref={quickGridInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            void fileToDataUrl(file).then((url) =>
              handleUploadReadyGrid(url, file.name)
            );
          }
          e.target.value = '';
        }}
      />
    </div>
  );
}
