import React from 'react';
import {
  SHIELD_LAYERS,
  isShieldLayerActive,
  toggleShieldLayer,
  getActiveShieldCount,
  applyAnimeShieldPack,
} from '../utils/antiDefectShield.ts';
import { Shield, Sparkles, Check, RotateCcw } from 'lucide-react';

interface AntiDefectShieldBarProps {
  negativePrompt: string;
  onNegativePromptChange: (val: string) => void;
}

export const AntiDefectShieldBar: React.FC<AntiDefectShieldBarProps> = ({
  negativePrompt,
  onNegativePromptChange,
}) => {
  const { active, total } = getActiveShieldCount(negativePrompt);

  const handleToggle = (layerId: string) => {
    const updated = toggleShieldLayer(negativePrompt, layerId);
    onNegativePromptChange(updated);
  };

  const handleApplyAnimePreset = () => {
    const updated = applyAnimeShieldPack(negativePrompt);
    onNegativePromptChange(updated);
  };

  const handleApplyPhotoPreset = () => {
    let res = negativePrompt;
    const photoLayers = ['anatomy', 'quality', 'text', 'anti_anime'];
    for (const lId of photoLayers) {
      if (!isShieldLayerActive(res, lId)) {
        res = toggleShieldLayer(res, lId);
      }
    }
    // ensure anti-3d is off for photo
    if (isShieldLayerActive(res, 'anti_3d')) {
      res = toggleShieldLayer(res, 'anti_3d');
    }
    onNegativePromptChange(res);
  };

  const handleClearShields = () => {
    let res = negativePrompt;
    for (const layer of SHIELD_LAYERS) {
      if (isShieldLayerActive(res, layer.id)) {
        res = toggleShieldLayer(res, layer.id);
      }
    }
    onNegativePromptChange(res);
  };

  return (
    <div className="flex flex-col gap-2 p-2.5 rounded-xl bg-slate-950/70 border border-white/10 shadow-sm">
      {/* Header bar with active count and presets */}
      <div className="flex items-center justify-between text-xs flex-wrap gap-2">
        <div className="flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5 text-emerald-400" />
          <span className="font-bold text-slate-200 text-[11px] tracking-wide uppercase">
            Щит от дефектов
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-900 text-slate-300 border border-white/5">
            {active}/{total} активно
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleApplyAnimePreset}
            className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 border border-indigo-500/30 transition-colors cursor-pointer"
            title="Включить оптимальные щиты для аниме: Анатомия, Качество, Текст, Анти-3D"
          >
            <Sparkles className="w-2.5 h-2.5 text-indigo-400" />
            <span>Оптимум Аниме</span>
          </button>

          <button
            type="button"
            onClick={handleApplyPhotoPreset}
            className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-sky-600/20 hover:bg-sky-600/35 text-sky-300 border border-sky-500/30 transition-colors cursor-pointer"
            title="Включить оптимальные щиты для фото: Анатомия, Качество, Текст, Анти-Аниме"
          >
            <span>Оптимум Фото</span>
          </button>

          {active > 0 && (
            <button
              type="button"
              onClick={handleClearShields}
              className="flex items-center gap-0.5 text-[10px] text-slate-400 hover:text-rose-400 px-1 py-0.5 transition-colors cursor-pointer"
              title="Снять все активные слои защиты"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Сброс</span>
            </button>
          )}
        </div>
      </div>

      {/* Responsive, fully readable layer pill buttons without text truncation */}
      <div className="flex flex-wrap gap-1.5">
        {SHIELD_LAYERS.map((layer) => {
          const isActive = isShieldLayerActive(negativePrompt, layer.id);

          return (
            <button
              key={layer.id}
              type="button"
              onClick={() => handleToggle(layer.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-left transition-all border cursor-pointer select-none ${
                isActive
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-white shadow-xs font-semibold'
                  : 'bg-slate-900/80 border-white/5 text-slate-300 hover:border-white/20 hover:text-white hover:bg-slate-800'
              }`}
              title={`${layer.name}: блокирует теги [${layer.tags.join(', ')}]`}
            >
              <span className="text-sm select-none">{layer.icon}</span>
              <span className="text-xs font-medium whitespace-nowrap">
                {layer.name}
              </span>
              <div
                className={`w-3.5 h-3.5 rounded-full flex items-center justify-center flex-shrink-0 ml-0.5 transition-colors ${
                  isActive
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'border border-slate-600 text-transparent'
                }`}
              >
                {isActive && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
