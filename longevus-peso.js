// Longevus · Registro de peso (app do aluno e painel do professor). Sem Babel.
// Tabela: registros_peso (id, owner_id, student_id, data jsonb, updated_at).
// data = { date, peso, status: "pendente" | "aprovado" | "recusado", motivo, enviadoEm, conferidoEm, pesoEnviado, origem: "aluno" | "professor" }
(function() {
  const { useState, useEffect } = React;
  const h = React.createElement;
  const SUPA_URL = "https://jpduxfbigcdxmtcozqpp.supabase.co";
  const SUPA_KEY = "sb_publishable_VZSgcxu5ps3eR9UAjuRr4Q_B65WTx_h";
  const supa = () => window.__LV_SUPA;
  const LAR = "#FF5603", LAR_TXT = "#B85C38", ESC = "#1C1812", CINZA = "#7A6B5F", CINZA2 = "#A0928A", BORDA = "#E6DED2";
  const VERDE = "#15803d", VERM = "#B91C1C", AMBAR = "#B45309", AZUL = "#B85C38";

  const FREQ_PESO = [[7, "Semanal"], [15, "Quinzenal"], [30, "Mensal"]];
  const FREQ_MEDIDAS = [[60, "2 meses"], [90, "3 meses"], [0, "Desligado"]];
  const MOTIVOS = ["Pese em jejum, pela manhã", "Confira o valor digitado", "Use sempre a mesma balança"];

  const pad = (n) => String(n).padStart(2, "0");
  const isoDe = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const hojeISO = () => isoDe(new Date());
  const maisDias = (s, n) => {
    const d = new Date(String(s).slice(0, 10) + "T12:00:00");
    d.setDate(d.getDate() + n);
    return isoDe(d);
  };
  const difDias = (a, b) => Math.round((new Date(String(b).slice(0, 10) + "T12:00:00") - new Date(String(a).slice(0, 10) + "T12:00:00")) / 86400000);
  const dm = (s) => s ? String(s).slice(8, 10) + "/" + String(s).slice(5, 7) : "";
  const num = (v) => {
    const n = parseFloat(String(v == null ? "" : v).replace(",", "."));
    return isNaN(n) ? 0 : n;
  };
  const kg = (v) => (Math.round(v * 10) / 10).toFixed(1).replace(".", ",");
  const sinal = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + kg(Math.abs(v));
  const hora = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    return isNaN(d) ? "" : pad(d.getHours()) + ":" + pad(d.getMinutes());
  };
  const quando = (r) => {
    const d = String(r.enviadoEm || r.date || "").slice(0, 10), hh = hora(r.enviadoEm);
    const t = d === hojeISO() ? "hoje" : d === maisDias(hojeISO(), -1) ? "ontem" : dm(d);
    return "enviado " + t + (hh ? ", " + hh : "");
  };
  const novoId = () => "peso_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const cfgDe = (sd) => {
    const a = sd && sd.acompanhamento || {};
    return { peso: parseInt(a.peso) || 7, medidas: a.medidas === 0 || a.medidas === "0" ? 0 : parseInt(a.medidas) || 90 };
  };
  const rotulo = (lista, v) => (lista.find((x) => x[0] === v) || [0, ""])[1];

  const api = {
    async headers() {
      const r = await supa().auth.getSession();
      const token = r && r.data && r.data.session && r.data.session.access_token || SUPA_KEY;
      return { "apikey": SUPA_KEY, "Authorization": "Bearer " + token, "Content-Type": "application/json" };
    },
    async listar(studentId) {
      try {
        const hd = await this.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/registros_peso?select=id,student_id,owner_id,data&student_id=eq." + encodeURIComponent(studentId) + "&limit=1000", { headers: hd });
        if (!r.ok) return [];
        return ordenar((await r.json() || []).filter((x) => x && x.data).map((x) => ({ ...x.data, id: x.id, studentId: x.student_id, ownerId: x.owner_id })));
      } catch (e) {
        return [];
      }
    },
    async todos() {
      try {
        const hd = await this.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/registros_peso?select=id,student_id,owner_id,data&order=updated_at.desc&limit=3000", { headers: hd });
        if (!r.ok) return [];
        return ordenar((await r.json() || []).filter((x) => x && x.data).map((x) => ({ ...x.data, id: x.id, studentId: x.student_id, ownerId: x.owner_id })));
      } catch (e) {
        return [];
      }
    },
    async salvar(studentId, ownerId, rec) {
      try {
        const hd = { ...await this.headers(), "Prefer": "resolution=merge-duplicates" };
        const { id, studentId: _s, ownerId: _o, ...data } = rec;
        const dono = ownerId || rec.ownerId || await this.usuarioId();
        const body = { id, data, owner_id: dono, student_id: studentId, updated_at: new Date().toISOString() };
        const r = await fetch(SUPA_URL + "/rest/v1/registros_peso", { method: "POST", headers: hd, body: JSON.stringify(body) });
        return r.ok;
      } catch (e) {
        return false;
      }
    },
    async remover(id) {
      try {
        const hd = await this.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/registros_peso?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: hd });
        return r.ok;
      } catch (e) {
        return false;
      }
    },
    async usuarioId() {
      try {
        const r = await supa().auth.getSession();
        return r && r.data && r.data.session && r.data.session.user && r.data.session.user.id || null;
      } catch (e) {
        return null;
      }
    }
  };
  const ordenar = (l) => l.sort((a, b) => (String(a.date || "") + String(a.enviadoEm || "")).localeCompare(String(b.date || "") + String(b.enviadoEm || "")));

  // Pontos do gráfico: registros (aprovados e pendente) + avaliações (antropometria e avaliação física)
  const pontosDe = (regs, antro, aval) => {
    const p = [];
    (regs || []).forEach((r) => {
      if (num(r.peso) && (r.status === "aprovado" || r.status === "pendente")) p.push({ d: r.date, v: num(r.peso), tipo: r.status === "pendente" ? "previa" : "reg", id: r.id });
    });
    (antro || []).forEach((r) => {
      if (num(r.peso) && r.date && r.status !== "pendente") p.push({ d: r.date, v: num(r.peso), tipo: "aval" });
    });
    (aval || []).forEach((a) => {
      const w = a && a.aha && num(a.aha.weight);
      if (w && a.date) p.push({ d: a.date, v: w, tipo: "aval" });
    });
    p.sort((a, b) => String(a.d).localeCompare(String(b.d)) || (a.tipo === "previa" ? 1 : 0) - (b.tipo === "previa" ? 1 : 0));
    const ultConf = p.filter((x) => x.tipo !== "previa").pop() || null;
    const previa = p.filter((x) => x.tipo === "previa").pop() || null;
    const conf = p.filter((x) => x.tipo !== "previa");
    const lista = conf.concat(previa && (!ultConf || String(previa.d) >= String(ultConf.d)) ? [previa] : []);
    return { lista, ultConf, previa: previa && (!ultConf || String(previa.d) >= String(ultConf.d)) ? previa : null, primeiro: conf[0] || null };
  };

  // Meta de peso: ajuste do professor (acompanhamento.meta) ou a da avaliação antropométrica mais recente
  const VERDE_M = "#1D9E75", VERDE_TXT = "#0F6E56";
  const metaDe = (sd, antroLista) => {
    const m = sd && sd.acompanhamento && sd.acompanhamento.meta || {};
    const LA = window.LongevusAntropometria;
    const auto = LA && LA.metaPesoDe ? LA.metaPesoDe(antroLista || [], sd) : null;
    const previsao = m.previsao !== false;
    const extra = { previsao, hist: Array.isArray(sd && sd.acompanhamento && sd.acompanhamento.metasHist) ? sd.acompanhamento.metasHist : [], nota: m.nota || "", notaVisivel: m.notaVisivel !== false };
    if (num(m.peso)) return { peso: num(m.peso), data: m.data || "", inicioPeso: num(m.inicioPeso) || (auto ? auto.inicioPeso : 0), inicioData: m.inicioData || (auto ? auto.inicioData : ""), fonte: "professor", ...extra };
    return auto ? { ...auto, data: m.data || "", ...extra } : null;
  };
  const histGraf = (meta) => (meta && meta.hist || []).map((e) => ({ v: num(e.peso), desde: e.inicioData, ate: e.fimData, alcancada: !!e.alcancada, atingidaD: e.atingidaEm }));
  const antesDoPrevisto = (e) => !!(e.alcancada && e.data && e.atingidaEm && String(e.atingidaEm) < String(e.data));
  const progressoDe = (meta, pts) => {
    if (!meta) return null;
    const conf = (pts.lista || []).filter((p) => p.tipo !== "previa");
    const ini = meta.inicioPeso || (pts.primeiro ? pts.primeiro.v : 0);
    const iniD = meta.inicioData || (pts.primeiro ? pts.primeiro.d : "");
    if (!ini) return null;
    const total = meta.peso - ini;
    if (Math.abs(total) < 0.1) return null;
    const serie = conf.filter((p) => String(p.d) >= String(iniD));
    if (!serie.length || String(serie[0].d) > String(iniD)) serie.unshift({ d: iniD, v: ini });
    const ult = serie[serie.length - 1];
    const atual = ult.v;
    const pct = Math.max(0, Math.min(100, Math.round((atual - ini) / total * 100)));
    let ritmo = null, previsao = null;
    const span = difDias(serie[0].d, ult.d);
    if (serie.length >= 2 && span >= 7) {
      const xs = serie.map((p) => difDias(serie[0].d, p.d)), mx = xs.reduce((a, b) => a + b, 0) / xs.length, my = serie.reduce((a, p) => a + p.v, 0) / serie.length;
      let cov = 0, vr = 0;
      xs.forEach((x, i) => {
        cov += (x - mx) * (serie[i].v - my);
        vr += (x - mx) * (x - mx);
      });
      const slope = vr ? cov / vr : 0;
      ritmo = slope * 7;
      const dias = slope ? (meta.peso - atual) / slope : -1;
      if (serie.length >= 3 && pct < 100 && dias > 0 && dias <= 365) previsao = maisDias(ult.d, Math.ceil(dias));
    }
    return { ini, iniD, atual, ultD: ult.d, pct, falta: Math.abs(meta.peso - atual), tipo: total < 0 ? "perder" : "ganhar", ritmo, previsao, alcancada: pct >= 100 };
  };

  const Grafico = ({ pontos, largura, meta }) => {
    const W = largura || 320, H = meta ? 158 : 132, padX = 12, top = meta ? 30 : 12, base = meta ? 120 : 104;
    const pts = pontos.slice(-12);
    if (pts.length < 2) return h("div", { style: { fontSize: 12.5, color: CINZA, padding: "6px 0 2px" } }, pts.length ? "O gráfico aparece a partir do segundo registro." : "Registre seu peso para começar o gráfico.");
    const hist = meta && meta.hist || [];
    const vs = pts.map((p) => p.v).concat(meta ? [meta.v] : []).concat(hist.map((e) => e.v));
    let mn = Math.min.apply(null, vs), mx = Math.max.apply(null, vs);
    if (mx - mn < 2) {
      const m = (mx + mn) / 2;
      mn = m - 1;
      mx = m + 1;
    }
    const fut = !!(meta && (meta.prev || hist.length));
    const nS = pts.length + (fut ? 1 : 0);
    const x = (i) => padX + i * (W - padX * 2) / (nS - 1);
    const fimTxt = meta && meta.prev ? "~" + dm(meta.prev) : meta && meta.data ? dm(meta.data) : "";
    const y = (v) => top + (mx - v) / (mx - mn) * (base - top);
    const idx = (d, padrao) => {
      if (!d) return padrao;
      const i = pts.findIndex((p) => String(p.d) >= String(d));
      return i < 0 ? pts.length - 1 : i;
    };
    const conf = pts.map((p, i) => ({ ...p, i })).filter((p) => p.tipo !== "previa");
    const prev = pts[pts.length - 1].tipo === "previa" ? pts.length - 1 : -1;
    const linha = conf.map((p) => x(p.i).toFixed(1) + "," + y(p.v).toFixed(1)).join(" ");
    const passo = (W - padX * 2) / (nS - 1);
    const corte = hist.length && meta.corte ? idx(meta.corte, 0) : -1;
    const rot = [0, Math.floor((pts.length - 1) / 2), pts.length - 1].concat(corte > 0 ? [corte] : []).filter((v, i, a) => a.indexOf(v) === i && !(fut && v === pts.length - 1 && v !== corte && passo < 40 && pts.length > 2) && !(corte > 0 && v !== corte && Math.abs(v - corte) * passo < 36));
    const yM = meta ? y(meta.v) : 0, ultI = pts.length - 1;
    const xIniM = corte > 0 ? x(corte) : padX;
    const ultH = hist[hist.length - 1];
    const okI = ultH && ultH.alcancada && ultH.atingidaD ? pts.findIndex((p) => p.d === ultH.atingidaD && p.tipo !== "previa") : -1;
    const ini = pts[0], xI = x(0), yI = y(ini.v);
    const rotuloIni = meta ? "início " + kg(ini.v) + " kg" : "";
    const lIni = rotuloIni.length * 6.2 + 14;
    return h("svg", { width: "100%", height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Evolução do peso de " + kg(pts[0].v) + " kg para " + kg(pts[pts.length - 1].v) + " kg" },
      [top, (top + base) / 2, base].map((yy, k) => h("line", { key: "g" + k, x1: padX, y1: yy, x2: W - padX, y2: yy, stroke: "#EFEAE3", strokeWidth: 1 })),
      hist.map((e, k) => {
        const i0 = idx(e.desde, 0), i1 = idx(e.ate, ultI);
        return i1 > i0 ? h("line", { key: "h" + k, x1: x(i0), y1: y(e.v), x2: x(i1), y2: y(e.v), stroke: VERDE_M, strokeWidth: 1.5, strokeDasharray: "6 5", opacity: 0.45 }) : null;
      }),
      ultH ? h("text", { x: x(idx(ultH.desde, 0)) + 6, y: Math.min(base + 2, y(ultH.v) + 15), fill: VERDE_TXT, fontSize: 10.5, fontWeight: 700 }, hist.length + "ª meta " + kg(ultH.v) + " kg" + (ultH.alcancada ? " ✓" : "")) : null,
      meta ? h("line", { x1: xIniM, y1: yM, x2: W - padX, y2: yM, stroke: VERDE_M, strokeWidth: 1.5, strokeDasharray: "6 5" }) : null,
      corte > 0 ? h("line", { x1: x(corte), y1: top - 4, x2: x(corte), y2: base + 6, stroke: "#A0928A", strokeWidth: 1, strokeDasharray: "3 3" }) : null,
      corte > 0 ? h("g", null, h("rect", { x: Math.min(W - 68, x(corte) + 5), y: 2, width: 62, height: 16, rx: 8, fill: "#E1F5EE" }), h("text", { x: Math.min(W - 68, x(corte) + 5) + 31, y: 13.5, fill: "#085041", fontSize: 10, fontWeight: 700, textAnchor: "middle" }, "nova meta")) : null,
      meta ? (hist.length
        ? h("text", { x: W - padX, y: yM + 14 > base + 4 ? yM - 6 : yM + 14, fill: VERDE_TXT, fontSize: 10.5, fontWeight: 700, textAnchor: "end" }, "nova meta " + kg(meta.v) + " kg")
        : h("text", { x: padX + 2, y: yM < top + 14 ? yM + 14 : yM - 6, fill: VERDE_TXT, fontSize: 10.5, fontWeight: 700, textAnchor: "start" }, "meta " + kg(meta.v) + " kg")) : null,
      meta && meta.prev ? h("line", { x1: x(ultI), y1: y(pts[ultI].v), x2: x(nS - 1), y2: yM, stroke: LAR, strokeWidth: 2.2, strokeDasharray: "1 6", strokeLinecap: "round" }) : null,
      fut ? h("circle", { cx: x(nS - 1), cy: yM, r: 5.5, fill: "#fff", stroke: VERDE_M, strokeWidth: 2.5 }) : null,
      fut && fimTxt ? h("text", { x: W - 2, y: H - 6, fill: VERDE_TXT, fontSize: 11, fontWeight: 700, textAnchor: "end" }, fimTxt) : null,
      h("polyline", { points: linha, fill: "none", stroke: LAR, strokeWidth: 2.5, strokeLinejoin: "round", strokeLinecap: "round" }),
      prev > 0 && conf.length ? h("line", { x1: x(conf[conf.length - 1].i), y1: y(conf[conf.length - 1].v), x2: x(prev), y2: y(pts[prev].v), stroke: LAR, strokeWidth: 2.5, strokeDasharray: "4 4" }) : null,
      pts.map((p, i) => i === okI
        ? h("g", { key: "p" + i }, h("circle", { cx: x(i), cy: y(p.v), r: 7.5, fill: VERDE_M }), h("path", { d: "M" + (x(i) - 3.6) + " " + (y(p.v) + 0.2) + "l2.5 2.5 4.7-4.9", fill: "none", stroke: "#fff", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" }))
        : p.tipo === "aval"
        ? h("rect", { key: "p" + i, x: x(i) - 5.5, y: y(p.v) - 5.5, width: 11, height: 11, rx: 2, fill: AZUL })
        : p.tipo === "previa"
          ? h("circle", { key: "p" + i, cx: x(i), cy: y(p.v), r: 5.5, fill: "#fff", stroke: LAR, strokeWidth: 2.5 })
          : h("circle", { key: "p" + i, cx: x(i), cy: y(p.v), r: 4.5, fill: LAR })),
      meta ? h("g", null, h("rect", { x: xI - 6, y: Math.max(1, yI - 27), width: lIni, height: 18, rx: 9, fill: "#F6E6DC" }), h("text", { x: xI - 6 + lIni / 2, y: Math.max(1, yI - 27) + 12.5, fill: AZUL, fontSize: 10.5, fontWeight: 700, textAnchor: "middle" }, rotuloIni)) : null,
      rot.map((i) => h("text", { key: "t" + i, x: Math.min(W - 16, Math.max(16, x(i))), y: H - 6, fill: i === prev ? LAR_TXT : i === corte ? ESC : CINZA2, fontSize: 11, fontWeight: i === prev || i === corte ? 700 : 400, textAnchor: "middle" }, pts[i].d === hojeISO() ? "hoje" : dm(pts[i].d))));
  };

  const Legenda = ({ meta, prev, temPrevia, temAval, alcancou }) => h("div", { style: { display: "flex", gap: 10, flexWrap: "wrap", fontSize: 11, color: CINZA } },
    h("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, h("span", { style: { width: 9, height: 9, borderRadius: 5, background: LAR } }), "conferido"),
    temPrevia !== false ? h("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, h("span", { style: { width: 6, height: 6, borderRadius: 5, border: "2px solid " + LAR } }), "prévia") : null,
    temAval !== false ? h("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, h("span", { style: { width: 9, height: 9, borderRadius: 2, background: AZUL } }), meta ? "avaliação" : "avaliação física") : null,
    prev ? h("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, h("span", { style: { width: 14, borderTop: "2px dotted " + LAR } }), "previsão") : null,
    alcancou ? h("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, h("span", { style: { width: 9, height: 9, borderRadius: 5, background: VERDE_M } }), "meta alcançada") : null,
    meta ? h("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, h("span", { style: { width: 14, borderTop: "2px dashed " + VERDE_M } }), "meta") : null);
  const MinhasMetas = ({ meta }) => {
    const hist = meta && meta.hist || [];
    const nota = meta && meta.nota && meta.notaVisivel ? meta.nota : "";
    if (!hist.length && !nota) return null;
    return h("div", null,
      h("div", { style: { fontSize: 13, fontWeight: 800, color: ESC, marginBottom: 6 } }, "Minhas metas"),
      hist.map((e, k) => ({ e, n: k + 1 })).reverse().map(({ e, n }) => h("div", { key: n, style: { display: "flex", alignItems: "center", gap: 10, padding: "9px 11px", borderRadius: 12, background: e.alcancada ? "#E1F5EE" : "#FBF8F4", marginBottom: 6 } },
        e.alcancada ? h("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: VERDE_TXT, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", style: { flexShrink: 0 } }, h("path", { d: "M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0V4zM7 6H4v1a3 3 0 003 3M17 6h3v1a3 3 0 01-3 3" })) : null,
        h("div", { style: { fontSize: 13, color: e.alcancada ? "#085041" : ESC, lineHeight: 1.4 } }, h("b", null, n + "ª meta: " + kg(num(e.peso)) + " kg"), h("br", null),
          e.alcancada ? "Alcançada em " + dm(e.atingidaEm) + (antesDoPrevisto(e) ? ", antes do previsto" : "") : "Reajustada em " + dm(e.fimData)))),
      nota ? h("div", { style: { padding: "9px 11px", borderRadius: 12, background: "#EFEAE3", fontSize: 13, color: ESC, lineHeight: 1.45 } },
        h("div", { style: { fontSize: 11.5, color: CINZA } }, "Combinado com o professor" + (meta.inicioData && hist.length ? " em " + dm(meta.inicioData) : "")), nota) : null);
  };

  const Jornada = ({ meta, pr }) => h("div", { style: { background: "#FFF4EC", borderRadius: 14, padding: "11px 13px 9px" } },
    h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline" } },
      h("span", { style: { fontSize: 13.5, fontWeight: 800, color: "#7C2D12" } }, meta.hist && meta.hist.length ? "Jornada até a nova meta" : "Jornada até a meta"),
      h("span", { style: { fontSize: 21, fontWeight: 800, color: LAR_TXT } }, pr.pct + "%")),
    h("div", { style: { position: "relative", height: 10, background: "#FBD5BD", borderRadius: 5, margin: "10px 0 8px" } },
      h("div", { style: { width: pr.pct + "%", height: 10, background: LAR, borderRadius: 5 } }),
      h("div", { style: { position: "absolute", left: pr.pct + "%", top: -5, width: 20, height: 20, marginLeft: -10, borderRadius: 10, background: "#fff", border: "4px solid " + LAR, boxSizing: "border-box" } })),
    h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "#7C2D12" } },
      h("span", null, "início " + kg(pr.ini)),
      h("b", null, pr.alcancada ? "meta alcançada" : (pr.tipo === "perder" ? "faltam " : "faltam ganhar ") + kg(pr.falta) + " kg"),
      h("span", null, "meta " + kg(meta.peso))));

  const STATUS = { pendente: ["Aguardando", LAR_TXT], aprovado: ["Conferido", VERDE], recusado: ["Não aprovado", VERM] };
  const card = (extra) => ({ background: "#fff", border: "1.5px solid " + BORDA, borderRadius: 16, padding: "14px", ...extra || {} });
  const btnPri = (extra) => ({ height: 48, borderRadius: 14, border: "none", background: LAR, color: "#fff", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit", width: "100%", ...extra || {} });
  const btnSec = (extra) => ({ height: 44, borderRadius: 12, border: "1.5px solid " + BORDA, background: "#fff", color: ESC, fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit", ...extra || {} });

  // Próximo registro: último envio (pendente ou conferido) + frequência
  const proximoDe = (regs, cfg) => {
    const ult = (regs || []).filter((r) => r.status !== "recusado").map((r) => String(r.date || "")).sort().pop();
    return ult ? maisDias(ult, cfg.peso) : hojeISO();
  };
  const proximaMedida = (antro, aval, cfg) => {
    if (!cfg.medidas) return null;
    const ds = (antro || []).filter((r) => r.date && (r.membros || r.tronco || r.dobras || r.bio)).map((r) => r.date).concat((aval || []).filter((a) => a && a.date).map((a) => a.date)).sort();
    return ds.length ? maisDias(ds[ds.length - 1], cfg.medidas) : null;
  };
  const devido = (regs, sd) => proximoDe(regs, cfgDe(sd)) <= hojeISO();

  // ---------------- APP DO ALUNO ----------------
  const Aluno = ({ studentId, ownerId, studentData, antro, aval }) => {
    const [regs, setRegs] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [registrando, setRegistrando] = useState(false);
    const cfg = cfgDe(studentData);
    useEffect(() => {
      let vivo = true;
      (async () => {
        const l = await api.listar(studentId);
        if (!vivo) return;
        setRegs(l);
        setCarregando(false);
      })();
      return () => {
        vivo = false;
      };
    }, [studentId]);
    const pts = pontosDe(regs, antro, aval);
    const meta = metaDe(studentData, antro);
    const pr = progressoDe(meta, pts);
    const prevA = pr && meta.previsao ? pr.previsao : null;
    if (registrando) return h(Registrar, { studentId, ownerId, regs, pts, onFechar: (l) => {
      if (l) setRegs(l);
      setRegistrando(false);
      window.scrollTo(0, 0);
    } });
    const prox = proximoDe(regs, cfg), proxM = proximaMedida(antro, aval, cfg);
    const ehHora = !carregando && prox <= hojeISO();
    const ult = pts.ultConf, ini = pts.primeiro, dif = ult && ini && ult !== ini ? ult.v - ini.v : null;
    return h("div", { style: { marginBottom: 18 } },
      h("div", { style: { fontWeight: 700, fontSize: 18, color: ESC, marginBottom: 10 } }, "Meu peso"),
      h("div", { style: card({ display: "flex", flexDirection: "column", gap: 10 }) },
        carregando ? h("div", { style: { fontSize: 13, color: CINZA2 } }, "Carregando...") : h(React.Fragment, null,
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 } },
            h("div", null,
              h("div", { style: { fontSize: 32, fontWeight: 800, color: ESC, lineHeight: 1.1 } }, ult ? kg(ult.v) : "--", h("span", { style: { fontSize: 15, color: CINZA, fontWeight: 600 } }, " kg")),
              h("div", { style: { fontSize: 12, color: CINZA, marginTop: 2 } }, ult ? "conferido em " + dm(ult.d) : "ainda sem peso conferido")),
            dif !== null ? h("div", { style: { textAlign: "right" } },
              h("div", { style: { display: "inline-block", background: "#EFEAE3", color: ESC, fontWeight: 800, fontSize: 14, padding: "5px 9px", borderRadius: 10 } }, sinal(dif) + " kg"),
              h("div", { style: { fontSize: 11.5, color: CINZA, marginTop: 4 } }, "desde " + dm(ini.d) + " (" + kg(ini.v) + " kg)")) : null),
          pts.previa ? h("div", { style: { display: "flex", gap: 10, alignItems: "center", background: "#F8ECE4", border: "1.5px dashed #FDBA74", borderRadius: 12, padding: "9px 11px" } },
            h("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: LAR_TXT, strokeWidth: 2.2, strokeLinecap: "round", "aria-hidden": "true", style: { flexShrink: 0 } }, h("circle", { cx: 12, cy: 12, r: 9 }), h("path", { d: "M12 7v5l3 2" })),
            h("div", { style: { fontSize: 12.5, color: "#7C2D12", lineHeight: 1.35 } }, h("b", null, "Prévia: " + kg(pts.previa.v) + " kg"), " (" + dm(pts.previa.d) + ")", h("br", null), "Aguardando conferência do professor")) : null,
          pr ? h(Jornada, { meta, pr }) : null,
          h(Grafico, { pontos: pts.lista, meta: pr ? { v: meta.peso, prev: prevA, corte: meta.inicioData, hist: histGraf(meta) } : null }),
          pts.lista.length > 1 ? h(Legenda, { meta: !!pr, prev: !!prevA, alcancou: !!(pr && meta.hist.some((e) => e.alcancada)), temPrevia: !!pts.previa, temAval: pts.lista.some((p) => p.tipo === "aval") }) : null,
          pr && (pr.alcancada || prevA) ? h("div", { style: { display: "flex", alignItems: "center", gap: 8, background: "#E1F5EE", borderRadius: 12, padding: "9px 12px", fontSize: 13, color: "#085041", lineHeight: 1.35 } },
            h("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: VERDE_TXT, strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", style: { flexShrink: 0 } }, h("circle", { cx: 12, cy: 12, r: 9 }), h("path", { d: "M8 12.5l2.7 2.7L16 9.8" })),
            pr.alcancada ? (meta.data && String(pr.ultD) < String(meta.data)
              ? h("span", null, h("b", null, "Parabéns, você alcançou a meta antes do previsto! "), "Era para " + dm(meta.data) + " e você chegou lá em " + dm(pr.ultD) + ". Que conquista! Converse com o seu professor para definir os próximos passos.")
              : h("span", null, h("b", null, "Parabéns, você alcançou a meta! "), "Converse com o seu professor para definir os próximos passos.")) : h("span", null, "No seu ritmo, você chega na meta por volta de ", h("b", null, dm(prevA)))) : null,
          pr ? h(MinhasMetas, { meta }) : null)),
      h("button", { type: "button", onClick: () => {
        setRegistrando(true);
        window.scrollTo(0, 0);
      }, style: btnPri({ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }) },
        h("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "#fff", strokeWidth: 2.6, strokeLinecap: "round", "aria-hidden": "true" }, h("path", { d: "M12 5v14M5 12h14" })),
        ehHora ? "Registrar peso (hora do registro)" : "Registrar peso"),
      h("div", { style: { fontSize: 13, fontWeight: 800, color: ESC, margin: "14px 2px 8px" } }, "Meu acompanhamento"),
      h("div", { style: card({ padding: "4px 14px" }) },
        h(LinhaAcomp, { tit: "Peso", sub: rotulo(FREQ_PESO, cfg.peso), rot: "próximo", val: ehHora ? "hoje" : dm(prox) }),
        cfg.medidas ? h(LinhaAcomp, { tit: "Medidas e bioimpedância", sub: "A cada " + rotulo(FREQ_MEDIDAS, cfg.medidas), rot: "próxima", val: proxM ? (proxM <= hojeISO() ? "agora" : dm(proxM)) : "a combinar", borda: true }) : null));
  };
  const LinhaAcomp = ({ tit, sub, rot, val, borda }) => h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderTop: borda ? "1px solid #EFEAE3" : "none" } },
    h("div", null, h("div", { style: { fontSize: 14.5, fontWeight: 700, color: ESC } }, tit), h("div", { style: { fontSize: 12, color: CINZA } }, sub)),
    h("div", { style: { textAlign: "right", fontSize: 11.5, color: CINZA } }, rot, h("br", null), h("b", { style: { fontSize: 14, color: ESC } }, val)));

  const Registrar = ({ studentId, ownerId, regs, pts, onFechar }) => {
    const base = pts.previa ? pts.previa.v : pts.ultConf ? pts.ultConf.v : 0;
    const [valor, setValor] = useState(base ? kg(base) : "");
    const [data, setData] = useState(hojeISO());
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const passo = (d) => {
      const v = num(valor) || base || 0;
      setValor(kg(Math.max(20, Math.min(300, v + d))));
      setErro("");
    };
    const enviar = async () => {
      const v = num(valor);
      if (!v || v < 20 || v > 300) {
        setErro("Digite um peso válido, por exemplo 72,5.");
        return;
      }
      setSalvando(true);
      const pend = regs.filter((r) => r.status === "pendente").pop();
      const rec = { id: pend ? pend.id : novoId(), date: data > hojeISO() ? hojeISO() : data, peso: Math.round(v * 10) / 10, status: "pendente", enviadoEm: new Date().toISOString(), origem: "aluno" };
      const ok = await api.salvar(studentId, ownerId, rec);
      setSalvando(false);
      if (!ok) {
        setErro("Não consegui enviar agora. Confira a internet e tente de novo.");
        return;
      }
      onFechar(ordenar(regs.filter((r) => r.id !== rec.id).concat([rec])));
    };
    const envios = regs.slice().reverse().slice(0, 4);
    return h("div", { style: { marginBottom: 18 } },
      h("div", { style: { display: "flex", alignItems: "center", gap: 10, marginBottom: 12 } },
        h("button", { type: "button", onClick: () => onFechar(null), style: { height: 38, padding: "0 14px", borderRadius: 10, border: "none", background: "#EFEAE3", color: ESC, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" } }, "← Voltar"),
        h("div", { style: { fontWeight: 800, fontSize: 20, color: ESC } }, "Registrar peso")),
      h("div", { style: card({ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: "18px 14px" }) },
        h("label", { htmlFor: "lv-peso-valor", style: { fontSize: 14, color: CINZA, fontWeight: 600 } }, "Quanto você pesou?"),
        h("div", { style: { display: "flex", alignItems: "center", gap: 12 } },
          h("button", { type: "button", onClick: () => passo(-0.1), "aria-label": "Diminuir 100 gramas", style: { width: 48, height: 48, borderRadius: 24, border: "1.5px solid " + BORDA, background: "#fff", fontSize: 24, fontWeight: 700, color: ESC, cursor: "pointer", fontFamily: "inherit" } }, "−"),
          h("div", { style: { display: "flex", alignItems: "baseline", gap: 6 } },
            h("input", { id: "lv-peso-valor", value: valor, inputMode: "decimal", placeholder: "00,0", onChange: (e) => {
              setValor(e.target.value.replace(/[^0-9.,]/g, ""));
              setErro("");
            }, style: { width: 120, border: "none", borderBottom: "2.5px solid " + LAR, fontSize: 40, fontWeight: 800, textAlign: "center", color: ESC, outline: "none", padding: "0 0 2px", fontFamily: "inherit", background: "transparent" } }),
            h("span", { style: { fontSize: 17, color: CINZA, fontWeight: 600 } }, "kg")),
          h("button", { type: "button", onClick: () => passo(0.1), "aria-label": "Aumentar 100 gramas", style: { width: 48, height: 48, borderRadius: 24, border: "1.5px solid " + BORDA, background: "#fff", fontSize: 24, fontWeight: 700, color: ESC, cursor: "pointer", fontFamily: "inherit" } }, "+")),
        pts.ultConf ? h("div", { style: { fontSize: 12.5, color: CINZA } }, "Último conferido: " + kg(pts.ultConf.v) + " kg em " + dm(pts.ultConf.d)) : null,
        h("label", { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: ESC, fontWeight: 600 } }, "Data",
          h("input", { type: "date", value: data, max: hojeISO(), onChange: (e) => setData(e.target.value || hojeISO()), style: { height: 38, borderRadius: 10, border: "1.5px solid " + BORDA, padding: "0 10px", fontSize: 14, fontFamily: "inherit", color: ESC } }))),
      h("div", { style: { display: "flex", gap: 10, alignItems: "flex-start", background: "#F8ECE4", border: "1.5px solid #EBCFBE", borderRadius: 14, padding: "10px 12px", marginTop: 10 } },
        h("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: AZUL, strokeWidth: 2.2, strokeLinecap: "round", "aria-hidden": "true", style: { flexShrink: 0 } }, h("circle", { cx: 12, cy: 12, r: 9 }), h("path", { d: "M12 11v6M12 7.5v.5" })),
        h("div", { style: { fontSize: 12.5, color: "#8F4426", lineHeight: 1.4 } }, h("b", null, "Para comparar sempre igual: "), "pese-se pela manhã, em jejum, depois de ir ao banheiro e com roupa leve.")),
      erro ? h("div", { style: { fontSize: 13, color: VERM, textAlign: "center", marginTop: 10 } }, erro) : null,
      h("button", { type: "button", onClick: enviar, disabled: salvando, style: btnPri({ marginTop: 12, opacity: salvando ? 0.6 : 1 }) }, salvando ? "Enviando..." : "Enviar para o professor"),
      h("div", { style: { fontSize: 12, color: CINZA, textAlign: "center", marginTop: 6 } }, "Aparece como prévia no seu gráfico até o professor conferir."),
      envios.length ? h("div", { style: { marginTop: 16 } },
        h("div", { style: { fontSize: 13, fontWeight: 800, color: ESC, margin: "0 2px 6px" } }, "Meus envios"),
        h("div", { style: card({ padding: "2px 14px" }) }, envios.map((r, i) => h("div", { key: r.id, style: { padding: "9px 0", borderTop: i ? "1px solid #EFEAE3" : "none" } },
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 14, color: ESC } },
            h("span", null, dm(r.date) + " · ", h("b", null, kg(num(r.peso)) + " kg")),
            h("span", { style: { fontSize: 12, fontWeight: 800, color: (STATUS[r.status] || STATUS.pendente)[1] } }, (STATUS[r.status] || STATUS.pendente)[0])),
          r.status === "recusado" && r.motivo ? h("div", { style: { fontSize: 12, color: CINZA, marginTop: 3 } }, "Professor: “" + r.motivo + "”") : null,
          r.status === "aprovado" && r.pesoEnviado && num(r.pesoEnviado) !== num(r.peso) ? h("div", { style: { fontSize: 12, color: CINZA, marginTop: 3 } }, "Ajustado pelo professor (você enviou " + kg(num(r.pesoEnviado)) + " kg)") : null)))) : null);
  };

  // Lembrete curto para a tela inicial do aluno
  const LembreteAluno = ({ onIr }) => h("button", { type: "button", onClick: onIr, style: { width: "100%", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, border: "none", background: "#F6E6DC", color: "#1C1812", borderRadius: 16, minHeight: 48, padding: "10px 16px", fontSize: 14.5, fontWeight: 700, textAlign: "left", cursor: "pointer", fontFamily: "inherit" } },
    h("span", null, "Hora de registrar seu peso"), h("span", { style: { color: "#8F4325", whiteSpace: "nowrap" } }, "Registrar ›"));

  // ---------------- PAINEL DO PROFESSOR ----------------
  const ultimoAprovado = (regs, studentId, antesDe, excetoId) => (regs || []).filter((r) => r.studentId === studentId && r.status === "aprovado" && r.id !== excetoId && String(r.date || "") <= String(antesDe || "9999")).pop() || null;
  const alertaDe = (rec, ant) => {
    if (!ant) return false;
    const sem = Math.max(1, difDias(ant.date, rec.date) / 7);
    return Math.abs(num(rec.peso) - num(ant.peso)) / sem > 1.5;
  };

  // Ações de conferência (usado na fila do Início e na ficha)
  const Conferir = ({ rec, ant, onFeito, compacto }) => {
    const [modo, setModo] = useState(null);
    const [valor, setValor] = useState(kg(num(rec.peso)));
    const [motivo, setMotivo] = useState(MOTIVOS[0]);
    const [livre, setLivre] = useState("");
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const gravar = async (novo) => {
      setSalvando(true);
      setErro("");
      const ok = await api.salvar(rec.studentId, null, novo);
      setSalvando(false);
      if (!ok) {
        setErro("Não consegui salvar. Tente de novo.");
        return;
      }
      onFeito(novo);
    };
    const base = { ...rec, conferidoEm: new Date().toISOString() };
    const aprovar = () => gravar({ ...base, status: "aprovado", motivo: "" });
    const corrigir = () => {
      const v = num(valor);
      if (!v || v < 20 || v > 300) {
        setErro("Peso inválido.");
        return;
      }
      gravar({ ...base, status: "aprovado", motivo: "", pesoEnviado: rec.pesoEnviado || rec.peso, peso: Math.round(v * 10) / 10 });
    };
    const recusar = () => gravar({ ...base, status: "recusado", motivo: motivo === "outro" ? livre.trim() || "Refaça o registro, por favor." : motivo });
    const dif = ant ? num(rec.peso) - num(ant.peso) : null;
    const alerta = alertaDe(rec, ant);
    const chip = (ativo) => ({ fontSize: 12, padding: "7px 10px", borderRadius: 14, border: ativo ? "none" : "1.5px solid " + BORDA, background: ativo ? LAR : "#fff", color: ativo ? "#fff" : ESC, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" });
    return h("div", { style: { display: "flex", flexDirection: "column", gap: 9 } },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 } },
        h("div", { style: { fontSize: 12, color: CINZA } }, quando(rec), rec.date && rec.date !== String(rec.enviadoEm || "").slice(0, 10) ? " · pesou em " + dm(rec.date) : ""),
        h("div", { style: { textAlign: "right", flexShrink: 0 } },
          h("div", { style: { fontSize: compacto ? 20 : 22, fontWeight: 800, color: ESC } }, kg(num(rec.peso)) + " kg"),
          dif !== null ? h("div", { style: { fontSize: 12, fontWeight: 700, color: alerta ? AMBAR : CINZA } }, sinal(dif) + " kg vs " + dm(ant.date)) : h("div", { style: { fontSize: 12, color: CINZA2 } }, "primeiro registro"))),
      alerta ? h("div", { style: { fontSize: 12, color: "#92400E", background: "#FEF3C7", borderRadius: 10, padding: "7px 10px", fontWeight: 600 } }, "Variação acima de 1,5 kg por semana. Vale conferir.") : null,
      modo === "corrigir" ? h("div", { style: { display: "flex", gap: 8, alignItems: "center" } },
        h("input", { value: valor, inputMode: "decimal", "aria-label": "Peso corrigido", onChange: (e) => setValor(e.target.value.replace(/[^0-9.,]/g, "")), style: { flex: 1, height: 44, borderRadius: 12, border: "1.5px solid " + BORDA, padding: "0 12px", fontSize: 16, fontWeight: 800, fontFamily: "inherit", color: ESC } }),
        h("button", { type: "button", onClick: () => setModo(null), style: btnSec({ padding: "0 12px" }) }, "Cancelar"),
        h("button", { type: "button", onClick: corrigir, disabled: salvando, style: btnPri({ width: "auto", height: 44, padding: "0 14px", fontSize: 14 }) }, "Salvar")) : null,
      modo === "recusar" ? h("div", { style: { display: "flex", flexDirection: "column", gap: 7 } },
        h("div", { style: { fontSize: 12, color: CINZA } }, "Motivo (o aluno vê):"),
        h("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, MOTIVOS.map((m) => h("button", { key: m, type: "button", onClick: () => setMotivo(m), style: chip(motivo === m) }, m)), h("button", { type: "button", onClick: () => setMotivo("outro"), style: chip(motivo === "outro") }, "Escrever...")),
        motivo === "outro" ? h("input", { value: livre, placeholder: "Escreva o motivo", onChange: (e) => setLivre(e.target.value), style: { height: 42, borderRadius: 12, border: "1.5px solid " + BORDA, padding: "0 12px", fontSize: 14, fontFamily: "inherit" } }) : null,
        h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } },
          h("button", { type: "button", onClick: () => setModo(null), style: btnSec() }, "Cancelar"),
          h("button", { type: "button", onClick: recusar, disabled: salvando, style: btnPri({ height: 44, fontSize: 14, background: "#DC2626" }) }, "Enviar recusa"))) : null,
      !modo ? h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 } },
        h("button", { type: "button", onClick: aprovar, disabled: salvando, style: btnPri({ height: 44, fontSize: 14 }) }, salvando ? "..." : "Aprovar"),
        h("button", { type: "button", onClick: () => setModo("corrigir"), style: btnSec() }, "Corrigir"),
        h("button", { type: "button", onClick: () => setModo("recusar"), style: btnSec() }, "Recusar")) : null,
      erro ? h("div", { style: { fontSize: 12.5, color: VERM } }, erro) : null);
  };

  // Fila no Início do painel
  const Pendentes = ({ students, nav }) => {
    const [regs, setRegs] = useState(null);
    const [mais, setMais] = useState(false);
    useEffect(() => {
      let vivo = true;
      api.todos().then((l) => {
        if (vivo) setRegs(l);
      });
      return () => {
        vivo = false;
      };
    }, []);
    if (!regs) return null;
    const nomes = {};
    (students || []).forEach((s) => {
      if (s) nomes[s.id] = s.name || s.nome || "Aluno";
    });
    const pend = regs.filter((r) => r.status === "pendente" && nomes[r.studentId]).sort((a, b) => String(b.enviadoEm || b.date).localeCompare(String(a.enviadoEm || a.date)));
    if (!pend.length) return null;
    const mostra = mais ? pend : pend.slice(0, 3);
    const feito = (novo) => setRegs((p) => p.map((r) => r.id === novo.id ? { ...novo, studentId: r.studentId } : r));
    return h("div", { style: { background: "#fff", border: "1.5px solid #EBCFBE", borderRadius: 14, padding: "12px 14px", marginBottom: 14 } },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 } },
        h("div", { style: { fontWeight: 800, fontSize: 14, color: ESC } }, "Pesos para conferir"),
        h("span", { style: { background: LAR, color: "#fff", fontWeight: 800, fontSize: 12, minWidth: 24, height: 24, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 6px", boxSizing: "border-box" } }, pend.length)),
      mostra.map((r, i) => h("div", { key: r.id, style: { borderTop: i ? "1px solid #EFEAE3" : "none", padding: "10px 0" } },
        h("button", { type: "button", onClick: () => nav && nav("studentDetail", { studentId: r.studentId, initialTab: "antro" }), style: { background: "transparent", border: "none", padding: 0, fontSize: 15, fontWeight: 800, color: ESC, cursor: "pointer", fontFamily: "inherit", marginBottom: 2 } }, nomes[r.studentId] + " ›"),
        h(Conferir, { rec: r, ant: ultimoAprovado(regs, r.studentId, r.date, r.id), onFeito: feito, compacto: true }))),
      pend.length > 3 && !mais ? h("button", { type: "button", onClick: () => setMais(true), style: { background: "transparent", border: "none", padding: "4px 0 0", fontSize: 12.5, fontWeight: 800, color: LAR_TXT, cursor: "pointer", fontFamily: "inherit" } }, "Ver mais " + (pend.length - 3)) : null);
  };

  // Meta de peso na ficha (painel)
  const MetaCard = ({ st, setStudents, regs, antroL }) => {
    const [edit, setEdit] = useState(false);
    const [v, setV] = useState("");
    const [d, setD] = useState("");
    const [erro, setErro] = useState("");
    const [nt, setNt] = useState("");
    const m0 = st.acompanhamento && st.acompanhamento.meta || {};
    const LA = window.LongevusAntropometria;
    const auto = LA && LA.metaPesoDe ? LA.metaPesoDe(antroL, st) : null;
    const meta = metaDe(st, antroL);
    const pts = pontosDe(regs, antroL, null);
    const pr = progressoDe(meta, pts);
    const gravar = (patch) => {
      if (!setStudents) return;
      setStudents((p) => p.map((s) => {
        if (s.id !== st.id) return s;
        const ac = s.acompanhamento || {};
        return { ...s, acompanhamento: { ...ac, meta: { ...ac.meta || {}, ...patch } } };
      }));
    };
    const reajustar = (etapa, nova) => {
      if (!setStudents) return;
      setStudents((p) => p.map((s) => {
        if (s.id !== st.id) return s;
        const ac = s.acompanhamento || {};
        const h0 = Array.isArray(ac.metasHist) ? ac.metasHist : [];
        return { ...s, acompanhamento: { ...ac, metasHist: h0.concat([etapa]), meta: nova } };
      }));
    };
    const hist = meta ? meta.hist : Array.isArray(st.acompanhamento && st.acompanhamento.metasHist) ? st.acompanhamento.metasHist : [];
    const abrir = () => {
      setV(meta ? kg(meta.peso) : "");
      setD(m0.data || "");
      setNt(meta ? meta.nota : "");
      setErro("");
      setEdit(true);
    };
    const salvar = () => {
      const n = num(v);
      if (!n || n < 20 || n > 300) {
        setErro("Digite uma meta válida, por exemplo 68,0.");
        return;
      }
      const ini = auto ? { inicioPeso: null, inicioData: null } : { inicioPeso: m0.inicioPeso || (pts.primeiro ? pts.primeiro.v : null), inicioData: m0.inicioData || (pts.primeiro ? pts.primeiro.d : null) };
      const nv = Math.round(n * 10) / 10;
      if (meta && pr && Math.abs(nv - meta.peso) >= 0.05) {
        const corte = pts.ultConf ? pts.ultConf : { v: pr.atual, d: hojeISO() };
        reajustar({ peso: meta.peso, inicioPeso: pr.ini, inicioData: pr.iniD, data: meta.data || "", fimData: corte.d, alcancada: pr.alcancada, atingidaEm: pr.alcancada ? pr.ultD : null, nota: meta.nota || "", fonte: meta.fonte, registradoEm: new Date().toISOString() },
          { peso: nv, data: d || "", inicioPeso: corte.v, inicioData: corte.d, nota: nt.trim(), notaVisivel: m0.notaVisivel !== false, previsao: m0.previsao !== false });
      } else gravar({ peso: nv, data: d || "", nota: nt.trim(), ...ini });
      setEdit(false);
    };
    const tit = h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } },
      h("div", { style: { fontSize: 15, fontWeight: 800, color: ESC } }, "Meta de peso"),
      pr ? h("span", { style: { fontSize: 11.5, fontWeight: 800, color: "#085041", background: "#E1F5EE", padding: "4px 10px", borderRadius: 999 } }, hist.length ? hist.length + 1 + "ª meta · " + (pr.tipo === "perder" ? "perder" : "ganhar") : pr.tipo === "perder" ? "Perder peso" : "Ganhar massa") : null);
    const inp = { height: 44, borderRadius: 12, border: "1.5px solid " + BORDA, padding: "0 10px", fontSize: 15, fontFamily: "inherit", color: ESC, width: "100%", boxSizing: "border-box" };
    if (edit) return h("div", { style: card({ display: "flex", flexDirection: "column", gap: 10, marginBottom: 10 }) }, tit,
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 } },
        h("label", { style: { display: "flex", flexDirection: "column", gap: 5, fontSize: 12.5, fontWeight: 700, color: CINZA } }, "Meta (kg)",
          h("input", { value: v, inputMode: "decimal", placeholder: "68,0", onChange: (e) => {
            setV(e.target.value.replace(/[^0-9.,]/g, ""));
            setErro("");
          }, style: { ...inp, fontSize: 17, fontWeight: 800, border: "2px solid " + LAR } })),
        h("label", { style: { display: "flex", flexDirection: "column", gap: 5, fontSize: 12.5, fontWeight: 700, color: CINZA } }, "Data alvo (opcional)",
          h("input", { type: "date", value: d, min: hojeISO(), onChange: (e) => setD(e.target.value || ""), style: inp }))),
      h("label", { style: { display: "flex", flexDirection: "column", gap: 5, fontSize: 12.5, fontWeight: 700, color: CINZA } }, "O que combinamos (opcional)",
        h("textarea", { value: nt, rows: 2, placeholder: "Ex.: agora o foco é ganhar força e chegar a 68 kg com calma.", onChange: (e) => setNt(e.target.value), style: { ...inp, height: "auto", minHeight: 64, padding: "10px", lineHeight: 1.4, resize: "vertical" } })),
      meta && pr ? h("div", { style: { fontSize: 12, color: CINZA, lineHeight: 1.4 } }, "Mudando o valor, a meta atual (" + kg(meta.peso) + " kg) fica guardada como etapa" + (pr.alcancada ? " alcançada" : "") + " e a nova começa do peso de hoje.") : null,
      auto ? h("div", { style: { fontSize: 12, color: CINZA } }, "Meta da avaliação antropométrica: " + kg(auto.peso) + " kg (" + dm(auto.inicioData) + ")") : null,
      erro ? h("div", { style: { fontSize: 12.5, color: VERM } }, erro) : null,
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } },
        h("button", { type: "button", onClick: () => setEdit(false), style: btnSec() }, "Cancelar"),
        h("button", { type: "button", onClick: salvar, style: btnPri({ height: 44, fontSize: 14 }) }, "Salvar meta")),
      auto && num(m0.peso) ? h("button", { type: "button", onClick: () => {
        gravar({ peso: null, inicioPeso: null, inicioData: null });
        setEdit(false);
      }, style: { background: "transparent", border: "none", padding: 0, fontSize: 12.5, fontWeight: 800, color: LAR_TXT, cursor: "pointer", fontFamily: "inherit", textAlign: "left" } }, "Voltar a usar a meta da avaliação") : null);
    if (!meta || !pr) return h("div", { style: card({ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 10 }) },
      h("div", null, h("div", { style: { fontSize: 15, fontWeight: 800, color: ESC } }, "Meta de peso"), h("div", { style: { fontSize: 12, color: CINZA } }, "Sem meta definida. O aluno vê só o gráfico.")),
      h("button", { type: "button", onClick: abrir, style: btnSec({ padding: "0 14px", color: LAR_TXT, border: "1.5px solid " + LAR }) }, "Definir"));
    // Meta da avaliação já alcançada antes de existir o histórico: oferece registrar como 1ª etapa
    const perdaA = auto && auto.peso < auto.inicioPeso;
    const atA = !hist.length && auto && num(m0.peso) && Math.abs(auto.peso - num(m0.peso)) >= 0.05
      ? (pts.lista || []).find((p) => p.tipo !== "previa" && String(p.d) >= String(auto.inicioData) && (perdaA ? p.v <= auto.peso + 0.05 : p.v >= auto.peso - 0.05)) : null;
    const registrarEtapa = () => reajustar({ peso: auto.peso, inicioPeso: auto.inicioPeso, inicioData: auto.inicioData, data: "", fimData: atA.d, alcancada: true, atingidaEm: atA.d, nota: "", fonte: "antropometria", registradoEm: new Date().toISOString() },
      { ...m0, inicioPeso: atA.v, inicioData: atA.d });
    const semanas = meta.data && !pr.alcancada ? Math.max(1, difDias(hojeISO(), meta.data) / 7) : null;
    const rapido = pr.ritmo !== null && pr.tipo === "perder" && pr.ritmo < -1;
    const stat = (r, val) => h("div", { style: { background: "#FBF8F4", borderRadius: 12, padding: "8px 10px" } }, h("div", { style: { fontSize: 11, color: CINZA } }, r), h("div", { style: { fontSize: 15.5, fontWeight: 800, color: ESC } }, val));
    return h("div", { style: card({ display: "flex", flexDirection: "column", gap: 10, marginBottom: 10 }) }, tit,
      atA ? h("div", { style: { display: "flex", flexDirection: "column", gap: 8, background: "#E1F5EE", borderRadius: 12, padding: "10px 12px", fontSize: 12.5, color: "#085041", lineHeight: 1.4 } },
        h("span", null, h("b", null, "A meta da avaliação (" + kg(auto.peso) + " kg) foi alcançada em " + dm(atA.d) + ". "), "Registre como 1ª etapa para aparecer no histórico e no gráfico do aluno, com a nova meta começando dali."),
        h("button", { type: "button", onClick: registrarEtapa, style: btnPri({ height: 40, fontSize: 13.5, background: VERDE_M }) }, "Registrar como 1ª etapa")) : null,
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "9px 11px", borderRadius: 12, background: "#F6E6DC" } },
        h("div", null, h("div", { style: { fontSize: 11.5, color: AZUL, fontWeight: 800 } }, "Ponto de partida"), h("div", { style: { fontSize: 12.5, color: "#3D352C" } }, pr.iniD ? "Desde " + dm(pr.iniD) + "/" + String(pr.iniD).slice(2, 4) : "Primeiro peso")),
        h("div", { style: { fontSize: 18, fontWeight: 800, color: ESC } }, kg(pr.ini) + " kg")),
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 } },
        h("div", null,
          h("div", { style: { fontSize: 22, fontWeight: 800, color: ESC } }, kg(meta.peso) + " kg"),
          h("div", { style: { fontSize: 12, color: CINZA } }, meta.fonte === "antropometria" ? "da avaliação antropométrica" : "ajustada por você", meta.data ? " · até " + dm(meta.data) + "/" + String(meta.data).slice(2, 4) : "")),
        h("button", { type: "button", onClick: abrir, style: btnSec({ padding: "0 14px" }) }, "Ajustar")),
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline" } },
        h("span", { style: { fontSize: 13, fontWeight: 800, color: ESC } }, "Andamento"),
        h("span", { style: { fontSize: 18, fontWeight: 800, color: LAR_TXT } }, pr.pct + "%")),
      h("div", { style: { height: 8, background: "#FBD5BD", borderRadius: 4 } }, h("div", { style: { width: pr.pct + "%", height: 8, background: LAR, borderRadius: 4 } })),
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 } },
        stat(pr.alcancada ? "situação" : pr.tipo === "perder" ? "falta perder" : "falta ganhar", pr.alcancada ? "alcançada" : kg(pr.falta) + " kg"),
        stat("ritmo real", pr.ritmo === null ? "--" : sinal(pr.ritmo) + "/sem"),
        stat(semanas ? "ritmo pedido" : "previsão", semanas ? kg(pr.falta / semanas) + "/sem" : pr.previsao ? "~" + dm(pr.previsao) : "--")),
      pr.alcancada ? h("div", { style: { background: "#E1F5EE", borderRadius: 12, padding: "9px 11px", fontSize: 12.5, color: "#085041", lineHeight: 1.35 } },
        h("b", null, "Meta alcançada em " + dm(pr.ultD) + (meta.data && String(pr.ultD) < String(meta.data) ? ", antes do previsto. " : ". ")), "O aluno foi orientado a falar com você. Toque em Ajustar para definir a próxima meta.") : null,
      rapido ? h("div", { style: { display: "flex", gap: 8, alignItems: "flex-start", background: "#FEF3C7", borderRadius: 12, padding: "9px 11px", fontSize: 12.5, color: "#78350F", lineHeight: 1.35 } },
        h("svg", { width: 17, height: 17, viewBox: "0 0 24 24", fill: "none", stroke: AMBAR, strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", style: { flexShrink: 0, marginTop: 1 } }, h("path", { d: "M12 9v4M12 17h.01M10.3 3.9L2 18a2 2 0 001.7 3h16.6a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z" })),
        h("span", null, h("b", null, "Ritmo acima de 1 kg por semana. "), "Vale conversar sobre alimentação e recuperação. Só você vê este aviso.")) : null,
      hist.length || meta.nota ? h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
        h("div", { style: { fontSize: 13, fontWeight: 800, color: ESC } }, "Etapas"),
        h("div", { style: { borderLeft: "2px solid " + LAR, paddingLeft: 11 } },
          h("div", { style: { fontSize: 13, color: ESC } }, h("b", null, hist.length + 1 + "ª meta · " + kg(meta.peso) + " kg"), h("span", { style: { color: CINZA } }, "  desde " + dm(pr.iniD) + " (" + kg(pr.ini) + " kg)")),
          meta.nota ? h("div", { style: { fontSize: 12.5, color: CINZA, marginTop: 3, lineHeight: 1.4 } }, meta.nota) : null),
        hist.map((e, k) => ({ e, n: k + 1 })).reverse().map(({ e, n }) => h("div", { key: n, style: { borderLeft: "2px solid " + (e.alcancada ? VERDE_M : CINZA2), paddingLeft: 11 } },
          h("div", { style: { fontSize: 13, color: ESC } }, h("b", null, n + "ª meta · " + kg(num(e.peso)) + " kg"), h("span", { style: { color: e.alcancada ? VERDE_TXT : CINZA, fontWeight: 700 } }, e.alcancada ? "  alcançada em " + dm(e.atingidaEm) : "  reajustada em " + dm(e.fimData))),
          h("div", { style: { fontSize: 12.5, color: CINZA, marginTop: 3, lineHeight: 1.4 } }, "De " + kg(num(e.inicioPeso)) + " kg (" + dm(e.inicioData) + ")" + (e.inicioData && e.fimData ? " · " + Math.max(1, Math.round(difDias(e.inicioData, e.fimData) / 7)) + " semanas" : "") + (e.data ? " · previsto para " + dm(e.data) : "")),
          e.nota ? h("div", { style: { fontSize: 12.5, color: CINZA, marginTop: 2, lineHeight: 1.4 } }, e.nota) : null))) : null,
      meta.nota ? h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, borderTop: "1px solid #EFEAE3", paddingTop: 10 } },
        h("div", null, h("div", { style: { fontSize: 13.5, fontWeight: 700, color: ESC } }, "Mostrar anotação para a aluna"), h("div", { style: { fontSize: 11.5, color: CINZA } }, "Aparece em Minhas metas no app")),
        h("button", { type: "button", role: "switch", "aria-checked": meta.notaVisivel ? "true" : "false", "aria-label": "Mostrar anotação para a aluna", onClick: () => gravar({ notaVisivel: !meta.notaVisivel }), style: { width: 50, height: 30, borderRadius: 15, border: "none", background: meta.notaVisivel ? LAR : "#D8CEC2", position: "relative", flexShrink: 0, cursor: "pointer" } },
          h("span", { style: { position: "absolute", top: 3, left: meta.notaVisivel ? 23 : 3, width: 24, height: 24, borderRadius: 12, background: "#fff", transition: "left .15s" } }))) : null,
      h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 } },
        h("div", null, h("div", { style: { fontSize: 13.5, fontWeight: 700, color: ESC } }, "Mostrar previsão ao aluno"), h("div", { style: { fontSize: 11.5, color: CINZA } }, "Aparece após 3 pesos conferidos")),
        h("button", { type: "button", role: "switch", "aria-checked": meta.previsao ? "true" : "false", "aria-label": "Mostrar previsão ao aluno", onClick: () => gravar({ previsao: !meta.previsao }), style: { width: 50, height: 30, borderRadius: 15, border: "none", background: meta.previsao ? LAR : "#D8CEC2", position: "relative", flexShrink: 0, cursor: "pointer" } },
          h("span", { style: { position: "absolute", top: 3, left: meta.previsao ? 23 : 3, width: 24, height: 24, borderRadius: 12, background: "#fff", transition: "left .15s" } }))));
  };

  // Bloco na ficha do aluno (aba de antropometria)
  const Painel = ({ st, setStudents }) => {
    const [regs, setRegs] = useState(null);
    const [emUso, setEmUso] = useState(null);
    const [antroL, setAntroL] = useState([]);
    const [editando, setEditando] = useState(null);
    const [lancando, setLancando] = useState(false);
    const [valor, setValor] = useState("");
    const [data, setData] = useState(hojeISO());
    const [msg, setMsg] = useState("");
    const cfg = cfgDe(st);
    const recarregar = async () => {
      const [l, med] = await Promise.all([api.listar(st.id), window.LongevusAntropometria && window.LongevusAntropometria.medidas ? window.LongevusAntropometria.medidas(st.id).catch(() => null) : null]);
      setRegs(l);
      setEmUso(med && med.peso || null);
      const LA = window.LongevusAntropometria;
      if (LA && LA.listar) LA.listar(st.id).then((al) => setAntroL(al || [])).catch(() => {});
    };
    useEffect(() => {
      recarregar();
    }, [st.id]);
    const mudarCfg = (k, v) => {
      if (!setStudents) return;
      setStudents((p) => p.map((s) => s.id === st.id ? { ...s, acompanhamento: { ...s.acompanhamento || {}, ...cfgDe(s), [k]: v } } : s));
    };
    const salvarEdicao = async (rec, patch) => {
      const novo = { ...rec, ...patch, conferidoEm: new Date().toISOString() };
      const ok = await api.salvar(st.id, null, novo);
      if (ok) {
        setEditando(null);
        recarregar();
      } else setMsg("Não consegui salvar.");
    };
    const excluir = async (rec) => {
      if (!window.confirm("Excluir o registro de " + kg(num(rec.peso)) + " kg em " + dm(rec.date) + "?")) return;
      const ok = await api.remover(rec.id);
      if (ok) {
        setEditando(null);
        recarregar();
      } else setMsg("Não consegui excluir.");
    };
    const lancar = async () => {
      const v = num(valor);
      if (!v || v < 20 || v > 300) {
        setMsg("Digite um peso válido.");
        return;
      }
      const owner = await api.usuarioId();
      const rec = { id: novoId(), date: data > hojeISO() ? hojeISO() : data, peso: Math.round(v * 10) / 10, status: "aprovado", enviadoEm: new Date().toISOString(), conferidoEm: new Date().toISOString(), origem: "professor" };
      const ok = await api.salvar(st.id, owner, rec);
      if (ok) {
        setLancando(false);
        setValor("");
        setMsg("");
        recarregar();
      } else setMsg("Não consegui salvar.");
    };
    const seg = (lista, atual, k) => h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6 } }, lista.map((o) => h("button", { key: o[0], type: "button", onClick: () => mudarCfg(k, o[0]), style: { height: 38, borderRadius: 10, border: atual === o[0] ? "none" : "1.5px solid " + BORDA, background: atual === o[0] ? LAR : "#fff", color: atual === o[0] ? "#fff" : ESC, fontWeight: atual === o[0] ? 800 : 600, fontSize: 13, cursor: "pointer", fontFamily: "inherit" } }, o[1])));
    const pend = (regs || []).filter((r) => r.status === "pendente");
    const hist = (regs || []).slice().reverse();
    return h("div", { style: { marginBottom: 18 } },
      h("div", { style: { fontWeight: 800, fontSize: 17, color: ESC, marginBottom: 10 } }, "Peso e acompanhamento"),
      pend.map((r) => h("div", { key: r.id, style: card({ border: "1.5px solid #EBCFBE", marginBottom: 10 }) },
        h("div", { style: { fontSize: 13, fontWeight: 800, color: LAR_TXT, marginBottom: 6 } }, "Aguardando sua conferência"),
        h(Conferir, { rec: { ...r, studentId: st.id }, ant: ultimoAprovado(regs, r.studentId, r.date, r.id), onFeito: () => recarregar() }))),
      regs ? h(MetaCard, { st, setStudents, regs, antroL }) : null,
      h("div", { style: card({ display: "flex", flexDirection: "column", gap: 10, marginBottom: 10 }) },
        h("div", { style: { fontSize: 13, color: CINZA, fontWeight: 700 } }, "Frequência de acompanhamento"),
        h("div", { style: { fontSize: 14, fontWeight: 700, color: ESC } }, "Peso"), seg(FREQ_PESO, cfg.peso, "peso"),
        h("div", { style: { fontSize: 14, fontWeight: 700, color: ESC } }, "Medidas, dobras e bioimpedância"), seg(FREQ_MEDIDAS, cfg.medidas, "medidas")),
      h("div", { style: { background: "#F8ECE4", border: "1.5px solid #EBCFBE", borderRadius: 14, padding: "10px 12px", fontSize: 13, color: "#8F4426", lineHeight: 1.4, marginBottom: 10 } },
        h("b", null, emUso ? "Peso em uso: " + kg(emUso.v) + " kg" : "Sem peso registrado ainda"), emUso ? " (" + dm(emUso.date) + ")" : "", h("br", null),
        "Vale para Calorias, TMB, meta de água e metas da avaliação." + (pend.length ? " A prévia entra quando você aprovar." : "")),
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", margin: "4px 2px 8px" } },
        h("div", { style: { fontSize: 13, fontWeight: 800, color: ESC } }, "Histórico de peso"),
        h("button", { type: "button", onClick: () => {
          setLancando(!lancando);
          setMsg("");
        }, style: { height: 34, padding: "0 12px", borderRadius: 17, border: "1.5px solid " + LAR, background: "#fff", color: LAR_TXT, fontWeight: 700, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" } }, lancando ? "Fechar" : "+ Lançar peso")),
      lancando ? h("div", { style: card({ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }) },
        h("input", { value: valor, inputMode: "decimal", placeholder: "Peso (kg)", "aria-label": "Peso em kg", onChange: (e) => setValor(e.target.value.replace(/[^0-9.,]/g, "")), style: { width: 110, height: 42, borderRadius: 12, border: "1.5px solid " + BORDA, padding: "0 10px", fontSize: 16, fontWeight: 800, fontFamily: "inherit" } }),
        h("input", { type: "date", value: data, max: hojeISO(), "aria-label": "Data", onChange: (e) => setData(e.target.value || hojeISO()), style: { height: 42, borderRadius: 12, border: "1.5px solid " + BORDA, padding: "0 10px", fontSize: 14, fontFamily: "inherit" } }),
        h("button", { type: "button", onClick: lancar, style: btnPri({ width: "auto", height: 42, padding: "0 16px", fontSize: 14 }) }, "Salvar")) : null,
      msg ? h("div", { style: { fontSize: 12.5, color: VERM, marginBottom: 8 } }, msg) : null,
      h("div", { style: card({ padding: "2px 14px" }) },
        regs === null ? h("div", { style: { padding: "12px 0", fontSize: 13, color: CINZA2 } }, "Carregando...")
          : !hist.length ? h("div", { style: { padding: "12px 0", fontSize: 13, color: CINZA } }, "O aluno ainda não registrou o peso. Os pesos das avaliações continuam valendo.")
          : hist.map((r, i) => h("div", { key: r.id, style: { borderTop: i ? "1px solid #EFEAE3" : "none", padding: "9px 0" } },
            h("button", { type: "button", onClick: () => setEditando(editando && editando.id === r.id ? null : { id: r.id, valor: kg(num(r.peso)) }), style: { width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", fontSize: 14, color: ESC, textAlign: "left" } },
              h("span", null, dm(r.date) + "/" + String(r.date || "").slice(2, 4) + " · ", h("b", null, kg(num(r.peso)) + " kg"), h("span", { style: { fontSize: 11, color: CINZA2 } }, r.origem === "professor" ? "  professor" : "  aluno")),
              h("span", { style: { fontSize: 12, fontWeight: 800, color: (STATUS[r.status] || STATUS.pendente)[1] } }, r.status === "aprovado" ? "Aprovado" : r.status === "recusado" ? "Recusado" : "Pendente")),
            editando && editando.id === r.id ? h("div", { style: { display: "flex", gap: 8, alignItems: "center", marginTop: 8 } },
              h("input", { value: editando.valor, inputMode: "decimal", "aria-label": "Corrigir peso", onChange: (e) => setEditando({ ...editando, valor: e.target.value.replace(/[^0-9.,]/g, "") }), style: { width: 90, height: 40, borderRadius: 10, border: "1.5px solid " + BORDA, padding: "0 10px", fontSize: 15, fontWeight: 800, fontFamily: "inherit" } }),
              h("button", { type: "button", onClick: () => {
                const v = num(editando.valor);
                if (v >= 20 && v <= 300) salvarEdicao(r, { peso: Math.round(v * 10) / 10, status: "aprovado", motivo: "", pesoEnviado: r.origem === "aluno" ? r.pesoEnviado || r.peso : r.pesoEnviado });
              }, style: btnPri({ width: "auto", height: 40, padding: "0 12px", fontSize: 13 }) }, "Salvar e aprovar"),
              h("button", { type: "button", onClick: () => excluir(r), style: btnSec({ height: 40, padding: "0 12px", color: VERM }) }, "Excluir")) : null))),
      h("div", { style: { fontSize: 12, color: CINZA2, margin: "6px 2px 0" } }, "Toque num registro para corrigir ou excluir. Os pesos das avaliações físicas aparecem na evolução abaixo."),
      h("div", { style: { height: 1, background: BORDA, margin: "16px 0 0" } }));
  };

  // Meta ajustada pelo professor (para as outras telas usarem a mesma meta do Meu peso)
  const metaAjuste = (sd, antroLista) => {
    const m = metaDe(sd, antroLista);
    return m && m.fonte === "professor" ? { peso: m.peso, inicioPeso: m.inicioPeso, inicioData: m.inicioData, data: m.data } : null;
  };
  window.LongevusPeso = { metaAjuste, metaDe, Aluno, Pendentes, Painel, LembreteAluno, devido, api, cfgDe };
})();
