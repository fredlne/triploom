<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import UiIcon from './UiIcon.vue';
import { calculate } from '../calculator';
import { calculatorRequested, closeCalculator } from '../composables/useCalculator';

const dialog = ref<HTMLDialogElement>();
const expression = ref('');
const previous = ref('');
const error = ref('');
const finished = ref(false);
const copied = ref(false);
const display = computed(() => (expression.value || '0').replace(/\*/g, '×').replace(/\//g, '÷'));
const keys = [
  { label: 'AC', value: 'clear' }, { label: '(', value: '(' }, { label: ')', value: ')' }, { label: '÷', value: '/' },
  { label: '7', value: '7' }, { label: '8', value: '8' }, { label: '9', value: '9' }, { label: '×', value: '*' },
  { label: '4', value: '4' }, { label: '5', value: '5' }, { label: '6', value: '6' }, { label: '−', value: '-' },
  { label: '1', value: '1' }, { label: '2', value: '2' }, { label: '3', value: '3' }, { label: '+', value: '+' },
  { label: '0', value: '0' }, { label: '.', value: '.' }, { label: '退格', value: 'backspace' }, { label: '=', value: '=' },
];

watch(calculatorRequested, async open => {
  if (open) {
    await nextTick();
    if (!dialog.value?.open) dialog.value?.showModal();
  } else if (dialog.value?.open) {
    dialog.value.close();
  }
});

function press(key: string) {
  error.value = '';
  copied.value = false;
  if (key === 'clear') {
    expression.value = '';
    previous.value = '';
    finished.value = false;
    return;
  }
  if (key === 'backspace') {
    expression.value = expression.value.slice(0, -1);
    finished.value = false;
    return;
  }
  if (key === '=') {
    if (!expression.value) return;
    try {
      const result = calculate(expression.value);
      previous.value = display.value + ' =';
      // Decimal notation keeps results usable in subsequent calculations.
      expression.value = result.toLocaleString('en-US', { useGrouping: false, maximumSignificantDigits: 12 });
      finished.value = true;
    } catch (e) {
      error.value = e instanceof Error ? e.message : '請確認算式';
    }
    return;
  }
  if (finished.value && /^[0-9.(]$/.test(key)) {
    expression.value = '';
    previous.value = '';
  }
  finished.value = false;
  if (expression.value.length < 100 && /^[0-9.+*/()-]$/.test(key)) expression.value += key;
}

function onKey(event: KeyboardEvent) {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === 'Enter' && event.target instanceof HTMLButtonElement) return;
  const key = event.key === 'Enter' ? '=' : event.key === 'Backspace' ? 'backspace' : event.key === 'Delete' ? 'clear' : event.key;
  if (/^[0-9.+*/()=-]$/.test(key) || key === 'backspace' || key === 'clear') {
    event.preventDefault();
    press(key);
  }
}

async function copyResult() {
  try {
    const value = calculate(expression.value);
    await navigator.clipboard.writeText(String(value));
    copied.value = true;
  } catch {
    error.value = '請先確認算式，或手動複製顯示結果。';
  }
}
</script>

<template>
  <dialog
    ref="dialog"
    class="modal calculator-dialog"
    aria-labelledby="calculator-title"
    @close="closeCalculator"
    @keydown="onKey"
    @click.self="closeCalculator"
  >
    <div class="calculator-content">
      <div class="section-heading">
        <h2 id="calculator-title"><UiIcon name="calculator" /> 計算機</h2>
        <button type="button" class="plain" aria-label="關閉計算機" @click="closeCalculator">
          <UiIcon name="close" />
        </button>
      </div>
      <div class="calculator-screen" tabindex="0" autofocus>
        <small>{{ previous || '算式' }}</small>
        <output aria-live="polite">{{ display }}</output>
      </div>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <div class="calculator-keys">
        <button
          v-for="key in keys"
          :key="key.value"
          type="button"
          :class="{ 'calc-operation': ['/', '*', '-', '+'].includes(key.value), 'calc-equals': key.value === '=', 'calc-clear': key.value === 'clear' }"
          :aria-label="key.value === 'backspace' ? '退格' : key.value === 'clear' ? '清除' : key.label"
          @click="press(key.value)"
        >
          <UiIcon v-if="key.value === 'backspace'" name="backspace" />
          <template v-else>{{ key.label }}</template>
        </button>
      </div>
      <button type="button" class="secondary calculator-copy" @click="copyResult">
        {{ copied ? '已複製' : '複製計算結果' }}
      </button>
    </div>
  </dialog>
</template>
