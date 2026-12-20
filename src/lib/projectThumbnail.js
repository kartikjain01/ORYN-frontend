const TYPE_PALETTES = {
  'Voice Clone': { hues: [210, 240], accent: [260, 280] },
  'TTS':         { hues: [255, 285], accent: [310, 330] },
  'Speech to Text': { hues: [170, 195], accent: [140, 160] },
  'Voice Editor': { hues: [190, 215], accent: [230, 250] },
  'Captions':    { hues: [25, 45],   accent: [340, 360] },
  'Video':       { hues: [190, 215], accent: [230, 250] },
};

const TYPE_MOTIFS = {
  'Voice Clone': (o) => {
    const y = 150, w = 0.15;
    let d = `M 60 ${y}`;
    for (let x = 60; x <= 340; x += 4) {
      const a = (30 + (o % 20)) * Math.sin((x - 60) * w + o * 0.5) * Math.cos((x - 60) * w * 0.3);
      d += ` L ${x} ${y + a}`;
    }
    const d2 = d.replace(/150/g, '148');
    return `<path d="${d}" fill="none" stroke="rgba(255,255,255,0.13)" stroke-width="3" stroke-linecap="round"/>
<path d="${d2}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="5" stroke-linecap="round"/>`;
  },
  'TTS': (o) => {
    const bars = 16;
    const gap = 240 / bars;
    let svg = '';
    for (let i = 0; i < bars; i++) {
      const h = 15 + ((o * (i + 1) * 7) % 60);
      const x = 80 + i * gap;
      svg += `<rect x="${x}" y="${150 - h / 2}" width="${gap * 0.55}" height="${h}" rx="${gap * 0.25}" fill="rgba(255,255,255,0.1)"/>`;
    }
    return svg;
  },
  'Speech to Text': (o) => {
    let svg = '';
    const lines = 4 + (o % 3);
    for (let i = 0; i < lines; i++) {
      const y = 100 + i * 28;
      const w = 120 + ((o * (i + 3) * 13) % 140);
      svg += `<rect x="${140 - w / 2 + 60}" y="${y}" width="${w}" height="${6}" rx="3" fill="rgba(255,255,255,${i === 1 ? 0.15 : 0.08})"/>`;
    }
    svg += `<rect x="100" y="${100 + 1 * 28 + 10}" width="2" height="14" rx="1" fill="rgba(255,255,255,0.25)">
<animate attributeName="opacity" values="1;0;1" dur="1.2s" repeatCount="indefinite"/></rect>`;
    return svg;
  },
  'Voice Editor': (o) => {
    let svg = '';
    const bars = 40;
    for (let i = 0; i < bars; i++) {
      const h = 8 + ((o * (i + 1) * 11) % 50);
      const x = 50 + i * (300 / bars);
      svg += `<rect x="${x}" y="${155 - h / 2}" width="${300 / bars * 0.6}" height="${h}" fill="rgba(255,255,255,${i > bars * 0.3 && i < bars * 0.7 ? 0.14 : 0.07})"/>`;
    }
    svg += `<line x1="200" y1="90" x2="200" y2="210" stroke="rgba(255,255,255,0.25)" stroke-width="1.5" stroke-dasharray="4,3"/>`;
    return svg;
  },
  'Captions': (o) => {
    let svg = '';
    svg += `<rect x="80" y="190" width="240" height="50" rx="8" fill="rgba(0,0,0,0.2)"/>`;
    const w1 = 60 + (o % 50), w2 = 40 + ((o * 7) % 60), w3 = 50 + ((o * 3) % 40);
    svg += `<rect x="95" y="203" width="${w1}" height="${8}" rx="4" fill="rgba(255,255,255,0.35)"/>`;
    svg += `<rect x="${100 + w1}" y="203" width="${w2}" height="${8}" rx="4" fill="rgba(255,255,255,0.2)"/>`;
    svg += `<rect x="95" y="218" width="${w3}" height="${8}" rx="4" fill="rgba(255,255,255,0.2)"/>`;
    svg += `<polygon points="185,120 215,140 185,160" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>`;
    return svg;
  },
  'Video': (o) => {
    let svg = '';
    svg += `<polygon points="185,120 215,140 185,160" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.2)" stroke-width="1.5"/>`;
    return svg;
  },
};

function hash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function pick(h, min, max) {
  return min + (h % (max - min + 1));
}

export function generateProjectThumbnail(name = '', tag = '', id = '') {
  const seed = hash(id || name || 'default');
  const seed2 = hash(name + tag);
  const seed3 = hash(name + id);

  const palette = TYPE_PALETTES[tag] || { hues: [200, 230], accent: [240, 260] };
  const h1 = pick(seed, palette.hues[0], palette.hues[1]);
  const h2 = pick(seed2, palette.hues[0], palette.hues[1]);
  const h3 = pick(seed3, palette.accent[0], palette.accent[1]);

  const s1 = pick(seed2, 60, 80);
  const s2 = pick(seed, 55, 75);
  const l1 = pick(seed2, 30, 42);
  const l2 = pick(seed, 38, 50);
  const l3 = pick(seed3, 35, 48);

  const bx1 = pick(seed, 20, 60);
  const by1 = pick(seed2, 20, 50);
  const bx2 = pick(seed3, 50, 90);
  const by2 = pick(seed, 50, 90);
  const bx3 = pick(seed2, 10, 40);
  const by3 = pick(seed3, 60, 95);

  const motifFn = TYPE_MOTIFS[tag] || TYPE_MOTIFS['Video'];
  const motif = motifFn(seed);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">
<defs>
<radialGradient id="a" cx="${bx1}%" cy="${by1}%" r="70%"><stop offset="0%" stop-color="hsl(${h1},${s1}%,${l1}%)"/><stop offset="100%" stop-color="transparent"/></radialGradient>
<radialGradient id="b" cx="${bx2}%" cy="${by2}%" r="65%"><stop offset="0%" stop-color="hsl(${h2},${s2}%,${l2}%)"/><stop offset="100%" stop-color="transparent"/></radialGradient>
<radialGradient id="c" cx="${bx3}%" cy="${by3}%" r="55%"><stop offset="0%" stop-color="hsl(${h3},${s1}%,${l3}%)"/><stop offset="100%" stop-color="transparent"/></radialGradient>
</defs>
<rect width="400" height="300" fill="hsl(${h1},${s1}%,${l1 - 10}%)"/>
<rect width="400" height="300" fill="url(#a)"/>
<rect width="400" height="300" fill="url(#b)" opacity="0.8"/>
<rect width="400" height="300" fill="url(#c)" opacity="0.6"/>
${motif}
</svg>`;

  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
