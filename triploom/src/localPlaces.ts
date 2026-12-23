import type { Destination } from './data';
import { countryCurrencies } from './countryCurrencies';

export const regionLabel = (code: string) => ({ TW: '台灣', CN: '中國', TR: '土耳其', KR: '韓國', US: '美國', GB: '英國', AU: '澳洲' } as Record<string, string>)[code] || new Intl.DisplayNames(['zh-TW'], { type: 'region' }).of(code) || code;
export const flagFor = (code: string) => String.fromCodePoint(...Array.from(code, c => 127397 + c.charCodeAt(0)));

export function makePlace(code: string, city: string, zone: string, lat: number, lng: number, id: string): Destination {
  return {
    id,
    city,
    country: regionLabel(code),
    flag: flagFor(code),
    currency: countryCurrencies[code] || '',
    zone,
    lat,
    lng
  };
}

// Curated multilingual aliases; independent of network availability.
const rows: [
  string,
  string,
  string,
  string,
  number,
  number
][] = [
  ['TW', '台中', 'Taichung|臺中|台中市|臺中市', 'Asia/Taipei', 24.1477, 120.6736],
  ['TW', '台北', 'Taipei|臺北|台北市', 'Asia/Taipei', 25.033, 121.565],
  ['TW', '新北', 'New Taipei|新北市', 'Asia/Taipei', 25.012, 121.465],
  ['TW', '桃園', 'Taoyuan|桃園市', 'Asia/Taipei', 24.993, 121.301],
  ['TW', '台南', 'Tainan|臺南|台南市', 'Asia/Taipei', 22.999, 120.227],
  ['TW', '高雄', 'Kaohsiung|高雄市', 'Asia/Taipei', 22.627, 120.301],
  ['TW', '新竹', 'Hsinchu|新竹市', 'Asia/Taipei', 24.804, 120.968],
  ['TW', '基隆', 'Keelung', 'Asia/Taipei', 25.128, 121.741],
  ['TW', '宜蘭', 'Yilan', 'Asia/Taipei', 24.757, 121.753],
  ['TW', '花蓮', 'Hualien', 'Asia/Taipei', 23.991, 121.611],
  ['TW', '台東', 'Taitung|臺東', 'Asia/Taipei', 22.755, 121.15],
  ['TW', '屏東', 'Pingtung', 'Asia/Taipei', 22.676, 120.494],
  ['TW', '彰化', 'Changhua', 'Asia/Taipei', 24.075, 120.544],
  ['TW', '南投', 'Nantou', 'Asia/Taipei', 23.91, 120.685],
  ['TW', '嘉義', 'Chiayi', 'Asia/Taipei', 23.48, 120.45],
  ['TW', '苗栗', 'Miaoli', 'Asia/Taipei', 24.56, 120.82],
  ['TW', '斗六', 'Douliu|雲林', 'Asia/Taipei', 23.71, 120.54],
  ['TW', '馬公', 'Magong|澎湖', 'Asia/Taipei', 23.565, 119.58],
  ['TW', '金城', 'Jincheng|金門', 'Asia/Taipei', 24.43, 118.32],
  ['TW', '南竿', 'Nangan|馬祖|連江', 'Asia/Taipei', 26.15, 119.93],
  ['CN', '北京', 'Beijing|北京市|Peking', 'Asia/Shanghai', 39.9042, 116.4074],
  ['CN', '上海', 'Shanghai', 'Asia/Shanghai', 31.23, 121.47],
  ['CN', '廣州', 'Guangzhou', 'Asia/Shanghai', 23.13, 113.26],
  ['CN', '深圳', 'Shenzhen', 'Asia/Shanghai', 22.54, 114.06],
  ['CN', '成都', 'Chengdu', 'Asia/Shanghai', 30.57, 104.07],
  ['CN', '重慶', 'Chongqing', 'Asia/Shanghai', 29.56, 106.55],
  ['TR', '安卡拉', 'Ankara', 'Europe/Istanbul', 39.9334, 32.8597],
  ['TR', '伊斯坦堡', 'Istanbul|伊斯坦布爾|İstanbul', 'Europe/Istanbul', 41.0082, 28.9784],
  ['JP', '東京', 'Tokyo|东京', 'Asia/Tokyo', 35.676, 139.65],
  ['JP', '京都', 'Kyoto', 'Asia/Tokyo', 35.0116, 135.7681],
  ['JP', '大阪', 'Osaka', 'Asia/Tokyo', 34.69, 135.5],
  ['JP', '福岡', 'Fukuoka', 'Asia/Tokyo', 33.59, 130.4],
  ['JP', '熊本', 'Kumamoto', 'Asia/Tokyo', 32.803, 130.708],
  ['KR', '首爾', 'Seoul|首尔', 'Asia/Seoul', 37.566, 126.978],
  ['TH', '曼谷', 'Bangkok', 'Asia/Bangkok', 13.756, 100.502],
  ['FR', '巴黎', 'Paris', 'Europe/Paris', 48.856, 2.352],
  ['GB', '倫敦', 'London', 'Europe/London', 51.507, -0.128],
  ['US', '紐約', 'New York|NYC', 'America/New_York', 40.713, -74.006],
  ['AU', '雪梨', 'Sydney|悉尼', 'Australia/Sydney', -33.869, 151.209],
  ['SG', '新加坡', 'Singapore', 'Asia/Singapore', 1.352, 103.82],
  ['HK', '香港', 'Hong Kong', 'Asia/Hong_Kong', 22.3193, 114.1694],
  ['MO', '澳門', 'Macau|Macao', 'Asia/Macau', 22.1987, 113.5439]
];
export const localPlaces = rows.map(([code, city, aliases, zone, lat, lng]) => ({
  code,
  aliases: [city, ...aliases.split('|')],
  place: makePlace(code, city, zone, lat, lng, `local-${code}-${aliases.split('|')[0].toLowerCase()}`)
}));
