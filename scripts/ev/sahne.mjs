/* Günbatımında ev: bütün geometri Three.js ile kurulur, isik.py Cycles ile ışığını hesaplar.
   node scripts/ev/sahne.mjs CIKTI_KLASORU   (npm i --no-save three gerekir) */
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import fs from 'fs';
const OUT = process.argv[2] || '.', parts = {}, inst = [];
let seed = 7; const R = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const v = seed / 2147483647; return b === undefined ? v * a : a + v * (b - a); };
const add = (mat, g) => { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k); (parts[mat] ||= []).push(g); return g; };
const box = (mat, x0, x1, y0, y1, z0, z1) => add(mat, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
const cyl = (mat, x, y0, y1, z, r, r2 = r, n = 24) => add(mat, new T.CylinderGeometry(r2, r, y1 - y0, n).translate(x, (y0 + y1) / 2, z));
const ball = (mat, x, y, z, r, n = 24) => add(mat, new T.SphereGeometry(r, n, n / 2).translate(x, y, z));
/* yumuşak kenarlı kutu: minder, yatak */
const soft = (mat, x0, x1, y0, y1, z0, z1, r = .06) => { const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = new T.BoxGeometry(w, h, d, 10, 6, 10), p = g.attributes.position, v = new T.Vector3(), c = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(Math.max(-w / 2 + r, Math.min(w / 2 - r, v.x)), Math.max(-h / 2 + r, Math.min(h / 2 - r, v.y)), Math.max(-d / 2 + r, Math.min(d / 2 - r, v.z))); const o = v.clone().sub(c); if (o.length() > 0) o.setLength(r); v.copy(c).add(o); p.setXYZ(i, v.x, v.y, v.z); } add(mat, g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); };

/* ---- zemin ---- */
const pool = { x0: -7.5, x1: 5.5, z0: 6.6, z1: 11.4 };
box('taszemin', -9, 12, -.3, 0, -7, pool.z0 - .35); box('taszemin', -9, pool.x0 - .35, -.3, 0, pool.z0 - .35, 12.6); box('taszemin', pool.x1 + .35, 12, -.3, 0, pool.z0 - .35, 12.6); box('taszemin', pool.x0 - .35, pool.x1 + .35, -.3, 0, pool.z1 + .35, 12.6);
box('bordur', pool.x0 - .35, pool.x1 + .35, -.3, .02, pool.z0 - .35, pool.z0); box('bordur', pool.x0 - .35, pool.x1 + .35, -.3, .02, pool.z1, pool.z1 + .35); box('bordur', pool.x0 - .35, pool.x0, -.3, .02, pool.z0, pool.z1); box('bordur', pool.x1, pool.x1 + .35, -.3, .02, pool.z0, pool.z1);
box('havuz', pool.x0 - .1, pool.x1 + .1, -1.7, -1.6, pool.z0, pool.z1); box('havuz', pool.x0 - .2, pool.x0, -1.7, -.02, pool.z0, pool.z1); box('havuz', pool.x1, pool.x1 + .2, -1.7, -.02, pool.z0, pool.z1); box('havuz', pool.x0, pool.x1, -1.7, -.02, pool.z0 - .2, pool.z0); box('havuz', pool.x0, pool.x1, -1.7, -.02, pool.z1, pool.z1 + .2);
{ const g = new T.PlaneGeometry(pool.x1 - pool.x0, pool.z1 - pool.z0, 2, 2).rotateX(-Math.PI / 2).translate((pool.x0 + pool.x1) / 2, -.045, (pool.z0 + pool.z1) / 2); add('su', g); }
{ const hole = (x, z) => x > -9 && x < 12 && z > -7 && z < 12.6, g = new T.PlaneGeometry(240, 200, 240, 200).rotateX(-Math.PI / 2).translate(0, 0, -50).toNonIndexed(), p = g.attributes.position, o = []; const h = (x, z) => { const d = Math.max(0, -z - 12); return -.03 + d * .035 + Math.sin(x * .07 + z * .05) * Math.min(1, d / 20) * .8; }; for (let i = 0; i < p.count; i += 3) { const t = [0, 1, 2].map(k => [p.getX(i + k), p.getZ(i + k)]); if (t.every(([x, z]) => hole(x, z))) continue; for (const [x, z] of t) o.push(x, h(x, z), z); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(o, 3)); add('cim', q); globalThis.zemin = h; }

/* ---- ev ---- */
box('beton', -6.6, 7, -.02, .02, -6, 2.05); box('parke', -6, 7, .02, .045, -5.9, 1.95);
box('tas', -6.75, -6.3, 0, 3.05, -6.4, 3.4);                       /* sol taş duvar */
box('siva', -6.3, 7, 0, 3.05, -6.3, -6); box('siva', 6.85, 7.15, 0, 3.05, -6.3, 2.1);
box('siva', -7.4, -2.5, 3.05, 3.42, -6.8, 3.9); box('ahsap', -7.3, -2.5, 3.02, 3.05, -6.7, 3.8); box('metal', -7.43, -2.5, 3.42, 3.47, -6.83, 3.93); /* alçak çatı */
box('tas', -3.15, -2.5, 0, 7.55, -3.6, -1.2); box('metal', -3.2, -2.45, 7.55, 7.62, -3.65, -1.15);  /* baca */
box('siva', -2.5, 10.2, 3.05, 3.42, -6.8, 3.9); box('ahsap', -2.4, 10.1, 3.02, 3.05, -6.7, 3.8);  /* üst kat döşemesi */
box('siva', -2.5, 10.2, 6.5, 6.88, -6.8, 3.9); box('ahsap', -2.15, 9.85, 6.47, 6.5, 2.3, 3.8); box('metal', -2.53, 10.23, 6.88, 6.93, -6.83, 3.93);
box('siva', -2.5, -2.15, 3.42, 6.5, -6.8, 3.9); box('siva', 9.85, 10.2, 3.42, 6.5, -6.8, 3.9); box('siva', -2.15, 9.85, 3.42, 6.5, -6.8, -6.5); box('parke', -2.15, 9.85, 3.42, 3.45, -6.5, 3.6); box('tavan', -2.15, 9.85, 6.44, 6.47, -6.5, 2.3); box('tavan', -6.3, 6.85, 2.99, 3.02, -6, 2);
box('metal', 9.5, 9.64, 0, 3.05, 3.3, 3.44); box('metal', 9.5, 9.64, 0, 3.05, -5.4, -5.26);
/* ahşap kaplama ve kapı */
for (let x = 3.7; x < 6.9; x += .14) box('ahsapdik', x, x + .125, 0, 3.02, 1.98, 2.06 + R(.006));
box('ahsap', 4.7, 5.75, .03, 2.65, 2.07, 2.12); box('metal', 4.62, 4.7, 0, 2.72, 2.04, 2.15); box('metal', 5.75, 5.83, 0, 2.72, 2.04, 2.15); box('metal', 4.62, 5.83, 2.65, 2.73, 2.04, 2.15); box('metal', 5.6, 5.64, .8, 2.1, 2.14, 2.2);
/* camlar: ince metal çerçeve, çok az farklı eğim */
const glaze = (x0, x1, y0, y1, z, n) => { const w = (x1 - x0) / n, f = .045; box('metal', x0, x1, y0, y0 + f, z - .05, z + .05); box('metal', x0, x1, y1 - f, y1, z - .05, z + .05); for (let i = 0; i <= n; i++) box('metal', x0 + i * w - f / 2, x0 + i * w + f / 2, y0, y1, z - .05, z + .05); for (let i = 0; i < n; i++) add('cam', new T.PlaneGeometry(w - f, y1 - y0 - f * 2).rotateY(R(-.004, .004)).rotateX(R(-.003, .003)).translate(x0 + (i + .5) * w, (y0 + y1) / 2, z)); };
glaze(-6.3, 3.7, .02, 3.0, 2, 5); glaze(-2.15, 6.1, 3.45, 6.45, 2.3, 4); box('siva', 6.1, 9.85, 3.42, 6.5, 2.2, 2.4);
/* sağ üstte ahşap güneş kırıcı */
for (let x = 6.15; x < 9.8; x += .115) box('ahsapdik', x, x + .05, 3.5, 6.44, 3.42, 3.56); box('metal', 6.1, 9.85, 3.42, 3.5, 3.4, 3.58); box('metal', 6.1, 9.85, 6.42, 6.5, 3.4, 3.58);
/* cam korkuluk */
for (let i = 0; i < 5; i++) { const x = -2.12 + i * 1.64; box('korkuluk', x + .015, x + 1.625, 3.45, 4.45, 3.7, 3.715); } box('metal', -2.15, 6.1, 3.42, 3.5, 3.67, 3.745);
/* perdeler */
const curtain = (x0, x1, y0, y1, z) => { const n = 90, g = new T.PlaneGeometry(x1 - x0, y1 - y0, n, 1).translate((x0 + x1) / 2, (y0 + y1) / 2, z), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, z + Math.sin((p.getX(i) - x0) * 42) * .045 + Math.sin((p.getX(i) - x0) * 17) * .02); add('perde', g); };
curtain(-6.2, -5.3, .05, 2.98, 1.75); curtain(2.9, 3.6, .05, 2.98, 1.75); curtain(-2.1, -1.2, 3.46, 6.43, 2.05); curtain(4.9, 6.05, 3.46, 6.43, 2.05);
/* salon */
soft('kumas', -5.6, -2.9, .15, .48, -3.2, -2.2); soft('kumas', -5.6, -2.9, .3, .88, -3.5, -3.15); soft('kumas', -5.95, -5.55, .15, .7, -3.5, -.6); soft('kumas', -5.6, -4.7, .15, .48, -2.2, -.6); for (const [x, m] of [[-5.2, 'minder'], [-4.3, 'kumas2'], [-3.3, 'minder']]) soft(m, x - .25, x + .25, .47, .9, -3.12, -2.95, .07);
box('hali', -5.4, -1.6, .045, .06, -2.6, .7); cyl('ahsap', -3.2, .06, .38, -.9, .5); cyl('seramik', -3.2, .38, .55, -.9, .07, .1); box('siyah', -3.05, -3.0, .5, 2.2, -1.15, -.0);
box('ahsap', -5.9, -3.3, .5, .55, -5.95, -5.55); for (let k = 0; k < 4; k++) box('ahsap', -5.9, -3.3, 1.1 + k * .45, 1.13 + k * .45, -5.95, -5.65); for (let k = 0; k < 4; k++) for (let x = -5.85; x < -3.4;) { const w = R(.025, .07); if (R() > .25) box(['kitap1', 'kitap2', 'kitap3'][Math.floor(R(3))], x, x + w, 1.13 + k * .45, 1.13 + k * .45 + R(.2, .34), -5.92, -5.72); x += w + (R() > .9 ? .3 : .004); }
cyl('siyah', -2.0, .045, .07, -3.9, .16); cyl('siyah', -2.0, .07, 1.6, -3.9, .012); cyl('abajur', -2.0, 1.55, 1.85, -3.9, .24, .17);
/* yemek ve mutfak */
box('ahsap', -.6, 2.0, .72, .77, -1.6, -.6); for (const x of [-.4, 1.8]) box('siyah', x - .03, x + .03, .045, .72, -1.5, -.7); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const x = -.2 + i * .9, z = -1.1 + s * .8; soft('kumas2', x - .22, x + .22, .42, .48, z - .22, z + .22, .025); soft('kumas2', x - .22, x + .22, .5, .86, z + s * .2 - .02, z + s * .2 + .03, .02); for (const a of [-1, 1]) for (const b of [-1, 1]) box('siyah', x + a * .19 - .01, x + a * .19 + .01, .045, .43, z + b * .18 - .01, z + b * .18 + .01); }
for (let i = 0; i < 3; i++) { const x = -.1 + i * .8; cyl('siyah', x, 1.9, 3.0, -1.1, .006); cyl('sarkit', x, 1.68, 1.9, -1.1, .15, .04); ball('ampul', x, 1.7, -1.1, .055); } cyl('seramik', .7, .77, 1.02, -1.1, .06, .09); for (let i = 0; i < 26; i++) { const a = R(6.28), r = R(.05, .22); ball('yaprakic', .7 + Math.cos(a) * r, R(1.05, 1.4), -1.1 + Math.sin(a) * r, R(.03, .055), 8); }
box('ahsap', .2, 6.7, .045, .9, -5.95, -5.35); box('tezgah', .2, 6.7, .9, .94, -5.97, -5.3); box('ahsap', .2, 6.7, 1.6, 2.7, -5.95, -5.6); box('tezgah', .2, 6.7, .94, 1.6, -5.98, -5.95); box('beyaz', 1.0, 4.2, .045, .9, -4.1, -3.2); box('tezgah', .95, 4.25, .9, .95, -4.15, -3.15);
/* tablolar */
box('beyaz', -.9, -.86, 0, 3, -6, -3.4); box('tablo', -2.3, -1.1, 1.0, 2.5, -5.98, -5.93);
/* üst kat: yatak odası */
box('siva', 2.6, 2.75, 3.45, 6.44, -6.5, 1.2); soft('ahsap', -.9, 1.3, 3.55, 3.75, -4.6, -2.4, .02); soft('beyazkumas', -.85, 1.25, 3.72, 4.05, -4.5, -2.4, .09); soft('kumas2', -.87, 1.27, 3.95, 4.1, -3.4, -2.38, .07); box('ahsap', -1.9, 2.3, 3.5, 4.75, -6.45, -6.35); for (const x of [-.45, .65]) soft('beyazkumas', x - .35, x + .35, 4.02, 4.25, -4.55, -4.2, .1); for (const x of [-1.35, 1.75]) { box('ahsap', x - .22, x + .22, 3.45, 3.9, -4.6, -4.2); cyl('abajur', x, 4.12, 4.36, -4.4, .15, .11); cyl('seramik', x, 3.9, 4.12, -4.4, .06, .03); }
box('ahsap', 3.6, 5.8, 4.15, 4.2, -3.2, -2.4); box('siyah', 3.65, 3.7, 3.45, 4.15, -3.1, -2.5); box('siyah', 5.7, 5.75, 3.45, 4.15, -3.1, -2.5); box('tablo2', 3.5, 5.6, 4.6, 5.8, -6.48, -6.42); cyl('siyah', 4.7, 5.5, 6.44, -2.8, .006); ball('kure', 4.7, 5.35, -2.8, .2);
/* teras mobilyası */
for (const x of [7.6, 9.2]) { box('ahsap', x - .36, x + .36, .28, .33, 6.9, 8.9); for (const [a, b] of [[-.3, 7], [.3, 7], [-.3, 8.75], [.3, 8.75]]) box('ahsap', x + a - .03, x + a + .03, 0, .28, b - .03, b + .03); soft('beyazkumas', x - .33, x + .33, .33, .43, 7.55, 8.9, .04); const g = new T.BoxGeometry(.66, .1, .85, 6, 2, 6).translate(0, 0, -.42).rotateX(.62).translate(x, .4, 7.56); add('beyazkumas', g); } cyl('beton', 8.4, 0, .38, 7.9, .2);
soft('kumas', 7.7, 9.3, .12, .42, -1.2, -.3); soft('kumas', 7.7, 9.3, .3, .8, -1.5, -1.15); box('ahsap', 7.9, 9.1, .25, .3, .3, 1.0); box('siyah', 7.95, 8.0, 0, .25, .35, .95); box('siyah', 9.0, 9.05, 0, .25, .35, .95);
for (const [x, z, s] of [[-5.9, 4.6, 1], [6.4, 3.0, .85], [10.9, 5.4, 1.1]]) cyl('saksi', x, 0, .62 * s, z, .24 * s, .33 * s, 40);
/* basamak taşları */
for (let i = 0; i < 7; i++) box('bordur', -10.4 - i * .85, -9.75 - i * .85, -.05, .02, 3.2 + i * .28, 4.5 + i * .28);

/* ---- bitkiler: tek örnek üretilir, matrislerle çoğaltılır ---- */
const geo = a => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(a, 3)); return g; }, tub = (o, a, b, r0, r1, n = 6) => { const d = b.clone().sub(a).normalize(), u = new T.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), v = d.clone().cross(u), p = (c, r, t) => c.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(v, Math.sin(t) * r); for (let i = 0; i < n; i++) { const t = i / n * 6.2832, s = (i + 1) / n * 6.2832, A = p(a, r0, t), B = p(a, r0, s), C = p(b, r1, s), D = p(b, r1, t); for (const q of [A, B, C, A, C, D]) o.push(q.x, q.y, q.z); } };
const leaf = (o, c, L, W) => { const d = new T.Vector3(R(-1, 1), R(-.7, .9), R(-1, 1)).normalize(), u = new T.Vector3(R(-1, 1), R(-1, 1), R(-1, 1)).cross(d).normalize(), n = d.clone().cross(u), m = c.clone().addScaledVector(d, L * .45), t = c.clone().addScaledVector(d, L).addScaledVector(n, L * .12), a = m.clone().addScaledVector(u, W), b = m.clone().addScaledVector(u, -W); for (const q of [c, a, t, c, t, b]) o.push(q.x, q.y, q.z); };
function tree({ h, trunk, spread, levels, leaves, L, W, stems = 1, lift = .55 }) {
  const wood = [], lf = []; const grow = (p, d, len, r, k) => { let a = p.clone(), dir = d.clone(); const n = 4; for (let i = 0; i < n; i++) { dir.add(new T.Vector3(R(-.16, .16), R(-.05, .12), R(-.16, .16))).normalize(); const b = a.clone().addScaledVector(dir, len / n), r1 = r * (1 - .32 * (i + 1) / n); tub(wood, a, b, r * (1 - .32 * i / n), r1, k > 1 ? 9 : 5); if (k < levels && (k > 0 || i > 1)) for (let j = 0; j < (i === n - 1 ? 2 : 1); j++) { const s = dir.clone().add(new T.Vector3(R(-1, 1) * spread, R(-.2, .6), R(-1, 1) * spread)).normalize(); grow(b, s, len * R(.6, .82), r1 * .62, k + 1); } if (k >= levels - 1) for (let q = 0; q < leaves; q++) leaf(lf, a.clone().lerp(b, R()).add(new T.Vector3(R(-1, 1), R(-1, 1), R(-1, 1)).multiplyScalar(.13)), L * R(.7, 1.2), W); a = b; } };
  for (let s = 0; s < stems; s++) { const a = s / stems * 6.28; grow(new T.Vector3(stems > 1 ? Math.cos(a) * .12 : 0, -.1, stems > 1 ? Math.sin(a) * .12 : 0), new T.Vector3(stems > 1 ? Math.cos(a) * .35 : R(-.06, .06), 1, stems > 1 ? Math.sin(a) * .35 : R(-.06, .06)).normalize(), h * lift, trunk, 0); } return [geo(wood), geo(lf)];
}
const protos = {}, put = (name, mats, gs) => { protos[name] = { mats, gs, at: [] }; }, M = (x, y, z, s, r = R(6.28)) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(R(-.04, .04), r, R(-.04, .04))), new T.Vector3(s, s * R(.92, 1.08), s));
put('zeytin', ['kabuk', 'zeytin'], tree({ h: 3.6, trunk: .12, spread: .95, levels: 4, leaves: 9, L: .085, W: .012, stems: 3, lift: .42 }));
put('agacA', ['kabuk', 'yaprakA'], tree({ h: 8, trunk: .17, spread: .85, levels: 5, leaves: 7, L: .12, W: .038, lift: .4 }));
put('agacB', ['kabuk', 'yaprakB'], tree({ h: 9, trunk: .19, spread: .7, levels: 5, leaves: 7, L: .12, W: .04, lift: .42 }));
{ const lf = [], wd = []; tub(wd, new T.Vector3(0, -.1, 0), new T.Vector3(0, 8.4, 0), .1, .02); for (let i = 0; i < 52000; i++) { const t = Math.pow(R(), .8), y = .25 + t * 8.4, r = .62 * Math.pow(1 - t, .55) * Math.min(1, .5 + y * .6) * (1 + .13 * Math.sin(i % 13 * 2 + y * 3)), a = R(6.28), q = r * Math.sqrt(R(.45, 1)); leaf(lf, new T.Vector3(Math.cos(a) * q, y, Math.sin(a) * q), .1, .014); } put('servi', ['kabuk', 'servi'], [geo(wd), geo(lf)]); }
{ const o = []; for (let i = 0; i < 520; i++) { const a = R(6.28), lean = R(.12, .75), h = R(.55, 1.15); let p = new T.Vector3(Math.cos(a) * R(.1), 0, Math.sin(a) * R(.1)), w = .005, prev; const side = new T.Vector3(-Math.sin(a), 0, Math.cos(a)); for (let k = 0; k < 5; k++) { const t = (k + 1) / 5, q = new T.Vector3(p.x + Math.cos(a) * lean * h * .2 * (t * 1.7), p.y + h * .2 * (1 - t * lean * .75), p.z + Math.sin(a) * lean * h * .2 * (t * 1.7)), w1 = .005 * (1 - t); const A = p.clone().addScaledVector(side, w), B = p.clone().addScaledVector(side, -w), C = q.clone().addScaledVector(side, -w1), D = q.clone().addScaledVector(side, w1); for (const v of [A, B, C, A, C, D]) o.push(v.x, v.y, v.z); p = q; w = w1; } } put('susotu', ['susotu'], [geo(o)]); }
{ const lf = []; for (let i = 0; i < 5200; i++) { const a = R(6.28), u = R(-.25, 1), r = .5 * Math.sqrt(1 - u * u * .9) * R(.72, 1.03); leaf(lf, new T.Vector3(Math.cos(a) * r, .28 + u * .42, Math.sin(a) * r), .055, .014); } put('cali', ['cali'], [geo(lf)]); }
{ const o = []; for (let i = 0; i < 2600; i++) { const x = R(-.5, .5), z = R(-.5, .5), h = R(.025, .062), a = R(6.28), l = R(.028), w = .0021; o.push(x - Math.cos(a) * w, 0, z - Math.sin(a) * w, x + Math.cos(a) * w, 0, z + Math.sin(a) * w, x + Math.sin(a) * l, h, z - Math.cos(a) * l); } put('cimparca', ['cimot'], [geo(o)]); }
protos.zeytin.at.push(M(-10.6, 0, 1.2, 1.25), M(-5.9, .6, 4.6, .42), M(10.9, .66, 5.4, .46), M(6.4, .52, 3.0, .3));
protos.agacA.at.push(M(14.8, 0, -1.5, 1.05), M(-14.5, 0, -7, 1.15), M(19, 0, 5, .95)); protos.agacB.at.push(M(-12, 0, -13, 1.2), M(15, 0, -12, 1.25), M(4, 0, -15, 1.15), M(-19, 0, -2, 1.1));
for (let i = 0; i < 6; i++) protos.servi.at.push(M(12.4 + i * .1, 0, -4.2 - i * 1.55, R(.72, .9)));
for (let i = 0; i < 95; i++) { const x = R(-75, 75), z = R(-75, -20); protos[R() > .5 ? 'agacA' : 'agacB'].at.push(M(x, zemin(x, z) - .1, z, R(.9, 1.6))); }
for (let i = 0; i < 26; i++) protos.susotu.at.push(M(-9.5 + R(-.25, .25), 0, 5.4 + i * .28, R(.65, 1.05))); for (let i = 0; i < 16; i++) protos.susotu.at.push(M(12.45 + R(-.2, .3), 0, .6 + i * .75, R(.8, 1.2))); for (let i = 0; i < 22; i++) protos.susotu.at.push(M(-7.35 + R(-.2, .2), 0, -5.5 + i * .4, R(.6, .95)));
for (let i = 0; i < 30; i++) protos.cali.at.push(M(12.9 + R(-.3, .7), 0, -6 + i * .62, R(.7, 1.25))); for (let i = 0; i < 26; i++) protos.cali.at.push(M(-9.9 + R(-.4, .2), 0, -6.5 + i * .3, R(.55, .95))); for (let i = 0; i < 40; i++) protos.cali.at.push(M(R(-17, -10.5), 0, R(-9, .5), R(.8, 1.6)));
for (let x = -26; x < 24; x++) for (let z = -10; z < 17; z++) { if (x + .5 > -9.2 && x + .5 < 12.1 && z + .5 < 12.7 && z + .5 > -7.2) continue; protos.cimparca.at.push(M(x + .5, zemin(x + .5, z + .5) - .003, z + .5, 1, Math.floor(R(4)) * Math.PI / 2)); }

/* ---- kayıt ---- */
const chunks = []; let off = 0; const save = g => { const a = Float32Array.from(g.attributes.position.array), r = [off, a.length]; chunks.push(Buffer.from(a.buffer)); off += a.length; return r; };
const J = { parts: {}, protos: {} }; let tri = 0; for (const k in parts) { const g = parts[k].length > 1 ? mergeGeometries(parts[k]) : parts[k][0]; J.parts[k] = save(g); tri += g.attributes.position.count / 3; } for (const k in protos) { const p = protos[k]; J.protos[k] = { mats: p.mats, gs: p.gs.map(save), at: p.at.map(m => m.elements.map(v => +v.toFixed(5))) }; tri += p.gs.reduce((s, g) => s + g.attributes.position.count / 3, 0) * p.at.length; }
fs.writeFileSync(OUT + '/ev.bin', Buffer.concat(chunks)); fs.writeFileSync(OUT + '/ev.json', JSON.stringify(J)); console.log((tri / 1e6).toFixed(1) + ' milyon üçgen,', (off * 4 / 1e6).toFixed(0) + ' MB');
