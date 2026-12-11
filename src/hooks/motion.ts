export function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export const MOTION = {
  fast: 150,
  base: 200,
  slow: 280,
  modalOut: 160,
  skeletonDelay: 150,
  skeletonMinimum: 300,
} as const
