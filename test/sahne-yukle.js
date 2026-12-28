'use strict';
const fs = require('fs'), path = require('path');
/* sahne.js tarayıcı dosyasıdır; burada yalnızca prompt kuran işlevi sahte bir sayfayla çalıştırılır */
function load(dil) {
  const html = fs.readFileSync(path.join(__dirname, '../renderer/index.html'), 'utf8'), m = html.slice(html.indexOf('id="skill">') + 11), SKILL = JSON.parse(m.slice(0, m.indexOf('</script>')));
  const node = () => { const n = { dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, append() {}, prepend() {}, after() {}, querySelectorAll: () => [], addEventListener() {}, placeholder: '' }; return n; };
  const doc = { getElementById: node, createElement: () => ({ ...node(), children: [] }), addEventListener() {} }, win = { AYAR: { dil }, RS: { SKILL, pid: null, res: '2K' } };
  new Function('window', fs.readFileSync(path.join(__dirname, '../renderer/kutuphane-dizin.js'), 'utf8'))(win);
  new Function('window', 'document', 'addEventListener', 'dispatchEvent', 'innerWidth', fs.readFileSync(path.join(__dirname, '../renderer/sahne.js'), 'utf8'))(win, doc, () => {}, () => {}, 1200);
  return win.SAHNE;
}
module.exports = { load };
