"""Иконка SetchatkaSport: логотип-глаз SetchatkaGlaza внутри градиентного «кольца активности».
Запуск: python3 tools/make_icon.py  -> res/mipmap-*/ic_fg.png, ic_launcher.png, assets/www/img/icon.webp, img/eye.svg"""
import math, os, re
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AND = os.path.join(ROOT, 'android')
SITE = '/home/user/vizitka/site/index.html'
html = open(SITE, encoding='utf-8').read()
i = html.find('class="eye-big"'); svg = html[html.rfind('<svg', 0, i):html.find('</svg>', i) + 6]
LIDS = re.search(r'class="lids" d="([^"]+)"', svg).group(1)
IRIS = re.search(r'evenodd" d="([^"]+)"', svg).group(1)
# чистый svg логотипа для приложения
open(os.path.join(AND, 'assets/www/img/eye.svg'), 'w').write(
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 617 356"><path fill="#fff" d="{LIDS}"/><path fill="#fff" fill-rule="evenodd" d="{IRIS}"/></svg>')


def subpaths(d):
    toks = re.findall(r'[MCLZ]|-?\d+\.?\d*', d)
    out, cur, i, cmd, pos = [], [], 0, None, (0, 0)
    while i < len(toks):
        t = toks[i]
        if t in 'MCLZ': cmd = t; i += 1
        if cmd == 'Z':
            if cur: out.append(cur); cur = []
            continue
        if cmd == 'M':
            pos = (float(toks[i]), float(toks[i + 1])); i += 2
            if cur: out.append(cur)
            cur = [pos]; cmd = 'L'
        elif cmd == 'L':
            pos = (float(toks[i]), float(toks[i + 1])); i += 2; cur.append(pos)
        elif cmd == 'C':
            p = [float(x) for x in toks[i:i + 6]]; i += 6
            x0, y0 = pos
            for s in range(1, 13):
                u = s / 12; a = (1 - u) ** 3; b = 3 * (1 - u) ** 2 * u; c = 3 * (1 - u) * u * u; e = u ** 3
                cur.append((a * x0 + b * p[0] + c * p[2] + e * p[4], a * y0 + b * p[1] + c * p[3] + e * p[5]))
            pos = (p[4], p[5])
    if cur: out.append(cur)
    return out


def eye_mask(W, H, cx, cy, width):
    """Маска глаза шириной width с центром cx,cy; заливка even-odd через XOR."""
    vb_x, vb_y, vb_w, vb_h = -20, -20, 617, 356
    s = width / 577.0  # реальная ширина рисунка ~ 3.5..574
    ox, oy = cx - (3.5 + 574) / 2 * s, cy - (3.7 + 312.7) / 2 * s
    m = Image.new('L', (W, H), 0)
    for d in (LIDS, IRIS):
        for sp in subpaths(d):
            t = Image.new('L', (W, H), 0)
            ImageDraw.Draw(t).polygon([(ox + x * s, oy + y * s) for x, y in sp], fill=255)
            m = ImageChops.logical_xor(m.convert('1'), t.convert('1')).convert('L') if False else ImageChops.difference(m, t)
    return m


ARC = 0.84


def grad_ring(N, r_out, r_in):
    """Кольцо с конусным градиентом cyan -> violet -> pink."""
    stops = [(0, (34, 211, 238)), (0.5, (139, 92, 246)), (1, (236, 72, 153))]
    img = Image.new('RGBA', (N, N), (0, 0, 0, 0)); px = img.load(); c = N / 2
    for y in range(N):
        for x in range(N):
            r = math.hypot(x - c, y - c)
            if r_in <= r <= r_out:
                a = ((math.atan2(x - c, -(y - c)) / (2 * math.pi)) % 1) / ARC
                if a > 1: continue
                for k in range(len(stops) - 1):
                    if stops[k][0] <= a <= stops[k + 1][0]:
                        u = (a - stops[k][0]) / (stops[k + 1][0] - stops[k][0])
                        col = tuple(int(stops[k][1][j] * (1 - u) + stops[k + 1][1][j] * u) for j in range(3)); break
                px[x, y] = col + (255,)
    # скруглённые концы дуги
    d = ImageDraw.Draw(img); rm = (r_out + r_in) / 2; w = (r_out - r_in) / 2
    for ang, col in ((0, stops[0][1]), (ARC, stops[-1][1])):
        t = ang * 2 * math.pi; x, y = c + rm * math.sin(t), c - rm * math.cos(t)
        d.ellipse([x - w, y - w, x + w, y + w], fill=col + (255,))
    return img


def render(N, full_bg):
    S = 4; M = N * S  # суперсэмплинг
    base = Image.new('RGBA', (M, M), (7, 6, 13, 255) if full_bg else (0, 0, 0, 0))
    if full_bg:  # мягкое свечение фона
        glow = Image.new('RGBA', (M, M), (0, 0, 0, 0)); g = ImageDraw.Draw(glow)
        g.ellipse([M * .12, M * .10, M * .88, M * .86], fill=(139, 92, 246, 90))
        g.ellipse([M * .35, M * .45, M * .95, M * .98], fill=(236, 72, 153, 70))
        base = Image.alpha_composite(base, glow.filter(ImageFilter.GaussianBlur(M * .12)))
    # адаптивная иконка: безопасная зона 66% (полный холст 108dp)
    scale = 0.62 if not full_bg else 0.86
    R = M * scale / 2
    ring = grad_ring(M // 4, (M // 4) * scale / 2, (M // 4) * scale / 2 * 0.86).resize((M, M), Image.LANCZOS)
    rg = ring.filter(ImageFilter.GaussianBlur(M * .025))
    base = Image.alpha_composite(base, rg); base = Image.alpha_composite(base, ring)
    em = eye_mask(M, M, M / 2, M / 2 + R * 0.02, R * 1.38)
    sh = Image.new('RGBA', (M, M), (236, 72, 153, 0)); sh.putalpha(em.filter(ImageFilter.GaussianBlur(M * .03)).point(lambda v: int(v * .75)))
    base = Image.alpha_composite(base, sh)
    white = Image.new('RGBA', (M, M), (255, 255, 255, 0)); white.putalpha(em)
    base = Image.alpha_composite(base, white)
    return base.resize((N, N), Image.LANCZOS)


if __name__ == '__main__':
    dens = {'mdpi': (108, 48), 'hdpi': (162, 72), 'xhdpi': (216, 96), 'xxhdpi': (324, 144), 'xxxhdpi': (432, 192)}
    fg_big = render(432, False)
    full_big = render(512, True)
    for k, (fg, ic) in dens.items():
        d = os.path.join(AND, 'res', 'mipmap-' + k)
        fg_big.resize((fg, fg), Image.LANCZOS).save(os.path.join(d, 'ic_fg.png'))
        # легаси-иконка: скруглённый квадрат
        im = full_big.resize((ic, ic), Image.LANCZOS)
        mask = Image.new('L', (ic * 4, ic * 4), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, ic * 4 - 1, ic * 4 - 1], radius=ic * 4 * .22, fill=255)
        im.putalpha(mask.resize((ic, ic), Image.LANCZOS)); im.save(os.path.join(d, 'ic_launcher.png'))
    full_big.resize((256, 256), Image.LANCZOS).convert('RGB').save(os.path.join(AND, 'assets/www/img/icon.webp'), 'WEBP', quality=90)
    full_big.save(os.path.join(ROOT, 'docs', 'icon_512.png'))
    print('ok')
