// Textures procédurales : tout est dessiné dans des canvas, rien à télécharger.
import * as THREE from 'three';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function tex(c, { srgb = true, repeat } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

// Grain : une seule tuile de bruit calculée une fois, puis étalée en « overlay ».
// Bien moins cher que de parcourir chaque pixel de chaque texture au chargement.
let _noiseTile = null;
function noiseTile() {
  if (_noiseTile) return _noiseTile;
  const [c, g] = canvas(128, 128);
  const img = g.createImageData(128, 128);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.random() * 255;
    d[i] = d[i + 1] = d[i + 2] = v;
    d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  _noiseTile = c;
  return c;
}

function grain(g, w, h, amount = 14) {
  g.save();
  g.globalAlpha = Math.min(0.5, amount / 90);
  g.globalCompositeOperation = 'overlay';
  g.fillStyle = g.createPattern(noiseTile(), 'repeat');
  g.fillRect(0, 0, w, h);
  g.restore();
}

export function hexToRgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

// Plateau du bureau : graphite brossé, fine grille gravée et filet lumineux.
export function deskTop() {
  const W = 1024;
  const H = 512;
  const [c, g] = canvas(W, H);
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#242b25');
  bg.addColorStop(0.5, '#30372e');
  bg.addColorStop(1, '#1c241f');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  // Brossage horizontal.
  for (let i = 0; i < 1100; i++) {
    const y = Math.random() * H;
    g.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * 0.035})`;
    g.lineWidth = Math.random() * 1.4;
    g.beginPath();
    const x = Math.random() * W;
    g.moveTo(x, y);
    g.lineTo(x + 120 + Math.random() * 500, y + (Math.random() - 0.5) * 2);
    g.stroke();
  }
  // Grille gravée, discrète et neutre (moins « grille cyan » partout).
  g.strokeStyle = 'rgba(150,170,195,0.04)';
  g.lineWidth = 1;
  for (let x = 0; x < W; x += 64) {
    g.beginPath();
    g.moveTo(x + 0.5, 0);
    g.lineTo(x + 0.5, H);
    g.stroke();
  }
  for (let y = 0; y < H; y += 64) {
    g.beginPath();
    g.moveTo(0, y + 0.5);
    g.lineTo(W, y + 0.5);
    g.stroke();
  }
  // Repères de coupe aux intersections.
  g.fillStyle = 'rgba(180,193,166,0.12)';
  for (let x = 128; x < W; x += 256) for (let y = 128; y < H; y += 256) g.fillRect(x - 3, y, 7, 1), g.fillRect(x, y - 3, 1, 7);
  // Filet intérieur.
  g.strokeStyle = 'rgba(170,185,156,0.25)';
  g.lineWidth = 2;
  g.strokeRect(36, 36, W - 72, H - 72);
  g.strokeStyle = 'rgba(170,185,156,0.08)';
  g.strokeRect(48, 48, W - 96, H - 96);
  // Inscription gravée.
  g.font = '600 22px "JetBrains Mono", monospace';
  g.fillStyle = 'rgba(180,193,166,0.22)';
  g.fillText('MFP  —  BUREAU DE CONSULTATION Nº 01', 70, H - 62);
  g.textAlign = 'right';
  g.fillText('MUSÉE DES FUTURS PROCHES', W - 70, H - 62);
  grain(g, W, H, 10);
  return tex(c);
}

// Panneaux muraux avec joints et petites diodes.
export function wallPanels() {
  const [c, g] = canvas(512, 512);
  g.scale(0.5, 0.5);
  g.fillStyle = '#161d19';
  g.fillRect(0, 0, 1024, 1024);
  const cells = 4;
  const s = 1024 / cells;
  for (let i = 0; i < cells; i++)
    for (let j = 0; j < cells; j++) {
      const x = i * s;
      const y = j * s;
      const gr = g.createLinearGradient(x, y, x + s, y + s);
      gr.addColorStop(0, '#29312b');
      gr.addColorStop(1, '#171e1a');
      g.fillStyle = gr;
      g.fillRect(x + 4, y + 4, s - 8, s - 8);
      g.strokeStyle = 'rgba(255,255,255,0.04)';
      g.strokeRect(x + 6.5, y + 6.5, s - 13, s - 13);
      if ((i + j) % 3 === 0) {
        g.fillStyle = 'rgba(170,185,156,0.35)';
        g.fillRect(x + 20, y + s - 22, 18, 3);
      }
    }
  g.fillStyle = '#05070b';
  for (let i = 0; i <= cells; i++) {
    g.fillRect(i * s - 3, 0, 6, 1024);
    g.fillRect(0, i * s - 3, 1024, 6);
  }
  grain(g, 1024, 1024, 8);
  return tex(c, { repeat: [3, 1.5] });
}

export function floorTiles() {
  const [c, g] = canvas(512, 512);
  g.scale(0.5, 0.5);
  g.fillStyle = '#171c19';
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) {
      g.fillStyle = (i + j) % 2 ? '#242a24' : '#1c221d';
      g.fillRect(i * 512 + 3, j * 512 + 3, 506, 506);
    }
  g.strokeStyle = 'rgba(150,164,143,0.12)';
  g.lineWidth = 2;
  g.strokeRect(1, 1, 1022, 1022);
  g.beginPath();
  g.moveTo(512, 0);
  g.lineTo(512, 1024);
  g.moveTo(0, 512);
  g.lineTo(1024, 512);
  g.stroke();
  grain(g, 1024, 1024, 6);
  return tex(c, { repeat: [6, 6] });
}

// Dos en toile, étiquette et cote. Une seule texture par livre.
export function bookSpine(volume) {
  const [c, g] = canvas(128, 512);
  g.fillStyle = '#29332e';
  g.fillRect(0, 0, 128, 512);
  g.fillStyle = hexToRgba(volume.color, 0.22);
  g.fillRect(0, 0, 128, 512);
  g.fillStyle = volume.color;
  g.fillRect(16, 24, 96, 86);
  g.fillStyle = '#222922';
  g.font = '36px Georgia, serif';
  g.textAlign = 'center';
  g.fillText(volume.numeral, 64, 82);
  g.fillStyle = '#ece6d8';
  g.save();
  g.translate(80, 298);
  g.rotate(-Math.PI / 2);
  g.font = '600 38px system-ui, sans-serif';
  g.fillText(String(volume.year), 0, 0);
  g.restore();
  g.save();
  g.translate(38, 298);
  g.rotate(-Math.PI / 2);
  g.font = '400 14px "JetBrains Mono", monospace';
  g.fillStyle = volume.color;
  g.fillText(volume.short, 0, 0);
  g.restore();
  g.fillStyle = volume.color;
  g.fillRect(24, 456, 80, 1);
  g.font = '400 12px "JetBrains Mono", monospace';
  g.fillText('MFP', 64, 482);
  grain(g, 128, 512, 10);
  return tex(c);
}

export function bookCover(color) {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#28312b';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = hexToRgba(color, 0.18);
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = hexToRgba(color, 0.3);
  g.lineWidth = 3;
  g.strokeRect(18, 18, 220, 220);
  g.beginPath();
  g.moveTo(98, 128);
  g.lineTo(158, 128);
  g.stroke();
  grain(g, 256, 256, 14);
  return tex(c);
}

export function pagesTexture() {
  const [c, g] = canvas(64, 256);
  g.fillStyle = '#d9e4ee';
  g.fillRect(0, 0, 64, 256);
  for (let x = 0; x < 64; x += 2) {
    g.fillStyle = `rgba(80,100,130,${Math.random() * 0.25})`;
    g.fillRect(x, 0, 1, 256);
  }
  return tex(c);
}

// Écran du pupitre (mis à jour dans la boucle).
export function makeDynamic(w, h, draw) {
  const [c, g] = canvas(w, h);
  const t = tex(c);
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  t.anisotropy = 1;
  draw(g, w, h, 0);
  return {
    texture: t,
    update(time) {
      draw(g, w, h, time);
      t.needsUpdate = true;
    },
  };
}

export function postLabel() {
  const [c, g] = canvas(512, 256);
  g.fillStyle = '#0d131c';
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = 'rgba(255,190,90,0.7)';
  g.lineWidth = 4;
  g.strokeRect(14, 14, 484, 228);
  g.fillStyle = '#ffd38a';
  g.font = '700 54px "JetBrains Mono", sans-serif';
  g.textAlign = 'center';
  g.fillText('COURRIER', 256, 110);
  g.font = '500 28px "JetBrains Mono", monospace';
  g.fillStyle = 'rgba(255,211,138,0.7)';
  g.fillText('PNEUMATIQUE · Nº 01', 256, 170);
  return tex(c);
}
