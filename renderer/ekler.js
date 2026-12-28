/* ⌘K arama, prompt geçmişi, "/" hazır istekler, promptlar arası fark, büyük görselde yakınlaştırma */
(() => {
  'use strict';
  const $ = i => document.getElementById(i), mac = /Mac/.test(navigator.platform), M = mac ? '⌘' : 'Ctrl ';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const low = s => String(s).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
  const FENCE = /```[^\n]*\n([\s\S]*?)```/g;

  const READY = [
    ['gündüz', 'Bu görsel için gündüz promptunu hazırla'],
    ['akşam', 'Gündüz sonucunu akşama çeviren promptu hazırla'],
    ['doku', 'Doku iyileştirme promptunu hazırla'],
    ['kontrol', 'Sonucu referansla karşılaştır. Kat, pencere, korkuluk, malzeme ve araba farklarını yaz'],
    ['arabalar', 'Görseldeki arabaları marka, model, renk ve yerleriyle yaz'],
    ['değiştir', 'Son promptta yalnızca şunu değiştir: '],
    ['bina', 'Bina bilgisini aç'],
    ['bitti', 'Tamam, bitti'],
  ];

  const BINA = READY.find(x => x[0] === 'bina');

  /* ---- prompt geçmişi: bütün projelerdeki kod blokları ---- */
  async function prompts() {
    const out = [];
    await Promise.all(RS.P.slice(0, 80).map(async p => {
      const s = await RS.db.collection('projects/' + p.id + '/messages').get().catch(() => null); if (!s) return;
      let asked = '';
      for (const m of s.docs.map(d => d.data()).sort((a, b) => a.at - b.at)) {
        if (m.role === 'user') { asked = m.text || ''; continue; }
        for (const x of String(m.text || '').matchAll(FENCE)) if (x[1].trim().length > 40) out.push({ p, asked, text: x[1].trim(), at: m.at });
      }
    }));
    return out.sort((a, b) => b.at - a.at);
  }
  const day = t => { const d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? d.toLocaleTimeString('tr', { hour: '2-digit', minute: '2-digit' }) : d.toLocaleDateString('tr', { day: 'numeric', month: 'short' }); };
  async function copy(t) { try { await navigator.clipboard.writeText(t); RS.note('Prompt kopyalandı.'); } catch { RS.note('Kopyalanamadı.'); } }

  /* ---- arama kutusu ---- */
  let kp = null;
  const shut = back => { if (!kp) return; const k = kp; kp = null; k.w.remove(); if (back) k.from?.focus?.({ preventScroll: true }); };
  function palette() {
    if (kp) return shut(true);
    const w = el('div', 'kpw'), k = el('div', 'kp'), q = el('input'), L = el('div', 'kpl'), f = el('div', 'kpf');
    k.setAttribute('role', 'dialog'); k.setAttribute('aria-label', 'Ara'); q.type = 'text'; q.placeholder = 'Proje, prompt, görsel veya ayar ara'; q.spellcheck = false;
    q.setAttribute('role', 'combobox'); q.setAttribute('aria-expanded', 'true'); q.setAttribute('aria-controls', 'kpl'); q.setAttribute('aria-label', q.placeholder); L.id = 'kpl'; L.setAttribute('role', 'listbox');
    k.append(q, L, f); w.append(k); kp = { w, from: document.activeElement }; document.body.append(w); q.focus();
    let items = [], at = 0, hist = null;
    const acts = window.AYAR_KEYS.filter(x => x[0] !== 'K' && x[0] !== 'P').map(x => ({ g: 'Eylemler', t: x[1], h: M + x[0], run: x[2] }));
    const tabs = [...$('nav').querySelectorAll('button')].map(b => ({ g: 'Ayarlar', t: b.textContent.trim(), s: 'Ayarlar', run: () => window.AYAR_AC(b.dataset.p) }));
    const all = () => [
      ...RS.P.map(p => ({ g: 'Projeler', t: p.name, s: [p.env, p.status === 'done' && 'bitti'].filter(Boolean).join(', '), run: () => RS.open(p.id) })),
      ...(hist || []).map(h => ({ g: 'Promptlar', t: h.asked || h.text.split('\n')[0], s: h.p.name, h: day(h.at), x: h.text, run: () => copy(h.text), alt: () => { if (RS.pid !== h.p.id) RS.open(h.p.id); }, pr: 1 })),
      ...RS.imgs.map(i => ({ g: 'Bu projenin görselleri', t: i.label, img: '/_blob/' + i.assetId, run: () => { RS.cmp(false); RS.show(i.id); } })),
      ...acts, ...tabs];
    const run = (i, alt) => { const x = items[i]; if (!x) return; shut(); (alt && x.alt || x.run)(); };
    const mark = i => { at = Math.max(0, Math.min(items.length - 1, i)); [...L.querySelectorAll('.ki')].forEach((o, n) => { const on = n === at; o.setAttribute('aria-selected', on); if (on) { o.scrollIntoView({ block: 'nearest' }); q.setAttribute('aria-activedescendant', o.id); } });
      const x = items[at]; f.replaceChildren(...(x ? [['Enter', x.pr ? 'kopyala' : 'aç'], ...(x.alt ? [[M + 'Enter', 'projesine git']] : []), ['Esc', 'kapat']] : [['Esc', 'kapat']]).map(([a, b]) => { const s = el('span'); s.append(el('kbd', '', a), b); return s; })); };
    const draw = () => {
      const T = low(q.value).split(/\s+/).filter(Boolean), src = all(), score = x => { const t = low(x.t), s = low((x.s || '') + ' ' + x.g), b = low(x.x || ''); let n = 0; for (const w of T) { const v = t.startsWith(w) ? 4 : t.includes(' ' + w) ? 3 : t.includes(w) ? 2 : s.includes(w) ? 1 : b.includes(w) ? .5 : 0; if (!v) return 0; n += v; } return n; };
      if (T.length) {
        const hit = src.map(x => [score(x), x]).filter(x => x[0]), best = {}; for (const [n, x] of hit) best[x.g] = Math.max(best[x.g] || 0, n);
        items = Object.keys(best).sort((a, b) => best[b] - best[a]).flatMap(g => hit.filter(x => x[1].g === g).sort((a, b) => b[0] - a[0]).slice(0, 12).map(x => x[1]));
      } else { const n = {}, max = { Projeler: 5, Promptlar: 5, Eylemler: 9 }; items = src.filter(x => (n[x.g] = (n[x.g] || 0) + 1) <= (max[x.g] || 0)); }
      const o = []; let g = '';
      items.forEach((x, i) => { if (x.g !== g) o.push(el('div', 'kg', g = x.g)); const r = el('div', 'ki'); r.id = 'ki' + i; r.setAttribute('role', 'option'); if (x.img) { const m = el('img'); m.src = x.img; m.alt = ''; r.append(m); } r.append(el('b', '', x.t), el('small', '', x.s || '')); if (x.h) r.append(el('kbd', '', x.h)); r.onpointermove = () => at !== i && mark(i); r.onclick = e => run(i, e.metaKey || e.ctrlKey); o.push(r); });
      L.replaceChildren(...(o.length ? o : [el('div', 'kpn', hist ? 'Eşleşen bir şey yok.' : 'Aranıyor…')])); L.scrollTop = 0; mark(0);
    };
    draw(); prompts().then(h => { hist = h; if (kp?.w === w) { const keep = at; draw(); mark(keep); } }).catch(() => { hist = []; });
    q.oninput = draw;
    k.onkeydown = e => { e.stopPropagation(); if (e.isComposing) return; const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); mark((at + d + items.length) % items.length); } else if (e.key === 'Enter') { e.preventDefault(); run(at, e.metaKey || e.ctrlKey); } else if (e.key === 'Escape') { e.preventDefault(); shut(true); } else if (e.key === 'Tab') e.preventDefault(); else if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); shut(true); } };
    w.onpointerdown = e => { if (e.target === w) shut(); };
  }

  /* ---- "/" hazır istekler ---- */
  let sl = null, si = 0, so = [];
  const slShut = () => { sl?.remove(); sl = null; };
  const slMark = i => { si = (i + so.length) % so.length; [...sl.children].forEach((x, n) => x.setAttribute('aria-selected', n === si)); };
  const slRun = i => { const x = so[i]; slShut(); if (!x) return; if (x === BINA) { RS.type(''); RS.pid ? building(RS.pid) : RS.note('Önce proje aç.'); } else RS.type(x[1]); };
  /* Ayarlar, Render: kullanıcının kendi istekleri, her satır "ad: istek" */
  const mine = () => String(window.AYAR?.slash || '').split('\n').map(l => /^\s*\/?([^:]{1,24}):\s*(.+)$/.exec(l)).filter(Boolean).map(m => [m[1].trim(), m[2].trim()]);
  function slash() {
    const m = /^\/([^\n]{0,24})$/.exec($('msg').value); so = m ? [...mine(), ...READY].filter(x => low(x[0]).startsWith(low(m[1]))) : [];
    if (!so.length) return slShut();
    if (!sl) { sl = el('div', 'sl'); sl.setAttribute('role', 'listbox'); sl.setAttribute('aria-label', 'Hazır istekler'); document.body.append(sl); }
    sl.replaceChildren(...so.map((x, i) => { const r = el('div', 'ki'); r.setAttribute('role', 'option'); r.append(el('b', '', x[0]), el('small', '', x[1])); r.onpointermove = () => si !== i && slMark(i); r.onpointerdown = e => { e.preventDefault(); slRun(i); }; return r; }));
    const c = $('chat').getBoundingClientRect(); sl.style.left = c.left + 'px'; sl.style.width = Math.min(560, c.width) + 'px'; sl.style.top = c.top - sl.offsetHeight - 8 + 'px'; slMark(0);
  }

  /* ---- iki prompt arasındaki fark, kelime kelime ---- */
  function diff(a, b) {
    const A = a.match(/\s+|[^\s]+/g) || [], B = b.match(/\s+|[^\s]+/g) || []; let i = 0, x = A.length, y = B.length;
    while (i < x && i < y && A[i] === B[i]) i++; while (x > i && y > i && A[x - 1] === B[y - 1]) { x--; y--; }
    const p = A.slice(i, x), q = B.slice(i, y), n = p.length, m = q.length, out = [[0, B.slice(0, i).join('')]];
    if (n * m > 4e6) out.push([-1, p.join('')], [1, q.join('')]);
    else {
      const t = new Uint16Array((n + 1) * (m + 1)), W = m + 1; for (let r = n - 1; r >= 0; r--) for (let c = m - 1; c >= 0; c--) t[r * W + c] = p[r] === q[c] ? t[(r + 1) * W + c + 1] + 1 : Math.max(t[(r + 1) * W + c], t[r * W + c + 1]);
      let r = 0, c = 0; const add = (k, w) => { const l = out.at(-1); if (l[0] === k) l[1] += w; else out.push([k, w]); };
      while (r < n || c < m) if (r < n && c < m && p[r] === q[c]) { add(0, q[c]); r++; c++; } else if (r < n && (c >= m || t[(r + 1) * W + c] >= t[r * W + c + 1])) add(-1, p[r++]); else add(1, q[c++]);
    }
    out.push([0, B.slice(y).join('')]); return out;
  }
  const opened = new Set();
  function log(L) {
    const C = [...L.querySelectorAll('.code')]; if (C.length < 2) return;
    C.forEach((c, i) => {
      const h = c.querySelector('.ch'), pre = c.querySelector('pre'), now = pre.textContent; h.firstChild.textContent = 'Prompt ' + (i + 1); if (!i) return;
      const before = C[i - 1].dataset.t || C[i - 1].querySelector('pre').textContent; c.dataset.t = now; if (before === now) return;
      const D = diff(before, now), same = D.filter(x => !x[0]).reduce((s, x) => s + x[1].length, 0); if (same < now.length * .3) return;
      const b = el('button', 'df', 'Değişenler'), plain = [...pre.childNodes], key = RS.pid + i + now.length; b.type = 'button'; b.title = 'Prompt ' + i + ' ile farkı göster';
      const set = on => { b.setAttribute('aria-pressed', on); b.textContent = on ? 'Farkı kapat' : 'Değişenler'; opened[on ? 'add' : 'delete'](key); pre.replaceChildren(...(on ? D.filter(x => x[1]).map(x => x[0] ? el(x[0] > 0 ? 'mark' : 'del', '', x[1]) : document.createTextNode(x[1])) : plain)); };
      b.onclick = () => set(b.getAttribute('aria-pressed') !== 'true');
      const k = h.lastChild; k.onclick = async () => { await copy(now); k.textContent = 'Kopyalandı'; setTimeout(() => { k.textContent = 'Kopyala'; }, 1600); };
      h.insertBefore(b, k); if (opened.has(key)) set(true);
    });
  }

  /* ---- büyük görsel ---- */
  function zoom() {
    const S = $('stage'), I = $('pic'), lb = $('lb'), Z = el('button'); Z.id = 'zz'; Z.type = 'button'; Z.hidden = true; Z.title = 'Sığdır'; S.append(Z);
    let z = 1, x = 0, y = 0;
    const put = soft => { const w = I.offsetWidth, h = I.offsetHeight; x = Math.min(0, Math.max(w - w * z, x)); y = Math.min(0, Math.max(h - h * z, y)); I.classList.toggle('go', !!soft); for (const [k, v] of [['--z', z], ['--tx', x + 'px'], ['--ty', y + 'px']]) I.style.setProperty(k, v); S.classList.toggle('zm', z > 1); Z.hidden = z <= 1; Z.textContent = '%' + Math.round(z * 100); };
    const to = (n, cx, cy, soft) => { const r = I.getBoundingClientRect(), b = I.offsetParent.getBoundingClientRect(), px = cx - b.left - I.offsetLeft, py = cy - b.top - I.offsetTop; n = Math.max(1, Math.min(8, n)); if (!r.width) return; x = px - (px - x) * n / z; y = py - (py - y) * n / z; z = n; put(soft); };
    const fit = soft => { z = 1; x = y = 0; put(soft); };
    S.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey || e.metaKey) to(z * Math.exp(-e.deltaY * (e.deltaMode ? .05 : .01)), e.clientX, e.clientY); else if (z > 1) { x -= e.deltaX; y -= e.deltaY; put(); } }, { passive: false });
    const T = new Map(); let gap = 0;
    S.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { T.set(e.pointerId, e); gap = 0; } }, true); for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { T.delete(e.pointerId); gap = 0; });
    S.addEventListener('pointermove', e => { if (!T.has(e.pointerId)) return; T.set(e.pointerId, e); if (T.size !== 2) return; e.stopPropagation(); const [a, b] = [...T.values()], g = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (gap) to(z * g / gap, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2); gap = g; }, true);
    let tap = 0; S.addEventListener('pointerup', e => { if (e.pointerType !== 'touch' || e.target.closest('button,input,.ov')) return; if (e.timeStamp - tap < 300) { tap = 0; z > 1 ? fit(true) : to(2.5, e.clientX, e.clientY, true); } else tap = e.timeStamp; });
    S.addEventListener('dblclick', e => { if (e.target.closest('button,.ov') || e.pointerType === 'touch' || navigator.maxTouchPoints && matchMedia('(pointer:coarse)').matches) return; z > 1 ? fit(true) : to(2.5, e.clientX, e.clientY, true); });
    S.addEventListener('pointerdown', e => { if (z <= 1 || e.button || e.target.closest('button,input,.ov')) return; e.preventDefault(); let a = e.clientX, b = e.clientY; S.setPointerCapture(e.pointerId); S.classList.add('dr'); S.onpointermove = v => { x += v.clientX - a; y += v.clientY - b; a = v.clientX; b = v.clientY; put(); }; S.onpointerup = S.onpointercancel = () => { S.onpointermove = null; S.classList.remove('dr'); }; });
    addEventListener('keydown', e => { if (!lb.open || e.metaKey || e.ctrlKey) return; const r = S.getBoundingClientRect(), c = [r.left + r.width / 2, r.top + r.height / 2]; if (e.key === '+' || e.key === '=') to(z * 1.5, ...c, true); else if (e.key === '-') to(z / 1.5, ...c, true); else if (e.key === '0') fit(true); });
    Z.onclick = () => fit(true); lb.addEventListener('close', () => fit()); addEventListener('resize', () => put());
    /* karşılaştırmanın sol tarafı */
    $('tl').onclick = () => {
      document.querySelector('#lb .rmn')?.remove(); const m = el('div', 'rmn'), c = RS.cur; m.setAttribute('role', 'menu');
      const off = e => { if (e && m.contains(e.target)) return; m.remove(); removeEventListener('pointerdown', off, true); };
      m.append(...RS.imgs.filter(i => i.id !== c.id).map(i => { const b = el('button', '', i.label); b.type = 'button'; b.setAttribute('role', 'menuitem'); if (i.id === RS.left?.id) b.style.color = '#fff'; b.onclick = () => { off(); RS.setLeft(i.id); }; return b; }));
      m.onkeydown = e => { const l = [...m.children], n = l.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); l[(n + d + l.length) % l.length].focus(); } if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); off(); $('tl').focus(); } };
      lb.append(m); const q = $('tl').getBoundingClientRect(); m.style.left = q.left + 'px'; m.style.top = Math.max(10, q.top - m.offsetHeight - 8) + 'px'; m.firstChild.focus({ preventScroll: true }); addEventListener('pointerdown', off, true);
    };
  }

  /* ---- API anahtarı olmadan: denenmiş prompt metinleri programın içinde doldurulur ---- */
  /* bina bilgisindeki Türkçe sözcükler: uzun kalıplar önce, bilinmeyen sözcük olduğu gibi kalır */
  const TR = Object.entries({
    'zemin kat': 'ground floor', 'cephe paneli': 'wall panels', 'cephe kaplamasi': 'facade cladding', 'dis cephe': 'facade', 'yan cephe': 'side facade', 'on cephe': 'front facade', 'pencere cercevesi': 'window frames', 'pencere cerceveleri': 'window frames', 'pencere dogramasi': 'window frames', 'cam korkuluk': 'clear glass railings', 'metal korkuluk': 'metal railings', 'ferforje korkuluk': 'wrought iron railings', 'cam balkon': 'glazed balconies', 'balkon duvari': 'balcony walls', 'balkon duvarlari': 'balcony walls', 'cati kiremidi': 'roof tiles', 'dogal tas': 'natural stone', 'tas kaplama': 'stone cladding', 'ahsap kaplama': 'wood cladding', 'brut beton': 'exposed concrete', 'kompozit panel': 'composite panels', 'giris kapisi': 'entrance door', 'sol on': 'front left', 'sag on': 'front right', 'sol arka': 'back left', 'sag arka': 'back right', 'sol tarafta': 'on the left', 'sag tarafta': 'on the right', 'binanin onunde': 'in front of the building', 'acik gri': 'light grey', 'koyu gri': 'dark grey', 'acik kahverengi': 'light brown', 'koyu kahverengi': 'dark brown', 'koyu mavi': 'dark blue', 'kirik beyaz': 'off-white', 'fume cam': 'tinted glass',
    beyaz: 'white', siyah: 'black', gri: 'grey', krem: 'cream', bej: 'beige', kahverengi: 'brown', antrasit: 'anthracite', kirmizi: 'red', mavi: 'blue', lacivert: 'navy blue', yesil: 'green', sari: 'yellow', turuncu: 'orange', bordo: 'burgundy', gumus: 'silver', tugla: 'brick', tas: 'stone', traverten: 'travertine', mermer: 'marble', granit: 'granite', ahsap: 'wood', beton: 'concrete', siva: 'render', aluminyum: 'aluminium', metal: 'metal', cam: 'glass', seramik: 'ceramic', korkuluk: 'railings', korkuluklar: 'railings', pencere: 'windows', pencereler: 'windows', cerceve: 'frames', cerceveler: 'frames', cati: 'roof', sacak: 'eaves', balkon: 'balconies', balkonlar: 'balconies', kapi: 'door', panel: 'panels', kaplama: 'cladding', kiremit: 'roof tiles', cephe: 'facade', mat: 'matte', parlak: 'glossy', acik: 'light', koyu: 'dark', ve: 'and', sol: 'left', sag: 'right', solda: 'on the left', sagda: 'on the right', ortada: 'in the middle', onde: 'in front', arkada: 'at the back', araba: 'car', arac: 'car', cip: 'SUV', kamyonet: 'pickup truck', minibus: 'minivan',
    'zemin katta': 'on the ground floor', 'ust katlarda': 'on the upper floors', 'ust katlar': 'upper floors', 'cati kati': 'penthouse floor', 'bodrum kat': 'basement floor', bodrum: 'basement floor', zemin: 'ground floor',
  }).sort((a, b) => b[0].length - a[0].length);
  /* harf sayısı değişmeden sadeleştirir, böylece yerler asıl metinle aynı kalır */
  const flat = s => [...s].map(c => { const x = low(c); return x.length === c.length ? x : c; }).join('');
  const RX = new RegExp('(?<![\\p{L}\\p{N}])(?:' + TR.map(x => x[0].replace(/ /g, '\\s+')).join('|') + ')(?![\\p{L}\\p{N}])', 'gu'), MAP = Object.fromEntries(TR);
  function english(s, floors) {
    s = String(s || '').normalize('NFC'); if (floors) s = s.replace(/(\d+)\s*(?:normal\s+)?kat(?:lı|li)?(?!\p{L})/giu, (_, n) => n + (/zemin|\+/i.test(s) ? ' upper' : '') + (n === '1' ? ' floor' : ' floors'));
    const f = flat(s); let out = '', at = 0; for (const m of f.matchAll(RX)) { out += s.slice(at, m.index) + MAP[m[0].replace(/\s+/g, ' ')]; at = m.index + m[0].length; } return (out + s.slice(at)).replace(/(^|[,;\n]\s*)(on the (?:ground floor|upper floors|left|right)) ([^,;\n]+)/g, '$1$3 $2');
  }
  const building_en = b => ({ f: english(b.f, true), m: english(b.m), c: english(b.c), k: b.k });
  const post = (to, text, act) => RS.db.collection('projects/' + to + '/messages').add({ role: 'claude', text, act, at: Date.now() });
  const fenced = (a, t, z) => a + '\n\n```\n' + t + '\n```' + (z ? '\n\n' + z : '');
  const plan = (b, L) => L ? b : building_en(b);
  async function give(to, job, sc, b) {
    const S = window.SAHNE, L = S.lang(), n = S.names(sc), head = job === 'doku' ? 'Doku iyileştirme promptu.' : (n.length ? n.join(', ').toLocaleLowerCase('tr').replace(/^./, c => c.toLocaleUpperCase('tr')) : 'Gündüz') + ' promptu hazır.';
    const tip = job === 'aksam' ? ' SketchUp görseline değil, biten gündüz sonucuna uygula.' : job === 'gunduz' ? ' Bina bilgisini senin yazdıklarından doldurdum, görsele bakmadım.' : '';
    const end = [job === 'aksam' && 'Binada tuğla, cam korkuluk ya da balkon yoksa o sözcükleri çıkar.', job === 'doku' && (L ? 'YALNIZCA BUNLARI İYİLEŞTİR' : 'IMPROVE ONLY') + ' listesinde bu binada olmayan malzeme varsa sil.', job !== 'doku' && sc.a && sc.a !== 'karsi' && 'Açı ekli görselden farklıysa görünmeyen cepheleri model tahmin eder. Sonucu referansla karşılaştır.'].filter(Boolean).join(' ');
    await post(to, fenced(head + tip, S.build(job, b && plan(b, L), sc, L, RS.res), end), job === 'gunduz' ? 'bina' : undefined);
  }
  function building(to, sc = window.SAHNE.get()) {
    const p = RS.P.find(x => x.id === to), b = p?.bina || {}; $('fn').hidden = true; $('fb').hidden = false; $('b_f').value = b.f || ''; $('b_m').value = b.m || ''; $('b_c').value = b.c || ''; $('b_k').checked = !!b.k;
    const show = () => { const e = plan({ f: $('b_f').value, m: $('b_m').value, c: $('b_c').value }, window.SAHNE.lang()), t = [e.f, e.m, e.c].map(x => x.trim().replace(/\s*\n\s*/g, ', ')).filter(Boolean).join('. '); $('b_o').textContent = t && 'Prompta girecek: ' + t; $('b_o').hidden = !t; };
    for (const i of ['b_f', 'b_m', 'b_c']) $(i).oninput = show; show();
    $('b_x').onclick = () => $('dn').close();
    $('fb').onsubmit = async () => { const v = { f: $('b_f').value.trim(), m: $('b_m').value.trim(), c: $('b_c').value.trim(), k: $('b_k').checked }; try { await RS.db.doc('projects/' + to).update({ bina: v }); await give(to, 'gunduz', ['aksam', 'gece'].includes(sc.t) ? { ...sc, t: undefined } : sc, v); } catch (e) { console.error(e); RS.note('Kaydedilemedi. Yeniden dene.'); } };
    $('dn').showModal();
  }
  async function keyless(text, to) {
    if (!window.studyo || (await window.studyo.account.get()).ai.connected) return false;
    const S = window.SAHNE, t = low(text), p = RS.P.find(x => x.id === to), own = (await S.adopt(to)) || S.get(), auto = text.endsWith(' için promptu hazırla'), sc = auto ? own : S.read(t, own), change = /degistir|duzelt|yerine|karsilastir|fark/.test(t);
    const job = change ? '' : /doku|kalite|iyilestir/.test(t) ? 'doku' : /prompt|hazirla/.test(t) || S.any(S.read(t, {})) ? (sc.t === 'aksam' || sc.t === 'gece' ? 'aksam' : 'gunduz') : '';
    if (job === 'gunduz') { if (p?.bina?.f && p.bina.m) await give(to, job, sc, p.bina); else building(to, sc); }
    else if (job) await give(to, job, sc);
    else await post(to, 'Bunu anahtarsız yanıtlayamam. Ayarlar, Hesaplar sayfasından Gemini, ChatGPT ya da Claude anahtarını girebilir ya da kendi Claude planınla sorabilirsin: düğmeye basınca soru, proje bilgisi ve prompt kuralları kopyalanır, Claude tarayıcıda açılır. Oraya yapıştır ve görseli ekle.\n\nGündüz, akşam ve doku promptlarını ise burada anahtarsız hazırlıyorum.', 'claude');
    return true;
  }
  /* yanıtın altındaki düğme */
  function acts(L) {
    RS_msgs().forEach((m, i) => { const d = L.children[i]; if (!m.act || !d) return; const b = el('button', 'mb', m.act === 'bina' ? 'Bina bilgisini değiştir' : "Claude'da sor"); b.type = 'button';
      b.onclick = m.act === 'bina' ? () => building(RS.pid) : async () => { const q = RS.msgs.slice(0, i).reverse().find(x => x.role === 'user')?.text || ''; try { await navigator.clipboard.writeText(`Mimari render hazırlıyorum. Proje: ${RS.proj?.name || ''}. Çevre: ${RS.proj?.env || 'belirtilmedi'}. Görseli ekliyorum, önce ona bak. Prompt verirsen aşağıdaki kurallara göre, sonda yazan prompt dilinde ve tek kod bloğunda ver. Açıklaman Türkçe ve kısa olsun.\n\nİSTEĞİM:\n${q}\n\nKURALLAR:\n${RS.SKILL}\n\n${window.SAHNE.rules()}`); } catch { return RS.note('Kopyalanamadı.'); } RS.note('Kopyalandı. Claude açılınca yapıştır.'); window.open('https://claude.ai/new'); };
      d.append(b); });
  }
  const RS_msgs = () => window.RS?.msgs || [];

  window.EK = { palette, keyless, english, log: L => { acts(L); log(L); } };
  $('ara').onclick = e => { e.stopPropagation(); palette(); }; $('ara').title = 'Ara (' + M + 'K)';
  $('msg').addEventListener('input', slash); $('msg').addEventListener('blur', slShut); addEventListener('resize', slShut);
  $('msg').addEventListener('keydown', e => { if (!sl) return; const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) slMark(si + d); else if (e.key === 'Enter' || e.key === 'Tab') slRun(si); else if (e.key === 'Escape') slShut(); else return; e.preventDefault(); e.stopImmediatePropagation(); }, true);
  zoom();
})();
