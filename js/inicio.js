/*
 * inicio.js — página inicial: mapa Leaflet com os 6 pontos, lista,
 * tabela de distâncias e escolha do ponto para o modo simulado.
 */
(function () {
  'use strict';

  var DADOS = window.GEOPIN_DADOS;
  var G = window.GeoPinGeo;
  var nomes = {};
  DADOS.pontos.forEach(function (p) { nomes[p.id] = p.nome; });

  // Menor distância (texto da seção)
  var md = DADOS.menorDistancia;
  document.getElementById('menor-par').textContent = nomes[md.de] + ' e ' + nomes[md.para];
  document.getElementById('menor-dist').textContent = Math.round(md.metros) + ' m';

  // Lista
  var lista = document.getElementById('lista-pontos');
  DADOS.pontos.forEach(function (p) {
    var li = document.createElement('li');
    li.innerHTML = '<span class="lista-id">' + p.id + '</span><span><b>' + p.nome + '</b><small>' +
      p.lat.toFixed(5) + ', ' + p.lon.toFixed(5) + ' · terreno ' + p.altitudeTerreno + ' m</small></span>';
    li.dataset.id = p.id;
    lista.appendChild(li);
  });

  // Tabela de distâncias
  var ids = DADOS.pontos.map(function (p) { return p.id; });
  var html = '<thead><tr><th></th>' + ids.map(function (i) { return '<th>' + i + '</th>'; }).join('') + '</tr></thead><tbody>';
  ids.forEach(function (a) {
    html += '<tr><th>' + a + '</th>' + ids.map(function (b) {
      var d = DADOS.distancias[a][b];
      return '<td' + (a === b ? ' class="zero"' : '') + '>' + (a === b ? '—' : Math.round(d)) + '</td>';
    }).join('') + '</tr>';
  });
  document.getElementById('tabela-dist').innerHTML = html + '</tbody>';

  // Mapa
  if (!window.L) return;
  var mapa = L.map('mapa-campus', { scrollWheelZoom: false, zoomSnap: 0.25 });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(mapa);

  var limites = [];
  var marcadores = {};
  DADOS.pontos.forEach(function (p) {
    var icone = L.divIcon({
      className: 'marcador',
      html: '<span class="marcador-pino"></span><span class="marcador-rotulo">' + p.nome + '</span>',
      iconSize: [22, 30], iconAnchor: [11, 30]
    });
    marcadores[p.id] = L.marker([p.lat, p.lon], { icon: icone, keyboard: false }).addTo(mapa);
    limites.push([p.lat, p.lon]);
  });
  mapa.fitBounds(limites, { paddingTopLeft: [30, 30], paddingBottomRight: [130, 40] });

  lista.addEventListener('click', function (e) {
    var li = e.target.closest('li');
    if (li) mapa.setView(marcadores[li.dataset.id].getLatLng(), 18);
  });

  // Ponto do modo simulado
  var padrao = [-23.21505, -46.89060];
  var simIcone = L.divIcon({ className: 'marcador-sim', html: '<span>Você</span>', iconSize: [46, 46], iconAnchor: [23, 23] });
  var sim = L.marker(padrao, { icon: simIcone, draggable: true }).addTo(mapa);
  var btn = document.getElementById('btn-simular');
  var texto = document.getElementById('sim-coord');

  function escolher(latlng, ehPadrao) {
    sim.setLatLng(latlng);
    btn.href = 'ra.html?sim=1&lat=' + latlng.lat.toFixed(6) + '&lon=' + latlng.lng.toFixed(6);
    if (ehPadrao) return;
    var maisPerto = DADOS.pontos.map(function (p) {
      return { p: p, d: G.distancia({ lat: latlng.lat, lon: latlng.lng }, p) };
    }).sort(function (a, b) { return a.d - b.d; })[0];
    texto.textContent = latlng.lat.toFixed(5) + ', ' + latlng.lng.toFixed(5) +
      ' (a ' + G.formataDist(maisPerto.d) + ' do ' + maisPerto.p.nome + ')';
  }
  escolher(L.latLng(padrao[0], padrao[1]), true);
  mapa.on('click', function (e) { escolher(e.latlng); });
  sim.on('dragend', function () { escolher(sim.getLatLng()); });
})();
