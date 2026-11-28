import React from 'react';
import { Tag as TagIcon, Globe, Database, Sparkles } from 'lucide-react';
import { DanbooruTag } from '../types/index.ts';
import { getCategoryInfo, formatPostCount } from '../services/danbooruService.ts';

interface DanbooruAutocompleteProps {
  tags: DanbooruTag[];
  activeIndex: number;
  isLoading: boolean;
  source: 'api' | 'local' | 'ru_dict';
  onSelectTag: (tag: DanbooruTag) => void;
  onClose: () => void;
}

export const DanbooruAutocomplete: React.FC<DanbooruAutocompleteProps> = ({
  tags,
  activeIndex,
  isLoading,
  source,
  onSelectTag,
  onClose,
}) => {
  if (tags.length === 0 && !isLoading) {
    return null;
  }

  return (
    <div className="absolute z-50 left-0 right-0 mt-1 max-h-72 overflow-y-auto rounded-xl bg-slate-900/98 backdrop-blur-xl border border-indigo-500/40 shadow-2xl p-1.5 scrollbar-thin">
      {/* Header bar */}
      <div className="flex items-center justify-between px-2.5 py-1 mb-1 text-[11px] font-semibold text-slate-400 border-b border-white/5">
        <div className="flex items-center gap-1.5">
          <TagIcon className="w-3 h-3 text-indigo-400" />
          <span>{source === 'ru_dict' ? 'Перевод русских концептов в Danbooru' : 'Подсказки тегов Danbooru'}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {source === 'ru_dict' ? (
            <span className="flex items-center gap-1 text-cyan-300 font-mono text-[10px] bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20">
              🇷🇺 Ru-Booru Offline (0ms)
            </span>
          ) : source === 'api' ? (
            <span className="flex items-center gap-1 text-emerald-400 font-mono text-[10px]">
              <Globe className="w-2.5 h-2.5" /> Внешний API Danbooru
            </span>
          ) : (
            <span className="flex items-center gap-1 text-amber-400 font-mono text-[10px]">
              <Database className="w-2.5 h-2.5" /> Локальная БД NPU
            </span>
          )}
          <span className="text-slate-500">|</span>
          <span className="text-[10px] text-slate-400 font-mono">Tab/Enter для вставки</span>
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 px-3 py-2 text-xs text-indigo-300">
          <Sparkles className="w-3.5 h-3.5 animate-spin text-indigo-400" />
          <span>Поиск тегов...</span>
        </div>
      )}

      {/* Tag List */}
      <div className="flex flex-col gap-0.5">
        {tags.map((tag, idx) => {
          const isSelected = idx === activeIndex;
          const cat = getCategoryInfo(tag.category, tag.name);
          const cleanTagName = tag.name.replace(/_/g, ' ');

          return (
            <div
              key={tag.id || tag.name}
              onMouseDown={(e) => {
                e.preventDefault();
                onSelectTag(tag);
              }}
              className={`flex items-center justify-between px-3 py-1.5 rounded-lg text-xs cursor-pointer transition-all ${
                isSelected
                  ? 'bg-indigo-600/30 text-white border border-indigo-500/50 shadow-inner'
                  : 'text-slate-200 hover:bg-slate-800/80'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${cat.bg} ${cat.text} ${cat.border}`}>
                  {cat.label}
                </span>
                <span className="font-mono font-medium truncate text-white">{cleanTagName}</span>
                {tag.ru_hint && (
                  <span className="text-[11px] text-cyan-300 font-sans px-1.5 py-0.2 rounded bg-cyan-950/60 border border-cyan-800/40">
                    «{tag.ru_hint}»
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                <span className="font-mono text-[11px] text-slate-400 font-semibold">
                  {formatPostCount(tag.post_count)}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
