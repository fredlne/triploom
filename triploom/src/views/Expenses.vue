<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { trips } from '../composables/useTravel';
import { newBudget, type Budget } from '../budget';
import { tripDestination } from '../data';
import TripBudget from './TripBudget.vue';
import TripSettlement from './TripSettlement.vue';
import UiIcon from '../components/UiIcon.vue';

const selectedId = ref('');
const tab = ref<'budget' | 'settlement'>('budget');
const selected = computed(() => trips.value.find(t => t.id === selectedId.value));

watch(() => trips.value.map(t => t.id), ids => {
  if (!ids.includes(selectedId.value)) selectedId.value = ids[0] || '';
}, { immediate: true });

function updateBudget(budget: Budget) {
  const id = selectedId.value;
  trips.value = trips.value.map(t => t.id === id ? { ...t, budget } : t);
}

function initialize() {
  if (selected.value && !selected.value.budget) updateBudget(newBudget(selected.value.people));
}
</script>

<template>
  <main class="shell main subpage expense-overview">
    <div class="page-heading">
      <h1>旅遊費用</h1>
      <p class="muted">選擇旅程，管理共同支出與旅伴結算。</p>
    </div>
    <section v-if="trips.length" class="expense-trip-picker">
      <label for="expense-trip">目前旅程</label>
      <select id="expense-trip" v-model="selectedId" @change="tab = 'budget'">
        <option v-for="trip in trips" :key="trip.id" :value="trip.id">{{ tripDestination(trip).flag }} {{ trip.name }}</option>
      </select>
      <a v-if="selected" class="icon-link" :href="`#/trip/${encodeURIComponent(selected.id)}`">查看旅程 <UiIcon name="right"/></a>
    </section>
    <template v-if="selected?.budget">
      <nav class="trip-detail-tabs expense-tabs" aria-label="費用頁籤">
        <button type="button" :class="{ active: tab === 'budget' }" :aria-pressed="tab === 'budget'" @click="tab = 'budget'">旅遊公費</button>
        <button type="button" :class="{ active: tab === 'settlement' }" :aria-pressed="tab === 'settlement'" @click="tab = 'settlement'">旅伴結算</button>
      </nav>
      <TripBudget v-if="tab === 'budget'" :key="selected.id" :trip="selected" :budget="selected.budget" @update="updateBudget"/>
      <TripSettlement v-else :key="selected.id" :budget="selected.budget"/>
    </template>
    <section v-else-if="selected" class="empty">
      <UiIcon name="wallet"/>
      <h3>開始管理這趟旅程的費用</h3>
      <p>建立旅伴名單後，即可記錄公費與代墊。</p>
      <button class="primary" @click="initialize">啟用公費管理</button>
    </section>
    <section v-else class="empty">
      <UiIcon name="trip"/>
      <h3>目前沒有旅程</h3>
      <p>先建立旅程，再開始管理費用。</p>
      <a class="primary" href="#/">返回首頁</a>
    </section>
  </main>
</template>
