const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const test = require("node:test");
const elements = {"year-filter":{value:"2023"},"region-filter":{value:""},"state-filter":{value:""},welcome:{innerHTML:""}};
const context = vm.createContext({console,setTimeout,document:{addEventListener(){},getElementById:id=>elements[id]},window:{addEventListener(){}}});
vm.runInContext(fs.readFileSync("web/app.js","utf8"),context);
vm.runInContext(fs.readFileSync("web/experience.js","utf8").replace(/init\(\);\s*$/,""),context);
function evaluate(code){return vm.runInContext(code,context);}
test("Mediana: pares, ímpares, ausências e extremos",()=>{
 assert.equal(evaluate("med([10,20,30,40,500])"),30);
 assert.equal(evaluate("med([10,20,30,40])"),25);
 assert.equal(evaluate("med([null,10,NaN])"),10);
 assert.equal(evaluate("med([])"),null);
});
test("Gini: igualdade, concentração e invariância de escala",()=>{
 assert.equal(evaluate("gini([5,5,5])"),0);
 assert.ok(Math.abs(evaluate("gini([0,0,10])")-2/3)<1e-12);
 assert.ok(Math.abs(evaluate("gini([1,2,9])-gini([10,20,90])"))<1e-12);
 assert.equal(evaluate("gini([])"),null);
 assert.equal(evaluate("gini([-1,10,20])"),null);
});
test("Comparação anual usa somente municípios comuns",()=>{
 const result=JSON.parse(evaluate('JSON.stringify(commonPair([{id:"a",value:20},{id:"b",value:99}],[{id:"a",value:10},{id:"c",value:7}]))'));
 assert.deepEqual(result,{current:[{id:"a",value:20}],previous:[{id:"a",value:10}]});
});
test("Ranking inferior mostra posições decrescentes",()=>{
 const html=evaluate('table([{id:"x",city:"A",uf:"SP",value:1},{id:"y",city:"B",uf:"SP",value:2}],2,-1)');
 assert.ok(html.includes('class="rank">2</td>'));
 assert.ok(html.includes('class="rank">1</td>'));
});
test("Textos escapam HTML",()=>assert.equal(evaluate('esc("<img onerror=x>")'),"&lt;img onerror=x&gt;"));
test("Snapshot público: cobertura, chaves e componentes",()=>{
 const {records}=JSON.parse(fs.readFileSync("web/data.json","utf8"));
 assert.equal(records.length,77965);
 assert.equal(new Set(records.map(r=>r.id)).size,5570);
 assert.equal(new Set(records.map(r=>r.id+":"+r.year)).size,records.length);
 for(const r of records){
  assert.ok(Number.isFinite(r.value));
  if(r.year===2023)assert.ok(Math.abs(r.value-r.nominal)<.011);
  if(r.year>2021)assert.ok(r.sectors.every(v=>v===null));
  if(r.hasSectors)assert.ok(Math.abs(r.sectors.reduce((a,b)=>a+b,0)-1)<.001);
 }
 const negatives=records.filter(r=>r.value<0);
 assert.equal(negatives.length,1);
 assert.equal(negatives[0].id,"2404507");
 assert.equal(negatives[0].year,2012);
});
