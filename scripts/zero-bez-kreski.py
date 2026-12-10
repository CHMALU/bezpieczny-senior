# Zero bez kreski w Atkinson Hyperlegible Next: krój przekreśla zero („77Ø0”), a w nim nie ma wariantu bez kreski.
# Nowe zero to kontury litery O ściśnięte w poziomie do szerokości starego zera (grubość kresek zostaje), z deltami osi
# wght przeskalowanymi tak samo i poprawką położenia przy skrajnych grubościach; to samo dla zera tabelarycznego
# (zero.tf, cyfry stałej szerokości). Zmienia tylko plik latin (zero U+0030 jest w nim, nie w latin-ext).
# Licencja OFL 1.1 bez zastrzeżonej nazwy pozwala na zmianę z zachowaniem nazwy.
# Uruchomienie (jednorazowo, wynik jest w repo): python3 -m venv /tmp/ft && /tmp/ft/bin/pip install fonttools brotli
#   /tmp/ft/bin/python scripts/zero-bez-kreski.py <oryginał-latin.woff2> shared/fonts/atkinson-hyperlegible-next-latin.woff2
# Oryginał: Google Fonts v7, plik latin (adres w shared/fonts.css), przed tą zmianą w historii gita.
import sys, copy
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.ttLib.tables._g_l_y_f import GlyphCoordinates

src, dst = sys.argv[1], sys.argv[2]
f = TTFont(src)
glyf, hmtx, gvar = f['glyf'], f['hmtx'], f['gvar']
for _n in ('O', 'zero', 'zero.tf'):
    gvar.variations[_n] = list(gvar.variations[_n])  # odczyt delt przed zmianą konturów

def bounds_at(wght, name):
    inst = instantiateVariableFont(TTFont(src), {'wght': wght})
    g = inst['glyf'][name]; g.recalcBounds(inst['glyf'])
    return g.xMin, g.xMax

def build(target):
    O = glyf['O']; O.recalcBounds(glyf)
    T = glyf[target]; T.recalcBounds(glyf)
    s = (T.xMax - T.xMin) / (O.xMax - O.xMin)
    off = T.xMin - O.xMin * s
    # korekta położenia przy skrajnych grubościach: lewa krawędź nowego zera = lewa krawędź starego
    corr = {}
    for w in (200, 800):
        oxmin, oxmax = bounds_at(w, 'O'); txmin, txmax = bounds_at(w, target)
        corr[w] = (txmin - (oxmin * s + off)) , ((txmax - txmin) - (oxmax - oxmin) * s)
    new = copy.deepcopy(O)
    new.coordinates = GlyphCoordinates([(round(x * s + off), y) for x, y in O.coordinates])
    new.recalcBounds(glyf)
    glyf[target] = new
    hmtx[target] = (hmtx[target][0], new.xMin)
    npts = len(O.coordinates)
    old_phantoms = {}
    for tv in gvar.variations.get(target, []):
        old_phantoms[tuple(sorted(tv.axes.items()))] = tv.coordinates[-4:]
    vars_ = []
    for tv in gvar.variations.get('O', []):
        tv = copy.deepcopy(tv)
        peak = tv.axes['wght'][1]
        w = 200 if peak < 0 else 800
        dx_shift, dw = corr[w]
        coords = []
        for i, d in enumerate(tv.coordinates[:npts]):
            if d is None: coords.append(None); continue
            x = O.coordinates[i][0]
            rel = (x - O.xMin) / (O.xMax - O.xMin)   # 0 lewa krawędź, 1 prawa
            coords.append((round(d[0] * s + dx_shift + dw * rel), d[1]))
        key = tuple(sorted(tv.axes.items()))
        coords += list(old_phantoms.get(key, [(0, 0)] * 4))
        tv.coordinates = coords
        vars_.append(tv)
    gvar.variations[target] = vars_
    print(target, 'scale', round(s, 3), 'corr', corr)

build('zero'); build('zero.tf')
f.flavor = 'woff2'
f.save(dst)
