/* Pembuat soal TIU otomatis. buat(jenis, benih) selalu menghasilkan soal yang sama untuk benih yang sama,
   sehingga soal bisa dimunculkan lagi untuk ulangan dan dikerjakan bareng teman.
   Hasil: { id, m, q, o, b, benar, tetap?, tabel?, gambar? }  (o[benar] = jawaban; o bisa teks atau {svg})
   PENTING setelah web dipakai: jangan mengubah pembuat soal yang sudah ada (soal lama di riwayat ikut berubah). Tambahkan jenis baru.
   Penulisan pecahan: [[3/4]] → ditampilkan bertumpuk. */

export function acak(benih) {               // mulberry32
  let a = benih >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.int = (x, y) => x + Math.floor(r() * (y - x + 1));
  r.dari = arr => arr[Math.floor(r() * arr.length)];
  r.kocok = arr => { const o = arr.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  return r;
}
export function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

const N = n => (Math.round(n * 1000) / 1000).toLocaleString('id-ID', { maximumFractionDigits: 3 });
const Rp = n => 'Rp' + N(n);
const fpb = (a, b) => b ? fpb(b, a % b) : Math.abs(a);
const prima = (r, b) => { let a; do a = r.int(1, b - 1); while (fpb(a, b) > 1); return a; };   // pembilang untuk pecahan paling sederhana
const P = (a, b) => { const g = fpb(a, b); a /= g; b /= g; return b === 1 ? N(a) : `[[${a}/${b}]]`; };

// 5 opsi angka: benar + pengecoh yang diberikan, sisanya angka di sekitar jawaban
function opsi(r, benar, calon, f = N, langkah) {
  const out = [f(benar)], ada = new Set(out);
  const tambah = v => { if (!Number.isFinite(v) || (benar >= 0 && v < 0) || (benar > 0 && v === 0)) return; const t = f(v); if (!ada.has(t) && out.length < 5) { ada.add(t); out.push(t); } };
  r.kocok(calon).forEach(tambah);
  const s = langkah || Math.max(1, Math.round(Math.abs(benar) * 0.05));
  for (let k = 1; out.length < 5 && k < 40; k++) { tambah(benar + (r() < .5 ? k : -k) * s); }
  return out;
}

/* ---------- DERET ---------- */
function deret(r) {
  const tipe = r.int(0, 4); let d = [], next, b, calon = [];
  if (tipe === 0) {           // selisih bertambah
    let x = r.int(2, 15), s = r.int(2, 6); const k = r.int(2, 4), sel = [];
    for (let i = 0; i < 6; i++) { d.push(x); sel.push(s); x += s; s += k; }
    next = d[5] + sel[5]; calon = [d[5] + sel[4], next + k, next - 1, next + 1];
    b = `Selisihnya ${sel.slice(0, 5).map(v => '+' + v).join(', ')}, selalu bertambah ${k}. Selisih berikutnya +${sel[5]}, jadi ${d[5]} + ${sel[5]} = ${next}.`;
  } else if (tipe === 1) {    // kali lalu tambah
    let x = r.int(1, 5); const k = r.int(2, 3), c = r.int(1, 4) * (r() < .5 ? 1 : -1);
    if (x * k + c <= x) x += 5;
    for (let i = 0; i < 6; i++) { d.push(x); x = x * k + c; }
    d = d.slice(0, 5); next = d[4] * k + c; calon = [d[4] * k, d[4] * k - c, next + k, d[4] + (d[4] - d[3])];
    b = `Polanya dikali ${k} lalu ${c > 0 ? 'ditambah ' + c : 'dikurangi ' + -c}. ${d[4]} × ${k} ${c > 0 ? '+' : '−'} ${Math.abs(c)} = ${next}.`;
  } else if (tipe === 2) {    // dua deret berselang
    let x = r.int(3, 20), y = r.int(30, 60); const p = r.int(2, 7), q = r.int(2, 7);
    for (let i = 0; i < 4; i++) { d.push(x + p * i, y - q * i); }
    next = d[6]; d = d.slice(0, 6); calon = [d[5] - q, d[5] + p, next + p, next + q, next - p];
    b = `Ada dua deret berselang. Posisi ganjil: ${d[0]}, ${d[2]}, ${d[4]} (+${p}). Posisi genap: ${d[1]}, ${d[3]}, ${d[5]} (−${q}). Berikutnya posisi ganjil: ${d[4]} + ${p} = ${next}.`;
  } else if (tipe === 3) {    // operasi bergantian ×a, −b
    let x = r.int(3, 8); const a = 2, c = r.int(1, Math.min(4, x - 1));
    for (let i = 0; i < 7; i++) { d.push(x); x = i % 2 ? x - c : x * a; }
    next = d[6]; d = d.slice(0, 6); calon = [d[5] * a, d[5] + c, next - c, next + 2 * c];
    b = `Operasinya bergantian: ×${a}, −${c}, ×${a}, −${c}, … Setelah ${d[5]} giliran −${c}, jadi ${next}.`;
  } else {                    // jumlah dua suku sebelumnya
    let x = r.int(1, 6), y = r.int(2, 9); d = [x, y]; while (d.length < 7) d.push(d[d.length - 1] + d[d.length - 2]);
    next = d[6]; d = d.slice(0, 6); calon = [d[5] + (d[5] - d[4]), d[5] * 2, next + d[0], next - 1];
    b = `Setiap suku adalah jumlah dua suku sebelumnya: ${d[4]} + ${d[5]} = ${next}.`;
  }
  return { m: 'deret', q: `Angka berikutnya dari deret ${d.join(', ')}, … adalah ….`, o: opsi(r, next, calon, N, 2), b };
}

function tabel(r) {
  const k = r.int(2, 4);
  const aturan = r.dari([
    { f: (a, b) => a * b - a, t: (a, b) => `${a} × ${b} − ${a}`, n: 'kolom 1 × kolom 2 − kolom 1' },
    { f: (a, b) => a * b + b, t: (a, b) => `${a} × ${b} + ${b}`, n: 'kolom 1 × kolom 2 + kolom 2' },
    { f: (a, b) => (a + b) * k, t: (a, b) => `(${a} + ${b}) × ${k}`, n: `(kolom 1 + kolom 2) × ${k}` },
    { f: (a, b) => a * a + b, t: (a, b) => `${a}² + ${b}`, n: 'kuadrat kolom 1 + kolom 2' },
    { f: (a, b) => a * b + k, t: (a, b) => `${a} × ${b} + ${k}`, n: `kolom 1 × kolom 2 + ${k}` },
    { f: (a, b) => a * b + b + k, t: (a, b) => `${a} × ${b} + ${b} + ${k}`, n: `kolom 1 × kolom 2 + kolom 2 + ${k}` },
    { f: (a, b) => a * k + b, t: (a, b) => `${a} × ${k} + ${b}`, n: `kolom 1 × ${k} + kolom 2` }
  ]);
  const as = r.kocok([3, 4, 5, 6, 7, 8, 9]).slice(0, 3), bs = r.kocok([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
  const brs = as.map((a, i) => [a, bs[i], aturan.f(a, bs[i])]);
  const [a, b, c] = brs[2];
  return { m: 'deret', q: 'Perhatikan tabel berikut. Setiap baris memakai pola yang sama. Angka yang tepat untuk menggantikan tanda ? adalah ….',
    tabel: [brs[0], brs[1], [a, b, '?']],
    o: opsi(r, c, [a * b, (a + b) * 2, a * b + a, c + a, c - 2, c + b]),
    b: `Uji pola dari baris 1 dan 2: ${aturan.n}. Baris 1: ${aturan.t(...brs[0])} = ${brs[0][2]}. Baris 2: ${aturan.t(...brs[1])} = ${brs[1][2]}. Baris 3: ${aturan.t(a, b)} = ${c}.` };
}

/* ---------- BERHITUNG ---------- */
function pecahan(r) {
  const t = r.int(0, 2);
  if (t === 0) {
    const [b, d] = r.dari([[2, 3], [3, 4], [4, 6], [3, 5], [2, 5], [4, 5], [6, 8], [3, 8]]); const a = prima(r, b), c = prima(r, d), k = b * d / fpb(b, d);
    const x = a * k / b, y = c * k / d, tambah = r() < .6 || x === y, h = tambah ? x + y : Math.abs(x - y), [p, q] = x >= y || tambah ? [[a, b], [c, d]] : [[c, d], [a, b]];
    const calon = [[a + c, b + d], [h + 1, k], [Math.max(1, h - 1), k], [h, b * d + 1], [a * c, b * d], [h, k + 2], [h + 2, k]];
    return { m: 'berhitung', q: `Hasil dari [[${p[0]}/${p[1]}]] ${tambah ? '+' : '−'} [[${q[0]}/${q[1]}]] adalah ….`, o: opsiP(r, [h, k], calon),
      b: `Samakan penyebut menjadi ${k}: [[${p[0] * k / p[1]}/${k}]] ${tambah ? '+' : '−'} [[${q[0] * k / q[1]}/${k}]] = [[${h}/${k}]]${fpb(h, k) > 1 ? ' = ' + P(h, k) : ''}. Jangan menjumlahkan penyebutnya.` };
  }
  if (t === 1) {
    const b = r.int(3, 9), a = prima(r, b), d = r.int(3, 9), c = prima(r, d);
    return { m: 'berhitung', q: `Hasil dari [[${a}/${b}]] : [[${c}/${d}]] adalah ….`, o: opsiP(r, [a * d, b * c], [[a * c, b * d], [b * c, a * d], [a * d + 1, b * c], [a * d, b * c + 1], [a + d, b + c], [a * d + 2, b * c]]),
      b: `Pembagian pecahan = dikali kebalikannya: [[${a}/${b}]] × [[${d}/${c}]] = [[${a * d}/${b * c}]]${fpb(a * d, b * c) > 1 ? ' = ' + P(a * d, b * c) : ''}.` };
  }
  const b = r.dari([3, 4, 5, 6, 8]), a = r.int(2, b - 1), u = b * r.int(6, 15), h = u * a / b, d = r.dari([2, 4, 5]), v = d * r.int(4, 12), e = r.int(1, d - 1), h2 = v * e / d;
  return { m: 'berhitung', q: `Hasil dari [[${a}/${b}]] × ${u} + [[${e}/${d}]] × ${v} adalah ….`, o: opsi(r, h + h2, [h - h2, h + v, u / b + h2, h + h2 + b, h + h2 - d]),
    b: `Bagi dulu, baru kali. ${u} : ${b} × ${a} = ${h}. ${v} : ${d} × ${e} = ${h2}. Jumlahnya ${h + h2}.` };
}
function opsiP(r, [h, k], calon) {
  const out = [P(h, k)], ada = new Set(out);
  const t = ([a, b]) => { if (a <= 0 || b <= 0) return; const s = P(a, b); if (!ada.has(s) && out.length < 5) { ada.add(s); out.push(s); } };
  r.kocok(calon).forEach(t); for (let i = 3; out.length < 5; i++) t([h + i, k]);
  return out;
}
function persenHitung(r) {
  const t = r.int(0, 2);
  if (t === 0) { const [p, a, b] = r.dari([[25, 1, 4], [75, 3, 4], [12.5, 1, 8], [37.5, 3, 8], [20, 1, 5], [60, 3, 5], [62.5, 5, 8], [40, 2, 5], [87.5, 7, 8]]), n = b * r.int(6, 40), h = n / b * a;
    return { m: 'berhitung', q: `${N(p)}% dari ${n} adalah ….`, o: opsi(r, h, [h * 2, n / b, n - h, h + b, h - a]), b: `Ubah ke pecahan: ${N(p)}% = [[${a}/${b}]]. ${n} : ${b} × ${a} = ${h}.` }; }
  if (t === 1) { const x = r.dari([12, 16, 18, 24, 32, 36, 44, 48]), y = r.dari([25, 50, 75]), h = x * y / 100;
    return { m: 'berhitung', q: `${x}% × ${y} adalah ….`, o: opsi(r, h, [h * 10, h + 1, h + 3, h - 1.5, h * 2], N, 1), b: `Tukar posisinya: ${x}% × ${y} = ${y}% × ${x} = ${N(h)}. Persen boleh ditukar karena a% × b = b% × a.` }; }
  const naik = r.dari([10, 20, 25, 50]), turun = r.dari([10, 20, 25, 50]), h = (1 + naik / 100) * (1 - turun / 100) * 100 - 100;
  const f = v => v === 0 ? 'tetap' : `${v > 0 ? 'naik' : 'turun'} ${N(Math.abs(v))}%`;
  const out = [f(h)]; for (const c of r.kocok([naik - turun, h + 5, h - 5, -h, turun - naik, h + 2.5, h - 7.5, h + 10])) if (!out.includes(f(c)) && out.length < 5) out.push(f(c));
  return { m: 'berhitung', q: `Harga sebuah barang naik ${naik}%, lalu turun ${turun}%. Dibandingkan harga awal, harga akhirnya ….`, o: out, b: `Misalkan harga awal 100. Setelah naik: ${100 + naik}. Turun ${turun}%: ${100 + naik} × ${N(1 - turun / 100)} = ${N(100 + h)}. Jadi ${f(h)}. Persen naik dan turun tidak bisa langsung dikurangkan.` };
}
function hitungCepat(r) {
  const t = r.int(0, 3);
  if (t === 0) { const s = r.dari([50, 60, 80, 100, 40]), k = r.int(1, 9), a = s + k, b = s - k, h = a * a - b * b; return { m: 'berhitung', q: `Hasil dari ${a}² − ${b}² adalah ….`, o: opsi(r, h, [h / 2, (a - b) ** 2, h + 2 * s, h - 2 * s, h + 100]), b: `a² − b² = (a + b)(a − b) = ${a + b} × ${a - b} = ${N(h)}.` }; }
  if (t === 1) { const b = r.dari([0.15, 0.25, 0.12, 0.05, 0.4, 0.75]), h = r.dari([20, 30, 40, 50, 60, 12, 24, 36]), a = Math.round(b * h * 1000) / 1000; return { m: 'berhitung', q: `Hasil dari ${N(a)} : ${N(b)} adalah ….`, o: opsi(r, h, [h / 10, h * 10, h + 5, h - 5, h / 2]), b: `Geser koma dua angka pada keduanya: ${N(a * 100)} : ${N(b * 100)} = ${h}.` }; }
  if (t === 2) { const a = r.int(12, 48), c = r.dari([3, 4, 5, 6]), b = c * r.int(5, 15), d = r.int(2, 9), h = a + b / c * d; return { m: 'berhitung', q: `Hasil dari ${a} + ${b} : ${c} × ${d} adalah ….`, o: opsi(r, h, [(a + b) / c * d, a + b / (c * d), (a + b / c) * d, h + d, h - c].filter(Number.isInteger)), b: `Kali dan bagi dikerjakan dari kiri: ${b} : ${c} = ${b / c}, × ${d} = ${b / c * d}. Lalu ditambah ${a} = ${h}.` }; }
  const a = r.int(12, 99), b = r.dari([25, 99, 101, 50, 11]), h = a * b;
  const c = { 25: `${a} × 100 : 4`, 99: `${a} × 100 − ${a}`, 101: `${a} × 100 + ${a}`, 50: `${a} × 100 : 2`, 11: `${a} × 10 + ${a}` }[b];
  return { m: 'berhitung', q: `Hasil dari ${a} × ${b} adalah ….`, o: opsi(r, h, [h + a, h - a, h + 10, h - 10, h + 100]), b: `${c} = ${N(h)}.` };
}

/* ---------- PERBANDINGAN KUANTITATIF ---------- */
const REL = ['P > Q', 'P < Q', 'P = Q', 'P + Q = 0', 'Hubungan P dan Q tidak dapat ditentukan'];
const rel = (p, q) => Math.abs(p - q) < 1e-9 ? 2 : p > q ? 0 : 1;
function kuantitatif(r) {
  const t = r.int(0, 5); let P1, Q1, benar, b, awal = '';
  if (t === 0) { const [x, y] = [r.int(3, 9) * 5, r.int(3, 9) * 10], y2 = r() < .4 ? y : y + r.dari([-10, 10]); P1 = `${x}% dari ${y}`; Q1 = `${y2}% dari ${x}`; benar = rel(x * y, y2 * x); b = `P = ${N(x * y / 100)} dan Q = ${N(x * y2 / 100)}. Ingat a% dari b = b% dari a.`; }
  else if (t === 1) { const b1 = r.int(3, 12), a1 = r.int(1, b1 - 1), b2 = r.int(3, 12), a2 = r.int(1, b2 - 1); P1 = `[[${a1}/${b1}]]`; Q1 = `[[${a2}/${b2}]]`; benar = rel(a1 * b2, a2 * b1); b = `Kali silang: P → ${a1} × ${b2} = ${a1 * b2}; Q → ${a2} × ${b1} = ${a2 * b1}. Yang hasilnya lebih besar, nilainya lebih besar.`; }
  else if (t === 2) { const n = r.int(3, 12), lawan = r.dari([0, 1, 2]); awal = `x² = ${n * n}. `; P1 = 'x'; const v = [n, n + r.int(1, 4), -n - r.int(1, 3)][lawan]; Q1 = N(v).replace('-', '−'); benar = lawan === 0 ? 4 : lawan === 1 ? 1 : 0;
    b = `x bisa ${n} atau −${n}. ` + (lawan === 0 ? `Jika x = ${n} maka P = Q, jika x = −${n} maka P < Q. Hubungannya tidak pasti.` : `Kedua kemungkinan ${lawan === 1 ? 'lebih kecil' : 'lebih besar'} dari ${Q1}, jadi hubungannya tetap pasti.`); }
  else if (t === 3) { const x = r.int(2, 9), a = r.int(2, 6), c = r.int(1, 15), y = r.int(2, 9), d = r.int(2, 6), e = r.int(1, 15); awal = `${a}x + ${c} = ${a * x + c} dan ${d}y − ${e} = ${d * y - e}. `.replace(/= -/g, '= −'); P1 = 'x'; Q1 = 'y'; benar = rel(x, y); b = `x = ${a * x} : ${a} = ${x}. y = ${d * y} : ${d} = ${y}.`; }
  else if (t === 4) { const s = r.int(4, 12), sama = r() < .35, l = s - r.int(1, 3), p = sama ? s + (s - l) : s + r.int(1, 5); P1 = `luas persegi bersisi ${s} cm`; Q1 = `luas persegi panjang ${p} cm × ${l} cm`; benar = rel(s * s, p * l); b = `P = ${s * s} cm², Q = ${p * l} cm².`; }
  else { const a = r.int(20, 60), k = r.int(2, 9); awal = `Rata-rata x, y, dan ${a} adalah ${a + k}. `; P1 = 'rata-rata x dan y'; const pn = (3 * (a + k) - a) / 2, q = r.dari([a + k, pn, Math.ceil(pn) + 2]); Q1 = N(q); benar = rel(pn, q); b = `Jumlah tiga bilangan = 3 × ${a + k} = ${3 * (a + k)}. x + y = ${3 * (a + k) - a}, rata-ratanya ${N(pn)}. Q = ${N(q)}.`; }
  return { m: 'kuantitatif', q: `${awal}Jika P = ${P1} dan Q = ${Q1}, maka ….`, o: REL.slice(), benar, tetap: true, b };
}

/* ---------- SOAL CERITA & PERBANDINGAN ---------- */
function rasio(r) {
  const t = r.int(0, 2);
  if (t === 0) { const [a, b] = r.dari([[2, 3], [2, 5], [3, 4], [3, 5], [3, 7], [4, 5], [4, 7], [5, 7], [5, 8], [5, 9]]), k = r.int(3, 15) * 1000, sel = (b - a) * k; return { m: 'cerita', q: `Perbandingan uang Dimas dan Sari ${a} : ${b}. Selisih uang mereka ${Rp(sel)}. Jumlah uang mereka adalah ….`, o: opsi(r, (a + b) * k, [b * k, a * k, (a + b) * k + k, (a + b) * sel, (a + b + 1) * k + k], Rp, 1000), b: `Selisih ${b - a} bagian = ${Rp(sel)}, jadi 1 bagian = ${Rp(k)}. Jumlah ${a + b} bagian = ${Rp((a + b) * k)}.` }; }
  if (t === 1) { const [n1, h1, n2] = r.dari([[6, 20, 8], [8, 15, 10], [12, 10, 15], [5, 24, 8], [9, 16, 12], [4, 18, 6], [10, 12, 8], [15, 8, 12], [6, 14, 7]]), h = n1 * h1 / n2; return { m: 'cerita', q: `Pekerjaan selesai dalam ${h1} hari oleh ${n1} orang. Dengan kecepatan yang sama, ${n2} orang menyelesaikannya dalam ….`, o: opsi(r, h, [Math.round(h1 * n2 / n1), h + 1, h + 2, h - 2, h1 + (n1 - n2)], v => N(v) + ' hari', 1), b: `Berbalik nilai: orang bertambah, hari berkurang (dan sebaliknya). Total kerja ${n1} × ${h1} = ${n1 * h1} orang-hari. ${n1 * h1} : ${n2} = ${h} hari.` }; }
  const u = r.int(3, 8), c = r.int(2, 9), v = r.int(9, 20), h = c * v; return { m: 'cerita', q: `Mesin mencetak ${c * u} buku dalam ${u} menit. Dalam ${v} menit, mesin itu mencetak ….`, o: opsi(r, h, [h + c, h - c, c * u + v, h + u, h + 2 * c], x => N(x) + ' buku'), b: `Senilai: per menit ${c * u} : ${u} = ${c} buku. ${v} menit = ${v} × ${c} = ${h} buku.` };
}
function belanja(r) {
  const t = r.int(0, 2);
  if (t === 0) { const h = r.int(4, 30) * 20000, a = r.dari([10, 20, 30, 40, 50]), b = r.dari([10, 20, 25]), s = h * (1 - a / 100) * (1 - b / 100); return { m: 'cerita', q: `Tas seharga ${Rp(h)} mendapat diskon ${a}%, lalu diskon tambahan ${b}% dari harga setelah diskon. Harga yang dibayar adalah ….`, o: opsi(r, s, [h * (1 - (a + b) / 100), h * (1 - a / 100), h - s, s + 5000, s - 4000], Rp, 2000), b: `Kalikan sisanya: ${100 - a}% × ${100 - b}% = ${N((100 - a) * (100 - b) / 100)}%. ${N((100 - a) * (100 - b) / 100)}% × ${Rp(h)} = ${Rp(s)}. Diskon ganda tidak boleh dijumlahkan.` }; }
  if (t === 1) { const p = r.dari([10, 20, 25, 40, 50]), m = r.int(4, 30) * 10000, j = m * (1 + p / 100); return { m: 'cerita', q: `Pedagang menjual barang seharga ${Rp(j)} dan memperoleh untung ${p}%. Harga belinya adalah ….`, o: opsi(r, m, [j * (1 - p / 100), j - m, m + 5000, m - 5000, j + m * p / 100], Rp, 2500), b: `Harga jual = ${100 + p}% dari harga beli. Harga beli = ${Rp(j)} × [[100/${100 + p}]] = ${Rp(m)}. Persen untung dihitung dari harga beli, bukan harga jual.` }; }
  const d = r.dari([20, 25, 30, 40, 50]), aw = r.int(4, 30) * 10000, s = aw * (1 - d / 100); return { m: 'cerita', q: `Setelah diskon ${d}%, sebuah sepatu dibayar ${Rp(s)}. Harga sebelum diskon adalah ….`, o: opsi(r, aw, [s * (1 + d / 100), aw + 10000, aw - 10000, s * 2, s + d * 1000], Rp, 5000), b: `Yang dibayar ${100 - d}% dari harga awal. Harga awal = ${Rp(s)} × [[100/${100 - d}]] = ${Rp(aw)}.` };
}
function cerita(r) {
  const t = r.int(0, 4);
  if (t === 0) { const a = r.int(11, 18) * 5, b = r.int(6, 10) * 5, j = r.int(2, 4), s = (a + b) * j; return { m: 'cerita', q: `Dua mobil berangkat bersamaan dari kota yang berjarak ${N(s)} km dan saling mendekat dengan kecepatan ${a} km/jam dan ${b} km/jam. Mereka berpapasan setelah ….`, o: opsi(r, j, [j + 1, j + .5, j - .5, j + 1.5, j - 1], v => N(v) + ' jam', .5), b: `Berlawanan arah: kecepatan dijumlahkan, ${a} + ${b} = ${a + b} km/jam. ${s} : ${a + b} = ${j} jam.` }; }
  if (t === 1) { const n = r.int(4, 12), a = r.int(60, 80), k = r.int(1, 3), x = a + k * (n + 1); return { m: 'cerita', q: `Rata-rata nilai ${n} peserta adalah ${a}. Setelah satu peserta bergabung, rata-ratanya menjadi ${a + k}. Nilai peserta baru itu adalah ….`, o: opsi(r, x, [a + k, a + k * n, x + k, x - n, a + n, x + 1]), b: `Cara cepat: rata-rata baru + kenaikan × jumlah lama = ${a + k} + ${k} × ${n} = ${x}.` }; }
  if (t === 2) { const anak = r.int(5, 14), k = r.int(3, 4), n = r.int(3, 10), jml = anak * k + n + anak + n; return { m: 'cerita', q: `Umur ayah sekarang ${k} kali umur anaknya. ${n} tahun lagi jumlah umur mereka ${jml} tahun. Umur anak sekarang adalah ….`, o: opsi(r, anak, [anak + n, anak + 1, anak - 1, anak + 2, anak - 2], v => v + ' tahun', 1), b: `Jumlah umur sekarang = ${jml} − 2 × ${n} = ${jml - 2 * n}. Itu ${k + 1} bagian, jadi umur anak ${jml - 2 * n} : ${k + 1} = ${anak} tahun. Dua orang sama-sama bertambah umur, jadi dikurangi dua kali.` }; }
  if (t === 3) { const [a, b, h] = r.dari([[3, 6, 2], [6, 12, 4], [10, 15, 6], [12, 4, 3], [20, 30, 12], [4, 12, 3], [8, 24, 6], [15, 30, 10], [12, 24, 8]]); return { m: 'cerita', q: `Rina menyelesaikan arsip dalam ${a} hari dan Tono dalam ${b} hari. Jika bekerja bersama, arsip selesai dalam ….`, o: opsi(r, h, [(a + b) / 2, a + b, Math.abs(a - b), h + 1, h + 2], v => N(v) + ' hari', .5), b: `Rumus kerja bersama: (a × b) : (a + b) = ${a * b} : ${a + b} = ${h} hari. Hasilnya pasti lebih cepat daripada yang tercepat bekerja sendiri.` }; }
  const p = r.int(6, 15) * 10, n1 = r.int(2, 4) * 10, r1 = r.int(5, 9) * 10; const n2 = p - n1 > 0 ? p - n1 : 10, r2 = r1 - 10, tot = n1 * r1 + n2 * r2, avg = tot / (n1 + n2);
  const bulat = Number.isInteger(avg * 10); if (!bulat) { return belanja(r); }
  return { m: 'cerita', q: `Rata-rata nilai ${n1} peserta kelas A adalah ${r1} dan ${n2} peserta kelas B adalah ${r2}. Rata-rata gabungan kedua kelas adalah ….`, o: opsi(r, avg, [(r1 + r2) / 2, avg + 1, avg - 1, avg + 2, avg - 2], N, 1), b: `(${n1} × ${r1} + ${n2} × ${r2}) : ${n1 + n2} = ${N(tot)} : ${n1 + n2} = ${N(avg)}. Jangan langsung merata-ratakan dua rata-rata jika jumlah pesertanya berbeda.` };
}

/* ---------- SILOGISME & ANALITIS ---------- */
const TERMA = [
  ['pustakawan', 'pegawai tetap', 'penerima tunjangan'], ['peserta lomba', 'anggota koperasi', 'warga desa Mekar'], ['penari', 'seniman', 'pencinta musik'],
  ['pengrajin batik', 'pemilik usaha', 'pembayar pajak'], ['relawan', 'peserta pelatihan', 'pemegang sertifikat'], ['penyiar', 'lulusan komunikasi', 'anggota organisasi'],
  ['pendaki', 'pemegang izin masuk', 'peserta asuransi'], ['penulis', 'pembaca buku', 'pengunjung perpustakaan'], ['nelayan', 'pemilik perahu', 'anggota kelompok tani']
];
const JIKA = [
  ['hujan deras', 'jalan tergenang', 'bus terlambat'], ['anggaran disetujui', 'proyek dimulai', 'pekerja direkrut'], ['server mati', 'layanan berhenti', 'keluhan meningkat'],
  ['harga pupuk naik', 'biaya tanam naik', 'harga beras naik'], ['peserta lulus tes', 'peserta diundang wawancara', 'peserta menerima surat panggilan']
];
function silogisme(r) {
  const t = r.int(0, 5), [A, B, C] = r.dari(TERMA); let pr, o, b;
  if (t === 0) { pr = `Semua ${A} adalah ${B}. Semua ${B} adalah ${C}.`; o = [`Semua ${A} adalah ${C}.`, `Semua ${C} adalah ${A}.`, `Sebagian ${A} bukan ${C}.`, `Tidak ada ${A} yang merupakan ${C}.`, `Semua ${C} adalah ${B}.`]; b = `${B} menjadi penghubung: ${A} → ${B} → ${C}. Arahnya tidak boleh dibalik.`; }
  else if (t === 1) { pr = `Semua ${A} adalah ${B}. Tidak ada ${B} yang merupakan ${C}.`; o = [`Tidak ada ${A} yang merupakan ${C}.`, `Semua ${A} adalah ${C}.`, `Sebagian ${A} adalah ${C}.`, `Semua ${B} adalah ${A}.`, `Sebagian ${C} adalah ${B}.`]; b = `${A} berada di dalam kelompok ${B}, sedangkan ${B} terpisah total dari ${C}. Jadi ${A} juga terpisah dari ${C}.`; }
  else if (t === 2) { pr = `Sebagian ${A} adalah ${B}. Semua ${B} adalah ${C}.`; o = [`Sebagian ${A} adalah ${C}.`, `Semua ${A} adalah ${C}.`, `Tidak ada ${A} yang merupakan ${C}.`, `Semua ${C} adalah ${B}.`, `Semua ${B} adalah ${A}.`]; b = `Ada premis "sebagian", maka kesimpulannya juga "sebagian". ${A} yang termasuk ${B} pasti ${C}.`; }
  else if (t === 3) { pr = `Semua ${A} adalah ${B}. Sebagian ${C} bukan ${B}.`; o = [`Sebagian ${C} bukan ${A}.`, `Semua ${C} bukan ${A}.`, `Sebagian ${A} bukan ${B}.`, `Semua ${B} adalah ${A}.`, `Semua ${C} adalah ${A}.`]; b = `${C} yang bukan ${B} pasti bukan ${A}, sebab semua ${A} adalah ${B}. Hanya berlaku untuk "sebagian".`; }
  else { const [p, q, s] = r.dari(JIKA), K = x => x[0].toUpperCase() + x.slice(1), tak = x => 'tidak benar bahwa ' + x;
    pr = `Jika ${p}, maka ${q}. Jika ${q}, maka ${s}. `;
    if (t === 4) { pr += `Kenyataannya, ${tak(s)}.`; o = [`${K(tak(p))}.`, `${K(p)}.`, `${K(q)}.`, `${K(p)}, tetapi ${tak(q)}.`, `${K(q)}, tetapi ${tak(p)}.`]; b = `Modus tollens: jika akibat akhir tidak terjadi, penyebabnya juga tidak terjadi. Balik rantainya: bukan akibat → bukan penyebab.`; }
    else { pr += `Kenyataannya, ${p}.`; o = [`${K(q)} dan ${s}.`, `${K(q)}, tetapi ${tak(s)}.`, `${K(tak(q))}.`, `${K(s)}, tetapi ${tak(q)}.`, `${K(tak(s))}.`]; b = 'Modus ponens berantai: penyebab terjadi, maka semua akibat di rantai ikut terjadi.'; } }
  return { m: 'silogisme', q: `${pr} Kesimpulan yang tepat adalah ….`, o, b };
}
const PERM = (function p(a) { return a.length < 2 ? [a] : a.flatMap((x, i) => p([...a.slice(0, i), ...a.slice(i + 1)]).map(y => [x, ...y])); })([0, 1, 2, 3, 4]);
function analitis(r) {
  const nama = r.kocok(['Ayu', 'Bima', 'Candra', 'Dewi', 'Eka', 'Fajar', 'Gita', 'Hadi']).slice(0, 5), urut = r.dari(PERM);  // urut[pos] = orang
  const pos = i => urut.indexOf(i), semua = [];
  for (let a = 0; a < 5; a++) for (let c = 0; c < 5; c++) if (a !== c) {
    const d = pos(c) - pos(a);
    if (d === 1) semua.push({ t: `${nama[a]} tepat di depan ${nama[c]}.`, f: p => p.indexOf(c) - p.indexOf(a) === 1 });
    if (d > 0) semua.push({ t: `${nama[a]} berada di depan ${nama[c]}.`, f: p => p.indexOf(a) < p.indexOf(c) });
    if (d === 2 || (d === -2 && a < c)) semua.push({ t: `Ada tepat satu orang di antara ${nama[a]} dan ${nama[c]}.`, f: p => Math.abs(p.indexOf(a) - p.indexOf(c)) === 2 });
  }
  for (let a = 0; a < 5; a++) { const k = pos(a); if (k === 2) semua.push({ t: `${nama[a]} berada di urutan ketiga.`, f: p => p[2] === a }); if (k > 0) semua.push({ t: `${nama[a]} bukan yang paling depan.`, f: p => p[0] !== a }); if (k < 4) semua.push({ t: `${nama[a]} bukan yang paling belakang.`, f: p => p[4] !== a }); }
  let petunjuk = [], sisa = PERM;
  for (const s of r.kocok(semua)) { const n = sisa.filter(s.f); if (n.length < sisa.length) { petunjuk.push(s); sisa = n; } if (sisa.length === 1) break; }
  for (const s of petunjuk.slice()) { const lain = petunjuk.filter(x => x !== s); if (PERM.filter(p => lain.every(x => x.f(p))).length === 1) petunjuk = lain; }
  const k = r.int(0, 4), ke = ['paling depan', 'kedua dari depan', 'tepat di tengah', 'kedua dari belakang', 'paling belakang'][k];
  return { m: 'analitis', q: `Lima orang, ${nama.slice().sort().join(', ')}, mengantre dalam satu baris. ${petunjuk.map(x => x.t).join(' ')} Siapa yang berada ${ke}?`, o: [nama[urut[k]], ...r.kocok(nama.filter((_, i) => i !== urut[k]))],
    b: `Mulai dari petunjuk yang paling mengikat ("tepat", "ketiga", "tepat satu orang"), lalu uji sisanya. Satu-satunya urutan yang memenuhi semua petunjuk, dari depan: ${urut.map(i => nama[i]).join(' – ')}.` };
}

/* ---------- FIGURAL ---------- */
// s = { b: bentuk, r: rotasi (derajat), f: isi 0 kosong / 1 penuh / 2 abu, d: jumlah titik }
const BENTUK = {
  panah: 'M32 10 L46 27 H38 V48 H26 V27 H18 Z', L: 'M20 12 H31 V39 H47 V50 H20 Z', bendera: 'M20 10 H46 L38 20 L46 30 H25 V52 H20 Z', tangga: 'M16 48 V36 H27 V25 H38 V14 H49 V48 Z', sayap: 'M18 14 L48 32 L30 34 L26 52 Z'
};
const ISI = ['none', 'currentColor', 'color-mix(in srgb, currentColor 32%, transparent)'];
const titik = d => Array.from({ length: d }, (_, i) => `<circle cx="${32 + (i - (d - 1) / 2) * 9}" cy="66" r="2.9" fill="currentColor"/>`).join('');
export const glif = s => `<svg viewBox="0 0 64 74" role="img" aria-label="Gambar"><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="${BENTUK[s.b]}" fill="${ISI[s.f]}" transform="rotate(${((s.r % 360) + 360) % 360} 32 32)${s.c ? ' translate(64 0) scale(-1 1)' : ''}"/></g>${titik(s.d)}</svg>`;
const kunci = s => [s.b, ((s.r % 360) + 360) % 360, s.f, s.d].join();
function pengecoh(r, s, ubah) {
  const out = [s], ada = new Set([kunci(s)]);
  for (const u of r.kocok(ubah)) { const x = { ...s, ...u(s) }; if (x.d < 0 || x.d > 5) continue; if (!ada.has(kunci(x)) && out.length < 5) { ada.add(kunci(x)); out.push(x); } }
  return out.map(x => ({ svg: glif(x) }));
}
const UBAH = [s => ({ r: s.r + 90 }), s => ({ r: s.r - 90 }), s => ({ r: s.r + 180 }), s => ({ f: (s.f + 1) % 3 }), s => ({ f: (s.f + 2) % 3 }), s => ({ d: s.d + 1 }), s => ({ d: s.d - 1 }), s => ({ r: s.r + 90, f: (s.f + 1) % 3 }), s => ({ r: s.r + 180, d: s.d + 1 })];
const isiNama = ['kosong', 'hitam', 'abu-abu'];
const arah = d => `${Math.abs(d)}° ${d > 0 ? 'searah' : 'berlawanan arah'} jarum jam`;
function serial(r) {
  const b = r.dari(Object.keys(BENTUK)), dr = r.dari([45, 90, -45, -90, 135]), r0 = r.int(0, 3) * 90, siklus = r.dari([[0, 1], [0, 1, 2], [1, 2]]), naik = r() < .5, d0 = naik ? 0 : 4;
  const st = i => ({ b, r: r0 + dr * i, f: siklus[i % siklus.length], d: d0 + (naik ? i : -i) });
  return { m: 'serial', q: 'Gambar yang tepat untuk melanjutkan urutan berikut adalah ….', gambar: { jenis: 'deret', isi: [0, 1, 2, 3].map(i => glif(st(i))) }, o: pengecoh(r, st(4), UBAH),
    b: `Tiga hal berubah sekaligus: bentuk berputar ${arah(dr)}; isinya berulang ${siklus.map(i => isiNama[i]).join(' – ')}; titik ${naik ? 'bertambah' : 'berkurang'} satu. Periksa satu ciri dalam satu waktu untuk mencoret opsi.` };
}
function analogi(r) {
  const [b1, b2] = r.kocok(Object.keys(BENTUK)), dr = r.dari([90, -90, 180]), df = r.int(1, 2), dd = r.int(0, 2), f0 = r.int(0, 2), f1 = r.int(0, 2), d0 = r.int(0, 2);
  const T = s => ({ b: s.b, r: s.r + dr, f: (s.f + df) % 3, d: s.d + dd }), A = { b: b1, r: r.int(0, 3) * 90, f: f0, d: d0 }, C = { b: b2, r: r.int(0, 3) * 90, f: f0, d: f1 };
  const B = T(A), D = T(C);
  return { m: 'analogi', q: 'Hubungan gambar pertama dengan kedua sama dengan hubungan gambar ketiga dengan ….', gambar: { jenis: 'analogi', isi: [A, B, C].map(glif) }, o: pengecoh(r, D, UBAH),
    b: `Dari gambar 1 ke 2: ${dr === 180 ? 'berputar 180°' : 'berputar ' + arah(dr)}, isi berubah dari ${isiNama[f0]} menjadi ${isiNama[B.f]}, titik ${dd ? 'bertambah ' + dd : 'tetap'}. Terapkan perubahan yang sama pada gambar 3.` };
}
function matriks(r) {
  const bs = r.kocok(Object.keys(BENTUK)).slice(0, 3), fs = r.kocok([0, 1, 2]), dr = r.dari([90, -90, 180]), r0 = r.int(0, 3) * 90, tukar = r() < .5;
  const st = (i, j) => ({ b: bs[(i + j) % 3], r: r0 + dr * (tukar ? i : j), f: fs[tukar ? j : i], d: (tukar ? i : j) + 1 });
  const sel = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) sel.push(i === 2 && j === 2 ? null : glif(st(i, j)));
  const s = st(2, 2), lain = bs.filter(x => x !== s.b);
  return { m: 'matriks', q: 'Gambar yang tepat untuk mengisi kotak bertanda ? adalah ….', gambar: { jenis: 'matriks', isi: sel }, o: pengecoh(r, s, [...UBAH.slice(0, 7), () => ({ b: lain[0] }), () => ({ b: lain[1] })]),
    b: `Setiap baris dan kolom memuat ketiga bentuk satu kali. ${tukar ? 'Isi gambar sama dalam satu kolom; arah dan jumlah titik sama dalam satu baris' : 'Isi gambar sama dalam satu baris; arah dan jumlah titik sama dalam satu kolom'}. Kotak terakhir: isi ${isiNama[s.f]} dengan ${s.d} titik.` };
}

/* ---------- MODEL TAMBAHAN DARI CONTOH TRY OUT ---------- */
function tabelXY(r) {
  const [n, f, t] = r.dari([['kuadrat', (x, k) => x * x + k, (x, k) => `${x}² + ${k}`], ['berurutan', x => x * (x + 1), x => `${x} × ${x + 1}`], ['kelipatan', (x, k) => (k + 1) * x - 1, (x, k) => `${k + 1} × ${x} − 1`], ['kuadrat kurang', (x, k) => x * x - k, (x, k) => `${x}² − ${k}`]]);
  const k = r.int(2, 6), x0 = r.int(3, 6), d = r.int(1, 3), xs = [0, 1, 2, 3].map(i => x0 + i * d), ys = xs.map(x => f(x, k)), h = ys[3], sel = [ys[1] - ys[0], ys[2] - ys[1], ys[3] - ys[2]];
  return { m: 'deret', q: 'Tentukan nilai Y yang tepat untuk baris terakhir tabel berikut.', kepala: ['X', 'Y'], tabel: xs.map((x, i) => [x, i === 3 ? '?' : ys[i]]), o: opsi(r, h, [h - 2, h + 2, h - 4, h + 4, ys[2] + sel[1], h + d], N, 2),
    b: `Cek selisih Y: +${sel[0]}, +${sel[1]}${sel[0] === sel[1] ? ', selalu sama' : `, naik ${sel[1] - sel[0]} setiap kali`}. Berikutnya +${sel[2]}: ${ys[2]} + ${sel[2]} = ${h}. Pembuktian lewat X: ${t(xs[3], k)} = ${h}.` };
}
function kotak(r) {
  const k = r.int(3, 9), silang = r() < .6, tipe = r.int(0, 1), f = v => tipe ? v * k : v * v - k, s = v => tipe ? `${v} × ${k}` : `${v}² − ${k}`;
  const [a, b, c, d] = r.kocok([4, 5, 6, 7, 8, 9, 10, 11]).slice(0, 4), bawah = (x, y) => silang ? [f(y), f(x)] : [f(x), f(y)];
  const A = bawah(a, b), B = bawah(c, d), h = B[1], asal = silang ? c : d, lain = silang ? d : c;
  return { m: 'deret', q: 'Kotak kiri dan kanan memakai pola yang sama. Bilangan yang tepat untuk menggantikan tanda ? adalah ….', kotak: [[a, b, ...A], [c, d, B[0], '?']],
    o: opsi(r, h, [h + k, h - k, f(asal + 1), f(asal - 1), c * d, h + 2]), b: `Hubungannya ${silang ? 'menyilang' : 'lurus ke bawah'}. Kotak kiri: ${s(silang ? b : a)} = ${A[0]} dan ${s(silang ? a : b)} = ${A[1]}. Cek di kotak kanan: ${s(silang ? d : c)} = ${B[0]}, cocok. Jadi ? = ${s(asal)} = ${h}.` };
}
function estimasi(r) {
  const c = r.int(19, 62), k = r.int(12, 38), a = c * k + r.int(-2, 2), b = r.int(31, 88), x = a * b / c, h = Math.round(x / 100) * 100;
  const j = r.kocok([-600, -400, -200, 200, 400, 600].filter(v => h + v > 0)).slice(0, 4);
  return { m: 'berhitung', q: `Estimasi terdekat dari hasil [[${a} × ${b}/${c}]] adalah ….`, o: [h, ...j.map(v => h + v)].map(v => N(v)), b: `Coret dulu: ${a} mendekati ${c} × ${k} = ${c * k}, jadi ${a} : ${c} ≈ ${k}. Lalu ${k} × ${b} = ${N(k * b)}, paling dekat dengan ${N(h)}.` };
}
function campur(r) {
  const D = [['0,25', 1, 4], ['0,75', 3, 4], ['0,125', 1, 8], ['0,375', 3, 8], ['0,2', 1, 5], ['0,6', 3, 5]], [t1, a1, b1] = r.dari(D), [a2, b2] = r.dari([[2, 3], [1, 6], [5, 6], [4, 9], [3, 7]]), u = b1 * r.int(5, 14), v = b2 * r.int(2, 7), p = r.dari([[25, 4], [12.5, 8], [20, 5], [50, 2]]), w = p[1] * r.int(3, 9);
  const x = u / b1 * a1, y = v / b2 * a2, z = w / p[1], h = x + z - y;
  return { m: 'berhitung', q: `Hasil dari ${t1} × ${u} + ${N(p[0])}% × ${w} − [[${a2}/${b2}]] × ${v} adalah ….`, o: opsi(r, h, [x + z + y, x - y, h + a2, h - z - 1, h + 2]).map(t => t.replace('-', '−')), b: `${t1} = [[${a1}/${b1}]], jadi ${x}. ${N(p[0])}% = [[1/${p[1]}]], jadi ${z}. [[${a2}/${b2}]] × ${v} = ${y}. Hasilnya ${x} + ${z} − ${y} = ${N(h).replace('-', '−')}.` };
}
function pasangan(r) {
  const buatP = benar => { const [u, v] = r.dari([[4, 5], [3, 4], [5, 6], [2, 3], [5, 7], [3, 5], [7, 8]]), g = r.int(12, 42), h = r.int(4, 9) * 10, p = u * g, rr = v * g, q = v * h, s = u * h + (benar ? 0 : r.dari([-20, -10, 10, 20])); return { t: `${p} × ${q} = ${rr} × ${s}`, u, v, p, q, r: rr, s }; };
  const b = buatP(true), out = [b.t]; while (out.length < 5) { const x = buatP(false); if (x.p * x.q !== x.r * x.s && !out.includes(x.t)) out.push(x.t); }
  return { m: 'kuantitatif', q: 'Pasangan perhitungan yang menghasilkan nilai sama adalah ….', o: out, b: `Jangan dikalikan. Bandingkan rasionya: ${b.p} : ${b.r} = ${b.u} : ${b.v}, dan ${b.s} : ${b.q} = ${b.u} : ${b.v}. Rasionya sama, jadi hasil kalinya sama.` };
}
const CUKUP = ['Pernyataan (1) SAJA cukup, tetapi pernyataan (2) SAJA tidak cukup.', 'Pernyataan (2) SAJA cukup, tetapi pernyataan (1) SAJA tidak cukup.', 'DUA pernyataan BERSAMA-SAMA cukup, tetapi SATU pernyataan SAJA tidak cukup.', 'Pernyataan (1) SAJA cukup dan pernyataan (2) SAJA cukup.', 'Kedua pernyataan bersama-sama tetap tidak cukup.'];
const kunciCukup = (a, b, ab) => a && b ? 3 : a ? 0 : b ? 1 : ab ? 2 : 4;
function kecukupan(r) {
  const mau = r.int(0, 4);
  for (let coba = 0; coba < 400; coba++) { const s = r() < .5 ? cukupKerja(r) : cukupLinear(r); if (s && (s.benar === mau || coba > 380)) return s; }
  return cukupLinear(r) || kecukupan(r);
}
function cukupKerja(r) {            // jumlah orang × hari = tetap; diuji dengan mencoba semua kemungkinan n
  const [a, h, batas] = r.dari([[8, 18, 12], [6, 20, 10], [10, 12, 8], [9, 16, 12], [12, 15, 10], [8, 15, 6], [10, 18, 12], [6, 24, 9]]), W = a * h, kritis = W / batas, n0 = Math.max(2, Math.round(kritis) + r.int(-4, 6));
  const calon = [
    { t: `Regu B beranggotakan ${n0} orang.`, f: n => n === n0, k: 'n' }, { t: `Anggota Regu B ${n0 - a > 0 ? n0 - a + ' orang lebih banyak daripada' : a - n0 + ' orang lebih sedikit daripada'} Regu A.`, f: n => n === n0, k: 'n', ok: n0 !== a },
    ...[-3, 0, 3].map(g => { const z = Math.round(kritis) + g; return n0 > z ? { t: `Anggota Regu B lebih dari ${z} orang.`, f: n => n > z, k: 'p' } : { t: `Anggota Regu B kurang dari ${z + 1} orang.`, f: n => n < z + 1, k: 'p' }; }),
    { t: 'Regu B mulai bekerja dua hari setelah Regu A.', f: () => true, k: 'x' }, { t: 'Upah harian setiap petugas sama besar.', f: () => true, k: 'x' }
  ].filter(x => x.ok !== false);
  const [p, q] = r.kocok(calon); if (p.t === q.t || (p.k === 'n' && q.k === 'n' && r() < .7)) return null;
  const uji = f => { const j = new Set(); for (let n = 1; n <= 400; n++) if (f(n)) j.add(W / n <= batas); return j.size === 1 ? [...j][0] : null; };
  const u1 = uji(p.f), u2 = uji(q.f), u12 = uji(n => p.f(n) && q.f(n)), kata = u => u === null ? 'belum pasti, tidak cukup' : `jawabannya pasti "${u ? 'ya' : 'tidak'}", cukup`;
  return { m: 'kecukupan', tetap: true, q: `Regu A beranggotakan ${a} orang dan menyelesaikan pekerjaan dalam ${h} hari. Regu B mengerjakan pekerjaan yang sama banyak, dan kemampuan semua petugas sama. Apakah Regu B dapat selesai paling lama dalam ${batas} hari?\n(1) ${p.t}\n(2) ${q.t}`, o: CUKUP.slice(), benar: kunciCukup(u1 !== null, u2 !== null, u12 !== null),
    b: `Orang × hari tetap: ${a} × ${h} = ${W}. Agar selesai ≤ ${batas} hari, Regu B perlu minimal ${N(Math.ceil(kritis))} orang. (1) ${kata(u1)}. (2) ${kata(u2)}.${u1 === null && u2 === null ? ` Digabung: ${kata(u12)}.` : ''}${[u1, u2, u12].includes(false) ? ' Jawaban "tidak" yang pasti juga berarti cukup.' : ''}` };
}
function cukupLinear(r) {           // dua besaran x, y; y dicari. Pernyataan = persamaan p·x + q·y = c
  const [A, B, sat, tanya] = r.dari([['buku Rani', 'buku Dodi', 'buku', 'Berapa banyak buku Dodi?'], ['kursi di ruang A', 'kursi di ruang B', 'kursi', 'Berapa banyak kursi di ruang B?'], ['surat yang diproses Sita', 'surat yang diproses Bayu', 'surat', 'Berapa surat yang diproses Bayu?']]);
  const y = r.int(4, 15), m = r.int(2, 4), x = r() < .4 ? y * m : y + r.int(2, 12);
  const calon = [{ t: `Jumlah ${A} dan ${B} adalah ${x + y}.`, e: [1, 1] }, { t: `Selisih keduanya ${x - y} ${sat}, dan ${A} lebih banyak.`, e: [1, -1] }, { t: `Banyak ${A} adalah ${x}.`, e: [1, 0] }, { t: `Dua kali banyak ${B} adalah ${2 * y}.`, e: [0, 2] }, { t: `Banyak ${A} lebih dari ${x - r.int(1, 3)}.`, e: [0, 0] }, { t: `Dua kali jumlah ${A} dan ${B} adalah ${2 * (x + y)}.`, e: [2, 2] }];
  if (x === y * m) calon.push({ t: `Banyak ${A} adalah ${m} kali banyak ${B}.`, e: [1, -m] });
  const [p, q] = r.kocok(calon), c1 = !p.e[0] && !!p.e[1], c2 = !q.e[0] && !!q.e[1], c12 = c1 || c2 || p.e[0] * q.e[1] - p.e[1] * q.e[0] !== 0;
  const kata = (c, e) => c ? `langsung memberi ${B} = ${y}, cukup` : e[0] && e[1] ? 'dua hal belum diketahui dalam satu persamaan, tidak cukup' : e[0] ? `hanya memberi tahu ${A}, tidak cukup` : 'bukan nilai pasti, tidak cukup';
  return { m: 'kecukupan', tetap: true, q: `${tanya}\n(1) ${p.t}\n(2) ${q.t}`, o: CUKUP.slice(), benar: kunciCukup(c1, c2, c12), b: `(1) ${kata(c1, p.e)}. (2) ${kata(c2, q.e)}.${c1 || c2 ? '' : c12 ? ` Digabung ada dua persamaan berbeda untuk dua hal, jadi ${B} = ${y}, cukup.` : ' Digabung pun tidak ada informasi baru yang memastikan jawabannya.'} Uji satu per satu dulu, baru gabungkan.` };
}
function tabelSyarat(r) {
  const L = ['Ari', 'Bagas', 'Damar'], W = ['Citra', 'Elsa', 'Fitri'];
  for (;;) { const s1 = r.int(82, 87), sl = r.int(84, 88), sp = r.int(84, 89); if (sl === sp) continue;
    const d = r.kocok([...L.map(n => [n, 'L']), ...W.map(n => [n, 'P'])]).slice(0, 5).map(([n, g]) => [n, g, s1 + r.int(-3, 5), (g === 'L' ? sl : sp) + r.int(-3, 4)]);
    const ok = d.filter(x => x[2] >= s1 && x[3] >= (x[1] === 'L' ? sl : sp)); if (ok.length !== 1 || d.filter(x => x[2] < s1).length < 2) continue;
    return { m: 'cerita', q: `Peserta lolos jika nilai Administrasi minimal ${s1} untuk semua, dan nilai Komunikasi minimal ${sl} bagi laki-laki (L) atau ${sp} bagi perempuan (P). Peserta yang lolos adalah ….`, kepala: ['Nama', 'L/P', 'Adm.', 'Kom.'], tabel: d, o: [ok[0][0], ...d.filter(x => x !== ok[0]).map(x => x[0])],
      b: `Pakai syarat yang berlaku untuk semua dulu. Administrasi di bawah ${s1} gugur: ${d.filter(x => x[2] < s1).map(x => x[0]).join(', ')}. ${d.filter(x => x[2] >= s1 && x !== ok[0]).map(x => `${x[0]} gugur di Komunikasi (${x[3]} < ${x[1] === 'L' ? sl : sp})`).join('; ')}${d.some(x => x[2] >= s1 && x !== ok[0]) ? '. ' : ''}Tersisa ${ok[0][0]}.` }; }
}
function tukar(r) {
  const n = r.kocok(['Ani', 'Beni', 'Cici', 'Doni', 'Euis']), peg = n.map((_, i) => i), langkah = []; let akhir = -1;
  while (langkah.length < 3) { const [a, b] = r.kocok([0, 1, 2, 3, 4]); const k = [a, b].sort().join(); if (k === akhir) continue; akhir = k; [peg[a], peg[b]] = [peg[b], peg[a]]; langkah.push([a, b, peg.slice()]); }
  const x = r.dari(langkah[2].slice(0, 2)), h = n[peg[x]];
  return { m: 'analitis', q: `${n.slice().sort().join(', ')} masing-masing membawa satu kado. ${n[langkah[0][0]]} bertukar kado dengan ${n[langkah[0][1]]}. Lalu ${n[langkah[1][0]]} menukar kado yang dipegangnya dengan ${n[langkah[1][1]]}. Terakhir, ${n[langkah[2][0]]} menukar kado yang dipegangnya dengan ${n[langkah[2][1]]}. Kado yang kini dipegang ${n[x]} awalnya milik ….`, o: [h, ...n.filter(v => v !== h)],
    b: `Catat pemegang kado setiap selesai satu pertukaran. ${langkah.map(([a, b, p], i) => `Langkah ${i + 1}: ${n[a]} memegang kado ${n[p[a]]}, ${n[b]} memegang kado ${n[p[b]]}`).join('. ')}. Jadi ${n[x]} memegang kado ${h}.` };
}
function silogismeDua(r) {
  const [A, B, C] = r.dari(TERMA);
  if (r() < .35) return { m: 'silogisme', q: `Tidak semua ${A} adalah ${B}. Semua ${C} adalah ${B}. Kesimpulan yang tepat adalah ….`, o: [`Sebagian ${A} bukan ${C}.`, `Sebagian ${A} adalah ${C}.`, `Semua ${B} adalah ${C}.`, `Semua ${C} adalah ${A}.`, `Tidak ada ${A} yang merupakan ${B}.`], b: `"Tidak semua" berarti ada ${A} yang bukan ${B}. Semua ${C} adalah ${B}, jadi yang bukan ${B} pasti bukan ${C}. "Sebagian ${A} adalah ${C}" tidak pasti, karena bisa saja tidak ada.` };
  const K = r.kocok([[`Semua ${A} adalah ${C}.`, 1], [`Semua yang bukan ${C} pasti bukan ${A}.`, 1], [`Semua ${C} adalah ${A}.`, 0], [`Semua yang bukan ${A} pasti bukan ${C}.`, 0], [`Semua ${C} adalah ${B}.`, 0]]), [p, q] = K;
  return { m: 'silogisme', tetap: true, q: `Semua ${A} adalah ${B}. Semua ${B} adalah ${C}.\nKesimpulan:\n(1) ${p[0]}\n(2) ${q[0]}`, o: ['Hanya kesimpulan (1) yang tepat.', 'Hanya kesimpulan (2) yang tepat.', 'Kesimpulan (1) dan (2) keduanya tepat.', 'Kesimpulan (1) dan (2) keduanya tidak dapat disimpulkan.', 'Kedua premis saling bertentangan.'], benar: p[1] && q[1] ? 2 : p[1] ? 0 : q[1] ? 1 : 3,
    b: `Rantainya ${A} → ${B} → ${C}. Yang pasti hanya arah maju (${A} → ${C}) dan kontraposisinya (bukan ${C} → bukan ${A}). (1) ${p[1] ? 'tepat' : 'membalik arah panah, tidak pasti'}. (2) ${q[1] ? 'tepat' : 'membalik arah panah, tidak pasti'}.` };
}
function beda(r) {
  const S = Object.keys(BENTUK), t = r.int(0, 2), rot = r.kocok([0, 45, 90, 135, 180, 225, 270, 315]); let isi, b;
  if (t === 0) { const s = r.dari(['L', 'bendera']), f = r.int(0, 2); isi = [0, 1, 2, 3, 4].map(i => ({ b: s, r: rot[i], f, d: 0, c: i === 0 })); b = 'Empat gambar adalah bentuk yang sama dan hanya diputar. Satu gambar tercermin, sehingga tidak bisa ditumpuk dengan yang lain walaupun diputar.'; }
  else if (t === 1) { const d = r.int(2, 4), x = d + r.dari([-1, 1]), f = r.int(0, 2); isi = r.kocok(S).map((s, i) => ({ b: s, r: rot[i], f, d: i === 0 ? x : d })); b = `Bentuk dan arahnya berbeda-beda, jadi bukan itu pembedanya. Jumlah titik empat gambar adalah ${d}, satu gambar bertitik ${x}.`; }
  else { const f = r.int(0, 2), g = (f + r.int(1, 2)) % 3, d = r.kocok([0, 1, 2, 3, 4]); isi = r.kocok(S).map((s, i) => ({ b: s, r: rot[i], f: i === 0 ? g : f, d: d[i] })); b = `Bentuk, arah, dan jumlah titik semuanya berbeda. Isi empat gambar ${isiNama[f]}, satu gambar ${isiNama[g]}.`; }
  return { m: 'beda', q: 'Empat gambar memiliki kesamaan ciri. Gambar yang berbeda sendiri adalah ….', o: isi.map(s => ({ svg: glif(s) })), b: b + ' Urutan cek: jumlah, arah, isi, lalu pencerminan.' };
}
const RUAS = ['M10 10H54', 'M54 10V54', 'M54 54H10', 'M10 54V10', 'M10 10L54 54', 'M54 10L10 54'];
const garis = a => `<svg viewBox="0 0 64 64" role="img" aria-label="Gambar garis"><g fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">${a.slice().sort().map(i => i === 6 ? '<circle cx="32" cy="32" r="8"/>' : `<path d="${RUAS[i]}"/>`).join('')}</g></svg>`;
function gabung(r) {
  const xor = r() < .5, U = [0, 1, 2, 3, 4, 5, 6], hasil = (a, b) => xor ? U.filter(i => a.includes(i) !== b.includes(i)) : U.filter(i => a.includes(i) || b.includes(i));
  const baris = () => { const k = r.kocok(U); if (xor) { const s = k[0]; return [[s, k[1], k[2]], [s, k[3]]]; } const n = r.int(1, 2); return [k.slice(0, n), k.slice(n, n + 2)]; };
  const br = [baris(), baris(), baris()].map(([a, b]) => r() < .5 ? [a, b, hasil(a, b)] : [b, a, hasil(a, b)]), [p, q, h] = br[2];
  const out = [h], ada = new Set([h.join()]), t = v => { const s = v.slice().sort((x, y) => x - y); if (s.length && !ada.has(s.join()) && out.length < 5) { ada.add(s.join()); out.push(s); } };
  if (xor) t(U.filter(i => p.includes(i) || q.includes(i))); r.kocok([p, q, ...h.map(i => h.filter(j => j !== i)), ...U.filter(i => !h.includes(i)).map(i => [...h, i])]).forEach(t);
  return { m: 'matriks', q: 'Gambar yang tepat untuk mengisi kotak bertanda ? adalah ….', gambar: { jenis: 'matriks', isi: br.flat().map((x, i) => i === 8 ? null : garis(x)) }, o: out.map(x => ({ svg: garis(x) })),
    b: `Pecahkan dari baris yang lengkap: kolom 1 + kolom 2 = kolom 3. ${xor ? 'Garis yang muncul di kedua kolom hilang, sisanya digabung.' : 'Semua garis dari kolom 1 dan 2 digabung.'} Terapkan pada baris 3.` };
}

const JENIS = { tabelXY, kotak, estimasi, campur, pasangan, kecukupan, tabelSyarat, tukar, silogismeDua, beda, gabung, deret, tabel, pecahan, persen: persenHitung, hitung: hitungCepat, kuantitatif, rasio, belanja, cerita, silogisme, analitis, serial, analogi, matriks };
// jenis soal otomatis per materi
export const PER_MATERI = {
  berhitung: ['pecahan', 'persen', 'hitung', 'campur', 'estimasi'], deret: ['tabel', 'kotak', 'tabelXY', 'deret'], kuantitatif: ['kuantitatif', 'pasangan'], kecukupan: ['kecukupan'], cerita: ['cerita', 'rasio', 'belanja', 'tabelSyarat'],
  silogisme: ['silogisme', 'silogismeDua'], analitis: ['analitis', 'tukar'], serial: ['serial'], analogi: ['analogi'], beda: ['beda'], matriks: ['matriks', 'gabung']
};
export function buat(jenis, benih) {
  const f = JENIS[jenis]; if (!f) return null;
  const s = f(acak(hash(jenis + ':' + benih)));
  s.b = s.b[0].toUpperCase() + s.b.slice(1);
  return { benar: 0, ...s, id: `g:${jenis}:${benih}`, sub: 'TIU' };
}

/* ---------- KARTU TRIK ---------- */
export const TRIK = [
  { id: 'pola', nama: 'Pola bilangan', jenis: ['deret'], kartu: [
    { j: 'Tulis selisihnya dulu', i: '3, 7, 13, 21, 31 → selisih +4, +6, +8, +10. Berikutnya +12, jadi 43.' },
    { j: 'Naik-turun? Pisahkan dua deret', i: '5, 40, 8, 36, 11, 32 → ganjil 5, 8, 11 (+3) dan genap 40, 36, 32 (−4). Berikutnya 14.' },
    { j: 'Naiknya cepat? Coba kali', i: 'Bagi suku dengan suku sebelumnya. Hasil sekitar 2 berarti polanya ×2 lalu ditambah atau dikurangi sesuatu.' },
    { j: 'Cek jumlah dua suku', i: '2, 5, 7, 12, 19 → 2+5=7, 5+7=12. Berikutnya 12+19 = 31.' } ] },
  { id: 'tabel', nama: 'Tabel & kotak angka', jenis: ['tabel', 'kotak', 'tabelXY'], kartu: [
    { j: 'Mulai dari angka terbesar', i: 'Angka terbesar biasanya hasil. Tanya: bagaimana dua angka lain menjadi angka itu?' },
    { j: 'Kalikan, lalu lihat sisanya', i: 'Baris 4 | 6 | 20: 4×6 = 24, kurang 4. Sisa 4 = kolom 1, jadi pola a×b − a.' },
    { j: 'Kotak 2×2: lurus atau silang?', i: 'Atas 5 | 8, bawah 48 | 30 → 48 = 8×6 dan 30 = 5×6. Hubungannya menyilang, dikali 6.' },
    { j: 'Tabel X–Y: selisih Y dulu', i: 'Y = 7, 19, 39 → +12, +20, lalu +28 = 67. Kalau buntu, coba X² + k.' },
    { j: 'Wajib uji di baris kedua', i: 'Pola yang cocok di satu baris belum tentu benar. Uji di baris lain sebelum menjawab.' } ] },
  { id: 'pecahan', nama: 'Pecahan', jenis: ['pecahan', 'campur', 'hitung', 'estimasi'], kartu: [
    { j: 'Bagi = kali kebalikannya', i: '[[3/4]] : [[2/5]] = [[3/4]] × [[5/2]] = [[15/8]].' },
    { j: 'Coret sebelum mengalikan', i: '[[5/8]] × 72 → 72 : 8 = 9, lalu 9 × 5 = 45.' },
    { j: 'Tambah silang', i: '[[2/3]] + [[1/4]] = [[8/12]] + [[3/12]] = [[11/12]]. Penyebut tidak pernah dijumlahkan.' },
    { j: 'Estimasi: coret dulu', i: '[[839 × 45/28]] → 839 ≈ 840, 840 : 28 = 30, lalu 30 × 45 = 1.350.' },
    { j: 'Desimal: geser koma bersama', i: '4,5 : 0,15 = 450 : 15 = 30.' } ] },
  { id: 'persen', nama: 'Persen', jenis: ['persen', 'belanja'], kartu: [
    { j: 'Hafalkan pasangan', i: '12,5% = [[1/8]], 25% = [[1/4]], 37,5% = [[3/8]], 62,5% = [[5/8]], 75% = [[3/4]].' },
    { j: 'Boleh ditukar', i: '16% × 25 = 25% × 16 = 4.' },
    { j: 'Diskon ganda dikalikan', i: '20% + 10% → bayar 80% × 90% = 72%, bukan 70%.' },
    { j: 'Cari harga awal: bagi', i: 'Setelah diskon 20% jadi Rp80.000 → 80.000 × [[100/80]] = Rp100.000.' } ] },
  { id: 'banding', nama: 'Perbandingan', jenis: ['rasio', 'kuantitatif', 'pasangan'], kartu: [
    { j: 'Cari nilai 1 bagian', i: 'A : B = 3 : 5, selisih Rp10.000 → 2 bagian = 10.000, 1 bagian = 5.000, jumlah 8 bagian = 40.000.' },
    { j: 'Berbalik nilai: kalikan dulu', i: '6 orang × 20 hari = 120. Untuk 8 orang: 120 : 8 = 15 hari.' },
    { j: 'P dan Q: kali silang', i: '[[5/7]] dan [[7/10]] → 5×10 = 50, 7×7 = 49. P lebih besar.' },
    { j: 'Pasangan perkalian: pakai rasio', i: '132 × 210 = 154 × 180? 132 : 154 = 6 : 7 dan 180 : 210 = 6 : 7. Sama, tanpa dikalikan.' },
    { j: 'Awas x²', i: 'x² = 16 berarti x = 4 atau −4. Kalau hasilnya berbeda untuk keduanya, jawabannya tidak dapat ditentukan.' } ] },
  { id: 'cukup', nama: 'Kecukupan data', jenis: ['kecukupan'], kartu: [
    { j: 'Uji sendiri-sendiri dulu', i: '(1) saja → (2) saja → baru gabungan. Lupakan pernyataan (1) saat menguji (2).' },
    { j: 'Tidak perlu dihitung habis', i: 'Cukup tanya: bisa dipastikan atau tidak? Dua hal tidak diketahui butuh dua persamaan berbeda.' },
    { j: '"Tidak" yang pasti = cukup', i: 'Batas 10 hari, hasilnya 14 hari → jawabannya pasti tidak, berarti pernyataan cukup.' },
    { j: 'Pertidaksamaan bisa cukup', i: 'Butuh minimal 15 orang, pernyataannya "lebih dari 17" → pasti bisa, jadi cukup.' } ] },
  { id: 'cerita', nama: 'Soal cerita', jenis: ['cerita', 'rasio', 'belanja', 'tabelSyarat'], kartu: [
    { j: 'Baca pertanyaannya dulu', i: 'Lihat kalimat terakhir, lalu ambil hanya angka yang diperlukan.' },
    { j: 'Berpapasan: jumlahkan kecepatan', i: 'Jarak 300 km, 80 dan 70 km/jam → 300 : 150 = 2 jam. Menyusul: kurangkan.' },
    { j: 'Kerja bersama', i: '(a × b) : (a + b). 6 dan 12 hari → 72 : 18 = 4 hari.' },
    { j: 'Tabel banyak syarat', i: 'Pakai syarat yang berlaku untuk semua dulu supaya banyak yang gugur, baru syarat khusus.' },
    { j: 'Rata-rata berubah', i: 'Nilai baru = rata-rata baru + kenaikan × jumlah lama.' } ] },
  { id: 'gambar', nama: 'Figural', jenis: ['matriks', 'gabung', 'beda', 'serial'], kartu: [
    { j: 'Pecah per ciri', i: 'Bentuk, arah, isi, jumlah titik. Periksa satu ciri, coret opsi, lanjut ciri berikutnya.' },
    { j: 'Baris lengkap dulu', i: 'Cari rumus di baris 1 dan 2, sering kali kolom 1 + kolom 2 = kolom 3.' },
    { j: 'Satu dari tiap jenis', i: 'Kalau tiap baris memuat tiga bentuk berbeda, jawabannya yang belum muncul di baris 3.' } ] },
  { id: 'twk', nama: 'Membaca soal TWK', materi: ['konsensus', 'nasionalisme', 'bela', 'integritas'], kartu: [
    { j: 'Garis bawahi yang ditanya', i: '"Memastikan" → pilih yang punya pengawasan. "Bagaimana cara" → jangan pilih dampak.' },
    { j: 'Satu arah kalah dari melibatkan', i: 'Seminar, selebaran, dan unggahan biasanya kalah dari pertemuan yang melibatkan semua pihak.' },
    { j: 'Jangan pilih nilai tetangga', i: 'Ditanya cinta tanah air, jangan pilih toleransi. Ditanya UUD 1945, cari hak dan kewajiban.' },
    { j: 'Ciri khas organisasi', i: 'Budi Utomo: pendidikan. Sarekat Islam: ekonomi rakyat. Indische Partij: tanpa membedakan ras.' },
    { j: 'GR–MA, AA–DPR', i: 'Grasi dan rehabilitasi: Mahkamah Agung. Amnesti dan abolisi: DPR.' },
    { j: '"Jika diabaikan…"', i: 'Cari lawan langsung dari prinsipnya, bukan dampak lanjutannya.' } ] },
  { id: 'tkp', nama: 'Memilih skor 5 TKP', materi: ['tik', 'jejaring', 'profesional', 'sosbud', 'radikal', 'pelayanan'], kartu: [
    { j: 'Ceklis semua syarat soal', i: 'Digital + kolaborasi + pihak luar? Skor 5 biasanya memenuhi ketiganya.' },
    { j: 'Tuntas mengalahkan menyediakan', i: 'Melatih sampai semua bisa lebih tinggi daripada membagikan panduan.' },
    { j: 'Jangan beralasan', i: 'Dikritik? Minta maaf dan perbaiki. Menyebut kesalahan pihak lain menurunkan skor.' },
    { j: 'Dialog sebelum kompromi', i: 'Kompromi yang diputuskan sendiri bisa rendah. Ajak bicara dulu.' },
    { j: 'Lihat kata kecil', i: '"Berkala" lebih baik daripada "sesekali". "Jika sempat" hampir selalu menurunkan skor.' },
    { j: 'Ada risiko? Harus ada tindakan', i: 'Percaya saja tanpa aturan biasanya skor 1. Aturan + pengawasan paling lengkap.' } ] }
];
