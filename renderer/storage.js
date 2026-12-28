/* Ayarlar penceresi: Önbellek ve Tema sekmeleri */
(() => {
  'use strict';
  const $ = i => document.getElementById(i), host = window.studyo;
  const NAME = {
    gorseller: ['Görseller', '#6fb7ff'], projeler: ['Projeler ve sohbetler', '#8f7bff'], gecici: ['Geçici önbellek', '#ffb257'],
    guncelleme: ['İndirilen güncelleme', '#4ed6a4'], ayarlar: ['Ayarlar ve oturumlar', '#ff7fa8'], program: ['Programın kendisi', '#c9d2e0'],
  };
  const nf = d => new Intl.NumberFormat('tr', { maximumFractionDigits: d });
  const fmt = b => (b >= 1e9 ? nf(2).format(b / 1e9) + ' GB' : b >= 1e6 ? nf(1).format(b / 1e6) + ' MB' : b >= 1e3 ? nf(0).format(b / 1e3) + ' KB' : b + ' B');
  const el = (t, text) => { const e = document.createElement(t); if (text != null) e.textContent = text; return e; };
  const btn = (text, label, f) => { const b = el('button', text); b.type = 'button'; b.setAttribute('aria-label', label); b.onclick = f; return b; };
  let home = '';
  const short = p => (home && p.startsWith(home) ? '~' + p.slice(home.length) : p);
  function row(color, name, where, size, buttons) {
    const r = el('div'), t = el('div'), s = el('small', short(where)), dot = el('i'), bt = el('div');
    r.className = 'srow'; r.style.setProperty('--c', color); s.title = where; bt.className = 'bt';
    t.append(el('b', name), s); bt.append(...buttons); r.append(dot, t, el('span', size), bt); return r;
  }
  function draw(r) {
    home = r.home;
    $('dstt').textContent = fmt(r.items.reduce((n, i) => n + i.bytes, 0));
    $('dstb').replaceChildren(...r.items.filter(i => i.bytes).map(i => { const e = el('i'); e.style.setProperty('--c', NAME[i.id][1]); e.style.flexGrow = i.bytes; return e; }));
    $('dstl').replaceChildren(...r.items.map(i => {
      const [name, color] = NAME[i.id], b = [btn('Göster', name + ' klasörünü göster', () => host.storage.open(i.id))];
      if (i.id === 'gecici') b.unshift(btn('Temizle', 'Geçici önbelleği temizle', async e => { e.target.disabled = true; e.target.textContent = 'Temizleniyor…'; try { draw(await host.storage.clear()); } catch { e.target.textContent = 'Olmadı'; } }));
      return row(color, name, i.path, fmt(i.bytes), b);
    }), row('transparent', 'Kaydettiğin görseller', r.saveDir, '', [btn('Değiştir', 'Kayıt klasörünü değiştir', async () => draw(await host.storage.folder())), btn('Göster', 'Kayıt klasörünü göster', () => host.storage.open('kayit'))]));
  }
  const load = () => host.storage.info().then(draw, () => { $('dstt').textContent = 'Okunamadı'; });
  function tab(cache) {
    if ($('dst').hidden === !cache) return;
    $('dz').classList.toggle('st', cache); $('dst').hidden = !cache; $('dzt').classList.toggle('t', !cache);
    $('tc').setAttribute('aria-selected', cache); $('tt').setAttribute('aria-selected', !cache);
    const pill = $('dzt').firstChild; pill.classList.remove('mv'); void pill.offsetWidth; pill.classList.add('mv');
    if (cache) load(); else dispatchEvent(new Event('resize'));
  }
  $('dzt').classList.add('t');
  $('tc').onclick = () => tab(true); $('tt').onclick = () => tab(false);
  $('dzt').onkeydown = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const c = e.key === 'ArrowLeft'; tab(c); $(c ? 'tc' : 'tt').focus(); } };
  $('bgo').addEventListener('click', () => { if ($('dz').open && !$('dst').hidden) load(); });
})();
