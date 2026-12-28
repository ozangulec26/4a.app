'use strict';
/* node scripts/kutuphane/uret.js : prompt veritabanını ve arama dizinini üretir. Sıra değişirse numaralar değişir; yeni kayıtları sona ekle. */
const fs = require('fs'), path = require('path'), T = require('./turler'), C = require('./cevreler'), U = require('./usluplar'), out = path.join(__dirname, '../../renderer');
const rows = [], pairs = [];
const YER = { mahalle: 'mahalle sokak', cadde: 'cadde çarşı bulvar', meydan: 'meydan', sahil: 'sahil deniz kıyı liman', yamac: 'yamaç manzara tepe', orman: 'orman ağaçlık yayla', kirsal: 'köy kırsal arazi tarla', merkez: 'iş merkezi levent maslak plaza', kampus: 'kampüs üniversite', tarihi: 'tarihi eski şehir sultanahmet balat', siteici: 'site içi site', akdeniz: 'bodrum antalya ege akdeniz çeşme datça', sanayi: 'sanayi osb', park: 'park', nehir: 'nehir göl dere' };
T.forEach((t, ti) => t[8].split(' ').forEach(y => {
  const yi = C.findIndex(c => c[0] === y); if (yi < 0) throw Error(t[0] + ': ' + y); pairs.push([ti, yi]); const c = C[yi];
  U.forEach(u => { const no = rows.length + 1; rows.push({ id: 'p' + String(no).padStart(4, '0'), no, ad: `${t[1]}, ${c[1].toLocaleLowerCase('tr')}, ${u[1].toLocaleLowerCase('tr')}`, tip: t[0], yer: c[0], uslup: u[0], komsu: !!c[4],
    en: { cevre: c[2] + ' ' + t[4], detay: t[2], uslup: u[2], kacin: t[6] }, tr: { cevre: c[3] + ' ' + t[5], detay: t[3], uslup: u[3], kacin: t[7] } }); });
}));
module.exports = { rows, T, C, U };
if (require.main === module) {
  const dir = path.join(out, 'kutuphane'); fs.mkdirSync(dir, { recursive: true });
  T.forEach((t, i) => fs.writeFileSync(path.join(dir, t[0] + '.json'), JSON.stringify({ tip: t[0], ad: t[1], sira: i, promptlar: rows.filter(r => r.tip === t[0]) }) + '\n'));
  fs.writeFileSync(path.join(out, 'kutuphane-dizin.js'), '/* üretilen dosya: scripts/kutuphane/uret.js */\nwindow.KUT = ' + JSON.stringify({ tip: T.map(t => [t[0], t[1], t[9]]), yer: C.map(c => [c[0], c[1], YER[c[0]] || '']), uslup: U.map(u => [u[0], u[1]]), cift: pairs }) + ';\n');
  console.log(rows.length, 'prompt,', pairs.length, 'eşleşme');
}
