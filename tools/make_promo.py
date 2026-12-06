"""Промо-слайды «Формы» для Kwork / GitHub из скриншотов (forma/screenshots)."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SH = os.path.join(ROOT, 'docs', 'screens')
OUT = os.environ.get('PROMO_OUT') or os.path.join(ROOT, 'promo')
FONTS = os.path.join(ROOT, 'android', 'assets', 'www', 'fonts')
IMG = os.path.join(ROOT, 'android', 'assets', 'www', 'img')
os.makedirs(OUT, exist_ok=True)

W, H = 1320, 880
BG = (7, 6, 13)
CY, VI, PK = (34, 211, 238), (139, 92, 246), (236, 72, 153)


def font(kind, size, weight=None):
    weight = weight or (700 if kind == 'unbounded' else 600)
    out = {}
    for k, sub in (('cyr', 'cyrillic'), ('lat', 'latin')):
        f = ImageFont.truetype(os.path.join(FONTS, f'{kind}-{sub}.woff2'), size)
        try:
            f.set_variation_by_axes([weight])
        except Exception:
            pass
        out[k] = f
    return out


def is_cyr(ch):
    return '\u0400' <= ch <= '\u04ff'


def runs(text):
    out, cur, cy = [], '', None
    for ch in text:
        c = is_cyr(ch) if ch != ' ' else (cy if cy is not None else True)
        if cy is None or c == cy:
            cur += ch
        else:
            out.append((cur, cy)); cur = ch
        cy = c
    if cur:
        out.append((cur, cy))
    return out


def text_w(f, text):
    return sum(f['cyr' if c else 'lat'].getlength(t) for t, c in runs(text))


def draw_text(d, xy, text, f, fill):
    x, y = xy
    for t, c in runs(text):
        ff = f['cyr' if c else 'lat']
        d.text((x, y), t, font=ff, fill=fill)
        x += ff.getlength(t)
    return x


def grad_text(img, xy, text, f):
    """Текст с градиентом cy→vi→pk (как акцент на визитке)."""
    w = int(text_w(f, text)) + 4
    h = int(f['cyr'].size * 1.35)
    mask = Image.new('L', (w, h), 0)
    draw_text(ImageDraw.Draw(mask), (0, 0), text, f, 255)
    g = Image.new('RGB', (w, h))
    gd = ImageDraw.Draw(g)
    for i in range(w):
        t = i / max(1, w - 1)
        a, b, k = (CY, VI, t * 2) if t < .5 else (VI, PK, (t - .5) * 2)
        gd.line([(i, 0), (i, h)], fill=tuple(int(a[j] + (b[j] - a[j]) * k) for j in range(3)))
    img.paste(g, xy, mask)


def wrap(f, text, maxw):
    words, lines, cur = text.split(' '), [], ''
    for w_ in words:
        t = (cur + ' ' + w_).strip()
        if text_w(f, t) <= maxw:
            cur = t
        else:
            lines.append(cur); cur = w_
    if cur:
        lines.append(cur)
    return lines


def background():
    img = Image.new('RGB', (W, H), BG)
    glow = Image.new('RGB', (W, H), (0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((-200, -260, 520, 380), fill=(18, 70, 90))
    gd.ellipse((820, 420, 1560, 1160), fill=(80, 22, 70))
    gd.ellipse((560, -300, 1180, 260), fill=(48, 30, 100))
    glow = glow.filter(ImageFilter.GaussianBlur(160))
    img = Image.composite(glow, img, Image.new('L', (W, H), 190))
    # тонкая сетка, как на визитке
    d = ImageDraw.Draw(img, 'RGBA')
    for x in range(0, W, 44):
        d.line([(x, 0), (x, H)], fill=(255, 255, 255, 7))
    for y in range(0, H, 44):
        d.line([(0, y), (W, y)], fill=(255, 255, 255, 7))
    return img


def phone(path, h=660):
    sc = Image.open(path if os.path.exists(path) else path[:-4] + '.webp').convert('RGB')
    k = h / sc.height
    sc = sc.resize((int(sc.width * k), h), Image.LANCZOS)
    r = int(34 * k)
    m = Image.new('L', sc.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, sc.width - 1, sc.height - 1), r, fill=255)
    pad = 9
    body = Image.new('RGBA', (sc.width + pad * 2, sc.height + pad * 2), (0, 0, 0, 0))
    bd = ImageDraw.Draw(body)
    bd.rounded_rectangle((0, 0, body.width - 1, body.height - 1), r + pad, fill=(20, 18, 32, 255), outline=(255, 255, 255, 40), width=2)
    body.paste(sc, (pad, pad), m)
    return body


def put_phone(img, ph, x, y, glow=VI):
    sh = Image.new('RGBA', (ph.width + 160, ph.height + 160), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((80, 100, 80 + ph.width, 100 + ph.height), 50, fill=(0, 0, 0, 200))
    sh = sh.filter(ImageFilter.GaussianBlur(34))
    img.paste(sh, (x - 80, y - 80), sh)
    gl = Image.new('RGBA', (ph.width + 200, ph.height + 200), (0, 0, 0, 0))
    ImageDraw.Draw(gl).rounded_rectangle((100, 100, 100 + ph.width, 100 + ph.height), 50, outline=glow + (110,), width=6)
    gl = gl.filter(ImageFilter.GaussianBlur(22))
    img.paste(gl, (x - 100, y - 100), gl)
    img.paste(ph, (x, y), ph)


def chip(d, x, y, text, f, color):
    w = text_w(f, text) + 28
    d.rounded_rectangle((x, y, x + w, y + 38), 19, fill=color + (38,), outline=color + (120,), width=1)
    draw_text(d, (x + 14, y + 8), text, f, (235, 235, 245))
    return x + w + 10


def brand(img, d):
    ic = Image.open(os.path.join(IMG, 'icon.webp')).convert('RGBA').resize((52, 52), Image.LANCZOS)
    m = Image.new('L', (52, 52), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, 51, 51), 14, fill=255)
    img.paste(ic, (70, 64), m)
    draw_text(d, (136, 74), 'ФОРМА', font('unbounded', 26, 800), (240, 240, 250))
    draw_text(d, (W - 70 - text_w(font('manrope', 18), 'SetchatkaGlaza'), 80), 'SetchatkaGlaza', font('manrope', 18, 600), (150, 150, 175))


def slide(name, kicker, title_a, title_b, text, chips, shots, glow=(CY, VI, PK)):
    img = background()
    d = ImageDraw.Draw(img, 'RGBA')
    brand(img, d)
    fk, ft, fb, fc = font('manrope', 19, 800), font('unbounded', 46, 700), font('manrope', 22, 500), font('manrope', 17, 700)
    draw_text(d, (70, 196), kicker.upper(), fk, CY)
    y = 232
    for line in wrap(ft, title_a, 520):
        draw_text(d, (70, y), line, ft, (245, 245, 252)); y += 62
    for line in wrap(ft, title_b, 520):
        grad_text(img, (70, y), line, ft); y += 62
    y += 18
    for line in wrap(fb, text, 470):
        draw_text(d, (70, y), line, fb, (175, 175, 198)); y += 34
    y += 24
    x = 70
    for i, c in enumerate(chips):
        if x + text_w(fc, c) + 28 > 560:
            x = 70; y += 50
        x = chip(d, x, y, c, fc, (CY, VI, PK)[i % 3])
    # телефоны
    n = len(shots)
    if n == 1:
        ph = phone(os.path.join(SH, shots[0]), 700)
        put_phone(img, ph, 830, 110, glow[1])
    else:
        hs = [600, 668, 600] if n == 3 else [640, 640]
        xs = [700, 915, 1125] if n == 3 else [760, 1010]
        order = [0, 2, 1] if n == 3 else [0, 1]
        for i in order:
            ph = phone(os.path.join(SH, shots[i]), hs[i])
            x = xs[i] - ph.width // 2 + 60
            put_phone(img, ph, x, (H - ph.height) // 2 + 20, glow[i % 3])
    img.save(os.path.join(OUT, name), quality=92)
    print(name)


slide('01_cover.jpg', 'Android-приложение', 'Тренировки и питание', 'в одном месте',
      'Дневник тренировок, калории и БЖУ, графики силы и веса. Программа подбирается под цель, работает без интернета.',
      ['876 упражнений с фото', '269 продуктов + поиск', '12 программ', '21 достижение'],
      ['01_welcome.png', '02_today.png', '06_food.png'])
slide('02_workout.jpg', 'Дневник тренировок', 'Подход отмечается', 'одним касанием',
      'Вес и повторы подставляются из прошлого раза, таймер отдыха запускается сам, а приложение подсказывает, когда добавить вес.',
      ['Таймер отдыха', 'Автопрогрессия', 'Самочувствие', 'Комментарии'],
      ['03_workout.png', '05_done.png', '04_feel.png'])
slide('03_food.jpg', 'Питание', 'Калории и БЖУ', 'без лишних цифр',
      'Норма считается по формуле Миффлина-Сан Жеора. Продукты из своей базы и Open Food Facts, вода, свои рецепты и готовое меню под норму.',
      ['Кольца КБЖУ', 'Пример меню', 'Свои рецепты', 'Вода'],
      ['06_food.png', '12_menu.png', '11_food_water.png'])
slide('04_progress.jpg', 'Прогресс', 'Видно, как растёт', 'сила и форма',
      'Расчётный максимум по каждому упражнению, тоннаж, календарь тренировок, вес, замеры и фото прогресса.',
      ['Графики 1ПМ', 'Календарь', 'Замеры', 'Фото до/после'],
      ['08_exercise.png', '09_stats.png', '07_body.png'])
slide('05_onboarding.jpg', 'Старт за минуту', 'Программа под', 'вашу цель',
      'Цель, место и частота тренировок выбираются в начале. Приложение само считает нормы и подбирает одну из 12 программ.',
      ['Похудеть', 'Набрать массу', 'Сила', 'Здоровье'],
      ['00_goal.png', '01b_result.png', '15_programs.png'])
slide('06_motivation.jpg', 'Мотивация', 'Чтобы не бросить', 'через неделю',
      'Серии недель, 21 достижение с наградами, ежедневные подсказки и резервная копия, чтобы данные никогда не потерялись.',
      ['Серии', 'Достижения', 'Подсказки', 'Резервная копия'],
      ['14_achievements.png', '13_profile.png', '10_calendar.png'])
slide('07_base.jpg', 'Базы', 'Упражнения, продукты', 'и рецепты',
      '876 упражнений с фото и техникой на русском, 269 продуктов, онлайн-поиск в Open Food Facts, свои рецепты с расчётом КБЖУ.',
      ['Фильтр по мышцам', 'Техника', 'Рецепты', 'Видео тренеров'],
      ['17_exbase.png', '16_recipe.png', '18_videos.png'])
