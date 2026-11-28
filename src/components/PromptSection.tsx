import React, { useState, useRef, useCallback } from 'react';
import {
  Sparkles,
  Trash2,
  Zap,
  Infinity as InfinityIcon,
  Dna,
  Bookmark,
  CheckCheck,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Tags,
  ShieldAlert,
  Search,
  BookOpen,
  CopyCheck,
  RotateCcw,
  Flame,
  Plus,
  Minus,
  X,
  ChevronLeft,
  ChevronRight,
  AlertOctagon,
  FileText,
  SlidersHorizontal,
  Dices,
} from 'lucide-react';
import { DanbooruTag, ModelInfo } from '../types/index.ts';
import { fetchDanbooruTags } from '../services/danbooruService.ts';
import { DanbooruAutocomplete } from './DanbooruAutocomplete.tsx';
import { TagCatalog } from './TagCatalog.tsx';
import { AntiDefectShieldBar } from './AntiDefectShieldBar.tsx';
import { PromptMatrixBar } from './PromptMatrixBar.tsx';
import { canonicalizePrompt } from '../utils/promptCanonicalizer.ts';
import { MatrixVariation } from '../utils/promptMatrix.ts';
import {
  parsePromptForRibbon,
  updateTagWeight,
  reorderRibbonTokens,
  removeRibbonToken,
  getAttentionHeatmapClasses,
  getCategoryBadge,
} from '../utils/tokenRibbonParser.ts';
import {
  generateStructuredRandomPrompt,
  rerollSingleSlotInPrompt,
  getDanbooruGeneratorStats,
  RandomCharacterMode,
  RandomPromptSlot,
} from '../utils/randomPromptGenerator.ts';

interface PromptSectionProps {
  prompt: string;
  negativePrompt: string;
  selectedModel: ModelInfo;
  onPromptChange: (val: string) => void;
  onNegativePromptChange: (val: string) => void;
  onOpenVault?: () => void;
  isGenerating?: boolean;
  onRunMatrix?: (variations: MatrixVariation[]) => void;
}

export const PromptSection: React.FC<PromptSectionProps> = ({
  prompt,
  negativePrompt,
  selectedModel,
  onPromptChange,
  onNegativePromptChange,
  onOpenVault,
  isGenerating = false,
  onRunMatrix,
}) => {
  const isFluxOrDit = Boolean(
    selectedModel.dit_kind ||
    selectedModel.id.toLowerCase().includes('flux') ||
    selectedModel.id.toLowerCase().includes('klein')
  );

  // Unified Canvas View: 'chips' (Interactive Tag Chips) vs 'text' (Raw Textarea)
  const [viewFormat, setViewFormat] = useState<'chips' | 'text'>('chips');

  // Autocomplete state for positive prompt
  const [showPosAutocomplete, setShowPosAutocomplete] = useState(false);
  const [posTags, setPosTags] = useState<DanbooruTag[]>([]);
  const [posTagSource, setPosTagSource] = useState<'api' | 'local' | 'ru_dict'>('api');
  const [posLoading, setPosLoading] = useState(false);
  const [posActiveIndex, setPosActiveIndex] = useState(0);
  const [posWordRange, setPosWordRange] = useState<{ start: number; end: number; word: string } | null>(null);

  // Quick Tag Search & Add bar
  const [quickAddInput, setQuickAddInput] = useState('');
  const [quickAddSuggestions, setQuickAddSuggestions] = useState<DanbooruTag[]>([]);
  const [quickAddLoading, setQuickAddLoading] = useState(false);
  const [quickAddActiveIdx, setQuickAddActiveIdx] = useState(0);
  const [quickAddSource, setQuickAddSource] = useState<'api' | 'local' | 'ru_dict'>('api');
  const [showQuickAddMenu, setShowQuickAddMenu] = useState(false);

  // Drawers
  const [canonicalStatus, setCanonicalStatus] = useState<string | null>(null);
  const [isCopiedPrompt, setIsCopiedPrompt] = useState(false);
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [isRandomBuilderOpen, setIsRandomBuilderOpen] = useState(true);
  const [randomCharMode, setRandomCharMode] = useState<RandomCharacterMode>('oc_girl');
  const [randomIncludeSpicy, setRandomIncludeSpicy] = useState(false);
  const [isNegativeOpen, setIsNegativeOpen] = useState(true);

  const generatorStats = getDanbooruGeneratorStats();

  const promptTextareaRef = useRef<HTMLTextAreaElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const quickAddDebounceRef = useRef<NodeJS.Timeout | null>(null);

  // Parse prompt tokens for chips
  const tokens = parsePromptForRibbon(prompt);

  // Approximate CLIP token estimation
  const estimateTokenCount = (text: string) => {
    if (!text || !text.trim()) return 0;
    const matches = text.trim().match(/[\w']+|[^\w\s]/gu) || [];
    let count = 0;
    for (const m of matches) {
      if (m.length > 5) {
        count += Math.ceil(m.length / 4);
      } else {
        count += 1;
      }
    }
    return count;
  };

  const posTokens = estimateTokenCount(prompt);
  const negTokens = estimateTokenCount(negativePrompt);

  const showStatus = (msg: string) => {
    setCanonicalStatus(msg);
    setTimeout(() => setCanonicalStatus(null), 3000);
  };

  // Detect word under cursor for textarea autocomplete
  const getCurrentWordUnderCursor = (textarea: HTMLTextAreaElement) => {
    const text = textarea.value;
    const pos = textarea.selectionStart;
    if (pos === null) return null;

    let start = pos;
    while (start > 0 && !/[,\n()\[\]]/.test(text[start - 1])) {
      start--;
    }

    let end = pos;
    while (end < text.length && !/[,\n()\[\]]/.test(text[end])) {
      end++;
    }

    const word = text.slice(start, end).trim();
    return { start, end, word };
  };

  const handlePromptInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    onPromptChange(val);

    const target = e.target;
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    debounceTimerRef.current = setTimeout(async () => {
      const currentWordInfo = getCurrentWordUnderCursor(target);
      if (currentWordInfo && currentWordInfo.word.length >= 2) {
        setPosWordRange(currentWordInfo);
        setPosLoading(true);
        const result = await fetchDanbooruTags(currentWordInfo.word);
        setPosTags(result.tags);
        setPosTagSource(result.source);
        setPosLoading(false);
        setPosActiveIndex(0);
        setShowPosAutocomplete(result.tags.length > 0);
      } else {
        setShowPosAutocomplete(false);
      }
    }, 120);
  };

  const handleSelectTag = useCallback(
    (tag: DanbooruTag) => {
      if (!promptTextareaRef.current || !posWordRange) return;
      const cleanTag = tag.name.replace(/_/g, ' ');
      const before = prompt.slice(0, posWordRange.start);
      const after = prompt.slice(posWordRange.end);

      const needsTrailingComma = !after.trim().startsWith(',');
      const newText = `${before}${cleanTag}${needsTrailingComma ? ', ' : ''}${after.trimStart()}`;

      onPromptChange(newText);
      setShowPosAutocomplete(false);

      setTimeout(() => {
        if (promptTextareaRef.current) {
          promptTextareaRef.current.focus();
          const newCursorPos = posWordRange.start + cleanTag.length + (needsTrailingComma ? 2 : 0);
          promptTextareaRef.current.setSelectionRange(newCursorPos, newCursorPos);
        }
      }, 10);
    },
    [prompt, posWordRange, onPromptChange]
  );

  // Quick Tag search input
  const handleQuickAddChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setQuickAddInput(val);

    if (quickAddDebounceRef.current) clearTimeout(quickAddDebounceRef.current);

    if (val.trim().length >= 2) {
      quickAddDebounceRef.current = setTimeout(async () => {
        setQuickAddLoading(true);
        const res = await fetchDanbooruTags(val.trim());
        setQuickAddSuggestions(res.tags);
        setQuickAddSource(res.source);
        setQuickAddLoading(false);
        setQuickAddActiveIdx(0);
        setShowQuickAddMenu(res.tags.length > 0);
      }, 100);
    } else {
      setShowQuickAddMenu(false);
      setQuickAddSuggestions([]);
    }
  };

  const handleInsertQuickTag = (tag: DanbooruTag) => {
    const cleanTag = tag.name.replace(/_/g, ' ');
    const trimmed = prompt.trim();
    const newText = trimmed ? `${trimmed}, ${cleanTag}` : cleanTag;
    onPromptChange(newText);
    setQuickAddInput('');
    setShowQuickAddMenu(false);
    showStatus(`+ Добавлен тег: ${cleanTag}`);
  };

  const handleQuickAddKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (showQuickAddMenu && quickAddSuggestions.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setQuickAddActiveIdx((prev) => (prev + 1) % quickAddSuggestions.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setQuickAddActiveIdx((prev) => (prev - 1 + quickAddSuggestions.length) % quickAddSuggestions.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleInsertQuickTag(quickAddSuggestions[quickAddActiveIdx]);
      } else if (e.key === 'Escape') {
        setShowQuickAddMenu(false);
      }
    } else if (e.key === 'Enter' && quickAddInput.trim()) {
      e.preventDefault();
      const clean = quickAddInput.trim();
      const trimmed = prompt.trim();
      onPromptChange(trimmed ? `${trimmed}, ${clean}` : clean);
      setQuickAddInput('');
    }
  };

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!showPosAutocomplete || posTags.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setPosActiveIndex((prev) => (prev + 1) % posTags.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setPosActiveIndex((prev) => (prev - 1 + posTags.length) % posTags.length);
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault();
      handleSelectTag(posTags[posActiveIndex]);
    } else if (e.key === 'Escape') {
      setShowPosAutocomplete(false);
    }
  };

  // Tag chip interactions
  const handleChipWheel = (e: React.WheelEvent<HTMLDivElement>, index: number) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.05 : -0.05;
    const { newPrompt } = updateTagWeight(tokens, index, delta);
    onPromptChange(newPrompt);
  };

  const handleChipAdjustWeight = (index: number, delta: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const { newPrompt } = updateTagWeight(tokens, index, delta);
    onPromptChange(newPrompt);
  };

  const handleChipMove = (fromIndex: number, toIndex: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const { newPrompt } = reorderRibbonTokens(tokens, fromIndex, toIndex);
    onPromptChange(newPrompt);
  };

  const handleChipRemove = (index: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const { newPrompt } = removeRibbonToken(tokens, index);
    onPromptChange(newPrompt);
  };

  // Reorder Pipeline
  const handleCanonicalize = () => {
    if (!prompt.trim()) return;
    const { formatted } = canonicalizePrompt(prompt);
    onPromptChange(formatted);
    showStatus('✓ Упорядочено по канону CLIP (Качество → Персонаж → Одежда → Поза → Окружение → Свет)');
  };

  // Deduplicate
  const handleDeduplicate = () => {
    if (!prompt.trim()) return;
    const seen = new Set<string>();
    const deduplicated: string[] = [];
    tokens.forEach((t) => {
      const lower = t.cleanName.toLowerCase();
      if (!seen.has(lower) || t.isMatrix) {
        seen.add(lower);
        deduplicated.push(t.isMatrix ? t.cleanName : t.raw);
      }
    });
    const next = deduplicated.join(', ');
    onPromptChange(next);
    showStatus('✓ Дубликаты тегов удалены');
  };

  const handleResetWeights = () => {
    const reset = tokens.map((t) => t.cleanName).join(', ');
    onPromptChange(reset);
    showStatus('✓ Все веса тегов сброшены на 1.0');
  };

  const handleCopyPrompt = () => {
    if (!prompt.trim()) return;
    navigator.clipboard.writeText(prompt);
    setIsCopiedPrompt(true);
    setTimeout(() => setIsCopiedPrompt(false), 1500);
  };

  // Full Structured Random Prompt from 6,705 Danbooru Tags
  const handleGenerateRandomPrompt = (modeOverride?: RandomCharacterMode) => {
    const activeMode = modeOverride || randomCharMode;
    const generated = generateStructuredRandomPrompt({
      characterMode: activeMode,
      includeSpicy: randomIncludeSpicy,
    });
    onPromptChange(generated.prompt);
    showStatus(
      `🎲 Сгенерирован полный промпт из базы Danbooru (${generatorStats.totalTags} тегов: персонаж + внешность + одежда + поза + фон + свет)`
    );
  };

  // Single-Slot Re-Roll (replaces only one category inside current prompt!)
  const handleRerollSlot = (slot: RandomPromptSlot, slotLabel: string) => {
    const { newPrompt } = rerollSingleSlotInPrompt(prompt, slot, {
      characterMode: randomCharMode === 'scene_only' ? 'oc_girl' : randomCharMode,
      includeSpicy: randomIncludeSpicy,
    });
    onPromptChange(newPrompt);
    showStatus(`🎲 Обновлён слот «${slotLabel}» (остальной промпт сохранён)`);
  };

  const quickChips = [
    'masterpiece, best quality',
    '8k uhd, cinematic lighting',
    'black tights',
    'cyberpunk street, neon',
    'anime key visual',
    '[black tights | white tights]',
  ];

  const handleChipClick = (append: string) => {
    const cur = prompt.trim();
    onPromptChange(cur ? `${cur}, ${append}` : append);
  };

  const boostedCount = tokens.filter((t) => t.weight > 1.05 && !t.isBeyond77).length;
  const dampenedCount = tokens.filter((t) => t.weight < 0.95 && !t.isBeyond77).length;

  return (
    <div className="flex flex-col gap-3">
      {/* Positive Prompt Card - Single Unified Workstation */}
      <div className="rounded-xl bg-slate-950/70 border border-white/10 p-3 flex flex-col gap-2.5 shadow-sm">
        {/* Top Header: Title + Token Counter + Format Switcher + Single Action Set */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-200 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              Промпт (Prompt)
            </label>

            {/* Token Badge */}
            {isFluxOrDit ? (
              <span
                className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                title="T5 Text Encoder не имеет жесткого ограничения в 77 токенов"
              >
                <InfinityIcon className="w-2.5 h-2.5" />
                <span>{posTokens} tok (∞)</span>
              </span>
            ) : (
              <span
                className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border ${
                  posTokens <= 60
                    ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
                    : posTokens <= 77
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-xs'
                    : 'bg-rose-500/25 text-rose-300 border-rose-500/50 animate-pulse'
                }`}
                title="Рекомендуемый лимит текстового энкодера CLIP — 77 токенов"
              >
                <Zap className="w-2.5 h-2.5" />
                <span>{posTokens}/77</span>
              </span>
            )}
          </div>

          {/* Unified Mode Switcher: Chips vs Raw Text */}
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setViewFormat('chips')}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-all cursor-pointer ${
                viewFormat === 'chips'
                  ? 'bg-indigo-600 text-white font-bold shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Интерактивные чипы: регулировка весов, перемещение и удаление тегов"
            >
              <Tags className="w-3 h-3" />
              <span>Теги ({tokens.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setViewFormat('text')}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-all cursor-pointer ${
                viewFormat === 'text'
                  ? 'bg-indigo-600 text-white font-bold shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Текстовый режим: быстрый ввод, вставка из буфера, автодополнение"
            >
              <FileText className="w-3 h-3" />
              <span>Текст</span>
            </button>
          </div>

          {/* Single Consolidated Action Buttons Toolbar (No Duplicates!) */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleGenerateRandomPrompt()}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-emerald-600/20 hover:bg-emerald-600 text-emerald-200 hover:text-white border border-emerald-500/35 transition-all cursor-pointer"
              title="Случайный полный промпт из базы 6 705 популярных тегов Danbooru (Персонаж + Одежда + Поза + Фон + Свет)"
            >
              <Dices className="w-3.5 h-3.5 text-emerald-400" />
              <span>Рандом</span>
            </button>

            <button
              type="button"
              onClick={handleCanonicalize}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-indigo-600/20 hover:bg-indigo-600 text-indigo-200 hover:text-white border border-indigo-500/30 transition-all cursor-pointer"
              title="Сортировать по канону CLIP (Качество → Персонаж → Одежда → Поза → Окружение → Свет)"
            >
              <Dna className="w-3 h-3 text-indigo-400" />
              <span className="hidden sm:inline">Канон</span>
            </button>

            <button
              type="button"
              onClick={handleDeduplicate}
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/5 transition-colors cursor-pointer"
              title="Удалить повторяющиеся теги"
            >
              <CopyCheck className="w-3 h-3 text-slate-400" />
              <span className="hidden sm:inline">Без дублей</span>
            </button>

            {onOpenVault && (
              <button
                type="button"
                onClick={onOpenVault}
                className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition-colors cursor-pointer"
                title="Открыть библиотеку пресетов (Prompt Vault)"
              >
                <Bookmark className="w-3 h-3 text-amber-400" />
                <span>Vault</span>
              </button>
            )}

            {prompt.trim() && (
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="p-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/5 transition-colors cursor-pointer"
                title="Скопировать промпт в буфер"
              >
                {isCopiedPrompt ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            )}

            {prompt.trim() && (
              <button
                type="button"
                onClick={() => onPromptChange('')}
                className="p-1 rounded-lg bg-slate-900 hover:bg-rose-950/50 text-slate-400 hover:text-rose-400 border border-white/5 transition-colors cursor-pointer"
                title="Очистить весь промпт"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Action Status Feedback Toast */}
        {canonicalStatus && (
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-950/80 border border-indigo-500/50 text-indigo-200 text-xs font-medium animate-fade-in shadow-md">
            <CheckCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
            <span className="truncate">{canonicalStatus}</span>
          </div>
        )}

        {/* MAIN UNIFIED CANVAS: Render either Interactive Chips Canvas or Raw Textarea */}
        {viewFormat === 'chips' ? (
          <div className="p-2.5 rounded-xl bg-slate-900/90 border border-indigo-500/30 min-h-[96px] flex flex-col justify-between gap-2 shadow-inner">
            {tokens.length === 0 ? (
              <div
                onClick={() => setViewFormat('text')}
                className="py-6 text-center text-xs text-slate-500 italic cursor-pointer hover:text-slate-400"
              >
                Промпт пуст. Введите теги в поле быстрого поиска ниже или нажмите сюда для ввода текста.
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5 items-center max-h-56 overflow-y-auto pr-1 scrollbar-thin">
                {tokens.map((token, index) => {
                  const isBeyond = !isFluxOrDit && token.isBeyond77;
                  const heatmap = getAttentionHeatmapClasses(
                    token.weight,
                    isBeyond,
                    token.category,
                    token.cleanName
                  );
                  const categoryBadge = getCategoryBadge(token.category, token.cleanName);
                  const isFirstBeyond77 =
                    isBeyond && (index === 0 || !tokens[index - 1].isBeyond77);

                  return (
                    <React.Fragment key={token.id}>
                      {/* 77-Token CLIP Limit Barrier */}
                      {isFirstBeyond77 && (
                        <div className="w-full my-1 flex items-center gap-2 px-2.5 py-1 rounded-lg bg-rose-950/70 border border-rose-500/40 text-[11px] text-rose-300 font-semibold shadow-inner">
                          <AlertOctagon className="w-3.5 h-3.5 text-rose-400 flex-shrink-0 animate-pulse" />
                          <span>⚠️ Порог 77 токенов текстового энкодера CLIP — следующие теги отсекаются:</span>
                        </div>
                      )}

                      {/* Interactive Token Chip */}
                      <div
                        onWheel={(e) => handleChipWheel(e, index)}
                        title={
                          isBeyond
                            ? `⚠️ Токен #${index + 1} (${token.cleanName}) превышает лимит CLIP (77 токенов) и отсекается!`
                            : `Тег: ${token.cleanName}\nКатегория: ${categoryBadge.label}\nВес: ${token.weight.toFixed(2)}\nТокенов: ~${token.estimatedTokens}\nКолёсико мыши или кнопки +/-: изменить вес`
                        }
                        className={`group relative flex items-center gap-1.5 pl-2 pr-1.5 py-1 rounded-lg text-xs transition-all select-none border cursor-default ${
                          heatmap.glowClass
                        } ${heatmap.borderClass}`}
                      >
                        {/* Category dot */}
                        <span
                          className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${categoryBadge.dotColor}`}
                        />

                        {/* Explicit Category Type Badge */}
                        <span
                          className={`px-1 py-0.2 rounded text-[9px] font-sans font-semibold border leading-tight ${categoryBadge.color}`}
                        >
                          {categoryBadge.label}
                        </span>

                        {/* Tag Name */}
                        <span
                          className={`font-mono text-xs font-medium truncate max-w-[160px] sm:max-w-[200px] ${
                            isBeyond ? 'line-through text-slate-500' : ''
                          }`}
                        >
                          {token.cleanName}
                        </span>

                        {/* Weight multiplier badge */}
                        {Math.abs(token.weight - 1.0) >= 0.01 && (
                          <span
                            className={`px-1 py-0.2 rounded text-[10px] font-mono font-bold ${heatmap.badgeClass}`}
                          >
                            {token.weight > 1.0 ? `+${(token.weight - 1).toFixed(2)}` : token.weight.toFixed(2)}
                          </span>
                        )}

                        {/* Stepper controls */}
                        <div className="flex items-center gap-0.5 ml-1 opacity-70 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) => handleChipAdjustWeight(index, -0.05, e)}
                            className="w-4 h-4 flex items-center justify-center rounded hover:bg-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
                            title="Уменьшить вес (-0.05)"
                          >
                            <Minus className="w-2.5 h-2.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleChipAdjustWeight(index, 0.05, e)}
                            className="w-4 h-4 flex items-center justify-center rounded hover:bg-white/15 text-slate-300 hover:text-white transition-colors cursor-pointer"
                            title="Увеличить вес (+0.05)"
                          >
                            <Plus className="w-2.5 h-2.5" />
                          </button>

                          {index > 0 && (
                            <button
                              type="button"
                              onClick={(e) => handleChipMove(index, index - 1, e)}
                              className="w-4 h-4 flex items-center justify-center rounded hover:bg-white/15 text-slate-400 hover:text-white transition-colors cursor-pointer hidden sm:flex"
                              title="Сдвинуть влево (приоритетнее в CLIP)"
                            >
                              <ChevronLeft className="w-2.5 h-2.5" />
                            </button>
                          )}

                          {index < tokens.length - 1 && (
                            <button
                              type="button"
                              onClick={(e) => handleChipMove(index, index + 1, e)}
                              className="w-4 h-4 flex items-center justify-center rounded hover:bg-white/15 text-slate-400 hover:text-white transition-colors cursor-pointer hidden sm:flex"
                              title="Сдвинуть вправо"
                            >
                              <ChevronRight className="w-2.5 h-2.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={(e) => handleChipRemove(index, e)}
                            className="w-4 h-4 flex items-center justify-center rounded hover:bg-rose-500/30 text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
                            title="Удалить тег"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>
            )}

            {/* Chips footer bar: quick weights & category legend */}
            {tokens.length > 0 && (
              <div className="flex items-center justify-between pt-1.5 border-t border-white/5 text-[10px] text-slate-400 font-mono flex-wrap gap-1">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">Колесико / кнопки: вес тега</span>
                  {(boostedCount > 0 || dampenedCount > 0) && (
                    <button
                      type="button"
                      onClick={handleResetWeights}
                      className="text-amber-400 hover:underline cursor-pointer"
                    >
                      Сброс весов на 1.0x
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 overflow-x-auto scrollbar-none">
                  <span className="flex items-center gap-1 text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Персонаж
                  </span>
                  <span className="flex items-center gap-1 text-purple-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-purple-400" /> Одежда
                  </span>
                  <span className="flex items-center gap-1 text-pink-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-pink-400" /> Внешность
                  </span>
                  <span className="flex items-center gap-1 text-teal-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-teal-400" /> Поза
                  </span>
                  <span className="flex items-center gap-1 text-sky-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400" /> Окружение
                  </span>
                  <span className="flex items-center gap-1 text-indigo-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" /> Свет/Стиль
                  </span>
                  <span className="flex items-center gap-1 text-amber-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> Качество
                  </span>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Raw Textarea with Autocomplete */
          <div className="relative">
            <textarea
              ref={promptTextareaRef}
              rows={4}
              value={prompt}
              onChange={handlePromptInputChange}
              onKeyDown={handleTextareaKeyDown}
              onBlur={() => setTimeout(() => setShowPosAutocomplete(false), 250)}
              placeholder="masterpiece, best quality, 1girl, tights, cyberpunk street, neon glow..."
              className="w-full p-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 resize-y leading-relaxed font-sans"
            />

            {showPosAutocomplete && (
              <DanbooruAutocomplete
                tags={posTags}
                activeIndex={posActiveIndex}
                isLoading={posLoading}
                source={posTagSource}
                onSelectTag={handleSelectTag}
                onClose={() => setShowPosAutocomplete(false)}
              />
            )}
          </div>
        )}

        {/* Dedicated Quick Tag Search & Add Bar (Russian & English with live suggestions) */}
        <div className="relative">
          <div className="flex items-center gap-1.5 bg-slate-900/90 border border-indigo-500/30 rounded-lg px-2.5 py-1.5 shadow-inner">
            <Search className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
            <input
              type="text"
              value={quickAddInput}
              onChange={handleQuickAddChange}
              onKeyDown={handleQuickAddKeyDown}
              onBlur={() => setTimeout(() => setShowQuickAddMenu(false), 250)}
              placeholder="Быстрый поиск и добавление тега (например: колготки, дождь, 1girl, неон)..."
              className="w-full bg-transparent text-xs text-white placeholder-slate-500 focus:outline-none font-sans"
            />
            {quickAddInput && (
              <button
                type="button"
                onClick={() => {
                  setQuickAddInput('');
                  setShowQuickAddMenu(false);
                }}
                className="text-slate-500 hover:text-white p-0.5"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Quick Add Suggestions Popup */}
          {showQuickAddMenu && (
            <div className="absolute left-0 right-0 top-full mt-1 z-50">
              <DanbooruAutocomplete
                tags={quickAddSuggestions}
                activeIndex={quickAddActiveIdx}
                isLoading={quickAddLoading}
                source={quickAddSource}
                onSelectTag={handleInsertQuickTag}
                onClose={() => setShowQuickAddMenu(false)}
              />
            </div>
          )}
        </div>

        {/* Structured Danbooru Random Scene Generator (6,705 Popular Tags) */}
        <div className="rounded-lg bg-slate-900/75 border border-emerald-500/25 p-2 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setIsRandomBuilderOpen(!isRandomBuilderOpen)}
              className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300 hover:text-white transition-colors cursor-pointer"
            >
              <Dices className="w-3.5 h-3.5 text-emerald-400" />
              <span>Генератор сцен Danbooru</span>
              <span className="font-mono text-[10px] text-slate-400 font-normal tabular-nums">
                · {generatorStats.totalTags} тегов
              </span>
              {isRandomBuilderOpen ? (
                <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRandomIncludeSpicy((prev) => !prev)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono border transition-colors cursor-pointer ${
                  randomIncludeSpicy
                    ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 font-semibold'
                    : 'bg-slate-950 text-slate-400 border-white/10 hover:text-slate-200'
                }`}
                title="Включить более смелые образы (купальники, боди, чулки, декольте) из базы Danbooru"
              >
                {randomIncludeSpicy ? '🔥 Spicy ВКЛ' : 'SFW'}
              </button>

              <button
                type="button"
                onClick={() => handleGenerateRandomPrompt()}
                className="flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow-xs transition-colors cursor-pointer"
              >
                <Dices className="w-3 h-3" />
                <span>Случайная сцена целиком</span>
              </button>
            </div>
          </div>

          {isRandomBuilderOpen && (
            <div className="flex flex-col gap-1.5 pt-1 border-t border-white/5">
              {/* Character Mode Selector */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 text-[10px]">
                {(
                  [
                    { id: 'oc_girl', label: 'Девушка (OC)' },
                    { id: 'danbooru_char', label: `Перс. Danbooru (${generatorStats.charactersCount})` },
                    { id: 'oc_boy', label: 'Парень (OC)' },
                    { id: 'scene_only', label: 'Только поза + фон' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setRandomCharMode(m.id);
                      handleGenerateRandomPrompt(m.id);
                    }}
                    className={`px-2 py-1 rounded font-medium border transition-colors cursor-pointer truncate ${
                      randomCharMode === m.id
                        ? 'bg-emerald-600/25 border-emerald-500/50 text-emerald-200 font-semibold'
                        : 'bg-slate-950/80 border-white/5 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Partial Single-Slot Re-Roll Buttons */}
              <div className="flex items-center gap-1 flex-wrap pt-0.5">
                <span className="text-[10px] text-slate-400 mr-0.5">Перебросить отдельно:</span>
                {(
                  [
                    { slot: 'subject', label: 'Персонаж', color: 'hover:border-emerald-500/40 text-emerald-300' },
                    { slot: 'appearance', label: 'Волосы/Глаза', color: 'hover:border-pink-500/40 text-pink-300' },
                    { slot: 'clothing', label: 'Одежда', color: 'hover:border-purple-500/40 text-purple-300' },
                    { slot: 'action_pose', label: 'Поза/Ракурс', color: 'hover:border-teal-500/40 text-teal-300' },
                    { slot: 'environment', label: 'Фон/Погода', color: 'hover:border-sky-500/40 text-sky-300' },
                    { slot: 'style_lighting', label: 'Свет/Стиль', color: 'hover:border-indigo-500/40 text-indigo-300' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.slot}
                    type="button"
                    onClick={() => handleRerollSlot(item.slot, item.label)}
                    className={`flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950/90 hover:bg-slate-800 border border-white/10 text-[10px] font-medium transition-colors cursor-pointer ${item.color}`}
                    title={`Заменить в текущем промпте только категорию «${item.label}», сохранив все остальные теги`}
                  >
                    <RotateCcw className="w-2.5 h-2.5 opacity-75" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Visual Tag Catalog Drawer */}
        <div className="pt-1 border-t border-white/5">
          <button
            type="button"
            onClick={() => setIsCatalogOpen(!isCatalogOpen)}
            className="w-full flex items-center justify-between p-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-900 text-xs text-indigo-300 hover:text-white border border-indigo-500/20 transition-all cursor-pointer"
          >
            <div className="flex items-center gap-1.5 font-bold text-[11px]">
              <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
              <span>Тематический каталог тегов (Персонаж, Одежда, Позы, Свет)</span>
            </div>
            <div className="flex items-center gap-1 text-[11px]">
              <span className="text-[10px] text-slate-400">
                {isCatalogOpen ? 'Скрыть' : 'Открыть каталог'}
              </span>
              {isCatalogOpen ? (
                <ChevronUp className="w-3.5 h-3.5 text-indigo-400" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-indigo-400" />
              )}
            </div>
          </button>

          {isCatalogOpen && (
            <div className="mt-2 animate-fade-in">
              <TagCatalog prompt={prompt} onPromptChange={onPromptChange} />
            </div>
          )}
        </div>

        {/* Prompt Matrix Bar for A/B testing tag variations */}
        {onRunMatrix && (
          <PromptMatrixBar
            prompt={prompt}
            isGenerating={isGenerating}
            onRunMatrix={onRunMatrix}
          />
        )}
      </div>

      {/* Negative Prompt & Anti-Defect Shield Card */}
      <div className="rounded-xl bg-slate-950/70 border border-white/10 p-3 flex flex-col gap-2.5 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setIsNegativeOpen(!isNegativeOpen)}
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            <span>Отрицательный промпт & Щит</span>
            {isNegativeOpen ? (
              <ChevronUp className="w-3 h-3 text-slate-500 ml-1" />
            ) : (
              <ChevronDown className="w-3 h-3 text-slate-500 ml-1" />
            )}
          </button>

          <div className="flex items-center gap-1.5">
            {isFluxOrDit ? (
              <span className="text-[10px] text-slate-500 font-mono italic">
                (Flux: CFG 1.0)
              </span>
            ) : (
              <span className="text-[10px] font-mono text-slate-400 px-1.5 py-0.5 rounded bg-slate-900 border border-white/5">
                {negTokens}/77 tok
              </span>
            )}
            {negativePrompt.trim() && (
              <button
                type="button"
                onClick={() => onNegativePromptChange('')}
                className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-900 transition-colors cursor-pointer"
                title="Очистить негативный промпт"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {isNegativeOpen && (
          <div className="space-y-2 animate-fade-in">
            {/* Non-truncated, fully readable AntiDefectShieldBar */}
            <AntiDefectShieldBar
              negativePrompt={negativePrompt}
              onNegativePromptChange={onNegativePromptChange}
            />

            <textarea
              rows={2}
              value={negativePrompt}
              onChange={(e) => onNegativePromptChange(e.target.value)}
              placeholder="lowres, bad anatomy, bad hands, missing fingers, extra limbs, ugly, blurry, deformed..."
              className="w-full p-2.5 rounded-lg bg-slate-900 border border-white/10 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-indigo-500 resize-y leading-relaxed font-sans"
            />
          </div>
        )}
      </div>
    </div>
  );
};
