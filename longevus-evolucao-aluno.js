// Longevus · Evolução do aluno: aba Força (exercícios de referência marcados com ⭐ na prescrição)
// e evolução dos testes da avaliação funcional (aba Avaliações). Sem Babel. Só leitura.
(function() {
  const { useState, useEffect } = React;
  const h = React.createElement;
  const SUPA_URL = "https://jpduxfbigcdxmtcozqpp.supabase.co";
  const SUPA_KEY = "sb_publishable_VZSgcxu5ps3eR9UAjuRr4Q_B65WTx_h";
  const LAR = "#FF5603", LAR_TXT = "#C2410C", ESC = "#0f172a", CINZA = "#64748b", BORDA = "#e2e8f0";
  const VERDE = "#15803d", VERM = "#B91C1C";

  const card = (extra) => ({ background: "#fff", border: "1.5px solid " + BORDA, borderRadius: 16, padding: "14px", marginBottom: 10, ...extra || {} });
  const dm = (s) => s ? String(s).slice(8, 10) + "/" + String(s).slice(5, 7) : "";
  const fmt = (v) => {
    const r = Math.round(v * 10) / 10;
    return String(r).replace(".", ",");
  };
  const hojeISO = () => {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  };

  const headers = async () => {
    let token = SUPA_KEY;
    try {
      const r = await window.__LV_SUPA.auth.getSession();
      token = r && r.data && r.data.session && r.data.session.access_token || SUPA_KEY;
    } catch (e) {}
    return { apikey: SUPA_KEY, Authorization: "Bearer " + token };
  };
  const buscar = async (caminho) => {
    try {
      const r = await fetch(SUPA_URL + "/rest/v1/" + caminho, { headers: await headers() });
      return r.ok ? await r.json() || [] : [];
    } catch (e) {
      return [];
    }
  };

  // Itens marcados com benchmark em qualquer nível da prescrição
  const coletarBench = (no, out) => {
    if (!no || typeof no !== "object") return;
    if (Array.isArray(no)) {
      no.forEach((it) => {
        if (it && it.benchmark && it.exId && it.exId !== "cognitivo") out.add(it.exId);
        else coletarBench(it, out);
      });
      return;
    }
    Object.keys(no).forEach((k) => coletarBench(no[k], out));
  };

  const pctDe = (a, b) => a ? Math.round((b - a) / a * 100) : 0;
  const Linha = ({ pts, etiquetas }) => {
    if (pts.length < 2) return null;
    const W = 300, H = etiquetas ? 92 : 50, px = etiquetas ? 22 : 8;
    const vs = pts.map((p) => p.v);
    let mn = Math.min.apply(null, vs), mx = Math.max.apply(null, vs);
    if (mx === mn) {
      mn -= 1;
      mx += 1;
    }
    const x = (i) => px + i * (W - px * 2) / (pts.length - 1);
    const y = (v) => (etiquetas ? 30 : 6) + (mx - v) / (mx - mn) * (H - (etiquetas ? 38 : 12));
    let segs = [];
    if (etiquetas) {
      segs = pts.slice(1).map((p, i) => ({ i, pct: pctDe(pts[i].v, p.v) }));
      if (segs.length > 5) {
        const top = segs.filter((g) => g.pct > 0).sort((a, b) => b.pct - a.pct).slice(0, 3).map((g) => g.i);
        segs = segs.filter((g) => top.indexOf(g.i) >= 0);
      }
    }
    return h("svg", { viewBox: "0 0 " + W + " " + H, width: "100%", height: H, "aria-hidden": "true", style: { display: "block", marginTop: 8 } },
      h("polyline", { points: pts.map((p, i) => x(i).toFixed(1) + "," + y(p.v).toFixed(1)).join(" "), fill: "none", stroke: LAR, strokeWidth: 2.5, strokeLinejoin: "round", strokeLinecap: "round" }),
      pts.map((p, i) => h("circle", { key: i, cx: x(i), cy: y(p.v), r: i === pts.length - 1 ? 4.5 : 3, fill: LAR })),
      segs.map((g) => {
        const cx = Math.max(24, Math.min(W - 24, (x(g.i) + x(g.i + 1)) / 2)), cy = Math.min(y(pts[g.i].v), y(pts[g.i + 1].v)) - 16;
        const txt = (g.pct > 0 ? "+" : g.pct < 0 ? "−" : "") + Math.abs(g.pct) + "%";
        const cor = g.pct > 0 ? [VERDE, "#DCFCE7"] : g.pct < 0 ? [VERM, "#FEE2E2"] : ["#475569", "#F1F5F9"];
        const lw = txt.length * 7 + 12;
        return h("g", { key: "s" + g.i }, h("rect", { x: cx - lw / 2, y: Math.max(1, cy - 10), width: lw, height: 18, rx: 9, fill: cor[1] }), h("text", { x: cx, y: Math.max(1, cy - 10) + 13, textAnchor: "middle", fontSize: 11, fontWeight: 700, fill: cor[0] }, txt));
      }));
  };
  const Selo = ({ txt, bom }) => h("span", { style: { fontSize: 12, fontWeight: 800, borderRadius: 99, padding: "3px 9px", background: bom === null ? "#F1F5F9" : bom ? "#DCFCE7" : "#FEE2E2", color: bom === null ? "#475569" : bom ? VERDE : VERM, flexShrink: 0 } }, txt);

  // Cartão de evolução: início x atual
  const CartaoEvol = ({ titulo, unidade, pts, menorMelhor, casas, detalhe }) => {
    const [todos, setTodos] = useState(false);
    const ini = pts[0], at = pts[pts.length - 1];
    const val = (v) => (casas === 0 ? String(Math.round(v)) : fmt(v)) + (unidade ? " " + unidade : "");
    let selo = h(Selo, { txt: "1º registro", bom: null });
    if (pts.length > 1) {
      const dif = at.v - ini.v;
      const pct = ini.v ? Math.round(Math.abs(dif) / ini.v * 100) : 0;
      const bom = dif === 0 ? null : menorMelhor ? dif < 0 : dif > 0;
      selo = h(Selo, { txt: dif === 0 ? "igual" : (menorMelhor ? (dif < 0 ? "−" : "+") + fmt(Math.abs(dif)) + (unidade ? " " + unidade : "") : (dif > 0 ? "+" : "−") + pct + "%" + (detalhe ? " no total" : "")), bom });
    }
    return h("div", { style: card() },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 } },
        h("div", { style: { fontWeight: 800, fontSize: 15, color: ESC } }, titulo), selo),
      pts.length > 1
        ? h("div", { style: { display: "flex", gap: 22, marginTop: 8 } },
          h("div", null, h("div", { style: { fontSize: 11.5, color: CINZA } }, "Início · " + dm(ini.d)), h("div", { style: { fontWeight: 800, fontSize: 15, color: ESC } }, val(ini.v))),
          h("div", null, h("div", { style: { fontSize: 11.5, color: CINZA } }, "Atual · " + dm(at.d)), h("div", { style: { fontWeight: 800, fontSize: 15, color: LAR_TXT } }, val(at.v))))
        : h("div", { style: { fontSize: 12.5, color: CINZA, marginTop: 6 } }, val(at.v) + " em " + dm(at.d) + ". O gráfico aparece a partir do segundo registro."),
      h(Linha, { pts, etiquetas: !!detalhe }),
      detalhe && pts.length > 1 ? h("div", { style: { marginTop: 6 } },
        (todos ? pts.slice() : pts.slice(-4)).map((p, k, arr) => ({ p, ant: pts[pts.indexOf(p) - 1] })).reverse().map(({ p, ant }, k) => {
          let lado = h("span", { style: { fontSize: 12, color: CINZA } }, "início");
          if (ant) {
            const d = p.v - ant.v, pc = pctDe(ant.v, p.v);
            lado = d === 0 ? h("span", { style: { fontSize: 12, color: CINZA } }, "manteve") : h("span", { style: { fontSize: 12, fontWeight: 700, color: d > 0 ? VERDE : VERM } }, (d > 0 ? "+" : "−") + fmt(Math.abs(d)) + " " + unidade + " · " + (pc > 0 ? "+" : "−") + Math.abs(pc) + "%");
          }
          return h("div", { key: p.d + k, style: { display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13, color: ESC, padding: "6px 0", borderTop: "1px solid #F1F5F9" } }, h("span", null, dm(p.d) + " · ", h("b", null, fmt(p.v) + " " + unidade)), lado);
        }),
        pts.length > 4 ? h("button", { type: "button", onClick: () => setTodos(!todos), style: { background: "transparent", border: "none", padding: "6px 0 0", fontSize: 12.5, fontWeight: 800, color: LAR_TXT, cursor: "pointer", fontFamily: "inherit" } }, todos ? "Ver menos" : "Ver todos (" + pts.length + ")") : null) : null);
  };
  const Aviso = ({ txt }) => h("div", { style: card({ background: "#FFF7ED", border: "1.5px solid #FED7AA", fontSize: 12.5, color: "#7C2D12", lineHeight: 1.45 }) }, txt);

  // Exercícios de referência (⭐) do programa atual; se o atual não tiver, de todos os programas
  const carregarBench = async (studentId) => {
    const progs = await buscar("programs?select=data&student_id=eq." + encodeURIComponent(studentId) + "&order=updated_at.desc&limit=20");
    const hoje = hojeISO();
    const lista = progs.map((p) => p && p.data && (window.lvComp ? window.lvComp(p.data) : p.data)).filter((p) => p && p.ocultoAluno !== true).sort((a, b) => String(b.criadoEm || "").localeCompare(String(a.criadoEm || "")));
    const atual = lista.find((p) => !p.dataInicio || p.dataInicio <= hoje) || lista[0];
    const bench = new Set();
    if (atual) coletarBench(atual.prescricao, bench);
    if (!bench.size) lista.forEach((p) => coletarBench(p.prescricao, bench));
    return bench;
  };
  // O que existe para o aluno (regra automática das abas)
  const disponibilidade = async (studentId) => {
    const [bench, avs] = await Promise.all([carregarBench(studentId), buscar("assessments?select=id&student_id=eq." + encodeURIComponent(studentId) + "&limit=1")]);
    return { forca: bench.size > 0, aval: avs.length > 0 };
  };

  // ---------------- FORÇA ----------------
  const Forca = ({ studentId, nomeProf }) => {
    const [itens, setItens] = useState(null);
    useEffect(() => {
      let vivo = true;
      (async () => {
        const [bench, sess] = await Promise.all([
          carregarBench(studentId),
          buscar("sessions?select=data&student_id=eq." + encodeURIComponent(studentId) + "&limit=1000")
        ]);
        const nomes = {}, porEx = {};
        sess.forEach((r) => {
          const s = r && r.data;
          if (!s || !s.date || !s.cargas) return;
          Object.keys(s.cargas).forEach((k) => {
            const c = s.cargas[k];
            const v = c && parseFloat(String(c.carga || "").replace(",", "."));
            if (!c || !c.exId || !bench.has(c.exId) || !v || isNaN(v)) return;
            if (c.nome) nomes[c.exId] = c.nome;
            const m = porEx[c.exId] = porEx[c.exId] || {};
            m[s.date] = Math.max(m[s.date] || 0, v);
          });
        });
        const semNome = [...bench].filter((id) => !nomes[id]);
        if (semNome.length) {
          const ex = await buscar("exercises?select=id,nome&id=in.(" + semNome.map(encodeURIComponent).join(",") + ")");
          ex.forEach((e) => {
            if (e && e.id) nomes[e.id] = e.nome;
          });
        }
        const out = [...bench].map((id) => ({ id, nome: nomes[id] || "Exercício", pts: Object.keys(porEx[id] || {}).sort().map((d) => ({ d, v: porEx[id][d] })) }));
        out.sort((a, b) => b.pts.length - a.pts.length || a.nome.localeCompare(b.nome));
        if (vivo) setItens(out);
      })();
      return () => {
        vivo = false;
      };
    }, [studentId]);
    if (itens === null) return h("div", { style: { fontSize: 13, color: "#94a3b8", padding: "8px 2px" } }, "Carregando...");
    if (!itens.length) return h(Aviso, { txt: "Seu professor ainda vai escolher os exercícios de referência da sua força. Quando escolher, a evolução da carga aparece aqui." });
    const com = itens.filter((i) => i.pts.length), sem = itens.filter((i) => !i.pts.length);
    return h("div", null,
      h(Aviso, { txt: "Exercícios que " + (nomeProf || "seu professor") + " escolheu como referência da sua força. Vale a maior carga de cada dia." }),
      com.map((i) => h(CartaoEvol, { key: i.id, titulo: i.nome, unidade: "kg", pts: i.pts, detalhe: true })),
      sem.length ? h("div", { style: card({ padding: "10px 14px" }) },
        h("div", { style: { fontSize: 12.5, fontWeight: 800, color: ESC, marginBottom: 4 } }, "Ainda sem carga registrada"),
        sem.map((i) => h("div", { key: i.id, style: { fontSize: 13, color: CINZA, padding: "3px 0" } }, i.nome)),
        h("div", { style: { fontSize: 11.5, color: "#94a3b8", marginTop: 4 } }, "Registre a carga no treino para começar a acompanhar.")) : null);
  };

  // ---------------- TESTES DA AVALIAÇÃO FUNCIONAL ----------------
  const num = (v) => {
    const n = parseFloat(String(v == null ? "" : v).replace(",", "."));
    return isNaN(n) ? void 0 : n;
  };
  const TESTES = [
    { id: "sppbChair", t: "Sentar e levantar", u: "s", menor: true, get: (a) => num(a.physical && a.physical.sppbChair) },
    { id: "tug", t: "Timed Up and Go", u: "s", menor: true, get: (a) => num(a.physical && a.physical.tug) },
    { id: "grip", t: "Força de preensão", u: "kg", get: (a) => num(a.physical && a.physical.grip) },
    { id: "sitreach", t: "Flexibilidade", u: "cm", get: (a) => num(a.physical && a.physical.sitreach) },
    { id: "sppbBalance", t: "Equilíbrio (SPPB)", u: "pts", casas: 0, get: (a) => num(a.physical && a.physical.sppbBalanceScore) },
    { id: "global", t: "Índice global", u: "", casas: 0, get: (a) => num(a.globalScore) }
  ];
  const Testes = ({ studentId }) => {
    const [avs, setAvs] = useState(null);
    useEffect(() => {
      let vivo = true;
      buscar("assessments?select=data&student_id=eq." + encodeURIComponent(studentId) + "&limit=100").then((l) => {
        if (vivo) setAvs(l.map((r) => r && r.data).filter((a) => a && a.date).sort((a, b) => String(a.date).localeCompare(String(b.date))));
      });
      return () => {
        vivo = false;
      };
    }, [studentId]);
    if (!avs || !avs.length) return null;
    const series = TESTES.map((t) => ({ ...t, pts: avs.map((a) => ({ d: String(a.date).slice(0, 10), v: t.get(a) })).filter((p) => p.v !== void 0) })).filter((t) => t.pts.length);
    if (!series.length) return null;
    return h("div", { style: { marginBottom: 8 } },
      h("div", { style: { fontWeight: 800, fontSize: 18, color: ESC, margin: "2px 2px 4px" } }, "Meus testes"),
      h("div", { style: { fontSize: 12.5, color: CINZA, margin: "0 2px 10px" } }, avs.length > 1 ? "Da primeira avaliação para a mais recente." : "Os resultados da sua avaliação. Na próxima, você vê a evolução."),
      series.map((t) => h(CartaoEvol, { key: t.id, titulo: t.t, unidade: t.u, pts: t.pts, menorMelhor: t.menor, casas: t.casas })));
  };

  // ---------------- PAINEL: o que o aluno vê na Evolução ----------------
  const ABAS = [["corpo", "Corpo", "sempre"], ["forca", "Força", "se houver exercício com ⭐"], ["aval", "Avaliações", "se houver avaliação funcional"], ["exames", "Exames", "sempre"], ["passos", "Passos", "sempre"]];
  const REGRA = { corpo: () => true, exames: () => true, passos: () => true, forca: (d) => !!(d && d.forca), aval: (d) => !!(d && d.aval) };
  const visiveis = (cfg, disp) => ABAS.map((a) => a[0]).filter((k) => {
    const m = cfg && cfg[k] || "auto";
    return m === "mostrar" ? true : m === "ocultar" ? false : REGRA[k](disp);
  });
  const ConfigPainel = ({ st, setStudents }) => {
    const [disp, setDisp] = useState(null);
    useEffect(() => {
      let vivo = true;
      disponibilidade(st.id).then((d) => {
        if (vivo) setDisp(d);
      });
      return () => {
        vivo = false;
      };
    }, [st.id]);
    const cfg = st.evolucaoAbas || {};
    const mudar = (k, v) => setStudents && setStudents((p) => p.map((s) => s.id === st.id ? { ...s, evolucaoAbas: { ...s.evolucaoAbas || {}, [k]: v } } : s));
    const vis = visiveis(cfg, disp);
    const op = (k, v, rot) => {
      const at = (cfg[k] || "auto") === v;
      return h("button", { key: v, type: "button", onClick: () => mudar(k, v), style: { height: 32, padding: "0 10px", borderRadius: 8, border: at ? "none" : "1.5px solid " + BORDA, background: at ? LAR : "#fff", color: at ? "#fff" : ESC, fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" } }, rot);
    };
    return h("div", { style: { marginBottom: 18 } },
      h("div", { style: { fontWeight: 800, fontSize: 17, color: ESC, marginBottom: 4 } }, "O que o aluno vê na Evolução"),
      h("div", { style: { fontSize: 12.5, color: CINZA, marginBottom: 10 } }, "No automático, cada aba segue a regra ao lado. Use Mostrar ou Ocultar só para as exceções."),
      h("div", { style: card({ padding: "4px 14px" }) }, ABAS.map((a, i) => h("div", { key: a[0], style: { padding: "10px 0", borderTop: i ? "1px solid #F1F5F9" : "none" } },
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } },
          h("div", null, h("div", { style: { fontSize: 14, fontWeight: 800, color: ESC } }, a[1]), h("div", { style: { fontSize: 11.5, color: CINZA } }, "Automático: " + a[2])),
          h("span", { style: { fontSize: 11.5, fontWeight: 800, color: vis.indexOf(a[0]) >= 0 ? VERDE : "#94a3b8", flexShrink: 0 } }, disp === null && (a[0] === "forca" || a[0] === "aval") && (cfg[a[0]] || "auto") === "auto" ? "..." : vis.indexOf(a[0]) >= 0 ? "Visível" : "Oculta")),
        h("div", { style: { display: "flex", gap: 6, marginTop: 8 } }, op(a[0], "auto", "Automático"), op(a[0], "mostrar", "Mostrar"), op(a[0], "ocultar", "Ocultar"))))));
  };

  window.LongevusEvolucaoAluno = { Forca, Testes, ConfigPainel, disponibilidade, visiveis };
})();
