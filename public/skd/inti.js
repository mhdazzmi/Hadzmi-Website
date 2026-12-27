/* Logika tanpa tampilan: soal, penilaian, ulangan berjeda, papan skor, analisis. Diuji oleh scripts/skd/uji.mjs */
import { KONFIG, MATERI, DRILL, TWK, TIU, TKP } from './soal.js';
import { acak, hash, buat, PER_MATERI, TRIK } from './gen.js';
export { KONFIG, MATERI, TRIK, acak, hash };

export const SUB = ['TWK', 'TIU', 'TKP'];
export const IDEAL = { TWK: 35, TIU: 85, TKP: 43 };        // jatah detik per soal: 30×35 + 35×85 + 45×43 ≈ 100 menit
export const SELANG = [1, 3, 7];
const DURASI = 864e5, WIB = 7 * 36e5;
export const hari = (ts = Date.now()) => new Date(ts + WIB).toISOString().slice(0, 10);
export const tambah = (h, n) => new Date(Date.parse(h) + n * DURASI).toISOString().slice(0, 10);
export const selisih = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DURASI);
export const senin = h => tambah(h, -((new Date(h).getUTCDay() + 6) % 7));

/* ---------- BANK ---------- */
const BANK = new Map(), PER = {};
for (const [sub, d] of [['TWK', TWK], ['TIU', TIU], ['TKP', TKP]]) for (const x of d) {
  const id = 'b' + hash(x.q).toString(36); BANK.set(id, { ...x, id, sub, benar: 0 }); (PER[x.m] ||= []).push(id);
}
const simpanan = new Map();
export function soal(id) {
  if (BANK.has(id)) return BANK.get(id);
  if (simpanan.has(id)) return simpanan.get(id);
  const [g, jenis, benih] = id.split(':'); const s = g === 'g' ? buat(jenis, benih) : null;
  if (s) { if (simpanan.size > 400) simpanan.clear(); simpanan.set(id, s); } return s;
}
export const jumlahBank = { TWK: TWK.length, TIU: TIU.length, TKP: TKP.length };
/* Urutan tampil A–E: berisi indeks opsi asli. Semua orang di sesi yang sama melihat huruf yang sama. */
export function urutan(s, sesi) { const a = [0, 1, 2, 3, 4]; return s.tetap ? a : acak(hash(s.id + '|' + sesi)).kocok(a); }
export const skor = (s, p) => p < 0 ? 0 : s.sub === 'TKP' ? 5 - p : p === s.benar ? 5 : 0;
export const keliru = a => a[4] >= 0 && (soal(a[0])?.sub === 'TKP' ? a[1] <= 3 : a[1] === 0);
export const terbaik = s => s.sub === 'TKP' ? 0 : s.benar;

/* ---------- MEMILIH SOAL ---------- */
const benihBaru = r => r.int(1, 2e9).toString(36);
// n soal dari satu materi; bank dipilih yang paling lama tidak muncul
export function ambil(m, n, r, pakai = new Map(), sudah = new Set()) {
  const out = [], bank = r.kocok(PER[m] || []).sort((a, b) => (pakai.get(a) || 0) - (pakai.get(b) || 0)), gen = PER_MATERI[m];
  let jenis = [];
  for (let k = 0; out.length < n && k < 300; k++) {
    let id;
    if (gen && (!bank.length || r() < .8)) { if (!jenis.length) jenis = r.kocok([...new Set(gen)]); id = `g:${jenis.pop()}:${benihBaru(r)}`; } else id = bank.shift();
    if (id && !sudah.has(id)) { sudah.add(id); out.push(id); }
  }
  return out;
}
export function simulasi(jenis, r, pakai) {
  const out = [];
  for (const sub of SUB) { let bag = []; for (const [m, v] of Object.entries(MATERI)) if (v.sub === sub) bag.push(...ambil(m, v[jenis], r, pakai)); out.push(...(jenis === 'full' && sub === 'TIU' ? bag : r.kocok(bag))); }
  return out;
}
const berbobot = (r, arr) => { let t = arr.reduce((a, [, w]) => a + w, 0) * r(); for (const [v, w] of arr) if ((t -= w) <= 0) return v; return arr[arr.length - 1][0]; };
// Drill harian: lebih banyak dari materi yang lemah (gabungan semua anggota grup)
export function drillHarian(r, semuaCatatan, pakai) {
  const a = analisis(semuaCatatan), out = [], sudah = new Set();
  for (const sub of SUB) {
    let calon = Object.entries(MATERI).filter(([, v]) => v.sub === sub).map(([m, v]) => { const x = a.materi[m]; return [m, v.bobot * (x.n >= 3 ? .4 + 2 * (1 - x.capai) : 1)]; });
    for (let k = 0; k < DRILL[sub]; k++) { const m = berbobot(r, calon); out.push(...ambil(m, 1, r, pakai, sudah)); calon = calon.filter(c => c[0] !== m); }
  }
  return out;
}
export function campuran(r, pilih, n, pakai, catatan) {   // untuk ruang bareng: 'campur' | 'lemah' | subtes | materi
  if (MATERI[pilih]) return ambil(pilih, n, r, pakai);
  const a = analisis(catatan), sudah = new Set(), out = []; let calon = Object.entries(MATERI).filter(([, v]) => !SUB.includes(pilih) || v.sub === pilih);
  if (pilih === 'lemah') calon = calon.filter(([m]) => a.materi[m].n >= 3).sort((x, y) => a.materi[x[0]].capai - a.materi[y[0]].capai).slice(0, 5);
  if (!calon.length) calon = Object.entries(MATERI);
  let sisa = []; for (let k = 0; out.length < n && k < 200; k++) { if (!sisa.length) sisa = calon.slice(); const m = berbobot(r, sisa.map(c => [c[0], c[1].bobot])); sisa = sisa.filter(c => c[0] !== m); out.push(...ambil(m, 1, r, pakai, sudah)); }
  return out;
}

/* ---------- CATATAN ---------- */
export const sesiSaja = ev => ev.filter(e => e.ans);
export function pakaiTerakhir(ev) { const m = new Map(); for (const e of sesiSaja(ev)) for (const a of e.ans) m.set(a[0], Math.max(m.get(a[0]) || 0, e.ts)); return m; }
export function rekap(ans) {
  const o = {}; for (const s of SUB) o[s] = { skor: 0, maks: 0, n: 0, benar: 0, kosong: 0, detik: 0 };
  for (const a of ans) { const s = soal(a[0]); if (!s) continue; const x = o[s.sub]; x.n++; x.maks += 5; x.skor += a[1]; x.detik += a[3]; if (a[4] < 0) x.kosong++; if (a[1] === 5) x.benar++; }
  o.skor = SUB.reduce((t, s) => t + o[s].skor, 0); o.maks = SUB.reduce((t, s) => t + o[s].maks, 0); return o;
}
// Nilai simulasi dalam skala SKD penuh (mini dikali 5)
export function skala(e) { const r = rekap(e.ans), o = {}; for (const s of SUB) o[s] = r[s].maks ? Math.round(r[s].skor * KONFIG.maks[s] / r[s].maks) : 0; o.total = o.TWK + o.TIU + o.TKP; o.lolos = SUB.every(s => o[s] >= KONFIG.passing[s]); return o; }
export function daftarTO(ev) {
  const hapus = new Set(ev.filter(e => e.kind === 'del').map(e => e.ref));
  return ev.filter(e => !hapus.has(e.id) && ['to', 'mini', 'full'].includes(e.kind)).map(e => e.kind === 'to'
    ? { e, nama: e.nama || 'TO luar', day: e.day, luar: true, TWK: e.TWK, TIU: e.TIU, TKP: e.TKP, total: e.TWK + e.TIU + e.TKP, lolos: SUB.every(s => e[s] >= KONFIG.passing[s]) }
    : { e, nama: e.kind === 'full' ? 'Simulasi penuh' : 'Simulasi mini', day: e.day, ...skala(e) }).sort((a, b) => a.day < b.day ? -1 : a.day > b.day ? 1 : a.e.ts - b.e.ts);
}
/* Ulangan: salah → besok; benar → 3 hari; benar lagi → 7 hari; benar lagi → selesai. Salah kapan pun mengulang dari awal. */
export function ulangan(ev) {
  const m = new Map();
  for (const e of sesiSaja(ev).slice().sort((a, b) => a.ts - b.ts)) {
    if (e.kind === 'trik') continue;
    for (const a of e.ans) {
      if (a[4] < 0 || !soal(a[0])) continue;
      if (keliru(a)) m.set(a[0], { k: 0, jatuh: tambah(e.day, SELANG[0]) });
      else if (m.has(a[0])) { const x = m.get(a[0]); if (e.day < x.jatuh) continue; if (++x.k >= SELANG.length) m.delete(a[0]); else x.jatuh = tambah(e.day, SELANG[x.k]); }
    }
  }
  return m;
}
export const jatuhTempo = (ev, h = hari()) => [...ulangan(ev)].filter(([, x]) => x.jatuh <= h).sort((a, b) => a[1].jatuh < b[1].jatuh ? -1 : 1).map(([id]) => id);

/* Papan mingguan: yang dihitung sesi pertama tiap jenis per hari */
export function poinMinggu(ev, mulai) {
  const akhir = tambah(mulai, 6), o = { drill: 0, trik: 0, simulasi: 0, bareng: 0, hari: new Set() }, ada = new Set(), trik = {};
  for (const e of sesiSaja(ev).slice().sort((a, b) => a.ts - b.ts)) {
    if (e.day < mulai || e.day > akhir) continue; o.hari.add(e.day);
    if (e.kind === 'trik') { trik[e.day] = Math.min(20, (trik[e.day] || 0) + e.ans.filter(a => a[1] === 5).length); continue; }
    const k = e.kind + e.day; if (ada.has(k)) continue; ada.add(k);
    const jml = a => a.reduce((t, x) => t + x[1], 0);
    if (e.kind === 'drill') o.drill += jml(e.ans.slice(0, KONFIG.drill.soal));
    else if (e.kind === 'mini' || e.kind === 'full') o.simulasi += Math.round(jml(e.ans) / (e.ans.length * 5) * (e.kind === 'full' ? 100 : 50));
    else if (e.kind === 'bareng' && e.ans.length >= 5) o.bareng += Math.round(jml(e.ans) / (e.ans.length * 5) * 20);
  }
  o.trik = Object.values(trik).reduce((a, b) => a + b, 0); o.total = o.drill + o.trik + o.simulasi + o.bareng; o.hari = o.hari.size; return o;
}
export function beruntun(ev, h = hari()) { const s = new Set(sesiSaja(ev).map(e => e.day)); let n = 0, d = s.has(h) ? h : tambah(h, -1); while (s.has(d)) { n++; d = tambah(d, -1); } return n; }

/* ---------- ANALISIS ---------- */
export const ALASAN = { ceroboh: 'Ceroboh', lupa: 'Lupa konsep', jebakan: 'Kena jebakan', waktu: 'Kehabisan waktu' };
export function analisis(ev, batas = 30) {
  const o = { n: 0, materi: {}, sub: {}, alasan: {}, cepat: 0, lama: 0, sedang: 0, salah: 0 };
  for (const [m, v] of Object.entries(MATERI)) o.materi[m] = { m, ...v, n: 0, skor: 0, detik: 0, capai: 0, keliru: [] };
  for (const s of SUB) o.sub[s] = { n: 0, skor: 0, detik: 0, kosong: 0, salah: 0, detikSalah: 0, detikBenar: 0, nBenar: 0 };
  for (const e of sesiSaja(ev).slice().sort((a, b) => b.ts - a.ts)) for (const a of e.ans) {
    const s = soal(a[0]); if (!s) continue; const x = o.sub[s.sub], m = o.materi[s.m];
    if (a[4] < 0) { if (e.kind !== 'trik') x.kosong++; continue; }
    o.n++; x.n++; x.skor += a[1]; x.detik += a[3];
    const k = keliru(a); if (k) { x.salah++; x.detikSalah += a[3]; } else { x.nBenar++; x.detikBenar += a[3]; }
    if (k && s.sub !== 'TKP') { o.salah++; const j = IDEAL[s.sub]; if (a[3] < j * .5) o.cepat++; else if (a[3] > j * 1.25) o.lama++; else o.sedang++; }
    if (m && m.n < batas) { m.n++; m.skor += a[1]; m.detik += a[3]; if (k && m.keliru.length < 12 && !m.keliru.includes(a[0])) m.keliru.push(a[0]); }
  }
  for (const m of Object.values(o.materi)) { m.capai = m.n ? m.skor / (m.n * 5) : 0; m.rata = m.n ? m.detik / m.n : 0; }
  for (const s of SUB) { const x = o.sub[s]; x.capai = x.n ? x.skor / (x.n * 5) : 0; x.rata = x.n ? x.detik / x.n : 0; }
  const tag = new Map(); for (const e of ev) if (e.kind === 'tag') { const l = tag.get(e.q); if (!l || l.ts <= e.ts) tag.set(e.q, e); }
  for (const t of tag.values()) if (ALASAN[t.alasan]) o.alasan[t.alasan] = (o.alasan[t.alasan] || 0) + 1;
  o.lemah = Object.values(o.materi).filter(m => m.n >= 3).sort((a, b) => a.capai - b.capai); return o;
}
const pc = v => Math.round(v * 100) + '%';
export function saran(ev) {
  const a = analisis(ev), out = [], to = daftarTO(ev), akhir = to[to.length - 1];
  if (akhir) { const kurang = SUB.filter(s => akhir[s] < KONFIG.passing[s]); if (kurang.length) out.push({ j: `${kurang.join(', ').replace(/, (?=[^,]*$)/, ' dan ')} belum lewat passing grade`, i: `Di ${akhir.nama}: ${kurang.map(s => `${s} ${akhir[s]} dari minimal ${KONFIG.passing[s]}`).join(', ')}. Total tinggi tetap tidak lolos kalau satu subtes kurang.`, aksi: kurang[0] === 'TIU' ? 'trik' : 'materi', m: a.lemah.find(x => x.sub === kurang[0])?.m }); }
  const l = a.lemah.find(x => x.n >= 4 && x.capai < .8); if (l) out.push({ j: `${l.nama} paling sering menjatuhkan nilai`, i: `Baru ${pc(l.capai)} dari nilai maksimal pada ${l.n} jawaban terakhir.`, aksi: 'materi', m: l.m });
  const lambat = SUB.filter(s => a.sub[s].n >= 8 && a.sub[s].rata > IDEAL[s] * 1.15).sort((x, y) => a.sub[y].rata / IDEAL[y] - a.sub[x].rata / IDEAL[x])[0];
  if (lambat) { const n = { TWK: 30, TIU: 35, TKP: 45 }[lambat], lebih = Math.round((a.sub[lambat].rata - IDEAL[lambat]) * n / 60); out.push({ j: `${lambat} terlalu lama dikerjakan`, i: `Rata-rata ${Math.round(a.sub[lambat].rata)} detik per soal, jatahnya sekitar ${IDEAL[lambat]}. Di ${n} soal, itu kelebihan ${lebih} menit.`, aksi: lambat === 'TIU' ? 'trik' : null }); }
  if (a.salah >= 6) {
    if (a.cepat / a.salah >= .4) out.push({ j: 'Banyak salah karena terburu-buru', i: `${pc(a.cepat / a.salah)} jawaban salah TWK dan TIU dijawab kurang dari separuh waktu ideal. Baca ulang kalimat tanya sebelum memilih.` });
    else if (a.lama / a.salah >= .4) out.push({ j: 'Salah walaupun sudah lama berpikir', i: `${pc(a.lama / a.salah)} jawaban salah TWK dan TIU memakan waktu lebih dari jatah. Pelajari konsepnya dulu, dan di simulasi lewati soal seperti ini.` });
  }
  const k = SUB.reduce((t, s) => t + a.sub[s].kosong, 0); if (k >= 5) out.push({ j: `${k} soal dibiarkan kosong`, i: 'Tidak ada pengurangan nilai. Selalu isi semua, apalagi TKP yang minimal bernilai 1.' });
  return out.slice(0, 4);
}
