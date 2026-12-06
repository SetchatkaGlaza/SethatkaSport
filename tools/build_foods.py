"""Продукты: data/foods_ru.tsv -> js/data/foods.js (ключи b<индекс>: новые строки добавлять только в конец!)
и data/off_ru.tsv (Open Food Facts, ODbL) -> js/data/products.js с очисткой названий.
Запуск: python3 tools/build_foods.py"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'data'); OUT = os.path.join(ROOT, 'android', 'assets', 'www', 'js', 'data')

foods = []
for line in open(os.path.join(D, 'foods_ru.tsv'), encoding='utf-8'):
    if line.startswith('#') or not line.strip(): continue
    c = line.rstrip('\n').split('\t'); assert len(c) == 8, c
    foods.append([c[0], c[1], float(c[2]), float(c[3]), float(c[4]), float(c[5]), c[6], int(c[7])])
with open(os.path.join(OUT, 'foods.js'), 'w', encoding='utf-8') as f:
    f.write('/* База продуктов SetchatkaSport: средние значения КБЖУ на 100 г. */\n')
    f.write('window.FOODS=' + json.dumps(foods, ensure_ascii=False, separators=(',', ':')) + ';\n')

BAD = re.compile(r'снять|тест|test|^\d+$|\?\?|http|акция|скидк', re.I)
def clean(n):
    n = re.sub(r'\s+', ' ', n).strip(' .,-')
    n = re.sub(r'\b\d+[.,]?\d*\s?(гр|г|кг|мл|л|шт)\.?(?=\s|$)', '', n, flags=re.I)  # вес упаковки убираем
    n = re.sub(r'\s+', ' ', n).strip(' .,-')
    if n.isupper() and len(n) > 4: n = n.capitalize()
    n = re.sub(r'Колла', 'Кола', n)
    return n[:1].upper() + n[1:] if n else n
prods, seen = [], set()
p = os.path.join(D, 'off_ru.tsv')
if os.path.exists(p):
    for line in open(p, encoding='utf-8'):
        c = line.rstrip('\n').split('\t')
        if len(c) != 8: continue
        code, name, brand = c[0], clean(c[1]), c[2].strip()
        if not re.fullmatch(r'\d{8}|\d{12,13}', code) or BAD.search(name) or len(name) < 3: continue
        k, pr, fa, cb = map(float, c[3:7])
        if k < 5 and (pr + fa + cb) > 3: continue
        if brand and brand.lower() in name.lower(): brand = ''
        key = (name.lower(), brand.lower())
        if key in seen: continue
        seen.add(key)
        prods.append([code if len(code) != 12 else '0' + code, name, brand, round(k), pr, fa, cb, int(c[7])])
with open(os.path.join(OUT, 'products.js'), 'w', encoding='utf-8') as f:
    f.write('/* Товары из магазинов России с штрихкодами: Open Food Facts (openfoodfacts.org), лицензия ODbL. [код, название, бренд, ккал, Б, Ж, У, порция г] */\n')
    f.write('window.PRODUCTS=' + json.dumps(prods, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('foods', len(foods), 'products', len(prods))
