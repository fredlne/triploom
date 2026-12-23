<script setup lang="ts">
import UiIcon from './UiIcon.vue';
import { ref } from 'vue';
import { tripDestination, type Trip } from '../data';

const props = defineProps<{ modelValue: Trip[] }>();
const emit = defineEmits<{ 'update:modelValue': [Trip[]] }>();
const list = ref<HTMLElement>();
const dragging = ref('');
let activePointer: number | null = null;

function move(id: string, to: number) {
  const items = [...props.modelValue];
  const from = items.findIndex(item => item.id === id);
  if (from < 0 || to < 0 || to >= items.length || from === to) return;
  const [item] = items.splice(from, 1);
  items.splice(to, 0, item);
  emit('update:modelValue', items);
}

function start(event: PointerEvent, id: string) {
  if (!event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  dragging.value = id;
  activePointer = event.pointerId;
  list.value?.setPointerCapture(event.pointerId);
}

function drag(event: PointerEvent) {
  if (!dragging.value || activePointer !== event.pointerId) return;
  const target = document.elementFromPoint(event.clientX, event.clientY)
    ?.closest<HTMLElement>('[data-sort-id]');
  if (target && list.value?.contains(target)) {
    const to = props.modelValue.findIndex(item => item.id === target.dataset.sortId);
    move(dragging.value, to);
  }
  if (event.clientY < 95) window.scrollBy(0, -16);
  if (event.clientY > window.innerHeight - 110) window.scrollBy(0, 16);
}

function end(event: PointerEvent) {
  if (activePointer !== event.pointerId) return;
  dragging.value = '';
  activePointer = null;
  if (list.value?.hasPointerCapture(event.pointerId)) {
    list.value.releasePointerCapture(event.pointerId);
  }
}
</script>

<template>
  <div class="order-panel">
    <p class="muted">按住左側拖曳把手調整順序，或直接置頂。首頁會優先顯示前三趟。</p>
    <div ref="list" class="order-list" @pointermove="drag" @pointerup="end" @pointercancel="end" @lostpointercapture="end">
      <div
        v-for="(trip, index) in modelValue"
        :key="trip.id"
        :data-sort-id="trip.id"
        :class="['order-item', { dragging: dragging === trip.id }]"
      >
        <button class="drag-handle" type="button" :aria-label="`拖曳 ${trip.name}`" @pointerdown="start($event, trip.id)">⠿</button>
        <div class="order-name">
          <strong>{{ tripDestination(trip).flag }} {{ trip.name }}</strong>
          <small>{{ tripDestination(trip).city }} · {{ index < 3 ? '首頁顯示' : '其他旅程' }}</small>
        </div>
        <div class="order-actions">
          <button type="button" class="plain" :disabled="index === 0" @click="move(trip.id, 0)">置頂</button>
          <button type="button" class="plain" :disabled="index === 0" :aria-label="`上移 ${trip.name}`" @click="move(trip.id, index - 1)"><UiIcon name="up"/></button>
          <button type="button" class="plain" :disabled="index === modelValue.length - 1" :aria-label="`下移 ${trip.name}`" @click="move(trip.id, index + 1)"><UiIcon name="down"/></button>
        </div>
      </div>
    </div>
  </div>
</template>
