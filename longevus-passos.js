// Longevus · Registro de passos (app do aluno e painel do professor). Sem Babel.
// Tabela: registros_passos (id, owner_id, student_id, data jsonb, updated_at).
// data = { semana (segunda-feira, AAAA-MM-DD), media (passos por dia), percepcao: "parada" | "normal" | "ativa" | "", enviadoEm, vistoEm, origem: "aluno" | "professor" }
// Configuração por aluno (no cadastro do aluno): passos = { ativo, usarMeta, meta, metaAvisoEm }
(function() {
  const { useState, useEffect } = React;
  const h = React.createElement;
  const SUPA_URL = "https://jpduxfbigcdxmtcozqpp.supabase.co";
  const SUPA_KEY = "sb_publishable_VZSgcxu5ps3eR9UAjuRr4Q_B65WTx_h";
  const supa = () => window.__LV_SUPA;
  const LAR = "#FF5603", LAR_TXT = "#C2410C", ESC = "#0f172a", CINZA = "#64748b", CINZA2 = "#94a3b8", BORDA = "#e2e8f0";
  const VERDE = "#15803d", VERM = "#B91C1C";

  const META_PADRAO = 7000;
  const ATALHOS = [5000, 7000, 8000, 10000];
  const PERCEPCOES = [["parada", "Mais parada"], ["normal", "Normal"], ["ativa", "Mais ativa"]];

  const pad = (n) => String(n).padStart(2, "0");
  const isoDe = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const hojeISO = () => isoDe(new Date());
  const maisDias = (s, n) => {
    const d = new Date(String(s).slice(0, 10) + "T12:00:00");
    d.setDate(d.getDate() + n);
    return isoDe(d);
  };
  const segundaDe = (s) => {
    const d = new Date(String(s).slice(0, 10) + "T12:00:00");
    const dia = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - dia);
    return isoDe(d);
  };
  const dm = (s) => s ? String(s).slice(8, 10) + "/" + String(s).slice(5, 7) : "";
  const faixa = (seg) => dm(seg) + " a " + dm(maisDias(seg, 6));
  const inteiro = (v) => {
    const n = parseInt(String(v == null ? "" : v).replace(/\D/g, ""), 10);
    return isNaN(n) ? 0 : n;
  };
  const mil = (n) => Math.round(n || 0).toLocaleString("pt-BR");
  const pct = (a, b) => b ? Math.round((a / b - 1) * 100) : 0;

  // Tamanho do passo pela altura (cerca de 41,4% da altura); sem altura, 70 cm
  const passadaM = (alturaCm) => {
    const a = parseFloat(String(alturaCm || "").replace(",", "."));
    return a > 100 && a < 230 ? a * 0.414 / 100 : 0.7;
  };
  const km = (passos, alturaCm) => {
    const v = passos * passadaM(alturaCm) / 1000;
    return (Math.round(v * 10) / 10).toFixed(1).replace(".", ",");
  };

  const cfgDe = (sd) => {
    const p = sd && sd.passos || {};
    return { ativo: p.ativo !== false, usarMeta: p.usarMeta !== false, meta: inteiro(p.meta) || META_PADRAO, metaAvisoEm: p.metaAvisoEm || "" };
  };

  const ordenar = (l) => l.sort((a, b) => String(a.semana || "").localeCompare(String(b.semana || "")));
  const idDe = (studentId, semana) => "passos_" + String(studentId).replace(/[^A-Za-z0-9_-]/g, "") + "_" + semana;

  const api = {
    async headers() {
      const r = await supa().auth.getSession();
      const token = r && r.data && r.data.session && r.data.session.access_token || SUPA_KEY;
      return { "apikey": SUPA_KEY, "Authorization": "Bearer " + token, "Content-Type": "application/json" };
    },
    async listar(studentId) {
      try {
        const hd = await this.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/registros_passos?select=id,student_id,owner_id,data&student_id=eq." + encodeURIComponent(studentId) + "&limit=500", { headers: hd });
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
        const r = await fetch(SUPA_URL + "/rest/v1/registros_passos", { method: "POST", headers: hd, body: JSON.stringify(body) });
        return r.ok;
      } catch (e) {
        return false;
      }
    },
    async remover(id) {
      try {
        const hd = await this.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/registros_passos?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: hd });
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

  const alturaDe = async (studentId) => {
    try {
      const LA = window.LongevusAntropometria;
      if (!LA || !LA.medidas) return 0;
      const m = await LA.medidas(studentId);
      return m && m.altura && m.altura.v || 0;
    } catch (e) {
      return 0;
    }
  };

  // Resumo das semanas registradas
  const resumoDe = (regs) => {
    const l = (regs || []).filter((r) => inteiro(r.media) > 0);
    const ult = l[l.length - 1] || null, ant = l[l.length - 2] || null;
    const melhor = l.reduce((m, r) => !m || inteiro(r.media) > inteiro(m.media) ? r : m, null);
    return { lista: l, ult, ant, melhor, varPct: ult && ant ? pct(inteiro(ult.media), inteiro(ant.media)) : null };
  };

  const card = (extra) => ({ background: "#fff", border: "1.5px solid " + BORDA, borderRadius: 16, padding: "14px", ...extra || {} });
  const btnPri = (extra) => ({ height: 48, borderRadius: 14, border: "none", background: LAR, color: "#fff", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit", width: "100%", ...extra || {} });
  const btnSec = (extra) => ({ height: 44, borderRadius: 12, border: "1.5px solid " + BORDA, background: "#fff", color: ESC, fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit", ...extra || {} });
  const icone = (d, cor, tam) => h("svg", { width: tam || 18, height: tam || 18, viewBox: "0 0 24 24", fill: "none", stroke: cor, strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", style: { flexShrink: 0 } }, h("path", { d }));

  // Barras das últimas 8 semanas, com a linha da meta
  const Barras = ({ regs, meta }) => {
    const l = regs.slice(-8);
    if (!l.length) return h("div", { style: { fontSize: 12.5, color: CINZA, padding: "4px 0" } }, "O gráfico aparece a partir do primeiro registro.");
    const W = 320, H = 118, base = 96, top = 8, gap = 8;
    const mx = Math.max.apply(null, l.map((r) => inteiro(r.media)).concat([meta || 0])) * 1.08 || 1;
    const bw = (W - gap * (l.length - 1)) / Math.max(l.length, 4);
    const y = (v) => base - v / mx * (base - top);
    return h("svg", { width: "100%", height: H, viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "Média de passos por dia nas últimas " + l.length + " semanas" },
      l.map((r, i) => {
        const v = inteiro(r.media), ult = i === l.length - 1;
        return h("g", { key: r.id || i },
          h("rect", { x: i * (bw + gap), y: y(v), width: bw, height: Math.max(2, base - y(v)), rx: 5, fill: ult ? LAR : "#CBD5E1" }),
          h("text", { x: i * (bw + gap) + bw / 2, y: H - 6, fill: ult ? LAR_TXT : CINZA2, fontSize: 10.5, fontWeight: ult ? 700 : 400, textAnchor: "middle" }, dm(r.semana)));
      }),
      meta ? h("line", { x1: 0, x2: W, y1: y(meta), y2: y(meta), stroke: "#64748B", strokeWidth: 1.5, strokeDasharray: "5 4" }) : null,
      meta ? h("text", { x: W - 2, y: y(meta) - 4, fill: CINZA, fontSize: 10.5, textAnchor: "end" }, "meta") : null);
  };

  const Linha = ({ rot, val, cor, borda }) => h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderTop: borda ? "1px solid #F1F5F9" : "none", fontSize: 14 } },
    h("span", { style: { color: CINZA } }, rot), h("b", { style: { color: cor || ESC } }, val));

  // ---------------- APP DO ALUNO ----------------
  const Aluno = ({ studentId, ownerId, studentData }) => {
    const cfg = cfgDe(studentData);
    const [regs, setRegs] = useState([]);
    const [altura, setAltura] = useState(0);
    const [carregando, setCarregando] = useState(true);
    const [registrando, setRegistrando] = useState(false);
    const chaveAviso = "lv_passos_aviso_" + studentId;
    const [avisoVisto, setAvisoVisto] = useState(() => {
      try {
        return localStorage.getItem(chaveAviso) || "";
      } catch (e) {
        return "";
      }
    });
    useEffect(() => {
      let vivo = true;
      (async () => {
        const [l, a] = await Promise.all([api.listar(studentId), alturaDe(studentId)]);
        if (!vivo) return;
        setRegs(l);
        setAltura(a);
        setCarregando(false);
      })();
      return () => {
        vivo = false;
      };
    }, [studentId]);
    if (!cfg.ativo) return null;
    if (registrando) return h(Registrar, { studentId, ownerId, regs, cfg, altura, onFechar: (l) => {
      if (l) setRegs(l);
      setRegistrando(false);
      window.scrollTo(0, 0);
    } });
    const rs = resumoDe(regs);
    const v = rs.ult ? inteiro(rs.ult.media) : 0;
    const bateu = cfg.usarMeta && v >= cfg.meta;
    const mostraAviso = cfg.usarMeta && cfg.metaAvisoEm && avisoVisto !== cfg.metaAvisoEm;
    const fecharAviso = () => {
      try {
        localStorage.setItem(chaveAviso, cfg.metaAvisoEm);
      } catch (e) {
      }
      setAvisoVisto(cfg.metaAvisoEm);
    };
    return h("div", { style: { marginBottom: 18 } },
      h("div", { style: { fontWeight: 800, fontSize: 20, color: ESC, marginBottom: 10 } }, "Meus passos"),
      mostraAviso ? h("div", { style: { display: "flex", gap: 10, alignItems: "center", background: "#FFF7ED", border: "1.5px solid #FDBA74", borderRadius: 14, padding: "10px 12px", marginBottom: 10 } },
        h("div", { style: { flex: 1, fontSize: 13, color: "#7C2D12", lineHeight: 1.4 } }, h("b", null, "Nova meta: " + mil(cfg.meta) + " passos por dia"), h("br", null), "Cerca de " + km(cfg.meta, altura) + " km. Definida pelo seu professor."),
        h("button", { type: "button", onClick: fecharAviso, style: { height: 36, padding: "0 12px", borderRadius: 10, border: "none", background: LAR, color: "#fff", fontWeight: 800, fontSize: 13, cursor: "pointer", fontFamily: "inherit" } }, "Entendi")) : null,
      h("div", { style: card({ display: "flex", flexDirection: "column", gap: 10 }) },
        carregando ? h("div", { style: { fontSize: 13, color: CINZA2 } }, "Carregando...") : h(React.Fragment, null,
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 } },
            h("span", { style: { fontSize: 13, color: CINZA } }, rs.ult ? "Média da semana" : "Ainda sem registro"),
            rs.ult ? h("span", { style: { fontSize: 12.5, color: CINZA } }, faixa(rs.ult.semana)) : null),
          h("div", null,
            h("div", { style: { fontSize: 34, fontWeight: 800, color: ESC, lineHeight: 1.1 } }, rs.ult ? mil(v) : "--", h("span", { style: { fontSize: 15, color: CINZA, fontWeight: 600 } }, " passos por dia")),
            rs.ult ? h("div", { style: { fontSize: 14, color: ESC, marginTop: 4 } }, "Cerca de ", h("b", null, km(v, altura) + " km"), " por dia") : null),
          cfg.usarMeta && rs.ult ? h("div", { style: { display: "flex", flexDirection: "column", gap: 7 } },
            h("div", { style: { height: 10, borderRadius: 5, background: "#F1F5F9", overflow: "hidden" } }, h("div", { style: { width: Math.min(100, Math.round(v / cfg.meta * 100)) + "%", height: "100%", background: LAR } })),
            h("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 13 } },
              bateu ? h("span", { style: { display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 9px", borderRadius: 12, background: "#DCFCE7", color: VERDE, fontWeight: 800 } }, icone("M5 12l5 5L20 7", VERDE, 14), "Meta batida")
                : h("span", { style: { fontWeight: 800, color: LAR_TXT } }, "Faltam " + mil(cfg.meta - v) + " por dia"),
              h("span", { style: { color: CINZA } }, "Sua meta: " + mil(cfg.meta) + " por dia"))) : null,
          h("div", { style: { fontSize: 13, fontWeight: 800, color: ESC, marginTop: 4 } }, "Últimas semanas"),
          h(Barras, { regs: rs.lista, meta: cfg.usarMeta ? cfg.meta : 0 }),
          rs.ult ? h("div", { style: { padding: "0 2px" } },
            rs.ant ? h(Linha, { rot: "Semana anterior", val: mil(inteiro(rs.ant.media)) + " / dia" }) : null,
            rs.melhor && rs.lista.length > 1 ? h(Linha, { rot: "Melhor semana", val: mil(inteiro(rs.melhor.media)) + " / dia", borda: !!rs.ant }) : null,
            h(Linha, { rot: "Professor", val: rs.ult.vistoEm ? "Já viu" : "Ainda não viu", cor: rs.ult.vistoEm ? VERDE : CINZA, borda: true })) : null)),
      h("div", { style: { fontSize: 12.5, color: CINZA, margin: "10px 2px 0", lineHeight: 1.4 } }, "Conta os passos do dia todo. A caminhada do cardio continua registrada no seu treino."),
      h("button", { type: "button", onClick: () => {
        setRegistrando(true);
        window.scrollTo(0, 0);
      }, style: btnPri({ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }) },
        icone("M12 5v14M5 12h14", "#fff"), "Registrar passos da semana"),
      h("div", { style: { height: 1, background: BORDA, margin: "18px 0 0" } }));
  };

  const Registrar = ({ studentId, ownerId, regs, cfg, altura, onFechar }) => {
    const atual = segundaDe(hojeISO()), passada = maisDias(atual, -7);
    const semanas = [atual, passada, maisDias(atual, -14), maisDias(atual, -21)];
    const jaTem = (s) => regs.find((r) => r.semana === s);
    const [semana, setSemana] = useState(jaTem(passada) ? atual : passada);
    const existente = jaTem(semana);
    const [valor, setValor] = useState(existente ? mil(inteiro(existente.media)) : "");
    const [percepcao, setPercepcao] = useState(existente && existente.percepcao || "");
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const trocarSemana = (s) => {
      setSemana(s);
      const e = jaTem(s);
      setValor(e ? mil(inteiro(e.media)) : "");
      setPercepcao(e && e.percepcao || "");
      setErro("");
    };
    const v = inteiro(valor);
    const enviar = async () => {
      if (!v || v < 100 || v > 60000) {
        setErro("Digite a média de passos por dia, por exemplo 6.500.");
        return;
      }
      setSalvando(true);
      const rec = { id: idDe(studentId, semana), semana, media: v, percepcao, enviadoEm: new Date().toISOString(), vistoEm: "", origem: "aluno" };
      const ok = await api.salvar(studentId, ownerId, rec);
      setSalvando(false);
      if (!ok) {
        setErro("Não consegui enviar agora. Confira a internet e tente de novo.");
        return;
      }
      onFechar(ordenar(regs.filter((r) => r.id !== rec.id && r.semana !== semana).concat([rec])));
    };
    const chip = (ativo) => ({ height: 46, borderRadius: 12, border: ativo ? "2px solid " + LAR : "1.5px solid " + BORDA, background: ativo ? "#FFF7ED" : "#fff", color: ESC, fontWeight: ativo ? 800 : 600, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" });
    return h("div", { style: { marginBottom: 18 } },
      h("div", { style: { display: "flex", alignItems: "center", gap: 10, marginBottom: 12 } },
        h("button", { type: "button", onClick: () => onFechar(null), style: { height: 38, padding: "0 14px", borderRadius: 10, border: "none", background: "#f1f5f9", color: ESC, fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" } }, "← Voltar"),
        h("div", { style: { fontWeight: 800, fontSize: 20, color: ESC } }, "Registrar passos")),
      h("div", { style: { display: "flex", gap: 10, alignItems: "flex-start", background: "#ECFEFF", border: "1.5px solid #A5F3FC", borderRadius: 14, padding: "10px 12px", marginBottom: 10 } },
        h("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "#0E7490", strokeWidth: 2.2, strokeLinecap: "round", "aria-hidden": "true", style: { flexShrink: 0 } }, h("rect", { x: 6, y: 2, width: 12, height: 20, rx: 3 }), h("path", { d: "M11 18h2" })),
        h("div", { style: { fontSize: 13, color: "#164E63", lineHeight: 1.4 } }, "Abra o app de passos do seu celular ou relógio e veja a ", h("b", null, "média por dia dos últimos 7 dias"), ".")),
      h("div", { style: card({ display: "flex", flexDirection: "column", gap: 12 }) },
        h("label", { style: { display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: CINZA, fontWeight: 600 } }, "Semana",
          h("select", { value: semana, onChange: (e) => trocarSemana(e.target.value), style: { height: 46, borderRadius: 12, border: "1.5px solid " + BORDA, padding: "0 10px", fontSize: 15, fontWeight: 700, fontFamily: "inherit", color: ESC, background: "#fff" } },
            semanas.map((s) => h("option", { key: s, value: s }, faixa(s) + (s === atual ? " (esta semana)" : s === passada ? " (semana passada)" : "") + (jaTem(s) ? " · já enviada" : ""))))),
        h("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 6 } },
          h("label", { htmlFor: "lv-passos-valor", style: { fontSize: 14, color: CINZA, fontWeight: 600 } }, "Média de passos por dia"),
          h("input", { id: "lv-passos-valor", value: valor, inputMode: "numeric", placeholder: "0", onChange: (e) => {
            const n = inteiro(e.target.value);
            setValor(n ? mil(Math.min(n, 99999)) : "");
            setErro("");
          }, style: { width: 200, border: "none", borderBottom: "2.5px solid " + LAR, fontSize: 40, fontWeight: 800, textAlign: "center", color: ESC, outline: "none", padding: "0 0 2px", fontFamily: "inherit", background: "transparent" } }),
          v ? h("div", { style: { fontSize: 14, color: ESC } }, "Cerca de ", h("b", null, km(v, altura) + " km"), " por dia") : null,
          v && cfg.usarMeta ? h("div", { style: { fontSize: 12.5, fontWeight: 800, color: v >= cfg.meta ? VERDE : LAR_TXT } }, v >= cfg.meta ? "Acima da sua meta de " + mil(cfg.meta) : "Sua meta é " + mil(cfg.meta) + " por dia") : null),
        h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
          h("div", { style: { fontSize: 13, color: CINZA, fontWeight: 600 } }, "Como foi sua semana? (opcional)"),
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 } },
            PERCEPCOES.map((p) => h("button", { key: p[0], type: "button", "aria-pressed": percepcao === p[0], onClick: () => setPercepcao(percepcao === p[0] ? "" : p[0]), style: chip(percepcao === p[0]) }, p[1]))))),
      erro ? h("div", { style: { fontSize: 13, color: VERM, textAlign: "center", marginTop: 10 } }, erro) : null,
      h("button", { type: "button", onClick: enviar, disabled: salvando, style: btnPri({ marginTop: 12, opacity: salvando ? 0.6 : 1 }) }, salvando ? "Enviando..." : existente ? "Atualizar envio" : "Enviar ao professor"),
      h("div", { style: { fontSize: 12, color: CINZA, textAlign: "center", marginTop: 6 } }, "Seu professor recebe e acompanha a sua evolução."));
  };

  // ---------------- PAINEL DO PROFESSOR ----------------
  const Chave = ({ ligado, onTroca, rotulo }) => h("button", { type: "button", role: "switch", "aria-checked": ligado, "aria-label": rotulo, onClick: () => onTroca(!ligado), style: { flexShrink: 0, width: 52, height: 32, borderRadius: 16, border: "none", background: ligado ? VERDE : "#CBD5E1", padding: 3, display: "flex", justifyContent: ligado ? "flex-end" : "flex-start", cursor: "pointer" } },
    h("span", { style: { width: 26, height: 26, borderRadius: 13, background: "#fff", boxShadow: "0 1px 2px rgba(0,0,0,0.2)" } }));

  const LinhaChave = ({ tit, sub, ligado, onTroca, fundo }) => h("div", { style: { display: "flex", alignItems: "center", gap: 12, ...fundo ? { background: "#F8FAFC", borderRadius: 14, padding: "10px 12px" } : card({ padding: "10px 14px" }) } },
    h("div", { style: { flex: 1 } }, h("div", { style: { fontSize: 14.5, fontWeight: 800, color: ESC } }, tit), h("div", { style: { fontSize: 12, color: CINZA, marginTop: 1 } }, sub)),
    h(Chave, { ligado, onTroca, rotulo: tit }));

  const JanelaMeta = ({ st, cfg, altura, media, onSalvar, onFechar }) => {
    const [usar, setUsar] = useState(cfg.usarMeta);
    const [valor, setValor] = useState(mil(cfg.meta));
    const [avisar, setAvisar] = useState(true);
    const v = inteiro(valor);
    const passo = (d) => setValor(mil(Math.max(1000, Math.min(30000, (v || cfg.meta) + d))));
    const salvar = () => {
      const meta = Math.max(1000, Math.min(30000, v || cfg.meta));
      const mudou = usar && (meta !== cfg.meta || !cfg.usarMeta);
      onSalvar({ usarMeta: usar, meta, ...mudou && avisar ? { metaAvisoEm: new Date().toISOString() } : {} });
    };
    const redondo = { flexShrink: 0, width: 52, height: 52, borderRadius: 14, border: "1.5px solid " + BORDA, background: "#F8FAFC", fontSize: 24, fontWeight: 700, color: ESC, cursor: "pointer", fontFamily: "inherit" };
    return h("div", { style: { position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15,23,42,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center" }, onClick: onFechar },
      h("div", { role: "dialog", "aria-label": "Meta de passos", onClick: (e) => e.stopPropagation(), style: { width: "100%", maxWidth: 520, background: "#fff", borderRadius: "22px 22px 0 0", padding: "10px 18px 22px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 14, maxHeight: "92vh", overflowY: "auto" } },
        h("div", { style: { alignSelf: "center", width: 44, height: 5, borderRadius: 3, background: "#CBD5E1" } }),
        h("div", null,
          h("div", { style: { fontWeight: 800, fontSize: 20, color: ESC } }, "Meta de passos"),
          h("div", { style: { fontSize: 13, color: CINZA, marginTop: 2 } }, (st.name || st.nome || "Aluno") + (media ? " · média atual " + mil(media) + " por dia" : ""))),
        h(LinhaChave, { tit: "Usar meta para este aluno", sub: "Desligada, ele registra e vê a evolução sem número a bater", ligado: usar, onTroca: setUsar, fundo: true }),
        usar ? h(React.Fragment, null,
          h("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
            h("label", { htmlFor: "lv-passos-meta", style: { fontSize: 13, color: CINZA, fontWeight: 600 } }, "Passos por dia"),
            h("div", { style: { display: "flex", alignItems: "center", gap: 10 } },
              h("button", { type: "button", onClick: () => passo(-500), "aria-label": "Diminuir 500", style: redondo }, "−"),
              h("input", { id: "lv-passos-meta", value: valor, inputMode: "numeric", onChange: (e) => {
                const n = inteiro(e.target.value);
                setValor(n ? mil(Math.min(n, 30000)) : "");
              }, style: { flex: 1, minWidth: 0, height: 58, boxSizing: "border-box", borderRadius: 14, border: "2px solid " + LAR, textAlign: "center", fontSize: 30, fontWeight: 800, color: ESC, outline: "none", fontFamily: "inherit" } }),
              h("button", { type: "button", onClick: () => passo(500), "aria-label": "Aumentar 500", style: redondo }, "+")),
            v ? h("div", { style: { fontSize: 14, color: ESC, textAlign: "center" } }, "Cerca de ", h("b", null, km(v, altura) + " km"), " por dia") : null,
            h("div", { style: { fontSize: 11.5, color: CINZA, textAlign: "center" } }, (altura ? "Distância aproximada pela altura do aluno (" + String(altura).replace(".", ",") + " cm)" : "Distância aproximada (sem altura cadastrada, passo de 70 cm)") + " · botões de 500 em 500")),
          h("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
            h("div", { style: { fontSize: 13, color: CINZA, fontWeight: 600 } }, "Atalhos"),
            h("div", { style: { display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8 } }, ATALHOS.map((a) => h("button", { key: a, type: "button", onClick: () => setValor(mil(a)), style: { height: 54, borderRadius: 12, border: v === a ? "2px solid " + LAR : "1.5px solid " + BORDA, background: v === a ? "#FFF7ED" : "#fff", color: ESC, fontWeight: v === a ? 800 : 600, fontSize: 14.5, cursor: "pointer", fontFamily: "inherit", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 1 } }, mil(a), h("span", { style: { fontSize: 11.5, fontWeight: 500, color: CINZA } }, km(a, altura) + " km"))))),
          h("label", { style: { display: "flex", alignItems: "center", gap: 10, minHeight: 44, fontSize: 14, color: ESC } },
            h("input", { type: "checkbox", checked: avisar, onChange: (e) => setAvisar(e.target.checked), style: { width: 22, height: 22, accentColor: LAR, margin: 0 } }), "Avisar o aluno da nova meta no app")) : null,
        h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 } },
          h("button", { type: "button", onClick: onFechar, style: btnSec({ height: 50 }) }, "Cancelar"),
          h("button", { type: "button", onClick: salvar, style: btnPri({ height: 50 }) }, "Salvar"))));
  };

  // Sub-aba Passos na ficha do aluno (Evolução › Passos)
  const Painel = ({ st, setStudents }) => {
    const cfg = cfgDe(st);
    const [regs, setRegs] = useState(null);
    const [altura, setAltura] = useState(0);
    const [meta, setMeta] = useState(false);
    const [copiado, setCopiado] = useState(false);
    useEffect(() => {
      let vivo = true;
      (async () => {
        const [l, a] = await Promise.all([api.listar(st.id), alturaDe(st.id)]);
        if (!vivo) return;
        setRegs(l);
        setAltura(a);
        // Marca como visto o que o aluno enviou
        const agora = new Date().toISOString();
        l.filter((r) => !r.vistoEm && r.origem !== "professor").forEach((r) => api.salvar(st.id, r.ownerId, { ...r, vistoEm: agora }));
      })();
      return () => {
        vivo = false;
      };
    }, [st.id]);
    const mudarCfg = (patch) => {
      if (!setStudents) return;
      setStudents((p) => p.map((s) => s.id === st.id ? { ...s, passos: { ...cfgDe(s), ...patch } } : s));
    };
    const rs = resumoDe(regs || []);
    const v = rs.ult ? inteiro(rs.ult.media) : 0;
    const ultimas = rs.lista.slice(-8);
    const acima = cfg.usarMeta ? ultimas.filter((r) => inteiro(r.media) >= cfg.meta).length : 0;
    const frase = rs.ult ? "Sua média foi de " + mil(v) + " passos por dia, cerca de " + km(v, altura) + " km" +
      (cfg.usarMeta ? v >= cfg.meta ? ", " + pct(v, cfg.meta) + "% acima da meta" : ", " + mil(cfg.meta - v) + " abaixo da meta" : "") +
      (rs.varPct !== null ? rs.varPct >= 0 ? " e " + rs.varPct + "% a mais que na semana passada." : " e " + Math.abs(rs.varPct) + "% a menos que na semana passada." : ".") : "";
    const copiar = () => {
      try {
        navigator.clipboard.writeText(frase).then(() => {
          setCopiado(true);
          setTimeout(() => setCopiado(false), 2000);
        });
      } catch (e) {
      }
    };
    const kpi = (rot, val, sub, cor, acao) => h("div", { style: card({ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 3, minWidth: 0 }) },
      h("span", { style: { fontSize: 11.5, color: CINZA } }, rot),
      h("span", { style: { fontSize: 20, fontWeight: 800, color: ESC } }, val),
      acao ? h("button", { type: "button", onClick: acao, style: { alignSelf: "flex-start", background: "transparent", border: "none", padding: 0, fontSize: 12, fontWeight: 800, color: LAR_TXT, cursor: "pointer", fontFamily: "inherit" } }, sub)
        : h("span", { style: { fontSize: 11.5, fontWeight: cor ? 800 : 500, color: cor || CINZA } }, sub));
    const percTxt = (p) => (PERCEPCOES.find((x) => x[0] === p) || [0, ""])[1];
    return h("div", { style: { marginBottom: 18, display: "flex", flexDirection: "column", gap: 10 } },
      h(LinhaChave, { tit: "Passos no app do aluno", sub: cfg.ativo ? "O aluno vê Meus passos na aba Avaliação" : "Desligado, a tela Meus passos some do app", ligado: cfg.ativo, onTroca: (x) => mudarCfg({ ativo: x }) }),
      regs === null ? h("div", { style: { fontSize: 13, color: CINZA2, padding: "6px 2px" } }, "Carregando...") : h(React.Fragment, null,
        h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 } },
          kpi("Média da semana", rs.ult ? mil(v) : "--", rs.varPct !== null ? (rs.varPct >= 0 ? "+" : "−") + Math.abs(rs.varPct) + "% na semana" : rs.ult ? "cerca de " + km(v, altura) + " km" : "sem registro", rs.varPct !== null ? rs.varPct >= 0 ? VERDE : LAR_TXT : null),
          kpi("Meta diária", cfg.usarMeta ? mil(cfg.meta) : "Sem meta", cfg.usarMeta ? "Alterar meta" : "Definir meta", null, () => setMeta(true)),
          kpi("Registros", rs.lista.length ? String(rs.lista.length) : "0", rs.ult ? "último " + dm(String(rs.ult.enviadoEm || rs.ult.semana).slice(0, 10)) : "nenhum ainda")),
        cfg.usarMeta && ultimas.length ? h("div", { style: { fontSize: 12.5, color: CINZA, padding: "0 2px" } }, "Acima da meta em " + acima + " de " + ultimas.length + " semanas.") : null,
        h("div", { style: card({ padding: "12px 14px" }) },
          h("div", { style: { fontSize: 13.5, fontWeight: 800, color: ESC, marginBottom: 6 } }, "Últimas 8 semanas"),
          h(Barras, { regs: rs.lista, meta: cfg.usarMeta ? cfg.meta : 0 })),
        rs.lista.length ? h("div", { style: card({ padding: "2px 14px" }) }, rs.lista.slice().reverse().slice(0, 8).map((r, i) => h("div", { key: r.id, style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "9px 0", borderTop: i ? "1px solid #F1F5F9" : "none", fontSize: 14 } },
          h("span", { style: { color: CINZA, minWidth: 96 } }, faixa(r.semana)),
          h("b", { style: { color: ESC } }, mil(inteiro(r.media))),
          h("span", { style: { fontSize: 12, color: CINZA, minWidth: 54, textAlign: "right" } }, km(inteiro(r.media), altura) + " km"),
          r.percepcao ? h("span", { style: { fontSize: 11.5, padding: "3px 8px", borderRadius: 10, background: r.percepcao === "ativa" ? "#DCFCE7" : r.percepcao === "parada" ? "#FFEDD5" : "#F1F5F9", color: r.percepcao === "ativa" ? VERDE : r.percepcao === "parada" ? LAR_TXT : "#475569", fontWeight: 800, whiteSpace: "nowrap" } }, percTxt(r.percepcao)) : h("span", { style: { minWidth: 20 } })))) : h("div", { style: { fontSize: 13, color: CINZA, padding: "0 2px" } }, cfg.ativo ? "O aluno ainda não registrou os passos." : "Ligue a chave acima para o aluno registrar os passos."),
        frase ? h("div", { style: { background: ESC, color: "#F8FAFC", borderRadius: 16, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8 } },
          h("div", { style: { fontSize: 11.5, fontWeight: 800, color: "#CBD5E1", letterSpacing: 0.4 } }, "PARA A MENSAGEM SEMANAL"),
          h("div", { style: { fontSize: 14, lineHeight: 1.45 } }, frase),
          h("button", { type: "button", onClick: copiar, style: { alignSelf: "flex-start", height: 40, padding: "0 14px", borderRadius: 12, border: "none", background: LAR, color: "#fff", fontWeight: 800, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit" } }, copiado ? "Copiado" : "Copiar frase")) : null),
      meta ? h(JanelaMeta, { st, cfg, altura, media: v, onFechar: () => setMeta(false), onSalvar: (patch) => {
        mudarCfg(patch);
        setMeta(false);
      } }) : null);
  };

  window.LongevusPassos = { Aluno, Painel, api, cfgDe, km };
})();
