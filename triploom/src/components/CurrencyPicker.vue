<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import UiIcon from './UiIcon.vue';
import { buildCurrencyOptions, preferredCurrencyChoice, searchCurrencyOptions, type CurrencyChoice } from '../currencyOptions';

const props = defineProps<{
  modelValue: string;
  selectedCountry?: string;
  availableCodes: string[];
  extraCodes?: string[];
  label: string;
  allowManual?: boolean;
}>();

const emit = defineEmits<{
  'update:modelValue': [string];
  'update:selectedCountry': [string];
}>();

const dialog = ref<HTMLDialogElement>();
const input = ref<HTMLInputElement>();
const trigger = ref<HTMLButtonElement>();
const opened = ref(false);
const query = ref('');
const localId = ref('');
const composition = ref(false);

const options = computed(() => buildCurrencyOptions([...props.availableCodes, ...(props.extraCodes || []), props.modelValue]));
const available = computed(() => new Set(props.availableCodes));
const selected = computed(() => preferredCurrencyChoice(options.value, props.modelValue, props.selectedCountry || localId.value));
const matches = computed(() => searchCurrencyOptions(options.value, query.value));

async function open() {
  query.value = '';
  if (!dialog.value?.open) dialog.value?.showModal();
  opened.value = true;
  await nextTick();
  input.value?.focus();
}

function close() {
  dialog.value?.close();
}

function onClose() {
  opened.value = false;
  query.value = '';
  trigger.value?.focus();
}

function choose(item: CurrencyChoice) {
  localId.value = item.id;
  if (item.code !== props.modelValue) emit('update:modelValue', item.code);
  emit('update:selectedCountry', item.id);
  close();
}

function selectFirst(event: KeyboardEvent) {
  if (event.isComposing || composition.value || event.key !== 'Enter') return;
  event.preventDefault();
  if (matches.value[0]) choose(matches.value[0]);
}
</script>

<template>
  <div class="currency-picker">
    <button
      ref="trigger"
      type="button"
      class="currency-picker-trigger"
      :aria-label="label + '：' + (selected?.name || modelValue) + ' ' + modelValue"
      aria-haspopup="dialog"
      :aria-expanded="opened"
      @click="open"
    >
      <span class="currency-picker-flag" aria-hidden="true">{{ selected?.flag || '🌐' }}</span>
      <span class="currency-picker-code">{{ modelValue }}</span>
      <UiIcon name="chevron-down" />
    </button>
    <dialog
      ref="dialog"
      class="currency-picker-dialog"
      :aria-label="'選擇' + label"
      @close="onClose"
      @click.self="close"
    >
      <div class="currency-picker-content">
        <div class="section-heading">
          <h2>選擇{{ label }}</h2>
          <button type="button" class="plain" aria-label="關閉幣別選擇" @click="close">
            <UiIcon name="close" />
          </button>
        </div>
        <div class="currency-search">
          <UiIcon name="search" />
          <input
            ref="input"
            v-model="query"
            type="search"
            placeholder="搜尋國家、英文或幣別"
            aria-label="搜尋國家、英文或幣別"
            autocomplete="off"
            @compositionstart="composition = true"
            @compositionend="composition = false"
            @keydown="selectFirst"
          >
        </div>
        <div class="currency-results" role="group" aria-label="搜尋結果">
          <button
            v-for="item in matches"
            :key="item.id"
            type="button"
            class="currency-result"
            :aria-pressed="selected?.id === item.id"
            @click="choose(item)"
          >
            <span class="currency-result-flag" aria-hidden="true">{{ item.flag }}</span>
            <span class="currency-result-name">
              <strong>{{ item.name }}</strong>
              <small>{{ item.english }}</small>
            </span>
            <span class="currency-result-code">
              <strong>{{ item.code }}</strong>
              <small v-if="!available.has(item.code)">{{ allowManual ? '手動匯率' : '暫無匯率' }}</small>
            </span>
          </button>
          <p v-if="!matches.length" class="currency-no-results">沒有符合的國家或幣別，請試試其他名稱。</p>
        </div>
      </div>
    </dialog>
  </div>
</template>
