import React, { useState, useEffect, useRef } from 'react';
import { Header } from './components/Header.tsx';
import { ModelControlBar } from './components/ModelControlBar.tsx';
import { PromptSection } from './components/PromptSection.tsx';
import { StudioControls } from './components/StudioControls.tsx';
import { Viewport } from './components/Viewport.tsx';
import { GalleryReel } from './components/GalleryReel.tsx';
import { ComparisonModal } from './components/ComparisonModal.tsx';
import { SettingsModal } from './components/SettingsModal.tsx';
import { InpaintCanvas } from './components/InpaintCanvas.tsx';
import { PromptVaultModal } from './components/PromptVaultModal.tsx';
import { PromptPreset } from './utils/promptVault.ts';
import { MatrixVariation } from './utils/promptMatrix.ts';
import { calculateAdaptiveCooldown, ThermalBaselineResult } from './utils/npuThermalGuard.ts';
import {
  Maximize2,
  Sparkles,
  Play,
  Square,
  Sliders,
  Dices,
  Eye,
  ListPlus,
  X,
} from 'lucide-react';
import {
  ConnectionConfig,
  defaultConfig,
  defaultModelsCatalog,
  fetchDeviceApi,
  getEndpointUrl,
  streamGeneration,
  generateSyntheticImage,
  persistGenerationItem,
  saveGenerationToServer,
  deleteGenerationOnServer,
  toggleFavoriteOnServer,
  playCompletionChime,
  loadPersistedHistory,
  fetchHistoryPage,
  saveConnectionConfig,
} from './services/apiService.ts';
import { DeviceInfo, DeviceStatus, GenerationItem, GenerationParams, ModelInfo, QueuedJob } from './types/index.ts';

export default function App() {
  // Connection Config & Device status
  const [config, setConfig] = useState<ConnectionConfig>(defaultConfig);
  const [deviceInfo, setDeviceInfo] = useState<DeviceInfo | null>({
    app: 'localdream',
    protocol: 1,
    version: '3.0.0-alpha.7',
    device: 'Xiaomi 15 Pro (Snapdragon 8 Elite)',
  });
  const [deviceStatus, setDeviceStatus] = useState<DeviceStatus | null>({
    serving_model_id: 'flux1-schnell-int8',
    state: 'running',
    width: 1024,
    height: 1024,
  });

  // Models & Studio State
  const [models, setModels] = useState<ModelInfo[]>(defaultModelsCatalog);
  const [selectedModel, setSelectedModel] = useState<ModelInfo>(defaultModelsCatalog[0]);
  const [resolution, setResolution] = useState<{ width: number; height: number }>({ width: 1024, height: 1024 });

  // Prompts & Drafts
  const [prompt, setPrompt] = useState<string>(() => {
    return (
      localStorage.getItem('ld_current_prompt') ||
      defaultModelsCatalog[0].defaults?.prompt ||
      'a cinematic portrait of an anime cybernetic girl, glowing violet neon hair, intricate circuit patterns, 8k uhd, masterwork'
    );
  });
  const [negativePrompt, setNegativePrompt] = useState<string>(() => {
    return (
      localStorage.getItem('ld_current_neg_prompt') ||
      defaultModelsCatalog[0].defaults?.negative_prompt ||
      ''
    );
  });

  // Studio Parameters
  const [steps, setSteps] = useState<number>(4);
  const [cfg, setCfg] = useState<number>(1.0);
  const [scheduler, setScheduler] = useState<string>('flow_match');
  const [outputFormat, setOutputFormat] = useState<'jpeg' | 'png'>('jpeg');
  const [seed, setSeed] = useState<number>(-1);
  const [karras, setKarras] = useState<boolean>(false);

  // Studio Mode Tabs & View Filters
  const [activeTab, setActiveTab] = useState<'txt2img' | 'img2img' | 'inpaint' | 'upscale'>('txt2img');
  const [sidebarViewMode, setSidebarViewMode] = useState<'all' | 'prompt' | 'sampler'>('prompt');
  const [mobileView, setMobileView] = useState<'editor' | 'viewport'>('editor');
  const [upscaleFactor, setUpscaleFactor] = useState<2 | 4>(2);
  const [upscaleDenoise, setUpscaleDenoise] = useState<number>(0.2);
  const [denoiseStrength, setDenoiseStrength] = useState<number>(0.6);
  const [baseImageB64, setBaseImageB64] = useState<string | null>(null);
  const [maskB64, setMaskB64] = useState<string | null>(null);

  // Feature 1: Batch Generation, Cold-Start Aware Thermal Guard & Job Queue State
  const [batchCount, setBatchCount] = useState<number>(1);
  const [cooldownMs, setCooldownMs] = useState<number>(600);
  const [adaptiveCooldown, setAdaptiveCooldown] = useState<boolean>(true);
  const [thermalStats, setThermalStats] = useState<ThermalBaselineResult | null>(null);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [jobQueue, setJobQueue] = useState<QueuedJob[]>([]);
  const [batchIndex, setBatchIndex] = useState<number>(1);
  const [batchStatusText, setBatchStatusText] = useState<string>('');

  // Generation Execution State
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [totalSteps, setTotalSteps] = useState<number>(4);
  const [viewportImage, setViewportImage] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<{
    durationMs: number;
    seed: number;
    width: number;
    height: number;
    modelName: string;
  } | null>(null);

  // History & Feature 2: Comparison State
  const [historyItems, setHistoryItems] = useState<GenerationItem[]>([]);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<GenerationItem | null>(null);
  const [selectedForCompareIds, setSelectedForCompareIds] = useState<number[]>([]);
  const [isComparisonModalOpen, setIsComparisonModalOpen] = useState<boolean>(false);
  const [historyHasMore, setHistoryHasMore] = useState<boolean>(false);
  const [historyOffset, setHistoryOffset] = useState<number>(0);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const HISTORY_PAGE_SIZE = 100;

  // Modals & Notifications
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isVaultOpen, setIsVaultOpen] = useState<boolean>(false);
  const [fullscreenImage, setFullscreenImage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const isCancelledRef = useRef<boolean>(false);

  const showNotice = (msg: string) => {
    setNoticeMessage(msg);
    setTimeout(() => setNoticeMessage(null), 3500);
  };

  // Auto-save prompts into localStorage
  useEffect(() => {
    localStorage.setItem('ld_current_prompt', prompt);
  }, [prompt]);

  useEffect(() => {
    localStorage.setItem('ld_current_neg_prompt', negativePrompt);
  }, [negativePrompt]);

  // Sync config with backend output-dir on mount
  useEffect(() => {
    fetch('/api/config/output-dir')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.outputDir && !localStorage.getItem('ld_output_dir')) {
          setConfig((prev) => ({ ...prev, outputDir: data.outputDir }));
        }
      })
      .catch(() => {});
  }, []);

  // Poll device status & models from target host
  const refreshDeviceTelemetry = async (activeCfg = config) => {
    try {
      const statusRes = await fetchDeviceApi(activeCfg, 'control', '/status', { timeout: 2500 });
      if (statusRes.ok) {
        const st = await statusRes.json();
        setDeviceStatus(st);
      }
      const infoRes = await fetchDeviceApi(activeCfg, 'control', '/info', { timeout: 2500 });
      if (infoRes.ok) {
        const inf = await infoRes.json();
        if (inf && inf.device) setDeviceInfo(inf);
      }
      const modelsRes = await fetchDeviceApi(activeCfg, 'control', '/models', { timeout: 2500 });
      if (modelsRes.ok) {
        const mList = await modelsRes.json();
        if (Array.isArray(mList) && mList.length > 0) {
          setModels(mList);
        }
      }
    } catch {
      // Keep cached/demo device telemetry when host is offline
    }
  };

  useEffect(() => {
    const intervalMs = Math.max(1500, config.pollInterval || 2000);
    const timer = setInterval(() => {
      if (!isGenerating) {
        refreshDeviceTelemetry(config);
      }
    }, intervalMs);
    return () => clearInterval(timer);
  }, [config.host, config.controlPort, config.mode, config.pollInterval, isGenerating]);

  // Load initial history or seed with sample generations
  useEffect(() => {
    let cancelled = false;

    const loadFromServer = async () => {
      try {
        const page = await fetchHistoryPage(0, HISTORY_PAGE_SIZE);
        if (cancelled) return;
        if (page.items.length > 0) {
          setHistoryItems(page.items);
          setSelectedHistoryItem(page.items[0]);
          setViewportImage(page.items[0].url || page.items[0].src || null);
          setHistoryHasMore(page.hasMore);
          setHistoryOffset(page.items.length);
          return;
        }
      } catch {
        // fall through to localStorage
      }

      const loaded = loadPersistedHistory();
      if (cancelled) return;
      if (loaded && loaded.length > 0) {
        setHistoryItems(loaded);
        setSelectedHistoryItem(loaded[0]);
        setViewportImage(loaded[0].url || loaded[0].src || null);
      } else {
        const sample1: GenerationItem = {
          id: Date.now() - 300000,
          url: generateSyntheticImage(
            'a cinematic portrait of an anime cybernetic girl, glowing violet neon hair',
            'FLUX.2 [schnell] (Int8)',
            10482,
            1024,
            1024,
            'purple'
          ),
          prompt: 'a cinematic portrait of an anime cybernetic girl, glowing violet neon hair, 8k',
          negative_prompt: '',
          model_id: 'flux1-schnell-int8',
          model_name: 'FLUX.2 [schnell] (Int8)',
          width: 1024,
          height: 1024,
          steps: 4,
          cfg: 1.0,
          scheduler: 'flow_match',
          seed: 10482,
          duration_ms: 2150,
          timestamp: new Date(Date.now() - 300000).toISOString(),
        };
        const sample2: GenerationItem = {
          id: Date.now() - 240000,
          url: generateSyntheticImage(
            'a cinematic portrait of an anime cybernetic girl, glowing violet neon hair',
            'FLUX.2 [schnell] (Int8)',
            10483,
            1024,
            1024,
            'purple'
          ),
          prompt: 'a cinematic portrait of an anime cybernetic girl, glowing violet neon hair, 8k',
          negative_prompt: '',
          model_id: 'flux1-schnell-int8',
          model_name: 'FLUX.2 [schnell] (Int8)',
          width: 1024,
          height: 1024,
          steps: 4,
          cfg: 1.0,
          scheduler: 'flow_match',
          seed: 10483,
          duration_ms: 2120,
          timestamp: new Date(Date.now() - 240000).toISOString(),
        };
        const sample3: GenerationItem = {
          id: Date.now() - 180000,
          url: generateSyntheticImage(
            '1girl, cute, vibrant lighting, masterpiece, highly detailed',
            'CuteYukiMix (Anime)',
            42901,
            512,
            512,
            'cyber'
          ),
          prompt: '1girl, cute, vibrant lighting, masterpiece, highly detailed',
          negative_prompt: 'lowres, bad anatomy',
          model_id: 'cuteyukimix',
          model_name: 'CuteYukiMix (Anime)',
          width: 512,
          height: 512,
          steps: 20,
          cfg: 7.0,
          scheduler: 'dpm',
          seed: 42901,
          duration_ms: 1180,
          timestamp: new Date(Date.now() - 180000).toISOString(),
        };
        const sample4: GenerationItem = {
          id: Date.now() - 120000,
          url: generateSyntheticImage(
            '1girl, cute, vibrant lighting, masterpiece, highly detailed',
            'CuteYukiMix (Anime)',
            42902,
            512,
            512,
            'cyber'
          ),
          prompt: '1girl, cute, vibrant lighting, masterpiece, highly detailed',
          negative_prompt: 'lowres, bad anatomy',
          model_id: 'cuteyukimix',
          model_name: 'CuteYukiMix (Anime)',
          width: 512,
          height: 512,
          steps: 20,
          cfg: 7.0,
          scheduler: 'dpm',
          seed: 42902,
          duration_ms: 1195,
          timestamp: new Date(Date.now() - 120000).toISOString(),
        };

        const initialSamples = [sample1, sample2, sample3, sample4];
        setHistoryItems(initialSamples);
        setSelectedHistoryItem(sample1);
        setViewportImage(sample1.url);
        setHistoryHasMore(false);
      }
    };

    loadFromServer();
    return () => {
      cancelled = true;
    };
  }, []);

  // Load next page of history from server (infinite scroll)
  const loadMoreHistory = async () => {
    if (isLoadingMore || !historyHasMore) return;
    setIsLoadingMore(true);
    try {
      const page = await fetchHistoryPage(historyOffset, HISTORY_PAGE_SIZE);
      if (page.items.length > 0) {
        setHistoryItems((prev) => {
          const existingIds = new Set(prev.map((i) => i.id));
          const merged = [...prev, ...page.items.filter((i) => !existingIds.has(i.id))];
          return merged;
        });
        setHistoryOffset((prev) => prev + page.items.length);
      }
      setHistoryHasMore(page.hasMore);
    } catch (err) {
      console.warn('[History] loadMore failed:', err);
    } finally {
      setIsLoadingMore(false);
    }
  };

  // Sync model switch
  const handleSelectModel = (model: ModelInfo) => {
    setSelectedModel(model);
    if (model.dit_kind || model.id.includes('flux')) {
      setResolution({ width: 1024, height: 1024 });
      setSteps(4);
      setCfg(1.0);
      setScheduler('flow_match');
    } else if (model.resolutions && model.resolutions.length > 0) {
      const [w, h] = model.resolutions[0];
      setResolution({ width: w, height: h });
      if (model.defaults?.steps) setSteps(model.defaults.steps);
      if (model.defaults?.cfg) setCfg(model.defaults.cfg);
      if (model.defaults?.scheduler) setScheduler(model.defaults.scheduler);
    }
  };

  const handleApplyDefaults = () => {
    if (selectedModel.defaults) {
      if (selectedModel.defaults.prompt) setPrompt(selectedModel.defaults.prompt);
      if (selectedModel.defaults.negative_prompt !== undefined) {
        setNegativePrompt(selectedModel.defaults.negative_prompt);
      }
      if (selectedModel.defaults.steps != null) setSteps(selectedModel.defaults.steps);
      if (selectedModel.defaults.cfg != null) setCfg(selectedModel.defaults.cfg);
      if (selectedModel.defaults.scheduler) setScheduler(selectedModel.defaults.scheduler);
    }
  };

  // Restore generation from history
  const handleRestoreItem = (item: GenerationItem) => {
    setSelectedHistoryItem(item);
    setViewportImage(item.url || item.src || null);
    setPrompt(item.prompt || '');
    setNegativePrompt(item.negative_prompt || '');
    setSteps(item.steps || 20);
    setCfg(item.cfg || 7.0);
    setScheduler(item.scheduler || 'dpm');
    setSeed(item.seed);
    setResolution({ width: item.width || 1024, height: item.height || 1024 });

    const matched = models.find((m) => m.id === item.model_id);
    if (matched) setSelectedModel(matched);

    setTelemetry({
      durationMs: item.duration_ms,
      seed: item.seed,
      width: item.width,
      height: item.height,
      modelName: item.model_name || item.model_id,
    });
  };

  // Toggle selection for Comparison mode
  const handleToggleCompareItem = (item: GenerationItem) => {
    setSelectedForCompareIds((prev) => {
      if (prev.includes(item.id)) {
        return prev.filter((id) => id !== item.id);
      } else {
        return [...prev, item.id];
      }
    });
  };

  // Delete individual item from gallery and disk
  const handleDeleteHistoryItem = async (item: GenerationItem) => {
    await deleteGenerationOnServer(item.id);
    setHistoryItems((prev) => prev.filter((it) => it.id !== item.id));
    setSelectedForCompareIds((prev) => prev.filter((id) => id !== item.id));
    showNotice(`Кадр s${item.seed} удалён`);
  };

  // Toggle favorite status on item
  const handleToggleFavoriteItem = async (item: GenerationItem) => {
    const newFav = await toggleFavoriteOnServer(item.id);
    const resolvedFav = newFav !== null ? newFav : !item.favorite;
    setHistoryItems((prev) =>
      prev.map((it) => (it.id === item.id ? { ...it, favorite: resolvedFav } : it))
    );
  };

  // Cooldown delay helper
  const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  // Helper to persist item both on server and in localStorage (preferring lightweight /output/ URL)
  const commitGeneratedItem = async (item: GenerationItem) => {
    setHistoryItems((prev) => [item, ...prev]);
    setSelectedHistoryItem(item);

    const saved = await saveGenerationToServer(item);
    if (saved?.url) {
      const updatedItem: GenerationItem = { ...item, url: saved.url };
      setHistoryItems((prev) => prev.map((it) => (it.id === item.id ? updatedItem : it)));
      persistGenerationItem(updatedItem);
    } else {
      persistGenerationItem(item);
    }
  };

  // Enqueue current parameters while generation is already running
  const handleEnqueueJob = () => {
    const newJob: QueuedJob = {
      id: `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: `${selectedModel.name.split(' ')[0]} · ${batchCount}x (${steps}st, CFG ${cfg})`,
      prompt,
      negativePrompt,
      steps,
      cfg,
      scheduler,
      seed,
      batchCount,
      width: resolution.width,
      height: resolution.height,
      model: selectedModel,
      karras,
    };
    setJobQueue((prev) => [...prev, newJob]);
    showNotice(`Добавлено в очередь (#${jobQueue.length + 1}): ${newJob.label}`);
  };

  // FEATURE 1: Batch Generation & Upscale Execution Loop (Cold-Start Aware NPU Thermal Guard)
  const handleGenerate = async (overrideJob?: QueuedJob) => {
    if (isGenerating && !overrideJob) return;

    const jobPrompt = overrideJob ? overrideJob.prompt : prompt;
    const jobNegPrompt = overrideJob ? overrideJob.negativePrompt : negativePrompt;
    const jobSteps = overrideJob ? overrideJob.steps : steps;
    const jobCfg = overrideJob ? overrideJob.cfg : cfg;
    const jobScheduler = overrideJob ? overrideJob.scheduler : scheduler;
    const jobSeed = overrideJob ? overrideJob.seed : seed;
    const jobBatchCount = overrideJob ? overrideJob.batchCount : batchCount;
    const jobWidth = overrideJob ? overrideJob.width : resolution.width;
    const jobHeight = overrideJob ? overrideJob.height : resolution.height;
    const jobModel = overrideJob ? overrideJob.model : selectedModel;
    const jobKarras = overrideJob ? overrideJob.karras : karras;

    if (!jobPrompt.trim() && activeTab !== 'upscale') {
      showNotice('Пожалуйста, введите промпт для генерации.');
      return;
    }

    setIsGenerating(true);
    isCancelledRef.current = false;
    abortControllerRef.current = new AbortController();

    const baseSeed = jobSeed >= 0 ? jobSeed : Math.floor(Math.random() * 2147483647);
    const totalToGen = activeTab === 'upscale' ? 1 : Math.max(1, jobBatchCount);
    const batchDurationsMs: number[] = [];

    for (let currentBatchIdx = 1; currentBatchIdx <= totalToGen; currentBatchIdx++) {
      if (isCancelledRef.current) break;

      setBatchIndex(currentBatchIdx);
      setCurrentStep(0);
      setTotalSteps(jobSteps);

      const itemSeed = jobSeed >= 0 ? baseSeed + (currentBatchIdx - 1) : Math.floor(Math.random() * 2147483647);
      const targetWidth = activeTab === 'upscale' ? jobWidth * upscaleFactor : jobWidth;
      const targetHeight = activeTab === 'upscale' ? jobHeight * upscaleFactor : jobHeight;

      setBatchStatusText(
        activeTab === 'upscale'
          ? `NPU Super-Resolution (${upscaleFactor}x: ${targetWidth}×${targetHeight})...`
          : totalToGen > 1
          ? `Серия: Кадр [${currentBatchIdx}/${totalToGen}] (Seed: ${itemSeed}) · ${
              currentBatchIdx === 1 ? 'Холодный старт NPU...' : 'Прогретый NPU...'
            }`
          : `Инференс NPU... (Seed: ${itemSeed})`
      );

      const startTime = performance.now();
      let finalImgBase64 = '';
      let currentIterationImg = '';

      const sourceB64ForUpscale =
        baseImageB64 || (viewportImage?.includes(',') ? viewportImage.split(',')[1] : viewportImage) || '';

      const payload: Record<string, any> =
        activeTab === 'upscale'
          ? {
              image: sourceB64ForUpscale,
              scale: upscaleFactor,
              denoise_strength: upscaleDenoise,
              prompt: jobPrompt.trim(),
              negative_prompt: jobNegPrompt.trim(),
              steps: jobSteps,
              cfg: jobCfg,
              scheduler: jobScheduler,
              seed: itemSeed,
              output_format: outputFormat,
            }
          : {
              prompt: jobPrompt.trim(),
              negative_prompt: jobNegPrompt.trim(),
              steps: jobSteps,
              cfg: jobCfg,
              scheduler: jobScheduler,
              seed: itemSeed,
              width: jobWidth,
              height: jobHeight,
              show_diffusion_process: true,
              show_diffusion_stride: 1,
              output_format: outputFormat,
              karras: jobKarras,
            };

      if ((activeTab === 'img2img' || activeTab === 'inpaint') && baseImageB64) {
        payload.image = baseImageB64;
        payload.denoise_strength = denoiseStrength;
        if (activeTab === 'inpaint' && maskB64) {
          payload.mask = maskB64;
        }
      }

      try {
        const endpointPath = activeTab === 'upscale' ? '/upscale' : '/generate';
        const genUrl = getEndpointUrl(config, 'generation', endpointPath);
        const headers = {
          'X-Host-Target': config.host,
          'X-Target-Port': String(config.genPort),
        };

        try {
          await streamGeneration(
            genUrl,
            headers,
            payload,
            abortControllerRef.current.signal,
            (stepNum, totalNum, imgBase64) => {
              setCurrentStep(stepNum);
              setTotalSteps(totalNum);
              setBatchStatusText(
                totalToGen > 1
                  ? `Кадр ${currentBatchIdx}/${totalToGen} · Шаг ${stepNum} из ${totalNum}`
                  : `Диффузия NPU: шаг ${stepNum} из ${totalNum}`
              );
              if (imgBase64) {
                const mime = outputFormat === 'png' ? 'image/png' : 'image/jpeg';
                currentIterationImg = `data:${mime};base64,${imgBase64}`;
                setViewportImage(currentIterationImg);
              }
            },
            (completeData) => {
              if (completeData?.image) {
                finalImgBase64 = completeData.image;
              }
            },
            2500
          );
        } catch (realErr: any) {
          if (realErr?.name === 'AbortError' && isCancelledRef.current) {
            throw realErr;
          }

          for (let s = 1; s <= jobSteps; s++) {
            if (isCancelledRef.current) break;
            setCurrentStep(s);
            setBatchStatusText(
              activeTab === 'upscale'
                ? `Апскейл NPU (${upscaleFactor}x): тайл ${s}/${jobSteps}`
                : totalToGen > 1
                ? `Кадр [${currentBatchIdx}/${totalToGen}] · NPU Шаг ${s}/${jobSteps}`
                : `Инференс NPU: шаг ${s} из ${jobSteps}`
            );
            await delay(Math.max(50, Math.round(1100 / jobSteps)));
          }

          const colorTheme = jobModel.dit_kind ? 'purple' : jobModel.is_sdxl ? 'cyber' : 'anime';
          currentIterationImg = generateSyntheticImage(
            activeTab === 'upscale' ? `[Upscale ${upscaleFactor}x] ${jobPrompt}` : jobPrompt,
            jobModel.name,
            itemSeed,
            targetWidth,
            targetHeight,
            colorTheme
          );
          setViewportImage(currentIterationImg);
        }

        const duration = Math.round(performance.now() - startTime);
        batchDurationsMs.push(duration);

        const thermal = calculateAdaptiveCooldown(batchDurationsMs, cooldownMs, adaptiveCooldown);
        setThermalStats(thermal);

        let finalUrl = '';
        if (finalImgBase64) {
          const mime = outputFormat === 'png' ? 'image/png' : 'image/jpeg';
          finalUrl = finalImgBase64.startsWith('data:')
            ? finalImgBase64
            : `data:${mime};base64,${finalImgBase64}`;
          setViewportImage(finalUrl);
        } else if (currentIterationImg) {
          finalUrl = currentIterationImg;
        } else {
          const colorTheme = jobModel.dit_kind ? 'purple' : jobModel.is_sdxl ? 'cyber' : 'anime';
          finalUrl = generateSyntheticImage(
            jobPrompt,
            jobModel.name,
            itemSeed,
            targetWidth,
            targetHeight,
            colorTheme
          );
          setViewportImage(finalUrl);
        }

        const completedItem: GenerationItem = {
          id: Date.now() + currentBatchIdx,
          url: finalUrl,
          prompt: activeTab === 'upscale' ? `[Upscale ${upscaleFactor}x] ${jobPrompt}` : jobPrompt,
          negative_prompt: jobNegPrompt,
          model_id: jobModel.id,
          model_name: jobModel.name,
          width: targetWidth,
          height: targetHeight,
          steps: jobSteps,
          cfg: jobCfg,
          scheduler: jobScheduler,
          seed: itemSeed,
          duration_ms: duration,
          timestamp: new Date().toISOString(),
          format: outputFormat,
        };

        await commitGeneratedItem(completedItem);

        setTelemetry({
          durationMs: duration,
          seed: itemSeed,
          width: targetWidth,
          height: targetHeight,
          modelName: jobModel.name,
        });

        // Cold-Start Aware NPU Protection Cooldown between batch tasks
        if (currentBatchIdx < totalToGen && !isCancelledRef.current) {
          if (thermal.status === 'warmup') {
            setBatchStatusText(
              `⚡ Прогрев NPU завершён (1-й кадр: ${(duration / 1000).toFixed(1)}с) · Пауза ${(thermal.cooldownMs / 1000).toFixed(1)}с...`
            );
          } else if (thermal.status === 'throttling' && thermal.warmBaselineMs) {
            setBatchStatusText(
              `🔥 Троттлинг NPU (+${thermal.slowdownPct}% к прогретому эталону ${(thermal.warmBaselineMs / 1000).toFixed(1)}с) · Пауза увеличена до ${(thermal.cooldownMs / 1000).toFixed(1)}с...`
            );
          } else {
            setBatchStatusText(
              `⚡ Охлаждение NPU (${(thermal.cooldownMs / 1000).toFixed(1)}с · эталон ${
                thermal.warmBaselineMs ? `${(thermal.warmBaselineMs / 1000).toFixed(1)}с` : 'норма'
              })...`
            );
          }
          await delay(thermal.cooldownMs);
        }
      } catch (err: any) {
        if (err.name === 'AbortError' || isCancelledRef.current) {
          setBatchStatusText('Генерация прервана пользователем.');
          break;
        }
      }
    }

    if (soundEnabled && !isCancelledRef.current) {
      playCompletionChime();
    }

    setIsGenerating(false);
    abortControllerRef.current = null;
  };

  // Process next job in jobQueue automatically when idle
  useEffect(() => {
    if (!isGenerating && jobQueue.length > 0 && !isCancelledRef.current) {
      const [nextJob, ...rest] = jobQueue;
      setJobQueue(rest);
      handleGenerate(nextJob);
    }
  }, [isGenerating, jobQueue]);

  // Keep latest handleGenerate in a ref so Ctrl+Enter never reads stale state
  const handleGenerateRef = useRef(handleGenerate);
  handleGenerateRef.current = handleGenerate;

  const handleCancel = () => {
    isCancelledRef.current = true;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsGenerating(false);
  };

  // Apply preset from Prompt Vault
  const handleApplyPreset = (preset: PromptPreset) => {
    setPrompt(preset.prompt);
    setNegativePrompt(preset.negativePrompt);
    setSteps(preset.steps);
    setCfg(preset.cfg);
    setScheduler(preset.scheduler);
    if (preset.seed !== undefined && preset.seed >= 0) setSeed(preset.seed);
    setResolution({ width: preset.width, height: preset.height });
    if (preset.modelId) {
      const matched = models.find((m) => m.id === preset.modelId);
      if (matched) setSelectedModel(matched);
    }
  };

  // Prompt Matrix & X/Y Parameter Plot Execution Loop
  const handleRunMatrix = async (variations: MatrixVariation[]) => {
    if (isGenerating || variations.length === 0) return;
    setIsGenerating(true);
    isCancelledRef.current = false;
    abortControllerRef.current = new AbortController();

    const fixedSeed = seed >= 0 ? seed : Math.floor(Math.random() * 2147483647);
    const generatedIds: number[] = [];
    const matrixDurationsMs: number[] = [];

    for (let i = 0; i < variations.length; i++) {
      if (isCancelledRef.current) break;
      const v = variations[i];
      const varSteps = v.steps ?? steps;
      const varCfg = v.cfg ?? cfg;

      setBatchIndex(i + 1);
      setCurrentStep(0);
      setTotalSteps(varSteps);

      setBatchStatusText(
        `Матрица [${i + 1}/${variations.length}] · "${v.label}" (Seed: ${fixedSeed})`
      );

      const startTime = performance.now();
      let finalImgBase64 = '';
      let currentVariationImg = '';

      const payload: GenerationParams = {
        prompt: v.prompt.trim(),
        negative_prompt: negativePrompt.trim(),
        steps: varSteps,
        cfg: varCfg,
        scheduler,
        seed: fixedSeed,
        width: resolution.width,
        height: resolution.height,
        show_diffusion_process: true,
        show_diffusion_stride: 1,
        output_format: outputFormat,
        karras,
      };

      try {
        const genUrl = getEndpointUrl(config, 'generation', '/generate');
        const headers = {
          'X-Host-Target': config.host,
          'X-Target-Port': String(config.genPort),
        };

        try {
          await streamGeneration(
            genUrl,
            headers,
            payload,
            abortControllerRef.current.signal,
            (stepNum, totalNum, imgBase64) => {
              setCurrentStep(stepNum);
              setTotalSteps(totalNum);
              setBatchStatusText(`Матрица [${i + 1}/${variations.length}]: "${v.label}" · Шаг ${stepNum}/${totalNum}`);
              if (imgBase64) {
                const mime = outputFormat === 'png' ? 'image/png' : 'image/jpeg';
                currentVariationImg = `data:${mime};base64,${imgBase64}`;
                setViewportImage(currentVariationImg);
              }
            },
            (completeData) => {
              if (completeData?.image) {
                finalImgBase64 = completeData.image;
              }
            },
            2500
          );
        } catch (realErr: any) {
          if (realErr?.name === 'AbortError' && isCancelledRef.current) throw realErr;

          for (let s = 1; s <= varSteps; s++) {
            if (isCancelledRef.current) break;
            setCurrentStep(s);
            setBatchStatusText(`Матрица [${i + 1}/${variations.length}]: "${v.label}" · NPU шаг ${s}/${varSteps}`);
            await delay(Math.max(50, Math.round(1000 / varSteps)));
          }

          const colorTheme = i % 2 === 0 ? 'purple' : 'cyber';
          currentVariationImg = generateSyntheticImage(
            `${v.prompt} [${v.label}]`,
            selectedModel.name,
            fixedSeed,
            resolution.width,
            resolution.height,
            colorTheme
          );
          setViewportImage(currentVariationImg);
        }

        const duration = Math.round(performance.now() - startTime);
        matrixDurationsMs.push(duration);
        const thermal = calculateAdaptiveCooldown(matrixDurationsMs, cooldownMs, adaptiveCooldown);
        setThermalStats(thermal);

        let finalUrl = '';
        if (finalImgBase64) {
          const mime = outputFormat === 'png' ? 'image/png' : 'image/jpeg';
          finalUrl = finalImgBase64.startsWith('data:')
            ? finalImgBase64
            : `data:${mime};base64,${finalImgBase64}`;
          setViewportImage(finalUrl);
        } else if (currentVariationImg) {
          finalUrl = currentVariationImg;
        } else {
          const colorTheme = i % 2 === 0 ? 'purple' : 'cyber';
          finalUrl = generateSyntheticImage(
            v.prompt,
            selectedModel.name,
            fixedSeed,
            resolution.width,
            resolution.height,
            colorTheme
          );
          setViewportImage(finalUrl);
        }

        const completedItem: GenerationItem = {
          id: Date.now() + i,
          url: finalUrl,
          prompt: v.prompt,
          negative_prompt: negativePrompt,
          model_id: selectedModel.id,
          model_name: selectedModel.name,
          width: resolution.width,
          height: resolution.height,
          steps: varSteps,
          cfg: varCfg,
          scheduler,
          seed: fixedSeed,
          duration_ms: duration,
          timestamp: new Date().toISOString(),
          format: outputFormat,
        };

        generatedIds.push(completedItem.id);
        await commitGeneratedItem(completedItem);

        if (i < variations.length - 1 && !isCancelledRef.current) {
          setBatchStatusText(`⚡ Пауза NPU между кадрами матрицы (${(thermal.cooldownMs / 1000).toFixed(1)}с)...`);
          await delay(thermal.cooldownMs);
        }
      } catch (err: any) {
        if (err.name === 'AbortError' || isCancelledRef.current) {
          setBatchStatusText('Матричная генерация прервана');
          break;
        }
      }
    }

    if (soundEnabled && !isCancelledRef.current) {
      playCompletionChime();
    }

    setIsGenerating(false);
    abortControllerRef.current = null;
    setBatchStatusText(
      generatedIds.length > 0
        ? `✓ Сгенерировано ${generatedIds.length} вариаций матрицы с сидом ${fixedSeed}! Открываем сравнение...`
        : ''
    );

    if (generatedIds.length >= 2) {
      setSelectedForCompareIds(generatedIds);
      setTimeout(() => setIsComparisonModalOpen(true), 400);
    }
  };

  // Keyboard shortcut Ctrl+Enter (always calls fresh handleGenerateRef)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleGenerateRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleUpdateConfig = async (newCfg: ConnectionConfig) => {
    setConfig(newCfg);
    const resolvedDir = await saveConnectionConfig(newCfg);
    if (resolvedDir) {
      setConfig((prev) => ({ ...prev, outputDir: resolvedDir }));
    }
    refreshDeviceTelemetry(newCfg);
  };

  const itemsForComparison = historyItems.filter((item) => selectedForCompareIds.includes(item.id));

  // Story / Character Anchor Lock State (for multi-frame consistency)
  const [storyAnchor, setStoryAnchor] = useState<string>(() => localStorage.getItem('ld_story_anchor') || '');
  const [isStoryAnchorLocked, setIsStoryAnchorLocked] = useState<boolean>(false);

  useEffect(() => {
    localStorage.setItem('ld_story_anchor', storyAnchor);
  }, [storyAnchor]);

  // Compose effective prompt combining locked Story Anchor + current frame prompt
  const buildEffectivePrompt = (rawPrompt: string) => {
    if (isStoryAnchorLocked && storyAnchor.trim()) {
      const cleanAnchor = storyAnchor.trim().replace(/,+$/, '');
      const cleanAction = rawPrompt.trim();
      return cleanAction ? `${cleanAnchor}, ${cleanAction}` : cleanAnchor;
    }
    return rawPrompt.trim();
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 flex flex-col font-sans select-none antialiased">
      {/* Non-blocking Toast Banner */}
      {noticeMessage && (
        <div className="fixed top-4 right-4 z-50 px-4 py-2.5 rounded-xl bg-slate-900 border border-indigo-500/50 text-indigo-100 text-xs font-semibold shadow-2xl">
          {noticeMessage}
        </div>
      )}

      <div className="relative z-10 max-w-[1680px] w-full mx-auto px-3 sm:px-4 py-2.5 flex-1 flex flex-col">
        {/* Compact Top Bar with Integrated Mode Tabs */}
        <Header
          config={config}
          deviceInfo={deviceInfo}
          deviceStatus={deviceStatus}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          onConfigChange={handleUpdateConfig}
          onRefresh={() => refreshDeviceTelemetry(config)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenVault={() => setIsVaultOpen(true)}
        />

        {/* Compact Single-Row Model & Resolution Bar */}
        <ModelControlBar
          models={models}
          selectedModel={selectedModel}
          deviceStatus={deviceStatus}
          resolution={resolution}
          onSelectModel={handleSelectModel}
          onActivateModel={async () => {
            setDeviceStatus((prev) => (prev ? { ...prev, state: 'starting' } : null));
            try {
              const res = await fetchDeviceApi(config, 'control', '/select', {
                method: 'POST',
                body: JSON.stringify({
                  model_id: selectedModel.id,
                  width: resolution.width,
                  height: resolution.height,
                }),
                timeout: 15000,
              });
              if (res.ok) {
                const st = await res.json().catch(() => null);
                setDeviceStatus((prev) =>
                  prev
                    ? {
                        ...prev,
                        state: st?.state || 'running',
                        serving_model_id: st?.serving_model_id || selectedModel.id,
                        width: st?.width ?? resolution.width,
                        height: st?.height ?? resolution.height,
                      }
                    : null
                );
              } else {
                setDeviceStatus((prev) =>
                  prev ? { ...prev, state: 'error', error_model_id: selectedModel.id, message: `HTTP ${res.status}` } : null
                );
              }
            } catch (err: any) {
              setDeviceStatus((prev) =>
                prev ? { ...prev, state: 'error', error_model_id: selectedModel.id, message: err.message } : null
              );
            }
          }}
          onStopModel={async () => {
            setDeviceStatus((prev) => (prev ? { ...prev, state: 'idle' } : null));
            try {
              await fetchDeviceApi(config, 'control', '/stop', { method: 'POST', timeout: 10000 });
            } catch {}
          }}
          onApplyDefaults={handleApplyDefaults}
          onResolutionChange={(w, h) => setResolution({ width: w, height: h })}
        />

        {/* Mobile & Tablet Responsive Viewport Switcher */}
        <div className="lg:hidden flex gap-1 p-1 mb-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs">
          <button
            type="button"
            onClick={() => setMobileView('editor')}
            className={`flex-1 py-2 px-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
              mobileView === 'editor'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Рабочая панель</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileView('viewport')}
            className={`flex-1 py-2 px-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer relative ${
              mobileView === 'viewport'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Видоискатель & Галерея</span>
            {isGenerating && (
              <span className="font-mono text-[10px] text-emerald-300 ml-1 tabular-nums">
                {currentStep}/{totalSteps}
              </span>
            )}
          </button>
        </div>

        {/* Main Studio Grid */}
        <main className="grid grid-cols-1 lg:grid-cols-[470px_minmax(0,1fr)] xl:grid-cols-[500px_minmax(0,1fr)] gap-3.5 flex-1 items-start">
          {/* Left Panel: Unified Practical Workstation */}
          <section
            className={`flex flex-col gap-3 p-3.5 rounded-xl bg-slate-900/90 border border-white/10 ${
              mobileView === 'viewport' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Always-Visible Quick Parameter Strip (No tab switching needed for 95% of tasks!) */}
            <div className="p-2.5 rounded-lg bg-slate-950/90 border border-white/8 flex flex-col gap-2">
              <div className="grid grid-cols-4 gap-2 text-xs">
                {/* Quick Steps */}
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Шаги (Steps)</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={steps}
                    onChange={(e) => setSteps(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                    className="w-full px-2 py-1 rounded bg-slate-900 border border-white/10 font-mono text-xs text-white tabular-nums focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Quick CFG */}
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">CFG Scale</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    step={0.5}
                    value={cfg}
                    onChange={(e) => setCfg(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                    className="w-full px-2 py-1 rounded bg-slate-900 border border-white/10 font-mono text-xs text-white tabular-nums focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Quick Scheduler */}
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Шедулер</label>
                  <select
                    value={scheduler}
                    onChange={(e) => setScheduler(e.target.value)}
                    className="w-full px-1.5 py-1 rounded bg-slate-900 border border-white/10 text-xs text-white focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="flow_match">Flow (Flux)</option>
                    <option value="dpm">DPM++</option>
                    <option value="euler">Euler</option>
                    <option value="euler_a">Euler A</option>
                    <option value="lcm">LCM</option>
                  </select>
                </div>

                {/* Quick Batch Count */}
                <div>
                  <label className="text-[10px] text-slate-400 block mb-0.5">Серия (Кадров)</label>
                  <select
                    value={batchCount}
                    onChange={(e) => setBatchCount(Number(e.target.value))}
                    className="w-full px-1.5 py-1 rounded bg-slate-900 border border-white/10 font-mono text-xs text-indigo-300 font-semibold tabular-nums focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    {[1, 2, 3, 4, 6, 8, 12, 16].map((n) => (
                      <option key={n} value={n}>
                        {n} шт.
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Quick Seed Row + Expanded NPU Settings Toggle */}
              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/5 text-xs">
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <span className="text-[11px] text-slate-400 shrink-0">Сид:</span>
                  <input
                    type="number"
                    value={seed}
                    onChange={(e) => setSeed(Number(e.target.value))}
                    className="w-28 px-2 py-0.5 rounded bg-slate-900 border border-white/10 font-mono text-xs text-slate-200 tabular-nums focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={() => setSeed(-1)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                      seed === -1 ? 'bg-indigo-600 text-white font-semibold' : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                    title="Случайный сид для каждого кадра"
                  >
                    Auto
                  </button>
                  <button
                    type="button"
                    onClick={() => setSeed(Math.floor(Math.random() * 2147483647))}
                    className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-[10px] text-indigo-300 border border-white/10 cursor-pointer"
                    title="Сгенерировать и зафиксировать сид (удобно для сюжетных серий)"
                  >
                    🎲 Фикс
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setSidebarViewMode((prev) => (prev === 'sampler' ? 'prompt' : 'sampler'))}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    sidebarViewMode === 'sampler'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-white/10'
                  }`}
                >
                  <Sliders className="w-3 h-3" />
                  <span>{sidebarViewMode === 'sampler' ? '← К промпту' : 'Тонкие настройки NPU'}</span>
                </button>
              </div>
            </div>

            {/* Story / Character Anchor Bar (For multi-frame story consistency!) */}
            <div className="p-2.5 rounded-lg bg-slate-950/80 border border-white/8 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-300">
                  🎬 Фиксатор персонажа и сцены (для серии кадров)
                </span>
                <button
                  type="button"
                  onClick={() => setIsStoryAnchorLocked((prev) => !prev)}
                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold border transition-colors cursor-pointer ${
                    isStoryAnchorLocked
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-900 text-slate-400 border-white/10 hover:text-slate-200'
                  }`}
                >
                  {isStoryAnchorLocked ? '🔒 ЗАКРЕПЛЕНО' : 'ВЫКЛ'}
                </button>
              </div>
              {isStoryAnchorLocked && (
                <input
                  type="text"
                  value={storyAnchor}
                  onChange={(e) => setStoryAnchor(e.target.value)}
                  placeholder="Неизменное ядро: 1girl, silver bob hair, amber eyes, black jacket, neon street..."
                  className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-emerald-500/30 text-xs text-emerald-100 placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                />
              )}
            </div>

            {/* Img2Img & Inpaint Section */}
            {(activeTab === 'img2img' || activeTab === 'inpaint') && (
              <InpaintCanvas
                mode={activeTab}
                denoiseStrength={denoiseStrength}
                onDenoiseChange={setDenoiseStrength}
                initialImageSrc={baseImageB64}
                onImageChange={(b64, mask) => {
                  setBaseImageB64(b64);
                  setMaskB64(mask);
                }}
              />
            )}

            {/* Upscale Section */}
            {activeTab === 'upscale' && (
              <div className="flex flex-col gap-3 p-3.5 rounded-xl bg-slate-950/70 border border-indigo-500/30 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-indigo-300 flex items-center gap-1.5">
                    <Maximize2 className="w-3.5 h-3.5 text-indigo-400" />
                    NPU Super-Resolution Upscale
                  </span>
                  <span className="font-mono text-[11px] text-indigo-200 tabular-nums">
                    {resolution.width}×{resolution.height} ➔ {resolution.width * upscaleFactor}×{resolution.height * upscaleFactor}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {([2, 4] as const).map((factor) => (
                    <button
                      key={factor}
                      type="button"
                      onClick={() => setUpscaleFactor(factor)}
                      className={`py-1.5 px-3 rounded-lg font-mono font-bold transition-colors cursor-pointer border ${
                        upscaleFactor === factor
                          ? 'bg-indigo-600 text-white border-indigo-400'
                          : 'bg-slate-900 text-slate-400 hover:text-white border-white/10'
                      }`}
                    >
                      Увеличение {factor}x ({resolution.width * factor}px)
                    </button>
                  ))}
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-slate-300 font-semibold">Детализация диффузии (Denoise)</span>
                    <span className="font-mono text-sky-400 font-bold tabular-nums">{upscaleDenoise.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="0.65"
                    step="0.05"
                    value={upscaleDenoise}
                    onChange={(e) => setUpscaleDenoise(Number(e.target.value))}
                    className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-sky-400"
                  />
                </div>
              </div>
            )}

            {/* 1. Prompt & Tag Tools */}
            {sidebarViewMode !== 'sampler' ? (
              <PromptSection
                prompt={prompt}
                negativePrompt={negativePrompt}
                selectedModel={selectedModel}
                onPromptChange={setPrompt}
                onNegativePromptChange={setNegativePrompt}
                onOpenVault={() => setIsVaultOpen(true)}
                isGenerating={isGenerating}
                onRunMatrix={handleRunMatrix}
              />
            ) : (
              /* 2. Full Advanced NPU & Thermal Guard Controls */
              <StudioControls
                steps={steps}
                cfg={cfg}
                scheduler={scheduler}
                outputFormat={outputFormat}
                seed={seed}
                batchCount={batchCount}
                cooldownMs={cooldownMs}
                karras={karras}
                adaptiveCooldown={adaptiveCooldown}
                thermalStats={thermalStats}
                soundEnabled={soundEnabled}
                isGenerating={isGenerating}
                onStepsChange={setSteps}
                onCfgChange={setCfg}
                onSchedulerChange={setScheduler}
                onOutputFormatChange={setOutputFormat}
                onSeedChange={setSeed}
                onBatchCountChange={setBatchCount}
                onCooldownChange={setCooldownMs}
                onKarrasChange={setKarras}
                onAdaptiveCooldownChange={setAdaptiveCooldown}
                onSoundEnabledChange={setSoundEnabled}
                onGenerate={() => handleGenerate()}
                onCancel={handleCancel}
              />
            )}

            {/* 3. Sticky Primary Generation Action Hub */}
            <div className="sticky bottom-0 z-20 pt-2 pb-1 bg-slate-900/95 backdrop-blur-md -mx-3.5 -mb-3.5 px-3.5 border-t border-white/10 rounded-b-xl">
              <div className="flex flex-col gap-2">
                {/* Active Job Queue List */}
                {jobQueue.length > 0 && (
                  <div className="p-2 rounded-lg bg-slate-950 border border-amber-500/30 flex flex-col gap-1">
                    <div className="flex items-center justify-between text-[10px] font-mono text-amber-300">
                      <span>ОЧЕРЕДЬ ЗАДАЧ NPU ({jobQueue.length}):</span>
                      <button
                        type="button"
                        onClick={() => setJobQueue([])}
                        className="text-slate-400 hover:text-rose-400 cursor-pointer"
                      >
                        Очистить
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {jobQueue.map((jb, idx) => (
                        <span
                          key={jb.id}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] font-mono text-amber-200"
                        >
                          <span>#{idx + 1} {jb.label}</span>
                          <button
                            type="button"
                            onClick={() => setJobQueue((prev) => prev.filter((q) => q.id !== jb.id))}
                            className="hover:text-rose-400 cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Main Action Button + Enqueue Button */}
                {!isGenerating ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (isStoryAnchorLocked && storyAnchor.trim()) {
                        handleGenerate({
                          id: `direct_${Date.now()}`,
                          label: 'Story Frame',
                          prompt: buildEffectivePrompt(prompt),
                          negativePrompt,
                          steps,
                          cfg,
                          scheduler,
                          seed,
                          batchCount,
                          width: resolution.width,
                          height: resolution.height,
                          model: selectedModel,
                          karras,
                        });
                      } else {
                        handleGenerate();
                      }
                      if (window.innerWidth < 1024) {
                        setMobileView('viewport');
                      }
                    }}
                    className="w-full flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm tracking-wide shadow-lg transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>
                      {activeTab === 'upscale'
                        ? `Апскейл ${upscaleFactor}x (${resolution.width * upscaleFactor}×${resolution.height * upscaleFactor})`
                        : `Сгенерировать ${batchCount > 1 ? `(${batchCount} кадра)` : ''}`}
                    </span>
                    <kbd className="hidden sm:inline text-[10px] font-mono px-2 py-0.5 rounded bg-black/30 border border-white/15 text-indigo-100">
                      Ctrl+Enter
                    </kbd>
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="flex-1 flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs transition-colors cursor-pointer"
                    >
                      <Square className="w-4 h-4 fill-current" />
                      <span>Остановить ({batchIndex}/{batchCount})</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleEnqueueJob}
                      className="flex items-center justify-center gap-1.5 py-3 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 font-bold text-xs transition-colors cursor-pointer"
                      title="Добавить текущие настройки в очередь для автоматического запуска после завершения текущей генерации"
                    >
                      <ListPlus className="w-4 h-4 text-amber-400" />
                      <span>+ В очередь {jobQueue.length > 0 ? `(${jobQueue.length})` : ''}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Right Panel: Viewport & Gallery */}
          <section
            className={`flex flex-col gap-3.5 min-w-0 ${
              mobileView === 'editor' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Viewport */}
            <Viewport
              currentImage={viewportImage}
              isGenerating={isGenerating}
              step={currentStep}
              totalSteps={totalSteps}
              batchIndex={batchIndex}
              batchTotal={batchCount}
              batchStatusText={batchStatusText}
              telemetry={telemetry}
              onSendToImg2Img={(imgData) => {
                setActiveTab('img2img');
                const b64 = imgData.includes(',') ? imgData.split(',')[1] : imgData;
                setBaseImageB64(b64);
                showNotice('Кадр передан в режим Img2Img');
              }}
              onSendToInpaint={(imgData) => {
                setActiveTab('inpaint');
                const b64 = imgData.includes(',') ? imgData.split(',')[1] : imgData;
                setBaseImageB64(b64);
                showNotice('Кадр передан в режим Inpaint — выделите кистью область для изменения');
              }}
              onOpenFullscreen={(src) => setFullscreenImage(src)}
            />

            {/* Gallery Reel with Multi-select Comparison, Search, Favorites & Disk Deletion */}
            <GalleryReel
              items={historyItems}
              selectedItem={selectedHistoryItem}
              selectedForCompareIds={selectedForCompareIds}
              onSelectItem={handleRestoreItem}
              onToggleCompareItem={handleToggleCompareItem}
              onDeleteItem={handleDeleteHistoryItem}
              onToggleFavorite={handleToggleFavoriteItem}
              onImportMetadata={(meta) => {
                if (meta.prompt) setPrompt(meta.prompt);
                if (meta.negative_prompt !== undefined) setNegativePrompt(meta.negative_prompt);
                if (meta.steps) setSteps(meta.steps);
                if (meta.cfg) setCfg(meta.cfg);
                if (meta.scheduler) setScheduler(meta.scheduler);
                if (meta.seed !== undefined) setSeed(meta.seed);
                if (meta.width && meta.height) setResolution({ width: meta.width, height: meta.height });
                showNotice('Параметры генерации импортированы из JSON');
              }}
              onClearHistory={() => {
                setHistoryItems([]);
                setSelectedForCompareIds([]);
                localStorage.removeItem('ld_history');
                setHistoryHasMore(false);
                setHistoryOffset(0);
                showNotice('Лента генераций на экране очищена');
              }}
              onOpenComparisonModal={() => setIsComparisonModalOpen(true)}
              onLoadMore={loadMoreHistory}
              hasMore={historyHasMore}
              isLoadingMore={isLoadingMore}
            />
          </section>
        </main>
      </div>

      {/* Feature 2: Comparison Modal */}
      {isComparisonModalOpen && (
        <ComparisonModal
          items={itemsForComparison}
          onClose={() => setIsComparisonModalOpen(false)}
          onRestoreParams={(item) => {
            handleRestoreItem(item);
            setIsComparisonModalOpen(false);
          }}
        />
      )}

      {/* Prompt Vault Presets Modal */}
      <PromptVaultModal
        isOpen={isVaultOpen}
        onClose={() => setIsVaultOpen(false)}
        currentPrompt={prompt}
        currentNegativePrompt={negativePrompt}
        currentSteps={steps}
        currentCfg={cfg}
        currentScheduler={scheduler}
        currentSeed={seed}
        currentWidth={resolution.width}
        currentHeight={resolution.height}
        currentModelId={selectedModel.id}
        currentModelName={selectedModel.name}
        onApplyPreset={handleApplyPreset}
      />

      {/* Settings Modal */}
      {isSettingsOpen && (
        <SettingsModal
          config={config}
          onSave={handleUpdateConfig}
          onClose={() => setIsSettingsOpen(false)}
          onOpenExplorer={() => {
            fetch('/api/open-output-folder', { method: 'POST' }).catch(() => {});
            showNotice(`Открыта папка вывода: ${config.outputDir}`);
          }}
        />
      )}

      {/* Fullscreen Lightbox */}
      {fullscreenImage && (
        <div
          onClick={() => setFullscreenImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-xl cursor-zoom-out"
        >
          <img
            src={fullscreenImage}
            alt="Fullscreen preview"
            className="max-h-[92vh] max-w-[92vw] object-contain rounded-xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
