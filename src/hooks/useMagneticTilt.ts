import { useEffect, useRef } from 'react';
import {
  DEFAULT_TILT_REST,
  computeTiltTarget,
  stepTiltState,
  type TiltOptions,
  type TiltState,
} from '../utils/magneticTilt';

interface RegistryEntry {
  card: HTMLElement;
  media: HTMLElement | null;
  glare: HTMLElement | null;
  options: TiltOptions;
  current: TiltState;
  target: TiltState;
  isHovered: boolean;
  onActiveChange?: (active: boolean) => void;
  activeNotified: boolean;
}

const entries = new Set<RegistryEntry>();
let rafId: number | null = null;
let listenersAttached = false;
let pointerX = -9999;
let pointerY = -9999;
let pointerActive = false;

function isMotionAllowed(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (window.matchMedia('(pointer: coarse)').matches) return false;
  return true;
}

function applyEntryStyles(entry: RegistryEntry) {
  const s = entry.current;
  const isAtRest =
    s.influence < 0.002 &&
    Math.abs(s.rotateX) < 0.01 &&
    Math.abs(s.rotateY) < 0.01 &&
    Math.abs(s.shiftX) < 0.01 &&
    Math.abs(s.shiftY) < 0.01;

  if (isAtRest) {
    entry.card.style.transform = '';
    entry.card.style.willChange = '';
    entry.card.style.boxShadow = '';
    if (entry.media) {
      entry.media.style.transform = '';
      entry.media.style.willChange = '';
    }
    if (entry.glare) {
      entry.glare.style.opacity = '0';
    }
    entry.card.dataset.tiltActive = 'false';
    return;
  }

  entry.card.style.willChange = 'transform';
  entry.card.style.transform = `perspective(1050px) translate3d(${s.shiftX.toFixed(
    2
  )}px, ${s.shiftY.toFixed(2)}px, 0) rotateX(${s.rotateX.toFixed(
    2
  )}deg) rotateY(${s.rotateY.toFixed(2)}deg) scale(${s.scale.toFixed(4)})`;

  const shadowAlpha = (0.58 + s.influence * 0.2).toFixed(2);
  const shadowBlur = (42 + s.influence * 28).toFixed(0);
  entry.card.style.boxShadow = `${s.shadowX.toFixed(1)}px ${s.shadowY.toFixed(
    1
  )}px ${shadowBlur}px -14px rgba(0, 0, 0, ${shadowAlpha}), 0 4px 14px rgba(255, 244, 230, ${(
    0.08 +
    s.influence * 0.14
  ).toFixed(2)})`;

  if (entry.media) {
    entry.media.style.willChange = 'transform';
    const mediaScale = (1 + s.influence * 0.075).toFixed(4);
    entry.media.style.transform = `translate3d(${s.parallaxX.toFixed(
      2
    )}px, ${s.parallaxY.toFixed(2)}px, 0) scale(${mediaScale})`;
  }

  if (entry.glare) {
    entry.glare.style.opacity = s.glareOpacity.toFixed(3);
    entry.glare.style.background = `radial-gradient(circle at ${s.glareX.toFixed(
      1
    )}% ${s.glareY.toFixed(
      1
    )}%, rgba(255, 249, 240, 0.72) 0%, rgba(255, 244, 230, 0.22) 30%, rgba(255, 244, 230, 0) 68%)`;
  }

  entry.card.dataset.tiltActive = s.influence > 0.35 ? 'true' : 'near';
}

function tick() {
  let needsAnotherFrame = false;

  for (const entry of entries) {
    const { next, settled } = stepTiltState(entry.current, entry.target, 0.14);
    entry.current = next;
    applyEntryStyles(entry);

    const shouldBeActive = entry.target.influence >= 0.99;
    if (shouldBeActive !== entry.activeNotified) {
      entry.activeNotified = shouldBeActive;
      entry.onActiveChange?.(shouldBeActive);
    }

    if (!settled) {
      needsAnotherFrame = true;
    }
  }

  if (needsAnotherFrame) {
    rafId = window.requestAnimationFrame(tick);
  } else {
    rafId = null;
  }
}

function scheduleTick() {
  if (rafId === null) {
    rafId = window.requestAnimationFrame(tick);
  }
}

function updateTargetsFromPointer() {
  if (!pointerActive) {
    for (const entry of entries) {
      entry.target = DEFAULT_TILT_REST;
      entry.isHovered = false;
    }
    scheduleTick();
    return;
  }

  const vh = window.innerHeight || 900;
  const vw = window.innerWidth || 1440;
  const padCheck = 160;

  for (const entry of entries) {
    const rect = entry.card.getBoundingClientRect();
    // Skip completely off-screen cards quickly
    if (
      rect.bottom < -padCheck ||
      rect.top > vh + padCheck ||
      rect.right < -padCheck ||
      rect.left > vw + padCheck
    ) {
      entry.target = DEFAULT_TILT_REST;
      entry.isHovered = false;
      continue;
    }

    const target = computeTiltTarget(pointerX, pointerY, rect, entry.options);
    entry.target = target;
    entry.isHovered = target.influence >= 0.99;
  }

  scheduleTick();
}

function handleGlobalPointerMove(e: PointerEvent) {
  if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
  pointerActive = true;
  pointerX = e.clientX;
  pointerY = e.clientY;
  updateTargetsFromPointer();
}

function handleGlobalPointerLeave() {
  pointerActive = false;
  updateTargetsFromPointer();
}

function handleGlobalScroll() {
  if (!pointerActive) return;
  updateTargetsFromPointer();
}

function attachGlobalListeners() {
  if (listenersAttached || typeof window === 'undefined') return;
  listenersAttached = true;
  window.addEventListener('pointermove', handleGlobalPointerMove, {
    passive: true,
  });
  window.addEventListener('scroll', handleGlobalScroll, { passive: true });
  document.documentElement.addEventListener(
    'pointerleave',
    handleGlobalPointerLeave,
    { passive: true }
  );
  window.addEventListener('blur', handleGlobalPointerLeave);
}

function detachGlobalListenersIfEmpty() {
  if (!listenersAttached || entries.size > 0 || typeof window === 'undefined') {
    return;
  }
  listenersAttached = false;
  window.removeEventListener('pointermove', handleGlobalPointerMove);
  window.removeEventListener('scroll', handleGlobalScroll);
  document.documentElement.removeEventListener(
    'pointerleave',
    handleGlobalPointerLeave
  );
  window.removeEventListener('blur', handleGlobalPointerLeave);
  if (rafId !== null) {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }
}

export function useMagneticTilt<
  TCard extends HTMLElement = HTMLElement,
  TMedia extends HTMLElement = HTMLElement,
  TGlare extends HTMLElement = HTMLElement,
>(options: TiltOptions = {}, enabled = true) {
  const cardRef = useRef<TCard>(null);
  const mediaRef = useRef<TMedia>(null);
  const glareRef = useRef<TGlare>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    const card = cardRef.current;
    if (!enabled || !card || !isMotionAllowed()) return;

    const entry: RegistryEntry = {
      card,
      media: mediaRef.current,
      glare: glareRef.current,
      options: optionsRef.current,
      current: { ...DEFAULT_TILT_REST },
      target: { ...DEFAULT_TILT_REST },
      isHovered: false,
      activeNotified: false,
    };

    entries.add(entry);
    attachGlobalListeners();

    return () => {
      entry.current = { ...DEFAULT_TILT_REST };
      applyEntryStyles(entry);
      entries.delete(entry);
      detachGlobalListenersIfEmpty();
    };
  }, [enabled]);

  return { cardRef, mediaRef, glareRef };
}
