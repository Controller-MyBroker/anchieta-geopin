# Roteiro do vídeo — Anchieta GeoPin

**Duração alvo:** 2min30 a 3min30 · **Formato:** MP4, celular em pé ou tela do computador

O vídeo tem **3 partes**, nesta ordem:

| Parte | O quê | Onde | Quem | Tempo |
|---|---|---|---|---|
| 1 | Demonstração no campus, narrada ao vivo | Campus, acesso ao Anfiteatro | Pessoa A | ~1min20 |
| 2 | Como o app funciona por dentro | Em casa, gravando a tela do computador | Pessoas B e C | ~1min20 |
| 3 | O que deu trabalho e os limites do app | Em casa, câmera frontal ou só voz | Pessoa D | ~40s |

Troquem os papéis como quiserem. O importante é que mais de uma pessoa fale.

---

## Antes de ir para o campus (checklist)

- [ ] Abrir o app no celular **pelo link publicado** (precisa ser https).
- [ ] Gravação de tela com **microfone ligado**:
  - iPhone: Central de Controle, **segurar** o botão de gravar e ativar “Microfone”.
  - Android: no atalho de gravação de tela, escolher “Microfone” ou “Mídia e microfone”.
- [ ] Gravar 5 segundos de teste e ouvir para conferir o som.
- [ ] Brilho da tela no máximo e modo “não perturbe” ligado.
- [ ] Dia claro, de preferência. À noite a câmera escurece e os prédios somem no vídeo.

## Parte 1 — Demonstração no campus (Pessoa A)

**Onde ficar:** no acesso ao Anfiteatro, o ponto verde do mapa na página inicial do app. Dali os seis prédios ficam entre **66 m e 342 m**, e todos aparecem num giro de 75°, da esquerda para a direita.

**Antes de apertar “gravar”:** abra a câmera do app, espere o selo do GPS ficar **verde ou amarelo** e aponte para o Anfiteatro. Se os pinos estiverem visivelmente ao lado dos prédios, corrija em ⚙ › Ajuste fino da bússola. Só então comece a gravar.

**Ordem do giro (sempre para a direita, devagar):**

| # | Prédio | Distância | Rumo |
|---|---|---|---|
| 1 | Anfiteatro | 66 m | 242° |
| 2 | Prédio 4 | 298 m | 281° |
| 3 | Prédio 3 | 265 m | 297° |
| 4 | Prédio 1 | 119 m | 307° |
| 5 | Prédio Administrativo | 204 m | 313° |
| 6 | Prédio 2 | 342 m | 316° |

Pare em cada prédio até o **cartão de baixo ficar verde** com o nome. Então fale a linha correspondente.

> **[Câmera no Anfiteatro, cartão verde]**
> “Esse é o Anchieta GeoPin, nosso app de realidade aumentada sem marcador. Não tem QR code em lugar nenhum: o celular sabe onde está pelo GPS e para onde está apontando pela bússola. O pino vermelho é o modelo 3D que o professor passou, e ali em cima está o Anfiteatro, a 66 metros.”

> **[Gira até o Prédio 4]**
> “Girando para a direita... o Prédio 4, quase 300 metros. Reparem que o pino fica mais alto na tela: o Prédio 4 está mais de 50 metros acima de onde eu estou, e o app leva o relevo em conta.”

> **[Prédio 3]**
> “Prédio 3. Lá em cima, nessa fita, aparecem todos os prédios, até os que estão fora da tela.”

> **[Prédio 1]**
> “Prédio 1, a 119 metros.”

> **[Administrativo e Prédio 2, que ficam quase na mesma direção]**
> “Aqui o Administrativo e o Prédio 2 estão praticamente alinhados. O rótulo do que está na mira fica na frente, e o outro fica transparente atrás para não embolar.”

> **[Volta devagar para o Anfiteatro e para]**
> “São seis pontos no total, todos com mais de 50 metros entre eles.”

Pare a gravação. Se errar uma fala, não tem problema: continue girando e repita a linha.

## Parte 2 — Como funciona por dentro (Pessoas B e C)

**Gravar em casa**, com a tela do computador e microfone (no Windows: Xbox Game Bar, `Win + Alt + R`; no Mac: `Cmd + Shift + 5`). Deixe aberta a página inicial do app.

> **Pessoa B** — **[Mostra o mapa da página inicial]**
> “As coordenadas dos prédios a gente tirou do OpenStreetMap. Em vez de clicar no mapa, pegamos o contorno de cada prédio e calculamos o centro da área. A tabela embaixo mostra as distâncias: o par mais próximo é Prédio 3 e Prédio 4, com 86 metros.”

> **Pessoa B** — **[Arrasta o marcador “Você” para outro lugar e abre o modo simulado]**
> “Esse é o modo simulado: escolho um ponto no mapa e vejo o que veria dali, sem estar no campus. Foi assim que a gente testou tudo antes de ir para lá.”

> **Pessoa C** — **[No modo simulado, arrasta o mouse devagar entre os prédios]**
> “Por baixo, usamos A-Frame, que desenha o 3D no navegador, e AR.js, que converte o GPS em posições no mundo 3D. Tivemos que corrigir duas coisas. A primeira é a bússola: ela aponta para o norte magnético, que em Jundiaí fica uns 22 graus longe do norte verdadeiro. Sem a correção, todos os pinos ficariam tortos.”

> **Pessoa C**
> “A segunda é o iPhone, que não dá o norte direto no sensor de giro. Usamos o rumo da bússola do Safari para descobrir para onde ele aponta. Por isso o app funciona tanto no Android quanto no iPhone, só pelo navegador.”

> **Pessoa B** — **[Mostra rapidamente a pasta do projeto ou o PDF]**
> “O projeto completo, com código, modelo 3D e scripts, está no link da entrega, e o PDF explica cada parte.”

## Parte 3 — O que deu trabalho e os limites (Pessoa D)

**Câmera frontal ou só a voz** sobre uma imagem do app.

> **Pessoa D**
> “O mais difícil foi fazer o pino cair em cima do prédio certo. Além da bússola, o terreno do campus é inclinado, então a altura de cada pino considera a altitude do prédio e a de quem está filmando. Também tivemos que girar o pino sempre de frente para a câmera, porque o modelo é achatado e, de lado, vira um risquinho.”

> **Pessoa D**
> “O app tem limites. O GPS do celular erra alguns metros e a bússola sofre interferência de metal, por isso colocamos um ajuste fino nas configurações. E o app não sabe o que está na frente do prédio, então o pino aparece mesmo se uma árvore tapar a vista.”

> **Pessoa D**
> “Esse foi o Anchieta GeoPin. Obrigado, professor.”

## Montagem

1. Ordem: **Parte 1 → Parte 2 → Parte 3**.
2. No começo, uma tela de 3 segundos com o título “Anchieta GeoPin — Atividade 03 · MVRA” e os nomes do grupo.
3. Corte os silêncios e os trechos de espera do GPS.
4. Exporte em **MP4, 1080p**. Qualquer editor serve (CapCut, Clipchamp no Windows, iMovie no Mac/iPhone).
5. Para mandar os arquivos entre vocês sem perder qualidade, use Google Drive ou o WhatsApp **como documento** (não como vídeo).
