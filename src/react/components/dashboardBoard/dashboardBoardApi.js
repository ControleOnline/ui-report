// Reads the single dashboard catalog, the card values and the saved layout (api-platform-report#22/#23).
import {api} from '@controleonline/ui-common/src/api';
import {memberOf, indexValues, summaryParams, surfaceKey, layoutPayload} from './dashboardBoardModel';

const deviceTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch (_) {
    return '';
  }
};

const layoutUrl = (surface, section) =>
  `report/dashboard/layouts/${encodeURIComponent(surfaceKey(surface, section))}`;

export async function fetchBoardCards({surface, section}) {
  const params = {surface};
  if (surface === 'section' && section) params.section = section;
  return memberOf(await api.fetch('report/dashboard/cards', {params}));
}

export async function fetchBoardValues({companyId, period, cardIds, seriesIds}) {
  if (!companyId || !cardIds?.length) return {values: {}, summary: {}};
  const response = await api.fetch('report/dashboard/summary', {
    params: summaryParams({companyId, period, cardIds, seriesIds, timezone: deviceTimezone()}),
  });
  return {values: indexValues(response), summary: response?.summary || response?.['hydra:summary'] || {}};
}

/** Saved layout, or null when the user has none (the board then uses every card of the surface). */
export async function fetchBoardLayout({surface, section, companyId}) {
  try {
    return await api.fetch(layoutUrl(surface, section), {params: {companyId: Number(companyId)}});
  } catch (error) {
    if (error?.status === 404) return null;
    throw error;
  }
}

export async function saveBoardLayout({surface, section, companyId, layout}) {
  return api.put(layoutUrl(surface, section), layoutPayload(layout), {params: {companyId: Number(companyId)}});
}

export async function resetBoardLayout({surface, section, companyId}) {
  return api.delete(layoutUrl(surface, section), {params: {companyId: Number(companyId)}});
}
