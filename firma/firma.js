// Panel firmy: wypełnia szkielet z index.html danymi z data.js. Wykres z ręcznie rysowanego SVG, filtry jako przyciski.
import { shieldMark, shieldStop } from '../senior/parts/icons.js';
import {
  ALL_FAMILIES, BREAK_EVEN, CLIENTS, CLIENT_STATUS, DOMAINS, ECON, FRAUD_TYPES, MONTHS, MRR, PACKAGES, PAYING, PLAN,
  QUALITY, SETUP_SERVICE, TICKETS, TICKET_STATUS, churned,
} from './data.js';

const $ = (selector) => document.querySelector(selector);
const NBSP = ' ';

// Liczby po polsku: spacja (twarda) co trzy cyfry także w liczbach czterocyfrowych, przecinek dziesiętny.
export function fmt(value, decimals = 0) {
  const [int, frac] = Math.abs(value).toFixed(decimals).split('.');
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return `${value < 0 ? '−' : ''}${grouped}${frac ? `,${frac}` : ''}`;
}
const zl = (value, decimals = 0) => `${fmt(value, decimals)}${NBSP}zł`;
const pct = (value, decimals = 0) => `${fmt(value * 100, decimals)}%`;

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Stan bez tonu (zwykły, np. „Aktywna”) to sam tekst; kolor dostają tylko wyjątki.
const chip = (label, tone) => (tone ? `<span class="chip chip--${tone}">${esc(label)}</span>` : esc(label));
// Tabela w przewijanym pojemniku: na wąskim ekranie przewija się sama tabela, nie cała strona.
const scroll = (table) => `<div class="table-scroll">${table}</div>`;

const last = MONTHS.length - 1;
const PROTECTED = PAYING + PACKAGES.find((p) => p.id === 'proba').families;
const NOW = MONTHS[last];
const OPEN_TICKETS = TICKETS.filter((t) => t.status !== 'done');
// Otwarte zgłoszenia z terminem dziś lub później mieszczą się w SLA (po terminie: 0).
const OVERDUE_TICKETS = 0;
const quality = (id) => QUALITY.find((q) => q.id === id);
const fraudTotal = (period) => FRAUD_TYPES.reduce((sum, t) => sum + t[period], 0);

// Pasek przeglądu: najpierw usługa (SLA, oszustwa, fałszywe alarmy), potem listopad wobec planu z biznesplanu.
function renderKpis() {
  const churnRate = churned(last) / MONTHS[last - 1].families;
  const cac = ECON.marketing / NOW.added;
  const plan = (text) => `<span class="kpi__plan">plan${NBSP}${text}</span>`;
  const groups = [
    { id: 'kpi-usluga', title: 'Usługa', items: [
      { label: 'Zgłoszenia w SLA', value: quality('sla').value,
        note: `listopad, 2 dni robocze; teraz otwarte: ${OPEN_TICKETS.length}, po terminie: ${OVERDUE_TICKETS}` },
      { label: 'Zatrzymane oszustwa', value: fmt(fraudTotal('today')),
        note: `dziś do 11:40; w 7 dni: ${fmt(fraudTotal('week'))}` },
      { label: 'Fałszywe alarmy', value: quality('alarms').value,
        note: `na 100 użytkowników tygodniowo; ${quality('alarms').trend}` },
    ] },
    { id: 'kpi-plan', title: 'Listopad wobec planu', items: [
      { label: 'Płacące rodziny', value: fmt(PAYING) + plan(fmt(PLAN.firstYearFamilies)),
        note: `plan na koniec 1. roku; +${NOW.families - MONTHS[last - 1].families} netto w listopadzie` },
      { label: 'MRR', value: zl(MRR), note: 'netto, po prowizji Google Play 15%' },
      { label: 'Rezygnacje', value: pct(churnRate, 1) + plan(pct(PLAN.churnRate)),
        note: `${churned(last)} rodzin w listopadzie` },
      { label: 'CAC', value: zl(cac) + plan(zl(PLAN.cac)),
        note: `${zl(ECON.marketing)} marketingu ÷ ${NOW.added} nowych; zwrot po ${fmt(cac / ECON.margin, 1)} mies.`
          + ` (plan${NBSP}${fmt(PLAN.paybackMonths, 1)})` },
    ] },
  ];
  $('[data-kpis]').innerHTML = groups.map((g) => `<div class="kpis__group" role="group" aria-labelledby="${g.id}">
      <h3 class="kpis__title" id="${g.id}">${g.title}</h3>
      <div class="kpis__row">${g.items.map((t) => `<div class="kpi" data-kpi>
        <p class="kpi__label">${t.label}</p>
        <p class="kpi__value">${t.value}</p>
        <p class="kpi__note">${t.note}</p>
      </div>`).join('')}</div>
    </div>`).join('');
}

// Próg rentowności w nagłówku wykresu (na wykresie jest jego linia).
function renderBreakEven() {
  $('[data-breakeven]').innerHTML = `<p class="breakeven__value">Próg rentowności: <strong>${fmt(PAYING)}</strong>
      z <strong data-break-even>${fmt(BREAK_EVEN)}</strong> rodzin (<strong>${pct(PAYING / BREAK_EVEN)}</strong>),
      brakuje ${fmt(BREAK_EVEN - PAYING)}</p>
    <p class="breakeven__note">${zl(ECON.fixedCosts)} kosztów stałych ÷ ${zl(ECON.margin, 2)} marży na rodzinę
      (${fmt(ECON.netAfterStore, 2)} − ${fmt(ECON.variableCost)} zł kosztu zmiennego, pakiet Spokój)</p>`;
}

// Wykres liniowy: jedna seria (bez legendy, nazwę daje tytuł karty), linia progu rentowności podpisana przy prawym
// końcu (bez siatki 2 000, którą próg 1 995 by przykrywał), podpis ostatniej wartości, kursor z podpowiedzią.
// Rysowany w pikselach kontenera, przerysowany przy zmianie szerokości.
function renderChart() {
  const box = $('[data-chart]');
  const tip = document.createElement('div');
  tip.className = 'chart__tip';
  tip.setAttribute('aria-hidden', 'true');
  tip.hidden = true;

  // Ukryta tabela w ukrytym divie: sama tabela ignoruje width 1px i overflow, więc rozpychałaby wąską stronę.
  const table = `<div class="visually-hidden"><table><caption>Płacące rodziny na koniec miesiąca</caption>
    <thead><tr><th scope="col">Miesiąc</th><th scope="col">Rodziny</th><th scope="col">Nowe</th><th scope="col">Rezygnacje</th></tr></thead>
    <tbody>${MONTHS.map((m, i) => `<tr><th scope="row">${m.full}</th><td>${fmt(m.families)}</td><td>${m.added}</td>`
      + `<td>${churned(i)}</td></tr>`).join('')}</tbody></table></div>`;

  let points = [];
  function draw() {
    const width = Math.max(260, box.clientWidth);
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
    const height = Math.round(Math.min(Math.max(width * 0.3, 13 * rem), 19 * rem));
    const pad = { top: 1.6 * rem, right: 1.2 * rem, bottom: 2.2 * rem, left: 3.4 * rem };
    const yMax = 2250;
    const ticks = [0, 500, 1000, 1500];
    const x = (i) => pad.left + (i * (width - pad.left - pad.right)) / last;
    const y = (v) => pad.top + (1 - v / yMax) * (height - pad.top - pad.bottom);
    points = MONTHS.map((m, i) => [x(i), y(m.families)]);
    const line = points.map(([px, py], i) => `${i ? 'L' : 'M'}${px.toFixed(1)} ${py.toFixed(1)}`).join('');
    const area = `${line}L${x(last).toFixed(1)} ${y(0)}L${x(0).toFixed(1)} ${y(0)}Z`;
    const [lx, ly] = points[last];

    box.innerHTML = `<svg class="chart__svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"
        role="img" aria-label="Płacące rodziny od ${MONTHS[0].full} (${fmt(MONTHS[0].families)}) do ${NOW.full}
        (${fmt(NOW.families)}); próg rentowności ${fmt(BREAK_EVEN)}">
      ${ticks.map((t) => `<line class="chart__grid" x1="${pad.left}" x2="${width - pad.right}" y1="${y(t)}" y2="${y(t)}"/>`
        + `<text class="chart__axis" x="${pad.left - 0.6 * rem}" y="${y(t)}" dy="0.35em" text-anchor="end">${fmt(t)}</text>`).join('')}
      ${MONTHS.map((m, i) => `<text class="chart__axis" x="${x(i)}" y="${height - 0.6 * rem}" text-anchor="middle">${m.short}</text>`).join('')}
      <line class="chart__target" x1="${pad.left}" x2="${width - pad.right}" y1="${y(BREAK_EVEN)}" y2="${y(BREAK_EVEN)}"/>
      <text class="chart__target-label" x="${width - pad.right}" y="${y(BREAK_EVEN) - 0.5 * rem}" text-anchor="end">Próg rentowności ${fmt(BREAK_EVEN)}</text>
      <path class="chart__area" d="${area}"/>
      <path class="chart__line" d="${line}"/>
      <line class="chart__cursor" data-cursor x1="0" x2="0" y1="${pad.top}" y2="${y(0)}" visibility="hidden"/>
      ${points.map(([px, py]) => `<circle class="chart__dot" cx="${px}" cy="${py}" r="3"/>`).join('')}
      <circle class="chart__dot chart__dot--last" cx="${lx}" cy="${ly}" r="5"/>
      <text class="chart__value" x="${lx}" y="${ly - 0.9 * rem}" text-anchor="middle">${fmt(NOW.families)}</text>
      <rect class="chart__hit" x="${pad.left - 0.5 * rem}" y="0" width="${width - pad.left - pad.right + rem}" height="${height}"/>
    </svg>${table}`;
    box.append(tip);
  }

  function hover(event) {
    const svg = box.querySelector('svg');
    const rect = svg.getBoundingClientRect();
    const px = event.clientX - rect.left;
    let i = 0;
    points.forEach(([cx], j) => { if (Math.abs(cx - px) < Math.abs(points[i][0] - px)) i = j; });
    const [cx, cy] = points[i];
    const cursor = svg.querySelector('[data-cursor]');
    cursor.setAttribute('x1', cx);
    cursor.setAttribute('x2', cx);
    cursor.setAttribute('visibility', 'visible');
    const m = MONTHS[i];
    tip.innerHTML = `<strong>${m.full}</strong><span>${fmt(m.families)} płacących rodzin</span>`
      + `<span>+${m.added} nowych, −${churned(i)} rezygnacji</span>`;
    tip.hidden = false;
    const left = Math.min(Math.max(cx - tip.offsetWidth / 2, 0), rect.width - tip.offsetWidth);
    tip.style.left = `${left}px`;
    tip.style.top = `${Math.max(cy - tip.offsetHeight - 14, 0)}px`;
  }
  function leave() {
    tip.hidden = true;
    box.querySelector('[data-cursor]')?.setAttribute('visibility', 'hidden');
  }

  draw();
  box.addEventListener('pointermove', hover);
  box.addEventListener('pointerleave', leave);
  let lastWidth = box.clientWidth;
  new ResizeObserver(() => {
    if (box.clientWidth === lastWidth) return;
    lastWidth = box.clientWidth;
    draw();
  }).observe(box);
}

// Poziome słupki: jeden kolor, podpis i wartość przy każdym słupku (wiersz niesie nazwę, kolor nic nie koduje).
const bars = (rows, max) => `<ul class="bars">${rows.map((r) => `<li class="bars__row">
    <span class="bars__label">${r.label}</span>
    <span class="bars__track"><span class="bars__bar" style="width:${Math.max(r.value / max * 100, 0.8).toFixed(1)}%"></span></span>
    <span class="bars__value">${fmt(r.value)}</span>
  </li>`).join('')}</ul>`;

// Pakiety jako tabela: przychód netto wiąże MRR z pakietami (suma kolumny = MRR z paska przeglądu).
function renderPackages() {
  const revenue = (p) => (p.paying ? zl(p.families * p.net) : '—');
  $('[data-packages]').innerHTML = scroll(`<table class="table table--packages">
    <thead><tr><th scope="col">Pakiet</th><th scope="col">Cena brutto</th><th scope="col" class="num">Rodziny</th>
      <th scope="col" class="num">Przychód netto</th></tr></thead>
    <tbody>${PACKAGES.map((p) => `<tr data-package><th scope="row">${p.name}</th><td>${p.price}</td>`
      + `<td class="num">${fmt(p.families)}</td><td class="num">${revenue(p)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row">Razem</th><td></td><td class="num">${fmt(ALL_FAMILIES)}</td>
      <td class="num" data-packages-mrr>${zl(MRR)}</td></tr></tfoot></table>`)
    + `<p class="card__foot">Netto na rodzinę po prowizji Google Play 15%: Spokój ${fmt(ECON.netAfterStore, 2)} zł,
    Spokój+ ${fmt(PACKAGES[1].net, 2)} zł. ${SETUP_SERVICE.name} (${SETUP_SERVICE.price} jednorazowo, poza MRR):
    ${SETUP_SERVICE.count} w listopadzie.</p>`;
}

function renderFraud(period) {
  const total = fraudTotal(period);
  const max = Math.max(...FRAUD_TYPES.map((t) => t.week));
  const scale = period === 'week' ? max : Math.max(...FRAUD_TYPES.map((t) => t.today));
  $('[data-fraud]').innerHTML = `<p class="fraud__total">${shieldStop('fraud__mark')}
      <strong data-fraud-total>${fmt(total)}</strong> ${period === 'today' ? 'zatrzymanych dziś (do 11:40)' : 'zatrzymanych w ostatnich 7 dniach'}</p>
    ${bars(FRAUD_TYPES.map((t) => ({ label: t.name, value: t[period] })), scale)}
    <p class="card__foot">Chronione telefony: ${fmt(PROTECTED)} (Spokój, Spokój+ i okres próbny).</p>`;
  for (const button of document.querySelectorAll('[data-fraud-period] button')) {
    button.setAttribute('aria-pressed', String(button.dataset.period === period));
  }
}

function renderDomains() {
  $('[data-domains]').innerHTML = scroll(`<table class="table">
    <thead><tr><th scope="col">Domena</th><th scope="col">Rodzaj</th><th scope="col">Dodano</th><th scope="col">Źródło</th></tr></thead>
    <tbody>${DOMAINS.map((d) => `<tr><td class="table__domain">${esc(d.domain)}</td><td>${esc(d.kind)}</td>`
      + `<td class="nowrap">${esc(d.added)}</td><td>${esc(d.source)}</td></tr>`).join('')}</tbody></table>`);
}

function renderTickets() {
  const open = OPEN_TICKETS.length;
  const today = TICKETS.filter((t) => t.status === 'today').length;
  $('[data-tickets-summary]').textContent = `W SLA: ${open - OVERDUE_TICKETS} z ${open} otwartych, termin dziś: ${today}, `
    + `po terminie: ${OVERDUE_TICKETS}`;
  $('[data-tickets]').innerHTML = scroll(`<table class="table">
    <thead><tr><th scope="col">Nr</th><th scope="col">Sprawa</th><th scope="col">Rodzina</th><th scope="col">Wpłynęło</th>
      <th scope="col">Termin</th><th scope="col">Status</th></tr></thead>
    <tbody>${TICKETS.map((t) => `<tr><td class="nowrap">${t.id}</td>`
      + `<td><span class="table__kind">${esc(t.kind)}</span>${esc(t.subject)}</td><td>${esc(t.family)}</td>`
      + `<td class="nowrap">${t.received}</td><td class="nowrap">${t.due}</td>`
      + `<td>${chip(TICKET_STATUS[t.status].label, TICKET_STATUS[t.status].tone)}</td></tr>`).join('')}</tbody></table>`);
}

function renderQuality() {
  const supportHours = Math.round((PAYING * ECON.supportMinutes) / 60);
  $('[data-quality]').innerHTML = `<ul class="quality">${QUALITY.map((q) => `<li class="quality__item">
      <p class="quality__value">${q.value}</p><p class="quality__label">${q.label}</p><p class="quality__trend">${q.trend}</p>
    </li>`).join('')}</ul>
    <p class="card__foot">Obsługa: ${ECON.supportMinutes} min na rodzinę miesięcznie, czyli ok. ${supportHours} godz. w listopadzie
      (${fmt(supportHours / 168, 1)} etatu).</p>`;
}

// Filtry listy klientów: dwie grupy przycisków (status, pakiet), w każdej jeden wybrany (aria-pressed).
const filters = { status: 'all', pkg: 'all' };
const PKG_NAMES = Object.fromEntries(PACKAGES.map((p) => [p.id, p.name]));

function renderFilters() {
  const count = (key, value) => CLIENTS.filter((c) => c[key] === value).length;
  const group = (key, label, options) => `<div class="toggle" role="group" aria-label="${label}">
      <span class="toggle__label" aria-hidden="true">${label}</span>
      ${options.map(([value, name]) => `<button type="button" data-filter="${key}" data-value="${value}"
        aria-pressed="${filters[key] === value}">${name} <span class="toggle__count">${value === 'all' ? CLIENTS.length : count(key, value)}</span></button>`).join('')}
    </div>`;
  $('[data-filters]').innerHTML = group('status', 'Status', [['all', 'Wszystkie'],
    ...Object.entries(CLIENT_STATUS).map(([id, s]) => [id, s.label])])
    + group('pkg', 'Pakiet', [['all', 'Wszystkie'], ...['pomocnik', 'spokoj', 'spokoj-plus'].map((id) => [id, PKG_NAMES[id]])]);
}

// Pomocnik nie ma Tarczy, więc nie zatrzymuje oszustw: kreska zamiast zera.
const NOT_APPLICABLE = '<span aria-hidden="true">—</span><span class="visually-hidden">nie dotyczy (Pomocnik bez Tarczy)</span>';

function renderClients() {
  const rows = CLIENTS.filter((c) => (filters.status === 'all' || c.status === filters.status)
    && (filters.pkg === 'all' || c.pkg === filters.pkg));
  $('[data-clients-count]').textContent = `Pokazano ${rows.length} z ${CLIENTS.length} ostatnio aktywnych; `
    + `rodzin w usłudze: ${fmt(ALL_FAMILIES)}`;
  $('[data-clients]').innerHTML = rows.length ? scroll(`<table class="table table--clients">
    <thead><tr><th scope="col">Rodzina</th><th scope="col">Opiekun (płaci)</th><th scope="col">Senior</th>
      <th scope="col">Pakiet</th><th scope="col">Status</th><th scope="col">Klient od</th>
      <th scope="col" class="num">Zatrzymane oszustwa (30 dni)</th></tr></thead>
    <tbody>${rows.map((c) => `<tr data-client><td><strong>${esc(c.family)}</strong></td><td>${esc(c.carer)}</td>`
      + `<td>${esc(c.senior)}</td><td>${PKG_NAMES[c.pkg]}</td>`
      + `<td>${chip(CLIENT_STATUS[c.status].label, CLIENT_STATUS[c.status].tone)}</td><td>${c.since}</td>`
      + `<td class="num">${c.stopped ?? NOT_APPLICABLE}</td></tr>`).join('')}</tbody></table>`)
    : '<p class="empty" data-empty>Brak rodzin dla wybranych filtrów.</p>';
  for (const button of document.querySelectorAll('[data-filter]')) {
    button.setAttribute('aria-pressed', String(filters[button.dataset.filter] === button.dataset.value));
  }
}

function bindEvents() {
  document.querySelector('[data-fraud-period]').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-period]');
    if (button) renderFraud(button.dataset.period);
  });
  document.querySelector('[data-filters]').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-filter]');
    if (!button) return;
    filters[button.dataset.filter] = button.dataset.value;
    renderClients();
  });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (const button of document.querySelectorAll('.top__nav button')) {
    button.addEventListener('click', () => document.getElementById(button.dataset.target)
      .scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' }));
  }
}

$('[data-mark]').innerHTML = shieldMark('top__shield');
renderKpis();
renderBreakEven();
renderChart();
renderPackages();
renderFraud('today');
renderDomains();
renderTickets();
renderQuality();
renderFilters();
renderClients();
bindEvents();
