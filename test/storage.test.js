'use strict';
const test = require('node:test'), assert = require('node:assert'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { report } = require('../src/storage');
test('alan dökümü her dosyayı bir kez sayar', async () => {
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'alan-')), w = (f, n) => { fs.mkdirSync(path.dirname(path.join(data, f)), { recursive: true }); fs.writeFileSync(path.join(data, f), Buffer.alloc(n)); };
  w('gorseller/a', 1000); w('projeler.json', 200); w('ayarlar.json', 30); w('Cache/x', 400); w('Partitions/d5/Cache/y', 50); w('Partitions/d5/Cookies', 7);
  const r = await report({ data, exe: '/yok/program/x', platform: 'linux', saveDir: '/i' });
  const b = Object.fromEntries(r.items.map(i => [i.id, i.bytes]));
  assert.deepEqual(b, { gorseller: 1000, projeler: 200, gecici: 450, guncelleme: 0, ayarlar: 37, program: 0 });
  assert.equal(r.saveDir, '/i');
});
