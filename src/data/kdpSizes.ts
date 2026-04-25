import type { KDPSize } from '../types/book';

export const KDP_SIZES: KDPSize[] = [
  { id: '5x8',       label: '5" × 8"',                   widthIn: 5,    heightIn: 8 },
  { id: '5.06x7.81', label: '5.06" × 7.81" (Digest)',    widthIn: 5.06, heightIn: 7.81 },
  { id: '5.25x8',    label: '5.25" × 8"',                widthIn: 5.25, heightIn: 8 },
  { id: '5.5x8.5',   label: '5.5" × 8.5"',               widthIn: 5.5,  heightIn: 8.5 },
  { id: '6x9',       label: '6" × 9"  ★ più popolare',   widthIn: 6,    heightIn: 9,  popular: true },
  { id: '6.14x9.21', label: '6.14" × 9.21"',             widthIn: 6.14, heightIn: 9.21 },
  { id: '6.69x9.61', label: '6.69" × 9.61"',             widthIn: 6.69, heightIn: 9.61 },
  { id: '7x10',      label: '7" × 10"',                  widthIn: 7,    heightIn: 10 },
  { id: '7.44x9.69', label: '7.44" × 9.69"',             widthIn: 7.44, heightIn: 9.69 },
  { id: '7.5x9.25',  label: '7.5" × 9.25"',              widthIn: 7.5,  heightIn: 9.25 },
  { id: '8x10',      label: '8" × 10"',                  widthIn: 8,    heightIn: 10 },
  { id: '8.25x6',    label: '8.25" × 6" (orizzontale)',  widthIn: 8.25, heightIn: 6,   landscape: true },
  { id: '8.25x8.25', label: '8.25" × 8.25" (quadrato)', widthIn: 8.25, heightIn: 8.25 },
  { id: '8.5x8.5',   label: '8.5" × 8.5" (quadrato)',   widthIn: 8.5,  heightIn: 8.5 },
  { id: '8.5x11',    label: '8.5" × 11" (US Letter)',    widthIn: 8.5,  heightIn: 11 },
  { id: '8.27x11.69',label: '8.27" × 11.69" (A4)',       widthIn: 8.27, heightIn: 11.69 },
];

export const PX_PER_INCH = 96;

export function getKDPSize(id: string): KDPSize {
  return KDP_SIZES.find(s => s.id === id) ?? KDP_SIZES.find(s => s.popular)!;
}

/**
 * KDP required inside (gutter) margin by page count.
 * Source: https://kdp.amazon.com/en_US/help/topic/GVBQ3CMEQW3W2VL6
 */
export function getInsideMarginIn(pageCount: number): number {
  if (pageCount <= 150) return 0.375;
  if (pageCount <= 300) return 0.500;
  if (pageCount <= 500) return 0.625;
  if (pageCount <= 700) return 0.750;
  return 0.875;
}

export const OUTSIDE_MARGIN_IN = 0.5;
export const TOP_MARGIN_IN     = 0.5;
export const BOTTOM_MARGIN_IN  = 0.5;

export const WORDS_PER_PAGE: Record<string, number> = {
  '5x8':        280,
  '5.06x7.81':  270,
  '5.25x8':     285,
  '5.5x8.5':    320,
  '6x9':        350,
  '6.14x9.21':  360,
  '6.69x9.61':  400,
  '7x10':       430,
  '7.44x9.69':  450,
  '7.5x9.25':   440,
  '8x10':       500,
  '8.25x6':     380,
  '8.25x8.25':  420,
  '8.5x8.5':    430,
  '8.5x11':     600,
  '8.27x11.69': 590,
};
