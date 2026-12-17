/* Longevus: exercício por tempo (prancha, isometria etc.).
   Usado no app do aluno (SeriesLinha) e no Treino do dia presencial (PvSeriesLinha).
   Fluxo: contagem de 5 s, execução, série marcada, descanso e próxima série.
   "Seguir automático" vem desligado e fica salvo no aparelho (lv_tempo_auto). */
(function () {
  if (window.LvExecTempo) return;
  var h = function () { return React.createElement.apply(React, arguments); };
  var PREP = 5;
  var COR = { prep: "#0f172a", exec: "#0369a1", desc: "#FF5603", pronto: "#0f172a", fim: "#16a34a", confirma: "#0f172a" };

  // Ainda há exercício por fazer na tela, além deste? Sem isso, não há descanso depois da última série do treino.
  window.lvFaltaEx = function (el) { return [].slice.call(document.querySelectorAll('[data-lvsl="0"]')).some(function (x) { return x !== el; }); };
  // "20s cada", "25s cada lado", "20s cada perna": conta um lado, avisa a troca e conta o outro
  var CADA = /\s*(?:(?:de\s+|para\s+)?cada(?:\s+(?:lado|perna|braço|braco|pé|pe))?|por\s+(?:lado|perna|braço|braco))\.?$/;
  window.lvTempoLados = function (reps) { return CADA.test(String(reps || "").trim().toLowerCase()) && window.lvTempoDe(reps) > 0 ? 2 : 1; };
  // Lê "30s", "45 seg", "40 segundos", "1 min", "1min30", "1 min e 30 s", "1:30"
  window.lvTempoDe = function (reps) {
    var t = String(reps || "").trim().toLowerCase().replace(/\s+/g, " ").replace(",", ".").replace(CADA, "");
    var m = t.match(/^(\d+)\s*(s|seg|segs|segundo|segundos|")$/);
    if (m) return parseInt(m[1], 10);
    m = t.match(/^(\d+)\s*(min|mins|minuto|minutos|')\s*(?:e\s*)?(?:(\d+)\s*(s|seg|segs|segundos|")?)?$/);
    if (m) return parseInt(m[1], 10) * 60 + (parseInt(m[3], 10) || 0);
    m = t.match(/^(\d+):(\d{2})$/);
    if (m) return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
    return 0;
  };
  var fmt = function (s) { s = Math.max(0, Math.ceil(s - 1e-6)); var m = Math.floor(s / 60); return m + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); };
  window.lvTempoFmt = function (s) { s = Math.round(s); return s < 60 ? s + " s" : fmt(s); };

  var ac = function () { try { var A = window.AudioContext || window.webkitAudioContext; if (!A) return null; window.__lvAC = window.__lvAC || new A(); if (window.__lvAC.state === "suspended") window.__lvAC.resume(); return window.__lvAC; } catch (x) { return null; } };
  var tom = function (f, d, atraso) { var c = ac(); if (!c) return; try { var o = c.createOscillator(), g = c.createGain(), t = c.currentTime + (atraso || 0); o.type = "square"; o.frequency.value = f; g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(1e-4, t + d); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + 0.02); } catch (x) {} };
  var vib = function (p) { try { navigator.vibrate && navigator.vibrate(p); } catch (x) {} };
  var somTique = function () { tom(880, 0.14); vib(100); };
  var somVai = function () { tom(1320, 0.16); tom(1760, 0.4, 0.2); vib([150, 80, 300]); };
  var somDesc = function () { tom(660, 0.5); vib(400); };
  var somFim = function () { tom(1320, 0.25); tom(1320, 0.25, 0.32); tom(1760, 0.6, 0.64); vib([400, 150, 400, 150, 700]); };

  var lerAuto = function () { try { return localStorage.getItem("lv_tempo_auto") === "1"; } catch (x) { return false; } };

  window.LvExecTempo = function (p) {
    // p: nome, total (s), desc (s), serie (índice), n, feitas (array), onMarcar(i), onClose()
    var R = React;
    var est = R.useState(function () { return { fase: "prep", serie: p.serie, lado: 1, fim: Date.now() + PREP * 1000, resta: null, prox: null }; });
    var s = est[0], set = est[1];
    var au = R.useState(lerAuto), auto = au[0], setAuto = au[1];
    var tk = R.useState(0), setTk = tk[1];
    var ult = R.useRef(null);
    var pRef = R.useRef(p); pRef.current = p;

    R.useEffect(function () { ac(); return window.LvTela ? window.LvTela.segurar("tempo") : undefined; }, []);
    var corre = s.fase === "prep" || s.fase === "exec" || s.fase === "desc";
    R.useEffect(function () { if (!corre || s.resta != null) return; var id = setInterval(function () { setTk(function (x) { return x + 1; }); }, 200); return function () { clearInterval(id); }; }, [corre, s.resta, s.fase]);

    var proximaDe = function (feitas, atual) {
      for (var i = 0; i < pRef.current.n; i++) if (i !== atual && feitas.indexOf(i) < 0) return i;
      return null;
    };
    var irPrep = function (i) { ult.current = null; set({ fase: "prep", serie: i, lado: 1, fim: Date.now() + PREP * 1000, resta: null, prox: null }); };
    var concluirSerie = function (i) {
      var pp = pRef.current;
      pp.onMarcar(i);
      var prox = proximaDe(pp.feitas.concat([i]), i);
      ult.current = null;
      if (prox == null) { somFim(); set({ fase: "fim", serie: i, fim: 0, resta: null, prox: null }); return; }
      if (pp.desc > 0) { somDesc(); set({ fase: "desc", serie: i, fim: Date.now() + pp.desc * 1000, resta: null, prox: prox }); return; }
      if (lerAuto()) { irPrep(prox); return; }
      somFim(); set({ fase: "pronto", serie: i, fim: 0, resta: null, prox: prox });
    };

    var restante = s.resta != null ? s.resta / 1000 : Math.max(0, (s.fim - Date.now()) / 1000);
    R.useEffect(function () {
      if (!corre || s.resta != null) return;
      if (restante <= 0) {
        if (s.fase === "prep") { somVai(); ult.current = null; set({ fase: "exec", serie: s.serie, lado: s.lado, fim: Date.now() + p.total * 1000, resta: null, prox: null }); }
        else if (s.fase === "exec" && p.lados === 2 && s.lado !== 2) { somDesc(); ult.current = null; set({ fase: "prep", serie: s.serie, lado: 2, fim: Date.now() + PREP * 1000, resta: null, prox: null }); }
        else if (s.fase === "exec") concluirSerie(s.serie);
        else if (s.fase === "desc") { if (auto) irPrep(s.prox); else { somFim(); set({ fase: "pronto", serie: s.serie, fim: 0, resta: null, prox: s.prox }); } }
        return;
      }
      var sg = Math.ceil(restante), lim = s.fase === "prep" ? PREP : 3;
      if (sg <= lim && ult.current !== sg) { ult.current = sg; somTique(); }
    });
    R.useEffect(function () { if (s.fase !== "fim") return; var t = setTimeout(function () { pRef.current.onClose(); }, 2500); return function () { clearTimeout(t); }; }, [s.fase]);

    var alternaAuto = function () { var v = !auto; setAuto(v); try { localStorage.setItem("lv_tempo_auto", v ? "1" : "0"); } catch (x) {} };
    var pausar = function () { set(Object.assign({}, s, { resta: Math.max(0, s.fim - Date.now()) })); };
    var continuar = function () { set(Object.assign({}, s, { fim: Date.now() + s.resta, resta: null })); };

    var serieTxt = "Série " + ((s.fase === "pronto" || s.fase === "desc") && s.prox != null ? s.prox + 1 : s.serie + 1) + " de " + p.n;
    var titulo = { prep: s.lado === 2 ? "TROQUE DE LADO" : "PREPARE-SE", exec: "SEGURE A POSIÇÃO", desc: "DESCANSE", pronto: "PRÓXIMA SÉRIE", fim: "EXERCÍCIO CONCLUÍDO", confirma: "ENCERRAR SÉRIE" }[s.fase];
    var sub = s.fase === "desc" ? "Série " + (s.serie + 1) + " feita · próxima: série " + (s.prox + 1) + " de " + p.n
      : s.fase === "pronto" ? "Série " + (s.serie + 1) + " feita"
      : s.fase === "fim" ? "Todas as " + p.n + " séries feitas"
      : s.fase === "confirma" ? "Série " + (s.serie + 1) + " de " + p.n
      : serieTxt + " · " + window.lvTempoFmt(p.total) + (p.lados === 2 ? " · " + (s.lado === 2 ? "2º" : "1º") + " lado" : "");
    var dur = s.fase === "prep" ? PREP : s.fase === "exec" ? p.total : s.fase === "desc" ? p.desc : 0;
    var frac = dur ? Math.min(1, Math.max(0, 1 - restante / dur)) : 1;

    var bt = { flex: 1, border: "none", borderRadius: 14, padding: "16px 8px", fontSize: 15.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" };
    var btClaro = Object.assign({}, bt, { background: "#fff", color: "#0f172a" });
    var btVazio = Object.assign({}, bt, { background: "rgba(255,255,255,0.16)", color: "#fff" });
    var botoes;
    if (s.fase === "prep") botoes = [h("button", { key: "a", type: "button", style: btVazio, onClick: p.onClose }, "Cancelar"), h("button", { key: "b", type: "button", style: btClaro, onClick: function () { set(Object.assign({}, s, { fim: Date.now(), resta: null })); } }, "Começar já")];
    else if (s.fase === "exec") botoes = [h("button", { key: "a", type: "button", style: btVazio, onClick: function () { set(Object.assign({}, s, { fase: "confirma", resta: Math.max(0, s.fim - Date.now()) })); } }, "Encerrar série"), h("button", { key: "b", type: "button", style: btClaro, onClick: s.resta != null ? continuar : pausar }, s.resta != null ? "Continuar" : "Pausar")];
    else if (s.fase === "confirma") botoes = [h("button", { key: "a", type: "button", style: btVazio, onClick: p.onClose }, "Não contar"), h("button", { key: "b", type: "button", style: btClaro, onClick: function () { concluirSerie(s.serie); } }, "Contar como feita")];
    else if (s.fase === "desc") botoes = [h("button", { key: "a", type: "button", style: btVazio, onClick: function () { set(Object.assign({}, s, { fim: s.fim + 15000 })); } }, "+15 s"), h("button", { key: "b", type: "button", style: btClaro, onClick: function () { irPrep(s.prox); } }, "Iniciar série " + (s.prox + 1))];
    else if (s.fase === "pronto") botoes = [h("button", { key: "a", type: "button", style: btVazio, onClick: p.onClose }, "Fechar"), h("button", { key: "b", type: "button", style: btClaro, onClick: function () { irPrep(s.prox); } }, "Iniciar série " + (s.prox + 1))];
    else botoes = [h("button", { key: "a", type: "button", style: btClaro, onClick: p.onClose }, "Fechar")];

    var grande = s.fase === "fim" ? "Pronto!" : s.fase === "pronto" ? "Bora!" : s.fase === "confirma" ? "Contar?" : s.fase === "prep" ? String(Math.max(1, Math.ceil(restante))) : fmt(restante);
    var mostraAuto = s.fase !== "fim" && p.n > 1;

    var tela = h("div", { style: { position: "fixed", inset: 0, zIndex: 2147483500, background: COR[s.fase] || "#0f172a", color: "#fff", display: "flex", flexDirection: "column", padding: "max(18px, env(safe-area-inset-top)) 18px max(20px, env(safe-area-inset-bottom))", fontFamily: "inherit", transition: "background .25s" } },
      h("div", { style: { display: "flex", alignItems: "center", gap: 10 } },
        h("div", { style: { flex: 1, minWidth: 0, fontSize: 15, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, p.nome),
        h("button", { type: "button", "aria-label": "Fechar", onClick: p.onClose, style: { width: 38, height: 38, borderRadius: 11, border: "none", background: "rgba(255,255,255,0.16)", color: "#fff", fontSize: 20, fontWeight: 800, cursor: "pointer" } }, "×")),
      h("div", { style: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" } },
        h("div", { style: { fontSize: 16, fontWeight: 900, letterSpacing: 2 } }, titulo),
        h("div", { style: { fontSize: 14, fontWeight: 700, opacity: 0.85, marginTop: 4 } }, sub),
        h("div", { style: { fontSize: s.fase === "fim" || s.fase === "pronto" || s.fase === "confirma" ? "clamp(48px,16vw,96px)" : "clamp(96px,32vw,200px)", fontWeight: 800, lineHeight: 1, margin: "14px 0", fontVariantNumeric: "tabular-nums", letterSpacing: -2 } }, grande),
        s.fase === "exec" && s.resta != null && h("div", { style: { fontSize: 14, fontWeight: 800, background: "rgba(255,255,255,0.18)", borderRadius: 99, padding: "5px 12px" } }, "Pausado"),
        s.fase === "prep" && h("div", { style: { fontSize: 14, fontWeight: 700, opacity: 0.85 } }, "Entre na posição. Depois: " + window.lvTempoFmt(p.total)),
        s.fase === "exec" && s.resta == null && p.desc > 0 && proximaDe(p.feitas, s.serie) != null && h("div", { style: { fontSize: 13.5, fontWeight: 700, opacity: 0.8 } }, "Depois: descanso de " + window.lvTempoFmt(p.desc)),
        s.fase === "confirma" && h("div", { style: { fontSize: 14, fontWeight: 700, opacity: 0.85, maxWidth: 300 } }, "Faltavam " + window.lvTempoFmt(Math.ceil(s.resta / 1000)) + ". Quer contar esta série como feita?"),
        dur > 0 && h("div", { style: { width: "min(420px, 86%)", height: 8, borderRadius: 99, background: "rgba(255,255,255,0.22)", overflow: "hidden", marginTop: 14 } }, h("div", { style: { width: (frac * 100).toFixed(1) + "%", height: "100%", background: "#fff", borderRadius: 99 } }))),
      mostraAuto && h("button", { type: "button", onClick: alternaAuto, style: { display: "flex", alignItems: "center", justifyContent: "center", gap: 10, background: "none", border: "none", color: "#fff", fontSize: 13.5, fontWeight: 700, margin: "0 auto 12px", cursor: "pointer", fontFamily: "inherit" } },
        h("span", { style: { width: 42, height: 24, borderRadius: 99, background: auto ? "#22c55e" : "rgba(255,255,255,0.3)", position: "relative", display: "inline-block", transition: "background .2s" } },
          h("span", { style: { position: "absolute", top: 3, left: auto ? 21 : 3, width: 18, height: 18, borderRadius: 99, background: "#fff", transition: "left .2s" } })),
        "Seguir automático para a próxima série"),
      h("div", { style: { display: "flex", gap: 10, maxWidth: 520, width: "100%", margin: "0 auto" } }, botoes));

    return window.ReactDOM && ReactDOM.createPortal ? ReactDOM.createPortal(tela, document.body) : tela;
  };
})();
