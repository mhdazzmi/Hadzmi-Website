/* Progres pengerjaan yang sama di beberapa perangkat. Dipakai aplikasi dan worker/skd.js.
   st: 'jalan' | 'jeda' | 'hapus'; ts: perubahan terakhir; at[i]: kapan soal ke-i terakhir dijawab atau ditandai. */
export function gabungSesi(a, b) {
  if (!a || !b) return a || b; if (a.st === 'hapus') return a; if (b.st === 'hapus') return b;   // yang sudah selesai tidak hidup lagi
  const o = { ...(b.ts > a.ts ? b : a) }, dari = a.q.map((_, i) => b.at[i] > a.at[i] ? b : a);
  for (const k of ['pick', 'ragu', 'at']) o[k] = dari.map((x, i) => x[k][i]);
  o.secs = a.secs.map((v, i) => Math.max(v, b.secs[i])); return o;
}
