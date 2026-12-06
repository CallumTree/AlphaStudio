import { TextOptions } from './textCanvas';

export type PreviewBackdrop = 'check-dark' | 'check-light' | 'jet-black' | 'washed-charcoal' | 'concrete-grey';

export interface Preset {
  id: string;
  name: string;
  category: PresetCategory;
  backdrop?: PreviewBackdrop;
  /** Only the look — never the user's text or export size */
  options: Partial<Omit<TextOptions, 'text' | 'scale'>>;
}

export type PresetCategory = 'streetwear' | 'luxury' | 'vintage' | 'script' | 'sport' | 'mine';

export const PRESET_CATEGORIES: { id: PresetCategory; label: string }[] = [
  { id: 'streetwear', label: 'Streetwear' },
  { id: 'luxury', label: 'Luxury' },
  { id: 'vintage', label: 'Vintage' },
  { id: 'script', label: 'Script' },
  { id: 'sport', label: 'Sport' },
  { id: 'mine', label: 'My styles' },
];

const BONE = '#F2F2F7';
const INK = '#0A0A0A';

export const PRESETS: Preset[] = [
  // ---------- Streetwear ----------
  {
    id: 'tonal-silicone',
    name: 'Tonal Silicone',
    category: 'streetwear',
    backdrop: 'jet-black',
    options: { fontFamily: 'Archivo Black', fontWeight: '400', fontSize: 64, letterSpacing: 14, fillColor: INK, siliconeEmboss: true },
  },
  {
    id: 'spine-stack',
    name: 'Spine Stack',
    category: 'streetwear',
    backdrop: 'washed-charcoal',
    options: {
      fontFamily: 'Oswald',
      fontWeight: '700',
      fontSize: 48,
      orientation: 'vertical-spine',
      letterSpacing: 8,
      lineHeight: 1.05,
      fillColor: BONE,
      siliconeEmboss: true,
      frameStyle: 'bracket',
      frameStrokeWidth: 3,
      framePadding: 24,
      distressAmount: 18,
    },
  },
  {
    id: 'spec-stamp',
    name: 'Spec Stamp',
    category: 'streetwear',
    backdrop: 'check-dark',
    options: {
      fontFamily: 'JetBrains Mono',
      fontWeight: '800',
      fontSize: 58,
      letterSpacing: 8,
      fillColor: BONE,
      frameStyle: 'spec-stamp',
      frameStrokeWidth: 3,
      framePadding: 30,
      distressAmount: 14,
    },
  },
  {
    id: 'concrete-bracket',
    name: 'Concrete Bracket',
    category: 'streetwear',
    backdrop: 'concrete-grey',
    options: {
      fontFamily: 'Bebas Neue',
      fontWeight: '400',
      fontSize: 92,
      letterSpacing: 22,
      fillColor: '#1C1C1E',
      frameStyle: 'bracket',
      frameStrokeWidth: 4,
      framePadding: 28,
      distressAmount: 42,
    },
  },
  {
    id: 'blackletter',
    name: 'Blackletter',
    category: 'streetwear',
    backdrop: 'jet-black',
    options: { fontFamily: 'Pirata One', fontWeight: '400', fontSize: 96, letterSpacing: 2, textTransform: 'none', fillColor: BONE, distressAmount: 10 },
  },
  {
    id: 'industrial-outline',
    name: 'Outline',
    category: 'streetwear',
    backdrop: 'check-dark',
    options: {
      fontFamily: 'Anton',
      fontWeight: '400',
      fontSize: 82,
      letterSpacing: 10,
      fillType: 'outline-only',
      hasStroke: true,
      strokeColor: BONE,
      strokeWidth: 3,
      frameStyle: 'crosshairs',
      frameStrokeWidth: 2,
      framePadding: 28,
    },
  },

  // ---------- Luxury / Minimal ----------
  {
    id: 'monumental',
    name: 'Monumental',
    category: 'luxury',
    backdrop: 'jet-black',
    options: { fontFamily: 'Cinzel', fontWeight: '700', fontSize: 64, letterSpacing: 18, fillColor: BONE, siliconeEmboss: true },
  },
  {
    id: 'editorial',
    name: 'Editorial Italic',
    category: 'luxury',
    backdrop: 'washed-charcoal',
    options: {
      fontFamily: 'Bodoni Moda',
      fontWeight: '700',
      fontStyle: 'italic',
      fontSize: 76,
      letterSpacing: 0,
      textTransform: 'lowercase',
      fillColor: BONE,
    },
  },
  {
    id: 'wide-minimal',
    name: 'Wide Minimal',
    category: 'luxury',
    backdrop: 'check-dark',
    options: { fontFamily: 'Montserrat', fontWeight: '400', fontSize: 36, letterSpacing: 30, fillColor: BONE },
  },
  {
    id: 'fine-line',
    name: 'Fine Line Box',
    category: 'luxury',
    backdrop: 'jet-black',
    options: {
      fontFamily: 'Cormorant Garamond',
      fontWeight: '600',
      fontSize: 56,
      letterSpacing: 12,
      fillColor: BONE,
      frameStyle: 'solid-box',
      frameStrokeWidth: 1,
      framePadding: 30,
    },
  },

  // ---------- Vintage / Retro ----------
  {
    id: 'faded-tee',
    name: 'Faded Tee',
    category: 'vintage',
    backdrop: 'washed-charcoal',
    options: { fontFamily: 'Alfa Slab One', fontWeight: '400', fontSize: 80, letterSpacing: 2, fillColor: '#F3E9D2', distressAmount: 55 },
  },
  {
    id: 'seventies',
    name: '70s Offset',
    category: 'vintage',
    backdrop: 'check-dark',
    options: {
      fontFamily: 'Shrikhand',
      fontWeight: '400',
      fontSize: 84,
      letterSpacing: 0,
      textTransform: 'none',
      fillColor: '#F4A63A',
      hasShadow: true,
      shadowColor: '#C2410C',
      shadowBlur: 0,
      shadowOffsetX: 6,
      shadowOffsetY: 6,
    },
  },
  {
    id: 'sunset',
    name: 'Sunset Gradient',
    category: 'vintage',
    backdrop: 'jet-black',
    options: {
      fontFamily: 'Anton',
      fontWeight: '400',
      fontSize: 90,
      letterSpacing: 4,
      fillType: 'gradient-linear',
      gradientStart: '#FDBA74',
      gradientEnd: '#DB2777',
      gradientAngle: 90,
    },
  },
  {
    id: 'retro-arc',
    name: 'Retro Arc',
    category: 'vintage',
    backdrop: 'washed-charcoal',
    options: {
      fontFamily: 'Alfa Slab One',
      fontWeight: '400',
      fontSize: 72,
      letterSpacing: 4,
      fillColor: '#F3E9D2',
      hasStroke: true,
      strokeColor: '#7C2D12',
      strokeWidth: 4,
      curved: true,
      curveAngle: 70,
      distressAmount: 20,
    },
  },

  // ---------- Script / Signature ----------
  {
    id: 'brush-script',
    name: 'Brush Script',
    category: 'script',
    backdrop: 'jet-black',
    options: { fontFamily: 'Pacifico', fontWeight: '400', fontSize: 84, letterSpacing: 0, textTransform: 'none', fillColor: BONE },
  },
  {
    id: 'handwritten',
    name: 'Handwritten',
    category: 'script',
    backdrop: 'check-dark',
    options: { fontFamily: 'Caveat', fontWeight: '700', fontSize: 100, letterSpacing: 0, textTransform: 'none', fillColor: BONE },
  },
  {
    id: 'marker-tag',
    name: 'Marker Tag',
    category: 'script',
    backdrop: 'concrete-grey',
    options: { fontFamily: 'Permanent Marker', fontWeight: '400', fontSize: 80, letterSpacing: 0, textTransform: 'none', fillColor: INK, distressAmount: 12 },
  },
  {
    id: 'script-drop',
    name: 'Script + Drop',
    category: 'script',
    backdrop: 'jet-black',
    options: {
      fontFamily: 'Pacifico',
      fontWeight: '400',
      fontSize: 88,
      letterSpacing: 0,
      textTransform: 'none',
      fillColor: BONE,
      hasShadow: true,
      shadowColor: '#E11D48',
      shadowBlur: 0,
      shadowOffsetX: 5,
      shadowOffsetY: 5,
    },
  },

  // ---------- Sport / Varsity ----------
  {
    id: 'varsity-arc',
    name: 'Varsity Arc',
    category: 'sport',
    backdrop: 'jet-black',
    options: {
      fontFamily: 'Graduate',
      fontWeight: '400',
      fontSize: 72,
      letterSpacing: 4,
      fillColor: BONE,
      hasStroke: true,
      strokeColor: '#B91C1C',
      strokeWidth: 6,
      curved: true,
      curveAngle: 80,
    },
  },
  {
    id: 'jersey',
    name: 'Jersey',
    category: 'sport',
    backdrop: 'check-dark',
    options: {
      fontFamily: 'Graduate',
      fontWeight: '400',
      fontSize: 120,
      letterSpacing: 2,
      fillColor: BONE,
      hasStroke: true,
      strokeColor: '#1D4ED8',
      strokeWidth: 6,
      hasOuterStroke: true,
      outerStrokeColor: BONE,
      outerStrokeWidth: 4,
      has3D: true,
      depth3D: 8,
      color3D: '#0B1E4B',
    },
  },
  {
    id: 'athletic-dept',
    name: 'Athletic Dept',
    category: 'sport',
    backdrop: 'concrete-grey',
    options: {
      fontFamily: 'Barlow Condensed',
      fontWeight: '800',
      fontSize: 70,
      letterSpacing: 10,
      lineHeight: 1.0,
      fillColor: INK,
      frameStyle: 'solid-box',
      frameStrokeWidth: 3,
      framePadding: 20,
    },
  },
  {
    id: 'team-script',
    name: 'Team Script',
    category: 'sport',
    backdrop: 'check-dark',
    options: {
      fontFamily: 'Pacifico',
      fontWeight: '400',
      fontSize: 88,
      letterSpacing: 0,
      textTransform: 'none',
      fillColor: BONE,
      hasStroke: true,
      strokeColor: INK,
      strokeWidth: 5,
      has3D: true,
      depth3D: 6,
      color3D: '#B91C1C',
    },
  },
];

// ---------- Fonts ----------

/** Font list for the picker, with the weights actually loaded in index.html. */
export const FONT_GROUPS: { label: string; fonts: { name: string; weights: string[] }[] }[] = [
  {
    label: 'Bold sans',
    fonts: [
      { name: 'Archivo Black', weights: ['400'] },
      { name: 'Anton', weights: ['400'] },
      { name: 'Bebas Neue', weights: ['400'] },
      { name: 'Oswald', weights: ['400', '600', '700'] },
      { name: 'Barlow Condensed', weights: ['400', '600', '700', '800'] },
      { name: 'Montserrat', weights: ['400', '700', '800', '900'] },
      { name: 'Space Grotesk', weights: ['400', '600', '700'] },
      { name: 'Outfit', weights: ['400', '600', '800'] },
    ],
  },
  {
    label: 'Serif',
    fonts: [
      { name: 'Cinzel', weights: ['400', '700', '900'] },
      { name: 'Bodoni Moda', weights: ['400', '700'] },
      { name: 'Playfair Display', weights: ['400', '700', '800'] },
      { name: 'Cormorant Garamond', weights: ['400', '600', '700'] },
      { name: 'Libre Baskerville', weights: ['400', '700'] },
      { name: 'Alfa Slab One', weights: ['400'] },
    ],
  },
  {
    label: 'Script & hand',
    fonts: [
      { name: 'Pacifico', weights: ['400'] },
      { name: 'Caveat', weights: ['500', '700'] },
      { name: 'Permanent Marker', weights: ['400'] },
      { name: 'Shrikhand', weights: ['400'] },
    ],
  },
  {
    label: 'Display',
    fonts: [
      { name: 'Graduate', weights: ['400'] },
      { name: 'Pirata One', weights: ['400'] },
    ],
  },
  {
    label: 'Mono',
    fonts: [
      { name: 'JetBrains Mono', weights: ['400', '700', '800'] },
      { name: 'Space Mono', weights: ['400', '700'] },
      { name: 'IBM Plex Mono', weights: ['400', '600', '700'] },
    ],
  },
];

export const WEIGHT_LABELS: Record<string, string> = {
  '400': 'Regular',
  '500': 'Medium',
  '600': 'Semibold',
  '700': 'Bold',
  '800': 'Extra bold',
  '900': 'Black',
};

export function weightsFor(font: string): string[] {
  for (const g of FONT_GROUPS) {
    const f = g.fonts.find((x) => x.name === font);
    if (f) return f.weights;
  }
  return ['400', '700'];
}

/** Snap a weight to the nearest one the font actually has (avoids fake bold). */
export function nearestWeight(font: string, weight: string | number): string {
  const ws = weightsFor(font);
  const w = Number(weight);
  return ws.reduce((best, cur) => (Math.abs(Number(cur) - w) < Math.abs(Number(best) - w) ? cur : best), ws[0]);
}

// ---------- My styles (saved on this device) ----------

const STORAGE_KEY = 'alphastudio.myStyles.v1';

export function loadMyStyles(): Preset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as Preset[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveMyStyles(list: Preset[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* storage full or blocked — ignore */
  }
}
