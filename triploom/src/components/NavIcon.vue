<script setup lang="ts">
defineProps<{ name: 'home' | 'trip' | 'currency' }>();
</script>

<template>
  <svg class="nav-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <g v-if="name === 'home'">
      <path d="M32 3C18.7 3 8 13.7 8 27C8 40.6 20.3 53.6 29.5 60.2C31 61.3 33 61.3 34.5 60.2C43.7 53.6 56 40.6 56 27C56 13.7 45.3 3 32 3Z" fill="currentColor" />
      <path d="M21 25L31 17.5Q32 16.8 33 17.5L43 25Q44 25.7 44 27V39Q44 40.5 42.5 40.5H36V31.5Q36 30.2 34.7 30.2H29.3Q28 30.2 28 31.5V40.5H21.5Q20 40.5 20 39V27Q20 25.7 21 25Z" fill="white" />
      <path d="M18 24L32 14L46 24" fill="none" stroke="white" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" />
      <rect x="38.5" y="14.5" width="3.7" height="7" rx="1.2" fill="white" />
    </g>
    <g v-if="name === 'trip'">
      <path d="M32 3C18.7 3 8 13.7 8 27C8 40.6 20.3 53.6 29.5 60.2C31 61.3 33 61.3 34.5 60.2C43.7 53.6 56 40.6 56 27C56 13.7 45.3 3 32 3Z" fill="currentColor" />
      <path d="M27 21V17Q27 14 30 14H34Q37 14 37 17V21" fill="none" stroke="white" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
      <rect x="18" y="20" width="28" height="21" rx="4" fill="white" />
      <path d="M25 23V38M39 23V38" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
    </g>
    <g v-if="name === 'currency'">
      <path d="M32 3C18.7 3 8 13.7 8 27C8 40.6 20.3 53.6 29.5 60.2C31 61.3 33 61.3 34.5 60.2C43.7 53.6 56 40.6 56 27C56 13.7 45.3 3 32 3Z" fill="currentColor" />
      <path d="M18 22H45L38 15M45 22L38 29M46 36H19L26 29M19 36L26 43" fill="none" stroke="white" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" />
    </g>
  </svg>
</template>
