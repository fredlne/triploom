<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import AppHeader from './components/AppHeader.vue';
import AppFooter from './components/AppFooter.vue';
import CalculatorDialog from './components/CalculatorDialog.vue';
import Index from './views/Index.vue';
import Currency from './views/Currency.vue';
import TripDetail from './views/TripDetail.vue';
import Expenses from './views/Expenses.vue';
import { now, trips, refreshRates, cancelRates } from './composables/useTravel';

const hash = ref(location.hash);
const createRequested = ref(false);
const page = computed(() => {
  if (hash.value === '#/expenses') return 'expenses';
  if (hash.value === '#/currency' || hash.value === '#tools') return 'currency';
  if (hash.value.startsWith('#/trip/')) return 'detail';
  if (hash.value === '#/trips' || hash.value === '#trips') return 'trips';
  return 'home';
});
const selected = computed(() => {
  if (page.value !== 'detail') return undefined;
  try {
    const id = decodeURIComponent(hash.value.slice('#/trip/'.length));
    return trips.value.find(trip => trip.id === id);
  } catch {
    return undefined;
  }
});

function requestCreate() {
  createRequested.value = true;
  if (page.value !== 'home' && page.value !== 'trips') location.hash = '#/';
}

function navigate() {
  hash.value = location.hash;
  window.scrollTo(0, 0);
}

let timer: ReturnType<typeof setInterval>;
onMounted(() => {
  window.addEventListener('hashchange', navigate);
  timer = setInterval(() => now.value = new Date(), 1000);
  refreshRates();
});
onUnmounted(() => {
  window.removeEventListener('hashchange', navigate);
  clearInterval(timer);
  cancelRates();
});
</script>

<template>
  <AppHeader :page="page" @create="requestCreate" />
  <Index v-if="page === 'home' || page === 'trips'" :home="page === 'home'" :create-requested="createRequested" @create-handled="createRequested = false" />
  <Currency v-else-if="page === 'currency'" />
  <Expenses v-else-if="page === 'expenses'" />
  <TripDetail v-else-if="selected" :key="selected.id" :trip="selected" />
  <main v-else class="shell main">
    <div class="empty">
      <h2>找不到這趟旅程</h2>
      <p>旅程可能已被刪除。</p>
      <a class="primary" href="#/trips">返回我的旅程</a>
    </div>
  </main>
  <AppFooter :page="page" @create="requestCreate" />
  <CalculatorDialog />
</template>
