# ComfyUI Video Generation Pipeline

## Статус: ПОЛНОСТЬЮ ГОТОВ К РАБОТЕ (VERIFIED) ✅

Все модели загружены на 100%, проверены по контрольным суммам и размерам, зарегистрированы в ComfyUI. Сервер ComfyUI протестирован с поддержкой CUDA на RTX 3060 12GB.

## Конфигурация
- **ComfyUI**: `X:\ComfyUI_windows_portable`
- **Модели на C:**: `C:\AI_Models\` (подключены через `extra_model_paths.yaml`)
- **GPU**: NVIDIA GeForce RTX 3060 12GB (VRAM: 12GB, Normal VRAM mode, native PyTorch Caching Allocator)
- **RAM**: 32 GB
- **Web UI URL**: `http://127.0.0.1:8188`
- **Запуск**: `run_nvidia_gpu.bat` с флагами `--disable-dynamic-vram --disable-cuda-malloc`

## Установленные и проверенные модели

### На C:\AI_Models\ (100% Готово)
| Модель | Путь | Точный размер | Назначение |
|---|---|---|---|
| **Wan 2.1 I2V 14B FP8** | `diffusion_models/wan2.1_i2v_480p_14B_fp8_e4m3fn.safetensors` | 16 397 245 448 байт (15.6 ГБ) | Основная модель видеогенерации I2V |
| **UMT5 Text Encoder FP8** | `text_encoders/umt5_xxl_fp8_e4m3fn_scaled.safetensors` | 6 735 906 897 байт (6.4 ГБ) | Текстовый энкодер для Wan 2.1 |
| **CLIP Vision H** | `clip_vision/clip_vision_h.safetensors` | 1 264 219 396 байт (1.2 ГБ) | CLIP Vision для подачи референса картинки в Wan 2.1 |
| **Wan 2.1 VAE** | `vae/wan_2.1_vae.safetensors` | 253 815 318 байт (242 МБ) | VAE декодер кадров Wan 2.1 |
| **Lightx2v LoRA 14B** | `loras/lightx2v_I2V_14B_480p_cfg_step_distill_rank64_bf16.safetensors` | 739 472 104 байт (705 МБ) | Дистилляция шагов для ускорения Wan 2.1 в 4–5 раз |

### На X: (встроенные и проверенные)
| Модель | Путь | Назначение |
|---|---|---|
| **4x-UltraSharp** | `models/upscale_models/4x-UltraSharp.pth` | Фотографический апскейлер |
| **Pony V6 XL** | `models/checkpoints/ponyDiffusionV6XL_v6StartWithThisOne.safetensors` | SDXL checkpoint для стилизации/артов |
| **RIFE 4.9** | `custom_nodes/ComfyUI-Frame-Interpolation/ckpts/rife/rife49.pth` | Сглаживание кадров до 32/60 fps |
*(Удалены неиспользуемые SD 1.5, AnimateDiff и альтернативные SDXL checkpoints, высвобождено более 20 ГБ дискового пространства)*

## Кастомные ноды и применённые фиксы архитектуры памяти (Все проверены и активны в ComfyUI)
- **Windows Virtual Memory Commit Limit Fix (WinError 1455)**:
  - **Диагностика**: При вызове `safetensors.safe_open` на 16.4 ГБ модели Windows пыталась аллоцировать память через `CreateFileMapping`. Из-за жесткого ограничения файла подкачки `pagefile.sys` до 8192 МБ суммарный лимит коммита (RAM 32GB + Pagefile 8GB = 40GB) при уже загруженных энкодерах и ОС исчерпывался, вызывая `OSError: Файл подкачки слишком мал для завершения операции. (os error 1455)`.
  - **Решение**: Добавлен скрипт `fix_pagefile.bat`, расширяющий файл подкачки на диске C: до 32–48 ГБ (увеличивая Commit Limit системы до 64–80 ГБ). В `nodes_model_loading.py` перед вызовом `load_torch_file` добавлен принудительный `gc.collect()`.
- `ComfyUI-WanVideoWrapper` (Kijai):
  - **LoRA scaled FP8 fix**: Автоматическое отключение `merge_loras` при обнаружении `is_scaled_fp8` в `nodes_model_loading.py` (предотвращает access violation при склейке 731 слоя весов).
  - **RAM OOM Prevention fix**: В `nodes_sampler.py` после вызова `load_weights` автоматически освобождается сырой `state_dict` модели (`patcher.model['sd'] = None`, освобождая **16.3 ГБ оперативной памяти RAM**), что предотвращает краш `torch_cpu.dll (0xc0000005)` из-за исчерпания Commit Limit системы при свопе блоков.
  - **Safe Tensor Offloading fix in Core (`model_patcher.py:1182`)**:
    - Вызов рекурсивного `torch.nn.Module.to(device)` в `unpatch_model` заменен на прямой безопасный перенос тензоров параметров (`p.data = p.data.to(target_dev)`). Это полностью обходит баг PyTorch в `torch/nn/modules/module.py:1374 (convert)`, где перемещение квантованных/scaled FP8 структур на Windows приводило к аппаратному Access Violation (0xC0000005).
    - Проверено и подтверждено отдельным тестом: полный цикл `CLIP -> CLIP Vision -> WanVAE -> unload_all_models` завершается со статусом SUCCESS без единого сбоя.
  - **CUDA Stream Synchronization fix**: Добавлен `torch.cuda.synchronize()` перед всеми операциями выгрузки памяти host-to-device.
  - **Disable cudaMallocAsync & Dynamic VRAM**: В `run_nvidia_gpu.bat` добавлены флаги `--disable-dynamic-vram --disable-cuda-malloc`. Это блокирует нестабильный аллокатор `cudaMallocAsync` и исключает переполнение Windows Shared GPU Memory.
  - **T5 Text Encoder precision fix**: В `LoadWanVideoT5TextEncoder` значение `precision` установлено в `bf16`.
  - **Оптимизация параметров для RTX 3060 12GB**:
    - `WanVideoBlockSwap`: `blocks_to_swap = 34` (из 40 блоков модели 34 динамически выгружаются, в VRAM остается только 6 блоков = ~2.1 ГБ весов), `offload_img_emb = True`, `offload_txt_emb = True`.
    - `WanVideoImageToVideoEncode`: `num_frames = 49` (или 33) вместо 81. RIFE интерполирует эти кадры в 97 ультра-плавных кадров при 30/60 fps.
- `ComfyUI-Frame-Interpolation` (RIFE VFI для сглаживания до 60 fps, скачана и проверена модель `rife49.pth`)
- `ComfyUI-VideoHelperSuite` (VHS Video Combine / Load Image / Export MP4)
- `ComfyUI-KJNodes` (Color Match, Image Resize, VRAM optimizers)
- `ComfyUI-Impact-Pack`
- `ComfyUI-Advanced-ControlNet`
- `ComfyUI-AnimateDiff-Evolved`
- `ComfyUI-Manager`

## Готовые Workflows (в `X:\ComfyUI_windows_portable\workflows\`)
| Файл | Описание |
|------|----------|
| `wan21_14B_I2V_with_RIFE.json` | **Основной супер-пайплайн:** Картинка → Wan 2.1 14B I2V + Lightx2v LoRA + RIFE (интерполяция кадров в 60 fps) → Экспорт готового плавного MP4 |
| `wan21_14B_I2V_base.json` | Базовый I2V workflow Wan 2.1 (нативная частота кадров) |
| `step1_realvisxl_image_gen.json` | Генерация реалистичного арта-персонажа (RealVisXL V5.0 + 4x-UltraSharp) |

## Как запустить пайплайн генерации видео:
1. Запуск ComfyUI:
   - Запустить `X:\ComfyUI_windows_portable\run_nvidia_gpu.bat`
   - Или открыть браузер по адресу: `http://127.0.0.1:8188`
2. В интерфейсе ComfyUI нажать кнопку **Load** (Загрузить) и выбрать workflow из папки `workflows`:
   - `wan21_14B_I2V_with_RIFE.json`
3. Нажать **Queue Prompt** (Запустить).
4. На выходе в папке `X:\ComfyUI_windows_portable\ComfyUI\output` сформируется готовое плавное 60fps MP4 видео.
