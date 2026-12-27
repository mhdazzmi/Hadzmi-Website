# Nexa · iOS 26 Light

Asisten pribadi (Planner: Mind Dump, To-Do, Bookmarks, Countdown, Focus & Sleep, Wallet · Media: Music & Galeri · Kerja · Settings) dengan desain ala iOS 26, login PIN, notifikasi push, dan **ekspor PDF**.

> Struktur data di Firebase (`hadzmi_assistant_data`) dan key `localStorage` **sama persis** dengan versi lama, jadi data yang sudah ada langsung terbaca. Tidak perlu migrasi.

## Struktur folder

```
public/                 ← isi website yang di-deploy
  index.html            ← FILE FINAL (hasil build; juga bisa ditempel ke Blogspot)
  sw.js                 ← service worker (Web Push + klik notifikasi)
  manifest.webmanifest, icons/  ← PWA (bisa "Tambah ke Layar Utama")
public/games/           ← Nexo Games (game properti + chat bareng teman)
public/thaitea/         ← Kasir Thai Tea (web terpisah, Firebase project sendiri: kasir-thai-tea). Buka di /thaitea/. Notifikasi lewat worker/thaitea.js (/api/thaitea/*, KV tt_subs & tt_outbox)
public/pesan/           ← Pesan Online Thai Tea untuk CUSTOMER (link /pesan/). Bayar QRIS, tinggal jemput. Tidak memakai Firebase langsung, semua lewat worker/pesan.js (/api/pesan/*). Pesanan muncul di kasir menu "Online"
public/social/          ← Nexa Social: workspace social media manager (link /social/). Tanpa login, teks di Firebase (`hadzmi_social_data`), media di R2 lewat worker/social.js (/api/social/*). Tanpa build. Pratinjau data contoh: /social/?demo=1
public/webisodes/      ← Webisodes Tracker (link /webisodes/): jadwal posting klien dari Excel (sheet Webisodes) + status progress. Juga Intro Calls (status Intro Carousel, tanpa deadline). Jam EST → WIB. Data di Firebase hadzmi_social_data/settings/webisodes (sched = jadwal, prog = progress; import Excel hanya mengganti sched).
public/lekat/           ← Lekat: flashcard SRS ala Anki untuk belajar bahasa Inggris (link /lekat/). Offline-first, teks di Firebase (`hadzmi_lekat_data`), media di R2. Tanpa build.
public/skd/             ← Arsir: latihan SKD CPNS bareng teman (link /skd/). Tanpa akun, tanpa build. SEMUA soal & pengaturan ada di `soal.js`; soal hitungan/gambar dibuat `gen.js`; soal TO asli TIDAK di repo, ditambahkan anggota lewat web (dibaca `impor.js`, disimpan di grup); progres pengerjaan disamakan antarperangkat lewat `sesi.js`; cek dengan `node scripts/skd/cek.mjs`. Data disimpan di Durable Object per grup lewat worker/skd.js (/api/skd/*)
worker/index.js         ← Cloudflare Worker: API /api/*, verifikasi login Firebase, cron kirim push
worker/nexo.js          ← server realtime Nexo Games (Durable Object)
wrangler.jsonc          ← konfigurasi Cloudflare
src/                    ← kode sumber UI (styles.css, index.html, js/01..11)
build.mjs               ← gabungkan src/ → public/index.html   (npm run build)
database.rules.json     ← aturan keamanan Firebase (WAJIB)
```

Setelah mengedit file di `src/`, jalankan `npm run build` (atau `node build.mjs`) lalu commit `public/index.html`.

---

## ⚠️ Setup WAJIB sebelum dipakai (login Firebase)

Sistem login sekarang memakai **Firebase Authentication**, jadi kuncinya benar-benar aman, bukan cuma layar penutup. Tanpa langkah ini website akan tetap terkunci.

1. **Aktifkan Email/Password**
   Firebase Console → project `web-hadzmi-new` → **Authentication** → *Sign-in method* → **Email/Password** → Enable.
2. **Buat akun khusus login PIN**
   Authentication → *Users* → **Add user**:
   - Email: `hadzmi-hub@example.com` (akun khusus, bukan email pribadi; sudah tertanam di `APP_AUTH.ownerEmail`)
   - Password: **PIN 8 angka**-mu (panjang PIN diatur di `APP_AUTH.pinLength`)
   Salin **User UID**-nya.
3. **Matikan pendaftaran orang lain**
   Authentication → *Settings* → *User actions* → hilangkan centang **Enable create (sign-up)**.
4. **Kunci database** (paling penting!)
   Realtime Database → *Rules* → tempel isi `database.rules.json`, ganti `GANTI_DENGAN_UID_KAMU` dengan UID dari langkah 2 → **Publish**.
   Setelah ini hanya akunmu yang bisa membaca/menulis data. Orang lain yang tahu `apiKey` akan ditolak.
5. Layar kunci memakai **keypad PIN 8 angka** (langsung terbuka di angka ke-6). PIN bisa diganti dari aplikasi: **Settings → Keamanan → Ganti PIN**, dan berlaku di semua perangkat. Kalau mau kembali ke email + sandi: `APP_AUTH.loginMode = 'password'`.
   Keamanan: Firebase otomatis memblokir sementara jika PIN salah berkali-kali (*too many requests*).

Darurat: `APP_AUTH.enabled = false` untuk mematikan kunci sementara (tidak disarankan).

### Cara kerja sesi
- Setiap perangkat/browser wajib memasukkan PIN saat pertama kali dibuka.
- Setelah login, sesi berlaku **sampai pukul 00:00 WIB**. Dibuka lagi sore/malam di hari yang sama tidak diminta sandi.
- Lewat tengah malam, aplikasi terkunci sendiri (walaupun sedang terbuka) dan minta sandi sekali lagi.
- Kalau mau 24 jam bergulir sejak login: `APP_AUTH.sessionMode = 'rolling24h'`.
- Tombol **Kunci Sekarang** ada di Settings → Keamanan.

---

## 🎲 Nexo Games: halaman baru `/games/` (main & chat bareng teman)

Web terpisah untuk kamu dan teman-teman (tidak memakai PIN pemilik Nexa). Buka `https://<domainmu>/games/`, lalu bagikan link-nya ke teman. Bisa dipasang ke Layar Utama sebagai app sendiri.

| Fitur | Isi |
|---|---|
| **Akun teman** | Ketik nama. Kalau sudah ada, masuk dengan **PIN 4 angka**. Kalau belum, buat akun: pilih avatar (foto atau emoji + warna) lalu buat PIN. Akun pertama otomatis jadi **Admin**. Salah PIN 5x → dikunci 5 menit. |
| **Nexo Kota Dunia** | Game properti 2–10 pemain: 22 kota dunia dengan ilustrasi landmark (Eiffel, Monas, Big Ben, Burj Khalifa, …), 4 bandara, 2 perusahaan, kartu Kesempatan & Dana Umum, penjara, rumah/hotel, gadai, **lelang**, **tukar-menukar** properti/uang/kartu, utang & bangkrut. Uang dalam **Rp** (mulai Rp 15 jt, lewat START +Rp 2 jt). |
| **Mode Live / Santai** | **Live**: timer per giliran (30 dtk–2 mnt); kalau habis, giliran jalan otomatis. **Santai**: tanpa timer, cocok beda zona waktu. Pemain dapat notifikasi saat gilirannya. Tombol **👋 Colek** untuk mengingatkan teman. Opsi batas waktu game (yang terkaya menang), jackpot Parkir Bebas, lelang on/off. |
| **Seru-seruan** | Lempar emoji di atas papan, papan juara (menang/main), riwayat game, "Main lagi" dengan pemain yang sama, confetti untuk pemenang. |
| **Chat** | Gaya iMessage: **Grup Nexo** (semua teman) + **pesan pribadi** 1 lawan 1 (bisa dibuka dari dalam game). Kirim **foto** (otomatis dikompres), balas pesan, reaksi ❤️👍😂 (tekan lama / klik kanan), hapus pesan, "Dibaca"/"Terkirim", indikator sedang mengetik, status online. |
| **Notifikasi** | Push saat ada chat, giliran main, ajakan main, tawaran, colekan, dan game selesai, walau web ditutup. Kalau web sedang dibuka, muncul banner ala iOS. |
| **Tema** | Terang (default), Gelap, atau Otomatis ikut sistem (Saya → Tampilan). |
| **Beranda (sosial)** | Feed postingan (teks + foto, suka dengan double-tap, komentar), Story 24 jam (foto/teks berwarna, daftar yang melihat, balas story ke chat), profil teman (bio, statistik, postingan). |
| **Telepon** | Panggilan suara & video 1 lawan 1 di browser (WebRTC). Tombol 📞/📹 di chat pribadi dan profil teman; notifikasi push untuk panggilan masuk. Catatan: tanpa server TURN, sebagian jaringan seluler/kantor yang ketat bisa gagal tersambung. |
| **Game v2** | Papan 3D isometrik di meja kayu, foto asli kota (Wikipedia, bisa diganti admin), rumah → landmark 3D sesuai warna pemain, kartu 3D, suara tiap kota, giliran otomatis, bot komputer. |
| **Emoji iOS** | Di iPhone/Mac memakai emoji Apple bawaan. Di Windows & Android, emoji otomatis diganti gambar emoji Apple (paket `emoji-datasource-apple` dari jsDelivr), termasuk bendera 🇮🇩. |
| **Link preview** | Link yang dikirim di chat otomatis jadi kartu (gambar + judul + situs) seperti iMessage; server membaca tag Open Graph dan menyimpan hasilnya 7 hari. Link `/games/` yang dibagikan ke WhatsApp/Telegram/iMessage juga tampil sebagai kartu bergambar (`public/games/og.jpg`). |

### Setup (sekali saja)
1. **Deploy seperti biasa** (`git push` → Cloudflare). `wrangler.jsonc` sudah berisi Durable Object `NEXO` (class `NexoHub`, SQLite) dan migrasi `nexo-v1`. Keduanya dibuat otomatis saat deploy. Durable Object SQLite termasuk **paket gratis** Workers.
2. **R2 (`FILES`) & KV (`HUB_KV`)** sudah ada, dan dipakai juga untuk foto chat/avatar (prefix `nexo/`) serta kunci push (kunci VAPID yang sama dengan Nexa). Tidak perlu variabel baru.
3. Buka `/games/` lalu buat akun pertamamu (otomatis jadi Admin). Opsional: **Saya → Admin → Kode undangan**, supaya hanya teman yang tahu kodenya yang bisa daftar.
4. Bagikan link `https://<domainmu>/games/` ke teman (Saya → Bagikan link).
   - **iPhone**: buka di Safari → Bagikan → **Tambah ke Layar Utama** → buka dari ikon → Saya → Notifikasi push → nyalakan (wajib untuk notifikasi iOS 16.4+).
   - **Laptop Windows**: buka di Chrome/Edge → izinkan notifikasi (bisa juga "Install app" dari menu browser).

### Cara kerja & penyimpanan
| Data | Tempat |
|---|---|
| Akun, sesi login, chat, status game, langganan push | **Durable Object `NexoHub`** (satu instance, SQLite). Realtime lewat WebSocket (hibernation, hemat kuota). |
| Foto chat & avatar | **Cloudflare R2** `nexo/<id>` (link acak yang tidak bisa ditebak) |
| Tema, akun terakhir di perangkat | localStorage |

- Semua aturan game dijalankan di server (`public/games/engine.js` dipakai bersama oleh server & browser), jadi dadu tidak bisa dicurangi dari HP.
- Timer mode Live memakai **alarm** Durable Object. Push memakai Web Push VAPID tanpa payload, seperti Nexa.
- Kode: `public/games/` (index.html, app.css, core.js, app.js, chat.js, game.js, engine.js, landmarks.js, sw.js) dan `worker/nexo.js`. Tidak perlu build.

---

## 🥗 Nexa Health — halaman baru `/healthcare/` (kontrol makan)

Web terpisah (tidak mengubah tampilan Assistant), dibuka dari ikon **Nexa Health** di Menu Cepat atau langsung `https://<domainmu>/healthcare/`. Bisa ditambahkan ke Layar Utama sebagai app sendiri. Login **memakai PIN & sesi yang sama** dengan Assistant (cukup login sekali).

| Menu | Isi |
|---|---|
| **Hari Ini** | Ring sisa kalori, panel **Asam Urat & Lemak** (purin, lemak jenuh, gula, lemak total) + protein, serat, karbo, natrium dengan label **Aman / Hampir batas / Berlebih (merah) / Kurang / Cukup**, air putih, makanan per **Sarapan / Makan Siang / Makan Malam / Camilan**, ringkasan AI harian. Otomatis ganti hari jam 00:00 WIB; panah ‹ › / kalender untuk lihat hari sebelumnya. |
| **+ Catat** | **Kamera** langsung di app (foto hanya di memori, tidak masuk galeri), **Galeri**, atau **ketik** (pisahkan koma). Analisis AI instan per item: porsi, gram, kcal, protein, karbo, lemak, lemak jenuh, gula, serat, natrium, **purin**; nilai 1–10, Baik/Batasi/Hindari, catatan asam urat & lemak visceral, saran & alternatif. Porsi bisa diubah ×½–×2. **Auto-suggest** dari riwayat; makanan yang pernah dicatat dihitung instan tanpa AI. |
| **Progres** | 7/30/90 hari: rata-rata kalori/purin/protein, hari sesuai target, streak, perubahan berat, grafik kalori/purin/protein/berat, analisis AI periode, riwayat harian. |
| **Tubuh** | Catat timbangan (tanggal & jam otomatis hari ini; opsional % lemak, lemak visceral, otot, pinggang) → riwayat + grafik + **catatan analisis AI**. Tab **Asam Urat** (mg/dL, target < 6). |
| **Panduan** | **Cek Makanan** (tanya AI boleh/tidak), daftar Aman/Batasi/Hindari untuk gout + lemak visceral. |
| **Pengaturan ⚙️** | Target kalori (bisa dihitung otomatis), protein, purin, gula, natrium, serat, % lemak; profil; peringatan berlebih & pengingat jam makan; AI; ekspor JSON. |

### Penyimpanan
| Data | Tempat | Catatan |
|---|---|---|
| Teks (makanan, gizi, timbangan, asam urat, pengaturan, kamus) | **Firebase RTDB**, node `hadzmi_healthcare_data` | ±1 KB per makanan → 1 GB cukup untuk ratusan ribu catatan. Terpisah dari `hadzmi_assistant_data` supaya tidak saling menimpa. |
| Thumbnail 120 px | Firebase (±3 KB) | Agar daftar tampil cepat di semua perangkat |
| Foto makanan (900 px) | **Cloudflare R2** (10 GB gratis) | Sama dengan Galeri; bisa dimatikan di Pengaturan |
| Cache offline | localStorage perangkat | Otomatis dikirim saat online |

### ⚠️ Setup wajib (2 langkah)
1. **Firebase Rules**: tempel ulang `database.rules.json` (sekarang ada blok `hadzmi_healthcare_data`), ganti `GANTI_DENGAN_UID_KAMU` (2 blok) → **Publish**. Tanpa ini status menjadi "Ditolak" dan data hanya tersimpan di perangkat.
2. **Kunci Gemini** (gratis): buat di **aistudio.google.com/apikey** → Cloudflare Worker → Settings → Variables and Secrets → tambah **Secret** `GEMINI_API_KEY` → deploy ulang. Opsional: variabel `GEMINI_MODEL` (default `gemini-flash-latest`, otomatis turun ke `gemini-2.5-flash`).
   Cadangan: kunci bisa diisi di Pengaturan → AI (tersimpan hanya di perangkat itu, dipakai jika server belum aktif).

Kode: `public/healthcare/` (index.html, healthcare.css, app.js, ai-core.js) dan `worker/healthcare.js` (endpoint `POST /api/healthcare/ai`). Tidak perlu build untuk halaman ini.

---

## Fitur yang ditambahkan

### 🏦 Menu Kerja (Work Space)
| Sub-menu | Isi |
|---|---|
| **Plus Minus** | Catat kurang/lebih, nominal (otomatis berformat Rp), tanggal, **jam opsional**, keterangan; filter periode & laporan **PDF**. Data lama Cash Ledger tetap ada. |
| **Foto Bukti** (foto) | Foto KTP / buku tabungan / bukti kas langsung dari kamera atau galeri → dikompres → disimpan privat di Cloudflare. Tampilan galeri (grid), filter jenis, cari nama nasabah, pilih banyak → **Bagikan** (menu Bagikan iOS) / **Unduh** / Hapus. Opsi hapus otomatis 7–90 hari (Settings). |
| **Catatan** | Catatan khusus pekerjaan (terpisah dari Mind Dump). |
| **Gudang File** | Upload banyak file sekaligus (PDF, gambar, dokumen, teks; maks 25 MB/file) ke folder (mis. "Materi BRI"); pratinjau PDF/gambar/teks, buka, unduh, kirim, ganti nama, pindah folder. |
| **Upload Drive** | Uploader Google Drive dengan logika yang sama seperti uploader lama (Apps Script, multi-file, nama kustom `nama-1.ext`). |
| **Kontak** | Direktori WhatsApp. |

Semua file Kerja hanya bisa diakses setelah login PIN (server memeriksa token Firebase + `OWNER_UID`). Foto dimuat hanya di memori dan hilang dari perangkat saat aplikasi dikunci.

### 💾 Penyimpanan (Settings → Penyimpanan)
Menampilkan pemakaian Firebase (data aplikasi, per kategori) dan Cloudflare (foto & file), masing-masing dari kuota gratis 1 GB, plus cache perangkat.

### 🗄️ Penyimpanan File (Settings → Penyimpanan File)
| Penyimpanan | Kapasitas gratis | Dipakai untuk | Cara aktifkan |
|---|---|---|---|
| **Cloudflare R2** (utama) | 10 GB | Lagu, cover, Galeri, Foto Bukti, Gudang File | Aktifkan R2 (tambah metode pembayaran, paket Free) → hapus `//` di blok `r2_buckets` pada `wrangler.jsonc`. Peringatan push otomatis di **7 GB (70%)** dan **8,5 GB (85%)**; upload otomatis berhenti di **9 GB** agar tidak kena tagihan. |
| **Google Drive** | 15 GB (akun Google) | Sama, pilih "Google Drive" saat upload | Pasang `apps-script/Code.gs` di script.google.com (Script Property `SECRET`) → deploy Web App → isi `DRIVE_SCRIPT_URL` (Text) & `DRIVE_SECRET` (Secret) di Cloudflare. |
| Cloudflare KV (lama) | 1 GB | Cadangan otomatis bila R2 belum aktif | Sudah aktif |
| Direct link | — | Lagu (.mp3/.m4a). Link YouTube tidak didukung | — |

Firebase Realtime Database **hanya menyimpan teks** (judul, catatan, keterangan, lokasi, daftar file). Langkah lengkap juga ada di dalam aplikasi (tap baris R2 / Google Drive).

### 🎵 Music: upload & offline
- **+ Lagu → Upload File**: pilih MP3/M4A + cover dari perangkat, simpan ke R2/Drive. Diputar lewat link privat bertanda tangan (streaming + seek), cover di-cache.
- **Direct Link** tetap tersedia (tidak memakai kuota).
- **Lirik mengikuti nyanyian** (Lirik → Edit/Perbesar): **Cari Otomatis** mengambil lirik tersinkron dari LRCLIB (gratis), atau **Sinkron Tap** — putar lagu dan tap saat tiap baris mulai dinyanyikan; hasilnya format LRC.
- **Simpan Offline** (menu ⋯ lagu) → lagu tersimpan di perangkat; filter "Offline"; hapus per lagu atau semua di Settings → Pemakaian.

### 🖼️ Galeri (tab Media → Galeri)
Pustaka per bulan, **Album** (cover bisa diganti), **Tempat** (tag lokasi: otomatis dari GPS foto, lokasi saat ini, atau ketik manual; buka di Peta), **Favorit**, pencarian, pilih banyak (album/favorit/bagikan/hapus), viewer layar penuh (geser kiri/kanan, info, edit keterangan & lokasi). Kualitas Hemat/Asli, simpan ke R2 atau Google Drive.

### 🔔 Notifikasi
Pusat notifikasi in-app (ikon lonceng) + banner gaya iOS + notifikasi sistem (setelah diizinkan):
| Pemicu | Kapan |
|---|---|
| To-Do dengan jam | X menit sebelum (10/30/60/120, bisa diatur) & tepat jam deadline |
| To-Do tanpa jam | Pagi hari deadline (≥07:00) & H-1 (≥19:00) |
| Tugas terlambat | 1 ringkasan per hari |
| Countdown | H-3, H-1, hari H, dan X menit sebelum jam event |
| Focus timer selesai | Langsung, dengan bunyi chime |
| Sleep timer musik | Saat musik dihentikan |
| Pengingat Cash Ledger | 20:00 jika hari ini belum ada entri (default mati) |
| Ringkasan pagi | 07:00–12:00, jumlah agenda hari ini |
| Sesi hampir habis | < 10 menit sebelum 00:00 |

Semua bisa dinyalakan/dimatikan di **Settings → Notifikasi**. Dengan hosting Cloudflare + **Push** aktif, notifikasi tetap masuk walau website ditutup (lihat bagian Deploy ke Cloudflare). Di Blogspot, notifikasi hanya berjalan selama website terbuka.

### 📄 Ekspor PDF (pengganti Gmail)
Mind Dump, Catatan Kerja, Countdown, daftar To-Do, laporan Focus/Sleep, dan laporan Plus Minus bisa dijadikan **PDF** (header navy, tabel rapi). PDF langsung tampil sebagai preview → **WhatsApp** / **Bagikan** / **Unduh**.

### 🎵 Music (dikembangkan)
- **Now Playing** layar penuh (latar blur dari cover, swipe ke bawah untuk menutup)
- **Lirik tersinkron (LRC)**: tulis `[00:12.50] baris lirik`, maka lirik otomatis menyala & menggulir; tap baris untuk lompat ke bagian itu
- **Favorit ♥**, **Terakhir Diputar**, urutkan (terbaru / A–Z / artis)
- **Putar / Acak** semua lagu di tampilan sekarang (kategori/pencarian)
- Antrean: *Putar Berikutnya*, atur urutan ↑↓, hapus
- Sleep timer + **"Akhir lagu"**, tampilan sisa waktu
- Kecepatan putar 0.75×–1.5×
- Lanjutkan lagu terakhir dari posisi terakhir; volume diingat
- Kontrol di lock screen (Media Session): seek, maju/mundur 10 detik
- Spasi = play/pause

### ✅ To-Do (desain ulang, gaya iOS Reminders)
Smart list (To Do, Hari Ini, In Progress, Terlambat, Selesai, Semua), pengelompokan otomatis (Terlambat/Hari Ini/Besok/Mendatang/Tanpa Tanggal), lingkaran centang dengan animasi, geser baris ke kiri (Proses/Hapus), editor di *bottom sheet*, field **Prioritas** (field lama dari Quick Add, sekarang bisa diedit juga).

### Perbaikan lain
- Semua `confirm()` diganti alert iOS; penghapusan sekarang selalu minta konfirmasi (bookmark, kas, catatan, dll.)
- Edit Mind Dump sekarang **di tempat** (dulu catatan dihapus dulu lalu disimpan ulang, jadi bisa hilang)
- Focus timer berbasis timestamp, tetap akurat walau tab di background
- Status sinkron realtime (Sync / Offline / Ditolak) di pojok kiri atas
- Input pengguna di-escape (aman dari HTML rusak/XSS saat mengetik `<`, `"`, dll.)

---

### 🆕 Update terbaru
| Fitur | Keterangan |
|---|---|
| **Wallet** (Planner → Wallet) | Kartu member/anggota/voucher tampil seperti kartu asli (foto depan/belakang atau warna). QR / CODE128 / EAN-13 dibuat ulang tajam di layar → **Mode Scan** layar putih penuh + layar tidak mati (Wake Lock). QR bisa dibaca otomatis dari foto kartu. |
| **Galeri Tersembunyi** | Tab Galeri → *Tersembunyi*. Sandi khusus dibuat saat pertama kali dibuka (tidak tersimpan di kode/server). Foto dienkripsi AES-256-GCM di perangkat sebelum upload; terkunci otomatis 5 menit / saat pindah menu. Sandi **tidak bisa dipulihkan**. |
| **Edit Foto** | Putar 90°, potong (bebas / 1:1 / 4:3 / 3:4 / 16:9 / 9:16). Pilih banyak → Sembunyikan / Hapus. |
| **Gudang File** | Pilih penyimpanan saat upload, kategori otomatis (nama mirip → grup sama), klik file = preview (PDF/gambar/audio/video/teks), tombol WhatsApp. |
| **Lirik karaoke** | Lirik kecil di Now Playing ikut timing tap-sync, baris aktif di tengah; mini player menampilkan baris yang sedang dinyanyikan. |
| **Streak** | Ikon 🔥 di samping notifikasi = berapa hari berturut-turut web dibuka. |
| Lainnya | Link di catatan otomatis biru & bisa diklik · Event Terdekat pindah ke bawah Menu Cepat bila ada · hapus riwayat focus/sleep per item · logo navy baru · tombol kecepatan & ubah nama menu dihapus. |

## 💡 Rekomendasi platform (gratis, jangka panjang, siap API)

**Ringkasnya: tetap pakai Firebase untuk data, pindahkan hosting dari Blogspot.**

| Kebutuhan | Rekomendasi | Alasan |
|---|---|---|
| Database realtime + sinkron semua device | **Firebase Realtime DB (Spark, gratis)** ✅ tetap | Sudah dipakai, benar-benar realtime, bisa offline, gratis tanpa batas waktu (1 GB simpanan, 10 GB/bulan unduhan) |
| Login | **Firebase Auth** ✅ (sudah ditambahkan) | Gratis, langsung terhubung dengan rules database |
| Hosting website | **Cloudflare Workers + Static Assets** ✅ (sudah disiapkan) | Gratis, HTTPS, custom domain, auto-deploy dari GitHub, mendukung *service worker* → PWA + push sungguhan. Blogspot tidak bisa. |
| API sendiri (proxy, kunci disembunyikan dari browser, cron) | **Cloudflare Workers** | Gratis 100rb request/hari, ada *cron trigger* (mis. email ringkasan jam 07:00 walau website tertutup), penyimpanan D1 (SQLite) & KV |
| Email otomatis (tanpa tap tombol) | **Google Apps Script** (gratis, kirim dari Gmail-mu) atau **Resend** | Bisa dipanggil dari Worker atau terjadwal |
| Push notification saat app tertutup | **Web Push (VAPID) + cron Cloudflare Worker** ✅ (sudah dibuat) | Gratis, standar web, tanpa FCM |
| Upload file sungguhan (bukan cuma log) | **Cloudflare R2** (10 GB gratis) atau Cloudinary | Firebase Storage baru sekarang butuh paket Blaze (bayar sesuai pemakaian) |

Catatan:
- **Supabase** juga bagus (Postgres + realtime + auth), tapi project gratis akan *di-pause* jika tidak aktif 1 minggu, jadi kurang cocok untuk "pasang lalu lupa".
- Cloud Functions Firebase butuh paket Blaze. Karena itu Cloudflare Workers lebih cocok untuk lapisan API-mu.

---

## ☁️ Deploy ke Cloudflare (website + push server, gratis)

Website, API, dan cron push berjalan dalam **satu project Cloudflare Workers** (Workers + Static Assets). Cloudflare Pages tidak mendukung cron, padahal cron dibutuhkan untuk push saat website tertutup. Paket gratisnya sama.

### Sekali setup (±10 menit)
1. Selesaikan dulu **Setup WAJIB Firebase** di atas (catat **UID**-mu).
2. Daftar/login di **dash.cloudflare.com** (gratis).
3. **Workers & Pages → Create → Import a repository** → hubungkan GitHub → pilih repo `Hadzmi-Website`.
   - Production branch: `main` (setelah Pull Request di-merge)
   - Build command: `npm run build` · Deploy command: `npx wrangler deploy` (default)
   - Klik **Deploy**. KV namespace dibuat otomatis.
4. Buka Worker **hadzmi-website-utama** → **Settings → Variables and Secrets** → tambah 2 variabel (tipe *Text*):
   - `OWNER_UID` = UID Firebase-mu
   - `VAPID_SUBJECT` = `mailto:emailkamu@gmail.com`
   Lalu **Deploy** ulang (atau push commit apa saja).
5. Firebase Console → Authentication → Settings → **Authorized domains** → tambahkan `hadzmi-website-utama.<akunmu>.workers.dev` (atau custom domain-mu).
6. Buka website di domain baru → login → **Settings → Notifikasi → Push saat website tertutup → Aktifkan**. Lakukan di **setiap perangkat**.
   - **iPhone/iPad** (iOS 16.4+): buka di Safari → Share → **Tambah ke Layar Utama** → buka dari ikon → baru aktifkan Push.
   - Tekan **Tes Push dari Server**, lalu tutup website. Notifikasi harus tetap masuk.

Setelah itu setiap `git push` ke `main` otomatis ter-deploy.

### Cara kerja push
1. Saat website terbuka, daftar pengingat 35 hari ke depan dikirim ke server. Pengirimannya hanya terjadi jika ada perubahan (aman untuk kuota KV gratis).
2. **Cron tiap menit** di Cloudflare mengecek pengingat yang jatuh tempo, lalu mengirim **Web Push** (standar VAPID, tanpa Firebase Cloud Messaging) ke semua perangkat yang aktif.
3. Service worker mengambil isi notifikasi dari server lalu menampilkannya. Klik notifikasi akan membuka menu yang tepat.
4. Semua API diamankan dengan token login Firebase, dan hanya `OWNER_UID` yang diterima.

Batasan: pengingat yang dibuat/diubah baru masuk ke server setelah website dibuka minimal sekali sesudah perubahan itu (otomatis di perangkat mana pun). Ringkasan "tugas terlambat" dan "sesi hampir habis" hanya muncul in-app.

### Biaya
Paket gratis: 100.000 request/hari, cron, KV 1.000 tulis & 100.000 baca/hari. Pemakaian Nexa hanya sekitar 1.500 baca dan puluhan tulis per hari, jadi tetap **Rp 0**.

### Tetap di Blogspot (tanpa push)
Tempel **seluruh** isi `public/index.html` ke postingan (mode HTML), sama seperti sebelumnya. Semua fitur jalan kecuali Push saat website tertutup.


## Pesan Online Thai Tea (customer)

- **Link customer:** `https://<domain>/pesan/` (berbeda dari web kasir `/thaitea/`).
- **Alur:** kenalan (nama panggilan + jenis kelamin) → pilih menu & topping → isi *atas nama* + *jam jemput* (Sekarang / pilih jam, 12.00–23.40) → QRIS dengan nominal terisi otomatis → customer tekan **Saya Sudah Bayar** → kasir mencocokkan di ShopeePay Partner → **Pembayaran Diterima** → **Siap Dijemput** → **Selesai**.
- **Kasir:** Lainnya → **Pesanan Online**: pilihan **Auto** (buka sendiri 11.30 AM – 11.45 PM WIB) / **Tutup** (tertutup terus sampai dipindah ke Auto), alarm keras berulang sampai disentuh, riwayat, topping habis, dan ganti foto menu. Pesanan yang dibayar otomatis masuk Laporan/Riwayat (metode QRIS) dan memotong stok.
- **Chat Resto:** customer bisa kirim foto & hapus pesannya sendiri (tekan lama); nama HP kasir tidak ditampilkan ke customer. Di kasir semua balasan kedai tampil di kanan di setiap HP, dan bubble mana pun bisa dihapus dengan tekan lama.
- **Ulasan:** setelah pesanan diambil customer bisa memberi 1–5 bintang + komentar (`thaitea/reviews/<orderId>`). Rata-rata bintang tampil di halaman customer; kasir: Lainnya → **Ulasan** (balas / hapus), notifikasi saat ada ulasan baru.
- **QRIS:** QRIS statis ShopeePay Partner diubah jadi QRIS bernominal oleh `worker/pesan.js` (`qrisWithAmount`). Pembayaran **dicek manual** oleh kasir (ShopeePay Partner tidak mengirim konfirmasi otomatis).
- **Data Firebase kasir:** `thaitea/online_settings`, `thaitea/online_orders`, `thaitea/online_customers`.
- **Variabel opsional Worker:** `TT_FIREBASE_URL`, `TT_FIREBASE_SECRET` (wajib kalau rules Firebase kasir dikunci), `TT_QRIS`.
- **Foto menu sementara** ada di `public/pesan/img/` (dipotong dari gambar daftar menu). Foto asli diunggah lewat kasir → Online → Foto menu.

---

## 📱 Nexa Social: workspace Social Media Manager (`/social/`)

Web terpisah untuk mengelola akun Instagram klien (desain iOS mode terang). Buka `https://<domainmu>/social/`, bisa dipasang ke Layar Utama. **Tanpa login** (seperti Lekat): data otomatis tersinkron ke semua perangkat yang membuka `/social/`. Klien juga tidak perlu login: pratinjau konten dan laporan dikirim lewat WhatsApp (teks + link media).

> ⚠️ Siapa pun yang tahu alamat `/social/` bisa melihat, mengubah, atau menghapus data Nexa Social. Jangan bagikan link-nya. Data Nexa, Nexa Health, dan file pribadi Nexa (`f/`) tetap terkunci.

Coba dulu dengan data contoh: `https://<domainmu>/social/?demo=1` (tidak menyentuh Firebase/R2, perubahan hanya di browser itu).

| Menu | Isi |
|---|---|
| **Beranda** | Jadwal hari ini, menunggu klien, perlu revisi, terlambat; daftar *Perlu tindakan* (revisi, lewat jadwal, klien belum membalas > 2 hari); 7 hari ke depan; Tugas; target paket bulan ini per klien; tagihan belum lunas. |
| **Kalender** | Tampilan bulan (warna per klien), filter klien, daftar konten di tanggal terpilih, tambah konten langsung di tanggal itu. |
| **Konten** | Papan alur status **Ide → Draft → Review → Menunggu Klien → Revisi → Disetujui → Terjadwal → Terposting**, atau Daftar dengan pencarian & filter. Editor: klien, jenis (Feed/Carousel/Reels/Story), jadwal, pilar, **link desain** (Canva/Drive/CapCut) + **gambar penanda** (tempel screenshot / Ctrl+V / pilih foto, dikecilkan ±30 KB), media R2 opsional, caption + penghitung 2.200 karakter & 30 hashtag, sisip template/hashtag, catatan internal, link post, riwayat revisi & komentar klien. **Pratinjau tampilan Instagram**, **Kirim ke klien** (salin / buka WhatsApp, status otomatis jadi Menunggu Klien), duplikat. |
| **Klien** | Profil, paket bulanan (Feed/Reels/Story + harga) dengan progres, **Brand kit** (palet warna, font, tone, pilar, hashtag, do & don't), kontak WhatsApp, folder aset, **pratinjau Grid IG** (urutan feed termasuk yang belum tayang), laporan & tagihan terakhir. |
| **Media Library** (opsional) | Untuk file yang tidak ada di Canva/Drive, misalnya foto mentah dari klien. Foto dikompres otomatis ke 1080 px, media dihapus otomatis 30 hari setelah kontennya Terposting (bisa dimatikan di Pengaturan). Semua foto/video di R2 per klien, filter foto/video, label "Baru" untuk yang belum dipakai, info ukuran/durasi, salin link, buat konten dari media, hapus dari R2. |
| **Bank Ide** | Ide cepat (Enter), label, link referensi, "Jadikan konten". |
| **Template** | Template caption & grup hashtag, variabel `{nama}`, `{handle}`, `{tanggal}`. |
| **Laporan** | Input bulanan dari Instagram Insights (followers, reach, impressions, interaksi, kunjungan profil), ER otomatis, grafik followers 6 bulan, perbandingan bulan lalu, kirim ringkasan ke klien. |
| **Keuangan** | Nilai kontrak per bulan, diterima bulan ini, belum lunas, lewat tempo; buat tagihan bulan ini untuk semua klien sekaligus; tandai lunas; kirim pengingat pembayaran. |
| **Pengaturan** | Nama, status sinkron, jumlah media, ekspor/pulihkan JSON. |

### Disesuaikan dengan jobdesk podcast sustainability
- **Kategori konten** (sesuai jobdesk, dengan target per minggu yang bisa diubah di data klien): Guest Intro Carousel (maks 7), Guest Announcement (1–2), Episode Is Live post/story (1–2), Episode Summary Carousel (1–2), Guest Quote Graphic (1–2), Sustainability News (3–4). Estimasi total 14–19 konten per minggu.
- **Hari ini**: widget *Target minggu ini* per kategori (selesai = Disetujui/Terjadwal/Terposting, plus yang sedang dikerjakan) dan *Tamu minggu ini* (intro call, rekaman, tayang).
- **Tamu & Episode** (tab Tamu): profil tamu (foto kecil, jabatan, organisasi, akun IG untuk tag), tahap Intro call → Rekaman dijadwalkan → Sudah rekaman → Episode tayang, jadwal & link episode, kutipan, poin penting. Tombol **Buat paket konten** membuat draf Intro/Pengumuman (dan setelah rekaman: Tayang/Ringkasan/Kutipan) lengkap dengan judul, caption bahasa Inggris, tag tamu, dan tanggal yang disarankan. Setiap kutipan bisa langsung dijadikan quote graphic.
- **Editor konten**: kategori, tamu, tag akun, sumber berita, tombol *Isi dari data tamu*, dan **checklist publish Instagram** (format, tag tamu/kolaborator, caption+hashtag+keyword, share ke Story).
- **Alur kerja dari meeting klien**: review desain dilakukan klien langsung di folder Canva, jadi tombol *Minta review klien* menyiapkan pesan bahasa Inggris untuk chat Upwork (link Canva, jadwal tayang, caption) lalu mengubah status ke Menunggu Klien.
- **Rotasi template Canva** untuk Announcement, Episode Live, dan Quote (diisi di Edit klien, satu template per baris). Editor dan widget *Template minggu ini* menyarankan template A → B → C bergantian tiap minggu.
- **Prompt AI siap salin** (ChatGPT/Gemini/Grok): intro carousel 5 slide dari topik + transkrip intro call, ringkasan episode + satu kutipan sustainability dari transkrip YouTube, berita sustainability yang ditulis ulang (fokus US), dan caption + hashtag. Bahan (topik, transkrip intro call, link YouTube, transkrip episode) disimpan di data tamu.
- **Jadwal slot posting** dari sheet klien *Webisodes Monthly Content* (jam Eastern): Intro Tamu setiap hari 2 PM, Webisode Release Date Senin 2 PM, Webisode is Live Post + Story Kamis 8 AM, Summary Minggu 2 PM, Guest Quotes Selasa & Sabtu 2 PM, News/History Selasa, Rabu, Jumat, Minggu 5 PM. Bisa diubah di Edit klien → *Jadwal posting*. Target mingguan dihitung dari jumlah slot (17). Widget *Slot posting minggu ini* (matriks kategori × hari klien, slot kosong bisa diketuk untuk membuat konten), slot kosong di Kalender, dan konten baru/paket tamu otomatis mengisi slot kosong berikutnya (dikonversi ke WIB).
- **Mode sederhana** (aktif default, sakelar di Pengaturan): Hari ini hanya berisi Posting hari ini, Jam klien, Menunggu klien, Jadwal hari ini, dan Slot posting (Terlambat/Revisi muncul bila ada); menu Media Library, Template, Laporan, Keuangan, dan Grid IG disembunyikan. Editor konten menampilkan Kategori, Tamu, Jadwal, Status, Desain, dan Caption; sisanya di *Detail lainnya*. Status disederhanakan menjadi 5: Draft → Menunggu Klien → Revisi → Terjadwal → Terposting (status lama Ide/Review/Disetujui dipetakan otomatis; approval klien = Terjadwal). Label kategori singkat: Intro, Release Date, Live Post, Live Story, Summary, Quote, News.
- **Logo aplikasi**: 20 pilihan logo gaya ikon iOS (`public/social/logos.js`), dipilih di Pengaturan → Logo aplikasi. Logo tampil di sidebar, tab browser, dan ikon Layar Utama (PNG default `icon-180/192/512.png` = Chat Spark; logo pilihan dibuat otomatis lewat canvas).
- **Konversi jam klien ⇄ WIB**: klien mengirim jam dalam EST. Widget *Jam klien* di Hari ini, konverter (dua arah, plus tempel pesan klien untuk membaca semua jam sekaligus), tombol *Dari jam klien* di editor konten dan editor tamu, serta keterangan jam klien di bawah jam tayang. Pergantian EST/EDT dihitung otomatis lewat `Intl` (zona diatur di Edit klien, default New York). Pesan review ke klien mencantumkan jam klien dan WIB.
- **Link progress untuk klien** (`/social/progress/`, bahasa Inggris, jam klien): satu link per narasumber (`?g=token`) dan satu link ringkasan semua narasumber (`?c=token`). Klien melihat tahap narasumber, status tiap desain, jadwal tayang, tombol Open in Canva / View on Instagram, dan bisa **Approve** atau **Request changes** dengan komentar; status konten di Nexa Social langsung berubah (Disetujui / Revisi) dan tercatat di riwayat. Tombol *Salin pesan* di halaman tamu menyiapkan pesan untuk Upwork, sapaan klien diatur di Edit klien → Nama sapaan. Token acak tidak bisa ditebak, tetapi siapa pun yang memegang link bisa memberi approval.
- **Sumber riset berita** (akun IG, newsletter, situs) disimpan di data klien dan tampil di menu Ide & Berita.
- Dengan satu klien, filter klien disembunyikan dan warna kalender mengikuti kategori. Menu Klien pindah ke Lainnya.

### Penyimpanan
| Data | Tempat |
|---|---|
| Klien, tamu & episode, konten (termasuk link desain & gambar penanda ±30 KB), ide, template, laporan, tagihan, tugas | Firebase RTDB node **`hadzmi_social_data`** (terbuka tanpa login, hanya koleksi yang dikenal) + cache localStorage (offline, sinkron otomatis) |
| File asli desain | Tetap di Canva / Google Drive / CapCut (web hanya menyimpan link-nya) |
| Foto & video opsional | **Cloudflare R2** lewat rute publik khusus `worker/social.js` (`/api/social/files`, prefix R2 `social/`, hanya foto/video, maks 200 MB/file, 300 unggahan/jam per IP, ikut batas aman 9 GB). Rute ini tidak bisa membaca file pribadi Nexa (`f/`). |

### ⚠️ Setup wajib (1 langkah)
**Firebase Rules**: tempel ulang `database.rules.json` (ada blok baru `hadzmi_social_data`) ke Firebase Console → Realtime Database → Rules (tetap ganti `GANTI_DENGAN_UID_KAMU` di blok Nexa) → **Publish**. Tanpa ini status sinkron "Ditolak" dan data hanya tersimpan di perangkat. Lalu deploy ulang worker (`npm run deploy`) supaya rute media `/api/social/*` aktif.

Kode: `public/social/` (index.html, social.css, app.js, manifest.webmanifest) dan `worker/social.js`. Tidak perlu build. Tidak mengubah halaman lain.

---

## 🧠 Lekat: flashcard pengulangan berjarak (`/lekat/`)

Web terpisah mirip Anki untuk belajar bahasa Inggris, desain iOS 26 (Liquid Glass, mode gelap otomatis). Buka `https://<domainmu>/lekat/`, bisa dipasang ke Layar Utama dan jalan **offline**. Data otomatis tersinkron ke semua perangkat lewat Firebase (teks) + R2 (media), tanpa login.

| Fitur | Isi |
|---|---|
| **Penjadwal** | FSRS-5 (desired retention, Optimize parameter dari riwayat, evaluasi log-loss) dan SM-2 klasik (ease, easy bonus, hard interval, interval modifier). Learning/relearning steps, graduating & easy interval, fuzz factor, interval maksimum, leech. |
| **Status kartu** | New → Learning → Review → Relearning, plus Buried (otomatis untuk sibling) dan Suspended, flag 7 warna. |
| **Note type** | Basic, Basic+reversed, Optional reversed, Type answer, Cloze (`{{c1::…::hint}}`), Image Occlusion, English Vocab (Kata→Arti + Arti→Kata ketik), English Listening (dengar TTS → ketik). Template HTML/CSS bisa diedit: `{{Field}}`, `{{#F}}`, `{{^F}}`, `{{FrontSide}}`, `{{cloze:F}}`, `{{type:F}}`, `{{tts en_US:F}}`, `{{hint:F}}`, `{{text:F}}`. |
| **Deck** | Sub-deck `A::B::C`, preset Deck Options yang dibagi antar deck, batas harian per deck, urutan baru/ulasan, filtered deck & Custom study. |
| **Editor** | Format teks, cloze, gambar (paste/pilih), audio, rekam suara, pin field, cek duplikat, tombol ✨ Kamus (IPA, contoh, arti via dictionaryapi.dev + MyMemory). |
| **Browser** | Sintaks pencarian Anki (`deck:`, `tag:`, `is:due`, `flag:1`, `rated:7:1`, `prop:ivl>=30`, `field:val`, `or`, `-`), pilih banyak, pindah deck, tag, flag, suspend, bury, set due date, reset, reposition, cari & ganti. |
| **Statistik** | Hari ini, kalender, ulasan per hari, perkiraan beban, jumlah kartu, interval, true retention, tombol jawaban, difficulty FSRS, jam belajar. |
| **Impor/ekspor** | CSV/TSV/TXT (termasuk ekspor teks Anki), paket `.apkg` Anki (format legacy, termasuk progres & media), cadangan `.lekat` (pindah perangkat), cadangan otomatis harian 3 terakhir. |

**Sinkron cloud (Firebase + R2), tanpa login**
- Teks (deck, kartu, jadwal, riwayat ulasan, note type, pengaturan) disimpan di Firebase Realtime DB node **`hadzmi_lekat_data`** dan tersinkron realtime ke semua perangkat yang membuka `/lekat/`. IndexedDB di perangkat tetap dipakai sebagai cache, jadi Lekat jalan offline dan mengejar ketertinggalan saat online.
- Media (gambar, audio, rekaman) diunggah ke **Cloudflare R2** lewat rute publik khusus Lekat `worker/lekat.js` (`/api/lekat/files`, prefix R2 `lekat/`, hanya gambar/audio, maks 15 MB, 300 unggahan/jam per IP, ikut batas aman 9 GB). Rute ini tidak bisa membaca file pribadi Nexa (`f/`).
- **Sengaja tanpa login:** siapa pun yang tahu alamat web bisa melihat, mengubah, atau menghapus data Lekat. Data Nexa/Nexa Health tetap terkunci.
- **WAJIB sekali:** salin aturan `hadzmi_lekat_data` dari `database.rules.json` ke Firebase Console → Realtime Database → Rules → Publish. Tanpa ini status sinkron "Gagal".

Kode: `public/lekat/` (sync.js = sinkron Firebase/R2, worker/lekat.js = media R2, sched.js = algoritma, col.js = koleksi & antrean, render.js = template, review.js, editor.js, browse.js, stats.js, io.js, app.js). Tidak perlu build.
