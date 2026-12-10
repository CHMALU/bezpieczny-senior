# Zamazanie angielskich podpisów ze zrzutu pulpitu (polskie podpisy nakłada HTML, senior/screens/launcher.js).
# Każdy pas z podpisami wypełnia kawałek tła spod (albo znad) niego, z poprawką jasności w każdym wierszu według
# boków pasa na tej samej wysokości i miękką krawędzią. Czysty Python + Pillow.
# Użycie (oryginał z historii: git show daea28f:senior/assets/pulpit.jpg > /tmp/pulpit-oryginal.jpg):
#   python3 scripts/pulpit-bez-podpisow.py /tmp/pulpit-oryginal.jpg senior/assets/pulpit.jpg senior/assets/pulpit-tlo.jpg
import sys
from statistics import median
from PIL import Image, ImageFilter
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGB')
W, H = im.size
a = im.load()
out = im.copy()
o = out.load()
base = {1: 973, 2: 1268, 3: 1562, 4: 1857}
bands = [(293, 787, base[1] - 34, base[1] + 14, 50), (293, 787, base[2] - 34, base[2] + 14, 50),
         (43, 1037, base[3] - 34, base[3] + 14, 50), (43, 1037, base[4] - 34, base[4] + 14, 50),
         (108, 528, 546, 654, -110)]

def side(x0, x1, y):
    px = [a[x, y] for x in list(range(max(0, x0 - 40), x0 - 4)) + list(range(x1 + 4, min(W, x1 + 40)))]
    return [median(p[c] for p in px) for c in range(3)]

for x0, x1, y0, y1, dy in bands:
    pad = 8
    ys = list(range(y0 - pad, y1 + pad))
    offs = [[s - t for s, t in zip(side(x0, x1, y), side(x0, x1, y + dy))] for y in ys]
    smooth = []
    for i in range(len(offs)):
        win = offs[max(0, i - 4):i + 5]
        smooth.append([sum(w[c] for w in win) / len(win) for c in range(3)])
    mw, mh = x1 - x0 + 2 * pad, len(ys)
    mask = Image.new('L', (mw, mh), 0)
    mask.paste(255, (pad // 2, pad // 2, mw - pad // 2, mh - pad // 2))
    m = mask.filter(ImageFilter.GaussianBlur(3)).load()
    for j, y in enumerate(ys):
        for i in range(mw):
            x = x0 - pad + i
            k = m[i, j] / 255
            if k == 0:
                continue
            p = a[x, y + dy]
            q = o[x, y]
            o[x, y] = tuple(round(q[c] * (1 - k) + (p[c] + smooth[j][c]) * k) for c in range(3))
out.save(dst, quality=88, optimize=True, progressive=True)

# Tło pod zrzutem (pasy po bokach na szerszym albo niższym ekranie): ten sam zrzut mały, rozmyty i przyciemniony.
if len(sys.argv) > 3:
    from PIL import ImageEnhance
    small = out.resize((135, 293), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5))
    ImageEnhance.Brightness(small).enhance(0.6).save(sys.argv[3], quality=82, optimize=True)
