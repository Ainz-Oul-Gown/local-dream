import React, { useState } from 'react';
import { Download, Copy, Check, Share2, Maximize2, Cpu, Sparkles, Brush } from 'lucide-react';

interface ViewportProps {
  currentImage: string | null;
  isGenerating: boolean;
  step: number;
  totalSteps: number;
  batchIndex: number;
  batchTotal: number;
  batchStatusText: string;
  telemetry: {
    durationMs: number;
    seed: number;
    width: number;
    height: number;
    modelName: string;
  } | null;
  onSendToImg2Img: (imgDataUrl: string) => void;
  onSendToInpaint?: (imgDataUrl: string) => void;
  onOpenFullscreen: (imgSrc: string) => void;
}

export const Viewport: React.FC<ViewportProps> = ({
  currentImage,
  isGenerating,
  step,
  totalSteps,
  batchIndex,
  batchTotal,
  batchStatusText,
  telemetry,
  onSendToImg2Img,
  onSendToInpaint,
  onOpenFullscreen,
}) => {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');

  const handleDownload = () => {
    if (!currentImage) return;
    const a = document.createElement('a');
    a.href = currentImage;
    a.download = `localdream-${Date.now()}.jpg`;
    a.click();
  };

  const handleCopy = async () => {
    if (!currentImage) return;
    try {
      const res = await fetch(currentImage);
      const blob = await res.blob();
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
      setCopyStatus('copied');
      setTimeout(() => setCopyStatus('idle'), 2000);
    } catch {
      setCopyStatus('error');
      setTimeout(() => setCopyStatus('idle'), 2000);
    }
  };

  const stepPct = totalSteps > 0 ? Math.min(100, Math.round((step / totalSteps) * 100)) : 0;
  const batchOverallPct =
    batchTotal > 0 ? Math.min(100, Math.round(((batchIndex - 1 + step / (totalSteps || 1)) / batchTotal) * 100)) : 0;

  return (
    <div className="flex flex-col rounded-xl bg-slate-900/90 border border-white/10 overflow-hidden">
      {/* Viewport Header: Unboxed Telemetry + Practical 1-Click Actions */}
      <div className="flex items-center justify-between px-4 py-2 bg-slate-950/60 border-b border-white/8 flex-wrap gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xs font-semibold text-slate-200 whitespace-nowrap">
            Видоискатель NPU
          </span>

          {telemetry && (
            <div className="flex items-center gap-2 font-mono text-xs text-slate-400 tabular-nums truncate">
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-sky-400">{(telemetry.durationMs / 1000).toFixed(2)} с</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-indigo-300">Seed {telemetry.seed}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{telemetry.width}×{telemetry.height}</span>
            </div>
          )}
        </div>

        {/* Action Toolbar with Clear Labels */}
        {currentImage && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSendToImg2Img(currentImage)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
              title="Использовать этот кадр как базу для Img2Img"
            >
              <Share2 className="w-3.5 h-3.5 text-sky-400" />
              <span>В Img2Img</span>
            </button>

            {onSendToInpaint && (
              <button
                type="button"
                onClick={() => onSendToInpaint(currentImage)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                title="Передать кадр в Inpaint для локальной дорисовки деталей/эмоций по маске"
              >
                <Brush className="w-3.5 h-3.5 text-fuchsia-400" />
                <span>В Inpaint</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopy}
              className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Скопировать в буфер"
            >
              {copyStatus === 'copied' ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Скачать изображение"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onOpenFullscreen(currentImage)}
              className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Полноэкранный просмотр"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Surface Canvas Area */}
      <div className="relative min-h-[420px] max-h-[560px] flex items-center justify-center bg-[#06080f] overflow-hidden p-2">
        {currentImage ? (
          <img
            src={currentImage}
            alt="Current generation"
            referrerPolicy="no-referrer"
            className="max-h-[540px] max-w-full object-contain rounded transition-opacity select-none"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-center p-8 max-w-sm text-slate-400">
            <div className="w-16 h-16 rounded-2xl bg-slate-900 border border-white/10 flex items-center justify-center mb-3">
              <Cpu className="w-7 h-7 text-indigo-400" />
            </div>
            <h3 className="text-sm font-bold text-white mb-1">Готов к генерации</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Введите промпт слева и нажмите «Сгенерировать» (или Ctrl+Enter) для запуска инференса на Snapdragon NPU
            </p>
          </div>
        )}

        {/* Live SSE Diffusion & Batch Progress Overlay */}
        {isGenerating && (
          <div className="absolute inset-0 bg-slate-950/65 backdrop-blur-[2px] flex flex-col items-center justify-end pb-6 z-20">
            <div className="w-11/12 max-w-md p-3.5 rounded-xl bg-slate-900/95 border border-indigo-500/40 shadow-2xl">
              {batchTotal > 1 && (
                <div className="flex items-center justify-between text-xs font-mono tabular-nums font-semibold text-indigo-300 mb-2 pb-1.5 border-b border-white/10">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
                    <span>Серия: Кадр {batchIndex} из {batchTotal}</span>
                  </span>
                  <span className="text-slate-400">{batchOverallPct}%</span>
                </div>
              )}

              <div className="flex items-baseline justify-between mb-1.5 font-mono tabular-nums">
                <div className="text-xl font-bold text-indigo-400">
                  <span>{step}</span>
                  <span className="text-xs font-medium text-slate-400 ml-1">/ {totalSteps} шагов</span>
                </div>
                <span className="text-xs text-indigo-300 font-bold">{stepPct}%</span>
              </div>

              <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mb-2">
                <div
                  className="h-full bg-indigo-500 transition-all duration-150"
                  style={{ width: `${stepPct}%` }}
                />
              </div>

              <p className="text-xs text-slate-300 truncate font-sans">
                {batchStatusText || 'Инференс Snapdragon NPU...'}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
