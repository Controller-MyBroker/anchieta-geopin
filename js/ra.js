/*
 * ra.js — controla a tela de realidade aumentada (ra.html).
 *
 * Fluxo:
 *   1. Tela "Começar": o toque do usuário é necessário para o iPhone liberar
 *      a bússola (DeviceOrientationEvent.requestPermission).
 *   2. Monta a câmera do A-Frame com os componentes do AR.js
 *      (gps-new-camera + arjs-device-orientation-controls) e a nossa bussola-corrigida.
 *      Liga o vídeo da câmera traseira (arjs-webcam-texture).
 *   3. Na primeira posição de GPS cria um pino-predio para cada ponto.
 *   4. A cada quadro atualiza o painel: fita da bússola, prédio na mira, GPS.
 *
 * Modo simulado (ra.html?sim=1&lat=..&lon=..): sem câmera nem GPS, com céu e
 * chão quadriculado. No computador, olha-se em volta arrastando o mouse.
 */
(function () {
  'use strict';

  var DADOS = window.GEOPIN_DADOS;
  var G = window.GeoPinGeo;
  var params = new URLSearchParams(location.search);
  var SIM = params.get('sim') === '1';
  // Ponto padrão da simulação: no acesso ao Anfiteatro, de onde se veem todos os prédios
  var SIM_LAT = parseFloat(params.get('lat')) || -23.21505;
  var SIM_LON = parseFloat(params.get('lon')) || -46.89060;
  var MOBILE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  var CAMPO_FITA = 50;        // graus mostrados para cada lado na fita da bússola
  var TOLERANCIA_MIRA = 9;    // graus para considerar um prédio "na mira"

  // Estado compartilhado com o componente pino-predio
  var estado = window.GeoPinEstado = {
    temPosicao: false, lat: 0, lon: 0, precisao: null,
    altitudeUsuario: 0, rumoCamera: 0, alvoId: null
  };

  var $ = function (s) { return document.querySelector(s); };
  var cena = $('a-scene');
  var camera = null;
  var pinosCriados = false;

  // ---------- Ajuste fino da bússola (guardado no aparelho) ----------
  function lerAjuste() {
    try { return parseFloat(localStorage.getItem('geopin-ajuste')) || 0; } catch (e) { return 0; }
  }
  function salvarAjuste(v) {
    try { localStorage.setItem('geopin-ajuste', String(v)); } catch (e) { /* modo privado */ }
  }

  // ---------- 1. Tela inicial ----------
  function prepararInicio() {
    if (SIM) {
      document.body.classList.add('modo-sim');
      $('#inicio-titulo').textContent = 'Modo simulado';
      $('#inicio-texto').textContent = MOBILE
        ? 'Sem câmera e sem GPS: você fica parado no ponto escolhido no mapa. Gire o celular para olhar em volta.'
        : 'Sem câmera e sem GPS: você fica parado no ponto escolhido no mapa. Arraste com o mouse para olhar em volta.';
    } else if (!MOBILE) {
      $('#inicio-aviso').hidden = false;
    }
    $('#btn-comecar').addEventListener('click', comecar);
  }

  function comecar() {
    var btn = $('#btn-comecar');
    btn.disabled = true;
    var pedidos = [];
    // iPhone/iPad: a permissão da bússola só pode ser pedida dentro de um toque
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
      pedidos.push(DeviceOrientationEvent.requestPermission().catch(function () { return 'denied'; }));
    }
    Promise.all(pedidos).then(function (r) {
      if (r.indexOf('denied') >= 0) {
        GeoPinAviso('Sem acesso à bússola: os pinos não vão acompanhar o giro do celular. Libere em Ajustes > Safari.', 9000);
      }
      $('#inicio').hidden = true;
      if (cena.hasLoaded) montarCena(); else cena.addEventListener('loaded', montarCena, { once: true });
    });
  }

  // ---------- 2. Câmera e componentes do AR.js ----------
  function montarCena() {
    if (SIM) montarAmbienteSimulado(); else cena.setAttribute('arjs-webcam-texture', '');

    camera = document.createElement('a-entity');
    // fov = campo de visão VERTICAL. Com o celular em pé e o vídeo recortado
    // (ajustarVideo), 66° é próximo da câmera principal da maioria dos celulares.
    camera.setAttribute('camera', 'near: 0.5; far: 4000; fov: 66');
    camera.setAttribute('position', '0 0 0');
    if (MOBILE) {
      camera.setAttribute('arjs-device-orientation-controls', 'smoothingFactor: 0.15');
      camera.setAttribute('bussola-corrigida', { declinacao: DADOS.declinacao, ajusteManual: lerAjuste() });
    } else {
      camera.setAttribute('look-controls', 'magicWindowTrackingEnabled: false; reverseMouseDrag: false');
    }
    var gps = {
      positionMinAccuracy: 60,        // ignora leituras piores que 60 m
      gpsMinDistance: 2,              // só move a câmera se andar 2 m (menos tremedeira)
      initialPositionAsOrigin: true   // números pequenos = mais precisão no WebGL
    };
    if (SIM) { gps.simulateLatitude = SIM_LAT; gps.simulateLongitude = SIM_LON; }

    if (SIM) {
      // O gps-new-camera zera simulateLatitude depois de usá-la e, no play(),
      // liga o GPS de verdade, que sobrescreveria a posição simulada.
      // Desligamos o GPS assim que o componente é criado (antes do play).
      camera.addEventListener('componentinitialized', function (e) {
        if (e.detail.name !== 'gps-new-camera') return;
        var loc = camera.components['gps-new-camera'].threeLoc;
        loc.stopGps();
        loc.startGps = function () { return false; };
      });
    }
    camera.addEventListener('gps-camera-update-position', function (e) {
      atualizarPosicao(e.detail.position.latitude, e.detail.position.longitude);
    });
    camera.setAttribute('gps-new-camera', gps);
    cena.appendChild(camera);

    if (!SIM) vigiarPrecisaoGps();
    $('#painel').hidden = false;
    requestAnimationFrame(atualizarPainel);
  }

  function atualizarPosicao(lat, lon) {
    estado.lat = lat;
    estado.lon = lon;
    estado.altitudeUsuario = G.altitudeEm(lat, lon, DADOS.grade);
    estado.temPosicao = true;
    if (!pinosCriados) criarPinos();
  }

  // ---------- 3. Um pino por prédio ----------
  function criarPinos() {
    pinosCriados = true;
    DADOS.pontos.forEach(function (p) {
      var el = document.createElement('a-entity');
      el.setAttribute('gps-new-entity-place', { latitude: p.lat, longitude: p.lon });
      el.setAttribute('pino-predio', { id: p.id });
      el.id = 'pino-' + p.id;
      cena.appendChild(el);
    });
  }

  // Precisão do GPS, só para mostrar no painel (o AR.js não a repassa)
  function vigiarPrecisaoGps() {
    if (!navigator.geolocation) return;
    navigator.geolocation.watchPosition(function (pos) {
      estado.precisao = pos.coords.accuracy;
    }, function () { /* o erro já é avisado pelo AR.js */ }, { enableHighAccuracy: true, maximumAge: 0 });
  }

  // ---------- 4. Painel (HUD) ----------
  var vDir = null;

  function rumoDaCamera() {
    if (!vDir) vDir = new THREE.Vector3();
    camera.object3D.getWorldDirection(vDir);   // eixo +Z do objeto = para trás da câmera
    // No mundo do AR.js: x = leste, z = sul. A câmera olha para -Z.
    var leste = -vDir.x, norte = vDir.z;
    return G.normaliza360(Math.atan2(leste, norte) * 180 / Math.PI);
  }

  function atualizarPainel() {
    requestAnimationFrame(atualizarPainel);
    if (!camera) return;
    if (!SIM) ajustarVideo();
    var rumo = estado.rumoCamera = rumoDaCamera();

    // Status do GPS
    var status = $('#status-gps');
    if (SIM) {
      status.textContent = 'Simulado';
      status.className = 'selo selo-sim';
    } else if (!estado.temPosicao) {
      status.textContent = estado.precisao ? 'GPS ±' + Math.round(estado.precisao) + ' m (aguardando)' : 'Procurando GPS…';
      status.className = 'selo selo-ruim';
    } else {
      var pr = estado.precisao || 0;
      status.textContent = 'GPS ±' + Math.round(pr) + ' m';
      status.className = 'selo ' + (pr <= 10 ? 'selo-bom' : pr <= 25 ? 'selo-medio' : 'selo-ruim');
    }

    desenharFita(rumo);
    if (!estado.temPosicao) return;

    // Prédio na mira: o de menor diferença angular, se estiver dentro da tolerância
    var melhor = null;
    DADOS.pontos.forEach(function (p) {
      var dif = Math.abs(G.difAngulo(rumo, G.rumo(estado, p)));
      if (dif <= TOLERANCIA_MIRA && (!melhor || dif < melhor.dif)) melhor = { p: p, dif: dif };
    });
    estado.alvoId = melhor ? melhor.p.id : null;

    var cartao = $('#cartao');
    if (melhor) {
      var d = G.distancia(estado, melhor.p);
      var r = G.rumo(estado, melhor.p);
      cartao.classList.add('na-mira');
      $('#cartao-titulo').textContent = melhor.p.nome;
      $('#cartao-detalhe').textContent = G.formataDist(d) + ' · rumo ' + Math.round(r) + '° (' + G.pontoCardeal(r) + ')';
    } else {
      cartao.classList.remove('na-mira');
      $('#cartao-titulo').textContent = 'Aponte a mira para um prédio';
      $('#cartao-detalhe').textContent = 'Olhando para ' + Math.round(rumo) + '° (' + G.pontoCardeal(rumo) + ')';
    }
  }

  // Fita da bússola: mostra ±50° em volta do rumo atual, com os pontos cardeais e os prédios.
  var fitaMontada = false;
  function desenharFita(rumo) {
    var fita = $('#fita');
    var largura = fita.clientWidth;
    if (!fitaMontada) {
      var html = '';
      for (var g = 0; g < 360; g += 15) {
        var nome = g % 45 === 0 ? G.pontoCardeal(g) : '';
        html += '<span class="fita-marca' + (nome ? ' fita-cardeal' : '') + '" data-g="' + g + '">' + (nome || '') + '</span>';
      }
      DADOS.pontos.forEach(function (p) {
        html += '<span class="fita-predio" data-id="' + p.id + '"></span>';
      });
      fita.insertAdjacentHTML('beforeend', html);
      fitaMontada = true;
    }
    var px = function (dif) { return largura / 2 + dif / CAMPO_FITA * (largura / 2); };
    fita.querySelectorAll('.fita-marca').forEach(function (m) {
      var dif = G.difAngulo(rumo, +m.dataset.g);
      m.style.display = Math.abs(dif) <= CAMPO_FITA ? '' : 'none';
      m.style.transform = 'translateX(' + px(dif) + 'px)';
    });
    var chips = [];
    fita.querySelectorAll('.fita-predio').forEach(function (m) {
      if (!estado.temPosicao) { m.style.display = 'none'; return; }
      var p = DADOS.pontos.filter(function (x) { return x.id === m.dataset.id; })[0];
      var dif = G.difAngulo(rumo, G.rumo(estado, p));
      var fora = Math.abs(dif) > CAMPO_FITA - 4;
      m.style.display = '';
      m.classList.toggle('fora', fora);
      m.classList.toggle('alvo', estado.alvoId === p.id);
      m.textContent = (fora && dif < 0 ? '‹ ' : '') + p.id + (fora && dif > 0 ? ' ›' : '');
      m.title = p.nome + ' — ' + G.formataDist(G.distancia(estado, p));
      chips.push({ m: m, x: fora ? px(Math.sign(dif) * (CAMPO_FITA - 4)) : px(dif), w: m.offsetWidth });
    });
    // Chips que se encostam vão para a linha de cima (até 2 linhas)
    chips.sort(function (a, b) { return a.x - b.x; });
    // Se não houver espaço em nenhuma linha, o chip se junta ao vizinho ("ADM · P2").
    var fimLinha = [-1e9, -1e9], ultimo = [null, null];
    chips.forEach(function (c) {
      var ini = Math.max(2, Math.min(largura - c.w - 2, c.x - c.w / 2));
      var linha = ini >= fimLinha[0] + 2 ? 0 : (ini >= fimLinha[1] + 2 ? 1 : -1);
      if (linha < 0) {
        var viz = ultimo[0];
        viz.m.textContent += ' · ' + c.m.textContent;
        if (c.m.classList.contains('alvo')) viz.m.classList.add('alvo');
        fimLinha[0] = viz.ini + viz.m.offsetWidth;
        c.m.style.display = 'none';
        return;
      }
      c.ini = ini;
      fimLinha[linha] = ini + c.w;
      ultimo[linha] = c;
      c.m.style.transform = 'translate(' + ini + 'px,' + (linha ? -18 : 0) + 'px)';
    });
  }

  // O arjs-webcam-texture estica o vídeo para o tamanho da tela (distorce e
  // muda o campo de visão). Aqui recortamos como "object-fit: cover":
  // a imagem preenche a tela sem deformar, cortando as sobras das laterais.
  function ajustarVideo() {
    var comp = cena.components['arjs-webcam-texture'];
    if (!comp || !comp.video || !comp.video.videoWidth) return;
    var va = comp.video.videoWidth / comp.video.videoHeight;
    var sa = cena.canvas.clientWidth / cena.canvas.clientHeight;
    var t = comp.texture;
    if (va > sa) { t.repeat.set(sa / va, 1); t.offset.set((1 - sa / va) / 2, 0); }
    else { t.repeat.set(1, va / sa); t.offset.set(0, (1 - va / sa) / 2); }
  }

  // ---------- Ambiente do modo simulado ----------
  function montarAmbienteSimulado() {
    cena.setAttribute('background', 'color: #a9cde6');
    var k = G.fatorMercator(SIM_LAT);

    // Chão quadriculado (cada quadrado = 10 m)
    var c = document.createElement('canvas');
    c.width = c.height = 128;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#7d9a6a'; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; ctx.strokeRect(0, 0, 128, 128);
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(300, 300);
    if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    var chao = new THREE.Mesh(new THREE.PlaneGeometry(3000 * k, 3000 * k),
      new THREE.MeshBasicMaterial({ map: tex }));
    chao.rotation.x = -Math.PI / 2;
    chao.position.y = -1.5 * k;
    cena.object3D.add(chao);

    // Letras dos pontos cardeais no horizonte
    [['N', 0], ['L', 90], ['S', 180], ['O', 270]].forEach(function (par) {
      var cv = document.createElement('canvas');
      cv.width = cv.height = 128;
      var cx = cv.getContext('2d');
      cx.fillStyle = 'rgba(17,24,39,0.75)';
      cx.beginPath(); cx.arc(64, 64, 60, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = '#fff'; cx.font = '700 72px system-ui, sans-serif';
      cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(par[0], 64, 68);
      var t = new THREE.CanvasTexture(cv);
      var m = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
      var ang = par[1] * Math.PI / 180;
      m.position.set(Math.sin(ang) * 1200, 20, -Math.cos(ang) * 1200);
      m.lookAt(0, 20, 0);
      cena.object3D.add(m);
    });
  }

  // ---------- Ajustes ----------
  function prepararAjustes() {
    var painel = $('#ajustes');
    var slider = $('#ajuste-bussola');
    var valor = $('#ajuste-valor');
    var mostra = function (v) { valor.textContent = (v > 0 ? '+' : '') + v + '°'; };
    slider.value = lerAjuste();
    mostra(+slider.value);

    $('#btn-ajustes').addEventListener('click', function () { painel.hidden = !painel.hidden; });
    $('#btn-fechar-ajustes').addEventListener('click', function () { painel.hidden = true; });
    slider.addEventListener('input', function () {
      var v = +slider.value;
      mostra(v);
      salvarAjuste(v);
      if (camera && camera.components['bussola-corrigida']) camera.setAttribute('bussola-corrigida', 'ajusteManual', v);
    });
    $('#btn-zerar').addEventListener('click', function () {
      slider.value = 0;
      slider.dispatchEvent(new Event('input'));
    });
    if (!MOBILE) $('#bloco-bussola').hidden = true;
  }

  prepararInicio();
  prepararAjustes();
})();
