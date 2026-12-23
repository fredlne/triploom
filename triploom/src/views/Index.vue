<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue';
import TripCard from '../components/TripCard.vue';
import UiIcon from '../components/UiIcon.vue';
import CurrencyTool from '../components/CurrencyTool.vue';
import { searchPlaces } from '../services/travelApi';
import { destination, tripDestination, localDate, type Destination, status, type Trip } from '../data';

import TripOrder from '../components/TripOrder.vue';
import { deleteImages } from '../services/activityImages';
import { trips, storageError, now, rates, rateDate, rateState, refreshRates } from '../composables/useTravel';

const props = defineProps<{ home: boolean; createRequested?: boolean }>();
const emit = defineEmits<{ createHandled: [] }>();
const filter = ref('全部');
const query = ref('');
const expanded = ref(false);
const sorting = ref(false);
watch(() => props.home, () => {
  expanded.value = false;
  sorting.value = false;
});

const visible = computed(() => trips.value.filter(t => (filter.value === '全部' || status(t, now.value) === filter.value) && `${t.name} ${tripDestination(t).country} ${tripDestination(t).city}`.includes(query.value.trim())));
const upcoming = computed(() => trips.value.filter(t => status(t, now.value) === '規劃中').length);
const dialog = ref<HTMLDialogElement>(), editing = ref(false), error = ref(''), draft = ref<Trip>({ id: '', name: '', cityId: 'kumamoto', arrival: '', departure: '', people: 1, note: '' });
const placeText = ref(''), selected = ref<Destination | null>(null), matches = ref<Destination[]>([]), placeState = ref('');

watch(placeText, (value, _, cleanup) => {
  if (selected.value && value === `${selected.value.country} · ${selected.value.city}`) {
    matches.value = [];
    placeState.value = '';
    return;
  }
  selected.value = null;
  matches.value = [];
  placeState.value = '';
  const q = value.trim();
  if (q.length < 2)
    return;
  const controller = new AbortController();
  const timer = setTimeout(async () => {
    placeState.value = '搜尋全球地點中…';
    try {
      const results = await searchPlaces(q, controller.signal);
      if (controller.signal.aborted)
        return;
      matches.value = results;
      if (results.length === 1) {
        choosePlace(results[0], false);
        return;
      }
      placeState.value = results.length ? '請確認同名地點的國家與城市。' : '目前資料庫未收錄此名稱，請試其他拼法或加入國家。';
    }
    catch {
      if (!controller.signal.aborted)
        placeState.value = '地點服務暫時無法連線，請重試或安裝全球離線資料庫。';
    }
  }, 350);
  cleanup(() => {
    clearTimeout(timer);
    controller.abort();
  });
});

function choosePlace(c: Destination, format = true) {
  selected.value = c;
  draft.value.cityId = c.id;
  draft.value.place = c;
  if (format)
    placeText.value = `${c.country} · ${c.city}`;
  matches.value = [];
  placeState.value = '';
}

function open(t?: Trip) {
  editing.value = !!t;
  error.value = '';
  const today = localDate(new Date(), destination('kumamoto').zone).slice(0, 10);
  draft.value = t ? { ...t } : {
    id: crypto.randomUUID(),
    name: '',
    cityId: 'kumamoto',
    arrival: today + 'T09:00',
    departure: today + 'T18:00',
    people: 1,
    note: ''
  };
  selected.value = null;
  placeText.value = '';
  matches.value = [];
  placeState.value = '';
  if (t)
    choosePlace(tripDestination(t));
  nextTick(() => dialog.value?.showModal());
}

function save() {
  if (!selected.value) {
    error.value = '請搜尋並確認目的地。';
    return;
  }
  if (!draft.value.name.trim() || !draft.value.arrival || !draft.value.departure || draft.value.departure <= draft.value.arrival || !Number.isInteger(draft.value.people) || draft.value.people < 1) {
    error.value = '請輸入旅程名稱、有效日期（離開須晚於抵達）及旅伴人數。';
    return;
  }
  const t = { ...draft.value, name: draft.value.name.trim() };
  if (editing.value)
    trips.value = trips.value.map(x => x.id === t.id ? t : x);
  else
    trips.value.unshift(t);
  filter.value = '全部';
  query.value = '';
  dialog.value?.close();
}

function remove(t: Trip) {
  if (window.confirm(`確定刪除「${t.name}」？`)) {
    trips.value = trips.value.filter(x => x.id !== t.id);
    nextTick(() => {
      if (!storageError.value) {
        void deleteImages((t.activities || []).flatMap(item => item.imageIds || [])).catch(() => {});
      }
    });
  }
}

watch(() => props.createRequested, value => {
  if (value) {
    open();
    emit('createHandled');
  }
}, { immediate: true });

const shown = computed(() => props.home && !expanded.value
  ? visible.value.slice(0, 3)
  : visible.value);

watch([filter, query], () => {
  expanded.value = false;
});
</script>

<template>
  <main id="top" class="shell main" :class="{ 'home-page': home }">
    <section v-if="home" class="hero">
      <div class="hero-copy">
        <h2>走吧！</h2>
        <h3>期待旅程的每一步。</h3>
        <p>規劃行程，整理旅費。</p>
        <button class="primary hero-create" @click="open()">
          <UiIcon name="plus"/>
          新增旅程
        </button>
      </div>
      <div class="hero-art" role="img" aria-label="暖米色建築與森林綠行李箱的旅行主視覺"></div>
    </section>
    <section v-if="home" class="stats" aria-label="旅程概況">
      <div>
        <span class="stat-icon"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M8 7v13M16 7v13"/></svg></span>
        <div class="stat-value"><small>全部旅程</small><strong>{{ trips.length }}</strong></div>
      </div>
      <div>
        <span class="stat-icon"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-12 5h6l-2 3"/></svg></span>
        <div class="stat-value"><small>即將出發</small><strong>{{ upcoming }}</strong></div>
      </div>
      <div>
        <span class="stat-icon"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg></span>
        <div class="stat-value"><small>探索國家</small><strong>{{ new Set(trips.map(t => tripDestination(t).country)).size }}</strong></div>
      </div>
    </section>
    <div v-if="home" class="home-currency">
      <CurrencyTool
        :rates="rates"
        :rate-date="rateDate"
        :rate-state="rateState"
        @refresh="refreshRates"
      />
      <a class="currency-page-link" href="#/currency">完整匯率工具 <UiIcon name="right"/></a>
    </div>
    <section id="trips" class="home-trips">
      <div class="section-heading">
        <div>
          <h2>我的旅程</h2>
          <small>共 {{ trips.length }} 趟旅程</small>
        </div>
        <button v-if="trips.length > 1" type="button" class="secondary sort-button" :aria-expanded="sorting" @click="sorting = !sorting">
          {{ sorting ? '完成排序' : '☷ 調整排序' }}
        </button>
      </div>
      <TripOrder v-if="sorting" v-model="trips" />
      <div v-if="!sorting" class="toolbar">
        <div class="tabs">
          <button
            v-for="f in ['全部','規劃中','旅遊中','已完成']"
            :key="f"
            :class="{active:filter===f}"
            @click="filter=f"
          >{{f}}</button>
        </div>
        <label class="trip-search">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg>
          <input v-model="query" placeholder="搜尋旅程、國家或城市" aria-label="搜尋旅程">
        </label>
      </div>
      <p v-if="storageError" role="alert" class="error">{{storageError}}</p>
      <div v-if="!sorting && visible.length" class="trip-grid">
        <TripCard
          v-for="t in shown"
          :key="t.id"
          :trip="t"
          :now="now"
          :rates="rates"
          :rate-date="rateDate"
          :rate-state="rateState"
          @edit="open(t)"
          @remove="remove(t)"
        />
      </div>
      <div v-else-if="!sorting" class="empty">
        <span>✈</span>
        <h3>{{trips.length?'沒有符合條件的旅程':'開始你的第一趟旅程'}}</h3>
        <p>{{trips.length?'試試其他搜尋或分類。':'選擇目的地與日期，開始規劃下一站。'}}</p>
        <button v-if="!trips.length && !home" class="primary" @click="open()">建立旅程</button>
      </div>
      <button
        v-if="home && !sorting && visible.length > 3"
        class="secondary expand-trips"
        type="button"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
      >
        {{ expanded ? '收合旅程' : `展開其他 ${visible.length - 3} 趟旅程` }} <UiIcon :name="expanded ? 'up' : 'down'"/>
      </button>
    </section>
    <dialog ref="dialog" class="modal">
      <form @submit.prevent="save">
        <div class="section-heading">
          <h2>{{editing?'編輯旅程':'建立新旅程'}}</h2>
          <button type="button" class="plain" @click="dialog?.close()" aria-label="關閉">✕</button>
        </div>
        <label>旅程名稱<input v-model="draft.name" required maxlength="80" placeholder="例如：九州五日遊"></label>
        <label>目的地<input v-model="placeText" placeholder="輸入城市或國家，例如：台中、土耳其、London" autocomplete="off" required></label>
        <div v-if="matches.length" class="place-results">
          <button
            v-for="c in matches"
            :key="c.id"
            type="button"
            class="place-option"
            @click="choosePlace(c)"
          >{{c.flag}} {{c.country}} · {{c.city}}<small>{{c.zone}}</small></button>
        </div>
        <p v-if="placeState" class="muted" aria-live="polite">{{placeState}}</p>
        <p v-if="selected" class="muted">✓ 已確認 {{selected.flag}} {{selected.country}} · {{selected.city}} · {{selected.currency || '未設定貨幣'}}</p>
        <p class="muted">下列日期及時間皆為目的地當地時間（{{selected?.countryOnly?'尚未指定城市，時間待確認':selected?.zone || '請先確認目的地'}}）。</p>
        <label>抵達時間<input v-model="draft.arrival" type="datetime-local" required></label>
        <label>離開時間<input v-model="draft.departure" type="datetime-local" required></label>
        <label>同行人數（含自己）<input v-model.number="draft.people" type="number" min="1" required></label>
        <label>旅程備註<textarea v-model="draft.note" rows="2" placeholder="住宿、航班或其他提醒"></textarea></label>
        <p v-if="error" class="error" role="alert">{{error}}</p>
        <button class="primary" type="submit">儲存旅程</button>
      </form>
    </dialog>
  </main>
</template>
