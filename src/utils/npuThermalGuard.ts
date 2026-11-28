export interface ThermalCooldownResult {
  cooldownMs: number;
  status: 'warmup' | 'optimal' | 'throttling';
  coldStartMs: number | null;
  warmBaselineMs: number | null;
  latestMs: number | null;
  slowdownPct: number;
}

export type ThermalBaselineResult = ThermalCooldownResult;

/**
 * Calculates adaptive NPU cooldown between batch frames while accounting for Cold-Start latency.
 *
 * Key NPU behavior:
 * - Frame 1 (`durationsMs[0]`, e.g. 20,000 ms) includes QNN graph warmup / weight loading into HTP memory
 *   and is ALWAYS slower than subsequent warmed-up frames.
 * - Frame 2+ (`durationsMs.slice(1)`, e.g. 10,000 ms) represent true warmed-up inference speed.
 * - Therefore, Frame 1 is never used as the thermal baseline. The baseline (`warmBaselineMs`) is the
 *   fastest warmed-up frame from Frame 2 onwards.
 * - If a subsequent frame (Frame 3+) slows down by >= 25% relative to `warmBaselineMs`, thermal
 *   throttling is detected and cooldown is scaled up proportionally (up to 4x).
 */
export function calculateAdaptiveCooldown(
  durationsMs: number[],
  baseCooldownMs: number,
  adaptiveEnabled = true
): ThermalCooldownResult {
  const safeBase = Math.max(100, baseCooldownMs);

  if (!durationsMs || durationsMs.length === 0) {
    return {
      cooldownMs: safeBase,
      status: 'warmup',
      coldStartMs: null,
      warmBaselineMs: null,
      latestMs: null,
      slowdownPct: 0,
    };
  }

  const coldStartMs = durationsMs[0];
  const latestMs = durationsMs[durationsMs.length - 1];

  // After Frame 1 only: NPU just completed cold-start warmup
  if (durationsMs.length === 1) {
    return {
      cooldownMs: safeBase,
      status: 'warmup',
      coldStartMs,
      warmBaselineMs: null,
      latestMs,
      slowdownPct: 0,
    };
  }

  // Frame 2+ exist: compute warm baseline strictly from warmed-up frames (index >= 1)
  const warmFrames = durationsMs.slice(1).filter((d) => d > 0);
  const warmBaselineMs = warmFrames.length > 0 ? Math.min(...warmFrames) : coldStartMs;

  const slowdownRatio =
    warmBaselineMs > 0 ? Math.max(0, (latestMs - warmBaselineMs) / warmBaselineMs) : 0;
  const slowdownPct = Math.round(slowdownRatio * 100);

  if (adaptiveEnabled && durationsMs.length >= 3 && slowdownRatio >= 0.25) {
    const multiplier = Math.min(4.0, 1 + slowdownRatio * 2.5);
    return {
      cooldownMs: Math.round(safeBase * multiplier),
      status: 'throttling',
      coldStartMs,
      warmBaselineMs,
      latestMs,
      slowdownPct,
    };
  }

  return {
    cooldownMs: safeBase,
    status: 'optimal',
    coldStartMs,
    warmBaselineMs,
    latestMs,
    slowdownPct,
  };
}
