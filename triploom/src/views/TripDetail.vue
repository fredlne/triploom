<script setup lang="ts">
import UiIcon from '../components/UiIcon.vue';
import { computed, ref, watch, nextTick } from 'vue';
import { days, tripDestination, type Trip, type Activity } from '../data';
import TripCard from '../components/TripCard.vue';
import TripBudget from './TripBudget.vue';
import TripSettlement from './TripSettlement.vue';
import { newBudget, type Budget } from '../budget';
import ActivityGallery from '../components/ActivityGallery.vue';
import { getImage, writeImages, deleteImages, resizePhoto } from '../services/activityImages';
import { storageError, trips, now, rates, rateDate, rateState } from '../composables/useTravel';

const props = defineProps<{ trip: Trip }>();
const tab = ref<'itinerary' | 'budget' | 'settlement'>('itinerary');
const selectedActivity = ref<Activity | null>(null);

function updateBudget(budget: Budget) {
  trips.value = trips.value.map(trip => trip.id === props.trip.id ? { ...trip, budget } : trip);
}

function selectTab(value: 'itinerary' | 'budget' | 'settlement', activity?: Activity) {
  if (value !== 'itinerary' && !props.trip.budget) {
    updateBudget(newBudget(props.trip.people));
  }
  selectedActivity.value = activity || null;
  tab.value = value;
}

const start = computed(() => props.trip.arrival.slice(0, 10));
const finish = computed(() => props.trip.departure.slice(0, 10));
const day = ref(start.value);
const dayIndex = computed(() => Math.round((Date.parse(day.value) - Date.parse(start.value)) / 86400000) + 1);
const activities = computed(() => props.trip.activities || []);
const daily = computed(() => activities.value
  .filter(item => item.date === day.value)
  .sort((a, b) => a.time.localeCompare(b.time)));
const outside = computed(() => activities.value.filter(item => item.date < start.value || item.date > finish.value));
const categories = ['景點', '餐飲', '交通', '住宿', '購物', '其他'];
const dialog = ref<HTMLDialogElement>();
const error = ref('');
const editing = ref(false);
const dayStrip = ref<HTMLElement>();
const dates = computed(() => {
  const count = days(props.trip);
  const totals = new Map<string, number>();
  for (const item of activities.value) totals.set(item.date, (totals.get(item.date) || 0) + 1);
  return Array.from({ length: Math.max(0, count) }, (_, index) => {
    const date = new Date(Date.parse(start.value) + index * 86400000).toISOString().slice(0, 10);
    return { number: index + 1, date, count: totals.get(date) || 0 };
  });
});
watch(day, async () => {
  await nextTick();
  const strip = dayStrip.value;
  const selected = strip?.querySelector<HTMLElement>('[aria-current="date"]');
  if (strip && selected) strip.scrollLeft = selected.offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2;
});

const mapDialog = ref<HTMLDialogElement>();
const mapItem = ref<Activity | null>(null);
const mapUrl = computed(() => {
  if (!mapItem.value) return '';
  const city = tripDestination(props.trip);
  const query = [mapItem.value.place.trim() || mapItem.value.title, city.city, city.country].join(' ');
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);
});
function openMap(item: Activity) {
  mapItem.value = item;
  mapDialog.value?.showModal();
}

const photoDialog = ref<HTMLDialogElement>();
const preview = ref('');
const zoom = ref(1);
function showPhoto(src: string) {
  preview.value = src;
  zoom.value = 1;
  photoDialog.value?.showModal();
}

type DraftPhoto = { id: string; src: string; fresh: boolean };
const photos = ref<DraftPhoto[]>([]);
const loadingPhotos = ref(false);
const saving = ref(false);
let formVersion = 0;
async function loadPhotos(ids: string[], version: number) {
  loadingPhotos.value = true;
  try {
    const data = await Promise.all(ids.map(async id => ({ id, src: await getImage(id), fresh: false })));
    if (version !== formVersion) return;
    photos.value = data.map(photo => ({ ...photo, src: photo.src || '' }));
    if (photos.value.some(photo => !photo.src)) error.value = '部分圖片無法讀取，仍會保留原始圖片記錄。';
  } catch {
    if (version === formVersion) {
      photos.value = ids.map(id => ({ id, src: '', fresh: false }));
      error.value = '讀取圖片失敗，仍會保留原始圖片記錄。';
    }
  } finally {
    if (version === formVersion) loadingPhotos.value = false;
  }
}
async function addPhotos(event: Event) {
  const input = event.target as HTMLInputElement;
  const files = Array.from(input.files || []);
  input.value = '';
  if (loadingPhotos.value || saving.value) return;
  const remaining = 4 - photos.value.length;
  if (files.length > remaining) {
    error.value = '每個行程最多可加入 4 張圖片。';
    return;
  }
  const version = formVersion;
  loadingPhotos.value = true;
  error.value = '';
  try {
    for (const file of files) {
      const src = await resizePhoto(file);
      if (version !== formVersion) return;
      photos.value.push({ id: crypto.randomUUID(), src, fresh: true });
    }
  } catch (err) {
    if (version === formVersion) error.value = err instanceof Error ? err.message : '無法處理圖片。';
  } finally {
    if (version === formVersion) loadingPhotos.value = false;
  }
}

function safeWebsite(value?: string): string {
  if (!value?.trim()) return '';
  try {
    const url = new URL(value.trim());
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

function empty(): Activity {
  return { id: '', date: day.value, time: '09:00', title: '', category: '景點', place: '', note: '' };
}

const draft = ref<Activity>(empty());
watch([start, finish], () => {
  if (day.value < start.value || day.value > finish.value) day.value = start.value;
});

function shiftDay(offset: number) {
  const date = new Date(Date.parse(day.value) + offset * 86400000).toISOString().slice(0, 10);
  if (date >= start.value && date <= finish.value) day.value = date;
}

function selectDay(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  if (value >= start.value && value <= finish.value) day.value = value;
  else (event.target as HTMLInputElement).value = day.value;
}

function open(item?: Activity) {
  editing.value = !!item;
  draft.value = item ? { ...item } : empty();
  if (draft.value.date < start.value || draft.value.date > finish.value) draft.value.date = day.value;
  error.value = '';
  photos.value = [];
  const version = ++formVersion;
  loadingPhotos.value = false;
  if (item?.imageIds?.length) loadPhotos(item.imageIds, version);
  nextTick(() => dialog.value?.showModal());
}

function update(items: Activity[]) {
  trips.value = trips.value.map(trip => trip.id === props.trip.id ? { ...trip, activities: items } : trip);
}

async function save() {
  if (saving.value || loadingPhotos.value) return;
  if (!draft.value.title.trim() || !draft.value.time || draft.value.date < start.value || draft.value.date > finish.value) {
    error.value = '請填寫行程名稱、有效時間與旅遊日期。';
    return;
  }
  const website = safeWebsite(draft.value.website);
  if (draft.value.website?.trim() && !website) {
    error.value = '請輸入有效的 http:// 或 https:// 網址。';
    return;
  }
  saving.value = true;
  error.value = '';
  try {
    await writeImages(photos.value.filter(photo => photo.fresh && photo.src));
  } catch {
    error.value = '圖片儲存失敗，請確認瀏覽器空間後重試。';
    saving.value = false;
    return;
  }
  const previous = activities.value.find(a => a.id === draft.value.id);
  const imageIds = photos.value.map(photo => photo.id);
  const item = {
    ...draft.value,
    website,
    imageIds,
    id: draft.value.id || crypto.randomUUID(),
    title: draft.value.title.trim()
  };
  update(editing.value ? activities.value.map(a => a.id === item.id ? item : a) : [...activities.value, item]);
  day.value = item.date;
  // Wait for the existing trip-store watcher before removing unreferenced photos.
  await nextTick();
  if (!storageError.value) {
    void deleteImages((previous?.imageIds || []).filter(id => !imageIds.includes(id))).catch(() => {});
  }
  saving.value = false;
  dialog.value?.close();
}

function remove(item: Activity) {
  if (window.confirm(`確定刪除「${item.title}」？`)) {
    update(activities.value.filter(a => a.id !== item.id));
    nextTick(() => {
      if (!storageError.value) void deleteImages(item.imageIds || []).catch(() => {});
    });
  }
}
</script>

<template>
  <main class="shell main subpage">
    <a href="#/trips" class="back-link"><UiIcon name="left"/> 我的旅程</a>
    <TripCard
      :trip="trip"
      :now="now"
      :rates="rates"
      :rate-date="rateDate"
      :rate-state="rateState"
      detail
    />

    <nav class="trip-detail-tabs" aria-label="旅程管理">
      <button type="button" :class="{ active: tab === 'itinerary' }" :aria-pressed="tab === 'itinerary'" @click="selectTab('itinerary')">每日行程</button>
      <button type="button" :class="{ active: tab === 'budget' }" :aria-pressed="tab === 'budget'" @click="selectTab('budget')">旅遊公費</button>
      <button type="button" :class="{ active: tab === 'settlement' }" :aria-pressed="tab === 'settlement'" @click="selectTab('settlement')">旅伴結算</button>
    </nav>

    <TripBudget v-if="tab === 'budget' && trip.budget" :trip="trip" :budget="trip.budget" :initial-activity="selectedActivity" @update="updateBudget" />
    <TripSettlement v-if="tab === 'settlement' && trip.budget" :budget="trip.budget" />

    <section v-show="tab === 'itinerary'" class="itinerary">
      <div class="section-heading">
        <div>
          <h2>每日行程</h2>
          <small>以目的地當地時間安排</small>
        </div>
        <button class="primary" @click="open()">＋ 新增行程</button>
      </div>
      <div class="day-picker">
        <button class="secondary" :disabled="day === start" aria-label="前一天" @click="shiftDay(-1)"><UiIcon name="chevron-left"/></button>
        <div>
          <strong>Day {{ dayIndex }} / {{ days(trip) }}</strong>
          <input type="date" :value="day" :min="start" :max="finish" aria-label="行程日期" @change="selectDay">
        </div>
        <button class="secondary" :disabled="day === finish" aria-label="後一天" @click="shiftDay(1)"><UiIcon name="chevron-right"/></button>
      </div>
      <nav ref="dayStrip" class="day-strip" aria-label="快速選擇旅遊天數">
        <button
          v-for="date in dates"
          :key="date.date"
          type="button"
          class="day-tile"
          :aria-current="date.date === day ? 'date' : undefined"
          :aria-label="`第 ${date.number} 天，${date.date}，${date.count} 個行程`"
          @click="day = date.date"
        >
          <span>Day {{ date.number }}</span>
          <strong>{{ date.date.slice(5).replace('-', '/') }}</strong>
          <small>{{ date.count }} 個行程</small>
        </button>
      </nav>
      <p v-if="storageError" class="error" role="alert">{{ storageError }}</p>
      <div v-if="daily.length" class="timeline">
        <article v-for="item in daily" :key="item.id" class="timeline-row">
          <time>{{ item.time }}</time>
          <div class="activity-card">
            <div class="activity-head">
              <span class="status">{{ item.category }}</span>
              <div>
                <button class="plain" @click="open(item)">編輯</button>
                <button class="plain danger" @click="remove(item)">刪除</button>
              </div>
            </div>
            <h3>
              <button type="button" class="activity-title" @click="openMap(item)">{{ item.title }}</button>
            </h3>
            <p v-if="item.place" class="muted">⌖ {{ item.place }}</p>
            <p v-if="item.note" class="note">{{ item.note }}</p>
            <ActivityGallery v-if="item.imageIds?.length" :ids="item.imageIds" :title="item.title" @preview="showPhoto" />
            <div class="activity-links">
              <button type="button" class="activity-link" @click="openMap(item)">⌖ Google 地圖</button>
              <button type="button" class="activity-link" @click="selectTab('budget', item)">＋ 記帳</button>
              <a v-if="safeWebsite(item.website)" class="activity-link" :href="safeWebsite(item.website)" target="_blank" rel="noopener noreferrer">相關網址 <UiIcon name="external"/></a>
            </div>
          </div>
        </article>
      </div>
      <div v-else class="empty">
        <span>▣</span>
        <h3>今天還沒有安排</h3>
        <p>加入想去的景點、餐廳或交通資訊。</p>
        <button class="primary" @click="open()">新增第一個行程</button>
      </div>
      <section v-if="outside.length" class="outdated-items">
        <h3>日期已超出旅程範圍</h3>
        <p class="muted">修改旅遊日期後，原有行程仍保留，可重新指定日期。</p>
        <div v-for="item in outside" :key="item.id" class="outside-row">
          <span>{{ item.date }} · {{ item.title }}</span>
          <button class="plain" @click="open(item)">調整</button>
          <button class="plain danger" @click="remove(item)">刪除</button>
        </div>
      </section>
    </section>

    <dialog ref="dialog" class="modal" @cancel="saving && $event.preventDefault()" @close="formVersion++">
      <form @submit.prevent="save">
        <div class="section-heading">
          <h2>{{ editing ? '編輯行程' : '新增行程' }}</h2>
          <button type="button" class="plain" aria-label="關閉" :disabled="saving" @click="dialog?.close()">✕</button>
        </div>
        <label>行程名稱
          <input v-model="draft.title" required maxlength="100" placeholder="例如：參觀熊本城">
        </label>
        <label>日期
          <input v-model="draft.date" type="date" required :min="start" :max="finish">
        </label>
        <label>當地時間
          <input v-model="draft.time" type="time" required>
        </label>
        <label>分類
          <select v-model="draft.category">
            <option v-for="category in categories" :key="category">{{ category }}</option>
          </select>
        </label>
        <label>地點
          <input v-model="draft.place" placeholder="景點、地址或車站">
        </label>
        <label>備註
          <textarea v-model="draft.note" rows="3" placeholder="訂位、門票、交通提醒…"></textarea>
        </label>
        <label>相關網址
          <input v-model="draft.website" type="url" placeholder="https://...">
        </label>
        <div class="photo-field">
          <label>行程圖片（{{ photos.length }}/4）
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/avif" multiple :disabled="loadingPhotos || saving || photos.length >= 4" @change="addPhotos">
          </label>
          <small>每張最多 20 MB，上傳後自動縮圖保存。</small>
          <div v-if="photos.length" class="draft-photos">
            <div v-for="photo in photos" :key="photo.id" class="draft-photo">
              <button v-if="photo.src" type="button" class="activity-photo" aria-label="放大圖片" @click="showPhoto(photo.src)">
                <img :src="photo.src" alt="行程圖片">
              </button>
              <small v-else>圖片無法讀取</small>
              <button type="button" class="plain danger" :disabled="saving || loadingPhotos" @click="photos = photos.filter(p => p.id !== photo.id)">移除</button>
            </div>
          </div>
        </div>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button class="primary" type="submit" :disabled="loadingPhotos || saving">{{ saving ? '儲存中…' : loadingPhotos ? '圖片處理中…' : '儲存行程' }}</button>
      </form>
    </dialog>

    <dialog ref="mapDialog" class="modal map-modal" aria-labelledby="map-heading">
      <h2 id="map-heading">開啟 Google 地圖？</h2>
      <p class="muted">將在新分頁搜尋「{{ mapItem?.place || mapItem?.title }}」，請確認地點是否正確。</p>
      <div class="dialog-actions">
        <button type="button" class="secondary" @click="mapDialog?.close()">取消</button>
        <a class="primary" :href="mapUrl" target="_blank" rel="noopener noreferrer" @click="mapDialog?.close()">前往地圖 <UiIcon name="external"/></a>
      </div>
    </dialog>

    <dialog ref="photoDialog" class="photo-modal" aria-label="圖片預覽">
      <div class="photo-modal-controls">
        <button type="button" class="secondary" :disabled="zoom <= 1" aria-label="縮小" @click="zoom = Math.max(1, zoom - .25)">−</button>
        <button type="button" class="plain" @click="zoom = 1">{{ Math.round(zoom * 100) }}%</button>
        <button type="button" class="secondary" :disabled="zoom >= 4" aria-label="放大" @click="zoom = Math.min(4, zoom + .25)">＋</button>
        <button type="button" class="plain" aria-label="關閉圖片" @click="photoDialog?.close()">✕</button>
      </div>
      <div class="photo-viewport">
        <img :src="preview" alt="放大的行程圖片" :style="{ width: (zoom * 100) + '%' }">
      </div>
    </dialog>
  </main>
</template>
