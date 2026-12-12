/* Modulo «Dislocamento, TPC e densità» (lezione 18). Dalle slide: Δ = ∇ · ρ (slide 2–3); dislocamento leggero
   e pesante, bagnasciuga (slide 6–7); riserva di spinta = Δ immersa fino al ponte di bordo libero − Δ attuale (slide 8);
   TPC = AW / 100 · ρ (slide 10); a nave scarica la nave si immerge di più (slide 13); δT = Δ / TPC · (1,025 − ρ) / ρ
   in cm (slide 20); FWA = Δ / (40 · TPC) (slide 21); densità 1,014 e 1,008 dagli esempi della slide 22.
   Come nella lezione 18 del libro: la nave è lo scafo comune (disegno di 90 m), dislocamento e TPC sono calcolati
   dalla sua forma; nave scarica a 3 m (scelta per il disegno), marca estiva a 6 m, ponte di bordo libero a 7,2 m.
   Solo nel laboratorio: si può imbarcare più della riserva di spinta, e la nave va a fondo (valori esagerati). */
(function () {
  'use strict';
  var L = Lab, I = L.Idro, S = L.S, f = L.f, fs = L.fs, mig = L.mig, clamp = L.clamp, $ = L.$;
  var RHO = I.RHO, T_SCARICA = 3, T_ESTIVA = 6, PONTE = Scafo.PONTE;
  var ACQUE = [[1.025, 'Mare'], [1.014, '1,014'], [1.008, '1,008'], [1.000, 'Dolce']];
  var D_SCARICA = I.disl(T_SCARICA), DW = I.disl(T_ESTIVA) - D_SCARICA;
  var MAX_C = Math.ceil((I.disl(PONTE) - D_SCARICA) / 100) * 100;     // fondo scala: nave al ponte, in mare
  var OLTRE = 9000, PROF_VASCA = 1.6 / S;                              // valori esagerati: la nave può andare a fondo
  var stato = { carico: 0, rho: RHO, ultimo: null, cm: {}, Tv: null, giu: 0, mano: null };
  var calc = null;

  /* ---------- conti ---------- */
  function ricalcola() {
    var s = stato, D = D_SCARICA + s.carico, Dp = I.disl(PONTE, s.rho);
    var affonda = D >= Dp, T = affonda ? PONTE : I.immersione(D, s.rho);
    var Tmare = I.immersione(D, RHO), tpcMare = I.tpc(Math.min(Tmare, PONTE), RHO);
    calc = {
      D: D, T: T, affonda: affonda, TPC: I.tpc(T, s.rho), riserva: Dp - D, Dp: Dp,
      Tmare: Tmare, tpcMare: tpcMare,
      dTv: (T - Tmare) * 100,                                           // cm, nave disegnata
      dTf: D / tpcMare * (RHO - s.rho) / s.rho,                         // cm, formula della slide 20
      FWA: D / (40 * tpcMare),                                          // cm, slide 21
      V: D / s.rho
    };
    L.sporca();
    return calc;
  }
  function imposta(c, daMano) {
    var prima = calc || ricalcola(), Ta = prima.T, tA = prima.TPC, vecchio = stato.carico;
    stato.carico = Math.round(clamp(c, 0, OLTRE));
    if (!daMano) stato.mano = null;
    ricalcola();
    var dP = stato.carico - vecchio;
    if (dP !== 0 && !prima.affonda && !calc.affonda) {
      stato.ultimo = { dP: dP, Ta: Ta, Tb: calc.T, tA: tA, cm: (calc.T - Ta) * 100, stima: dP / tA, rho: stato.rho };
      if (dP === 100 && Ta < 3.5 && stato.rho === RHO) stato.cm.scarica = stato.ultimo;
      if (dP === 100 && Ta > 5.5 && stato.rho === RHO) stato.cm.carica = stato.ultimo;
    }
    sincronizza();
  }
  function cambia(d) { imposta(stato.carico + d); }
  function acqua(r) { stato.rho = r; ricalcola(); sincronizza(); }
  function situazione(n) {
    if (n === 'scarica') imposta(0);
    if (n === 'estiva') imposta(Math.round(DW));
    if (n === 'ponte') imposta(Math.floor(I.disl(PONTE, stato.rho) - D_SCARICA) - 1);
  }
  function sincronizza() {
    var c = $('c-carico'); if (c && document.activeElement !== c) c.value = stato.carico;
    var r = $('c-rho'); if (r && document.activeElement !== r) r.value = stato.rho;
  }

  function passo(dt) {
    if (!calc) return;
    var s = stato, k = 1 - Math.exp(-dt / 0.8), mosso = false;
    if (s.Tv === null) { s.Tv = calc.T; mosso = true; }
    if (Math.abs(calc.T - s.Tv) > 1e-4) { s.Tv += (calc.T - s.Tv) * k; mosso = true; } else s.Tv = calc.T;
    var giuT = calc.affonda ? PROF_VASCA - 2 : 0;
    if (Math.abs(giuT - s.giu) > 0.01) { s.giu += clamp(giuT - s.giu, -dt * 3, dt * 3); mosso = true; }
    if (mosso) L.sporca();
  }

  /* ---------- scena: carico in coperta, marca estiva, riserva di spinta ---------- */
  var mod = L.modello, carico, riserva = [], marche = [], eMarca, eCarico, eRiserva, eAcqua, pMarca, Tris = -1;
  var tinta = function (c, o) { return new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, transparent: !!o, opacity: o || 1 }); };
  function creaSegni() {
    // il carico sta in coperta sopra le boccaporte, da 26 a 64 m (scafo comune)
    var g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
    carico = new THREE.Mesh(g, tinta(0x5B6B7C)); carico.position.set(45, 8.02, 0); mod.add(carico);
    // marca estiva: una tacca a centro nave, sui due fianchi, a 6 m
    [1, -1].forEach(function (lato) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 0.15), new THREE.MeshBasicMaterial({ color: 0xC9A227 }));
      m.position.set(45, T_ESTIVA, lato * (Scafo.mezza(0.5, T_ESTIVA) + 0.1)); mod.add(m); marche.push(m);
      var r = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xE0B43A, transparent: true, opacity: 0.24, depthWrite: false, side: THREE.DoubleSide }));
      r.renderOrder = 4; r.userData.lato = lato; mod.add(r); riserva.push(r);
    });
    pMarca = L.punto(0xC9A227, 0.03, L.scafo); pMarca.position.copy(L.daScafo(51, T_ESTIVA, Scafo.mezza(0.57, T_ESTIVA) + 0.2));
    eMarca = L.etichetta('marca estiva', '#C9A227', L.scafo, 0.04); eMarca.position.copy(L.daScafo(62, PONTE + 4, Scafo.mezza(0.69, PONTE) + 4));
    eCarico = L.etichetta('Carico', '#93a7ba', L.scafo, 0.045);
    eRiserva = L.etichetta('Riserva di spinta', '#E0B43A', L.scafo, 0.04);
    eAcqua = L.etichetta('ρ', '#3fa6dc', L.nave, 0.045); eAcqua.position.set(-1.9, 0.1, 3.4);
  }
  // fascia ocra fra il galleggiamento e il ponte: il bordo libero stagno che darebbe la riserva di spinta
  function rifaiRiserva(T) {
    if (Math.abs(T - Tris) < 0.02) return;
    Tris = T;
    riserva.forEach(function (r) {
      r.geometry.dispose();
      r.geometry = Scafo.fiancata(0.005, 0.995, T, 12, r.userData.lato);
      r.visible = T < PONTE - 0.03;
    });
  }
  function aggiornaScena() {
    if (!calc) ricalcola();
    var s = stato, T = s.Tv === null ? calc.T : s.Tv;
    L.assetto.position.set(0, -(T + s.giu) * S, 0);
    var h = 0.3 + Math.min(s.carico, OLTRE) / DW * 4;
    carico.visible = s.carico > 0; carico.scale.set(38, h, 9.6);
    rifaiRiserva(T);
    eCarico.cambia('Carico ' + mig(s.carico) + ' t'); eCarico.position.copy(L.daScafo(45, 8 + h + 3, 0));
    eRiserva.visible = !calc.affonda && T < PONTE - 0.03;
    eRiserva.cambia('Riserva di spinta ' + mig(Math.max(0, calc.riserva)) + ' t'); eRiserva.position.copy(L.daScafo(14, (T + PONTE) / 2 + 2.5, -Scafo.mezza(0.15, 6) - 3));
    eAcqua.cambia('ρ ' + f(s.rho, 3) + ' t/m³');
  }

  /* ---------- parole ---------- */
  function descrivi() {
    var c = calc, s = stato, u = s.ultimo;
    if (c.affonda) return { t: 'LA NAVE AFFONDA', c: '#f0605d', frase: 'Δ = ' + mig(c.D) + ' t è più della spinta che la nave può avere immersa fino al ponte di bordo libero (' + mig(c.Dp) + ' t): la riserva di spinta è finita. Sbarca carico.' };
    if (s.mano && s.mano.p) return { t: 'SPINTA ' + (s.mano.p > 0 ? 'IN PIÙ ' : 'IN MENO ') + mig(Math.abs(s.mano.p)) + ' t', c: '#5fe0a0', frase: 'Hai ' + (s.mano.p > 0 ? 'immerso' : 'sollevato') + ' lo scafo di ' + f(Math.abs(s.mano.dT), 0) + ' cm: il volume di carena cambia e la spinta con lui. È il peso che bisognerebbe ' + (s.mano.p > 0 ? 'imbarcare' : 'sbarcare') + ' per avere la stessa immersione (slide 5).' };
    if (s.rho === RHO && c.T > T_ESTIVA + 0.003) return { t: 'MARCA ESTIVA SOMMERSA', c: '#f08a3d', frase: 'È contro la Load Lines Convention. Resta una riserva di spinta di ' + mig(c.riserva) + ' t: con altro peso la nave si immerge fino al ponte (slide 7–8).' };
    if (s.rho !== RHO) return { t: 'ACQUA ρ ' + f(s.rho, 3) + ' · T ' + f(c.T, 2) + ' m', c: '#3fa6dc', frase: 'Stesso peso, acqua meno densa: serve più volume di carena. La nave si immerge di ' + f(c.dTv, 1) + ' cm rispetto al mare; con la formula ' + f(c.dTf, 1) + ' cm (slide 20).' };
    if (!s.carico) return { t: 'NAVE SCARICA · T ' + f(c.T, 2) + ' m', c: '#93a7ba', frase: 'Dislocamento leggero: nave allestita, senza carico. Imbarca un peso e guarda di quanto si immerge (slide 6).' };
    if (u && u.rho === s.rho) return { t: (u.dP > 0 ? 'IMBARCATE ' : 'SBARCATE ') + mig(Math.abs(u.dP)) + ' t · ' + f(Math.abs(u.cm), 1) + ' cm', c: '#5fe0a0', frase: 'La nave ' + (u.dP > 0 ? 'si immerge' : 'emerge') + ' di ' + f(Math.abs(u.cm), 1) + ' cm. Con il TPC di partenza: ' + mig(Math.abs(u.dP)) + ' / ' + f(u.tA, 2) + ' = ' + f(Math.abs(u.stima), 1) + ' cm (slide 10).' };
    return { t: 'T ' + f(c.T, 2) + ' m · Δ ' + mig(c.D) + ' t', c: '#5fe0a0', frase: 'Imbarca o sbarca con i pulsanti, il cursore o trascinando il carico.' };
  }

  /* ---------- scala di solidità ---------- */
  function tela(id) {
    var t = $(id), dpr = Math.min(window.devicePixelRatio || 1, 2), W = t.clientWidth, H = t.clientHeight;
    if (!W) return null;
    if (t.width !== Math.round(W * dpr)) { t.width = Math.round(W * dpr); t.height = Math.round(H * dpr); }
    var x = t.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    return { x: x, W: W, H: H };
  }
  function scrivi(x, k, s, px, py, col, al, peso) { x.fillStyle = col; x.font = (peso || '') + ' ' + (11 * k) + 'px Atkinson, sans-serif'; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(s, px, py); }
  function disegnaScala(x, X0, Y0, W, H, k) {
    var c = calc, s = stato, ml = 38 * k, mb = 22 * k, w = W - ml - 12 * k, h = H - mb - 14 * k;
    var DMAX = Math.ceil(I.disl(8) / 1000) * 1000, TMAX = 8;
    var px = function (D) { return X0 + ml + D / DMAX * w; }, py = function (T) { return Y0 + 10 * k + h - T / TMAX * h; };
    x.strokeStyle = '#6d8193'; x.lineWidth = 1.2 * k; x.beginPath(); x.moveTo(px(0), py(TMAX)); x.lineTo(px(0), py(0)); x.lineTo(px(DMAX), py(0)); x.stroke();
    for (var t = 0; t <= 8; t += 2) scrivi(x, k, String(t), px(0) - 6 * k, py(t), '#93a7ba', 'right');
    for (var d = 0; d <= DMAX; d += 2000) scrivi(x, k, mig(d), px(d), py(0) + 11 * k, '#93a7ba', 'center');
    scrivi(x, k, 'T (m)', X0 + 2 * k, Y0 + 6 * k, '#e6edf3', 'left', '700'); scrivi(x, k, 'Δ (t)', px(DMAX), py(0) - 9 * k, '#e6edf3', 'right', '700');
    [[T_SCARICA, 'scarica'], [T_ESTIVA, 'marca estiva'], [PONTE, 'ponte']].forEach(function (r) {
      x.strokeStyle = r[0] === T_ESTIVA ? '#C9A227' : '#6d8193'; x.lineWidth = k; x.setLineDash([5 * k, 4 * k]);
      x.beginPath(); x.moveTo(px(0), py(r[0])); x.lineTo(px(DMAX), py(r[0])); x.stroke(); x.setLineDash([]);
      scrivi(x, k, r[1], px(0) + 5 * k, py(r[0]) - 7 * k, r[0] === T_ESTIVA ? '#e0b43a' : '#93a7ba', 'left');
    });
    // curva in mare e, se diversa, nell'acqua scelta
    var curva = function (rho, col, sp) {
      x.strokeStyle = col; x.lineWidth = sp * k; x.beginPath();
      for (var i = 0; i <= 80; i++) { var T = i / 10, X = px(I.disl(T, rho)), Y = py(T); if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }
      x.stroke();
    };
    curva(RHO, '#3fa6dc', 2.6);
    if (s.rho !== RHO) { curva(s.rho, '#9fe3ff', 1.6); scrivi(x, k, 'ρ ' + f(s.rho, 3), px(I.disl(7.6, s.rho)) + 4 * k, py(7.6), '#9fe3ff', 'left'); }
    if (!c.affonda) {
      // TPC: la pendenza della curva nel punto
      x.fillStyle = '#f4b63f'; x.beginPath(); x.arc(px(c.D), py(c.T), 5 * k, 0, Math.PI * 2); x.fill();
      scrivi(x, k, mig(c.D) + ' t · ' + f(c.T, 2) + ' m', px(c.D) + 8 * k, py(c.T) + 9 * k, '#f4b63f', 'left', '700');
    } else scrivi(x, k, 'Δ ' + mig(c.D) + ' t: fuori scala, la nave affonda', px(DMAX), py(1), '#f0605d', 'right', '700');
  }

  function aggiornaDOM() {
    var c = calc, s = stato, d = descrivi(), u = s.ultimo;
    var st = $('stato'); st.textContent = d.t; st.style.color = d.c; $('frase').textContent = d.frase;
    $('v-d').textContent = mig(c.D) + ' t'; $('v-t').textContent = c.affonda ? '—' : f(c.T, 3) + ' m';
    $('v-tpc').textContent = c.affonda ? '—' : f(c.TPC, 2) + ' t/cm'; $('v-ris').textContent = c.affonda ? 'finita' : mig(c.riserva) + ' t';
    $('o-carico').textContent = mig(s.carico) + ' t'; $('o-rho').textContent = f(s.rho, 3) + ' t/m³';
    document.querySelectorAll('[data-rho]').forEach(function (b) { b.classList.toggle('attivo', parseFloat(b.dataset.rho) === s.rho); });
    var h = 'Δ = Δ<sub>leggero</sub> + carico = ' + mig(D_SCARICA) + ' + ' + mig(s.carico) + ' = <strong>' + mig(c.D) + ' t</strong><br>' +
      '∇ = Δ / ρ = ' + mig(c.D) + ' / ' + f(s.rho, 3) + ' = <strong>' + mig(c.V) + ' m³</strong> di carena';
    if (!c.affonda) h += ' → T = <strong>' + f(c.T, 3) + ' m</strong><br>TPC = A<sub>W</sub> / 100 · ρ = ' + mig(I.area(c.T)) + ' / 100 · ' + f(s.rho, 3) + ' = <strong>' + f(c.TPC, 2) + ' t/cm</strong>';
    $('calc-d').innerHTML = h;
    var g = u ? (u.dP > 0 ? '+' : '−') + mig(Math.abs(u.dP)) + ' t da T ' + f(u.Ta, 3) + ' m: la nave disegnata ' + (u.dP > 0 ? 'si immerge' : 'emerge') + ' di <strong>' + f(Math.abs(u.cm), 1) + ' cm</strong>.<br>Con il TPC di partenza: δT = p / TPC = ' + mig(Math.abs(u.dP)) + ' / ' + f(u.tA, 2) + ' = <strong>' + f(Math.abs(u.stima), 1) + ' cm</strong>' + (Math.abs(Math.abs(u.cm) - Math.abs(u.stima)) >= 0.5 ? ' <span class="no">differenza ' + f(Math.abs(Math.abs(u.cm) - Math.abs(u.stima)), 1) + ' cm: il TPC cambia con l\'immersione</span>' : '') : 'Imbarca o sbarca un peso.';
    if (s.cm.scarica && s.cm.carica) g += '<br>100 t a nave scarica: <strong>' + f(s.cm.scarica.cm, 1) + ' cm</strong>; quasi a pieno carico: <strong>' + f(s.cm.carica.cm, 1) + ' cm</strong>.';
    $('calc-p').innerHTML = g;
    $('calc-r').innerHTML = 'Riserva di spinta = Δ al ponte − Δ attuale = ' + mig(c.Dp) + ' − ' + mig(c.D) + ' = <strong>' + (c.affonda ? '<span class="no">' + mig(c.riserva) + ' t: finita</span>' : mig(c.riserva) + ' t') + '</strong><br>' +
      'Portata lorda dello scafo disegnato: DW = Δ pesante − Δ leggero = ' + mig(I.disl(T_ESTIVA)) + ' − ' + mig(D_SCARICA) + ' = <strong>' + mig(DW) + ' t</strong>';
    var a = 'In mare (ρ 1,025) lo stesso Δ galleggerebbe a T ' + f(Math.min(c.Tmare, PONTE), 3) + ' m, con TPC ' + f(c.tpcMare, 2) + ' t/cm.<br>';
    if (s.rho === RHO) a += 'Scegli un\'acqua meno densa: il peso resta uguale.';
    else a += 'δT = Δ / TPC · (1,025 − ρ) / ρ = ' + mig(c.D) + ' / ' + f(c.tpcMare, 2) + ' · (1,025 − ' + f(s.rho, 3) + ') / ' + f(s.rho, 3) + ' = <strong>' + f(c.dTf, 1) + ' cm</strong><br>Nave disegnata: <strong>' + (c.affonda ? '<span class="no">affonda</span>' : f(c.dTv, 1) + ' cm') + '</strong>';
    a += '<br>FWA = Δ / (40 · TPC) = ' + mig(c.D) + ' / (40 · ' + f(c.tpcMare, 2) + ') = <strong>' + f(c.FWA, 1) + ' cm</strong>' + (s.rho === 1 ? ': in acqua dolce δT è proprio la FWA' : '');
    $('calc-a').innerHTML = a;
    var t = tela('scala'); if (t) disegnaScala(t.x, 0, 0, t.W, t.H, 1);
  }

  /* ---------- visore ---------- */
  var BOT = L.righeBottoni([
    [['m1', '−100 t', function () { cambia(-100); }], ['p1', '+100 t', function () { cambia(100); }]],
    [['m2', '−1000 t', function () { cambia(-1000); }], ['p2', '+1000 t', function () { cambia(1000); }]],
    [['ma', 'Mare 1,025', function () { acqua(RHO); }], ['do', 'Dolce 1,000', function () { acqua(1); }]],
    [['esci', 'Esci dal visore', function () { L.esci(); }, '#7a2330']]
  ], 640);
  function disegnaComandi(p) {
    var x = p.x, d = descrivi(), c = calc;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 46px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Dislocamento e TPC', 40, 72);
    x.strokeStyle = d.c; x.lineWidth = 4; L.rr(x, 40, 96, 920, 62, 14); x.stroke();
    x.fillStyle = d.c; x.font = '700 25px Atkinson, sans-serif'; x.textBaseline = 'middle'; x.fillText(d.t, 60, 128);
    x.fillStyle = '#b8c7d4'; x.font = '24px Atkinson, sans-serif';
    L.righeTesto(x, d.frase, 920).slice(0, 3).forEach(function (r, i) { x.fillText(r, 40, 188 + i * 30); });
    var v = [['Δ', mig(c.D) + ' t'], ['T', c.affonda ? '—' : f(c.T, 2) + ' m'], ['TPC', c.affonda ? '—' : f(c.TPC, 2) + ' t/cm'], ['Riserva', c.affonda ? 'finita' : mig(c.riserva) + ' t']];
    v.forEach(function (r, i) {
      var cx = 40 + (i % 2) * 470, cy = 320 + Math.floor(i / 2) * 70;
      x.font = '25px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.fillText(r[0], cx, cy);
      x.font = '700 32px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; x.fillText(r[1], cx, cy + 32);
    });
    x.font = '24px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.fillText('Carico ' + mig(stato.carico) + ' t · acqua ρ ' + f(stato.rho, 3), 40, 480);
    L.disegnaBottoni(p);
    p.tex.needsUpdate = true;
  }
  function disegnaGrafico(p) {
    var x = p.x, W = p.canvas.width, H = p.canvas.height, c = calc;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 40px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Scala di solidità', 34, 62);
    disegnaScala(x, 24, 84, W - 48, H - 200, 2.2);
    x.font = '28px Atkinson, sans-serif'; x.fillStyle = '#b8c7d4'; x.textBaseline = 'middle';
    x.fillText(stato.rho === RHO ? 'FWA = Δ / (40 · TPC) = ' + f(c.FWA, 1) + ' cm' : 'δT formula ' + f(c.dTf, 1) + ' cm · nave disegnata ' + (c.affonda ? 'affonda' : f(c.dTv, 1) + ' cm'), 34, H - 60);
    p.tex.needsUpdate = true;
  }

  var HTML = [
    '<div class="stato" id="stato">—</div>',
    '<p class="frase nota vivo" id="frase"></p>',
    '<dl class="valori">',
    '<div><dt>Δ</dt><dd id="v-d"></dd></div><div><dt>T</dt><dd id="v-t"></dd></div><div><dt>TPC</dt><dd id="v-tpc"></dd></div><div><dt>Riserva di spinta</dt><dd id="v-ris"></dd></div>',
    '</dl>',
    '<canvas class="grafico-prova" id="scala"></canvas>',
    '<p class="nota">Scala di solidità dello scafo comune: dislocamento e immersione (slide 5). La pendenza della curva è il TPC.</p>',
    '<h2>Carico</h2>',
    '<div class="griglia-btn"><button data-c="-1000">−1000 t</button><button data-c="-100">−100 t</button><button data-c="-10">−10 t</button><button data-c="10">+10 t</button><button data-c="100">+100 t</button><button data-c="1000">+1000 t</button></div>',
    '<div class="cursore"><label for="c-carico">Carico imbarcato <output id="o-carico"></output></label><input id="c-carico" type="range" min="0" max="' + MAX_C + '" step="10"></div>',
    '<div class="griglia-btn"><button data-sit="scarica">Nave scarica</button><button data-sit="estiva">Alla marca estiva</button><button data-sit="ponte">Fino al ponte</button></div>',
    '<h2>Acqua</h2>',
    '<div class="griglia-btn">' + ACQUE.map(function (a) { return '<button data-rho="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div>',
    '<div class="cursore"><label for="c-rho">Densità ρ <output id="o-rho"></output></label><input id="c-rho" type="range" min="1" max="1.025" step="0.001"></div>',
    '<h2>1 · Dislocamento e immersione</h2><div class="riquadro" id="calc-d"></div>',
    '<h2>2 · Il peso imbarcato e il TPC</h2><div class="riquadro" id="calc-p"></div>',
    '<p class="nota">Le figure di galleggiamento si restringono verso la chiglia: A<sub>W</sub> è più piccola e il TPC con lei. Per questo i calcoli con il TPC sono approssimati oltre pochi centimetri (slide 13).</p>',
    '<h2>3 · Riserva di spinta e portata</h2><div class="riquadro" id="calc-r"></div>',
    '<h2>4 · Densità diversa</h2><div class="riquadro" id="calc-a"></div>',
    '<details><summary>Come si calcola</summary><ul>',
    '<li>Il dislocamento è la misura della spinta: il peso dell\'acqua spostata. <span class="formula">Δ = ∇ · ρ</span> (slide 2–3).</li>',
    '<li>Dislocamento leggero: nave allestita senza carico; pesante: alla marca estiva. Fra i due la portata lorda <span class="formula">DW = Δ pesante − Δ leggero</span> (slide 6, 23).</li>',
    '<li>Riserva di spinta = Δ immersa fino al ponte di bordo libero − Δ al galleggiamento attuale (slide 8).</li>',
    '<li><span class="formula">TPC = A<sub>W</sub> / 100 · ρ</span>: il peso che cambia l\'immersione media di 1 cm (slide 10).</li>',
    '<li>Stesso peso, densità diversa: <span class="formula">δT = Δ / TPC · (1,025 − ρ) / ρ</span> in cm; in acqua dolce <span class="formula">FWA = Δ / (40 · TPC)</span> (slide 20–21).</li>',
    '<li>Come nel libro, la nave è lo scafo comune di 90 m: Δ, T e TPC sono calcolati dalla sua forma, non da una nave delle slide. Nave scarica a 3 m (scelta per il disegno), marca estiva a 6 m, ponte a 7,2 m.</li>',
    '<li>Solo qui, con valori esagerati: oltre la riserva di spinta la nave va a fondo.</li>',
    '</ul></details>'
  ].join('\n');
  var LEGENDA = ['<span style="--c:#5B6B7C">carico</span>', '<span style="--c:#C9A227">marca estiva</span>', '<span style="--c:#E0B43A">riserva di spinta</span>'].join('');
  var GUIDA = [
    '<li><strong>Carico:</strong> imbarca e sbarca con i pulsanti o il cursore; nella casella accanto al cursore puoi scrivere anche più della riserva di spinta.</li>',
    '<li><strong>TPC:</strong> imbarca 100 t a nave scarica e 100 t vicino al pieno carico: confronta i centimetri.</li>',
    '<li><strong>Acqua:</strong> scegli la densità. Il peso resta uguale, cambia il volume di carena.</li>',
    '<li><strong>Nel visore:</strong> ±100 t e ±1000 t, mare o acqua dolce.</li>'
  ].join('');

  L.registra({
    id: 'dislocamento', lezione: '18', menu: 'Lezione 18 · Dislocamento, TPC e densità',
    titolo: 'Dislocamento e TPC', sottotitolo: 'peso, immersione, riserva di spinta e acqua dolce',
    html: HTML, legenda: LEGENDA, guida: GUIDA, largo: true,
    bottoni: BOT, vrComandi: disegnaComandi, vrGrafico: disegnaGrafico,
    tocchi: 'trascina il carico in su o in giù, o spingi lo scafo nell\'acqua',
    vistaIniziale: 'intera', oltre: { 'c-carico': OLTRE },
    avvia: function () {
      creaSegni(); ricalcola(); sincronizza();
      // il carico si trascina: in su si imbarca, in giù si sbarca
      var c0 = 0, az = L.trascina({
        priorita: 1,
        perno: function () { return carico.getWorldPosition(new THREE.Vector3()); },
        inizio: function () { c0 = stato.carico; },
        muovi: function (d) { imposta(Math.round((c0 + d.y * 200) / 10) * 10); }   // 1 m di trascinamento (in metri di nave) = 200 t
      });
      L.afferrabile([carico], az);
      L.info(eCarico, function () { return 'Carico ' + mig(stato.carico) + ' t: trascina in su per imbarcare, in giù per sbarcare'; }, az);
      // lo scafo si spinge giù con la mano: la spinta in più è il peso che servirebbe a immergerlo così
      var T0 = 0, cm0 = 0, mano = L.trascina({
        perno: function () { return L.scafo.getWorldPosition(new THREE.Vector3()); },
        inizio: function () { T0 = calc.affonda ? PONTE - 0.01 : calc.T; cm0 = stato.carico; stato.mano = { T0: T0 }; },
        muovi: function (d) {
          var T = clamp(T0 - d.y, 0.5, PONTE - 0.01);
          imposta(Math.round(I.disl(T, stato.rho) - D_SCARICA), true);
          stato.mano = { T0: T0, dT: (T - T0) * 100, p: stato.carico - cm0 };
        },
        fine: function () { }
      });
      L.afferrabile(L.mesheScafo, mano);
      L.info(pMarca, 'Marca estiva: la linea di massimo carico in mare, in estate. Sommergerla è contro la Load Lines Convention (slide 7)');
      L.info(eRiserva, function () { return 'Riserva di spinta: la spinta del bordo libero stagno fino al ponte, ' + mig(Math.max(0, calc.riserva)) + ' t (slide 8)'; });
      L.info(eAcqua, function () { return 'Acqua di densità ' + f(stato.rho, 3) + ' t/m³: in mare in media 1,025, dolce 1,000 (slide 3)'; });
      $('c-carico').addEventListener('input', function () { imposta(parseFloat($('c-carico').value)); });
      $('c-rho').addEventListener('input', function () { acqua(Math.round(parseFloat($('c-rho').value) * 1000) / 1000); });
      document.querySelectorAll('[data-c]').forEach(function (b) { b.addEventListener('click', function () { cambia(parseFloat(b.dataset.c)); }); });
      document.querySelectorAll('[data-sit]').forEach(function (b) { b.addEventListener('click', function () { situazione(b.dataset.sit); }); });
      document.querySelectorAll('[data-rho]').forEach(function (b) { b.addEventListener('click', function () { acqua(parseFloat(b.dataset.rho)); }); });
    },
    scena: aggiornaScena, dom: aggiornaDOM, passo: passo,
    ar: function () { var d = descrivi(), e = $('ar-stato'); if (e) { e.textContent = d.t; e.style.color = d.c; } },
    verifica: {
      scarica: function (s) { return !!s.stato.cm.scarica; },
      carica: function (s) { return !!s.stato.cm.carica; },
      pieno: function (s) { return s.stato.rho === RHO && s.calc.T >= 5.97 && s.calc.T <= T_ESTIVA + 0.003; },
      mano: function (s) { return !!(s.stato.mano && s.stato.mano.p >= 100); },
      affonda: function (s) { return s.calc.affonda; },
      salmastra: function (s) { return (s.stato.rho === 1.014 || s.stato.rho === 1.008) && Math.abs(s.calc.Tmare - T_ESTIVA) < 0.03; },
      fwa: function (s) { return s.stato.rho === 1 && Math.abs(s.calc.Tmare - T_ESTIVA) < 0.03; }
    },
    stato: function () { return { stato: stato, calc: calc, imposta: imposta, acqua: acqua, situazione: situazione, DW: DW, D_SCARICA: D_SCARICA }; }
  });
})();
