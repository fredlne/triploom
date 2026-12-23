const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const ts = require('typescript');
const Module = require('node:module');
const path = require('node:path');
const dir = path.join(__dirname,'../src');
function load(fileName, stubs={}) {
  const file=path.join(dir,fileName);
  const mod=new Module(file,module);
  const requireBase=mod.require.bind(mod);
  mod.require=(id)=>Object.hasOwn(stubs,id)?stubs[id]:requireBase(id);
  mod._compile(ts.transpileModule(fs.readFileSync(file,'utf8'), {
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
  }).outputText,file);
  return mod.exports;
}
const data=load('countryCurrencies.ts');
const {buildCurrencyOptions,searchCurrencyOptions,preferredCurrencyChoice}=load('currencyOptions.ts',{'./countryCurrencies':data});
const options=buildCurrencyOptions(['TWD','JPY','USD','EUR','XDR','CNH']);
test('country, English, Chinese variants and currency search',()=>{
  for(const [query,expected] of [['日本','JP:JPY'],['Japan','JP:JPY'],['JPY','JP:JPY'],['臺灣','TW:TWD'],['美国','US:USD'],['United States','US:USD']]) {
    assert.equal(searchCurrencyOptions(options,query)[0].id,expected);
  }
});
test('shared currencies show corresponding country and default flag',()=>{
  assert.equal(preferredCurrencyChoice(options,'EUR').id,'EU:EUR');
  assert.equal(preferredCurrencyChoice(options,'EUR','FR:EUR').flag,'🇫🇷');
  assert.equal(searchCurrencyOptions(options,'德國')[0].code,'EUR');
});
test('unmapped currency uses globe, no fake country flag',()=>{
  assert.equal(preferredCurrencyChoice(options,'XDR').flag,'🌐');
  assert.equal(preferredCurrencyChoice(options,'CNH').flag,'🇨🇳');
});
