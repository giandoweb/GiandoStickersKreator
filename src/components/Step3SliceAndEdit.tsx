import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CopyCheck,
  Download,
  Eraser,
  Loader2,
  Paintbrush,
  Pipette,
  RotateCcw,
  Undo2,
} from 'lucide-react';
import type { BgRemovalMethod, BrushMode, BrushStroke, StickerCellState } from '../types';
import { formatBytes, rgbToHex, STICKER_SIZE } from '../lib/imageProcessor';
import { downloadSingleStickerPng } from '../lib/whatsappBridge';

interface Step3SliceAndEditProps {
  stickers: StickerCellState[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
  onUpdateSticker: (index: number, patch: Partial<StickerCellState>) => void;
  onApplyStyleToAll: (sourceIndex: number) => void;
  isProcessingAll: boolean;
  onBack: () => void;
  onContinue: () => void;
}

type PreviewBg = 'checker-dark' | 'checker-light' | 'whatsapp';

export const Step3SliceAndEdit: React.FC<Step3SliceAndEditProps> = ({
  stickers,
  selectedIndex,
  onSelectIndex,
  onUpdateSticker,
  onApplyStyleToAll,
  isProcessingAll,
  onBack,
  onContinue,
}) => {
  const current = stickers[selectedIndex];
  const [tool, setTool] = useState<'none' | BrushMode | 'eyedropper'>('erase');
  const [brushSize, setBrushSize] = useState(28);
  const [previewBg, setPreviewBg] = useState<PreviewBg>('checker-dark');
  const [isDrawing, setIsDrawing] = useState(false);
  const [activeStroke, setActiveStroke] = useState<BrushStroke | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [appliedFlash, setAppliedFlash] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const sampleCanvasRef = useRef<HTMLCanvasElement>(null);

  // Draw live active brush preview on overlay canvas for instant zero-lag painting feedback
  useEffect(() => {
    const canvas = overlayCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, STICKER_SIZE, STICKER_SIZE);

    if (activeStroke && activeStroke.points.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = activeStroke.size;
      ctx.strokeStyle =
        activeStroke.mode === 'erase'
          ? 'rgba(239, 68, 68, 0.55)'
          : 'rgba(34, 197, 94, 0.55)';
      ctx.fillStyle = ctx.strokeStyle;

      if (activeStroke.points.length === 1) {
        ctx.beginPath();
        ctx.arc(
          activeStroke.points[0].x,
          activeStroke.points[0].y,
          activeStroke.size / 2,
          0,
          Math.PI * 2
        );
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(activeStroke.points[0].x, activeStroke.points[0].y);
        for (let i = 1; i < activeStroke.points.length; i++) {
          ctx.lineTo(activeStroke.points[i].x, activeStroke.points[i].y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    if (hoverPos && (tool === 'erase' || tool === 'restore')) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(hoverPos.x, hoverPos.y, brushSize / 2, 0, Math.PI * 2);
      ctx.strokeStyle =
        tool === 'erase' ? 'rgba(255,255,255,0.9)' : 'rgba(34,197,94,0.95)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }
  }, [activeStroke, hoverPos, tool, brushSize]);

  // Keep raw image cached on hidden sample canvas for eyedropper pixel picking
  useEffect(() => {
    if (!current?.rawDataUrl || !sampleCanvasRef.current) return;
    const img = new Image();
    img.onload = () => {
      const c = sampleCanvasRef.current;
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, STICKER_SIZE, STICKER_SIZE);
      ctx.drawImage(img, 0, 0, STICKER_SIZE, STICKER_SIZE);
    };
    img.src = current.rawDataUrl;
  }, [current?.rawDataUrl]);

  if (!current) {
    return (
      <div className="mx-auto max-w-[1360px] px-4 py-16 text-center sm:px-6 lg:px-8">
        <p className="text-base text-[#A7B0C0]">
          Nessuno sticker disponibile. Torna allo Step 2 per ritagliare una griglia 3×3.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2 text-sm font-semibold text-[#061A0E]"
        >
          Vai a Stile & Griglia
        </button>
      </div>
    );
  }

  const getCanvasPoint = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const x = ((e.clientX - rect.left) / rect.width) * STICKER_SIZE;
    const y = ((e.clientY - rect.top) / rect.height) * STICKER_SIZE;
    return {
      x: Math.max(0, Math.min(STICKER_SIZE, x)),
      y: Math.max(0, Math.min(STICKER_SIZE, y)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getCanvasPoint(e);

    if (tool === 'eyedropper') {
      const sampleCtx = sampleCanvasRef.current?.getContext('2d');
      if (sampleCtx) {
        const px = sampleCtx.getImageData(
          Math.min(STICKER_SIZE - 1, Math.floor(pt.x)),
          Math.min(STICKER_SIZE - 1, Math.floor(pt.y)),
          1,
          1
        ).data;
        const picked = rgbToHex(px[0], px[1], px[2]);
        onUpdateSticker(selectedIndex, {
          bgColor: picked,
          bgMethod: current.bgMethod === 'none' ? 'flood' : current.bgMethod,
        });
      }
      setTool('erase');
      return;
    }

    if (tool === 'erase' || tool === 'restore') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDrawing(true);
      setActiveStroke({ mode: tool, size: brushSize, points: [pt] });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getCanvasPoint(e);
    setHoverPos(pt);
    if (!isDrawing || !activeStroke) return;
    setActiveStroke((prev) =>
      prev ? { ...prev, points: [...prev.points, pt] } : null
    );
  };

  const handlePointerUp = () => {
    if (!isDrawing || !activeStroke) return;
    setIsDrawing(false);
    const finalized = activeStroke;
    setActiveStroke(null);
    onUpdateSticker(selectedIndex, {
      strokes: [...current.strokes, finalized],
      editedManually: true,
    });
  };

  const handleUndo = () => {
    if (current.strokes.length === 0) return;
    onUpdateSticker(selectedIndex, {
      strokes: current.strokes.slice(0, -1),
    });
  };

  const handleResetCell = () => {
    onUpdateSticker(selectedIndex, {
      offsetX: 0,
      offsetY: 0,
      zoom: 1,
      strokes: [],
      editedManually: false,
    });
  };

  const handleApplyAll = () => {
    onApplyStyleToAll(selectedIndex);
    setAppliedFlash(true);
    setTimeout(() => setAppliedFlash(false), 1800);
  };

  const stageBgClass =
    previewBg === 'checker-light'
      ? 'checkerboard-light'
      : previewBg === 'whatsapp'
      ? 'bg-[#0B141A]'
      : 'checkerboard-dark';

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#F2F4F8] sm:text-3xl">
            Ritaglio & Trasparenza
          </h1>
          <p className="mt-1 text-sm text-[#A7B0C0]">
            Rifinisci ogni singolo sticker in formato <span className="font-mono text-[#E5E9F0]">512×512 px</span> trasparente: regolazione sfondo, bordo bianco e pennello manuale.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A7B0C0] transition-colors hover:text-[#F2F4F8]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Griglia 3×3
          </button>
          <button
            type="button"
            onClick={onContinue}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#22C55E] px-4 py-2 text-sm font-semibold text-[#061A0E] transition-colors hover:bg-[#1FB255]"
          >
            Export WhatsApp
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left: 3x3 Sticker Selector Grid */}
        <div className="rounded-xl border border-white/[0.08] bg-[#14171D] p-4 lg:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F2F4F8]">
              I 9 sticker
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#8F98A9]">
              {String(selectedIndex + 1).padStart(2, '0')} / 09
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {stickers.map((sticker, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={sticker.id}
                  type="button"
                  onClick={() => onSelectIndex(idx)}
                  aria-label={`Seleziona sticker ${idx + 1}: ${sticker.label}`}
                  className={`checkerboard-sm group relative aspect-square overflow-hidden rounded-lg border transition-all ${
                    active
                      ? 'border-[#22C55E] ring-2 ring-[#22C55E]/40'
                      : 'border-white/10 hover:border-white/30'
                  }`}
                >
                  <img
                    src={sticker.renderedDataUrl}
                    alt={sticker.label}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain p-1"
                  />
                  <span className="absolute left-1 top-1 rounded bg-[#0C0E12]/80 px-1 py-0.5 font-mono text-[10px] leading-none text-[#E5E9F0]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 space-y-2 border-t border-white/[0.07] pt-3.5 text-xs">
            <div className="flex items-center justify-between text-[#A7B0C0]">
              <span>Sticker attivo</span>
              <span className="font-medium text-[#F2F4F8] truncate max-w-[140px]">
                {current.label}
              </span>
            </div>
            <div className="flex items-center justify-between text-[#A7B0C0]">
              <span>Dimensione PNG</span>
              <span className="font-mono tabular-nums text-[#E5E9F0]">
                512×512 · {formatBytes(current.byteSize)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => downloadSingleStickerPng(current, selectedIndex)}
              className="mt-2 flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-white/12 bg-[#1C2029] px-3 py-1.5 text-xs font-medium text-[#E5E9F0] transition-colors hover:bg-[#252A36]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Scarica {String(selectedIndex + 1).padStart(2, '0')}.png
            </button>
          </div>
        </div>

        {/* Center: Interactive HTML5 Canvas Studio */}
        <div className="rounded-xl border border-white/[0.08] bg-[#14171D] p-4 sm:p-5 lg:col-span-5">
          {/* Toolbar */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-lg bg-[#0C0E12] p-1">
              <button
                type="button"
                onClick={() => setTool('erase')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  tool === 'erase'
                    ? 'bg-red-500/20 text-red-200'
                    : 'text-[#9BA3B4] hover:text-[#F2F4F8]'
                }`}
              >
                <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                Cancella
              </button>
              <button
                type="button"
                onClick={() => setTool('restore')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  tool === 'restore'
                    ? 'bg-[#22C55E]/20 text-[#9BF0B8]'
                    : 'text-[#9BA3B4] hover:text-[#F2F4F8]'
                }`}
              >
                <Paintbrush className="h-3.5 w-3.5" aria-hidden="true" />
                Ripristina
              </button>
              <button
                type="button"
                onClick={() => setTool('eyedropper')}
                title="Campiona il colore di sfondo cliccando sulla tela"
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  tool === 'eyedropper'
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'text-[#9BA3B4] hover:text-[#F2F4F8]'
                }`}
              >
                <Pipette className="h-3.5 w-3.5" aria-hidden="true" />
                Colore
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={current.strokes.length === 0}
                onClick={handleUndo}
                title="Annulla ultimo tratto"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-[#CBD2DF] hover:bg-[#1C2029] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleResetCell}
                title="Ripristina ritaglio e pennelli di questo sticker"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-[#CBD2DF] hover:bg-[#1C2029]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Interactive Canvas Stage */}
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              setHoverPos(null);
              if (isDrawing) handlePointerUp();
            }}
            className={`relative mx-auto aspect-square w-full max-w-[460px] touch-none select-none overflow-hidden rounded-lg border border-white/12 ${stageBgClass} ${
              tool === 'eyedropper' ? 'cursor-crosshair' : 'cursor-none'
            }`}
          >
            <img
              src={current.renderedDataUrl}
              alt={current.label}
              draggable={false}
              referrerPolicy="no-referrer"
              className="pointer-events-none h-full w-full object-contain"
            />
            <canvas
              ref={overlayCanvasRef}
              width={STICKER_SIZE}
              height={STICKER_SIZE}
              className="pointer-events-none absolute inset-0 h-full w-full"
            />
            <canvas
              ref={sampleCanvasRef}
              width={STICKER_SIZE}
              height={STICKER_SIZE}
              className="hidden"
            />
          </div>

          {/* Brush size & preview background switcher */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-1 items-center gap-3 min-w-[170px]">
              <span className="shrink-0 text-xs text-[#CBD2DF]">Pennello</span>
              <input
                type="range"
                min={6}
                max={90}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="studio-slider flex-1"
              />
              <span className="w-8 text-right font-mono text-xs tabular-nums text-[#9BA3B4]">
                {brushSize}
              </span>
            </div>

            <div className="inline-flex rounded-lg bg-[#0C0E12] p-1 text-xs">
              {(
                [
                  { id: 'checker-dark', label: 'Scuro' },
                  { id: 'checker-light', label: 'Chiaro' },
                  { id: 'whatsapp', label: 'WA' },
                ] as const
              ).map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setPreviewBg(bg.id)}
                  className={`rounded-md px-2.5 py-1 font-medium transition-colors ${
                    previewBg === bg.id
                      ? 'bg-[#262C38] text-[#F2F4F8]'
                      : 'text-[#8F98A9] hover:text-[#F2F4F8]'
                  }`}
                >
                  {bg.label}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-2.5 text-center text-xs text-[#8F98A9]">
            {tool === 'eyedropper'
              ? 'Clicca su una zona di sfondo per campionare il colore da rimuovere.'
              : tool === 'erase'
              ? 'Trascina con il mouse o il dito per cancellare residui di sfondo.'
              : 'Trascina per ripristinare parti originali del soggetto rimosse per errore.'}
          </p>
        </div>

        {/* Right: Parameters Panel */}
        <div className="space-y-5 rounded-xl border border-white/[0.08] bg-[#14171D] p-5 lg:col-span-4">
          {/* Background Removal */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-[#F2F4F8]">
              Rimozione sfondo automatica
            </h2>
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#0C0E12] p-1 text-xs">
              {(
                [
                  { id: 'flood', label: 'Bordi' },
                  { id: 'global', label: 'Globale' },
                  { id: 'none', label: 'Off' },
                ] as Array<{ id: BgRemovalMethod; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSticker(selectedIndex, { bgMethod: opt.id })}
                  className={`rounded-md py-1.5 font-medium transition-colors ${
                    current.bgMethod === opt.id
                      ? 'bg-[#22C55E] text-[#061A0E]'
                      : 'text-[#9BA3B4] hover:text-[#F2F4F8]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {current.bgMethod !== 'none' && (
              <>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs text-[#CBD2DF]">Colore sfondo</span>
                  <div className="flex items-center gap-1.5">
                    {['#ffffff', '#00ff00', '#000000'].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => onUpdateSticker(selectedIndex, { bgColor: hex })}
                        aria-label={`Imposta sfondo ${hex}`}
                        className={`h-6 w-6 rounded border ${
                          current.bgColor.toLowerCase() === hex
                            ? 'border-[#22C55E] ring-1 ring-[#22C55E]'
                            : 'border-white/25'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                    <input
                      type="color"
                      value={current.bgColor}
                      onChange={(e) =>
                        onUpdateSticker(selectedIndex, { bgColor: e.target.value })
                      }
                      aria-label="Scegli colore di sfondo personalizzato"
                      className="h-6 w-8 cursor-pointer rounded border border-white/20 bg-transparent p-0"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-[#CBD2DF]">Tolleranza colore</span>
                    <span className="font-mono tabular-nums text-[#9BA3B4]">
                      {current.tolerance}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={85}
                    value={current.tolerance}
                    onChange={(e) =>
                      onUpdateSticker(selectedIndex, { tolerance: Number(e.target.value) })
                    }
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-[#CBD2DF]">Sfumatura anti-scalettatura</span>
                    <span className="font-mono tabular-nums text-[#9BA3B4]">
                      {current.feather}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={30}
                    value={current.feather}
                    onChange={(e) =>
                      onUpdateSticker(selectedIndex, { feather: Number(e.target.value) })
                    }
                    className="studio-slider w-full"
                  />
                </div>
              </>
            )}
          </div>

          <hr className="border-white/[0.08]" />

          {/* White Outline */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label
                htmlFor="outline-toggle"
                className="text-sm font-semibold text-[#F2F4F8]"
              >
                Bordo bianco sticker
              </label>
              <button
                id="outline-toggle"
                type="button"
                role="switch"
                aria-checked={current.outlineEnabled}
                onClick={() =>
                  onUpdateSticker(selectedIndex, {
                    outlineEnabled: !current.outlineEnabled,
                  })
                }
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  current.outlineEnabled ? 'bg-[#22C55E]' : 'bg-[#2A3140]'
                }`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                    current.outlineEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {current.outlineEnabled && (
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-[#CBD2DF]">Spessore bordo</span>
                  <span className="font-mono tabular-nums text-[#9BA3B4]">
                    {current.outlineWidth} px
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={22}
                  value={current.outlineWidth}
                  onChange={(e) =>
                    onUpdateSticker(selectedIndex, {
                      outlineWidth: Number(e.target.value),
                    })
                  }
                  className="studio-slider w-full"
                />
              </div>
            )}
          </div>

          <hr className="border-white/[0.08]" />

          {/* Manual Crop / Position */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F2F4F8]">
                Zoom & Posizione
              </h2>
              <button
                type="button"
                onClick={() =>
                  onUpdateSticker(selectedIndex, { offsetX: 0, offsetY: 0, zoom: 1 })
                }
                className="text-xs font-medium text-[#9BA3B4] hover:text-[#F2F4F8]"
              >
                Centra
              </button>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <span className="text-[#CBD2DF]">Zoom</span>
                <span className="font-mono tabular-nums text-[#9BA3B4]">
                  {Math.round(current.zoom * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0.65}
                max={1.75}
                step={0.01}
                value={current.zoom}
                onChange={(e) =>
                  onUpdateSticker(selectedIndex, { zoom: Number(e.target.value) })
                }
                className="studio-slider w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-[#CBD2DF]">Offset X</span>
                  <span className="font-mono tabular-nums text-[#9BA3B4]">
                    {current.offsetX}
                  </span>
                </div>
                <input
                  type="range"
                  min={-140}
                  max={140}
                  value={current.offsetX}
                  onChange={(e) =>
                    onUpdateSticker(selectedIndex, { offsetX: Number(e.target.value) })
                  }
                  className="studio-slider w-full"
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-[#CBD2DF]">Offset Y</span>
                  <span className="font-mono tabular-nums text-[#9BA3B4]">
                    {current.offsetY}
                  </span>
                </div>
                <input
                  type="range"
                  min={-140}
                  max={140}
                  value={current.offsetY}
                  onChange={(e) =>
                    onUpdateSticker(selectedIndex, { offsetY: Number(e.target.value) })
                  }
                  className="studio-slider w-full"
                />
              </div>
            </div>
          </div>

          <hr className="border-white/[0.08]" />

          {/* Batch apply */}
          <button
            type="button"
            disabled={isProcessingAll}
            onClick={handleApplyAll}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1C2029] px-4 py-2 text-sm font-medium text-[#F2F4F8] transition-colors hover:border-[#22C55E]/60 hover:bg-[#232834] disabled:opacity-60"
          >
            {isProcessingAll ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#22C55E]" aria-hidden="true" />
            ) : (
              <CopyCheck className="h-4 w-4 text-[#22C55E]" aria-hidden="true" />
            )}
            {appliedFlash
              ? 'Applicato a tutti i 9!'
              : 'Applica sfondo e bordo a tutti i 9'}
          </button>
        </div>
      </div>
    </div>
  );
};
