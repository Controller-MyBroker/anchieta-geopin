# Anchieta GeoPin

App web de **realidade aumentada markerless** (Atividade 03 — Mundos Virtuais e Realidade Aumentada).
Aponte o celular para o campus Pedro C. Fornari e cada prédio aparece com um pino 3D e o nome acima.

- **Pontos:** Prédios 1 a 4, Prédio Administrativo e Anfiteatro. A menor distância entre dois pontos é 86,4 m.
- **Tecnologias:** A-Frame 1.6, AR.js 3.4.8 (location-based), Leaflet, OpenStreetMap.
- **Funciona em:** Chrome (Android) e Safari (iPhone), pelo navegador, sem instalar nada. Exige HTTPS.

## Rodar localmente

```bash
python3 -m http.server 8000
# abra http://localhost:8000 e use o "modo simulado"
```

A câmera, o GPS e a bússola só funcionam no site publicado (HTTPS).

## Estrutura

| Pasta/arquivo | Conteúdo |
|---|---|
| `index.html`, `js/inicio.js` | Página inicial: mapa, lista de pontos, modo simulado |
| `ra.html`, `js/ra.js` | Tela da câmera de RA: permissões, painel, mira, ajustes |
| `js/componentes/` | Componentes A-Frame do grupo: `pino-predio`, `bussola-corrigida`, `avisos` |
| `js/geo.js` | Distância, rumo, altitude interpolada, fator Mercator |
| `js/pontos.js`, `dados/pontos.json` | Dados dos pontos (gerados, não editar à mão) |
| `modelos/` | `map_pin.fbx` (original do professor) e `map_pin.glb` (convertido) |
| `ferramentas/` | Scripts Python/Bash: dados, mapa, conversão do pino, montagem da entrega |
| `docs/` | Fonte da documentação em PDF, roteiro do vídeo e figuras |
| `vendor/` | Bibliotecas de terceiros |

## Scripts

```bash
python3 ferramentas/preparar_dados.py   # gera js/pontos.js e confere os 50 m
python3 ferramentas/gerar_mapa_svg.py   # figura do mapa para a documentação
bash ferramentas/converter_pino.sh      # map_pin.fbx -> map_pin.glb
python3 ferramentas/montar_entrega.py   # PDF + .zip + HTML de entrega + pasta publicar/
```

Para publicar, arraste a pasta `publicar/` em https://app.netlify.com/drop, logado na conta do grupo.

## Créditos

Dados de mapa © colaboradores do OpenStreetMap (ODbL). Relevo: Open-Meteo (Copernicus DEM).
Declinação magnética: WMM2025 (NOAA/NGA). Modelo do pino: fornecido pelo Prof. Clayton Valdo.
