/*
 * State of one dashboard board: catalog of the surface, saved layout, values of the period and the
 * "Personalizar" draft. Values are read per board; one card failing never blocks the others.
 */
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  addCard,
  apiPeriod,
  availablePeriods,
  cardVisual,
  isNetworkError,
  missingCards,
  moveCard,
  moveCardTo,
  normalizeLayout,
  removeCard,
  resizeCard,
  restoreDefault,
  surfaceCards,
} from './dashboardBoardModel';
import {
  fetchBoardCards,
  fetchBoardLayout,
  fetchBoardValues,
  resetBoardLayout,
  saveBoardLayout,
} from './dashboardBoardApi';

export default function useDashboardBoard({surface = 'home', section = '', companyId, routeNames = null, active = true}) {
  const [cards, setCards] = useState([]);
  const [layout, setLayout] = useState(null);
  const [draft, setDraft] = useState(null);
  const [restored, setRestored] = useState(false);
  const [period, setPeriod] = useState('today');
  const [values, setValues] = useState({});
  const [status, setStatus] = useState('loading');
  const [valuesLoading, setValuesLoading] = useState(false);
  const [updatedAt, setUpdatedAt] = useState('');
  const [offline, setOffline] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const requestRef = useRef(0);
  const routeKey = routeNames ? routeNames.join('|') : '';

  const loadBoard = useCallback(async () => {
    if (!companyId) return;
    const request = ++requestRef.current;
    setStatus('loading');
    setDraft(null);
    setValues({});
    try {
      const [catalog, saved] = await Promise.all([
        fetchBoardCards({surface, section}),
        fetchBoardLayout({surface, section, companyId}),
      ]);
      if (request !== requestRef.current) return;
      const allowed = surfaceCards(catalog, {surface, section, routeNames});
      if (!allowed.length && surfaceCards(catalog, {surface, section}).length) {
        setStatus('no_access');
        return;
      }
      const next = normalizeLayout(saved, allowed);
      setCards(allowed);
      setLayout(next);
      setPeriod(next.period);
      setOffline(false);
      setStatus('ready');
    } catch (error) {
      if (request !== requestRef.current) return;
      setOffline(isNetworkError(error));
      setStatus('error');
    }
    // routeKey stands for routeNames, which callers rebuild on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyId, section, surface, routeKey]);

  useEffect(() => {
    if (active) loadBoard();
  }, [active, loadBoard]);

  const board = draft || layout;
  const placedIds = useMemo(() => (board?.cards || []).map(item => item.id), [board]);
  const seriesIds = useMemo(
    () => (board?.cards || []).filter(item => cardVisual(item.size) === 'chart').map(item => item.id),
    [board],
  );
  const placedKey = placedIds.join(',');
  const seriesKey = seriesIds.join(',');

  const loadValues = useCallback(
    async (onlyIds = null) => {
      const ids = onlyIds || placedIds;
      if (status !== 'ready' || !companyId || !ids.length) return;
      setValuesLoading(true);
      if (onlyIds) {
        setValues(current => {
          const next = {...current};
          onlyIds.forEach(id => delete next[id]);
          return next;
        });
      }
      try {
        const response = await fetchBoardValues({
          companyId,
          period: apiPeriod(period, cards),
          cardIds: ids,
          seriesIds: seriesIds.filter(id => ids.includes(id)),
        });
        setValues(current => (onlyIds ? {...current, ...response.values} : response.values));
        setUpdatedAt(response.summary?.updatedAt || new Date().toISOString());
        setOffline(false);
      } catch (error) {
        if (isNetworkError(error)) {
          // Keep the last values on screen with "Sem conexão · dados de HH:mm".
          setOffline(true);
        } else {
          setValues(current => {
            const next = {...current};
            ids.forEach(id => {
              next[id] = {id, status: 'error', error: 'load_failed'};
            });
            return next;
          });
        }
      } finally {
        setValuesLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [status, companyId, period, cards, placedKey, seriesKey],
  );

  // Only the board in view (not the draft) drives the reads, so editing does not refetch on every move.
  const layoutKey = (layout?.cards || []).map(item => `${item.id}:${item.size}`).join(',');
  useEffect(() => {
    if (active && status === 'ready') loadValues();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, status, period, layoutKey]);

  // A card added in the draft (or grown to a chart size) gets its value right away.
  useEffect(() => {
    if (!draft || valuesLoading) return;
    const pending = placedIds.filter(
      id => !values[id] || (seriesIds.includes(id) && values[id].status === 'ok' && values[id].series == null),
    );
    if (pending.length) loadValues(pending);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placedKey, seriesKey]);

  const startEditing = useCallback(() => {
    setNotice(null);
    setRestored(false);
    setDraft(layout);
  }, [layout]);

  const cancelEditing = useCallback(() => {
    setDraft(null);
    setRestored(false);
  }, []);

  const editDraft = useCallback(change => {
    setRestored(false);
    setDraft(current => (current ? change(current) : current));
  }, []);

  const actions = useMemo(
    () => ({
      remove: id => editDraft(current => removeCard(current, id)),
      move: (id, delta) => editDraft(current => moveCard(current, id, delta)),
      moveTo: (from, to) => editDraft(current => moveCardTo(current, from, to)),
      resize: (id, size) => editDraft(current => resizeCard(current, id, size, cards)),
      add: card => editDraft(current => addCard(current, card)),
      restore: () => {
        setDraft(current => (current ? restoreDefault(cards, current.period) : current));
        setRestored(true);
      },
    }),
    [cards, editDraft],
  );

  const save = useCallback(async () => {
    if (!draft) return;
    setSaving(true);
    try {
      if (restored) {
        await resetBoardLayout({surface, section, companyId});
      } else {
        await saveBoardLayout({surface, section, companyId, layout: {...draft, period}});
      }
      // Read back what the server kept (it drops forbidden ids and sizes).
      const saved = await fetchBoardLayout({surface, section, companyId});
      const next = normalizeLayout(saved, cards);
      setLayout(next);
      setDraft(null);
      setRestored(false);
      setNotice({tone: 'success', key: 'saved'});
    } catch (_) {
      setNotice({tone: 'danger', key: 'save_failed'});
    } finally {
      setSaving(false);
    }
  }, [cards, companyId, draft, period, restored, section, surface]);

  return {
    status,
    cards,
    board,
    editing: Boolean(draft),
    period,
    periods: availablePeriods(cards),
    setPeriod,
    values,
    valuesLoading,
    updatedAt,
    offline,
    saving,
    notice,
    dismissNotice: () => setNotice(null),
    missing: missingCards(board, cards),
    reload: loadBoard,
    refresh: () => loadValues(),
    retryCard: id => loadValues([id]),
    startEditing,
    cancelEditing,
    save,
    actions,
  };
}
