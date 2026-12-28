'use strict';
const fs = require('node:fs');
const path = require('node:path');

/* Dosya ya da klasörün diskte kapladığı alan; bağlantılar izlenmez, okunamayan atlanır */
async function size(p) {
  let st;
  try { st = await fs.promises.lstat(p); } catch { return 0; }
  if (!st.isDirectory()) return st.isSymbolicLink() ? 0 : st.size;
  let names = [];
  try { names = await fs.promises.readdir(p); } catch { return 0; }
  let sum = 0;
  for (const n of names) sum += await size(path.join(p, n));
  return sum;
}
const TEMP = ['Cache', 'Code Cache'];
const appRoot = (exe, platform) => (platform === 'darwin' ? path.resolve(exe, '../../..') : path.dirname(exe));

/* Programın bilgisayarda tuttuğu her şey: ne, nerede, ne kadar */
async function report({ data, exe, platform, saveDir }) {
  const at = (...n) => path.join(data, ...n);
  const items = [
    { id: 'gorseller', path: at('gorseller') },
    { id: 'projeler', path: at('projeler.json') },
    { id: 'gecici', path: at('Cache'), parts: [...TEMP.map(n => at(n)), ...TEMP.map(n => at('Partitions', 'd5', n))] },
    { id: 'guncelleme', path: at('guncelleme') },
    { id: 'program', path: appRoot(exe, platform) },
  ];
  for (const i of items) { i.bytes = 0; for (const p of i.parts || [i.path]) i.bytes += await size(p); delete i.parts; }
  const known = items.filter(i => i.id !== 'program').reduce((n, i) => n + i.bytes, 0);
  items.splice(4, 0, { id: 'ayarlar', path: data, bytes: Math.max(0, await size(data) - known) });
  return { items, saveDir };
}
module.exports = { size, report };
