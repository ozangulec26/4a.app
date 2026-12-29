/* Ayarlar penceresi: hesaplar, görünüm, yazı, cam, render, önbellek, genel, kısayollar, güncelleme */
(() => {
  'use strict';
  const $ = i => document.getElementById(i), host = window.studyo, WEB = host.web || host.yerel, root = document.documentElement, mac = host.platform === 'darwin';
  const el = (t, text, cls) => { const e = document.createElement(t); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
  const btn = (text, f, cls = 'pill', label) => { const b = el('button', text, cls); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.onclick = f; return b; };
  const link = (t, href, cls = 'pill') => { const a = el('a', t, cls); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };
  const nf = d => new Intl.NumberFormat('tr', { maximumFractionDigits: d });
  const fmt = b => (b >= 1e9 ? nf(2).format(b / 1e9) + ' GB' : b >= 1e6 ? nf(1).format(b / 1e6) + ' MB' : b >= 1e3 ? nf(0).format(b / 1e3) + ' KB' : b + ' B');

  /* ---- kayıt ---- */
  const FIRST = { head: '', body: '', hw: 600, fw: 700, fz: 100, cb: 100, ct: 1, fps: 30, freeze: false, model: '', res: '2K', note: '', slash: '', dil: 'en', enter: true };
  const A = window.AYAR = { ...FIRST };
  let timer = 0;
  const save = () => { clearTimeout(timer); timer = setTimeout(() => host.db.set('settings/arayuz', { ...A }).catch(console.error), 250); };
  const stack = (f, serif) => `"${f.replace(/["\\]/g, '')}",${serif ? 'Melodrama,' : ''}"Source Serif 4",Georgia,serif`;
  function apply(cam) {
    const s = root.style, put = (k, v) => (v ? s.setProperty(k, v) : s.removeProperty(k));
    put('--head', A.head && stack(A.head, true)); put('--serif', A.body && stack(A.body));
    s.setProperty('--hw', A.hw); s.setProperty('--fw', A.fw); s.setProperty('--fz', A.fz / 100); s.setProperty('--cb', A.cb / 100); s.setProperty('--ct', A.ct);
    if (cam) dispatchEvent(new Event('ayarcam'));
  }
  const set = (k, v, cam) => { A[k] = v; apply(cam); marks(); save(); };

  /* ---- menü ---- */
  const tabs = [...$('nav').querySelectorAll('button')];
  let now = 'gorunum';
  function open(p, focus) {
    now = p;
    for (const t of tabs) { const on = t.dataset.p === p; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; $('pane-' + t.dataset.p).hidden = !on; if (on && focus) t.focus({ preventScroll: true }); if (on && innerWidth <= 700) requestAnimationFrame(() => { const n = $('nav'); n.scrollTo({ left: t.offsetLeft - n.offsetLeft - (n.clientWidth - t.offsetWidth) / 2, behavior: 'smooth' }); }); }
    $('dzb').scrollTop = 0; $('pmenu').hidden = true; $('pcard').setAttribute('aria-expanded', 'false');
    if (p === 'onbellek') usage(); if (p === 'genel') general(); if (p === 'surum') version(); if (p === 'hesap') host.account.get().then(accounts);
    dispatchEvent(new Event('ayarui'));
  }
  tabs.forEach(t => { t.onclick = () => open(t.dataset.p); });
  $('nav').onkeydown = e => { const i = tabs.findIndex(t => t.dataset.p === now), d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); open(tabs[(i + d + tabs.length) % tabs.length].dataset.p, true); } };
  addEventListener('ayarac', () => { open(now); host.account.get().then(accounts); });
  /* arama: bölüm adına ve içindeki yazılara bakar */
  const MORE = { hesap: 'claude d5 arco api anahtarı giriş çıkış ad model oturum şifre', onbellek: 'görseller projeler geçici temizle yedek klasör disk alan', surum: 'güncelleme sürüm github lisans depo yenilikler', kisayol: 'klavye kısayol tuş' };
  const low = t => t.toLocaleLowerCase('tr');
  function find() {
    const q = low($('dzf').value.trim()); let hit = null;
    for (const t of tabs) { const ok = !q || low(t.textContent + ' ' + $('pane-' + t.dataset.p).textContent + ' ' + (MORE[t.dataset.p] || '')).includes(q); t.hidden = !ok; if (ok && q) hit ||= t.dataset.p; }
    for (const h of $('nav').querySelectorAll('hr')) h.hidden = !!q;
    $('dzn').hidden = !q || !!hit;
    for (const x of document.querySelectorAll('#dzb :is(.ar,.kr)')) x.classList.toggle('hit', !!q && low(x.textContent).includes(q));
    return hit;
  }
  $('dzf').oninput = () => { const h = find(); if (h && !tabs.some(t => !t.hidden && t.dataset.p === now)) { open(h); find(); } };
  $('dzf').onkeydown = e => { if (e.key === 'Enter' || e.key === 'ArrowDown') { e.preventDefault(); const t = tabs.find(x => !x.hidden); if (t) open(t.dataset.p, true); } if (e.key === 'Escape' && $('dzf').value) { e.stopPropagation(); e.preventDefault(); $('dzf').value = ''; find(); } };
  addEventListener('ayarac', () => { $('dzf').value = ''; find(); });
  const go = p => { now = p; if ($('dz').open) open(p); else $('bgo').click(); };

  /* ---- hesaplar ---- */
  const ICON = { openai: 'M12 3.500a8.500 8.500 0 1 0 0 17a8.500 8.500 0 1 0 0-17M8.500 10.200h7M8.500 13.800h4.500', gemini: 'M12 3c.8 5.200 3.800 8.200 9 9-5.200.8-8.200 3.800-9 9-.8-5.200-3.800-8.200-9-9 5.200-.8 8.200-3.800 9-9z', claude: 'M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', d5: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 12l8-4.500M12 12v9M12 12L4 7.500', out: 'M10 4H6.500A2.500 2.500 0 0 0 4 6.500v11A2.500 2.500 0 0 0 6.500 20H10M15 8l4 4-4 4M19 12H9' };
  const svg = d => { const n = 'http://www.w3.org/2000/svg', s = document.createElementNS(n, 'svg'), p = document.createElementNS(n, 'path'); for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v); p.setAttribute('d', d); s.append(p); return s; };
  const ERR = { empty: 'Önce API anahtarını yapıştır.', bad_key: 'Bu anahtar kabul edilmedi. Doğru kopyaladığını kontrol et.', offline: '{} sunucusuna ulaşılamadı. İnternet bağlantını kontrol et.', rate_limited: 'Çok fazla deneme oldu. Biraz sonra yeniden dene.', busy: '{} şu an yoğun. Biraz sonra yeniden dene.', no_credit: '{} API hesabında kredi yok.', no_model: 'Bu anahtarla kullanılabilen bir model yok.' };
  const INFO = { claude: 'Ücretli API. Claude planından ayrı faturalanır.', openai: 'Ücretli API. ChatGPT aboneliğinden ayrı faturalanır.', gemini: 'Ücretsiz katmanı var, kart istemez. Ücretsiz katmanda gönderdiklerini Google ürünlerini geliştirmek için kullanabilir.' };
  let last = '';
  const line = (t, v) => { const d = el('div'); d.append(el('span', t), v instanceof Node ? v : el('b', v)); return d; };
  function card(kind, title, a, status, button) {
    const c = el('div', null, 'hc'), h = el('div', null, 'hh'), av = el('i', null, 'av'), t = el('div'), s = el('small', status, a.connected ? 'on' : '');
    av.append(svg(ICON[kind])); t.append(el('b', a.connected && a.name ? a.name : title), s); h.append(av, t, button); c.append(h); return c;
  }
  function nameLine(kind, a) {
    const i = el('input'); i.value = a.name; i.maxLength = 60; i.placeholder = 'Görünecek ad'; i.setAttribute('aria-label', 'Hesap adı');
    i.onchange = async () => window.hesapCiz(await host.account.rename(kind, i.value.trim())); return line('Görünen ad', i);
  }
  function accounts(a) {
    const c = a.ai, d = a.d5, name = c.connected ? c.name || c.title : 'Giriş yap';
    $('pname').textContent = name; $('psub').textContent = c.connected ? c.title + (d.connected ? ' ve D5 Arco bağlı' : ' bağlı') : d.connected ? 'D5 Arco bağlı' : 'Anahtarsız kullanım'; $('pav').textContent = c.connected ? [...name][0].toLocaleUpperCase('tr') : '4';
    menu(c);
    const key = JSON.stringify([a, now === 'hesap']);
    if (key === last || $('hs').contains(document.activeElement) && document.activeElement.type === 'password' && document.activeElement.value) return;
    last = key;
    const out = (t, f) => btn(t, f, 'hbtn'), many = ['claude', 'openai', 'gemini'].filter(k => a[k].connected).length > 1;
    if (host.yerel) {
      const c = a.ai; $('hs').replaceChildren(card(c.kind, c.title, c, 'Yanıtları bu veriyor. Kendi ' + c.title + ' hesabınla çalışır, API anahtarı istemez.', el('span')), card('d5', 'D5 Arco', { connected: false }, 'Kendi sayfasında açılır. Hazırladığın promptu oraya yapıştır.', link('Aç', 'https://myspace.d5render.com/login', 'hbtn')));
      const g = el('div', null, 'hd2'); g.append(nameLine(c.kind, c)); $('hs').firstChild.append(g); return;
    }
    if (WEB) {
      const say = (k, t, text, b) => card(k, t, k === 'claude' ? a.claude : { connected: false }, text, b || el('span'));
      $('hs').replaceChildren(say('claude', 'Claude', 'Yanıtları bu veriyor. Kendi Claude planınla çalışır, API anahtarı istemez.'), say('openai', 'ChatGPT', 'Yalnızca masaüstü programında, API anahtarıyla.'), say('gemini', 'Gemini', 'Yalnızca masaüstü programında, API anahtarıyla.'), say('d5', 'D5 Arco', 'Kendi sayfasında açılır. Hazırladığın promptu oraya yapıştır.', link('Aç', 'https://myspace.d5render.com/login', 'hbtn'))); return;
    }
    const cards = ['claude', 'openai', 'gemini'].map(kind => {
      const c = a[kind], on = a.ai.kind === kind, msg = el('p', '', 'hmsg'); msg.setAttribute('role', 'status');
      if (c.connected) {
        const h = el('span', null, 'hb'); if (many && !on) h.append(out('Bunu kullan', async () => window.hesapCiz(await host.account.use(kind)))); h.append(out('Çıkış yap', async () => window.hesapCiz(await host.account.disconnect(kind))));
        const C = card(kind, c.title, c, c.name ? c.title + (on ? ', yanıtları bu veriyor' : ', bağlı') : on ? 'Yanıtları bu veriyor' : 'Bağlı', h), g = el('div', null, 'hd2'), m = el('select'); m.setAttribute('aria-label', c.title + ' modeli');
        for (const x of c.models) { const o = el('option', x.name); o.value = x.id; o.selected = x.id === c.model; m.append(o); }
        m.onchange = async () => window.hesapCiz(await host.account.model(kind, m.value));
        g.append(nameLine(kind, c), line('Yanıt modeli', m), line('API anahtarı', '•••• ' + c.hint), line('Anahtarın yeri', c.remembered ? (mac ? 'Anahtar Zinciri ile şifreli' : 'Windows ile şifreli') : 'Yalnızca bellekte, kapanınca silinir'), line('Anahtar ve kullanım', btn('Sayfasını aç', () => host.account.keys(kind)))); if (on) C.append(g); C.append(msg); return C;
      }
      const f = el('form', null, 'hform'), n = el('input'), k = el('input'), r = el('div', null, 'r2'), ok = el('button', 'Bağlan', 'hbtn main2'), go = out('Giriş yap', () => { f.hidden = !f.hidden; if (!f.hidden) k.focus(); }), C = card(kind, c.title, c, INFO[kind], go);
      f.hidden = true; n.placeholder = 'Görünecek ad, istersen'; n.maxLength = 60; n.setAttribute('aria-label', c.title + ' için görünecek ad'); k.type = 'password'; k.placeholder = c.title + ' API anahtarı'; k.autocomplete = 'off'; k.setAttribute('aria-label', c.title + ' API anahtarı');
      r.append(ok, btn('Anahtar al', () => host.account.keys(kind), 'hbtn')); f.append(k, n, r);
      f.onsubmit = async e => {
        e.preventDefault(); ok.disabled = true; msg.textContent = 'Anahtar deneniyor…';
        try { const x = await host.account.connect(kind, k.value, n.value.trim()); if (x.ok) { k.value = ''; k.blur(); ok.blur(); window.hesapCiz(x.account); } else msg.textContent = x.code === 'other_key' ? 'Bu bir ' + x.title + ' anahtarı. Onu ' + x.title + ' satırına yapıştır.' : (ERR[x.code] || 'Bağlanılamadı. Yeniden dene.').replace('{}', c.title); } catch { msg.textContent = 'Bağlanılamadı. Yeniden dene.'; }
        ok.disabled = false;
      };
      C.append(f, msg); return C;
    });
    /* D5 */
    const D = card('d5', 'D5 Arco', d, d.connected ? 'Oturum açık' : 'Oturum açık değil', d.connected ? out('Çıkış yap', async () => window.hesapCiz(await host.d5.logout())) : out('Giriş yap', () => host.d5.open())), g = el('div', null, 'hd2');
    if (d.connected) g.append(nameLine('d5', d), line('Çalışma alanı', btn('D5\'i aç', () => host.d5.open())));
    g.append(line('Oturumun yeri', 'Ayrı tarayıcı bölümü, programdan yalıtılmış'), line('Şifre', 'Yalnızca D5\'in kendi sayfasında yazılır'));
    D.append(g); $('hs').replaceChildren(...cards, D); for (const m of $('hs').querySelectorAll('select')) window.glassSelect?.(m);
  }
  addEventListener('hesap', e => accounts(e.detail));
  let ver = '';
  function menu(c) {
    const on = c.connected;
    const item = (d, t, f, x) => { const b = btn('', f, ''); b.append(svg(d), el('span', t)); if (x) b.append(el('em', x)); return b; };
    const icon = p => $('tab-' + p).querySelector('path').getAttribute('d');
    $('pmenu').replaceChildren(item(icon('hesap'), 'Hesaplar', () => open('hesap')), item(icon('genel'), 'Genel', () => open('genel')), item(icon('kisayol'), 'Kısayollar', () => open('kisayol')),
      on ? item(ICON.out, 'Çıkış yap', async () => { $('pmenu').hidden = true; window.hesapCiz(await host.account.disconnect(c.kind)); }, 'v' + ver) : item(icon('hesap'), 'Giriş yap', () => open('hesap'), 'v' + ver));
  }
  $('pcard').onclick = () => { const o = $('pmenu').hidden; $('pmenu').hidden = !o; $('pcard').setAttribute('aria-expanded', o); };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#pmenu,#pcard')) { $('pmenu').hidden = true; $('pcard').setAttribute('aria-expanded', 'false'); } });

  /* ---- yazı tipleri ---- */
  const FONTS = ['Melodrama', 'Source Serif 4', 'Inter', 'Manrope', 'Bricolage Grotesque', 'Fraunces', 'Playfair Display', 'EB Garamond', 'Instrument Serif'];
  let mine = [];
  function fonts() {
    for (const [id, key, def] of [['f_head', 'head', 'Melodrama'], ['f_body', 'body', 'Source Serif 4']]) {
      const list = [...FONTS, ...mine]; if (A[key] && !list.includes(A[key])) list.push(A[key]);
      $(id).classList.toggle('many', list.length > 12); $(id).replaceChildren(...list.map(f => { const b = btn('', () => set(key, f === def ? '' : f), ''), i = el('i', 'Ağış'); i.style.fontFamily = stack(f); b.append(i, el('span', f)); b.title = f; b.dataset.f = f; b.dataset.on = f === def ? '' : f; return b; }));
    }
    marks();
  }
  $('flocal').onclick = async e => {
    const b = e.target; b.disabled = true;
    try { const all = await window.queryLocalFonts(); mine = [...new Set(all.map(f => f.family))].filter(f => !f.startsWith('.') && !FONTS.includes(f)).sort((x, y) => x.localeCompare(y, 'tr')); fonts(); b.textContent = mine.length ? mine.length + ' font eklendi' : 'Font bulunamadı'; } catch { b.textContent = 'Fontlar okunamadı'; b.disabled = false; }
  };

  /* ---- basit ayarlar ---- */
  const RANGE = { a_hw: ['hw', 1], a_fw: ['fw', 1], a_fz: ['fz', 1], a_cb: ['cb', 1, true], a_ct: ['ct', .01, true] };
  for (const [id, [k, m, cam]] of Object.entries(RANGE)) $(id).addEventListener('input', e => set(k, +(e.target.value * m).toFixed(2), cam));
  function marks() {
    for (const [id, [k, m]] of Object.entries(RANGE)) $(id).value = Math.round(A[k] / m);
    $('fzt').textContent = '%' + A.fz;
    for (const s of document.querySelectorAll('#dz .seg[data-k]')) for (const b of s.children) b.setAttribute('aria-pressed', String(A[s.dataset.k]) === b.dataset.v);
    for (const s of document.querySelectorAll('#dz .sw[data-k]')) s.setAttribute('aria-checked', !!A[s.dataset.k]);
    for (const [id, k] of [['f_head', 'head'], ['f_body', 'body']]) for (const b of $(id).children) b.setAttribute('aria-pressed', b.dataset.on === A[k]);
    if (window.pickText) window.pickText($('a_pick'), A.model || window.RMODELS[0], A.res);
    if (document.activeElement !== $('a_note')) $('a_note').value = A.note;
    if (document.activeElement !== $('a_slash')) $('a_slash').value = A.slash;
  }
  for (const s of document.querySelectorAll('#dz .seg[data-k]')) s.onclick = e => { const v = e.target.dataset.v; if (v) set(s.dataset.k, s.dataset.k === 'fps' ? +v : v); };
  for (const s of document.querySelectorAll('#dz .sw[data-k]')) s.onclick = () => set(s.dataset.k, !A[s.dataset.k]);
  $('a_note').oninput = e => set('note', e.target.value);
  $('a_slash').oninput = e => set('slash', e.target.value);

  /* ---- genel ---- */
  const prefs = p => { for (const s of document.querySelectorAll('#dz .sw[data-m]')) s.setAttribute('aria-checked', !!p[s.dataset.m]); return p; };
  for (const s of document.querySelectorAll('#dz .sw[data-m]')) s.onclick = async () => prefs(await host.prefs.set(s.dataset.m, s.getAttribute('aria-checked') !== 'true'));
  async function general() { prefs(await host.prefs.get()); const r = await host.storage.info(); home = r.home; $('kayit').textContent = short(r.saveDir); }
  $('kdeg').onclick = async () => { const r = await host.storage.folder(); $('kayit').textContent = short(r.saveDir); };
  $('kgos').onclick = () => host.storage.open('kayit');
  let sure = 0;
  $('sifir').onclick = e => {
    if (Date.now() - sure > 4000) { sure = Date.now(); e.target.textContent = 'Emin misin?'; setTimeout(() => { e.target.textContent = 'Sıfırla'; }, 4000); return; }
    sure = 0; Object.assign(A, { ...FIRST, model: A.model, res: A.res, note: A.note, slash: A.slash, dil: A.dil, enter: A.enter }); apply(true); marks(); save(); dispatchEvent(new Event('ayarsifir')); dispatchEvent(new Event('ayarui')); e.target.textContent = 'Sıfırlandı';
  };

  /* ---- önbellek ---- */
  const NAME = {
    gorseller: ['Görseller', '#6fb7ff', 'Projelere eklediğin görsellerin kendisi'], projeler: ['Projeler ve sohbetler', '#8f7bff', 'Proje adları, mesajlar, görünüm ayarları'], gecici: ['Geçici önbellek', '#ffb257', 'Silinince kendiliğinden yeniden oluşur'],
    guncelleme: ['İndirilen güncelleme', '#4ed6a4', 'Kurulmayı bekleyen yeni sürüm'], ayarlar: ['Ayarlar ve oturumlar', '#ff7fa8', 'Hesap bilgileri, D5 oturumu, çalışma dosyaları'], program: ['Programın kendisi', '#c9d2e0', '4a.render ve içindeki Chromium'],
  };
  const INSIDE = { 'ayarlar.json': 'Hesap adları, model, şifreli anahtar', Partitions: 'D5 oturumu', GPUCache: 'Ekran kartı önbelleği', DawnCache: 'Ekran kartı önbelleği', DawnGraphiteCache: 'Ekran kartı önbelleği', DawnWebGPUCache: 'Ekran kartı önbelleği', ShaderCache: 'Ekran kartı önbelleği', GrShaderCache: 'Ekran kartı önbelleği', 'Local Storage': 'Arayüz tercihleri', 'Session Storage': 'Açık oturum bilgisi', Cookies: 'Çerezler', 'Shared Dictionary': 'Sıkıştırma sözlüğü', 'Network Persistent State': 'Ağ durumu', blob_storage: 'Geçici dosyalar' };
  let home = '', shown = false;
  const short = p => (home && p.startsWith(home) ? '~' + p.slice(home.length) : p);
  const when = t => (t ? new Date(t).toLocaleString('tr', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
  function srow(color, name, sub, size, bs) { const r = el('div', null, 'srow'), t = el('div'), s = el('small', sub), b = el('div', null, 'bt'); r.style.setProperty('--c', color); s.title = sub; t.append(el('b', name), s); b.append(...bs); r.append(el('i'), t, el('span', size), b); return r; }
  async function usage(r) {
    if (WEB) { $('dstb').hidden = true; $('dstd').textContent = ''; $('dstt').textContent = '…'; }
    r ||= await host.storage.info(); home = r.home;
    if (!WEB) $('dstt').textContent = fmt(r.items.reduce((n, i) => n + i.bytes, 0));
    $('dstd').textContent = r.disk ? `Diskte ${fmt(r.disk.free)} boş, toplam ${fmt(r.disk.total)}` : '';
    $('dstb').replaceChildren(...r.items.filter(i => i.bytes).map(i => { const e = el('i'); e.style.setProperty('--c', NAME[i.id][1]); e.style.flexGrow = i.bytes; return e; }));
    const L = [];
    for (const i of r.items) {
      const [name, color, what] = NAME[i.id], b = [btn('Göster', () => host.storage.open(i.id), '', name + ' klasörünü göster')];
      if (i.id === 'gecici') b.unshift(btn('Temizle', async e => { e.target.disabled = true; e.target.textContent = 'Temizleniyor…'; try { usage(await host.storage.clear()); } catch { e.target.textContent = 'Olmadı'; } }, ''));
      if (i.inside?.length) b.unshift(btn(shown ? 'Gizle' : 'Ayrıntı', () => { shown = !shown; usage(r); }, ''));
      const row = srow(color, name, short(i.path), fmt(i.bytes), b); row.children[1].append(el('small', [what, i.files ? nf(0).format(i.files) + ' dosya' : 'Boş', when(i.at)].filter(Boolean).join(' · '))); L.push(row);
      if (i.inside?.length && shown) { const d = el('div', null, 'sin'); for (const x of i.inside.slice(0, 14)) { const y = el('div'); y.append(el('span', INSIDE[x.name] ? `${INSIDE[x.name]} (${x.name})` : x.name), el('span', fmt(x.bytes))); d.append(y); } L.push(d); }
    }
    $('dstl').replaceChildren(...L);
    /* proje proje: görsel, mesaj ve boyut */
    const [all, size] = await Promise.all([host.db.all(), host.storage.blobs()]), P = {};
    for (const [k, v] of Object.entries(all)) { const [c, id, sub] = k.split('/'); if (c !== 'projects') continue; const p = P[id] ||= { name: '', img: 0, msg: 0, bytes: 0 }; if (!sub) p.name = v.name; else if (sub === 'images') { p.img++; p.bytes += size[String(v.assetId).split('/').pop()] || 0; } else p.msg++; p.bytes += JSON.stringify(v).length; }
    if (WEB) { const B = Object.values(size), img = B.reduce((n, x) => n + x, 0), txt = JSON.stringify(all).length; $('dstt').textContent = fmt(img + txt); $('dstl').replaceChildren(srow(NAME.gorseller[1], 'Görseller', B.length + ' dosya', fmt(img), []), srow(NAME.projeler[1], 'Projeler ve sohbetler', Object.keys(all).length + ' kayıt', fmt(txt), [])); }
    const list = Object.values(P).filter(p => p.name).sort((x, y) => y.bytes - x.bytes);
    $('dstp').replaceChildren(...(list.length ? list.map(p => srow('transparent', p.name, `${p.img} görsel · ${p.msg} mesaj`, fmt(p.bytes), [])) : [el('p', 'Henüz proje yok.')]));
  }
  $('yedek').onclick = async e => { const b = e.target; b.disabled = true; try { b.textContent = await host.storage.backup() ? 'Yedek alındı' : WEB ? 'İndir' : 'Klasör seç'; } catch { b.textContent = 'Yedek alınamadı'; } b.disabled = false; };

  /* ---- kısayollar ---- */
  const M = mac ? '⌘' : 'Ctrl';
  const KEYS = [[',', 'Ayarları aç', () => $('bgo').click()], ['N', 'Yeni proje', () => $('new').click()], ['P', 'Projeler', () => $('menu').click()], ['U', 'Görsel ekle', () => $('clip').click()], ['K', 'Ara', () => window.EK.palette()], ['E', 'Kamera ayarı', () => window.SAHNE.open()], ['G', 'Konum', () => window.SAHNE.konum()], ['B', 'Prompt kütüphanesi', () => window.EK.library()], ['J', 'Render modelini seç', () => $('pick').hidden || $('pick').click()], ['L', 'Yazma alanına geç', () => $('msg').focus()], ['I', 'Hesaplar', () => go('hesap')]];
  $('ks').replaceChildren(...[...KEYS.map(k => [k[1], M, k[0]]), ['Mesajı gönder', 'Enter'], ['Alt satıra geç', 'Shift', 'Enter'], ['Hazır istekler', '/'], ['Büyük görselde yakınlaş', 'Çift tık'], ['Açık pencereyi kapat', 'Esc']].map(([t, ...k]) => { const r = el('div', null, 'kr'), s = el('span'); s.append(...k.map(x => el('kbd', x))); r.append(el('span', t), s); return r; }));
  addEventListener('keydown', e => { if (!(mac ? e.metaKey : e.ctrlKey) || e.altKey || e.shiftKey) return; const k = KEYS.find(x => x[0].toLowerCase() === e.key.toLowerCase()); if (!k || document.querySelector('dialog[open]:not(#dz,#da,#dn2)')) return; e.preventDefault(); if (k[0] !== ',' && k[0] !== 'I' && $('dz').open) $('dzx').click(); k[2](); });

  /* ---- güncelleme ---- */
  let state = '';
  async function version() {
    const p = await host.prefs.get(), row = (t, d, c) => { const r = el('div', null, 'ar'), l = el('div', null, 'al'), a = el('div', null, 'ac'); l.append(el('b', t), el('small', d)); a.append(...c); r.append(l, a); return r; };
    const sw = btn('', async () => { prefs(await host.prefs.set('auto', sw.getAttribute('aria-checked') !== 'true')); version(); }, 'sw', 'Kendiliğinden güncelle'); sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', p.auto); sw.disabled = !p.canUpdate;
    const look = btn('Şimdi denetle', async () => { look.disabled = true; look.textContent = 'Bakılıyor…'; const r = await host.update.check(); state = { yok: 'Yeni sürüm yok.', hazir: 'Yeni sürüm hazır, sağ üstteki düğmeyle kurulur.', hata: 'GitHub\'a ulaşılamadı.', kapali: 'Bu kurulum kendini güncelleyemez.' }[r]; version(); });
    const n = el('div'), u = el('ul'); u.append(...(window.SURUM_NOTU || []).map(t => el('li', t))); n.append(u);
    const web = (t, x) => link(t, 'https://github.com/ozangulec26/4a.app' + x), note = row('Bu sürümdeki yenilikler', '', [n]); note.classList.add('wide');
    $('sv').replaceChildren(...(WEB ? [row('Sürüm ' + ver, host.yerel ? 'Yapay zekâ uygulamanın içinde çalışıyor. Yenisi için program klasöründe git pull yap.' : 'Web sürümü. Yenisi yayınlanınca sayfa kendiliğinden yenilenir.', []), note, row('Masaüstü programı', 'Mac ve Windows kurulumu, ChatGPT ve Gemini desteği.', [web('GitHub', '')])] : [row('Sürüm ' + ver, state || 'Kurulu olan sürüm.', [look]), row('Kendiliğinden güncelle', p.canUpdate ? 'Açılışta yeni sürüme bakar, indirir ve sonraki açılışta kurar.' : 'Bu kurulum türünde kapalı.', [sw]), note, row('GitHub', 'Kaynak kod, kurulum dosyaları ve lisanslar.', [web('Depo', ''), web('Sürümler', '/releases'), web('Lisanslar', '/tree/main/licenses')])]));
  }

  $('a_pick').onclick = () => window.modelMenu($('a_pick'), null, () => [A.model || window.RMODELS[0], A.res], (m, q) => { A.model = m; set('res', q); });
  addEventListener('load', () => marks()); if (document.readyState === 'complete') marks();
  if (WEB) {
    const row = i => $(i).closest('.ar'); for (const e of [row('kdeg'), row('flocal'), ...[...document.querySelectorAll('#dz .sw[data-m]')].map(x => x.closest('.ar'))]) e.hidden = true;
    $('pane-hesap').querySelector('p').textContent = host.yerel ? 'Burada yanıtları açtığın yapay zekâ uygulaması, kendi hesabınla verir.' : 'Burada yanıtları kendi Claude planın verir.'; $('dstx').textContent = 'Projelerin ve görsellerin Claude hesabında, bu sayfanın kendi alanında durur.'; $('svx').textContent = '4a.render, Claude içinde.'; $('yedek').textContent = 'İndir'; row('yedek').querySelector('small').textContent = 'Projeleri ve sohbetleri tek dosyada indirir. Görseller sayfada kalır.';
  }
  window.AYAR_KEYS = KEYS; window.AYAR_AC = p => { if (!$('dz').open) $('bgo').click(); open(p, true); };
  (async () => {
    ver = await host.version();
    const d = WEB ? { 'settings/arayuz': await host.db.one('settings/arayuz').catch(() => undefined) } : await host.db.all(); for (const k of Object.keys(FIRST)) if (d['settings/arayuz']?.[k] !== undefined && typeof d['settings/arayuz'][k] === typeof FIRST[k]) A[k] = d['settings/arayuz'][k];
    apply(true); fonts(); accounts(await host.account.get());
  })();
  addEventListener('gsync', () => { const d = getComputedStyle($('dzq').children[8] || root); $('dz').style.setProperty('--pal', d.backgroundImage); });
})();
