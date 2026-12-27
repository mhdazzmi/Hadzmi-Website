/* Pembaca file soal TO (teks/markdown) → paket per part. Tanpa tampilan; diuji oleh scripts/skd/uji.mjs.
   Isi soal TO TIDAK ditaruh di repo (repo ini publik): anggota menambahkannya lewat web dan disimpan di grupnya. */
import { MATERI } from './soal.js';

const SIMBOL = { times: '×', div: '÷', rightarrow: '→', to: '→', Rightarrow: '⇒', iff: '⇔', ge: '≥', geq: '≥', le: '≤', leq: '≤', ne: '≠', neq: '≠', approx: '≈', pm: '±', cdot: '·', sim: '~', circ: '°', dots: '…', ldots: '…', infty: '∞', square: '□', quad: ' ', qquad: ' ', sqrt: '√', pi: 'π', triangle: '△', angle: '∠', '%': '%' };
const PANGKAT = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', n: 'ⁿ', '-': '⁻' };
function rumus(x) {
  for (let i = 0; i < 4; i++) x = x.replace(/\\(?:text|mathbf|mathrm|textbf)\{([^{}]*)\}/g, '$1').replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '[[$1/$2]]');
  return x.replace(/\^\{?\\circ\}?/g, '°').replace(/\\([a-zA-Z]+|%)/g, (_, k) => SIMBOL[k] ?? k).replace(/\\[,;! ]/g, ' ')
    .replace(/\^\{([^{}]*)\}|\^(\w)/g, (_, a, b) => [...(a ?? b)].every(c => PANGKAT[c]) ? [...(a ?? b)].map(c => PANGKAT[c]).join('') : '^' + (a ?? b)).replace(/[{}\\]/g, '').replace(/ {2,}/g, ' ').trim();
}
const teks = s => s.replace(/\$\$([^$]+)\$\$|\$([^$\n]+)\$/g, (_, a, b) => rumus(a ?? b)).replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();

const COCOK = [   // label di file → kode materi; urutan penting
  ['TWK', /konsensus|pilar|pancasila|uud|bhinn?eka|nkri/i, 'konsensus'], ['TWK', /nasional/i, 'nasionalisme'], ['TWK', /bela/i, 'bela'], ['TWK', /integritas/i, 'integritas'], ['TWK', /bahasa/i, 'bahasa'],
  ['TIU', /matriks/i, 'matriks'], ['TIU', /ketidaksamaan|ketaksamaan/i, 'beda'], ['TIU', /figural.*analogi/i, 'analogi'], ['TIU', /figural|serial/i, 'serial'], ['TIU', /silogis/i, 'silogisme'], ['TIU', /analitis/i, 'analitis'], ['TIU', /induktif|analogi/i, 'induktif'],
  ['TIU', /kecukupan/i, 'kecukupan'], ['TIU', /kuantitatif/i, 'kuantitatif'], ['TIU', /pola|deret/i, 'deret'], ['TIU', /cerita/i, 'cerita'], ['TIU', /hitung|estimasi/i, 'berhitung'],
  ['TKP', /pelayanan/i, 'pelayanan'], ['TKP', /jejaring/i, 'jejaring'], ['TKP', /sosial/i, 'sosbud'], ['TKP', /tik|teknologi/i, 'tik'], ['TKP', /profesional/i, 'profesional'], ['TKP', /radikal/i, 'radikal']
];
const JUDUL = /^#{2,5}\s*(?:PART\s+(\w+)\s*[-–—:,]?\s*)?(TWK|TIU|TKP)\s*[-–—:,]?\s*(?:SOAL|NOMOR|NO\.?)\s*(\d+)\s*(?:[-–—:]+\s*(.+?))?\s*$/i;

/* Hasil: { nama, part: [{ part, soal: [{ sub, no, m, l, q, o, k | sk, b, g }] }], catatan: [teks] }
   k = indeks kunci (TWK/TIU), sk = skor tiap opsi (TKP), g = soal bergambar yang gambarnya harus ditambahkan sendiri */
export function bacaTO(isi, partBawaan = '1') {
  const potong = [], catatan = [], part = new Map(); let kini = null;
  for (const b of String(isi).replace(/\r\n?/g, '\n').split('\n')) {
    const j = b.match(JUDUL);
    if (j) potong.push(kini = { part: (j[1] || partBawaan).toUpperCase(), sub: j[2].toUpperCase(), no: +j[3], l: (j[4] || '').trim(), isi: [] });
    else if (/^#{1,5}\s|^-{3,}\s*$/.test(b)) kini = null; else kini?.isi.push(b);
  }
  for (const p of potong) {
    const nm = `Part ${p.part} ${p.sub} nomor ${p.no}`, s = bacaSoal(p, x => catatan.push(`${nm}: ${x}`)); if (!s) continue;
    if (!part.has(p.part)) part.set(p.part, new Map()); const m = part.get(p.part), k = p.sub + p.no; if (m.has(k)) catatan.push(`${nm}: tertulis dua kali, dipakai yang terakhir`); m.set(k, s);
  }
  const u = { TWK: 0, TIU: 1, TKP: 2 };
  return { nama: /al[\s-]?fa[iy]z/i.test(isi) ? 'Privat Al Faiz' : '', catatan, part: [...part].map(([part, m]) => ({ part, soal: [...m.values()].sort((a, b) => u[a.sub] - u[b.sub] || a.no - b.no) })) };
}
function bacaSoal(p, lapor) {
  const isi = p.isi.join('\n'), iB = isi.search(/\*\*PEMBAHASAN[^*]*\*\*/i), depan = iB < 0 ? isi : isi.slice(0, iB), hasil = depan.search(/\*\*HASIL:?\*\*/i), badan = hasil < 0 ? depan : depan.slice(0, hasil);
  const q = [], o = [], tag = [];
  for (const b of badan.replace(/\*\*SOAL:?\*\*:?[ \t]*\n?/i, '').split('\n')) {
    const x = b.match(/^\s*(?:[*-]\s+)?\*{0,2}([A-E])[.)]\*{0,2}\s+(.*)$/);
    if (x && 'ABCDE'.indexOf(x[1]) === o.length) { o.push(x[2]); tag.push(''); } else if (o.length) { if (b.trim()) o[o.length - 1] += '\n' + b.trim(); } else q.push(b);
  }
  o.forEach((x, i) => { o[i] = x.replace(/`([^`]*(?:skor|kunci|terbaik|jawaban lo|jawabanku)[^`]*)`/gi, (_, t) => { tag[i] += t + ' '; return ''; }); });
  const huruf = (isi.slice(badan.length).match(/(?:seharusnya|jawaban terbaik|jawaban benar|kunci)[ \t]*:?[ \t]*\*{0,2}[ \t]*:?[ \t]*\*{0,2}([A-E])\b/i) || [])[1];
  let k = tag.findIndex(t => /kunci|terbaik/i.test(t)); if (k < 0 && huruf) k = 'ABCDE'.indexOf(huruf);
  const s = { sub: p.sub, no: p.no, l: p.l.slice(0, 60) };
  s.m = (COCOK.find(c => c[0] === p.sub && c[1].test(p.l)) || [])[2];
  if (!s.m) { s.m = Object.keys(MATERI).find(m => MATERI[m].sub === p.sub); lapor(`materi "${p.l || 'kosong'}" tidak dikenali, dimasukkan ke ${MATERI[s.m].nama}`); }
  s.q = teks(q.join('\n').replace(/\s*\*\([^)\n]*\)\*\s*$/, '')); let tambahan = '';
  if (!o.length) { s.g = 1; s.o = [...'ABCDE'].map(x => `Gambar ${x}`); s.q = teks(s.q.replace(/\*\([^)]*\)\*/g, '')) || 'Perhatikan gambar berikut!'; }
  else if (o.length !== 5) return lapor(`opsinya ${o.length}, harus 5. Soal ini dilewati`), null; else s.o = o.map(teks);
  if (!s.q || s.o.some(x => !x)) return lapor('teks soal atau opsi kosong. Soal ini dilewati'), null;
  if (p.sub === 'TKP') {
    s.sk = tag.map(t => +(t.match(/skor\s*:?\s*([1-5])/i) || [])[1] || 0); if (k >= 0 && !s.sk.includes(5) && !s.sk[k]) s.sk[k] = 5;
    const ada = s.sk.filter(Boolean), sisa = [5, 4, 3, 2, 1].filter(x => !ada.includes(x)), kosong = s.sk.map((x, i) => x ? -1 : i).filter(i => i >= 0);
    if (new Set(ada).size !== ada.length || !s.sk.includes(5)) return lapor('skor opsinya harus 5, 4, 3, 2, 1. Soal ini dilewati'), null;
    if (kosong.length) { kosong.forEach((i, n) => { s.sk[i] = sisa[n]; }); const t = `skor opsi ${kosong.map(i => 'ABCDE'[i]).join(' dan ')} tidak tertulis di file, dipasang ${sisa.join(' dan ')} sebagai perkiraan`; lapor(t); tambahan = `\n\n> Catatan: ${t}.`; }
  } else { if (k < 0) return lapor('kunci jawabannya tidak ada. Soal ini dilewati'), null; s.k = k; }
  s.b = iB < 0 ? '' : teks(isi.slice(iB).replace(/^\*\*PEMBAHASAN[^*]*\*\*[ \t]*/i, '').replace(/\s*\((?:X jawaban|pilihan) lo\)/gi, '').replace(/\) X:/g, '):').replace(/ X:\*/g, ':*').replace(/\*\*X\*\*/g, '✗').replace(/\*\*PERLU DIDALAMI:?\*\*[ \t]*/i, '**Perlu didalami:** ').replace(/(\*\*Perlu didalami:\*\*) *\n/i, '$1 '));
  if (!s.b) lapor('tidak ada pembahasan'); s.b = (s.b || 'Pembahasan belum ditulis di file sumber.') + tambahan; return s;
}

export const FORMAT = `Tolong tulis ulang soal try out yang kukirim ke format di bawah ini, satu blok per soal, tanpa mengubah kalimat soal dan opsinya. Pakai label materi: Nasionalisme, Integritas, Bela Negara, Empat Konsensus Kebangsaan, Bahasa Indonesia; Verbal - Silogisme, Verbal - Analitis, Numerik - Berhitung, Numerik - Estimasi, Numerik - Deret, Numerik - Pola Tabel, Numerik - Pola Kotak, Numerik - Perbandingan Kuantitatif, Numerik - Kecukupan Data, Numerik - Soal Cerita, Figural - Analogi, Figural - Ketidaksamaan, Figural - Serial, Figural - Matriks; Pelayanan Publik, Jejaring Kerja, Sosial Budaya, TIK, Profesionalisme, Anti Radikalisme.

### PART 1 TWK SOAL 1 — Nasionalisme
**SOAL:**
Teks soal
* **A.** opsi
* **B.** opsi \`✓ KUNCI\`
* **C.** opsi
* **D.** opsi
* **E.** opsi
**PEMBAHASAN:**
Penjelasan

### PART 1 TKP SOAL 1 — Pelayanan Publik
**SOAL:**
Teks soal
* **A.** opsi \`(skor 3)\`
* **B.** opsi \`(skor 5)\`
* **C.** opsi \`(skor 1)\`
* **D.** opsi \`(skor 4)\`
* **E.** opsi \`(skor 2)\`
**PEMBAHASAN:**
Penjelasan

Untuk soal bergambar, tulis tanpa opsi dan tambahkan baris "**HASIL:** Jawaban seharusnya: **C**".`;
