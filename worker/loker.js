/* =========================================================
   Loker Tracker — baca Google Sheet "Job Tracker" (tab Lamaran)
   GET /api/loker  → { rows: [...], fetchedAt }
   Sheet dibagikan "siapa saja yang punya link", jadi cukup ambil
   ekspor CSV-nya (tanpa API key). Diambil di server agar tidak kena CORS.
   ========================================================= */

const SHEET_ID = '1JUxnxaq_kAmdVsbz8GSSdkzxlP05xOR_OYVeX0nmLkM';
const GID = '0';
const FIELDS = ['no', 'perusahaan', 'posisi', 'bidang', 'link', 'deadline', 'tglKirim', 'cv', 'tahap', 'jadwal', 'hasil', 'catatan', 'linkCv', 'linkCover'];

export async function handleLoker(request, env, url) {
  if (request.method !== 'GET') return out({ error: 'Method not allowed' }, 405);
  const src = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${GID}&_=${Date.now()}`;
  const res = await fetch(src, { redirect: 'follow', cf: { cacheTtl: 0, cacheEverything: false } });
  const text = await res.text();
  if (!res.ok || /^\s*<!DOCTYPE html/i.test(text)) return out({ error: 'Sheet tidak bisa dibaca (cek akses link sheet)' }, 502);
  const table = parseCsv(text);
  const rows = [];
  for (let i = 1; i < table.length; i++) {
    const r = table[i];
    if (!r.some(c => String(c).trim())) continue;
    const o = { row: i + 1 };
    FIELDS.forEach((k, j) => { o[k] = String(r[j] == null ? '' : r[j]).trim(); });
    if (!o.perusahaan && !o.posisi) continue;
    if (/^contoh$/i.test(o.no)) continue; // baris contoh template
    rows.push(o);
  }
  return out({ rows, fetchedAt: Date.now() });
}

function out(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}

function parseCsv(s) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (q) {
      if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
