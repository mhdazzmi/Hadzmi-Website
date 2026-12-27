/* Arsir (latihan SKD, /skd/): satu Durable Object per grup belajar. Kode grup di link berfungsi sebagai kunci.
   Isi: paket soal TO yang ditambahkan anggota (tidak ada di repo), pemain, catatan jawaban (hanya ditambah, tidak pernah ditimpa), drill harian, dan ruang "kerjakan bareng" (WebSocket).
   Aplikasi yang menilai; server hanya menyimpan pilihan. */
import { DurableObject } from 'cloudflare:workers';
import { gabungSesi } from '../public/skd/sesi.js';

const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const KODE = /^[a-z0-9]{10,20}$/, QID = /^[a-zA-Z0-9:]{2,40}$/, HARI = /^\d{4}-\d{2}-\d{2}$/;
const JENIS = new Set(['drill', 'trik', 'mini', 'full', 'paket', 'ulangan', 'materi', 'bareng', 'to', 'tag', 'del']);
const SUB = ['TWK', 'TIU', 'TKP'], IDP = /^[a-z0-9]{3,30}$/, MAKS_PAKET = 60, MAKS_GAMBAR = 600000;
const MAKS_PEMAIN = 8, MAKS_CATATAN = 6000, HALAMAN = 400;
const teks = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
const paragraf = (v, n) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, n);
const angka = (v, a, b) => { v = Number(v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a; };

export async function handleSkd(request, env, url) {
  const [, , , kode, aksi] = url.pathname.split('/');
  if (!KODE.test(kode || '')) return J({ error: 'Kode grup tidak valid' }, 400);
  if (!env.SKD) return J({ error: 'Server belum siap' }, 503);
  if (Number(request.headers.get('Content-Length') || 0) > 900000) return J({ error: 'Data terlalu besar' }, 413);
  if (!['info', 'gabung', 'sync', 'harian', 'ws', 'to', 'paket', 'gambar', 'sembunyi'].includes(aksi)) return J({ error: 'Tidak ditemukan' }, 404);
  return env.SKD.get(env.SKD.idFromName('g:' + kode)).fetch(request);
}

// Rapikan satu catatan dari aplikasi; null = ditolak
function rapikan(e) {
  if (!e || !JENIS.has(e.kind) || !/^[a-zA-Z0-9:_-]{3,60}$/.test(e.id || '')) return null;
  const o = { id: e.id, kind: e.kind, ts: angka(e.ts, 1.7e12, Date.now() + 864e5), day: HARI.test(e.day) ? e.day : null };
  if (!o.day) return null;
  if (e.kind === 'to') return { ...o, nama: teks(e.nama, 60), TWK: angka(e.TWK, 0, 150), TIU: angka(e.TIU, 0, 175), TKP: angka(e.TKP, 0, 225) };
  if (e.kind === 'del') return { ...o, ref: teks(e.ref, 60) };
  if (e.kind === 'tag') return QID.test(e.q || '') ? { ...o, q: e.q, alasan: teks(e.alasan, 20) } : null;
  if (!Array.isArray(e.ans) || !e.ans.length || e.ans.length > 130) return null;
  o.ans = [];
  for (const a of e.ans) { if (!Array.isArray(a) || !QID.test(a[0] || '')) return null; o.ans.push([a[0], Math.round(angka(a[1], 0, 5)), 5, Math.round(angka(a[3], 0, 900)), Math.round(angka(a[4], -1, 4))]); }
  if (e.det != null) o.det = Math.round(angka(e.det, 0, 86400));
  if (e.judul) o.judul = teks(e.judul, 60);
  return o;
}

// Progres pengerjaan satu pemain; null = ditolak
function rapikanSesi(x) {
  const now = Date.now(), waktu = v => angka(v, 0, now + 864e5); if (!x || !/^[a-zA-Z0-9]{3,60}$/.test(x.id || '')) return null;
  if (x.st === 'hapus') return { id: x.id, st: 'hapus', ts: now };
  const n = Array.isArray(x.q) ? x.q.length : 0; if (!['jalan', 'jeda'].includes(x.st) || !JENIS.has(x.kind) || !n || n > 130 || !x.q.every(q => QID.test(q)) || !['pick', 'ragu', 'secs', 'at'].every(k => Array.isArray(x[k]) && x[k].length === n)) return null;
  return { id: x.id, st: x.st, ts: waktu(x.ts), kind: x.kind, judul: teks(x.judul, 60), kunci: teks(x.kunci, 60), acuan: teks(x.acuan, 60), hari: HARI.test(x.hari) ? x.hari : null, q: x.q, i: Math.round(angka(x.i, 0, n - 1)),
    pick: x.pick.map(v => Math.round(angka(v, -1, 4))), ragu: x.ragu.map(v => v ? 1 : 0), secs: x.secs.map(v => angka(v, 0, 9000)), at: x.at.map(waktu), mulai: waktu(x.mulai), batas: waktu(x.batas), menit: angka(x.menit, 0, 300), jedaAt: waktu(x.jedaAt) };
}

// Satu soal TO; null = ditolak
function rapikanSoal(x) {
  if (!x || !SUB.includes(x.sub) || !Number.isInteger(x.no) || x.no < 1 || x.no > 200 || !/^[a-z]{2,20}$/.test(x.m || '')) return null;
  const o = { sub: x.sub, no: x.no, m: x.m, l: teks(x.l, 60), q: paragraf(x.q, 6000), o: Array.isArray(x.o) ? x.o.map(v => paragraf(v, 1200)) : [], b: paragraf(x.b, 9000) };
  if (!o.q || o.o.length !== 5 || o.o.some(v => !v)) return null; if (x.g) o.g = 1;
  if (x.sub === 'TKP') { if (!Array.isArray(x.sk) || [...x.sk].sort().join() !== '1,2,3,4,5') return null; o.sk = x.sk.map(Number); } else { if (!Number.isInteger(x.k) || x.k < 0 || x.k > 4) return null; o.k = x.k; }
  return o;
}

export class SkdHub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS pemain (id TEXT PRIMARY KEY, nama TEXT, ts INTEGER);
      CREATE TABLE IF NOT EXISTS catatan (seq INTEGER PRIMARY KEY AUTOINCREMENT, pid TEXT, id TEXT, data TEXT, UNIQUE(pid, id));
      CREATE TABLE IF NOT EXISTS harian (hari TEXT PRIMARY KEY, q TEXT);
      CREATE TABLE IF NOT EXISTS paket (id TEXT PRIMARY KEY, ts INTEGER, data TEXT);
      CREATE TABLE IF NOT EXISTS gambar (q TEXT PRIMARY KEY, ts INTEGER, tipe TEXT, data BLOB);
      CREATE TABLE IF NOT EXISTS sesi (pid TEXT, id TEXT, ts INTEGER, data TEXT, PRIMARY KEY (pid, id));
      CREATE TABLE IF NOT EXISTS ruang (k TEXT PRIMARY KEY, v TEXT);`);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  semua(q, ...a) { return this.sql.exec(q, ...a).toArray(); }
  pemain() { return this.semua('SELECT id, nama FROM pemain ORDER BY ts'); }
  ada(pid) { return this.semua('SELECT 1 FROM pemain WHERE id = ?', String(pid || '')).length > 0; }
  baca(k, bawaan) { const r = this.semua('SELECT v FROM ruang WHERE k = ?', k)[0]; return r ? JSON.parse(r.v) : bawaan; }
  tulis(k, v) { this.sql.exec('INSERT OR REPLACE INTO ruang (k, v) VALUES (?, ?)', k, JSON.stringify(v)); }

  async fetch(request) {
    const url = new URL(request.url), aksi = url.pathname.split('/')[4];
    if (aksi === 'ws') {
      if (request.headers.get('Upgrade') !== 'websocket') return J({ error: 'Butuh WebSocket' }, 426);
      const pid = url.searchParams.get('pid'); if (!this.ada(pid)) return J({ error: 'Pemain tidak dikenal' }, 403);
      const [a, b] = Object.values(new WebSocketPair());
      this.ctx.acceptWebSocket(b); b.serializeAttachment({ pid });
      b.send(JSON.stringify({ t: 'chat', semua: this.baca('chat', []) }));
      b.send(JSON.stringify({ t: 'prog', prog: this.baca('prog', {}) }));
      this.sql.exec('DELETE FROM sesi WHERE ts < ?', Date.now() - 90 * 864e5);
      b.send(JSON.stringify({ t: 'sesi', awal: true, semua: this.semua('SELECT data FROM sesi WHERE pid = ?', pid).map(r => JSON.parse(r.data)) }));   // sebelum siarkan: sesi yang sudah selesai tidak dimulai lagi
      this.siarkan(); return new Response(null, { status: 101, webSocket: a });
    }
    if (aksi === 'info') return J({ pemain: this.pemain() });
    if (aksi === 'to') return J({ paket: this.semua('SELECT id, ts FROM paket') });
    if (request.method === 'GET' && aksi === 'paket') { const r = this.semua('SELECT data FROM paket WHERE id = ?', url.searchParams.get('id') || '')[0]; return r ? J(JSON.parse(r.data)) : J({ error: 'Paket tidak ditemukan' }, 404); }
    if (request.method === 'GET' && aksi === 'gambar') {
      const r = this.semua('SELECT tipe, data FROM gambar WHERE q = ?', url.searchParams.get('q') || '')[0]; if (!r) return J({ error: 'Gambar tidak ditemukan' }, 404);
      return new Response(r.data, { headers: { 'Content-Type': r.tipe, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, max-age=31536000' } });
    }
    if (request.method !== 'POST') return J({ error: 'Metode salah' }, 405);
    let d; try { d = await request.json(); } catch { return J({ error: 'JSON rusak' }, 400); }
    if (aksi === 'gabung') return this.gabung(d);
    if (!this.ada(d.pid)) return J({ error: 'Pemain tidak dikenal' }, 403);
    return { sync: () => this.sync(d), harian: () => this.harian(d), paket: () => this.paket(d), gambar: () => this.gambar(d), sembunyi: () => this.sembunyi(d) }[aksi]?.() || J({ error: 'Metode salah' }, 405);
  }

  gabung(d) {
    const nama = teks(d.nama, 24); if (!nama) return J({ error: 'Nama panggilan belum diisi' }, 400);
    const sama = this.semua('SELECT id, nama FROM pemain').find(p => p.nama.toLowerCase() === nama.toLowerCase());
    if (d.pid && this.ada(d.pid)) {                                  // ganti nama
      if (sama && sama.id !== d.pid) return J({ error: 'Nama itu sudah dipakai di grup ini' }, 409);
      this.sql.exec('UPDATE pemain SET nama = ? WHERE id = ?', nama, d.pid); this.siarkan(); return J({ id: d.pid, nama, pemain: this.pemain() });
    }
    if (sama) return J({ ...sama, pemain: this.pemain() });          // lanjut sebagai pemain lama
    if (this.pemain().length >= MAKS_PEMAIN) return J({ error: `Grup ini sudah penuh (${MAKS_PEMAIN} orang)` }, 409);
    const id = 'p' + crypto.randomUUID().replace(/-/g, '').slice(0, 10);
    this.sql.exec('INSERT INTO pemain VALUES (?, ?, ?)', id, nama, Date.now()); this.siarkan();
    return J({ id, nama, pemain: this.pemain() });
  }

  sync(d) {
    const masuk = Array.isArray(d.ev) ? d.ev.slice(0, 300) : [], ditolak = []; let n = this.semua('SELECT COUNT(*) n FROM catatan WHERE pid = ?', d.pid)[0].n, baru = false;
    for (const e of masuk) {
      const o = rapikan(e); if (!o || n >= MAKS_CATATAN) { ditolak.push(e && e.id); continue; }
      const r = this.sql.exec('INSERT OR IGNORE INTO catatan (pid, id, data) VALUES (?, ?, ?)', d.pid, o.id, JSON.stringify(o)); if (r.rowsWritten) { n++; baru = true; }
    }
    if (baru) this.kirim({ t: 'baru', pid: d.pid });
    const r = this.semua('SELECT seq, pid, data FROM catatan WHERE seq > ? ORDER BY seq LIMIT ?', angka(d.sejak, 0, 1e12), HALAMAN);
    return J({ pemain: this.pemain(), ev: r.map(x => [x.pid, JSON.parse(x.data)]), seq: r.length ? r[r.length - 1].seq : angka(d.sejak, 0, 1e12), lagi: r.length === HALAMAN, ditolak });
  }

  /* ---------- PAKET TO ---------- */
  simpanPaket(p) { p.ts = Math.max(Date.now(), (p.ts || 0) + 1); this.sql.exec('INSERT OR REPLACE INTO paket VALUES (?, ?, ?)', p.id, p.ts, JSON.stringify(p)); this.kirim({ t: 'to' }); return J({ id: p.id, ts: p.ts, jumlah: p.soal.length }); }
  bacaPaket(id) { const r = this.semua('SELECT data FROM paket WHERE id = ?', String(id || ''))[0]; return r && JSON.parse(r.data); }
  paket(d) {   // nomor yang sama diganti, nomor baru ditambahkan, jadi part yang sama boleh dicicil
    const x = d.paket || {}, nama = teks(x.nama, 40), part = teks(x.part, 10); if (!IDP.test(x.id || '') || !nama || !part) return J({ error: 'Nama atau part belum diisi' }, 400);
    if (!Array.isArray(x.soal) || !x.soal.length || x.soal.length > 200) return J({ error: 'Tidak ada soal di paket ini' }, 400);
    const soal = x.soal.map(rapikanSoal); if (soal.includes(null)) return J({ error: `Soal ${x.soal[soal.indexOf(null)]?.sub || ''} nomor ${x.soal[soal.indexOf(null)]?.no || '?'} tidak lengkap` }, 400);
    const lama = this.bacaPaket(x.id); if (!lama && this.semua('SELECT COUNT(*) n FROM paket')[0].n >= MAKS_PAKET) return J({ error: `Maksimal ${MAKS_PAKET} paket` }, 409);
    const m = new Map((lama?.soal || []).map(s => [s.sub + s.no, s])); for (const s of soal) { const l = m.get(s.sub + s.no); if (s.g && l?.v) s.v = l.v; m.set(s.sub + s.no, s); }
    const isi = [...m.values()].sort((a, b) => SUB.indexOf(a.sub) - SUB.indexOf(b.sub) || a.no - b.no); if (isi.length > 200 || JSON.stringify(isi).length > 1500000) return J({ error: 'Paket terlalu besar' }, 413);
    return this.simpanPaket({ id: x.id, nama, part, ts: lama?.ts, soal: isi });
  }
  gambar(d) {
    const p = this.bacaPaket(d.id), s = p?.soal.find(x => x.sub === d.sub && x.no === d.no); if (!s?.g) return J({ error: 'Soal tidak ditemukan' }, 404);
    let b; try { b = Uint8Array.from(atob(String(d.data || '')), c => c.charCodeAt(0)); } catch { return J({ error: 'Gambar rusak' }, 400); }
    if (b[0] !== 0xff || b[1] !== 0xd8 || b[2] !== 0xff) return J({ error: 'Gambar tidak dikenali' }, 400); if (b.length > MAKS_GAMBAR) return J({ error: 'Gambar terlalu besar' }, 413);
    s.v = Date.now(); this.sql.exec('INSERT OR REPLACE INTO gambar VALUES (?, ?, ?, ?)', `t:${p.id}:${s.sub}${s.no}`, s.v, 'image/jpeg', b.buffer); return this.simpanPaket(p);
  }
  sembunyi(d) { const p = this.bacaPaket(d.id); if (!p) return J({ error: 'Paket tidak ditemukan' }, 404); p.sembunyi = true; return this.simpanPaket(p); }

  harian(d) {   // aplikasi pertama yang membuka hari itu menentukan soalnya; yang lain menerima soal yang sama
    const now = Date.now(); if (!HARI.test(d.hari || '') || Math.abs(Date.parse(d.hari) - now) > 2 * 864e5) return J({ error: 'Tanggal di HP tidak sesuai' }, 400);
    if (!Array.isArray(d.q) || !d.q.length || d.q.length > 20 || !d.q.every(x => QID.test(x))) return J({ error: 'Soal tidak valid' }, 400);
    this.sql.exec('INSERT OR IGNORE INTO harian VALUES (?, ?)', d.hari, JSON.stringify(d.q));
    return J({ q: JSON.parse(this.semua('SELECT q FROM harian WHERE hari = ?', d.hari)[0].q) });
  }

  /* ---------- RUANG BARENG ---------- */
  soket(kecuali) { return this.ctx.getWebSockets().filter(w => w !== kecuali && w.readyState === 1); }
  hadir(kecuali) { return [...new Set(this.soket(kecuali).map(w => (w.deserializeAttachment() || {}).pid))]; }
  kirim(o, kecuali) { const s = JSON.stringify(o); for (const w of this.soket(kecuali)) try { w.send(s); } catch { } }
  siarkan(kecuali) {
    const r = this.baca('r', null), hadir = this.hadir(kecuali), pemain = this.pemain();
    for (const w of this.soket(kecuali)) {
      const { pid } = w.deserializeAttachment() || {}; let ruang = null;
      if (r) { // mode cermat: pilihan orang lain disembunyikan sampai semua menjawab
        const jwb = {}; for (const p in r.jwb) { jwb[p] = { ...r.jwb[p] }; if (r.fase === 'jawab' && r.mode === 'cermat' && p !== pid && jwb[p][r.i]) jwb[p][r.i] = [-2, jwb[p][r.i][1]]; }
        ruang = { ...r, jwb };
      }
      try { w.send(JSON.stringify({ t: 'ruang', now: Date.now(), hadir, pemain, ruang })); } catch { }
    }
  }
  cekLengkap(r, kecuali) {
    if (!r || r.fase !== 'jawab' || r.mode !== 'cermat') return false;
    const h = this.hadir(kecuali).filter(p => r.ikut.includes(p)); if (!h.length || !h.every(p => r.jwb[p] && r.jwb[p][r.i])) return false;
    r.fase = 'buka'; return true;
  }
  async webSocketMessage(ws, m) {
    if (typeof m !== 'string' || m.length > 20000) return; let d; try { d = JSON.parse(m); } catch { return; }
    const { pid } = ws.deserializeAttachment() || {}; if (!pid) return; let r = this.baca('r', null); const now = Date.now();
    if (d.t === 'chat') {
      const isi = teks(d.isi, 300); if (!isi) return; const c = this.baca('chat', []), x = { id: crypto.randomUUID().slice(0, 8), pid, isi, ts: now };
      this.tulis('chat', [...c, x].slice(-40)); this.kirim({ t: 'chat', satu: x }); return;
    }
    if (d.t === 'prog') {   // kemajuan saat masing-masing mengerjakan: hanya jumlah terjawab, tanpa isi jawaban
      const s = this.baca('prog', {}), x = d.p; if (x) s[pid] = { k: teks(x.k, 60), j: teks(x.j, 60), n: Math.round(angka(x.n, 0, 200)), tot: Math.round(angka(x.tot, 1, 200)), batas: angka(x.batas, 0, now + 4 * 36e5), fin: !!x.fin, ts: now }; else delete s[pid];
      this.tulis('prog', s); this.kirim({ t: 'prog', prog: s }, ws); return;
    }
    if (d.t === 'sesi') {   // progres pemain ini, diteruskan ke perangkatnya yang lain saja
      const x = rapikanSesi(d.x); if (!x) return; const l = this.semua('SELECT data FROM sesi WHERE pid = ? AND id = ?', pid, x.id)[0], lama = l && JSON.parse(l.data);
      if (!l && this.semua('SELECT COUNT(*) n FROM sesi WHERE pid = ?', pid)[0].n >= 500) return; if (lama?.st !== 'hapus' && lama && x.st !== 'hapus' && lama.q.join() !== x.q.join()) return;
      const g = gabungSesi(lama, x), isi = JSON.stringify(g); this.sql.exec('INSERT OR REPLACE INTO sesi VALUES (?, ?, ?, ?)', pid, g.id, g.ts, isi);
      const kabar = JSON.stringify({ t: 'sesi', semua: [g] }); for (const w of this.soket()) if ((w !== ws || isi !== JSON.stringify(x)) && (w.deserializeAttachment() || {}).pid === pid) try { w.send(kabar); } catch { }
      return;
    }
    if (d.t === 'mulai') {
      if (r && r.fase !== 'selesai' && now - r.mulai < 36e5 && this.hadir().some(p => p !== pid && r.ikut.includes(p))) return this.siarkan();
      if (!Array.isArray(d.q) || !d.q.length || d.q.length > 130 || !d.q.every(x => QID.test(x))) return;
      const mode = ['diskusi', 'ujian', 'bahas'].includes(d.mode) ? d.mode : 'cermat', w = mode === 'cermat' ? d.q.map((_, i) => angka(d.w?.[i], 20, 180)) : null;   // w: jatah detik tiap soal
      r = { id: now.toString(36) + crypto.randomUUID().slice(0, 4), mode, w, q: d.q, i: 0, fase: { ujian: 'tunggu', bahas: 'bahas' }[mode] || 'jawab', k: teks(d.k, 60), sejak: now, mulai: now, batas: w ? now + w[0] * 1000 : 0, oleh: pid, ikut: [pid], jwb: {}, nama: teks(d.nama, 60) };
    } else {
      if (!r || d.r !== r.id) return;
      if (d.t === 'ikut') { if (r.ikut.includes(pid)) return this.siarkan(); r.ikut.push(pid); }
      else if (!r.ikut.includes(pid)) return;
      else if (d.t === 'start') { if (r.mode !== 'ujian' || r.fase !== 'tunggu') return; r.fase = 'selesai'; r.start = now; }   // ujian serentak: ruang tunggu selesai, tiap aplikasi menjalankan sesinya sendiri
      else if (d.t === 'ke') { if (r.fase !== 'bahas' || !Number.isInteger(d.i) || !r.q[d.i]) return; r.i = d.i; r.mulai = now; }   // bahas bareng: nomor yang tampil sama untuk semua
      else if (d.t === 'jawab') {
        if (r.fase !== 'jawab' || d.i !== r.i || (r.mode === 'cermat' && r.jwb[pid]?.[r.i])) return;
        (r.jwb[pid] ||= {})[r.i] = [Math.round(angka(d.p, -1, 4)), Math.round(angka((now - r.mulai) / 1000, 0, 900))]; this.cekLengkap(r);
      } else if (d.t === 'buka') { if (r.fase !== 'jawab' || d.i !== r.i || (r.mode === 'cermat' && now < r.batas - 800)) return; r.fase = 'buka'; }
      else if (d.t === 'lanjut') {
        if (r.fase !== 'buka' || d.i !== r.i) return;
        if (r.i + 1 >= r.q.length) r.fase = 'selesai'; else { r.i++; r.fase = 'jawab'; r.mulai = now; r.batas = r.mode === 'cermat' ? now + (r.w?.[r.i] || r.detik || 75) * 1000 : 0; }
      } else if (d.t === 'akhiri') { if (r.fase === 'jawab' && r.i) r.i--; r.fase = 'selesai'; }   // soal yang belum dibuka tidak dihitung
      else return;
    }
    this.tulis('r', r); this.siarkan();
  }
  async webSocketClose(ws) { this.pergi(ws); }
  async webSocketError(ws) { this.pergi(ws); }
  pergi(ws) { const r = this.baca('r', null); if (this.cekLengkap(r, ws)) this.tulis('r', r); this.siarkan(ws); }
}
