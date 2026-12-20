// Gasto energético dos treinos prontos: cálculo por bloco (Aquecimento, Principal, Volta à calma)
// e tela de conclusão no app do aluno. Usado também pelo painel (prévia no cadastro do treino pronto).
// Conta igual ao resto do app: (MET - 1) x peso x minutos / 60.
(function () {
  var INTENSIDADES = [["Leve", 3], ["Moderado", 4], ["Vigoroso", 6], ["Muito vigoroso", 8]];
  var ESFORCO = { Leve: 0.85, Moderado: 1, Intenso: 1.15 };
  var ESFORCO_FRASE = { Leve: "Conversei tranquilo", Moderado: "Falava frases curtas", Intenso: "Quase sem fôlego" };
  var NOMES = { inicial: "Aquecimento", principal: "Principal", final: "Volta à calma" };

  function num(v) { var n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isFinite(n) ? n : 0; }
  function momento(e) { return e && (e.momento === "inicial" || e.momento === "final") ? e.momento : "principal"; }
  function metNivel(t) { var nv = String(t.nivel || "Leve"); return num(t.met) || (nv === "Intenso" ? 6 : nv === "Moderado" ? 4 : 3); }
  function kcalNet(met, peso, min) { return met && peso && min ? Math.max(0, Math.round((met - 1) * peso * min / 60)) : 0; }

  // Minutos e MET de cada bloco: o que o professor definiu no painel ou um padrão pela duração e nível
  function blocos(t) {
    t = t || {};
    var ex = t.exercicios || [], mb = t.minBlocos || {}, me = t.metBlocos || {};
    var total = parseInt(String(t.duracao || ""), 10) || 20;
    var tem = { inicial: ex.some(function (e) { return momento(e) === "inicial"; }), final: ex.some(function (e) { return momento(e) === "final"; }) };
    var mi = tem.inicial ? (num(mb.inicial) || Math.min(5, Math.round(total * 0.2))) : 0;
    var mf = tem.final ? (num(mb.final) || Math.min(5, Math.round(total * 0.2))) : 0;
    var mp = num(mb.principal) || Math.max(1, total - mi - mf);
    return [
      { k: "inicial", nome: NOMES.inicial, min: mi, met: num(me.inicial) || 3 },
      { k: "principal", nome: NOMES.principal, min: mp, met: num(me.principal) || metNivel(t) },
      { k: "final", nome: NOMES.final, min: mf, met: num(me.final) || 3 }
    ].filter(function (b) { return b.min > 0; });
  }

  // O esforço do aluno ajusta só o bloco Principal
  function calcular(t, peso, esforco) {
    var f = ESFORCO[esforco] || 1, min = 0, kcal = 0;
    var bs = blocos(t).map(function (b) {
      var met = b.k === "principal" ? b.met * f : b.met, k = kcalNet(met, peso, b.min);
      min += b.min; kcal += k;
      return { k: b.k, nome: b.nome, min: b.min, met: Math.round(met * 100) / 100, kcal: k };
    });
    return { blocos: bs, min: min, kcal: kcal };
  }

  // ── Tela de conclusão (app do aluno) ────────────────────────────────
  var TERRA = "#9C4430", TERRA_BAR = "#C2614A", FUNDO = "#F7F3EE", TXT = "#1F1B18", SUB = "#5E554E", BORDA = "#ECE4DA", CLARO = "#FBEFE9";

  function Tela(p) {
    var h = React.createElement, st = React.useState;
    var _e = st("Moderado"), esforco = _e[0], setEsforco = _e[1];
    var _r = st(false), relOn = _r[0], setRelOn = _r[1];
    var _k = st(""), relK = _k[0], setRelK = _k[1];
    var _er = st(""), erro = _er[0], setErro = _er[1];
    var _s = st(false), salvando = _s[0], setSalvando = _s[1];
    var c = calcular(p.treino, p.peso, esforco);
    var max = Math.max.apply(null, c.blocos.map(function (b) { return b.kcal; }).concat([1]));
    var salvar = function () {
      var kr = parseInt(String(relK || "").replace(/\D/g, ""), 10) || 0;
      if (relOn && !kr) { setErro("Informe as calorias ativas do relógio."); return; }
      setSalvando(true);
      Promise.resolve(p.onSalvar({ esforco: esforco, calc: c, relogio: relOn ? kr : null })).then(function () { p.onFechar(); }, function () { p.onFechar(); });
    };
    var card = { background: "#fff", border: "1px solid " + BORDA, borderRadius: 18, padding: "14px 16px" };
    return h("div", { style: { position: "fixed", inset: 0, zIndex: 9000, background: FUNDO, color: TXT, fontFamily: "Manrope, system-ui, sans-serif", overflowY: "auto" } },
      h("div", { style: { maxWidth: 480, margin: "0 auto", minHeight: "100%", boxSizing: "border-box", padding: "calc(16px + env(safe-area-inset-top)) 20px calc(20px + env(safe-area-inset-bottom))", display: "flex", flexDirection: "column" } },
        h("div", { style: { display: "flex", alignItems: "center", gap: 12 } },
          h("button", { type: "button", "aria-label": "Voltar", onClick: p.onFechar, style: { width: 44, height: 44, borderRadius: 22, border: "1px solid #E3DAD0", background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 } },
            h("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: TXT, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, h("path", { d: "M15 18l-6-6 6-6" }))),
          h("span", { style: { fontSize: 15, fontWeight: 600, color: SUB } }, "Treino concluído")),
        h("div", { style: { fontFamily: "'Cormorant Garamond', Georgia, serif", fontWeight: 600, fontSize: 32, lineHeight: 1.1, margin: "16px 0 2px" } }, "Parabéns" + (p.nome ? ", " + p.nome : "") + "!"),
        h("div", { style: { fontSize: 14, color: SUB, marginBottom: 14 } }, (p.treino.titulo || "Treino pronto") + " · " + c.min + " min"),
        h("div", { style: card },
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline" } },
            h("span", { style: { fontSize: 13, fontWeight: 700, color: SUB } }, "Gasto do treino"),
            h("span", { style: { fontSize: 12, fontWeight: 600, color: "#6B625B" } }, relOn ? "o relógio vale ao salvar" : "calculado pelo app")),
          p.peso
            ? h("div", { style: { display: "flex", alignItems: "baseline", gap: 6, marginTop: 4 } },
                h("span", { style: { fontFamily: "'Cormorant Garamond', Georgia, serif", fontSize: 54, fontWeight: 600, color: TERRA, lineHeight: 1 } }, c.kcal),
                h("span", { style: { fontSize: 16, fontWeight: 700, color: TERRA } }, "kcal"))
            : h("div", { style: { fontSize: 13, color: SUB, marginTop: 6 } }, "Cadastre seu peso na aba Avaliação para o app calcular o gasto."),
          p.peso && h("div", { style: { display: "flex", flexDirection: "column", gap: 8, marginTop: 14 } },
            c.blocos.map(function (b) {
              return h("div", { key: b.k, style: { display: "flex", alignItems: "center", gap: 10 } },
                h("span", { style: { width: 104, fontSize: 13, fontWeight: 600 } }, b.nome),
                h("div", { style: { flex: 1, height: 8, borderRadius: 4, background: "#F1E8DF", overflow: "hidden" } },
                  h("div", { style: { height: 8, borderRadius: 4, background: TERRA_BAR, width: Math.round(b.kcal / max * 100) + "%" } })),
                h("span", { style: { width: 78, textAlign: "right", fontSize: 12, color: SUB } }, b.min + " min · ", h("b", { style: { color: TXT } }, b.kcal)));
            }))),
        h("div", { style: { fontSize: 13, fontWeight: 700, color: SUB, margin: "14px 0 8px" } }, "Como foi o esforço?"),
        h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 } },
          ["Leve", "Moderado", "Intenso"].map(function (n) {
            var on = esforco === n;
            return h("button", { key: n, type: "button", onClick: function () { setEsforco(n); }, style: { minHeight: 64, borderRadius: 14, border: on ? "2px solid " + TERRA_BAR : "1px solid #E3DAD0", background: on ? CLARO : "#fff", cursor: "pointer", padding: "8px 6px", fontFamily: "inherit" } },
              h("div", { style: { fontSize: 14, fontWeight: 800, color: TXT } }, n),
              h("div", { style: { fontSize: 11, color: SUB, marginTop: 2, lineHeight: 1.3 } }, ESFORCO_FRASE[n]));
          })),
        h("div", { style: Object.assign({}, card, { marginTop: 12, padding: "12px 14px" }) },
          h("button", { type: "button", onClick: function () { setRelOn(!relOn); setErro(""); }, style: { width: "100%", display: "flex", alignItems: "center", gap: 12, background: "none", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", textAlign: "left", minHeight: 44 } },
            h("svg", { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: TERRA, strokeWidth: 2, strokeLinecap: "round", "aria-hidden": "true" }, h("rect", { x: 6, y: 6, width: 12, height: 12, rx: 3 }), h("path", { d: "M9 6V3h6v3M9 18v3h6v-3M12 10v2l1.5 1" })),
            h("div", { style: { flex: 1 } },
              h("div", { style: { fontSize: 14, fontWeight: 700, color: TXT } }, "Usar dado do relógio"),
              h("div", { style: { fontSize: 12, color: SUB } }, "Se lançar, passa a valer no lugar do app")),
            h("span", { style: { width: 40, height: 24, borderRadius: 12, background: relOn ? TERRA_BAR : "#D8CEC2", position: "relative", flexShrink: 0 } },
              h("span", { style: { position: "absolute", top: 3, left: relOn ? 19 : 3, width: 18, height: 18, borderRadius: 9, background: "#fff" } }))),
          relOn && h("label", { style: { display: "block", marginTop: 10 } },
            h("span", { style: { fontSize: 12, fontWeight: 700, color: SUB } }, "Calorias ativas do relógio"),
            h("input", { value: relK, inputMode: "numeric", placeholder: "Ex.: 120", onChange: function (e) { setRelK(e.target.value.replace(/\D/g, "")); setErro(""); }, style: { display: "block", width: "100%", boxSizing: "border-box", marginTop: 6, height: 46, borderRadius: 12, border: "1.5px solid #E3DAD0", padding: "0 12px", fontSize: 16, fontFamily: "inherit" } })),
          erro && h("div", { style: { fontSize: 12.5, color: "#b91c1c", marginTop: 8, fontWeight: 600 } }, erro)),
        h("div", { style: { marginTop: 12, background: CLARO, borderRadius: 14, padding: "12px 14px", fontSize: 13, lineHeight: 1.45, color: "#4A3F38" } }, "Esse gasto entra no seu ", h("b", null, "déficit do treino"), " de hoje, na aba Calorias."),
        h("div", { style: { flex: 1, minHeight: 16 } }),
        h("button", { type: "button", disabled: salvando, onClick: salvar, style: { height: 56, borderRadius: 28, border: "none", background: "#E8581A", color: "#fff", fontFamily: "inherit", fontSize: 17, fontWeight: 800, cursor: "pointer", opacity: salvando ? 0.7 : 1 } }, salvando ? "Salvando..." : "Salvar treino")));
  }

  function abrir(opts) {
    if (!window.React || !window.ReactDOM) return;
    var div = document.createElement("div");
    document.body.appendChild(div);
    var root = window.ReactDOM.createRoot ? window.ReactDOM.createRoot(div) : null;
    var fechar = function () { try { root ? root.unmount() : window.ReactDOM.unmountComponentAtNode(div); } catch (e) {} if (div.parentNode) div.parentNode.removeChild(div); };
    var el = React.createElement(Tela, Object.assign({}, opts, { onFechar: fechar }));
    root ? root.render(el) : window.ReactDOM.render(el, div);
  }

  window.LVGastoTP = { INTENSIDADES: INTENSIDADES, blocos: blocos, calcular: calcular, abrir: abrir };
})();
