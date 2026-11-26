"""
gerar_mapa_svg.py — desenha um mapa esquemático (SVG) dos 6 pontos, em escala,
para a documentação. Usa dados/pontos.json.

Uso:  python3 ferramentas/gerar_mapa_svg.py
Saída: docs/img/mapa-pontos.svg
"""
import json
import math
import os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
dados = json.load(open(os.path.join(RAIZ, "dados", "pontos.json"), encoding="utf-8"))
pts = dados["pontos"]
SIM = {"id": "Você", "nome": "Ponto de filmagem sugerido", "lat": -23.21505, "lon": -46.89060}

lat0 = sum(p["lat"] for p in pts) / len(pts)
lon0 = sum(p["lon"] for p in pts) / len(pts)
R = 6371008.8


def xy(p):
    x = math.radians(p["lon"] - lon0) * R * math.cos(math.radians(lat0))
    y = math.radians(p["lat"] - lat0) * R
    return x, y


todos = pts + [SIM]
xs, ys = zip(*(xy(p) for p in todos))
W, H, M = 760, 560, 70
esc = min((W - 2 * M) / (max(xs) - min(xs)), (H - 2 * M) / (max(ys) - min(ys)))
cx, cy = (max(xs) + min(xs)) / 2, (max(ys) + min(ys)) / 2


def tela(p):
    x, y = xy(p)
    return W / 2 + (x - cx) * esc, H / 2 - (y - cy) * esc


s = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" font-family="Helvetica, Arial, sans-serif">',
     f'<rect width="{W}" height="{H}" fill="#f5f5f0"/>']
# grade de 50 m
passo = 50 * esc
for i in range(-10, 11):
    s.append(f'<line x1="{W/2 + i*passo:.1f}" y1="0" x2="{W/2 + i*passo:.1f}" y2="{H}" stroke="#e2e0d4"/>')
    s.append(f'<line x1="0" y1="{H/2 + i*passo:.1f}" x2="{W}" y2="{H/2 + i*passo:.1f}" stroke="#e2e0d4"/>')
# linhas do ponto de filmagem até cada prédio
sx, sy = tela(SIM)
for p in pts:
    x, y = tela(p)
    s.append(f'<line x1="{sx:.1f}" y1="{sy:.1f}" x2="{x:.1f}" y2="{y:.1f}" stroke="#9ca3af" stroke-dasharray="4 4"/>')
# par mais próximo
md = dados["menorDistancia"]
a = tela(next(p for p in pts if p["id"] == md["de"]))
b = tela(next(p for p in pts if p["id"] == md["para"]))
s.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="#d7263d" stroke-width="2.5"/>')
s.append(f'<text x="{(a[0]+b[0])/2 - 8:.1f}" y="{(a[1]+b[1])/2 + 4:.1f}" font-size="13" fill="#d7263d" text-anchor="end" font-weight="700">{md["metros"]:.0f} m</text>')
# pontos
for p in pts:
    x, y = tela(p)
    s.append(f'<path transform="translate({x:.1f},{y:.1f})" d="M0 0 C-4 -8 -11 -12 -11 -20 A11 11 0 1 1 11 -20 C11 -12 4 -8 0 0Z" fill="#d7263d" stroke="#fff" stroke-width="1.5"/>')
    s.append(f'<circle cx="{x:.1f}" cy="{y-20:.1f}" r="4" fill="#fff"/>')
    s.append(f'<text x="{x+14:.1f}" y="{y-22:.1f}" font-size="15" font-weight="700" fill="#111827">{p["nome"]}</text>')
    s.append(f'<text x="{x+14:.1f}" y="{y-6:.1f}" font-size="12" fill="#6b7280">terreno {p["altitudeTerreno"]} m</text>')
s.append(f'<circle cx="{sx:.1f}" cy="{sy:.1f}" r="11" fill="#c6f655" stroke="#111827" stroke-width="2.5"/>')
s.append(f'<text x="{sx:.1f}" y="{sy-18:.1f}" font-size="12" text-anchor="middle" fill="#111827" font-weight="700">ponto de filmagem</text>')
# norte e escala
s.append(f'<g transform="translate({W-50},60)"><path d="M0 -26 L10 10 L0 4 L-10 10Z" fill="#111827"/><text y="30" text-anchor="middle" font-size="14" font-weight="700">N</text></g>')
s.append(f'<g transform="translate(30,{H-30})"><rect width="{passo:.1f}" height="6" fill="#111827"/><text y="-8" font-size="12">50 m</text></g>')
s.append('<text x="30" y="28" font-size="12" fill="#6b7280">Centroides dos prédios (OpenStreetMap). Grade de 50 m. Linha vermelha: par mais próximo.</text>')
s.append('</svg>')
open(os.path.join(RAIZ, "docs", "img", "mapa-pontos.svg"), "w", encoding="utf-8").write("\n".join(s))
print("ok")
