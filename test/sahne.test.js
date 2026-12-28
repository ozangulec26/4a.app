'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
/* sahne.js tarayıcı dosyasıdır; burada yalnızca prompt kuran işlevi sahte bir sayfayla çalıştırılır */
function load(dil) {
  const html = fs.readFileSync(path.join(__dirname, '../renderer/index.html'), 'utf8'), m = html.slice(html.indexOf('id="skill">') + 11), SKILL = JSON.parse(m.slice(0, m.indexOf('</script>')));
  const node = () => { const n = { dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, append() {}, prepend() {}, after() {}, querySelectorAll: () => [], addEventListener() {}, placeholder: '' }; return n; };
  const doc = { getElementById: node, createElement: () => ({ ...node(), children: [] }), addEventListener() {} }, win = { AYAR: { dil }, RS: { SKILL, pid: null, res: '2K' } };
  new Function('window', 'document', 'addEventListener', 'dispatchEvent', 'innerWidth', fs.readFileSync(path.join(__dirname, '../renderer/sahne.js'), 'utf8'))(win, doc, () => {}, () => {}, 1200);
  return win.SAHNE;
}
const B = { f: '5', m: 'cream', c: 'white BMW X5' };
test('her zaman, hava, açı ve dil birleşimi eksiksiz prompt verir', () => {
  const S = load('en');
  for (const t of [undefined, 'dogum', 'sabah', 'gunduz', 'batim', 'aksam', 'gece']) for (const w of [undefined, 'acik', 'bulut', 'yagmur', 'islak', 'kar', 'sis']) for (const m of [undefined, 'kis', 'sonbahar']) for (const a of [undefined, 'karsi', 'kose', 'alcak', 'drone', 'kus']) for (const L of [0, 1]) {
    const night = t === 'aksam' || t === 'gece', p = S.build(night ? 'aksam' : 'gunduz', B, { t, w, a, m }, L, '2K'), k = [t, w, m, a, L].join();
    assert.doesNotMatch(p, /undefined|null|\[[A-Z]/, k); assert.strictEqual(/WEATHER:|HAVA:/.test(p), !!w, k); assert.ok(p.length > 1500, k); assert.strictEqual(/SEASON:\n|MEVSİM:\n/.test(p), !!m, k);
    if (w === 'yagmur' || w === 'islak') assert.doesNotMatch(p, /wet road,|ıslak yol,/, k);
    if (night && a) assert.doesNotMatch(p, /Keep the same camera position|Kamera konumunu, kadrajı/, k);
  }
});
test('seçim yoksa denenmiş gündüz metni değişmez', () => { const p = load('en').build('gunduz', B, {}, 0, '2K'); assert.match(p, /Around 4:30 pm/); assert.match(p, /straight-on frontal view/); assert.doesNotMatch(p, /WEATHER/); });
test('dikey kadraj ve çözünürlük doku promptuna girer', () => { const S = load('en'); assert.match(S.build('doku', null, { o: 'dikey' }, 0, '4K'), /9:16 vertical portrait image, 4K resolution/); assert.match(S.build('doku', null, { o: 'kare' }, 1, '2K'), /1:1 kare görsel/); });
