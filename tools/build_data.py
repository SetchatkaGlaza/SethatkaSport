"""Собирает данные приложения:
  data/exercises_src.json + names_ru_*.txt + instr_ru_raw.json -> www/js/data/exercises.js
  data/foods_ru.tsv -> www/js/data/foods.js
Запуск: python3 tools/build_data.py"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(ROOT, 'data'); OUT = os.path.join(ROOT, 'android', 'assets', 'www', 'js', 'data')
os.makedirs(OUT, exist_ok=True)

import gzip
def jload(name):
    p = os.path.join(D, name)
    return json.load(gzip.open(p + '.gz', 'rt', encoding='utf-8') if os.path.exists(p + '.gz') else open(p, encoding='utf-8'))
src = jload('exercises_src.json')
names = open(os.path.join(D, 'names_ru_1.txt')).read().strip().split('\n') + open(os.path.join(D, 'names_ru_2.txt')).read().strip().split('\n')
assert len(names) == len(src), (len(names), len(src))
raw = jload('instr_ru_raw.json')

# исправление типичных ошибок машинного перевода (термины зала)
FIX = [
    (r'\bчайник(а|у|ом|е|и|ов|ами|ах)?\b', lambda m: 'гир' + {None: 'ю', 'а': 'и', 'у': 'е', 'ом': 'ей', 'е': 'е', 'и': 'и', 'ов': 'ь', 'ами': 'ями', 'ах': 'ях'}[m.group(1)]),
    (r'\bколокольчик(ом|а|у)?\b', 'гирей'),
    (r'\bрешетк(а|и|у|ой|е)\b', 'широчайш\\1'), (r'широчайша\b', 'широчайшие'), (r'широчайши\b', 'широчайших'), (r'широчайшу\b', 'широчайшие'), (r'широчайшой\b', 'широчайшими'), (r'широчайше\b', 'широчайших'),
    (r'\bрешетки\b', 'широчайшие'), (r'\bрешёт\w*', 'широчайшие'),
    (r'\bзавит(ки|ков|ок|ка|кам|ками)\b', 'сгибани\\1'), (r'сгибаники', 'сгибания'), (r'сгибаников', 'сгибаний'), (r'сгибаниок', 'сгибание'), (r'сгибаника', 'сгибания'), (r'сгибаникам', 'сгибаниям'), (r'сгибаниками', 'сгибаниями'),
    (r'\bшкив(а|ов|ом|у|ы|е)?\b', 'блок\\1'),
    (r'\bмашин(а|ы|у|ой|е|ах)\b', lambda m: 'тренажёр' + {'а': '', 'ы': 'а', 'у': '', 'ой': 'ом', 'е': 'е', 'ах': 'ах'}[m.group(1)]),
    (r'\bМашин(а|ы|у|ой|е)\b', lambda m: 'Тренажёр' + {'а': '', 'ы': 'а', 'у': '', 'ой': 'ом', 'е': 'е'}[m.group(1)]),
    (r'\bприземист\w+ стойк\w+', 'силовой раме'),
    (r'\bзадниц\w+', 'таз'), (r'\bприклад\w*', 'таз'),
    (r'\bсвинцов(ой|ую|ая) ног', 'ведущ\\1 ног'), (r'ведущой', 'ведущей'), (r'ведущую', 'ведущую'),
    (r'\bзаперт\w*', 'зафиксированы'), (r'\bзаблокированн\w*', 'зафиксированной'),
    (r'\bподколенн\w+ сухожили\w+', 'бицепса бедра'),
    (r'\bквадроцикл\w*', 'квадрицепсы'), (r'\bквадр(ы|ов|ам)\b', 'квадрицепсы'),
    (r'\bловушк(и|ах|ам)\b', 'трапеции'),
    (r'\bдельтов\w+ мышц\w*', 'дельты'),
    (r'\bпресс-машин\w*', 'тренажёр'),
    (r'\bБарбелл\w*', 'Штанга'), (r'\bбарбелл\w*', 'штанга'),
    (r'\bгантель(?=\s+на каждой)', 'гантели'),
    (r'\bочистите\b', 'возьмите на грудь'), (r'\bОчистите\b', 'Возьмите на грудь'), (r'\bочистки\b', 'взятия на грудь'),
    (r'\bнажмите на него\b', 'выжмите её'), (r'\bНажмите на него\b', 'Выжмите её'), (r'\bнажмите\b', 'выжмите'), (r'\bНажмите\b', 'Выжмите'),
    (r'\bбар(а|у|ом|е)?\b', lambda m: 'гриф' + (m.group(1) or '')), (r'\bБар\b', 'Гриф'), (r'\bV-гриф', 'V-рукоят'), (r'V-рукоят(?![а-я])', 'V-рукоять'),
    (r'\bкаблук(и|ов|ами|ах)\b', 'пятк\\1'), (r'пяткиов', 'пяток'), (r'пяткиами', 'пятками'),
    (r'\bкоробк(а|и|у|ой|е)\b', 'тумб\\1'),
    (r'\bподтягивающую планку\b', 'перекладину'), (r'\b(опускать|поднимать|опустите|поднимите|опускайте|поднимайте) планку\b', '\\1 штангу'),
    (r'\bверевк(а|у|ой|и|е)\b', 'канат'), (r'\bсцеплени(е|ем)\b', 'хват'), (r'\bхватку\b', 'хват'),
    (r'\bво все времена\b', 'всё время'), (r'\bв любое время\b', 'всё время'),
    (r'\bсвою таз\b', 'таз'), (r'\bскамейк', 'скамь'), (r'скамье?ой', 'скамьёй'), (r'скамьа', 'скамья'), (r'скамьу', 'скамью'), (r'скамье', 'скамье'), (r'скамьи', 'скамьи'),
]
def fix(s):
    for a, b in FIX:
        s = re.sub(a, b, s)
    return s.strip()

out = []
for i, x in enumerate(src):
    eq = x.get('equipment') or 'none'
    out.append({
        'i': x['id'], 'n': names[i].strip(), 'e': x['name'], 'c': x.get('category'), 'q': eq,
        'm': x.get('primaryMuscles', []), 's': x.get('secondaryMuscles', []), 'l': x.get('level'),
        'k': x.get('mechanic'), 'f': x.get('force'),
        't': [fix(s) for s in raw.get(x['id'], [])], 'te': x.get('instructions', [])
    })
with open(os.path.join(OUT, 'exercises.js'), 'w') as f:
    f.write('/* База упражнений: free-exercise-db (Unlicense, github.com/yuhonas/free-exercise-db). Русские названия: SetchatkaSport. */\n')
    f.write('window.EX=' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')

foods = []
for line in open(os.path.join(D, 'foods_ru.tsv')):
    if line.startswith('#') or not line.strip(): continue
    c = line.rstrip('\n').split('\t')
    assert len(c) == 8, c
    foods.append([c[0], c[1], float(c[2]), float(c[3]), float(c[4]), float(c[5]), c[6], int(c[7])])
with open(os.path.join(OUT, 'foods.js'), 'w') as f:
    f.write('/* База продуктов SetchatkaSport: средние значения КБЖУ на 100 г. */\n')
    f.write('window.FOODS=' + json.dumps(foods, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('exercises', len(out), 'foods', len(foods))
