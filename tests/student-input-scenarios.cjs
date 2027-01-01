/* 답 칸의 단위 읽기와 실습 찾기 시험. node tests/student-input-scenarios.cjs [사이트 폴더] */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const dir = process.argv[2] || '.';
const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
/* 화면이 부르는 파일이 모두 있고, 문법이 맞는지 */
const files = Array.from(html.matchAll(/(?:src|href)="\.\/(a\/[^"]+)"/g), m => m[1]);
assert.ok(files.length >= 4);
const js = files.filter(f => f.endsWith('.js')).map(f => [f, fs.readFileSync(path.join(dir, f), 'utf8')]);
for (const [f, t] of js) new vm.Script(t, {filename: f});
for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(m[1]);
const sw = fs.readFileSync(path.join(dir, 'sw.js'), 'utf8');
for (const f of files) assert.ok(sw.includes(`'./${f}'`), 'sw.js에 없는 파일 ' + f);
const app = js.find(([f]) => /^a\/app\./.test(f))[1];
const cut = (a, b) => { const i = app.indexOf(a), j = app.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return app.slice(i, j); };

/* 단위: 같은 물리량이면 바꿔 읽고, 다른 물리량이면 받지 않아요 */
const read = vm.runInNewContext(cut('const UKO =', 'const within =') + '\nreadNum', {josa: (w, a) => w + a});
const rows = [['V', 'mV', 1000], ['ms', 'µs', 1000], ['kHz', 'Hz', 1000], ['kΩ', 'Ω', 1000], ['µF', 'nF', 1000]];
const totals = [0, 0, 0, 0, 0];
for (const [unit, alt, scale] of rows) for (let style = 0; style < 5; style++) for (let i = 1; i <= 12; i++) {
  const value = i / 4;
  const raw = [String(value), value + ' ' + unit, (value * scale) + ' ' + alt, value + ' A', ''][style];
  const r = read(raw, unit);
  totals[style] += Number(style < 3 ? r.ok && Math.abs(r.v - value) < 1e-9 : !r.ok);
}
assert.deepEqual(totals, [60, 60, 60, 60, 60]);
for (const [raw, unit, want] of [['200 µs/div', 'ms/div', .2], ['1 mVpp', 'Vpp', .001], ['0 μF', 'nF', 0], ['1 MHz', 'kHz', 1000], ['1 ms', 's', .001], ['4.7k', 'Ω', 4700], ['45도', '°', 45], ['500㎷', 'V', .5]])
  assert.ok(Math.abs(read(raw, unit).v - want) < 1e-9, raw);
for (const [raw, unit] of [['1 V', 'Vpp'], ['2 ms', 'ms/div'], ['4 nF', 'pF/m'], ['1e20 V', 'mV'], ['5k', '']]) assert.equal(read(raw, unit).ok, false, raw);
assert.equal(read('-10 µs', 'ms', {nonneg: true}).ok, false);

/* 찾기: 숫자는 통째로 맞아야 해요 */
const {fdk, fdr} = vm.runInNewContext(cut('const fdk =', 'let fdq =') + '\n({fdk, fdr})', {FDA: {}});
const hit = (q, text) => q.split(' ').map(fdk).every(w => fdr(w).test(fdk(text)));
assert.ok(hit('rc 시정수', '회로이론 RC 시정수를 파형에서 재기 시정수'));
assert.ok(hit('직렬공진', 'RLC 직렬공진 주파수 찾기 공진'));
assert.ok(hit('실험 35', '실험 035 · 교재 13장 실험 04-2 (699~700쪽)'));
assert.ok(!hit('실험 35', '실험 080 · 교재 13장 실험 09-4 (735쪽)'));
assert.ok(!hit('7번', '공개문제 17번'));
console.log('300 cases (60 per style):', totals, '· units and search passed');
