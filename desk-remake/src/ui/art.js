// Dessins holographiques des objets, en SVG filaire (viewBox 200 x 200).
// Chaque dessin utilise currentColor : la couleur de l'époque.

const F = 'fill="currentColor" fill-opacity=".12"';
const f2 = 'fill="currentColor" fill-opacity=".28"';

const ART = {
  badge: `
    <path d="M82 22h36l-6 38H88z" ${F}/>
    <rect x="48" y="58" width="104" height="126" rx="14" ${F}/>
    <rect x="78" y="66" width="44" height="8" rx="4"/>
    <circle cx="100" cy="108" r="20"/>
    <path d="M86 112q14 14 28 0M92 102h2M106 102h2"/>
    <path d="M64 146h72M64 160h52M64 172h30" stroke-dasharray="3 4"/>
    <circle cx="132" cy="166" r="9" ${f2}/>`,
  notebook: `
    <rect x="46" y="28" width="112" height="148" rx="6" ${F}/>
    <path d="M46 28v148" stroke-width="5"/>
    ${[48, 64, 80, 96, 112, 128, 144, 160].map((y) => `<circle cx="46" cy="${y}" r="4"/>`).join('')}
    <path d="M66 54h70M66 70h56M66 86h74M66 102h40M66 118h66M66 134h50"/>
    <path d="M108 96l40 14-6 6z" ${f2}/>
    <path d="M70 150q12-10 24 0t24 0"/>`,
  modem: `
    <rect x="34" y="78" width="132" height="70" rx="8" ${F}/>
    <path d="M58 78V34M142 78V40"/>
    <circle cx="58" cy="30" r="4"/><circle cx="142" cy="36" r="4"/>
    ${[50, 66, 82, 98].map((x) => `<circle cx="${x}" cy="128" r="4" ${f2}/>`).join('')}
    <circle cx="44" cy="88" r="3"/><circle cx="156" cy="88" r="3"/><circle cx="44" cy="138" r="3"/><circle cx="156" cy="138" r="3"/>
    <path d="M114 104h36M114 116h28"/>
    <path d="M80 60q20-18 40 0M88 66q12-10 24 0"/>`,
  tile: `
    <path d="M30 120l70-40 70 40-70 40z" ${F}/>
    <path d="M30 120v14l70 40 70-40v-14"/>
    <path d="M53 107l70 40M77 93l70 40M53 133l70-40M77 147l70-40" stroke-opacity=".6"/>
    <circle cx="150" cy="44" r="14" ${f2}/>
    <path d="M150 20v-8M150 76v-8M126 44h-8M182 44h-8M133 27l-6-6M167 61l6 6M167 27l6-6M133 61l-6 6"/>`,
  meter: `
    <rect x="36" y="36" width="128" height="128" rx="18" ${F}/>
    <path d="M58 122a48 48 0 0 1 84 0" stroke-width="6" stroke-opacity=".35"/>
    <path d="M58 122a48 48 0 0 1 42-38" stroke-width="6"/>
    <path d="M100 124L126 82" stroke-width="3"/>
    <circle cx="100" cy="124" r="7" ${f2}/>
    <path d="M70 146h60"/><path d="M76 146v6M100 146v6M124 146v6"/>`,
  battery: `
    <rect x="40" y="56" width="112" height="88" rx="10" ${F}/>
    <rect x="152" y="84" width="12" height="32" rx="3"/>
    <rect x="52" y="68" width="22" height="64" rx="3" ${f2}/>
    <rect x="80" y="68" width="22" height="64" rx="3" ${f2}/>
    <rect x="108" y="68" width="22" height="64" rx="3" ${F}/>
    <path d="M96 30l-14 18h16l-10 18" stroke-width="3"/>
    <path d="M40 166h112" stroke-dasharray="2 5"/>`,
  brick: `
    <path d="M34 92l66-30 66 30v54l-66 30-66-30z" ${F}/>
    <path d="M34 92l66 30 66-30M100 122v54"/>
    <path d="M48 104q10-8 20 2t22 0M110 140q14-10 24 0t22-6M52 140q10 6 18-2" stroke-opacity=".7"/>
    <path d="M100 62q-6-24 10-34M100 62q12-16 30-14" />
    <circle cx="112" cy="26" r="4" ${f2}/><circle cx="132" cy="48" r="4" ${f2}/>`,
  sensor: `
    <path d="M100 30v20"/>
    <rect x="62" y="50" width="76" height="100" rx="38" ${F}/>
    <path d="M70 80h60M70 100h60M70 120h60" stroke-opacity=".6"/>
    <circle cx="100" cy="100" r="10" ${f2}/>
    <path d="M150 70q18 30 0 60M162 60q26 40 0 80M50 70q-18 30 0 60M38 60q-26 40 0 80" stroke-opacity=".7"/>
    <path d="M100 150v24M84 176h32"/>`,
  map: `
    <path d="M30 46l46-14 48 14 46-14v122l-46 14-48-14-46 14z" ${F}/>
    <path d="M76 32v122M124 46v122"/>
    <path d="M44 130q30-40 56-30t56-50" stroke-width="5" stroke-opacity=".9"/>
    ${[[52, 112], [70, 128], [98, 96], [120, 84], [146, 60]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" ${f2}/>`).join('')}
    <path d="M150 140l-8 14h16z"/>`,
  drone: `
    <path d="M100 70c40 0 70 20 80 40-30-6-50 0-80 30-30-30-50-36-80-30 10-20 40-40 80-40z" ${F}/>
    <path d="M100 140v30M100 170l-10 10M100 170l10 10"/>
    <circle cx="86" cy="96" r="5" ${f2}/><circle cx="114" cy="96" r="5" ${f2}/>
    <path d="M30 168q10-8 20 0t20 0t20 0M110 168q10-8 20 0t20 0t20 0" stroke-opacity=".5"/>
    <path d="M60 40q40-20 80 0" stroke-dasharray="3 5"/>`,
  net: `
    <path d="M30 40q70 30 140 0v110q-70 30-140 0z" ${F}/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${42 + i * 23} 46q-6 60 0 116" stroke-opacity=".7"/>`).join('')}
    ${[0, 1, 2, 3, 4].map((i) => `<path d="M30 ${64 + i * 20}q70 26 140 0" stroke-opacity=".7"/>`).join('')}
    <path d="M30 104q70 26 140 0" stroke-width="4" stroke="#ff5a5a"/>`,
  wave: `
    <path d="M100 30v54"/><circle cx="100" cy="96" r="14" ${f2}/>
    <path d="M86 110l-10 40h48l-10-40" ${F}/>
    <path d="M20 170q10-30 20 0t20 0t20-40t20 40t20 0t20-30t20 30t20 0t20-16" stroke-width="2.5"/>
    <path d="M140 70q14 26 0 52M154 60q22 36 0 72M60 70q-14 26 0 52M46 60q-22 36 0 72" stroke-opacity=".6"/>`,
  prosthesis: `
    <path d="M72 180v-52q-14-8-14-30V70q0-8 8-8t8 8v24V44q0-8 8-8t8 8v48V36q0-8 8-8t8 8v56V44q0-8 8-8t8 8v62l12-16q6-8 13-2t1 14l-27 38v42z" ${F}/>
    <path d="M74 94h6M90 92h6M106 92h6M122 100h6" stroke-opacity=".6"/>
    <circle cx="100" cy="140" r="8" ${f2}/>
    <path d="M78 158h44" stroke-dasharray="3 4"/>`,
  patch: `
    <rect x="40" y="70" width="120" height="60" rx="30" ${F}/>
    <rect x="72" y="80" width="56" height="40" rx="8" ${f2}/>
    ${[0, 1, 2, 3].map((i) => `<circle cx="${84 + i * 11}" cy="100" r="3.5"/>`).join('')}
    <path d="M54 92v16M146 92v16" stroke-opacity=".6"/>
    <path d="M40 160h24l8-16 10 30 10-40 10 26h58" stroke-width="2.5"/>`,
  glasses: `
    <rect x="28" y="80" width="62" height="46" rx="20" ${F}/>
    <rect x="110" y="80" width="62" height="46" rx="20" ${F}/>
    <path d="M90 96q10-8 20 0M28 92l-12-6M172 92l12-6"/>
    <path d="M38 112h40M120 112h34" stroke-opacity=".8"/>
    <path d="M38 102h26M120 102h42" stroke-opacity=".5"/>
    <path d="M60 48q20-12 40 0t40 0" stroke-dasharray="3 4"/>
    <text x="100" y="158" text-anchor="middle" font-size="15" fill="currentColor" stroke="none" font-family="monospace">annyeong → olá</text>`,
  debris: `
    <path d="M58 54l70-14 26 46-20 62-72 6-22-50z" ${F}/>
    <path d="M70 66l56-10M66 90l76-12M62 114l82-12M74 138l60-8M92 50l10 98M118 46l14 100" stroke-opacity=".55"/>
    <path d="M30 30l18 18M170 170l-18-18M172 34l-14 12" stroke-dasharray="2 4"/>
    <circle cx="160" cy="44" r="3" ${f2}/><circle cx="36" cy="160" r="4" ${f2}/>`,
  antenna: `
    <path d="M100 100l-34 76M100 100l34 76M80 146h40"/>
    <path d="M100 100L60 40M100 100l40-60M100 100V28" />
    <path d="M52 52l16-16M132 36l16 16M88 32h24" stroke-width="4"/>
    <circle cx="100" cy="100" r="8" ${f2}/>
    <path d="M146 80q16 20 0 40M160 70q26 30 0 60" stroke-opacity=".6"/>
    <circle cx="168" cy="30" r="3" ${f2}/>`,
  watch: `
    <rect x="76" y="20" width="48" height="36" rx="6" ${F}/><rect x="76" y="144" width="48" height="36" rx="6" ${F}/>
    <circle cx="100" cy="100" r="46" ${F}/>
    <circle cx="100" cy="100" r="38" stroke-opacity=".5"/>
    <path d="M100 100V72M100 100l20 12" stroke-width="3"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => { const a = (i * Math.PI) / 6; return `<path d="M${100 + Math.sin(a) * 34} ${100 - Math.cos(a) * 34}L${100 + Math.sin(a) * 40} ${100 - Math.cos(a) * 40}"/>`; }).join('')}
    <path d="M146 100h8"/>`,
  regolith: `
    <path d="M40 110l30-50h60l30 50-30 50H70z" ${F}/>
    <path d="M70 60l30 50 30-50M40 110h120M70 160l30-50 30 50" stroke-opacity=".55"/>
    ${[[60, 92], [134, 128], [96, 140], [112, 80], [80, 124]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" ${f2}/>`).join('')}
    <circle cx="160" cy="40" r="16" stroke-dasharray="4 3"/>`,
  seed: `
    <ellipse cx="100" cy="128" rx="26" ry="34" ${F}/>
    <path d="M100 96q-4 30 0 64" stroke-opacity=".6"/>
    <path d="M100 94q0-30 10-50M110 44q24-10 36 6-18 12-36-6zM104 64q-24-12-36 2 18 12 36-2z" ${f2}/>
    <circle cx="100" cy="128" r="56" stroke-dasharray="2 6"/>
    <circle cx="44" cy="44" r="12"/><path d="M38 42q6-6 12 0" stroke-opacity=".6"/>`,
  letter: `
    <rect x="34" y="60" width="132" height="92" rx="4" ${F}/>
    <path d="M34 60l66 52 66-52"/>
    <path d="M34 152l50-42M166 152l-50-42" stroke-opacity=".5"/>
    <circle cx="140" cy="44" r="16" ${f2}/>
    <circle cx="146" cy="40" r="16" fill="var(--bg,#050a12)" stroke="none"/>
    <path d="M56 36q10-8 20 0" stroke-dasharray="2 3"/>`,
  key: `
    <circle cx="66" cy="100" r="30" ${F}/>
    <circle cx="66" cy="100" r="12"/>
    <path d="M96 100h80M150 100v18M164 100v12M136 100v10" stroke-width="5"/>
    <path d="M40 60q26-26 56 0" stroke-dasharray="3 4"/>
    <path d="M110 80h40M110 120h24" stroke-opacity=".5"/>`,
  capsule: `
    <rect x="60" y="34" width="80" height="132" rx="40" ${F}/>
    <path d="M60 96h80M60 104h80"/>
    <rect x="84" y="56" width="32" height="24" rx="4" ${f2}/>
    <path d="M90 124h20M86 136h28M92 148h16" stroke-opacity=".6"/>
    <path d="M30 176h140" stroke-dasharray="6 4"/>
    <text x="100" y="72" text-anchor="middle" font-size="10" fill="currentColor" stroke="none" font-family="monospace">MFP</text>`,
  desk: `
    <path d="M24 110l76-34 76 34-76 34z" ${F}/>
    <path d="M24 110v10l76 34 76-34v-10M100 144v10"/>
    <path d="M60 104l26-12 30 14-26 12z" ${f2}/>
    <path d="M110 92l18-8 22 10-18 8z" ${F}/>
    <path d="M140 60v28M140 60l-16-10M120 46q4-6 10 0" />
    <path d="M44 40h16v40H44zM62 40h10v40H62zM74 44h12v36H74z" stroke-opacity=".7"/>`,
};

export function artSVG(kind, { size = 200, className = 'holo-art' } = {}) {
  const body = ART[kind] || ART.desk;
  return `<svg class="${className}" viewBox="0 0 200 200" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
