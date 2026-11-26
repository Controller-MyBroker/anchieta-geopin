"""
preparar_dados.py — gera os dados geográficos usados pelo app Anchieta GeoPin.

Entrada (valores levantados em 25/11/2026):
  * Contornos dos prédios: OpenStreetMap (API 0.6), ways listados em PONTOS.
    O centro de cada prédio é o centroide da área do polígono (não a média
    dos vértices), calculado num plano local em metros.
  * Relevo: API de elevação da Open-Meteo (modelo Copernicus DEM, ~90 m).
    Guardamos a altitude de cada prédio e uma grade 8x8 cobrindo o campus,
    que o app interpola (bilinear) para estimar a altitude de quem filma.
  * Declinação magnética: modelo WMM2025 (biblioteca pygeomag) no centro
    do campus, para nov/2026.

Saída:
  * dados/pontos.json  — dados completos + matriz de distâncias
  * js/pontos.js       — os mesmos dados como variável global para o app

Uso:  python3 ferramentas/preparar_dados.py
"""
import json
import math
import os

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
R_TERRA = 6371008.8  # raio médio da Terra (m)
ALTURA_ANDAR = 3.5   # metros por andar, para estimar a altura do telhado

# id, nome exibido, way do OSM, centroide (lat, lon), andares (OSM ou estimado), altitude do terreno (m)
PONTOS = [
    ("P1",  "Prédio 1",              449951456, -23.2144127, -46.8915338, 2, 757),
    ("ADM", "Prédio Administrativo", 449951458, -23.2137973, -46.8920637, 2, 762),
    ("P2",  "Prédio 2",              449951460, -23.2128572, -46.8929409, 4, 768),
    ("P3",  "Prédio 3",              449951461, -23.2139519, -46.8928975, 2, 772),
    ("P4",  "Prédio 4",              449951463, -23.2145282, -46.8934643, 2, 804),
    ("ANF", "Anfiteatro",            449951464, -23.2153299, -46.8911682, 1, 752),
]
# Andares sem informação no OSM (estimados por observação do mapa do professor)
ANDARES_ESTIMADOS = {"ADM", "ANF"}

# Grade de relevo (Open-Meteo), linha a linha do sul para o norte, oeste -> leste
GRADE = {
    "lat0": -23.2165, "dlat": 0.0050 / 7,
    "lon0": -46.8950, "dlon": 0.0055 / 7,
    "n": 8,
    "z": [854, 854, 823, 798, 771, 760, 752, 748,
          852, 852, 812, 790, 771, 752, 743, 740,
          852, 852, 812, 790, 771, 752, 743, 740,
          840, 840, 804, 783, 769, 757, 746, 739,
          815, 815, 791, 772, 762, 751, 744, 737,
          807, 807, 788, 768, 760, 751, 743, 740,
          792, 792, 783, 768, 756, 747, 742, 736,
          768, 768, 762, 758, 749, 742, 740, 745],
}

DECLINACAO = -21.87  # graus (oeste negativo), WMM2025, -23.2141 / -46.8924, 2026.9


def distancia(a, b):
    """Distância haversine em metros entre (lat, lon) a e b."""
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * R_TERRA * math.asin(math.sqrt(h))


def rumo(a, b):
    """Rumo verdadeiro (0 = norte, 90 = leste) de a para b, em graus."""
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    y = math.sin(lo2 - lo1) * math.cos(la2)
    x = math.cos(la1) * math.sin(la2) - math.sin(la1) * math.cos(la2) * math.cos(lo2 - lo1)
    return (math.degrees(math.atan2(y, x)) + 360) % 360


def main():
    pontos = []
    for pid, nome, way, lat, lon, andares, alt in PONTOS:
        pontos.append({
            "id": pid,
            "nome": nome,
            "osmWay": way,
            "lat": lat,
            "lon": lon,
            "andares": andares,
            "andaresEstimados": pid in ANDARES_ESTIMADOS,
            "alturaTelhado": round(andares * ALTURA_ANDAR, 1),
            "altitudeTerreno": alt,
        })

    matriz = {}
    menor = (None, None, 1e9)
    for a in pontos:
        matriz[a["id"]] = {}
        for b in pontos:
            d = distancia((a["lat"], a["lon"]), (b["lat"], b["lon"]))
            matriz[a["id"]][b["id"]] = round(d, 1)
            if a["id"] < b["id"] and d < menor[2]:
                menor = (a["id"], b["id"], d)

    dados = {
        "geradoEm": "2026-11-25",
        "fontes": {
            "predios": "OpenStreetMap (ODbL) — api.openstreetmap.org/api/0.6",
            "relevo": "Open-Meteo Elevation API (Copernicus DEM GLO-90)",
            "declinacao": "NOAA/NGA WMM2025 via pygeomag",
        },
        "declinacao": DECLINACAO,
        "grade": GRADE,
        "pontos": pontos,
        "distancias": matriz,
        "menorDistancia": {"de": menor[0], "para": menor[1], "metros": round(menor[2], 1)},
    }

    with open(os.path.join(RAIZ, "dados", "pontos.json"), "w", encoding="utf-8") as f:
        json.dump(dados, f, ensure_ascii=False, indent=2)
    with open(os.path.join(RAIZ, "js", "pontos.js"), "w", encoding="utf-8") as f:
        f.write("// Arquivo gerado por ferramentas/preparar_dados.py — não editar à mão.\n")
        f.write("window.GEOPIN_DADOS = ")
        json.dump(dados, f, ensure_ascii=False, indent=2)
        f.write(";\n")

    # Relatório no terminal
    ids = [p["id"] for p in pontos]
    print("Distâncias (m):")
    print("      " + "".join(f"{i:>8}" for i in ids))
    for a in ids:
        print(f"{a:>6}" + "".join(f"{matriz[a][b]:>8.1f}" for b in ids))
    print(f"\nMenor distância: {menor[0]}–{menor[1]} = {menor[2]:.1f} m (mínimo exigido: 50 m)")
    assert menor[2] >= 50, "Há pontos a menos de 50 m um do outro!"


if __name__ == "__main__":
    main()
