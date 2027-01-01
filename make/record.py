#!/usr/bin/env python3
"""The record of the work: which app from when to when, and what kind of work.

It reads when commits were made and when chats ran, and writes only this: an app the site
lists (anything else is "other"), minutes of the day, and kinds from the short list below.
No title, no message, no file name ever leaves this script.

    record.py OUT [--since YYYY-MM-DD]     the whole record again, or from that day on

What was done on a day is a line of its own, written for the site: WORDS/<app>/<year>.txt,
"MMDD the line" ("MMDD~ the line" while that day isn't over). a job on my Mac adds a day each night.
"""
import json, os, re, subprocess, sys, time, datetime as dt
from collections import defaultdict

HOME = os.path.expanduser('~')
DEV = HOME + '/Developer'
KIT = HOME + '/Library/Application Support/Kit/server'
OLD = os.environ.get('RECORD_OLD', HOME + '/.local/share/pxlshpr-site/record/old')
STATE = os.environ.get('RECORD_STATE', HOME + '/.local/share/pxlshpr-site/record/state.json')
WORDS = os.environ.get('RECORD_WORDS', HOME + '/.local/share/pxlshpr-site/words')
STORIES = os.path.join(os.path.dirname(WORDS), 'stories/all.txt')

# The apps the site lists. The first folder is the repo as it is now, `old` what it was before.
APPS = {
    'nutrikit': dict(dirs=['NutriKit'], names=['NutriKit', 'NutriKit Website', 'nutrikit-insights'], old=r'^(Prep|Nutri|Food|Kalory|Liv2eat|SwiftUISugar|SwiftSugar|VisionSugar|FormSugar|ViewSugar|CameraImagePicker|CodeScanner|Timeline|NamePicker|DrawerView|SwiftUICamera|ZoomableScrollView|EmojiPicker|MFP|HealthDetails|HealthKitSugar|SegmentedControl|SwipeView|PredicateDecode|AlertLayer)'),
    'chunes': dict(dirs=['Chunes'], names=['Chunes', 'chunes-website'], old=r'^(Choons|choons|MusicStack)'),
    'bezlo': dict(dirs=['Bezlo'], names=['Bezlo', 'FrameKit']),
    'scentuary': dict(dirs=['Scentuary'], names=['Scentuary', 'Spritz', 'Scentuary-pricing', 'BottleLab']),
    'pontiki': dict(dirs=['Pontiki'], names=['Pontiki', 'Tendril', 'physio-brand']),
    'baranki': dict(dirs=['Baranki'], names=['Baranki', 'Airworthy', 'pilot-brand']),
    'kit': dict(dirs=['mthrshp'], names=['mthrshp', 'Mothership', 'Kit', 'LifeKit', 'Tiller']),
    'plae': dict(dirs=['Plae'], names=['Plae', 'Vista']),
    'flick': dict(dirs=['Flick'], names=['Flick']),
    'unposted': dict(dirs=['Unposted'], names=['Unposted', 'Unposted-moves']),
    'site': dict(dirs=['pxlshpr', 'pipeline-share'], names=['pxlshpr', 'pxlshpr-website', 'pxlshpr-site-new', 'pipeline-share']),
}
OTHER = 'other'
NAME = {n.lower(): a for a, v in APPS.items() for n in v['names'] + [a]}

# The kinds of work, the first that fits. Words are looked for in what I asked and in commit messages.
KINDS = [
    ('crash', r'\bcrash'),
    ('start', r'initial commit|initial scaffold|new app|start a new project|/new-project|blank.canvas'),
    ('ship', r'testflight|app store|\bbuild \d+|release|/deploy|/testflight|\bsubmit|\bota\b|/br\b|/rebuild'),
    ('fix', r'\bfix|\bbug|broken|\bwrong|doesn.t work|not working|\brepair|\bheal|regress'),
    ('test', r'\btest|\bcheck|\bverif|\bprobe|\bbench|\btry\b'),
    ('fast', r'faster|\bperf|speed|\bslow|battery|\blag|optimi|memory'),
    ('look', r'design|\blook|\bicon|colou?r|\bbrand|\blayout|animat|\bfont|glass|haptic|\bsheet|\bbutton|screenshot'),
    ('words', r'\bdocs?\b|readme|\bcopy\b|wording|website|what.s new|translat|\bnotes?\b|market'),
    ('merge', r'^merge|/merge'),
    ('plan', r'\bplan|research|idea|\bname\b|\bpric|spec\b|timeline|how do|\?'),
    ('add', r'.'),
]
KINDS = [(k, re.compile(p, re.I)) for k, p in KINDS]


def kind(text):
    return next((k for k, p in KINDS if p.search(text)), 'add')


def app_of_title(title):
    m = re.match(r'\s*([A-Za-z][\w-]*)', title or '')
    return NAME.get(m.group(1).lower()) if m else None


def app_of_chat(s):
    folder = os.path.basename(s.get('dir') or '')
    base = re.sub(r'-\d{3,}\w?$', '', folder)
    for n in (folder, base):
        if n.lower() in NAME:
            return NAME[n.lower()]
    a = app_of_title(s.get('title'))
    if a:
        return a
    w = s.get('worksIn') or {}
    if w:
        top = max(w, key=w.get)
        if w[top] >= .5 * sum(w.values()):
            return NAME.get(top.lower(), OTHER)
    return OTHER


def local(ms):
    return dt.datetime.fromtimestamp(ms / 1000)


def git_events(repo, app, since):
    cmd = ['git', '-C', repo, 'log', '--all', '--no-show-signature', '--format=%ad\x1f%an\x1f%s', '--date=format:%Y-%m-%d %H:%M']
    if since:
        cmd.append('--since=' + since + ' 00:00')
    try:
        out = subprocess.run(cmd, capture_output=True, text=True, timeout=60, errors='replace').stdout
    except Exception:
        return
    for line in out.split('\n'):
        p = line.split('\x1f')
        if len(p) == 3 and not re.search(r'peter|bot\b', p[1], re.I):
            # the date is kept as the clock showed it when the work was done
            yield p[0][:10], int(p[0][11:13]) * 60 + int(p[0][14:16]), app, kind(p[2])


def bugs():
    """Every crash and freeze worked on, once each: [day, app], for the game at the foot of the pages"""
    got = {}
    for app, v in APPS.items():
        repos = [f'{DEV}/{d}' for d in v['dirs'] if os.path.isdir(f'{DEV}/{d}/.git')]
        if v.get('old') and os.path.isdir(OLD):
            repos += [f'{OLD}/{r}' for r in os.listdir(OLD) if r.endswith('.git') and re.match(v['old'], r, re.I)]
        for r in repos:
            o = subprocess.run(['git', '-C', r, 'log', '--all', '--format=%ad\x1f%s', '--date=format:%Y-%m-%d'], capture_output=True, text=True, errors='replace').stdout
            for l in o.split('\n'):
                d, _, s = l.partition('\x1f')
                if re.search(r'\b(crash|hang|freez|froze|deadlock|watchdog)', s, re.I) and not re.match('merge', s, re.I):
                    t = re.search(r'#(\d{3,})', s); k = (app, t[1] if t else s[:60].lower())
                    got[k] = min(d, got.get(k, d))
    return sorted([d, a] for (a, _), d in got.items())


AUTO = re.compile(r'\s*(\[(Sent by|From|Handed)|From [0-9a-f]{8})')


def chat_events(since, cache):
    """(day, start, end, app, kind, mine) for every turn; `mine` is a message I sent."""
    folder = KIT + '/agents'
    floor = dt.datetime.fromisoformat(since).timestamp() if since else 0
    if not os.path.isdir(folder):
        return
    for f in os.scandir(folder):
        if not f.name.endswith('.json') or f.stat().st_mtime < floor:
            continue
        key, stamp = f.name, f.stat().st_mtime
        if cache.get(key, [0])[0] != stamp:
            try:
                s = json.load(open(f.path))
            except Exception:
                continue
            rows = []
            if isinstance(s, dict) and 'turns' in s:
                a = app_of_chat(s)
                for t in s['turns']:
                    if not t.get('startedAt'):
                        continue
                    text = t.get('text') or ''
                    mine = not AUTO.match(text) and not t.get('auto') and not t.get('wokenBy')
                    rows.append([t['startedAt'], t.get('finishedAt') or 0, a, kind((s.get('title') or '') + ' ' + text[:600] if t.get('n') == 1 else text[:600]), int(mine)])
            cache[key] = [stamp, rows]
        now = time.time() * 1000
        for b, e, a, k, mine in cache[key][1]:
            e = e or min(now, b + 45 * 60000)
            if e < floor * 1000:
                continue
            yield b, max(e, b), a, k, mine


def join(points, gap):
    """[(start, end, kind, mine)] → spans, joined over gaps shorter than `gap` minutes"""
    out = []
    for b, e, k, m in sorted(points):
        if out and b - out[-1]['e'] <= gap:
            o = out[-1]; o['e'] = max(o['e'], e)
        else:
            o = dict(b=b, e=e, k=defaultdict(int), m=[]); out.append(o)
        o['k'][k] += 1
        if m:
            o['m'].append(b)
    return out


def build(since=None):
    try:
        cache = json.load(open(STATE))
    except Exception:
        cache = {}
    days = defaultdict(lambda: defaultdict(list))
    commits = defaultdict(lambda: defaultdict(int))
    for app, v in APPS.items():
        repos = [f'{DEV}/{d}' for d in v['dirs'] if os.path.isdir(f'{DEV}/{d}/.git')]
        if v.get('old') and os.path.isdir(OLD) and not since:
            repos += [f'{OLD}/{r}' for r in os.listdir(OLD) if r.endswith('.git') and re.match(v['old'], r, re.I)]
        seen = set()
        for r in repos:
            for day, at, a, k in git_events(r, app, since):
                if (day, at, k) in seen:
                    continue
                seen.add((day, at, k))
                days[day][a].append((max(0, at - 12), min(1440, at + 3), k, 0))
                commits[day][a] += 1
    for b, e, a, k, mine in chat_events(since, cache):
        x, y = local(b), local(e)
        while x.date() <= y.date():
            last = x.date() == y.date()
            s = x.hour * 60 + x.minute
            f = y.hour * 60 + y.minute if last else 1440
            days[x.date().isoformat()][a].append((s, max(f, s + 2), k, mine))
            x = dt.datetime.combine(x.date() + dt.timedelta(1), dt.time()); mine = 0
    try:
        os.makedirs(os.path.dirname(STATE), exist_ok=True)
        json.dump(cache, open(STATE + '.new', 'w')); os.replace(STATE + '.new', STATE)
    except OSError:
        pass
    today = dt.date.today().isoformat()
    out = {}
    for day in sorted(days):
        if day > today or (since and day < since):
            continue
        spans, total = [], {}
        for a, pts in days[day].items():
            n = 0
            for o in join(pts, 25):
                e = min(o['e'], 1440)
                top = sorted((k for k in o['k'] if k != 'merge'), key=lambda k: -o['k'][k])[:3] or ['merge']
                spans.append([a, o['b'], e, top, sorted({m // 10 * 10 for m in o['m']})])
                n += e - o['b']
            total[a] = n
        spans.sort(key=lambda s: (s[1], s[0]))
        out[day] = dict(t=total, c=sum(commits[day].values()), s=spans)
    return out


def write(out, folder):
    """days.json: every day in a line. YYYY-MM.json: each day's spans. today.json: the last two days."""
    os.makedirs(folder, exist_ok=True)
    f = lambda n: os.path.join(folder, n)
    def put(name, d):
        new = json.dumps(d, separators=(',', ':'))
        try:
            if open(f(name)).read() == new:
                return
        except OSError:
            pass
        with open(f(name) + '.new', 'w') as h:
            h.write(new)
        os.replace(f(name) + '.new', f(name))
    try:
        days = json.load(open(f('days.json')))
    except Exception:
        days = {}
    months = defaultdict(dict)
    said = defaultdict(lambda: defaultdict(dict))
    for app in APPS:
        for y in os.listdir(f'{WORDS}/{app}') if os.path.isdir(f'{WORDS}/{app}') else []:
            for l in open(f'{WORDS}/{app}/{y}'):
                x = re.match(r'(\d\d)(\d\d)~? (.+)', l)
                if x and re.fullmatch(r'\d{4}\.txt', y):
                    said[y[:4]][f'{y[:4]}-{x[1]}-{x[2]}'][app] = x[3].strip()
    try: # a story for each month that is over: "2021-09 | Title", then its words on the next line, maybe " | /picture.webp"
        L = [l.strip() for l in open(STORIES) if l.strip()]
        put('stories.json', {h[:7]: [h[10:]] + b.split(' | ') for h, b in zip(L[::2], L[1::2])})
    except OSError:
        pass
    for y, v in said.items():
        put(f'words-{y}.json', dict(sorted(v.items())))
    for d, v in out.items():
        days[d] = [v['t'], v['c']]
        months[d[:7]][d] = v['s']
    put('days.json', dict(sorted(days.items())))
    for m, v in months.items():
        try:
            old = json.load(open(f(m + '.json')))
        except Exception:
            old = {}
        old.update(v)
        put(m + '.json', dict(sorted(old.items())))


if __name__ == '__main__':
    a = sys.argv[1:]
    since = a[a.index('--since') + 1] if '--since' in a else None
    t = time.time()
    out = build(since)
    write(out, a[0])
    # what is going on: any work in the last 12 minutes, newest first
    now = dt.datetime.now(); m = now.hour * 60 + now.minute
    on = sorted((s for s in out.get(now.date().isoformat(), {}).get('s', []) if s[0] != OTHER and s[2] >= m - 12), key=lambda s: -s[2])
    json.dump({'at': int(time.time() * 1000), 'on': [[s[0], s[3]] for s in on]}, open(os.path.join(a[0], 'now.json'), 'w'))
    f = os.path.join(a[0], 'bugs.json')
    if not since or not os.path.exists(f) or time.time() - os.path.getmtime(f) > 12 * 3600:
        json.dump({'bugs': bugs()}, open(f, 'w'), separators=(',', ':'))
    print(len(out), 'days', round(time.time() - t, 1), 's')
