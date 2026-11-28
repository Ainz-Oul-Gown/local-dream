import React, { useState } from 'react';
import {
  Play,
  Square,
  Dices,
  Sliders,
  Repeat,
  Clock,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Waves,
  Flame,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ThermalBaselineResult } from '../utils/npuThermalGuard.ts';

interface StudioControlsProps {
  steps: number;
  cfg: number;
  scheduler: string;
  outputFormat: 'jpeg' | 'png';
  seed: number;
  batchCount: number;
  cooldownMs: number;
  isGenerating: boolean;
  karras: boolean;
  adaptiveCooldown?: boolean;
  thermalStats?: ThermalBaselineResult | null;
  soundEnabled?: boolean;
  selectedModelName?: string;
  resolution?: { width: number; height: number };
  tokenCount?: number;
  showGenerateButton?: boolean;
  onStepsChange: (v: number) => void;
  onCfgChange: (v: number) => void;
  onSchedulerChange: (v: string) => void;
  onOutputFormatChange: (v: 'jpeg' | 'png') => void;
  onSeedChange: (v: number) => void;
  onBatchCountChange: (v: number) => void;
  onCooldownChange: (v: number) => void;
  onKarrasChange: (v: boolean) => void;
  onAdaptiveCooldownChange?: (v: boolean) => void;
  onSoundEnabledChange?: (v: boolean) => void;
  onGenerate: () => void;
  onCancel: () => void;
}

export const StudioControls: React.FC<StudioControlsProps> = ({
  steps,
  cfg,
  scheduler,
  outputFormat,
  seed,
  batchCount,
  cooldownMs,
  isGenerating,
  karras,
  adaptiveCooldown = true,
  thermalStats = null,
  soundEnabled = false,
  showGenerateButton = false,
  onStepsChange,
  onCfgChange,
  onSchedulerChange,
  onOutputFormatChange,
  onSeedChange,
  onBatchCountChange,
  onCooldownChange,
  onKarrasChange,
  onAdaptiveCooldownChange,
  onSoundEnabledChange,
  onGenerate,
  onCancel,
}) => {
  const [copiedSeed, setCopiedSeed] = useState(false);
  const [isAdvancedExpanded, setIsAdvancedExpanded] = useState(true);

  const handleRandomSeed = () => {
    onSeedChange(Math.floor(Math.random() * 2147483647));
  };

  const handleCopySeed = () => {
    navigator.clipboard.writeText(String(seed));
    setCopiedSeed(true);
    setTimeout(() => setCopiedSeed(false), 1500);
  };

  // Quick preset steps
  const stepPresets = [4, 15, 20, 28, 35];
  // Quick preset CFG
  const cfgPresets = [1.0, 4.5, 7.0, 10.0];

  return (
    <div className="flex flex-col gap-3.5">
      {/* Parameter Cards Wrapper */}
      <div className="rounded-xl bg-slate-950/60 border border-white/10 p-3.5 space-y-3.5 shadow-sm">
        {/* Section Header with Summary Badges */}
        <div className="flex items-center justify-between pb-2 border-b border-white/5">
          <div className="flex items-center gap-2">
            <Sliders className="w-3.5 h-3.5 text-indigo-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Сэмплер & NPU
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
              {steps} ст
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-fuchsia-500/10 text-fuchsia-300 border border-fuchsia-500/20">
              CFG {cfg.toFixed(1)}
            </span>
            <button
              type="button"
              onClick={() => setIsAdvancedExpanded(!isAdvancedExpanded)}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
              title={isAdvancedExpanded ? 'Свернуть параметры' : 'Развернуть параметры'}
            >
              {isAdvancedExpanded ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {isAdvancedExpanded && (
          <div className="space-y-3.5 animate-fade-in">
            {/* Steps with presets */}
            <div>
              <div className="flex justify-between items-center text-xs mb-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-300">Шаги (Steps)</span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {steps <= 4 ? 'Flux (быстро)' : steps <= 20 ? 'Стандарт' : 'Высокая детализация'}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {stepPresets.map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onStepsChange(st)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                        steps === st
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-white/5'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                  <span className="font-mono text-indigo-300 font-bold bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 rounded text-xs ml-1">
                    {steps}
                  </span>
                </div>
              </div>
              <input
                type="range"
                min="1"
                max="50"
                step="1"
                value={steps}
                onChange={(e) => onStepsChange(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>

            {/* CFG Scale with presets */}
            <div>
              <div className="flex justify-between items-center text-xs mb-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-slate-300">CFG Scale</span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {cfg <= 1.5 ? 'Flow/Flux' : cfg <= 7.5 ? 'Сбалансировано' : 'Строгое следование'}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {cfgPresets.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => onCfgChange(c)}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                        Math.abs(cfg - c) < 0.1
                          ? 'bg-fuchsia-600 text-white shadow-xs'
                          : 'bg-slate-900 text-slate-400 hover:text-slate-200 hover:bg-slate-800 border border-white/5'
                      }`}
                    >
                      {c.toFixed(1)}
                    </button>
                  ))}
                  <span className="font-mono text-fuchsia-300 font-bold bg-fuchsia-500/20 border border-fuchsia-500/30 px-2 py-0.5 rounded text-xs ml-1">
                    {cfg.toFixed(1)}
                  </span>
                </div>
              </div>
              <input
                type="range"
                min="1.0"
                max="20.0"
                step="0.5"
                value={cfg}
                onChange={(e) => onCfgChange(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-fuchsia-500"
              />
            </div>

            {/* Scheduler & Output Format */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  Шедулер (Scheduler)
                </label>
                <select
                  value={scheduler}
                  onChange={(e) => onSchedulerChange(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs font-medium text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="dpm">DPM-Solver++ (Быстрый)</option>
                  <option value="euler">Euler Discrete</option>
                  <option value="euler_a">Euler Ancestral</option>
                  <option value="flow_match">Flow-Matching (Flux)</option>
                  <option value="lcm">LCM (Latent)</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  Формат файла
                </label>
                <select
                  value={outputFormat}
                  onChange={(e) => onOutputFormatChange(e.target.value as 'jpeg' | 'png')}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs font-medium text-slate-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="jpeg">JPEG (Быстро, 95% качество)</option>
                  <option value="png">PNG (Без потерь)</option>
                </select>
              </div>
            </div>

            {/* Karras schedule toggle */}
            <div className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900/70 border border-white/5">
              <div className="flex items-center gap-2">
                <Waves className={`w-3.5 h-3.5 ${karras ? 'text-fuchsia-400' : 'text-slate-500'}`} />
                <div>
                  <span className="text-xs font-semibold text-slate-200 block">Karras</span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {karras ? 'Активно' : 'Линейное'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onKarrasChange(!karras)}
                className={`px-3 py-1 rounded-md text-[11px] font-mono font-bold border transition-all cursor-pointer select-none active:scale-95 ${
                  karras
                    ? 'bg-fuchsia-600 text-white border-fuchsia-400 shadow-xs'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border-white/10'
                }`}
                title={karras ? 'Отключить расписание Karras' : 'Включить расписание Karras'}
              >
                {karras ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Seed Control */}
            <div>
              <div className="flex justify-between items-center text-xs mb-1.5">
                <span className="font-semibold text-slate-300">Сид (Seed)</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSeedChange(-1)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer transition-colors ${
                      seed === -1
                        ? 'bg-indigo-600 text-white font-bold'
                        : 'bg-slate-900 text-slate-400 hover:text-white border border-white/5'
                    }`}
                    title="Установить -1 для случайного сида на каждом шаге"
                  >
                    -1 (Auto)
                  </button>

                  <button
                    type="button"
                    onClick={handleRandomSeed}
                    className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-slate-900 hover:bg-slate-800 text-indigo-300 hover:text-indigo-200 border border-indigo-500/20 font-semibold cursor-pointer transition-colors"
                  >
                    <Dices className="w-3 h-3" />
                    <span>🎲 Rand</span>
                  </button>

                  {seed !== -1 && (
                    <button
                      type="button"
                      onClick={handleCopySeed}
                      className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] bg-slate-900 hover:bg-slate-800 text-slate-300 border border-white/5 cursor-pointer transition-colors"
                      title="Скопировать текущий сид"
                    >
                      {copiedSeed ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400 font-bold">ОК</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Копия</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
              <div className="relative">
                <input
                  type="number"
                  value={seed}
                  onChange={(e) => onSeedChange(Number(e.target.value))}
                  placeholder="-1 для случайного сида"
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-white/10 text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500"
                />
                {seed === -1 && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-indigo-400 font-mono pointer-events-none">
                    Случайный сид
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Feature: Batch Generation Count, Cold-Start Aware Thermal Guard & Audio Chime */}
      <div className="p-3 rounded-xl bg-slate-950/60 border border-indigo-500/20 shadow-sm space-y-2.5">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-400">
            <Repeat className="w-3.5 h-3.5" />
            <span>Серийная генерация & Термозащита NPU</span>
          </div>
          <span className="font-mono text-xs font-bold text-indigo-300 px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-500/30">
            {batchCount} {batchCount === 1 ? 'кадр' : batchCount < 5 ? 'кадра' : 'кадров'}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="range"
            min="1"
            max="16"
            step="1"
            value={batchCount}
            onChange={(e) => onBatchCountChange(Number(e.target.value))}
            className="flex-1 h-1.5 bg-slate-900 rounded-lg appearance-none cursor-pointer accent-indigo-400"
          />
          <div className="flex items-center gap-1">
            {[1, 2, 4, 8, 16].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => onBatchCountChange(n)}
                className={`w-6 h-6 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                  batchCount === n
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-white/5'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* NPU Protection cooldown & Cold-Start Aware Adaptive Thermal Guard */}
        <div className="space-y-2 pt-2 border-t border-white/5 text-[11px]">
          <div className="flex items-center justify-between text-slate-400">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3 text-sky-400" />
              <span>Базовая пауза между кадрами:</span>
            </span>
            <select
              value={cooldownMs}
              onChange={(e) => onCooldownChange(Number(e.target.value))}
              className="bg-slate-900 border border-white/10 rounded px-1.5 py-0.5 text-[11px] text-sky-400 font-mono"
            >
              <option value={300}>0.3 сек</option>
              <option value={600}>0.6 сек (норма)</option>
              <option value={1000}>1.0 сек</option>
              <option value={2000}>2.0 сек</option>
            </select>
          </div>

          {onAdaptiveCooldownChange && (
            <div className="flex items-center justify-between p-2 rounded-lg bg-slate-900/80 border border-white/5">
              <div className="flex items-center gap-1.5">
                <Flame className={`w-3.5 h-3.5 ${adaptiveCooldown ? 'text-amber-400' : 'text-slate-500'}`} />
                <div>
                  <span className="text-[11px] font-semibold text-slate-200 block">
                    Адаптивный Thermal Guard (со 2-го кадра)
                  </span>
                  <span className="text-[10px] text-slate-500 block">
                    Игнорирует долгий 1-й кадр (холодный старт), эталон строится со 2-го
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onAdaptiveCooldownChange(!adaptiveCooldown)}
                className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold border transition-all cursor-pointer ${
                  adaptiveCooldown
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                    : 'bg-slate-950 text-slate-400 border-white/10'
                }`}
              >
                {adaptiveCooldown ? 'АВТО' : 'ВЫКЛ'}
              </button>
            </div>
          )}

          {/* Live Thermal Telemetry Readout */}
          {thermalStats && thermalStats.coldStartMs !== null && (
            <div className="p-2 rounded-lg bg-slate-950/90 border border-white/10 font-mono text-[10px] flex flex-wrap items-center justify-between gap-2">
              <span className="text-slate-400">
                1-й (холодный): <strong className="text-slate-200">{(thermalStats.coldStartMs / 1000).toFixed(1)}с</strong>
              </span>
              <span className="text-sky-300">
                Эталон (2+):{' '}
                <strong>
                  {thermalStats.warmBaselineMs !== null
                    ? `${(thermalStats.warmBaselineMs / 1000).toFixed(1)}с`
                    : 'ожидание 2-го кадра...'}
                </strong>
              </span>
              {thermalStats.status === 'throttling' && (
                <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold">
                  🔥 +{thermalStats.slowdownPct}% (пауза {(thermalStats.cooldownMs / 1000).toFixed(1)}с)
                </span>
              )}
            </div>
          )}

          {/* Audio Notification Chime Toggle */}
          {onSoundEnabledChange && (
            <div className="flex items-center justify-between pt-1">
              <span className="flex items-center gap-1.5 text-slate-400">
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-500" />
                )}
                <span>Звуковой сигнал по окончании серии/очереди</span>
              </span>
              <button
                type="button"
                onClick={() => onSoundEnabledChange(!soundEnabled)}
                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition-all cursor-pointer ${
                  soundEnabled
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-900 text-slate-400 border-white/10'
                }`}
              >
                {soundEnabled ? 'ВКЛ' : 'ВЫКЛ'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Submit & Cancel Action Button (only if showGenerateButton is true) */}
      {showGenerateButton && (
        <div className="pt-1">
          {!isGenerating ? (
            <button
              type="button"
              onClick={onGenerate}
              className="w-full relative group overflow-hidden flex items-center justify-center gap-2.5 py-3.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-fuchsia-600 hover:from-indigo-500 hover:to-fuchsia-500 text-white font-extrabold text-sm tracking-wide shadow-lg shadow-indigo-600/30 transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
            >
              <div className="absolute inset-0 bg-white/15 opacity-0 group-hover:opacity-100 transition-opacity" />
              <Play className="w-4 h-4 fill-current transition-transform group-hover:scale-110" />
              <span>
                СГЕНЕРИРОВАТЬ {batchCount > 1 ? `(СЕРИЯ: ${batchCount})` : ''}
              </span>
              <kbd className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/40 border border-white/20 text-indigo-200">
                Ctrl+Enter
              </kbd>
            </button>
          ) : (
            <button
              type="button"
              onClick={onCancel}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-rose-600/30 hover:bg-rose-600/50 text-rose-200 border border-rose-500/50 font-bold text-sm transition-all cursor-pointer animate-pulse"
            >
              <Square className="w-4 h-4 fill-current text-rose-400" />
              <span>ОСТАНОВИТЬ {batchCount > 1 ? 'СЕРИЮ' : 'ГЕНЕРАЦИЮ'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
