import { ref, watch } from 'vue';
import type { Trip } from '../data';
import { getRates } from '../services/travelApi';

const key = 'triptogether-trips-v1';
export const storageError = ref('');
function initial(): Trip[] {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    storageError.value = '無法讀取本地資料。';
  }
  return [];
}

export const trips = ref<Trip[]>(initial());
watch(trips, value => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    storageError.value = '';
  } catch {
    storageError.value = '無法保存資料，請檢查瀏覽器儲存設定。';
  }
}, { deep: true });

export const now = ref(new Date());
export const rates = ref<Record<string, number>>({ TWD: 1 });
export const rateDate = ref('');
export const rateState = ref('匯率讀取中…');
let controller: AbortController | undefined;

export async function refreshRates() {
  controller?.abort();
  controller = new AbortController();
  const signal = controller.signal;
  rateState.value = '匯率讀取中…';
  try {
    const data = await getRates(signal);
    if (signal.aborted) return;
    rates.value = data.rates;
    rateState.value = '此貨幣暫無參考匯率';
    rateDate.value = new Date(data.updated * 1000).toLocaleString('zh-TW', {
      timeZone: 'Asia/Taipei'
    }) + ' 台北時間';
  } catch {
    if (!signal.aborted) rateState.value = '暫時無法取得匯率';
  }
}

export function cancelRates() {
  controller?.abort();
}
