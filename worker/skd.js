/* Arsir (latihan SKD, /skd/): satu Durable Object per grup belajar. Kode grup di link berfungsi sebagai kunci.
   Isi: pemain, catatan jawaban (hanya ditambah, tidak pernah ditimpa), drill harian, dan ruang "kerjakan bareng" (WebSocket).
   Kunci jawaban tidak ada di server: aplikasi yang menilai, server hanya menyimpan pilihan. */
import { DurableObject } from 'cloudflare:workers';

const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
const KODE = /^[a-z0-9]{10,20}$/, QID = /^[a-zA-Z0-9:]{2,40}$/, HARI = /^\d{4}-\d{2}-\d{2}$/;
const JENIS = new Set(['drill', 'trik', 'mini', 'full', 'ulangan', 'materi', 'bareng', 'to', 'tag', 'del']);
const MAKS_PEMAIN = 8, MAKS_CATATAN = 6000, HALAMAN = 400;
const teks = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
const angka = (v, a, b) => { v = Number(v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : a; };

export async function handleSkd(request, env, url) {
  const [, , , kode, aksi] = url.pathname.split('/');
  if (!KODE.test(kode || '')) return J({ error: 'Kode grup tidak valid' }, 400);
  if (!env.SKD) return J({ error: 'Server belum siap' }, 503);
  if (Number(request.headers.get('Content-Length') || 0) > 400000) return J({ error: 'Data terlalu besar' }, 413);
  if (!['info', 'gabung', 'sync', 'harian', 'ws'].includes(aksi)) return J({ error: 'Tidak ditemukan' }, 404);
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

export class SkdHub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS pemain (id TEXT PRIMARY KEY, nama TEXT, ts INTEGER);
      CREATE TABLE IF NOT EXISTS catatan (seq INTEGER PRIMARY KEY AUTOINCREMENT, pid TEXT, id TEXT, data TEXT, UNIQUE(pid, id));
      CREATE TABLE IF NOT EXISTS harian (hari TEXT PRIMARY KEY, q TEXT);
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
      this.siarkan(); return new Response(null, { status: 101, webSocket: a });
    }
    if (aksi === 'info') return J({ pemain: this.pemain() });
    if (request.method !== 'POST') return J({ error: 'Metode salah' }, 405);
    let d; try { d = await request.json(); } catch { return J({ error: 'JSON rusak' }, 400); }
    if (aksi === 'gabung') return this.gabung(d);
    if (!this.ada(d.pid)) return J({ error: 'Pemain tidak dikenal' }, 403);
    return aksi === 'sync' ? this.sync(d) : this.harian(d);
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
    if (typeof m !== 'string' || m.length > 6000) return; let d; try { d = JSON.parse(m); } catch { return; }
    const { pid } = ws.deserializeAttachment() || {}; if (!pid) return; let r = this.baca('r', null); const now = Date.now();
    if (d.t === 'chat') {
      const isi = teks(d.isi, 300); if (!isi) return; const c = this.baca('chat', []), x = { id: crypto.randomUUID().slice(0, 8), pid, isi, ts: now };
      this.tulis('chat', [...c, x].slice(-40)); this.kirim({ t: 'chat', satu: x }); return;
    }
    if (d.t === 'mulai') {
      if (r && r.fase !== 'selesai' && now - r.sejak < 36e5 && this.hadir().some(p => p !== pid && r.ikut.includes(p))) return this.siarkan();
      if (!Array.isArray(d.q) || !d.q.length || d.q.length > 30 || !d.q.every(x => QID.test(x))) return;
      const mode = d.mode === 'diskusi' ? 'diskusi' : 'cermat', detik = mode === 'cermat' ? angka(d.detik, 20, 180) : 0;
      r = { id: now.toString(36) + crypto.randomUUID().slice(0, 4), mode, detik, q: d.q, i: 0, fase: 'jawab', sejak: now, mulai: now, batas: detik ? now + detik * 1000 : 0, oleh: pid, ikut: [pid], jwb: {}, nama: teks(d.nama, 40) };
    } else {
      if (!r || d.r !== r.id) return;
      if (d.t === 'ikut') { if (r.ikut.includes(pid)) return this.siarkan(); r.ikut.push(pid); }
      else if (!r.ikut.includes(pid)) return;
      else if (d.t === 'jawab') {
        if (r.fase !== 'jawab' || d.i !== r.i || (r.mode === 'cermat' && r.jwb[pid]?.[r.i])) return;
        (r.jwb[pid] ||= {})[r.i] = [Math.round(angka(d.p, -1, 4)), Math.round(angka((now - r.mulai) / 1000, 0, 900))]; this.cekLengkap(r);
      } else if (d.t === 'buka') { if (r.fase !== 'jawab' || d.i !== r.i || (r.mode === 'cermat' && now < r.batas - 800)) return; r.fase = 'buka'; }
      else if (d.t === 'lanjut') {
        if (r.fase !== 'buka' || d.i !== r.i) return;
        if (r.i + 1 >= r.q.length) r.fase = 'selesai'; else { r.i++; r.fase = 'jawab'; r.mulai = now; r.batas = r.detik ? now + r.detik * 1000 : 0; }
      } else if (d.t === 'akhiri') r.fase = 'selesai';
      else return;
    }
    this.tulis('r', r); this.siarkan();
  }
  async webSocketClose(ws) { this.pergi(ws); }
  async webSocketError(ws) { this.pergi(ws); }
  pergi(ws) { const r = this.baca('r', null); if (this.cekLengkap(r, ws)) this.tulis('r', r); this.siarkan(ws); }
}
