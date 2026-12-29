/*
 * Pure rules of the customizable dashboard board (ui-report#15, app-community#2255 block 4).
 *
 * The same board renders the section dashboards, the general dashboard (home) and the home summary.
 * Cards come only from the API catalog (`/report/dashboard/cards`, api-platform-report#22) and the saved
 * layout from `/report/dashboard/layouts/{surface}` (api-platform-report#23); nothing here lists cards.
 * CommonJS on purpose so node:test can check it without a bundler.
 */
const SIZES = ['1x1', '2x1', '2x2', '4x2'];
const DEFAULT_SIZES = ['1x1', '2x1'];
const PERIODS = ['today', '7d', '30d', 'month'];
// Catalog v1 (app-community#2253) answers `week` for the last 7 days; v2 adds `7d`.
const PERIOD_ALIASES = {'7d': ['week'], today: [], '30d': [], month: []};
const LAYOUT_VERSION = 1;
const DESKTOP_MIN_WIDTH = 768;
const SECTIONS = ['sales', 'products', 'customers', 'financial', 'suppliers'];

const asArray = value => (Array.isArray(value) ? value : []);
const memberOf = response => asArray(response?.member ?? response?.['hydra:member'] ?? response?.items);

/** Layout key of a surface, as the layout endpoint names it: `home`, `widget` or `section:<section>`. */
const surfaceKey = (surface, section) =>
  surface === 'section' && section ? `section:${section}` : String(surface || 'home');

const gridColumns = width => (Number(width) >= DESKTOP_MIN_WIDTH ? 4 : 2);

/** Columns and rows a size takes in the grid; on the 2-column phone grid wide cards take the full width. */
const sizeSpan = (size, columns = 4) => {
  const [cols, rows] = String(SIZES.includes(size) ? size : '1x1').split('x').map(Number);
  return {cols: Math.min(cols, columns), rows};
};

/** The card picks its visual by size: number; number + variation; number + variation + chart. */
const cardVisual = size => {
  if (size === '2x2' || size === '4x2') return 'chart';
  if (size === '2x1') return 'variation';
  return 'number';
};

const cardSizes = card => {
  const sizes = asArray(card?.sizes).filter(size => SIZES.includes(size));
  return sizes.length ? sizes : DEFAULT_SIZES;
};

const defaultSizeOf = card => {
  const sizes = cardSizes(card);
  return sizes.includes(card?.defaultSize) ? card.defaultSize : sizes[0];
};

// Catalog v1 cards have no `surfaces`: they were the home cards, and `widgetSizes` meant the widget.
const cardSurfaces = card => {
  const surfaces = asArray(card?.surfaces);
  if (surfaces.length) return surfaces;
  return asArray(card?.widgetSizes).length ? ['home', 'section', 'widget'] : ['home', 'section'];
};

/**
 * Cards the user may see on a surface. The runtime menu decides the permission (like the home cards),
 * and a section board only takes the cards of its section. The API keeps applying the domain security.
 */
const surfaceCards = (cards, {surface = 'home', section = '', routeNames = null} = {}) => {
  const allowed = routeNames ? new Set(asArray(routeNames)) : null;
  return asArray(cards)
    .filter(card => card && card.id && card.active !== false)
    .filter(card => !allowed || !card.permission || allowed.has(card.permission))
    .filter(card => cardSurfaces(card).includes(surface))
    .filter(card => surface !== 'section' || !section || card.section === section)
    .sort((a, b) => Number(a.position || 0) - Number(b.position || 0));
};

const defaultLayout = (cards, period = 'today') => ({
  version: LAYOUT_VERSION,
  cards: asArray(cards).map(card => ({id: card.id, size: defaultSizeOf(card)})),
  period: PERIODS.includes(period) ? period : 'today',
  default: true,
});

/**
 * Saved layout checked against the cards the user can see now: unknown, inactive or forbidden ids
 * leave, and a size the card no longer accepts falls back to its default. No saved layout means the
 * default (every card of the surface, in catalog order). A saved empty list stays empty on purpose.
 */
const normalizeLayout = (raw, cards) => {
  const saved = raw && typeof raw === 'object' ? raw : null;
  if (!saved || !Array.isArray(saved.cards) || saved.default === true) {
    return defaultLayout(cards, saved?.period);
  }
  const byId = new Map(asArray(cards).map(card => [card.id, card]));
  const seen = new Set();
  const items = [];
  for (const item of saved.cards) {
    const card = byId.get(item?.id);
    if (!card || seen.has(card.id)) continue;
    seen.add(card.id);
    items.push({id: card.id, size: cardSizes(card).includes(item.size) ? item.size : defaultSizeOf(card)});
  }
  return {
    version: LAYOUT_VERSION,
    cards: items,
    period: PERIODS.includes(saved.period) ? saved.period : 'today',
    default: false,
  };
};

const edited = (layout, cards) => ({...layout, cards, default: false});

const moveCardTo = (layout, fromIndex, toIndex) => {
  const items = asArray(layout?.cards).slice();
  if (fromIndex < 0 || fromIndex >= items.length) return layout;
  const target = Math.max(0, Math.min(items.length - 1, Number(toIndex) || 0));
  if (target === fromIndex) return layout;
  const [moved] = items.splice(fromIndex, 1);
  items.splice(target, 0, moved);
  return edited(layout, items);
};

/** Arrow buttons: -1 moves before, +1 moves after. */
const moveCard = (layout, id, delta) => {
  const index = asArray(layout?.cards).findIndex(item => item.id === id);
  return index < 0 ? layout : moveCardTo(layout, index, index + delta);
};

/** Drop target of a drag, from the pointer offset in grid cells (the board uses this for touch and mouse). */
const dropIndex = ({fromIndex, dx = 0, dy = 0, cellWidth, cellHeight, columns, count}) => {
  const stepX = cellWidth > 0 ? Math.round(dx / cellWidth) : 0;
  const stepY = cellHeight > 0 ? Math.round(dy / cellHeight) : 0;
  return Math.max(0, Math.min(count - 1, fromIndex + stepX + stepY * columns));
};

const removeCard = (layout, id) => edited(layout, asArray(layout?.cards).filter(item => item.id !== id));

const resizeCard = (layout, id, size, cards) => {
  const card = asArray(cards).find(item => item.id === id);
  if (!card || !cardSizes(card).includes(size)) return layout;
  return edited(layout, asArray(layout?.cards).map(item => (item.id === id ? {...item, size} : item)));
};

const addCard = (layout, card) => {
  if (!card?.id || asArray(layout?.cards).some(item => item.id === card.id)) return layout;
  return edited(layout, [...asArray(layout?.cards), {id: card.id, size: defaultSizeOf(card)}]);
};

/** Cards of the surface that are not on the board, offered by "Adicionar quadro". */
const missingCards = (layout, cards) => {
  const placed = new Set(asArray(layout?.cards).map(item => item.id));
  return asArray(cards).filter(card => !placed.has(card.id));
};

const restoreDefault = (cards, period) => defaultLayout(cards, period);

const sameLayout = (a, b) =>
  JSON.stringify({c: asArray(a?.cards), p: a?.period}) === JSON.stringify({c: asArray(b?.cards), p: b?.period});

/** Body sent to `PUT /report/dashboard/layouts/{surface}`. */
const layoutPayload = layout => ({
  version: LAYOUT_VERSION,
  cards: asArray(layout?.cards).map(item => ({id: item.id, size: item.size})),
  period: PERIODS.includes(layout?.period) ? layout.period : 'today',
});

/** Period chips: the four of the prototype, kept to the ones at least one card answers. */
const availablePeriods = cards => {
  const declared = new Set(asArray(cards).flatMap(card => asArray(card.periods)));
  if (!declared.size) return PERIODS.slice();
  return PERIODS.filter(period => declared.has(period) || PERIOD_ALIASES[period].some(alias => declared.has(alias)));
};

/** Period sent to the summary: the v2 name when the catalog has it, else its v1 alias. */
const apiPeriod = (period, cards) => {
  const declared = new Set(asArray(cards).flatMap(card => asArray(card.periods)));
  if (!declared.size || declared.has(period)) return period;
  return (PERIOD_ALIASES[period] || []).find(alias => declared.has(alias)) || period;
};

const summaryParams = ({companyId, period, cardIds, seriesIds, timezone}) => {
  const params = {
    companyId: Number(companyId),
    period,
    cards: asArray(cardIds).filter(Boolean).join(','),
    compare: 1,
  };
  const series = asArray(seriesIds).filter(Boolean);
  if (series.length) params.series = series.join(',');
  if (timezone) params.timezone = timezone;
  return params;
};

const indexValues = response => {
  const values = {};
  for (const item of memberOf(response)) {
    if (item?.id) values[item.id] = item;
  }
  return values;
};

const toNumber = value => {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

/**
 * Variation against the previous period. Pending cards ("agora") count tasks, so more is worse;
 * metric cards treat a rise as good. No previous value (or zero) means no variation to show.
 */
const variation = (value, previous, kind = 'metric') => {
  const current = toNumber(value);
  const before = toNumber(previous);
  if (current === null || before === null || before === 0) return null;
  const percent = ((current - before) / Math.abs(before)) * 100;
  const direction = Math.abs(percent) < 0.05 ? 'flat' : percent > 0 ? 'up' : 'down';
  const good = direction === 'flat' ? null : (direction === 'up') === (kind !== 'pending');
  return {percent, direction, tone: good === null ? 'neutral' : good ? 'success' : 'danger'};
};

const formatPercent = percent => {
  const sign = percent > 0 ? '+' : percent < 0 ? '−' : '';
  return `${sign}${Math.abs(percent).toLocaleString('pt-BR', {maximumFractionDigits: 1})}%`;
};

// Same text as the home cards (Formatter.formatMoney / toLocaleString('pt-BR')).
const formatValue = (value, format) => {
  if (value === null || value === undefined || value === '') return '—';
  const number = Number(value);
  if (format === 'text' || !Number.isFinite(number)) return String(value);
  if (format === 'money') {
    return `R$ ${number.toLocaleString('pt-BR', {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
  }
  if (format === 'percent') return `${number.toLocaleString('pt-BR', {maximumFractionDigits: 1})}%`;
  return number.toLocaleString('pt-BR', {maximumFractionDigits: 0});
};

const formatClock = value => {
  const date = value instanceof Date ? value : new Date(value || NaN);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
};

/** Normalized series for the bar chart: numbers only, heights relative to the highest bar. */
const seriesBars = series => {
  const points = asArray(series)
    .map(point => ({date: String(point?.date || ''), value: toNumber(point?.value) ?? 0}));
  const max = points.reduce((highest, point) => Math.max(highest, Math.abs(point.value)), 0);
  return points.map(point => ({...point, ratio: max > 0 ? Math.abs(point.value) / max : 0}));
};

/**
 * State of a card from its summary item: loading, error (only this card), unavailable, empty
 * ("Nada pendente" / no data in the period) or ok.
 */
const cardState = (item, card, loading) => {
  if (!item) return loading ? 'loading' : 'empty';
  if (item.status === 'unavailable') return 'unavailable';
  if (item.status === 'error' || item.error) return 'error';
  const value = toNumber(item.value);
  const hasSeries = seriesBars(item.series).some(point => point.value !== 0);
  if (value === null && item.value !== 0 && card?.format !== 'text') return 'empty';
  if (value === 0 && !hasSeries && !toNumber(item.previous)) return 'empty';
  return 'ok';
};

const isNetworkError = error => Boolean(error) && !error.status && !error.code;

module.exports = {
  SIZES,
  PERIODS,
  SECTIONS,
  LAYOUT_VERSION,
  memberOf,
  surfaceKey,
  gridColumns,
  sizeSpan,
  cardVisual,
  cardSizes,
  defaultSizeOf,
  cardSurfaces,
  surfaceCards,
  defaultLayout,
  normalizeLayout,
  moveCard,
  moveCardTo,
  dropIndex,
  removeCard,
  resizeCard,
  addCard,
  missingCards,
  restoreDefault,
  sameLayout,
  layoutPayload,
  availablePeriods,
  apiPeriod,
  summaryParams,
  indexValues,
  variation,
  formatPercent,
  formatValue,
  formatClock,
  seriesBars,
  cardState,
  isNetworkError,
};
