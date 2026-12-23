import type { Destination } from '../data';
import { makePlace } from '../localPlaces';

type Row = [
  string,
  string,
  string,
  string,
  string,
  number,
  number,
  number
];
type Index = {
  rows: Row[];
  index: Record<string, number[]>;
};
let pending: Promise<Index | null> | undefined;

export function loadGlobalIndex() {
  return pending ??= (fetch(`${import.meta.env.BASE_URL}geo/cities.json`, { signal: AbortSignal.timeout(15000) }).then(async (r) => {
    if (!r.ok)
      return null;
    const d = await r.json();
    return Array.isArray(d.rows) && d.index ? d as Index : null;
  }).catch(() => null));
}

export async function globalLookup(keys: string[], code: string): Promise<Destination[]> {
  const d = await loadGlobalIndex();
  if (!d)
    return [];
  const ids = new Set(keys.flatMap(k => Object.prototype.hasOwnProperty.call(d.index, k) ? d.index[k] : []));
  return [...ids].map(i => d.rows[i]).filter(r => r && (!code || r[3] === code)).sort((a, b) => b[7] - a[7]).slice(0, 30).map(r => makePlace(r[3], r[1] === r[2] ? r[1] : `${r[1]} (${r[2]})`, r[4], r[5], r[6], `geo-${r[0]}`));
}
