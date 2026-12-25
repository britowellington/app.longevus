// Cronômetro de circuito do app do aluno (HIIT, corrida, aquecimento guiado).
// Lê a configuração do programa: programa.cronometro[TREINO] = { blocos: [ { nome, on, off, voltas, depois, ol, itens: ["principal-0", ...] } ] }
// Cada esforço concluído marca a série no app (evento "lv-circ"), sem abrir o descanso do app.
(function () {
  "use strict";
  var h = React.createElement;
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function hoje() { var d = new Date(); return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); }
  function fmt(n) { return n >= 60 ? Math.floor(n / 60) + ":" + p2(n % 60) : String(n); }
  function yt(u) { var m = /(?:youtu\.be\/|[?&]v=|shorts\/|embed\/)([\w-]{11})/.exec(u || ""); return m ? m[1] : ""; }
  function ler(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function gravar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function passos(cfg, secs) {
    var o = [];
    (cfg.blocos || []).forEach(function (b) {
      var I = (b.itens || []).map(function (k) { var a = k.split("-"); return { k: k, item: (secs[a[0]] || [])[Number(a[1])] }; }).filter(function (x) { return x.item; });
      var v = Math.max(1, parseInt(b.voltas) || 1), on = Math.max(1, parseInt(b.on) || 30), off = Math.max(0, parseInt(b.off) || 0), dp = Math.max(0, parseInt(b.depois) || 0);
      for (var vi = 0; vi < v; vi++) I.forEach(function (x, j) {
        o.push({ on: 1, k: x.k, item: x.item, v: vi, nv: v, s: on, b: b });
        var ult = vi === v - 1 && j === I.length - 1, d = ult ? dp : off;
        if (d) o.push({ on: 0, s: d, b: b, l: ult ? "Descanse" : (b.ol || "Descanse") });
      });
    });
    return o;
  }
  function total(L) { return L.reduce(function (a, x) { return a + x.s; }, 0); }

  var som = null;
  function bip(f, d) { if (!som) return; try { var o = som.createOscillator(), g = som.createGain(), t = som.currentTime; o.frequency.value = f; g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); g.connect(som.destination); o.start(t); o.stop(t + d); } catch (e) {} }
  var fila = [];
  function solta() { if (!fila.length) return; var d = fila[0]; try { window.dispatchEvent(new CustomEvent("lv-circ", { detail: d })); } catch (e) {} setTimeout(function () { fila.shift(); solta(); }, 90); }
  function vibra(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

  function Tela(p) {
    var L = p.L, st = React.useState(0), _ = st[1], rel = React.useRef({ t0: Date.now(), pausa: 0, k: -1, u: -1, pulos: {} }), trava = React.useRef(null);
    React.useEffect(function () {
      var tic = setInterval(function () { _(function (x) { return x + 1; }); }, 200);
      function pede() { try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (w) { trava.current = w; }, function () {}); } catch (e) {} }
      function vis() { if (document.visibilityState === "visible") pede(); }
      pede(); document.addEventListener("visibilitychange", vis);
      return function () { clearInterval(tic); document.removeEventListener("visibilitychange", vis); try { trava.current && trava.current.release(); } catch (e) {} };
    }, []);
    var r = rel.current, s = ((r.pausa || Date.now()) - r.t0) / 1000, k = 0;
    while (k < L.length && s >= L[k].fim - 0.001) k++;
    r.pend = r.pend || [];
    for (var j = Math.max(r.marc || 0, 0); j < k; j++) if (L[j].on && !r.pulos[j]) r.pend.push(L[j]);
    r.marc = Math.max(r.marc || 0, k);
    var fim = k >= L.length;
    React.useEffect(function () { while (r.pend.length) p.marca(r.pend.shift()); if (fim) { bip(880, 0.9); vibra([300, 150, 300]); p.fecha(true); } });
    if (fim) return null;
    var x = L[k], resta = Math.ceil(x.fim - s), mudou = k !== r.k;
    if (mudou) { if (r.k >= 0) { bip(x.on ? 1040 : 520, 0.6); vibra(x.on ? 300 : 120); } r.k = k; r.u = resta; }
    else if (resta !== r.u) { r.u = resta; if (resta <= 3 && resta > 0) bip(760, 0.12); }
    var prox = null; for (var q = k + 1; q < L.length; q++) if (L[q].on) { prox = L[q]; break; }
    var m = x.on ? x : prox, ex = m ? p.ex(m.item.exId) : null, nomeM = m ? p.nome(m.item.exId) : "";
    var img = ex && (ex.foto || (yt(ex.video) ? "https://img.youtube.com/vi/" + yt(ex.video) + "/hqdefault.jpg" : ""));
    var escuro = !x.on, cor = escuro ? "#fff" : "#1C1812";
    function bt(rot, fn) { return h("button", { type: "button", onClick: fn, style: { flex: 1, minHeight: 56, borderRadius: 14, border: "1.5px solid " + cor, background: "none", color: cor, fontWeight: 800, fontSize: 16, fontFamily: "inherit", cursor: "pointer" } }, rot); }
    return h("div", { role: "dialog", "aria-label": "Cronômetro do treino", style: { position: "fixed", inset: 0, zIndex: 9999, background: escuro ? "#1C1812" : "#fff", color: cor, display: "flex", flexDirection: "column", textAlign: "center", padding: "16px 18px calc(18px + env(safe-area-inset-bottom))", overflow: "auto", fontFamily: "inherit" } },
      h("div", { style: { fontWeight: 700, fontSize: 15 } }, (x.on || !prox ? x.b.nome : prox.b.nome) + (m && m.nv > 1 ? ", volta " + (m.v + 1) + " de " + m.nv : "")),
      h("div", { style: { fontSize: 25, fontWeight: 800, lineHeight: 1.2, margin: "10px 0 2px" } }, x.on ? nomeM : x.l),
      h("div", { role: "timer", style: { fontSize: 92, fontWeight: 800, lineHeight: 1.05, fontVariantNumeric: "tabular-nums" } }, fmt(resta)),
      img ? h("img", { src: img, alt: "", style: { flex: "1 1 120px", minHeight: 120, maxHeight: 320, width: "100%", objectFit: "contain", background: "#fff", borderRadius: 14, margin: "8px 0" } }) : h("div", { style: { flex: 1 } }),
      h("div", { style: { fontSize: 16, minHeight: 48, lineHeight: 1.4 } }, x.on ? (m.item.obs || "") : (prox ? h("b", null, "A seguir: " + nomeM) : "")),
      h("div", { style: { display: "flex", gap: 10, marginTop: "auto", paddingTop: 12 } },
        bt("Sair", function () { p.fecha(false); }),
        bt("Pular", function () { var ag = r.pausa || Date.now(); r.pulos[k] = 1; r.t0 -= x.fim * 1000 - (ag - r.t0); _(function (y) { return y + 1; }); }),
        bt(r.pausa ? "Voltar" : "Pausar", function () { if (r.pausa) { r.t0 += Date.now() - r.pausa; r.pausa = 0; } else r.pausa = Date.now(); _(function (y) { return y + 1; }); })));
  }

  function LvCircuito(p) {
    var chave = "lv_circ|" + hoje() + "|" + (p.chave || ""), base = React.useMemo(function () { return passos(p.cfg || {}, p.secs || {}); }, [p.cfg, p.secs]);
    var st = React.useState(function () { return ler(chave) || {}; }), feitos = st[0], setFeitos = st[1], ab = React.useState(null), L = ab[0], setL = ab[1];
    if (!base.length) return null;
    var id = function (x) { return x.k + "|" + x.v; }, faltam = base.filter(function (x) { return x.on && !feitos[id(x)]; }).length, todos = base.filter(function (x) { return x.on; }).length;
    var marca = function (x) {
      setFeitos(function (f) { if (f[id(x)]) return f; var n = Object.assign({}, f); n[id(x)] = 1; gravar(chave, n); return n; });
      fila.push({ item: x.item, serie: x.v }); if (fila.length === 1) solta();
    };
    var abrir = function () {
      if (p.iniciar && p.iniciar() === false) return;
      try { som = som || new (window.AudioContext || window.webkitAudioContext)(); som.resume(); } catch (e) {}
      var f = faltam === 0 ? {} : feitos; if (faltam === 0) { setFeitos({}); gravar(chave, {}); }
      var i0 = 0; base.some(function (x, i) { if (x.on && !f[id(x)]) { i0 = i; return true; } return false; });
      var lista = [{ on: 0, s: 8, l: "Prepare-se", b: base[i0].b }].concat(base.slice(i0)), a = 0;
      lista.forEach(function (x) { a += x.s; x.fim = a; });
      setL(lista);
    };
    var min = Math.round(total(base) / 60), comecou = faltam < todos && faltam > 0;
    return h("div", { style: { background: "#1C1812", borderRadius: 14, padding: "14px 15px", marginBottom: 14, color: "#fff" } },
      h("div", { style: { fontSize: 14.5, fontWeight: 800 } }, "Treino com cronômetro"),
      h("div", { style: { fontSize: 12.5, color: "#D8CEC2", lineHeight: 1.45, margin: "3px 0 12px" } }, "Cerca de " + Math.max(1, min) + " min. O cronômetro apita na troca e marca as séries sozinho. Deixe o som ligado."),
      h("button", { type: "button", onClick: abrir, style: { width: "100%", height: 50, borderRadius: 12, border: "none", background: "#FF5603", color: "#fff", fontWeight: 800, fontSize: 15.5, fontFamily: "inherit", cursor: "pointer" } }, faltam === 0 ? "Fazer de novo com o cronômetro" : comecou ? "▶ Continuar com o cronômetro" : "▶ Começar com o cronômetro"),
      L && h(Tela, { L: L, ex: p.ex, nome: p.nome, marca: marca, fecha: function () { setL(null); } }));
  }
  LvCircuito.passos = passos;
  LvCircuito.total = total;
  window.LvCircuito = LvCircuito;
})();
