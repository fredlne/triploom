// Run with node --test tests/budget.test.cjs after npm install.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const ts = require('typescript');
const Module = require('node:module');
const path = require('node:path');
const file = path.join(__dirname, '../src/budget.ts');
const mod = new Module(file, module);
mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText, file);
const { splitCents, summarize, settle } = mod.exports;
const people = ['a','b','c','d'].map(id => ({ id, name:id }));
const base = { date: '2026-12-20', currency: 'TWD', amount: 0, rate: 1, rateSource: 'TWD', note: '' };
const contribution = (memberId, amount) => ({ ...base, id: memberId, memberId, amount, twdCents: amount * 100 });
const expense = (source, amount, payerId, participantIds, reimbursed=false) => ({
  ...base, id: source, title: source, category: '餐飲', method: '信用卡',
  source, amount, twdCents: amount * 100, payerId, participantIds, reimbursed
});
const budget = {
  members: people, contributions: people.map(p => contribution(p.id,5000)),
  expenses: [
    expense('public', 8000, 'a', ['a','b','c','d']),
    expense('advance', 4000, 'b', ['a','b']),
    expense('personal', 1000, 'c', [])
  ],
  plannedCents: 900000
};
test('three payment types and anticipated shortfall', () => {
  assert.deepEqual(summarize(budget), {
    contributions:2000000, publicPaid:800000, reimbursed:0, outstanding:400000,
    spent:1200000, pool:1200000, available:800000, personal:100000, shortage:100000
  });
});
test('returning an advance must not deduct shared costs twice', () => {
  const before = summarize(budget);
  const after = summarize({ ...budget, expenses: budget.expenses.map(e => e.source === 'advance' ? {...e, reimbursed:true} : e) });
  assert.equal(after.available, before.available);
  assert.equal(after.pool, before.pool-400000);
  assert.equal(after.outstanding,0);
});
test('partial participation, individual expense exclusion and settlement conservation', () => {
  const rows = settle(budget);
  assert.deepEqual(rows.map(x => x.share), [400000,400000,200000,200000]);
  assert.deepEqual(rows.map(x => x.net), [100000,500000,300000,300000]);
  assert.equal(rows.reduce((sum,row)=>sum+row.net,0), summarize(budget).pool);
  const returned = {...budget,expenses:budget.expenses.map(e=>e.source==='advance'?{...e,reimbursed:true}:e)};
  assert.equal(settle(returned).find(r=>r.id==='b').net,100000);
  assert.equal(settle(returned).reduce((s,r)=>s+r.net,0), summarize(returned).pool);
});
test('rounding retains exact original total and deduplicates members', () => {
  assert.deepEqual(splitCents(100,['a','b','c','a']),{a:34,b:33,c:33});
});
