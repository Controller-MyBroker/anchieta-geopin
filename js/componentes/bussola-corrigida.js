/*
 * bussola-corrigida — componente A-Frame que acerta o "norte" da câmera.
 *
 * O AR.js gira a câmera com o ângulo alpha do sensor de orientação, mas:
 *  1. No Android (evento deviceorientationabsolute) o alpha aponta para o NORTE
 *     MAGNÉTICO. Em Jundiaí ele fica ~21,9° a oeste do norte verdadeiro
 *     (declinação, modelo WMM2025). Os prédios estão em coordenadas verdadeiras,
 *     então sem correção todos os pinos ficariam 22° fora do lugar.
 *  2. No iPhone o alpha é relativo à posição em que o celular estava quando a
 *     página abriu (não aponta para norte nenhum). O Safari fornece o rumo da
 *     bússola em webkitCompassHeading; usamos ele para descobrir o deslocamento.
 *
 * O componente escreve o resultado em alphaOffset do DeviceOrientationControls
 * do AR.js (propriedade que a própria biblioteca soma ao alpha).
 * O usuário ainda pode somar um ajuste fino manual (slider em "Ajustes").
 *
 * Uso: <a-entity camera arjs-device-orientation-controls bussola-corrigida="declinacao: -21.87">
 */
(function () {
  'use strict';

  var G2R = Math.PI / 180;

  // Média circular exponencial de ângulos (graus), para suavizar o rumo do iPhone.
  function suavizaAngulo(atual, novo, fator) {
    if (atual === null) return novo;
    var d = ((novo - atual + 540) % 360) - 180;
    return (atual + d * fator + 360) % 360;
  }

  AFRAME.registerComponent('bussola-corrigida', {
    schema: {
      declinacao: { type: 'number', default: 0 },   // graus, oeste negativo
      ajusteManual: { type: 'number', default: 0 }  // graus, somado ao final
    },

    init: function () {
      this.modo = 'aguardando';          // 'android' | 'ios' | 'sem-bussola'
      this.deslocIos = null;              // graus, suavizado
      this.precisaoIos = null;
      this.ultimoEvento = 0;
      this.aoOrientar = this.aoOrientar.bind(this);

      if ('ondeviceorientationabsolute' in window) {
        this.modo = 'android';
      } else {
        window.addEventListener('deviceorientation', this.aoOrientar);
      }
    },

    remove: function () {
      window.removeEventListener('deviceorientation', this.aoOrientar);
    },

    aoOrientar: function (e) {
      this.ultimoEvento = performance.now();
      if (typeof e.webkitCompassHeading === 'number' && e.alpha !== null) {
        this.modo = 'ios';
        this.precisaoIos = e.webkitCompassAccuracy;
        // Rumo verdadeiro para onde o celular aponta:
        var rumoVerdadeiro = e.webkitCompassHeading + this.data.declinacao;
        // Alpha que o sensor "deveria" marcar se fosse referenciado ao norte verdadeiro
        // (alpha cresce no sentido anti-horário, rumo no horário):
        var alphaIdeal = 360 - rumoVerdadeiro;
        var desloc = (alphaIdeal - e.alpha + 720) % 360;
        this.deslocIos = suavizaAngulo(this.deslocIos, desloc, 0.08);
      } else if (this.modo === 'aguardando' && e.alpha !== null && !e.absolute) {
        this.modo = 'sem-bussola';
      }
    },

    /** Deslocamento total aplicado ao alpha, em graus. */
    deslocamentoGraus: function () {
      var base = 0;
      if (this.modo === 'android') base = -this.data.declinacao;
      else if (this.modo === 'ios' && this.deslocIos !== null) base = this.deslocIos;
      // Ajuste positivo: aumenta o alpha, a câmera "acha" que está mais à esquerda
      // e os pinos andam para a DIREITA na tela.
      return base + this.data.ajusteManual;
    },

    tick: function () {
      var comp = this.el.components['arjs-device-orientation-controls'];
      if (!comp || !comp._orientationControls) return;
      comp._orientationControls.alphaOffset = this.deslocamentoGraus() * G2R;
    }
  });
})();
