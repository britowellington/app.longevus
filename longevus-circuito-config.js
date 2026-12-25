// Configuração do "Treino com cronômetro" no montador de programas (longevus-programa.html).
// Grava em programa.cronometro[TREINO] = { blocos: [ { nome, on, off, voltas, depois, ol, itens: ["principal-0", ...] } ] }
// O app do aluno (longevus-circuito-aluno.js) lê essa configuração.
(function () {
  "use strict";
  var h = React.createElement;
  var MOM = [["inicial", "Aquecimento"], ["principal", "Principal"], ["final", "Volta à calma"]];
  function int(v, d) { var n = parseInt(v, 10); return isNaN(n) ? d : n; }
  function fmt(s) { s = Math.max(0, Math.round(s)); var m = Math.floor(s / 60), r = s % 60; return m ? m + " min" + (r ? " " + r + " s" : "") : r + " s"; }

  function sessaoDe(presc, t) {
    var ks = Object.keys(presc || {}).sort(function (a, b) { return int(a.slice(1), 0) - int(b.slice(1), 0); });
    for (var i = 0; i < ks.length; i++) { var s = (presc[ks[i]] || {})[t]; if (s && MOM.some(function (m) { return (s[m[0]] || []).length; })) return s; }
    return null;
  }
  function itensDe(sess) {
    var o = [];
    MOM.forEach(function (m) { (sess[m[0]] || []).forEach(function (it, i) { if (it && it.exId && !it.isCognitivo && it.exId !== "cognitivo") o.push({ k: m[0] + "-" + i, m: momDe(it, m[0]), mom: rotDe(momDe(it, m[0])), it: it }); }); });
    return o;
  }
  function momDe(it, sec) { return it && (it.momento === "inicial" || it.momento === "final") ? it.momento : sec === "principal" && it && it.momento === "principal" ? "principal" : sec; }
  function rotDe(m) { for (var i = 0; i < MOM.length; i++) if (MOM[i][0] === m) return MOM[i][1]; return m; }
  function duracao(cfg, sess) {
    var t = 0;
    ((cfg && cfg.blocos) || []).forEach(function (b) {
      var n = (b.itens || []).filter(function (k) { var a = k.split("-"); return sess && (sess[a[0]] || [])[int(a[1], -1)]; }).length;
      if (!n) return;
      var v = Math.max(1, int(b.voltas, 1)), on = Math.max(1, int(b.on, 30)), off = Math.max(0, int(b.off, 0));
      t += v * n * (on + off) - off + Math.max(0, int(b.depois, 0));
    });
    return t;
  }
  function sugestao(sess) {
    var bl = [];
    var todos = itensDe(sess);
    var ini = todos.filter(function (x) { return x.m === "inicial"; }).map(function (x) { return x.k; });
    var pri = todos.filter(function (x) { return x.m === "principal"; }).map(function (x) { return x.k; });
    if (ini.length) bl.push({ nome: "Aquecimento", on: 30, off: 15, voltas: 1, depois: 30, itens: ini });
    if (pri.length) {
      if (pri.length > 5) {
        var meio = Math.ceil(pri.length / 2);
        bl.push({ nome: "Circuito 1", on: 40, off: 20, voltas: 3, depois: 120, itens: pri.slice(0, meio) });
        bl.push({ nome: "Circuito 2", on: 40, off: 20, voltas: 3, depois: 0, itens: pri.slice(meio) });
      } else bl.push({ nome: "Circuito", on: 40, off: 20, voltas: 3, depois: 0, itens: pri });
    }
    return { blocos: bl };
  }

  var inp = { width: "100%", padding: "8px 8px", borderRadius: 8, border: "1.5px solid #e2e8f0", fontSize: 14, fontFamily: "inherit", boxSizing: "border-box", background: "#fff" };
  var rot = { fontSize: 10.5, fontWeight: 700, color: "#64748b", marginBottom: 3, display: "block" };

  function Num(p) {
    return h("label", { style: { flex: 1, minWidth: 0 } }, h("span", { style: rot }, p.r),
      h("input", { type: "number", inputMode: "numeric", min: p.min || 0, value: p.v, onChange: function (e) { p.on(e.target.value); }, style: inp }));
  }

  function Editor(p) {
    var sess = p.sess, todos = itensDe(sess);
    var st = React.useState(function () { var c = p.cfg && p.cfg.blocos && p.cfg.blocos.length ? p.cfg : sugestao(sess); return JSON.parse(JSON.stringify(c)); }), cfg = st[0], setCfg = st[1];
    function upd(i, campo, v) { setCfg(function (c) { var n = JSON.parse(JSON.stringify(c)); n.blocos[i][campo] = v; return n; }); }
    function toggle(i, k) {
      setCfg(function (c) {
        var n = JSON.parse(JSON.stringify(c));
        n.blocos.forEach(function (b, j) { if (j !== i) b.itens = (b.itens || []).filter(function (x) { return x !== k; }); });
        var b = n.blocos[i], tem = (b.itens || []).indexOf(k) >= 0;
        b.itens = tem ? b.itens.filter(function (x) { return x !== k; }) : todos.map(function (x) { return x.k; }).filter(function (x) { return x === k || b.itens.indexOf(x) >= 0; });
        return n;
      });
    }
    function mover(i, d) { setCfg(function (c) { var n = JSON.parse(JSON.stringify(c)), j = i + d; if (j < 0 || j >= n.blocos.length) return c; var t = n.blocos[i]; n.blocos[i] = n.blocos[j]; n.blocos[j] = t; return n; }); }
    function limpo() {
      return { blocos: cfg.blocos.map(function (b) { var o = { nome: (b.nome || "Bloco").trim(), on: Math.max(1, int(b.on, 30)), off: Math.max(0, int(b.off, 0)), voltas: Math.max(1, int(b.voltas, 1)), depois: Math.max(0, int(b.depois, 0)), itens: b.itens || [] }; if (b.ol && b.ol.trim()) o.ol = b.ol.trim(); return o; }).filter(function (b) { return b.itens.length; }) };
    }
    var tot = duracao(limpo(), sess), fora = todos.filter(function (x) { return !cfg.blocos.some(function (b) { return (b.itens || []).indexOf(x.k) >= 0; }); });
    return h("div", { role: "dialog", "aria-label": "Treino com cronômetro", style: { position: "fixed", inset: 0, zIndex: 9999, background: "rgba(15,23,42,.55)", display: "flex", alignItems: "flex-end", justifyContent: "center" } },
      h("div", { style: { background: "#f8fafc", width: "100%", maxWidth: 560, maxHeight: "94vh", overflow: "auto", borderRadius: "18px 18px 0 0", padding: "16px 14px calc(16px + env(safe-area-inset-bottom))", boxSizing: "border-box" } },
        h("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 4 } },
          h("div", { style: { flex: 1, fontSize: 17, fontWeight: 800, color: "#0f172a" } }, "Cronômetro · " + p.nomeT(p.t)),
          h("button", { type: "button", onClick: p.fechar, "aria-label": "Fechar", style: { border: "none", background: "none", fontSize: 22, cursor: "pointer", color: "#64748b", padding: 6 } }, "×")),
        h("div", { style: { fontSize: 12, color: "#64748b", lineHeight: 1.45, marginBottom: 12 } }, "Agrupe os exercícios em blocos. Em cada bloco, o aluno faz um exercício atrás do outro pelo tempo de esforço, descansa e repete pelo número de voltas. Tempos em segundos."),
        cfg.blocos.map(function (b, i) {
          return h("div", { key: i, style: { background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: 12, marginBottom: 10 } },
            h("div", { style: { display: "flex", gap: 6, alignItems: "flex-end", marginBottom: 8 } },
              h("label", { style: { flex: 1, minWidth: 0 } }, h("span", { style: rot }, "Nome do bloco"), h("input", { value: b.nome || "", onChange: function (e) { upd(i, "nome", e.target.value); }, style: inp })),
              h("button", { type: "button", onClick: function () { mover(i, -1); }, disabled: i === 0, "aria-label": "Subir bloco", style: { width: 36, height: 36, border: "1.5px solid #e2e8f0", borderRadius: 8, background: "#fff", color: i === 0 ? "#cbd5e1" : "#475569", cursor: "pointer" } }, "▲"),
              h("button", { type: "button", onClick: function () { mover(i, 1); }, disabled: i === cfg.blocos.length - 1, "aria-label": "Descer bloco", style: { width: 36, height: 36, border: "1.5px solid #e2e8f0", borderRadius: 8, background: "#fff", color: i === cfg.blocos.length - 1 ? "#cbd5e1" : "#475569", cursor: "pointer" } }, "▼"),
              h("button", { type: "button", onClick: function () { setCfg(function (c) { var n = JSON.parse(JSON.stringify(c)); n.blocos.splice(i, 1); return n; }); }, "aria-label": "Remover bloco", style: { width: 36, height: 36, border: "1.5px solid #fecaca", borderRadius: 8, background: "#fff", color: "#dc2626", cursor: "pointer" } }, "✕")),
            h("div", { style: { display: "flex", gap: 6, marginBottom: 6 } },
              h(Num, { r: "Esforço", v: b.on, min: 1, on: function (v) { upd(i, "on", v); } }),
              h(Num, { r: "Descanso", v: b.off, on: function (v) { upd(i, "off", v); } }),
              h(Num, { r: "Voltas", v: b.voltas, min: 1, on: function (v) { upd(i, "voltas", v); } }),
              h(Num, { r: "Pausa no fim", v: b.depois, on: function (v) { upd(i, "depois", v); } })),
            h("label", { style: { display: "block", marginBottom: 8 } }, h("span", { style: rot }, "Texto no descanso (opcional)"), h("input", { value: b.ol || "", placeholder: "Descanse", onChange: function (e) { upd(i, "ol", e.target.value); }, style: inp })),
            h("div", { style: rot }, "Exercícios deste bloco"),
            todos.map(function (x) {
              var dono = -1; cfg.blocos.forEach(function (bb, j) { if ((bb.itens || []).indexOf(x.k) >= 0) dono = j; });
              var on = dono === i;
              return h("label", { key: x.k, style: { display: "flex", alignItems: "center", gap: 8, padding: "7px 2px", borderTop: "1px solid #f1f5f9", fontSize: 13, color: dono >= 0 && !on ? "#94a3b8" : "#1e293b", cursor: "pointer" } },
                h("input", { type: "checkbox", checked: on, onChange: function () { toggle(i, x.k); }, style: { width: 20, height: 20, flexShrink: 0 } }),
                h("span", { style: { flex: 1, minWidth: 0 } }, p.nomeEx(x.it.exId), h("span", { style: { color: "#94a3b8", fontSize: 11.5 } }, " · " + x.mom + (dono >= 0 && !on ? " · no " + (cfg.blocos[dono].nome || "outro bloco") : ""))));
            }));
        }),
        h("button", { type: "button", onClick: function () { setCfg(function (c) { var n = JSON.parse(JSON.stringify(c)); n.blocos.push({ nome: "Bloco " + (n.blocos.length + 1), on: 40, off: 20, voltas: 3, depois: 0, itens: [] }); return n; }); }, style: { width: "100%", padding: 12, borderRadius: 12, border: "1.5px dashed #94a3b8", background: "#fff", color: "#334155", fontWeight: 800, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit", marginBottom: 10 } }, "+ Adicionar bloco"),
        fora.length > 0 && h("div", { style: { fontSize: 12, color: "#92400e", background: "#fffbeb", border: "1.5px solid #fde68a", borderRadius: 10, padding: "8px 10px", marginBottom: 10, lineHeight: 1.45 } }, "Fora do cronômetro: " + fora.map(function (x) { return p.nomeEx(x.it.exId); }).join(", ") + ". O aluno faz esses marcando as séries, como sempre."),
        h("div", { style: { fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 10 } }, "Duração com o cronômetro: " + fmt(tot)),
        h("div", { style: { display: "flex", gap: 8 } },
          p.cfg && h("button", { type: "button", onClick: function () { p.salvar(null); }, style: { flex: 1, padding: 13, borderRadius: 12, border: "1.5px solid #fecaca", background: "#fff", color: "#dc2626", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" } }, "Desligar"),
          h("button", { type: "button", onClick: function () { var c = limpo(); p.salvar(c.blocos.length ? c : null); }, style: { flex: 2, padding: 13, borderRadius: 12, border: "none", background: "#0f172a", color: "#fff", fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" } }, "Pronto")),
        h("div", { style: { fontSize: 11, color: "#94a3b8", marginTop: 8, textAlign: "center" } }, p.rodape || "Vale para todos os blocos da periodização. Depois, toque em Salvar no programa.")));
  }

  function LvCircuitoConfig(p) {
    var ab = React.useState(null), aberto = ab[0], setAberto = ab[1];
    var crono = p.crono || {};
    return h("div", null,
      h("div", { style: { fontSize: 11, fontWeight: 700, color: "#64748b", margin: "12px 0 6px" } }, "Treino com cronômetro"),
      p.treinos.map(function (t) {
        var sess = sessaoDe(p.prescricao, t), cfg = crono[t], on = !!(cfg && cfg.blocos && cfg.blocos.length);
        return h("div", { key: "cr" + t, style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 6 } },
          h("div", { style: { flex: 1, minWidth: 0, fontSize: 13, fontWeight: 700, color: "#1e293b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, p.nomeT(t)),
          h("button", { type: "button", disabled: !sess, onClick: function () { setAberto(t); }, style: { border: on ? "1.5px solid #0f172a" : "1.5px solid #cbd5e1", background: on ? "#0f172a" : "#fff", color: on ? "#fff" : sess ? "#475569" : "#cbd5e1", borderRadius: 8, padding: "6px 10px", fontSize: 12, fontWeight: 800, cursor: sess ? "pointer" : "default", fontFamily: "inherit", flexShrink: 0 } }, on ? "Ligado · " + fmt(duracao(cfg, sess)) : "Configurar"));
      }),
      !p.semTitulo && h("div", { style: { fontSize: 10.5, color: "#94a3b8", marginBottom: 4 } }, "Para HIIT, circuito e corrida: no app do aluno aparece o botão Começar com o cronômetro, que guia os tempos e marca as séries sozinho."),
      aberto && h(Editor, { rodape: p.rodape, t: aberto, sess: sessaoDe(p.prescricao, aberto), cfg: crono[aberto], nomeT: p.nomeT, nomeEx: p.nomeEx, fechar: function () { setAberto(null); },
        salvar: function (c) { var t = aberto; p.setCrono(function (o) { var n = Object.assign({}, o || {}); if (c) n[t] = c; else delete n[t]; return n; }); setAberto(null); } }));
  }
  LvCircuitoConfig.duracao = duracao;
  window.LvCircuitoConfig = LvCircuitoConfig;
})();
