/* Sol alttaki kişi simgesi: Claude ve D5 Arco hesapları */
(() => {
  'use strict';
  const $ = i => document.getElementById(i), host = window.studyo, still = matchMedia('(prefers-reduced-motion:reduce)').matches, LIMIT = 10;
  const MSG = { empty: 'Önce API anahtarını yapıştır.', bad_key: 'Bu anahtar kabul edilmedi. Doğru kopyaladığını kontrol et.', offline: 'Claude\'a ulaşılamadı. İnternet bağlantını kontrol et.', rate_limited: 'Çok fazla deneme oldu. Biraz sonra yeniden dene.', busy: 'Claude şu an yoğun. Biraz sonra yeniden dene.', no_credit: 'Hesapta kredi yok. Console\'dan kredi ekle.' };
  const say = t => { $('amsg').textContent = t; };

  /* en fazla 10 harf görünür; ad daha uzunsa son harfler giderek bulanıklaşıp kaybolur */
  function name(el, text) {
    if (el.dataset.full === text) return;
    el.dataset.full = text; el.title = text;
    const all = [...new Intl.Segmenter('tr').segment(text)].map(x => x.segment), long = all.length > LIMIT;
    el.replaceChildren(...all.slice(0, LIMIT).map((ch, i) => {
      const e = document.createElement('i'), k = long ? Math.max(0, (i - 5) / 4) : 0;
      e.textContent = ch; e.style.setProperty('--i', i); e.setAttribute('aria-hidden', 'true');
      if (k) { e.style.filter = `blur(${(k * k * 4.2).toFixed(2)}px)`; e.style.opacity = (1 - k * 0.86).toFixed(2); }
      return e;
    }));
    const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = text; el.append(sr);
    if (!still) { el.classList.remove('new'); void el.offsetWidth; el.classList.add('new'); }
  }
  /* ada basınca yerinde düzenlenir */
  function editable(el, kind) {
    el.tabIndex = 0; el.setAttribute('role', 'button');
    const edit = () => {
      const inp = document.createElement('input'); inp.value = el.dataset.full; inp.maxLength = 60; inp.setAttribute('aria-label', 'Hesap adı');
      el.hidden = true; el.before(inp); inp.focus(); inp.select();
      let done = false;
      const end = async ok => { if (done) return; done = true; const v = inp.value.trim(); inp.remove(); el.hidden = false; if (ok && v) draw(await host.account.rename(kind, v)); };
      inp.onblur = () => end(true);
      inp.onkeydown = e => { if (e.key === 'Enter') end(true); else if (e.key === 'Escape') { e.stopPropagation(); end(false); } };
    };
    el.onclick = edit; el.onkeydown = e => { if (e.key === 'Enter') edit(); };
  }
  function row(k, on, text, sub) {
    $(k + 'nm').hidden = !on; $(k + 't').hidden = on; $(k + 'in').hidden = on; $(k + 'out').hidden = !on;
    $(k + 'st').textContent = sub; if (on) name($(k + 'nm'), text);
  }
  function draw(a) {
    const c = a.claude, d = a.d5;
    $('acc').classList.toggle('on', c.connected); $('acl').hidden = c.connected; $('acn').hidden = !c.connected; if (c.connected) name($('acn'), c.name || 'Claude');
    $('acc').setAttribute('aria-label', c.connected ? `Hesaplar, ${c.name || 'Claude'}` : 'Giriş yap');
    row('cl', c.connected, c.name || 'Claude', c.connected ? `Claude, anahtar …${c.hint}` : 'Anahtarsız');
    row('d5', d.connected, d.name || 'D5 Arco', d.connected ? 'D5 Arco' : 'Bağlı değil');
    if (c.connected) $('aform').hidden = true;
    $('amod').hidden = !c.connected || !c.models.length;
    $('amodel').replaceChildren(...c.models.map(m => { const o = document.createElement('option'); o.value = m.id; o.textContent = m.name; o.selected = m.id === c.model; return o; }));
    dispatchEvent(new Event('gsync')); dispatchEvent(new CustomEvent('hesap', { detail: a }));
    if (c.connected && !c.remembered) say('Bu bilgisayarda anahtar kasası yok. Anahtar program kapanınca silinir.');
  }
  function shut() {
    const D = $('da'); if (!D.open || D.classList.contains('out')) return;
    $('acc').setAttribute('aria-expanded', 'false');
    const end = () => { D.classList.remove('out'); D.close(); };
    if (still) end(); else { D.classList.add('out'); setTimeout(end, 170); }
  }
  $('acc').onclick = async () => {
    if ($('da').open) return shut();
    say(''); $('akey').value = ''; $('aform').hidden = true;
    for (const k of ['clnm', 'd5nm']) delete $(k).dataset.full;
    draw(await host.account.get()); dispatchEvent(new Event('sakin')); $('da').show(); $('acc').focus({ preventScroll: true }); $('acc').setAttribute('aria-expanded', 'true');
  };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#da,#acc,.gpop')) shut(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !document.querySelector('.gpop')) shut(); });
  $('clin').onclick = () => { $('aform').hidden = !$('aform').hidden; if (!$('aform').hidden) $('aname').focus(); };
  $('aform').onsubmit = async e => {
    e.preventDefault(); $('ago').disabled = true; say('Anahtar deneniyor…');
    try {
      const r = await host.account.connect($('akey').value, $('aname').value.trim());
      if (r.ok) { $('akey').value = ''; say('Claude bağlandı.'); draw(r.account); } else say(MSG[r.code] || 'Bağlanılamadı. Yeniden dene.');
    } catch { say('Bağlanılamadı. Yeniden dene.'); }
    $('ago').disabled = false;
  };
  $('amodel').onchange = async e => draw(await host.account.model(e.target.value));
  $('clout').onclick = async () => { draw(await host.account.disconnect()); say('Çıkış yapıldı, anahtar bu bilgisayardan silindi.'); };
  $('aget').onclick = () => host.account.keys();
  $('d5in').onclick = () => { host.d5.open(); say('D5\'in kendi sayfası açıldı. Şifreni yalnızca orada gir.'); };
  $('d5out').onclick = async () => { draw(await host.d5.logout()); say('D5 oturumu bu programdan silindi.'); };
  window.hesapCiz = draw;
  host.account.onChange(draw);
  /* güncelleme kendiliğinden iner; hazır olunca hemen ya da sonraki açılışta kurulur */
  host.update.onState((state, x) => { dispatchEvent(new CustomEvent('guncel', { detail: [state, x] })); const b = $('upd'); b.hidden = state === 'yok'; b.disabled = state !== 'hazir'; b.textContent = state === 'hazir' ? `${x} hazır, yenile` : `Güncelleniyor %${x}`; });
  $('upd').onclick = () => { $('upd').disabled = true; $('upd').textContent = 'Kuruluyor…'; host.update.apply(); };
  editable($('clnm'), 'claude'); editable($('d5nm'), 'd5');
  /* sağ alt: sürüm ve kısa notları */
  host.version().then(v => { const k = document.createElement('i'); k.textContent = 'Sürüm '; $('ver').replaceChildren(k, v); $('dn2h').textContent = 'Sürüm ' + v; });
  $('dn2l').replaceChildren(...(window.SURUM_NOTU || []).map(t => { const l = document.createElement('li'); l.textContent = t; return l; }));
  const notes = on => { if (on === $('dn2').open) return; if (on) { dispatchEvent(new Event('sakin')); $('dn2').show(); } else $('dn2').close(); $('ver').setAttribute('aria-expanded', on); };
  $('ver').onclick = () => notes(!$('dn2').open);
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#dn2,#ver')) notes(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') notes(false); });
  host.account.get().then(draw);
})();
