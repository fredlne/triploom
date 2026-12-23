import { countryCurrencies } from './countryCurrencies';

export interface CurrencyChoice {
  id: string;
  code: string;
  region: string;
  name: string;
  english: string;
  flag: string;
  keywords: string;
}

const zhRegions = new Intl.DisplayNames(['zh-TW'], { type: 'region' });
const enRegions = new Intl.DisplayNames(['en'], { type: 'region' });
const cnRegions = new Intl.DisplayNames(['zh-CN'], { type: 'region' });
const zhCurrencies = new Intl.DisplayNames(['zh-TW'], { type: 'currency' });
const enCurrencies = new Intl.DisplayNames(['en'], { type: 'currency' });
const cnCurrencies = new Intl.DisplayNames(['zh-CN'], { type: 'currency' });

const countryAliases: Record<string, string> = {
  TW: '台灣 臺灣 Taiwan ROC 台幣 新台幣 新臺幣',
  US: '美國 美国 USA US United States America 美金 美元',
  GB: '英國 英国 UK Britain United Kingdom 英鎊 英镑',
  CN: '中國 中国 China PRC 人民幣 人民币',
  JP: '日本 Japan 日幣 日币 日圓 日元',
  KR: '韓國 韩国 South Korea Korea 韓元 韩元 韓幣',
  AU: '澳洲 澳大利亞 澳大利亚 Australia 澳幣',
  NZ: '紐西蘭 新西蘭 新西兰 New Zealand',
  HK: '香港 Hong Kong 港幣 港币',
  MO: '澳門 澳门 Macau Macao',
  SG: '新加坡 Singapore 星幣',
  TH: '泰國 泰国 Thailand 泰銖 泰铢',
  VN: '越南 Vietnam Viet Nam',
  TR: '土耳其 Turkey Türkiye',
  AE: '阿聯酋 阿拉伯聯合大公國 阿拉伯联合酋长国 UAE United Arab Emirates',
  EU: '歐洲 欧洲 歐元區 欧元区 Eurozone European Union EUR 歐元 欧元',
  CH: '瑞士 Switzerland 瑞士法郎',
  RU: '俄羅斯 俄罗斯 Russia Russian Federation',
};

const preferred: Record<string, string> = {
  EUR: 'EU', USD: 'US', GBP: 'GB', AUD: 'AU', NZD: 'NZ',
  CHF: 'CH', XAF: 'CM', XOF: 'SN', XCD: 'AG', XPF: 'PF',
  CNY: 'CN', CNH: 'CN', CLF: 'CL', INR: 'IN', NOK: 'NO',
  DKK: 'DK', ZAR: 'ZA', ILS: 'IL', MAD: 'MA', SHP: 'SH',
};

const supplementary: [string, string][] = [
  ['EU', 'EUR'],
  ['CN', 'CNH'],
  ['CL', 'CLF'],
  ['BT', 'BTN'],
  ['PA', 'PAB'],
  ['SV', 'SVC'],
];

export function normalizeCurrencyQuery(value: string) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/臺/g, '台').replace(/[\s'’._-]+/g, '');
}

function flag(region: string) {
  return /^[A-Z]{2}$/.test(region) ? String.fromCodePoint(...Array.from(region, c => 127397 + c.charCodeAt(0))) : '🌐';
}

function choice(region: string, code: string): CurrencyChoice {
  const name = region === 'EU' ? '歐元區' : region === 'TW' ? '台灣' : region === 'AU' ? '澳洲' : region === 'KR' ? '韓國' : region ? zhRegions.of(region) || region : zhCurrencies.of(code) || code;
  const english = region === 'EU' ? 'Eurozone' : region ? enRegions.of(region) || region : enCurrencies.of(code) || code;
  const keywords = [name, english, region ? cnRegions.of(region) : '', region, code,
    countryAliases[region], zhCurrencies.of(code), enCurrencies.of(code), cnCurrencies.of(code)]
    .filter(Boolean).join(' ');
  return { id: (region || 'currency') + ':' + code, code, region, name, english, flag: flag(region), keywords };
}

// Every mapped country is searchable, even if it shares its currency with another.
export function buildCurrencyOptions(availableCodes: string[]): CurrencyChoice[] {
  const entries = [...Object.entries(countryCurrencies), ...supplementary]
    .filter(([region, code]) => /^[A-Z]{2}$/.test(region) && /^[A-Z]{3}$/.test(code));
  const rows = new Map<string, CurrencyChoice>();
  for (const [region, code] of entries) {
    const item = choice(region, code);
    rows.set(item.id, item);
  }
  for (const code of availableCodes.filter(c => /^[A-Z]{3}$/.test(c))) {
    if (![...rows.values()].some(item => item.code === code)) {
      // Special units and unmapped currencies do not have a single national flag.
      const item = choice('', code);
      rows.set(item.id, item);
    }
  }
  const popular = ['TW:TWD', 'JP:JPY', 'KR:KRW', 'US:USD', 'EU:EUR', 'HK:HKD', 'TH:THB', 'GB:GBP', 'AU:AUD', 'SG:SGD'];
  return [...rows.values()].sort((a, b) => {
    const ai = popular.indexOf(a.id), bi = popular.indexOf(b.id);
    if (ai >= 0 || bi >= 0) return (ai >= 0 ? ai : 999) - (bi >= 0 ? bi : 999);
    return a.name.localeCompare(b.name, 'zh-Hant') || a.code.localeCompare(b.code);
  });
}

export function preferredCurrencyChoice(options: CurrencyChoice[], code: string, selectedId?: string) {
  const exact = options.find(item => item.id === selectedId && item.code === code);
  return exact || options.find(item => item.code === code && item.region === (preferred[code] || code.slice(0, 2)))
    || options.find(item => item.code === code);
}

export function searchCurrencyOptions(options: CurrencyChoice[], query: string) {
  const q = normalizeCurrencyQuery(query);
  if (!q) return options;
  const scored = options.map((item, index) => {
    const code = normalizeCurrencyQuery(item.code), name = normalizeCurrencyQuery(item.name);
    const english = normalizeCurrencyQuery(item.english);
    const rank = code === q || name === q || english === q ? 0
      : name.startsWith(q) || english.startsWith(q) || code.startsWith(q) ? 1
      : normalizeCurrencyQuery(item.keywords).includes(q) ? 2 : 99;
    return { item, rank, index };
  });
  return scored.filter(entry => entry.rank !== 99)
    .sort((a, b) => a.rank - b.rank || a.index - b.index).map(entry => entry.item);
}
