const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const ts = require('typescript');
const Module = require('node:module');
const path = require('node:path');
const file = path.join(__dirname, '../src/calculator.ts');
const mod = new Module(file, module);
mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
}).outputText, file);
const { calculate } = mod.exports;
test('basic arithmetic, precedence, and parentheses', () => {
  assert.equal(calculate('120+35*2'), 190);
  assert.equal(calculate('(120+35)*2'), 310);
  assert.equal(calculate('90/3-5'), 25);
});
test('signed and decimal values', () => {
  assert.equal(calculate('-3*2+5'), -1);
  assert.equal(calculate('0.1+0.2'), 0.3);
  assert.equal(calculate('.5*10'), 5);
});
test('invalid and unsafe expressions are rejected', () => {
  for (const value of ['1/0', '2+', '(2+3', '5..2', 'alert(1)', '5**2', '2(3)']) {
    assert.throws(() => calculate(value));
  }
});
