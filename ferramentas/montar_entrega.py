"""
montar_entrega.py — monta tudo o que vai para o professor e para o Netlify.

  1. Preenche a equipe (equipe.json) na página inicial.
  2. Gera o PDF da documentação a partir de docs/documentacao.html (Chrome headless).
  3. Gera o .zip do projeto completo.
  4. Gera entrega/Anchieta_GeoPin.html (o HTML com os links pedido no enunciado).
  5. Monta a pasta publicar/ (é ela que se arrasta para o Netlify Drop).

Uso:  python3 ferramentas/montar_entrega.py
Requer: pip install playwright  (e um Chrome/Chromium instalado)
"""
import datetime
import html
import json
import os
import re
import shutil
import zipfile

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(RAIZ, *a)

cfg = json.load(open(P("equipe.json"), encoding="utf-8"))
dados = json.load(open(P("dados", "pontos.json"), encoding="utf-8"))
URL = cfg["urlApp"].rstrip("/")
equipe = cfg["integrantes"]
MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho",
         "agosto", "setembro", "outubro", "novembro", "dezembro"]
hoje = datetime.date.today()
DATA = f"{hoje.day} de {MESES[hoje.month - 1]} de {hoje.year}"
esc = html.escape


def ra_txt(m):
    return f" — RA {esc(m['ra'])}" if m.get("ra") else ""


# ---------- 1. equipe na página inicial ----------
idx = open(P("index.html"), encoding="utf-8").read()
itens = "\n".join(f"            <li>{esc(m['nome'])}" + (f" <small>RA {esc(m['ra'])}</small>" if m.get("ra") else "") + "</li>" for m in equipe)
idx = re.sub(r'(<ul id="equipe" class="equipe">)(.*?)(\s*</ul>)', lambda mt: mt.group(1) + "\n" + itens + mt.group(3), idx, flags=re.S)
open(P("index.html"), "w", encoding="utf-8").write(idx)

# ---------- contagem de linhas do código do grupo ----------
linhas = 0
for pasta, _, arqs in os.walk(RAIZ):
    if any(x in pasta for x in ("vendor", "publicar", "entrega", "docs/img", ".git")):
        continue
    for a in arqs:
        if a.endswith((".html", ".css", ".js", ".py", ".sh")) and a not in ("pontos.js", "_render.html"):
            linhas += sum(1 for _ in open(os.path.join(pasta, a), encoding="utf-8", errors="ignore"))
linhas_txt = f"{round(linhas, -1):,}".replace(",", ".")

# ---------- 2. PDF ----------
pontos = dados["pontos"]
tab_pontos = "\n".join(
    f"<tr><td>{p['id']}</td><td>{esc(p['nome'])}</td><td>{p['osmWay']}</td>"
    f"<td class=n>{p['lat']:.7f}</td><td class=n>{p['lon']:.7f}</td>"
    f"<td class=n>{p['andares']}{'*' if p['andaresEstimados'] else ''}</td><td class=n>{p['altitudeTerreno']}</td></tr>"
    for p in pontos)
ids = [p["id"] for p in pontos]
md = dados["menorDistancia"]
tab_dist = "<tr><th></th>" + "".join(f"<th class=n>{i}</th>" for i in ids) + "</tr>"
for a in ids:
    tab_dist += f"<tr><th>{a}</th>"
    for b in ids:
        d = dados["distancias"][a][b]
        estilo = ' style="background:#fde8eb;font-weight:700"' if {a, b} == {md["de"], md["para"]} else ""
        tab_dist += f"<td class=n{estilo}>{'—' if a == b else f'{d:.1f}'.replace('.', ',')}</td>"
    tab_dist += "</tr>"
teste_campo = cfg.get("testeCampo") or (
    "O teste com celular de verdade é feito no campus, na gravação do vídeo, a partir do ponto sugerido "
    "(acesso ao Anfiteatro, marcado na Figura 4), de onde os seis prédios ficam entre 66 m e 342 m. "
    "O roteiro do vídeo (docs/roteiro-video.md) traz a lista de conferência: selo de GPS verde ou amarelo, "
    "giro lento pelos seis prédios e, se algum pino sair de lado, uso do ajuste fino da bússola.")
linhas_equipe = "\n".join(f"<tr><td>{esc(m['nome'])}</td><td>{('RA ' + esc(m['ra'])) if m.get('ra') else ''}</td></tr>" for m in equipe)

doc = open(P("docs", "documentacao.html"), encoding="utf-8").read()
for k, v in {"{{URL_APP}}": URL, "{{DATA}}": DATA, "{{EQUIPE_LINHAS}}": linhas_equipe,
             "{{TABELA_PONTOS}}": tab_pontos, "{{TABELA_DIST}}": tab_dist,
             "{{LINHAS_CODIGO}}": linhas_txt, "{{TESTE_CAMPO}}": esc(teste_campo)}.items():
    doc = doc.replace(k, v)
assert "{{" not in doc, "Sobrou marcador sem preencher na documentação"
render = P("docs", "_render.html")
open(render, "w", encoding="utf-8").write(doc)

from playwright.sync_api import sync_playwright  # noqa: E402

PDF = P("entrega", "Anchieta_GeoPin_Documentacao.pdf")
os.makedirs(P("entrega"), exist_ok=True)
chrome = shutil.which("google-chrome") or shutil.which("chromium") or None
with sync_playwright() as pw:
    nav = pw.chromium.launch(executable_path=chrome) if chrome else pw.chromium.launch()
    pg = nav.new_page()
    pg.goto("file://" + render)
    pg.wait_for_timeout(800)
    pg.pdf(path=PDF, format="A4", print_background=True, prefer_css_page_size=True,
           display_header_footer=True,
           header_template="<span></span>",
           footer_template='<div style="width:100%;font-size:8px;color:#6b7280;padding:0 18mm;display:flex;justify-content:space-between;font-family:Helvetica,Arial">'
                           '<span>Anchieta GeoPin — Atividade 03 · MVRA</span><span class="pageNumber"></span></div>')
    nav.close()
os.remove(render)

# ---------- 3. ZIP do projeto completo ----------
ZIP = P("entrega", "anchieta-geopin-projeto.zip")
IGNORAR = ("publicar", "entrega", ".git", "__pycache__", "node_modules")
with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED) as z:
    for pasta, dirs, arqs in os.walk(RAIZ):
        dirs[:] = [d for d in dirs if d not in IGNORAR]
        for a in arqs:
            cam = os.path.join(pasta, a)
            z.write(cam, os.path.join("anchieta-geopin", os.path.relpath(cam, RAIZ)))
    z.write(PDF, "anchieta-geopin/docs/Anchieta_GeoPin_Documentacao.pdf")

# ---------- 4. HTML de entrega ----------
lista = "\n".join(f"<li><b>{esc(m['nome'])}</b>{('<span>RA ' + esc(m['ra']) + '</span>') if m.get('ra') else ''}</li>" for m in equipe)
entrega = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Atividade 03 — Anchieta GeoPin (RA Markerless)</title>
<style>
  body {{ margin: 0; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; background: #f5f5f0; color: #111827; line-height: 1.5; }}
  main {{ max-width: 640px; margin: 0 auto; padding: 40px 20px 56px; }}
  .tag {{ font-size: .78rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #6b7280; }}
  h1 {{ font-size: 2.1rem; margin: 6px 0 6px; line-height: 1.1; }}
  h1 b {{ background: linear-gradient(transparent 60%, #c6f655 60%); }}
  p {{ color: #374151; }}
  .links {{ display: grid; gap: 10px; margin: 26px 0; }}
  .links a {{ display: block; padding: 16px 18px; border-radius: 14px; border: 2px solid #111827; background: #fff; text-decoration: none; color: #111827; }}
  .links a.principal {{ background: #111827; color: #c6f655; }}
  .links b {{ display: block; font-size: 1.05rem; }}
  .links small {{ color: inherit; opacity: .75; word-break: break-all; }}
  h2 {{ font-size: 1.1rem; margin: 28px 0 8px; }}
  ul {{ list-style: none; padding: 0; margin: 0; }}
  li {{ padding: 8px 0; border-bottom: 1px solid #d6d3c4; }}
  li span {{ display: block; color: #6b7280; font-size: .9rem; }}
  footer {{ margin-top: 30px; font-size: .85rem; color: #6b7280; }}
</style>
</head>
<body>
<main>
  <div class="tag">Mundos Virtuais e Realidade Aumentada · Atividade 03</div>
  <h1>Anchieta <b>GeoPin</b></h1>
  <p>App de realidade aumentada markerless (GPS + bússola) que mostra os Prédios 1 a 4, o Prédio Administrativo e o Anfiteatro do campus Pedro C. Fornari com o pino 3D e o nome acima.</p>
  <div class="links">
    <a class="principal" href="{URL}/"><b>Abrir o app</b><small>{URL}/ · abra no celular para usar a câmera</small></a>
    <a href="{URL}/anchieta-geopin-projeto.zip"><b>Projeto completo (.zip)</b><small>código-fonte, modelo 3D, dados, ferramentas, documentação e roteiro</small></a>
    <a href="{URL}/documentacao.pdf"><b>Documentação (PDF)</b><small>estrutura do projeto, algoritmos e testes</small></a>
    <a href="{URL}/ra.html?sim=1"><b>Modo simulado</b><small>testar no computador, sem estar no campus</small></a>
  </div>
  <h2>Equipe</h2>
  <ul>{lista}</ul>
  <footer>Prof. Clayton Valdo · Centro Universitário Padre Anchieta · {DATA}</footer>
</main>
</body>
</html>
"""
open(P("entrega", "Anchieta_GeoPin.html"), "w", encoding="utf-8").write(entrega)

# ---------- 5. Pasta publicar/ (Netlify) ----------
PUB = P("publicar")
shutil.rmtree(PUB, ignore_errors=True)
os.makedirs(PUB)
for item in ("index.html", "ra.html", "css", "js", "vendor", "img"):
    origem = P(item)
    (shutil.copytree if os.path.isdir(origem) else shutil.copy2)(origem, os.path.join(PUB, item))
os.makedirs(os.path.join(PUB, "modelos"))
shutil.copy2(P("modelos", "map_pin.glb"), os.path.join(PUB, "modelos"))
shutil.copy2(PDF, os.path.join(PUB, "documentacao.pdf"))
shutil.copy2(ZIP, os.path.join(PUB, "anchieta-geopin-projeto.zip"))

print("PDF:      ", PDF)
print("ZIP:      ", ZIP)
print("Entrega:  ", P("entrega", "Anchieta_GeoPin.html"))
print("Netlify:  ", PUB, "(arraste esta pasta no app.netlify.com/drop)")
print("Linhas de código do grupo:", linhas)
