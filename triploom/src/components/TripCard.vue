<script setup lang="ts">
import UiIcon from './UiIcon.vue';
import { computed, ref, watch } from 'vue';
import { getWeather, weatherLabel, weatherEmoji, type Weather } from '../services/travelApi';
import { tripDestination, days, status, localDate, type Trip } from '../data';

const props = defineProps<{
  trip: Trip;
  detail?: boolean;
  now: Date;
  rates: Record<string, number>;
  rateDate: string;
  rateState: string;
}>();
const emit = defineEmits<{
  edit: [];
  remove: [];
}>();
const base = import.meta.env.BASE_URL;
const city = computed(() => tripDestination(props.trip));
const amount = ref(1000), reverse = ref(false);
const rate = computed(() => props.rates[city.value.currency]);
const converted = computed(() => rate.value ? new Intl.NumberFormat('zh-TW', { maximumFractionDigits: 2 }).format(reverse.value ? amount.value / rate.value : amount.value * rate.value) : '—');
const weather = ref('讀取中…'), weatherTime = ref(''), forecast = ref<Weather | null>(null), retry = ref(0);

watch(() => [city.value.id, retry.value], async (_, __, onCleanup) => {
  if (city.value.countryOnly) {
    weather.value = '請先指定城市';
    forecast.value = null;
    weatherTime.value = '';
    return;
  }
  const c = city.value, controller = new AbortController();
  onCleanup(() => controller.abort());
  weather.value = '讀取中…';
  weatherTime.value = '';
  forecast.value = null;
  try {
    const d = await getWeather(c, controller.signal);
    if (controller.signal.aborted)
      return;
    forecast.value = d;
    weather.value = `${weatherLabel(d.code)} · ${d.temperature}°C`;
    weatherTime.value = d.time.replace('T', ' ');
  }
  catch {
    if (!controller.signal.aborted)
      weather.value = '暫時無法取得天氣';
  }
}, { immediate: true });
const countdown = computed(() => city.value.countryOnly ? 0 : Math.max(0, Math.round((Date.parse(props.trip.arrival.slice(0, 10) + 'T00:00:00Z') - Date.parse(localDate(props.now, city.value.zone).slice(0, 10) + 'T00:00:00Z')) / 86400000)));
</script>

<template>
  <article class="trip-card" :class="{ 'trip-card-detail': detail }">
    <div class="card-top">
      <span class="flag">{{city.flag}}</span>
      <span class="status" :class="{ 'status-completed': status(trip, now) === '已完成', 'status-traveling': status(trip, now) === '旅遊中' }">{{status(trip,now)}}</span>
      <div v-if="!detail" class="card-actions">
        <button class="plain" @click="emit('edit')" :aria-label="`編輯${trip.name}`">編輯</button>
        <button class="plain danger" @click="emit('remove')" :aria-label="`刪除${trip.name}`">刪除</button>
      </div>
    </div>
    <p class="eyebrow">{{city.country}} / {{city.city}}</p>
    <h1 v-if="detail">{{ trip.name }}</h1>
    <h2 v-else>
      <a class="trip-title-link" :href="`#/trip/${encodeURIComponent(trip.id)}`">{{ trip.name }}</a>
    </h2>
    <p class="muted">{{days(trip)}} 天 {{Math.max(0,days(trip)-1)}} 夜 · {{trip.people}} 位旅伴 <span v-if="!city.countryOnly&&status(trip,now)==='規劃中'">· {{countdown}} 天後出發</span></p>
    <p v-if="detail" class="detail-activity-count">已安排 {{ trip.activities?.length || 0 }} 個行程</p>
    <div class="dates">
      <div>
        <small>抵達當地</small>
        <strong>{{trip.arrival.replace('T',' ')}}</strong>
      </div>
      <div>
        <small>離開當地</small>
        <strong>{{trip.departure.replace('T',' ')}}</strong>
      </div>
    </div>
    <div class="facts">
      <div>
        <small>當地時間</small>
        <strong>{{city.countryOnly?'請先指定城市':localDate(now,city.zone).replace('T',' ')}}</strong>
        <small>{{city.zone}}</small>
      </div>
      <div>
        <small>今日當地天氣</small>
        <strong class="weather-description">
          <span v-if="forecast" class="weather-emoji" aria-hidden="true">{{ weatherEmoji(forecast.code) }}</span>
          <span>{{ weather }}</span>
        </strong>
        <small v-if="weatherTime">資料 {{weatherTime}}</small>
        <button v-if="weather.includes('無法')" class="plain" @click="retry++">重試</button>
      </div>
    </div>
    <small v-if="detail && forecast" class="forecast-caption">今日起三天天氣預報</small>
    <div v-if="forecast" class="forecast">
      <div v-for="d in forecast.days" :key="d.date">
        <small>{{d.date.slice(5)}}</small>
        <strong class="weather-description">
          <span class="weather-emoji" aria-hidden="true">{{ weatherEmoji(d.code) }}</span>
          <span>{{ weatherLabel(d.code) }}</span>
        </strong>
        <small>{{d.min}}～{{d.max}}°C</small>
      </div>
    </div>
    <p v-if="trip.note" class="note">{{trip.note}}</p>
    <a v-if="!detail" class="trip-plan-link" :href="`#/trip/${encodeURIComponent(trip.id)}`">
      <span>安排旅遊行程 <small v-if="trip.activities?.length">· {{ trip.activities.length }} 個行程</small></span>
      <UiIcon name="right"/>
    </a>
  </article>
</template>
