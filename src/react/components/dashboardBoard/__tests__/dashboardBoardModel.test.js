// Run: node --test src/react/components/dashboardBoard/__tests__/
const test = require('node:test');
const assert = require('node:assert/strict');
const m = require('../dashboardBoardModel');
const {PT_BR, createDashboardText, cardText} = require('../dashboardBoardTexts');

const CARDS = [
  {id: 'closed-sales', section: 'sales', surfaces: ['home', 'section', 'widget'], sizes: ['2x1', '2x2', '4x2'], defaultSize: '2x2', permission: 'OrderHistoryPage', periods: ['today', '7d', '30d', 'month'], position: 1},
  {id: 'period-orders', section: 'sales', surfaces: ['home', 'section'], sizes: ['1x1', '2x1'], permission: 'OrderHistoryPage', position: 2},
  {id: 'open-orders', section: 'sales', kind: 'pending', surfaces: ['home', 'section'], permission: 'OrderHistoryPage', position: 3},
  {id: 'clients', section: 'customers', surfaces: ['home', 'section'], sizes: ['1x1'], permission: 'ClientsIndex', position: 4},
];

test('grid has 4 columns on the computer and 2 on the phone; wide cards fill the phone', () => {
  assert.equal(m.gridColumns(1280), 4);
  assert.equal(m.gridColumns(390), 2);
  assert.deepEqual(m.sizeSpan('4x2', 2), {cols: 2, rows: 2});
  assert.deepEqual(m.sizeSpan('4x2', 4), {cols: 4, rows: 2});
  assert.deepEqual(m.sizeSpan('2x1', 2), {cols: 2, rows: 1});
  assert.deepEqual(m.sizeSpan('bogus', 4), {cols: 1, rows: 1});
});

test('card visual follows the size', () => {
  assert.equal(m.cardVisual('1x1'), 'number');
  assert.equal(m.cardVisual('2x1'), 'variation');
  assert.equal(m.cardVisual('2x2'), 'chart');
  assert.equal(m.cardVisual('4x2'), 'chart');
});

test('surface cards: section filter, permission by runtime menu, v1 compatibility', () => {
  assert.deepEqual(m.surfaceCards(CARDS, {surface: 'section', section: 'sales'}).map(c => c.id), ['closed-sales', 'period-orders', 'open-orders']);
  assert.deepEqual(m.surfaceCards(CARDS, {surface: 'home', routeNames: ['ClientsIndex']}).map(c => c.id), ['clients']);
  assert.deepEqual(m.surfaceCards(CARDS, {surface: 'widget'}).map(c => c.id), ['closed-sales']);
  const v1 = [{id: 'a', widgetSizes: ['2x1']}, {id: 'b', widgetSizes: []}, {id: 'c', active: false}];
  assert.deepEqual(m.surfaceCards(v1, {surface: 'widget'}).map(c => c.id), ['a']);
  assert.deepEqual(m.surfaceCards(v1, {surface: 'home'}).map(c => c.id), ['a', 'b']);
});

test('surface key matches the layout endpoint', () => {
  assert.equal(m.surfaceKey('section', 'sales'), 'section:sales');
  assert.equal(m.surfaceKey('home'), 'home');
  assert.equal(m.surfaceKey('widget'), 'widget');
});

test('default layout = every card of the surface in catalog order with its default size', () => {
  const layout = m.defaultLayout(CARDS);
  assert.deepEqual(layout.cards, [
    {id: 'closed-sales', size: '2x2'},
    {id: 'period-orders', size: '1x1'},
    {id: 'open-orders', size: '1x1'},
    {id: 'clients', size: '1x1'},
  ]);
  assert.equal(layout.period, 'today');
  assert.equal(layout.default, true);
});

test('saved layout drops unknown/duplicate ids and sizes the card does not accept; empty stays empty', () => {
  const layout = m.normalizeLayout(
    {cards: [{id: 'clients', size: '4x2'}, {id: 'gone', size: '1x1'}, {id: 'closed-sales', size: '4x2'}, {id: 'clients', size: '1x1'}], period: '30d'},
    CARDS,
  );
  assert.deepEqual(layout.cards, [{id: 'clients', size: '1x1'}, {id: 'closed-sales', size: '4x2'}]);
  assert.equal(layout.period, '30d');
  assert.deepEqual(m.normalizeLayout({cards: []}, CARDS).cards, []);
  assert.equal(m.normalizeLayout(null, CARDS).cards.length, 4);
  assert.equal(m.normalizeLayout({default: true, cards: [{id: 'clients'}]}, CARDS).cards.length, 4);
});

test('order: arrows and drag drop', () => {
  const layout = m.defaultLayout(CARDS);
  const ids = l => l.cards.map(c => c.id);
  assert.deepEqual(ids(m.moveCard(layout, 'open-orders', -1)), ['closed-sales', 'open-orders', 'period-orders', 'clients']);
  assert.deepEqual(ids(m.moveCard(layout, 'closed-sales', -1)), ids(layout));
  assert.deepEqual(ids(m.moveCard(layout, 'clients', 1)), ids(layout));
  assert.deepEqual(ids(m.moveCardTo(layout, 0, 3)), ['period-orders', 'open-orders', 'clients', 'closed-sales']);
  assert.equal(m.moveCard(layout, 'open-orders', 1).default, false);
  // Dragging one cell right and one row down on a 2-column grid moves 3 positions.
  assert.equal(m.dropIndex({fromIndex: 0, dx: 160, dy: 140, cellWidth: 150, cellHeight: 140, columns: 2, count: 4}), 3);
  assert.equal(m.dropIndex({fromIndex: 1, dx: -900, dy: 0, cellWidth: 150, cellHeight: 140, columns: 4, count: 4}), 0);
  assert.equal(m.dropIndex({fromIndex: 1, dx: 10, dy: 5, cellWidth: 150, cellHeight: 140, columns: 4, count: 4}), 1);
});

test('resize only to accepted sizes', () => {
  const layout = m.defaultLayout(CARDS);
  assert.equal(m.resizeCard(layout, 'closed-sales', '4x2', CARDS).cards[0].size, '4x2');
  assert.equal(m.resizeCard(layout, 'closed-sales', '1x1', CARDS), layout);
  assert.equal(m.resizeCard(layout, 'clients', '2x2', CARDS), layout);
  assert.equal(m.resizeCard(layout, 'nope', '1x1', CARDS), layout);
  assert.deepEqual(m.cardSizes({}), ['1x1', '2x1']);
});

test('remove, add back what is missing, restore default', () => {
  let layout = m.defaultLayout(CARDS);
  layout = m.removeCard(layout, 'period-orders');
  layout = m.removeCard(layout, 'clients');
  assert.deepEqual(m.missingCards(layout, CARDS).map(c => c.id), ['period-orders', 'clients']);
  layout = m.addCard(layout, CARDS[3]);
  assert.deepEqual(layout.cards.at(-1), {id: 'clients', size: '1x1'});
  assert.equal(m.addCard(layout, CARDS[3]), layout);
  assert.deepEqual(m.missingCards(layout, CARDS).map(c => c.id), ['period-orders']);
  const restored = m.restoreDefault(CARDS, '7d');
  assert.equal(restored.cards.length, 4);
  assert.equal(restored.period, '7d');
  assert.equal(m.sameLayout(restored, m.defaultLayout(CARDS, '7d')), true);
});

test('payload sent to the layout endpoint', () => {
  const layout = {...m.defaultLayout(CARDS), period: 'bogus', default: true};
  assert.deepEqual(m.layoutPayload(layout), {
    version: 1,
    cards: [{id: 'closed-sales', size: '2x2'}, {id: 'period-orders', size: '1x1'}, {id: 'open-orders', size: '1x1'}, {id: 'clients', size: '1x1'}],
    period: 'today',
  });
});

test('periods: chips limited to what the catalog answers, v1 alias for 7 days', () => {
  assert.deepEqual(m.availablePeriods(CARDS), ['today', '7d', '30d', 'month']);
  assert.deepEqual(m.availablePeriods([{id: 'x', periods: ['today', 'week', 'all']}]), ['today', '7d']);
  assert.deepEqual(m.availablePeriods([{id: 'x'}]), ['today', '7d', '30d', 'month']);
  assert.equal(m.apiPeriod('7d', [{periods: ['today', 'week']}]), 'week');
  assert.equal(m.apiPeriod('7d', CARDS), '7d');
  assert.deepEqual(m.summaryParams({companyId: '3', period: '7d', cardIds: ['a', 'b'], seriesIds: ['a'], timezone: 'America/Sao_Paulo'}), {
    companyId: 3, period: '7d', cards: 'a,b', compare: 1, series: 'a', timezone: 'America/Sao_Paulo',
  });
});

test('variation: rise is good for metrics and bad for pending', () => {
  assert.deepEqual(m.variation(120, 100), {percent: 20, direction: 'up', tone: 'success'});
  assert.equal(m.variation(80, 100).tone, 'danger');
  assert.equal(m.variation(12, 10, 'pending').tone, 'danger');
  assert.equal(m.variation(5, 10, 'pending').tone, 'success');
  assert.equal(m.variation(10, 10).tone, 'neutral');
  assert.equal(m.variation(10, 0), null);
  assert.equal(m.variation(10, null), null);
  assert.equal(m.formatPercent(20), '+20%');
  assert.equal(m.formatPercent(-12.5), '−12,5%');
});

test('card state per card', () => {
  assert.equal(m.cardState(undefined, {}, true), 'loading');
  assert.equal(m.cardState({status: 'error', error: 'load_failed'}, {}), 'error');
  assert.equal(m.cardState({status: 'unavailable'}, {}), 'unavailable');
  assert.equal(m.cardState({status: 'ok', value: 0, previous: 0, series: [{value: 0}]}, {}), 'empty');
  assert.equal(m.cardState({status: 'ok', value: 0, previous: 4}, {}), 'ok');
  assert.equal(m.cardState({status: 'ok', value: null}, {}), 'empty');
  assert.equal(m.cardState({status: 'ok', value: 1530.5}, {format: 'money'}), 'ok');
});

test('formatting and clock', () => {
  assert.equal(m.formatValue(1530.5, 'money'), 'R$ 1.530,50');
  assert.equal(m.formatValue(1234, 'integer'), '1.234');
  assert.equal(m.formatValue(null, 'integer'), '—');
  assert.equal(m.formatClock(new Date(2026, 11, 28, 9, 5)), '09:05');
  assert.equal(m.formatClock('nope'), '');
  assert.deepEqual(m.seriesBars([{date: 'a', value: 5}, {date: 'b', value: 10}]).map(b => b.ratio), [0.5, 1]);
});

test('network errors keep the last values (offline); HTTP errors do not', () => {
  assert.equal(m.isNetworkError(new TypeError('Failed to fetch')), true);
  assert.equal(m.isNetworkError(Object.assign(new Error('x'), {status: 500, code: 500})), false);
});

test('texts: pt-BR fallback while the translate row is missing; revised row wins', () => {
  const missing = (store, type, key) => key.replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
  assert.equal(createDashboardText(missing)('empty_board_title'), PT_BR.empty_board_title);
  assert.equal(createDashboardText(() => 'Painel do gestor')('title_home'), 'Painel do gestor');
  assert.equal(createDashboardText(null)('saved'), 'Layout salvo para você nesta empresa.');
  for (const value of Object.values(PT_BR)) assert.ok(value.length <= 255, value);
  const card = {id: 'clients', title: 'Clientes', titleKey: {store: 'configs', type: 'metric', key: 'clients'}};
  assert.equal(cardText(missing, card, 'title'), 'Clientes');
  assert.equal(cardText(() => 'Clientes ativos', card, 'title'), 'Clientes ativos');
});
