export type KdpSpec = {
  id: string;
  name: string;
  trimWidthInches: number;
  trimHeightInches: number;
  bleedInches: number;
  safeMarginInches: { top: number; bottom: number; left: number; right: number };
};

const specs: { [key: string]: KdpSpec } = {
  '6x9': {
    id: '6x9',
    name: '6 x 9 in (15.24 x 22.86 cm)',
    trimWidthInches: 6,
    trimHeightInches: 9,
    bleedInches: 0.125,
    safeMarginInches: { top: 0.25, bottom: 0.25, left: 0.5, right: 0.5 },
  },
  '5.5x8.5': {
    id: '5.5x8.5',
    name: '5.5 x 8.5 in (13.97 x 21.59 cm)',
    trimWidthInches: 5.5,
    trimHeightInches: 8.5,
    bleedInches: 0.125,
    safeMarginInches: { top: 0.25, bottom: 0.25, left: 0.5, right: 0.5 },
  },
  '8x10': {
    id: '8x10',
    name: '8 x 10 in (20.32 x 25.4 cm)',
    trimWidthInches: 8,
    trimHeightInches: 10,
    bleedInches: 0.125,
    safeMarginInches: { top: 0.25, bottom: 0.25, left: 0.5, right: 0.5 },
  },
};

export function getSpec(specId: string): KdpSpec | undefined {
  return specs[specId];
}

export default { getSpec, specs };
