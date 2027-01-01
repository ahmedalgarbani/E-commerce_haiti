import type { Palette } from './theme';

/** Starting points an admin can apply with one tap, then adjust. */
export const PRESETS: { name: string; palette: Omit<Palette, 'wall'> }[] = [
  { name: 'قمرية صنعاء', palette: { primary: '#a3123f', secondary: '#1c4fa0', accent: '#f2b01e', support: '#12795b' } },
  { name: 'بحر عدن', palette: { primary: '#0b6a86', secondary: '#e2603c', accent: '#f4c95d', support: '#2f7d5b' } },
  { name: 'بن حراز', palette: { primary: '#7a3b1d', secondary: '#1f5d57', accent: '#e0a138', support: '#7c8f3f' } },
  { name: 'رمان صعدة', palette: { primary: '#b3203a', secondary: '#5d2a66', accent: '#f0a7a0', support: '#4f7f4c' } },
  { name: 'سدر دوعن', palette: { primary: '#2d6a3f', secondary: '#8a4b12', accent: '#f0b429', support: '#1d6f8c' } },
  { name: 'ليل سقطرى', palette: { primary: '#3b3b98', secondary: '#c2375b', accent: '#ffc14d', support: '#138a8a' } },
];
