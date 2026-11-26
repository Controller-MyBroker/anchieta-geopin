/*
 * geo.js — funções geográficas usadas pelo app (sem dependências).
 * Tudo em graus decimais e metros.
 */
(function () {
  'use strict';

  var R_TERRA = 6371008.8;
  var rad = function (g) { return g * Math.PI / 180; };
  var grau = function (r) { return r * 180 / Math.PI; };

  /** Distância haversine (m) entre dois pontos {lat, lon}. */
  function distancia(a, b) {
    var dLat = rad(b.lat - a.lat);
    var dLon = rad(b.lon - a.lon);
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R_TERRA * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  /** Rumo verdadeiro (0–360°, 0 = norte, sentido horário) de a para b. */
  function rumo(a, b) {
    var y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat));
    var x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) -
      Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
    return normaliza360(grau(Math.atan2(y, x)));
  }

  function normaliza360(g) { return ((g % 360) + 360) % 360; }

  /** Diferença angular com sinal, no intervalo (-180, 180]. Positivo = b está à direita de a. */
  function difAngulo(a, b) {
    var d = normaliza360(b - a);
    return d > 180 ? d - 360 : d;
  }

  /** Nome da direção em português (8 pontos), ex.: 230° -> "SO". */
  function pontoCardeal(g) {
    var nomes = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];
    return nomes[Math.round(normaliza360(g) / 45) % 8];
  }

  /**
   * Altitude do terreno (m) por interpolação bilinear na grade do campus.
   * Fora da grade, usa a borda mais próxima.
   */
  function altitudeEm(lat, lon, grade) {
    var n = grade.n;
    var fi = (lat - grade.lat0) / grade.dlat;
    var fj = (lon - grade.lon0) / grade.dlon;
    fi = Math.max(0, Math.min(n - 1.0001, fi));
    fj = Math.max(0, Math.min(n - 1.0001, fj));
    var i = Math.floor(fi), j = Math.floor(fj);
    var ti = fi - i, tj = fj - j;
    var z = function (a, b) { return grade.z[a * n + b]; };
    var baixo = z(i, j) * (1 - tj) + z(i, j + 1) * tj;
    var cima = z(i + 1, j) * (1 - tj) + z(i + 1, j + 1) * tj;
    return baixo * (1 - ti) + cima * ti;
  }

  /**
   * O AR.js posiciona tudo em metros da projeção Web Mercator, que "esticam"
   * as distâncias horizontais por 1/cos(latitude) (~8,8 % em Jundiaí).
   * Multiplicamos as alturas pelo mesmo fator para manter os ângulos corretos.
   */
  function fatorMercator(lat) { return 1 / Math.cos(rad(lat)); }

  /** Formata distância: "86 m" ou "1,2 km". */
  function formataDist(m) {
    if (m < 1000) return Math.round(m) + ' m';
    return (m / 1000).toFixed(1).replace('.', ',') + ' km';
  }

  window.GeoPinGeo = {
    distancia: distancia,
    rumo: rumo,
    normaliza360: normaliza360,
    difAngulo: difAngulo,
    pontoCardeal: pontoCardeal,
    altitudeEm: altitudeEm,
    fatorMercator: fatorMercator,
    formataDist: formataDist
  };
})();
