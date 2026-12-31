/** Shared truhyre visual tokens for pages, icons and charts. */
export const truhyrePalette = {
  brand50: '#fff1f1',
  brand100: '#ffe0e0',
  brand500: '#d01d24',
  brand600: '#b90f17',
  brand700: '#970d15',
  brand800: '#751219',
  brand900: '#4a0b10',
  coral: '#e45757',
  sky: '#2f6fed',
  teal: '#148a84',
  amber: '#b66a08',
  violet: '#6853ad',
  cyan: '#087f9b',
  lime: '#5b7f17',
  ink: '#151922',
  muted: '#8d929b',
  panel: '#ffffff',
  grid: '#eef0f3',
} as const;

export const chartPalette = [
  truhyrePalette.brand600,
  truhyrePalette.coral,
  truhyrePalette.teal,
  truhyrePalette.sky,
  truhyrePalette.amber,
  truhyrePalette.violet,
  truhyrePalette.cyan,
  truhyrePalette.lime,
] as const;
