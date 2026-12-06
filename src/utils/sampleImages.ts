/**
 * High-definition sample image presets for immediate testing of AI cutout and color wand tools
 */

export interface SampleImage {
  id: string;
  title: string;
  category: string;
  dataUrl: string;
  suggestedTolerance?: number;
}

// Retro Camera on solid sunny yellow background
const CAMERA_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="500" viewBox="0 0 600 500">
  <!-- Solid Background -->
  <rect width="600" height="500" fill="#facc15" />
  
  <!-- Subtle ground shadow -->
  <ellipse cx="300" cy="400" rx="210" ry="24" fill="#ca8a04" opacity="0.45" />

  <!-- Camera Body -->
  <g transform="translate(130, 160)">
    <!-- Base Body -->
    <rect x="0" y="50" width="340" height="180" rx="16" fill="#1c1917" />
    <rect x="0" y="50" width="340" height="40" fill="#44403c" rx="8" />
    <rect x="20" y="105" width="300" height="110" rx="8" fill="#292524" />
    
    <!-- Leatherette texture lines -->
    <line x1="30" y1="120" x2="310" y2="120" stroke="#1c1917" stroke-width="2" />
    <line x1="30" y1="140" x2="310" y2="140" stroke="#1c1917" stroke-width="2" />
    <line x1="30" y1="160" x2="310" y2="160" stroke="#1c1917" stroke-width="2" />
    <line x1="30" y1="180" x2="310" y2="180" stroke="#1c1917" stroke-width="2" />

    <!-- Top Metallic Plate -->
    <rect x="0" y="15" width="340" height="42" rx="6" fill="#d6d3d1" />
    <rect x="10" y="20" width="320" height="8" fill="#e7e5e4" />

    <!-- Dials & Buttons -->
    <rect x="40" y="2" width="45" height="16" rx="3" fill="#a8a29e" />
    <rect x="45" y="0" width="35" height="5" fill="#78716c" />
    <circle cx="260" cy="10" r="14" fill="#a8a29e" />
    <circle cx="260" cy="10" r="8" fill="#dc2626" />
    <rect x="290" y="5" width="30" height="10" rx="2" fill="#78716c" />

    <!-- Viewfinder -->
    <rect x="50" y="24" width="28" height="18" rx="3" fill="#0284c7" stroke="#44403c" stroke-width="2" />
    <circle cx="110" cy="33" r="6" fill="#ef4444" />

    <!-- Center Lens Assembly -->
    <g transform="translate(170, 135)">
      <circle cx="0" cy="0" r="82" fill="#0c0a09" />
      <circle cx="0" cy="0" r="76" fill="#78716c" />
      <circle cx="0" cy="0" r="68" fill="#1c1917" />
      <circle cx="0" cy="0" r="58" fill="#292524" />
      <circle cx="0" cy="0" r="50" fill="#0369a1" />
      <circle cx="0" cy="0" r="42" fill="#082f49" />
      <!-- Glass glare reflections -->
      <path d="M -25 -25 Q 0 -45 25 -25" stroke="#38bdf8" stroke-width="6" fill="none" opacity="0.75" />
      <ellipse cx="-15" cy="-15" rx="10" ry="5" fill="#ffffff" opacity="0.8" transform="rotate(-30, -15, -15)" />
      <circle cx="18" cy="18" r="5" fill="#38bdf8" opacity="0.6" />
    </g>
  </g>
</svg>
`;

// Classic Sneaker on clean sky blue background
const SNEAKER_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="500" viewBox="0 0 600 500">
  <rect width="600" height="500" fill="#38bdf8" />
  <ellipse cx="300" cy="410" rx="230" ry="22" fill="#0284c7" opacity="0.4" />

  <g transform="translate(80, 150)">
    <!-- Sole Base -->
    <path d="M 40 200 C 120 205, 340 205, 410 190 C 430 185, 435 170, 420 160 C 390 140, 360 145, 330 150 C 260 160, 140 160, 50 160 C 30 160, 20 185, 40 200 Z" fill="#ffffff" stroke="#e2e8f0" stroke-width="4" />
    <!-- Sole tread line -->
    <path d="M 50 185 Q 230 185 410 175" stroke="#ef4444" stroke-width="5" fill="none" />

    <!-- Shoe Upper Body -->
    <path d="M 50 160 C 60 120, 110 90, 170 95 C 200 98, 230 75, 270 50 C 300 30, 325 35, 335 70 C 345 105, 365 130, 415 150 C 425 155, 380 165, 350 165 C 240 165, 120 165, 50 160 Z" fill="#18181b" />
    
    <!-- Red Accent Heel & Collar -->
    <path d="M 270 50 C 290 35, 320 35, 335 70 C 315 75, 285 70, 270 50 Z" fill="#ef4444" />
    <path d="M 315 70 C 335 110, 355 125, 400 140 L 370 155 C 330 140, 305 110, 315 70 Z" fill="#ef4444" />

    <!-- Swoosh / Wave Streak -->
    <path d="M 120 135 C 190 140, 290 110, 370 70 C 320 110, 230 155, 130 150 Z" fill="#ffffff" />

    <!-- Laces & Eyelets -->
    <line x1="210" y1="88" x2="235" y2="105" stroke="#ffffff" stroke-width="4" stroke-linecap="round" />
    <line x1="230" y1="72" x2="255" y2="88" stroke="#ffffff" stroke-width="4" stroke-linecap="round" />
    <line x1="250" y1="58" x2="275" y2="72" stroke="#ffffff" stroke-width="4" stroke-linecap="round" />

    <!-- Toe Cap -->
    <path d="M 40 165 C 45 140, 75 130, 100 135 C 75 160, 55 165, 40 165 Z" fill="#ffffff" />
  </g>
</svg>
`;

// Mascot Emblem Badge on pastel peach background
const BADGE_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="500" viewBox="0 0 600 500">
  <rect width="600" height="500" fill="#fbcfe8" />
  <ellipse cx="300" cy="420" rx="180" ry="20" fill="#f472b6" opacity="0.3" />

  <g transform="translate(160, 90)">
    <!-- Shield / Badge Frame -->
    <path d="M 140 20 L 260 60 C 260 190, 190 280, 140 310 C 90 280, 20 190, 20 60 Z" fill="#4f46e5" stroke="#ffffff" stroke-width="8" />
    <path d="M 140 38 L 245 74 C 245 180, 185 260, 140 288 C 95 260, 35 180, 35 74 Z" fill="#6366f1" />

    <!-- Star Emblem in Center -->
    <polygon points="140,90 155,135 202,135 164,162 178,208 140,180 102,208 116,162 78,135 125,135" fill="#facc15" stroke="#eab308" stroke-width="3" />
    
    <!-- Sparkles -->
    <circle cx="80" cy="95" r="5" fill="#ffffff" />
    <circle cx="200" cy="95" r="5" fill="#ffffff" />
    <circle cx="140" cy="240" r="6" fill="#facc15" />

    <!-- Laurel Leaves -->
    <path d="M 60 210 Q 75 180 90 195 Q 75 225 60 210 Z" fill="#34d399" />
    <path d="M 220 210 Q 205 180 190 195 Q 205 225 220 210 Z" fill="#34d399" />
  </g>
</svg>
`;

// Tropical Monstera Leaf on stark white background (Perfect for testing Magic Wand color keying!)
const LEAF_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="600" height="500" viewBox="0 0 600 500">
  <rect width="600" height="500" fill="#ffffff" />
  <ellipse cx="300" cy="430" rx="160" ry="18" fill="#e2e8f0" opacity="0.6" />

  <g transform="translate(180, 70)">
    <!-- Stem -->
    <path d="M 120 340 Q 115 200 125 40" stroke="#15803d" stroke-width="12" stroke-linecap="round" fill="none" />
    
    <!-- Lush Tropical Leaf Body with cutouts -->
    <path d="M 125 40 
             C 180 60, 230 110, 220 170 
             C 215 195, 175 185, 160 200 
             C 210 220, 230 250, 200 290 
             C 175 295, 150 265, 135 285 
             C 145 320, 130 340, 120 340 
             C 110 340, 95 320, 105 285 
             C 90 265, 65 295, 40 290 
             C 10 250, 30 220, 80 200 
             C 65 185, 25 195, 20 170 
             C 10 110, 60 60, 125 40 Z" 
          fill="#16a34a" stroke="#14532d" stroke-width="4" />

    <!-- Center leaf veins -->
    <path d="M 125 80 Q 165 110 185 130" stroke="#86efac" stroke-width="4" stroke-linecap="round" fill="none" />
    <path d="M 125 140 Q 165 165 190 185" stroke="#86efac" stroke-width="4" stroke-linecap="round" fill="none" />
    <path d="M 125 200 Q 165 220 180 245" stroke="#86efac" stroke-width="3" stroke-linecap="round" fill="none" />
    
    <path d="M 125 80 Q 85 110 65 130" stroke="#86efac" stroke-width="4" stroke-linecap="round" fill="none" />
    <path d="M 125 140 Q 85 165 60 185" stroke="#86efac" stroke-width="4" stroke-linecap="round" fill="none" />
    <path d="M 125 200 Q 85 220 70 245" stroke="#86efac" stroke-width="3" stroke-linecap="round" fill="none" />
  </g>
</svg>
`;

// User's exact graphic: "01 // CIVIL WAR" on pure white background
const CIVIL_WAR_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
  <rect width="1000" height="1000" fill="#ffffff" />
  <text x="500" y="240" font-family="'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" font-weight="700" font-size="44" letter-spacing="4" fill="#000000" text-anchor="middle">
    01 // CIVIL WAR
  </text>
</svg>
`;

function svgToDataUrl(svgStr: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svgStr.trim())}`;
}

export const SAMPLE_IMAGES: SampleImage[] = [
  {
    id: 'civil-war',
    title: '01 // CIVIL WAR',
    category: 'Text on White',
    dataUrl: svgToDataUrl(CIVIL_WAR_SVG),
    suggestedTolerance: 15,
  },
  {
    id: 'camera',
    title: 'Vintage Camera',
    category: 'Product Studio',
    dataUrl: svgToDataUrl(CAMERA_SVG),
    suggestedTolerance: 35,
  },
  {
    id: 'sneaker',
    title: 'Sport Sneaker',
    category: 'Footwear & Fashion',
    dataUrl: svgToDataUrl(SNEAKER_SVG),
    suggestedTolerance: 30,
  },
  {
    id: 'badge',
    title: 'Champion Shield',
    category: 'Graphics & Vector',
    dataUrl: svgToDataUrl(BADGE_SVG),
    suggestedTolerance: 28,
  },
  {
    id: 'leaf',
    title: 'Monstera Leaf',
    category: 'White Background',
    dataUrl: svgToDataUrl(LEAF_SVG),
    suggestedTolerance: 20,
  },
];
