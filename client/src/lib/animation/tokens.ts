// Central motion tokens — use these everywhere, never hardcode durations/easings
export const ease = {
  out: 'power3.out',
  outHard: 'power4.out',
  outExpo: 'expo.out',
  scrub: 'none',
  spring: { type: 'spring', stiffness: 400, damping: 28 } as const,
  smooth: [0.22, 1, 0.36, 1] as const,
} as const;

export const dur = {
  micro: 0.15,   // hover, focus
  fast: 0.25,    // UI state transitions
  reveal: 0.75,  // scroll reveals
  hero: 1.1,     // headline entrances
} as const;

export const stagger = {
  lines: 0.1,
  words: 0.06,
  cards: 0.08,
} as const;
