import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Upload,
  Brush,
  Eraser,
  Undo2,
  Redo2,
  FlipHorizontal2,
  RotateCcw,
  Trash2,
  Sliders,
  ClipboardPaste,
  Droplets,
} from 'lucide-react';

interface InpaintCanvasProps {
  mode: 'img2img' | 'inpaint';
  denoiseStrength: number;
  onDenoiseChange: (val: number) => void;
  onImageChange: (base64: string | null, maskBase64: string | null) => void;
  initialImageSrc?: string | null;
}

/**
 * Pure helper: converts RGBA pixel data from a transparent mask overlay layer
 * into a binary black/white RGBA buffer (#000000 for untouched, #FFFFFF for painted).
 */
export function buildBinaryMaskFromOverlayRgba(overlayRgba: Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(overlayRgba.length);
  for (let i = 0; i < overlayRgba.length; i += 4) {
    const isPainted = overlayRgba[i + 3] > 16;
    const val = isPainted ? 255 : 0;
    out[i] = val;
    out[i + 1] = val;
    out[i + 2] = val;
    out[i + 3] = 255;
  }
  return out;
}

/**
 * Pure helper: inverts the painted/unpainted state on the overlay RGBA buffer
 * so painted regions become transparent and unpainted regions become painted white.
 */
export function invertOverlayMaskRgba(overlayRgba: Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(overlayRgba.length);
  for (let i = 0; i < overlayRgba.length; i += 4) {
    const wasPainted = overlayRgba[i + 3] > 16;
    if (wasPainted) {
      out[i] = 0;
      out[i + 1] = 0;
      out[i + 2] = 0;
      out[i + 3] = 0;
    } else {
      out[i] = 255;
      out[i + 1] = 255;
      out[i + 2] = 255;
      out[i + 3] = 216;
    }
  }
  return out;
}

export const InpaintCanvas: React.FC<InpaintCanvasProps> = ({
  mode,
  denoiseStrength,
  onDenoiseChange,
  onImageChange,
  initialImageSrc,
}) => {
  const [imageSrc, setImageSrc] = useState<string | null>(initialImageSrc || null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({ width: 512, height: 512 });
  const [tool, setTool] = useState<'brush' | 'eraser'>('brush');
  const [brushSize, setBrushSize] = useState<number>(28);
  const [maskBlur, setMaskBlur] = useState<number>(4);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);

  // Undo / Redo history stacks of ImageData
  const undoStackRef = useRef<ImageData[]>([]);
  const redoStackRef = useRef<ImageData[]>([]);
  const [historyCounts, setHistoryCounts] = useState<{ undo: number; redo: number }>({ undo: 0, redo: 0 });

  // Separate overlay canvas exclusively for inpaint brush strokes
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const syncHistoryCounts = () => {
    setHistoryCounts({
      undo: undoStackRef.current.length,
      redo: redoStackRef.current.length,
    });
  };

  const getMaskBase64 = useCallback(
    (blurRadius = maskBlur): string | null => {
      if (!maskCanvasRef.current) return null;
      const overlayCanvas = maskCanvasRef.current;
      const octx = overlayCanvas.getContext('2d');
      if (!octx) return null;

      const overlayData = octx.getImageData(0, 0, overlayCanvas.width, overlayCanvas.height);
      let hasPaintedPixels = false;
      for (let i = 3; i < overlayData.data.length; i += 4) {
        if (overlayData.data[i] > 16) {
          hasPaintedPixels = true;
          break;
        }
      }
      if (!hasPaintedPixels) return null;

      const binaryBuffer = buildBinaryMaskFromOverlayRgba(overlayData.data);
      const rawMaskCanvas = document.createElement('canvas');
      rawMaskCanvas.width = overlayCanvas.width;
      rawMaskCanvas.height = overlayCanvas.height;
      const rawCtx = rawMaskCanvas.getContext('2d');
      if (!rawCtx) return null;

      const outImageData = new ImageData(new Uint8ClampedArray(binaryBuffer), overlayCanvas.width, overlayCanvas.height);
      rawCtx.putImageData(outImageData, 0, 0);

      if (blurRadius <= 0) {
        return rawMaskCanvas.toDataURL('image/png').split(',')[1];
      }

      // Apply feathering blur so latent transitions have no sharp pixel seam
      const blurredCanvas = document.createElement('canvas');
      blurredCanvas.width = overlayCanvas.width;
      blurredCanvas.height = overlayCanvas.height;
      const bctx = blurredCanvas.getContext('2d');
      if (!bctx) return rawMaskCanvas.toDataURL('image/png').split(',')[1];

      bctx.fillStyle = '#000000';
      bctx.fillRect(0, 0, blurredCanvas.width, blurredCanvas.height);
      bctx.filter = `blur(${blurRadius}px)`;
      bctx.drawImage(rawMaskCanvas, 0, 0);
      return blurredCanvas.toDataURL('image/png').split(',')[1];
    },
    [maskBlur]
  );

  const emitMaskUpdate = useCallback(
    (srcOverride?: string | null, blurOverride?: number) => {
      const activeSrc = srcOverride !== undefined ? srcOverride : imageSrc;
      if (!activeSrc) {
        onImageChange(null, null);
        return;
      }
      const b64 = activeSrc.includes(',') ? activeSrc.split(',')[1] : activeSrc;
      const mask = mode === 'inpaint' ? getMaskBase64(blurOverride ?? maskBlur) : null;
      onImageChange(b64, mask);
    },
    [imageSrc, mode, maskBlur, getMaskBase64, onImageChange]
  );

  const loadDataUrl = useCallback(
    (dataUrl: string) => {
      const normalizedUrl = dataUrl.startsWith('data:') ? dataUrl : `data:image/jpeg;base64,${dataUrl}`;
      setImageSrc(normalizedUrl);

      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || 512;
        const h = img.naturalHeight || 512;
        setDimensions({ width: w, height: h });

        requestAnimationFrame(() => {
          if (maskCanvasRef.current) {
            maskCanvasRef.current.width = w;
            maskCanvasRef.current.height = h;
            const mctx = maskCanvasRef.current.getContext('2d');
            mctx?.clearRect(0, 0, w, h);
            undoStackRef.current = [];
            redoStackRef.current = [];
            syncHistoryCounts();
          }
        });

        const b64 = normalizedUrl.includes(',') ? normalizedUrl.split(',')[1] : normalizedUrl;
        onImageChange(b64, null);
      };
      img.src = normalizedUrl;
    },
    [onImageChange]
  );

  useEffect(() => {
    if (initialImageSrc && initialImageSrc !== imageSrc) {
      loadDataUrl(initialImageSrc);
    }
  }, [initialImageSrc]);

  const handleFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (dataUrl) loadDataUrl(dataUrl);
      };
      reader.readAsDataURL(file);
    },
    [loadDataUrl]
  );

  // Support Ctrl+V image paste from clipboard and Ctrl+Z / Ctrl+Y undo/redo
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            handleFile(file);
            return;
          }
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (mode !== 'inpaint' || !imageSrc) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (undoStackRef.current.length > 0) {
          e.preventDefault();
          handleUndo();
        }
      } else if (
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z')
      ) {
        if (redoStackRef.current.length > 0) {
          e.preventDefault();
          handleRedo();
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('paste', handlePaste);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mode, imageSrc, handleFile]);

  const saveUndoSnapshot = () => {
    if (!maskCanvasRef.current) return;
    const ctx = maskCanvasRef.current.getContext('2d');
    if (!ctx) return;
    const snap = ctx.getImageData(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
    undoStackRef.current.push(snap);
    if (undoStackRef.current.length > 20) {
      undoStackRef.current.shift();
    }
    redoStackRef.current = [];
    syncHistoryCounts();
  };

  const handleUndo = () => {
    if (!maskCanvasRef.current || undoStackRef.current.length === 0) return;
    const ctx = maskCanvasRef.current.getContext('2d');
    if (!ctx) return;

    const currentSnap = ctx.getImageData(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
    redoStackRef.current.push(currentSnap);

    const prevSnap = undoStackRef.current.pop()!;
    ctx.putImageData(prevSnap, 0, 0);
    syncHistoryCounts();
    emitMaskUpdate();
  };

  const handleRedo = () => {
    if (!maskCanvasRef.current || redoStackRef.current.length === 0) return;
    const ctx = maskCanvasRef.current.getContext('2d');
    if (!ctx) return;

    const currentSnap = ctx.getImageData(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
    undoStackRef.current.push(currentSnap);

    const nextSnap = redoStackRef.current.pop()!;
    ctx.putImageData(nextSnap, 0, 0);
    syncHistoryCounts();
    emitMaskUpdate();
  };

  const handleInvertMask = () => {
    if (!maskCanvasRef.current) return;
    const ctx = maskCanvasRef.current.getContext('2d');
    if (!ctx) return;

    saveUndoSnapshot();
    const cur = ctx.getImageData(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
    const inverted = invertOverlayMaskRgba(cur.data);
    const nextData = new ImageData(new Uint8ClampedArray(inverted), maskCanvasRef.current.width, maskCanvasRef.current.height);
    ctx.putImageData(nextData, 0, 0);
    emitMaskUpdate();
  };

  const clearMask = () => {
    if (!maskCanvasRef.current) return;
    const ctx = maskCanvasRef.current.getContext('2d');
    if (ctx) {
      saveUndoSnapshot();
      ctx.clearRect(0, 0, maskCanvasRef.current.width, maskCanvasRef.current.height);
      emitMaskUpdate();
    }
  };

  const removeImage = () => {
    setImageSrc(null);
    undoStackRef.current = [];
    redoStackRef.current = [];
    syncHistoryCounts();
    onImageChange(null, null);
  };

  const paintStrokeAt = (clientX: number, clientY: number) => {
    if (!maskCanvasRef.current || mode !== 'inpaint') return;
    const canvas = maskCanvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    ctx.save();
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    }
    ctx.beginPath();
    ctx.arc(x, y, brushSize * scaleX, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const commitMaskIfDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    emitMaskUpdate();
  };

  return (
    <div className="flex flex-col gap-3 p-3.5 rounded-xl bg-slate-950/70 border border-white/10">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        className="hidden"
      />

      {!imageSrc ? (
        <div
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
          }}
          className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-white/20 hover:border-indigo-500 rounded-xl cursor-pointer text-slate-400 hover:text-white transition-all text-xs text-center"
        >
          <Upload className="w-8 h-8 mb-2 text-indigo-400" />
          <span className="font-semibold text-slate-200 mb-1">
            Перетащите изображение сюда, кликните или нажмите Ctrl+V
          </span>
          <span className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
            <ClipboardPaste className="w-3 h-3 text-indigo-400" />
            <span>Поддерживаются JPG, PNG, WEBP и прямая вставка из буфера обмена</span>
          </span>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2.5 w-full">
          {/* Two-layer stack: Clean Base Image + Separate Transparent Mask Canvas */}
          <div className="relative max-h-72 overflow-hidden rounded-lg border border-white/20 bg-black inline-block">
            <img
              src={imageSrc}
              alt="Base reference"
              draggable={false}
              className="max-h-72 max-w-full object-contain block select-none pointer-events-none"
            />
            <canvas
              ref={maskCanvasRef}
              width={dimensions.width}
              height={dimensions.height}
              onMouseDown={(e) => {
                if (mode !== 'inpaint') return;
                saveUndoSnapshot();
                setIsDrawing(true);
                paintStrokeAt(e.clientX, e.clientY);
              }}
              onMouseMove={(e) => {
                if (isDrawing) paintStrokeAt(e.clientX, e.clientY);
              }}
              onMouseUp={commitMaskIfDrawing}
              onMouseLeave={commitMaskIfDrawing}
              className={`absolute inset-0 w-full h-full ${
                mode === 'inpaint' ? 'cursor-crosshair' : 'pointer-events-none'
              }`}
            />
          </div>

          {/* Inpaint Pro Toolbar: Brush/Eraser, Undo/Redo, Invert, Clear */}
          {mode === 'inpaint' ? (
            <div className="w-full flex flex-col gap-2 bg-slate-900/80 p-2.5 rounded-xl border border-white/5 text-xs">
              <div className="flex items-center justify-between flex-wrap gap-1.5">
                {/* Brush vs Eraser */}
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-950 border border-white/10">
                  <button
                    type="button"
                    onClick={() => setTool('brush')}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold cursor-pointer transition-all ${
                      tool === 'brush'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-400 hover:text-white'
                    }`}
                    title="Рисовать маску (белая область для перегенерации)"
                  >
                    <Brush className="w-3 h-3" />
                    <span>Кисть</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTool('eraser')}
                    className={`flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold cursor-pointer transition-all ${
                      tool === 'eraser'
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-400 hover:text-white'
                    }`}
                    title="Стереть часть маски ластиком"
                  >
                    <Eraser className="w-3 h-3" />
                    <span>Ластик</span>
                  </button>
                </div>

                {/* Undo / Redo / Invert / Reset */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={historyCounts.undo === 0}
                    onClick={handleUndo}
                    className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-300 hover:text-white cursor-pointer"
                    title="Отменить мазок (Ctrl+Z)"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={historyCounts.redo === 0}
                    onClick={handleRedo}
                    className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-35 text-slate-300 hover:text-white cursor-pointer"
                    title="Повторить мазок (Ctrl+Y)"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleInvertMask}
                    className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-indigo-300 hover:text-white cursor-pointer"
                    title="Инвертировать маску (поменять местами объект и фон)"
                  >
                    <FlipHorizontal2 className="w-3 h-3" />
                    <span>Инверсия</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearMask}
                    className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                    title="Очистить всю маску"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Сброс</span>
                  </button>
                </div>
              </div>

              {/* Brush Size & Mask Blur Sliders */}
              <div className="grid grid-cols-2 gap-3 pt-1.5 border-t border-white/5">
                <div>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span>Размер ({tool === 'eraser' ? 'Ластик' : 'Кисть'})</span>
                    <span className="font-mono text-indigo-300 font-bold">{brushSize}px</span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="90"
                    value={brushSize}
                    onChange={(e) => setBrushSize(Number(e.target.value))}
                    className="w-full h-1.5 accent-indigo-400 cursor-pointer"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-[11px] text-slate-400 mb-1">
                    <span className="flex items-center gap-1">
                      <Droplets className="w-3 h-3 text-sky-400" />
                      <span>Растушёвка краёв</span>
                    </span>
                    <span className="font-mono text-sky-300 font-bold">{maskBlur}px</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="24"
                    step="2"
                    value={maskBlur}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setMaskBlur(val);
                      emitMaskUpdate(undefined, val);
                    }}
                    className="w-full h-1.5 accent-sky-400 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full flex items-center justify-between text-xs">
              <span className="text-[11px] text-slate-400 italic">
                Исходное изображение ({dimensions.width}×{dimensions.height})
              </span>
            </div>
          )}

          <div className="w-full flex items-center justify-end">
            <button
              type="button"
              onClick={removeImage}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500/15 text-rose-300 text-[11px] hover:bg-rose-500/25 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" /> Удалить фото
            </button>
          </div>
        </div>
      )}

      {/* Denoise Strength Slider */}
      <div className="pt-2 border-t border-white/5">
        <div className="flex justify-between items-center text-xs mb-1">
          <span className="text-slate-300 font-semibold flex items-center gap-1.5">
            <Sliders className="w-3 h-3 text-sky-400" />
            Сила шума (Denoise Strength)
          </span>
          <span className="font-mono text-sky-400 font-bold">{denoiseStrength.toFixed(2)}</span>
        </div>
        <input
          type="range"
          min="0.05"
          max="1.0"
          step="0.05"
          value={denoiseStrength}
          onChange={(e) => onDenoiseChange(Number(e.target.value))}
          className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
        />
      </div>
    </div>
  );
};
