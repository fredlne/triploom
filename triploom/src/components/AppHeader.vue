<script setup lang="ts">
import { ref, watch } from 'vue';
import UiIcon from './UiIcon.vue';
import triploomLogo from '../assets/triploom-logo.webp';
import { openCalculator } from '../composables/useCalculator';

const props = defineProps<{ page: string }>();
const emit = defineEmits<{ create: [] }>();
const menu = ref<HTMLDialogElement>();
const menuOpen = ref(false);

function showMenu() {
  menu.value?.showModal();
  menuOpen.value = true;
}

function closeMenu() {
  menu.value?.close();
  menuOpen.value = false;
}

function createTrip() {
  closeMenu();
  emit('create');
}

function showCalculator() {
  closeMenu();
  openCalculator();
}

watch(() => props.page, closeMenu);
</script>

<template>
  <header class="header">
    <div class="shell nav">
      <a class="brand" href="#/" aria-label="Triploom 首頁">
        <img class="brand-logo" :src="triploomLogo" alt="Triploom" width="1421" height="392">
      </a>
      <button
        type="button"
        class="header-menu-button"
        aria-label="開啟導覽選單"
        aria-haspopup="dialog"
        :aria-expanded="menuOpen"
        @click="showMenu"
      >
        <UiIcon name="menu" />
      </button>
    </div>
    <dialog
      ref="menu"
      class="navigation-dialog"
      aria-labelledby="navigation-title"
      @close="menuOpen = false"
      @click.self="closeMenu"
    >
      <div class="navigation-content">
        <div class="section-heading">
          <h2 id="navigation-title">選單</h2>
          <button class="plain" type="button" aria-label="關閉選單" @click="closeMenu">
            <UiIcon name="close" />
          </button>
        </div>
        <nav class="navigation-links" aria-label="主要導覽">
          <a href="#/" :aria-current="page === 'home' ? 'page' : undefined" @click="closeMenu">
            <UiIcon name="home" /> 首頁
          </a>
          <a href="#/trips" :aria-current="['trips', 'detail'].includes(page) ? 'page' : undefined" @click="closeMenu">
            <UiIcon name="trip" /> 我的旅程
          </a>
          <a href="#/expenses" :aria-current="page === 'expenses' ? 'page' : undefined" @click="closeMenu">
            <UiIcon name="wallet" /> 旅遊費用
          </a>
          <a href="#/currency" :aria-current="page === 'currency' ? 'page' : undefined" @click="closeMenu">
            <UiIcon name="currency" /> 匯率換算
          </a>
          <button type="button" @click="showCalculator">
            <UiIcon name="calculator" /> 計算機
          </button>
          <button type="button" class="menu-create" @click="createTrip">
            <UiIcon name="plus" /> 新增旅程
          </button>
        </nav>
      </div>
    </dialog>
  </header>
</template>
