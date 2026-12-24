export function normalizeSlideIndex(index: number, total: number): number {
  if (total <= 0) return 0;
  return ((index % total) + total) % total;
}

export function getCircularOffset(
  itemIndex: number,
  activeIndex: number,
  total: number
): number {
  if (total <= 0) return 0;
  let offset = normalizeSlideIndex(itemIndex, total) - normalizeSlideIndex(activeIndex, total);
  const half = Math.floor(total / 2);
  if (offset > half) {
    offset -= total;
  } else if (offset < -half) {
    offset += total;
  }
  return offset;
}

export function shouldSkipIntro(search: string): boolean {
  const params = new URLSearchParams(search);
  return params.get('autostart') === '1' || params.get('skipIntro') === '1';
}

export function formatSlideNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
}
