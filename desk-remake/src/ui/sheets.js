// Feuilles des années, frise, plan, carnet, réglages, guide et lettres.
import { START_YEAR, END_YEAR, YEAR_RANGE, SHELF_COLUMNS } from '../data/years.js';
import { artSVG } from './art.js';
import { sfx } from '../audio.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pad = (n) => String(n).padStart(2, '0');

// ——— Un livre par année : douze cartes, puis une page par mois ———
export function yearSheet(volume, { years, onOpenYear, startPage = 0 }) {
  const idx = years.indexOf(volume);
  const next = years[idx + 1];
  const prev = years[idx - 1];
  const months = volume.months;
  return {
    id: `volume-${volume.id}`,
    title: volume.title,
    tag: volume.name,
    meta: `${months.length} mois`,
    accent: volume.color,
    width: 960,
    height: 780,
    topInset: 60,
    className: 'sheet-volume',
    motion: 'quiet',
    render(body, api) {
      let page = Math.max(0, Math.min(months.length, startPage));
      body.innerHTML = `
        <div class="pages"><div class="page"></div></div>
        <footer class="pager">
          <button type="button" class="pg-prev" aria-label="Mois précédent">←</button>
          <button type="button" class="pg-index" aria-label="Revenir aux douze mois">Sommaire</button>
          <select class="pg-select" aria-label="Choisir un mois de ${volume.year}">
            <option value="0">Sommaire</option>
            ${months.map((month, i) => `<option value="${i + 1}">${esc(month.name)}</option>`).join('')}
          </select>
          <span class="pg-count" aria-live="polite"></span>
          <button type="button" class="pg-next" aria-label="Mois suivant">→</button>
        </footer>`;
      const pageEl = body.querySelector('.page');
      const select = body.querySelector('.pg-select');
      const count = body.querySelector('.pg-count');

      const cover = () => `
        <div class="volume-cover">
          <div class="volume-num" aria-hidden="true"><span>${volume.year}</span></div>
          <div class="volume-head">
            <h3>${esc(volume.title)}</h3>
            <p class="lead">${esc(volume.intro)}</p>
          </div>
        </div>
        <section class="month-index" aria-label="Les douze mois de ${volume.year}">
          <header class="month-index-head"><h4>Au fil de l’année</h4><span>Janvier — décembre</span></header>
          <ol class="month-cards">
            ${months.map((month, i) => `
              <li><button type="button" class="month-card" data-p="${i + 1}" data-month="${month.id}" aria-label="${esc(month.date)} — ${esc(month.title)}">
                <span class="month-card-date"><small>${pad(month.number)}</small><span>${esc(month.name)}</span></span>
                <span class="month-card-copy"><strong>${esc(month.title)}</strong><span class="month-card-excerpt">${esc(month.summary)}</span></span>
              </button></li>`).join('')}
          </ol>
        </section>
        <nav class="volume-nav" aria-label="Changer d’année">
          ${prev ? `<button type="button" class="volume-link" data-volume="${prev.id}" style="--c:${prev.color}">← ${prev.year}</button>` : '<span></span>'}
          ${next ? `<button type="button" class="volume-link" data-volume="${next.id}" style="--c:${next.color}">${next.year} →</button>` : ''}
        </nav>`;

      const monthPage = (i) => {
        const month = months[i];
        const item = month.object;
        return `
          <article class="month-page" data-month="${month.id}">
            <div class="cartel">
              <p class="kicker">${esc(month.date)}</p>
              <h3>${esc(month.title)}</h3>
              <div class="month-story">${month.paragraphs.map((paragraph) => `<p class="cartel-text">${esc(paragraph)}</p>`).join('')}</div>
              <details class="month-object">
                <summary><span>Pièce d’archive</span> ${esc(item.name)}</summary>
                <div class="archive-detail">
                  <figure class="archive-figure">${artSVG(month.art, { size: 112, className: 'archive-drawing' })}<figcaption>${esc(item.name)}</figcaption></figure>
                  <div><dl class="cartel-meta">
                    <div><dt>Origine</dt><dd>${esc(item.origin)}</dd></div>
                    <div><dt>Matériaux</dt><dd>${esc(item.material)}</dd></div>
                  </dl><p>${esc(item.text)}</p></div>
                </div>
              </details>
              ${month.art === 'wave' ? '<button type="button" class="listen">▶ Écouter une évocation</button>' : ''}
              ${i === months.length - 1 && next ? `<button type="button" class="volume-link next-room" data-volume="${next.id}" style="--c:${next.color}">Année suivante · ${next.year} →</button>` : ''}
            </div>
          </article>`;
      };

      const draw = () => {
        pageEl.innerHTML = page === 0 ? cover() : monthPage(page - 1);
        pageEl.scrollTop = 0;
        select.value = String(page);
        count.textContent = page === 0 ? String(volume.year) : `${page} / ${months.length}`;
        body.querySelector('.pg-index').disabled = page === 0;
        body.querySelector('.pg-prev').disabled = page === 0;
        body.querySelector('.pg-next').disabled = page === months.length;
        api.setMeta(page === 0 ? `${months.length} mois` : months[page - 1].date);
      };

      const turn = (to) => {
        if (!Number.isInteger(to) || to < 0 || to > months.length) return;
        if (to === page) return;
        sfx.pageTurn();
        page = to;
        draw();
      };

      body.addEventListener('click', (e) => {
        const card = e.target.closest('[data-p]');
        if (card) return turn(Number(card.dataset.p));
        if (e.target.closest('.pg-index')) return turn(0);
        if (e.target.closest('.pg-prev')) return turn(page - 1);
        if (e.target.closest('.pg-next')) return turn(page + 1);
        if (e.target.closest('.listen')) return sfx.whale();
        const link = e.target.closest('[data-volume]');
        if (link) {
          sfx.click();
          onOpenYear(years.find((year) => year.id === link.dataset.volume));
        }
      });
      select.addEventListener('change', () => turn(Number(select.value)));
      api.win.el.addEventListener('keydown', (e) => {
        if (e.target.closest('input, textarea, select')) return;
        if (e.key === 'ArrowRight' || e.key === 'PageDown') {
          e.preventDefault();
          turn(page + 1);
        } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault();
          turn(page - 1);
        }
      });
      api.win.turn = turn;
      draw();
    },
  };
}

// ——— Frise chronologique ———
export function timelineSheet(years, { onOpenYear }) {
  return {
    id: 'frise',
    title: 'Frise des vingt années',
    tag: 'Index',
    meta: YEAR_RANGE,
    accent: '#b6c8ad',
    width: 1040,
    height: 520,
    className: 'sheet-timeline',
    render(body) {
      body.innerHTML = `
        <p class="lead small">De ${START_YEAR} à ${END_YEAR}, un livre par année. Choisissez-en un pour le feuilleter.</p>
        <div class="tl-scroll" tabindex="0" role="region" aria-label="Les vingt années de ${START_YEAR} à ${END_YEAR}"><div class="tl">
          <div class="tl-axis">
            ${years.map((volume, i) => `<span class="tl-tick" style="left:${((i + 0.5) / years.length) * 100}%">${volume.year}</span>`).join('')}
          </div>
          <div class="tl-years">
            ${years
              .map((e, i) => {
                return `<button type="button" class="tl-volume" data-volume="${e.id}" aria-label="${esc(e.period)}, ${esc(e.title)}" style="--c:${e.color};left:calc(${(i / years.length) * 100}% + 2px);width:calc(${100 / years.length}% - 4px);--row:${i % 2}">
                  <span class="tl-num">${e.year}</span><span class="tl-name">${esc(e.short)}</span><span class="tl-y">${e.months.length} mois</span></button>`;
              })
              .join('')}
          </div>
        </div></div>
        <div class="tl-detail"><p>Choisissez une année.</p></div>`;
      const detail = body.querySelector('.tl-detail');
      body.querySelectorAll('.tl-volume').forEach((b) => {
        const e = years.find((x) => x.id === b.dataset.volume);
        const showDetail = () => {
          sfx.hover();
          detail.style.setProperty('--c', e.color);
          detail.innerHTML = `<div class="tl-d-art">${artSVG(e.objects[0].art, { size: 84 })}</div><div><p class="kicker">${esc(e.period)}</p><h3>${esc(e.title)}</h3><p>${esc(e.intro)}</p></div>`;
        };
        b.addEventListener('pointerenter', showDetail);
        b.addEventListener('focus', showDetail);
        b.addEventListener('click', () => {
          sfx.click();
          onOpenYear(e);
        });
      });
    },
  };
}

// ——— Le plan reprend les deux rangées du rayonnage ———
export function planSheet(years, { onOpenYear }) {
  const books = years.map((volume, i) => ({ volume, x: 68 + (i % SHELF_COLUMNS) * 96, y: 112 + Math.floor(i / SHELF_COLUMNS) * 112 }));
  return {
    id: 'plan',
    title: 'Plan du rayonnage',
    tag: 'Orientation',
    meta: YEAR_RANGE,
    accent: '#b6c8ad',
    width: 1040,
    height: 560,
    className: 'sheet-plan',
    render(body) {
      body.innerHTML = `
        <div class="plan-scroll" tabindex="0" role="region" aria-label="Plan des vingt livres">
        <svg class="plan" viewBox="0 0 1000 420" role="group" aria-label="Vingt livres, en deux rangées de dix">
          <text x="500" y="32" class="plan-year">${YEAR_RANGE}</text>
          <text x="24" y="62" class="plan-row">${START_YEAR} — ${START_YEAR + SHELF_COLUMNS - 1}</text>
          <text x="24" y="174" class="plan-row">${START_YEAR + SHELF_COLUMNS} — ${END_YEAR}</text>
          <path d="M20 154H980M20 266H980" stroke="currentColor" stroke-opacity=".25"/>
          ${books
            .map(
              (book) => `
            <g class="plan-room" data-volume="${book.volume.id}" style="--c:${book.volume.color}" tabindex="0" role="button" aria-label="${esc(book.volume.period)}, ${esc(book.volume.title)}">
              <rect x="${book.x - 43}" y="${book.y - 38}" width="86" height="76" rx="3"/>
              <text x="${book.x}" y="${book.y - 5}" class="plan-num">${book.volume.year}</text>
              <text x="${book.x}" y="${book.y + 16}" class="plan-name">${esc(book.volume.short)}</text>
            </g>`
            )
            .join('')}
          <g class="plan-desk">
            <circle cx="500" cy="346" r="34"/>
            <text x="500" y="344">BUREAU</text>
            <text x="500" y="358" class="small">vous</text>
          </g>
          <text x="500" y="408" class="plan-exit">ENTRÉE</text>
        </svg></div>`;
      body.querySelectorAll('.plan-room').forEach((g) => {
        const go = () => {
          sfx.click();
          onOpenYear(years.find((x) => x.id === g.dataset.volume));
        };
        g.addEventListener('click', go);
        g.addEventListener('keydown', (e) => e.key === 'Enter' && go());
        g.addEventListener('pointerenter', () => sfx.hover());
      });
    },
  };
}

// ——— Carnet de visite (gardé dans le navigateur) ———
export function notesSheet() {
  const KEY = 'mfp-carnet';
  return {
    id: 'carnet',
    title: 'Carnet de visite',
    tag: 'Carnet',
    meta: 'enregistré sur cet appareil',
    accent: '#ffd84d',
    width: 520,
    height: 520,
    className: 'sheet-notes',
    render(body, api) {
      let saved = '';
      try {
        saved = localStorage.getItem(KEY) || '';
      } catch {
        /* stockage indisponible */
      }
      body.innerHTML = `<label class="sr-only" for="carnet-text">Vos notes</label>
        <textarea id="carnet-text" spellcheck="true" placeholder="Notez ici ce qui vous a marqué pendant la visite…">${esc(saved)}</textarea>
        <p class="notes-foot"><span class="notes-state">—</span><span>${new Date().toLocaleDateString('fr-FR', { dateStyle: 'long' })}</span></p>`;
      const ta = body.querySelector('textarea');
      const st = body.querySelector('.notes-state');
      let t;
      ta.addEventListener('input', () => {
        st.textContent = 'écriture…';
        clearTimeout(t);
        t = setTimeout(() => {
          try {
            localStorage.setItem(KEY, ta.value);
            st.textContent = 'enregistré';
          } catch {
            st.textContent = 'non enregistré (stockage indisponible)';
          }
        }, 400);
        if (Math.random() < 0.5) sfx.tick();
      });
      setTimeout(() => ta.focus(), 600);
      api.setMeta(saved ? 'repris de votre dernière visite' : 'enregistré sur cet appareil');
    },
  };
}

// ——— Réglages ———
export function settingsSheet(ctl) {
  return {
    id: 'reglages',
    title: 'Réglages du bureau',
    tag: 'Réglages',
    meta: 'appliqués tout de suite',
    accent: '#a874ff',
    width: 560,
    height: 560,
    className: 'sheet-settings',
    render(body) {
      const s = ctl.settings;
      body.innerHTML = `
        <form class="settings" onsubmit="return false">
          <fieldset><legend>Graphismes</legend>
            <div class="seg" role="radiogroup" aria-label="Niveau graphique">
              ${Object.entries(ctl.QUALITY).map(([k, q]) => `<label><input type="radio" name="q" value="${k}" ${s.quality === k ? 'checked' : ''}><span>${q.label}</span></label>`).join('')}
            </div>
            <p class="hint">Auto adapte le rendu à votre appareil. Éco réduit la résolution et coupe les ombres et la lueur.</p>
          </fieldset>
          <fieldset><legend>Lumière</legend>
            <label class="row">Lampe <input type="range" name="lamp" min="0" max="1" step="0.01" value="${s.lamp}"></label>
            <label class="row">Néons <input type="range" name="neon" min="0" max="1" step="0.01" value="${s.neon}"></label>
          </fieldset>
          <fieldset><legend>Son</legend>
            <label class="row">Volume <input type="range" name="volume" min="0" max="1" step="0.01" value="${s.volume}"></label>
            <label class="row check"><input type="checkbox" name="ambient" ${s.ambient ? 'checked' : ''}> Ambiance de la salle</label>
          </fieldset>
          <fieldset><legend>Confort</legend>
            <label class="row check"><input type="checkbox" name="reduced" ${s.reduced ? 'checked' : ''}> Réduire les animations</label>
            <label class="row check"><input type="checkbox" name="parallax" ${s.parallax ? 'checked' : ''}> Suivre les mouvements de la souris</label>
          </fieldset>
        </form>`;
      body.querySelector('form').addEventListener('input', (e) => {
        const el = e.target;
        const v = el.type === 'checkbox' ? el.checked : el.type === 'range' ? Number(el.value) : el.value;
        ctl.set(el.name === 'q' ? 'quality' : el.name, v);
        if (el.type !== 'range') sfx.click();
      });
    },
  };
}

// ——— Guide ———
export function helpSheet() {
  const keys = [
    ['A', 'lever les yeux vers les vingt livres'],
    ['D', 'ouvrir / fermer le tiroir'],
    ['C', 'le pupitre : lumière, son, sortie'],
    ['N', 'la boîte aux lettres'],
    ['F', 'la frise de 2027 à 2046'],
    ['M', 'plier / déplier la feuille au premier plan'],
    ['Tab', 'passer d\'une feuille à l\'autre'],
    ['← →', 'passer au mois précédent ou suivant'],
    ['L', 'sortir par la porte'],
    ['Échap', 'revenir au bureau'],
  ];
  return {
    id: 'guide',
    title: 'Guide du visiteur',
    tag: 'Guide',
    meta: 'mode d\'emploi',
    accent: '#5dff9e',
    width: 600,
    height: 560,
    className: 'sheet-help',
    render(body) {
      body.innerHTML = `
        <p class="lead small">Chaque livre correspond à une année : ${START_YEAR} à ${START_YEAR + SHELF_COLUMNS - 1} sur la rangée du haut, ${START_YEAR + SHELF_COLUMNS} à ${END_YEAR} sur celle du bas. Chaque livre contient douze cartes, de janvier à décembre. Cliquez sur un mois pour lire son récit ; le bouton « 12 mois » ramène au sommaire. Les feuilles peuvent se déplacer, se plier et se fermer.</p>
        <ul class="howto">
          <li><b>Le coin corné</b> de chaque feuille se soulève sous le pointeur : <i>Plier</i>, <i>Déplier</i>, <i>Jeter</i>.</li>
          <li><b>Tirez un bord</b> pour agrandir une feuille, <b>lâchez-la</b> contre le bord gauche ou droit de l'écran pour l'y ranger.</li>
          <li><b>Les feuilles pliées</b> attendent en bas du bureau : un clic les déplie.</li>
        </ul>
        <table class="keys">${keys.map(([k, d]) => `<tr><td><kbd>${k}</kbd></td><td>${d}</td></tr>`).join('')}</table>`;
    },
  };
}

// ——— Une lettre de la boîte aux lettres ———
export function letterSheet(letter) {
  return {
    id: `lettre-${letter.id}`,
    title: letter.subject,
    tag: 'Courrier',
    meta: `de : ${letter.from}`,
    accent: '#ffb347',
    width: 560,
    height: 480,
    className: 'sheet-letter',
    render(body) {
      body.innerHTML = `
        <div class="letter">
          <div class="letter-stamp" aria-hidden="true"><span>MFP</span><small>${END_YEAR}</small></div>
          <p class="letter-date">${letter.at.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · ${letter.at.toLocaleDateString('fr-FR', { dateStyle: 'long' })}</p>
          ${letter.body
            .split('\n\n')
            .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`)
            .join('')}
          <p class="letter-sign">— ${esc(letter.from)}</p>
        </div>`;
    },
  };
}
