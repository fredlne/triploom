<script setup lang="ts">
import { ref, watch } from 'vue';
import { getImage } from '../services/activityImages';

const props = defineProps<{ ids: string[]; title: string }>();
const emit = defineEmits<{ preview: [string] }>();
const photos = ref<{ id: string; src: string }[]>([]);
const unavailable = ref(false);

watch(() => props.ids, async (ids, _, cleanup) => {
  let active = true;
  cleanup(() => { active = false; });
  try {
    const results = await Promise.all(ids.map(async id => ({ id, src: await getImage(id) })));
    if (!active) return;
    photos.value = results.filter((image): image is { id: string; src: string } => !!image.src);
    unavailable.value = photos.value.length !== ids.length;
  } catch {
    if (active) {
      photos.value = [];
      unavailable.value = true;
    }
  }
}, { immediate: true });
</script>

<template>
  <div class="activity-gallery">
    <button
      v-for="(photo, index) in photos"
      :key="photo.id"
      type="button"
      class="activity-photo"
      :aria-label="`放大 ${title} 圖片 ${index + 1}`"
      @click="emit('preview', photo.src)"
    >
      <img :src="photo.src" :alt="`${title} 圖片 ${index + 1}`" loading="lazy">
      <span aria-hidden="true">⤢</span>
    </button>
    <small v-if="unavailable">部分圖片無法讀取</small>
  </div>
</template>
