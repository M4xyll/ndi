// Les objets rangés dans le tiroir, dessinés en verre gravé.
const svg = (inner) =>
  `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
const F = 'fill="currentColor" fill-opacity=".14"';

export const TOOL_ICONS = {
  // Un rouleau de frise à demi déroulé.
  frise: svg(`<rect x="8" y="18" width="40" height="28" rx="2" ${F}/><path d="M48 14a5 5 0 0 1 0 36"/><ellipse cx="50" cy="32" rx="5" ry="18" ${F}/>
    <path d="M12 32h32"/><circle cx="17" cy="32" r="2.5" fill="currentColor"/><circle cx="27" cy="32" r="2.5" fill="currentColor"/><circle cx="37" cy="32" r="2.5" fill="currentColor"/><path d="M14 40h10M30 24h10" stroke-opacity=".6"/>`),
  // Un plan plié en accordéon.
  plan: svg(`<path d="M8 16l14-5 20 5 14-5v37l-14 5-20-5-14 5z" ${F}/><path d="M22 11v37M42 16v37" stroke-opacity=".6"/><path d="M14 38q8-14 18-8t16-14" stroke-dasharray="2 3"/><circle cx="48" cy="16" r="3" fill="currentColor"/>`),
  // Un carnet à spirale et son stylet.
  carnet: svg(`<rect x="14" y="8" width="34" height="48" rx="3" ${F}/>${[14, 22, 30, 38, 46].map((y) => `<circle cx="14" cy="${y}" r="2"/>`).join('')}<path d="M22 20h18M22 28h14M22 36h18" stroke-opacity=".6"/><path d="M52 12l4 4-18 18-6 2 2-6z" ${F}/>`),
  // Le petit drone-guide.
  guide: svg(`<circle cx="32" cy="30" r="12" ${F}/><circle cx="28" cy="29" r="2" fill="currentColor"/><circle cx="36" cy="29" r="2" fill="currentColor"/><path d="M28 35q4 3 8 0"/><path d="M8 22h12M44 22h12M14 22v4M50 22v4"/><path d="M32 42v8M26 54h12" stroke-opacity=".6"/><ellipse cx="14" cy="20" rx="7" ry="2"/><ellipse cx="50" cy="20" rx="7" ry="2"/>`),
  // Le tournevis des réglages.
  reglages: svg(`<path d="M40 8l16 16-6 6-16-16z" ${F}/><path d="M38 26L14 50a4 4 0 0 1-6-6l24-24"/><path d="M44 14l6 6M40 18l6 6" stroke-opacity=".6"/>`),
  // La carte-clé de sortie.
  sortie: svg(`<rect x="10" y="14" width="44" height="30" rx="4" ${F}/><rect x="16" y="20" width="12" height="9" rx="1.5"/><path d="M16 36h22M34 22h14" stroke-opacity=".6"/><path d="M40 44v10M34 50l6 6 6-6"/>`),
};
