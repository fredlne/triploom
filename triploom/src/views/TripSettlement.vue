<script setup lang="ts">
import { computed } from 'vue';
import { settle, summarize, twd, type Budget } from '../budget';
const props = defineProps<{ budget: Budget }>();
const rows = computed(() => settle(props.budget));
const totals = computed(() => summarize(props.budget));
</script>
<template>
  <section class="budget-page">
    <div class="section-heading">
      <div><h2>旅伴結算</h2><small>按共同支出的實際分攤對象計算</small></div>
    </div>
    <div v-if="totals.available < 0" class="budget-alert">共同支出超出公費 {{ twd(-totals.available) }}，請補足或依結算分攤。</div>
    <div class="budget-summary">
      <small>共同支出總額</small>
      <strong>{{ twd(totals.spent) }}</strong>
      <div class="budget-two">
        <div><small>待歸還代墊</small><b>{{ twd(totals.outstanding) }}</b></div>
        <div><small>公費帳面餘額</small><b>{{ twd(totals.pool) }}</b></div>
      </div>
    </div>
    <p class="muted">以下為旅程最終結清試算：應退代表該旅伴應收回金額，應補代表仍應支付金額。私人消費不參與分帳，待歸還代墊已納入試算，不必重複加計。建議先收應補金額，再由公費管理人退還應退款項。未執行任何轉帳。</p>
    <div v-for="row in rows" :key="row.id" class="budget-panel">
      <div class="budget-inline">
        <h3>{{ row.name }}</h3>
        <strong :class="row.net < 0 ? 'error' : 'budget-positive'">{{ row.net < 0 ? '應補' : row.net > 0 ? '應退' : '已平衡' }} {{ twd(Math.abs(row.net)) }}</strong>
      </div>
      <dl class="budget-breakdown">
        <div><dt>已繳公費</dt><dd>{{ twd(row.paid) }}</dd></div>
        <div><dt>私人代墊</dt><dd>{{ twd(row.advanced) }}</dd></div>
        <div><dt>已歸還代墊</dt><dd>{{ twd(row.returned) }}</dd></div>
        <div><dt>應分攤共同支出</dt><dd>{{ twd(row.share) }}</dd></div>
        <div><dt>個人支出（不分攤）</dt><dd>{{ twd(row.personal) }}</dd></div>
      </dl>
    </div>
  </section>
</template>
