// All calculation totals are integer TWD cents, not floating-point currency.
export interface Member {
  id: string;
  name: string;
}
export interface MoneyRecord {
  id: string;
  date: string;
  currency: string;
  amount: number;
  rate: number; // 1 unit of original currency = n TWD
  twdCents: number;
  rateSource: string;
}
export interface Contribution extends MoneyRecord {
  memberId: string;
  note: string;
}
export type ExpenseSource = 'public' | 'advance' | 'personal';
export interface Expense extends MoneyRecord {
  title: string;
  category: string;
  source: ExpenseSource;
  payerId: string;
  method: string;
  participantIds: string[];
  activityId?: string;
  actualTwd?: number;
  cardLast4?: string;
  note: string;
  reimbursed: boolean;
  reimbursementDate?: string;
}
export interface Budget {
  members: Member[];
  contributions: Contribution[];
  expenses: Expense[];
  plannedCents: number;
}

export const expenseCategories = ['餐飲', '交通', '住宿', '景點', '購物', '其他'];
export const expenseSources: Record<ExpenseSource, string> = {
  public: '公費支付',
  advance: '私人代墊（共同）',
  personal: '私人消費'
};

export const cents = (amount: number) => Math.round(amount * 100);
export const twd = (amount: number) => new Intl.NumberFormat('zh-TW', {
  style: 'currency',
  currency: 'TWD',
  maximumFractionDigits: 2
}).format(amount / 100);

export function newBudget(people: number): Budget {
  return {
    members: Array.from({ length: Math.max(1, Number.isInteger(people) ? people : 1) }, (_, i) => ({
      id: crypto.randomUUID(),
      name: '旅伴 ' + (i + 1)
    })),
    contributions: [],
    expenses: [],
    plannedCents: 0
  };
}

// Split the remainder deterministically so all shares sum to the exact amount.
export function splitCents(total: number, ids: string[]): Record<string, number> {
  const unique = [...new Set(ids)];
  if (!unique.length) return {};
  const each = Math.floor(total / unique.length);
  const remainder = total - each * unique.length;
  return Object.fromEntries(unique.map((id, i) => [id, each + (i < remainder ? 1 : 0)]));
}

export function summarize(budget: Budget) {
  const sum = (items: MoneyRecord[]) => items.reduce((total, item) => total + item.twdCents, 0);
  const shared = budget.expenses.filter(e => e.source !== 'personal');
  const advances = shared.filter(e => e.source === 'advance');
  const contributions = sum(budget.contributions);
  const publicPaid = sum(shared.filter(e => e.source === 'public'));
  const reimbursed = sum(advances.filter(e => e.reimbursed));
  const outstanding = sum(advances.filter(e => !e.reimbursed));
  const spent = sum(shared);
  const pool = contributions - publicPaid - reimbursed;
  const available = pool - outstanding;
  return {
    contributions, publicPaid, reimbursed, outstanding, spent, pool, available,
    personal: sum(budget.expenses.filter(e => e.source === 'personal')),
    shortage: Math.max(0, budget.plannedCents - available)
  };
}

export function settle(budget: Budget) {
  const rows = budget.members.map(member => ({
    ...member,
    paid: 0, advanced: 0, returned: 0, share: 0, personal: 0, net: 0
  }));
  const byId = new Map(rows.map(row => [row.id, row]));
  for (const item of budget.contributions) {
    const row = byId.get(item.memberId);
    if (row) row.paid += item.twdCents;
  }
  for (const item of budget.expenses) {
    const payer = byId.get(item.payerId);
    if (item.source === 'personal') {
      if (payer) payer.personal += item.twdCents;
      continue;
    }
    if (item.source === 'advance' && payer) {
      payer.advanced += item.twdCents;
      if (item.reimbursed) payer.returned += item.twdCents;
    }
    for (const [id, share] of Object.entries(splitCents(item.twdCents, item.participantIds))) {
      const row = byId.get(id);
      if (row) row.share += share;
    }
  }
  for (const row of rows) row.net = row.paid + row.advanced - row.returned - row.share;
  return rows;
}
