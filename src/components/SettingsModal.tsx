import React, { useState } from 'react';
import { X, FolderOpen, Save, RotateCcw, Info } from 'lucide-react';
import { ConnectionConfig } from '../services/apiService.ts';

interface SettingsModalProps {
  config: ConnectionConfig;
  onSave: (newConfig: ConnectionConfig) => void;
  onClose: () => void;
  onOpenExplorer: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  config,
  onSave,
  onClose,
  onOpenExplorer,
}) => {
  const [host, setHost] = useState(config.host);
  const [controlPort, setControlPort] = useState(config.controlPort);
  const [genPort, setGenPort] = useState(config.genPort);
  const [pollInterval, setPollInterval] = useState(config.pollInterval);
  const [outputDir, setOutputDir] = useState(config.outputDir);

  const handleReset = () => {
    setHost('127.0.0.1');
    setControlPort(8808);
    setGenPort(8081);
    setPollInterval(2000);
    setOutputDir('output');
  };

  const handleSave = () => {
    onSave({
      ...config,
      host: host.trim() || '127.0.0.1',
      controlPort: Number(controlPort) || 8808,
      genPort: Number(genPort) || 8081,
      pollInterval: Number(pollInterval) || 2000,
      outputDir: outputDir.trim() || 'output',
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-white/10 shadow-2xl overflow-hidden p-6 text-white animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            Настройки хоста Local Dream
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-col gap-4 text-xs">
          <div>
            <label className="text-slate-300 font-semibold block mb-1">
              IP адрес хоста (Телефон Snapdragon / Tailscale)
            </label>
            <input
              type="text"
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="127.0.0.1"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10 font-mono text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-300 font-semibold block mb-1">
                Порт управления (Control API)
              </label>
              <input
                type="number"
                value={controlPort}
                onChange={(e) => setControlPort(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10 font-mono text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="text-slate-300 font-semibold block mb-1">
                Порт генерации (Generation API)
              </label>
              <input
                type="number"
                value={genPort}
                onChange={(e) => setGenPort(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10 font-mono text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="text-slate-300 font-semibold block mb-1">
              Интервал опроса статуса (мс)
            </label>
            <input
              type="number"
              step={500}
              min={500}
              value={pollInterval}
              onChange={(e) => setPollInterval(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10 font-mono text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-slate-300 font-semibold">
                Папка сохранения на диске (Output Directory)
              </label>
              <button
                type="button"
                onClick={onOpenExplorer}
                className="flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Открыть в проводнике</span>
              </button>
            </div>
            <input
              type="text"
              value={outputDir}
              onChange={(e) => setOutputDir(e.target.value)}
              placeholder="output или D:\AI_Art"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-white/10 font-mono text-xs text-white focus:outline-none focus:border-indigo-500"
            />
            <p className="text-[11px] text-slate-500 mt-1">
              К каждому изображению автоматически сохраняется companion-файл .json со всеми метаданными.
            </p>
          </div>

          <div className="flex items-start gap-2 p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-300 text-xs leading-relaxed">
            <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-sky-400" />
            <span>
              В версии <strong>v3.0.0-alpha.7</strong> включен нативный CORS на порту 8808, поэтому Direct Mode работает прямо из браузера без локального прокси!
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 pt-4 border-t border-white/10 mt-5">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>По умолчанию</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-md cursor-pointer transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Сохранить</span>
          </button>
        </div>
      </div>
    </div>
  );
};
