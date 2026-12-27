/* Tampilan Arsir. Soal & pengaturan: soal.js · pembuat soal: gen.js · logika: inti.js · server: worker/skd.js */
import * as I from './inti.js';
const { KONFIG: K, MATERI, SUB, soal, hari } = I;
const $ = (s, el = document) => el.querySelector(s), app = $('#app'), dlg = $('#dlg');
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const kaya = s => h(s).replace(/\[\[([^\]/]+)\/([^\]]+)\]\]/g, '<span class="pec"><span>$1</span><span>$2</span></span>');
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
  w.onopen = () => { coba = 0; R.sambung = true; };
  w.onmessage = m => {
    if (m.data === 'pong') return; const d = JSON.parse(m.data);
    if (d.t === 'baru') { if (d.pid !== D.me.id) sinkron(); return; }
    if (d.t === 'chat') { R.chat = d.semua || [...R.chat, d.satu].slice(-40); if (d.satu && d.satu.pid !== D.me.id && !/^#(ruang|bareng)/.test(location.hash)) toast(`${nama(d.satu.pid)}: ${d.satu.isi}`); gambarChat(); return; }
    if (d.t === 'ruang') {
      const lama = R.ruang; R.hadir = d.hadir; R.ruang = d.ruang; R.beda = d.now - Date.now(); D.pemain = d.pemain; const r = d.ruang;
      if (r && r.fase !== 'selesai' && !r.ikut.includes(D.me.id) && lama?.id !== r.id && !/^#(ruang|bareng)/.test(location.hash)) toast(`${nama(r.oleh)} mengajak kerjakan bareng`);
      if (r && r.fase === 'selesai') catatRuang(r); if (r && lama && r.id === lama.id && (r.i !== lama.i || r.fase !== lama.fase) && location.hash === '#ruang') scrollTo(0, 0); segarkan();
    }
  };
  w.onclose = () => { if (ws !== w) return; ws = null; R.sambung = false; R.hadir = []; segarkan(); clearTimeout(tundaWS); tundaWS = setTimeout(sambung, Math.min(30000, 1000 * 2 ** coba++)); };
}
const kirimWS = o => { if (ws?.readyState === 1) { ws.send(JSON.stringify(o)); return true; } toast('Belum tersambung. Tunggu sebentar.'); sambung(); };
function catatRuang(r) {
  const j = r.jwb[D.me.id]; if (!j || !r.ikut.includes(D.me.id)) return; const id = 'r' + r.id; if (punya().some(e => e.id === id)) return;
  const ans = r.q.slice(0, r.i + 1).map((q, i) => { const p = j[i] || [-1, 0], s = soal(q); return s ? [q, I.skor(s, p[0]), 5, p[1], p[0]] : null; }).filter(Boolean);
  if (ans.length) catat({ id, kind: 'bareng', ts: r.sejak, day: hari(r.sejak), ans, judul: r.nama });
}

/* ================= SESI MENGERJAKAN ================= */
function mulai(o) {
  const n = o.q.length; S = { id: uid('s'), i: 0, pick: Array(n).fill(-1), secs: Array(n).fill(0), ragu: Array(n).fill(false), buka: false, mulai: Date.now(), hari: hari(), ...o }; if (o.menit) S.batas = Date.now() + o.menit * 6e4;
  S.acuan = S.kind === 'drill' ? 'drill' + S.hari : S.id; simpanSesi(); buka('#sesi');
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
function mulaiTrik(id) {
  const t = I.TRIK.find(x => x.id === id), r = I.acak(Date.now()), jenis = []; let q;
  if (t.materi) { const p = I.pakaiTerakhir(punya()), ada = new Set(); q = []; for (let k = 0; q.length < K.trik.soal && k < 60; k++) q.push(...I.ambil(t.materi[k % t.materi.length], 1, r, p, ada)); }
  else { while (jenis.length < K.trik.soal) jenis.push(...r.kocok(t.jenis)); q = jenis.slice(0, K.trik.soal).map(j => `g:${j}:${r.int(1, 2e9).toString(36)}`); }
  mulai({ kind: t.materi ? 'materi' : 'trik', judul: t.nama, q, langsung: true, detik: K.trik.detik });
}
function selesaikan(habis) {
  if (!S) return; let ans = S.q.map((q, i) => [q, I.skor(soal(q), S.pick[i]), 5, Math.round(S.secs[i]), S.pick[i]]); if (S.langsung) ans = ans.filter((a, i) => a[4] >= 0 || (S.detik && S.secs[i] >= S.detik));
  const s = S; S = null; simpanSesi(); if (!ans.length) { buka('#latihan', true); return; }
  const e = catat({ id: s.id, kind: s.kind, day: s.kind === 'drill' ? s.hari : hari(), ans, judul: s.judul, det: Math.round((Math.min(Date.now(), s.batas || Infinity) - s.mulai) / 1000) });
  if (habis) toast('Waktu habis. Jawabanmu sudah disimpan.'); if (dlg.open) dlg.close(); buka(`#hasil/${D.me.id}/${e.id}`, true);
}
function pilih(i, p) {
  if (!S || (S.langsung && S.buka)) return; S.pick[S.i] = p; if (S.langsung) S.buka = true; simpanSesi(); gambar();
  if (S.langsung) $('.bahas')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function pindah(i) { if (!S || i < 0 || i >= S.q.length) return; S.i = i; S.buka = false; simpanSesi(); if (dlg.open) dlg.close(); gambar(); scrollTo(0, 0); }

let akhirTik = performance.now(), hitung = 0;
setInterval(() => {
  const now = performance.now(), d = Math.min(2, (now - akhirTik) / 1000); akhirTik = now; if (!D?.me) return;
  if (S) {
    if (S.batas && Date.now() >= S.batas) return selesaikan(true);
    if (location.hash === '#sesi' && !document.hidden && !(S.langsung && S.buka)) {
      S.secs[S.i] += d; if (++hitung % 5 === 0) simpanSesi();
      if (S.detik && S.secs[S.i] >= S.detik) { S.secs[S.i] = S.detik; S.buka = true; simpanSesi(); gambar(); }
    }
    const el = $('#jam'); if (el && location.hash === '#sesi') { const sisa = S.batas ? (S.batas - Date.now()) / 1000 : S.detik ? S.detik - S.secs[S.i] : null; el.textContent = jam(sisa ?? S.secs[S.i]); el.classList.toggle('tipis', sisa != null && sisa <= (S.detik ? 10 : 60)); }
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
    return `<button class="opsi ${dipilih ? 'pilihan' : ''} ${kelas}" data-a="${l.aksi || ''}" data-o="${o}" ${l.buka || l.kunciin ? 'disabled' : ''} aria-pressed="${dipilih}"><span class="huruf">${HURUF[k]}</span><span class="isi">${gbr ? s.o[o].svg : kaya(s.o[o])}${t || orang ? `<span class="tanda ${!kelas ? 'redup' : ''}">${t}${orang}</span>` : ''}</span></button>`;
  }).join('')}</div>`;
}
const bahas = s => `<div class="bahas"><h3>Pembahasan · ${h(MATERI[s.m].nama)}</h3><p>${kaya(s.b)}</p></div>`;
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
  ${S ? `<section><div class="utama"><div><h2>${h(S.judul)} belum selesai</h2><p class="kecil">${S.pick.filter(p => p >= 0).length} dari ${S.q.length} soal terjawab${S.batas ? ', waktu tetap berjalan' : ''}</p></div><a class="tombol" href="#sesi">Lanjutkan</a></div></section>` : ''}
  <section><div class="utama"><div><h2>Drill hari ini</h2><p class="kecil">${aku ? `Selesai, nilaimu ${I.rekap(aku.ans.slice(0, 10)).skor} dari 50` : `${K.drill.soal} soal, ${K.drill.menit} menit${ul ? `, ditambah ${Math.min(ul, K.drill.maksUlangan)} soal ulangan` : ''}`}</p></div>
  <div class="tumpuk">${urutPemain().map(p => { const e = sudah(p.id); return `<div class="baris">${muka(p.id)}<span>${h(p.nama)}</span><span class="kanan kecil ${e ? 'tebal' : 'redup'}">${e ? (aku ? I.rekap(e.ans.slice(0, 10)).skor + ' / 50' : 'sudah selesai') : 'belum'}</span></div>`; }).join('')}</div>
  ${aku ? `<a class="tombol dua" href="#hasil/${D.me.id}/${aku.id}">${teman().some(p => sudah(p.id)) ? 'Lihat dan bandingkan' : 'Lihat pembahasan'}</a>` : S ? '' : '<button class="tombol" data-a="drill">Mulai drill</button>'}
  ${run > 1 ? `<p class="kecil">Kamu sudah latihan ${run} hari berturut-turut.</p>` : ''}</div></section>
  </div><div><section><div class="judul"><h2>Nilai terakhir</h2><button class="tautan" data-a="to">${ik('tambah')}Catat TO</button></div>${t ? `<div class="tumpuk"><div class="baris"><span class="nilai">${t.total}</span><div class="kanan">${status(t.lolos, 'Lolos passing grade', 'Belum lolos')}<p class="kecil redup">${ketTarget(t.total)}</p></div></div>${barTO(t)}<p class="legenda">Garis tegak: passing grade</p><p class="kecil redup">${h(t.nama)}, ${tgl(t.day)}${t.e.kind === 'mini' ? '. Simulasi mini disetarakan ke skala penuh.' : ''}</p></div>` : '<p class="kosong">Belum ada nilai. Catat hasil TO luar terakhirmu atau kerjakan simulasi.</p>'}</section>
  <section><div class="judul"><h2>Titik lemahmu</h2>${a.lemah.length ? '<a class="tautan" href="#peta">Lihat analisis</a>' : ''}</div>${a.lemah.length ? `<div class="daftar">${a.lemah.slice(0, 5).map(m => barisMateri(m)).join('')}</div>` : '<p class="kosong">Muncul setelah kamu menjawab sedikitnya 3 soal di satu materi.</p>'}</section>
  <section><details><summary>Jadwal seleksi ${ik('kanan')}</summary><table class="jadwal">${K.jadwal.map(j => `<tr><td class="${j.akhir < d ? 'redup' : ''}">${h(j.nama)}</td><td>${rentang(j.mulai, j.akhir)}</td></tr>`).join('')}</table></details>
  <p class="kecil redup" style="margin-top:10px">${h(K.formasi)}, ${K.kursi} kursi, ${K.kursi * 3} peringkat teratas lanjut SKB. Arsir dibuat sendiri untuk belajar dan bukan situs resmi seleksi CPNS.</p></section></div></div></div>`;
}
function latihan() {
  const ev = punya(), ul = I.jatuhTempo(ev).length, all = I.ulangan(ev).size, rw = I.sesiSaja(ev).slice().sort((a, b) => b.ts - a.ts).slice(0, 12);
  const item = (a, i, j, k) => `<button class="item" data-a="${a}">${ik(i)}<div><h3>${j}</h3><p class="kecil redup">${k}</p></div>${ik('kanan')}</button>`;
  return `<div class="hal luas">${kepala('Latihan')}
  <div class="kolom"><div><section><h2>Simulasi</h2><div class="daftar">${item('mini', 'lembar', 'Simulasi mini', `22 soal, ${K.mini.menit} menit. Nilai disetarakan ke skala SKD.`)}${item('full', 'lembar', 'Simulasi penuh', `110 soal, ${K.full.menit} menit, passing grade 65 / 80 / 166.`)}</div></section>
  <section><h2>Ulangan</h2>${ul ? `<div class="daftar">${item('ulangan', 'ulang', `${ul} soal waktunya diulang`, 'Soal yang pernah salah kembali setelah 1, 3, dan 7 hari.')}</div>` : `<p class="kosong">${all ? `Tidak ada yang jatuh tempo hari ini. ${all} soal menunggu gilirannya.` : 'Soal yang salah akan muncul lagi di sini setelah 1, 3, dan 7 hari.'}</p>`}</section>
  <section class="akhir"><h2>Riwayat</h2>${rw.length ? `<div class="daftar">${rw.map(e => { const r = I.rekap(e.ans); return `<a class="item" href="#hasil/${D.me.id}/${e.id}"><div><h3>${h(e.judul || e.kind)}</h3><p class="kecil redup">${tgl(e.day)}, ${e.ans.length} soal</p></div><b>${['mini', 'full'].includes(e.kind) ? I.skala(e).total : `${r.skor}/${r.maks}`}</b>${ik('kanan')}</a>`; }).join('')}</div>` : '<p class="kosong">Belum ada latihan.</p>'}</section>
  </div><div><section><h2>Trik kilat</h2><p class="kecil redup" style="margin-bottom:6px">Baca triknya, lalu ${K.trik.soal} soal dengan ${K.trik.detik} detik per soal. Soal TIU selalu baru.</p><div class="daftar">${I.TRIK.map(t => `<a class="item" href="#trik/${t.id}">${ik('petir')}<div><h3>${h(t.nama)}</h3><p class="kecil redup">${t.materi ? (t.id === 'tkp' ? 'TKP' : 'TWK') : 'TIU'}, ${t.kartu.length} trik</p></div>${ik('kanan')}</a>`).join('')}</div></section></div></div></div>`;
}
let petaPid = null, petaSub = 'TIU';
function peta() {
  const pid = D.pemain.some(p => p.id === petaPid) ? petaPid : D.me.id, ev = punya(pid), a = I.analisis(ev), to = I.daftarTO(ev), sr = I.saran(ev), aku = pid === D.me.id, maks = Math.max(...SUB.map(s => Math.max(a.sub[s].rata, I.IDEAL[s]))) * 1.1;
  const m = Object.values(a.materi).filter(x => x.sub === petaSub).sort((x, y) => (y.n > 0) - (x.n > 0) || x.capai - y.capai), al = Object.entries(a.alasan).sort((x, y) => y[1] - x[1]), totAl = al.reduce((t, x) => t + x[1], 0);
  return `<div class="hal luas">${kepala('Peta kelemahan')}
  ${D.pemain.length > 1 ? `<div class="pilih" role="group" aria-label="Lihat data milik">${urutPemain().map(p => `<button data-a="peta-pid" data-v="${p.id}" aria-pressed="${p.id === pid}">${p.id === D.me.id ? 'Aku' : h(p.nama)}</button>`).join('')}</div>` : ''}
  <div class="kolom"><div><section><h2>Kesimpulan</h2>${sr.length ? sr.map(x => `<div class="saran"><h3>${h(x.j)}</h3><p>${h(x.i)}</p>${aku && x.m ? `<button class="tautan" data-a="materi" data-v="${x.m}">Latih ${h(MATERI[x.m].nama)}</button>` : aku && x.aksi === 'trik' ? '<a class="tautan" href="#latihan">Buka trik kilat</a>' : ''}</div>`).join('') : `<p class="kosong">${a.n < 20 ? `Baru ${a.n} jawaban. Kesimpulan mulai terbaca setelah sekitar 20 soal.` : 'Belum ada pola kesalahan yang menonjol.'}</p>`}</section>
  <section><h2>Waktu per soal</h2>${a.n ? `<div class="tumpuk">${SUB.map(s => { const x = a.sub[s]; return x.n ? `<div>${batang(`<b>${s}</b> ${NAMA_SUB[s]}`, `<b style="color:var(--teks)">${dtk(x.rata)}</b>`, x.rata / maks, I.IDEAL[s] / maks)}<p class="kecil redup" style="margin-top:4px">Jatah ${I.IDEAL[s]} dtk. ${x.nBenar ? `Saat tepat ${dtk(x.detikBenar / x.nBenar)}` : ''}${x.salah ? `${x.nBenar ? ', saat' : 'Saat'} keliru ${dtk(x.detikSalah / x.salah)}` : ''}.</p></div>` : `<p class="kosong">${s}: belum ada data</p>`; }).join('')}<p class="legenda">Garis tegak: jatah agar 110 soal selesai dalam 100 menit</p></div>` : '<p class="kosong">Terisi setelah kamu mengerjakan soal.</p>'}</section>
  <section><h2>Jenis kesalahan TWK dan TIU</h2>${a.salah ? `<div class="tumpuk">${[['Terburu-buru', a.cepat, 'kurang dari separuh jatah waktu'], ['Waktu wajar, tetap salah', a.sedang, 'konsep atau pengecoh'], ['Sudah lama, tetap salah', a.lama, 'lebih dari 1¼ jatah waktu']].map(([j, n, k]) => `<div>${batang(j, `<b style="color:var(--teks)">${n}</b> dari ${a.salah}`, n / a.salah)}<p class="kecil redup" style="margin-top:4px">${k}</p></div>`).join('')}</div>` : '<p class="kosong">Belum ada jawaban salah.</p>'}
  ${totAl ? `<h3 style="margin:20px 0 10px">Alasan yang ${aku ? 'kamu' : h(nama(pid)) + ' '} tandai</h3><div class="tumpuk">${al.map(([k, n]) => batang(I.ALASAN[k], `<b style="color:var(--teks)">${n}</b> soal`, n / totAl)).join('')}</div>` : aku ? '<p class="kecil redup" style="margin-top:14px">Di pembahasan, tandai alasan tiap soal yang salah supaya polanya terlihat di sini.</p>' : ''}</section>
  </div><div><section><h2>Per materi</h2><div class="pilih" role="group" aria-label="Subtes" style="margin-bottom:8px">${SUB.map(s => `<button data-a="peta-sub" data-v="${s}" aria-pressed="${s === petaSub}">${s}</button>`).join('')}</div><p class="kecil redup">Capaian dari nilai maksimal pada 30 jawaban terakhir, dan rata-rata waktu per soal.</p><div class="daftar">${m.map(x => barisMateri(x, pid)).join('')}</div></section>
  <section><div class="judul"><h2>Tren nilai</h2>${aku ? `<button class="tautan" data-a="to">${ik('tambah')}Catat TO</button>` : ''}</div>${to.length ? tren(to) + `<div class="daftar" style="margin-top:12px">${to.slice().reverse().slice(0, 15).map(t => `<div class="item"><div><h3>${h(t.nama)}</h3><p class="kecil redup">${tgl(t.day)} · TWK ${t.TWK} · TIU ${t.TIU} · TKP ${t.TKP}</p></div><b>${t.total}</b>${t.luar && aku ? `<button class="bulat" data-a="to-hapus" data-v="${t.e.id}" aria-label="Hapus ${h(t.nama)}">${ik('hapus')}</button>` : ''}</div>`).join('')}</div>` : '<p class="kosong">Belum ada nilai TO atau simulasi.</p>'}</section></div></div></div>`;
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
let pilihan = { mode: 'cermat', topik: 'campur', n: 10 };
function bareng() {
  const minggu = I.senin(hari()), papan = D.pemain.map(p => ({ p, x: I.poinMinggu(punya(p.id), minggu) })).sort((a, b) => b.x.total - a.x.total), top = Math.max(1, papan[0]?.x.total || 1), r = R.ruang, aktif = r && r.fase !== 'selesai', online = teman().filter(p => R.hadir.includes(p.id));
  const g = (k, arr) => `<div class="pilih" role="group">${arr.map(([v, t]) => `<button data-a="pilihan" data-k="${k}" data-v="${v}" aria-pressed="${String(pilihan[k]) === String(v)}">${t}</button>`).join('')}</div>`;
  return `<div class="hal luas">${kepala('Bareng')}
  <div class="kolom"><div>${D.pemain.length < 2 ? `<section><div class="utama"><div><h2>Ajak temanmu</h2><p>Kirim link ini. Temanmu cukup membukanya dan mengisi nama panggilan.</p></div><button class="tombol" data-a="undang">${ik('bagi')}Bagikan link grup</button></div></section>` : ''}
  <section><h2>Kerjakan bareng sekarang</h2>${aktif ? `<div class="utama"><div><h3>${h(r.nama)}, soal ${r.i + 1} dari ${r.q.length}</h3><p class="kecil">${r.mode === 'cermat' ? 'Cerdas cermat' : 'Diskusi'} bersama ${r.ikut.map(p => h(nama(p))).join(', ')}</p></div><button class="tombol" data-a="gabung-ruang">${r.ikut.includes(D.me.id) ? 'Kembali ke ruang' : 'Gabung'}</button></div>` : `
  <div class="tumpuk"><p class="${online.length ? '' : 'redup'}">${online.length ? `${online.map(p => h(p.nama)).join(' dan ')} sedang online.` : !R.sambung ? 'Menyambungkan…' : D.pemain.length > 1 ? 'Temanmu belum online. Kamu bisa membuka ruang dulu, lalu dia bergabung.' : 'Belum ada teman di grup ini.'}</p>
  <h3>Cara main</h3>${g('mode', [['cermat', 'Cerdas cermat'], ['diskusi', 'Diskusi']])}<p class="kecil redup">${pilihan.mode === 'cermat' ? 'Jawab masing-masing dengan waktu. Jawaban dibuka setelah semua memilih.' : 'Tanpa batas waktu. Pilihan teman langsung terlihat, bahas dulu lewat telepon atau obrolan, lalu buka jawabannya.'}</p>
  <h3>Soal</h3>${g('topik', [['campur', 'Campur'], ['lemah', 'Titik lemah berdua'], ['TWK', 'TWK'], ['TIU', 'TIU'], ['TKP', 'TKP']])}<h3>Jumlah</h3>${g('n', [[5, '5'], [10, '10'], [15, '15'], [20, '20']])}
  <button class="tombol" data-a="buka-ruang" ${R.sambung ? '' : 'disabled'}>Buka ruang</button></div>`}</section>
  </div><div><section><h2>Papan minggu ini</h2><p class="kecil redup" style="margin-bottom:12px">${rentang(minggu, I.tambah(minggu, 6))}</p><div class="tumpuk">${papan.map(({ p, x }) => `<div class="baris" style="align-items:flex-start">${muka(p.id)}<div style="flex:1;min-width:0">${batang(h(p.nama), `<b style="color:var(--teks);font-size:1.05rem">${x.total}</b> poin`, x.total / top)}<p class="kecil redup" style="margin-top:4px">Drill ${x.drill}, trik ${x.trik}, simulasi ${x.simulasi}, bareng ${x.bareng}. Latihan ${x.hari} hari.</p></div></div>`).join('')}</div>
  <details style="margin-top:10px"><summary>Cara menghitung poin ${ik('kanan')}</summary><ul class="kecil redup tumpuk" style="list-style-position:inside"><li>Drill harian: sampai 50 per hari</li><li>Trik kilat TIU: 1 per jawaban benar, sampai 20 per hari</li><li>Simulasi mini sampai 50, simulasi penuh sampai 100, yang pertama tiap hari</li><li>Kerjakan bareng minimal 5 soal: sampai 20, yang pertama tiap hari</li></ul></details></section>
  <section><h2>Obrolan</h2>${chatHTML()}</section>
  ${D.pemain.length > 1 ? `<section><button class="tautan" data-a="undang">${ik('bagi')}Bagikan link grup</button></section>` : ''}</div></div></div>`;
}
const isiChat = () => R.chat.length ? R.chat.slice(-30).map(c => `<p class="${c.pid === D.me.id ? 'aku' : ''}">${c.pid === D.me.id ? '' : `<b>${h(nama(c.pid))}</b>`}${h(c.isi)}</p>`).join('') : '<span class="kosong">Belum ada pesan.</span>';
const chatHTML = () => `<div class="tumpuk"><div class="obrolan" id="obrolan">${isiChat()}</div><form class="kirim" data-f="chat"><input name="isi" maxlength="300" autocomplete="off" placeholder="Tulis pesan" aria-label="Pesan"><button class="tombol" aria-label="Kirim">${ik('kirim')}</button></form></div>`;
function gambarChat() { const o = $('#obrolan'); if (o) { o.innerHTML = isiChat(); o.scrollTop = o.scrollHeight; } }

function ruang() {
  const r = R.ruang, me = D.me.id; if (!r) return `<div class="hal">${kepala('Ruang bareng', '#bareng')}<p class="kosong">${R.sambung ? 'Belum ada ruang yang dibuka.' : 'Menyambungkan…'}</p></div>`;
  if (r.fase === 'selesai') {
    const hasil = r.ikut.map(p => { let n = 0, b = 0, w = 0, c = 0; r.q.slice(0, r.i + 1).forEach((q, i) => { const x = r.jwb[p]?.[i], s = soal(q); if (!x || !s) return; const v = I.skor(s, x[0]); n += v; if (v === 5) b++; w += x[1]; c++; }); return { p, n, b, w: c ? w / c : 0 }; }).sort((a, b) => b.n - a.n), mx = (r.i + 1) * 5, punyaku = punya().find(e => e.id === 'r' + r.id);
    return `<div class="hal">${kepala('Hasil bareng', '#bareng')}<section><p class="redup" style="margin-bottom:14px">${h(r.nama)}, ${r.i + 1} soal</p><div class="tumpuk">${hasil.map(x => `<div class="baris">${muka(x.p)}<div style="flex:1;min-width:0">${batang(h(nama(x.p)), `<b style="color:var(--teks)">${x.n}</b> / ${mx} · ${dtk(x.w)} per soal`, x.n / mx)}</div></div>`).join('')}</div></section><section class="tumpuk">${punyaku ? `<a class="tombol" href="#hasil/${me}/${punyaku.id}">Lihat pembahasan</a>` : ''}<a class="tombol garis" href="#bareng">Main lagi</a></section></div>`;
  }
  if (!r.ikut.includes(me)) return `<div class="hal">${kepala('Ruang bareng', '#bareng')}<section class="tumpuk"><p>${h(nama(r.oleh))} sedang mengerjakan ${h(r.nama)}.</p><button class="tombol" data-a="gabung-ruang">Gabung</button></section></div>`;
  const s = soal(r.q[r.i]); if (!s) return `<div class="hal">${kepala('Ruang bareng', '#bareng')}<p>Versi aplikasimu berbeda. Muat ulang halaman ini.</p></div>`;
  const aku = r.jwb[me]?.[r.i], buka = r.fase === 'buka', lain = r.ikut.filter(p => p !== me), akhir = r.i + 1 >= r.q.length, ada = lain.filter(p => R.hadir.includes(p));
  return `<div class="sesi ruang"><header><a class="bulat" href="#bareng" aria-label="Keluar sementara">${ik('kiri')}</a><div class="nama"><b>${h(r.nama)}</b><span class="kecil redup">Soal ${r.i + 1} dari ${r.q.length} · ${s.sub}</span></div>${buka ? '' : '<span class="jam" id="jam" role="timer">0:00</span>'}</header>
  <main class="soal"><div class="utuh"><div class="panel-jawab">${r.ikut.map(p => `<span>${muka(p, 's')}${h(nama(p))}${r.jwb[p]?.[r.i] ? ` ${ik('cek')}<span class="redup kecil">${buka ? dtk(r.jwb[p][r.i][1]) : 'sudah'}</span>` : `<span class="redup kecil">${R.hadir.includes(p) ? (buka ? 'tidak menjawab' : 'berpikir') : 'keluar'}</span>`}</span>`).join('')}</div>
  ${isiSoal(s)}${opsis(s, r.id, { pilih: aku ? aku[0] : -1, buka, aksi: 'ruang-jawab', kunciin: aku && r.mode === 'cermat', siapa: o => r.ikut.filter(p => (p !== me) && r.jwb[p]?.[r.i]?.[0] === o).map(p => muka(p, 's')).join('') })}
  ${buka ? bahas(s) : ''}${r.mode === 'cermat' && aku && !buka ? `<p class="redup">${ada.length ? 'Menunggu jawaban teman.' : 'Temanmu belum bergabung.'}</p>` : ''}
  </div><details id="det-obrol" ${chatBuka ?? (r.mode === 'diskusi' || innerWidth >= 820) ? 'open' : ''}><summary>Obrolan ${ik('kanan')}</summary>${chatHTML()}</details></main>
  <footer>${buka ? `<button class="tombol penuh" data-a="ruang-lanjut">${akhir ? 'Lihat hasil' : 'Soal berikutnya'}</button>` : r.mode === 'diskusi' ? '<button class="tombol penuh" data-a="ruang-bukajawab">Buka jawaban</button>' : `<button class="tombol garis penuh" data-a="ruang-akhiri">Akhiri permainan</button>`}</footer></div>`;
}

const nomorHTML = () => SUB.map(sub => { const n = S.q.map((q, i) => [soal(q).sub, i]).filter(x => x[0] === sub); return n.length ? `<div class="tumpuk" style="gap:8px"><h3>${sub}</h3><div class="nomor">${n.map(([, i]) => `<button data-a="ke" data-v="${i}" class="${S.ragu[i] ? 'r' : S.pick[i] >= 0 ? 'isi' : ''} ${i === S.i ? 'kini' : ''}" aria-label="Nomor ${i + 1}, ${S.ragu[i] ? 'ragu-ragu' : S.pick[i] >= 0 ? 'terjawab' : 'belum dijawab'}">${i + 1}</button>`).join('')}</div></div>` : ''; }).join('') + `<div class="nomor-ket"><span class="isi">Terjawab</span><span class="r">Ragu-ragu</span><span>Belum</span></div>`;
function sesi() {
  if (!S) return `<div class="hal">${kepala('Tidak ada sesi berjalan', '#latihan')}</div>`; const s = soal(S.q[S.i]), n = S.q.length, buka = S.langsung && S.buka, akhir = S.i === n - 1;
  return `<div class="sesi ${S.langsung ? '' : 'panel'}"><header><button class="bulat" data-a="keluar" aria-label="Keluar">${ik('tutup')}</button><div class="nama"><b>${h(S.judul)}</b><span class="kecil redup">Nomor ${S.i + 1} dari ${n} · ${s.sub}${S.kind === 'drill' && S.i >= K.drill.soal ? ' · ulangan' : ''}</span></div><span class="jam" id="jam" role="timer">${jam(S.batas ? (S.batas - Date.now()) / 1000 : S.detik ? S.detik - S.secs[S.i] : S.secs[S.i])}</span>${S.langsung ? '' : `<button class="bulat buka-nomor" data-a="nomor" aria-label="Daftar nomor soal">${ik('kotak')}</button>`}</header>
  <main class="soal" tabindex="-1">${isiSoal(s)}${opsis(s, S.acuan, { pilih: S.pick[S.i], buka, aksi: 'jawab' })}${buka ? `${S.pick[S.i] < 0 ? '<p class="galat">Waktu habis untuk soal ini.</p>' : ''}${bahas(s)}` : ''}</main>
  ${S.langsung ? '' : `<aside class="samping">${nomorHTML()}<button class="tombol dua" data-a="akhiri">Selesai</button><p class="kecil redup tuts"><kbd>A</kbd>–<kbd>E</kbd> memilih, <kbd>←</kbd> <kbd>→</kbd> pindah soal, <kbd>R</kbd> ragu-ragu</p></aside>`}
  <footer>${S.langsung ? `<button class="tombol penuh" data-a="${akhir ? 'akhiri-langsung' : 'lanjut'}" ${buka ? '' : 'disabled'}>${akhir ? 'Lihat hasil' : 'Soal berikutnya'}</button>` : `<button class="tombol garis" data-a="ke" data-v="${S.i - 1}" ${S.i ? '' : 'disabled'}>${ik('kiri')}<span>Kembali</span></button><button class="tombol ragu" data-a="ragu" aria-pressed="${S.ragu[S.i]}">Ragu-ragu</button>${akhir ? '<button class="tombol" data-a="akhiri">Selesai</button>' : `<button class="tombol" data-a="ke" data-v="${S.i + 1}"><span>Lanjut</span>${ik('kanan')}</button>`}`}</footer></div>`;
}
let saring = 'salah', waktuPilih = null;
function hasil(pid, id) {
  const e = punya(pid).find(x => x.id === id); if (!e?.ans) return `<div class="hal">${kepala('Hasil tidak ditemukan', '#latihan')}</div>`;
  const aku = pid === D.me.id, r = I.rekap(e.ans), sim = ['mini', 'full'].includes(e.kind), t = sim && I.skala(e), kurang = e.ans.map((a, i) => [a, i]).filter(([a]) => a[1] < 5), lihat = saring === 'salah' ? kurang : e.ans.map((a, i) => [a, i]), ada = SUB.filter(s => r[s].n), tag = {};
  for (const x of punya()) if (x.kind === 'tag') tag[x.q] = x.alasan;
  // pembanding: drill hari yang sama, atau sesi bareng yang sama. Dibuka setelah dua-duanya selesai.
  const banding = aku && ['drill', 'bareng'].includes(e.kind) ? teman().map(p => [p.id, punya(p.id).find(x => x.kind === e.kind && (e.kind === 'drill' ? x.day === e.day : x.id === e.id))]).filter(x => x[1]) : [], acuan = e.kind === 'drill' ? 'drill' + e.day : e.kind === 'bareng' ? e.id.slice(1) : e.id;
  const w = waktuPilih != null && e.ans[waktuPilih];
  return `<div class="hal luas">${kepala(h(e.judul || 'Hasil'), e.kind === 'bareng' ? '#bareng' : '#latihan')}
  <div class="kolom"><div><section class="tumpuk">${sim ? `<div class="baris"><span class="nilai">${t.total}</span><div class="kanan">${status(t.lolos, 'Lolos passing grade', 'Belum lolos')}<p class="kecil redup">${ketTarget(t.total)}</p></div></div>${barTO(t)}<p class="legenda">Garis tegak: passing grade</p>${e.kind === 'mini' ? '<p class="kecil redup">Nilai disetarakan dari 22 soal, jadi masih perkiraan kasar.</p>' : ''}` : `<div class="baris"><span class="nilai">${r.skor}<small class="redup" style="font-size:1.1rem;font-weight:500"> / ${r.maks}</small></span><div class="kanan kecil redup">${tgl(e.day)}${e.det ? `<br>${jam(e.det)} menit` : ''}</div></div>${ada.map(s => batang(`<b>${s}</b>`, `${r[s].skor} / ${r[s].maks}`, r[s].skor / r[s].maks)).join('')}`}
  ${banding.length ? `<div class="tumpuk"><h3>Dibanding temanmu</h3>${[[pid, e], ...banding].map(([p, x]) => { const q = I.rekap(e.kind === 'drill' ? x.ans.slice(0, 10) : x.ans); return `<div class="baris">${muka(p)}<div style="flex:1;min-width:0">${batang(h(nama(p)), `<b style="color:var(--teks)">${q.skor}</b> / ${q.maks}`, q.skor / q.maks)}</div></div>`; }).join('')}</div>` : ''}</section>
  </div><div><section><h2>Waktu tiap soal</h2><div class="tumpuk">${ada.map(s => { const l = e.ans.map((a, i) => [a, i]).filter(([a]) => soal(a[0]).sub === s), mx = Math.max(I.IDEAL[s] * 1.25, ...l.map(([a]) => Math.min(a[3], I.IDEAL[s] * 3))); return `<div><div class="judul" style="margin-bottom:10px"><h3>${s}</h3><span class="kecil redup">rata-rata <b style="color:var(--teks)">${dtk(r[s].detik / r[s].n)}</b>, jatah ${I.IDEAL[s]}</span></div><div class="waktu ${l.length > 24 ? 'rapat' : ''}"><i style="bottom:${I.IDEAL[s] / mx * 100}%"></i>${l.map(([a, i]) => `<button data-a="waktu" data-v="${i}" aria-pressed="${waktuPilih === i}" aria-label="Nomor ${i + 1}: ${dtk(a[3])}"><span style="height:${Math.min(100, a[3] / mx * 100)}%"></span></button>`).join('')}</div>${w && soal(w[0]).sub === s ? `<p class="kecil" style="margin-top:6px">Nomor ${waktuPilih + 1}, ${h(MATERI[soal(w[0]).m].nama)}: <b>${dtk(w[3])}</b>, ${w[4] < 0 ? 'kosong' : s === 'TKP' ? 'skor ' + w[1] : w[1] ? 'benar' : 'salah'}</p>` : ''}</div>`; }).join('')}<p class="kecil redup">Garis putus-putus: jatah waktu. Ketuk batang untuk melihat soalnya.</p></div></section>
  </div></div><section class="ulasan"><h2>Pembahasan</h2><div class="pilih" role="group"><button data-a="saring" data-v="salah" aria-pressed="${saring === 'salah'}">Belum maksimal (${kurang.length})</button><button data-a="saring" data-v="semua" aria-pressed="${saring === 'semua'}">Semua (${e.ans.length})</button></div>
  ${lihat.length ? lihat.map(([a, i]) => { const s = soal(a[0]); return `<article class="ulas" id="n${i}"><div class="baris"><h3>Nomor ${i + 1} · ${s.sub}</h3><span class="kanan kecil redup">${a[4] < 0 ? 'kosong, ' : ''}${dtk(a[3])}</span></div>${isiSoal(s)}${opsis(s, acuan, { pilih: a[4], buka: true, siapa: o => banding.filter(([, x]) => x.ans.find(y => y[0] === a[0])?.[4] === o).map(([p]) => muka(p, 's')).join('') })}${bahas(s)}
  ${aku && I.keliru(a) ? `<div class="tumpuk" style="gap:8px"><p class="kecil redup">Kenapa salah?</p><div class="pilih" role="group">${Object.entries(I.ALASAN).map(([k, v]) => `<button data-a="tag" data-q="${a[0]}" data-v="${k}" aria-pressed="${tag[a[0]] === k}">${v}</button>`).join('')}</div></div>` : ''}</article>`; }).join('') : '<p style="padding-top:16px">Semua jawaban bernilai maksimal.</p>'}</section></div>`;
}
function trik(id) {
  const t = I.TRIK.find(x => x.id === id); if (!t) return latihan();
  return `<div class="hal">${kepala(h(t.nama), '#latihan')}<section><ul class="kartu-trik">${t.kartu.map(k => `<li><h3>${kaya(k.j)}</h3><p>${kaya(k.i)}</p></li>`).join('')}</ul></section><section class="tumpuk"><button class="tombol" data-a="trik" data-v="${t.id}">Latihan ${K.trik.soal} soal, ${K.trik.detik} detik per soal</button></section></div>`;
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
  document.body.className = ''; app.innerHTML = `<main class="masuk"><span class="merek">${LOGO}Arsir</span><div class="tumpuk"><h1>${G ? 'Latihan SKD bareng temanmu' : 'Latihan SKD, tidak sendirian'}</h1><p>Drill yang sama tiap hari, simulasi dengan waktu, dan peta titik lemah kalian berdua.</p></div>
  ${galat ? `<p class="galat">${h(galat)}</p>` : ''}${ada.length ? `<div class="tumpuk"><h2>Pernah masuk di grup ini?</h2><div class="pilih">${ada.map(p => `<button data-a="lanjut-sebagai" data-v="${h(p.nama)}">${h(p.nama)}</button>`).join('')}</div></div>` : ''}
  <form class="tumpuk" data-f="masuk"><label>${ada.length ? 'Belum? Isi nama panggilanmu' : 'Nama panggilan'}<input name="nama" maxlength="24" required autocomplete="nickname"></label><button class="tombol">${G ? 'Masuk grup' : 'Buat grup'}</button></form>
  <p class="kecil redup">Tanpa akun. Siapa pun yang punya link grup bisa melihat hasil latihan anggotanya, jadi bagikan ke temanmu saja. Arsir dibuat sendiri dan bukan situs resmi seleksi CPNS.</p></main>`;
}
async function gabung(nm) {
  if (!G) { const b = crypto.getRandomValues(new Uint8Array(14)); G = [...b].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join(''); }
  try { const r = await api('gabung', { nama: nm }); D = { ...DKOSONG(), me: { id: r.id }, pemain: r.pemain }; simpan(); siap(); } catch (e) { if (!kodeURL) G = null; masuk(pesanGalat(e)); }
}
function siap() {
  simpanLS('skd:akhir', G); history.replaceState(null, '', `/skd/?g=${G}${location.hash || '#beranda'}`); S = muatLS('skd:s:' + G, null); if (S && !S.q.every(soal)) { S = null; simpanSesi(); } gambar(); sinkron(); sambung();
}

/* ================= DIALOG ================= */
const tampil = x => { dlg.innerHTML = x; if (!dlg.open) dlg.showModal(); };
const tanya = (j, i, a, t, k = '') => tampil(`<div><h2>${j}</h2><p>${i}</p><div class="tumpuk"><button class="tombol ${k}" data-a="${a}">${t}</button><button class="tombol garis" data-a="tutup">Batal</button></div></div>`);
const dlgTO = () => tampil(`<form data-f="to"><h2>Catat hasil TO</h2><label>Nama TO<input name="nama" maxlength="60" required placeholder="Misalnya Al Faiz 3"></label><label>Tanggal<input type="date" name="day" required value="${hari()}" max="${hari()}"></label><div class="tiga">${SUB.map(s => `<label>${s}<input name="${s}" type="number" inputmode="numeric" min="0" max="${K.maks[s]}" required placeholder="0–${K.maks[s]}"></label>`).join('')}</div><button class="tombol">Simpan</button><button type="button" class="tombol garis" data-a="tutup">Batal</button></form>`);
const dlgProfil = () => tampil(`<div><h2>Profil dan grup</h2><form class="tumpuk" data-f="nama"><label>Nama panggilan<input name="nama" maxlength="24" required value="${h(nama(D.me.id))}"></label><button class="tombol dua">Simpan nama</button></form><div><h3>Anggota</h3><div class="bungkus" style="margin-top:8px">${urutPemain().map(p => `<span class="baris">${muka(p.id)}${h(p.nama)}</span>`).join('')}</div></div><button class="tombol garis" data-a="undang">${ik('bagi')}Bagikan link grup</button><p class="kecil redup">Pindah HP? Buka link grup di HP baru, lalu pilih namamu. ${D.antre.length ? `Ada ${D.antre.length} catatan yang belum terkirim.` : 'Semua catatan sudah tersimpan di server.'}</p><button class="tombol bahaya" data-a="ganti">Masuk sebagai orang lain</button><button class="tombol garis" data-a="tutup">Tutup</button></div>`);
let tundaToast; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('ada'); clearTimeout(tundaToast); tundaToast = setTimeout(() => el.classList.remove('ada'), 3600); }

/* ================= GAMBAR & NAVIGASI ================= */
const TAB = [['beranda', 'Beranda', 'rumah'], ['latihan', 'Latihan', 'pensil'], ['peta', 'Peta', 'peta'], ['bareng', 'Bareng', 'orang']];
let layarLama = '';
function gambar() {
  if (!D?.me) return; const [l, a, b] = (location.hash.slice(1) || 'beranda').split('/'), penuh = l === 'sesi' && S || l === 'ruang' && R.ruang && R.ruang.fase !== 'selesai' && R.ruang.ikut.includes(D.me.id);
  const isi = { beranda, latihan, peta, bareng, ruang, sesi, hasil: () => hasil(a, b), trik: () => trik(a), materi: () => materi(a, b) }[l] || beranda, tab = { hasil: 'latihan', trik: 'latihan', sesi: 'latihan', materi: 'peta', ruang: 'bareng' }[l] || l, r = R.ruang, undang = r && r.fase !== 'selesai' && !r.ikut.includes(D.me.id);
  const draf = $('[data-f=chat] input')?.value, fokus = document.activeElement?.closest?.('[data-f=chat]');
  document.body.className = penuh ? '' : 'ada-tab';
  app.innerHTML = isi() + (penuh ? '' : `<nav class="tab" aria-label="Menu utama">${TAB.map(([k, n, i]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${ik(i)}${n}${k === 'bareng' && undang ? '<span class="titik" role="img" aria-label="ada ajakan"></span>' : ''}</a>`).join('')}</nav>`);
  const inp = $('[data-f=chat] input'); if (inp && draf) inp.value = draf; if (inp && fokus) inp.focus(); const o = $('#obrolan'); if (o) o.scrollTop = o.scrollHeight;
  if (layarLama !== location.hash) { layarLama = location.hash; scrollTo(0, 0); $('h1[tabindex]')?.focus({ preventScroll: true }); }
}
// pembaruan dari jaringan tidak mengganggu saat sedang mengerjakan
const segarkan = () => { if (!D?.me || location.hash === '#sesi') return; gambar(); };
function buka(to, ganti) { if (location.hash === to) return gambar(); ganti ? location.replace(to) : location.hash = to; }
addEventListener('hashchange', () => { waktuPilih = null; saring = 'salah'; if (dlg.open) dlg.close(); if (location.hash === '#sesi' && !S && D?.me) return buka('#latihan', true); gambar(); });

const AKSI = {
  tutup: () => dlg.close(), profil: dlgProfil, to: dlgTO, drill: el => { el.disabled = true; mulaiDrill().finally(() => { el.disabled = false; }); },
  mini: () => mulaiSim('mini'), full: () => mulaiSim('full'), 'mini-ya': () => mulaiSim('mini', 1), 'full-ya': () => mulaiSim('full', 1),
  ulangan: () => { if (cekSesi()) mulai({ kind: 'ulangan', judul: 'Ulangan', q: I.jatuhTempo(punya()).slice(0, 20), langsung: true }); },
  materi: el => { if (cekSesi()) mulaiMateri(el.dataset.v); }, trik: el => { if (cekSesi()) mulaiTrik(el.dataset.v); },
  jawab: el => pilih(S.i, +el.dataset.o), ke: el => pindah(+el.dataset.v), lanjut: () => pindah(S.i + 1), ragu: () => { S.ragu[S.i] = !S.ragu[S.i]; simpanSesi(); gambar(); $('[data-a=ragu]')?.focus(); },
  nomor: () => tampil(`<div><div class="judul"><h2>Nomor soal</h2><button class="bulat" data-a="tutup" aria-label="Tutup">${ik('tutup')}</button></div>${nomorHTML()}<button class="tombol" data-a="akhiri">Selesai mengerjakan</button></div>`),
  akhiri: () => { const k = S.pick.filter(p => p < 0).length, r = S.ragu.filter(Boolean).length; tanya('Selesai mengerjakan?', `${k ? `<b>${k} soal belum dijawab.</b> ` : 'Semua soal sudah dijawab. '}${r ? `${r} soal masih ragu-ragu. ` : ''}Setelah selesai, jawaban tidak bisa diubah.`, 'akhiri-ya', 'Ya, selesai'); },
  'akhiri-ya': () => selesaikan(), 'akhiri-langsung': () => selesaikan(),
  keluar: () => { if (S.langsung) return S.secs.some((_, i) => S.pick[i] >= 0) ? tanya('Berhenti di sini?', 'Soal yang sudah dijawab tetap dicatat.', 'akhiri-ya', 'Berhenti dan lihat hasil') : (S = null, simpanSesi(), buka('#latihan', true)); tampil(`<div><h2>Keluar dari ${h(S.judul)}?</h2><p>Jawabanmu tersimpan, tetapi waktu tetap berjalan.</p><div class="tumpuk"><button class="tombol" data-a="tutup">Lanjut mengerjakan</button><button class="tombol garis" data-a="nanti">Keluar dulu</button><button class="tombol bahaya" data-a="buang">Batalkan tanpa dicatat</button></div></div>`); },
  nanti: () => { dlg.close(); buka('#beranda'); }, buang: () => { S = null; simpanSesi(); dlg.close(); buka('#latihan', true); },
  saring: el => { saring = el.dataset.v; gambar(); }, waktu: el => { waktuPilih = +el.dataset.v; gambar(); }, tren: el => { trenPilih = el.dataset.v; gambar(); },
  tag: el => { catat({ kind: 'tag', q: el.dataset.q, alasan: el.dataset.v }); el.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === el)); },
  'peta-pid': el => { petaPid = el.dataset.v; gambar(); }, 'peta-sub': el => { petaSub = el.dataset.v; gambar(); },
  'to-hapus': el => { const t = punya().find(e => e.id === el.dataset.v); hapusRef = t.id; tanya('Hapus nilai ini?', h(t.nama), 'to-hapus-ya', 'Hapus'); }, 'to-hapus-ya': () => { catat({ kind: 'del', ref: hapusRef }); dlg.close(); gambar(); },
  undang: async () => { const url = `${location.origin}/skd/?g=${G}`, text = 'Latihan SKD bareng yuk. Buka link ini dan isi nama panggilanmu:'; try { if (navigator.share) return await navigator.share({ text, url }); } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(url); toast('Link grup disalin'); } catch { tampil(`<div><h2>Link grup</h2><p style="overflow-wrap:anywhere">${h(url)}</p><button class="tombol" data-a="tutup">Tutup</button></div>`); } },
  ganti: () => { if (D.antre.length) return toast('Masih ada catatan yang belum terkirim. Sambungkan internet dulu.'); dlg.close(); const w = ws; ws = null; w?.close(); S = null; simpanSesi(); D = null; simpanLS('skd:g:' + G, null); history.replaceState(null, '', `/skd/?g=${G}`); masuk(); },
  'lanjut-sebagai': el => gabung(el.dataset.v), pilihan: el => { pilihan[el.dataset.k] = el.dataset.k === 'n' ? +el.dataset.v : el.dataset.v; gambar(); },
  'buka-ruang': () => { const p = pilihan, q = I.campuran(I.acak(Date.now()), p.topik, p.n, I.pakaiTerakhir(semua()), semua()); if (kirimWS({ t: 'mulai', mode: p.mode, q, detik: p.topik === 'TIU' ? 100 : 75, nama: { campur: 'Soal campur', lemah: 'Titik lemah', TWK: 'TWK', TIU: 'TIU', TKP: 'TKP' }[p.topik] })) { R.ruang = null; buka('#ruang'); } },
  'gabung-ruang': () => { if (kirimWS({ t: 'ikut', r: R.ruang.id })) buka('#ruang'); }, 'ruang-jawab': el => kirimWS({ t: 'jawab', r: R.ruang.id, i: R.ruang.i, p: +el.dataset.o }),
  'ruang-bukajawab': () => kirimWS({ t: 'buka', r: R.ruang.id, i: R.ruang.i }), 'ruang-lanjut': () => kirimWS({ t: 'lanjut', r: R.ruang.id, i: R.ruang.i }), 'ruang-akhiri': () => tanya('Akhiri permainan?', 'Permainan berhenti untuk semua orang. Soal yang sudah dijawab tetap dicatat.', 'ruang-akhiri-ya', 'Akhiri'), 'ruang-akhiri-ya': () => { dlg.close(); kirimWS({ t: 'akhiri', r: R.ruang.id }); }
};
let hapusRef;
function cekSesi() { if (!S) return true; toast(`Selesaikan ${S.judul} dulu`); buka('#sesi'); return false; }
function mulaiSim(k, ya) {
  if (!cekSesi()) return; if (!ya) return tanya(k === 'full' ? 'Mulai simulasi penuh?' : 'Mulai simulasi mini?', k === 'full' ? '110 soal dalam 100 menit. Waktu tetap berjalan walaupun halaman ditutup, jadi siapkan waktu yang cukup.' : `22 soal dalam ${K.mini.menit} menit. Jawaban dan pembahasan dibuka setelah selesai.`, k + '-ya', 'Mulai');
  dlg.close(); mulai({ kind: k, judul: k === 'full' ? 'Simulasi penuh' : 'Simulasi mini', q: I.simulasi(k, I.acak(Date.now()), I.pakaiTerakhir(punya())), menit: K[k].menit });
}
document.addEventListener('click', e => { if (e.target === dlg) return dlg.close(); const el = e.target.closest('[data-a]'); if (!el || el.disabled) return; const a = el.dataset.a; if (a) AKSI[a]?.(el); });
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-a]')) { e.preventDefault(); return AKSI[e.target.dataset.a](e.target); }
  if (location.hash !== '#sesi' || !S || dlg.open || e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input')) return; const k = HURUF.indexOf(e.key.toUpperCase());
  if (k >= 0 && e.key.length === 1) pilih(S.i, I.urutan(soal(S.q[S.i]), S.acuan)[k]); else if (e.key.toLowerCase() === 'r' && !S.langsung) AKSI.ragu(); else if (e.key === 'ArrowRight' && (!S.langsung || S.buka)) pindah(S.i + 1); else if (e.key === 'ArrowLeft' && !S.langsung) pindah(S.i - 1);
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f)), b = f.querySelector('button:not([type=button])');
  if (f.dataset.f === 'chat') { const isi = d.isi.trim(); if (isi && kirimWS({ t: 'chat', isi })) f.reset(); return; }
  if (f.dataset.f === 'masuk') { b.disabled = true; return gabung(d.nama.trim()); }
  if (f.dataset.f === 'nama') { try { const r = await api('gabung', { pid: D.me.id, nama: d.nama }); D.pemain = r.pemain; simpan(); dlg.close(); gambar(); toast('Nama disimpan'); } catch (x) { toast(pesanGalat(x)); } return; }
  if (f.dataset.f === 'to') { catat({ kind: 'to', nama: d.nama.trim(), day: d.day, TWK: +d.TWK, TIU: +d.TIU, TKP: +d.TKP }); dlg.close(); gambar(); toast('Nilai TO dicatat'); }
});
document.addEventListener('click', e => { const d = e.target.closest('#det-obrol > summary')?.parentElement; if (d) chatBuka = !d.open; });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { sinkron(); sambung(); segarkan(); } else if (S) simpanSesi(); });
addEventListener('online', () => { sinkron(); sambung(); });

/* ================= MULAI ================= */
if (!G) { const l = muatLS('skd:akhir', null); if (l && muatLS('skd:g:' + l, null)?.me) G = l; }
D = G ? muatLS('skd:g:' + G, null) : null;
D?.me ? siap() : masuk();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/skd/sw.js', { scope: '/skd/' }).catch(() => { });
