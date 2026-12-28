'use strict';
/* Melodrama fontunu Fontshare'den indirir. Lisansı programa gömmeye izin verir, dosyayı depoda paylaşmaya vermez.
   İndirilemezse kurulum yine çalışır; başlıklar Source Serif ile görünür. */
const fs = require('node:fs'), path = require('node:path');
const out = path.join(__dirname, '..', 'renderer', 'fonts', 'Melodrama-Variable.woff2');
(async () => {
  if (fs.existsSync(out)) return console.log('Melodrama zaten var.');
  const css = await (await fetch('https://api.fontshare.com/v2/css?f[]=melodrama@1&display=swap', { headers: { 'user-agent': 'Mozilla/5.0 Chrome/140' } })).text();
  const m = css.match(/url\(['"]?((?:https:)?\/\/cdn\.fontshare\.com\/[^'")]+\.woff2)/);
  if (!m) throw new Error('font adresi bulunamadı');
  const r = await fetch(m[1].startsWith('//') ? 'https:' + m[1] : m[1]);
  const b = Buffer.from(await r.arrayBuffer());
  if (!r.ok || b.toString('latin1', 0, 4) !== 'wOF2') throw new Error('gelen dosya font değil');
  fs.writeFileSync(out, b);
  console.log('Melodrama indirildi.');
})().catch(e => console.warn('Melodrama indirilemedi, Source Serif kullanılacak:', e.message));
