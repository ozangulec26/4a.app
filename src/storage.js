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
/* boyut, dosya sayısı ve son değişiklik birlikte */
async function stat(p) {
  let st;
  try { st = await fs.promises.lstat(p); } catch { return { bytes: 0, files: 0, at: 0 }; }
  if (st.isSymbolicLink()) return { bytes: 0, files: 0, at: 0 };
  if (!st.isDirectory()) return { bytes: st.size, files: 1, at: st.mtimeMs };
  const sum = { bytes: 0, files: 0, at: 0 };
  let names = [];
  try { names = await fs.promises.readdir(p); } catch { return sum; }
  for (const n of names) { const x = await stat(path.join(p, n)); sum.bytes += x.bytes; sum.files += x.files; sum.at = Math.max(sum.at, x.at); }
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
  for (const i of items) { Object.assign(i, { bytes: 0, files: 0, at: 0 }); for (const p of i.parts || [i.path]) { const x = await stat(p); i.bytes += x.bytes; i.files += x.files; i.at = Math.max(i.at, x.at); } delete i.parts; }
  const known = items.filter(i => i.id !== 'program').reduce((n, i) => n + i.bytes, 0);
  const all = await stat(data), nk = items.filter(i => i.id !== 'program').reduce((n, i) => n + i.files, 0);
  items.splice(4, 0, { id: 'ayarlar', path: data, bytes: Math.max(0, all.bytes - known), files: Math.max(0, all.files - nk), at: all.at });
  /* ayarlar satırının içi: bilinen bölümler dışındaki her şey, büyükten küçüğe */
  const inside = [];
  let names = [];
  try { names = await fs.promises.readdir(data); } catch { /* klasör henüz yok */ }
  for (const n of names) if (!['gorseller', 'projeler.json', 'guncelleme', ...TEMP].includes(n)) { let b = await size(at(n)); if (n === 'Partitions') for (const t of TEMP) b -= await size(at(n, 'd5', t)); if (b > 0) inside.push({ name: n, bytes: b }); }
  items[4].inside = inside.sort((a, b) => b.bytes - a.bytes);
  let disk = null;
  try { const f = await fs.promises.statfs(data); disk = { free: f.bavail * f.bsize, total: f.blocks * f.bsize }; } catch { /* sistem bildirmiyor */ }
  return { items, saveDir, disk };
}
module.exports = { size, report };
