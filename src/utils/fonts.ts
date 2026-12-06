/**
 * Font library. Every font here is a free Google Font (SIL Open Font License
 * or Apache), so it's fine for commercial print and merch.
 *
 * Fonts are loaded on demand, one family at a time, so the app stays fast
 * however big this list gets.
 */

export type FontCategory =
  | 'sans'
  | 'bubble'
  | 'condensed'
  | 'serif'
  | 'slab'
  | 'script'
  | 'hand'
  | 'street'
  | 'retro'
  | 'sport'
  | 'gothic'
  | 'stencil'
  | 'tech'
  | 'western';

export const FONT_CATEGORIES: { id: FontCategory; label: string }[] = [
  { id: 'sans', label: 'Bold sans' },
  { id: 'bubble', label: 'Rounded & bubble' },
  { id: 'condensed', label: 'Condensed' },
  { id: 'serif', label: 'Serif' },
  { id: 'slab', label: 'Slab' },
  { id: 'script', label: 'Script' },
  { id: 'hand', label: 'Handwritten' },
  { id: 'street', label: 'Graffiti & street' },
  { id: 'retro', label: 'Retro & display' },
  { id: 'sport', label: 'Varsity & sport' },
  { id: 'gothic', label: 'Blackletter' },
  { id: 'stencil', label: 'Stencil & military' },
  { id: 'tech', label: 'Tech & mono' },
  { id: 'western', label: 'Western & horror' },
];

export interface FontDef {
  name: string;
  cat: FontCategory;
  /** Weights we request (must exist for that family) */
  w: string[];
  /** Has a real italic at the listed weights */
  ital?: boolean;
}

const one = (name: string, cat: FontCategory): FontDef => ({ name, cat, w: ['400'] });

export const FONTS: FontDef[] = [
  // Bold sans
  one('Archivo Black', 'sans'),
  { name: 'Montserrat', cat: 'sans', w: ['400', '700', '800', '900'], ital: true },
  { name: 'Poppins', cat: 'sans', w: ['400', '600', '700', '800', '900'] },
  { name: 'Inter', cat: 'sans', w: ['400', '600', '700', '800', '900'] },
  { name: 'Rubik', cat: 'sans', w: ['400', '600', '700', '800', '900'] },
  { name: 'Kanit', cat: 'sans', w: ['400', '600', '700', '800', '900'] },
  { name: 'Unbounded', cat: 'sans', w: ['400', '700', '900'] },
  { name: 'Syne', cat: 'sans', w: ['400', '600', '700', '800'] },
  { name: 'Space Grotesk', cat: 'sans', w: ['400', '600', '700'] },
  { name: 'Outfit', cat: 'sans', w: ['400', '600', '800'] },
  { name: 'Archivo', cat: 'sans', w: ['400', '700', '900'] },
  one('Russo One', 'sans'),
  one('Tilt Warp', 'sans'),
  one('Lilita One', 'bubble'),
  one('Titan One', 'bubble'),

  // Rounded & bubble
  { name: 'Fredoka', cat: 'bubble', w: ['400', '500', '600', '700'] },
  { name: 'Baloo 2', cat: 'bubble', w: ['400', '600', '700', '800'] },
  { name: 'Nunito', cat: 'bubble', w: ['400', '700', '800', '900'], ital: true },
  { name: 'Sniglet', cat: 'bubble', w: ['400', '800'] },
  { name: 'Gluten', cat: 'bubble', w: ['400', '600', '800', '900'] },
  { name: 'Grandstander', cat: 'bubble', w: ['400', '700', '900'], ital: true },
  one('Chewy', 'bubble'),
  one('Modak', 'bubble'),
  one('Rubik Bubbles', 'bubble'),
  one('Rubik Puddles', 'bubble'),
  one('Coiny', 'bubble'),
  one('Varela Round', 'bubble'),
  one('Bubblegum Sans', 'bubble'),
  one('Cherry Bomb One', 'bubble'),
  one('Mochiy Pop One', 'bubble'),
  one('Dela Gothic One', 'bubble'),

  // Condensed
  one('Anton', 'condensed'),
  one('Bebas Neue', 'condensed'),
  one('League Gothic', 'condensed'),
  { name: 'Oswald', cat: 'condensed', w: ['400', '500', '600', '700'] },
  { name: 'Barlow Condensed', cat: 'condensed', w: ['400', '600', '700', '800', '900'] },
  { name: 'Saira Condensed', cat: 'condensed', w: ['400', '600', '700', '800', '900'] },
  { name: 'Teko', cat: 'condensed', w: ['400', '500', '600', '700'] },
  one('Fjalla One', 'condensed'),
  one('Antonio', 'condensed'),
  one('Pathway Gothic One', 'condensed'),

  // Serif
  { name: 'Cinzel', cat: 'serif', w: ['400', '700', '900'] },
  { name: 'Cinzel Decorative', cat: 'serif', w: ['400', '700', '900'] },
  { name: 'Bodoni Moda', cat: 'serif', w: ['400', '700'], ital: true },
  { name: 'Playfair Display', cat: 'serif', w: ['400', '700', '800', '900'], ital: true },
  { name: 'Cormorant Garamond', cat: 'serif', w: ['400', '600', '700'], ital: true },
  { name: 'Libre Baskerville', cat: 'serif', w: ['400', '700'] },
  { name: 'Fraunces', cat: 'serif', w: ['400', '700', '900'] },
  one('DM Serif Display', 'serif'),
  one('Abril Fatface', 'serif'),
  one('Rozha One', 'serif'),
  one('Prata', 'serif'),
  one('Yeseva One', 'serif'),
  one('Gloock', 'serif'),

  // Slab
  one('Alfa Slab One', 'slab'),
  { name: 'Roboto Slab', cat: 'slab', w: ['400', '700', '900'] },
  { name: 'Zilla Slab', cat: 'slab', w: ['400', '600', '700'] },
  one('Bree Serif', 'slab'),
  one('Ultra', 'slab'),
  one('Holtwood One SC', 'slab'),
  one('Arvo', 'slab'),

  // Script
  one('Pacifico', 'script'),
  { name: 'Dancing Script', cat: 'script', w: ['400', '700'] },
  one('Great Vibes', 'script'),
  one('Lobster', 'script'),
  one('Satisfy', 'script'),
  one('Kaushan Script', 'script'),
  one('Yellowtail', 'script'),
  one('Sacramento', 'script'),
  one('Allura', 'script'),
  one('Parisienne', 'script'),
  one('Alex Brush', 'script'),
  one('Mr Dafoe', 'script'),
  one('Damion', 'script'),
  one('Cookie', 'script'),
  one('Courgette', 'script'),
  one('Marck Script', 'script'),

  // Handwritten
  { name: 'Caveat', cat: 'hand', w: ['500', '700'] },
  one('Permanent Marker', 'hand'),
  one('Shadows Into Light', 'hand'),
  one('Homemade Apple', 'hand'),
  one('Nothing You Could Do', 'hand'),
  one('Reenie Beanie', 'hand'),
  one('Gloria Hallelujah', 'hand'),
  one('Indie Flower', 'hand'),
  one('Covered By Your Grace', 'hand'),

  // Graffiti & street
  one('Rock Salt', 'street'),
  one('Sedgwick Ave Display', 'street'),
  one('Sedgwick Ave', 'street'),
  one('Bangers', 'street'),
  one('Rubik Wet Paint', 'street'),
  one('Rubik Spray Paint', 'street'),
  one('Rubik Glitch', 'street'),
  one('Rubik Dirt', 'street'),
  one('Rubik Mono One', 'street'),
  one('Finger Paint', 'street'),

  // Retro & display
  one('Shrikhand', 'retro'),
  one('Bungee', 'retro'),
  one('Bungee Shade', 'retro'),
  one('Bungee Inline', 'retro'),
  one('Monoton', 'retro'),
  one('Righteous', 'retro'),
  one('Bowlby One', 'retro'),
  one('Chango', 'retro'),
  one('Luckiest Guy', 'retro'),
  one('Rammetto One', 'retro'),
  one('Fascinate', 'retro'),
  one('Faster One', 'retro'),
  one('Lobster Two', 'retro'),
  one('Bagel Fat One', 'bubble'),
  one('Rampart One', 'retro'),

  // Varsity & sport
  one('Graduate', 'sport'),
  one('Bowlby One SC', 'sport'),
  one('Racing Sans One', 'sport'),
  one('Squada One', 'sport'),
  one('Staatliches', 'sport'),
  { name: 'Big Shoulders', cat: 'sport', w: ['400', '700', '900'] },
  { name: 'Big Shoulders Inline', cat: 'sport', w: ['700', '900'] },
  { name: 'Big Shoulders Stencil', cat: 'stencil', w: ['700', '900'] },
  one('Jersey 10', 'sport'),
  { name: 'Saira', cat: 'sport', w: ['400', '700', '900'] },
  one('Black Han Sans', 'sport'),

  // Blackletter
  one('Pirata One', 'gothic'),
  one('UnifrakturMaguntia', 'gothic'),
  { name: 'UnifrakturCook', cat: 'gothic', w: ['700'] },
  { name: 'Grenze Gotisch', cat: 'gothic', w: ['400', '700', '900'] },
  one('New Rocker', 'gothic'),
  one('MedievalSharp', 'gothic'),
  one('Metamorphous', 'gothic'),
  one('Almendra Display', 'gothic'),

  // Stencil & military
  one('Black Ops One', 'stencil'),
  { name: 'Stardos Stencil', cat: 'stencil', w: ['400', '700'] },
  one('Allerta Stencil', 'stencil'),
  one('Saira Stencil One', 'stencil'),
  one('Special Elite', 'stencil'),

  // Tech & mono
  { name: 'JetBrains Mono', cat: 'tech', w: ['400', '600', '700', '800'] },
  { name: 'Space Mono', cat: 'tech', w: ['400', '700'] },
  { name: 'IBM Plex Mono', cat: 'tech', w: ['400', '600', '700'] },
  { name: 'Courier Prime', cat: 'tech', w: ['400', '700'] },
  { name: 'Orbitron', cat: 'tech', w: ['400', '700', '900'] },
  one('Audiowide', 'tech'),
  one('Share Tech Mono', 'tech'),
  one('VT323', 'tech'),
  one('Press Start 2P', 'tech'),
  { name: 'Silkscreen', cat: 'tech', w: ['400', '700'] },
  one('Major Mono Display', 'tech'),

  // Western & horror
  one('Rye', 'western'),
  one('Ewert', 'western'),
  one('Sancreek', 'western'),
  one('Smokum', 'western'),
  one('Vast Shadow', 'western'),
  one('Creepster', 'western'),
  one('Nosifer', 'western'),
  one('Eater', 'western'),
];

const BY_NAME = new Map(FONTS.map((f) => [f.name, f]));

export const WEIGHT_LABELS: Record<string, string> = {
  '400': 'Regular',
  '500': 'Medium',
  '600': 'Semibold',
  '700': 'Bold',
  '800': 'Extra bold',
  '900': 'Black',
};

export function getFont(name: string): FontDef | undefined {
  return BY_NAME.get(name);
}

export function weightsFor(name: string): string[] {
  return BY_NAME.get(name)?.w ?? ['400'];
}

/** Snap a weight to the nearest one the font actually has (avoids fake bold). */
export function nearestWeight(name: string, weight: string | number): string {
  const ws = weightsFor(name);
  const w = Number(weight);
  return ws.reduce((best, cur) => (Math.abs(Number(cur) - w) < Math.abs(Number(best) - w) ? cur : best), ws[0]);
}

/** Google Fonts CSS URL for one family with exactly the weights it has. */
export function googleFontUrl(name: string): string {
  const f = BY_NAME.get(name) ?? { name, cat: 'sans' as const, w: ['400'] };
  const fam = f.name.replace(/ /g, '+');
  let spec = '';
  if (f.ital) {
    const rows = [...f.w.map((w) => `0,${w}`), ...f.w.map((w) => `1,${w}`)];
    spec = `:ital,wght@${rows.join(';')}`;
  } else if (f.w.length > 1 || f.w[0] !== '400') {
    spec = `:wght@${f.w.join(';')}`;
  }
  return `https://fonts.googleapis.com/css2?family=${fam}${spec}&display=swap`;
}

const pending = new Map<string, Promise<void>>();

/**
 * Load a font family's stylesheet (once) and wait for the face to be ready.
 * Never rejects: if a font can't load, a fallback font is used instead.
 */
export function ensureFont(name: string, weight: string | number = 400, style = 'normal'): Promise<void> {
  if (typeof document === 'undefined') return Promise.resolve();
  let p = pending.get(name);
  if (!p) {
    p = new Promise<void>((resolve) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = googleFontUrl(name);
      link.onload = () => resolve();
      link.onerror = () => resolve();
      document.head.appendChild(link);
      setTimeout(resolve, 6000);
    });
    pending.set(name, p);
  }
  return p
    .then(() => document.fonts?.load(`${style} ${weight} 40px "${name}"`))
    .then(() => undefined)
    .catch(() => undefined);
}
