// Uji logika Arsir. Jalankan: node scripts/skd/uji.mjs
import assert from 'node:assert/strict';
import * as I from '../../public/skd/inti.js';
const r = I.acak(7), H = '2027-01-04';   // Senin
const ev = (kind, day, ans, i = 0) => ({ id: kind + day + i, kind, day, ts: Date.parse(day) + i, ans });
assert.equal(I.senin('2027-01-10'), H); assert.equal(I.senin(H), H); assert.equal(I.hari(Date.parse('2027-01-03T17:00:00Z')), H);
for (const [k, n] of [['full', 110], ['mini', 22]]) { const q = I.simulasi(k, r, new Map()); assert.equal(q.length, n); assert.equal(new Set(q).size, n); assert.ok(q.every(I.soal)); }
const d = I.drillHarian(r, [], new Map()); assert.equal(d.length, 10); assert.deepEqual(d.map(x => I.soal(x).sub), ['TWK', 'TWK', 'TWK', 'TIU', 'TIU', 'TIU', 'TIU', 'TIU', 'TKP', 'TKP']);
const s = I.soal(d[0]); assert.deepEqual(I.urutan(s, 'a').slice().sort(), [0, 1, 2, 3, 4]); assert.deepEqual(I.urutan(s, 'a'), I.urutan(s, 'a'));
assert.equal(I.skor(s, 0), 5); assert.equal(I.skor(s, 2), 0); assert.equal(I.skor(I.soal(d[9]), 0), 5); assert.equal(I.skor(I.soal(d[9]), 4), 1); assert.equal(I.skor(I.soal(d[9]), -1), 0);
// ulangan 1, 3, 7 hari
const S = [d[0], 0, 5, 20, 2], B = [d[0], 5, 5, 20, 0]; let e = [ev('drill', H, [S])];
const jt = () => I.ulangan(e).get(d[0])?.jatuh;
assert.equal(jt(), '2027-01-05'); e.push(ev('drill', '2027-01-05', [B])); assert.equal(jt(), '2027-01-08'); e.push(ev('ulangan', '2027-01-06', [B])); assert.equal(jt(), '2027-01-08');
e.push(ev('ulangan', '2027-01-08', [B])); assert.equal(jt(), '2027-01-15'); e.push(ev('ulangan', '2027-01-15', [B])); assert.equal(jt(), undefined);
e = [ev('drill', H, [S]), ev('drill', '2027-01-05', [B]), ev('drill', '2027-01-08', [S])]; assert.equal(jt(), '2027-01-09');
assert.equal(I.ulangan([ev('trik', H, [S]), ev('full', H, [[d[0], 0, 5, 0, -1]])]).size, 0);
// papan: drill kedua di hari yang sama tidak dihitung, soal ulangan tambahan (ke-11 dst.) juga tidak
const sepuluh = d.map(q => [q, 5, 5, 10, 0]); let p = I.poinMinggu([ev('drill', H, [...sepuluh, B]), ev('drill', H, sepuluh, 1), ev('trik', H, sepuluh, 2), ev('trik', H, sepuluh, 3), ev('trik', H, sepuluh, 4), ev('drill', '2027-01-11', sepuluh)], H);
assert.deepEqual([p.drill, p.trik, p.total, p.hari], [50, 20, 70, 1]);
const penuh = I.simulasi('mini', r, new Map()).map(q => [q, 5, 5, 40, 0]); const k = I.skala(ev('mini', H, penuh)); assert.deepEqual([k.TWK, k.TIU, k.TKP, k.lolos], [150, 175, 225, true]);
assert.equal(I.daftarTO([{ id: 'x', kind: 'to', day: H, ts: 1, TWK: 1, TIU: 2, TKP: 3 }, { id: 'y', kind: 'del', ref: 'x', day: H, ts: 2 }]).length, 0);
assert.equal(I.beruntun([ev('drill', '2027-01-03', [B]), ev('drill', H, [B])], '2027-01-05'), 2);
const a = I.analisis([ev('full', H, [[d[0], 0, 5, 5, 3], [d[3], 0, 5, 200, 3], [d[9], 3, 5, 50, 2], [d[8], 0, 5, 0, -1]])]); assert.deepEqual([a.n, a.cepat, a.lama, a.salah, a.sub.TKP.kosong, a.sub.TKP.salah], [3, 1, 1, 2, 1, 1]);
for (const m of [...Object.keys(I.MATERI), 'campur', 'lemah', 'TIU']) assert.ok(I.campuran(r, m, 10, new Map(), []).length >= 8, m);
assert.ok(Array.isArray(I.saran([])));
console.log('Logika aman');
