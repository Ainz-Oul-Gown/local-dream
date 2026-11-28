import React, { useState, useRef, useMemo } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw, Layers, Check, Columns, SlidersHorizontal } from 'lucide-react';
import { GenerationItem, ComparisonGroup } from '../types/index.ts';

interface ComparisonModalProps {
  items: GenerationItem[];
  onClose: () => void;
  onRestoreParams?: (item: GenerationItem) => void;
}

export const ComparisonModal: React.FC<ComparisonModalProps> = ({
  items,
  onClose,
}) => {
  // View mode: 'grid' (Side-by-Side) or 'slider' (Before/After Split Curtain)
  const [compareMode, setCompareMode] = useState<'grid' | 'slider'>('grid');
  const [sliderPos, setSliderPos] = useState<number>(50);
  const [leftIdx, setLeftIdx] = useState<number>(0);
  const [rightIdx, setRightIdx] = useState<number>(items.length > 1 ? 1 : 0);

  // Synchronized Zoom & Pan state across ALL images
  const [zoom, setZoom] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ startX: number; startY: number; initPanX: number; initPanY: number } | null>(null);

  // Group items by parameter similarity (EXCLUDING SEED)
  const groupedComparison = useMemo(() => {
    const groupsMap = new Map<string, { items: GenerationItem[]; commonParams: any }>();

    items.forEach((item) => {
      const sigObj = {
        model_id: item.model_id,
        model_name: item.model_name || item.model_id,
        prompt: (item.prompt || '').trim(),
        negative_prompt: (item.negative_prompt || '').trim(),
        width: item.width,
        height: item.height,
        steps: item.steps,
        cfg: item.cfg,
        scheduler: item.scheduler,
      };

      const key = JSON.stringify(sigObj);
      if (!groupsMap.has(key)) {
        groupsMap.set(key, {
          items: [],
          commonParams: sigObj,
        });
      }
      groupsMap.get(key)!.items.push(item);
    });

    const groups: ComparisonGroup[] = [];
    let groupIndex = 0;
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

    groupsMap.forEach((val) => {
      const groupLetter = alphabet[groupIndex % alphabet.length] || String(groupIndex + 1);
      groups.push({
        groupId: `Конфигурация ${groupLetter}`,
        items: val.items,
        commonParams: val.commonParams,
        differingParamsAgainstOthers: {},
      });
      groupIndex++;
    });

    return groups;
  }, [items]);

  // Determine which parameters actually differ between groups
  const differingParamKeys = useMemo(() => {
    if (groupedComparison.length <= 1) {
      return [];
    }

    const keys: Array<keyof ComparisonGroup['commonParams']> = [
      'model_name',
      'steps',
      'cfg',
      'scheduler',
      'width',
      'height',
      'prompt',
      'negative_prompt',
    ];

    const diffs: Array<{ key: keyof ComparisonGroup['commonParams']; label: string }> = [];

    const labelMap: Record<string, string> = {
      model_name: 'Модель',
      steps: 'Шаги (Steps)',
      cfg: 'CFG Guidance',
      scheduler: 'Шедулер',
      width: 'Ширина (px)',
      height: 'Высота (px)',
      prompt: 'Промпт',
      negative_prompt: 'Отрицательный промпт',
    };

    keys.forEach((k) => {
      const firstVal = groupedComparison[0]?.commonParams[k];
      const hasDiff = groupedComparison.some((g) => g.commonParams[k] !== firstVal);
      if (hasDiff) {
        diffs.push({ key: k, label: labelMap[k] || k });
      }
    });

    return diffs;
  }, [groupedComparison]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.15 : 0.87;
    setZoom((prev) => Math.max(0.5, Math.min(5.0, Number((prev * zoomFactor).toFixed(2)))));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      initPanX: pan.x,
      initPanY: pan.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.startX;
    const dy = e.clientY - dragStartRef.current.startY;
    setPan({
      x: dragStartRef.current.initPanX + dx,
      y: dragStartRef.current.initPanY + dy,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const resetView = () => {
    setZoom(1.0);
    setPan({ x: 0, y: 0 });
  };

  const groupColors = [
    'border-indigo-500/60 text-indigo-300',
    'border-fuchsia-500/60 text-fuchsia-300',
    'border-sky-500/60 text-sky-300',
    'border-amber-500/60 text-amber-300',
  ];

  const safeLeftItem = items[leftIdx] || items[0];
  const safeRightItem = items[rightIdx] || items[1] || items[0];

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 backdrop-blur-xl text-white">
      {/* Top Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-3 border-b border-white/10 bg-slate-900/90 shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold flex items-center gap-2">
              <span>Сравнение результатов</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                {items.length} изображений · {groupedComparison.length}{' '}
                {groupedComparison.length === 1 ? 'группа' : 'группы параметров'}
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Синхронный зум и перемещение: зажмите мышь и двигайте, чтобы исследовать детали синхронно во всех кадрах
            </p>
          </div>
        </div>

        {/* Mode Switcher: Side-by-Side Grid vs Before/After Curtain */}
        <div className="flex items-center gap-3 flex-wrap">
          {items.length >= 2 && (
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/90 border border-white/10 text-xs">
              <button
                type="button"
                onClick={() => setCompareMode('grid')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  compareMode === 'grid'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Сетка (Рядом)</span>
              </button>
              <button
                type="button"
                onClick={() => setCompareMode('slider')}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  compareMode === 'slider'
                    ? 'bg-fuchsia-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Шторка (До / После)</span>
              </button>
            </div>
          )}

          {/* Synchronized Zoom Controls */}
          <div className="flex items-center gap-2 bg-slate-950/80 px-3 py-1.5 rounded-full border border-white/10">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Уменьшить масштаб"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="font-mono text-xs font-bold text-indigo-300 min-w-[50px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(5.0, Number((z + 0.25).toFixed(2))))}
              className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="Увеличить масштаб"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={resetView}
              className="flex items-center gap-1 ml-2 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Сбросить масштаб и позицию"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>100%</span>
            </button>
          </div>

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-rose-500/30 text-slate-400 hover:text-rose-300 border border-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Viewport: Grid OR Before/After Curtain */}
      {compareMode === 'grid' ? (
        <div
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          className={`flex-1 overflow-hidden p-4 select-none relative ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        >
          <div
            className={`h-full grid gap-4 items-stretch ${
              items.length === 2
                ? 'grid-cols-2'
                : items.length === 3
                ? 'grid-cols-3'
                : items.length === 4
                ? 'grid-cols-2 md:grid-cols-4'
                : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-6'
            }`}
          >
            {items.map((item, idx) => {
              const group = groupedComparison.find((g) => g.items.some((gi) => gi.id === item.id));
              const groupIdx = groupedComparison.findIndex((g) => g.groupId === group?.groupId);
              const colorClass = groupColors[groupIdx % groupColors.length] || 'border-indigo-500/60 text-indigo-300';
              const imgSrc = item.url || item.src || '';

              return (
                <div
                  key={item.id}
                  className="flex flex-col rounded-2xl bg-slate-900/90 border border-white/10 overflow-hidden shadow-2xl relative"
                >
                  <div className="flex items-center justify-between px-3 py-1.5 bg-slate-950/70 border-b border-white/10 text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${colorClass} bg-white/5`}>
                        {group?.groupId}
                      </span>
                      <span className="font-mono text-slate-400 text-[11px]">Кадр #{idx + 1}</span>
                    </div>
                    <span className="font-mono font-bold text-sky-400 text-[11px]">
                      Seed: {item.seed} · {item.steps}st · CFG {item.cfg}
                    </span>
                  </div>

                  <div className="flex-1 relative overflow-hidden flex items-center justify-center bg-black/90">
                    <div
                      style={{
                        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                        transition: isDragging ? 'none' : 'transform 0.15s ease-out',
                        transformOrigin: 'center center',
                      }}
                      className="max-w-full max-h-full flex items-center justify-center"
                    >
                      <img
                        src={imgSrc}
                        alt={item.prompt}
                        draggable={false}
                        className="max-w-none object-contain pointer-events-none rounded shadow-xl"
                        style={{ maxHeight: '520px' }}
                      />
                    </div>
                  </div>

                  <div className="px-3 py-1.5 bg-slate-950/80 border-t border-white/10 flex justify-between items-center text-[11px] text-slate-400 font-mono">
                    <span className="truncate max-w-[65%]">{item.model_name || item.model_id}</span>
                    <span>{item.width}×{item.height}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Interactive Before / After Curtain Slider Mode */
        <div className="flex-1 flex flex-col overflow-hidden p-4 gap-3 select-none">
          {/* Selector bar for Left ("ДО") and Right ("ПОСЛЕ") frames */}
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-2 rounded-xl bg-slate-900/90 border border-white/10 text-xs">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-bold">
                СЛЕВА (ДО):
              </span>
              <select
                value={leftIdx}
                onChange={(e) => setLeftIdx(Number(e.target.value))}
                className="bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1 text-xs font-mono text-slate-200"
              >
                {items.map((it, idx) => (
                  <option key={it.id} value={idx}>
                    Кадр #{idx + 1} · Seed {it.seed} ({it.steps}st, CFG {it.cfg}) — {it.width}×{it.height}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-3 flex-1 max-w-md">
              <span className="text-[11px] font-mono text-fuchsia-300 whitespace-nowrap">
                Шторка: {sliderPos}%
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={sliderPos}
                onChange={(e) => setSliderPos(Number(e.target.value))}
                className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-fuchsia-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40 font-bold">
                СПРАВА (ПОСЛЕ):
              </span>
              <select
                value={rightIdx}
                onChange={(e) => setRightIdx(Number(e.target.value))}
                className="bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1 text-xs font-mono text-slate-200"
              >
                {items.map((it, idx) => (
                  <option key={it.id} value={idx}>
                    Кадр #{idx + 1} · Seed {it.seed} ({it.steps}st, CFG {it.cfg}) — {it.width}×{it.height}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Split Curtain Viewport */}
          <div
            onWheel={handleWheel}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            className={`flex-1 relative rounded-2xl bg-black/95 border border-white/10 overflow-hidden flex items-center justify-center ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {/* Base layer: RIGHT ("ПОСЛЕ") image */}
            <div
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transition: isDragging ? 'none' : 'transform 0.12s ease-out',
                transformOrigin: 'center center',
              }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <img
                src={safeRightItem?.url || safeRightItem?.src || ''}
                alt="Right comparison"
                draggable={false}
                className="max-w-none object-contain rounded shadow-2xl"
                style={{ maxHeight: '540px' }}
              />
            </div>

            {/* Clipped top layer: LEFT ("ДО") image */}
            <div
              style={{
                clipPath: `inset(0 ${100 - sliderPos}% 0 0)`,
              }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <div
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transition: isDragging ? 'none' : 'transform 0.12s ease-out',
                  transformOrigin: 'center center',
                }}
                className="w-full h-full flex items-center justify-center"
              >
                <img
                  src={safeLeftItem?.url || safeLeftItem?.src || ''}
                  alt="Left comparison"
                  draggable={false}
                  className="max-w-none object-contain rounded shadow-2xl"
                  style={{ maxHeight: '540px' }}
                />
              </div>
            </div>

            {/* Vertical Divider Line */}
            <div
              style={{ left: `${sliderPos}%` }}
              className="absolute inset-y-0 w-0.5 bg-fuchsia-400 shadow-[0_0_12px_rgba(232,121,249,0.9)] pointer-events-none"
            >
              <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 px-2 py-1 rounded-full bg-fuchsia-600 text-white text-[10px] font-mono font-bold border border-white/30 shadow-lg">
                ⇄ {sliderPos}%
              </div>
            </div>

            {/* Corner Labels */}
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-slate-950/85 border border-indigo-500/40 text-[11px] font-mono text-indigo-200 pointer-events-none">
              ДО: Кадр #{leftIdx + 1} · {safeLeftItem?.width}×{safeLeftItem?.height} · {safeLeftItem?.steps}st
            </div>
            <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-slate-950/85 border border-fuchsia-500/40 text-[11px] font-mono text-fuchsia-200 pointer-events-none">
              ПОСЛЕ: Кадр #{rightIdx + 1} · {safeRightItem?.width}×{safeRightItem?.height} · {safeRightItem?.steps}st
            </div>
          </div>
        </div>
      )}

      {/* Bottom Summary: Grouped Parameter Differences (Excluding Seed) */}
      <div className="border-t border-white/10 bg-slate-900/95 px-6 py-4 max-h-56 overflow-y-auto scrollbar-thin">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">
              Сводка различий между группами (сид исключен):
            </span>
            <span className="text-xs text-slate-400">
              {groupedComparison.length === 1
                ? 'Все выбранные изображения имеют одинаковые параметры (отличается только сид)'
                : `Найдено ${differingParamKeys.length} различающихся параметров между ${groupedComparison.length} группами`}
            </span>
          </div>

          <span className="text-[11px] text-slate-500 font-mono">
            Объединено по схожести без дублирования
          </span>
        </div>

        {differingParamKeys.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-white/10 bg-slate-950/60">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-900 border-b border-white/10 text-slate-400 text-[11px]">
                <tr>
                  <th className="py-2 px-3 font-semibold w-40">Параметр</th>
                  {groupedComparison.map((g, i) => (
                    <th key={g.groupId} className="py-2 px-3 font-bold">
                      <span className={groupColors[i % groupColors.length]}>
                        {g.groupId} ({g.items.length} {g.items.length === 1 ? 'кадр' : 'кадра'})
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {differingParamKeys.map(({ key, label }) => (
                  <tr key={key} className="hover:bg-white/5 transition-colors">
                    <td className="py-2 px-3 font-sans font-semibold text-slate-300">{label}</td>
                    {groupedComparison.map((g) => {
                      const val = g.commonParams[key];
                      return (
                        <td key={g.groupId} className="py-2 px-3">
                          <span className="px-2 py-0.5 rounded bg-white/5 border border-white/10 font-bold text-amber-300">
                            {String(val)}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-medium">
            <Check className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>
              Все выбранные изображения имеют абсолютно идентичные параметры модели, CFG, шагов, шедулера и разрешения. Сравнение показывает вариативность диффузии при разных сидах (Seed variance).
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
