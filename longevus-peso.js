// Longevus · Registro de peso (app do aluno e painel do professor). Sem Babel.
// Tabela: registros_peso (id, owner_id, student_id, data jsonb, updated_at).
// data = { date, peso, status: "pendente" | "aprovado" | "recusado", motivo, enviadoEm, conferidoEm, pesoEnviado, origem: "aluno" | "professor" }
(function() {
  const { useState, useEffect } = React;
  const h = React.createElement;
  const SUPA_URL = "https://jpduxfbigcdxmtcozqpp.supabase.co";
  const SUPA_KEY = "sb_publishable_VZSgcxu5ps3eR9UAjuRr4Q_B65WTx_h";
  const supa = () => window.__LV_SUPA;
  const LAR = "#FF5603", LAR_TXT = "#C2410C", ESC = "#0f172a", CINZA = "#64748b", CINZA2 = "#94a3b8", BORDA = "#e2e8f0";
  const VERDE = "#15803d", VERM = "#B91C1C", AMBAR = "#B45309", AZUL = "#0E7490";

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

  const Grafico = ({ pontos, largura }) => {
    const W = largura || 320, H = 132, padX = 12, top = 12, base = 104;
    const pts = pontos.slice(-12);
    if (pts.length < 2) return h("div", { style: { fontSize: 12.5, color: CINZA, padding: "6px 0 2px" } }, pts.length ? "O gráfico aparece a partir do segundo registro." : "Registre seu peso para começar o gráfico.");
    const vs = pts.map((p) => p.v);
    let mn = Math.min.apply(null, vs), mx = Math.max.apply(null, vs);
    if (mx - mn < 2) {
      const m = (mx + mn) / 2;
      mn = m - 1;
      mx = m + 1;
    }
    const x = (i) => padX + i * (W - padX * 2) / (pts.length - 1);
    const y = (v) => top + (mx - v) / (mx - mn) * (base - top);
    const conf = pts.map((p, i) => ({ ...p, i })).filter((p) => p.tipo !== "previa");
    const prev = pts[pts.length - 1].tipo === "previa" ? pts.length - 1 : -1;
    const linha = conf.map((p) => x(p.i).toFixed(1) + "," + y(p.v).toFixed(1)).join(" ");
    const rot = [0, Math.floor((pts.length - 1) / 2), pts.length - 1].filter((v, i, a) => a.indexOf(v) === i);
    return h("svg", { width: "100%", height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Evolução do peso de " + kg(pts[0].v) + " kg para " + kg(pts[pts.length - 1].v) + " kg" },
      [top, (top + base) / 2, base].map((yy, k) => h("line", { key: "g" + k, x1: padX, y1: yy, x2: W - padX, y2: yy, stroke: "#eef2f7", strokeWidth: 1 })),
      h("polyline", { points: linha, fill: "none", stroke: LAR, strokeWidth: 2.5, strokeLinejoin: "round", strokeLinecap: "round" }),
      prev > 0 && conf.length ? h("line", { x1: x(conf[conf.length - 1].i), y1: y(conf[conf.length - 1].v), x2: x(prev), y2: y(pts[prev].v), stroke: LAR, strokeWidth: 2.5, strokeDasharray: "4 4" }) : null,
      pts.map((p, i) => p.tipo === "aval"
        ? h("rect", { key: "p" + i, x: x(i) - 5.5, y: y(p.v) - 5.5, width: 11, height: 11, rx: 2, fill: AZUL })
        : p.tipo === "previa"
          ? h("circle", { key: "p" + i, cx: x(i), cy: y(p.v), r: 5.5, fill: "#fff", stroke: LAR, strokeWidth: 2.5 })
          : h("circle", { key: "p" + i, cx: x(i), cy: y(p.v), r: 4.5, fill: LAR })),
      rot.map((i) => h("text", { key: "t" + i, x: Math.min(W - 16, Math.max(16, x(i))), y: H - 6, fill: i === prev ? LAR_TXT : CINZA2, fontSize: 11, fontWeight: i === prev ? 700 : 400, textAnchor: "middle" }, pts[i].d === hojeISO() ? "hoje" : dm(pts[i].d))));
  };

  const Legenda = () => h("div", { style: { display: "flex", gap: 12, flexWrap: "wrap", fontSize: 11, color: CINZA } },
    h("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, h("span", { style: { width: 9, height: 9, borderRadius: 5, background: LAR } }), "conferido"),
    h("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, h("span", { style: { width: 6, height: 6, borderRadius: 5, border: "2px solid " + LAR } }), "prévia"),
    h("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, h("span", { style: { width: 9, height: 9, borderRadius: 2, background: AZUL } }), "avaliação física"));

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
    if (registrando) return h(Registrar, { studentId, ownerId, regs, pts, onFechar: (l) => {
      if (l) setRegs(l);
      setRegistrando(false);
      window.scrollTo(0, 0);
    } });
    const prox = proximoDe(regs, cfg), proxM = proximaMedida(antro, aval, cfg);
    const ehHora = !carregando && prox <= hojeISO();
    const ult = pts.ultConf, ini = pts.primeiro, dif = ult && ini && ult !== ini ? ult.v - ini.v : null;
    return h("div", { style: { marginBottom: 18 } },
      h("div", { style: { fontWeight: 800, fontSize: 20, color: ESC, marginBottom: 10 } }, "Meu peso"),
      h("div", { style: card({ display: "flex", flexDirection: "column", gap: 10 }) },
        carregando ? h("div", { style: { fontSize: 13, color: CINZA2 } }, "Carregando...") : h(React.Fragment, null,
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 } },
            h("div", null,
              h("div", { style: { fontSize: 32, fontWeight: 800, color: ESC, lineHeight: 1.1 } }, ult ? kg(ult.v) : "--", h("span", { style: { fontSize: 15, color: CINZA, fontWeight: 600 } }, " kg")),
              h("div", { style: { fontSize: 12, color: CINZA, marginTop: 2 } }, ult ? "conferido em " + dm(ult.d) : "ainda sem peso conferido")),
            dif !== null ? h("div", { style: { textAlign: "right" } },
              h("div", { style: { display: "inline-block", background: "#F1F5F9", color: ESC, fontWeight: 800, fontSize: 14, padding: "5px 9px", borderRadius: 10 } }, sinal(dif) + " kg"),
              h("div", { style: { fontSize: 11.5, color: CINZA, marginTop: 4 } }, "desde " + dm(ini.d) + " (" + kg(ini.v) + " kg)")) : null),
          pts.previa ? h("div", { style: { display: "flex", gap: 10, alignItems: "center", background: "#FFF7ED", border: "1.5px dashed #FDBA74", borderRadius: 12, padding: "9px 11px" } },
            h("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: LAR_TXT, strokeWidth: 2.2, strokeLinecap: "round", "aria-hidden": "true", style: { flexShrink: 0 } }, h("circle", { cx: 12, cy: 12, r: 9 }), h("path", { d: "M12 7v5l3 2" })),
            h("div", { style: { fontSize: 12.5, color: "#7C2D12", lineHeight: 1.35 } }, h("b", null, "Prévia: " + kg(pts.previa.v) + " kg"), " (" + dm(pts.previa.d) + ")", h("br", null), "Aguardando conferência do professor")) : null,
          h(Grafico, { pontos: pts.lista }),
          pts.lista.length > 1 ? h(Legenda) : null)),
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
  const LinhaAcomp = ({ tit, sub, rot, val, borda }) => h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderTop: borda ? "1px solid #F1F5F9" : "none" } },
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
        h("button", { type: "button", onClick: () => onFechar(null), style: { height: 38, padding: "0 14px", borderRadius: 10, border: "none", background: "#f1f5f9", color: ESC, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" } }, "← Voltar"),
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
      h("div", { style: { display: "flex", gap: 10, alignItems: "flex-start", background: "#ECFEFF", border: "1.5px solid #A5F3FC", borderRadius: 14, padding: "10px 12px", marginTop: 10 } },
        h("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: AZUL, strokeWidth: 2.2, strokeLinecap: "round", "aria-hidden": "true", style: { flexShrink: 0 } }, h("circle", { cx: 12, cy: 12, r: 9 }), h("path", { d: "M12 11v6M12 7.5v.5" })),
        h("div", { style: { fontSize: 12.5, color: "#164E63", lineHeight: 1.4 } }, h("b", null, "Para comparar sempre igual: "), "pese-se pela manhã, em jejum, depois de ir ao banheiro e com roupa leve.")),
      erro ? h("div", { style: { fontSize: 13, color: VERM, textAlign: "center", marginTop: 10 } }, erro) : null,
      h("button", { type: "button", onClick: enviar, disabled: salvando, style: btnPri({ marginTop: 12, opacity: salvando ? 0.6 : 1 }) }, salvando ? "Enviando..." : "Enviar para o professor"),
      h("div", { style: { fontSize: 12, color: CINZA, textAlign: "center", marginTop: 6 } }, "Aparece como prévia no seu gráfico até o professor conferir."),
      envios.length ? h("div", { style: { marginTop: 16 } },
        h("div", { style: { fontSize: 13, fontWeight: 800, color: ESC, margin: "0 2px 6px" } }, "Meus envios"),
        h("div", { style: card({ padding: "2px 14px" }) }, envios.map((r, i) => h("div", { key: r.id, style: { padding: "9px 0", borderTop: i ? "1px solid #F1F5F9" : "none" } },
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 14, color: ESC } },
            h("span", null, dm(r.date) + " · ", h("b", null, kg(num(r.peso)) + " kg")),
            h("span", { style: { fontSize: 12, fontWeight: 800, color: (STATUS[r.status] || STATUS.pendente)[1] } }, (STATUS[r.status] || STATUS.pendente)[0])),
          r.status === "recusado" && r.motivo ? h("div", { style: { fontSize: 12, color: CINZA, marginTop: 3 } }, "Professor: “" + r.motivo + "”") : null,
          r.status === "aprovado" && r.pesoEnviado && num(r.pesoEnviado) !== num(r.peso) ? h("div", { style: { fontSize: 12, color: CINZA, marginTop: 3 } }, "Ajustado pelo professor (você enviou " + kg(num(r.pesoEnviado)) + " kg)") : null)))) : null);
  };

  // Lembrete curto para a tela inicial do aluno
  const LembreteAluno = ({ onIr }) => h("button", { type: "button", onClick: onIr, style: { width: "100%", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, border: "1px solid rgba(255,255,255,0.16)", background: "rgba(255,255,255,0.06)", color: "#F8FAFC", borderRadius: 12, padding: "8px 12px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } },
    h("span", null, "Hora de registrar seu peso"), h("span", { style: { color: "#FDBA74" } }, "Registrar ›"));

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
    return h("div", { style: { background: "#fff", border: "1.5px solid #FED7AA", borderRadius: 14, padding: "12px 14px", marginBottom: 14 } },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 } },
        h("div", { style: { fontWeight: 800, fontSize: 14, color: ESC } }, "Pesos para conferir"),
        h("span", { style: { background: LAR, color: "#fff", fontWeight: 800, fontSize: 12, minWidth: 24, height: 24, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 6px", boxSizing: "border-box" } }, pend.length)),
      mostra.map((r, i) => h("div", { key: r.id, style: { borderTop: i ? "1px solid #F1F5F9" : "none", padding: "10px 0" } },
        h("button", { type: "button", onClick: () => nav && nav("studentDetail", { studentId: r.studentId, initialTab: "antro" }), style: { background: "transparent", border: "none", padding: 0, fontSize: 15, fontWeight: 800, color: ESC, cursor: "pointer", fontFamily: "inherit", marginBottom: 2 } }, nomes[r.studentId] + " ›"),
        h(Conferir, { rec: r, ant: ultimoAprovado(regs, r.studentId, r.date, r.id), onFeito: feito, compacto: true }))),
      pend.length > 3 && !mais ? h("button", { type: "button", onClick: () => setMais(true), style: { background: "transparent", border: "none", padding: "4px 0 0", fontSize: 12.5, fontWeight: 800, color: LAR_TXT, cursor: "pointer", fontFamily: "inherit" } }, "Ver mais " + (pend.length - 3)) : null);
  };

  // Bloco na ficha do aluno (aba de antropometria)
  const Painel = ({ st, setStudents }) => {
    const [regs, setRegs] = useState(null);
    const [emUso, setEmUso] = useState(null);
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
    };
    useEffect(() => {
      recarregar();
    }, [st.id]);
    const mudarCfg = (k, v) => {
      if (!setStudents) return;
      setStudents((p) => p.map((s) => s.id === st.id ? { ...s, acompanhamento: { ...cfgDe(s), [k]: v } } : s));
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
      h("div", { style: card({ display: "flex", flexDirection: "column", gap: 10, marginBottom: 10 }) },
        h("div", { style: { fontSize: 13, color: CINZA, fontWeight: 700 } }, "Frequência de acompanhamento"),
        h("div", { style: { fontSize: 14, fontWeight: 700, color: ESC } }, "Peso"), seg(FREQ_PESO, cfg.peso, "peso"),
        h("div", { style: { fontSize: 14, fontWeight: 700, color: ESC } }, "Medidas, dobras e bioimpedância"), seg(FREQ_MEDIDAS, cfg.medidas, "medidas")),
      h("div", { style: { background: "#ECFEFF", border: "1.5px solid #A5F3FC", borderRadius: 14, padding: "10px 12px", fontSize: 13, color: "#164E63", lineHeight: 1.4, marginBottom: 10 } },
        h("b", null, emUso ? "Peso em uso: " + kg(emUso.v) + " kg" : "Sem peso registrado ainda"), emUso ? " (" + dm(emUso.date) + ")" : "", h("br", null),
        "Vale para Calorias, TMB, meta de água e metas da avaliação." + (pend.length ? " A prévia entra quando você aprovar." : "")),
      pend.map((r) => h("div", { key: r.id, style: card({ border: "1.5px solid #FED7AA", marginBottom: 10 }) },
        h("div", { style: { fontSize: 13, fontWeight: 800, color: LAR_TXT, marginBottom: 6 } }, "Aguardando sua conferência"),
        h(Conferir, { rec: { ...r, studentId: st.id }, ant: ultimoAprovado(regs, r.studentId, r.date, r.id), onFeito: () => recarregar() }))),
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
          : hist.map((r, i) => h("div", { key: r.id, style: { borderTop: i ? "1px solid #F1F5F9" : "none", padding: "9px 0" } },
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

  window.LongevusPeso = { Aluno, Pendentes, Painel, LembreteAluno, devido, api, cfgDe };
})();
