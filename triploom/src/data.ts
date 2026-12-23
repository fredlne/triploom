import type { Budget } from './budget';

export interface Destination {
  id: string;
  countryOnly?: boolean;
  country: string;
  city: string;
  flag: string;
  currency: string;
  zone: string;
  lat: number;
  lng: number;
}

export const cities: Destination[] = [
  {
    id: 'kumamoto',
    country: '日本',
    city: '熊本',
    flag: '🇯🇵',
    currency: 'JPY',
    zone: 'Asia/Tokyo',
    lat: 32.803,
    lng: 130.708
  },
  {
    id: 'tokyo',
    country: '日本',
    city: '東京',
    flag: '🇯🇵',
    currency: 'JPY',
    zone: 'Asia/Tokyo',
    lat: 35.676,
    lng: 139.65
  },
  {
    id: 'osaka',
    country: '日本',
    city: '大阪',
    flag: '🇯🇵',
    currency: 'JPY',
    zone: 'Asia/Tokyo',
    lat: 34.69,
    lng: 135.5
  },
  {
    id: 'seoul',
    country: '韓國',
    city: '首爾',
    flag: '🇰🇷',
    currency: 'KRW',
    zone: 'Asia/Seoul',
    lat: 37.566,
    lng: 126.978
  },
  {
    id: 'bangkok',
    country: '泰國',
    city: '曼谷',
    flag: '🇹🇭',
    currency: 'THB',
    zone: 'Asia/Bangkok',
    lat: 13.756,
    lng: 100.502
  },
  {
    id: 'singapore',
    country: '新加坡',
    city: '新加坡',
    flag: '🇸🇬',
    currency: 'SGD',
    zone: 'Asia/Singapore',
    lat: 1.352,
    lng: 103.82
  },
  {
    id: 'paris',
    country: '法國',
    city: '巴黎',
    flag: '🇫🇷',
    currency: 'EUR',
    zone: 'Europe/Paris',
    lat: 48.856,
    lng: 2.352
  },
  {
    id: 'nyc',
    country: '美國',
    city: '紐約',
    flag: '🇺🇸',
    currency: 'USD',
    zone: 'America/New_York',
    lat: 40.713,
    lng: -74.006
  },
  {
    id: 'london',
    country: '英國',
    city: '倫敦',
    flag: '🇬🇧',
    currency: 'GBP',
    zone: 'Europe/London',
    lat: 51.507,
    lng: -0.128
  },
  {
    id: 'sydney',
    country: '澳洲',
    city: '雪梨',
    flag: '🇦🇺',
    currency: 'AUD',
    zone: 'Australia/Sydney',
    lat: -33.869,
    lng: 151.209
  },
  {
    id: 'taipei',
    country: '台灣',
    city: '台北',
    flag: '🇹🇼',
    currency: 'TWD',
    zone: 'Asia/Taipei',
    lat: 25.033,
    lng: 121.565
  }
];

export interface Activity {
  id: string;
  date: string;
  time: string;
  title: string;
  category: string;
  place: string;
  note: string;
  website?: string;
  imageIds?: string[];
}

export interface Trip {
  id: string;
  name: string;
  cityId: string;
  place?: Destination;
  arrival: string;
  departure: string;
  people: number;
  note: string;
  activities?: Activity[];
  budget?: Budget;
}

export const destination = (id: string) => cities.find(c => c.id === id) || cities[0]!;
export const tripDestination = (t: Trip) => t.place || destination(t.cityId);

export function days(t: Trip) {
  return Math.round((Date.parse(t.departure.slice(0, 10) + 'T00:00:00Z') - Date.parse(t.arrival.slice(0, 10) + 'T00:00:00Z')) / 86400000) + 1;
}

export function localDate(now: Date, zone: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).format(now).replace(' ', 'T');
}

export function status(t: Trip, now: Date) {
  if (tripDestination(t).countryOnly)
    return '規劃中';
  const n = localDate(now, tripDestination(t).zone);
  return n < t.arrival ? '規劃中' : n > t.departure ? '已完成' : '旅遊中';
}
