<script setup lang="ts">
import { computed } from 'vue';
import UiIcon from './UiIcon.vue';
import CurrencyPicker from './CurrencyPicker.vue';
import { openCalculator } from '../composables/useCalculator';
import { rates, rateDate, refreshRates, rateState } from '../composables/useTravel';
import { cents, twd } from '../budget';

const props = defineProps<{
  currency: string;
  amount: number | string;
  rate: number | string;
  rateSource: string;
  destinationCurrency: string;
}>();
const emit = defineEmits<{
  'update:currency': [string];
  'update:amount': [number | string];
  'update:rate': [number | string];
  'update:rateSource': [string];
}>();
const currencies = computed(() => Object.keys(rates.value).filter(code => rates.value[code] > 0));
const apiRate = computed(() => rates.value[props.currency] > 0 ? 1 / rates.value[props.currency] : undefined);
const total = computed(() => Number(props.amount) > 0 && Number(props.rate) > 0
  ? twd(cents(Number(props.amount) * Number(props.rate))) : '—');

function setCurrency(code: string) {
  emit('update:currency', code);
  const r = rates.value[code];
  emit('update:rate', r > 0 ? 1 / r : '');
  emit('update:rateSource', code === 'TWD' ? 'TWD' : r > 0 ? (rateDate.value || 'API 參考匯率') : '手動');
}
function useLatest() {
  if (apiRate.value === undefined) return;
  emit('update:rate', apiRate.value);
  emit('update:rateSource', props.currency === 'TWD' ? 'TWD' : rateDate.value || 'API 參考匯率');
}
function setRate(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  emit('update:rate', value === '' ? '' : Number(value));
  emit('update:rateSource', '手動');
}
</script>

<template>
  <div class="money-fields">
    <div class="money-calculator-row">
      <button type="button" class="secondary money-calculator" @click="openCalculator">
        <UiIcon name="calculator" /> 開啟計算機
      </button>
    </div>
    <div class="budget-two">
      <label>原幣金額
        <input type="number" min="0.01" max="1000000000" step="any" required :value="amount" @input="emit('update:amount', ($event.target as HTMLInputElement).value)">
      </label>
      <div class="money-currency-field">
        <span>幣別</span>
        <CurrencyPicker :model-value="currency" :available-codes="currencies" :extra-codes="[destinationCurrency]" label="幣別" allow-manual @update:model-value="setCurrency" />
      </div>
    </div>
    <label>匯率（1 {{ currency }} = ? TWD）
      <input type="number" :min="0.000000000001" step="any" required :readonly="currency === 'TWD'" :value="rate" @input="setRate">
    </label>
    <div class="budget-inline">
      <button type="button" class="plain" @click="refreshRates()">更新參考匯率</button>
      <button type="button" class="plain" :disabled="apiRate === undefined" @click="useLatest">套用最新匯率</button>
    </div>
    <div class="budget-conversion">
      <small>即時換算（儲存後鎖定匯率）</small>
      <strong>{{ total }}</strong>
      <small>{{ rateDate ? 'API 更新：' + rateDate : rateState }}</small>
      <small v-if="rateSource">本筆來源：{{ rateSource }}</small>
      <small v-if="apiRate === undefined">無 API 匯率時，請手動輸入。</small>
    </div>
  </div>
</template>
