export interface TiltRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface TiltOptions {
  maxRotateDeg?: number;
  maxShiftPx?: number;
  maxParallaxPx?: number;
  hoverScale?: number;
  proximityPaddingPx?: number;
}

export interface TiltState {
  rotateX: number;
  rotateY: number;
  shiftX: number;
  shiftY: number;
  parallaxX: number;
  parallaxY: number;
  glareX: number;
  glareY: number;
  glareOpacity: number;
  shadowX: number;
  shadowY: number;
  scale: number;
  influence: number;
}

export const DEFAULT_TILT_REST: TiltState = {
  rotateX: 0,
  rotateY: 0,
  shiftX: 0,
  shiftY: 0,
  parallaxX: 0,
  parallaxY: 0,
  glareX: 50,
  glareY: 50,
  glareOpacity: 0,
  shadowX: 0,
  shadowY: 22,
  scale: 1,
  influence: 0,
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes the target 3D tilt, magnetic pull, image parallax, glare coordinate,
 * and dynamic shadow offset for a card given a viewport pointer position.
 * Responds smoothly both while hovering inside the card and as the pointer
 * approaches within `proximityPaddingPx` of its outer edges.
 */
export function computeTiltTarget(
  pointerX: number,
  pointerY: number,
  rect: TiltRect,
  options: TiltOptions = {}
): TiltState {
  if (
    !Number.isFinite(pointerX) ||
    !Number.isFinite(pointerY) ||
    rect.width <= 0 ||
    rect.height <= 0
  ) {
    return DEFAULT_TILT_REST;
  }

  const maxRotateDeg = options.maxRotateDeg ?? 8.5;
  const maxShiftPx = options.maxShiftPx ?? 9;
  const maxParallaxPx = options.maxParallaxPx ?? 10;
  const hoverScale = options.hoverScale ?? 1.024;
  const proximityPaddingPx = options.proximityPaddingPx ?? 72;

  const dxOut =
    pointerX < rect.left
      ? rect.left - pointerX
      : pointerX > rect.left + rect.width
      ? pointerX - (rect.left + rect.width)
      : 0;
  const dyOut =
    pointerY < rect.top
      ? rect.top - pointerY
      : pointerY > rect.top + rect.height
      ? pointerY - (rect.top + rect.height)
      : 0;
  const outsideDist = Math.hypot(dxOut, dyOut);

  if (outsideDist > proximityPaddingPx) {
    return DEFAULT_TILT_REST;
  }

  const isInside = outsideDist === 0;
  // Smooth falloff as pointer approaches or leaves the card edge
  const linearProximity =
    proximityPaddingPx > 0
      ? 1 - outsideDist / proximityPaddingPx
      : isInside
      ? 1
      : 0;
  const influence = isInside
    ? 1
    : linearProximity * linearProximity * (3 - 2 * linearProximity);

  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const nx = clamp((pointerX - cx) / (rect.width / 2), -1.15, 1.15);
  const ny = clamp((pointerY - cy) / (rect.height / 2), -1.15, 1.15);

  const rotateX = -ny * maxRotateDeg * influence;
  const rotateY = nx * maxRotateDeg * influence;
  const shiftX = nx * maxShiftPx * influence;
  const shiftY = (ny * maxShiftPx - (isInside ? 6 : 2)) * influence;
  const parallaxX = -nx * maxParallaxPx * influence;
  const parallaxY = -ny * maxParallaxPx * influence;

  const glareX = clamp(((pointerX - rect.left) / rect.width) * 100, 0, 100);
  const glareY = clamp(((pointerY - rect.top) / rect.height) * 100, 0, 100);
  const glareOpacity = isInside ? 0.24 : influence * 0.08;

  const shadowX = -nx * 16 * influence;
  const shadowY = 22 + 12 * influence - ny * 8 * influence;
  const scale = 1 + (hoverScale - 1) * influence;

  return {
    rotateX,
    rotateY,
    shiftX,
    shiftY,
    parallaxX,
    parallaxY,
    glareX,
    glareY,
    glareOpacity,
    shadowX,
    shadowY,
    scale,
    influence,
  };
}

/**
 * Advances the current animated tilt state one damped step toward `target`
 * and reports whether every channel has settled within `epsilon`.
 */
export function stepTiltState(
  current: TiltState,
  target: TiltState,
  lerpFactor = 0.14,
  epsilon = 0.02
): { next: TiltState; settled: boolean } {
  const f = clamp(lerpFactor, 0.02, 1);
  const lerp = (a: number, b: number) => a + (b - a) * f;

  const next: TiltState = {
    rotateX: lerp(current.rotateX, target.rotateX),
    rotateY: lerp(current.rotateY, target.rotateY),
    shiftX: lerp(current.shiftX, target.shiftX),
    shiftY: lerp(current.shiftY, target.shiftY),
    parallaxX: lerp(current.parallaxX, target.parallaxX),
    parallaxY: lerp(current.parallaxY, target.parallaxY),
    glareX: lerp(current.glareX, target.glareX),
    glareY: lerp(current.glareY, target.glareY),
    glareOpacity: lerp(current.glareOpacity, target.glareOpacity),
    shadowX: lerp(current.shadowX, target.shadowX),
    shadowY: lerp(current.shadowY, target.shadowY),
    scale: lerp(current.scale, target.scale),
    influence: lerp(current.influence, target.influence),
  };

  const settled =
    Math.abs(next.rotateX - target.rotateX) < epsilon &&
    Math.abs(next.rotateY - target.rotateY) < epsilon &&
    Math.abs(next.shiftX - target.shiftX) < epsilon &&
    Math.abs(next.shiftY - target.shiftY) < epsilon &&
    Math.abs(next.parallaxX - target.parallaxX) < epsilon &&
    Math.abs(next.parallaxY - target.parallaxY) < epsilon &&
    Math.abs(next.glareOpacity - target.glareOpacity) < 0.004 &&
    Math.abs(next.scale - target.scale) < 0.001 &&
    Math.abs(next.influence - target.influence) < 0.004;

  return {
    next: settled ? target : next,
    settled,
  };
}
