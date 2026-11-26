/*
 * avisos.js — mensagens na tela (toasts) e o sistema "arjs".
 *
 * O build "new-location-only" do AR.js chama sceneEl.systems.arjs._displayErrorPopup()
 * para avisar erros (câmera, GPS), mas não registra esse sistema; sem ele, as
 * mensagens viram alert() em inglês. Aqui registramos o sistema para traduzir
 * as mensagens e mostrá-las no nosso próprio aviso.
 * Precisa ser carregado ANTES do <a-scene> existir.
 */
(function () {
  'use strict';

  var TRADUCOES = [
    [/User denied access to GPS/i, 'Sem permissão para usar a localização. Libere o GPS nas configurações do navegador e recarregue.'],
    [/GPS satellites not available/i, 'GPS indisponível no momento. Vá para um lugar aberto.'],
    [/Timeout communicating with GPS/i, 'O GPS demorou para responder. Tente num lugar mais aberto.'],
    [/Webcam error/i, 'Não foi possível abrir a câmera. Libere a câmera para este site e recarregue.'],
    [/media devices API not supported/i, 'Este navegador não dá acesso à câmera.'],
    [/No orientation controls/i, null],              // aviso interno, ignorado
    [/tap the screen to activate/i, null],            // já pedimos permissão no botão "Começar"
    [/Motion & Orientation Access/i, 'Libere "Movimento e orientação" em Ajustes > Safari e recarregue.']
  ];

  var caixa = null;
  var timer = null;

  function aviso(texto, ms) {
    if (!texto) return;
    if (!caixa) {
      caixa = document.createElement('div');
      caixa.className = 'aviso';
      caixa.setAttribute('role', 'status');
      document.body.appendChild(caixa);
    }
    caixa.textContent = texto;
    caixa.classList.add('visivel');
    clearTimeout(timer);
    timer = setTimeout(function () { caixa.classList.remove('visivel'); }, ms || 6000);
  }

  function traduz(msg) {
    for (var i = 0; i < TRADUCOES.length; i++) {
      if (TRADUCOES[i][0].test(msg)) return TRADUCOES[i][1];
    }
    return msg;
  }

  if (window.AFRAME) {
    AFRAME.registerSystem('arjs', {
      _displayErrorPopup: function (msg) {
        var t = traduz(String(msg));
        if (t) aviso(t, 9000);
        console.warn('[AR.js]', msg);
      }
    });
  }

  window.GeoPinAviso = aviso;
})();
