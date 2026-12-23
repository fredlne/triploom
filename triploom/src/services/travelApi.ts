import { globalLookup } from './globalIndex';
import { cities, type Destination } from '../data';
import * as OpenCC from 'opencc-js';
import { countryCurrencies } from '../countryCurrencies';
import { countryPlaces } from '../countryPlaces';
import { localPlaces, makePlace, flagFor, regionLabel } from '../localPlaces';

export interface Weather {
  temperature: number;
  code: number;
  time: string;
  days: {
    date: string;
    min: number;
    max: number;
    code: number;
  }[];
}

export interface Rates {
  rates: Record<string, number>;
  updated: number;
  next: number;
}

async function json(url: string, signal?: AbortSignal) {
  const r = await fetch(url, { signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(12000)]) : AbortSignal.timeout(12000) });
  if (!r.ok)
    throw new Error(`HTTP ${r.status}`);
  return r.json();
}

const cache = new Map<string, {
  at: number;
  data: Weather;
}>();

export async function getWeather(c: Destination, signal?: AbortSignal): Promise<Weather> {
  if (c.countryOnly)
    throw new Error('請先指定城市');
  const id = `${c.lat},${c.lng},${c.zone}`;
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < 600000)
    return hit.data;
  const q = new URLSearchParams({
    latitude: String(c.lat),
    longitude: String(c.lng),
    current: 'temperature_2m,weather_code',
    daily: 'weather_code,temperature_2m_min,temperature_2m_max',
    timezone: c.zone,
    forecast_days: '3'
  });
  const d = await json(`https://api.open-meteo.com/v1/forecast?${q}`, signal);
  if (!Number.isFinite(d.current?.temperature_2m) || !Array.isArray(d.daily?.time))
    throw new Error('天氣格式錯誤');
  const data: Weather = {
    temperature: d.current.temperature_2m,
    code: d.current.weather_code,
    time: d.current.time,
    days: d.daily.time.map((date: string, i: number) => ({
      date,
      min: d.daily.temperature_2m_min[i],
      max: d.daily.temperature_2m_max[i],
      code: d.daily.weather_code[i]
    }))
  };
  cache.set(id, { at: Date.now(), data });
  return data;
}

export async function getRates(signal?: AbortSignal): Promise<Rates> {
  const key = 'triptogether-rates-v2';
  try {
    const c = JSON.parse(localStorage.getItem(key) || 'null');
    if (c?.rates?.TWD === 1 && c.next > Date.now() / 1000)
      return c;
  }
  catch { }
  const d = await json('https://open.er-api.com/v6/latest/TWD', signal);
  if (d.result !== 'success' || d.rates?.TWD !== 1)
    throw new Error('匯率格式錯誤');
  const data = { rates: d.rates, updated: d.time_last_update_unix, next: d.time_next_update_unix };
  try {
    localStorage.setItem(key, JSON.stringify(data));
  }
  catch { }
  return data;
}

export function weatherLabel(code: number) {
  return code === 0 ? '晴天' : code <= 3 ? '多雲' : code <= 48 ? '有霧' : code <= 67 ? '降雨' : code <= 77 ? '降雪' : code <= 82 ? '陣雨' : code <= 86 ? '陣雪' : '雷雨';
}

// Native colorful Emoji; the label remains separate for screen readers and typography.
export function weatherEmoji(code: number) {
  return code === 0 ? '☀️' : code <= 3 ? '⛅' : code <= 48 ? '🌫️' : code <= 67 ? '🌧️' : code <= 77 ? '❄️' : code <= 82 ? '🌧️' : code <= 86 ? '❄️' : '⛈️';
}

export function convert(amount: number, from: string, to: string, rates: Record<string, number>) {
  return Number.isFinite(amount) && amount >= 0 && rates[from] > 0 && rates[to] > 0 ? amount / rates[from] * rates[to] : null;
}

const simplify = OpenCC.Converter({ from: 'tw', to: 'cn' });
const traditional = OpenCC.Converter({ from: 'cn', to: 'tw' });
export const normalizePlace = (s: string) => simplify(s.normalize('NFKD')).toLowerCase().replace(/[\u0300-\u036f\s,，、·・/.'’-]+/g, '').replace(/臺/g, '台');
const norm = normalizePlace;
const zhRegions = new Intl.DisplayNames(['zh-TW'], { type: 'region' });
const enRegions = new Intl.DisplayNames(['en'], { type: 'region' });
const aliases: Record<string, string[]> = {
  CN: ['中國', '中国', 'China', '中華人民共和國'],
  TW: ['台灣', '臺灣', 'Taiwan', '中華民國'],
  US: ['美國', 'USA', 'United States'],
  GB: ['英國', 'UK', 'United Kingdom'],
  KR: ['韓國', 'South Korea'],
  JP: ['日本', 'Japan'],
  AU: ['澳洲', '澳大利亞', 'Australia'],
  TR: ['土耳其', 'Turkey', 'Türkiye', 'Turkiye'],
  AE: ['阿聯酋', 'UAE'],
  CZ: ['捷克', 'Czech Republic'],
  VN: ['越南', 'Vietnam']
};
const regionNames = Object.keys(countryCurrencies).flatMap(code => [
  regionLabel(code),
  zhRegions.of(code) || '',
  enRegions.of(code) || '',
  ...(aliases[code] || []),
  ...(countryPlaces[code]?.names || [])
].filter(n => n.length > 2 || /[^a-z]/i.test(n)).map(name => ({ code, name: norm(name) }))).sort((a, b) => b.name.length - a.name.length);

function parse(raw: string) {
  const n = norm(raw);
  const exact = regionNames.find(r => r.name === n);
  if (exact)
    return { code: exact.code, city: countryPlaces[exact.code]?.capital || raw, countryOnly: true };
  for (const r of regionNames) {
    if (r.name.length < 2)
      continue;
    if (n.startsWith(r.name) && n.length > r.name.length) {
      if (/^[a-z]/.test(r.name)) {
        const parts = raw.split(/[\s,，·]+/);
        const i = parts.findIndex((_, i) => norm(parts.slice(0, i + 1).join(' ')) === r.name);
        if (i < 0 || i === parts.length - 1)
          continue;
        return { code: r.code, city: parts.slice(i + 1).join(' '), countryOnly: false };
      }
      return { code: r.code, city: n.slice(r.name.length), countryOnly: false };
    }
  }
  const parts = raw.split(/[,，·]+/);
  if (parts.length > 1) {
    const suffix = regionNames.find(r => r.name === norm(parts[parts.length - 1]));
    if (suffix)
      return { code: suffix.code, city: parts.slice(0, -1).join(' ').trim(), countryOnly: false };
  }
  return { code: '', city: raw, countryOnly: false };
}

const cityKey = (s: string) => norm(s).replace(/市$/, '');

export function offlinePlaces(term: string): Destination[] {
  const { code, city, countryOnly } = parse(term.trim());
  const k = cityKey(city);
  const result = localPlaces.filter(r => (!code || r.code === code) && r.aliases.some(a => cityKey(a) === k)).map(r => r.place);
  for (const c of cities) {
    if ((!code || c.flag === flagFor(code)) && [c.city, c.id].some(a => cityKey(a) === k) && !result.some(r => Math.abs(r.lat - c.lat) < .1 && Math.abs(r.lng - c.lng) < .1))
      result.push(c);
  }
  if (countryOnly)
    return [{ ...makePlace(code, '尚未指定城市', '', 0, 0, `country-${code}`), countryOnly: true }];
  return result;
}

export function isCountryQuery(term: string) {
  return parse(term.trim()).countryOnly;
}

const geoCache = new Map<string, Destination[]>();

export async function searchPlaces(term: string, signal?: AbortSignal): Promise<Destination[]> {
  const raw = term.normalize('NFKC').trim();
  if (raw.length < 2)
    return [];
  const { code, city, countryOnly } = parse(raw);
  const local = offlinePlaces(raw);
  if (countryOnly)
    return local;
  const global = await globalLookup([norm(city), cityKey(city)], code);
  if (signal?.aborted)
    throw new DOMException('Aborted', 'AbortError');
  if (global.length)
    return [
      ...global,
      ...local.filter(p => !global.some(g => g.country === p.country && Math.abs(g.lat - p.lat) < .2 && Math.abs(g.lng - p.lng) < .2))
    ].slice(0, 30);
  if (local.length)
    return local;
  const key = norm(raw);
  const cached = geoCache.get(key);
  if (cached)
    return cached;
  const k = cityKey(city);
  const alias = localPlaces.find(r => (!code || r.code === code) && r.aliases.some(a => cityKey(a) === k));
  const variants = [...new Set([city, simplify(city), traditional(city), city.replace(/市$/, ''), alias?.aliases[1]].filter((x): x is string => !!x && x.length >= 2))].slice(0, 4);
  const jobs = variants.flatMap(name => ['zh', 'en'].map(async (language) => {
    const params = new URLSearchParams({ name, count: '15', language, format: 'json' });
    if (code)
      params.set('country_code', code);
    const d = await json(`https://geocoding-api.open-meteo.com/v1/search?${params}`, signal);
    return (d.results || []).filter((r: any) => r.timezone && /^[A-Z]{2}$/.test(r.country_code) && Number.isFinite(r.latitude) && Number.isFinite(r.longitude) && (!code || r.country_code === code) && (!r.feature_code || /^(P|ADM)/.test(r.feature_code))).map((r: any) => makePlace(r.country_code, traditional(r.name) + (r.admin1 && r.admin1 !== r.name ? ` (${traditional(r.admin1)})` : ''), r.timezone, r.latitude, r.longitude, `geo-${r.id}`)) as Destination[];
  }));
  const settled = await Promise.allSettled(jobs);
  if (signal?.aborted)
    throw new DOMException('Aborted', 'AbortError');
  const found = new Map<string, Destination>();
  for (const item of settled)
    if (item.status === 'fulfilled')
      for (const p of item.value)
        if (!found.has(p.id))
          found.set(p.id, p);
  // Offline global English city index, loaded only when necessary.
  if (!found.size) {
    try {
      const m = await import('city-timezones');
      const data = m.default || m;
      const rows = data.lookupViaCity(city);
      for (const r of rows) {
        const cc = r.iso2?.toUpperCase();
        if (!cc || !r.timezone || (code && cc !== code) || !Number.isFinite(r.lat) || !Number.isFinite(r.lng))
          continue;
        const p = makePlace(cc, r.city + (r.province ? ` (${r.province})` : ''), r.timezone, r.lat, r.lng, `world-${cc}-${r.lat}-${r.lng}`);
        found.set(p.id, p);
      }
    }
    catch (e) {
      if (signal?.aborted)
        throw e;
    }
  }
  const result = [...found.values()].slice(0, 15);
  if (result.length)
    geoCache.set(key, result);
  if (!result.length && settled.every(x => x.status === 'rejected'))
    throw new Error('地點服務無法連線');
  return result;
}
