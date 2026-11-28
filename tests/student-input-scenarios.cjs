const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync(process.argv[2] || 'index.html','utf8');
for (const match of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(match[1]);
const parser = html.slice(html.indexOf('const normU ='), html.indexOf('/* 허용오차:', html.indexOf('function readNum(')));
const read = vm.runInNewContext(parser + '\nreadNum');
const rows = [
  ['V','mV',1000], ['ms','µs',1000], ['kHz','Hz',1000],
  ['kΩ','Ω',1000], ['µF','nF',1000]
];
const totals = [0,0,0,0,0];
for(let field=0;field<rows.length;field++){
  const [unit,alt,scale] = rows[field];
  for(let style=0;style<5;style++) for(let i=1;i<=12;i++){
    const value=i/4;
    const raw=[String(value),value+' '+unit,(value*scale)+' '+alt,value+' A', ''][style];
    const result=read(raw,unit);
    const pass=style<3 ? result.ok && Math.abs(result.v-value)<1e-9 : !result.ok;
    totals[style]+=Number(pass);
  }
}
console.log('300 cases (60 per style):',totals);
if(html.includes('function splitUnit(')){
  assert.deepEqual(totals,[60,60,60,60,60]);
  for(const [raw,unit,want] of [['200 µs/div','ms/div',0.2],['1 mVpp','Vpp',0.001],['0 μF','nF',0],['1 MHz','kHz',1000],['1 ms','s',0.001]]){
    assert.equal(read(raw,unit).v,want);
  }
  for(const [raw,unit] of [['1 V','Vpp'],['2 ms','ms/div'],['4 nF','pF/m'],['1e20 V','mV']]) assert.equal(read(raw,unit).ok,false);
  assert.equal(read('-10 µs','ms',{nonneg:true}).ok,false);
  const missions=Array.from(html.matchAll(/\{id:'([^']+)', lab:'([^']+)', title:'([^']+)', tag:'([^']+)'/g),m=>({id:m[1],lab:m[2],title:m[3],tag:m[4]}));
  const matches=vm.runInNewContext(html.slice(html.indexOf('function missionMatches('),html.indexOf('function missionSearch('))+'\nmissionMatches',{labShort:lab=>lab});
  assert.ok(missions.some(m=>m.id==='a2' && matches(m,['rc','시정수'])));
  assert.ok(missions.some(m=>m.id==='a6' && matches(m,['직렬공진'])));
  assert.ok(!missions.some(m=>matches(m,['없는실습명xyz'])));
  console.log('Unit boundaries and search matching passed.');
}
