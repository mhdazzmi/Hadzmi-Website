/* Tampilan Arsir. Soal & pengaturan: soal.js · pembuat soal: gen.js · logika: inti.js · pembaca file TO: impor.js · server: worker/skd.js */
import * as I from './inti.js';
import { bacaTO, FORMAT } from './impor.js';
import { gabungSesi } from './sesi.js';
const { KONFIG: K, MATERI, SUB, soal, hari } = I;
const $ = (s, el = document) => el.querySelector(s), app = $('#app'), dlg = $('#dlg');
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const kaya = s => h(s).replace(/\[\[([^\]/]+)\/([^\]]+)\]\]/g, '<span class="pec"><span>$1</span><span>$2</span></span>');
/* teks soal TO: tabel, daftar, tebal, miring, pecahan. Semua di-escape dulu. */
const baris = s => kaya(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(?!\s)([^*]+?)\*/g, '<i>$1</i>').replace(/`([^`]+)`/g, '<code>$1</code>');
function md(s) {
  const l = s.split('\n'), out = [], sel = b => b.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
  for (let i = 0; i < l.length; i++) {
    const b = l[i]; let x;
    if (/^\s*```/.test(b)) { const k = []; while (++i < l.length && !/^\s*```/.test(l[i])) k.push(l[i]); out.push(`<pre>${h(k.join('\n'))}</pre>`); }
    else if (/^\s*\|/.test(b)) { const t = []; while (i < l.length && /^\s*\|/.test(l[i])) t.push(l[i++]); i--; const g = t.findIndex(r => /^[\s|:-]+$/.test(r) && r.includes('-')), kep = g === 1 ? sel(t[0]) : null, isi = t.slice(g + 1); out.push(`<div class="geser"><table class="tabel">${kep?.some(Boolean) ? `<tr>${kep.map(c => `<th scope="col">${baris(c)}</th>`).join('')}</tr>` : ''}${isi.map(r => `<tr>${sel(r).map(c => `<td class="${c === '?' ? 'tanya-tanda' : ''}">${baris(c)}</td>`).join('')}</tr>`).join('')}</table></div>`); }
    else if ((x = b.match(/^(\s*)(?:[*-]|(\d+\.))\s+(.*)$/))) out.push(`<p class="li${x[1].length > 1 ? ' dalam' : ''}"><span>${x[2] || '•'}</span><span>${baris(x[3])}</span></p>`);
    else if ((x = b.match(/^>\s?(.*)$/))) { const k = [x[1]]; while (/^>/.test(l[i + 1] || '')) k.push(l[++i].replace(/^>\s?/, '')); out.push(`<p class="kutip">${k.filter(Boolean).map(baris).join('<br>')}</p>`); }
    else if (b.trim()) { const k = [b]; while (l[i + 1]?.trim() && !/^\s*(```|\||>|[*-]\s|\d+\.\s)/.test(l[i + 1])) k.push(l[++i]); out.push(`<p>${k.map(baris).join('<br>')}</p>`); }
  }
  return `<div class="md">${out.join('')}</div>`;
}
const NAMA_SUB = { TWK: 'Wawasan Kebangsaan', TIU: 'Intelegensia Umum', TKP: 'Karakteristik Pribadi' };
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const tgl = d => { const [y, m, t] = d.split('-'); return `${+t} ${BULAN[m - 1]}`; };
const rentang = (a, b) => a.slice(0, 7) === b.slice(0, 7) ? `${+a.slice(8)}–${tgl(b)}` : `${tgl(a)} – ${tgl(b)}`;
const jam = d => { d = Math.max(0, Math.ceil(d)); const j = Math.floor(d / 3600), m = Math.floor(d % 3600 / 60), s = String(d % 60).padStart(2, '0'); return j ? `${j}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };
const dtk = v => Math.round(v) + ' dtk', pc = v => Math.round(v * 100) + '%', HURUF = 'ABCDE';
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const IK = {
  rumah: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>', pensil: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>', peta: '<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>',
  orang: '<circle cx="9" cy="9" r="3.2"/><path d="M3.5 19c.4-3.2 2.6-5 5.5-5s5.100 1.800 5.500 5M15.500 6.200a3 3 0 0 1 0 5.600M17 14.300c2 .600 3.300 2.200 3.600 4.700"/>', kanan: '<path d="M9 5l7 7-7 7"/>', kiri: '<path d="M15 5l-7 7 7 7"/>', tutup: '<path d="M6 6l12 12M18 6L6 18"/>',
  cek: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', silang: '<path d="M7 7l10 10M17 7L7 17"/>', atur: '<circle cx="12" cy="8" r="3.500"/><path d="M5 20c.5-4 3.300-6 7-6s6.500 2 7 6"/>', bagi: '<path d="M12 15V4M8 7.500L12 4l4 3.500M5 13v6h14v-6"/>', kirim: '<path d="M4 12L20 4l-5 16-3.500-6.500z"/>',
  kotak: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>', tambah: '<path d="M12 5v14M5 12h14"/>', hapus: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', petir: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>', ulang: '<path d="M19 12a7 7 0 1 1-2-5M18 3v4.500h-4.500"/>', lembar: '<path d="M6 3h12v18H6zM9.500 8h5M9.500 12h5M9.500 16h3"/>'
};
const ik = n => `<svg class="ik" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IK[n]}</svg>`;
const LOGO = '<svg viewBox="0 0 26 26" aria-hidden="true"><g fill="none" stroke="var(--aksen)" stroke-width="2.200"><circle cx="6.500" cy="6.500" r="4.700"/><circle cx="19.500" cy="6.500" r="4.700"/><circle cx="6.500" cy="19.500" r="4.700"/></g><circle cx="19.500" cy="19.500" r="5.800" fill="var(--aksen)"/></svg>';

/* ================= DATA ================= */
const muatLS = (k, b) => { try { return JSON.parse(localStorage.getItem(k)) ?? b; } catch { return b; } };
const simpanLS = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const kodeURL = new URLSearchParams(location.search).get('g');
let G = /^[a-z0-9]{10,20}$/.test(kodeURL || '') ? kodeURL : null, D = null, S = null, offline = false;
const DKOSONG = () => ({ me: null, pemain: [], ev: {}, seq: 0, antre: [], harian: {} });
const simpan = () => { if (!simpanLS('skd:g:' + G, D)) toast('Penyimpanan HP penuh. Data baru mungkin tidak tersimpan.'); };
const simpanSesi = () => simpanLS('skd:s:' + G, S);
let J = [], M = [];   // J: progres yang disimpan (waktu berhenti). M: id sesi yang sudah ditutup
const simpanJ = () => simpanLS('skd:j:' + G, J), kunciSesi = x => x.kunci || x.kind, tersimpan = () => J.filter(x => x.pid === D.me.id);
const cariSimpanan = k => tersimpan().filter(x => kunciSesi(x) === k).sort((a, b) => b.jedaAt - a.jedaAt)[0], buangSimpanan = k => tersimpan().filter(x => kunciSesi(x) === k).forEach(x => tutupSesi(x.id));

/* Progres disalin ke server grup supaya sama di semua perangkat pemain ini (lihat sesi.js) */
const lengkapi = x => { x.ts ||= x.mulai; x.at ||= x.pick.map(p => p < 0 ? 0 : x.mulai); return x; };
const bungkus = (x, st) => ({ id: x.id, st, ts: x.ts, kind: x.kind, judul: x.judul, kunci: x.kunci || '', acuan: x.acuan, hari: x.hari, q: x.q, i: x.i, pick: x.pick, ragu: x.ragu.map(Number), secs: x.secs.map(v => Math.round(v * 10) / 10), at: x.at, mulai: x.mulai, batas: x.batas || 0, menit: x.menit || 0, jedaAt: x.jedaAt || 0 });
const kirimMentah = o => ws?.readyState === 1 && ws.send(JSON.stringify(o));
let tundaKirim; const kirimSesi = (ms = 300) => { clearTimeout(tundaKirim); const f = () => { if (S && !S.langsung) kirimMentah({ t: 'sesi', x: bungkus(S, 'jalan') }); }; ms ? tundaKirim = setTimeout(f, ms) : f(); };
const ubah = i => { S.ts = Date.now(); if (i != null) S.at[i] = S.ts; simpanSesi(); kirimSesi(); };
function tutupSesi(id) { if (!M.includes(id)) M = [...M, id].slice(-200); simpanLS('skd:m:' + G, M); J = J.filter(x => x.id !== id); simpanJ(); kirimMentah({ t: 'sesi', x: { id, st: 'hapus' } }); }
const tertunda = new Map();   // sesi dari perangkat lain yang soal TO-nya belum termuat
function terimaSesi(semua, awal) {
  let ganti = false; const kini = JSON.stringify([S, J]);
  for (const x of semua) {
    if (x.st === 'hapus' || M.includes(x.id) || punya().some(e => e.id === x.id)) {
      if (x.st !== 'hapus') tutupSesi(x.id); else if (!M.includes(x.id)) { M = [...M, x.id].slice(-200); simpanLS('skd:m:' + G, M); }
      J = J.filter(y => y.id !== x.id); if (S?.id === x.id) { S = null; if (location.hash === '#sesi') { toast('Sesi ini sudah ditutup dari perangkatmu yang lain'); ganti = true; } } continue;
    }
    if (!x.q.every(soal)) { tertunda.set(x.id, x); muatPaket(); continue; }
    const di = S?.id === x.id, l = di ? S : J.find(y => y.id === x.id), g = l ? gabungSesi(bungkus(l, di ? 'jalan' : 'jeda'), x) : x, { st, ...o } = g; o.ragu = o.ragu.map(Boolean); o.pid = D.me.id; if (!o.kunci) delete o.kunci;
    J = J.filter(y => y.id !== x.id); if (di) { S = null; if (location.hash === '#sesi') o.i = l.i; }
    if (st === 'jalan' && !S) S = { ...o, buka: false, jedaAt: 0 };
    else { J.push({ ...o, jedaAt: o.jedaAt || o.ts }); if (di && location.hash === '#sesi') { toast('Progres disimpan dari perangkatmu yang lain'); ganti = true; } }
  }
  if (kini !== JSON.stringify([S, J])) { simpanSesi(); simpanJ(); if (ganti) { if (dlg.open) dlg.close(); buka('#to', true); } else location.hash === '#sesi' && S ? gambar() : segarkan(); }
  if (awal) { M.slice(-30).forEach(id => { if (!semua.some(x => x.id === id && x.st === 'hapus')) kirimMentah({ t: 'sesi', x: { id, st: 'hapus' } }); }); tersimpan().forEach(x => kirimMentah({ t: 'sesi', x: bungkus(x, 'jeda') })); kirimSesi(0); }
}
const punya = (pid = D.me.id) => D.ev[pid] || [], semua = () => Object.values(D.ev).flat();
const nama = pid => (D.pemain.find(p => p.id === pid) || {}).nama || 'Teman', teman = () => D.pemain.filter(p => p.id !== D.me.id);
const urutPemain = () => [...D.pemain].sort((a, b) => (b.id === D.me.id) - (a.id === D.me.id));

async function api(aksi, isi) {
  const r = await fetch(`/api/skd/${G}/${aksi}`, isi ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) } : {});
  const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'Server bermasalah. Coba lagi.'), { status: r.status }); return j;
}
const pesanGalat = e => e.status ? e.message : 'Tidak ada koneksi. Periksa internet, lalu coba lagi.';
let sinkronJalan = null, sinkronLagi = false;
function sinkron() {
  if (!D?.me) return; if (sinkronJalan) { sinkronLagi = true; return sinkronJalan; }
  return sinkronJalan = (async () => {
    let berubah = false;
    try {
      for (let k = 0; k < 60; k++) {
        const kirim = D.antre.slice(0, 40), r = await api('sync', { pid: D.me.id, sejak: D.seq, ev: kirim }), terkirim = new Set(kirim.map(e => e.id));
        D.antre = D.antre.filter(e => !terkirim.has(e.id)); D.pemain = r.pemain; D.seq = r.seq;
        for (const [pid, e] of r.ev) { const l = D.ev[pid] ||= []; if (!l.some(x => x.id === e.id)) { l.push(e); berubah = true; } }
        if (!r.lagi && !D.antre.length) break;
      }
      if (offline) berubah = true; offline = false;
    } catch (e) { if (!offline) berubah = true; offline = true; }
    simpan(); sinkronJalan = null; if (berubah) segarkan(); if (sinkronLagi) { sinkronLagi = false; sinkron(); }
  })();
}
function catat(e) { e = { id: uid(e.kind[0]), ts: Date.now(), day: hari(), ...e }; if (punya().some(x => x.id === e.id)) return e; (D.ev[D.me.id] ||= []).push(e); D.antre.push(e); simpan(); sinkron(); return e; }

/* ================= RUANG LANGSUNG ================= */
let ws = null, R = { hadir: [], ruang: null, chat: [], beda: 0, sambung: false }, coba = 0, tundaWS;
function sambung() {
  if (!D?.me || document.hidden || (ws && ws.readyState < 2)) return; clearTimeout(tundaWS);
  const w = ws = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/skd/${G}/ws?pid=${D.me.id}`);
  w.onopen = () => { coba = 0; R.sambung = true; kirimProgres(); muatPaket(); };   // kabar soal baru bisa terlewat selama terputus
  w.onmessage = m => {
    if (m.data === 'pong') return; const d = JSON.parse(m.data);
    if (d.t === 'baru') { sinkron(); return; }
    if (d.t === 'sesi') { terimaSesi(d.semua, d.awal); return; }
    if (d.t === 'to') { muatPaket(); return; }
    if (d.t === 'prog') { const lama = kawan; kawan = d.prog; if (location.hash !== '#sesi') for (const [p, x] of Object.entries(kawan)) if (p !== D.me.id && !x.fin && x.n === 0 && lama[p]?.k !== x.k && Date.now() - x.ts < 2e4) toast(`${nama(p)} mulai mengerjakan ${x.j}`); gambarKawan(); return; }
    if (d.t === 'chat') { R.chat = d.semua || [...R.chat, d.satu].slice(-40); if (d.satu && d.satu.pid !== D.me.id && !/^#(ruang|bareng)/.test(location.hash)) toast(`${nama(d.satu.pid)}: ${d.satu.isi}`); gambarChat(); return; }
    if (d.t === 'ruang') {
      const lama = R.ruang; R.hadir = d.hadir; R.ruang = d.ruang; R.beda = d.now - Date.now(); D.pemain = d.pemain; const r = d.ruang;
      if (r && r.fase !== 'selesai' && !r.ikut.includes(D.me.id) && lama?.id !== r.id && !/^#(ruang|bareng)/.test(location.hash)) toast(`${nama(r.oleh)} mengajak ${r.mode === 'bahas' ? 'bahas' : 'kerjakan'} ${r.nama} bareng`);
      if (r && r.q.some(q => q.startsWith('t:') && !soal(q))) muatPaket();
      if (r && r.fase === 'selesai') { catatRuang(r); mulaiUjian(r); } if (r && lama && r.id === lama.id && (r.i !== lama.i || r.fase !== lama.fase) && location.hash === '#ruang') scrollTo(0, 0); segarkan();
    }
  };
  w.onclose = () => { if (ws !== w) return; ws = null; R.sambung = false; R.hadir = []; segarkan(); clearTimeout(tundaWS); tundaWS = setTimeout(sambung, Math.min(30000, 1000 * 2 ** coba++)); };
}
const kirimWS = o => { if (ws?.readyState === 1) { ws.send(JSON.stringify(o)); return true; } toast('Belum tersambung. Tunggu sebentar.'); sambung(); };
// Ujian serentak: begitu ruang tunggu dimulai, tiap peserta mengerjakan sesinya sendiri dengan batas waktu yang sama
function mulaiUjian(r) {
  if (r?.mode !== 'ujian' || !r.start || !r.ikut.includes(D.me.id) || D.ujian === r.id || S || M.includes('s' + r.id) || punya().some(e => e.id === 's' + r.id) || !r.q.every(soal)) return;
  const batas = r.start + I.menitPaket(r.q) * 6e4 - R.beda; if (Date.now() >= batas) return;
  D.ujian = r.id; simpan(); if (dlg.open) dlg.close(); mulai({ id: 's' + r.id, kind: 'paket', judul: r.nama, q: r.q, kunci: r.k, menit: I.menitPaket(r.q), batas }); toast('Ujian dimulai');
}
function catatRuang(r) {
  if (r.mode === 'ujian' || r.mode === 'bahas') return;
  const j = r.jwb[D.me.id]; if (!j || !r.ikut.includes(D.me.id)) return; const id = 'r' + r.id; if (punya().some(e => e.id === id) || r.q.some(q => q.startsWith('t:') && !soal(q))) return;   // paket belum termuat: dicatat setelah muatPaket
  const ans = r.q.slice(0, r.i + 1).map((q, i) => { const p = j[i] || [-1, 0], s = soal(q); return s ? [q, I.skor(s, p[0]), 5, p[1], p[0]] : null; }).filter(Boolean);
  if (ans.length) catat({ id, kind: 'bareng', ts: r.sejak, day: hari(r.sejak), ans, judul: r.nama });
}

/* ================= SESI MENGERJAKAN ================= */
function mulai(o) {
  const n = o.q.length; S = { id: uid('s'), i: 0, pick: Array(n).fill(-1), secs: Array(n).fill(0), ragu: Array(n).fill(false), buka: false, mulai: Date.now(), hari: hari(), ...o }; if (o.menit && !o.batas) S.batas = Date.now() + o.menit * 6e4;
  S.acuan = S.kind === 'drill' ? 'drill' + S.hari : S.id; if (S.kind === 'drill') S.kunci = 'drill' + S.hari; lengkapi(S); simpanSesi(); kirimSesi(); kirimProgres(); buka('#sesi');
}
async function mulaiDrill() {
  const d = hari(); let q = D.harian[d];
  if (!q) {
    const usul = I.drillHarian(I.acak(I.hash(G + d)), semua(), I.pakaiTerakhir(semua()));
    try { q = (await api('harian', { pid: D.me.id, hari: d, q: usul })).q; } catch (e) { if (e.status) return toast(e.message); q = usul; toast('Sedang offline. Soal bisa berbeda dengan soal temanmu.'); }
    D.harian = { [d]: q }; simpan();
  }
  const tambahan = I.jatuhTempo(punya(), d).filter(x => !q.includes(x)).slice(0, K.drill.maksUlangan);
  mulai({ kind: 'drill', judul: 'Drill harian', q: [...q, ...tambahan], menit: K.drill.menit, hari: d });
}
const mulaiMateri = (m, n = 10) => mulai({ kind: 'materi', judul: MATERI[m].nama, q: I.ambil(m, n, I.acak(Date.now()), I.pakaiTerakhir(punya())), langsung: true });
function jeda() {
  const now = Date.now(), x = { ...S, pid: D.me.id, jedaAt: now, ts: now }; clearTimeout(tundaKirim); S = null; simpanSesi(); J.push(x); simpanJ(); kirimMentah({ t: 'sesi', x: bungkus(x, 'jeda') }); kosongkanProgres();
  if (dlg.open) dlg.close(); buka(JENIS_TO.includes(x.kind) ? '#to' : '#beranda', true); toast('Progres disimpan. Waktu berhenti.');
}
function teruskan(id) {
  const x = tersimpan().find(y => y.id === id); if (!x || !cekSesi()) return; if (!x.q.every(soal)) return toast('Soal TO ini belum termuat. Sambungkan internet dulu.');
  const { pid, jedaAt, ...o } = x, d = Date.now() - jedaAt; S = { ...o, mulai: o.mulai + d, batas: o.batas && o.batas + d }; J = J.filter(y => y.id !== id); simpanJ(); ubah(); kirimProgres(); buka('#sesi');
}
function selesaikan(habis) {
  if (!S) return; kirimProgres(true); let ans = S.q.map((q, i) => [q, I.skor(soal(q), S.pick[i]), 5, Math.round(S.secs[i]), S.pick[i]]); if (S.langsung) ans = ans.filter(a => a[4] >= 0);
  const s = S; S = null; simpanSesi(); if (!s.langsung) tutupSesi(s.id); if (!ans.length) { buka('#drilling', true); return; }
  const e = catat({ id: s.id, kind: s.kind, day: s.kind === 'drill' ? s.hari : hari(), ans, judul: s.judul, det: Math.round((Math.min(Date.now(), s.batas || Infinity) - s.mulai) / 1000) });
  if (habis) toast('Waktu habis. Jawabanmu sudah disimpan.'); if (dlg.open) dlg.close(); buka(`#hasil/${D.me.id}/${e.id}`, true);
}
function pilih(i, p) {
  if (!S || (S.langsung && S.buka)) return; S.pick[S.i] = p; if (S.langsung) S.buka = true; ubah(S.i); gambar(); kirimProgres();
  if (S.langsung) $('.bahas')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function pindah(i) { if (!S || i < 0 || i >= S.q.length) return; S.i = i; S.buka = false; ubah(); if (dlg.open) dlg.close(); gambar(); scrollTo(0, 0); }

let akhirTik = performance.now(), hitung = 0;
setInterval(() => {
  const now = performance.now(), d = Math.min(2, (now - akhirTik) / 1000); akhirTik = now; if (!D?.me) return;
  if (S) {
    if (S.batas && Date.now() >= S.batas) return selesaikan(true);
    if (location.hash === '#sesi' && !document.hidden && !(S.langsung && S.buka)) {
      S.secs[S.i] += d; if (++hitung % 5 === 0) simpanSesi();
    }
    const el = $('#jam'); if (el && location.hash === '#sesi') { const sisa = S.batas ? (S.batas - Date.now()) / 1000 : null; el.textContent = jam(sisa ?? S.secs[S.i]); el.classList.toggle('tipis', sisa != null && sisa <= 60); }
  }
  const r = R.ruang; if (r && r.fase === 'jawab' && location.hash === '#ruang') {
    const el = $('#jam'), t = Date.now() + R.beda, sisa = r.batas ? (r.batas - t) / 1000 : null; if (el) { el.textContent = jam(sisa ?? (t - r.mulai) / 1000); el.classList.toggle('tipis', sisa != null && sisa <= 10); }
    if (sisa != null && sisa <= -.3 && r.ikut.includes(D.me.id) && ws?.readyState === 1) ws.send(JSON.stringify({ t: 'buka', r: r.id, i: r.i }));
  }
}, 500);
setInterval(() => { if (ws?.readyState === 1) ws.send('ping'); }, 25000);

/* ================= KOMPONEN ================= */
const muka = (pid, k = '') => `<span class="muka ${k} ${pid === D.me.id ? 'aku' : ''} ${R.hadir.includes(pid) && !k.includes('s') ? 'hadir' : ''}" aria-hidden="true">${h(nama(pid).slice(0, 2))}</span>`;
const batang = (kiri, kanan, v, tanda) => `<div class="batang"><div class="ket"><span>${kiri}</span><span class="redup kecil">${kanan}</span></div><div class="alur"><span style="width:${Math.min(100, Math.max(0, v * 100))}%"></span>${tanda != null ? `<i style="left:${Math.min(99.5, tanda * 100)}%"></i>` : ''}</div></div>`;
const status = (ya, a, b) => `<span class="status ${ya ? 'ya' : 'tidak'}">${ik(ya ? 'cek' : 'silang')}${ya ? a : b}</span>`;
const kepala = (judul, balik) => `<header>${balik ? `<a class="bulat" href="${balik}" aria-label="Kembali" style="margin-left:-12px">${ik('kiri')}</a>` : ''}<h1 tabindex="-1">${judul}</h1></header>`;
function isiSoal(s) {
  if (s.md) return `<div class="tanya">${md(s.q)}</div>${s.gbr ? `<img class="foto" src="${gambarSoal(s)}" alt="Gambar soal ${s.sub} nomor ${s.no}">` : ''}`;
  const sel = c => `<td class="${c === '?' ? 'tanya-tanda' : ''}">${kaya(c)}</td>`; let x = `<div class="tanya">${kaya(s.q)}</div>`;
  if (s.tabel) x += `<table class="tabel">${s.kepala ? `<tr>${s.kepala.map(c => `<th scope="col">${h(c)}</th>`).join('')}</tr>` : ''}${s.tabel.map(b => `<tr>${b.map(sel).join('')}</tr>`).join('')}</table>`;
  if (s.kotak) x += `<div class="kotak2">${s.kotak.map(k => `<table class="tabel"><tr>${k.slice(0, 2).map(sel).join('')}</tr><tr>${k.slice(2).map(sel).join('')}</tr></table>`).join('')}</div>`;
  if (s.gambar) { const g = s.gambar.isi.map(v => v ? `<div>${v}</div>` : '<div class="tanya-tanda">?</div>'); x += `<div class="gambar ${s.gambar.jenis}">${s.gambar.jenis === 'analogi' ? `${g[0]}<span>:</span>${g[1]}<span>=</span>${g[2]}<span>:</span>${g[3] || '<div class="tanya-tanda">?</div>'}` : g.join('')}</div>`; }
  return x;
}
/* lihat: { pilih, buka, aksi, siapa(indeks) } */
function opsis(s, acuan, l) {
  const gbr = !!s.o[0].svg, kunci = I.terbaik(s);
  return `<div class="opsis ${gbr ? 'gbr' : ''}">${I.urutan(s, acuan).map((o, k) => {
    const dipilih = l.pilih === o, kelas = l.buka ? (o === kunci ? 'kunci' : dipilih ? 'meleset' : '') : '', orang = l.siapa ? l.siapa(o) : ''; let t = '';
    if (l.buka) t = s.sub === 'TKP' ? `Skor ${5 - o}${dipilih ? ' · pilihanmu' : ''}` : o === kunci ? `${ik('cek')} Jawaban benar${dipilih ? ', pilihanmu' : ''}` : dipilih ? `${ik('silang')} Pilihanmu` : '';
    return `<button class="opsi ${dipilih ? 'pilihan' : ''} ${kelas}" data-a="${l.aksi || ''}" data-o="${o}" ${l.buka || l.kunciin ? 'disabled' : ''} aria-pressed="${dipilih}"><span class="huruf">${HURUF[k]}</span><span class="isi">${gbr ? s.o[o].svg : (s.md ? baris(s.o[o]) : kaya(s.o[o]))}${t || orang ? `<span class="tanda ${!kelas ? 'redup' : ''}">${t}${orang}</span>` : ''}</span></button>`;
  }).join('')}</div>`;
}
const pemilih = p => `<span class="pemilih">${muka(p, 's')}Pilihan ${h(nama(p))}</span>`;
const bahas = s => `<div class="bahas"><h3>Pembahasan · ${h(MATERI[s.m].nama)}</h3>${s.md ? md(s.b) : `<p>${kaya(s.b)}</p>`}</div>`;
const barTO = t => SUB.map(s => batang(`<b>${s}</b>`, `<b style="color:var(--teks)">${t[s]}</b> / ${K.maks[s]} · ${t[s] >= K.passing[s] ? 'lewat' : 'kurang ' + (K.passing[s] - t[s])}`, t[s] / K.maks[s], K.passing[s] / K.maks[s])).join('');
const ketTarget = n => n >= K.target[0] ? 'Sudah masuk target' : `${K.target[0] - n} poin lagi ke target ${K.target[0]}`;
const barisMateri = (m, link) => `<a class="item" href="#materi/${m.m}/${link || D.me.id}">${batang(h(m.nama), m.n ? `${pc(m.capai)} · ${dtk(m.rata)}` : 'belum ada data', m.capai)}${ik('kanan')}</a>`;

/* ================= HALAMAN ================= */
function beranda() {
  const d = hari(), ev = punya(), skd = K.jadwal.find(x => x.skd), sisa = I.selisih(d, skd.mulai), next = K.jadwal.find(x => x.akhir >= d), to = I.daftarTO(ev), t = to[to.length - 1], a = I.analisis(ev), kini = sisa > 0;
  const sudah = pid => punya(pid).find(e => e.kind === 'drill' && e.day === d), aku = sudah(D.me.id), ul = I.jatuhTempo(ev, d).length, run = I.beruntun(ev, d);
  const angka = String(Math.max(0, sisa)).padStart(2, '0');
  return `<div class="hal luas"><header><span class="merek">${LOGO}Arsir</span><button class="bulat kanan" data-a="profil" aria-label="Profil dan grup">${ik('atur')}</button></header>
  ${offline ? `<p class="redup kecil">Sedang offline. ${D.antre.length ? 'Hasil latihan akan dikirim saat tersambung.' : 'Latihan tetap bisa dikerjakan.'}</p>` : ''}
  <div class="kolom"><div><section><div class="mundur"><h1 tabindex="-1">${kini ? `<b>${sisa} hari</b> lagi menuju SKD` : d <= skd.akhir ? 'Masa pelaksanaan SKD' : next ? 'SKD selesai' : 'Seleksi selesai'}</h1>${kini ? `<div class="digit" aria-hidden="true">${[...angka].map(x => `<div>${[...'0123456789'].map(n => `<i class="${n === x ? 'isi' : ''}">${n}</i>`).join('')}</div>`).join('')}</div>` : ''}
  <p class="kecil redup">${next ? `${next.mulai <= d ? 'Sekarang' : 'Terdekat'}: ${next.nama.replace(/^\w/, c => c.toLowerCase())}, ${rentang(next.mulai, next.akhir)}` : ''}</p></div></section>
  ${S ? `<section><div class="utama"><div><h2>${h(S.judul)} belum selesai</h2><p class="kecil">${S.pick.filter(p => p >= 0).length} dari ${S.q.length} soal terjawab${S.batas ? ', waktu tetap berjalan' : ''}</p></div><a class="tombol" href="#sesi">Lanjutkan</a></div></section>` : ''}${daftarSimpanan()}
  <section><div class="utama"><div><h2>Drill hari ini</h2><p class="kecil">${aku ? `Selesai, nilaimu ${I.rekap(aku.ans.slice(0, 10)).skor} dari 50` : `${K.drill.soal} soal, ${K.drill.menit} menit${ul ? `, ditambah ${Math.min(ul, K.drill.maksUlangan)} soal ulangan` : ''}`}</p></div>
  <div class="tumpuk">${urutPemain().map(p => { const e = sudah(p.id); return `<div class="baris">${muka(p.id)}<span>${h(p.nama)}</span><span class="kanan kecil ${e ? 'tebal' : 'redup'}">${e ? (aku ? I.rekap(e.ans.slice(0, 10)).skor + ' / 50' : 'sudah selesai') : 'belum'}</span></div>`; }).join('')}</div>
  ${aku ? `<a class="tombol dua" href="#hasil/${D.me.id}/${aku.id}">${teman().some(p => sudah(p.id)) ? 'Lihat dan bandingkan' : 'Lihat pembahasan'}</a>` : S ? '' : '<button class="tombol" data-a="drill">Mulai drill</button>'}
  ${run > 1 ? `<p class="kecil">Kamu sudah latihan ${run} hari berturut-turut.</p>` : ''}</div></section>
  <section id="kawan" ${kawanHTML() ? '' : 'hidden'}>${kawanHTML()}</section>
  </div><div><section><div class="judul"><h2>Nilai terakhir</h2><button class="tautan" data-a="to">${ik('tambah')}Catat TO</button></div>${t ? `<div class="tumpuk"><div class="baris"><span class="nilai">${t.total}</span><div class="kanan">${status(t.lolos, 'Lolos passing grade', 'Belum lolos')}<p class="kecil redup">${ketTarget(t.total)}</p></div></div>${barTO(t)}<p class="legenda">Garis tegak: passing grade</p><p class="kecil redup">${h(t.nama)}, ${tgl(t.day)}${t.e.kind === 'mini' ? '. Simulasi mini disetarakan ke skala penuh.' : ''}</p></div>` : '<p class="kosong">Belum ada nilai. Catat hasil TO terakhirmu atau kerjakan TO di sini.</p>'}</section>
  <section><div class="judul"><h2>Titik lemahmu</h2>${a.lemah.length ? '<a class="tautan" href="#peta">Lihat analisis</a>' : ''}</div>${a.lemah.length ? `<div class="daftar">${a.lemah.slice(0, 5).map(m => barisMateri(m)).join('')}</div>` : '<p class="kosong">Muncul setelah kamu menjawab sedikitnya 3 soal di satu materi.</p>'}</section>
  <section><details><summary>Jadwal seleksi ${ik('kanan')}</summary><table class="jadwal">${K.jadwal.map(j => `<tr><td class="${j.akhir < d ? 'redup' : ''}">${h(j.nama)}</td><td>${rentang(j.mulai, j.akhir)}</td></tr>`).join('')}</table></details>
  <p class="kecil redup" style="margin-top:10px">${h(K.formasi)}, ${K.kursi} kursi, ${K.kursi * 3} peringkat teratas lanjut SKB. Arsir dibuat sendiri untuk belajar dan bukan situs resmi seleksi CPNS.</p></section></div></div></div>`;
}
const itemAksi = (a, i, j, k, v = '') => `<button class="item" data-a="${a}" data-v="${v}">${ik(i)}<div><h3>${j}</h3><p class="kecil redup">${k}</p></div>${ik('kanan')}</button>`;
const JENIS_TO = ['paket', 'mini', 'full'];
const riwayat = (saringan, kosong) => { const rw = I.sesiSaja(punya()).filter(saringan).sort((a, b) => b.ts - a.ts).slice(0, 12); return rw.length ? `<div class="daftar">${rw.map(e => { const r = I.rekap(e.ans); return `<a class="item" href="#hasil/${D.me.id}/${e.id}"><div><h3>${h(e.judul || e.kind)}</h3><p class="kecil redup">${tgl(e.day)}, ${e.ans.length} soal</p></div><b>${I.punyaSkor(e) ? I.skala(e).total : `${r.skor}/${r.maks}`}</b>${ik('kanan')}</a>`; }).join('')}</div>` : `<p class="kosong">${kosong}</p>`; };
const pilihan3 = (k, kini, arr) => `<div class="pilih" role="group">${arr.map(([v, t]) => `<button data-a="atur" data-k="${k}" data-v="${v}" aria-pressed="${String(kini) === String(v)}">${t}</button>`).join('')}</div>`;
const isiSub = ids => SUB.map(s => [s, ids.filter(q => soal(q).sub === s).length]).filter(x => x[1]).map(([s, n]) => `${s} ${n}`).join(', ');
let atur = { menuTO: 'asli', cara: 'sendiri', awal: '', nTO: '10', subTO: '', pola: 'campur', sub: '', n: '10' };

const ketSimpanan = x => `${x.pick.filter(p => p >= 0).length} dari ${x.q.length} soal terjawab${x.batas ? `, sisa waktu ${jam((x.batas - x.jedaAt) / 1000)}` : ''}`;
const daftarSimpanan = () => tersimpan().length ? `<section><h2>Progres tersimpan</h2><div class="daftar">${tersimpan().map(x => itemAksi('teruskan', 'pensil', h(x.judul), ketSimpanan(x), x.id)).join('')}</div></section>` : '';
/* TO: soal asli hanya ada kalau ditambahkan anggota. Simulasi (soal buatan Arsir) dipisah. */
function to() {
  const pk = I.daftarPaket(), sumber = [...new Set(pk.map(p => p.nama))];
  return `<div class="hal luas">${kepala('TO')}
  <div class="kolom"><div>${daftarSimpanan()}<section>${pilihan3('menuTO', atur.menuTO, [['asli', 'TO asli'], ['simulasi', 'TO simulasi']])}
  ${atur.menuTO === 'asli' ? `${pk.length ? sumber.map(n => `<h2 style="margin:20px 0 4px">${h(n)}</h2><div class="daftar">${pk.filter(p => p.nama === n).map(p => `<a class="item" href="#paket/${p.id}">${ik('lembar')}<div><h3>Part ${h(p.part)}</h3><p class="kecil redup">${isiSub(p.q)}</p></div>${ik('kanan')}</a>`).join('')}</div>`).join('') : '<p class="kosong" style="margin:18px 0 4px">Belum ada soal TO. Tambahkan dulu soal dari TO yang sudah kamu kerjakan, lalu paketnya muncul di sini per part.</p>' + beda()}
  <button class="tombol ${pk.length ? 'dua' : ''} lebar" data-a="impor" style="margin-top:14px">${ik('tambah')}Tambah soal TO</button>`
  : `<p class="kecil redup" style="margin-top:14px">Soalnya buatan Arsir, bukan dari TO asli. Pakai untuk melatih waktu.</p><div class="daftar">${itemAksi('mini', 'lembar', 'Simulasi mini', `22 soal, ${K.mini.menit} menit. Nilai disetarakan ke skala SKD.`)}${itemAksi('full', 'lembar', 'Simulasi penuh', `110 soal, ${K.full.menit} menit, passing grade 65 / 80 / 166.`)}</div>`}</section>
  </div><div><section id="kawan" ${kawanHTML() ? '' : 'hidden'}>${kawanHTML()}</section>
  <section><div class="judul"><h2>Riwayat TO</h2><button class="tautan" data-a="to">${ik('tambah')}Catat nilai</button></div>${riwayat(e => JENIS_TO.includes(e.kind), 'Belum ada TO yang dikerjakan di sini.')}</section></div></div></div>`;
}
const kartuRuang = r => `<div class="utama"><div><h3>${h(r.nama)}${r.mode === 'ujian' ? '' : `, soal ${r.i + 1} dari ${r.q.length}`}</h3><p class="kecil">${{ ujian: 'Ujian belum dimulai,', cermat: 'Cerdas cermat', diskusi: 'Diskusi', bahas: 'Bahas bareng' }[r.mode]} bersama ${r.ikut.map(p => h(nama(p))).join(', ')}</p></div><button class="tombol" data-a="gabung-ruang">${r.ikut.includes(D.me.id) ? 'Kembali ke ruang' : 'Gabung'}</button></div>`;
const ketOnline = () => { const o = teman().filter(p => R.hadir.includes(p.id)); return `<p class="${o.length ? '' : 'redup'}">${o.length ? `${o.map(p => h(p.nama)).join(' dan ')} sedang online.` : !R.sambung ? 'Menyambungkan…' : D.pemain.length > 1 ? 'Temanmu belum online. Kamu bisa membuka ruang dulu, lalu dia bergabung.' : 'Belum ada teman di grup ini.'}</p>`; };
const pilihRuang = (k, arr) => `<div class="pilih" role="group">${arr.map(([v, t]) => `<button data-a="pilihan" data-k="${k}" data-v="${v}" aria-pressed="${String(pilihan[k]) === String(v)}">${t}</button>`).join('')}</div>`;
const caraMain = (k = 'mode') => `<h3>Cara ${k === 'mode' ? 'main' : 'mengerjakan'}</h3>${pilihRuang(k, [...(k === 'mode' ? [] : [['ujian', 'Seperti ujian']]), ['cermat', 'Cerdas cermat'], ['diskusi', 'Diskusi']])}<p class="kecil redup">${pilihan[k] === 'ujian' ? 'Mulai serentak dengan satu hitungan waktu. Bebas lompat nomor dan menandai ragu-ragu. Kalian hanya melihat jumlah soal yang sudah dijawab teman.' : pilihan[k] === 'cermat' ? 'Jawab masing-masing dengan waktu. Jawaban dibuka setelah semua memilih.' : 'Tanpa batas waktu. Pilihan teman langsung terlihat, bahas dulu lewat telepon atau obrolan, lalu buka jawabannya.'}</p>`;
const sisaTO = (p, sub, siap = I.siapDikerjakan(p, sub)) => atur.awal ? { q: siap, sudah: 0 } : I.sisaBareng(p, sub, semua());
/* Satu paket TO dikerjakan bersama di ruang langsung, boleh dicicil */
function toBareng(p, sub, siap) {
  const r = R.ruang; if (r && r.fase !== 'selesai') return kartuRuang(r); if (!siap.length) return '<p class="kosong">Belum ada soal yang siap dikerjakan.</p>';
  const { q, sudah } = sisaTO(p, sub, siap), pernah = I.sisaBareng(p, sub, semua()).sudah, n = atur.nTO === 'semua' ? q.length : Math.min(+atur.nTO, q.length), s = soal(q[0]);
  if (pilihan.modeTO === 'ujian') return `${ketOnline()}${caraMain('modeTO')}<p>${siap.length} soal, ${I.menitPaket(siap)} menit.</p>
  ${S ? `<a class="tombol" href="#sesi">Lanjutkan ${h(S.judul)}</a>` : `<button class="tombol" data-a="to-ujian" data-v="${p.id}" data-s="${sub}" ${R.sambung ? '' : 'disabled'}>Buka ruang tunggu</button>`}`;
  return `${ketOnline()}${caraMain('modeTO')}<h3>Jumlah soal</h3>${pilihan3('nTO', atur.nTO, [['10', '10'], ['20', '20'], ['semua', 'Semua']])}${pernah ? pilihan3('awal', atur.awal, [['', 'Lanjutkan'], ['ya', 'Mulai dari awal']]) : ''}<p class="kecil redup">${sudah ? `${sudah} dari ${siap.length} soal sudah dikerjakan bareng. Lanjut` : 'Mulai'} dari ${s.sub} nomor ${s.no}.</p>
  <button class="tombol" data-a="to-buka" data-v="${p.id}" data-s="${sub}" ${R.sambung ? '' : 'disabled'}>Buka ruang, ${n} soal</button>`;
}
const kunciPaket = (p, sub) => `${p.id}:${sub || 'semua'}`;
function paket(id) {
  const p = I.paket(id); if (!p) return `<div class="hal">${kepala('Paket tidak ditemukan', '#to')}<p class="kosong">${offline ? 'Sambungkan internet untuk memuat paket ini.' : 'Paket ini tidak ada di grupmu.'}</p></div>`;
  const ada = SUB.filter(s => I.siapDikerjakan(p, s).length), sub = ada.includes(atur.subTO) ? atur.subTO : '', q = I.siapDikerjakan(p, sub), gb = I.kurangGambar(p), penuh = I.lengkap(q), simpanan = cariSimpanan(kunciPaket(p, sub)), isi = Object.entries(I.isiMateri(p.q)).sort((a, b) => b[1] - a[1]), mx = isi[0]?.[1] || 1;
  const hasilnya = urutPemain().map(o => [o, I.sesiSaja(punya(o.id)).filter(e => e.kind === 'paket' && e.ans[0][0].startsWith(`t:${p.id}:`)).sort((a, b) => b.ts - a.ts)[0]]).filter(x => x[1]);
  return `<div class="hal luas">${kepala(h(I.judulPaket(p)), '#to')}
  <div class="kolom"><div><section class="tumpuk"><h2>Kerjakan TO</h2>${ada.length > 1 ? pilihan3('subTO', sub, [['', 'Semua'], ...ada.map(s => [s, s])]) : ''}${pilihan3('cara', atur.cara, [['sendiri', 'Sendiri-sendiri'], ['bareng', 'Bareng']])}${atur.cara === 'bareng' ? toBareng(p, sub, q) : `<p>${q.length} soal, ${I.menitPaket(q)} menit. Soal dan urutan opsinya sama dengan TO aslinya.</p>
  ${q.length ? (S ? `<a class="tombol" href="#sesi">Lanjutkan ${h(S.judul)}</a>` : simpanan ? `<p class="kecil"><b>Progres tersimpan:</b> ${ketSimpanan(simpanan)}.</p><button class="tombol" data-a="teruskan" data-v="${simpanan.id}">Lanjutkan</button><button class="tombol garis" data-a="paket-mulai" data-v="${p.id}" data-s="${sub}">Mulai dari awal</button>` : `<button class="tombol" data-a="paket-mulai" data-v="${p.id}" data-s="${sub}">Mulai TO</button>`) : ''}
  ${penuh ? '' : `<p class="kecil redup">${sub ? 'Satu subtes saja, jadi' : `Paket ini baru berisi ${p.q.length} dari 110 soal, jadi`} hasilnya ditampilkan sebagai poin, bukan skor SKD.</p>`}`}</section>
  <section id="kawan" ${kawanHTML(p.id) ? '' : 'hidden'}>${kawanHTML(p.id)}</section>
  <section class="tumpuk"><h2>Drilling pola TO ini</h2><p>Soal baru dengan cara pengerjaan yang sama, angka dan ceritanya beda.</p><button class="tombol dua" data-a="pola" data-v="${p.id}">Atur drilling</button></section>
  ${hasilnya.length ? `<section><h2>Hasil terakhir</h2><div class="daftar">${hasilnya.map(([o, e]) => { const r = I.rekap(e.ans), aku = o.id === D.me.id, boleh = aku || hasilnya.some(([x]) => x.id === D.me.id), t = `${muka(o.id)}<div><h3>${h(o.nama)}</h3><p class="kecil redup">${tgl(e.day)}, ${e.ans.length} soal</p></div><b>${boleh ? `${r.skor}/${r.maks}` : 'selesai'}</b>`; return aku ? `<a class="item" href="#hasil/${o.id}/${e.id}">${t}${ik('kanan')}</a>` : `<div class="item">${t}</div>`; }).join('')}</div></section>` : ''}
  </div><div>${gb.length ? `<section><h2>${gb.length} soal butuh gambar</h2><p class="kecil redup">Soal figural tidak bisa dibaca dari teks. Tambahkan foto atau tangkapan layar yang memuat soal beserta opsi A–E. Sebelum ada gambar, soal ini dilewati.</p><div class="daftar">${gb.map(s => `<label class="item unggah">${ik('tambah')}<div><h3>${s.sub} nomor ${s.no}</h3><p class="kecil redup">${I.lengkap(p.q) ? `Soal ke-${p.q.indexOf(s.id) + 1} dari 110. ` : ''}${h(s.label)}</p></div><input type="file" accept="image/*" data-gambar="${s.sub}:${s.no}" data-p="${p.id}"></label>`).join('')}</div></section>` : ''}
  <section><h2>Isi per materi</h2><div class="tumpuk">${isi.map(([m, n]) => batang(h(MATERI[m].nama), `<b style="color:var(--teks)">${n}</b> soal`, n / mx)).join('')}</div></section>
  <section><button class="tombol bahaya" data-a="sembunyi" data-v="${p.id}">Hapus paket dari daftar</button></section></div></div></div>`;
}
function drilling() {
  const ev = punya(), d = hari(), ul = I.jatuhTempo(ev).length, all = I.ulangan(ev).size, pk = I.daftarPaket(), dr = ev.find(e => e.kind === 'drill' && e.day === d), mt = I.materiTO(), an = I.analisis(ev).materi, p = pk.find(x => x.id === atur.pola);
  const pola = p || ['campur', 'lemah'].includes(atur.pola) ? atur.pola : 'campur', ada = p ? SUB.filter(s => p.q.some(q => soal(q).sub === s)) : SUB, sub = ada.includes(atur.sub) ? atur.sub : '';
  return `<div class="hal luas">${kepala('Drilling')}
  <div class="kolom"><div><section class="tumpuk"><h2>Mulai drilling</h2><p class="kecil redup">Soal baru yang meniru pola pengerjaan TO. Pembahasan langsung muncul setelah menjawab.</p>
  <h3>Pola soal</h3>${pilihan3('pola', pola, [['campur', 'Semua materi'], ['lemah', 'Titik lemahku'], ...pk.map(x => [x.id, h(I.judulPaket(x))])])}
  <h3>Subtes</h3>${pilihan3('sub', sub, [['', 'Semua'], ...ada.map(s => [s, s])])}<h3>Jumlah soal</h3>${pilihan3('n', atur.n, [['10', '10'], ['20', '20'], ['35', '35'], ['50', '50']])}
  <button class="tombol" data-a="drilling">Mulai ${atur.n} soal</button></section>
  <section><h2>Harian</h2><div class="daftar">${dr ? `<a class="item" href="#hasil/${D.me.id}/${dr.id}">${ik('cek')}<div><h3>Drill hari ini selesai</h3><p class="kecil redup">Nilai ${I.rekap(dr.ans.slice(0, 10)).skor} dari 50</p></div>${ik('kanan')}</a>` : itemAksi('drill', 'pensil', 'Drill hari ini', `${K.drill.soal} soal yang sama untuk satu grup, ${K.drill.menit} menit.`)}${ul ? itemAksi('ulangan', 'ulang', `${ul} soal waktunya diulang`, 'Soal yang pernah salah kembali setelah 1, 3, dan 7 hari.') : ''}</div>${ul ? '' : `<p class="kecil redup" style="margin-top:8px">${all ? `${all} soal ulangan menunggu gilirannya.` : 'Soal yang salah akan muncul lagi di sini setelah 1, 3, dan 7 hari.'}</p>`}</section>
  <section class="akhir"><h2>Riwayat drilling</h2>${riwayat(e => !JENIS_TO.includes(e.kind) && e.kind !== 'bareng', 'Belum ada drilling.')}</section>
  </div><div><section><h2>Per materi</h2><div class="daftar">${Object.entries(MATERI).filter(([, v]) => !sub || v.sub === sub).map(([m, v]) => itemAksi('materi', 'pensil', h(v.nama), [v.sub, mt[m] && `${mt[m]} soal di TO`, an[m].n && `capaianmu ${pc(an[m].capai)}`].filter(Boolean).join(' · '), m)).join('')}</div></section></div></div></div>`;
}

/* Kemajuan teman saat masing-masing mengerjakan */
let kawan = {};
const kawanAktif = () => Object.entries(kawan).filter(([p, x]) => p !== D.me.id && D.pemain.some(o => o.id === p) && Date.now() + R.beda - x.ts < 3 * 36e5 && (x.fin || !x.batas || Date.now() + R.beda < x.batas + 6e4));
function kawanHTML(id) {
  const l = kawanAktif().filter(([, x]) => (!id || x.k.startsWith(id + ':')) && !x.fin); if (!l.length) return '';
  return `<h2>Sedang mengerjakan</h2><div class="tumpuk">${l.map(([p, x]) => { const pid = x.k.split(':')[0]; return `<div class="baris">${muka(p)}<div style="flex:1;min-width:0">${batang(h(nama(p)), `<b style="color:var(--teks)">${x.n}</b> dari ${x.tot} soal`, x.n / x.tot)}<p class="kecil redup" style="margin-top:4px">${h(x.j)}</p>${!id && I.paket(pid) && !S ? `<a class="tautan" href="#paket/${pid}">Kerjakan TO yang sama</a>` : ''}</div></div>`; }).join('')}</div>`;
}
const kawanBaris = () => S && !S.langsung ? kawanAktif().map(([p, x]) => { const sama = S.kunci && x.k === S.kunci; if (x.fin && !sama) return ''; return `<div class="kawan"><span>${h(nama(p))} ${x.fin ? 'sudah selesai' : sama ? 'juga mengerjakan ini' : `mengerjakan ${h(x.j)}`}</span><i><b style="width:${x.n / x.tot * 100}%"></b></i><span><b>${x.n}</b>/${x.tot}</span></div>`; }).join('') : '';
function gambarKawan() { const a = $('#kawan-baris'); if (a) a.innerHTML = kawanBaris(); const b = $('#kawan'); if (b) { b.innerHTML = kawanHTML(location.hash.startsWith('#paket/') ? location.hash.slice(7) : ''); b.hidden = !b.innerHTML; } }
const kosongkanProgres = () => { if (ws?.readyState === 1) ws.send(JSON.stringify({ t: 'prog', p: null })); };
function kirimProgres(fin) { if (!S || S.langsung || ws?.readyState !== 1) return; ws.send(JSON.stringify({ t: 'prog', p: { k: S.kunci || S.kind, j: S.judul, n: S.pick.filter(p => p >= 0).length, tot: S.q.length, batas: S.batas || 0, fin } })); }

/* Paket TO: dimuat dari server grup, disimpan di Cache agar bisa dipakai offline */
const LEMARI = () => 'skd-to-' + G, urlPaket = id => `/api/skd/${G}/paket?id=${id}`;
async function muatPaketLokal() { try { const c = await caches.open(LEMARI()); for (const k of await c.keys()) if (k.url.includes('/paket?')) I.pasangPaket(await (await c.match(k)).json()); } catch { } }
let paketJalan = null, paketLagi = false;
function muatPaket() {
  if (paketJalan) paketLagi = true;
  return paketJalan ||= (async () => {
    let baru = false;
    try {
      for (const { id, ts } of (await api('to')).paket) { if (I.paket(id)?.ts === ts) continue; const p = await api('paket?id=' + id); I.pasangPaket(p); baru = true; try { await (await caches.open(LEMARI())).put(urlPaket(id), new Response(JSON.stringify(p))); } catch { } }
    } catch { }
    paketJalan = null; if (tertunda.size) { const l = [...tertunda.values()].filter(x => x.q.every(soal)); l.forEach(x => tertunda.delete(x.id)); if (l.length) terimaSesi(l); }
    if (baru) { if (R.ruang?.fase === 'selesai') { catatRuang(R.ruang); mulaiUjian(R.ruang); } segarkan(); }
    if (paketLagi) { paketLagi = false; return muatPaket(); }
  })();
}
const gambarSoal = s => `/api/skd/${G}/gambar?q=${encodeURIComponent(s.id)}&v=${s.gbr}`;
let imporan = null;
const dlgImpor = (nm = 'Privat Al Faiz', galat = '') => tampil(`<form data-f="impor"><h2>Tambah soal TO</h2><p class="kecil redup">Pilih file soal beserta pembahasannya, atau tempel teksnya. Part dan nomor dibaca otomatis. Soal hanya tersimpan di grupmu.</p>
  ${galat ? `<p class="galat">${galat}</p>` : ''}<label>Sumber TO<input name="nama" maxlength="40" required value="${h(nm)}"></label><label>File soal (.md atau .txt)<input type="file" name="file" accept=".md,.txt,.markdown,text/plain,text/markdown" multiple></label><label>Atau tempel teks<textarea name="teks" rows="4"></textarea></label>
  <label>Part, kalau tidak tertulis di file<input name="part" maxlength="6" inputmode="numeric" placeholder="Misalnya 3"></label><button class="tombol">Periksa soal</button><button type="button" class="tombol garis" data-a="format">Salin contoh format</button><button type="button" class="tombol garis" data-a="tutup">Batal</button></form>`);
function dlgPeriksa() {
  const x = imporan, n = x.part.reduce((t, p) => t + p.soal.length, 0), g = x.part.flatMap(p => p.soal).filter(s => s.g).length;
  tampil(`<div><h2>${n} soal terbaca</h2><div class="daftar">${x.part.map(p => `<div class="item"><div><h3>${h(x.nama)} Part ${h(p.part)}</h3><p class="kecil redup">${SUB.map(s => [s, p.soal.filter(q => q.sub === s).length]).filter(q => q[1]).map(q => q.join(' ')).join(', ')}${I.paket(I.idPaket(x.nama, p.part)) ? '. Digabung dengan part yang sudah ada' : ''}</p></div></div>`).join('')}</div>
  ${g ? `<p class="kecil">${g} soal bergambar perlu kamu tambahkan gambarnya nanti di halaman paket.</p>` : ''}${x.catatan.length ? `<details><summary>${x.catatan.length} hal perlu dicek ${ik('kanan')}</summary><ul class="kecil tumpuk" style="list-style-position:inside">${x.catatan.slice(0, 40).map(c => `<li>${h(c)}</li>`).join('')}</ul></details>` : ''}
  <div class="tumpuk"><button class="tombol" data-a="impor-simpan">Simpan ke grup</button><button class="tombol garis" data-a="impor">Kembali</button></div></div>`);
}
async function kecilkan(f) {
  const u = URL.createObjectURL(f); try {
    const i = new Image(); i.src = u; await i.decode();
    for (const [mk, mutu] of [[1400, .85], [1100, .75], [800, .7]]) { const s = Math.min(1, mk / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * s); c.height = Math.round(i.height * s); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height); const d = c.toDataURL('image/jpeg', mutu).split(',')[1]; if (d.length < 780000) return d; }
    throw 0;
  } finally { URL.revokeObjectURL(u); }
}
let petaPid = null, petaSub = 'TIU';
function peta() {
  const pid = D.pemain.some(p => p.id === petaPid) ? petaPid : D.me.id, ev = punya(pid), a = I.analisis(ev), to = I.daftarTO(ev), sr = I.saran(ev), aku = pid === D.me.id, maks = Math.max(...SUB.map(s => Math.max(a.sub[s].rata, I.IDEAL[s]))) * 1.1;
  const m = Object.values(a.materi).filter(x => x.sub === petaSub).sort((x, y) => (y.n > 0) - (x.n > 0) || x.capai - y.capai), al = Object.entries(a.alasan).sort((x, y) => y[1] - x[1]), totAl = al.reduce((t, x) => t + x[1], 0);
  return `<div class="hal luas">${kepala('Peta kelemahan')}
  ${D.pemain.length > 1 ? `<div class="pilih" role="group" aria-label="Lihat data milik">${urutPemain().map(p => `<button data-a="peta-pid" data-v="${p.id}" aria-pressed="${p.id === pid}">${p.id === D.me.id ? 'Aku' : h(p.nama)}</button>`).join('')}</div>` : ''}
  <div class="kolom"><div><section><h2>Kesimpulan</h2>${sr.length ? sr.map(x => `<div class="saran"><h3>${h(x.j)}</h3><p>${h(x.i)}</p>${aku && x.m ? `<button class="tautan" data-a="materi" data-v="${x.m}">Latih ${h(MATERI[x.m].nama)}</button>` : aku && x.aksi === 'drilling' ? `<button class="tautan" data-a="ke-drilling" data-v="${x.sub}">Drilling ${x.sub}</button>` : ''}</div>`).join('') : `<p class="kosong">${a.n < 20 ? `Baru ${a.n} jawaban. Kesimpulan mulai terbaca setelah sekitar 20 soal.` : 'Belum ada pola kesalahan yang menonjol.'}</p>`}</section>
  <section><h2>Waktu per soal</h2>${a.n ? `<div class="tumpuk">${SUB.map(s => { const x = a.sub[s]; return x.n ? `<div>${batang(`<b>${s}</b> ${NAMA_SUB[s]}`, `<b style="color:var(--teks)">${dtk(x.rata)}</b>`, x.rata / maks, I.IDEAL[s] / maks)}<p class="kecil redup" style="margin-top:4px">Jatah ${I.IDEAL[s]} dtk. ${x.nBenar ? `Saat tepat ${dtk(x.detikBenar / x.nBenar)}` : ''}${x.salah ? `${x.nBenar ? ', saat' : 'Saat'} keliru ${dtk(x.detikSalah / x.salah)}` : ''}.</p></div>` : `<p class="kosong">${s}: belum ada data</p>`; }).join('')}<p class="legenda">Garis tegak: jatah agar 110 soal selesai dalam 100 menit</p></div>` : '<p class="kosong">Terisi setelah kamu mengerjakan soal.</p>'}</section>
  <section><h2>Jenis kesalahan TWK dan TIU</h2>${a.salah ? `<div class="tumpuk">${[['Terburu-buru', a.cepat, 'kurang dari separuh jatah waktu'], ['Waktu wajar, tetap salah', a.sedang, 'konsep atau pengecoh'], ['Sudah lama, tetap salah', a.lama, 'lebih dari 1¼ jatah waktu']].map(([j, n, k]) => `<div>${batang(j, `<b style="color:var(--teks)">${n}</b> dari ${a.salah}`, n / a.salah)}<p class="kecil redup" style="margin-top:4px">${k}</p></div>`).join('')}</div>` : '<p class="kosong">Belum ada jawaban salah.</p>'}
  ${totAl ? `<h3 style="margin:20px 0 10px">Alasan yang ${aku ? 'kamu' : h(nama(pid)) + ' '} tandai</h3><div class="tumpuk">${al.map(([k, n]) => batang(I.ALASAN[k], `<b style="color:var(--teks)">${n}</b> soal`, n / totAl)).join('')}</div>` : aku ? '<p class="kecil redup" style="margin-top:14px">Di pembahasan, tandai alasan tiap soal yang salah supaya polanya terlihat di sini.</p>' : ''}</section>
  </div><div><section><h2>Per materi</h2><div class="pilih" role="group" aria-label="Subtes" style="margin-bottom:8px">${SUB.map(s => `<button data-a="peta-sub" data-v="${s}" aria-pressed="${s === petaSub}">${s}</button>`).join('')}</div><p class="kecil redup">Capaian dari nilai maksimal pada 30 jawaban terakhir, dan rata-rata waktu per soal.</p><div class="daftar">${m.map(x => barisMateri(x, pid)).join('')}</div></section>
  <section><div class="judul"><h2>Tren nilai</h2>${aku ? `<button class="tautan" data-a="to">${ik('tambah')}Catat TO</button>` : ''}</div>${to.length ? tren(to) + `<div class="daftar" style="margin-top:12px">${to.slice().reverse().slice(0, 15).map(t => `<div class="item"><div><h3>${h(t.nama)}</h3><p class="kecil redup">${tgl(t.day)} · TWK ${t.TWK} · TIU ${t.TIU} · TKP ${t.TKP}</p></div><b>${t.total}</b>${t.luar && aku ? `<button class="bulat" data-a="to-hapus" data-v="${t.e.id}" aria-label="Hapus ${h(t.nama)}">${ik('hapus')}</button>` : ''}</div>`).join('')}</div>` : '<p class="kosong">Belum ada nilai TO.</p>'}</section></div></div></div>`;
}
let trenPilih = null;
function tren(to) {
  const d = to.slice(-12); if (d.length < 2) return '<p class="kecil redup">Grafik muncul setelah ada dua nilai.</p>';
  const W = 360, H = 200, L = 34, Rr = 14, T = 18, B = 26, lo = Math.floor(Math.min(...d.map(x => x.total), 311) / 50) * 50, hi = Math.min(550, Math.ceil(Math.max(...d.map(x => x.total), K.target[1]) / 50) * 50), X = i => L + i * (W - L - Rr) / (d.length - 1), Y = v => T + (hi - v) / (hi - lo) * (H - T - B), p = d.findIndex(x => x.e.id === trenPilih), k = p < 0 ? d.length - 1 : p, t = d[k];
  return `<div class="tren"><svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Grafik total nilai dari waktu ke waktu">${[lo, Math.round((lo + hi) / 100) * 50, hi].map(v => `<path d="M${L} ${Y(v)}H${W - Rr}" stroke="var(--garis)"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`).join('')}
  <rect x="${L}" y="${Y(K.target[1])}" width="${W - L - Rr}" height="${Y(K.target[0]) - Y(K.target[1])}" fill="var(--alur)"/><text x="${L + 6}" y="${Y(K.target[1]) - 5}">Target ${K.target.join('–')}</text>
  <path d="${d.map((x, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(x.total)).join('')}" fill="none" stroke="var(--aksen)" stroke-width="2.500" stroke-linejoin="round"/>
  ${d.map((x, i) => `<g data-a="tren" data-v="${x.e.id}" role="button" tabindex="0" aria-label="${h(x.nama)} ${tgl(x.day)}: ${x.total}" style="cursor:pointer"><circle cx="${X(i)}" cy="${Y(x.total)}" r="20" fill="transparent"/><circle cx="${X(i)}" cy="${Y(x.total)}" r="${i === k ? 6.5 : 4.5}" fill="var(--aksen)" stroke="var(--latar)" stroke-width="2"/></g>`).join('')}
  <text class="nilai-teks" x="${X(k)}" y="${Y(t.total) - 12}" text-anchor="${k === 0 ? 'start' : k === d.length - 1 ? 'end' : 'middle'}">${t.total}</text><text x="${L}" y="${H - 6}">${tgl(d[0].day)}</text><text x="${W - Rr}" y="${H - 6}" text-anchor="end">${tgl(d[d.length - 1].day)}</text></svg>
  <p class="kecil redup">${h(t.nama)}, ${tgl(t.day)}: TWK ${t.TWK}, TIU ${t.TIU}, TKP ${t.TKP}</p></div>`;
}
let chatBuka = null;
let pilihan = { modeTO: 'ujian', mode: 'cermat', topik: 'campur', n: 10 };
function bareng() {
  const minggu = I.senin(hari()), papan = D.pemain.map(p => ({ p, x: I.poinMinggu(punya(p.id), minggu) })).sort((a, b) => b.x.total - a.x.total), top = Math.max(1, papan[0]?.x.total || 1), r = R.ruang, pk = I.daftarPaket();
  return `<div class="hal luas">${kepala('Bareng')}
  <div class="kolom"><div>${D.pemain.length < 2 ? `<section><div class="utama"><div><h2>Ajak temanmu</h2><p>Kirim link ini. Temanmu cukup membukanya dan mengisi nama panggilan.</p></div><button class="tombol" data-a="undang">${ik('bagi')}Bagikan link grup</button></div></section>` : ''}
  <section><h2>Kerjakan bareng sekarang</h2>${r && r.fase !== 'selesai' ? kartuRuang(r) : `
  <div class="tumpuk">${ketOnline()}
  ${caraMain()}
  <h3>Soal</h3>${pilihRuang('topik', [['campur', 'Campur'], ['lemah', 'Titik lemah berdua'], ['TWK', 'TWK'], ['TIU', 'TIU'], ['TKP', 'TKP']])}<h3>Jumlah</h3>${pilihRuang('n', [[5, '5'], [10, '10'], [15, '15'], [20, '20']])}
  <button class="tombol" data-a="buka-ruang" ${R.sambung ? '' : 'disabled'}>Buka ruang</button></div>`}</section>
  <section><h2>TO bareng</h2>${pk.length ? `<div class="daftar">${pk.map(p => { const n = I.siapDikerjakan(p).length, x = I.sisaBareng(p, '', semua()).sudah; return itemAksi('to-bareng', 'lembar', h(I.judulPaket(p)), x ? `${x} dari ${n} soal sudah dikerjakan bareng` : `${n} soal`, p.id); }).join('')}</div>` : '<p class="kosong">Belum ada soal TO. Tambahkan dulu di menu TO, lalu paketnya bisa dikerjakan bareng di sini.</p>' + beda()}</section>
  </div><div><section><h2>Papan minggu ini</h2><p class="kecil redup" style="margin-bottom:12px">${rentang(minggu, I.tambah(minggu, 6))}</p><div class="tumpuk">${papan.map(({ p, x }) => `<div class="baris" style="align-items:flex-start">${muka(p.id)}<div style="flex:1;min-width:0">${batang(h(p.nama), `<b style="color:var(--teks);font-size:1.05rem">${x.total}</b> poin`, x.total / top)}<p class="kecil redup" style="margin-top:4px">Drill ${x.drill}, drilling ${x.latih}, TO ${x.simulasi}, bareng ${x.bareng}. Latihan ${x.hari} hari.</p></div></div>`).join('')}</div>
  <details style="margin-top:10px"><summary>Cara menghitung poin ${ik('kanan')}</summary><ul class="kecil redup tumpuk" style="list-style-position:inside"><li>Drill harian: sampai 50 per hari</li><li>Drilling: 1 per jawaban terbaik, sampai 20 per hari</li><li>TO dan simulasi penuh sampai 100, simulasi mini sampai 50, yang pertama tiap hari</li><li>Kerjakan bareng minimal 5 soal: sampai 20, yang pertama tiap hari</li></ul></details></section>
  <section><h2>Obrolan</h2>${chatHTML()}</section>
  ${D.pemain.length > 1 ? `<section><button class="tautan" data-a="undang">${ik('bagi')}Bagikan link grup</button></section>` : ''}</div></div></div>`;
}
const isiChat = () => R.chat.length ? R.chat.slice(-30).map(c => `<p class="${c.pid === D.me.id ? 'aku' : ''}">${c.pid === D.me.id ? '' : `<b>${h(nama(c.pid))}</b>`}${h(c.isi)}</p>`).join('') : '<span class="kosong">Belum ada pesan.</span>';
const chatHTML = () => `<div class="tumpuk"><div class="obrolan" id="obrolan">${isiChat()}</div><form class="kirim" data-f="chat"><input name="isi" maxlength="300" autocomplete="off" placeholder="Tulis pesan" aria-label="Pesan"><button class="tombol" aria-label="Kirim">${ik('kirim')}</button></form></div>`;
function gambarChat() { const o = $('#obrolan'); if (o) { o.innerHTML = isiChat(); o.scrollTop = o.scrollHeight; } }

function ruang() {
  const r = R.ruang, me = D.me.id; if (!r) return `<div class="hal">${kepala('Ruang bareng', '#bareng')}<p class="kosong">${R.sambung ? 'Belum ada ruang yang dibuka.' : 'Menyambungkan…'}</p></div>`;
  if (r.mode === 'bahas') {
    if (r.fase === 'selesai') return `<div class="hal">${kepala('Bahas bareng', '#bareng')}<section class="tumpuk"><p>Pembahasan ${h(r.nama)} sudah diakhiri.</p><a class="tombol" href="#to">Ke menu TO</a></section></div>`;
    if (r.ikut.includes(me) && r.q.every(soal)) return ruangBahas(r);
    return `<div class="hal">${kepala('Bahas bareng', '#bareng')}<section class="tumpuk">${r.ikut.includes(me) ? '<p>Memuat soal TO…</p>' : kartuRuang(r)}</section></div>`;
  }
  if (r.mode === 'ujian') {
    const pid = r.q[0].split(':')[1], ikut = r.ikut.includes(me), n = r.q.every(soal) ? I.menitPaket(r.q) : 0;
    if (r.fase === 'selesai') return `<div class="hal">${kepala('Ruang tunggu', '#bareng')}<section class="tumpuk"><p>${r.start ? 'Ujian ini sudah dimulai.' : 'Ruang tunggu sudah ditutup.'}</p>${S ? `<a class="tombol" href="#sesi">Lanjutkan ${h(S.judul)}</a>` : `<a class="tombol garis" href="#paket/${pid}">Buka ${h(r.nama)}</a>`}</section></div>`;
    return `<div class="hal">${kepala('Ruang tunggu', '#bareng')}<section class="tumpuk"><div><h2>${h(r.nama)}</h2><p class="redup">${n ? `${r.q.length} soal, ${n} menit` : 'Memuat soal TO…'}</p></div>
    <div class="tumpuk">${urutPemain().map(p => `<div class="baris">${muka(p.id)}<span>${h(p.nama)}</span><span class="kanan kecil ${r.ikut.includes(p.id) ? 'tebal' : 'redup'}">${!r.ikut.includes(p.id) ? 'belum masuk' : R.hadir.includes(p.id) ? 'siap' : 'terputus'}</span></div>`).join('')}</div>
    ${ikut ? `<button class="tombol" data-a="ujian-mulai" ${n ? '' : 'disabled'}>Mulai ujian</button><p class="kecil redup">Waktu berjalan serentak untuk semua yang sudah masuk. Yang belum masuk bisa menyusul lewat menu TO dengan waktu penuh.</p><button class="tombol garis" data-a="ujian-batal">Tutup ruang</button>` : '<button class="tombol" data-a="gabung-ruang">Masuk</button>'}</section></div>`;
  }
  if (r.fase === 'selesai') {
    const hasil = r.ikut.map(p => { let n = 0, b = 0, w = 0, c = 0; r.q.slice(0, r.i + 1).forEach((q, i) => { const x = r.jwb[p]?.[i], s = soal(q); if (!x || !s) return; const v = I.skor(s, x[0]); n += v; if (v === 5) b++; w += x[1]; c++; }); return { p, n, b, w: c ? w / c : 0 }; }).sort((a, b) => b.n - a.n), mx = (r.i + 1) * 5, punyaku = punya().find(e => e.id === 'r' + r.id);
    return `<div class="hal">${kepala('Hasil bareng', '#bareng')}<section><p class="redup" style="margin-bottom:14px">${h(r.nama)}, ${r.i + 1} soal</p><div class="tumpuk">${hasil.map(x => `<div class="baris">${muka(x.p)}<div style="flex:1;min-width:0">${batang(h(nama(x.p)), `<b style="color:var(--teks)">${x.n}</b> / ${mx} · ${dtk(x.w)} per soal`, x.n / mx)}</div></div>`).join('')}</div></section><section class="tumpuk">${punyaku ? `<a class="tombol" href="#hasil/${me}/${punyaku.id}">Lihat pembahasan</a>` : ''}${r.q[0].startsWith('t:') ? `<button class="tombol garis" data-a="to-bareng" data-m="${r.mode}" data-v="${r.q[0].split(':')[1]}">Lanjut TO ini</button>` : '<a class="tombol garis" href="#bareng">Main lagi</a>'}</section></div>`;
  }
  if (!r.ikut.includes(me)) return `<div class="hal">${kepala('Ruang bareng', '#bareng')}<section class="tumpuk"><p>${h(nama(r.oleh))} sedang mengerjakan ${h(r.nama)}.</p><button class="tombol" data-a="gabung-ruang">Gabung</button></section></div>`;
  const s = soal(r.q[r.i]); if (!s) return `<div class="hal">${kepala('Ruang bareng', '#bareng')}<p>${r.q[r.i].startsWith('t:') ? 'Memuat soal TO…' : 'Versi aplikasimu berbeda. Muat ulang halaman ini.'}</p></div>`;
  const aku = r.jwb[me]?.[r.i], buka = r.fase === 'buka', lain = r.ikut.filter(p => p !== me), akhir = r.i + 1 >= r.q.length, ada = lain.filter(p => R.hadir.includes(p));
  return `<div class="sesi ruang"><header><a class="bulat" href="#bareng" aria-label="Keluar sementara">${ik('kiri')}</a><div class="nama"><b>${h(r.nama)}</b><span class="kecil redup">${s.no ? `${s.sub} no. ${s.no} · ${r.i + 1} dari ${r.q.length}` : `Soal ${r.i + 1} dari ${r.q.length} · ${s.sub}`}</span></div>${buka ? '' : `<span class="jam" id="jam" role="timer">${jam(Math.max(0, r.batas ? r.batas - Date.now() - R.beda : Date.now() + R.beda - r.mulai) / 1000)}</span>`}<button class="tautan" data-a="ruang-akhiri">Akhiri</button></header>
  <main class="soal"><div class="utuh"><div class="panel-jawab">${r.ikut.map(p => `<span>${muka(p, 's')}${h(nama(p))}${r.jwb[p]?.[r.i] ? ` ${ik('cek')}<span class="redup kecil">${buka ? dtk(r.jwb[p][r.i][1]) : 'sudah'}</span>` : `<span class="redup kecil">${R.hadir.includes(p) ? (buka ? 'tidak menjawab' : 'berpikir') : 'keluar'}</span>`}</span>`).join('')}</div>
  ${isiSoal(s)}${opsis(s, r.id, { pilih: aku ? aku[0] : -1, buka, aksi: 'ruang-jawab', kunciin: aku && r.mode === 'cermat', siapa: o => r.ikut.filter(p => (p !== me) && r.jwb[p]?.[r.i]?.[0] === o).map(p => muka(p, 's')).join('') })}
  ${buka ? bahas(s) : ''}${r.mode === 'cermat' && aku && !buka ? `<p class="redup">${ada.length ? 'Menunggu jawaban teman.' : 'Temanmu belum bergabung.'}</p>` : ''}
  </div><details id="det-obrol" ${chatBuka ?? (r.mode === 'diskusi' || innerWidth >= 820) ? 'open' : ''}><summary>Obrolan ${ik('kanan')}</summary>${chatHTML()}</details></main>
  ${!buka && r.mode === 'cermat' ? '' : `<footer>${buka ? `<button class="tombol penuh" data-a="ruang-lanjut">${akhir ? 'Lihat hasil' : 'Soal berikutnya'}</button>` : '<button class="tombol penuh" data-a="ruang-bukajawab">Buka jawaban</button>'}</footer>`}</div>`;
}

const nomorHTML = () => SUB.map(sub => { const n = S.q.map((q, i) => [soal(q).sub, i]).filter(x => x[0] === sub); return n.length ? `<div class="tumpuk" style="gap:8px"><h3>${sub}</h3><div class="nomor">${n.map(([, i]) => `<button data-a="ke" data-v="${i}" class="${S.ragu[i] ? 'r' : S.pick[i] >= 0 ? 'isi' : ''} ${i === S.i ? 'kini' : ''}" aria-label="Nomor ${i + 1}, ${S.ragu[i] ? 'ragu-ragu' : S.pick[i] >= 0 ? 'terjawab' : 'belum dijawab'}">${i + 1}</button>`).join('')}</div></div>` : ''; }).join('') + `<div class="nomor-ket"><span class="isi">Terjawab</span><span class="r">Ragu-ragu</span><span>Belum</span></div>`;
function sesi() {
  if (!S) return `<div class="hal">${kepala('Tidak ada sesi berjalan', '#beranda')}</div>`; const s = soal(S.q[S.i]), n = S.q.length, buka = S.langsung && S.buka, akhir = S.i === n - 1;
  return `<div class="sesi ${S.langsung ? '' : 'panel'}"><header><button class="bulat" data-a="keluar" aria-label="Keluar">${ik('tutup')}</button><div class="nama"><b>${h(S.judul)}</b><span class="kecil redup">${s.no ? `${s.sub} no. ${s.no} · ${S.i + 1} dari ${n}` : `Nomor ${S.i + 1} dari ${n} · ${s.sub}`}${S.kind === 'drill' && S.i >= K.drill.soal ? ' · ulangan' : ''}</span></div><span class="jam" id="jam" role="timer">${jam(S.batas ? (S.batas - Date.now()) / 1000 : S.secs[S.i])}</span>${S.langsung ? '' : `<button class="bulat buka-nomor" data-a="nomor" aria-label="Daftar nomor soal">${ik('kotak')}</button>`}</header>
  ${S.langsung ? '' : `<div id="kawan-baris">${kawanBaris()}</div>`}
  <main class="soal" tabindex="-1">${isiSoal(s)}${opsis(s, S.acuan, { pilih: S.pick[S.i], buka, aksi: 'jawab' })}${buka ? `${bahas(s)}` : ''}</main>
  ${S.langsung ? '' : `<aside class="samping">${nomorHTML()}<button class="tombol dua" data-a="akhiri">Selesai</button><button class="tombol garis" data-a="jeda">Simpan progres</button><p class="kecil redup tuts"><kbd>A</kbd>–<kbd>E</kbd> memilih, <kbd>←</kbd> <kbd>→</kbd> pindah soal, <kbd>R</kbd> ragu-ragu</p></aside>`}
  <footer>${S.langsung ? `<button class="tombol penuh" data-a="${akhir ? 'akhiri-langsung' : 'lanjut'}" ${buka ? '' : 'disabled'}>${akhir ? 'Lihat hasil' : 'Soal berikutnya'}</button>` : `<button class="tombol garis" data-a="ke" data-v="${S.i - 1}" ${S.i ? '' : 'disabled'}>${ik('kiri')}<span>Kembali</span></button><button class="tombol ragu" data-a="ragu" aria-pressed="${S.ragu[S.i]}">Ragu-ragu</button>${akhir ? '<button class="tombol" data-a="akhiri">Selesai</button>' : `<button class="tombol" data-a="ke" data-v="${S.i + 1}"><span>Lanjut</span>${ik('kanan')}</button>`}`}</footer></div>`;
}
/* Bahas bareng: satu nomor tampil di semua layar, dengan jawaban tiap orang. Jawabannya diambil dari catatan, bukan dari ruang. */
let pilihBahas = 'kurang', daftarBahas = null;
function ajakBahas(e, banding, acuan) {
  const r = R.ruang; if (r && r.fase !== 'selesai') return `<section class="tumpuk"><h2>Bahas bareng</h2>${kartuRuang(r)}</section>`;
  const per = e.ans.map(a => [a, ...banding.map(([, x]) => x.ans.find(y => y[0] === a[0])).filter(Boolean)]), q = f => per.filter(f).map(l => l[0][0]);
  const isi = { kurang: q(l => l.some(a => a[1] < 5)), beda: q(l => l.some(a => a[4] !== l[0][4])), semua: q(() => true) }; daftarBahas = { q: isi[pilihBahas], nama: e.judul, k: acuan };
  return `<section class="tumpuk"><h2>Bahas bareng</h2><p>Buka pembahasan bersama ${banding.map(([p]) => h(nama(p))).join(' dan ')}. Nomor yang tampil sama di semua layar, lengkap dengan jawaban kalian dan jawaban benarnya.</p>
  <div class="pilih" role="group">${[['kurang', 'Ada yang belum maksimal'], ['beda', 'Jawaban beda'], ['semua', 'Semua']].map(([k, t]) => `<button data-a="pilih-bahas" data-v="${k}" aria-pressed="${pilihBahas === k}">${t} (${isi[k].length})</button>`).join('')}</div>
  <button class="tombol" data-a="bahas-buka" ${R.sambung && isi[pilihBahas].length ? '' : 'disabled'}>Bahas ${isi[pilihBahas].length} soal bareng</button></section>`;
}
const jawabanBahas = (r, p, q) => { const e = punya(p).filter(x => x.ans && (q.startsWith('t:') ? x.kind === 'paket' : x.kind === 'drill' ? 'drill' + x.day === r.k : x.id === 'r' + r.k) && x.ans.some(a => a[0] === q)).sort((a, b) => b.ts - a.ts)[0]; return e?.ans.find(a => a[0] === q); };
const nilaiJawab = (s, a) => !a ? 'belum mengerjakan' : a[4] < 0 ? 'kosong' : s.sub === 'TKP' ? `skor ${a[1]}` : a[1] ? 'benar' : 'salah';
function ruangBahas(r) {
  const me = D.me.id, s = soal(r.q[r.i]), n = r.q.length, orang = urutPemain().map(p => [p.id, jawabanBahas(r, p.id, r.q[r.i])]).filter(([p, a]) => a || r.ikut.includes(p)), urut = I.urutan(s, r.k), aku = orang.find(([p]) => p === me)?.[1];
  return `<div class="sesi ruang"><header><a class="bulat" href="#bareng" aria-label="Keluar sementara">${ik('kiri')}</a><div class="nama"><b>${h(r.nama)}</b><span class="kecil redup">${s.no ? `${s.sub} no. ${s.no}` : s.sub} · ${r.i + 1} dari ${n}</span></div><button class="bulat" data-a="bahas-nomor" aria-label="Daftar nomor soal">${ik('kotak')}</button><button class="tautan" data-a="ruang-akhiri">Akhiri</button></header>
  <main class="soal"><div class="utuh">${isiSoal(s)}<div class="jawaban">${orang.map(([p, a]) => `<div class="baris">${muka(p)}<span>${p === me ? 'Kamu' : h(nama(p))}</span><b class="huruf">${a && a[4] >= 0 ? HURUF[urut.indexOf(a[4])] : '–'}</b><span class="kanan kecil ${a?.[1] === 5 ? 'pas' : 'redup'}">${nilaiJawab(s, a)}${a ? `, ${dtk(a[3])}` : ''}</span></div>`).join('')}</div>
  ${opsis(s, r.k, { pilih: aku ? aku[4] : -1, buka: true, siapa: o => orang.filter(([p, a]) => p !== me && a?.[4] === o).map(([p]) => pemilih(p)).join('') })}${bahas(s)}</div>
  <details id="det-obrol" ${chatBuka ?? innerWidth >= 820 ? 'open' : ''}><summary>Obrolan ${ik('kanan')}</summary><p class="kecil redup" style="margin-bottom:8px">${r.ikut.filter(p => p !== me && R.hadir.includes(p)).map(p => h(nama(p))).join(' dan ') || 'Temanmu belum'} ${r.ikut.some(p => p !== me && R.hadir.includes(p)) ? 'ikut membahas.' : 'bergabung.'}</p>${chatHTML()}</details></main>
  <footer class="dua"><button class="tombol garis" data-a="bahas-ke" data-v="${r.i - 1}" ${r.i ? '' : 'disabled'}>${ik('kiri')}<span>Kembali</span></button><button class="tombol" data-a="bahas-ke" data-v="${r.i + 1}" ${r.i + 1 < n ? '' : 'disabled'}><span>Lanjut</span>${ik('kanan')}</button></footer></div>`;
}
const nomorBahas = r => SUB.map(sub => { const l = r.q.map((q, i) => [soal(q), i]).filter(([s]) => s.sub === sub); return l.length ? `<div class="tumpuk" style="gap:8px"><h3>${sub}</h3><div class="nomor">${l.map(([s, i]) => { const pas = jawabanBahas(r, D.me.id, s.id)?.[1] === 5; return `<button data-a="bahas-ke" data-v="${i}" class="${pas ? 'isi' : ''} ${i === r.i ? 'kini' : ''}" aria-label="${s.no || i + 1}, ${pas ? 'kamu maksimal' : 'kamu belum maksimal'}">${s.no || i + 1}</button>`; }).join('')}</div></div>` : ''; }).join('') + '<div class="nomor-ket"><span class="isi">Kamu maksimal</span><span>Belum maksimal</span></div>';
let saring = 'salah', waktuPilih = null;
function hasil(pid, id) {
  const asal = punya(pid).find(x => x.id === id), e = asal?.ans && { ...asal, ans: asal.ans.filter(a => soal(a[0])) }; if (!e?.ans?.length) return `<div class="hal">${kepala(e ? h(e.judul) : 'Hasil tidak ditemukan', '#beranda')}${e ? '<p class="kosong">Soal TO ini belum termuat. Sambungkan internet, lalu buka lagi.</p>' : ''}</div>`;
  const aku = pid === D.me.id, r = I.rekap(e.ans), sim = I.punyaSkor(e), t = sim && I.skala(e), kurang = e.ans.map((a, i) => [a, i]).filter(([a]) => a[1] < 5), ada = SUB.filter(s => r[s].n), tag = {};
  for (const x of punya()) if (x.kind === 'tag') tag[x.q] = x.alasan;
  // pembanding: drill hari yang sama, atau sesi bareng yang sama. Dibuka setelah dua-duanya selesai.
  const banding = aku && ['drill', 'bareng', 'paket'].includes(e.kind) ? teman().map(p => [p.id, punya(p.id).filter(x => x.kind === e.kind && (e.kind === 'drill' ? x.day === e.day : e.kind === 'paket' ? x.ans.map(a => a[0]).join() === e.ans.map(a => a[0]).join() : x.id === e.id)).pop()]).filter(x => x[1]) : [], acuan = e.kind === 'drill' ? 'drill' + e.day : e.kind === 'bareng' ? e.id.slice(1) : e.id;
  const beda = e.ans.map((a, i) => [a, i]).filter(([a]) => banding.some(([, x]) => { const y = x.ans.find(z => z[0] === a[0]); return y && y[4] !== a[4]; })), sr = saring === 'beda' && !banding.length ? 'salah' : saring, lihat = { salah: kurang, beda }[sr] || e.ans.map((a, i) => [a, i]);
  const w = waktuPilih != null && e.ans[waktuPilih];
  return `<div class="hal luas">${kepala(h(e.judul || 'Hasil'), e.kind === 'bareng' ? '#bareng' : JENIS_TO.includes(e.kind) ? '#to' : '#drilling')}
  <div class="kolom"><div><section class="tumpuk">${sim ? `<div class="baris"><span class="nilai">${t.total}</span><div class="kanan">${status(t.lolos, 'Lolos passing grade', 'Belum lolos')}<p class="kecil redup">${ketTarget(t.total)}</p></div></div>${barTO(t)}<p class="legenda">Garis tegak: passing grade</p>${e.kind === 'mini' ? '<p class="kecil redup">Nilai disetarakan dari 22 soal, jadi masih perkiraan kasar.</p>' : ''}` : `<div class="baris"><span class="nilai">${r.skor}<small class="redup" style="font-size:1.1rem;font-weight:500"> / ${r.maks}</small></span><div class="kanan kecil redup">${tgl(e.day)}${e.det ? `<br>${jam(e.det)} menit` : ''}</div></div>${ada.map(s => batang(`<b>${s}</b>`, `${r[s].skor} / ${r[s].maks}`, r[s].skor / r[s].maks)).join('')}`}
  ${banding.length ? `<div class="tumpuk"><h3>Dibanding temanmu</h3>${[[pid, e], ...banding].map(([p, x]) => { const q = I.rekap(e.kind === 'drill' ? x.ans.slice(0, 10) : x.ans); return `<div class="baris">${muka(p)}<div style="flex:1;min-width:0">${batang(h(nama(p)), `<b style="color:var(--teks)">${q.skor}</b> / ${q.maks}`, q.skor / q.maks)}</div></div>`; }).join('')}</div>` : ''}</section>
  ${banding.length ? ajakBahas(e, banding, acuan) : ''}
  </div><div><section><h2>Waktu tiap soal</h2><div class="tumpuk">${ada.map(s => { const l = e.ans.map((a, i) => [a, i]).filter(([a]) => soal(a[0]).sub === s), mx = Math.max(I.IDEAL[s] * 1.25, ...l.map(([a]) => Math.min(a[3], I.IDEAL[s] * 3))); return `<div><div class="judul" style="margin-bottom:10px"><h3>${s}</h3><span class="kecil redup">rata-rata <b style="color:var(--teks)">${dtk(r[s].detik / r[s].n)}</b>, jatah ${I.IDEAL[s]}</span></div><div class="waktu ${l.length > 24 ? 'rapat' : ''}"><i style="bottom:${I.IDEAL[s] / mx * 100}%"></i>${l.map(([a, i]) => `<button data-a="waktu" data-v="${i}" aria-pressed="${waktuPilih === i}" aria-label="Nomor ${i + 1}: ${dtk(a[3])}"><span style="height:${Math.min(100, a[3] / mx * 100)}%"></span></button>`).join('')}</div>${w && soal(w[0]).sub === s ? `<p class="kecil" style="margin-top:6px">Nomor ${waktuPilih + 1}, ${h(MATERI[soal(w[0]).m].nama)}: <b>${dtk(w[3])}</b>, ${w[4] < 0 ? 'kosong' : s === 'TKP' ? 'skor ' + w[1] : w[1] ? 'benar' : 'salah'}</p>` : ''}</div>`; }).join('')}<p class="kecil redup">Garis putus-putus: jatah waktu. Ketuk batang untuk melihat soalnya.</p></div></section>
  </div></div><section class="ulasan">${aku && e.ans.some(a => a[1] < 5 && a[0].startsWith('t:')) ? `<div class="utama" style="margin-bottom:24px"><div><h2>Drilling yang belum maksimal</h2><p class="kecil">Soal baru dengan pola yang sama seperti ${kurang.length} soal ini.</p></div><button class="tombol" data-a="drill-salah" data-v="${e.id}">Mulai drilling</button></div>` : ''}<h2>Pembahasan</h2><div class="pilih" role="group"><button data-a="saring" data-v="salah" aria-pressed="${sr === 'salah'}">Belum maksimal (${kurang.length})</button>${banding.length ? `<button data-a="saring" data-v="beda" aria-pressed="${sr === 'beda'}">Jawaban beda (${beda.length})</button>` : ''}<button data-a="saring" data-v="semua" aria-pressed="${sr === 'semua'}">Semua (${e.ans.length})</button></div>
  ${lihat.length ? lihat.map(([a, i]) => { const s = soal(a[0]); return `<article class="ulas" id="n${i}"><div class="baris"><h3>${s.no ? `${s.sub} nomor ${s.no}` : `Nomor ${i + 1} · ${s.sub}`}</h3><span class="kanan kecil redup">${a[4] < 0 ? 'kosong, ' : ''}${dtk(a[3])}</span></div>${isiSoal(s)}${opsis(s, acuan, { pilih: a[4], buka: true, siapa: o => banding.filter(([, x]) => x.ans.find(y => y[0] === a[0])?.[4] === o).map(([p]) => pemilih(p)).join('') })}${bahas(s)}
  ${aku && I.keliru(a) ? `<div class="tumpuk" style="gap:8px"><p class="kecil redup">Kenapa salah?</p><div class="pilih" role="group">${Object.entries(I.ALASAN).map(([k, v]) => `<button data-a="tag" data-q="${a[0]}" data-v="${k}" aria-pressed="${tag[a[0]] === k}">${v}</button>`).join('')}</div></div>` : ''}</article>`; }).join('') : `<p style="padding-top:16px">${sr === 'beda' ? 'Semua jawaban kalian sama.' : 'Semua jawaban bernilai maksimal.'}</p>`}</section></div>`;
}
function materi(m, pid) {
  const v = MATERI[m]; if (!v) return peta(); pid = D.pemain.some(p => p.id === pid) ? pid : D.me.id; const x = I.analisis(punya(pid)).materi[m], jt = I.IDEAL[v.sub], mk = Math.max(x.rata, jt) * 1.15;
  const lain = D.pemain.filter(p => p.id !== pid).map(p => [p, I.analisis(punya(p.id)).materi[m]]).filter(y => y[1].n);
  return `<div class="hal">${kepala(h(v.nama), '#peta')}<section class="tumpuk">${x.n ? `<p class="redup">${v.sub}, ${x.n} jawaban terakhir ${pid === D.me.id ? '' : 'milik ' + h(nama(pid))}</p>${batang('Capaian nilai', `<b style="color:var(--teks)">${pc(x.capai)}</b>`, x.capai)}${batang('Waktu per soal', `<b style="color:var(--teks)">${dtk(x.rata)}</b>, jatah ${jt}`, x.rata / mk, jt / mk)}${lain.map(([p, y]) => batang('Capaian ' + h(p.nama), pc(y.capai), y.capai)).join('')}` : '<p class="kosong">Belum ada jawaban di materi ini.</p>'}<button class="tombol" data-a="materi" data-v="${m}">Latih 10 soal</button></section>
  ${x.keliru.length ? `<section><h2>Yang baru-baru ini salah</h2>${x.keliru.slice(0, 6).map(q => { const s = soal(q); return `<article class="ulas">${isiSoal(s)}${opsis(s, 'ulas', { pilih: -1, buka: true })}${bahas(s)}</article>`; }).join('')}</section>` : ''}</div>`;
}

/* ================= MASUK ================= */
async function masuk(galat) {
  let ada = []; if (G) { app.innerHTML = '<p class="muat">Membuka grup…</p>'; try { ada = (await api('info')).pemain; } catch (e) { galat = pesanGalat(e); } }
  document.body.className = ''; app.innerHTML = `<main class="masuk"><span class="merek">${LOGO}Arsir</span><div class="tumpuk"><h1>${G ? 'Latihan SKD bareng temanmu' : 'Latihan SKD, tidak sendirian'}</h1><p>TO dengan waktu, drilling yang meniru polanya, dan peta titik lemah kalian berdua.</p></div>
  ${galat ? `<p class="galat">${h(galat)}</p>` : ''}${ada.length ? `<div class="tumpuk"><h2>Pernah masuk di grup ini?</h2><div class="pilih">${ada.map(p => `<button data-a="lanjut-sebagai" data-v="${h(p.nama)}">${h(p.nama)}</button>`).join('')}</div></div>` : ''}
  <form class="tumpuk" data-f="masuk"><label>${ada.length ? 'Belum? Isi nama panggilanmu' : 'Nama panggilan'}<input name="nama" maxlength="24" required autocomplete="nickname"></label><button class="tombol">${G ? 'Masuk grup' : 'Buat grup'}</button></form>${G ? '' : '<button class="tombol garis" data-a="pindah">Sudah punya grup? Masuk pakai link</button>'}
  <p class="kecil redup">Tanpa akun. Siapa pun yang punya link grup bisa melihat hasil latihan anggotanya, jadi bagikan ke temanmu saja. Arsir dibuat sendiri dan bukan situs resmi seleksi CPNS.</p></main>`;
}
async function gabung(nm) {
  if (!G) { const b = crypto.getRandomValues(new Uint8Array(14)); G = [...b].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); }
  try { const r = await api('gabung', { nama: nm }); D = { ...DKOSONG(), me: { id: r.id }, pemain: r.pemain }; simpan(); siap(); } catch (e) { if (!kodeURL) G = null; masuk(pesanGalat(e)); }
}
async function siap() {
  J = (muatLS('skd:j:' + G, []) || []).map(lengkapi); M = muatLS('skd:m:' + G, []) || []; await muatPaketLokal(); const cek = muatLS('skd:s:' + G, null); if (cek?.q.some(q => !soal(q))) await muatPaket();
  simpanLS('skd:akhir', G); history.replaceState(null, '', `/skd/?g=${G}${location.hash || '#beranda'}`); S = muatLS('skd:s:' + G, null); if (S && !S.q.every(soal)) { S = null; simpanSesi(); } if (S) lengkapi(S); if (!S && location.hash === '#sesi') history.replaceState(null, '', '#beranda'); gambar(); sinkron(); sambung(); muatPaket();
}

/* ================= DIALOG ================= */
const tampil = x => { dlg.innerHTML = x; if (!dlg.open) dlg.showModal(); };
const tanya = (j, i, a, t, k = '') => tampil(`<div><h2>${j}</h2><p>${i}</p><div class="tumpuk"><button class="tombol ${k}" data-a="${a}">${t}</button><button class="tombol garis" data-a="tutup">Batal</button></div></div>`);
const dlgTO = () => tampil(`<form data-f="to"><h2>Catat hasil TO</h2><label>Nama TO<input name="nama" maxlength="60" required placeholder="Misalnya Al Faiz 3"></label><label>Tanggal<input type="date" name="day" required value="${hari()}" max="${hari()}"></label><div class="tiga">${SUB.map(s => `<label>${s}<input name="${s}" type="number" inputmode="numeric" min="0" max="${K.maks[s]}" required placeholder="0–${K.maks[s]}"></label>`).join('')}</div><button class="tombol">Simpan</button><button type="button" class="tombol garis" data-a="tutup">Batal</button></form>`);
const dlgPindah = (galat = '') => tampil(`<form data-f="pindah"><h2>Masuk ke grup lain</h2><p>Di perangkat yang sudah berisi soalmu, buka Beranda, ketuk ikon orang di kanan atas, lalu salin kode grupnya ke sini.</p>${galat ? `<p class="galat">${galat}</p>` : ''}<label>Link atau kode grup<input name="kode" required autocomplete="off" autocapitalize="none" spellcheck="false"></label><button class="tombol">Masuk grup</button><button type="button" class="tombol garis" data-a="tutup">Batal</button></form>`);
const beda = () => `<p class="kecil redup" style="margin-top:12px">Sudah menambahkan soal di perangkat lain? Kode grup di sini <b style="overflow-wrap:anywhere">${G}</b>. Kalau kodenya berbeda dengan di perangkat itu, <button class="tautan" data-a="pindah" style="display:inline;min-height:0;padding:0">pindah ke grup tersebut</button>.</p>`;
const dlgProfil = () => tampil(`<div><h2>Profil dan grup</h2><form class="tumpuk" data-f="nama"><label>Nama panggilan<input name="nama" maxlength="24" required value="${h(nama(D.me.id))}"></label><button class="tombol dua">Simpan nama</button></form><div><h3>Anggota</h3><div class="bungkus" style="margin-top:8px">${urutPemain().map(p => `<span class="baris">${muka(p.id)}${h(p.nama)}</span>`).join('')}</div></div><p>Kode grup: <b style="overflow-wrap:anywhere">${G}</b></p><button class="tombol garis" data-a="undang">${ik('bagi')}Bagikan link grup</button><button class="tombol garis" data-a="pindah">Masuk ke grup lain</button><p class="kecil redup">Supaya isinya sama di HP, iPad, dan laptop, buka link grup yang sama lalu pilih namamu. ${D.antre.length ? `Ada ${D.antre.length} catatan yang belum terkirim.` : 'Semua catatan sudah tersimpan di server.'}</p><button class="tombol bahaya" data-a="ganti">Masuk sebagai orang lain</button><button class="tombol garis" data-a="tutup">Tutup</button></div>`);
let tundaToast; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('ada'); clearTimeout(tundaToast); tundaToast = setTimeout(() => el.classList.remove('ada'), 3600); }

/* ================= GAMBAR & NAVIGASI ================= */
const TAB = [['beranda', 'Beranda', 'rumah'], ['to', 'TO', 'lembar'], ['drilling', 'Drilling', 'pensil'], ['peta', 'Peta', 'peta'], ['bareng', 'Bareng', 'orang']];
let layarLama = '';
function gambar() {
  if (!D?.me) return; const [l, a, b] = (location.hash.slice(1) || 'beranda').split('/'), penuh = l === 'sesi' && S || l === 'ruang' && R.ruang && R.ruang.mode !== 'ujian' && R.ruang.fase !== 'selesai' && R.ruang.ikut.includes(D.me.id);
  const isi = { beranda, to, latihan: drilling, drilling, paket: () => paket(a), peta, bareng, ruang, sesi, hasil: () => hasil(a, b), materi: () => materi(a, b) }[l] || beranda, tab = { hasil: JENIS_TO.includes(punya(a).find(x => x.id === b)?.kind) ? 'to' : 'drilling', paket: 'to', latihan: 'drilling', sesi: 'to', materi: 'peta', ruang: 'bareng' }[l] || l, r = R.ruang, undang = r && r.fase !== 'selesai' && !r.ikut.includes(D.me.id);
  const draf = $('[data-f=chat] input')?.value, fokus = document.activeElement?.closest?.('[data-f=chat]'), gulir = $('.samping')?.scrollTop || 0;
  document.body.className = penuh ? '' : 'ada-tab';
  app.innerHTML = isi() + (penuh ? '' : `<nav class="tab" aria-label="Menu utama">${TAB.map(([k, n, i]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${ik(i)}${n}${k === 'bareng' && undang ? '<span class="titik" role="img" aria-label="ada ajakan"></span>' : ''}</a>`).join('')}</nav>`);
  const inp = $('[data-f=chat] input'); if (inp && draf) inp.value = draf; if (inp && fokus) inp.focus(); const o = $('#obrolan'); if (o) o.scrollTop = o.scrollHeight;
  const sp = $('.samping'), kini = sp && $('.samping .kini');   // panel nomor tetap di posisinya, digeser hanya kalau nomor aktif tidak terlihat
  if (kini) { sp.scrollTop = gulir; const a = sp.getBoundingClientRect(), b = kini.getBoundingClientRect(); if (b.top < a.top + 8) sp.scrollTop -= a.top - b.top + 60; else if (b.bottom > a.bottom - 8) sp.scrollTop += b.bottom - a.bottom + 60; }
  if (layarLama !== location.hash) { layarLama = location.hash; scrollTo(0, 0); $('h1[tabindex]')?.focus({ preventScroll: true }); }
}
// pembaruan dari jaringan tidak mengganggu saat sedang mengerjakan
const segarkan = () => { if (!D?.me || location.hash === '#sesi') return; gambar(); };
function buka(to, ganti) { if (location.hash === to) return gambar(); ganti ? location.replace(to) : location.hash = to; }
addEventListener('hashchange', () => { waktuPilih = null; saring = 'salah'; if (dlg.open) dlg.close(); if (location.hash === '#sesi' && !S && D?.me) return buka('#beranda', true); gambar(); });

const AKSI = {
  tutup: () => dlg.close(), profil: dlgProfil, pindah: () => dlgPindah(), to: dlgTO, drill: el => { el.disabled = true; mulaiDrill().finally(() => { el.disabled = false; }); },
  mini: () => mulaiSim('mini'), full: () => mulaiSim('full'), 'mini-ya': () => mulaiSim('mini', 1), 'full-ya': () => mulaiSim('full', 1),
  ulangan: () => { if (cekSesi()) mulai({ kind: 'ulangan', judul: 'Ulangan', q: I.jatuhTempo(punya()).slice(0, 20), langsung: true }); },
  materi: el => { if (cekSesi()) mulaiMateri(el.dataset.v); },
  atur: el => { atur[el.dataset.k] = el.dataset.v; gambar(); }, 'ke-drilling': el => { atur.pola = 'lemah'; atur.sub = el.dataset.v; buka('#drilling'); }, pola: el => { atur.pola = el.dataset.v; atur.sub = atur.subTO; buka('#drilling'); },
  drilling: () => {
    if (!cekSesi()) return; const r = I.acak(Date.now()), n = +atur.n, p = I.daftarPaket().find(x => x.id === atur.pola), pakai = I.pakaiTerakhir(punya()), sub = p && !p.q.some(q => soal(q).sub === atur.sub) ? '' : atur.sub;
    const q = p ? I.drillPola(p.q.filter(x => !sub || soal(x).sub === sub), n, r, pakai) : I.campuran(r, atur.pola === 'lemah' ? 'lemah' : 'campur', n, pakai, punya(), sub);
    mulai({ kind: 'materi', judul: p ? `Pola ${I.judulPaket(p)}${sub ? ' ' + sub : ''}` : `${atur.pola === 'lemah' ? 'Titik lemah' : 'Drilling'}${sub ? ' ' + sub : ''}`, q, langsung: true });
  },
  'drill-salah': el => { if (!cekSesi()) return; const e = punya().find(x => x.id === el.dataset.v), ids = e.ans.filter(a => a[1] < 5 && soal(a[0])).map(a => a[0]); mulai({ kind: 'materi', judul: `Pola ${e.judul}`, q: I.drillPola(ids, Math.min(20, Math.max(5, ids.length)), I.acak(Date.now()), I.pakaiTerakhir(punya())), langsung: true }); },
  'paket-mulai': el => { if (!cekSesi()) return; const p = I.paket(el.dataset.v), q = I.siapDikerjakan(p, el.dataset.s), m = I.menitPaket(q); tanya(`Mulai ${h(I.judulPaket(p))}?`, `${q.length} soal dalam ${m} menit. Kalau perlu berhenti, simpan progres supaya waktunya ikut berhenti. Teman segrup bisa melihat berapa soal yang sudah kamu jawab, bukan jawabannya.${cariSimpanan(kunciPaket(p, el.dataset.s)) ? ' <b>Progres yang tersimpan akan dihapus.</b>' : ''}`, 'paket-ya', 'Mulai'); mulaiPaket = [p.id, el.dataset.s]; },
  'paket-ya': () => { const [id, sub] = mulaiPaket, p = I.paket(id), q = I.siapDikerjakan(p, sub); dlg.close(); buangSimpanan(kunciPaket(p, sub)); mulai({ kind: 'paket', judul: I.judulPaket(p) + (sub ? ' ' + sub : ''), q, menit: I.menitPaket(q), kunci: kunciPaket(p, sub) }); },
  impor: () => dlgImpor(imporan?.nama), format: async () => { try { await navigator.clipboard.writeText(FORMAT); toast('Contoh format disalin'); } catch { toast('Browser menolak menyalin. Izinkan akses papan klip.'); } },
  'impor-simpan': async el => { el.disabled = true; try { for (const p of imporan.part) await api('paket', { pid: D.me.id, paket: { id: I.idPaket(imporan.nama, p.part), nama: imporan.nama, part: p.part, soal: p.soal } }); const n = imporan.part.length; imporan = null; await paketJalan; await muatPaket(); atur.menuTO = 'asli'; dlg.close(); gambar(); toast(`${n} part tersimpan di grup`); } catch (e) { el.disabled = false; toast(pesanGalat(e)); } },
  sembunyi: el => { hapusRef = el.dataset.v; tanya('Hapus paket ini dari daftar?', 'Paket hilang untuk semua anggota grup. Riwayat pengerjaannya tetap bisa dibuka. Tambahkan lagi file yang sama untuk memunculkannya.', 'sembunyi-ya', 'Hapus'); },
  'sembunyi-ya': async () => { try { await api('sembunyi', { pid: D.me.id, id: hapusRef }); await paketJalan; await muatPaket(); dlg.close(); buka('#to', true); } catch (e) { toast(pesanGalat(e)); } },
  jawab: el => pilih(S.i, +el.dataset.o), ke: el => pindah(+el.dataset.v), lanjut: () => pindah(S.i + 1), ragu: () => { S.ragu[S.i] = !S.ragu[S.i]; ubah(S.i); gambar(); $('[data-a=ragu]')?.focus(); },
  nomor: () => tampil(`<div><div class="judul"><h2>Nomor soal</h2><button class="bulat" data-a="tutup" aria-label="Tutup">${ik('tutup')}</button></div>${nomorHTML()}<button class="tombol" data-a="akhiri">Selesai mengerjakan</button><button class="tombol garis" data-a="jeda">Simpan progres</button></div>`),
  akhiri: () => { const k = S.pick.filter(p => p < 0).length, r = S.ragu.filter(Boolean).length; tanya('Selesai mengerjakan?', `${k ? `<b>${k} soal belum dijawab.</b> ` : 'Semua soal sudah dijawab. '}${r ? `${r} soal masih ragu-ragu. ` : ''}Setelah selesai, jawaban tidak bisa diubah.`, 'akhiri-ya', 'Ya, selesai'); },
  'akhiri-ya': () => selesaikan(), 'akhiri-langsung': () => selesaikan(),
  keluar: () => { if (S.langsung) return S.secs.some((_, i) => S.pick[i] >= 0) ? tanya('Berhenti di sini?', 'Soal yang sudah dijawab tetap dicatat.', 'akhiri-ya', 'Berhenti dan lihat hasil') : (S = null, simpanSesi(), buka('#drilling', true)); tampil(`<div><h2>Keluar dari ${h(S.judul)}?</h2><p>Kalau progres disimpan, waktu berhenti dan bisa dilanjutkan kapan saja, dari HP, iPad, atau laptop.</p><div class="tumpuk"><button class="tombol" data-a="jeda">Simpan progres dan keluar</button><button class="tombol garis" data-a="tutup">Lanjut mengerjakan</button><button class="tombol garis" data-a="ulang">Mulai dari awal</button><button class="tombol bahaya" data-a="buang">Batalkan tanpa dicatat</button></div></div>`); },
  jeda, teruskan: el => teruskan(el.dataset.v), ulang: () => tanya('Mulai dari awal?', 'Semua jawaban di sesi ini dihapus dan waktu kembali penuh.', 'ulang-ya', 'Mulai dari awal'),
  'ulang-ya': () => { const { kind, judul, q, menit, kunci, hari } = S; tutupSesi(S.id); dlg.close(); mulai({ kind, judul, q, kunci, hari, menit: menit || I.menitPaket(q) }); gambar(); scrollTo(0, 0); },
  buang: () => { const t = JENIS_TO.includes(S.kind) ? '#to' : '#drilling'; tutupSesi(S.id); S = null; simpanSesi(); kosongkanProgres(); dlg.close(); buka(t, true); },
  saring: el => { saring = el.dataset.v; gambar(); }, waktu: el => { waktuPilih = +el.dataset.v; gambar(); }, tren: el => { trenPilih = el.dataset.v; gambar(); },
  tag: el => { catat({ kind: 'tag', q: el.dataset.q, alasan: el.dataset.v }); el.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); },
  'peta-pid': el => { petaPid = el.dataset.v; gambar(); }, 'peta-sub': el => { petaSub = el.dataset.v; gambar(); },
  'to-hapus': el => { const t = punya().find(e => e.id === el.dataset.v); hapusRef = t.id; tanya('Hapus nilai ini?', h(t.nama), 'to-hapus-ya', 'Hapus'); }, 'to-hapus-ya': () => { catat({ kind: 'del', ref: hapusRef }); dlg.close(); gambar(); },
  undang: async () => { const url = `${location.origin}/skd/?g=${G}`, text = 'Latihan SKD bareng yuk. Buka link ini dan isi nama panggilanmu:'; try { if (navigator.share) return await navigator.share({ text, url }); } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(url); toast('Link grup disalin'); } catch { tampil(`<div><h2>Link grup</h2><p style="overflow-wrap:anywhere">${h(url)}</p><button class="tombol" data-a="tutup">Tutup</button></div>`); } },
  ganti: () => { if (D.antre.length) return toast('Masih ada catatan yang belum terkirim. Sambungkan internet dulu.'); dlg.close(); kirimSesi(0); const w = ws; ws = null; w?.close(); S = null; simpanSesi(); D = null; simpanLS('skd:g:' + G, null); history.replaceState(null, '', `/skd/?g=${G}`); masuk(); },
  'lanjut-sebagai': el => gabung(el.dataset.v), pilihan: el => { pilihan[el.dataset.k] = el.dataset.k === 'n' ? +el.dataset.v : el.dataset.v; gambar(); },
  'buka-ruang': () => { const p = pilihan, q = I.campuran(I.acak(Date.now()), p.topik, p.n, I.pakaiTerakhir(semua()), semua()); bukaRuang(q, { campur: 'Soal campur', lemah: 'Titik lemah', TWK: 'TWK', TIU: 'TIU', TKP: 'TKP' }[p.topik]); },
  'to-buka': el => { const p = I.paket(el.dataset.v), sub = el.dataset.s, { q } = sisaTO(p, sub); atur.awal = ''; bukaRuang(atur.nTO === 'semua' ? q.slice(0, 130) : q.slice(0, +atur.nTO), I.judulPaket(p) + (sub ? ' ' + sub : ''), pilihan.modeTO); },
  'to-ujian': el => { if (!cekSesi()) return; const p = I.paket(el.dataset.v), sub = el.dataset.s; bukaRuang(I.siapDikerjakan(p, sub).slice(0, 130), I.judulPaket(p) + (sub ? ' ' + sub : ''), 'ujian', kunciPaket(p, sub)); },
  'pilih-bahas': el => { pilihBahas = el.dataset.v; gambar(); }, 'bahas-buka': () => bukaRuang(daftarBahas.q, daftarBahas.nama, 'bahas', daftarBahas.k),
  'bahas-ke': el => { if (dlg.open) dlg.close(); kirimWS({ t: 'ke', r: R.ruang.id, i: +el.dataset.v }); }, 'bahas-nomor': () => tampil(`<div><div class="judul"><h2>Nomor soal</h2><button class="bulat" data-a="tutup" aria-label="Tutup">${ik('tutup')}</button></div>${nomorBahas(R.ruang)}</div>`),
  'ujian-mulai': () => kirimWS({ t: 'start', r: R.ruang.id }), 'ujian-batal': () => kirimWS({ t: 'akhiri', r: R.ruang.id }),
  'to-bareng': el => { if (el.dataset.m) pilihan.modeTO = el.dataset.m; atur.cara = 'bareng'; atur.subTO = ''; buka('#paket/' + el.dataset.v); },
  'gabung-ruang': () => { if (R.ruang.mode === 'ujian' && !cekSesi()) return; if (kirimWS({ t: 'ikut', r: R.ruang.id })) buka('#ruang'); }, 'ruang-jawab': el => kirimWS({ t: 'jawab', r: R.ruang.id, i: R.ruang.i, p: +el.dataset.o }),
  'ruang-bukajawab': () => kirimWS({ t: 'buka', r: R.ruang.id, i: R.ruang.i }), 'ruang-lanjut': () => kirimWS({ t: 'lanjut', r: R.ruang.id, i: R.ruang.i }), 'ruang-akhiri': () => R.ruang.mode === 'bahas' ? tanya('Akhiri bahas bareng?', 'Pembahasan ditutup untuk semua orang. Kalian bisa membukanya lagi dari halaman hasil.', 'ruang-akhiri-ya', 'Akhiri') : tanya('Akhiri sesi bareng?', `Sesi berhenti untuk semua orang. Soal yang jawabannya sudah dibuka tetap dicatat.${R.ruang.q[0].startsWith('t:') ? ' Sisanya bisa dilanjutkan kapan saja.' : ''}`, 'ruang-akhiri-ya', 'Akhiri'), 'ruang-akhiri-ya': () => { dlg.close(); kirimWS({ t: 'akhiri', r: R.ruang.id }); }
};
let hapusRef, mulaiPaket;
function bukaRuang(q, nm, mode = pilihan.mode, k = '') { if (kirimWS({ t: 'mulai', mode, k, q, w: q.map(x => soal(x).sub === 'TIU' ? 100 : 75), nama: nm })) { R.ruang = null; buka('#ruang'); } }
function cekSesi() { if (!S) return true; toast(`Selesaikan ${S.judul} dulu`); buka('#sesi'); return false; }
function mulaiSim(k, ya) {
  if (!cekSesi()) return; if (!ya) return tanya(k === 'full' ? 'Mulai simulasi penuh?' : 'Mulai simulasi mini?', k === 'full' ? '110 soal dalam 100 menit. Kalau perlu berhenti, simpan progres supaya waktunya ikut berhenti.' : `22 soal dalam ${K.mini.menit} menit. Jawaban dan pembahasan dibuka setelah selesai.`, k + '-ya', 'Mulai');
  dlg.close(); mulai({ kind: k, judul: k === 'full' ? 'Simulasi penuh' : 'Simulasi mini', q: I.simulasi(k, I.acak(Date.now()), I.pakaiTerakhir(punya())), menit: K[k].menit, kunci: '' });
}
document.addEventListener('click', e => { if (e.target === dlg) return dlg.close(); const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; const a = el.dataset.a; if (a) AKSI[a]?.(el); });
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-a]')) { e.preventDefault(); return AKSI[e.target.dataset.a](e.target); }
  if (location.hash !== '#sesi' || !S || dlg.open || e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input')) return; const k = HURUF.indexOf(e.key.toUpperCase());
  if (k >= 0 && e.key.length === 1) pilih(S.i, I.urutan(soal(S.q[S.i]), S.acuan)[k]); else if (e.key.toLowerCase() === 'r' && !S.langsung) AKSI.ragu(); else if (e.key === 'ArrowRight' && (!S.langsung || S.buka)) pindah(S.i + 1); else if (e.key === 'ArrowLeft' && !S.langsung) pindah(S.i - 1);
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f)), b = f.querySelector('button:not([type=button])');
  if (f.dataset.f === 'impor') {
    b.disabled = true; let t = d.teks || ''; for (const x of f.file.files) t += '\n' + await x.text(); const x = bacaTO(t, d.part?.trim() || '1');
    if (!x.part.length) return dlgImpor(d.nama, `Belum ada soal yang terbaca.${x.catatan.length ? ' ' + h(x.catatan[0]) + '.' : ' Pastikan tiap soal diawali judul seperti "### PART 1 TWK SOAL 1", atau salin contoh formatnya.'}`);
    imporan = { ...x, nama: d.nama.trim() }; return dlgPeriksa();
  }
  if (f.dataset.f === 'chat') { const isi = d.isi.trim(); if (isi && kirimWS({ t: 'chat', isi })) f.reset(); return; }
  if (f.dataset.f === 'pindah') {
    const g = (d.kode.match(/[?&]g=([a-z0-9]{10,20})(?![a-z0-9])/) || d.kode.trim().match(/^([a-z0-9]{10,20})$/) || [])[1]; if (!g) return dlgPindah('Link atau kode itu tidak dikenali.'); if (g === G) return dlgPindah('Perangkat ini sudah berada di grup itu.');
    b.disabled = true; try { const r = await fetch(`/api/skd/${g}/info`), j = await r.json(); if (!j.pemain?.length) return dlgPindah('Grup itu tidak ditemukan. Periksa lagi kodenya.'); if (S) { simpanSesi(); kirimSesi(0); } location.href = `/skd/?g=${g}#to`; } catch { dlgPindah('Tidak ada koneksi. Periksa internet, lalu coba lagi.'); } return;
  }
  if (f.dataset.f === 'masuk') { b.disabled = true; return gabung(d.nama.trim()); }
  if (f.dataset.f === 'nama') { try { const r = await api('gabung', { pid: D.me.id, nama: d.nama }); D.pemain = r.pemain; simpan(); dlg.close(); gambar(); toast('Nama disimpan'); } catch (x) { toast(pesanGalat(x)); } return; }
  if (f.dataset.f === 'to') { catat({ kind: 'to', nama: d.nama.trim(), day: d.day, TWK: +d.TWK, TIU: +d.TIU, TKP: +d.TKP }); dlg.close(); gambar(); toast('Nilai TO dicatat'); }
});
document.addEventListener('click', e => { const d = e.target.closest('#det-obrol > summary')?.parentElement; if (d) chatBuka = !d.open; });
document.addEventListener('change', async e => {
  const el = e.target; if (!el.dataset.gambar || !el.files[0]) return; const [sub, no] = el.dataset.gambar.split(':'); toast('Mengunggah gambar…');
  try { const data = await kecilkan(el.files[0]).catch(() => { throw Object.assign(new Error('Gambar ini tidak bisa dibaca. Coba format JPG atau PNG.'), { status: 1 }); }); await api('gambar', { pid: D.me.id, id: el.dataset.p, sub, no: +no, data }); await paketJalan; await muatPaket(); toast(`Gambar ${sub} nomor ${no} tersimpan`); } catch (x) { toast(pesanGalat(x)); }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) { sinkron(); sambung(); segarkan(); } else if (S) { simpanSesi(); kirimSesi(0); } });
addEventListener('online', () => { sinkron(); sambung(); });

/* ================= MULAI ================= */
if (!G) { const l = muatLS('skd:akhir', null); if (l && muatLS('skd:g:' + l, null)?.me) G = l; }
D = G ? muatLS('skd:g:' + G, null) : null;
D?.me ? siap() : masuk();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/skd/sw.js', { scope: '/skd/' }).catch(() => { });
