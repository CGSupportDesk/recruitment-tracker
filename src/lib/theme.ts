/** Shared truhyre visual tokens for pages, icons and charts. */
export const truhyrePalette = {
  brand50: '#fff1f1',
  brand100: '#ffe0e0',
  brand500: '#d01d24',
  brand600: '#b90f17',
  brand700: '#970d15',
  brand800: '#751219',
  brand900: '#4a0b10',
  ink: '#151922',
  muted: '#8d929b',
  panel: '#ffffff',
  grid: '#eef0f3',
} as const;

export const chartPalette = [
  truhyrePalette.brand600,
  truhyrePalette.ink,
  truhyrePalette.brand500,
  truhyrePalette.brand700,
  truhyrePalette.muted,
  truhyrePalette.brand900,
] as const;
