#!/usr/bin/env python3
"""Asisten Webisodes — alat bantu Claude untuk membaca & menulis Webisodes Tracker.

Data ada di Firebase Realtime Database: hadzmi_social_data/settings/webisodes
  sched  = jadwal dari Excel klien      prog = progress per postingan
  newsSkip = {news_YYYY-MM-DD: true} slot News yang dihapus user
  assistant/reports/{YYYY-MM-DD}        = laporan harian asisten (dibaca tab Asisten)

Perintah:
  python3 scripts/asisten/tracker.py agenda            ringkasan kerja hari ini (markdown)
  python3 scripts/asisten/tracker.py agenda --json     data mentah agenda (JSON)
  python3 scripts/asisten/tracker.py report FILE.json  simpan laporan hari ini (WIB) ke Tracker
  python3 scripts/asisten/tracker.py status KEY edit [--cap FILE]
                                                       ubah status postingan (''/edit/rev) + caption
Status 'sch' (Scheduled) sengaja tidak boleh diisi asisten: itu ditandai user setelah klien approve.
"""
import json, re, sys, time, unicodedata, urllib.request
from datetime import datetime, timezone, timedelta
from zoneinfo import ZoneInfo

DB = 'https://web-hadzmi-new-default-rtdb.asia-southeast1.firebasedatabase.app'
PATH = 'hadzmi_social_data/settings/webisodes'
NY, WIB = ZoneInfo('America/New_York'), timezone(timedelta(hours=7))
TYPES = [('announce', 'Guest Announcement'), ('live', 'Live Post & Live Story'), ('quotes', 'Quotes'), ('summary', 'Summary'),
         ('polls', 'Polls & Discussion'), ('circle', 'ZÁY Circle Questions'), ('meme', 'Meme / Nature Post'), ('pdf', 'PDF Summary')]
# bahan yang dibutuhkan tiap jenis konten (lihat catatan alur kerja klien)
NEEDS = {
    'announce': 'foto tamu + profil/pencapaian + tanggal live',
    'live': 'foto tamu + tanggal & jam live',
    'quotes': 'transkrip episode / link YouTube (kutipan dipilih user dulu)',
    'summary': 'transkrip episode / link YouTube',
    'polls': 'topik episode (transkrip / link YouTube) untuk pertanyaan polling',
    'circle': 'pertanyaan dari followers + jawaban tamu',
    'meme': 'ide meme / foto alam (cek format klien)',
    'pdf': 'transkrip episode / link YouTube untuk ringkasan PDF',
    'intro': 'transkrip intro call + foto tamu',
    'news': 'berita sustainability terbaru (dicari sendiri, fokus US) / sejarah',
}
# News (sheet klien "Webisodes Monthly Content"): Selasa, Rabu, Jumat, Minggu 5:00 PM US Eastern, mulai 8 Des 2026 EST (9 Des WIB)
# Tab "New Calendar" (Jan 2027): News Sen & Jum 11 AM; Polls Sel & Sab; Circle Min; Meme Min & Kam (11 AM EST)
NEWS_AHEAD = 21
D = lambda y, m, d: datetime(y, m, d).date()
RUTIN = [  # (key, nama, label, weekday() Sen=0, mulai, sampai, jam)
    ('news', 'Sustainability News', 'Trending Sustainability News / History', (1, 2, 4, 6), D(2026, 12, 8), D(2026, 12, 31), '5:00 PM'),
    ('news', 'Sustainability News', 'Trending Sustainability News / History', (0, 4), D(2027, 1, 1), None, '11:00 AM'),
    ('polls', 'Polls & Discussions', 'Polls & Discussions', (1, 5), D(2027, 1, 1), None, '11:00 AM'),
    ('circle', 'ZÁY Circle', 'ZÁY Circle Questions Carousel', (6,), D(2027, 1, 1), None, '11:00 AM'),
    ('meme', 'Meme / Nature', 'Meme / Nature Post', (6, 3), D(2027, 1, 1), None, '11:00 AM'),
]


def req(method, sub, body=None):
    url = f'{DB}/{PATH}/{sub}.json'.replace('//.json', '.json')
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method, headers={'Content-Type': 'application/json'})
    with urllib.request.urlopen(r, timeout=30) as f:
        return json.loads(f.read() or b'null')


def slug(s):
    s = unicodedata.normalize('NFD', str(s or '').lower())
    s = ''.join(c for c in s if not unicodedata.combining(c))
    return re.sub(r'^-|-$', '', re.sub(r'[^a-z0-9]+', '-', s))


def gid(g):
    return slug(f"{g.get('first', '')} {g.get('last', '')}") or f"no-{g.get('no')}"


def gname(g):
    return re.sub(r'\s+', ' ', f"{g.get('first', '')} {g.get('last', '')}").strip()


def parse_sheet(raw):
    """'11/16/2026 - 12:00 PM EST' (jam dinding US Eastern) -> epoch ms; sama dengan parseSheet di Tracker."""
    m = re.search(r'(\d{1,2})\s*/\s*(\d{1,2})\s*/\s*(\d{2,4})(?:[^\d]+(\d{1,2})(?:[:.](\d{2}))?\s*([AaPp])?\.?\s*[Mm]?)?', str(raw or ''))
    if not m:
        return None
    mo, d, y = int(m[1]), int(m[2]), int(m[3])
    y += 2000 if y < 100 else 0
    h, mi = int(m[4] or 0), int(m[5] or 0)
    if m[6]:
        pm = m[6].lower() == 'p'
        h = (12 if pm else 0) if h == 12 else h + (12 if pm else 0)
    if not (1 <= mo <= 12 and 1 <= d <= 31):
        return None
    try:
        return int(datetime(y, mo, d, h, mi, tzinfo=NY).timestamp() * 1000)
    except ValueError:
        return None


def fmt(t):
    w, e = datetime.fromtimestamp(t / 1000, WIB), datetime.fromtimestamp(t / 1000, NY)
    return f"{w.strftime('%a %d %b, %H:%M')} WIB ({e.strftime('%b %d %I:%M %p')} {e.tzname()})"


def items(data):
    sched, prog, out = data.get('sched') or {}, data.get('prog') or {}, []
    for g in sched.get('guests') or []:
        for k, label in TYPES:
            raw = (g.get('d') or {}).get(k)
            if not raw:
                continue
            key = f'{gid(g)}_{k}'
            pr = prog.get(key) or {}
            use, t = raw, None
            fx = pr.get('fx') or {}
            if fx.get('from') == raw:
                if fx.get('t'):
                    t = fx['t']
                elif fx.get('to'):
                    use = fx['to']
            t = t or parse_sheet(use)
            out.append(dict(key=key, guest=gname(g), ig=g.get('link', ''), type=k, label=label, raw=raw, t=t,
                            status=pr.get('s', ''), hold=pr.get('hold', ''), has_cap=bool(pr.get('cap')),
                            fixed=fx.get('from') == raw))
    for g in sched.get('intro') or []:
        key = 'intro_' + gid(g)
        pr = prog.get(key) or {}
        out.append(dict(key=key, guest=gname(g), ig=g.get('link', ''), type='intro', label='Intro Carousel',
                        role=g.get('role', ''), raw='', t=pr.get('it'), status=pr.get('s', ''),
                        hold=pr.get('hold', ''), has_cap=bool(pr.get('cap')), fixed=False))
    skip = data.get('newsSkip') or {}
    end0 = datetime.now(NY).date() + timedelta(days=NEWS_AHEAD)
    for typ, name, label, days, start, stop, hm in RUTIN:
        d, end = start, min(end0, stop or end0)
        while d <= end:
            key, raw = f'{typ}_{d.isoformat()}', f'{d:%m/%d/%Y} - {hm} EST'
            if d.weekday() in days and key not in skip:  # skip = slot yang dihapus user (newsSkip)
                pr = prog.get(key) or {}
                fx = pr.get('fx') or {}
                t = (fx.get('t') or parse_sheet(fx.get('to'))) if fx.get('from') == raw else None
                out.append(dict(key=key, guest=name, ig='', type=typ, label=label,
                                raw=raw, t=t or parse_sheet(raw), status=pr.get('s', ''), hold=pr.get('hold', ''),
                                has_cap=bool(pr.get('cap')), fixed=fx.get('from') == raw))
            d += timedelta(days=1)
    return out


def suspicious(data):
    """Tanggal janggal: urutan Announce -> Live -> Quotes -> Summary rusak atau jarak > 45 hari (belum dikoreksi)."""
    prog, out = data.get('prog') or {}, []
    for g in (data.get('sched') or {}).get('guests') or []:
        ks = [(k, (g.get('d') or {}).get(k)) for k, _ in TYPES[:4] if (g.get('d') or {}).get(k)]
        ts = [parse_sheet(r) for _, r in ks]
        for i, (k, raw) in enumerate(ks):
            fx = (prog.get(f'{gid(g)}_{k}') or {}).get('fx') or {}
            if fx.get('from') == raw or ts[i] is None:
                continue
            prev, nxt = (ts[i - 1] if i else None), (ts[i + 1] if i < len(ks) - 1 else None)
            if (nxt and ts[i] >= nxt and not (prev and nxt < prev)) or (prev and ts[i] - prev > 45 * 864e5):
                out.append(f'{gname(g)} · {k}: "{raw}" kemungkinan salah ketik di Excel')
    return out


def agenda(data, now_ms=None):
    now = now_ms or int(time.time() * 1000)
    week = now + 7 * 864e5
    all_items = items(data)
    open_ = [i for i in all_items if i['status'] != 'sch']
    A = dict(now_wib=datetime.fromtimestamp(now / 1000, WIB).strftime('%A %d %B %Y %H:%M WIB'),
             late=[], next7=[], held=[], intro_open=[], captioned=[], suspicious=suspicious(data))
    for i in sorted(open_, key=lambda x: x['t'] or 9e15):
        i['when'] = fmt(i['t']) if i['t'] else '-'
        i['needs'] = NEEDS[i['type']]
        if i['hold']:
            A['held'].append(i)
        elif i['type'] == 'intro':
            A['intro_open'].append(i)
        elif i['t'] and i['t'] < now:
            A['late'].append(i)
        elif i['t'] and i['t'] <= week:
            A['next7'].append(i)
        if i['has_cap'] and not i['hold']:
            A['captioned'].append(i)
    A['scheduled_next7'] = [dict(guest=i['guest'], label=i['label'], when=fmt(i['t'])) for i in all_items
                            if i['status'] == 'sch' and i['t'] and now <= i['t'] <= week]
    return A


def md(A):
    st = {'': 'Belum', 'edit': 'Diedit', 'rev': 'Revisi'}
    L = [f"# Agenda Webisodes — {A['now_wib']}", '']
    def block(title, rows, extra=lambda i: ''):
        L.append(f'## {title} ({len(rows)})')
        L.extend(f"- [{i['key']}] {i['guest']} · {i['label']} · {i.get('when', '-')} · status {st.get(i['status'], i['status'])}"
                 f"{' · caption ada' if i['has_cap'] else ''}{extra(i)}" for i in rows)
        L.append('')
    block('Terlambat (belum Scheduled, jam sudah lewat)', A['late'], lambda i: f" · butuh: {i['needs']}")
    block('7 hari ke depan, belum Scheduled', A['next7'], lambda i: f" · butuh: {i['needs']}")
    block('Ditunda', A['held'], lambda i: f" · alasan: {i['hold']}")
    block('Intro Carousel belum selesai', A['intro_open'], lambda i: f" · {i.get('role', '')} · {i['ig']}")
    L.append(f"## Sudah Scheduled, tayang 7 hari ke depan ({len(A['scheduled_next7'])})")
    L.extend(f"- {i['guest']} · {i['label']} · {i['when']}" for i in A['scheduled_next7'])
    L.append('')
    L.append(f"## Tanggal janggal di Excel ({len(A['suspicious'])})")
    L.extend(f'- {s}' for s in A['suspicious'])
    return '\n'.join(L)


def main(argv):
    if len(argv) < 2 or argv[1] in ('-h', '--help'):
        print(__doc__)
        return 0
    cmd = argv[1]
    if cmd == 'agenda':
        A = agenda(req('GET', ''))
        print(json.dumps(A, ensure_ascii=False, indent=1) if '--json' in argv else md(A))
    elif cmd == 'report':
        rep = json.load(open(argv[2], encoding='utf-8'))
        day = rep.get('date') or datetime.now(WIB).strftime('%Y-%m-%d')
        if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', day):
            sys.exit('date harus YYYY-MM-DD')
        rep['date'], rep['at'] = day, int(time.time() * 1000)
        req('PUT', f'assistant/reports/{day}', rep)
        print(f'Laporan {day} tersimpan di Tracker (tab Asisten).')
    elif cmd == 'status':
        key, s = argv[2], argv[3]
        if not re.fullmatch(r'(news|polls|circle|meme)_\d{4}-\d{2}-\d{2}|(intro_)?[a-z0-9-]+(_(announce|live|quotes|summary|polls|circle|meme|pdf))?', key):
            sys.exit('key tidak valid')
        if s not in ('', 'edit', 'rev'):
            sys.exit("status asisten hanya '', edit, atau rev (Scheduled ditandai user)")
        cur = req('GET', f'prog/{key}') or {}
        if cur.get('s') == 'sch':
            sys.exit(f'{key} sudah Scheduled oleh user — tidak diubah.')
        patch = {'at': int(time.time() * 1000), 's': s or None}
        if '--cap' in argv:
            patch['cap'] = open(argv[argv.index('--cap') + 1], encoding='utf-8').read().strip()
        req('PATCH', f'prog/{key}', patch)
        print(f'{key} -> {s or "Belum"}' + (' + caption' if 'cap' in patch else ''))
    else:
        print(__doc__)
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
