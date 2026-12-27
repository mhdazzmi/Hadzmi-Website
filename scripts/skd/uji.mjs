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
const sepuluh = d.map(q => [q, 5, 5, 10, 0]); let p = I.poinMinggu([ev('drill', H, [...sepuluh, B]), ev('drill', H, sepuluh, 1), ev('materi', H, sepuluh, 2), ev('materi', H, sepuluh, 3), ev('materi', H, sepuluh, 4), ev('drill', '2027-01-11', sepuluh)], H);
assert.deepEqual([p.drill, p.latih, p.total, p.hari], [50, 20, 70, 1]);
const penuh = I.simulasi('mini', r, new Map()).map(q => [q, 5, 5, 40, 0]); const k = I.skala(ev('mini', H, penuh)); assert.deepEqual([k.TWK, k.TIU, k.TKP, k.lolos], [150, 175, 225, true]);
assert.equal(I.daftarTO([{ id: 'x', kind: 'to', day: H, ts: 1, TWK: 1, TIU: 2, TKP: 3 }, { id: 'y', kind: 'del', ref: 'x', day: H, ts: 2 }]).length, 0);
assert.equal(I.beruntun([ev('drill', '2027-01-03', [B]), ev('drill', H, [B])], '2027-01-05'), 2);
const a = I.analisis([ev('full', H, [[d[0], 0, 5, 5, 3], [d[3], 0, 5, 200, 3], [d[9], 3, 5, 50, 2], [d[8], 0, 5, 0, -1]])]); assert.deepEqual([a.n, a.cepat, a.lama, a.salah, a.sub.TKP.kosong, a.sub.TKP.salah], [3, 1, 1, 2, 1, 1]);
for (const m of [...Object.keys(I.MATERI), 'campur', 'lemah', 'TIU']) assert.ok(I.campuran(r, m, 10, new Map(), []).length >= 8, m);
assert.ok(Array.isArray(I.saran([])));
// paket TO: baca file, urutan opsi asli, skor, versi lain. Contoh di sini buatan sendiri, bukan soal TO.
import { bacaTO, FORMAT } from '../../public/skd/impor.js';
assert.equal(bacaTO(FORMAT).part[0].soal.length, 2);
const opsi = (t = []) => ['satu', 'dua', 'tiga', 'empat', 'lima'].map((x, i) => `* **${'ABCDE'[i]}.** ${x} ${t[i] || ''}`).join('\n');
const berkas = `# X\n### PART 32 TWK SOAL 3 — Nasionalisme\n**SOAL:**  \nPertanyaan?\n\n${opsi(['', '`X JAWABAN LO`', '`✓ KUNCI`'])}\n\n**HASIL:** Jawaban lo: **B** → Jawaban seharusnya: **C**\n\n**PEMBAHASAN:**\nKarena $\\frac{3}{4} \\times x^2$.\n\n---\n### PART 32 TIU SOAL 7 — Numerik - Pola Tabel\n**SOAL:**\nIsi tabel!\n| X | Y |\n| :-: | :-: |\n| 1 | 2 |\n${opsi(['`✓ KUNCI`'])}\n**PEMBAHASAN (coretan):**\nok\n### PART 32 TIU SOAL 9 — Figural - Ketidaksamaan\n**SOAL:**\nLihat *(gambar)*\n**HASIL:** Jawaban seharusnya: **D**\n### PART 32 TKP SOAL 1 — TIK\n**SOAL:**\nAnda *(TIK)*\n${opsi(['`(skor 3)`', '`(skor 5)`', '`(skor 1)`', '`(skor 4)`', '`(skor 2)`'])}\n**PEMBAHASAN:** ok\n### PART 32 TWK SOAL 4 — Integritas\n**SOAL:**\nTanpa kunci\n${opsi()}\n`;
const f = bacaTO(berkas), pt = f.part[0]; assert.deepEqual([f.part.length, pt.part, pt.soal.map(x => x.sub + x.no).join()], [1, '32', 'TWK3,TIU7,TIU9,TKP1']);
assert.deepEqual([pt.soal[0].k, pt.soal[0].o[1], pt.soal[0].b, pt.soal[2].g, pt.soal[2].k, pt.soal[3].q], [2, 'dua', 'Karena [[3/4]] × x².', 1, 3, 'Anda']); assert.ok(f.catatan.some(c => /nomor 4: kunci/.test(c)));
const idp = I.idPaket('Sumber  A', '32'); assert.equal(idp, I.idPaket('sumber a', '32')); I.pasangPaket({ id: idp, nama: 'Sumber A', part: '32', ts: 1, soal: pt.soal });
const P = I.paket(idp), T = I.soal(`t:${idp}:TKP1`); assert.equal(I.siapDikerjakan(P).length, 3); assert.equal(I.kurangGambar(P).length, 1);
assert.deepEqual(I.urutan(T, 'x').map(o => [T.o[o], I.skor(T, o)]), [['satu', 3], ['dua', 5], ['tiga', 1], ['empat', 4], ['lima', 2]]);
assert.deepEqual(I.jenisPola(I.soal(`t:${idp}:TIU7`)), ['tabelXY']); const dp = I.drillPola(P.q, 20, r, new Map()); assert.equal(dp.length, 20); assert.equal(new Set(dp).size, 20); assert.ok(dp.every(q => I.soal(q) && !q.startsWith('t:')));
assert.ok(I.campuran(r, 'campur', 50, new Map(), [], 'TWK').every(q => I.soal(q).sub === 'TWK')); assert.equal(I.punyaSkor(ev('paket', H, [[`t:${idp}:TWK3`, 5, 5, 9, 2]])), false);
// TO bareng dicicil: yang sudah dijawab dilewati, yang kosong diulang, habis = dari awal
const siap = I.siapDikerjakan(P), eb = a => [ev('bareng', H, a)];
assert.deepEqual(I.sisaBareng(P, '', []), { q: siap, sudah: 0 });
assert.deepEqual(I.sisaBareng(P, '', eb([[siap[0], 5, 5, 9, 2], [siap[1], 0, 5, 9, -1]])), { q: siap.slice(1), sudah: 1 });
assert.deepEqual(I.sisaBareng(P, '', eb(siap.map(q => [q, 5, 5, 9, 1]))), { q: siap, sudah: 0 });
// Progres dari dua perangkat: per soal menang yang terakhir diubah, sesi yang ditutup tidak hidup lagi
const { gabungSesi } = await import('../../public/skd/sesi.js');
const ha = { st: 'jalan', ts: 10, q: ['a', 'b', 'c'], pick: [1, -1, 2], ragu: [0, 0, 1], secs: [5, 0, 9], at: [10, 0, 4] }, hb = { st: 'jeda', ts: 20, q: ha.q, pick: [3, 4, 0], ragu: [0, 1, 0], secs: [2, 8, 9], at: [6, 20, 5] };
for (const g of [gabungSesi(ha, hb), gabungSesi(hb, ha)]) assert.deepEqual([g.st, g.pick, g.ragu, g.secs, g.at], ['jeda', [1, 4, 0], [0, 1, 0], [5, 8, 9], [10, 20, 5]]);
assert.equal(gabungSesi(ha, { st: 'hapus' }).st, 'hapus'); assert.equal(gabungSesi({ st: 'hapus' }, ha).st, 'hapus'); assert.equal(gabungSesi(undefined, ha), ha);
console.log('Logika aman');
