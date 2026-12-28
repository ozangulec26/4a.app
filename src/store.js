'use strict';
const fs = require('node:fs');

/* Anahtar -> JSON belge. Her yazım önce geçici dosyaya yapılır, sonra yerine taşınır: yarım dosya kalmaz. */
class Store {
  constructor(file) {
    this.file = file;
    this.data = {};
    try { this.data = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {
      if (e.code !== 'ENOENT') fs.renameSync(file, `${file}.bozuk-${Date.now()}`);
    }
  }
  all() { return this.data; }
  get(key) { return this.data[key]; }
  set(key, value) { this.data[key] = value; this.flush(); }
  delete(key) { delete this.data[key]; this.flush(); }
  flush() {
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data));
    fs.renameSync(tmp, this.file);
  }
}
module.exports = { Store };
