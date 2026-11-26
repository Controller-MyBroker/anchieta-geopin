/*
 * pino-predio — componente A-Frame que desenha um ponto do campus:
 * o pino 3D do professor (map_pin.glb) e, logo acima dele, o nome do prédio
 * e a distância até quem está filmando.
 *
 * A posição horizontal (x, z) vem do componente gps-new-entity-place do AR.js.
 * Este componente cuida do resto:
 *   - altura: o pino fica 2 m acima do telhado, levando em conta o relevo
 *     (o Prédio 4 fica ~47 m acima do Anfiteatro);
 *   - escala: o pino cresce com a distância para ter sempre o mesmo tamanho
 *     aparente na tela (~5° de altura);
 *   - "billboard": o pino e o rótulo giram para ficar de frente para a câmera
 *     (o modelo é achatado e, visto de lado, viraria um risco);
 *   - destaque: quando o prédio está na mira, o rótulo fica verde.
 *
 * O rótulo é desenhado num <canvas> e usado como textura. Assim os acentos
 * ("Prédio") aparecem certos e não dependemos de fontes baixadas da internet.
 */
(function () {
  'use strict';

  var ALTURA_MODELO = 0.664;   // altura do map_pin.glb em unidades do modelo
  var BASE_MODELO = -0.330;    // y da ponta do pino no modelo
  var ACIMA_TELHADO = 2;       // metros entre o telhado e a ponta do pino
  var ALTURA_OLHO = 1.5;       // altura aproximada do celular em relação ao chão
  var TAMANHO_ANGULAR = 0.09;  // altura do pino ≈ 9 % da distância (~5°)

  function desenhaRotulo(ctx, nome, dist, destaque) {
    var w = ctx.canvas.width, h = ctx.canvas.height;
    ctx.clearRect(0, 0, w, h);
    var r = 34;
    ctx.beginPath();
    ctx.moveTo(r, 0); ctx.lineTo(w - r, 0); ctx.quadraticCurveTo(w, 0, w, r);
    ctx.lineTo(w, h - 46 - r); ctx.quadraticCurveTo(w, h - 46, w - r, h - 46);
    ctx.lineTo(w / 2 + 26, h - 46); ctx.lineTo(w / 2, h - 4); ctx.lineTo(w / 2 - 26, h - 46);
    ctx.lineTo(r, h - 46); ctx.quadraticCurveTo(0, h - 46, 0, h - 46 - r);
    ctx.lineTo(0, r); ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();
    ctx.fillStyle = destaque ? 'rgba(198, 246, 85, 0.96)' : 'rgba(17, 24, 39, 0.82)';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = destaque ? '#1a2e05' : 'rgba(255,255,255,0.85)';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = destaque ? '#1a2e05' : '#ffffff';
    var tam = 78;
    do {
      ctx.font = '700 ' + tam + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
      tam -= 2;
    } while (ctx.measureText(nome).width > w - 48 && tam > 30);
    ctx.fillText(nome, w / 2, 98);
    ctx.font = '500 52px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = destaque ? '#365314' : '#c6f655';
    ctx.fillText(dist, w / 2, 168);
  }

  /*
   * Sistema que resolve rótulos sobrepostos.
   * Quando dois prédios ficam quase na mesma direção, os rótulos se cobrem.
   * Regra de prioridade: o prédio na mira primeiro, depois o mais perto.
   * Um rótulo que encosta em outro de prioridade maior fica translúcido e é
   * desenhado atrás; os demais ficam opacos.
   */
  var vC = new THREE.Vector3(), vD = new THREE.Vector3(), vU = new THREE.Vector3(), vT = new THREE.Vector3();

  AFRAME.registerSystem('pino-predio', {
    init: function () { this.pinos = []; },
    registra: function (c) { this.pinos.push(c); },
    remove: function (c) { this.pinos.splice(this.pinos.indexOf(c), 1); },

    tick: function () {
      var cam = this.el.camera;
      var estado = window.GeoPinEstado;
      if (!cam || !estado || !estado.temPosicao) return;
      cam.updateMatrixWorld();
      vD.set(1, 0, 0).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion())); // direita da câmera
      vU.set(0, 1, 0);

      var lista = this.pinos.filter(function (c) { return c.rotulo && c.distMundo; });
      lista.sort(function (a, b) {
        var aa = estado.alvoId === a.data.id ? 0 : 1, bb = estado.alvoId === b.data.id ? 0 : 1;
        return aa - bb || a.distMundo - b.distMundo;
      });

      var aceitos = [];
      lista.forEach(function (c, i) {
        var r = c.rotulo;
        r.getWorldPosition(vC);
        var meiaL = r.scale.x / 2, meiaA = r.scale.y * (232 / 512) / 2;
        var centro = vT.copy(vC).project(cam);
        var cx = centro.x, cy = centro.y, z = centro.z;
        var canto = vT.copy(vC).addScaledVector(vD, meiaL).addScaledVector(vU, meiaA).project(cam);
        var ret = { x0: cx - Math.abs(canto.x - cx), x1: cx + Math.abs(canto.x - cx),
                    y0: cy - Math.abs(canto.y - cy), y1: cy + Math.abs(canto.y - cy) };
        var atras = z > 1; // atrás da câmera: não disputa espaço
        var colide = !atras && aceitos.some(function (o) {
          return ret.x0 < o.x1 && ret.x1 > o.x0 && ret.y0 < o.y1 && ret.y1 > o.y0;
        });
        r.material.opacity = colide ? 0.22 : 1;
        r.renderOrder = 100 - i;
        if (!colide && !atras) aceitos.push(ret);
      });
    }
  });

  AFRAME.registerComponent('pino-predio', {
    schema: { id: { type: 'string' } },

    init: function () {
      this.system.registra(this);
      var dados = window.GEOPIN_DADOS;
      this.ponto = dados.pontos.filter(function (p) { return p.id === this.data.id; }, this)[0];
      this.k = GeoPinGeo.fatorMercator(this.ponto.lat);
      this.fase = Math.random() * Math.PI * 2;
      this.textoAtual = '';

      // Grupo que gira para a câmera (pino + rótulo)
      this.grupo = new THREE.Group();
      this.el.object3D.add(this.grupo);

      // Pino: entidade filha com o modelo do professor
      this.pinoEl = document.createElement('a-entity');
      this.pinoEl.setAttribute('gltf-model', '#modelo-pino');
      this.pinoEl.addEventListener('model-loaded', function (e) {
        // O material original (metálico, sem mapa de ambiente) fica escuro
        // ao ar livre. Trocamos por um vermelho fosco com leve brilho próprio.
        e.detail.model.traverse(function (o) {
          if (o.isMesh) {
            o.material = new THREE.MeshStandardMaterial({
              color: 0xd7263d, emissive: 0x5a0a12, roughness: 0.45, metalness: 0.05
            });
          }
        });
      });
      this.el.appendChild(this.pinoEl);

      // Rótulo
      var canvas = document.createElement('canvas');
      canvas.width = 512; canvas.height = 232;
      this.ctx = canvas.getContext('2d');
      this.textura = new THREE.CanvasTexture(canvas);
      if ('colorSpace' in this.textura) this.textura.colorSpace = THREE.SRGBColorSpace;
      this.rotulo = new THREE.Mesh(
        new THREE.PlaneGeometry(1, canvas.height / canvas.width),
        new THREE.MeshBasicMaterial({ map: this.textura, transparent: true, depthTest: false, depthWrite: false })
      );
      this.rotulo.renderOrder = 10;
      this.grupo.add(this.rotulo);

      this.camPos = new THREE.Vector3();
      this.minhaPos = new THREE.Vector3();
    },

    tick: function (t) {
      var estado = window.GeoPinEstado;
      var cam = this.el.sceneEl.camera;
      if (!estado || !estado.temPosicao || !cam) return;

      // 1) Altura do pino em relação aos olhos de quem filma
      var p = this.ponto;
      var dy = (p.altitudeTerreno + p.alturaTelhado + ACIMA_TELHADO) - (estado.altitudeUsuario + ALTURA_OLHO);
      this.el.object3D.position.y = dy * this.k;

      // 2) Distância (no mundo do AR.js) e escala
      cam.el.object3D.getWorldPosition(this.camPos);
      this.el.object3D.getWorldPosition(this.minhaPos);
      var dx = this.camPos.x - this.minhaPos.x;
      var dz = this.camPos.z - this.minhaPos.z;
      var distMundo = this.distMundo = Math.max(1, Math.sqrt(dx * dx + dz * dz));
      var altura = Math.max(2.5, TAMANHO_ANGULAR * distMundo);
      var s = altura / ALTURA_MODELO;

      // 3) Billboard: pino e rótulo de frente para a câmera (só no eixo vertical)
      var giro = Math.atan2(dx, dz);
      var flutua = Math.sin(t / 650 + this.fase) * altura * 0.04;
      var o3 = this.pinoEl.object3D;
      o3.scale.set(s, s, s);
      o3.rotation.y = giro;
      o3.position.y = -BASE_MODELO * s + flutua;

      var largura = altura * 1.6;
      this.rotulo.scale.set(largura, largura, 1);
      this.rotulo.position.y = altura * 1.12 + largura * 0.23 + flutua;
      this.rotulo.rotation.y = giro;

      // 4) Texto do rótulo (só redesenha quando muda)
      var distReal = GeoPinGeo.distancia(estado, p);
      var destaque = estado.alvoId === p.id;
      var texto = p.nome + '|' + GeoPinGeo.formataDist(distReal) + '|' + destaque;
      if (texto !== this.textoAtual) {
        var partes = texto.split('|');
        desenhaRotulo(this.ctx, partes[0], partes[1], destaque);
        this.textura.needsUpdate = true;
        this.textoAtual = texto;
      }
    },

    remove: function () {
      this.system.remove(this);
      this.el.object3D.remove(this.grupo);
      this.textura.dispose();
    }
  });
})();
