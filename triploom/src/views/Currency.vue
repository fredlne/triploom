<script setup lang="ts">
import CurrencyTool from '../components/CurrencyTool.vue';
import { rates, rateDate, rateState, refreshRates } from '../composables/useTravel';
</script>

<template>
  <main class="shell main subpage">
    <div class="page-heading">
      <h1>匯率換算</h1>
      <p class="muted">出發前快速確認旅遊預算及當地貨幣。</p>
    </div>
    <CurrencyTool :rates="rates" :rate-date="rateDate" :rate-state="rateState" @refresh="refreshRates" />
  </main>
</template>
