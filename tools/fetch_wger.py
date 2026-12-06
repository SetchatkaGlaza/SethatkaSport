"""Дополнительные упражнения из wger.de (фото CC BY-SA): data/wger_ru.tsv (id и русское название)
-> android/assets/www/js/data/exercises_wger.js + фото в android/build/img/ex/wg<ID>_0.webp (и _1).
Запуск: python3 tools/fetch_wger.py"""
import html, io, json, os, re, sys, urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.path.expanduser('~/.cache/wger/all.json')
IMG = os.path.join(ROOT, 'android', 'build', 'img', 'ex')
OUT = os.path.join(ROOT, 'android', 'assets', 'www', 'js', 'data', 'exercises_wger.js')
UA = {'User-Agent': 'SetchatkaSport/2.0 (korepin.eil@yandex.ru)'}
os.makedirs(IMG, exist_ok=True)

if not os.path.exists(CACHE):
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    data = urllib.request.urlopen(urllib.request.Request('https://wger.de/api/v2/exerciseinfo/?limit=1000', headers=UA), timeout=180).read()
    open(CACHE, 'wb').write(data)
ALL = {e['id']: e for e in json.load(open(CACHE))['results']}
RU = {}
for line in open(os.path.join(ROOT, 'data', 'wger_ru.tsv'), encoding='utf-8'):
    p = line.rstrip('\n').split('\t')
    if len(p) == 2: RU[int(p[0])] = p[1]

MUS = {'Biceps': 'biceps', 'Shoulders': 'shoulders', 'Serratus anterior': 'chest', 'Chest': 'chest', 'Triceps': 'triceps', 'Abs': 'abdominals',
       'Calves': 'calves', 'Glutes': 'glutes', 'Trapezius': 'traps', 'Quads': 'quadriceps', 'Hamstrings': 'hamstrings', 'Lats': 'lats',
       'Brachialis': 'biceps', 'Obliquus externus abdominis': 'abdominals', 'Soleus': 'calves'}
CAT = {'Abs': 'abdominals', 'Arms': 'biceps', 'Back': 'middle back', 'Calves': 'calves', 'Chest': 'chest', 'Legs': 'quadriceps', 'Shoulders': 'shoulders', 'Cardio': 'quadriceps'}
EQ = {'Barbell': 'barbell', 'SZ-Bar': 'e-z curl bar', 'Dumbbell': 'dumbbell', 'Kettlebell': 'kettlebells', 'Resistance band': 'bands', 'Swiss Ball': 'exercise ball', 'Cable machine': 'cable'}
COMPOUND = re.compile(r'squat|press|deadlift|row|pull|lunge|dip|push|clean|snatch|thrust|swing|step-up|burpee|chin|bridge|jump|planche|wall ball', re.I)
STRETCH = re.compile(r'stretch|foam|roll|mobility|circles|crossover|pose|tilts|turns|rocks|ankle', re.I)


def tr(e, lang):
    for t in e['translations']:
        if t['language'] == lang: return t


def steps(desc):
    s = re.sub(r'<li[^>]*>', '\n', desc or ''); s = re.sub(r'</p>|<br ?/?>', '\n', s); s = html.unescape(re.sub(r'<[^>]+>', '', s))
    out = [re.sub(r'\s+', ' ', x).strip(' -•\t') for x in s.split('\n')]
    out = [x for x in out if len(x) > 3]
    m = []  # склеиваем строки, разорванные посреди предложения
    for x in out:
        if m and (not re.search(r'[.!?:;)]$', m[-1]) or x[:1].islower()): m[-1] += ' ' + x
        else: m.append(x)
    out = m
    if len(out) == 1 and len(out[0]) > 220: out = [x.strip() for x in re.split(r'(?<=[.!?])\s+', out[0]) if len(x.strip()) > 3]
    return out[:8]


def save_img(url, path):
    if os.path.exists(path): return True
    try:
        raw = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()
        im = Image.open(io.BytesIO(raw)).convert('RGB')
        W, H = 360, 240; r = W / H; iw, ih = im.size
        if iw / ih > r: cw = int(ih * r); im = im.crop(((iw - cw) // 2, 0, (iw - cw) // 2 + cw, ih))
        else: ch = int(iw / r); top = max(0, int((ih - ch) * 0.35)); im = im.crop((0, top, iw, top + ch))
        im.resize((W, H), Image.LANCZOS).save(path, 'WEBP', quality=78, method=6)
        return True
    except Exception as ex:
        print('img fail', url, ex); return False


out, credits = [], []
for wid, ru in RU.items():
    e = ALL.get(wid)
    if not e: print('нет в wger', wid); continue
    en = tr(e, 2); rut = tr(e, 5)
    imgs = [i for i in e['images'] if i['style'] == '4'] or e['images']
    imgs.sort(key=lambda i: not i['is_main'])
    if not imgs: continue
    sid = 'wg%d' % wid; ok = []
    for k, im in enumerate(imgs[:2]):
        if save_img(im['image'], os.path.join(IMG, '%s_%d.webp' % (sid, k))): ok.append(im)
    if not ok: continue
    for im in ok: credits.append('%s: %s, %s' % (sid, im.get('license_author') or 'wger.de', im.get('license_title') or {1: 'CC-BY-SA 3', 2: 'CC-BY-SA 4', 3: 'CC0'}.get(im.get('license'), 'CC-BY-SA')))
    mus = []
    for m in e['muscles']:
        k = MUS.get(m.get('name_en') or m['name']) or MUS.get(m['name'])
        if k and k not in mus: mus.append(k)
    if not mus: mus = [CAT.get(e['category']['name'], 'abdominals')]
    sec = []
    for m in e['muscles_secondary']:
        k = MUS.get(m.get('name_en') or m['name']) or MUS.get(m['name'])
        if k and k not in mus and k not in sec: sec.append(k)
    eqn = [x['name'] for x in e['equipment']]
    q = next((EQ[x] for x in eqn if x in EQ), None)
    name_en = en['name'].strip() if en else ru
    if not q: q = 'machine' if re.search(r'machine|smith|leg press|leg curl|leg extension|pendular|multi press|chest press|hip adduction|hip abduction|pull ?down|pulley|rowing seated|calf press|seated back', name_en, re.I) else 'body only'
    c = 'cardio' if e['category']['name'] == 'Cardio' else 'stretching' if STRETCH.search(name_en) else 'strength'
    te = steps(en['description']) if en else []
    t = steps(rut['description']) if rut else []
    out.append({'i': sid, 'n': ru, 'e': name_en, 'c': c, 'q': q, 'm': mus, 's': sec[:4], 'l': '', 'k': 'compound' if COMPOUND.search(name_en) else 'isolation', 't': t, 'te': te, 'one': 1 if len(ok) < 2 else 0, 'src': 'wger'})
    print(sid, ru, len(ok))

js = '/* Дополнительные упражнения: wger.de (фото и описания CC BY-SA, авторы в ex/CREDITS_wger.txt). Русские названия: SetchatkaSport. */\n'
js += 'window.EX=(window.EX||[]).concat(' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ');\n'
open(OUT, 'w', encoding='utf-8').write(js)
open(os.path.join(IMG, 'CREDITS_wger.txt'), 'w', encoding='utf-8').write('Фото упражнений wger.de (лицензии CC BY-SA / CC0)\n' + '\n'.join(credits) + '\n')
print('готово:', len(out))
