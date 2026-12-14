"""Gera os quadros DEMONSTRATIVOS do site (desenho procedural, sem material de terceiros).

Só é preciso rodar de novo para recriar os placeholders:  python scripts/gerar-placeholders.py
Atenção: sobrescreve imagens com os mesmos nomes em src/content e src/assets.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
PROJECTS = ROOT / "src" / "content" / "projects"
EXPERIMENTS = ROOT / "src" / "content" / "experiments"
ASSETS = ROOT / "src" / "assets"


# ---------------------------------------------------------------- primitivas
def rgb(hex_):
    return np.array([int(hex_[i : i + 2], 16) for i in (0, 2, 4)], np.float32) / 255


class C:
    """Tela em ponto flutuante."""

    def __init__(self, w, h, seed):
        self.w, self.h = w, h
        self.rng = np.random.default_rng(seed)
        self.a = np.zeros((h, w, 3), np.float32)
        self.y, self.x = np.mgrid[0:h, 0:w].astype(np.float32)
        self.x /= w
        self.y /= h

    def vgrad(self, stops):
        pos = [p for p, _ in stops]
        cols = np.stack([rgb(c) for _, c in stops])
        for i in range(3):
            self.a[..., i] = np.interp(self.y, pos, cols[:, i])

    def noise(self, cx, cy, octaves=4):
        out = np.zeros((self.h, self.w), np.float32)
        amp, total = 1.0, 0.0
        for o in range(octaves):
            sw, sh = max(2, int(cx * 2**o)), max(2, int(cy * 2**o))
            small = Image.fromarray((self.rng.random((sh, sw)) * 255).astype(np.uint8))
            out += amp * np.asarray(small.resize((self.w, self.h), Image.BICUBIC), np.float32) / 255
            total += amp
            amp *= 0.5
        return out / total

    def paint(self, mask, color, opacity=1.0):
        m = (mask * opacity)[..., None]
        col = rgb(color) if isinstance(color, str) else color
        self.a = self.a * (1 - m) + col * m

    def add(self, mask, color, strength=1.0):
        col = rgb(color) if isinstance(color, str) else color
        self.a += mask[..., None] * col * strength

    def glow(self, cx, cy, r, color, strength=1.0):
        dx = (self.x - cx) * self.w / self.h
        dy = self.y - cy
        self.add(np.exp(-(dx * dx + dy * dy) / (r * r)), color, strength)

    def disc(self, cx, cy, r, soft=0.004):
        dx = (self.x - cx) * self.w / self.h
        dy = self.y - cy
        return np.clip((r - np.sqrt(dx * dx + dy * dy)) / soft + 0.5, 0, 1)

    def poly(self, pts, blur=0.0):
        s = 2
        im = Image.new("L", (self.w * s, self.h * s), 0)
        ImageDraw.Draw(im).polygon([(x * self.w * s, y * self.h * s) for x, y in pts], fill=255)
        im = im.resize((self.w, self.h), Image.LANCZOS)
        if blur:
            im = im.filter(ImageFilter.GaussianBlur(blur * self.h))
        return np.asarray(im, np.float32) / 255

    def shapes(self, fn, blur=0.0):
        s = 2
        im = Image.new("L", (self.w * s, self.h * s), 0)
        fn(ImageDraw.Draw(im), self.w * s, self.h * s)
        im = im.resize((self.w, self.h), Image.LANCZOS)
        if blur:
            im = im.filter(ImageFilter.GaussianBlur(blur * self.h))
        return np.asarray(im, np.float32) / 255

    def blur(self, arr, r):
        im = Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8))
        return np.asarray(im.filter(ImageFilter.GaussianBlur(r)), np.float32) / 255

    def finish(self, grain=0.035, vignette=0.55, halation=0.5):
        a = np.clip(self.a, 0, 1.6)
        hi = np.clip(a - 0.62, 0, 1)
        bloom = self.blur(np.clip(hi, 0, 1), self.h * 0.025)
        a = a + bloom * np.array([1.0, 0.55, 0.35], np.float32) * halation * 1.6
        a = a / (1 + np.clip(a - 0.8, 0, None) * 0.9)  # ombro de película
        d = np.sqrt((self.x - 0.5) ** 2 + (self.y - 0.5) ** 2)
        a *= (1 - vignette * np.clip((d - 0.25) / 0.5, 0, 1) ** 1.6)[..., None]
        g = self.rng.standard_normal((self.h, self.w)).astype(np.float32)
        a += (g * grain * (1.1 - a.mean(axis=2)))[..., None]
        a = a * 0.97 + 0.012
        return Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))


def save(img, path, q=88):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, quality=q, optimize=True, progressive=True)


def person(cv, x, feet, h, coat=True, blur=0.0):
    """Silhueta em pé. x/feet/h em frações da tela."""
    k = cv.h / cv.w

    def fn(d, W, H):
        def px(dx, dy):
            return ((x + dx * h * k) * W, (feet - dy * h) * H)

        d.ellipse([*px(-0.075, 1.0), *px(0.075, 0.84)], fill=255)
        hem = 0.30 if coat else 0.46
        d.polygon([px(-0.05, 0.85), px(0.05, 0.85), px(0.17, 0.78), px(0.15, 0.55), px(0.19 if coat else 0.11, hem),
                   px(-0.18 if coat else -0.11, hem), px(-0.15, 0.55), px(-0.17, 0.78)], fill=255)
        d.polygon([px(-0.11, hem + 0.02), px(-0.01, hem + 0.02), px(-0.04, 0), px(-0.11, 0)], fill=255)
        d.polygon([px(0.01, hem + 0.02), px(0.10, hem + 0.02), px(0.12, 0), px(0.05, 0)], fill=255)

    return cv.shapes(fn, blur)


# ---------------------------------------------------------------- cenas
def sea(w=1920, h=1080, seed=1, sun=0.66, hz=0.6, fig=0.24, scale=0.2):
    c = C(w, h, seed)
    c.vgrad([(0, "0d1420"), (0.3, "33304a"), (0.48, "a5524a"), (hz - 0.02, "f0a15c"), (hz, "c9764a"), (1, "0b0d12")])
    clouds = np.clip((c.noise(5, 22, 5) - 0.5) * 3.2, 0, 1) * np.clip((hz - c.y) / 0.2, 0, 1)
    c.paint(clouds, "2a2236", 0.65)
    c.glow(sun, hz - 0.09, 0.3, "ff8a3c", 0.55)
    c.add(c.disc(sun, hz - 0.085, 0.052), "ffe3b0", 1.1)

    def ridge(base, peaks, rough):
        xs = np.linspace(0, 1, 160)
        ys = np.full_like(xs, base)
        for px, ph, pw in peaks:
            ys -= ph * np.exp(-((np.abs(xs - px) / pw) ** 2.4))
        ys += (c.rng.random(160) - 0.5) * rough
        return c.poly([(0, hz), *zip(xs, np.minimum(ys, hz)), (1, hz)])

    c.paint(ridge(hz, [(0.1, 0.11, 0.1), (0.33, 0.05, 0.09)], 0.008), "4d2f42", 0.9)
    c.paint(ridge(hz, [(0.9, 0.2, 0.055), (0.97, 0.12, 0.08), (0.8, 0.07, 0.06)], 0.006), "20151f")
    water = (c.y > hz).astype(np.float32)
    depth = np.clip((c.y - hz) / (1 - hz), 0, 1)
    streak = c.noise(26, 190, 3)
    c.paint(water * np.clip((0.52 - streak) * 4, 0, 1), "07090f", 0.55)
    col = np.exp(-(((c.x - sun) / (0.02 + depth * 0.14)) ** 2))
    c.add(water * col * np.clip((streak - 0.47) * 7, 0, 1) * (1 - depth * 0.7), "ffc27a", 0.95)
    c.add(water * np.clip((streak - 0.62) * 6, 0, 1) * (1 - depth), "d9785a", 0.35)
    rock = c.poly([(0, 1), (0, 0.86), (0.08, 0.83), (0.17, 0.855), (0.25, 0.83), (0.31, 0.87), (0.4, 0.92), (0.46, 1)])
    c.paint(rock, "060507")
    if fig:
        m = person(c, fig, 0.848, scale)
        c.paint(m, "050406")
        edge = np.clip(m - np.roll(m, -3, axis=1), 0, 1)
        c.add(edge, "ff9a55", 0.8)
    return c.finish()


def city(w=1920, h=1080, seed=3, fig=0.62, scale=0.5):
    c = C(w, h, seed)
    c.vgrad([(0, "05080d"), (0.5, "0c1a22"), (0.68, "15242a"), (0.7, "090c10"), (1, "05060a")])
    r = c.rng

    def windows(d, W, H):
        for _ in range(420):
            x, y = r.random() * W, (0.08 + r.random() * 0.52) * H
            if 0.4 < x / W < 0.56:
                continue
            s = W * (0.004 + r.random() * 0.008)
            d.rectangle([x, y, x + s, y + s * 1.5], fill=int(60 + r.random() * 195))

    wm = c.shapes(windows, 0.004)
    tint = c.noise(6, 3, 2)
    c.add(wm * (tint > 0.5), "ffb45c", 0.75)
    c.add(wm * (tint <= 0.5), "5fd0c8", 0.5)
    for _ in range(90):
        side = r.random()
        cx = r.random() * 0.4 if side < 0.5 else 0.56 + r.random() * 0.44
        cy = 0.34 + r.random() * 0.33
        rad = 0.008 + r.random() ** 2 * 0.05
        color = ["ff8a3c", "ffd08a", "4cc9c0", "e8503a", "bfe6ff"][r.integers(5)]
        c.add(c.disc(cx, cy, rad, rad * 0.25), color, 0.12 + r.random() * 0.33)
    c.glow(0.49, 0.5, 0.2, "8fb8c0", 0.45)
    horizon = int(h * 0.69)
    below = h - horizon
    refl = c.a[horizon - below : horizon][::-1].copy()
    refl = np.asarray(
        Image.fromarray((np.clip(refl, 0, 1) * 255).astype(np.uint8))
        .resize((w, max(2, below // 14)), Image.BILINEAR)
        .resize((w, below), Image.BICUBIC),
        np.float32,
    ) / 255
    ripple = c.noise(8, 70, 3)[horizon:, :]
    c.a[horizon:] = c.a[horizon:] * 0.35 + refl * (0.35 + np.clip((ripple - 0.4) * 2.4, 0, 1.2))[..., None]
    if fig:
        m = person(c, fig, 0.93, scale)
        k = h / w

        def umbrella(d, W, H):
            top = 0.93 - scale * 1.14
            rx, ry = scale * 0.33 * k, scale * 0.17
            d.pieslice([(fig - rx) * W, top * H, (fig + rx) * W, (top + ry * 2) * H], 180, 360, fill=255)
            d.line([(fig * W, (top + ry) * H), (fig * W, (0.93 - scale * 0.62) * H)], fill=255, width=int(W * 0.003))

        m = np.clip(m + c.shapes(umbrella), 0, 1)
        c.paint(m, "040507")
        c.add(np.clip(m - np.roll(m, 4, axis=1), 0, 1), "5fd0c8", 0.75)
        c.add(np.clip(m - np.roll(m, -4, axis=1), 0, 1), "ff8a3c", 0.75)

    def rain(d, W, H):
        for _ in range(900):
            x, y = r.random() * W, r.random() * H
            ln = H * (0.01 + r.random() * 0.035)
            d.line([x, y, x - ln * 0.18, y + ln], fill=int(30 + r.random() * 90), width=2)

    c.add(c.shapes(rain), "cfe4ee", 0.32)
    return c.finish(vignette=0.65)


def room(w=1920, h=804, seed=5, wx=0.68, seated=True, hour="c98a55"):
    c = C(w, h, seed)
    c.vgrad([(0, "0b0908"), (0.72, "1c130e"), (0.73, "140d0a"), (1, "080605")])
    c.glow(wx + 0.08, 0.32, 0.5, hour, 0.22)
    win = c.poly([(wx, 0.08), (wx + 0.17, 0.08), (wx + 0.17, 0.58), (wx, 0.58)])
    c.paint(win, "ffe0ae")
    slats = ((np.sin(c.y * 150) > 0.35).astype(np.float32)) * win
    c.paint(slats, "4a2c1a", 0.82)
    frame = c.poly([(wx + 0.082, 0.08), (wx + 0.09, 0.08), (wx + 0.09, 0.58), (wx + 0.082, 0.58)])
    c.paint(frame, "120c09")
    dust = 0.6 + c.noise(14, 8, 4) * 0.8
    stripes = 0.65 + 0.35 * np.clip(np.sin((c.y * 2.3 + c.x * 1.4) * 34) * 2, -1, 1)
    beam = c.poly([(wx, 0.1), (wx + 0.17, 0.56), (wx - 0.2, 0.98), (wx - 0.46, 0.8)], 0.02)
    c.add(beam * dust * stripes, hour, 0.3)
    floor = c.poly([(wx - 0.3, 0.77), (wx - 0.08, 0.77), (wx - 0.24, 0.97), (wx - 0.5, 0.97)], 0.008)
    c.add(floor * stripes, "ffb870", 0.42)
    table = c.poly([(0.06, 0.66), (0.24, 0.66), (0.24, 0.685), (0.215, 0.685), (0.215, 0.9), (0.205, 0.9),
                    (0.205, 0.685), (0.095, 0.685), (0.095, 0.9), (0.085, 0.9), (0.085, 0.685), (0.06, 0.685)])
    c.paint(table, "070504")
    c.glow(0.13, 0.585, 0.07, "ff7a2e", 0.8)
    c.paint(c.poly([(0.108, 0.53), (0.152, 0.53), (0.162, 0.6), (0.098, 0.6)]), "ffbd73", 0.92)
    c.paint(c.poly([(0.128, 0.6), (0.132, 0.6), (0.132, 0.66), (0.128, 0.66)]), "070504")
    if seated:
        x, k = wx - 0.27, h / w

        def fn(d, W, H):
            def p(dx, y):
                return ((x + dx * k) * W, y * H)

            d.ellipse([*p(-0.045, 0.37), *p(0.045, 0.47)], fill=255)
            d.polygon([p(-0.03, 0.47), p(0.035, 0.47), p(0.095, 0.52), p(0.06, 0.7), p(-0.085, 0.71), p(-0.08, 0.52)], fill=255)
            d.polygon([p(-0.08, 0.66), p(0.2, 0.67), p(0.215, 0.93), p(0.165, 0.93), p(0.14, 0.73), p(-0.08, 0.74)], fill=255)
            d.polygon([p(-0.11, 0.53), p(-0.085, 0.53), p(-0.085, 0.93), p(-0.11, 0.93)], fill=255)
            d.polygon([p(-0.11, 0.73), p(0.1, 0.73), p(0.1, 0.755), p(-0.11, 0.755)], fill=255)

        m = c.shapes(fn)
        c.paint(m, "060403")
        c.add(np.clip(m - np.roll(m, -4, axis=1), 0, 1), "ffbe7a", 0.9)
    return c.finish(vignette=0.6)


def dunes(w=1920, h=1080, seed=7, sx=0.33, fig=0.7, scale=0.13, shift=0.0):
    c = C(w, h, seed)
    c.vgrad([(0, "3b2a3c"), (0.35, "b0573f"), (0.6, "f2a860"), (1, "f6c583")])
    c.glow(sx, 0.4, 0.34, "ffb057", 0.45)
    c.add(c.disc(sx, 0.4, 0.14, 0.003), "ffd9a0", 0.85)
    xs = np.linspace(0, 1, 220)
    layers = [(0.6, 0.05, "8d4632", "a75a3a"), (0.68, 0.08, "65301f", "c06a3a"),
              (0.8, 0.09, "3a1a14", "9a4a28"), (0.93, 0.07, "170b0a", "4a2015")]
    for i, (base, amp, shade, lit) in enumerate(layers):
        ph = c.rng.random() * 6 + shift * (i + 1)
        ys = base + amp * (np.sin(xs * (3.2 + i) + ph) * 0.65 + np.sin(xs * (7 + i * 2) + ph * 2) * 0.22)
        m = c.poly([*zip(xs, ys), (1, 1), (0, 1)])
        line = np.interp(c.x, xs, ys)
        slope = np.interp(c.x, xs, np.gradient(ys) / np.gradient(xs))
        face = np.clip(slope * 5, 0, 1) * np.exp(-(c.y - line).clip(0) * 9)
        c.paint(m, shade)
        c.paint(m * face, lit, 0.95)
        c.paint(m * np.clip((c.noise(3, 140, 2) - 0.55) * 4, 0, 1), lit, 0.13)
        if i == 1 and fig:
            fy = float(np.interp(fig, xs, ys)) + 0.006
            p = person(c, fig, fy, scale)
            sh = c.poly([(fig - 0.004, fy), (fig + 0.006, fy), (fig + 0.13, fy + 0.085), (fig + 0.115, fy + 0.09)], 0.003)
            c.paint(sh, "2a100c", 0.7)
            c.paint(p, "170807")
    haze = np.exp(-(((c.y - 0.6) / 0.07) ** 2))
    c.paint(haze, "f0a36a", 0.22)
    return c.finish(vignette=0.45, halation=0.35)


def product(w=1600, h=2000, seed=9, cx=0.5, size=1.0, liquid="c46a1e", accent="ff9b45"):
    c = C(w, h, seed)
    c.vgrad([(0, "0a0807"), (0.66, "2a1a10"), (0.665, "120c08"), (1, "050403")])
    c.glow(cx, 0.42, 0.3 * size, accent, 0.42)
    k = h / w
    bw, bh, base = 0.19 * size * k, 0.34 * size, 0.76
    top = base - bh

    def body(d, W, H):
        d.rounded_rectangle([(cx - bw) * W, top * H, (cx + bw) * W, base * H], radius=int(W * 0.06 * size), fill=255)

    def neck(d, W, H):
        d.rectangle([(cx - bw * 0.32) * W, (top - bh * 0.13) * H, (cx + bw * 0.32) * W, (top + 0.01) * H], fill=255)

    def cap(d, W, H):
        d.rounded_rectangle([(cx - bw * 0.52) * W, (top - bh * 0.34) * H, (cx + bw * 0.52) * W, (top - bh * 0.12) * H],
                            radius=int(W * 0.012), fill=255)

    refl = c.shapes(body) [::-1]
    refl = np.roll(refl, int((2 * base - 1) * h), axis=0) * (c.y > base)
    c.paint(refl * np.exp(-(c.y - base).clip(0) * 11), liquid, 0.5)
    m = c.shapes(body)
    c.paint(m, "1d100a", 0.93)
    fill = m * np.clip((c.y - (top + bh * 0.2)) * 200, 0, 1)
    across = np.clip(1 - np.abs((c.x - cx) / bw), 0, 1)
    c.paint(fill * (0.35 + 0.65 * across**0.7), liquid, 0.92)
    c.add(fill * np.exp(-(((c.x - cx) / (bw * 0.5)) ** 2 + ((c.y - (base - bh * 0.25)) / 0.07) ** 2)), accent, 0.55)
    for off, wdt, s in ((-0.86, 0.045, 0.85), (-0.68, 0.11, 0.18), (0.9, 0.028, 0.55)):
        c.add(m * np.exp(-(((c.x - cx - bw * off) / (bw * wdt)) ** 2)), "ffe4c4", s)
    n = c.shapes(neck)
    c.paint(n, "2a1c14", 0.9)
    c.add(n * np.exp(-(((c.x - cx + bw * 0.22) / (bw * 0.05)) ** 2)), "ffe4c4", 0.6)
    cp = c.shapes(cap)
    c.paint(cp, "15110e")
    c.add(cp * (0.5 + 0.5 * np.sin((c.x - cx) / bw * 9)) ** 6, "ffd29a", 0.5)
    label = c.poly([(cx - bw * 0.55, top + bh * 0.47), (cx + bw * 0.55, top + bh * 0.47),
                    (cx + bw * 0.55, top + bh * 0.474), (cx - bw * 0.55, top + bh * 0.474)])
    c.add(label, "ffe9cc", 0.8)
    for _ in range(70):
        px, py, rr = c.rng.random(), c.rng.random() * 0.8, 0.0015 + c.rng.random() ** 3 * 0.012
        c.add(c.disc(px, py, rr, rr * 0.35), "ffd2a0", 0.1 + c.rng.random() * 0.4)
    return c.finish(vignette=0.6)


def forest(w=1920, h=1080, seed=11, lamp=0.58):
    c = C(w, h, seed)
    c.vgrad([(0, "9db3a4"), (0.5, "6f8a7c"), (1, "22332c")])
    c.glow(0.72, 0.05, 0.5, "f1e6bf", 0.5)
    r = c.rng
    for depth, (color, n, wd) in enumerate([("4f6b60", 26, 0.006), ("35504a", 17, 0.012), ("1a2c28", 10, 0.022), ("07100f", 6, 0.04)]):
        def trunks(d, W, H, n=n, wd=wd):
            for i in range(n):
                x = (i + r.random()) / n
                if wd > 0.02 and 0.42 < x < 0.74:
                    continue
                t = wd * (0.5 + r.random())
                lean = (r.random() - 0.5) * 0.03
                d.polygon([((x + lean - t * 0.3) * W, 0), ((x + lean + t * 0.3) * W, 0), ((x + t * 0.6) * W, H), ((x - t * 0.6) * W, H)], fill=255)
                for _ in range(3):
                    y, s = r.random() * 0.6, 1 if r.random() < 0.5 else -1
                    d.line([(x * W, y * H), ((x + s * (0.03 + r.random() * 0.07)) * W, (y - 0.04 - r.random() * 0.09) * H)],
                           fill=255, width=max(2, int(t * W * 0.14)))

        c.paint(c.shapes(trunks, 0.0035 if depth == 0 else 0.0), color)
        fog = np.clip(c.noise(4, 7, 4) * 1.5 - 0.35, 0, 1) * np.clip((c.y - 0.45) * 2.2, 0, 1)
        c.paint(fog, "8ba597", 0.5 - depth * 0.1)
    ray = c.poly([(0.66, 0), (0.8, 0), (0.5, 1), (0.28, 1)], 0.04)
    c.add(ray * (0.5 + c.noise(30, 3, 2)), "e9dca8", 0.15)
    m = person(c, lamp, 0.9, 0.27)
    c.paint(m, "040908")
    c.glow(lamp + 0.028, 0.77, 0.14, "ffa243", 0.5)
    c.add(c.disc(lamp + 0.028, 0.77, 0.011, 0.004), "ffe2a8", 1.2)
    for _ in range(60):
        px, py = lamp + (r.random() - 0.5) * 0.5, 0.35 + r.random() * 0.55
        c.add(c.disc(px, py, 0.0016, 0.001), "ffd58a", 0.3 + r.random() * 0.7)
    return c.finish(vignette=0.6)


def corridor(w=1920, h=1080, seed=13, vx=0.5, vy=0.46):
    c = C(w, h, seed)
    c.vgrad([(0, "0a0d0c"), (1, "060807")])
    c.glow(vx, vy, 0.17, "bfeadc", 0.85)
    for i in range(11, 0, -1):
        s = 0.62 * 0.76 ** (11 - i)
        x0, x1, y0, y1 = vx - s * 1.05, vx + s * 1.05, vy - s * 1.1, vy + s * 1.15
        t = s * 0.03
        outer = c.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)])
        inner = c.poly([(x0 + t, y0 + t), (x1 - t, y0 + t), (x1 - t, y1 - t), (x0 + t, y1 - t)])
        c.paint(outer - inner, "0c1211", 0.9)
        lamp = c.poly([(vx - s * 0.5, y0 + t), (vx + s * 0.5, y0 + t), (vx + s * 0.5, y0 + t * 1.9), (vx - s * 0.5, y0 + t * 1.9)])
        c.add(lamp, "d8fff0", 0.9)
        c.add(c.blur(lamp, h * 0.02), "8fe0c8", 0.8)
    floor = (c.y > vy) * np.exp(-(((c.x - vx) / (0.02 + (c.y - vy) * 0.3)) ** 2))
    c.add(floor * (0.5 + c.noise(6, 60, 3)), "9fd8c4", 0.2)
    m = person(c, vx + 0.01, vy + 0.3, 0.33)
    c.paint(m, "030505")
    c.add(np.clip(m - np.roll(m, 3, axis=1), 0, 1), "ff6a3c", 0.7)
    return c.finish(vignette=0.7)


def portrait(w=1200, h=1500, seed=15, left="ff6a30", right="3fb6b0", bg="14100f"):
    c = C(w, h, seed)
    c.vgrad([(0, bg), (1, "060505")])
    c.glow(0.3, 0.32, 0.34, left, 0.3)
    c.glow(0.76, 0.5, 0.3, right, 0.2)

    def fn(d, W, H):
        def p(x, y):
            return (x * W, y * H)

        d.ellipse([*p(0.31, 0.17), *p(0.69, 0.57)], fill=255)
        d.polygon([p(0.42, 0.5), p(0.58, 0.5), p(0.6, 0.66), p(0.4, 0.66)], fill=255)
        d.polygon([p(0.4, 0.63), p(0.6, 0.63), p(0.72, 0.69), p(0.9, 0.76), p(0.98, 1), p(0.02, 1), p(0.1, 0.76), p(0.28, 0.69)], fill=255)

    m = c.shapes(fn, 0.0025)
    c.paint(m, "0a0807")
    soft = c.blur(m, h * 0.022)
    lrim = m * np.clip(1 - np.roll(soft, int(w * 0.045), axis=1), 0, 1)
    rrim = m * np.clip(1 - np.roll(soft, -int(w * 0.03), axis=1), 0, 1)
    c.add(lrim**1.4, left, 0.95)
    c.add(rrim**1.6, right, 0.6)
    c.paint(m * np.clip(c.noise(40, 50, 3) - 0.55, 0, 1), "2a1a14", 0.5)
    return c.finish(vignette=0.5)


def flow(w=1600, h=1600, seed=17):
    c = C(w, h, seed)
    c.vgrad([(0, "08080a"), (1, "0d0a09")])
    a, b = c.noise(3, 3, 4), c.noise(3, 3, 4)
    wx, wy = c.x + (a - 0.5) * 0.9, c.y + (b - 0.5) * 0.9
    bands = np.abs(np.sin((wx * 1.7 + wy) * 38)) ** 14
    fade = np.exp(-(((c.x - 0.5) ** 2 + (c.y - 0.5) ** 2) / 0.12))
    c.add(bands * fade, "ff7a3c", 0.95)
    c.add(np.abs(np.sin((wy * 1.4 - wx) * 24)) ** 30 * fade, "7fd8d0", 0.6)
    return c.finish()


def caustics(w=1920, h=1080, seed=19):
    c = C(w, h, seed)
    c.vgrad([(0, "0f3b44"), (1, "041318")])
    a, b = c.noise(7, 5, 3), c.noise(7, 5, 3)
    net = np.clip(1 - np.abs(a - b) * 9, 0, 1) ** 3
    c.add(net * np.clip(1.15 - c.y, 0, 1), "c9fff2", 0.75)
    c.glow(0.3, 0.0, 0.6, "8fe8d8", 0.25)
    ray = c.poly([(0.22, 0), (0.34, 0), (0.62, 1), (0.34, 1)], 0.05)
    c.add(ray, "bfeee0", 0.14)
    return c.finish()


def reference(img):
    """Versão 'referência': traço de composição sobre papel escuro, com terços."""
    g = img.convert("L").filter(ImageFilter.GaussianBlur(2))
    a = np.asarray(g, np.float32) / 255
    gy, gx = np.gradient(a)
    edge = np.clip(np.sqrt(gx * gx + gy * gy) * 22, 0, 1)
    flat = np.round(a * 3) / 3
    base = 0.09 + flat * 0.3
    out = np.clip(base + edge * 0.65, 0, 1)
    out = np.stack([out * 1.0, out * 0.97, out * 0.92], axis=2)
    im = Image.fromarray((out * 255).astype(np.uint8))
    d = ImageDraw.Draw(im)
    W, H = im.size
    for i in (1, 2):
        d.line([(W * i / 3, 0), (W * i / 3, H)], fill=(255, 90, 46), width=2)
        d.line([(0, H * i / 3), (W, H * i / 3)], fill=(255, 90, 46), width=2)
    return im


def sheet(frames, cols, gap=16):
    w, h = frames[0].size
    rows = (len(frames) + cols - 1) // cols
    out = Image.new("RGB", (cols * w + (cols + 1) * gap, rows * h + (rows + 1) * gap), (10, 9, 8))
    for i, f in enumerate(frames):
        out.paste(f, (gap + (i % cols) * (w + gap), gap + (i // cols) * (h + gap)))
    return out


# ---------------------------------------------------------------- saída
def main():
    def project(slug, cover, gallery, ref=False):
        d = PROJECTS / slug
        save(cover, d / "capa.jpg")
        for i, g in enumerate(gallery, 1):
            save(g, d / f"{i:02d}.jpg")
        if ref:
            save(reference(cover), d / "referencia.jpg")
        print("projeto", slug)

    project("mare-alta", sea(), [sea(seed=2, sun=0.3, fig=0), sea(seed=4, sun=0.55, fig=0.2, scale=0.34),
                                 sea(w=1920, h=804, seed=6, sun=0.78, hz=0.66, fig=0)], ref=True)
    project("depois-da-chuva", city(), [city(seed=8, fig=0.35, scale=0.68), city(seed=10, fig=0), city(w=1920, h=804, seed=12, fig=0.5)])
    project("a-sala-das-cinco", room(), [room(seed=21, wx=0.55), room(seed=22, seated=False, hour="d9a06a"),
                                         room(seed=23, wx=0.72, hour="7fa8c0")], ref=True)
    project("travessia", dunes(), [dunes(seed=24, sx=0.68, fig=0.3, scale=0.2, shift=1.3), dunes(seed=25, sx=0.5, fig=0, shift=2.6),
                                   dunes(w=1920, h=804, seed=26, sx=0.2, fig=0.55, shift=4.0)])
    project("ambar", product(), [product(seed=27, size=1.45, cx=0.56), product(seed=28, size=0.75, cx=0.36),
                                 product(seed=29, liquid="8a2418", accent="ff5a3c")])
    project("vigilia", forest(), [forest(seed=30, lamp=0.45), forest(seed=31, lamp=0.66)])

    exp = EXPERIMENTS
    lights = [("ff6a30", "3fb6b0", "14100f"), ("ffd9a0", "7a3a2a", "1a1208"), ("8fd0ff", "2a3a7a", "0a0f18"), ("ff3a4a", "ffb070", "170a0c")]
    frames = [portrait(600, 750, 15, *l) for l in lights]
    save(sheet(frames, 4), exp / "uma-personagem-quatro-luzes" / "capa.jpg")
    save(corridor(), exp / "linha-um" / "capa.jpg")
    save(flow(), exp / "latente" / "capa.jpg")
    save(caustics(), exp / "luz-na-agua" / "capa.jpg")
    save(reference(dunes(w=1600, h=1200, seed=33, fig=0.6)), exp / "mapa-de-composicao" / "capa.jpg")
    base = sea(w=640, h=800, seed=34, fig=0.3, scale=0.3)
    rng = np.random.default_rng(1)
    steps = []
    for t in (1.0, 0.7, 0.4, 0.0):
        a = np.asarray(base.filter(ImageFilter.GaussianBlur(t * 26)), np.float32) / 255
        n = rng.random(a.shape).astype(np.float32)
        steps.append(Image.fromarray((np.clip(a * (1 - t * 0.8) + n * t * 0.8, 0, 1) * 255).astype(np.uint8)))
    save(sheet(steps, 2), exp / "do-ruido" / "capa.jpg")
    print("experimentos ok")

    save(portrait(), ASSETS / "retrato.jpg")
    og = sea(w=1200, h=630, seed=1)
    save(og, ROOT / "public" / "og.jpg", 85)


if __name__ == "__main__":
    main()
