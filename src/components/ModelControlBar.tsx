import React, { useState } from 'react';
import { Play, Square, Sliders, ArrowLeftRight, Check, RotateCcw } from 'lucide-react';
import { ModelInfo, DeviceStatus } from '../types/index.ts';

interface ModelControlBarProps {
  models: ModelInfo[];
  selectedModel: ModelInfo;
  deviceStatus: DeviceStatus | null;
  resolution: { width: number; height: number };
  onSelectModel: (model: ModelInfo) => void;
  onActivateModel: () => void;
  onStopModel: () => void;
  onApplyDefaults: () => void;
  onResolutionChange: (w: number, h: number) => void;
}

export const ModelControlBar: React.FC<ModelControlBarProps> = ({
  models,
  selectedModel,
  deviceStatus,
  resolution,
  onSelectModel,
  onActivateModel,
  onStopModel,
  onApplyDefaults,
  onResolutionChange,
}) => {
  const [showFineSliders, setShowFineSliders] = useState(false);

  const isFluxOrDit = Boolean(
    selectedModel.dit_kind ||
      selectedModel.id.toLowerCase().includes('flux') ||
      selectedModel.id.toLowerCase().includes('klein')
  );

  const isCurrentActive =
    deviceStatus?.state === 'running' && deviceStatus.serving_model_id === selectedModel.id;
  const isStarting = deviceStatus?.state === 'starting';

  const aspectPresets = [
    { label: '1:1', w: 1024, h: 1024 },
    { label: '3:4', w: 896, h: 1152 },
    { label: '4:3', w: 1152, h: 896 },
    { label: '9:16', w: 768, h: 1344 },
    { label: '16:9', w: 1344, h: 768 },
    { label: 'HD', w: 1280, h: 720 },
  ];

  const handleSwap = () => {
    onResolutionChange(resolution.height, resolution.width);
  };

  const handleWidthChange = (val: number) => {
    const snapped = Math.max(256, Math.min(1536, Math.round(val / 16) * 16));
    onResolutionChange(snapped, resolution.height);
  };

  const handleHeightChange = (val: number) => {
    const snapped = Math.max(256, Math.min(1536, Math.round(val / 16) * 16));
    onResolutionChange(resolution.width, snapped);
  };

  const megapixels = ((resolution.width * resolution.height) / 1_000_000).toFixed(2);
  const archLabel = isFluxOrDit ? 'FLUX.2 / DiT' : selectedModel.is_sdxl ? 'SDXL' : 'SD 1.5';
  const tokenLimitLabel = isFluxOrDit ? 'T5-XXL (∞ токенов)' : 'CLIP (77 токенов)';

  return (
    <section className="px-3.5 py-2.5 mb-3 rounded-xl bg-slate-900/90 border border-white/10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Model Selector + NPU Load / Stop / Defaults */}
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
          <select
            aria-label="Модель на хосте"
            value={selectedModel.id}
            onChange={(e) => {
              const found = models.find((m) => m.id === e.target.value);
              if (found) onSelectModel(found);
            }}
            className="min-w-[230px] max-w-xs px-3 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-xs font-semibold text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            {models.map((m) => {
              const arch = m.dit_kind ? 'DiT / Flux' : m.is_sdxl ? 'SDXL' : 'SD 1.5';
              return (
                <option key={m.id} value={m.id} className="bg-slate-900 text-white">
                  {m.name} [{arch} · {m.run_on_cpu ? 'CPU' : 'NPU'}]
                </option>
              );
            })}
          </select>

          <button
            type="button"
            disabled={isStarting}
            onClick={onActivateModel}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isCurrentActive
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white'
            }`}
          >
            {isStarting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Запуск...</span>
              </>
            ) : isCurrentActive ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Активна на NPU</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Загрузить на NPU</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onStopModel}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-white/10 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Остановить модель и освободить память NPU"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>Стоп</span>
          </button>

          <button
            type="button"
            onClick={onApplyDefaults}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-white/10 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Сбросить шаги, CFG и шедулер к рекомендуемым для выбранной модели"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Дефолт</span>
          </button>

          {/* Clean unboxed architecture metadata */}
          <div className="hidden xl:flex items-center gap-1.5 text-[11px] text-slate-400 font-mono pl-1">
            <span>{archLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{tokenLimitLabel}</span>
          </div>
        </div>

        {/* Right: Compact Resolution & Aspect Ratio Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {isFluxOrDit ? (
            <>
              <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-white/10">
                {aspectPresets.map((chip) => {
                  const isActive = resolution.width === chip.w && resolution.height === chip.h;
                  return (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => onResolutionChange(chip.w, chip.h)}
                      className={`px-2 py-1 rounded text-[11px] font-mono font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-indigo-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={handleSwap}
                  className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-mono font-semibold text-indigo-300 hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                  title="Поменять местами ширину и высоту (W ⇄ H)"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  <span>W⇄H</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setShowFineSliders((prev) => !prev)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono tabular-nums transition-colors whitespace-nowrap cursor-pointer ${
                  showFineSliders
                    ? 'bg-indigo-600/20 text-indigo-200 border-indigo-500/40'
                    : 'bg-slate-950 text-slate-200 border-white/10 hover:border-white/25'
                }`}
                title="Точная настройка ширины и высоты с шагом 16px"
              >
                <Sliders className="w-3 h-3 text-sky-400" />
                <span>{resolution.width}×{resolution.height}</span>
                <span className="text-slate-500">·</span>
                <span className="text-sky-400">{megapixels} МП</span>
              </button>
            </>
          ) : (
            selectedModel.resolutions && (
              <select
                aria-label="Разрешение NPU"
                value={`${resolution.width}x${resolution.height}`}
                onChange={(e) => {
                  const [w, h] = e.target.value.split('x').map(Number);
                  onResolutionChange(w, h);
                }}
                className="px-3 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                {selectedModel.resolutions.map(([w, h]) => (
                  <option key={`${w}x${h}`} value={`${w}x${h}`} className="bg-slate-900 text-white">
                    {w} × {h} ({((w * h) / 1_000_000).toFixed(2)} МП)
                  </option>
                ))}
              </select>
            )
          )}
        </div>
      </div>

      {/* Expandable Fine Width/Height Sliders for Flux/DiT (Hidden by default to save vertical space) */}
      {isFluxOrDit && showFineSliders && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2.5 pt-2.5 border-t border-white/8 text-xs">
          <div className="flex items-center gap-3">
            <span className="text-slate-400 w-28 shrink-0">Ширина (шаг 16):</span>
            <input
              type="range"
              min="256"
              max="1536"
              step="16"
              value={resolution.width}
              onChange={(e) => handleWidthChange(Number(e.target.value))}
              className="flex-1 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
            />
            <span className="font-mono font-bold text-sky-400 w-16 text-right tabular-nums">
              {resolution.width} px
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-slate-400 w-28 shrink-0">Высота (шаг 16):</span>
            <input
              type="range"
              min="256"
              max="1536"
              step="16"
              value={resolution.height}
              onChange={(e) => handleHeightChange(Number(e.target.value))}
              className="flex-1 h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
            />
            <span className="font-mono font-bold text-sky-400 w-16 text-right tabular-nums">
              {resolution.height} px
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
