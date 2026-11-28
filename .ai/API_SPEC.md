# Спецификация API Local Dream Remote Control (v3.0.0-alpha.7)

## Порт управления (CONTROL_PORT: 8808)

### 1. `GET /info`
- **Описание**: Получение идентификатора и версии хоста. Не требует аутентификации.
- **Ответ**:
```json
{
  "app": "localdream",
  "protocol": 1,
  "version": "3.0.0-alpha.7",
  "device": "24129PN74G"
}
```

### 2. `GET /status`
- **Описание**: Текущее состояние бэкенда на хосте.
- **Ответ**:
```json
{
  "serving_model_id": "cuteyukimix",
  "state": "running", // "idle" | "starting" | "running" | "error"
  "message": null,
  "error_model_id": null,
  "width": 512,
  "height": 512
}
```

### 3. `GET /models`
- **Описание**: Список установленных моделей и апскейлеров на хосте.
- **Ответ**:
```json
{
  "use_img2img": true,
  "models": [
    {
      "id": "cuteyukimix",
      "name": "CuteYukiMix",
      "description": "Cute Style Anime",
      "run_on_cpu": false,
      "is_sdxl": false,
      "is_anima": false,
      "dit_kind": "",
      "is_custom": false,
      "generation_size": 512,
      "defaults": {
        "prompt": "...",
        "negative_prompt": "...",
        "steps": 20,
        "cfg": 7,
        "scheduler": "dpm"
      },
      "resolutions": [
        [512, 512],
        [512, 768],
        [768, 512],
        [768, 768],
        [768, 1024],
        [1024, 768],
        [1024, 1024]
      ]
    }
  ],
  "upscalers": [
    {
      "id": "upscaler_anime",
      "path": "/data/user/0/io.github.xororz.localdream/files/models/upscaler_anime/upscaler.bin"
    }
  ]
}
```

### 4. `POST /select`
- **Описание**: Запуск нативного бэкенда для выбранной модели и разрешения.
- **Тело запроса**:
```json
{
  "model_id": "cuteyukimix",
  "width": 512,
  "height": 512
}
```
- **Специальные ID**: `"__upscaler__"` запускает апскейлер в автономном режиме.

### 5. `POST /stop`
- **Описание**: Остановка бэкенда на хосте.
- **Тело запроса**:
```json
{
  "model_id": "cuteyukimix"
}
```

---

## Порт генерации (GENERATION_PORT: 8081)

### 1. `GET /health`
- **Описание**: Проверка готовности нативного бэкенда.
- **Ответ**: `200 OK`

### 2. `POST /generate`
- **Описание**: Запуск генерации. Возвращает Server-Sent Events (`text/event-stream`).
- **Тело запроса (JSON)**:
```json
{
  "prompt": "masterpiece, best quality, 1girl, cute",
  "negative_prompt": "lowres, bad anatomy",
  "steps": 20,
  "cfg": 7.0,
  "scheduler": "dpm",
  "seed": 42,
  "width": 512,
  "height": 512,
  "show_diffusion_process": true,
  "show_diffusion_stride": 1,
  "preview_format": "jpeg",
  "output_format": "png",
  "denoise_strength": 0.6,
  "image": "<base64 encoded rgb, optional>",
  "mask": "<base64 encoded mask, optional>"
}
```
- **События SSE**:
  - `event: progress`
    `data: {"type":"progress", "step": 5, "total_steps": 20, "image": "<base64_jpeg>", "format": "jpeg"}`
  - `event: complete`
    `data: {"type":"complete", "image": "<base64_png>", "format": "png", "seed": 42, "width": 512, "height": 512, "generation_time_ms": 1350, "first_step_time_ms": 280}`
  - `event: error`
    `data: {"type":"error", "message": "error description"}`

---

## Локальное хранилище генераций и Память (Node.js Server: 3000)

### 1. `POST /api/save-generation`
- **Описание**: Сохранение изображения на диск в формате `.jpg` или `.png` и создание companion-файла метаданных `.json` со всеми параметрами (промпт, негативный промпт, модель, разрешение, сид, шаги, CFG, шедулер, длительность).
- **Тело запроса (JSON)**:
```json
{
  "image": "<base64_string_or_data_url>",
  "format": "jpeg",
  "prompt": "masterpiece, anime girl",
  "negative_prompt": "lowres",
  "model_id": "flux1-schnell-int8",
  "model_name": "FLUX.1 [schnell] (Int8)",
  "width": 1024,
  "height": 1024,
  "steps": 4,
  "cfg": 1,
  "scheduler": "flow_match",
  "seed": 12345,
  "duration_ms": 2340
}
```
- **Ответ**:
```json
{
  "ok": true,
  "id": 1730594832000,
  "filename": "20261103_010000_flux1-schnell-int8_s12345.jpg",
  "url": "/output/20261103_010000_flux1-schnell-int8_s12345.jpg",
  "jsonFilename": "20261103_010000_flux1-schnell-int8_s12345.json",
  "outputDir": "X:\\Новая папка\\output",
  "metadata": { ... }
}
```

### 2. `GET /api/history`
- **Описание**: Получение списка сохраненных генераций из папки вывода, отсортированных от новых к старым.
- **Параметры**: `?limit=100`
- **Ответ**:
```json
{
  "ok": true,
  "outputDir": "X:\\Новая папка\\output",
  "count": 12,
  "items": [
    {
      "id": 1730594832000,
      "image_file": "20261103_010000_flux1-schnell-int8_s12345.jpg",
      "url": "/output/20261103_010000_flux1-schnell-int8_s12345.jpg",
      "prompt": "...",
      "negative_prompt": "...",
      "model_id": "...",
      "model_name": "...",
      "width": 1024,
      "height": 1024,
      "steps": 4,
      "cfg": 1,
      "scheduler": "flow_match",
      "seed": 12345,
      "duration_ms": 2340,
      "timestamp": "2026-11-03T01:00:00.000Z"
    }
  ]
}
```

### 3. `GET /api/config/output-dir` & `POST /api/config/output-dir`
- **Описание**: Получение и смена активной директории для сохранения файлов.

### 4. `POST /api/open-output-folder`
- **Описание**: Открытие активной папки сохранения в проводнике операционной системы (Windows Explorer `explorer.exe`).
- **Ответ**: `{"ok": true, "openedDir": "X:\\Новая папка\\output"}`

### 5. `GET /output/:filename`
- **Описание**: Статическая отдача сгенерированных графических файлов из активной папки вывода.
