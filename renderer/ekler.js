/* ⌘K arama, prompt geçmişi, "/" hazır istekler, promptlar arası fark, büyük görselde yakınlaştırma */
(() => {
  'use strict';
  const $ = i => document.getElementById(i), mac = /Mac/.test(navigator.platform), M = mac ? '⌘' : 'Ctrl ';
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
  const low = s => String(s).toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
  const FENCE = /```[^\n]*\n([\s\S]*?)```/g;

  const READY = [
    ['kontrol', 'Sonucu referansla karşılaştır. Kat, pencere, korkuluk, malzeme ve araba farklarını yaz'],
    ['arabalar', 'Görseldeki arabaları marka, model, renk ve yerleriyle yaz'],
    ['değiştir', 'Son promptta yalnızca şunu değiştir: '],
    ['doku', 'Doku iyileştirme promptunu hazırla'],
    ['bina', 'Bina bilgisini aç'],
    ['konum', 'Adres ya da koordinat gir'],
    ['kütüphane', 'Hazır promptlardan seç'],
    ['bitti', 'Tamam, bitti'],
  ];

  const BINA = READY.find(x => x[0] === 'bina'), KONUM = READY.find(x => x[0] === 'konum'), KITAP = READY.find(x => x[0] === 'kütüphane');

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
  const slRun = i => { const x = so[i]; slShut(); if (!x) return; const v = $('msg').value.replace(/(^|\s)\/[^\s\/]*$/u, '$1').trim(); if (x.k) { $('msg').value = v; if (window.SAHNE.get()[x.k] !== x.v) window.SAHNE.put(x.k, x.v); return RS.type($('msg').value.trimEnd() + ' '); } if (x === BINA) { RS.type(v); RS.pid ? building(RS.pid) : RS.note('Önce proje aç.'); } else if (x === KONUM) { RS.type(v); window.SAHNE.konum(); } else if (x === KITAP) { RS.type(v); library(); } else RS.type((v ? v + ' ' : '') + x[1]); };
  /* Ayarlar, Render: kullanıcının kendi istekleri, her satır "ad: istek" */
  const mine = () => String(window.AYAR?.slash || '').split('\n').map(l => /^\s*\/?([^:]{1,24}):\s*(.+)$/.exec(l)).filter(Boolean).map(m => [m[1].trim(), m[2].trim()]);
  function slash() {
    const m = /(?:^|\s)\/([^\s\/]{0,24})$/u.exec($('msg').value), scene = window.SAHNE.LIST.map(x => Object.assign([x.n, x.t], { k: x.k, v: x.v })); so = m ? [...mine(), ...(m[1] ? [...scene, ...READY] : [...READY, ...scene])].filter(x => low(x[0]).startsWith(low(m[1]))) : [];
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
  const post = (to, text, act, sc, p, cmd) => RS.db.collection('projects/' + to + '/messages').add({ role: 'claude', text, at: Date.now(), ...(act ? { act } : {}), ...(sc && Object.keys(sc).length ? { sc } : {}), ...(p ? { p } : {}), ...(cmd ? { cmd } : {}) });
  const fenced = (a, t, z) => a + '\n\n```\n' + t + '\n```' + (z ? '\n\n' + z : '');
  const plan = (b, L) => L ? b : building_en(b);
  const night = s => s.t === 'aksam' || s.t === 'gece', cap = x => x.replace(/^./, c => c.toLocaleUpperCase('tr'));
  /* ham model mi, fotoğraf mı? Alt yarıdaki dümdüz yüzeyler ve SketchUp yeşili ele verir. Etikete güvenilmez */
  const hams = new Map(), raw = i => !!i && (hams.get(i.id) ?? i.ham ?? i.kind === 'referans');
  async function isModel(src) {
    const m = new Image(); m.src = src; await m.decode(); const W = 480, H = 270, c = el('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(m, 0, 0, W, H); const d = x.getImageData(0, H / 2, W, H / 2).data, h = d.length / 4 / W; let f = 0, n = 0, g = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 1] > 90 && d[i + 1] > d[i] * 1.35 && d[i + 1] > d[i + 2] * 1.6) g++;
    for (let y = 0; y + 8 <= h; y += 8) for (let q = 0; q + 8 <= W; q += 8) { let s = 0, k = 0; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const o = ((y + j) * W + q + i) * 4, v = (d[o] + d[o + 1] + d[o + 2]) / 3; s += v; k += v * v; } n++; if (s / 64 > 40 && Math.sqrt(Math.max(0, k / 64 - (s / 64) ** 2)) < 1.5) f++; }
    return f / n > .07 || g / (d.length / 4) > .06;
  }
  async function judge(to, on) {
    for (const i of RS.imgs) { if (hams.has(i.id)) continue; if (typeof i.ham === 'boolean') { hams.set(i.id, i.ham); continue; } if (i.kind === 'referans' || i.kind === 'aksam') continue;
      let h = await isModel(RS.src(i)).catch(() => null); if (h === null) continue;
      if (h && on) { const a = await RS.ask(to, 'Mimari görsel ayıran bir yardımcısın.', 'Ekli görsel ham bir SketchUp ya da 3D model ekranı mı (düz renkli zemin, dokusuz yüzey), yoksa fotogerçekçi bir render ya da fotoğraf mı? Yalnızca HAM ya da FOTO yaz.', [i], 'Görselin türüne bakıyor'); if (a && /FOTO/i.test(a) && !/HAM/i.test(a)) h = false; }
      hams.set(i.id, h); RS.db.doc('projects/' + to + '/images/' + i.id).update({ ham: h }).catch(console.error); }
  }
  const model = () => raw(RS.cur) ? RS.cur : [...RS.imgs].reverse().find(raw) || RS.ref;
  /* bitmiş gündüz sonucu: seçili görsel, o değilse en yeni render. Ham model seçiliyse ondan başlanır */
  const done = () => { if (raw(RS.cur)) return null; const ok = i => i && ['arco', 'gemini', 'diger'].includes(i.kind) && !raw(i); return ok(RS.cur) ? RS.cur : [...RS.imgs].reverse().find(ok); };
  const jobOf = s => (night(s) ? (done() ? 'aksam' : 'dogrudan') : 'gunduz');
  const spot = p => { const w = window.SAHNE.place(p?.loc), L = window.SAHNE.lang(); return { text: w.text, env: L ? p?.env : english(p?.env) }; };

  /* ---- prompt kütüphanesi: numara yapı, çevre ve üsluptan hesaplanır, metin yalnızca gerekince veritabanından gelir ---- */
  const K = window.KUT, NU = K.uslup.length, shelf = new Map(), num = n => 'P' + String(n).padStart(4, '0');
  const info = n => { const [t, y] = K.cift[Math.floor((n - 1) / NU)], u = (n - 1) % NU; return { n, t, y, u, ad: [K.tip[t][1], K.yer[y][1].toLocaleLowerCase('tr'), K.uslup[u][1].toLocaleLowerCase('tr')].join(', ') }; };
  const numOf = (t, y, u) => { const i = K.cift.findIndex(c => c[0] === t && c[1] === y); return i < 0 ? 0 : i * NU + u + 1; };
  function load(tip) {
    if (!shelf.has(tip)) shelf.set(tip, (window.studyo && !window.studyo.web ? fetch('kutuphane/' + tip + '.json').then(r => r.json()) : RS.db.doc('kutuphane/' + tip).get().then(d => { if (!d.exists) throw Error('kütüphane yok: ' + tip); return d.data(); })).catch(e => { shelf.delete(tip); throw e; }));
    return shelf.get(tip);
  }
  const entry = async n => { const i = info(n), d = await load(K.tip[i.t][0]); return d.promptlar.find(x => x.no === n); };
  const key = (list, x) => { const t = ' ' + low(x).replace(/[^a-z0-9]+/g, ' ') + ' '; let best = -1, len = 0; list.forEach((o, i) => { for (const w of [o[2], o[1]].join(' ').split(/[ ,]+/)) { const q = low(w); if (q.length > 3 && q.length > len && t.includes(' ' + q)) { best = i; len = q.length; } } }); return best; };
  /* projeye en uygun prompt: önce görselden okunan tür ve çevre, sonra proje adı ve çevre alanı */
  function match(b, p) {
    const at = (l, v) => l.findIndex(o => o[0] === v); let t = at(K.tip, b?.tip); if (t < 0) t = key(K.tip, [p?.name, p?.env].join(' ')); if (t < 0) return 0;
    let y = at(K.yer, b?.yer); if (y < 0) y = key(K.yer, [p?.env, p?.name, p?.loc].join(' ')); const u = Math.max(0, at(K.uslup, b?.uslup)), all = K.cift.filter(c => c[0] === t).map(c => c[1]);
    if (!all.includes(y)) y = all.includes(0) ? 0 : all[0]; return numOf(t, y, u);
  }
  let kit = null;
  function library(scene) {
    if (kit) { const same = !scene; kit.close(); if (same) return; }
    const w = el('div', 'kpw'), k = el('div', 'kp kl'), q = el('input'), c = el('div', 'klc'), L = el('div', 'kpl'), from = document.activeElement; k.setAttribute('role', 'dialog'); k.setAttribute('aria-label', 'Prompt kütüphanesi'); k.tabIndex = -1; k.style.outline = 'none'; q.type = 'text'; q.placeholder = matchMedia('(max-width:700px)').matches ? K.adet + ' promptta ara' : K.adet + ' prompt içinde ara: villa sahil, ofis, 421'; q.setAttribute('aria-label', 'Kütüphanede ara'); q.spellcheck = false; w.append(k);
    const close = () => { w.remove(); kit = null; $('kut').setAttribute('aria-expanded', 'false'); if (matchMedia('(pointer:fine)').matches) from?.focus?.({ preventScroll: true }); }; kit = { close }; $('kut').setAttribute('aria-expanded', 'true');
    const p = RS.proj, fit = p ? match(p.bina, p) : 0; let tip = -1, max = 40;
    const chip = (n, i) => { const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', i === tip); b.onclick = () => { tip = tip === i ? -1 : i; max = 40; for (const x of c.children) x.setAttribute('aria-pressed', x === b && tip === i); draw(); }; return b; };
    c.append(...K.tip.map((t, i) => chip(t[1], i))); const row = n => { const i = info(n), b = el('button', 'ki'); b.type = 'button'; b.append(el('kbd', '', num(n)), el('b', '', i.ad)); b.onclick = () => detail(n); return b; };
    function draw() {
      const T = low(q.value).split(/\s+/).filter(Boolean), o = [], hit = []; for (let n = 1; n <= K.adet; n++) { const i = info(n); if (tip >= 0 && i.t !== tip) continue; const s = low(i.ad + ' ' + (K.tip[i.t][2] || '') + ' ' + num(n)); if (T.every(x => /^p?\d+$/.test(x) ? +x.replace('p', '') === n : s.includes(x))) hit.push(n); }
      if (fit && !T.length && tip < 0) { const i = info(fit); o.push(el('div', 'kg', p.bina?.tip ? 'Bu görsele uygun' : 'Bu projeye uygun'), ...[fit, ...K.uslup.map((_, u) => numOf(i.t, i.y, u)).filter(n => n !== fit)].map(row)); }
      o.push(el('div', 'kg', hit.length === K.adet ? 'Bütün promptlar' : hit.length + ' prompt'), ...hit.slice(0, max).map(row)); if (!hit.length) o.push(el('div', 'kpn', 'Eşleşen prompt yok.')); L.replaceChildren(...o); L.more = hit.length > max;
    }
    L.onscroll = () => { if (L.more && L.scrollTop + L.clientHeight > L.scrollHeight - 200) { const y = L.scrollTop; max += 60; draw(); L.scrollTop = y; } };
    function list() { k.classList.remove('dt'); k.replaceChildren(q, c, L); draw(); k.focus({ preventScroll: true }); }
    async function detail(n) {
      const y = L.scrollTop, h = el('div', 'klh'), back = el('button', '', 'Geri'), d = el('div', 'klt'), f = el('div', 'klf'), cp = el('button', '', 'Kopyala'), use = el('button', 'main', 'Bunu kullan'); for (const b of [back, cp, use]) b.type = 'button'; h.append(back, el('b', '', info(n).ad), el('kbd', '', num(n))); d.append(el('p', '', 'Açılıyor…')); f.append(el('span', '', 'Saat, mevsim, hava ve kamera seçimin prompta eklenir.'), cp, use); k.classList.add('dt'); k.replaceChildren(h, d, f);
      back.onclick = () => { list(); L.scrollTop = y; }; use.onclick = () => { close(); window.SAHNE.pick(n, scene); }; cp.disabled = true; use.focus({ preventScroll: true });
      try { const e = await entry(n), l = window.SAHNE.lang(), x = e[l ? 'tr' : 'en'], S = [[l ? 'Ayrıntı' : 'Details', x.detay], [l ? 'Çevre' : 'Environment', x.cevre], [l ? 'Üslup' : 'Style', x.uslup], [l ? 'Kaçın' : 'Avoid', x.kacin]]; d.replaceChildren(...S.flatMap(([a, b]) => [el('h4', '', a), el('p', '', b)])); cp.disabled = false; cp.onclick = () => copy(S.map(z => z[0].toLocaleUpperCase(l ? 'tr' : 'en') + ':\n' + z[1]).join('\n\n')); } catch (e) { console.error(e); d.replaceChildren(el('p', '', 'Prompt açılamadı. Bağlantını kontrol edip yeniden dene.')); }
    }
    q.oninput = () => { max = 40; L.scrollTop = 0; draw(); }; w.onpointerdown = e => { if (e.target === w) close(); }; k.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); k.classList.contains('dt') ? list() : close(); } const l = [...L.querySelectorAll('.ki')], i = l.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && !k.classList.contains('dt')) { e.preventDefault(); const n = i + d; n < 0 ? q.focus() : l[Math.min(n, l.length - 1)]?.focus(); } };
    document.body.append(w); list(); if (matchMedia('(pointer:fine)').matches) q.focus();
  }
  /* çevre: görseldeki yol, çim, boş kütle ve köşeleri yer yer okuyup o konuma uygun gerçek bir çevre yazar. Sonuç projede durur */
  const WHEN = /\b(sunny|sunlit|sunlight|sunrise|sunset|morning|evening|dusk|dawn|night|spring|summer|autumn|winter|snow\w*|rain\w*|fog\w*|blossom\w*|overcast|wet)\b|(?<!\p{L})(güneş\p{L}*|gün batımı|gün doğumu|sabah\p{L}*|akşam\p{L}*|gece\p{L}*|ilkbahar\p{L}*|yazın|sonbahar\p{L}*|kışın|karlı|yağmur\p{L}*|sisli|ıslak)(?!\p{L})/iu;
  async function around(to, img, p, w, no, L, more) {
    const key = [img?.id, w.text, w.env, more.p || 0, L].join('|'); if (p?.cevre?.k === key) return p.cevre.t; if (!more.on || !img) return '';
    const base = w.lib?.[L ? 'tr' : 'en']?.cevre || '', a = await RS.ask(to, 'Mimari görselleştirmede çevre tasarlayan bir uzmansın. Görselde gerçekten gördüğün yerleşime uyarsın.', `Ekli görsel 3D modelden alındı. Ana binanın ÇEVRESİNDEKİ her şey yer tutucu: düz çim, düz yol, boş kütleler, kopya ağaçlar, boş ufuk. Bir görsel üretme modeline verilecek ÇEVRE paragrafını yaz.
Yer: ${w.text || 'belirtilmedi'}. Kullanıcının çevre notu: ${w.env || 'yok'}.${base ? '\nTemel alınacak karakter: ' + base : ''}
Kurallar:
- Görseli bölge bölge gez: ön plan, sol, sağ, binanın arkası, ufuk. Her bölgede gördüğün yer tutucunun yerine ne geleceğini konumuyla yaz (örneğin sol kenardaki boş kütle, sağdaki kavşak). Yol, kaldırım ve köşe hatları aynı kalır.
- Yer belliyse o semtte olağan olan yapı yüksekliğini, cephe ve çatı tipini, kaldırım kaplamasını, sokak ağacı türlerini ve direkleri kullan. Emin olmadığın bir şeyi o yere özgüymüş gibi yazma. Tanınan yapı, dükkân adı, tabela ve yazı ekleme.
- Somut ol: malzeme, ölçü, sayı ve uzaklık ver. "Güzel", "modern", "canlı" gibi boş sözcük kullanma.
- Ana binayı ve arabaları anlatma. İnsan ekleme. Saat, ışık, mevsim, hava ve ıslaklık yazma.
- ${L ? 'Türkçe' : 'İngilizce'}, tek paragraf, 110-170 sözcük. Yalnızca paragrafı yaz.`, [img], w.text || w.env ? 'Çevreyi görsele ve konuma göre yazıyor' : 'Çevreyi görsele göre yazıyor');
    const t = String(a || '').replace(/```\w*/g, '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?]) /).filter(x => !WHEN.test(x)).join(' '); if (t.length < 280 || t.length > 2200) return '';
    RS.db.doc('projects/' + to).update({ cevre: { k: key, t } }).catch(console.error); return t;
  }
  async function give(to, job, sc, b, more = {}) {
    const S = window.SAHNE, L = S.lang(), p = RS.P.find(x => x.id === to), n = S.names(sc), use = job === 'aksam' || job === 'doku' ? done() : model(), w = spot({ ...p, ...(more.loc ? { loc: more.loc } : {}) }), no = job === 'gunduz' || job === 'dogrudan' ? more.p || match(b, p) : 0; if (no) w.lib = await entry(no).catch(e => { console.error(e); return null; });
    w.old = ['tarihi', 'ahsap'].includes(w.lib?.tip || (b || p?.bina)?.tip); if (job === 'gunduz' || job === 'dogrudan') w.cevre = await around(to, use, p, w, no, L, more);
    let text = S.build(job, b && plan(b, L), sc, L, RS.res, w), extra = '';
    if (more.rest && RS.ai && more.on) {
      const a = await RS.ask(to, 'Mimari render promptu düzenleyen bir yardımcısın. Yalnızca istenen düzeltmeyi yap.', 'HAZIR PROMPT:\n```\n' + text + '\n```\n\nKULLANICININ EK İSTEĞİ: ' + more.rest + '\n\nPromptu bu isteğe göre düzenle. İsteğin dokunmadığı her satırı aynen bırak, dili değiştirme. Yalnızca düzenlenmiş promptun tamamını tek bir kod bloğunda ver, başka bir şey yazma.', [], 'İsteğini prompta işliyor');
      const m = a && /```[^\n]*\n([\s\S]*?)```/.exec(a)?.[1]?.trim(); if (m && m.length > text.length * .6) text = m; else extra = 'Ek isteğin prompta işlenemedi, promptun sonuna kendin ekle: ' + more.rest;
    } else if (more.rest) extra = 'Ek isteğini promptun sonuna kendin ekle: ' + more.rest;
    const head = (job === 'doku' ? 'Doku iyileştirme' : cap((n.length ? n.join(', ') : 'Gündüz').toLocaleLowerCase('tr'))) + ' promptu hazır.' + (use ? ` "${use.label}" görseliyle birlikte kullan.` : job === 'aksam' ? ' Biten gündüz sonucuna uygula.' : '');
    const end = [`Hedef araç: ${String(p?.model || window.AYAR?.model || 'Nano Banana').split(',')[0]}. ${job === 'doku' ? 'Yalnızca doku iyileşir.' : 'Önce korunacaklar, sonra yalnızca değişecekler yazıldı.'}`, extra, w.cevre ? 'Çevre bu görsele' + (w.text || w.env ? ' ve konuma' : '') + ' göre yazıldı.' : '', w.lib ? `Kütüphane ${num(no)}: ${w.lib.ad}.` : more.p ? (no ? 'Kütüphane açılamadı, genel metin kullanıldı.' : `${num(more.p)} kullanılmadı: akşam, biten gündüz görselinin üstüne uygulanıyor ve çevre aynı kalıyor.`) : '', w.text && (job === 'gunduz' || job === 'dogrudan') && 'Konum prompta girdi: ' + w.text + '.', job === 'aksam' && 'Binada tuğla, cam korkuluk ya da balkon yoksa o sözcükleri çıkar.', job === 'doku' && (L ? 'YALNIZCA BUNLARI İYİLEŞTİR' : 'IMPROVE ONLY') + ' listesinde bu binada olmayan malzeme varsa sil.', job !== 'doku' && sc.a && sc.a !== 'karsi' && 'Açı görselden farklıysa görünmeyen cepheleri model tahmin eder. Sonucu referansla karşılaştır.'].filter(Boolean).join(' ');
    await post(to, fenced(head, text, end), job === 'gunduz' || job === 'dogrudan' ? 'bina' : undefined, sc, no); RS.db.doc('projects/' + to).update({ sahne: sc }).catch(console.error);
  }
  function building(to, sc = window.SAHNE.get(), more) {
    const p = RS.P.find(x => x.id === to), b = p?.bina || {}; $('fn').hidden = true; $('fb').hidden = false; $('b_f').value = b.f || ''; $('b_m').value = b.m || ''; $('b_c').value = b.c || ''; $('b_k').checked = !!b.k;
    const show = () => { const e = plan({ f: $('b_f').value, m: $('b_m').value, c: $('b_c').value }, window.SAHNE.lang()), t = [e.f, e.m, e.c].map(x => x.trim().replace(/\s*\n\s*/g, ', ')).filter(Boolean).join('. '); $('b_o').textContent = t && 'Prompta girecek: ' + t; $('b_o').hidden = !t; };
    for (const i of ['b_f', 'b_m', 'b_c']) $(i).oninput = show; show();
    $('b_x').onclick = () => $('dn').close();
    $('fb').onsubmit = async () => { const v = { f: $('b_f').value.trim(), m: $('b_m').value.trim(), c: $('b_c').value.trim(), k: $('b_k').checked, ...Object.fromEntries(['tip', 'yer', 'uslup'].filter(n => b[n]).map(n => [n, b[n]])) }; try { await RS.db.doc('projects/' + to).update({ bina: v }); await give(to, night(sc) ? 'dogrudan' : 'gunduz', sc, v, more || {}); } catch (e) { console.error(e); RS.note('Kaydedilemedi. Yeniden dene.'); } };
    $('dn').showModal();
  }
  /* binayı görselden okur: kat, malzeme, arabalar. Sonuç projede durur, aynı görsele bir daha bakılmaz */
  async function look(to, img, L) {
    const d = L ? 'Türkçe' : 'İngilizce', a = await RS.ask(to, 'Mimari görsel okuyan bir yardımcısın. Yalnızca gerçekten gördüğünü yaz.', `Ekli SketchUp ya da 3D bina görseline bak. Yalnızca şu JSON'u döndür, başka bir şey yazma:
{"f":"kat sayısı","m":"cephedeki her malzemenin rengi ve yeri","c":["her araba için renk, marka ve model, görseldeki yeri"],"k":false,"tip":"kod","yer":"kod","uslup":"kod"}
Kurallar: f, m ve c değerlerini ${d} yaz. f örneği: ${L ? '"zemin + 5 kat"' : '"ground floor + 5 upper floors"'}. m tek satır olsun; duvar, pencere çerçevesi, korkuluk, balkon, döşeme kenarı, saçak ve çatıyı görünüyorsa yaz. Arabaları olduğu gibi say; modelden emin değilsen ${L ? '"beyaz SUV, görseldekiyle aynı tasarım"' : '"white SUV, same design as in the image"'} gibi yaz; araba yoksa c boş dizi olsun. Köşeden bakılıyorsa k true olsun. Görünmeyeni yazma.
tip, yapıya en uygun kod: ${K.tip.map(o => o[0] + '=' + o[1]).join(', ')}.
yer, çevreye en uygun kod: ${K.yer.map(o => o[0] + '=' + o[1]).join(', ')}. Görselde çevre belli değilse proje bilgisine bak, o da yoksa butik yaz.
uslup, yapıya yakışan fotoğraf: ${K.uslup.map(o => o[0] + '=' + o[1]).join(', ')}. Emin değilsen editoryal yaz.
Proje: ${RS.proj?.name || ''}. Çevre: ${RS.proj?.env || 'belirtilmedi'}. Konum: ${window.SAHNE.place(RS.proj?.loc).text || 'belirtilmedi'}.`, [img], 'Binayı görselden okuyor');
    if (a == null) return null;
    try { const j = JSON.parse(/\{[\s\S]*\}/.exec(a)[0]), one = x => String(x ?? '').replace(/\s+/g, ' ').trim(), b = { f: one(j.f), m: one(j.m), c: (Array.isArray(j.c) ? j.c : []).map(one).filter(Boolean).join('\n'), k: j.k === true, img: img.id, l: L ? 'tr' : 'en', ...Object.fromEntries(['tip', 'yer', 'uslup'].map(n => [n, one(j[n])]).filter(([n, v]) => K[n].some(o => o[0] === v))) }; if (!b.f || !b.m) throw Error('eksik'); await RS.db.doc('projects/' + to).update({ bina: b }); return b; } catch (e) { console.error(e); return undefined; }
  }
  const connected = async () => RS.ai && (!window.studyo || (await window.studyo.account.get()).ai.connected);
  /* sahne komutları: zaman, mevsim, hava ve kamera bölümlerini her zaman program kurar. İşlendiyse true */
  const pending = () => { const m = [...RS.msgs].reverse().find(x => x.role === 'claude'); return m?.act === 'konum' && m.cmd ? m : null; };
  /* konum penceresinden kaydedilince bekleyen prompt kendiliğinden hazırlanır */
  function resume(skip) { const m = pending(), to = RS.pid; if (!m || !to) return false; (async () => { if (skip) await RS.db.doc('projects/' + to).update({ konumsuz: true }); await scene(m.cmd, to, RS.proj?.loc || '', true); })().catch(e => { console.error(e); RS.note('Hazırlanamadı. Yeniden dene.'); }); return true; }
  async function scene(text, to, given = '', asked) {
    const S = window.SAHNE, x = S.parse(text), t = low(text), change = /degistir|duzelt|yerine|karsilastir|fark/.test(t); let sc = x.s, rest = x.rest, doku = x.doku;
    /* az önce konumu sorduysa gelen yazı cevaptır */
    const wait = pending(); if (wait && !x.n && !change && text.length < 600 && !/\?|\bprompt\b|^\W*(selam|merhaba)/.test(t)) {
      const no = /^\W*(yok|gec|atla|bilmiyorum|farketmez|fark etmez|bos ver|konumsuz)/.test(t); if (!no && S.place(text).bad) { await post(to, 'Bu kısa bağlantının içinde yer bilgisi yok. Adresi ya da koordinatı yaz.', 'konum', wait.sc, 0, wait.cmd); return true; }
      await RS.db.doc('projects/' + to).update(no ? { konumsuz: true } : { loc: text.trim() }); return scene(wait.cmd, to, no ? '' : text.trim(), true);
    }
    const loc = await S.adopt(to, x.loc) || given;
    if (!x.n) {
      if (change || !/prompt|hazirla|olustur/.test(t)) return false;
      sc = S.read(t, {}); doku = /doku|kalite|iyilestir/.test(t); if (!doku && !S.any(sc)) { if (!/^\W*prompt\W*(u|unu)?\W*(olustur|hazirla)?\W*$/.test(t)) return false; } rest = text.length > 70 ? text : '';
    }
    if (x.loc && !S.any(sc) && !doku && !rest && !/prompt oluştur/i.test(text)) { const w = S.place(x.loc); await post(to, w.bad ? 'Bu kısa bağlantının içinde yer bilgisi yok. Adresi ya da koordinatı yaz.' : 'Konum kaydedildi: ' + w.text + '. Sonraki promptlara girecek.'); return true; }
    const on = await connected(), more = { rest, on, loc, p: x.p };
    if (doku) { await give(to, 'doku', sc, null, more); return true; }
    await judge(to, on); const job = x.p && night(sc) && model() ? 'dogrudan' : jobOf(sc); if (job === 'aksam') { await give(to, job, sc, null, more); return true; }
    { const q = RS.P.find(y => y.id === to); if (!asked && !loc && !q?.loc && !q?.konumsuz) { await post(to, 'Bina nerede? Adresi, koordinatı ya da harita bağlantısını yaz. Komşu binaları, kaldırımı ve ağaçları o yere göre kurayım.' + (q?.env ? ` Şimdilik yalnızca "${q.env}" biliyorum.` : ''), 'konum', sc, 0, text); return true; } }
    const p = RS.P.find(y => y.id === to), ref = model() || RS.cur, L = S.lang(); let b = p?.bina;
    const good = b?.f && b.m && (!b.img || !ref || b.img === ref.id) && (!b.l || b.l === (L ? 'tr' : 'en')) && (!on || !b.img || b.tip);
    if (!good) {
      if (!on) { building(to, sc, more); return true; }
      if (!ref) { await post(to, 'Önce + ile SketchUp görselini ekle, sonra aynı komutu gönder. Görsel yoksa /bina yazıp bilgiyi kendin de girebilirsin.', undefined); return true; }
      const got = await look(to, ref, L); if (got === null) return true; if (!got) { RS.note('Bina görselden okunamadı. Bilgiyi kendin gir.'); building(to, sc, more); return true; } b = got;
    }
    await give(to, job, sc, b, more); return true;
  }
  async function keyless(text, to) {
    if (!window.studyo || (await window.studyo.account.get()).ai.connected) return false;
    await post(to, 'Bunu anahtarsız yanıtlayamam. Ayarlar, Hesaplar sayfasından Gemini, ChatGPT ya da Claude anahtarını girebilir ya da kendi Claude planınla sorabilirsin: düğmeye basınca soru, proje bilgisi ve prompt kuralları kopyalanır, Claude tarayıcıda açılır. Oraya yapıştır ve görseli ekle.\n\nZaman, mevsim, hava ve kamera simgeleriyle promptu ise burada anahtarsız hazırlıyorum.', 'claude'); return true;
  }
  /* yanıtın altındaki düğme */
  function acts(L) {
    RS_msgs().forEach((m, i) => { const d = L.children[i]; if (!m.act || !d) return; if (m.act === 'konum') { if (pending() !== m) return; const g = el('div', 'mbs'), a = el('button', 'mb', 'Konumu gir'), n = el('button', 'mb', 'Konumsuz devam et'); a.type = n.type = 'button'; a.onclick = () => window.SAHNE.konum(); n.onclick = () => { n.disabled = true; resume(true); }; g.append(a, n); d.append(g); return; } const b = el('button', 'mb', m.act === 'bina' ? 'Bina bilgisini değiştir' : "Claude'da sor"); b.type = 'button';
      b.onclick = m.act === 'bina' ? () => building(RS.pid, { ...(m.sc || {}) }, { p: m.p }) : async () => { const q = RS.msgs.slice(0, i).reverse().find(x => x.role === 'user')?.text || ''; try { await navigator.clipboard.writeText(`Mimari render hazırlıyorum. Proje: ${RS.proj?.name || ''}. Çevre: ${RS.proj?.env || 'belirtilmedi'}. Konum: ${window.SAHNE.place(RS.proj?.loc).text || 'belirtilmedi'}. Görseli ekliyorum, önce ona bak. Prompt verirsen aşağıdaki kurallara göre, sonda yazan prompt dilinde ve tek kod bloğunda ver. Açıklaman Türkçe ve kısa olsun.\n\nİSTEĞİM:\n${q}\n\nKURALLAR:\n${RS.SKILL}\n\n${window.SAHNE.rules()}`); } catch { return RS.note('Kopyalanamadı.'); } RS.note('Kopyalandı. Claude açılınca yapıştır.'); window.open('https://claude.ai/new'); };
      const g = el('div', 'mbs'); g.append(b); if (m.act === 'bina') { const z = el('button', 'mb', 'Başka prompt seç'); z.type = 'button'; z.onclick = () => library({ ...(m.sc || {}) }); g.append(z); } d.append(g); });
  }
  const RS_msgs = () => window.RS?.msgs || [];

  window.EK = { isModel, resume, palette, library, match, entry, info, keyless, scene, english, log: L => { acts(L); log(L); } };
  const kb = el('button'); kb.type = 'button'; kb.id = 'kut'; kb.title = 'Prompt kütüphanesi'; kb.setAttribute('aria-label', kb.title); kb.setAttribute('aria-haspopup', 'dialog'); kb.setAttribute('aria-expanded', 'false'); kb.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 6.500C10.300 5.200 7.500 4.700 4 5v13c3.500-.3 6.300.2 8 1.500 1.700-1.300 4.500-1.800 8-1.500V5c-3.500-.3-6.300.2-8 1.500zM12 6.500v13"/></svg>'; $('kon').after(kb); kb.onclick = () => library();
  $('ara').onclick = e => { e.stopPropagation(); palette(); }; $('ara').title = 'Ara (' + M + 'K)';
  $('msg').addEventListener('input', slash); $('msg').addEventListener('blur', slShut); addEventListener('resize', slShut);
  $('msg').addEventListener('keydown', e => { if (!sl) return; const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) slMark(si + d); else if (e.key === 'Enter' || e.key === 'Tab') slRun(si); else if (e.key === 'Escape') slShut(); else return; e.preventDefault(); e.stopImmediatePropagation(); }, true);
  zoom();
})();
