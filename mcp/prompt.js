'use strict';
/* Pencere açmadan prompt kurar: arayüzdeki sahne.js'in aynısı, sahte bir sayfayla çalışır */
const fs = require('node:fs'), path = require('node:path'), R = path.join(__dirname, '..', 'renderer'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
function load(dil = 'en') {
  const m = rd('index.html').split('id="skill">')[1], SKILL = JSON.parse(m.slice(0, m.indexOf('</script>')));
  const node = () => ({ dataset: {}, style: {}, children: [], classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, append() {}, prepend() {}, after() {}, querySelectorAll: () => [], addEventListener() {}, placeholder: '' });
  const win = { AYAR: { dil }, RS: { SKILL, pid: null, res: '2K' } }, doc = { getElementById: node, createElement: node, addEventListener() {} };
  new Function('window', rd('kutuphane-dizin.js'))(win); new Function('window', 'document', 'addEventListener', 'dispatchEvent', 'innerWidth', rd('sahne.js'))(win, doc, () => {}, () => {}, 1200); return { S: win.SAHNE, K: win.KUT, SKILL };
}
const low = x => String(x || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
function info(K, n) { const [t, y] = K.cift[Math.floor((n - 1) / K.uslup.length)], u = (n - 1) % K.uslup.length; return { no: n, kod: 'P' + String(n).padStart(4, '0'), ad: [K.tip[t][1], K.yer[y][1], K.uslup[u][1]].join(', '), tip: K.tip[t][0] }; }
function search(q, max = 20) { const { K } = load(), W = low(q).split(/\s+/).filter(Boolean), o = []; for (let n = 1; n <= K.cift.length * K.uslup.length; n++) { const i = info(K, n), t = K.tip.find(x => x[0] === i.tip); if (W.every(w => /^p?\d+$/.test(w) ? +w.replace('p', '') === n : low(i.ad + ' ' + t[2]).includes(w))) o.push(i); } return { toplam: o.length, sonuc: o.slice(0, max) }; }
function entry(no) { const { K } = load(), i = info(K, no); return JSON.parse(rd('kutuphane/' + i.tip + '.json')).promptlar.find(x => x.no === no); }
function make({ komut = '/gündüz', dil = 'en', kat = '', malzeme = '', arabalar = [], kose = false, konum = '', cevre_notu = '', cevre = '', kutuphane = 0, bitmis_gunduz = false, cozunurluk = '2K' }) {
  const { S, K } = load(dil), x = S.parse(komut), L = dil === 'tr' ? 1 : 0, night = x.s.t === 'aksam' || x.s.t === 'gece', job = x.doku ? 'doku' : night ? (bitmis_gunduz ? 'aksam' : 'dogrudan') : 'gunduz';
  const no = Number(kutuphane) || x.p || 0; if (no && (no < 1 || no > K.cift.length * K.uslup.length)) throw Error('Kütüphanede böyle bir numara yok.');
  if ((job === 'gunduz' || job === 'dogrudan') && !(kat && malzeme)) throw Error('kat ve malzeme gerekli: önce görsele bak, kat sayısını ve her malzemenin rengiyle yerini yaz.');
  const lib = no ? entry(no) : null; return { is: job, text: S.build(job, { f: kat, m: malzeme, c: [].concat(arabalar).join('\n'), k: kose }, x.s, L, cozunurluk, { lib, cevre, text: S.place(konum || x.loc).text, env: cevre_notu, old: ['tarihi', 'ahsap'].includes(lib?.tip) }), kutuphane: lib?.ad };
}
module.exports = { load, search, make };
