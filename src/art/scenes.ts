/**
 * Code-drawn production art for Mistlight.
 * No image generation service was available in this workspace, so every scene,
 * character and prop is drawn here as SVG. The palette and shape language are
 * shared with src/style.css.
 */

export type SceneId = 'lighthouse' | 'bookshop' | 'workshop' | 'harbor';

const C = {
  ink: '#06141b',
  night: '#0a2330',
  deep: '#0e3040',
  wall: '#153b49',
  wallHi: '#1d4a58',
  floor: '#09202a',
  stone: '#204a55',
  stoneHi: '#2c5e6a',
  teal: '#2f7381',
  mint: '#7fd6c2',
  cream: '#f2e6c9',
  creamDim: '#c9bb9b',
  amber: '#ffc46b',
  amberDeep: '#e0913c',
  coral: '#ff8a6b',
  wood: '#4a2f22',
  woodHi: '#6b4530',
  woodLo: '#2b1a13',
  brass: '#c9973f',
  brassHi: '#f0c46a',
  brown: '#8a5f3d',
  brownLight: '#b98a5a',
  fur: '#e0c39a',
};

function hash(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function defsBase(p: string): string {
  return `<defs>
    <radialGradient id="${p}-bg" cx="50%" cy="42%" r="78%">
      <stop offset="0%" stop-color="${C.wall}"/>
      <stop offset="68%" stop-color="${C.deep}"/>
      <stop offset="100%" stop-color="${C.ink}"/>
    </radialGradient>
    <linearGradient id="${p}-night" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0d2d3d"/>
      <stop offset="62%" stop-color="#123c4c"/>
      <stop offset="100%" stop-color="#1c5260"/>
    </linearGradient>
    <linearGradient id="${p}-sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1d5a68"/>
      <stop offset="100%" stop-color="#0a2833"/>
    </linearGradient>
    <radialGradient id="${p}-warm" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffe0a8" stop-opacity="0.85"/>
      <stop offset="40%" stop-color="${C.amber}" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="${C.amber}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}-cool" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#d8f4ef" stop-opacity="0.55"/>
      <stop offset="45%" stop-color="${C.mint}" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="${C.mint}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${p}-vig" cx="50%" cy="44%" r="76%">
      <stop offset="52%" stop-color="${C.ink}" stop-opacity="0"/>
      <stop offset="100%" stop-color="${C.ink}" stop-opacity="0.82"/>
    </radialGradient>
  </defs>`;
}

function grain(p: string, on = true): string {
  if (!on) return '';
  return `<filter id="${p}-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <rect width="1600" height="900" filter="url(#${p}-grain)" opacity="0.055" style="mix-blend-mode:overlay"/>
    <rect width="1600" height="900" fill="url(#${p}-vig)"/>`;
}

function glow(p: string, cx: number, cy: number, r: number, kind: 'warm' | 'cool' = 'warm', opacity = 1): string {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${p}-${kind})" opacity="${opacity}"/>`;
}

function stoneWall(x: number, y: number, w: number, h: number, seed = 1): string {
  const rows = Math.ceil(h / 86);
  const cols = Math.ceil(w / 150);
  let out = `<g>`;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const bw = 150 - hash(seed + r * 31 + c * 7) * 26;
      const bh = 82 - hash(seed + r * 17 + c * 13) * 12;
      const bx = x + c * 150 + (r % 2 === 0 ? 0 : 74) + hash(seed + r * 5 + c * 3) * 6;
      const by = y + r * 86 + hash(seed + r * 9 + c * 11) * 4;
      const tone = hash(seed + r * 23 + c * 19);
      const fill = tone > 0.72 ? C.stoneHi : tone > 0.36 ? C.stone : C.wallHi;
      if (bx > x + w) continue;
      out += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${bh.toFixed(1)}" rx="5" fill="${fill}" opacity="${(0.55 + tone * 0.35).toFixed(2)}"/>
        <path d="M${(bx + 8).toFixed(1)} ${(by + 10).toFixed(1)} q ${(bw / 2).toFixed(1)} -6 ${(bw - 16).toFixed(1)} 0" stroke="${C.cream}" stroke-opacity="0.05" stroke-width="2" fill="none"/>`;
    }
  }
  return out + `</g>`;
}

function fogBand(p: string, cx: number, cy: number, rx: number, ry: number, delay: number, opacity = 0.12): string {
  return `<ellipse class="fog" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#dff3ee" opacity="${opacity}" filter="url(#${p}-blur)" style="animation-delay:${delay}s"/>`;
}

function grainDefs(p: string): string {
  return `<filter id="${p}-blur" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="26"/></filter>
    <filter id="${p}-blur-sm" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="8"/></filter>`;
}

function plankFloor(p: string, y: number, color = C.floor): string {
  let out = `<rect x="0" y="${y}" width="1600" height="${900 - y}" fill="${color}"/>`;
  for (let i = 0; i < 9; i++) {
    const yy = y + i * 24;
    out += `<rect x="0" y="${yy}" width="1600" height="3" fill="${C.ink}" opacity="${0.12 + i * 0.03}"/>`;
  }
  for (let i = 0; i < 6; i++) {
    const xx = 120 + i * 290;
    out += `<path d="M${xx} ${y} L${xx - 120} 900" stroke="${C.ink}" stroke-opacity="0.18" stroke-width="3"/>`;
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Characters                                                          */
/* ------------------------------------------------------------------ */

export function owlFigure(x: number, y: number, s: number, opts: { book?: boolean; scarf?: string } = {}): string {
  const scarf = opts.scarf ?? '#2f7381';
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="0" cy="112" rx="96" ry="18" fill="${C.ink}" opacity="0.32"/>
    <path d="M-86 -34 Q-120 36 -74 96 Q-62 42 -58 4 Z" fill="${C.brown}"/>
    <path d="M86 -34 Q120 36 74 96 Q62 42 58 4 Z" fill="${C.brown}"/>
    <ellipse cx="0" cy="10" rx="90" ry="102" fill="${C.brownLight}"/>
    <ellipse cx="0" cy="30" rx="62" ry="74" fill="${C.fur}"/>
    <path d="M-40 22 q14 12 28 0 M-40 48 q14 12 28 0 M-40 74 q14 12 28 0" stroke="${C.brown}" stroke-width="3" fill="none" opacity="0.45"/>
    <circle cx="0" cy="-104" r="80" fill="${C.brownLight}"/>
    <path d="M-66 -160 q-8 -34 20 -44 q10 22 6 38 Z" fill="${C.brown}"/>
    <path d="M66 -160 q8 -34 -20 -44 q-10 22 -6 38 Z" fill="${C.brown}"/>
    <circle cx="-32" cy="-108" r="33" fill="#f8f0dc"/>
    <circle cx="32" cy="-108" r="33" fill="#f8f0dc"/>
    <circle cx="-32" cy="-106" r="17" fill="${C.amber}"/>
    <circle cx="32" cy="-106" r="17" fill="${C.amber}"/>
    <circle cx="-32" cy="-106" r="8" fill="${C.ink}"/>
    <circle cx="32" cy="-106" r="8" fill="${C.ink}"/>
    <circle cx="-27" cy="-112" r="3" fill="#fff8ea"/>
    <circle cx="37" cy="-112" r="3" fill="#fff8ea"/>
    <circle cx="-32" cy="-108" r="40" fill="none" stroke="${C.brass}" stroke-width="4"/>
    <circle cx="32" cy="-108" r="40" fill="none" stroke="${C.brass}" stroke-width="4"/>
    <path d="M8 -108 L-8 -108" stroke="${C.brass}" stroke-width="4"/>
    <path d="M0 -92 L-10 -78 L10 -78 Z" fill="#d99a45"/>
    <path d="M-58 -46 Q0 -22 58 -46 Q54 -26 0 -12 Q-54 -26 -58 -46 Z" fill="${scarf}"/>
    <path d="M40 -36 q16 26 8 52 q-14 4 -22 -4 q10 -24 4 -46 Z" fill="${scarf}"/>
    ${opts.book === false ? '' : `<g transform="translate(0 46) rotate(-4)"><rect x="-46" y="-18" width="92" height="40" rx="5" fill="#b9563f"/><rect x="-46" y="-18" width="92" height="7" rx="3" fill="#d9775c"/><path d="M-30 4 H30 M-30 12 H18" stroke="${C.cream}" stroke-width="3" opacity="0.7"/></g>`}
  </g>`;
}

export function raccoonFigure(x: number, y: number, s: number, opts: { gear?: boolean; apron?: boolean } = {}): string {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="0" cy="112" rx="92" ry="17" fill="${C.ink}" opacity="0.32"/>
    <path d="M-74 8 Q-112 52 -84 100 Q-54 88 -50 46 Z" fill="#6f7a83"/>
    <path d="M-70 -4 Q-96 30 -86 62 Q-64 44 -56 22 Z" fill="#8b969f"/>
    <ellipse cx="0" cy="24" rx="78" ry="88" fill="#7d878f"/>
    <path d="M-40 4 q40 30 80 0 l-6 92 q-34 18 -68 0 Z" fill="#33474d"/>
    <rect x="-34" y="44" width="68" height="46" rx="8" fill="#3d555c"/>
    <path d="M-20 52 h40" stroke="${C.cream}" stroke-width="3" opacity="0.4"/>
    <path d="M-8 60 v22 M8 60 v22" stroke="${C.amber}" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="0" cy="-92" rx="84" ry="72" fill="#8b969f"/>
    <path d="M-80 -128 l-4 -38 l40 16 Z" fill="#6f7a83"/>
    <path d="M80 -128 l4 -38 l-40 16 Z" fill="#6f7a83"/>
    <path d="M-78 -116 Q0 -92 78 -116 Q74 -52 0 -40 Q-74 -52 -78 -116 Z" fill="#2b343a"/>
    <circle cx="-32" cy="-104" r="19" fill="#f4ead6"/>
    <circle cx="32" cy="-104" r="19" fill="#f4ead6"/>
    <circle cx="-30" cy="-102" r="9" fill="${C.ink}"/>
    <circle cx="30" cy="-102" r="9" fill="${C.ink}"/>
    <circle cx="-26" cy="-108" r="3" fill="#fff8ea"/>
    <circle cx="34" cy="-108" r="3" fill="#fff8ea"/>
    <ellipse cx="0" cy="-64" rx="30" ry="22" fill="#e5d7bd"/>
    <ellipse cx="0" cy="-74" rx="12" ry="9" fill="${C.ink}"/>
    <path d="M0 -62 v8 M0 -54 q-14 8 -24 2 M0 -54 q14 8 24 2" stroke="#6c5c47" stroke-width="3" fill="none"/>
    <g transform="translate(0 -150)">
      <path d="M-62 22 q62 -14 124 0" stroke="#3b2a20" stroke-width="8" fill="none"/>
      <circle cx="-38" cy="8" r="26" fill="#b9d6d8" fill-opacity="0.25" stroke="${C.brass}" stroke-width="6"/>
      <circle cx="38" cy="8" r="26" fill="#b9d6d8" fill-opacity="0.25" stroke="${C.brass}" stroke-width="6"/>
      <path d="M-12 8 h24" stroke="${C.brass}" stroke-width="6"/>
    </g>
    ${opts.gear === false ? '' : `<g transform="translate(52 66)"><circle r="18" fill="${C.brass}"/><circle r="7" fill="${C.deep}"/>${Array.from({ length: 8 }, (_, i) => `<rect x="-4" y="-24" width="8" height="10" rx="2" fill="${C.brass}" transform="rotate(${i * 45})"/>`).join('')}</g>`}
  </g>`;
}

export function rabbitFigure(x: number, y: number, s: number, opts: { lantern?: boolean; cap?: boolean } = {}): string {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <ellipse cx="0" cy="116" rx="84" ry="16" fill="${C.ink}" opacity="0.3"/>
    <g>
      <ellipse cx="-24" cy="-196" rx="22" ry="66" fill="${C.fur}" transform="rotate(-9 -24 -196)"/>
      <ellipse cx="-24" cy="-198" rx="10" ry="46" fill="#e8b9ae" transform="rotate(-9 -24 -198)"/>
      <ellipse cx="28" cy="-202" rx="22" ry="66" fill="${C.fur}" transform="rotate(11 28 -202)"/>
      <ellipse cx="28" cy="-204" rx="10" ry="46" fill="#e8b9ae" transform="rotate(11 28 -204)"/>
    </g>
    <path d="M-30 -38 q30 20 60 0 l14 58 q-44 18 -88 0 Z" fill="${C.fur}"/>
    <path d="M-74 -2 Q-98 66 -58 108 L58 108 Q94 66 74 -2 Q44 24 0 24 Q-44 24 -74 -2 Z" fill="#e9b64f"/>
    <path d="M-74 -2 Q-44 24 0 24 Q44 24 74 -2 L80 26 Q34 50 0 50 Q-34 50 -80 26 Z" fill="#f4cd74"/>
    <path d="M-44 -26 q44 26 88 0 l-10 20 q-34 14 -68 0 Z" fill="#2e5564"/>
    <path d="M52 18 q26 4 30 18" stroke="#e9b64f" stroke-width="16" stroke-linecap="round" fill="none"/>
    <ellipse cx="84" cy="42" rx="11" ry="9" fill="${C.fur}"/>
    <circle cx="0" cy="76" r="5" fill="${C.woodLo}"/>
    <circle cx="0" cy="96" r="5" fill="${C.woodLo}"/>
    <ellipse cx="0" cy="-92" rx="70" ry="64" fill="${C.fur}"/>
    <ellipse cx="-44" cy="-52" rx="20" ry="14" fill="${C.fur}"/>
    <ellipse cx="44" cy="-52" rx="20" ry="14" fill="${C.fur}"/>
    <circle cx="-26" cy="-100" r="7" fill="${C.ink}"/>
    <circle cx="26" cy="-100" r="7" fill="${C.ink}"/>
    <circle cx="-23" cy="-103" r="2.5" fill="#fff8ea"/>
    <circle cx="29" cy="-103" r="2.5" fill="#fff8ea"/>
    <path d="M0 -84 l-10 -8 h20 Z" fill="#c9786a"/>
    <path d="M0 -80 v7 M0 -73 q-12 8 -22 3 M0 -73 q12 8 22 3" stroke="#9c8060" stroke-width="2.5" fill="none"/>
    <path d="M-34 -142 q34 -22 68 0 l-6 22 q-28 -14 -56 0 Z" fill="#2e5564"/>
    <path d="M-64 -136 q64 -30 128 0 l-8 16 q-56 -24 -112 0 Z" fill="#3a6574"/>
    ${opts.lantern === false ? '' : `<g transform="translate(96 54)"><line x1="0" y1="-14" x2="0" y2="0" stroke="${C.brass}" stroke-width="3"/><rect x="-14" y="0" width="28" height="34" rx="5" fill="${C.brass}"/><rect x="-8" y="6" width="16" height="22" rx="3" fill="#ffe2a8"/><circle cx="0" cy="18" r="38" fill="${C.amber}" opacity="0.2"/></g>`}
  </g>`;
}

/* ------------------------------------------------------------------ */
/* Shared props                                                        */
/* ------------------------------------------------------------------ */

function gear(x: number, y: number, r: number, teeth: number, fill: string, hole: string): string {
  let out = `<g transform="translate(${x} ${y})">`;
  for (let i = 0; i < teeth; i++) {
    out += `<rect x="${-r * 0.16}" y="${-r * 1.2}" width="${r * 0.32}" height="${r * 0.34}" rx="2" fill="${fill}" transform="rotate(${(360 / teeth) * i})"/>`;
  }
  out += `<circle r="${r}" fill="${fill}"/><circle r="${r * 0.42}" fill="${hole}"/><circle r="${r * 0.2}" fill="${fill}" opacity="0.6"/></g>`;
  return out;
}

function clockFace(x: number, y: number, r: number, opts: { hands?: [number, number]; casing?: string; face?: string } = {}): string {
  const casing = opts.casing ?? C.brass;
  const face = opts.face ?? '#f0e4c8';
  const hands = opts.hands ?? [9, 40];
  const hourAngle = ((hands[0] % 12) + hands[1] / 60) * 30;
  const minuteAngle = hands[1] * 6;
  let ticks = '';
  for (let i = 0; i < 12; i++) {
    const big = i % 3 === 0;
    ticks += `<rect x="-2" y="${-r + 8}" width="4" height="${big ? 16 : 9}" rx="2" fill="${C.wood}" opacity="0.75" transform="rotate(${i * 30})"/>`;
  }
  return `<g transform="translate(${x} ${y})">
    <circle r="${r + 12}" fill="${casing}" opacity="0.95"/>
    <circle r="${r + 12}" fill="none" stroke="#7a5322" stroke-width="3" opacity="0.6"/>
    <circle r="${r}" fill="${face}"/>
    <circle r="${r}" fill="none" stroke="#b7a37c" stroke-width="2" opacity="0.7"/>
    ${ticks}
    <g transform="rotate(${hourAngle})"><rect x="-4" y="${-r * 0.52}" width="8" height="${r * 0.56}" rx="4" fill="${C.woodLo}"/></g>
    <g transform="rotate(${minuteAngle})"><rect x="-3" y="${-r * 0.78}" width="6" height="${r * 0.82}" rx="3" fill="${C.woodLo}"/></g>
    <circle r="7" fill="${C.woodLo}"/><circle r="3" fill="${C.brassHi}"/>
  </g>`;
}

function bookRow(x: number, y: number, width: number, seed: number): string {
  const tones = ['#2f6d78', '#3f8478', '#b2634d', '#c98a4b', '#7a4a3a', '#546b74', '#8c6b45', '#3a5a66'];
  let out = '';
  let cx = x;
  let i = 0;
  while (cx < x + width - 14) {
    const w = 11 + hash(seed + i * 3) * 15;
    const h = 46 + hash(seed + i * 7) * 26;
    const tilt = hash(seed + i * 11) > 0.9 ? (hash(seed + i * 5) - 0.5) * 8 : 0;
    const tone = tones[Math.floor(hash(seed + i * 13) * tones.length)];
    out += `<g transform="translate(${cx.toFixed(1)} ${y}) rotate(${tilt.toFixed(1)})">
      <rect x="0" y="${(-h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${tone}"/>
      <rect x="2" y="${(-h + 5).toFixed(1)}" width="${(w - 4).toFixed(1)}" height="3" fill="${C.cream}" opacity="0.25"/>
      <rect x="2" y="${(-h + 13).toFixed(1)}" width="${(w - 4).toFixed(1)}" height="2" fill="${C.cream}" opacity="0.18"/>
    </g>`;
    cx += w + 3 + hash(seed + i * 17) * 4;
    i++;
  }
  return out;
}

function bookshelf(x: number, y: number, w: number, h: number, shelves: number, seed: number): string {
  let out = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${C.woodLo}"/>`;
  out += `<rect x="${x + 8}" y="${y + 8}" width="${w - 16}" height="${h - 16}" fill="#241611"/>`;
  const gap = (h - 24) / shelves;
  for (let s = 0; s < shelves; s++) {
    const sy = y + 16 + gap * (s + 1) - 8;
    out += bookRow(x + 16, sy, w - 32, seed + s * 41);
    out += `<rect x="${x + 8}" y="${sy}" width="${w - 16}" height="9" rx="2" fill="${C.woodHi}"/>`;
    out += `<rect x="${x + 8}" y="${sy}" width="${w - 16}" height="3" fill="${C.cream}" opacity="0.12"/>`;
  }
  out += `<rect x="${x}" y="${y}" width="12" height="${h}" fill="${C.wood}"/><rect x="${x + w - 12}" y="${y}" width="12" height="${h}" fill="${C.wood}"/>`;
  return out;
}

function lantern(x: number, y: number, s = 1, p = 'p'): string {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    ${glow(p, 0, 30, 190, 'warm', 0.9)}
    <path d="M0 -90 q0 26 0 40" stroke="${C.ink}" stroke-width="4"/>
    <path d="M-34 -46 h68 l10 22 h-88 Z" fill="${C.brass}"/>
    <rect x="-26" y="-24" width="52" height="60" rx="6" fill="#2a2118"/>
    <rect x="-18" y="-16" width="36" height="44" rx="4" fill="#ffe0a8"/>
    <g class="flame"><ellipse cx="0" cy="4" rx="9" ry="16" fill="#fff3cd"/><ellipse cx="0" cy="10" rx="4" ry="9" fill="#ffd27a"/></g>
    <rect x="-30" y="36" width="60" height="9" rx="3" fill="${C.brass}"/>
  </g>`;
}

/* ------------------------------------------------------------------ */
/* Scenes                                                              */
/* ------------------------------------------------------------------ */

function lighthouse(p: string): string {
  const arch = 'M950 700 L950 404 C950 264 1062 158 1200 158 C1338 158 1450 264 1450 404 L1450 700 Z';
  const inner = 'M974 700 L974 408 C974 286 1074 184 1200 184 C1326 184 1426 286 1426 408 L1426 700 Z';
  return `${defsBase(p)}${grainDefs(p)}
  <defs><clipPath id="${p}-win"><path d="${inner}"/></clipPath></defs>
  <rect width="1600" height="900" fill="url(#${p}-bg)"/>
  ${stoneWall(-40, -20, 1700, 760, 4)}
  <rect x="0" y="700" width="1600" height="200" fill="url(#${p}-sea)" opacity="0.25"/>
  ${plankFloor(p, 700)}

  <path d="${arch}" fill="${C.stone}" stroke="#173b45" stroke-width="6"/>
  <path d="${arch}" fill="none" stroke="${C.cream}" stroke-width="2" opacity="0.12"/>

  <g clip-path="url(#${p}-win)">
    <rect x="950" y="140" width="520" height="580" fill="url(#${p}-night)"/>
    <circle cx="1146" cy="306" r="66" fill="#f7edd3"/>
    <circle cx="1146" cy="306" r="150" fill="url(#${p}-cool)" opacity="0.8"/>
    <circle cx="1128" cy="288" r="12" fill="#dcd0b4" opacity="0.5"/>
    <circle cx="1168" cy="330" r="8" fill="#dcd0b4" opacity="0.4"/>
    <rect x="950" y="522" width="520" height="200" fill="#0d3341"/>
    <path d="M950 522 H1470" stroke="#5d9aa5" stroke-width="3" opacity="0.55"/>
    <path d="M1120 300 q10 120 -6 222" stroke="#ffe9bd" stroke-width="26" opacity="0.09"/>
    <ellipse cx="1150" cy="592" rx="120" ry="12" fill="#ffe9bd" opacity="0.12"/>
    <path d="M1310 520 l16 -120 l20 0 l14 120 Z" fill="#0a222c" opacity="0.9"/>
    <circle cx="1334" cy="392" r="9" fill="${C.amber}" opacity="0.95"/>
    <circle cx="1334" cy="392" r="46" fill="url(#${p}-warm)" opacity="0.85"/>
    ${fogBand(p, 1080, 470, 260, 30, 0, 0.14)}
    ${fogBand(p, 1330, 540, 220, 26, -9, 0.12)}
    ${fogBand(p, 1160, 620, 300, 34, -18, 0.1)}
  </g>

  <path d="${inner}" fill="none" stroke="${C.stoneHi}" stroke-width="16" opacity="0.8"/>
  <path d="${inner}" fill="none" stroke="${C.cream}" stroke-width="2" opacity="0.18"/>
  <rect x="1190" y="184" width="20" height="516" fill="${C.woodLo}" opacity="0.9"/>
  <rect x="974" y="494" width="452" height="16" fill="${C.woodLo}" opacity="0.9"/>
  <path d="M960 700 q240 18 480 0" stroke="#7fb9b8" stroke-width="3" opacity="0.12" fill="none"/>
  <ellipse cx="1180" cy="780" rx="270" ry="46" fill="#7fd6c2" opacity="0.06"/>
  <rect x="920" y="696" width="560" height="26" rx="6" fill="${C.stoneHi}"/>
  <rect x="920" y="716" width="560" height="10" fill="${C.ink}" opacity="0.4"/>

  <g transform="translate(120 392) rotate(-4)">
    <rect x="8" y="10" width="286" height="196" rx="6" fill="#041018" opacity="0.3"/>
    <rect x="0" y="0" width="286" height="196" rx="6" fill="#d9c79f"/>
    <rect x="0" y="0" width="286" height="196" rx="6" fill="none" stroke="#a68f66" stroke-width="3"/>
    <path d="M22 150 q40 -40 66 -18 q22 18 46 -10 q30 -34 58 -2 q20 24 52 -8" stroke="#7f8f7d" stroke-width="4" fill="none" opacity="0.8"/>
    <path d="M22 168 q60 -24 108 6 q40 22 116 -6" stroke="#8fa1a0" stroke-width="3" fill="none" opacity="0.6"/>
    <g stroke="#b9a678" stroke-width="2" stroke-dasharray="5 6" fill="none" opacity="0.9">
      <path d="M62 124 q32 -26 62 -18 q26 8 42 18"/>
      <path d="M62 124 q-8 -38 22 -52"/>
    </g>
    <g transform="translate(52 58)" opacity="0.85">
      <circle r="24" fill="none" stroke="#8d7a56" stroke-width="2"/>
      <path d="M0 -19 L5 0 L0 19 L-5 0 Z" fill="#8d7a56"/>
      <path d="M-19 0 L0 -5 L19 0 L0 5 Z" fill="#b5a27c"/>
    </g>
    <rect x="206" y="142" width="46" height="30" rx="3" fill="none" stroke="#b0584a" stroke-width="2" opacity="0.5" transform="rotate(-6 229 157)"/>
    <circle cx="196" cy="88" r="34" fill="none" stroke="#b8584a" stroke-width="5" opacity="0.9"/>
    <path d="M196 54 v68 M162 88 h68" stroke="#b8584a" stroke-width="2" opacity="0.6"/>
    <circle cx="196" cy="88" r="4" fill="#b8584a"/>
    <path d="M30 30 q30 -8 52 4" stroke="#8b7a58" stroke-width="3" fill="none" opacity="0.5"/>
    <circle cx="196" cy="54" r="5" fill="#7a5a34"/>
    <path d="M196 54 q-2 -14 -10 -18" stroke="#7a5a34" stroke-width="2" fill="none"/>
    ${glow(p, 240, 120, 90, 'warm', 0.18)}
  </g>

  <g>
    <path d="M250 96 q64 4 92 36" stroke="${C.woodLo}" stroke-width="7" fill="none"/>
    ${lantern(316, 214, 0.95, p)}
  </g>

  <g>
    <ellipse cx="612" cy="798" rx="190" ry="28" fill="${C.ink}" opacity="0.4"/>
    <ellipse cx="612" cy="782" rx="150" ry="22" fill="${C.brass}" opacity="0.9"/>
    <path d="M552 700 q60 22 120 0 l16 76 q-76 22 -152 0 Z" fill="${C.brass}" opacity="0.85"/>
    <rect x="582" y="656" width="60" height="54" fill="${C.brass}" opacity="0.9"/>
    <ellipse cx="612" cy="652" rx="112" ry="28" fill="${C.brassHi}"/>
    <ellipse cx="612" cy="644" rx="104" ry="24" fill="#a97a2f"/>
    <ellipse cx="612" cy="640" rx="88" ry="19" fill="#e8c579"/>
    <ellipse cx="612" cy="638" rx="58" ry="12" fill="#f6e2b4" opacity="0.55"/>
    <path d="M566 646 l-14 6 M658 648 l14 5 M578 660 l-10 8 M648 662 l9 7" stroke="#7c5a2a" stroke-width="3" opacity="0.7"/>
    <path d="M590 700 h44" stroke="#7c5a2a" stroke-width="4" opacity="0.5"/>
  </g>

  <g>
    <ellipse cx="1256" cy="838" rx="176" ry="24" fill="${C.ink}" opacity="0.4"/>
    <path d="M1112 700 L1398 700 L1384 828 L1126 828 Z" fill="${C.wood}"/>
    <path d="M1126 828 h258 l-6 14 h-246 Z" fill="${C.woodLo}"/>
    <path d="M1112 700 L1398 700 L1390 730 L1120 730 Z" fill="${C.woodHi}"/>
    <g transform="translate(1256 694) rotate(-10)">
      <rect x="-146" y="-94" width="292" height="98" rx="8" fill="${C.woodHi}"/>
      <rect x="-146" y="-94" width="292" height="16" rx="6" fill="#8a5b3f"/>
      <rect x="-130" y="-70" width="260" height="64" rx="4" fill="${C.woodLo}" opacity="0.6"/>
    </g>
    <rect x="1140" y="736" width="240" height="62" rx="6" fill="#6a2f2c"/>
    <rect x="1152" y="746" width="216" height="42" rx="4" fill="#8a3b34"/>
    <path d="M1206 762 q50 -18 100 0 v28 q-50 16 -100 0 Z" fill="#5e2823" opacity="0.8"/>
    <rect x="1236" y="730" width="44" height="26" rx="4" fill="${C.brass}"/>
    <circle cx="1258" cy="742" r="6" fill="${C.woodLo}"/>
    <path d="M1372 748 q10 -14 20 0 v22 q-10 12 -20 0 Z" fill="${C.brass}" opacity="0.85"/>
  </g>

  <g>
    <ellipse cx="300" cy="836" rx="150" ry="22" fill="${C.ink}" opacity="0.35"/>
    <ellipse cx="300" cy="792" rx="122" ry="34" fill="none" stroke="${C.creamDim}" stroke-width="14"/>
    <ellipse cx="300" cy="792" rx="94" ry="25" fill="none" stroke="#b7a67f" stroke-width="12"/>
    <ellipse cx="300" cy="792" rx="64" ry="16" fill="none" stroke="${C.creamDim}" stroke-width="10"/>
    <path d="M414 798 q52 4 76 -26 q18 -22 -8 -26 q-22 -4 -32 18" stroke="${C.creamDim}" stroke-width="9" fill="none" stroke-linecap="round"/>
  </g>

  <rect width="1600" height="900" fill="url(#${p}-vig)" opacity="0.55"/>
  ${fogBand(p, 700, 760, 420, 44, -6, 0.05)}
  ${grain(p, true)}`;
}

function bookshop(p: string): string {
  return `${defsBase(p)}${grainDefs(p)}
  <defs>
    <radialGradient id="${p}-round" cx="50%" cy="45%" r="60%">
      <stop offset="0%" stop-color="#173f4e"/><stop offset="100%" stop-color="#0a2430"/>
    </radialGradient>
    <clipPath id="${p}-circle"><circle cx="800" cy="262" r="146"/></clipPath>
  </defs>
  <rect width="1600" height="900" fill="url(#${p}-bg)"/>
  <rect x="0" y="0" width="1600" height="720" fill="#112f3a"/>
  ${Array.from({ length: 9 }, (_, i) => `<rect x="${i * 190}" y="0" width="4" height="720" fill="${C.ink}" opacity="0.18"/>`).join('')}
  ${plankFloor(p, 700, '#0b242d')}

  <circle cx="800" cy="262" r="146" fill="url(#${p}-round)"/>
  <g clip-path="url(#${p}-circle)">
    <circle cx="846" cy="212" r="56" fill="#f7edd3"/>
    <circle cx="846" cy="212" r="130" fill="url(#${p}-cool)" opacity="0.7"/>
    <path d="M700 330 q40 -26 72 -2 q34 24 68 -4 q30 -24 60 2 q30 24 60 -4 v40 H700 Z" fill="#14404c"/>
    <rect x="700" y="332" width="340" height="90" fill="#0c2b36"/>
    ${fogBand(p, 820, 320, 190, 22, -4, 0.16)}
    ${fogBand(p, 900, 368, 160, 18, -14, 0.12)}
    <rect x="794" y="150" width="12" height="260" fill="${C.woodLo}"/>
    <rect x="654" y="256" width="292" height="12" fill="${C.woodLo}"/>
  </g>
  <circle cx="800" cy="262" r="146" fill="none" stroke="${C.wood}" stroke-width="22"/>
  <circle cx="800" cy="262" r="134" fill="none" stroke="${C.cream}" stroke-width="2" opacity="0.15"/>

  ${bookshelf(40, 96, 380, 606, 5, 3)}
  ${bookshelf(1190, 96, 370, 606, 5, 8)}

  <g>
    <path d="M1156 214 l-58 470" stroke="${C.wood}" stroke-width="16" stroke-linecap="round"/>
    <path d="M1268 200 l22 486" stroke="${C.wood}" stroke-width="16" stroke-linecap="round"/>
    ${Array.from({ length: 7 }, (_, i) => `<path d="M${1150 - i * 8} ${252 + i * 62} L${1266 + i * 3} ${246 + i * 62}" stroke="${C.woodHi}" stroke-width="10" stroke-linecap="round"/>`).join('')}
  </g>

  ${lantern(560, 96, 0.8, p)}

  <g>
    <ellipse cx="800" cy="820" rx="400" ry="46" fill="${C.ink}" opacity="0.4"/>
    <rect x="430" y="612" width="720" height="34" rx="8" fill="${C.woodHi}"/>
    <rect x="430" y="646" width="720" height="18" fill="${C.wood}" opacity="0.9"/>
    <rect x="466" y="664" width="28" height="128" fill="${C.wood}"/>
    <rect x="1086" y="664" width="28" height="128" fill="${C.wood}"/>
    <rect x="494" y="704" width="592" height="14" rx="4" fill="${C.woodLo}" opacity="0.7"/>
  </g>

  <g transform="translate(700 606) rotate(-2)">
    <rect x="-74" y="-10" width="148" height="96" rx="5" fill="#c8b48c"/>
    <rect x="-74" y="-10" width="148" height="8" rx="3" fill="#e3d4ad"/>
    <path d="M-54 16 H54 M-54 32 H42 M-54 48 H50 M-54 64 H30" stroke="#7c6c4e" stroke-width="3" opacity="0.55"/>
    <path d="M-58 76 q40 -12 78 0" stroke="#a8382f" stroke-width="4" fill="none" opacity="0.7"/>
  </g>

  <g transform="translate(884 618)">
    <ellipse cx="0" cy="26" rx="72" ry="12" fill="#6c5a3c" opacity="0.2"/>
    <path d="M0 -10 L-70 4 L-62 26 L0 14 Z" fill="#e3d5b6"/>
    <path d="M0 -10 L70 4 L62 26 L0 14 Z" fill="#f2e7cd"/>
    <path d="M0 -10 v24" stroke="#a9946d" stroke-width="3"/>
    <path d="M-56 10 q22 -6 44 0 M-56 17 q22 -6 44 0 M-56 24 q22 -6 40 0" stroke="#a9946d" stroke-width="2" fill="none" opacity="0.55"/>
    <path d="M12 10 q22 -6 44 0 M12 17 q22 -6 44 0 M12 24 q22 -6 40 0" stroke="#a9946d" stroke-width="2" fill="none" opacity="0.55"/>
  </g>

  <g transform="translate(1000 566)">
    ${glow(p, 0, 6, 120, 'warm', 0.7)}
    <rect x="-7" y="4" width="14" height="52" rx="4" fill="${C.cream}"/>
    <rect x="-13" y="54" width="26" height="8" rx="3" fill="${C.brass}"/>
    <g class="flame"><ellipse cx="0" cy="-8" rx="7" ry="14" fill="#fff1c2"/><ellipse cx="0" cy="-4" rx="3" ry="7" fill="#ffd27a"/></g>
  </g>

  <g transform="translate(1046 600)">
    <ellipse cx="0" cy="16" rx="52" ry="20" fill="#c97f45"/>
    <ellipse cx="22" cy="2" rx="30" ry="24" fill="#d68f52"/>
    <path d="M-10 6 q-22 -2 -30 12 q18 6 30 -2 Z" fill="#c97f45"/>
    <path d="M30 -18 l6 -14 l8 14 Z" fill="#d68f52"/>
    <path d="M16 -22 l4 -12 l8 12 Z" fill="#d68f52"/>
    <path d="M42 8 q22 6 26 -4" stroke="#b06f3a" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M36 2 q6 4 0 8" stroke="#7a4a28" stroke-width="2" fill="none"/>
  </g>

  <g transform="translate(272 800)">
    <path d="M-56 14 l44 -28 l36 12 l-38 24 Z" fill="#e0d3b4"/>
    <path d="M-6 4 l30 -22 l22 8 l-26 20 Z" fill="#d6c8a6"/>
    <path d="M-30 22 l24 -14 l18 6 l-20 12 Z" fill="#cabf9f"/>
  </g>

  <ellipse cx="850" cy="836" rx="330" ry="28" fill="#1a3f49" opacity="0.55"/>
  <g transform="translate(1352 616)">${owlFigure(0, 0, 0.95)}</g>

  <rect width="1600" height="900" fill="url(#${p}-vig)" opacity="0.5"/>
  ${fogBand(p, 500, 780, 300, 30, -3, 0.04)}
  ${grain(p, true)}`;
}

function workshop(p: string): string {
  return `${defsBase(p)}${grainDefs(p)}
  <rect width="1600" height="900" fill="url(#${p}-bg)"/>
  <rect x="0" y="0" width="1600" height="710" fill="#12323d"/>
  ${Array.from({ length: 11 }, (_, i) => `<rect x="${i * 150}" y="0" width="8" height="710" fill="${C.ink}" opacity="${0.08 + hash(i) * 0.1}"/>`).join('')}
  ${plankFloor(p, 700, '#0a222b')}

  <g>
    <rect x="146" y="150" width="330" height="300" rx="6" fill="${C.woodLo}"/>
    <rect x="160" y="164" width="302" height="272" fill="#0d2f3c"/>
    <rect x="160" y="164" width="302" height="272" fill="url(#${p}-night)" opacity="0.7"/>
    <circle cx="380" cy="230" r="38" fill="#e8ddc2" opacity="0.85"/>
    <circle cx="380" cy="230" r="72" fill="url(#${p}-cool)" opacity="0.6"/>
    <path d="M160 354 q50 -30 100 -4 q48 24 96 -2 q40 -22 106 4 v82 H160 Z" fill="#164752" opacity="0.7"/>
    ${fogBand(p, 330, 320, 150, 20, -6, 0.14)}
    <rect x="304" y="164" width="10" height="272" fill="${C.woodLo}"/>
    <rect x="160" y="300" width="302" height="10" fill="${C.woodLo}"/>
  </g>

  ${clockFace(960, 236, 138, { hands: [9, 40] })}
  ${clockFace(1238, 168, 66, { hands: [3, 5] })}
  ${clockFace(742, 186, 54, { hands: [7, 25] })}

  <g transform="translate(1310 150)">
    <rect x="0" y="0" width="210" height="620" rx="8" fill="${C.wood}"/>
    <rect x="14" y="14" width="182" height="200" rx="6" fill="${C.woodHi}"/>
    ${clockFace(105, 118, 74, { hands: [9, 40], face: '#efe3c6' })}
    <rect x="30" y="238" width="150" height="320" rx="5" fill="#1b2a2c"/>
    <rect x="42" y="252" width="126" height="292" rx="4" fill="#14343c"/>
    <g>
      <path d="M105 270 v230" stroke="${C.brass}" stroke-width="5"/>
      <circle cx="105" cy="512" r="30" fill="${C.brass}"/>
      <circle cx="105" cy="512" r="18" fill="#7c5a2a"/>
      <circle cx="105" cy="272" r="14" fill="${C.brassHi}"/>
    </g>
    <rect x="0" y="574" width="210" height="18" fill="${C.woodHi}"/>
    <path d="M16 600 h178" stroke="${C.woodLo}" stroke-width="4" opacity="0.6"/>
  </g>

  <g>
    <ellipse cx="790" cy="800" rx="470" ry="40" fill="${C.ink}" opacity="0.4"/>
    <rect x="360" y="556" width="810" height="30" rx="6" fill="${C.woodHi}"/>
    <rect x="360" y="586" width="810" height="16" fill="${C.wood}"/>
    <rect x="396" y="602" width="26" height="160" fill="${C.wood}"/>
    <rect x="1108" y="602" width="26" height="160" fill="${C.wood}"/>
    <rect x="420" y="660" width="690" height="14" rx="4" fill="${C.woodLo}" opacity="0.7"/>
    <rect x="440" y="690" width="150" height="60" rx="4" fill="#203b40"/>
    <rect x="540" y="724" width="60" height="40" rx="4" fill="#2c4a4f"/>
  </g>

  <g transform="translate(700 580)">
    ${gear(-52, 4, 34, 10, C.brass, C.deep)}
    ${gear(12, 16, 22, 8, '#a98336', C.deep)}
    ${gear(52, -14, 15, 8, C.brassHi, C.deep)}
    <g transform="translate(-150 6) rotate(-18)">
      <rect x="0" y="-6" width="120" height="12" rx="6" fill="#8d9aa0"/>
      <circle cx="6" cy="0" r="14" fill="none" stroke="#8d9aa0" stroke-width="7"/>
      <rect x="106" y="-12" width="30" height="24" rx="6" fill="${C.woodHi}"/>
    </g>
    <g transform="translate(120 14) rotate(12)">
      <rect x="0" y="-4" width="84" height="8" rx="4" fill="#a7b4b8"/>
      <rect x="-12" y="-9" width="26" height="18" rx="5" fill="${C.coral}" opacity="0.8"/>
    </g>
    <circle cx="188" cy="22" r="7" fill="${C.cream}" opacity="0.55"/>
  </g>

  <g transform="translate(978 604) rotate(-3)">
    <rect x="-62" y="-8" width="124" height="74" rx="4" fill="#dccda9"/>
    <path d="M-44 12 h70 M-44 26 h56 M-44 40 h64 M-44 54 h40" stroke="#8a795a" stroke-width="3" opacity="0.6"/>
    <path d="M-40 66 q30 -8 58 0" stroke="#a8382f" stroke-width="3" fill="none" opacity="0.6"/>
  </g>

  <g transform="translate(300 566)">
    ${glow(p, 0, 74, 190, 'warm', 0.55)}
    <rect x="-118" y="-8" width="236" height="26" rx="6" fill="${C.woodHi}"/>
    <path d="M-100 18 q-10 74 14 110 q40 -18 86 0 q26 -36 14 -110 q-32 14 -56 12 q-28 -2 -58 -12 Z" fill="#5f7169"/>
    <path d="M-100 18 q30 22 58 12 q24 2 56 -12 q10 30 -4 44 q-50 18 -104 -4 q-12 -16 -6 -40 Z" fill="#74867c"/>
    <path d="M-46 92 q46 18 92 0" stroke="#46564f" stroke-width="3" fill="none" opacity="0.7"/>
    <path d="M-64 128 h128" stroke="${C.wood}" stroke-width="10"/>
    <path d="M-100 118 q50 16 100 0" stroke="${C.amber}" stroke-width="4" opacity="0.7"/>
  </g>

  <g transform="translate(560 690)">
    <rect x="-84" y="0" width="168" height="88" rx="8" fill="#8a3f2f"/>
    <rect x="-84" y="0" width="168" height="20" rx="6" fill="#a9523d"/>
    <rect x="-8" y="-14" width="16" height="18" rx="4" fill="${C.brass}"/>
    <rect x="-70" y="30" width="140" height="8" rx="3" fill="${C.woodLo}" opacity="0.35"/>
    <circle cx="0" cy="52" r="7" fill="${C.brass}"/>
    <rect x="-70" y="0" width="10" height="88" fill="${C.brass}" opacity="0.5"/>
    <rect x="60" y="0" width="10" height="88" fill="${C.brass}" opacity="0.5"/>
  </g>

  <g transform="translate(812 90)">
    ${glow(p, 0, 40, 200, 'warm', 0.75)}
    <path d="M0 -70 v34" stroke="${C.ink}" stroke-width="4"/>
    <path d="M-46 -36 h92 l14 26 h-120 Z" fill="${C.brass}"/>
    <ellipse cx="0" cy="18" rx="22" ry="14" fill="#ffe9b8"/>
  </g>

  <rect width="1600" height="900" fill="url(#${p}-vig)" opacity="0.55"/>
  ${grain(p, true)}`;
}

function harbor(p: string): string {
  return `${defsBase(p)}${grainDefs(p)}
  <defs>
    <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0a2330"/><stop offset="55%" stop-color="#123a4a"/><stop offset="100%" stop-color="#1d5664"/>
    </linearGradient>
    <linearGradient id="${p}-water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1d5a68"/><stop offset="100%" stop-color="#082029"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#${p}-sky)"/>
  <circle cx="1150" cy="176" r="72" fill="#f4ead2"/>
  <circle cx="1150" cy="176" r="210" fill="url(#${p}-cool)" opacity="0.55"/>
  <circle cx="1128" cy="152" r="12" fill="#d9cdb2" opacity="0.4"/>
  <circle cx="1172" cy="200" r="9" fill="#d9cdb2" opacity="0.35"/>
  ${Array.from({ length: 16 }, (_, i) => `<circle cx="${(hash(i) * 1500).toFixed(1)}" cy="${(hash(i + 40) * 300).toFixed(1)}" r="${(hash(i + 9) * 1.8 + 0.8).toFixed(1)}" fill="${C.cream}" opacity="${(hash(i + 3) * 0.5 + 0.2).toFixed(2)}"/>`).join('')}

  <g>
    <path d="M96 560 L128 250 L196 250 L232 560 Z" fill="#0a2029"/>
    <path d="M120 250 h84 l-10 -34 h-64 Z" fill="#0c2731"/>
    <path d="M128 216 h68 l-8 -24 h-52 Z" fill="#0a2029"/>
    <rect x="118" y="330" width="92" height="8" fill="#081a21" opacity="0.8"/>
    <rect x="126" y="400" width="76" height="8" fill="#081a21" opacity="0.8"/>
    <circle cx="160" cy="360" r="5" fill="${C.amber}" opacity="0.5"/>
  </g>

  <rect x="0" y="520" width="1600" height="180" fill="url(#${p}-water)"/>
  <path d="M0 520 H1600" stroke="#79b3b8" stroke-width="3" opacity="0.4"/>
  ${Array.from({ length: 13 }, (_, i) => `<rect x="${(hash(i + 2) * 1500).toFixed(1)}" y="${(548 + i * 11).toFixed(1)}" width="${(40 + hash(i) * 140).toFixed(1)}" height="3" rx="1.5" fill="${C.mint}" opacity="${(0.06 + hash(i + 7) * 0.1).toFixed(2)}"/>`).join('')}
  <path d="M1100 176 q20 120 -8 344" stroke="#ffe9bd" stroke-width="60" opacity="0.06"/>
  <ellipse cx="1130" cy="610" rx="160" ry="16" fill="${C.cream}" opacity="0.06"/>

  <g>
    <rect x="0" y="618" width="1600" height="282" fill="#2a1d15"/>
    ${Array.from({ length: 10 }, (_, i) => `<rect x="0" y="${(618 + i * 29).toFixed(1)}" width="1600" height="24" fill="${i % 2 === 0 ? '#3a281d' : '#33231a'}"/>
      <rect x="0" y="${(642 + i * 29).toFixed(1)}" width="1600" height="4" fill="#150d09" opacity="0.7"/>`).join('')}
    ${Array.from({ length: 7 }, (_, i) => `<path d="M${300 + i * 220} 618 L${180 + i * 220} 900" stroke="#170f0a" stroke-width="5" opacity="0.5"/>`).join('')}
    <rect x="0" y="618" width="1600" height="12" fill="#120b07"/>
  </g>

  <g>
    <ellipse cx="560" cy="778" rx="230" ry="20" fill="#060f14" opacity="0.45"/>
    <path d="M330 640 q40 88 108 100 q140 18 282 -8 q28 -2 34 -26 q6 -26 -18 -30 q-180 -22 -326 -42 q-60 -8 -80 6 Z" fill="#5f3a26"/>
    <path d="M352 654 q50 66 108 76 q130 16 256 -10 q-6 16 -20 20 q-150 26 -280 6 q-52 -10 -64 -66 Z" fill="#3d2417"/>
    <path d="M356 646 q180 22 328 40" stroke="#8a5b3f" stroke-width="5" fill="none" opacity="0.7"/>
    <rect x="512" y="676" width="130" height="12" rx="5" fill="#7a4a30"/>
    <path d="M452 660 q-30 -50 30 -62 l14 10 q-34 10 -16 50 Z" fill="#8a5b3f"/>
    <path d="M690 720 q120 10 180 -10" stroke="#3d2417" stroke-width="8" fill="none" opacity="0.6"/>
  </g>

  <g>
    <rect x="880" y="286" width="14" height="380" rx="6" fill="${C.wood}"/>
    <rect x="1064" y="286" width="14" height="380" rx="6" fill="${C.wood}"/>
    <rect x="866" y="286" width="212" height="12" rx="5" fill="${C.woodHi}"/>
    <path d="M888 300 L1058 646 M1060 300 L888 646" stroke="#8f7b58" stroke-width="4" opacity="0.8"/>
    <path d="M888 380 L1058 646 M1060 380 L888 646" stroke="#8f7b58" stroke-width="4" opacity="0.6"/>
    <path d="M888 460 L1020 646 M1060 460 L926 646" stroke="#8f7b58" stroke-width="3" opacity="0.5"/>
    <path d="M888 300 L1058 380 M1060 300 L888 380 M888 380 L1058 460 M1060 380 L888 460" stroke="#b9a67f" stroke-width="3" opacity="0.55"/>
    <circle cx="902" cy="452" r="13" fill="${C.coral}" opacity="0.85"/>
    <circle cx="1038" cy="524" r="11" fill="${C.amber}" opacity="0.85"/>
    <g transform="translate(1014 560) rotate(28)">
      <path d="M0 0 l22 10 l-6 18 l-20 -8 Z" fill="#bfe6de" opacity="0.55" stroke="#e8fff9" stroke-width="1.5"/>
    </g>
  </g>

  <g>
    <rect x="1404" y="240" width="26" height="470" rx="6" fill="${C.wood}"/>
    <rect x="1352" y="286" width="130" height="14" rx="5" fill="${C.woodHi}"/>
    <path d="M1400 300 v42" stroke="${C.brass}" stroke-width="5"/>
    <path d="M1400 342 q-30 8 -30 32 q0 30 30 38 q30 -8 30 -38 q0 -24 -30 -32 Z" fill="${C.brass}"/>
    <path d="M1400 412 q10 12 0 20" stroke="${C.brassHi}" stroke-width="4" fill="none"/>
    <circle cx="1400" cy="428" r="7" fill="${C.brassHi}"/>
    ${lantern(1450, 214, 1.05, p)}
  </g>

  <g transform="translate(1230 690)">${rabbitFigure(0, 0, 1.05)}</g>

  <g transform="translate(80 700)">
    <rect x="0" y="0" width="120" height="90" rx="5" fill="#6b4530"/>
    <rect x="8" y="10" width="104" height="8" fill="#8a5b3f"/>
    <rect x="0" y="0" width="10" height="90" fill="#4a2f22"/>
    <rect x="96" y="-40" width="90" height="130" rx="5" fill="#5c3b28"/>
    <rect x="104" y="-30" width="74" height="10" fill="#7a5136"/>
  </g>

  <g>
    <circle cx="760" cy="600" r="26" fill="${C.coral}"/>
    <path d="M760 574 v52" stroke="${C.cream}" stroke-width="5" opacity="0.6"/>
    <path d="M734 600 h52" stroke="${C.cream}" stroke-width="5" opacity="0.35"/>
  </g>

  <rect width="1600" height="900" fill="url(#${p}-vig)" opacity="0.5"/>
  ${fogBand(p, 420, 470, 380, 40, 0, 0.16)}
  ${fogBand(p, 900, 500, 420, 46, -12, 0.13)}
  ${fogBand(p, 1350, 560, 340, 38, -22, 0.11)}
  ${grain(p, true)}`;
}

/* ------------------------------------------------------------------ */
/* Title & ending                                                      */
/* ------------------------------------------------------------------ */

function titleScene(): string {
  const p = 'title';
  return `${defsBase(p)}${grainDefs(p)}
  <defs>
    <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#071a24"/><stop offset="58%" stop-color="#0f3342"/><stop offset="100%" stop-color="#1b5361"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#${p}-sky)"/>
  <circle cx="1240" cy="200" r="86" fill="#f4ead2" opacity="0.9"/>
  <circle cx="1240" cy="200" r="250" fill="url(#${p}-cool)" opacity="0.5"/>
  ${Array.from({ length: 26 }, (_, i) => `<circle cx="${(hash(i) * 1600).toFixed(1)}" cy="${(hash(i + 70) * 460).toFixed(1)}" r="${(hash(i + 5) * 2 + 0.7).toFixed(1)}" fill="${C.cream}" opacity="${(hash(i + 8) * 0.6 + 0.15).toFixed(2)}"/>`).join('')}

  <g>
    <path d="M1080 900 L1110 380 L1170 300 L1270 300 L1330 380 L1360 900 Z" fill="#0a2029"/>
    <path d="M1140 300 h100 l-14 -60 h-72 Z" fill="#0b2530"/>
    <path d="M1160 240 h60 l-10 -46 h-40 Z" fill="#0a2029"/>
    <rect x="1180" y="212" width="20" height="26" fill="#0a2029"/>
    <rect x="1118" y="500" width="30" height="40" rx="4" fill="${C.amber}" opacity="0.55"/>
    ${glow(p, 1133, 520, 120, 'warm', 0.5)}
    <path d="M1140 410 h100" stroke="#081a21" stroke-width="10" opacity="0.6"/>
    <path d="M1133 620 h114" stroke="#081a21" stroke-width="10" opacity="0.6"/>
  </g>

  <g>
    <path d="M900 900 L930 470 L980 420 L1080 470 L1110 900 Z" fill="#0a232d"/>
    <path d="M960 700 h80 v26 h-80 Z" fill="${C.ink}" opacity="0.6"/>
  </g>

  <g>
    ${Array.from({ length: 8 }, (_, i) => {
      const x = 120 + i * 130 - hash(i) * 40;
      const h = 70 + hash(i + 3) * 90;
      return `<g transform="translate(${x.toFixed(1)} 690)"><rect x="-60" y="${(-h).toFixed(1)}" width="120" height="${h.toFixed(1)}" fill="#0b222b"/><path d="M-70 ${(-h).toFixed(1)} L0 ${(-h - 40).toFixed(1)} L70 ${(-h).toFixed(1)} Z" fill="#0a1e27"/><rect x="-12" y="${(-h + 22).toFixed(1)}" width="24" height="26" fill="${C.amber}" opacity="${i % 3 === 0 ? 0.5 : 0.12}"/></g>`;
    }).join('')}
  </g>
  <rect x="0" y="690" width="1600" height="210" fill="#081c25"/>

  <g>
    <rect x="0" y="700" width="1600" height="200" fill="#2a1c14" opacity="0.95"/>
    ${Array.from({ length: 8 }, (_, i) => `<rect x="0" y="${(700 + i * 26).toFixed(1)}" width="1600" height="22" fill="${i % 2 === 0 ? '#33231a' : '#2c1e16'}"/>`).join('')}
    <rect x="0" y="700" width="1600" height="10" fill="#120b07"/>
    <rect x="120" y="640" width="24" height="220" rx="8" fill="${C.wood}"/>
    <rect x="360" y="640" width="24" height="220" rx="8" fill="${C.wood}"/>
    <path d="M132 660 q110 -24 226 6" stroke="#a3906a" stroke-width="7" fill="none"/>
  </g>

  <g transform="translate(600 738) rotate(6)">
    <ellipse cx="80" cy="0" rx="120" ry="12" fill="#060f14" opacity="0.4"/>
    <path d="M0 0 q80 -26 160 0 q-70 18 -160 0 Z" fill="#4a2f22"/>
  </g>

  ${fogBand(p, 500, 560, 420, 46, 0, 0.16)}
  ${fogBand(p, 1050, 620, 480, 52, -14, 0.13)}
  ${fogBand(p, 760, 470, 300, 30, -7, 0.1)}
  <rect width="1600" height="900" fill="url(#${p}-vig)" opacity="0.55"/>
  ${grain(p, true)}`;
}

function endingScene(): string {
  const p = 'ending';
  return `${defsBase(p)}${grainDefs(p)}
  <defs>
    <linearGradient id="${p}-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#123a4a"/><stop offset="60%" stop-color="#2a6a74"/><stop offset="100%" stop-color="#f0b878"/>
    </linearGradient>
    <clipPath id="${p}-win"><path d="M600 720 L600 340 C600 200 720 110 860 110 C1000 110 1120 200 1120 340 L1120 720 Z"/></clipPath>
    <radialGradient id="${p}-beam" cx="0%" cy="50%" r="100%">
      <stop offset="0%" stop-color="#ffe6b0" stop-opacity="0.85"/><stop offset="55%" stop-color="#ffd489" stop-opacity="0.35"/><stop offset="100%" stop-color="#ffd489" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#${p}-sky)" opacity="0.85"/>
  ${stoneWall(-40, -20, 1700, 760, 2)}
  <g clip-path="url(#${p}-win)">
    <rect x="580" y="90" width="560" height="650" fill="#ffd489" opacity="0.35"/>
    <path d="M580 380 L1140 220 L1140 420 L580 560 Z" fill="url(#${p}-beam)"/>
    <rect x="580" y="520" width="560" height="210" fill="#2f7381" opacity="0.7"/>
    ${fogBand(p, 880, 500, 260, 26, -4, 0.16)}
    <g transform="translate(960 560)">
      <path d="M0 0 l18 -160 l26 0 l18 160 Z" fill="#0c2731" opacity="0.8"/>
      <circle cx="31" cy="-150" r="8" fill="${C.amber}"/>
      <circle cx="31" cy="-150" r="36" fill="url(#${p}-warm)" opacity="0.8"/>
    </g>
  </g>
  <path d="M600 720 L600 340 C600 200 720 110 860 110 C1000 110 1120 200 1120 340 L1120 720 Z" fill="none" stroke="${C.stoneHi}" stroke-width="18"/>
  <rect x="852" y="110" width="16" height="610" fill="${C.woodLo}" opacity="0.8"/>
  <rect x="600" y="380" width="520" height="12" fill="${C.woodLo}" opacity="0.8"/>
  <rect x="560" y="716" width="600" height="26" rx="6" fill="${C.stoneHi}"/>

  <g transform="translate(330 640)">
    ${glow(p, 0, -30, 320, 'warm', 0.55)}
    <ellipse cx="0" cy="150" rx="170" ry="24" fill="${C.ink}" opacity="0.35"/>
    <ellipse cx="0" cy="132" rx="120" ry="20" fill="${C.brass}"/>
    <path d="M-40 60 h80 l14 70 h-108 Z" fill="${C.brass}"/>
    <ellipse cx="0" cy="58" rx="86" ry="20" fill="${C.brassHi}"/>
    <path d="M0 -78 l16 44 l46 4 l-36 30 l12 46 l-38 -26 l-38 26 l12 -46 l-36 -30 l46 -4 Z" fill="#ffe1a1"/>
    <circle cx="0" cy="0" r="26" fill="#fff4d6"/>
    <circle cx="0" cy="0" r="150" fill="url(#${p}-warm)" opacity="0.9"/>
  </g>

  <g transform="translate(1010 742)">
    <g transform="translate(-260 0)">${owlFigure(0, 0, 0.72, { scarf: '#7fd6c2' })}</g>
    <g transform="translate(0 0)">${raccoonFigure(0, 0, 0.72)}</g>
    <g transform="translate(250 10)">${rabbitFigure(0, 0, 0.72)}</g>
  </g>

  <rect width="1600" height="900" fill="url(#${p}-vig)" opacity="0.45"/>
  ${fogBand(p, 500, 800, 360, 34, -5, 0.06)}
  ${grain(p, true)}`;
}

/* ------------------------------------------------------------------ */
/* Public API                                                          */
/* ------------------------------------------------------------------ */

export function sceneSvg(id: SceneId): string {
  switch (id) {
    case 'lighthouse':
      return `<svg class="scene-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${lighthouse(id)}</svg>`;
    case 'bookshop':
      return `<svg class="scene-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${bookshop(id)}</svg>`;
    case 'workshop':
      return `<svg class="scene-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${workshop(id)}</svg>`;
    case 'harbor':
      return `<svg class="scene-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${harbor(id)}</svg>`;
  }
}

export function titleArt(): string {
  return `<svg class="scene-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${titleScene()}</svg>`;
}

export function endingArt(): string {
  return `<svg class="scene-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${endingScene()}</svg>`;
}

export function portraitSvg(kind: 'owl' | 'raccoon' | 'rabbit'): string {
  const p = `portrait-${kind}`;
  const figure =
    kind === 'owl'
      ? `<g transform="translate(300 470)">${owlFigure(0, 0, 1.45)}</g>`
      : kind === 'raccoon'
        ? `<g transform="translate(300 470)">${raccoonFigure(0, 0, 1.45)}</g>`
        : `<g transform="translate(300 470)">${rabbitFigure(0, 0, 1.45)}</g>`;
  const bg =
    kind === 'owl'
      ? `<rect width="600" height="600" fill="#112f3a"/>${bookshelf(0, 40, 600, 500, 3, 12)}`
      : kind === 'raccoon'
        ? `<rect width="600" height="600" fill="#12323d"/>${gear(120, 130, 70, 12, '#2c4a4f', '#0d2832')}${gear(470, 210, 46, 10, '#2c4a4f', '#0d2832')}${gear(470, 470, 90, 12, '#274348', '#0d2832')}`
        : `<rect width="600" height="600" fill="#0f2f3c"/><circle cx="440" cy="150" r="72" fill="#f4ead2" opacity="0.5"/><circle cx="440" cy="150" r="160" fill="url(#${p}-cool)" opacity="0.6"/>${fogBand(p, 300, 430, 300, 40, 0, 0.14)}`;
  return `<svg class="scene-svg portrait-svg" viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    ${defsBase(p)}${grainDefs(p)}
    ${bg}
    ${glow(p, 300, 300, 340, 'warm', 0.35)}
    ${figure}
    <rect width="600" height="600" fill="url(#${p}-vig)" opacity="0.5"/>
    <rect x="10" y="10" width="580" height="580" rx="18" fill="none" stroke="#e8d7ae" stroke-opacity="0.35" stroke-width="3"/>
  </svg>`;
}

/** Small decorative icons drawn in the same language as the scenes. */
export function icon(name: 'clue' | 'book' | 'sound' | 'mute' | 'back' | 'map' | 'lock' | 'check' | 'spark' | 'review'): string {
  switch (name) {
    case 'clue':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5 L21 21" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`;
    case 'book':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5q4-2 8 0v14q-4-2-8 0Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 5.5q4-2 8 0v14q-4-2-8 0Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`;
    case 'sound':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4Z" fill="currentColor"/><path d="M16 8.5q2.5 3.5 0 7M19 6q4 6 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
    case 'mute':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4Z" fill="currentColor"/><path d="M16 9l6 6M22 9l-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
    case 'back':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    case 'map':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="1.6" opacity="0.7"/></svg>`;
    case 'lock':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 10V8a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
    case 'check':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    case 'spark':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.2 6.2L20 10l-5.8 1.8L12 18l-2.2-6.2L4 10l5.8-1.8Z" fill="currentColor"/><circle cx="19" cy="18" r="1.6" fill="currentColor"/></svg>`;
    case 'review':
      return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M4 12h10M4 19h7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M17 15.5l2.5 2.5L23 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
}
