<script setup lang="ts">
defineProps<{
  name: 'home' | 'trip' | 'wallet' | 'currency' | 'plus' | 'left' | 'right' | 'up' | 'down' | 'chevron-left' | 'chevron-right' | 'chevron-down' | 'external' | 'search' | 'calendar' | 'globe' | 'menu' | 'close' | 'calculator' | 'backspace';
}>();
</script>

<template>
  <svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <g v-if="name === 'home'"><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/></g>
    <g v-else-if="name === 'trip'"><rect x="4" y="7" width="16" height="13" rx="3"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M9 10v7m6-7v7M8 22h1m6 0h1"/></g>
    <g v-else-if="name === 'wallet'"><path d="M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-3M3 8h17"/><rect x="14" y="10" width="8" height="6" rx="1.5"/><path d="M17 13h.01"/></g>
    <g v-else-if="name === 'currency'"><path d="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4"/></g>
    <path v-else-if="name === 'plus'" d="M12 5v14M5 12h14"/>
    <path v-else-if="name === 'left'" d="M19 12H5m6-6-6 6 6 6"/>
    <path v-else-if="name === 'right'" d="M5 12h14m-6-6 6 6-6 6"/>
    <path v-else-if="name === 'up'" d="M12 19V5m-6 6 6-6 6 6"/>
    <path v-else-if="name === 'down'" d="M12 5v14m-6-6 6 6 6-6"/>
    <path v-else-if="name === 'chevron-left'" d="m14 5-7 7 7 7"/>
    <path v-else-if="name === 'chevron-down'" d="m6 9 6 6 6-6"/>
    <path v-else-if="name === 'chevron-right'" d="m10 5 7 7-7 7"/>
    <path v-else-if="name === 'external'" d="M13 5h6v6m0-6-9 9m7 0v5H5V7h5"/>
    <g v-else-if="name === 'search'"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></g>
    <g v-else-if="name === 'calendar'"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/></g>
    <g v-else-if="name === 'globe'"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></g>
    <path v-else-if="name === 'menu'" d="M3 6h18M7 12h10M3 18h18"/>
    <path v-else-if="name === 'close'" d="m6 6 12 12M18 6 6 18"/>
    <g v-else-if="name === 'calculator'"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 11h1m6 0h1m-8 4h1m6 0h1m-8 3h1m6 0h1"/></g>
    <g v-else-if="name === 'backspace'"><path d="M9 5h12v14H9l-7-7zM13 9l5 6m0-6-5 6"/></g>
  </svg>
</template>
