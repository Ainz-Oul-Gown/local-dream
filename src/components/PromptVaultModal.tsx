import React, { useState, useEffect } from 'react';
import {
  PromptPreset,
  loadAllPresets,
  saveUserPreset,
  deleteUserPreset,
  exportPresetsToJson,
  sanitizeAndImportPresets,
} from '../utils/promptVault.ts';
import {
  Bookmark,
  Sparkles,
  Download,
  Upload,
  Trash2,
  Check,
  Search,
  X,
  Plus,
  Sliders,
  Layers,
  ShieldCheck,
  FileJson,
} from 'lucide-react';

interface PromptVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPrompt: string;
  currentNegativePrompt: string;
  currentSteps: number;
  currentCfg: number;
  currentScheduler: string;
  currentSeed: number;
  currentWidth: number;
  currentHeight: number;
  currentModelId: string;
  currentModelName: string;
  onApplyPreset: (preset: PromptPreset) => void;
}

export const PromptVaultModal: React.FC<PromptVaultModalProps> = ({
  isOpen,
  onClose,
  currentPrompt,
  currentNegativePrompt,
  currentSteps,
  currentCfg,
  currentScheduler,
  currentSeed,
  currentWidth,
  currentHeight,
  currentModelId,
  currentModelName,
  onApplyPreset,
}) => {
  const [presets, setPresets] = useState<PromptPreset[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | 'builtin' | 'user'>('all');
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetDesc, setNewPresetDesc] = useState('');
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPresets(loadAllPresets());
    }
  }, [isOpen]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleSaveCurrentScene = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPresetName.trim()) {
      showToast('Введите название для пресета', 'error');
      return;
    }

    const saved = saveUserPreset({
      name: newPresetName.trim(),
      description: newPresetDesc.trim() || undefined,
      prompt: currentPrompt,
      negativePrompt: currentNegativePrompt,
      steps: currentSteps,
      cfg: currentCfg,
      scheduler: currentScheduler,
      seed: currentSeed,
      width: currentWidth,
      height: currentHeight,
      modelId: currentModelId,
      modelName: currentModelName,
      tags: ['Пользовательский'],
    });

    setPresets(loadAllPresets());
    setShowSaveForm(false);
    setNewPresetName('');
    setNewPresetDesc('');
    showToast(`Пресет "${saved.name}" успешно сохранен в хранилище!`);
  };

  const handleDeletePreset = (id: string, name: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Удалить пресет "${name}"?`)) {
      deleteUserPreset(id);
      setPresets(loadAllPresets());
      showToast('Пресет удален');
    }
  };

  const handleExportJson = () => {
    const jsonStr = exportPresetsToJson(presets);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `local-dream-presets-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Пресеты успешно экспортированы в JSON');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = sanitizeAndImportPresets(content);
      if (res.success) {
        setPresets(loadAllPresets());
        showToast(`Успешно импортировано пресетов: ${res.imported.length}`);
      } else {
        showToast(res.error || 'Ошибка импорта', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // reset file input
  };

  if (!isOpen) return null;

  const filteredPresets = presets.filter((p) => {
    if (activeCategory === 'builtin' && !p.isBuiltIn) return false;
    if (activeCategory === 'user' && p.isBuiltIn) return false;

    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      (p.description && p.description.toLowerCase().includes(q)) ||
      p.prompt.toLowerCase().includes(q)
    );
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-4xl rounded-2xl bg-slate-900 border border-white/15 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-white/10 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
              <Bookmark className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Prompt Vault — Закладки и пресеты сцен
              </h2>
              <p className="text-xs text-slate-400">
                Библиотека промптов, негативных фильтров и параметров диффузии
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSaveForm(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[3]" />
              <span>Сохранить текущую сцену</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Notification Toast */}
        {notification && (
          <div
            className={`px-4 py-2 text-xs font-semibold flex items-center justify-between transition-all ${
              notification.type === 'success'
                ? 'bg-emerald-950 text-emerald-200 border-b border-emerald-500/30'
                : 'bg-rose-950 text-rose-200 border-b border-rose-500/30'
            }`}
          >
            <span>{notification.message}</span>
          </div>
        )}

        {/* Save Form Drawer */}
        {showSaveForm && (
          <form
            onSubmit={handleSaveCurrentScene}
            className="p-4 bg-slate-950 border-b border-amber-500/30 flex flex-col gap-3 animate-fade-in"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5" />
                Сохранение текущей сцены в Prompt Vault
              </h3>
              <button
                type="button"
                onClick={() => setShowSaveForm(false)}
                className="text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Отмена
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-300 font-medium mb-1 block">
                  Название пресета *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Мой киберпанк портрет..."
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="text-[11px] text-slate-300 font-medium mb-1 block">
                  Краткое описание (опционально)
                </label>
                <input
                  type="text"
                  placeholder="Освещение, особенности стилизации..."
                  value={newPresetDesc}
                  onChange={(e) => setNewPresetDesc(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Current Scene Snapshot Preview */}
            <div className="p-2.5 rounded-lg bg-slate-900/80 border border-white/5 text-[11px] text-slate-400 font-mono flex flex-wrap gap-x-4 gap-y-1">
              <span>Шаги: <strong className="text-white">{currentSteps}</strong></span>
              <span>CFG: <strong className="text-white">{currentCfg}</strong></span>
              <span>Семплер: <strong className="text-white">{currentScheduler}</strong></span>
              <span>Разрешение: <strong className="text-white">{currentWidth}×{currentHeight}</strong></span>
              <span>Сид: <strong className="text-white">{currentSeed >= 0 ? currentSeed : 'Случайный'}</strong></span>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSaveForm(false)}
                className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md cursor-pointer"
              >
                Подтвердить сохранение
              </button>
            </div>
          </form>
        )}

        {/* Toolbar (Search + Categories + Export/Import) */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-slate-950/40 border-b border-white/5">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Поиск по названию или промпту..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-950 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            {/* Category tabs */}
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-950 border border-white/5">
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  activeCategory === 'all' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Все ({presets.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveCategory('builtin')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  activeCategory === 'builtin' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Каталог
              </button>
              <button
                type="button"
                onClick={() => setActiveCategory('user')}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                  activeCategory === 'user' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                Мои
              </button>
            </div>
          </div>

          {/* Export & Import buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 border border-white/10 transition-colors cursor-pointer"
              title="Экспортировать все пресеты в JSON"
            >
              <Download className="w-3.5 h-3.5 text-amber-400" />
              <span>Экспорт JSON</span>
            </button>

            <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 border border-white/10 transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span>Импорт JSON</span>
              <input
                type="file"
                accept=".json,application/json"
                onChange={handleImportJson}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Presets List */}
        <div className="p-4 overflow-y-auto flex-1 max-h-[60vh] flex flex-col gap-3 scrollbar-thin">
          {filteredPresets.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              Пресеты не найдены по запросу "{searchQuery}"
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredPresets.map((preset) => (
                <div
                  key={preset.id}
                  className="p-3.5 rounded-xl bg-slate-950/70 border border-white/10 hover:border-amber-500/40 transition-all flex flex-col justify-between gap-3 group shadow-sm hover:shadow-md"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col">
                        <span className="font-bold text-sm text-white flex items-center gap-1.5">
                          {preset.name}
                          {preset.isBuiltIn && (
                            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              Встроенный
                            </span>
                          )}
                        </span>
                        {preset.description && (
                          <span className="text-[11px] text-slate-400 leading-snug">
                            {preset.description}
                          </span>
                        )}
                      </div>

                      {!preset.isBuiltIn && (
                        <button
                          type="button"
                          onClick={(e) => handleDeletePreset(preset.id, preset.name, e)}
                          className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-400 transition-opacity cursor-pointer"
                          title="Удалить пресет"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Prompt preview */}
                    <p className="text-[11px] font-mono text-slate-300 bg-slate-900/80 p-2 rounded-lg border border-white/5 line-clamp-2">
                      {preset.prompt}
                    </p>

                    {/* Parameters tags */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-slate-400">
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                        {preset.steps} шагов
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                        CFG {preset.cfg}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                        {preset.scheduler}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300">
                        {preset.width}×{preset.height}
                      </span>
                      {preset.modelName && (
                        <span className="px-1.5 py-0.5 rounded bg-indigo-950/60 text-indigo-300 border border-indigo-800/40 truncate max-w-[140px]">
                          {preset.modelName}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Apply button */}
                  <button
                    type="button"
                    onClick={() => {
                      onApplyPreset(preset);
                      onClose();
                    }}
                    className="w-full py-1.5 rounded-lg text-xs font-bold bg-indigo-600/30 hover:bg-indigo-600 text-indigo-200 hover:text-white border border-indigo-500/40 hover:border-transparent transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Загрузить сцену в студию</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-white/10 bg-slate-950/60 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Санитаризация данных активна (защита от XSS и инъекций)</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
