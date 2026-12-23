<script setup lang="ts">
import UiIcon from './UiIcon.vue';

defineProps<{ page: string }>();
defineEmits<{ create: [] }>();
</script>

<template>
  <footer class="footer app-footer">
    <nav class="bottom-nav" aria-label="手機導覽">
      <a href="#/" :aria-current="page === 'home' ? 'page' : undefined">
        <span class="nav-icon-pill"><UiIcon name="home" /></span><span>首頁</span>
      </a>
      <a href="#/trips" :aria-current="['trips', 'detail'].includes(page) ? 'page' : undefined">
        <span class="nav-icon-pill"><UiIcon name="trip" /></span><span>旅程</span>
      </a>
      <div class="nav-create-slot">
        <button class="nav-create" type="button" aria-label="建立新旅程" @click="$emit('create')">
          <UiIcon name="plus" />
        </button>
        <span>新增</span>
      </div>
      <a href="#/expenses" :aria-current="page === 'expenses' ? 'page' : undefined">
        <span class="nav-icon-pill"><UiIcon name="wallet" /></span><span>費用</span>
      </a>
      <a href="#/currency" :aria-current="page === 'currency' ? 'page' : undefined">
        <span class="nav-icon-pill"><UiIcon name="currency" /></span><span>匯率</span>
      </a>
    </nav>
  </footer>
</template>
