// Pemeriksa bank soal & generator SKD. Jalankan: node scripts/skd/cek.mjs
import * as S from '../../public/skd/soal.js';
import { buat, PER_MATERI } from '../../public/skd/gen.js';
import { POLA_JENIS } from '../../public/skd/inti.js';
let salah = 0; const err = (...a) => { salah++; if (salah < 30) console.log('✗', ...a); };
const seen = new Set();
for (const [sub, daftar] of [['TWK', S.TWK], ['TIU', S.TIU], ['TKP', S.TKP]]) for (const x of daftar) {
  if (!S.MATERI[x.m] || S.MATERI[x.m].sub !== sub) err('kode materi salah:', x.m, '—', x.q);
  if (!x.q || !x.b) err('teks soal/pembahasan kosong:', x.q);
  if (!Array.isArray(x.o) || x.o.length !== 5 || new Set(x.o).size !== 5) err('harus 5 opsi berbeda:', x.q);
  if (seen.has(x.q)) err('soal ganda:', x.q); seen.add(x.q);
}
for (const [k, n] of [['full', { TWK: 30, TIU: 35, TKP: 45 }], ['mini', { TWK: 6, TIU: 7, TKP: 9 }]]) for (const sub in n) {
  const t = Object.values(S.MATERI).filter(m => m.sub === sub).reduce((a, m) => a + m[k], 0); if (t !== n[sub]) err(`total ${k} ${sub} = ${t}, seharusnya ${n[sub]}`);
}
if (Object.values(S.DRILL).reduce((a, b) => a + b) !== S.KONFIG.drill.soal) err('total DRILL tidak sama dengan KONFIG.drill.soal');
for (const [m, v] of Object.entries(S.MATERI)) { const n = [...S.TWK, ...S.TKP, ...S.TIU].filter(x => x.m === m).length; if (!PER_MATERI[m] && n < v.full) err(`soal ${m} kurang untuk simulasi penuh: ${n}/${v.full}`); }
const jenis = [...new Set(Object.values(PER_MATERI).flat())];
for (const j of jenis) for (let i = 0; i < 4000; i++) {
  const a = buat(j, i), t = a.o.map(x => x.svg || x);
  if (t.length !== 5 || new Set(t).size !== 5) err('opsi generator', j, i, JSON.stringify(a.o).slice(0, 200));
  if (!(a.benar >= 0 && a.benar < 5) || !S.MATERI[a.m] || /NaN|undefined|Infinity/.test(JSON.stringify(a))) err('generator', j, i, a.q, a.b);
  if (JSON.stringify(a) !== JSON.stringify(buat(j, i))) err('tidak konsisten', j, i);
}
for (const j of Object.values(POLA_JENIS).flat()) if (!jenis.includes(j)) err('jenis pola', j);
console.log(salah ? `${salah} masalah ditemukan` : `Aman: ${S.TWK.length} TWK, ${S.TIU.length} TIU tulisan tangan, ${S.TKP.length} TKP, ${jenis.length} jenis soal otomatis`);
process.exit(salah ? 1 : 0);
