<script setup lang="ts">
import { computed, ref, watch, nextTick, onMounted } from 'vue';
import BudgetMoney from '../components/BudgetMoney.vue';
import { tripDestination, type Activity, type Trip } from '../data';
import {
  cents, twd, summarize, expenseCategories, expenseSources,
  type Budget, type Expense, type Contribution, type ExpenseSource
} from '../budget';
import { rates, rateDate, storageError } from '../composables/useTravel';

const props = defineProps<{ trip: Trip; budget: Budget; initialActivity?: Activity | null }>();
const emit = defineEmits<{ update: [Budget] }>();
const dest = computed(() => tripDestination(props.trip).currency || 'TWD');
const totals = computed(() => summarize(props.budget));
const members = computed(() => props.budget.members);
const name = (id: string) => members.value.find(m => m.id === id)?.name || '未知旅伴';
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' });
const copy = (): Budget => JSON.parse(JSON.stringify(props.budget));
const membersOpen = ref(false);
const memberName = ref('');
const memberError = ref('');
const planned = ref(props.budget.plannedCents / 100);
watch(() => props.budget.plannedCents, value => { planned.value = value / 100; });
function savePlanned() {
  if (!Number.isFinite(Number(planned.value)) || Number(planned.value) < 0) return;
  const next = copy();
  next.plannedCents = cents(Number(planned.value));
  emit('update', next);
}
function rename(id: string, value: string) {
  const label = value.trim();
  if (!label) { memberError.value = '旅伴名稱不可空白。'; return; }
  const next = copy();
  next.members = next.members.map(m => m.id === id ? { ...m, name: label } : m);
  memberError.value = '';
  emit('update', next);
}
function addMember() {
  if (!memberName.value.trim()) return;
  const next = copy();
  next.members.push({ id: crypto.randomUUID(), name: memberName.value.trim() });
  memberName.value = '';
  memberError.value = '';
  emit('update', next);
}
function removeMember(id: string) {
  if (members.value.length <= 1 || props.budget.contributions.some(c => c.memberId === id)
    || props.budget.expenses.some(e => e.payerId === id || e.participantIds.includes(id))) {
    memberError.value = '至少保留一位旅伴；已有收支紀錄的旅伴不可移除。';
    return;
  }
  const next = copy();
  next.members = next.members.filter(m => m.id !== id);
  memberError.value = '';
  emit('update', next);
}

const dialog = ref<HTMLDialogElement>();
const formKind = ref<'expense' | 'contribution'>('expense');
const formError = ref('');
const editingId = ref('');
const source = ref<ExpenseSource>('advance');
const title = ref('');
const category = ref('餐飲');
const date = ref(today());
const payer = ref('');
const method = ref('信用卡');
const participantIds = ref<string[]>([]);
const activityId = ref('');
const actualTwd = ref<number | string>('');
const cardLast4 = ref('');
const note = ref('');
const currency = ref('TWD');
const amount = ref<number | string>('');
const rate = ref<number | string>(1);
const rateSource = ref('TWD');
const allMembers = ref(false);
const amountCents = computed(() => {
  const n = actualTwd.value !== '' && formKind.value === 'expense' ? Number(actualTwd.value) : Number(amount.value) * Number(rate.value);
  return Number.isFinite(n) && n > 0 ? cents(n) : 0;
});

function setCurrency(value: string) {
  currency.value = value;
  const r = rates.value[value];
  rate.value = r > 0 ? 1 / r : '';
  rateSource.value = value === 'TWD' ? 'TWD' : r > 0 ? rateDate.value || 'API 參考匯率' : '手動';
}
function reset() {
  editingId.value = '';
  formError.value = '';
  title.value = '';
  category.value = '餐飲';
  date.value = today();
  payer.value = members.value[0]?.id || '';
  method.value = '信用卡';
  source.value = 'advance';
  participantIds.value = members.value.map(m => m.id);
  activityId.value = '';
  actualTwd.value = '';
  cardLast4.value = '';
  note.value = '';
  amount.value = '';
  allMembers.value = false;
}
function show() { nextTick(() => dialog.value?.showModal()); }
function openExpense(item?: Expense, activity?: Activity) {
  reset();
  formKind.value = 'expense';
  setCurrency(dest.value);
  if (activity) {
    title.value = activity.title;
    date.value = activity.date;
    activityId.value = activity.id;
    category.value = expenseCategories.includes(activity.category) ? activity.category : '其他';
  }
  if (item) {
    editingId.value = item.id;
    title.value = item.title;
    date.value = item.date;
    category.value = item.category;
    payer.value = item.payerId;
    method.value = item.method;
    source.value = item.source;
    participantIds.value = [...item.participantIds];
    activityId.value = item.activityId || '';
    actualTwd.value = item.actualTwd ?? '';
    cardLast4.value = item.cardLast4 || '';
    note.value = item.note;
    currency.value = item.currency;
    amount.value = item.amount;
    rate.value = item.rate;
    rateSource.value = item.rateSource;
  }
  show();
}
function openContribution(item?: Contribution, suggest = false) {
  reset();
  formKind.value = 'contribution';
  setCurrency('TWD');
  if (suggest) {
    allMembers.value = true;
    amount.value = Math.ceil(totals.value.shortage / members.value.length / 100);
  }
  if (item) {
    editingId.value = item.id;
    payer.value = item.memberId;
    date.value = item.date;
    note.value = item.note;
    currency.value = item.currency;
    amount.value = item.amount;
    rate.value = item.rate;
    rateSource.value = item.rateSource;
  }
  show();
}
function save() {
  const original = Number(amount.value);
  const conversion = Number(rate.value);
  if (!date.value || !members.value.some(m => m.id === payer.value) || !Number.isFinite(original) || original <= 0
    || !Number.isFinite(conversion) || conversion <= 0 || !Number.isSafeInteger(amountCents.value) || amountCents.value <= 0) {
    formError.value = '請確認日期、付款人、金額及有效匯率。'; return;
  }
  if (formKind.value === 'expense' && (!title.value.trim() || (source.value !== 'personal' && !participantIds.value.length))) {
    formError.value = '請填寫消費名稱，並選擇至少一位分攤旅伴。'; return;
  }
  const next = copy();
  const money = { date: date.value, currency: currency.value, amount: original, rate: conversion, rateSource: rateSource.value, twdCents: amountCents.value };
  if (formKind.value === 'contribution') {
    const people = allMembers.value && !editingId.value ? members.value.map(m => m.id) : [payer.value];
    if (editingId.value) next.contributions = next.contributions.filter(c => c.id !== editingId.value);
    for (const id of people) next.contributions.push({
      ...money, id: editingId.value || crypto.randomUUID(), memberId: id, note: note.value
    });
  } else {
    const item: Expense = {
      ...money, id: editingId.value || crypto.randomUUID(), title: title.value.trim(),
      category: category.value, source: source.value, payerId: payer.value, method: method.value,
      participantIds: source.value === 'personal' ? [] : [...participantIds.value],
      activityId: activityId.value || undefined,
      actualTwd: actualTwd.value === '' ? undefined : Number(actualTwd.value),
      cardLast4: method.value === '信用卡' ? cardLast4.value : undefined,
      note: note.value, reimbursed: false
    };
    next.expenses = next.expenses.filter(e => e.id !== item.id);
    next.expenses.push(item);
  }
  emit('update', next);
  dialog.value?.close();
}

function deleteRecord(item: Expense | Contribution, kind: 'expense' | 'contribution') {
  if (!window.confirm('確定刪除此筆紀錄？')) return;
  const next = copy();
  if (kind === 'expense') next.expenses = next.expenses.filter(e => e.id !== item.id);
  else next.contributions = next.contributions.filter(c => c.id !== item.id);
  emit('update', next);
}
function toggleReimburse(item: Expense) {
  if (item.source !== 'advance') return;
  if (!item.reimbursed && totals.value.pool < item.twdCents) {
    window.alert('公費帳面餘額不足，請先追加公費。'); return;
  }
  if (!window.confirm(item.reimbursed ? '取消此筆歸還紀錄？' : '確認已用公費歸還此筆代墊？')) return;
  const next = copy();
  next.expenses = next.expenses.map(e => e.id === item.id
    ? { ...e, reimbursed: !e.reimbursed, reimbursementDate: !e.reimbursed ? today() : undefined } : e);
  emit('update', next);
}

const filter = ref('all');
const dateFilter = ref('');
const expenseList = computed(() => props.budget.expenses
  .filter(e => (filter.value === 'all' || e.source === filter.value) && (!dateFilter.value || e.date === dateFilter.value))
  .sort((a, b) => b.date.localeCompare(a.date)));
const contributionList = computed(() => [...props.budget.contributions].sort((a, b) => b.date.localeCompare(a.date)));
const report = computed(() => expenseCategories.map(category => ({
  category,
  value: props.budget.expenses.filter(e => e.source !== 'personal' && e.category === category).reduce((sum, e) => sum + e.twdCents, 0)
})).filter(r => r.value > 0).sort((a,b) => b.value-a.value));
const dailyReport = computed(() => {
  const days = new Map<string, number>();
  for (const e of props.budget.expenses) {
    if (e.source !== 'personal') days.set(e.date, (days.get(e.date) || 0) + e.twdCents);
  }
  return [...days].sort((a,b) => b[0].localeCompare(a[0]));
});
const currencyReport = computed(() => {
  const values = new Map<string, { received: number; shared: number; personal: number }>();
  function get(code: string) {
    if (!values.has(code)) values.set(code, { received: 0, shared: 0, personal: 0 });
    return values.get(code)!;
  }
  for (const item of props.budget.contributions) get(item.currency).received += item.amount;
  for (const item of props.budget.expenses) {
    const value = get(item.currency);
    if (item.source === 'personal') value.personal += item.amount;
    else value.shared += item.amount;
  }
  return [...values].sort((a,b) => a[0].localeCompare(b[0]));
});
const usage = computed(() => totals.value.contributions ? Math.min(100, Math.round(totals.value.spent / totals.value.contributions * 100)) : 0);
const paymentBreakdown = computed(() => ['現金', '信用卡', '其他'].map(method => ({
  method, value: props.budget.expenses.filter(e => e.source !== 'personal' && e.method === method).reduce((sum,e) => sum+e.twdCents,0)
})));
function activityName(id?: string) { return props.trip.activities?.find(a => a.id === id)?.title || ''; }
onMounted(() => { if (props.initialActivity) openExpense(undefined, props.initialActivity); });
watch(() => props.initialActivity, value => { if (value) openExpense(undefined, value); });
</script>

<template>
  <section class="budget-page">
    <div class="section-heading">
      <div><h2>旅遊公費</h2><small>所有金額以台幣等值統計</small></div>
      <button class="secondary" @click="membersOpen = !membersOpen">旅伴設定</button>
    </div>
    <p v-if="storageError" class="error" role="alert">{{ storageError }}</p>
    <section v-if="membersOpen" class="budget-panel">
      <h3>旅伴設定（{{ members.length }} 人）</h3>
      <small v-if="members.length !== trip.people">旅伴名單與原旅程人數不同，以此名單計算分帳。</small>
      <div v-for="m in members" :key="m.id" class="budget-member">
        <input :value="m.name" :aria-label="'旅伴名稱 ' + m.name" maxlength="40" @change="rename(m.id, ($event.target as HTMLInputElement).value)">
        <button class="plain danger" @click="removeMember(m.id)">移除</button>
      </div>
      <form class="budget-member" @submit.prevent="addMember">
        <input v-model="memberName" placeholder="新增旅伴名稱" maxlength="40" required>
        <button class="secondary" type="submit">新增</button>
      </form>
      <p v-if="memberError" class="error">{{ memberError }}</p>
    </section>

    <div class="budget-summary">
      <small>可使用公費（已預留未歸還代墊）</small>
      <strong>{{ twd(totals.available) }}</strong>
      <div class="budget-two">
        <div><small>累計公費</small><b>{{ twd(totals.contributions) }}</b></div>
        <div><small>共同支出</small><b>{{ twd(totals.spent) }}</b></div>
      </div>
      <div class="budget-progress"><i :style="{ width: usage + '%' }"></i></div>
      <small>公費使用率 {{ totals.contributions ? Math.round(totals.spent / totals.contributions * 100) + '%' : '尚未收取公費' }}</small>
    </div>
    <div class="budget-two">
      <div class="budget-panel budget-metric metric-pool"><small>公費帳面餘額</small><h3>{{ twd(totals.pool) }}</h3></div>
      <div class="budget-panel budget-metric metric-advance"><small>待歸還代墊</small><h3 class="budget-warning">{{ twd(totals.outstanding) }}</h3></div>
    </div>
    <div v-if="totals.available < 0" class="budget-alert">公費不足 {{ twd(-totals.available) }}，請追加公費。</div>
    <div class="budget-two">
      <button class="secondary" @click="openContribution()">＋ 收取／追加公費</button>
      <button class="primary" @click="openExpense()">＋ 新增支出</button>
    </div>

    <section class="budget-panel">
      <h3>追加公費試算</h3>
      <form class="budget-member" @submit.prevent="savePlanned">
        <label class="budget-grow">預計後續共同支出（TWD）
          <input v-model.number="planned" type="number" min="0" max="1000000000" step=".01" required>
        </label>
        <button type="submit" class="secondary">更新</button>
      </form>
      <div class="budget-two">
        <div><small>預計缺口</small><h3>{{ twd(totals.shortage) }}</h3></div>
        <div><small>建議每人追加</small><h3>{{ twd(Math.ceil(totals.shortage / members.length / 100) * 100) }}</h3></div>
      </div>
      <button v-if="totals.shortage > 0" class="secondary" @click="openContribution(undefined, true)">依建議金額收取公費</button>
    </section>

    <section class="budget-panel">
      <h3>共同支出分析</h3>
      <p v-if="!report.length" class="muted">尚無共同支出</p>
      <div v-for="r in report" :key="r.category" class="budget-report-row">
        <div class="budget-inline"><span>{{ r.category }}</span><b>{{ twd(r.value) }}</b></div>
        <div class="budget-progress light"><i :style="{ width: (r.value / totals.spent * 100) + '%' }"></i></div>
      </div>
      <div v-for="r in paymentBreakdown" :key="r.method" class="budget-inline muted"><span>{{ r.method }}</span><span>{{ twd(r.value) }}</span></div>
      <div class="budget-inline"><small>私人消費（不扣公費）</small><b>{{ twd(totals.personal) }}</b></div>
      <details v-if="dailyReport.length" class="budget-detail-report">
        <summary>每日共同支出</summary>
        <div v-for="[date, value] in dailyReport" :key="date" class="budget-inline"><small>{{ date }}</small><b>{{ twd(value) }}</b></div>
      </details>
      <details v-if="currencyReport.length" class="budget-detail-report">
        <summary>原幣收支統計</summary>
        <small>此為原幣紀錄統計，非實體現金錢包餘額。</small>
        <div v-for="[code, value] in currencyReport" :key="code" class="budget-currency-row">
          <b>{{ code }}</b>
          <small>收取 {{ value.received.toLocaleString(undefined,{maximumFractionDigits:2}) }}</small>
          <small>共同支出 {{ value.shared.toLocaleString(undefined,{maximumFractionDigits:2}) }}</small>
          <small>私人支出 {{ value.personal.toLocaleString(undefined,{maximumFractionDigits:2}) }}</small>
        </div>
      </details>
    </section>

    <section>
      <h3>支出紀錄</h3>
      <div class="budget-two budget-filters">
        <select v-model="filter" aria-label="費用類型">
          <option value="all">全部費用</option>
          <option v-for="(label, key) in expenseSources" :key="key" :value="key">{{ label }}</option>
        </select>
        <input type="date" v-model="dateFilter" aria-label="篩選日期">
        <button v-if="dateFilter" class="plain" @click="dateFilter = ''">清除日期</button>
      </div>
      <p v-if="!expenseList.length" class="muted">沒有符合條件的支出。</p>
      <article v-for="e in expenseList" :key="e.id" class="budget-panel budget-record" :data-source="e.source">
        <div class="budget-inline"><span class="status">{{ expenseSources[e.source] }}</span><small>{{ e.date }}</small></div>
        <div class="budget-inline"><h3>{{ e.title }}</h3><strong>{{ twd(e.twdCents) }}</strong></div>
        <small>{{ e.currency }} {{ e.amount.toLocaleString() }} · {{ name(e.payerId) }} · {{ e.method }}<template v-if="e.cardLast4"> · 尾碼 {{ e.cardLast4 }}</template></small>
        <small v-if="e.source !== 'personal'">分攤：{{ e.participantIds.map(name).join('、') }}</small>
        <small v-if="e.activityId">行程：{{ activityName(e.activityId) || '已移除的行程' }}</small>
        <small v-if="e.method === '信用卡'">{{ e.actualTwd !== undefined ? '已輸入實際請款' : '估算金額，待對帳' }}</small>
        <small v-if="e.note">{{ e.note }}</small>
        <div class="budget-record-actions">
          <button v-if="e.source === 'advance'" class="secondary" @click="toggleReimburse(e)">{{ e.reimbursed ? '已歸還・撤銷' : '確認公費歸還' }}</button>
          <button :disabled="e.reimbursed" class="plain" @click="openExpense(e)">編輯</button>
          <button :disabled="e.reimbursed" class="plain danger" @click="deleteRecord(e,'expense')">刪除</button>
        </div>
        <small v-if="e.reimbursed">歸還日期：{{ e.reimbursementDate }}；修改前請先撤銷歸還。</small>
      </article>
    </section>
    <section>
      <h3>公費收取紀錄</h3>
      <p v-if="!contributionList.length" class="muted">尚未收取公費。</p>
      <article v-for="c in contributionList" :key="c.id" class="budget-panel budget-record" data-source="contribution">
        <div class="budget-inline"><b>{{ name(c.memberId) }}</b><strong>{{ twd(c.twdCents) }}</strong></div>
        <small>{{ c.date }} · {{ c.currency }} {{ c.amount.toLocaleString() }}</small>
        <small v-if="c.note">{{ c.note }}</small>
        <div class="budget-record-actions">
          <button class="plain" @click="openContribution(c)">編輯</button>
          <button class="plain danger" @click="deleteRecord(c,'contribution')">刪除</button>
        </div>
      </article>
    </section>
    <dialog ref="dialog" class="modal budget-modal">
      <form @submit.prevent="save">
        <div class="section-heading"><h2>{{ formKind === 'expense' ? (editingId ? '編輯支出' : '新增支出') : '收取／追加公費' }}</h2><button type="button" class="plain" aria-label="關閉" @click="dialog?.close()">✕</button></div>
        <label>日期<input type="date" v-model="date" required></label>
        <template v-if="formKind === 'expense'">
          <label>消費名稱<input v-model="title" required maxlength="100" placeholder="例如：博多拉麵"></label>
          <div class="budget-two">
            <label>分類<select v-model="category"><option v-for="c in expenseCategories" :key="c">{{ c }}</option></select></label>
            <label>費用歸屬<select v-model="source"><option v-for="(label,key) in expenseSources" :key="key" :value="key">{{ label }}</option></select></label>
          </div>
          <small v-if="source === 'public'">使用已收取的公費付款；若旅伴先用自己的錢刷卡，請選私人代墊。</small>
          <label>對應行程（選填）
            <select v-model="activityId"><option value="">不指定</option><option v-for="a in trip.activities || []" :key="a.id" :value="a.id">{{ a.date }} · {{ a.title }}</option></select>
          </label>
        </template>
        <label v-if="formKind === 'contribution' && !editingId" class="budget-checkbox"><input type="checkbox" v-model="allMembers">每位旅伴都繳交相同金額（確認已收到才記錄）</label>
        <label v-if="formKind === 'expense' || !allMembers">{{ formKind === 'expense' ? '付款人' : '繳交人' }}
          <select v-model="payer" required><option v-for="m in members" :key="m.id" :value="m.id">{{ m.name }}</option></select>
        </label>
        <BudgetMoney v-model:currency="currency" v-model:amount="amount" v-model:rate="rate" v-model:rate-source="rateSource" :destination-currency="dest" />
        <template v-if="formKind === 'expense'">
          <label>付款方式<select v-model="method"><option>現金</option><option>信用卡</option><option>其他</option></select></label>
          <label v-if="method === '信用卡'">信用卡末四碼（選填）<input v-model="cardLast4" maxlength="4" pattern="[0-9]{4}" inputmode="numeric" placeholder="僅末四碼"></label>
          <label>實際台幣請款金額（含手續費，選填）
            <input v-model.number="actualTwd" type="number" min="0.01" step=".01" max="1000000000" placeholder="未填時使用換算金額">
          </label>
          <fieldset v-if="source !== 'personal'" class="budget-participants">
            <legend>分攤對象（平均分攤）</legend>
            <label v-for="m in members" :key="m.id" class="budget-checkbox"><input type="checkbox" :value="m.id" v-model="participantIds">{{ m.name }}</label>
          </fieldset>
        </template>
        <label>備註<textarea v-model="note" rows="2"></textarea></label>
        <div class="budget-conversion"><small>入帳台幣金額{{ allMembers && formKind === 'contribution' ? '（每人）' : '' }}</small><strong>{{ twd(amountCents) }}</strong><small v-if="allMembers && formKind === 'contribution'">合計 {{ twd(amountCents * members.length) }}</small></div>
        <p v-if="formError" role="alert" class="error">{{ formError }}</p>
        <button type="submit" class="primary">儲存紀錄</button>
      </form>
    </dialog>
  </section>
</template>
