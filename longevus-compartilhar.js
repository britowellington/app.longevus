// Longevus · Compartilhar avaliação com parceiro (painel do professor e app do aluno). Sem Babel.
// Tabela: compartilhamentos. O painel grava um retrato (snapshot) só com os itens escolhidos.
// O parceiro abre parceiro.html?t=TOKEN, que só mostra os dados depois que o aluno autoriza.
(function() {
  const { useState, useEffect } = React;
  const h = React.createElement;
  const supa = () => window.__LV_SUPA;
  const BASE = "https://britowellington.github.io/app.longevus/parceiro.html?t=";
  const LAR = "#FF5603", LAR_TXT = "#C2410C", ESC = "#0f172a", CINZA = "#64748b", CINZA2 = "#94a3b8", BORDA = "#e2e8f0";
  const VERDE = "#15803d", VERM = "#B91C1C", AMBAR = "#B45309";

  const ITENS = [
    ["anamnese", "Anamnese e PAR-Q", "Doenças, medicamentos, sono, hábitos e queixas"],
    ["funcional", "Avaliação funcional", "Índices, SPPB, TUG, preensão e outros testes"],
    ["composicao", "Composição corporal", "Peso, IMC, gordura, massa muscular, cintura"],
    ["cognitivo", "Avaliação cognitiva", "MMSE, dupla tarefa, fluência e dígitos"]
  ];
  const VALIDADES = [[15, "15 dias"], [30, "30 dias"], [90, "90 dias"]];
  const MODELOS = [["nutricao", "Nutrição"], ["geriatria", "Geriatria"], ["fisioterapia", "Fisioterapia"], ["geral", "Geral"]];
  const adivinharModelo = (t) => {
    const x = String(t || "").toLowerCase();
    if (/nutri/.test(x)) return "nutricao";
    if (/fisio|palmilh|pilates|ortop|quiropr|osteop/.test(x)) return "fisioterapia";
    if (/geriat|m[eé]dic|cl[ií]nic|cardio|endocrin|neuro/.test(x)) return "geriatria";
    return "geral";
  };

  const fn = (nome) => { try { const f = eval(nome); return typeof f === "function" ? f : null; } catch (e) { return null; } };
  const cls = (nome, ...args) => { const f = fn(nome); if (!f) return null; try { return f(...args); } catch (e) { return null; } };
  const tom = (cl) => cl ? { rotulo: cl.label || "", cor: cl.color || "", desc: cl.desc || "", impacto: cl.impact || "" } : {};
  const dataBR = (s) => { if (!s) return ""; const d = String(s).slice(0, 10).split("-"); return d.length === 3 ? d[2] + "/" + d[1] + "/" + d[0] : String(s); };
  const idade = (dob) => { if (!dob) return null; const n = new Date(String(dob).slice(0, 10) + "T12:00:00"), t = new Date(); let a = t.getFullYear() - n.getFullYear(); if (t.getMonth() < n.getMonth() || (t.getMonth() === n.getMonth() && t.getDate() < n.getDate())) a--; return isNaN(a) ? null : a; };
  const tem = (v) => v !== undefined && v !== null && String(v).trim() !== "";
  const soDig = (s) => String(s || "").replace(/\D/g, "");
  const wa = (num) => { let d = soDig(num); if (!d) return ""; if (d.length <= 11) d = "55" + d; return d; };

  // ---------- Retrato dos dados (montado no painel) ----------
  function montarSnapshot(st, a, antro, itens, recado, modelo) {
    const sex = st.sex || "";
    const s = { versao: 2, modelo: modelo || "geral", geradoEm: new Date().toISOString(), recado: (recado || "").trim(),
      aluno: { nome: st.name || "", idade: idade(st.dob), sexo: sex === "M" ? "Masculino" : sex === "F" ? "Feminino" : "" } };
    if (a) {
      const cv = Math.max(0, Math.round(100 - ((a.aha && a.aha.score) || 0) / 13 * 100));
      const ind = [];
      if (a.aha) ind.push({ k: "cv", nome: "Risco cardiovascular", valor: cv, ...tom(cls("classifyCV", cv)) });
      if (a.functional && a.functional.score) ind.push({ k: "func", nome: "Capacidade funcional", valor: Math.round(a.functional.score), ...tom(cls("classifyFunctional", a.functional.score)) });
      if (a.physical && a.physical.score) ind.push({ k: "fit", nome: "Aptidão física", valor: Math.round(a.physical.score), ...tom(cls("classifyFitness", a.physical.score)) });
      if (a.cognitiveData && a.cognitiveData.score > 0 && itens.includes("cognitivo")) ind.push({ k: "cog", nome: "Capacidade cognitiva", valor: Math.round(a.cognitiveData.score), ...tom(cls("classifyCognitive", a.cognitiveData.score)) });
      s.resumo = { data: a.date || "", indices: ind, parq: a.parqApplied ? (a.parqFailed ? "positivo" : "negativo") : "" };
    }
    if (itens.includes("anamnese") && a) {
      const an = a.anamnese || {}, ah = a.aha || {};
      const fatores = [ah.hypertension && "Hipertensão", ah.diabetes && "Diabetes", ah.hyperlipid && "Colesterol alto", ah.smoker && "Tabagismo", ah.family && "Histórico familiar cardiovascular"].filter(Boolean);
      const L = [
        ["Doenças e condições", an.pathologies], ["Medicamentos", an.medications], ["Alergias", an.allergies], ["Cirurgias", an.surgeries],
        ["Queixas principais", an.mainComplaints], ["Dores", an.painLocation], ["Pressão arterial", tem(ah.sbp) && tem(ah.dbp) ? ah.sbp + "/" + ah.dbp + " mmHg" : ""],
        ["FC de repouso", tem(ah.hr) ? ah.hr + " bpm" : ""], ["Sono", [tem(an.sleepHours) ? an.sleepHours + " h" : "", an.sleepQuality].filter(tem).join(", ")],
        ["Alimentação (relato)", an.dietQuality], ["Álcool", [an.alcohol, an.alcoholFreq].filter(tem).join(", ")], ["Tabagismo", an.smoking],
        ["Estresse", an.stressLevel], ["Atividade física", [an.physActivityType, an.physActivityFreq].filter(tem).join(", ")], ["Objetivos", an.goals], ["Observações", an.observations]
      ].filter(([, v]) => tem(v)).map(([k, v]) => [k, String(v)]);
      s.anamnese = { data: a.date || "", fatores, itens: L, dor: tem(an.painLocation) ? String(an.painLocation) : "", quedas: a.functional && tem(a.functional.falls) ? String(a.functional.falls) : "" };
    }
    if (itens.includes("funcional") && a) {
      const p = a.physical || {};
      const T = [];
      const add = (nome, v, unid, cl) => { if (tem(v)) T.push({ nome, valor: String(v), unid, ...tom(cl) }); };
      add("SPPB · Equilíbrio", p.sppbBalanceScore, "pts", cls("classifySPPBBalanceScore", String(p.sppbBalanceScore)));
      if (p.sppbChairUnable) T.push({ nome: "SPPB · Sentar e levantar", valor: "Não conseguiu", unid: "", ...tom(cls("classifySPPBChairStand", "unable")) });
      else add("SPPB · Sentar e levantar", p.sppbChair, "s", cls("classifySPPBChairStand", p.sppbChair));
      add("Força de preensão", p.grip, "kgf", cls("classifyHandGrip", p.grip, sex));
      add("TUG · Levantar e andar", p.tug, "s", cls("classifyTUG", p.tug));
      add("Sentar e alcançar", p.sitreach, "cm", cls("classifySitReach", p.sitreach));
      add("Marcha estacionária 2 min", p.march, "passos", cls("classifyMarch", p.march, sex));
      if (a.aha && tem(a.aha.calf)) add("Circunferência da panturrilha", a.aha.calf, "cm", cls("classifyCalf", a.aha.calf, sex));
      s.funcional = { data: a.date || "", testes: T };
    }
    if (itens.includes("cognitivo") && a && a.cognitiveData && a.cognitiveData.score > 0) {
      const c = a.cognitiveData, T = [];
      if (c.mmse && c.mmse.total) T.push({ nome: "MMSE", valor: c.mmse.total + "/30", unid: "", ...tom(cls("classifyMMSE", c.mmse.total)) });
      if (c.dualTask && c.dualTask.single && c.dualTask.dual) { const cl = cls("classifyDualTask", c.dualTask.single, c.dualTask.dual); T.push({ nome: "Custo da dupla tarefa", valor: cl && cl.cost != null ? cl.cost + "%" : "", unid: "", ...tom(cl) }); }
      if (c.verbalFluency && c.verbalFluency.score) T.push({ nome: "Fluência verbal", valor: c.verbalFluency.score + " palavras", unid: "", ...tom(cls("classifyVerbalFluency", c.verbalFluency.score)) });
      if (c.digitSpan && c.digitSpan.direct) T.push({ nome: "Span de dígitos", valor: c.digitSpan.direct + (c.digitSpan.inverse ? " / " + c.digitSpan.inverse : ""), unid: "", ...tom(cls("classifyDigitSpan", c.digitSpan.direct, c.digitSpan.inverse)) });
      s.cognitivo = { data: a.date || "", testes: T };
    }
    if (itens.includes("composicao")) {
      const r = antro || {}, b = r.bio || {}, ah = (a && a.aha) || {};
      const L = [
        ["Peso", tem(r.peso) ? r.peso + " kg" : tem(ah.weight) ? ah.weight + " kg" : ""], ["Altura", tem(r.altura) ? r.altura + " cm" : tem(ah.height) ? ah.height + " cm" : ""],
        ["IMC", tem(r.imc) ? r.imc : ah.bmi], ["Gordura corporal", tem(b.gordura) ? b.gordura + "%" : ""], ["Massa gorda", tem(b.massaGorda) ? b.massaGorda + " kg" : ""],
        ["Massa magra", tem(b.massaMagra) ? b.massaMagra + " kg" : ""], ["Massa muscular esquelética", tem(b.mme) ? b.mme + " kg" + (tem(b.mmePct) ? " (" + b.mmePct + "%)" : "") : ""],
        ["Gordura visceral", b.visceral], ["Metabolismo de repouso", tem(b.tmb) ? b.tmb + " kcal" : ""], ["Idade corporal", tem(b.idadeCorporal) ? b.idadeCorporal + " anos" : ""],
        ["Cintura", r.tronco && tem(r.tronco.cintura) ? r.tronco.cintura + " cm" : tem(ah.waist) ? ah.waist + " cm" : ""], ["Quadril", r.tronco && tem(r.tronco.quadril) ? r.tronco.quadril + " cm" : tem(ah.hip) ? ah.hip + " cm" : ""],
        ["Relação cintura-quadril", r.rcq], ["Relação cintura-estatura", r.rcest]
      ].filter(([, v]) => tem(v)).map(([k, v]) => [k, String(v)]);
      const nn = (v) => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isNaN(n) ? null : n; };
      s.composicao = { data: r.date || (a && a.date) || "", itens: L, num: { gordura: nn(b.gordura), mmePct: nn(b.mmePct), visceral: nn(b.visceral), cintura: nn(r.tronco && r.tronco.cintura) || nn(ah.waist) } };
    }
    return s;
  }

  // ---------- Estilos simples ----------
  const card = { background: "#fff", border: "1.5px solid " + BORDA, borderRadius: 14, padding: 16, marginBottom: 12 };
  const btn = (cor, fundo, extra) => ({ border: "none", borderRadius: 10, padding: "11px 14px", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", color: cor, background: fundo, ...(extra || {}) });
  const STATUS = { aguardando: ["Aguardando o aluno", AMBAR, "#fef3c7"], autorizado: ["Autorizado", VERDE, "#dcfce7"], recusado: ["Recusado pelo aluno", VERM, "#fee2e2"], revogado: ["Encerrado", CINZA, "#f1f5f9"] };
  const Selo = ({ c }) => {
    const exp = c.status === "autorizado" && new Date(c.expira_em) < new Date();
    const [t, cor, bg] = exp ? ["Expirado", CINZA, "#f1f5f9"] : STATUS[c.status] || STATUS.revogado;
    return h("span", { style: { fontSize: 11, fontWeight: 800, color: cor, background: bg, borderRadius: 20, padding: "3px 10px", whiteSpace: "nowrap" } }, t);
  };

  // ---------- Painel do professor ----------
  function Painel({ st, assessments }) {
    const [lista, setLista] = useState(null);
    const [parceiros, setParceiros] = useState([]);
    const [novo, setNovo] = useState(false);
    const [criado, setCriado] = useState(null);
    const [msg, setMsg] = useState("");
    const avs = (assessments || []).filter((a) => a && a.studentId === st.id).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

    const carregar = async () => {
      const r = await supa().from("compartilhamentos").select("*").eq("student_id", st.id).order("created_at", { ascending: false });
      setLista(r.error ? [] : r.data || []);
    };
    useEffect(() => {
      carregar();
      supa().from("vitrine_itens").select("id,data").then((r) => {
        setParceiros((r.data || []).filter((x) => x.data && x.data.tipo === "parceiro").map((x) => ({ id: x.id, nome: (x.data.profissional || x.data.parceiro || x.data.titulo || "").trim(), esp: x.data.especialidade || x.data.titulo || "", whats: x.data.whatsapp || "" })));
      });
    }, [st.id]);

    const revogar = async (c) => {
      await supa().from("compartilhamentos").update({ status: "revogado", revogado_por: "professor" }).eq("id", c.id);
      carregar();
    };

    if (criado) return h(Enviar, { c: criado, st, onFim: () => { setCriado(null); carregar(); } });
    if (novo) return h(Novo, { st, avs, parceiros, onCancelar: () => setNovo(false), onCriado: (c) => { setNovo(false); setCriado(c); } });

    return h("div", null,
      h("div", { style: { ...card, background: "#0f172a", border: "none", color: "#fff" } },
        h("div", { style: { fontWeight: 800, fontSize: 16 } }, "Compartilhar com parceiro"),
        h("div", { style: { fontSize: 12.5, color: "#cbd5e1", lineHeight: 1.5, marginTop: 4 } }, "O parceiro recebe um link só de leitura, com os itens que você escolher. Os dados só aparecem depois que o aluno autoriza."),
        h("button", { type: "button", onClick: () => setNovo(true), style: btn("#fff", LAR, { marginTop: 12, width: "100%" }) }, "+ Novo compartilhamento")),
      msg ? h("div", { style: { fontSize: 12, color: VERM, marginBottom: 8 } }, msg) : null,
      lista === null ? h("div", { style: { color: CINZA2, fontSize: 13, padding: 12 } }, "Carregando...") :
      lista.length === 0 ? h("div", { style: { ...card, textAlign: "center", color: CINZA2, fontSize: 13 } }, "Nenhum compartilhamento ainda.") :
      lista.map((c) => {
        const ativo = (c.status === "aguardando" || c.status === "autorizado") && new Date(c.expira_em) > new Date();
        const d = c.devolutiva;
        return h("div", { key: c.id, style: card },
          h("div", { style: { display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" } },
            h("div", { style: { minWidth: 0 } },
              h("div", { style: { fontWeight: 800, fontSize: 14, color: ESC } }, c.parceiro_nome || "Parceiro"),
              h("div", { style: { fontSize: 11.5, color: CINZA, marginTop: 2 } }, (c.itens || []).map((k) => (ITENS.find((i) => i[0] === k) || [k, k])[1]).join(" · "))),
            h(Selo, { c })),
          h("div", { style: { fontSize: 11.5, color: CINZA2, marginTop: 8, lineHeight: 1.5 } },
            "Criado em " + dataBR(c.created_at) + " · válido até " + dataBR(c.expira_em),
            c.consentido_em ? h("br") : null, c.consentido_em ? "Autorizado " + (c.consentimento_modo === "presencial" ? "pessoalmente" : "pelo app") + " em " + dataBR(c.consentido_em) : null,
            h("br"), c.visualizacoes ? "Aberto " + c.visualizacoes + (c.visualizacoes === 1 ? " vez" : " vezes") + (c.ultimo_acesso ? ", último em " + dataBR(c.ultimo_acesso) : "") : "Ainda não aberto pelo parceiro"),
          d ? h("div", { style: { marginTop: 10, background: "#fff7ed", border: "1px solid #fed7aa", borderRadius: 10, padding: "10px 12px" } },
            h("div", { style: { fontSize: 11, fontWeight: 800, color: LAR_TXT, marginBottom: 4 } }, "Devolutiva do parceiro · " + dataBR(c.devolutiva_em)),
            (d.conduta || []).length ? h("div", { style: { fontSize: 12.5, fontWeight: 700, color: ESC, marginBottom: 4 } }, d.conduta.join(" · ")) : null,
            Object.entries(d.campos || {}).map(([k, v]) => h("div", { key: k, style: { fontSize: 12.5, color: "#334155", marginBottom: 3 } }, h("b", null, k + ": "), String(v))),
            d.texto ? h("div", { style: { fontSize: 13, color: "#334155", whiteSpace: "pre-wrap", lineHeight: 1.5 } }, d.texto) : null) : null,
          ativo ? h("div", { style: { display: "flex", gap: 8, marginTop: 12 } },
            h("button", { type: "button", onClick: () => setCriado(c), style: btn(LAR_TXT, "#fff4ee", { flex: 1 }) }, "Enviar link"),
            h("button", { type: "button", onClick: () => revogar(c), style: btn(CINZA, "#f1f5f9", { flex: 1 }) }, "Encerrar acesso")) : null);
      }));
  }

  function Novo({ st, avs, parceiros, onCancelar, onCriado }) {
    const [pid, setPid] = useState(parceiros[0] ? parceiros[0].id : "outro");
    const [nome, setNome] = useState("");
    const [whats, setWhats] = useState("");
    const [itens, setItens] = useState(["anamnese", "funcional", "composicao"]);
    const [avId, setAvId] = useState(avs[0] ? avs[0].id : "");
    const [dias, setDias] = useState(30);
    const [modo, setModo] = useState(st.portalEmail ? "app" : "presencial");
    const [declaro, setDeclaro] = useState(false);
    const [recado, setRecado] = useState("");
    const [modelo, setModelo] = useState(() => adivinharModelo(parceiros[0] ? parceiros[0].esp + " " + parceiros[0].nome : ""));
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const par = parceiros.find((p) => p.id === pid);
    const lbl = { display: "block", fontSize: 12, fontWeight: 700, color: "#334155", margin: "14px 0 6px" };
    const inp = { width: "100%", boxSizing: "border-box", border: "1.5px solid " + BORDA, borderRadius: 10, padding: "11px 12px", fontSize: 16, fontFamily: "inherit" };
    const toggle = (k) => setItens((l) => l.includes(k) ? l.filter((x) => x !== k) : [...l, k]);

    const criar = async () => {
      setErro("");
      const pNome = par ? par.nome + (par.esp ? " · " + par.esp : "") : nome.trim();
      if (!pNome) return setErro("Escolha ou informe o parceiro.");
      if (!itens.length) return setErro("Marque pelo menos um item.");
      if (modo === "presencial" && !declaro) return setErro("Confirme que o aluno autorizou pessoalmente.");
      setSalvando(true);
      try {
        const u = await supa().auth.getUser();
        const uid = u && u.data && u.data.user && u.data.user.id;
        const a = avs.find((x) => x.id === avId) || null;
        let antro = null;
        if (itens.includes("composicao")) {
          const r = await supa().from("avaliacoes_antropometricas").select("data").eq("student_id", st.id).order("updated_at", { ascending: false }).limit(10);
          const recs = (r.data || []).map((x) => x.data).filter((x) => x && x.status !== "pendente" && x.status !== "recusado").sort((x, y) => String(y.date || "").localeCompare(String(x.date || "")));
          antro = recs[0] || null;
        }
        const snapshot = montarSnapshot(st, a, antro, itens, recado, modelo);
        const exp = new Date(); exp.setDate(exp.getDate() + dias);
        const row = { owner_id: uid, student_id: st.id, parceiro_id: par ? par.id : null, parceiro_nome: pNome, parceiro_whatsapp: par ? par.whats : whats, itens, snapshot, expira_em: exp.toISOString(),
          status: modo === "presencial" ? "autorizado" : "aguardando", consentimento_modo: modo === "presencial" ? "presencial" : null, consentido_em: modo === "presencial" ? new Date().toISOString() : null };
        const r = await supa().from("compartilhamentos").insert(row).select("*").single();
        if (r.error) throw r.error;
        onCriado(r.data);
      } catch (e) { setErro("Não consegui salvar. Tente de novo."); }
      setSalvando(false);
    };

    return h("div", { style: card },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } },
        h("div", { style: { fontWeight: 800, fontSize: 16, color: ESC } }, "Novo compartilhamento"),
        h("button", { type: "button", onClick: onCancelar, style: btn(CINZA, "#f1f5f9", { padding: "8px 12px" }) }, "← Voltar")),
      h("label", { style: lbl }, "Parceiro"),
      h("select", { value: pid, onChange: (e) => { const v = e.target.value; setPid(v); const p = parceiros.find((x) => x.id === v); if (p) setModelo(adivinharModelo(p.esp + " " + p.nome)); }, style: inp },
        parceiros.map((p) => h("option", { key: p.id, value: p.id }, p.nome + (p.esp ? " · " + p.esp : ""))),
        h("option", { value: "outro" }, "Outro profissional")),
      pid === "outro" ? h("div", null,
        h("input", { value: nome, onChange: (e) => { setNome(e.target.value); setModelo(adivinharModelo(e.target.value)); }, placeholder: "Nome e especialidade", style: { ...inp, marginTop: 8 } }),
        h("input", { value: whats, onChange: (e) => setWhats(e.target.value), placeholder: "WhatsApp (opcional)", inputMode: "tel", style: { ...inp, marginTop: 8 } })) : null,
      h("label", { style: lbl }, "Página do parceiro"),
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 6 } }, MODELOS.map(([v, t]) => h("button", { key: v, type: "button", onClick: () => setModelo(v), style: btn(modelo === v ? "#fff" : "#475569", modelo === v ? LAR : "#f1f5f9") }, t))),
      h("div", { style: { fontSize: 11.5, color: CINZA, marginTop: 6, lineHeight: 1.5 } }, "Muda os destaques, a ordem das seções e as condutas da devolutiva. Escolhido pela especialidade do parceiro."),
      h("label", { style: lbl }, "O que compartilhar"),
      ITENS.map(([k, t, d]) => h("button", { key: k, type: "button", onClick: () => toggle(k), style: { display: "flex", gap: 10, alignItems: "flex-start", width: "100%", textAlign: "left", background: itens.includes(k) ? "#fff4ee" : "#fff", border: "1.5px solid " + (itens.includes(k) ? LAR : BORDA), borderRadius: 10, padding: "10px 12px", marginBottom: 6, cursor: "pointer", fontFamily: "inherit" } },
        h("span", { style: { width: 20, height: 20, borderRadius: 6, flexShrink: 0, background: itens.includes(k) ? LAR : "#fff", border: "1.5px solid " + (itens.includes(k) ? LAR : "#cbd5e1"), color: "#fff", fontSize: 13, lineHeight: "18px", textAlign: "center" } }, itens.includes(k) ? "✓" : ""),
        h("span", null, h("span", { style: { display: "block", fontSize: 13.5, fontWeight: 700, color: ESC } }, t), h("span", { style: { display: "block", fontSize: 11.5, color: CINZA } }, d)))),
      avs.length > 1 && itens.some((k) => k !== "composicao") ? h("div", null,
        h("label", { style: lbl }, "Avaliação"),
        h("select", { value: avId, onChange: (e) => setAvId(e.target.value), style: inp }, avs.map((a, i) => h("option", { key: a.id, value: a.id }, dataBR(a.date) + (i === 0 ? " · mais recente" : ""))))) : null,
      avs.length === 0 && itens.some((k) => k !== "composicao") ? h("div", { style: { fontSize: 12, color: AMBAR, marginTop: 8 } }, "Este aluno ainda não tem avaliação funcional. Só a composição corporal terá dados.") : null,
      h("label", { style: lbl }, "Validade do link"),
      h("div", { style: { display: "flex", gap: 6 } }, VALIDADES.map(([v, t]) => h("button", { key: v, type: "button", onClick: () => setDias(v), style: btn(dias === v ? "#fff" : "#475569", dias === v ? LAR : "#f1f5f9", { flex: 1 }) }, t))),
      h("label", { style: lbl }, "Autorização do aluno"),
      h("div", { style: { display: "flex", gap: 6 } },
        h("button", { type: "button", onClick: () => setModo("app"), style: btn(modo === "app" ? "#fff" : "#475569", modo === "app" ? LAR : "#f1f5f9", { flex: 1 }) }, "Pedir no app"),
        h("button", { type: "button", onClick: () => setModo("presencial"), style: btn(modo === "presencial" ? "#fff" : "#475569", modo === "presencial" ? LAR : "#f1f5f9", { flex: 1 }) }, "Autorizou pessoalmente")),
      modo === "app" ? h("div", { style: { fontSize: 11.5, color: CINZA, marginTop: 6, lineHeight: 1.5 } }, st.portalEmail ? "O aluno vê o pedido no início do app e toca em Autorizar. Até lá, o link mostra que está aguardando." : "Este aluno não tem acesso ao app. Use \"Autorizou pessoalmente\".") :
        h("button", { type: "button", onClick: () => setDeclaro(!declaro), style: { display: "flex", gap: 10, alignItems: "flex-start", width: "100%", textAlign: "left", background: "#f8fafc", border: "none", borderRadius: 10, padding: "10px 12px", marginTop: 8, cursor: "pointer", fontFamily: "inherit" } },
          h("span", { style: { width: 20, height: 20, borderRadius: 6, flexShrink: 0, background: declaro ? LAR : "#fff", border: "1.5px solid " + (declaro ? LAR : "#cbd5e1"), color: "#fff", fontSize: 13, lineHeight: "18px", textAlign: "center" } }, declaro ? "✓" : ""),
          h("span", { style: { fontSize: 12.5, color: "#334155", lineHeight: 1.45 } }, "Declaro que " + (st.name || "o aluno") + " autorizou, pessoalmente, o compartilhamento destes dados com este parceiro. A data fica registrada.")),
      h("label", { style: lbl }, "Recado para o parceiro (opcional)"),
      h("textarea", { value: recado, onChange: (e) => setRecado(e.target.value), rows: 3, placeholder: "Ex.: aluna quer emagrecer sem perder massa muscular. Treina 3x por semana.", style: { ...inp, resize: "vertical" } }),
      erro ? h("div", { style: { fontSize: 12.5, color: VERM, marginTop: 10 } }, erro) : null,
      h("button", { type: "button", disabled: salvando, onClick: criar, style: btn("#fff", LAR, { width: "100%", marginTop: 14, height: 48, opacity: salvando ? 0.6 : 1 }) }, salvando ? "Criando..." : "Criar link"));
  }

  function Enviar({ c, st, onFim }) {
    const [copiado, setCopiado] = useState(false);
    const link = BASE + c.token;
    const primeiro = (st.name || "").split(" ")[0];
    const texto = "Olá! Aqui é o Wellington Brito, personal trainer. Compartilho a avaliação de " + (st.name || "nosso aluno") + " para alinharmos o cuidado.\n\n" + link + "\n\nO link é só de leitura" + (c.status === "aguardando" ? " e libera assim que " + (primeiro || "o aluno") + " autorizar no app" : "") + ". No final da página você pode me deixar uma devolutiva.";
    const num = wa(c.parceiro_whatsapp);
    const copiar = () => { try { navigator.clipboard.writeText(link).then(() => setCopiado(true)).catch(() => {}); } catch (e) {} };
    return h("div", { style: card },
      h("div", { style: { fontWeight: 800, fontSize: 16, color: ESC } }, "Link pronto"),
      h("div", { style: { fontSize: 12.5, color: CINZA, marginTop: 4, lineHeight: 1.5 } }, c.status === "aguardando" ? "O pedido de autorização já apareceu no app de " + (primeiro || "aluno") + ". Pode mandar o link agora: ele abre assim que a autorização for dada." : "Autorização registrada. O parceiro já consegue ver os dados."),
      h("div", { style: { background: "#f8fafc", borderRadius: 10, padding: "10px 12px", fontSize: 12, color: "#334155", wordBreak: "break-all", marginTop: 12 } }, link),
      num ? h("a", { href: "https://wa.me/" + num + "?text=" + encodeURIComponent(texto), target: "_blank", rel: "noopener noreferrer", style: { ...btn("#fff", "#16a34a", { display: "block", textAlign: "center", textDecoration: "none", marginTop: 12 }) } }, "Enviar no WhatsApp do parceiro") :
        h("a", { href: "https://wa.me/?text=" + encodeURIComponent(texto), target: "_blank", rel: "noopener noreferrer", style: { ...btn("#fff", "#16a34a", { display: "block", textAlign: "center", textDecoration: "none", marginTop: 12 }) } }, "Enviar pelo WhatsApp"),
      h("div", { style: { display: "flex", gap: 8, marginTop: 8 } },
        h("button", { type: "button", onClick: copiar, style: btn(LAR_TXT, "#fff4ee", { flex: 1 }) }, copiado ? "Copiado ✓" : "Copiar link"),
        h("a", { href: link, target: "_blank", rel: "noopener noreferrer", style: { ...btn(CINZA, "#f1f5f9", { flex: 1, textAlign: "center", textDecoration: "none" }) } }, "Ver como parceiro")),
      h("button", { type: "button", onClick: onFim, style: btn(CINZA, "transparent", { width: "100%", marginTop: 6 }) }, "Concluir"));
  }

  // ---------- App do aluno ----------
  function Aluno() {
    const [lista, setLista] = useState([]);
    const [ocupado, setOcupado] = useState("");
    const carregar = () => { const s = supa(); if (!s || !s.rpc) return; s.rpc("rpc_compart_aluno_listar").then((r) => setLista(r && r.data || [])).catch(() => {}); };
    useEffect(() => { carregar(); }, []);
    const responder = async (id, acao) => {
      if (acao === "revogar" && !window.confirm("Parar de compartilhar seus dados com este profissional?")) return;
      setOcupado(id);
      try { await supa().rpc("rpc_compart_aluno_responder", { p_id: id, p_acao: acao }); } catch (e) {}
      setOcupado(""); carregar();
    };
    if (!lista.length) return null;
    const nomes = (it) => (it || []).map((k) => ((ITENS.find((i) => i[0] === k) || [k, k])[1]).toLowerCase()).join(", ");
    return h("div", { style: { display: "flex", flexDirection: "column", gap: 8, margin: "4px 0 10px" } }, lista.map((c) => c.status === "aguardando" ?
      h("div", { key: c.id, style: { background: "#fff", border: "1.5px solid #fed7aa", borderRadius: 16, padding: 14 } },
        h("div", { style: { fontSize: 11, fontWeight: 800, color: LAR_TXT, letterSpacing: "0.04em" } }, "PEDIDO DE AUTORIZAÇÃO"),
        h("div", { style: { fontSize: 15, fontWeight: 800, color: ESC, marginTop: 4, lineHeight: 1.3 } }, "Seu personal quer compartilhar sua avaliação com " + (c.parceiro_nome || "um parceiro")),
        h("div", { style: { fontSize: 13, color: CINZA, marginTop: 4, lineHeight: 1.45 } }, "Itens: " + nomes(c.itens) + ". O profissional só consegue ver, até " + dataBR(c.expira_em) + ", e você pode parar quando quiser."),
        h("div", { style: { display: "flex", gap: 8, marginTop: 12 } },
          h("button", { type: "button", disabled: ocupado === c.id, onClick: () => responder(c.id, "autorizar"), style: btn("#fff", LAR, { flex: 1, height: 46, fontSize: 14 }) }, "Autorizar"),
          h("button", { type: "button", disabled: ocupado === c.id, onClick: () => responder(c.id, "recusar"), style: btn(CINZA, "#f1f5f9", { flex: 1, height: 46, fontSize: 14 }) }, "Agora não"))) :
      h("div", { key: c.id, style: { background: "#fff", border: "1.5px solid " + BORDA, borderRadius: 14, padding: "10px 12px", display: "flex", alignItems: "center", gap: 10 } },
        h("div", { style: { flex: 1, minWidth: 0, fontSize: 12.5, color: "#334155", lineHeight: 1.4 } }, h("b", null, c.parceiro_nome || "Parceiro"), " vê sua avaliação até " + dataBR(c.expira_em)),
        h("button", { type: "button", disabled: ocupado === c.id, onClick: () => responder(c.id, "revogar"), style: btn(CINZA, "#f1f5f9", { padding: "8px 10px", fontSize: 12 }) }, "Parar"))));
  }

  window.LongevusCompartilhar = { Painel, Aluno, montarSnapshot, adivinharModelo };
})();
