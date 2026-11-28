export interface ModelInfo {
  id: string;
  name: string;
  description?: string;
  run_on_cpu?: boolean;
  is_sdxl?: boolean;
  is_anima?: boolean;
  dit_kind?: string;
  is_custom?: boolean;
  generation_size?: number;
  defaults?: {
    prompt?: string;
    negative_prompt?: string;
    steps?: number;
    cfg?: number;
    scheduler?: string;
  };
  resolutions?: [number, number][];
}

export interface DeviceInfo {
  app: string;
  protocol: number;
  version: string;
  device: string;
}

export interface DeviceStatus {
  serving_model_id: string | null;
  state: 'idle' | 'starting' | 'running' | 'error' | 'offline';
  message?: string | null;
  error_model_id?: string | null;
  width?: number;
  height?: number;
}

export interface GenerationParams {
  prompt: string;
  negative_prompt?: string;
  steps: number;
  cfg: number;
  scheduler: string;
  seed: number;
  width: number;
  height: number;
  show_diffusion_process?: boolean;
  show_diffusion_stride?: number;
  preview_format?: 'jpeg' | 'png';
  output_format?: 'jpeg' | 'png';
  denoise_strength?: number;
  image?: string;
  mask?: string;
  karras?: boolean;
}

export interface GenerationItem {
  id: number;
  image_file?: string;
  url: string;
  src?: string;
  prompt: string;
  negative_prompt: string;
  model_id: string;
  model_name: string;
  width: number;
  height: number;
  steps: number;
  cfg: number;
  scheduler: string;
  seed: number;
  duration_ms: number;
  timestamp: string;
  format?: string;
  favorite?: boolean;
}

export interface QueuedJob {
  id: string;
  label: string;
  prompt: string;
  negativePrompt: string;
  model: ModelInfo;
  width: number;
  height: number;
  steps: number;
  cfg: number;
  scheduler: string;
  seed: number;
  batchCount: number;
  karras: boolean;
  outputFormat?: 'jpeg' | 'png';
  mode?: 'txt2img' | 'img2img' | 'inpaint' | 'upscale';
}

export interface DanbooruTag {
  id: number;
  name: string;
  post_count: number;
  category: number; // 0: general, 1: artist, 3: copyright, 4: character, 5: meta
  ru_hint?: string;
}

export interface ComparisonGroup {
  groupId: string;
  items: GenerationItem[];
  commonParams: {
    model_id: string;
    model_name: string;
    prompt: string;
    negative_prompt: string;
    width: number;
    height: number;
    steps: number;
    cfg: number;
    scheduler: string;
  };
  differingParamsAgainstOthers: Record<string, string | number>;
}
