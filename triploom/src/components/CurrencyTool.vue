<script setup lang="ts">
import UiIcon from './UiIcon.vue';
import { ref, computed } from 'vue';
import CurrencyPicker from './CurrencyPicker.vue';
import { convert } from '../services/travelApi';

const props = defineProps<{
  rates: Record<string, number>;
  rateDate: string;
  rateState: string;
}>();
const emit = defineEmits<{
  refresh: [];
}>();
const currencies = computed(() => Object.keys(props.rates).filter(code => props.rates[code] > 0));
const from = ref('TWD'), to = ref('JPY');
const fromCountry = ref('TW:TWD'), toCountry = ref('JP:JPY');
const amount = ref<number | string>(1000);
const result = computed(() => amount.value === '' ? null : convert(Number(amount.value), from.value, to.value, props.rates));

function swap() {
  [from.value, to.value] = [to.value, from.value];
  [fromCountry.value, toCountry.value] = [toCountry.value, fromCountry.value];
}
</script>

<template>
  <section id="tools" class="currency-tool">
    <div class="section-heading">
      <h2>貨幣換算</h2>
      <button class="plain" @click="emit('refresh')">重新整理</button>
    </div>
    <div class="currency-fields">
      <div class="currency-field">
        <span>來源貨幣</span>
        <CurrencyPicker v-model="from" v-model:selected-country="fromCountry" :available-codes="currencies" label="來源貨幣" />
        <input v-model.number="amount" type="number" min="0" step="any" aria-label="換算金額">
      </div>
      <button class="secondary" @click="swap" aria-label="交換貨幣"><UiIcon name="currency"/></button>
      <div class="currency-field">
        <span>目標貨幣</span>
        <CurrencyPicker v-model="to" v-model:selected-country="toCountry" :available-codes="currencies" label="目標貨幣" />
        <strong class="currency-result-value">{{ result === null ? '—' : result.toLocaleString('zh-TW', { maximumFractionDigits: 2 }) }}</strong>
      </div>
    </div>
    <p v-if="currencies.length && (!rates[from] || !rates[to])" class="muted" role="status">目前未取得所選幣別的參考匯率。</p>
    <small>{{rateDate?'更新：'+rateDate+' · 參考匯率，不含手續費':rateState}}</small>
  </section>
</template>
