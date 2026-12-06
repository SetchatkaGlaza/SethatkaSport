"""Выгрузка популярных российских товаров из Open Food Facts (ODbL) для офлайн-базы и сканера штрихкодов.
Запуск: python3 tools/fetch_off.py  ->  data/off_ru.tsv (штрихкод, название, бренд, ккал, Б, Ж, У, порция г)
Соблюдаем лимит API поиска (около 10 запросов в минуту)."""
import json, os, re, sys, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'off_ru.tsv')
UA = 'SetchatkaSport/1.1 (Android fitness diary; korepin.eil@yandex.ru)'
PAGES = int(sys.argv[1]) if len(sys.argv) > 1 else 40
START = int(sys.argv[2]) if len(sys.argv) > 2 else 1
FIELDS = 'code,product_name,product_name_ru,brands,nutriments,serving_quantity'
cyr = re.compile('[а-яА-ЯёЁ]')
seen, rows = set(), []
if os.path.exists(OUT):
    for line in open(OUT, encoding='utf-8'):
        p = line.rstrip('\n').split('\t')
        if p and p[0]: seen.add(p[0]); rows.append(p)


def get(url):
    for a in range(10):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA})
            return json.load(urllib.request.urlopen(req, timeout=60))
        except Exception as e:
            print('retry', a, e, flush=True); time.sleep(min(120, 20 * (a + 1)))
    return None


def num(v):
    try: return round(float(v), 1)
    except Exception: return None


for page in range(START, PAGES + 1):
    url = f'https://world.openfoodfacts.org/api/v2/search?countries_tags_en=russia&sort_by=unique_scans_n&page_size=100&page={page}&fields={FIELDS}'
    j = get(url)
    if not j: break
    prods = j.get('products') or []
    if not prods: break
    add = 0
    for x in prods:
        code = (x.get('code') or '').strip()
        name = (x.get('product_name_ru') or x.get('product_name') or '').strip()
        if not code or code in seen or not name or not cyr.search(name) or len(name) > 90: continue
        n = x.get('nutriments') or {}
        k = num(n.get('energy-kcal_100g'))
        if k is None and n.get('energy_100g'): k = round(float(n['energy_100g']) / 4.184, 1)
        p, f, c = num(n.get('proteins_100g')), num(n.get('fat_100g')), num(n.get('carbohydrates_100g'))
        if k is None or p is None or f is None or c is None or k <= 0 or k > 950: continue
        # отсев явных ошибок ввода: калорийность должна примерно сходиться с БЖУ
        est = p * 4 + f * 9 + c * 4
        if est > 0 and not (0.6 < k / est < 1.5) and k > 30: continue
        brand = (x.get('brands') or '').split(',')[0].strip()[:30]
        sq = num(x.get('serving_quantity')) or 0
        name = re.sub(r'\s+', ' ', name.replace('\t', ' '))
        rows.append([code, name, brand.replace('\t', ' '), str(k), str(p), str(f), str(c), str(int(sq) if 0 < sq < 2000 else 0)])
        seen.add(code); add += 1
    print(f'page {page}: +{add}, total {len(rows)}', flush=True)
    with open(OUT, 'w', encoding='utf-8') as fo:
        fo.write('\n'.join('\t'.join(r) for r in rows) + '\n')
    time.sleep(10)
print('done', len(rows))
