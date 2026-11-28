import React, { useState } from 'react';
import { parsePromptMatrix, buildXYParameterMatrix, MatrixVariation } from '../utils/promptMatrix.ts';
import { FlaskConical, Play, Eye, X, Grid, ChevronDown, ChevronUp } from 'lucide-react';

interface PromptMatrixBarProps {
  prompt: string;
  isGenerating: boolean;
  onRunMatrix: (variations: MatrixVariation[]) => void;
}

export const PromptMatrixBar: React.FC<PromptMatrixBarProps> = ({
  prompt,
  isGenerating,
  onRunMatrix,
}) => {
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showXYPlot, setShowXYPlot] = useState(false);
  const [stepsInput, setStepsInput] = useState('4, 8');
  const [cfgInput, setCfgInput] = useState('1.0, 2.5');

  const matrixResult = parsePromptMatrix(prompt);

  const parsedSteps = stepsInput
    .split(/[,\s]+/)
    .map((v) => parseInt(v.trim(), 10))
    .filter((n) => !Number.isNaN(n) && n >= 1 && n <= 50);

  const parsedCfgs = cfgInput
    .split(/[,\s]+/)
    .map((v) => parseFloat(v.trim()))
    .filter((n) => !Number.isNaN(n) && n >= 0.5 && n <= 25);

  const xyVariations = buildXYParameterMatrix(prompt, parsedSteps, parsedCfgs);

  return (
    <div className="flex flex-col gap-2 pt-1 border-t border-white/5">
      {/* Toggle for X/Y Grid Builder */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setShowXYPlot((prev) => !prev)}
          className="w-full flex items-center justify-between p-1.5 rounded-lg bg-purple-950/30 hover:bg-purple-950/50 text-xs text-purple-300 hover:text-white border border-purple-500/20 transition-all cursor-pointer"
        >
          <div className="flex items-center gap-1.5 font-bold text-[11px]">
            <Grid className="w-3.5 h-3.5 text-purple-400" />
            <span>Сетка экспериментов X/Y Plot (Steps × CFG / Матрица A/B)</span>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-purple-300">
            <span>{showXYPlot ? 'Скрыть' : 'Открыть X/Y'}</span>
            {showXYPlot ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </div>
        </button>
      </div>

      {/* X/Y Parameter Grid Panel */}
      {showXYPlot && (
        <div className="p-3 rounded-xl bg-purple-950/35 border border-purple-500/30 flex flex-col gap-2.5 text-xs animate-fade-in">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-[11px] font-semibold text-purple-200 block mb-1">
                Ось X — Шаги (через запятую)
              </label>
              <input
                type="text"
                value={stepsInput}
                onChange={(e) => setStepsInput(e.target.value)}
                placeholder="4, 8, 16"
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 font-mono text-xs text-white focus:outline-none focus:border-purple-400"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-purple-200 block mb-1">
                Ось Y — CFG Scale (через запятую)
              </label>
              <input
                type="text"
                value={cfgInput}
                onChange={(e) => setCfgInput(e.target.value)}
                placeholder="1.0, 2.5, 5.0"
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/10 font-mono text-xs text-white focus:outline-none focus:border-purple-400"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-slate-400 font-mono">
              Комбинаций: <strong className="text-purple-300">{xyVariations.length}</strong> кадр. (единый Seed)
            </span>
            <button
              type="button"
              disabled={isGenerating || xyVariations.length === 0}
              onClick={() => onRunMatrix(xyVariations)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-md cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Запустить X/Y Plot ({xyVariations.length} кадр.)</span>
            </button>
          </div>
        </div>
      )}

      {/* Bracket Prompt Matrix Card (auto-shown when [tag1 | tag2] is present) */}
      {matrixResult.hasMatrix && (
        <div className="flex flex-col gap-2 p-2.5 rounded-xl bg-purple-950/40 border border-purple-500/30 backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 font-bold text-purple-300 text-[11px] uppercase tracking-wide">
                <FlaskConical className="w-3.5 h-3.5 text-purple-400" />
                Матрица тегов [A | B]
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-purple-500/20 text-purple-200 border border-purple-500/40">
                {matrixResult.totalVariations} вар. ({matrixResult.bracketCount} слота)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowPreviewModal(true)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-white/10 transition-colors cursor-pointer"
              >
                <Eye className="w-3 h-3 text-purple-300" />
                <span>Комбинации</span>
              </button>

              <button
                type="button"
                disabled={isGenerating}
                onClick={() => onRunMatrix(matrixResult.variations)}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-md shadow-purple-900/40 transition-all cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Генерировать матрицу ({matrixResult.totalVariations} кадр.)</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5 items-center">
            <span className="text-[10px] text-slate-400 font-mono">Сравнение:</span>
            {matrixResult.variations.map((v, i) => (
              <span
                key={i}
                className="px-2 py-0.5 rounded text-[11px] font-mono bg-purple-900/30 text-purple-200 border border-purple-700/40"
              >
                #{i + 1}: <strong className="text-white font-semibold">{v.label}</strong>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-2xl rounded-2xl bg-slate-900 border border-purple-500/40 shadow-2xl p-5 flex flex-col gap-4 max-h-[85vh]">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <FlaskConical className="w-5 h-5 text-purple-400" />
                <h3 className="text-base font-bold text-white">
                  Предпросмотр вариаций матрицы ({matrixResult.totalVariations} комбинаций)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300">
              Каждая вариация будет сгенерирована поочередно с одинаковым фиксированным сидом (seed) для максимально чистого и точного A/B сравнения влияния тегов.
            </p>

            <div className="flex flex-col gap-2.5 overflow-y-auto pr-1 max-h-[50vh] scrollbar-thin">
              {matrixResult.variations.map((v) => (
                <div
                  key={v.index}
                  className="p-3 rounded-xl bg-slate-950/70 border border-white/10 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                      Вариант #{v.index + 1}: {v.label}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-slate-300 leading-relaxed bg-slate-900/60 p-2 rounded-lg border border-white/5">
                    {v.prompt}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-3 py-1.5 rounded-xl text-xs font-medium text-slate-300 hover:bg-white/10 transition-colors cursor-pointer"
              >
                Закрыть
              </button>
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => {
                  setShowPreviewModal(false);
                  onRunMatrix(matrixResult.variations);
                }}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white shadow-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Запустить генерацию матрицы</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
