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
test('komutlar okunur, kalan istek ayrılır', () => {
  const p = load('en').parse;
  assert.deepEqual(p('/akşam /ilkbahar prompt oluştur'), { s: { t: 'aksam', m: 'ilkbahar' }, loc: '', doku: false, n: 2, rest: '' });
  assert.deepEqual(p('/AKŞAM /Kış, /yağmurlu /drone /50mm').s, { t: 'aksam', m: 'kis', w: 'yagmur', a: 'drone', l: '50' });
  assert.equal(p('/günbatımı cepheyi biraz aç').rest, 'cepheyi biraz aç'); assert.equal(p('7/24 açık /bilinmeyen').n, 0);
  assert.equal(p('/konum Kartal sahil, 12/3 /gece prompt oluştur').loc, 'Kartal sahil, 12/3'); assert.equal(p('/konum Kartal sahil, 12/3 /gece prompt oluştur').s.t, 'gece'); assert.equal(p('/konum 40.8772, 29.2351').loc, '40.8772, 29.2351');
});
test('konum: adres, koordinat, bağlantı', () => {
  const p = load('en').place;
  assert.equal(p('Pendik çarşı, İstanbul').text, 'Pendik çarşı, İstanbul'); assert.equal(p('40,8772 29,2351').text, '40.8772, 29.2351');
  assert.equal(p('https://www.google.com/maps/place/Pendik+%C3%87ar%C5%9F%C4%B1/@40.8772,29.2351,17z').text, 'Pendik Çarşı, 40.87720, 29.23510'); assert.equal(p('https://maps.app.goo.gl/abc').bad, true); assert.equal(p('').text, '');
});
test('akşam doğrudan SketchUp görselinden de kurulur, konum girer', () => {
  for (const L of [0, 1]) for (const t of ['aksam', 'gece']) { const x = load('en').build('dogrudan', B, { t, m: 'ilkbahar', w: 'yagmur' }, L, '2K', { text: '40.9, 29.2', env: 'Pendik' }); assert.match(x, L ? /GÖKYÜZÜ:[\s\S]*AYDINLATMA:[\s\S]*ATMOSFER:/ : /SKY:[\s\S]*LIGHTING:[\s\S]*ATMOSPHERE:/); assert.doesNotMatch(x, /\nLIGHT:|\nIŞIK:|4:30|16\.30|undefined|\[[A-Z]/); assert.match(x, /40\.9, 29\.2/); assert.match(x, L ? /İlkbahar\./ : /Spring\./); assert.equal((x.match(L ? /HAVA:/g : /WEATHER:/g) || []).length, 1); }
});
