import React from 'react';
import { RefreshCw, Settings, Bookmark } from 'lucide-react';
import { ConnectionConfig } from '../services/apiService.ts';
import { DeviceInfo, DeviceStatus } from '../types/index.ts';

interface HeaderProps {
  config: ConnectionConfig;
  deviceInfo: DeviceInfo | null;
  deviceStatus: DeviceStatus | null;
  activeTab?: 'txt2img' | 'img2img' | 'inpaint' | 'upscale';
  onTabChange?: (tab: 'txt2img' | 'img2img' | 'inpaint' | 'upscale') => void;
  onConfigChange: (newConfig: ConnectionConfig) => void;
  onRefresh: () => void;
  onOpenSettings: () => void;
  onOpenVault?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  config,
  deviceInfo,
  deviceStatus,
  activeTab = 'txt2img',
  onTabChange,
  onConfigChange,
  onRefresh,
  onOpenSettings,
  onOpenVault,
}) => {
  const isDirect = config.mode === 'direct';

  const getStatusDotColor = () => {
    switch (deviceStatus?.state) {
      case 'running':
        return 'bg-emerald-400';
      case 'starting':
        return 'bg-amber-400 animate-pulse';
      case 'error':
        return 'bg-rose-500';
      case 'offline':
        return 'bg-rose-500/80';
      case 'idle':
      default:
        return 'bg-slate-500';
    }
  };

  const getStatusText = () => {
    if (!deviceStatus) return 'Ожидание';
    if (deviceStatus.state === 'running') {
      return deviceStatus.serving_model_id ? `Активна (${deviceStatus.serving_model_id})` : 'Активна';
    }
    if (deviceStatus.state === 'starting') return 'Загрузка NPU...';
    if (deviceStatus.state === 'error') return 'Ошибка хоста';
    return 'Простой';
  };

  const modeLabels: Array<{ id: 'txt2img' | 'img2img' | 'inpaint' | 'upscale'; label: string }> = [
    { id: 'txt2img', label: 'Txt2Img' },
    { id: 'img2img', label: 'Img2Img' },
    { id: 'inpaint', label: 'Inpaint' },
    { id: 'upscale', label: 'Upscale' },
  ];

  return (
    <header className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-3 py-2 px-3.5 mb-2.5 rounded-xl bg-slate-900/90 border border-white/10">
      {/* Zone 1: Brand & Clean Unboxed Host Telemetry */}
      <div className="flex items-center gap-3 min-w-0">
        <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          Local Dream
        </span>

        <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums truncate">
          <span className={`w-2 h-2 rounded-full shrink-0 ${getStatusDotColor()}`} />
          <span className="text-slate-200 shrink-0">{config.host}:{config.controlPort}</span>
          <span aria-hidden="true" className="text-slate-600 shrink-0">·</span>
          <span className="text-slate-300 truncate max-w-[170px]">
            {deviceInfo?.device || 'Snapdragon NPU'}
          </span>
          <span aria-hidden="true" className="text-slate-600 shrink-0">·</span>
          <span
            className={`truncate ${
              deviceStatus?.state === 'running'
                ? 'text-emerald-400 font-medium'
                : deviceStatus?.state === 'error'
                ? 'text-rose-400 font-medium'
                : 'text-slate-400'
            }`}
          >
            {getStatusText()}
          </span>
        </div>
      </div>

      {/* Zone 2: Primary Generation Mode Navigation Tabs */}
      {onTabChange && (
        <nav className="flex items-center gap-1 p-1 rounded-lg bg-slate-950 border border-white/8 text-xs">
          {modeLabels.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onTabChange(m.id)}
              className={`px-3 py-1 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === m.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </nav>
      )}

      {/* Zone 3: Connection Mode & Utility Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center p-0.5 rounded-lg bg-slate-950 border border-white/10 text-xs">
          <button
            type="button"
            onClick={() => onConfigChange({ ...config, mode: 'proxy' })}
            className={`px-2.5 py-1 rounded-md transition-colors text-xs font-medium whitespace-nowrap cursor-pointer ${
              !isDirect ? 'bg-slate-800 text-white font-semibold' : 'text-slate-400 hover:text-white'
            }`}
            title="Proxy Mode: запросы через локальный сервер"
          >
            Proxy
          </button>
          <button
            type="button"
            onClick={() => onConfigChange({ ...config, mode: 'direct' })}
            className={`px-2.5 py-1 rounded-md transition-colors text-xs font-medium whitespace-nowrap cursor-pointer ${
              isDirect ? 'bg-slate-800 text-white font-semibold' : 'text-slate-400 hover:text-white'
            }`}
            title="Direct Mode: прямые вызовы CORS на порты 8808 / 8081"
          >
            Direct
          </button>
        </div>

        {onOpenVault && (
          <button
            type="button"
            onClick={onOpenVault}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10 transition-colors cursor-pointer text-xs font-semibold whitespace-nowrap shrink-0"
            title="Открыть библиотеку пресетов (Prompt Vault)"
          >
            <Bookmark className="w-3.5 h-3.5 text-amber-400" />
            <span>Пресеты</span>
          </button>
        )}

        <button
          type="button"
          onClick={onRefresh}
          className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-white/10 transition-colors cursor-pointer"
          title="Обновить статус хоста"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-white/10 transition-colors cursor-pointer"
          title="Настройки хоста и папки сохранения"
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
};
