import React, { useState, useEffect, useMemo } from 'react';
import {
  Columns,
  CheckSquare,
  Square,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  LayoutList,
  Trash2,
  Sparkles,
  Loader2,
  Search,
  Star,
  X,
} from 'lucide-react';
import { GenerationItem } from '../types/index.ts';

interface GalleryReelProps {
  items: GenerationItem[];
  selectedItem: GenerationItem | null;
  selectedForCompareIds: number[];
  onSelectItem: (item: GenerationItem) => void;
  onToggleCompareItem: (item: GenerationItem) => void;
  onClearHistory: () => void;
  onOpenComparisonModal: () => void;
  onDeleteItem?: (item: GenerationItem) => void;
  onToggleFavorite?: (item: GenerationItem) => void;
  onImportMetadata?: (meta: Partial<GenerationItem>) => void;
  onLoadMore?: () => void;
  hasMore?: boolean;
  isLoadingMore?: boolean;
}

export const GalleryReel: React.FC<GalleryReelProps> = ({
  items,
  selectedItem,
  selectedForCompareIds,
  onSelectItem,
  onToggleCompareItem,
  onClearHistory,
  onOpenComparisonModal,
  onDeleteItem,
  onToggleFavorite,
  onImportMetadata,
  onLoadMore,
  hasMore = false,
  isLoadingMore = false,
}) => {
  const [viewMode, setViewMode] = useState<'reel' | 'grid'>('reel');
  const [isCompareSelectMode, setIsCompareSelectMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [modelFilter, setModelFilter] = useState<string>('all');
  const [onlyFavorites, setOnlyFavorites] = useState<boolean>(false);
  const [isDragOver, setIsDragOver] = useState<boolean>(false);

  const reelRef = React.useRef<HTMLDivElement>(null);
  const sentinelRef = React.useRef<HTMLDivElement>(null);

  // Extract distinct models present in history
  const distinctModels = useMemo(() => {
    const map = new Map<string, string>();
    items.forEach((it) => {
      if (it.model_id) {
        map.set(it.model_id, it.model_name || it.model_id);
      }
    });
    return Array.from(map.entries());
  }, [items]);

  // Filtered items by search, model, and favorites
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (onlyFavorites && !item.favorite) return false;
      if (modelFilter !== 'all' && item.model_id !== modelFilter) return false;
      if (q) {
        const promptMatch = (item.prompt || '').toLowerCase().includes(q);
        const seedMatch = String(item.seed).includes(q);
        const modelMatch = (item.model_name || item.model_id || '').toLowerCase().includes(q);
        return promptMatch || seedMatch || modelMatch;
      }
      return true;
    });
  }, [items, searchQuery, modelFilter, onlyFavorites]);

  // Infinite scroll: trigger next page when sentinel enters viewport
  useEffect(() => {
    if (!onLoadMore || !hasMore || isLoadingMore) return;
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          onLoadMore();
        }
      },
      { rootMargin: '200px', threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [onLoadMore, hasMore, isLoadingMore]);

  const scrollReel = (offset: number) => {
    if (reelRef.current) {
      reelRef.current.scrollBy({ left: offset, behavior: 'smooth' });
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (viewMode === 'reel' && e.deltaY !== 0 && reelRef.current) {
      e.preventDefault();
      reelRef.current.scrollLeft += e.deltaY;
    }
  };

  const handleDropMetadata = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (!onImportMetadata) return;
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (file.name.endsWith('.json') || file.type === 'application/json') {
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (parsed && (parsed.prompt || parsed.seed != null)) {
          onImportMetadata(parsed);
        }
      } catch {
        // Ignore invalid JSON
      }
    }
  };

  const isSelectedForCompare = (id: number) => selectedForCompareIds.includes(id);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={handleDropMetadata}
      className={`flex flex-col gap-2.5 p-4 rounded-2xl bg-slate-900/80 backdrop-blur-md border transition-colors shadow-lg ${
        isDragOver ? 'border-indigo-400 bg-indigo-950/30' : 'border-white/10'
      }`}
    >
      {/* Gallery Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Память генераций ({filteredItems.length}
            {filteredItems.length !== items.length ? ` из ${items.length}` : ''})
          </span>
          {selectedForCompareIds.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 text-[11px] font-mono font-bold animate-pulse">
              Выбрано: {selectedForCompareIds.length}
            </span>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Comparison Mode Trigger */}
          <button
            type="button"
            onClick={() => setIsCompareSelectMode((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              isCompareSelectMode
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-slate-800 text-slate-300 hover:text-white border border-white/10'
            }`}
          >
            <Columns className="w-3.5 h-3.5" />
            <span>{isCompareSelectMode ? 'Режим выбора: ВКЛ' : 'Выбрать для сравнения'}</span>
          </button>

          {/* If 2+ items selected for comparison -> Open Comparison Modal button */}
          {selectedForCompareIds.length >= 2 && (
            <button
              type="button"
              onClick={onOpenComparisonModal}
              className="flex items-center gap-1.5 px-3.5 py-1 rounded-lg bg-gradient-to-r from-indigo-500 to-fuchsia-500 hover:from-indigo-400 hover:to-fuchsia-400 text-white font-bold text-xs shadow-lg shadow-indigo-500/30 transition-all cursor-pointer animate-pulse"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Сравнить ({selectedForCompareIds.length}) рядом ➔</span>
            </button>
          )}

          {/* Reel Nav Buttons */}
          {viewMode === 'reel' && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => scrollReel(-260)}
                className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs cursor-pointer"
                title="Прокрутить назад"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollReel(260)}
                className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs cursor-pointer"
                title="Прокрутить вперед"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Toggle View Mode (Reel vs Grid) */}
          <button
            type="button"
            onClick={() => setViewMode((prev) => (prev === 'reel' ? 'grid' : 'reel'))}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            title={viewMode === 'reel' ? 'Переключить в сетку' : 'Переключить в ленту'}
          >
            {viewMode === 'reel' ? <LayoutGrid className="w-4 h-4" /> : <LayoutList className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onClearHistory}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 cursor-pointer"
            title="Очистить список генераций с экрана"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Поиск по промпту, тегу или сиду (или перетащите .json метаданные сюда)..."
            className="w-full pl-8 pr-7 py-1 rounded-lg bg-slate-950/80 border border-white/10 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {distinctModels.length > 1 && (
          <select
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value)}
            className="px-2.5 py-1 rounded-lg bg-slate-950/80 border border-white/10 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="all">Все модели ({distinctModels.length})</option>
            {distinctModels.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        )}

        <button
          type="button"
          onClick={() => setOnlyFavorites((prev) => !prev)}
          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
            onlyFavorites
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
              : 'bg-slate-950/80 text-slate-400 hover:text-slate-200 border-white/10'
          }`}
          title="Показать только избранные генерации"
        >
          <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-amber-400 text-amber-400' : ''}`} />
          <span>Избранное</span>
        </button>
      </div>

      {/* Gallery Cards Container */}
      {filteredItems.length === 0 ? (
        <div className="py-8 text-center text-xs text-slate-500 italic">
          {items.length === 0
            ? 'Пока нет сгенерированных изображений. Введите промпт и запустите генерацию!'
            : 'Нет генераций, совпадающих с текущим фильтром.'}
        </div>
      ) : (
        <div
          ref={reelRef}
          onWheel={handleWheel}
          className={`${
            viewMode === 'reel'
              ? 'flex gap-3 overflow-x-auto pb-2 scrollbar-thin scroll-smooth'
              : 'grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2.5 max-h-72 overflow-y-auto pr-1'
          }`}
        >
          {filteredItems.map((item) => {
            const isCurSelected = selectedItem?.id === item.id;
            const isCompareChecked = isSelectedForCompare(item.id);
            const imgSrc = item.url || item.src || '';

            return (
              <div
                key={item.id}
                onClick={() => {
                  if (isCompareSelectMode) {
                    onToggleCompareItem(item);
                  } else {
                    onSelectItem(item);
                  }
                }}
                className={`relative flex-shrink-0 group cursor-pointer rounded-xl overflow-hidden border transition-all duration-200 ${
                  viewMode === 'reel' ? 'w-24 h-24' : 'w-full h-24'
                } ${
                  isCompareChecked
                    ? 'ring-2 ring-indigo-400 border-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.5)] scale-[1.02]'
                    : isCurSelected
                    ? 'border-indigo-400 shadow-md ring-1 ring-indigo-400'
                    : 'border-white/10 hover:border-indigo-500/60 hover:scale-[1.03]'
                }`}
                title={`Модель: ${item.model_name || item.model_id}\nSeed: ${item.seed} · ${item.width}×${item.height}\nCFG: ${item.cfg} · Steps: ${item.steps}\nКликните для выбора/восстановления параметров`}
              >
                {/* Thumbnail Image */}
                <img
                  src={imgSrc}
                  alt={item.prompt}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  loading="lazy"
                />

                {/* Compare Checkbox Indicator */}
                {isCompareSelectMode ? (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleCompareItem(item);
                    }}
                    className="absolute top-1 left-1 z-10 p-0.5 rounded bg-black/70 backdrop-blur-sm text-white hover:scale-110 transition-transform"
                  >
                    {isCompareChecked ? (
                      <CheckSquare className="w-4 h-4 text-indigo-400 fill-indigo-400/20" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-400" />
                    )}
                  </div>
                ) : (
                  /* Favorite Star Button (Top-Left) */
                  onToggleFavorite && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(item);
                      }}
                      className={`absolute top-1 left-1 z-10 p-1 rounded-md bg-black/70 backdrop-blur-xs transition-all cursor-pointer ${
                        item.favorite
                          ? 'opacity-100 text-amber-400'
                          : 'opacity-0 group-hover:opacity-100 text-slate-300 hover:text-amber-300'
                      }`}
                      title={item.favorite ? 'Убрать из избранного' : 'В избранное'}
                    >
                      <Star className={`w-3 h-3 ${item.favorite ? 'fill-amber-400' : ''}`} />
                    </button>
                  )
                )}

                {/* Individual Delete Button (Bottom-Right on Hover) */}
                {onDeleteItem && !isCompareSelectMode && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteItem(item);
                    }}
                    className="absolute bottom-1 right-1 z-10 p-1 rounded-md bg-black/80 text-slate-400 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                    title="Удалить генерацию с диска"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}

                {/* Resolution Badge */}
                <span className="absolute top-1 right-1 px-1 py-0.5 rounded text-[9px] font-mono font-bold bg-black/80 text-sky-300 border border-white/10 pointer-events-none">
                  {item.width}×{item.height}
                </span>

                {/* Model Label Bottom Overlay */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-1 text-center pointer-events-none">
                  <span className="text-[10px] font-mono text-indigo-200 truncate block">
                    s{item.seed}
                  </span>
                </div>
              </div>
            );
          })}

          {/* Infinite scroll sentinel + loader */}
          {hasMore && (
            <div ref={sentinelRef} className="flex-shrink-0 w-24 h-24 flex items-center justify-center">
              {isLoadingMore ? (
                <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
              ) : (
                <span className="text-[10px] text-slate-500 font-mono">Ещё 100</span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
