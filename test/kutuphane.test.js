'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const { rows, T, C, U } = require('../scripts/kutuphane/uret'), dir = path.join(__dirname, '../renderer/kutuphane');
const EN = /\b(sunny|sunlit|sunlight|sunrise|sunset|morning|noon|evening|dusk|dawn|night|spring|summer|autumn|winter|snow\w*|rain\w*|fog\w*|blossom\w*|overcast|cloud\w*|golden|blue sky)\b/i;
const TR = /(?<!\p{L})(güneşli|gün batımı|gün doğumu|sabah\p{L}*|akşam\p{L}*|gece\p{L}*|ilkbahar\p{L}*|yaz|yazın|sonbahar\p{L}*|kış|kışın|kar|karlı|yağmur\p{L}*|sis|sisli|bulut\p{L}*)(?!\p{L})/iu;
test('en az 1200 prompt var, hepsi farklı ve ayrıntılı', () => {
  assert.ok(rows.length >= 1200, String(rows.length)); assert.equal(new Set(rows.map(r => r.ad)).size, rows.length);
  for (const L of ['en', 'tr']) { assert.equal(new Set(rows.map(r => Object.values(r[L]).join('|'))).size, rows.length); for (const r of rows) assert.ok((r[L].cevre + ' ' + r[L].detay + ' ' + r[L].uslup).split(/\s+/).length >= 130, r.id + L); }
});
test('kütüphane metni saat, mevsim ve hava söylemez', () => { for (const r of rows) for (const k in r.en) { assert.doesNotMatch(r.en[k], EN, r.id); assert.doesNotMatch(r.tr[k], TR, r.id); } });
test('dosyalar ve dizin üretilenle aynı', () => {
  const all = T.flatMap(t => JSON.parse(fs.readFileSync(path.join(dir, t[0] + '.json'), 'utf8')).promptlar); assert.deepEqual(all, JSON.parse(JSON.stringify(rows)));
  const w = {}; new Function('window', fs.readFileSync(path.join(dir, '../kutuphane-dizin.js'), 'utf8'))(w); assert.equal(w.KUT.cift.length * w.KUT.uslup.length, rows.length);
  rows.forEach((r, i) => { const [t, y] = w.KUT.cift[Math.floor(i / 6)]; assert.deepEqual([w.KUT.tip[t][0], w.KUT.yer[y][0], w.KUT.uslup[i % 6][0], r.no], [r.tip, r.yer, r.uslup, i + 1]); });
  for (const t of T) assert.ok(fs.statSync(path.join(dir, t[0] + '.json')).size < 250000);
});
test('her prompt bütün saatlerle, dönüşümlü mevsim ve havayla kurulur', () => {
  const { load } = require('./sahne-yukle'), S = load(), time = ['dogum', 'sabah', 'gunduz', 'batim', 'aksam', 'gece'], sea = [undefined, 'ilkbahar', 'yaz', 'sonbahar', 'kis'], air = [undefined, 'acik', 'bulut', 'yagmur', 'islak', 'kar', 'sis'];
  rows.forEach((r, i) => time.forEach((t, j) => { const L = (i + j) % 2, s = { t, m: sea[(i + j) % 5], w: air[(i * 3 + j) % 7] }, x = S.build(t === 'aksam' || t === 'gece' ? 'dogrudan' : 'gunduz', { f: '5', m: 'cream', c: '' }, s, L, '2K', { lib: r }), k = r.id + JSON.stringify(s) + L, l = r[L ? 'tr' : 'en'];
    for (const y of [l.cevre, l.detay, l.uslup, l.kacin]) assert.ok(x.includes(y), k); assert.doesNotMatch(x, /undefined|\[[A-Z]|grey background and the generic/, k); assert.equal(/- Season:|- Mevsim:/.test(x), !!s.m, k); assert.equal(/- Weather:|- Hava:/.test(x), !!s.w, k); assert.equal((x.match(/^(AYNEN KALACAK|DEĞİŞECEK|NE KADAR DEĞİŞECEK|ÜSLUP|BİTİŞ KOŞULU|KAÇIN|KEEP EXACTLY THE SAME|CHANGE|HOW MUCH TO CHANGE|STYLE|DONE WHEN|AVOID):/gm) || []).length, 6, k); assert.ok(x.split(/\s+/).length < 1000, k); assert.doesNotMatch(x, /Cinematic but|Sinematik ama gerçekçi renkler, geniş/, k); }));
});
test('akşam ve gece güneş gölgesi kalmaz, çevre ve cam her promptta tarif edilir', () => {
  const S = require('./sahne-yukle').load(), b = { f: '5', m: 'cream', c: '' };
  for (const L of [0, 1]) for (const t of ['aksam', 'gece', 'gunduz']) for (const job of t === 'gunduz' ? ['gunduz'] : ['aksam', 'dogrudan']) for (const w of [undefined, 'islak', 'bulut']) {
    const x = S.build(job, b, { t, w }, L, '2K', {}), k = [L, t, job, w].join(), at = h => { const i = x.indexOf('\n' + h); assert.ok(i > 0 && x.indexOf('\n' + h, i + 1) < 0, k + h); return i; };
    /* prompt-master, Template J: sıra sabit, korunacaklar ilk üçte birde */
    const o = (L ? ['AYNEN KALACAK:', 'DEĞİŞECEK:', 'NE KADAR DEĞİŞECEK:', 'ÜSLUP:', 'BİTİŞ KOŞULU:', 'KAÇIN:'] : ['KEEP EXACTLY THE SAME:', 'CHANGE:', 'HOW MUCH TO CHANGE:', 'STYLE:', 'DONE WHEN:', 'AVOID:']).map(at); assert.deepEqual(o, [...o].sort((a, b) => a - b), k); assert.ok(o[1] < x.length / 3, k); assert.match(x, /^Reference image: attached|^Referans görsel: ekte/);
    for (const h of L ? ['- Gölgeler:', '- Cam:', '- Durum:'] : ['- Shadows:', '- Glass:', '- Condition:']) at(h);
    assert.equal(/- Placeholders:|- Yer tutucular:/.test(x), job !== 'aksam', k); assert.equal(/sun is below the horizon|güneş ufkun altında/.test(x), t !== 'gunduz', k); assert.equal(/moon lights nothing|Ay hiçbir/.test(x), t !== 'gunduz' && w !== 'bulut', k); assert.doesNotMatch(x, /\[N\]|undefined/, k);
  }
  const old = S.build('gunduz', b, {}, 0, '2K', { old: true }); assert.doesNotMatch(old, /newly completed|aged facade/);
});
