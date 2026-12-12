/* Modulo «Dalle sezioni al dislocamento» (lezione 17, con la 18).
   Dalle slide della lezione 17: metodo dei trapezi (moltiplicatori 0,5 – 1 – … – 1 – 0,5) e di Simpson
   (1 – 4 – 2 – 4 – … – 4 – 1, area = dx/3 · Σ, solo con un numero pari di intervalli) (slide 7–12);
   le aree delle sezioni immerse, riportate lungo la nave, formano la curva delle aree: la sua quadratura dà
   il volume di carena, m² × m = m³ (slide 16). Dalla lezione 18: Δ = ∇ · ρ e TPC = AW / 100 · ρ.
   Lo scafo è quello comune del libro (disegno di 90 m), come nella prova della lezione 17: le aree delle sezioni
   sono calcolate dalla sua forma; il volume «vero» è quello della tavola del laboratorio (lezione 18). */
(function () {
  'use strict';
  var L = Lab, I = L.Idro, S = L.S, f = L.f, fs = L.fs, mig = L.mig, clamp = L.clamp, $ = L.$;
  var RHO = I.RHO, PONTE = Scafo.PONTE;
  var stato = { T: 6, n: 4, metodo: 's', visti: {}, Tvis: null };
  var calc = null;

  /* ---------- geometria: mezza larghezza a una ascissa x e quota y ---------- */
  function mezzaA(x, y) {
    if (x < Scafo.ascissa(0, y) || x > Scafo.ascissa(1, y)) return 0;
    var a = 0, b = 1;
    for (var i = 0; i < 30; i++) { var m = (a + b) / 2; if (Scafo.ascissa(m, y) < x) a = m; else b = m; }
    var u = (a + b) / 2;
    return y > Scafo.insellatura(u) ? 0 : Scafo.mezza(u, y);
  }
  function areaSezione(x, T) { var n = 60, dy = T / n, s = 0; for (var j = 0; j < n; j++) s += mezzaA(x, (j + 0.5) * dy); return 2 * s * dy; }
  var molt = {
    t: function (i, n) { return i === 0 || i === n ? 0.5 : 1; },
    s: function (i, n) { return i === 0 || i === n ? 1 : i % 2 ? 4 : 2; }
  };
  function quadra(y, dx, metodo) {
    var n = y.length - 1;
    if (metodo === 's' && n % 2) return null;
    var s = 0; y.forEach(function (v, i) { s += v * molt[metodo](i, n); });
    return metodo === 't' ? dx * s : dx / 3 * s;
  }

  function ricalcola() {
    var s = stato, T = s.T, Lw = Scafo.ascissa(1, T), dx = Lw / s.n, A = [], y = [];
    for (var i = 0; i <= s.n; i++) { var x = i * dx; A.push(areaSezione(x, T)); y.push(mezzaA(x, T - 0.001)); }
    var V = quadra(A, dx, s.metodo), aw = quadra(y, dx, s.metodo), Vv = I.volume(T), AWv = I.area(T);
    calc = {
      T: T, Lw: Lw, dx: dx, A: A, y: y, V: V, Vv: Vv, AW: aw === null ? null : 2 * aw, AWv: AWv,
      errV: V === null ? null : (V - Vv) / Vv * 100, errA: aw === null ? null : (2 * aw - AWv) / AWv * 100
    };
    if (V !== null) s.visti[s.metodo + s.n + '@' + Math.round(T * 100)] = true;
    L.sporca();
    return calc;
  }
  function imposta(T, n, metodo) {
    if (T !== undefined && T !== null) stato.T = Math.round(clamp(T, 0.5, PONTE) * 100) / 100;
    if (n) stato.n = clamp(Math.round(n), 2, 16);
    if (metodo) stato.metodo = metodo;
    ricalcola(); sincronizza();
  }
  function sincronizza() {
    var t = $('c-T'); if (t && document.activeElement !== t) t.value = stato.T;
    var n = $('c-n'); if (n && document.activeElement !== n) n.value = stato.n;
  }
  function passo(dt) {
    if (!calc) return;
    var s = stato;
    if (s.Tvis === null) { s.Tvis = s.T; L.sporca(); return; }
    if (Math.abs(s.T - s.Tvis) > 1e-4) { s.Tvis += (s.T - s.Tvis) * (1 - Math.exp(-dt / 0.6)); L.sporca(); }
  }

  /* ---------- scena: le sezioni immerse dentro lo scafo trasparente ---------- */
  var mod = L.modello, gruppo = new THREE.Group(), chiave = '', eti = [], eV;
  var matSez = new THREE.MeshBasicMaterial({ color: 0xE0A030, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthTest: false });
  var matBordo = new THREE.LineBasicMaterial({ color: 0x8C5A10, depthTest: false, transparent: true });
  function rifaiSezioni() {
    var k = stato.T + '|' + stato.n;
    if (k === chiave) return;
    chiave = k;
    gruppo.children.slice().forEach(function (o) { gruppo.remove(o); if (o.geometry) o.geometry.dispose(); });
    var c = calc;
    for (var i = 0; i <= stato.n; i++) {
      var x = i * c.dx, pts = [], ny = 30;
      for (var j = 0; j <= ny; j++) { var yy = j / ny * c.T; pts.push(new THREE.Vector2(mezzaA(x, Math.min(yy, c.T - 0.001)), yy)); }
      for (j = ny; j >= 0; j--) { var y2 = j / ny * c.T; pts.push(new THREE.Vector2(-mezzaA(x, Math.min(y2, c.T - 0.001)), y2)); }
      if (c.A[i] < 0.05) continue;
      var sh = new THREE.Shape(pts), m = new THREE.Mesh(new THREE.ShapeGeometry(sh), matSez);
      m.rotation.y = Math.PI / 2; m.position.x = x; m.renderOrder = 15; gruppo.add(m);
      var l = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts.map(function (p) { return new THREE.Vector3(p.x, p.y, 0); })), matBordo);
      l.rotation.y = Math.PI / 2; l.position.x = x; l.renderOrder = 16; gruppo.add(l);
    }
  }
  function aggiornaScena() {
    if (!calc) ricalcola();
    var s = stato;
    L.assetto.position.set(0, -(s.Tvis === null ? s.T : s.Tvis) * S, 0); L.assetto.rotation.set(0, 0, 0);
    rifaiSezioni();
    // etichette A0…An sopra le sezioni (al massimo 9, poi solo le pari)
    eti.forEach(function (e, i) {
      var vis = i <= s.n && (s.n <= 8 || i % 2 === 0);
      e.visible = vis;
      if (vis) { e.cambia('A' + i + ' ' + mig(calc.A[i]) + ' m²'); e.position.copy(L.daScafo(i * calc.dx, Math.max(PONTE, Scafo.insellatura(i / s.n)) + 2.5 + (i % 2) * 2.2, 0)); }
    });
    eV.cambia(calc.V === null ? 'Simpson: serve un numero pari di intervalli' : '∇ ≈ ' + mig(calc.V) + ' m³ · Δ ≈ ' + mig(calc.V * RHO) + ' t');
    eV.position.copy(L.daScafo(Scafo.L / 2, 16, 0));
  }

  /* ---------- parole ---------- */
  function nomeM(m) { return m === 's' ? 'Simpson' : 'trapezi'; }
  function descrivi() {
    var c = calc;
    if (c.V === null) return { t: 'SIMPSON NON SI PUÒ · ' + stato.n + ' INTERVALLI', c: '#f0605d', frase: 'Il metodo di Simpson chiede un numero pari di intervalli, cioè un numero dispari di sezioni (slide 11). Aggiungi o togli un intervallo, o passa ai trapezi.' };
    var e = Math.abs(c.errV);
    return { t: nomeM(stato.metodo).toUpperCase() + ' · ' + stato.n + ' INTERVALLI · ERRORE ' + fs(c.errV, 2) + '%', c: e < 1 ? '#5fe0a0' : e < 3 ? '#f4b63f' : '#f08a3d', frase: 'Volume di carena a T ' + f(c.T, 2) + ' m: ' + mig(c.V) + ' m³ con ' + (stato.n + 1) + ' sezioni, ' + mig(c.Vv) + ' m³ dalla tavola. Δ = ∇ · ρ = ' + mig(c.V * RHO) + ' t.' };
  }

  /* ---------- curva delle aree delle sezioni immerse ---------- */
  function tela(id) {
    var t = $(id), dpr = Math.min(window.devicePixelRatio || 1, 2), W = t.clientWidth, H = t.clientHeight;
    if (!W) return null;
    if (t.width !== Math.round(W * dpr)) { t.width = Math.round(W * dpr); t.height = Math.round(H * dpr); }
    var x = t.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
    return { x: x, W: W, H: H };
  }
  function scrivi(x, k, s, px, py, col, al, peso) { x.fillStyle = col; x.font = (peso || '') + ' ' + (11 * k) + 'px Atkinson, sans-serif'; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(s, px, py); }
  var curvaCache = { T: -1, p: [] };
  function disegnaCurva(x, X0, Y0, W, H, k) {
    var c = calc, ml = 30 * k, mb = 22 * k, w = W - ml - 10 * k, h = H - mb - 24 * k;
    var AMAX = Math.ceil(areaSezione(Scafo.L / 2, PONTE) / 20) * 20, XMAX = Scafo.ascissa(1, PONTE);
    var px = function (xx) { return X0 + ml + xx / XMAX * w; }, py = function (a) { return Y0 + 20 * k + h - a / AMAX * h; };
    x.strokeStyle = '#6d8193'; x.lineWidth = 1.2 * k; x.beginPath(); x.moveTo(px(0), py(AMAX)); x.lineTo(px(0), py(0)); x.lineTo(px(XMAX), py(0)); x.stroke();
    for (var a = 0; a <= AMAX; a += 40) scrivi(x, k, String(a), px(0) - 5 * k, py(a), '#93a7ba', 'right');
    scrivi(x, k, 'A (m²)', X0 + 2 * k, Y0 + 9 * k, '#e6edf3', 'left', '700');
    scrivi(x, k, 'AP · poppa', px(0), py(0) + 12 * k, '#93a7ba', 'left'); scrivi(x, k, 'prua → x (m)', px(XMAX), py(0) + 12 * k, '#93a7ba', 'right');
    // curva vera, piena
    if (curvaCache.T !== c.T) { curvaCache.T = c.T; curvaCache.p = []; for (var i = 0; i <= 90; i++) { var xx = i / 90 * c.Lw; curvaCache.p.push([xx, areaSezione(xx, c.T)]); } }
    x.fillStyle = 'rgba(63,166,220,0.28)'; x.strokeStyle = '#3fa6dc'; x.lineWidth = 2 * k; x.beginPath(); x.moveTo(px(0), py(0));
    curvaCache.p.forEach(function (p) { x.lineTo(px(p[0]), py(p[1])); }); x.lineTo(px(c.Lw), py(0)); x.closePath(); x.fill(); x.stroke();
    // sezioni e approssimazione
    c.A.forEach(function (v, i) {
      x.strokeStyle = '#E0A030'; x.lineWidth = 1.5 * k; x.beginPath(); x.moveTo(px(i * c.dx), py(0)); x.lineTo(px(i * c.dx), py(v)); x.stroke();
      x.fillStyle = '#E0A030'; x.beginPath(); x.arc(px(i * c.dx), py(v), 3.5 * k, 0, Math.PI * 2); x.fill();
    });
    if (c.V !== null) {
      x.strokeStyle = '#f0605d'; x.lineWidth = 2 * k; x.beginPath();
      if (stato.metodo === 't') c.A.forEach(function (v, i) { if (i) x.lineTo(px(i * c.dx), py(v)); else x.moveTo(px(0), py(v)); });
      else for (var j = 0; j < stato.n; j += 2) {
        var p0 = c.A[j], p1 = c.A[j + 1], p2 = c.A[j + 2];
        for (var q = 0; q <= 12; q++) {
          var t = q / 6, v2 = p0 * ((t - 1) * (t - 2)) / 2 - p1 * t * (t - 2) + p2 * (t * (t - 1)) / 2, xx2 = (j + t) * c.dx;
          if (j === 0 && q === 0) x.moveTo(px(xx2), py(v2)); else x.lineTo(px(xx2), py(v2));
        }
      }
      x.stroke();
    }
  }

  function aggiornaDOM() {
    var c = calc, s = stato, d = descrivi();
    var st = $('stato'); st.textContent = d.t; st.style.color = d.c; $('frase').textContent = d.frase;
    $('o-T').textContent = f(s.T, 2) + ' m'; $('o-n').textContent = s.n + ' (' + (s.n + 1) + ' sezioni)';
    document.querySelectorAll('[data-met]').forEach(function (b) { b.classList.toggle('attivo', b.dataset.met === s.metodo); });
    $('v-v').textContent = c.V === null ? '—' : mig(c.V) + ' m³'; $('v-vv').textContent = mig(c.Vv) + ' m³';
    $('v-e').textContent = c.V === null ? '—' : fs(c.errV, 2) + '%'; $('v-d').textContent = c.V === null ? '—' : mig(c.V * RHO) + ' t';
    var righe = c.A.map(function (v, i) { var m = molt[s.metodo](i, s.n); return '<tr><td>' + i + '</td><td>' + f(i * c.dx, 2) + '</td><td>' + f(v, 1) + '</td><td>' + f(m, 1) + '</td><td>' + f(v * m, 1) + '</td></tr>'; }).join('');
    var somma = c.A.reduce(function (t, v, i) { return t + v * molt[s.metodo](i, s.n); }, 0);
    var h = 'Lunghezza al galleggiamento ' + f(c.Lw, 2) + ' m divisa in ' + s.n + ' intervalli: dx = <strong>' + f(c.dx, 3) + ' m</strong>' +
      '<table class="criteri"><tr><th>sez.</th><th>x (m)</th><th>A (m²)</th><th>molt.</th><th>A · molt.</th></tr>' + righe + '</table>';
    if (c.V === null) h += '<span class="no">Con ' + s.n + ' intervalli (numero dispari) Simpson non si può usare.</span>';
    else h += (s.metodo === 't' ? '∇ = dx · Σ = ' : '∇ = dx / 3 · Σ = ') + f(c.dx, 3) + (s.metodo === 't' ? ' · ' : ' / 3 · ') + f(somma, 1) + ' = <strong>' + mig(c.V) + ' m³</strong><br>' +
      'Dalla tavola: ' + mig(c.Vv) + ' m³ · errore <strong>' + fs(c.errV, 2) + '%</strong><br>Δ = ∇ · ρ = ' + mig(c.V) + ' · 1,025 = <strong>' + mig(c.V * RHO) + ' t</strong>';
    $('calc-v').innerHTML = h;
    $('calc-w').innerHTML = c.AW === null ? '<span class="no">Simpson chiede un numero pari di intervalli.</span>' :
      'Con le stesse stazioni, sulle mezze larghezze al galleggiamento (×2): A<sub>W</sub> = <strong>' + mig(c.AW) + ' m²</strong> (tavola ' + mig(c.AWv) + ' m², errore ' + fs(c.errA, 2) + '%)<br>' +
      'TPC = A<sub>W</sub> / 100 · ρ = ' + mig(c.AW) + ' / 100 · 1,025 = <strong>' + f(c.AW / 100 * RHO, 2) + ' t/cm</strong> (tavola ' + f(I.tpc(c.T), 2) + ' t/cm)';
    var t = tela('curva'); if (t) disegnaCurva(t.x, 0, 0, t.W, t.H, 1);
  }

  /* ---------- visore ---------- */
  var BOT = L.righeBottoni([
    [['tm', 'T − 0,5 m', function () { imposta(stato.T - 0.5); }], ['tp', 'T + 0,5 m', function () { imposta(stato.T + 0.5); }]],
    [['nm', '− intervallo', function () { imposta(null, stato.n - 1); }], ['np', '+ intervallo', function () { imposta(null, stato.n + 1); }]],
    [['mt', 'Trapezi', function () { imposta(null, null, 't'); }], ['ms', 'Simpson', function () { imposta(null, null, 's'); }]],
    [['esci', 'Esci dal visore', function () { L.esci(); }, '#7a2330']]
  ], 640);
  function disegnaComandi(p) {
    var x = p.x, d = descrivi(), c = calc;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 46px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Dalle sezioni al volume', 40, 72);
    x.strokeStyle = d.c; x.lineWidth = 4; L.rr(x, 40, 96, 920, 62, 14); x.stroke();
    x.fillStyle = d.c; x.font = '700 24px Atkinson, sans-serif'; x.textBaseline = 'middle'; x.fillText(d.t, 60, 128);
    x.fillStyle = '#b8c7d4'; x.font = '24px Atkinson, sans-serif';
    L.righeTesto(x, d.frase, 920).slice(0, 3).forEach(function (r, i) { x.fillText(r, 40, 188 + i * 30); });
    [['T', f(c.T, 2) + ' m'], ['Intervalli', String(stato.n)], ['∇ calcolato', c.V === null ? '—' : mig(c.V) + ' m³'], ['∇ tavola', mig(c.Vv) + ' m³']].forEach(function (r, i) {
      var cx = 40 + (i % 2) * 470, cy = 320 + Math.floor(i / 2) * 70;
      x.font = '25px Atkinson, sans-serif'; x.fillStyle = '#93a7ba'; x.fillText(r[0], cx, cy);
      x.font = '700 32px Atkinson, sans-serif'; x.fillStyle = '#e6edf3'; x.fillText(r[1], cx, cy + 32);
    });
    L.disegnaBottoni(p);
    p.tex.needsUpdate = true;
  }
  function disegnaGrafico(p) {
    var x = p.x, W = p.canvas.width, H = p.canvas.height;
    L.fondoPannello(p);
    x.fillStyle = '#e6edf3'; x.font = '700 40px Bitter, serif'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    x.fillText('Curva delle aree delle sezioni immerse', 34, 62);
    disegnaCurva(x, 24, 84, W - 48, H - 130, 2.4);
    p.tex.needsUpdate = true;
  }

  var HTML = [
    '<div class="stato" id="stato">—</div>',
    '<p class="frase nota vivo" id="frase"></p>',
    '<dl class="valori">',
    '<div><dt>∇ calcolato</dt><dd id="v-v"></dd></div><div><dt>∇ della tavola</dt><dd id="v-vv"></dd></div><div><dt>Errore</dt><dd id="v-e"></dd></div><div><dt>Δ = ∇ · ρ</dt><dd id="v-d"></dd></div>',
    '</dl>',
    '<canvas class="grafico-prova" id="curva"></canvas>',
    '<p class="nota">In azzurro la curva delle aree delle sezioni immerse dello scafo; in ocra le sezioni usate, in rosso la linea del metodo (rette per i trapezi, archi di parabola per Simpson).</p>',
    '<h2>Immersione e sezioni</h2>',
    '<div class="cursore"><label for="c-T">Immersione T <output id="o-T"></output></label><input id="c-T" type="range" min="0.5" max="7.2" step="0.05"></div>',
    '<div class="griglia-btn"><button data-T="3">Nave scarica 3 m</button><button data-T="6">Marca estiva 6 m</button><button data-T="7.2">Al ponte 7,2 m</button></div>',
    '<div class="cursore"><label for="c-n">Intervalli <output id="o-n"></output></label><input id="c-n" type="range" min="2" max="16" step="1"></div>',
    '<div class="griglia-btn"><button data-met="t">Trapezi</button><button data-met="s">Simpson</button></div>',
    '<h2>1 · Volume di carena</h2><div class="riquadro" id="calc-v"></div>',
    '<h2>2 · Galleggiamento e TPC</h2><div class="riquadro" id="calc-w"></div>',
    '<details><summary>Come si calcola</summary><ul>',
    '<li>Ogni sezione immersa ha un\'area A; riportate lungo la nave formano la curva delle aree delle sezioni immerse. La sua quadratura dà m² × m = m³: il volume di carena (lezione 17, slide 16).</li>',
    '<li>Trapezi: <span class="formula">dx · (0,5·A₀ + A₁ + … + A<sub>n−1</sub> + 0,5·A<sub>n</sub>)</span>. Simpson: <span class="formula">dx/3 · (A₀ + 4A₁ + 2A₂ + … + 4A<sub>n−1</sub> + A<sub>n</sub>)</span>, solo con un numero pari di intervalli (slide 7–12).</li>',
    '<li>Poi <span class="formula">Δ = ∇ · ρ</span> e, con le mezze larghezze al galleggiamento, <span class="formula">TPC = A<sub>W</sub> / 100 · ρ</span> (lezione 18).</li>',
    '<li>Le aree delle sezioni sono calcolate dalla forma dello scafo comune del libro (disegno di 90 m), non da una nave delle slide. Il volume «della tavola» è quello calcolato fitto, ogni centimetro, come nella lezione 18.</li>',
    '</ul></details>'
  ].join('\n');
  var LEGENDA = ['<span style="--c:#E0A030">sezioni immerse</span>', '<span style="--c:#3fa6dc">curva delle aree</span>', '<span style="--c:#f0605d">metodo</span>'].join('');
  var GUIDA = [
    '<li><strong>Immersione:</strong> scegli T; la nave si immerge e le sezioni si ritagliano sotto il galleggiamento.</li>',
    '<li><strong>Sezioni:</strong> scegli quanti intervalli e il metodo; la tabella mostra aree, moltiplicatori e somma, come nell\'esempio svolto della lezione 17.</li>',
    '<li><strong>Confronto:</strong> il volume calcolato con poche sezioni si confronta con quello della tavola; da lì Δ e TPC.</li>',
    '<li><strong>Nel visore:</strong> ±0,5 m di immersione, ± un intervallo, trapezi o Simpson.</li>'
  ].join('');

  var trasparenze = [];
  L.registra({
    id: 'volume', lezione: '17', menu: 'Lezione 17 · Dalle sezioni al dislocamento',
    titolo: 'Dalle sezioni al volume', sottotitolo: 'curva delle aree, trapezi e Simpson, Δ e TPC',
    html: HTML, legenda: LEGENDA, guida: GUIDA, largo: true,
    bottoni: BOT, vrComandi: disegnaComandi, vrGrafico: disegnaGrafico,
    tocchi: 'trascina lo scafo in su o in giù per cambiare immersione',
    vistaIniziale: 'intera',
    avvia: function () {
      // scafo velato: le sezioni si vedono dentro
      mod.traverse(function (o) { if (o.isMesh && o.material && !o.material.transparent) { o.material.transparent = true; o.material.opacity = 0.35; o.material.depthWrite = false; trasparenze.push(o); } });
      mod.add(gruppo);
      for (var i = 0; i <= 16; i++) eti.push(L.etichetta('A' + i, '#E0A030', L.scafo, 0.032));
      eV = L.etichetta('∇', '#f0605d', L.scafo, 0.045);
      ricalcola(); sincronizza();
      var T0 = 0, az = L.trascina({
        perno: function () { return L.scafo.getWorldPosition(new THREE.Vector3()); },
        inizio: function () { T0 = stato.T; },
        muovi: function (d) { imposta(Math.round((T0 - d.y) * 20) / 20); }
      });
      L.afferrabile(L.mesheScafo, az);
      L.info(eV, function () { return 'Volume di carena con ' + (stato.n + 1) + ' sezioni e ' + nomeM(stato.metodo) + ': ' + (calc.V === null ? 'non si può' : mig(calc.V) + ' m³'); });
      $('c-T').addEventListener('input', function () { imposta(parseFloat($('c-T').value)); });
      $('c-n').addEventListener('input', function () { imposta(null, parseInt($('c-n').value, 10)); });
      document.querySelectorAll('[data-T]').forEach(function (b) { b.addEventListener('click', function () { imposta(parseFloat(b.dataset.T)); }); });
      document.querySelectorAll('[data-met]').forEach(function (b) { b.addEventListener('click', function () { imposta(null, null, b.dataset.met); }); });
    },
    scena: aggiornaScena, dom: aggiornaDOM, passo: passo,
    ar: function () { var d = descrivi(), e = $('ar-stato'); if (e) { e.textContent = d.t; e.style.color = d.c; } },
    verifica: {
      simpson: function (s) { return s.stato.metodo === 's' && s.stato.n === 4 && Math.abs(s.stato.T - 6) < 0.01; },
      dispari: function (s) { return s.stato.metodo === 's' && s.stato.n % 2 === 1; },
      trapezi: function (s) { return s.stato.metodo === 't' && s.calc.V !== null && Math.abs(s.calc.errV) < 1; },
      immersioni: function (s) { var v = s.stato.visti, k = Object.keys(v); return k.some(function (x) { return /@300$/.test(x); }) && k.some(function (x) { return /@600$/.test(x); }); }
    },
    stato: function () { return { stato: stato, calc: calc, imposta: imposta }; }
  });
})();
