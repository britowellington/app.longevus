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


  // ================= Acordo de repasse, pacotes e repasses =================
  const PRODUTOS = [["leve50", "50+ Leve"], ["forte50", "50+ Forte"], ["consultoria", "Consultoria"], ["presencial", "Personal presencial"]];
  const nomeProd = (k) => (PRODUTOS.find((x) => x[0] === k) || [k, k || "Avulso"])[1];
  const brl = (v) => "R$ " + (Number(v) || 0).toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const numBR = (t) => { const n = parseFloat(String(t == null ? "" : t).replace(/[^\d,.-]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".")); return isNaN(n) ? 0 : n; };
  const hojeISO = () => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const somaDias = (iso, n) => { const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); d.setDate(d.getDate() + n); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  const prevista = (pac, c) => c.semana ? somaDias(pac.inicio, (Number(c.semana) - 1) * 7) : null;
  const ACORDO_PADRAO = { modo: "pacote", nome: "Pacote 50+ · 2 consultas online", valorPacote: "", valorConsulta: "", quandoPagar: "primeira", consultas: [{ nome: "Consulta inicial", semana: null }, { nome: "Retorno", semana: 12 }], produtos: ["leve50", "forte50"], pixTipo: "", pixChave: "" };
  const segBtn = (on) => btn(on ? "#fff" : "#475569", on ? LAR : "#f1f5f9", { flex: 1, padding: "10px 8px" });
  const inpS = { width: "100%", boxSizing: "border-box", border: "1.5px solid " + BORDA, borderRadius: 9, padding: "10px 12px", fontSize: 16, fontFamily: "inherit", background: "#fff" };
  const lblS = { display: "block", fontSize: 12, fontWeight: 600, color: "#475569", margin: "10px 0 4px" };

  function AcordoEditor({ parceiroId }) {
    const [a, setA] = useState(null);
    const [existe, setExiste] = useState(false);
    const [msg, setMsg] = useState("");
    useEffect(() => {
      if (!parceiroId) return;
      supa().from("parceiro_acordos").select("acordo").eq("parceiro_id", parceiroId).maybeSingle().then((r) => {
        if (r.data && r.data.acordo) { const x = r.data.acordo; setExiste(true); setA({ ...ACORDO_PADRAO, ...x, valorPacote: x.valorPacote ? String(x.valorPacote).replace(".", ",") : "", valorConsulta: x.valorConsulta ? String(x.valorConsulta).replace(".", ",") : "" }); }
      });
    }, [parceiroId]);
    if (!parceiroId) return h("div", { style: { fontSize: 12, color: CINZA, background: "#f8fafc", borderRadius: 10, padding: "10px 12px", marginBottom: 12 } }, "Depois de salvar o parceiro, abra de novo para criar o acordo de repasse.");
    if (!a) return h("button", { type: "button", onClick: () => setA({ ...ACORDO_PADRAO }), style: btn(LAR_TXT, "#fff4ee", { width: "100%", marginBottom: 12 }) }, "+ Acordo de repasse (quanto você paga a este parceiro)");
    const set = (k, v) => { setMsg(""); setA({ ...a, [k]: v }); };
    const setC = (i, k, v) => set("consultas", a.consultas.map((c, j) => j === i ? { ...c, [k]: v } : c));
    const salvar = async () => {
      const ac = { ...a, valorPacote: numBR(a.valorPacote) || null, valorConsulta: numBR(a.valorConsulta) || null, consultas: (a.consultas || []).filter((c) => String(c.nome || "").trim()) };
      if (ac.modo === "pacote" && !ac.valorPacote) return setMsg("Informe o valor do pacote.");
      if (ac.modo === "consulta" && !ac.valorConsulta) return setMsg("Informe o valor por consulta.");
      const u = await supa().auth.getUser();
      const r = await supa().from("parceiro_acordos").upsert({ parceiro_id: parceiroId, owner_id: u.data.user.id, acordo: ac, updated_at: new Date().toISOString() });
      if (r.error) setMsg("Não consegui salvar o acordo."); else { setExiste(true); setMsg("Acordo salvo ✓"); }
    };
    const remover = async () => {
      if (existe) { if (!window.confirm("Remover o acordo deste parceiro? Pacotes já iniciados continuam como estão.")) return; await supa().from("parceiro_acordos").delete().eq("parceiro_id", parceiroId); }
      setExiste(false); setA(null);
    };
    return h("div", { style: { border: "1.5px solid #fed7aa", background: "#fffaf6", borderRadius: 14, padding: 14, marginBottom: 12 } },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } }, h("b", { style: { fontSize: 14 } }, "Acordo de repasse"), h("button", { type: "button", onClick: remover, style: btn(CINZA, "transparent", { padding: "4px 6px", fontSize: 12 }) }, "Remover")),
      h("div", { style: { fontSize: 11.5, color: CINZA, margin: "2px 0 6px", lineHeight: 1.5 } }, "Só você vê. Vale só para quem entra pelos produtos marcados; atendimentos fora disso ficam entre o parceiro e o aluno."),
      h("span", { style: lblS }, "Forma de pagamento"),
      h("div", { style: { display: "flex", gap: 6 } }, h("button", { type: "button", onClick: () => set("modo", "consulta"), style: segBtn(a.modo === "consulta") }, "Por consulta"), h("button", { type: "button", onClick: () => set("modo", "pacote"), style: segBtn(a.modo === "pacote") }, "Por pacote")),
      a.modo === "pacote" ? h("div", null,
        h("label", { style: lblS }, "Nome do pacote", h("input", { value: a.nome || "", onChange: (e) => set("nome", e.target.value), style: { ...inpS, marginTop: 4 } })),
        h("label", { style: lblS }, "Valor do pacote (R$)", h("input", { inputMode: "decimal", value: a.valorPacote || "", onChange: (e) => set("valorPacote", e.target.value), placeholder: "300,00", style: { ...inpS, marginTop: 4 } })),
        h("span", { style: lblS }, "Quando pagar"),
        h("div", { style: { display: "flex", gap: 6 } }, h("button", { type: "button", onClick: () => set("quandoPagar", "primeira"), style: segBtn(a.quandoPagar !== "contratacao") }, "Após a 1ª consulta"), h("button", { type: "button", onClick: () => set("quandoPagar", "contratacao"), style: segBtn(a.quandoPagar === "contratacao") }, "Na contratação")))
      : h("label", { style: lblS }, "Valor por consulta (R$)", h("input", { inputMode: "decimal", value: a.valorConsulta || "", onChange: (e) => set("valorConsulta", e.target.value), placeholder: "150,00", style: { ...inpS, marginTop: 4 } })),
      h("span", { style: lblS }, "Consultas previstas"),
      a.consultas.map((c, i) => h("div", { key: i, style: { display: "flex", gap: 6, alignItems: "center", marginBottom: 6 } },
        h("input", { value: c.nome || "", onChange: (e) => setC(i, "nome", e.target.value), "aria-label": "Nome da consulta", style: { ...inpS, flex: 2 } }),
        h("input", { inputMode: "numeric", value: c.semana || "", onChange: (e) => setC(i, "semana", parseInt(e.target.value) || null), placeholder: "início", "aria-label": "Semana", style: { ...inpS, flex: 1 } }),
        h("button", { type: "button", "aria-label": "Remover consulta", onClick: () => set("consultas", a.consultas.filter((_, j) => j !== i)), style: btn(CINZA, "#f1f5f9", { padding: "10px 12px" }) }, "×"))),
      h("div", { style: { fontSize: 11, color: CINZA2, marginBottom: 6 } }, "Semana vazia = logo no início. Ex.: 12 = semana 12."),
      h("button", { type: "button", onClick: () => set("consultas", [...a.consultas, { nome: "Consulta " + (a.consultas.length + 1), semana: null }]), style: btn(LAR_TXT, "#fff4ee", { padding: "8px 12px" }) }, "+ Adicionar consulta"),
      h("span", { style: lblS }, "Vale para quem comprar"),
      h("div", { style: { display: "flex", flexWrap: "wrap", gap: 6 } }, PRODUTOS.map(([k, t]) => { const on = (a.produtos || []).includes(k); return h("button", { key: k, type: "button", onClick: () => set("produtos", on ? a.produtos.filter((x) => x !== k) : [...(a.produtos || []), k]), style: btn(on ? "#fff" : "#475569", on ? LAR : "#f1f5f9", { padding: "8px 12px", borderRadius: 18 }) }, t + (on ? " ✓" : "")); })),
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } },
        h("label", { style: lblS }, "Tipo da chave Pix", h("input", { value: a.pixTipo || "", onChange: (e) => set("pixTipo", e.target.value), placeholder: "CPF, e-mail...", style: { ...inpS, marginTop: 4 } })),
        h("label", { style: lblS }, "Chave Pix", h("input", { value: a.pixChave || "", onChange: (e) => set("pixChave", e.target.value), style: { ...inpS, marginTop: 4 } }))),
      msg ? h("div", { style: { fontSize: 12.5, color: msg.indexOf("✓") >= 0 ? VERDE : VERM, marginTop: 8 } }, msg) : null,
      h("button", { type: "button", onClick: salvar, style: btn("#fff", LAR, { width: "100%", marginTop: 12 }) }, "Salvar acordo"));
  }

  const ST_C = { prevista: ["Prevista", CINZA, "#f1f5f9"], informada: ["Data informada", "#1e40af", "#dbeafe"], confirmada: ["Agendada", AMBAR, "#fef3c7"], realizada: ["Realizada", VERDE, "#dcfce7"], cancelada: ["Cancelada", CINZA, "#f1f5f9"] };
  const SeloC = ({ s }) => { const [t, c, b] = ST_C[s] || ST_C.prevista; return h("span", { style: { fontSize: 11, fontWeight: 800, color: c, background: b, borderRadius: 20, padding: "3px 10px", whiteSpace: "nowrap" } }, t); };

  function Pacotes({ st }) {
    const [lista, setLista] = useState(null);
    const [repasses, setRepasses] = useState([]);
    const [acordos, setAcordos] = useState([]);
    const [novo, setNovo] = useState(null);
    const [editData, setEditData] = useState(null);
    const carregar = async () => {
      const [a, b] = await Promise.all([supa().from("parceiro_pacotes").select("*").eq("student_id", st.id).order("created_at", { ascending: false }), supa().from("parceiro_repasses").select("*").eq("student_id", st.id)]);
      setLista(a.data || []); setRepasses(b.data || []);
    };
    useEffect(() => {
      carregar();
      Promise.all([supa().from("vitrine_itens").select("id,data"), supa().from("parceiro_acordos").select("parceiro_id,acordo")]).then(([v, ac]) => {
        const mapa = {}; (ac.data || []).forEach((x) => { mapa[x.parceiro_id] = x.acordo; });
        setAcordos((v.data || []).filter((x) => x.data && x.data.tipo === "parceiro" && mapa[x.id]).map((x) => ({ id: x.id, nome: (x.data.profissional || x.data.parceiro || x.data.titulo || "").trim(), ac: mapa[x.id] })));
      });
    }, [st.id]);
    const salvarConsultas = async (pac, consultas) => { await supa().from("parceiro_pacotes").update({ consultas }).eq("id", pac.id); carregar(); };
    const criar = async () => {
      if (!novo || !novo.parceiro) return;
      const r = await supa().rpc("rpc_pacote_criar", { p_student: st.id, p_parceiro: novo.parceiro, p_produto: novo.produto || null, p_valor_recebido: numBR(novo.valor) || null });
      if (!r.error) { setNovo(null); carregar(); } else setNovo({ ...novo, erro: "Não consegui criar. Tente de novo." });
    };
    const prog = st.anamneseModelo;
    const sugestoes = (lista || []).length ? [] : acordos.filter((x) => prog && (x.ac.produtos || []).includes(prog));
    if (lista === null) return null;
    return h("div", { style: { marginBottom: 8 } },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", margin: "0 2px 8px" } }, h("b", { style: { fontSize: 15, color: ESC } }, "Pacotes com parceiros"), acordos.length && !novo ? h("button", { type: "button", onClick: () => setNovo({ parceiro: acordos[0].id, produto: prog || "", valor: "" }), style: btn(LAR_TXT, "#fff4ee", { padding: "8px 12px" }) }, "+ Iniciar pacote") : null),
      sugestoes.map((x) => h("div", { key: x.id, style: { ...card, border: "1.5px solid #fed7aa", background: "#fffaf6" } },
        h("div", { style: { fontSize: 13.5, color: ESC, lineHeight: 1.45 } }, h("b", null, st.name || "Este aluno"), " está no " + nomeProd(prog) + ". O acordo com ", h("b", null, x.nome), " vale para esse programa."),
        h("button", { type: "button", onClick: () => setNovo({ parceiro: x.id, produto: prog, valor: "" }), style: btn("#fff", LAR, { width: "100%", marginTop: 10 }) }, "Iniciar pacote com " + x.nome))),
      novo ? h("div", { style: card },
        h("b", { style: { fontSize: 14 } }, "Iniciar pacote"),
        h("label", { style: lblS }, "Parceiro", h("select", { value: novo.parceiro, onChange: (e) => setNovo({ ...novo, parceiro: e.target.value }), style: { ...inpS, marginTop: 4 } }, acordos.map((x) => h("option", { key: x.id, value: x.id }, x.nome)))),
        h("label", { style: lblS }, "Produto que a aluna comprou", h("select", { value: novo.produto, onChange: (e) => setNovo({ ...novo, produto: e.target.value }), style: { ...inpS, marginTop: 4 } }, h("option", { value: "" }, "Outro / avulso"), PRODUTOS.map(([k, t]) => h("option", { key: k, value: k }, t)))),
        h("label", { style: lblS }, "Quanto ela pagou (R$, opcional)", h("input", { inputMode: "decimal", value: novo.valor, onChange: (e) => setNovo({ ...novo, valor: e.target.value }), placeholder: "1.497,00", style: { ...inpS, marginTop: 4 } })),
        h("div", { style: { fontSize: 11.5, color: CINZA, marginTop: 6, lineHeight: 1.5 } }, "A aluna recebe no app o pedido para agendar e informar a data."),
        novo.erro ? h("div", { style: { fontSize: 12, color: VERM, marginTop: 6 } }, novo.erro) : null,
        h("div", { style: { display: "flex", gap: 8, marginTop: 12 } }, h("button", { type: "button", onClick: criar, style: btn("#fff", LAR, { flex: 1 }) }, "Iniciar"), h("button", { type: "button", onClick: () => setNovo(null), style: btn(CINZA, "#f1f5f9", { flex: 1 }) }, "Cancelar"))) : null,
      (lista || []).map((pac) => {
        const ac = pac.acordo || {}, rep = repasses.filter((r) => r.pacote_id === pac.id && r.status !== "cancelado");
        const totalRep = rep.reduce((s2, r) => s2 + Number(r.valor || 0), 0);
        const aPagar = rep.some((r) => r.status === "a_pagar");
        const cons = pac.consultas || [];
        return h("div", { key: pac.id, style: card },
          h("div", { style: { display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" } },
            h("div", null, h("div", { style: { fontWeight: 800, fontSize: 14.5, color: ESC } }, (ac.nome && ac.modo === "pacote" ? ac.nome : "Consultas") + " · " + (pac.parceiro_nome || "")),
              h("div", { style: { fontSize: 11.5, color: CINZA, marginTop: 2 } }, (ac.modo === "pacote" ? "Por pacote · " + brl(numBR(ac.valorPacote)) + (ac.quandoPagar === "contratacao" ? " · pago na contratação" : " · após a 1ª consulta") : "Por consulta · " + brl(numBR(ac.valorConsulta))) + " · " + nomeProd(pac.produto) + " · desde " + dataBR(pac.inicio))),
            h("span", { style: { fontSize: 11, fontWeight: 800, borderRadius: 20, padding: "3px 10px", whiteSpace: "nowrap", color: pac.status === "desistiu" ? CINZA : aPagar ? AMBAR : rep.length ? VERDE : CINZA, background: pac.status === "desistiu" ? "#f1f5f9" : aPagar ? "#fef3c7" : rep.length ? "#dcfce7" : "#f1f5f9" } }, pac.status === "desistiu" ? "Desistiu" : aPagar ? "A pagar" : rep.length ? "Pago" : pac.status === "concluido" ? "Concluído" : "Em andamento")),
          h("div", { style: { marginTop: 12 } }, cons.map((c, i) => {
            const pv = prevista(pac, c);
            const linha = c.status === "realizada" ? "Realizada em " + dataBR(c.realizadaEm) + (c.via === "devolutiva" ? " · devolutiva recebida" : " · marcada por você")
              : c.data ? dataBR(c.data) + (c.hora ? " às " + c.hora : "") + " · " + (c.formato || "online") + (c.status === "informada" ? " · informada pela aluna" : "")
              : pv ? "Semana " + c.semana + " · por volta de " + dataBR(pv) : "Logo no início";
            return h("div", { key: i, style: { display: "flex", gap: 10 } },
              h("div", { style: { display: "flex", flexDirection: "column", alignItems: "center" } }, h("span", { style: { width: 12, height: 12, borderRadius: 6, background: c.status === "realizada" ? "#16a34a" : "#fff", border: "2px solid " + (c.status === "realizada" ? "#16a34a" : "#94a3b8") } }), i < cons.length - 1 ? h("span", { style: { width: 2, flex: 1, background: BORDA } }) : null),
              h("div", { style: { flex: 1, paddingBottom: 14 } },
                h("div", { style: { display: "flex", justifyContent: "space-between", gap: 8 } }, h("b", { style: { fontSize: 13.5 } }, c.nome), h(SeloC, { s: c.status })),
                h("div", { style: { fontSize: 12, color: CINZA, marginTop: 2 } }, linha),
                editData && editData.pac === pac.id && editData.n === c.n ? h("div", { style: { display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" } },
                  h("input", { type: "date", value: editData.data, onChange: (e) => setEditData({ ...editData, data: e.target.value }), style: { ...inpS, flex: "1 1 140px" } }),
                  h("input", { type: "time", value: editData.hora, onChange: (e) => setEditData({ ...editData, hora: e.target.value }), style: { ...inpS, flex: "1 1 90px" } }),
                  h("button", { type: "button", onClick: () => { if (!editData.data) return; salvarConsultas(pac, cons.map((x) => x.n === c.n ? { ...x, data: editData.data, hora: editData.hora, status: "confirmada", confirmadaEm: new Date().toISOString() } : x)); setEditData(null); }, style: btn("#fff", LAR, { flex: "1 1 100%" }) }, "Salvar data"))
                : c.status !== "realizada" && c.status !== "cancelada" && pac.status === "ativo" ? h("div", { style: { display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" } },
                  c.status === "informada" ? h("button", { type: "button", onClick: () => salvarConsultas(pac, cons.map((x) => x.n === c.n ? { ...x, status: "confirmada", confirmadaEm: new Date().toISOString() } : x)), style: btn("#fff", LAR, { padding: "8px 12px", fontSize: 12 }) }, "Confirmar na agenda") : null,
                  h("button", { type: "button", onClick: () => setEditData({ pac: pac.id, n: c.n, data: c.data || "", hora: c.hora || "" }), style: btn(LAR_TXT, "#fff4ee", { padding: "8px 12px", fontSize: 12 }) }, c.data ? "Corrigir data" : "Informar data"),
                  h("button", { type: "button", onClick: async () => { if (!window.confirm("Marcar \"" + c.nome + "\" como realizada? Isso gera o valor a pagar ao parceiro, conforme o acordo.")) return; await supa().rpc("rpc_pacote_marcar_realizada", { p_id: pac.id, p_n: c.n }); carregar(); }, style: btn(CINZA, "#f1f5f9", { padding: "8px 12px", fontSize: 12 }) }, "Marcar realizada")) : null));
          })),
          pac.status === "ativo" ? h("button", { type: "button", onClick: async () => { if (!window.confirm("Marcar que a aluna desistiu deste pacote? As consultas que faltam não geram pagamento.")) return; await supa().from("parceiro_pacotes").update({ status: "desistiu" }).eq("id", pac.id); carregar(); }, style: btn(CINZA, "transparent", { padding: "4px 0", fontSize: 12 }) }, "Aluna desistiu") : null,
          pac.valor_recebido ? h("div", { style: { marginTop: 8, borderTop: "1px solid " + BORDA, paddingTop: 8, fontSize: 13 } },
            h("div", { style: { display: "flex", justifyContent: "space-between" } }, h("span", { style: { color: CINZA } }, "Recebido (" + nomeProd(pac.produto) + ")"), h("b", null, brl(pac.valor_recebido))),
            h("div", { style: { display: "flex", justifyContent: "space-between", marginTop: 4 } }, h("span", { style: { color: CINZA } }, "Repasse ao parceiro"), h("b", { style: { color: VERM } }, "− " + brl(totalRep))),
            h("div", { style: { display: "flex", justifyContent: "space-between", marginTop: 4 } }, h("span", { style: { color: CINZA } }, "Fica com você"), h("b", { style: { color: VERDE } }, brl(Number(pac.valor_recebido) - totalRep)))) : null);
      }));
  }

  function Repasses() {
    const [lista, setLista] = useState(null);
    const [verPagos, setVerPagos] = useState(false);
    const [copiado, setCopiado] = useState("");
    const [edit, setEdit] = useState(null);
    const carregar = () => supa().from("parceiro_repasses").select("*").neq("status", "cancelado").order("created_at", { ascending: false }).limit(300).then((r) => setLista(r.data || []));
    useEffect(() => { carregar(); }, []);
    if (!lista || !lista.length) return null;
    const mes = hojeISO().slice(0, 7);
    const aPagar = lista.filter((r) => r.status === "a_pagar");
    const pagosMes = lista.filter((r) => r.status === "pago" && String(r.pago_em || "").slice(0, 7) === mes);
    const grupos = {};
    aPagar.forEach((r) => { const k = r.parceiro_id || r.parceiro_nome; (grupos[k] = grupos[k] || []).push(r); });
    const pagar = async (itens) => {
      if (!window.confirm("Marcar " + itens.length + (itens.length === 1 ? " repasse" : " repasses") + " como pago (" + brl(itens.reduce((a, r) => a + Number(r.valor), 0)) + ")?")) return;
      await supa().from("parceiro_repasses").update({ status: "pago", pago_em: hojeISO() }).in("id", itens.map((r) => r.id));
      carregar();
    };
    const salvarValor = async (r) => {
      const v = numBR(edit.valor);
      if (!v || v <= 0) { setEdit({ ...edit, erro: "Informe um valor maior que zero." }); return; }
      const res = await supa().from("parceiro_repasses").update({ valor: v }).eq("id", r.id);
      if (res.error) { setEdit({ ...edit, erro: "Não consegui salvar. Tente de novo." }); return; }
      setEdit(null); carregar();
    };
    const excluir = async (r) => {
      if (!window.confirm("Excluir este lançamento de " + brl(r.valor) + " (" + (r.aluno_nome || "aluno") + ")? Ele sai do A pagar e dos totais.")) return;
      const res = await supa().from("parceiro_repasses").update({ status: "cancelado" }).eq("id", r.id);
      if (res.error) { setEdit({ ...edit, erro: "Não consegui excluir. Tente de novo." }); return; }
      setEdit(null); carregar();
    };
    const desfazer = async (r) => {
      if (!window.confirm("Desfazer o pagamento de " + brl(r.valor) + "? Ele volta para A pagar.")) return;
      await supa().from("parceiro_repasses").update({ status: "a_pagar", pago_em: null }).eq("id", r.id);
      carregar();
    };
    const linkS = { border: "none", background: "transparent", color: LAR_TXT, fontWeight: 700, fontSize: 12, padding: "2px 0", cursor: "pointer", fontFamily: "inherit" };
    const copiar = (t) => { const m = /^(CPF|CNPJ|E-?mail|Celular|Telefone|Aleat[oó]ria|Chave)\s+(.+)$/i.exec(String(t)); try { navigator.clipboard.writeText(m ? m[2] : String(t)).then(() => { setCopiado(t); setTimeout(() => setCopiado(""), 3000); }).catch(() => {}); } catch (e) {} };
    return h("div", { style: { margin: "18px 0" } },
      h("div", { style: { fontWeight: 800, fontSize: 17, color: ESC, marginBottom: 10 } }, "Repasses a parceiros"),
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10, marginBottom: 12 } },
        h("div", { style: { ...card, margin: 0 } }, h("div", { style: { fontSize: 11.5, color: CINZA, fontWeight: 700 } }, "A pagar"), h("div", { style: { fontSize: 20, fontWeight: 800, color: AMBAR } }, brl(aPagar.reduce((a, r) => a + Number(r.valor), 0)))),
        h("div", { style: { ...card, margin: 0 } }, h("div", { style: { fontSize: 11.5, color: CINZA, fontWeight: 700 } }, "Pago no mês"), h("div", { style: { fontSize: 20, fontWeight: 800, color: VERDE } }, brl(pagosMes.reduce((a, r) => a + Number(r.valor), 0))))),
      Object.values(grupos).map((itens) => {
        const r0 = itens[0], tot = itens.reduce((a, r) => a + Number(r.valor), 0);
        return h("div", { key: r0.parceiro_id || r0.parceiro_nome, style: card },
          h("div", { style: { display: "flex", justifyContent: "space-between", gap: 8 } }, h("div", null, h("div", { style: { fontWeight: 800, fontSize: 14.5 } }, r0.parceiro_nome || "Parceiro"), r0.pix ? h("div", { style: { fontSize: 12, color: CINZA } }, "Pix " + r0.pix) : h("div", { style: { fontSize: 12, color: AMBAR } }, "Sem chave Pix no acordo")), h("b", { style: { fontSize: 15 } }, brl(tot))),
          itens.map((r) => h("div", { key: r.id, style: { fontSize: 13, padding: "7px 0", borderTop: "1px solid #f1f5f9", marginTop: 6 } },
            h("div", { style: { display: "flex", justifyContent: "space-between", gap: 8 } }, h("span", { style: { color: "#334155" } }, (r.aluno_nome || "Aluno") + " · " + (r.descricao || "") + " · " + dataBR(r.created_at)), h("div", { style: { textAlign: "right", whiteSpace: "nowrap" } }, h("b", null, brl(r.valor)), edit && edit.id === r.id ? null : h("div", null, h("button", { type: "button", onClick: () => setEdit({ id: r.id, valor: String(r.valor).replace(".", ",") }), style: linkS }, "Corrigir")))),
            edit && edit.id === r.id ? h("div", { style: { background: "#f8fafc", borderRadius: 10, padding: 10, marginTop: 8 } },
              h("label", { style: lblS }, "Valor correto (R$)", h("input", { inputMode: "decimal", value: edit.valor, onChange: (e) => setEdit({ ...edit, valor: e.target.value, erro: "" }), style: { ...inpS, marginTop: 4 } })),
              edit.erro ? h("div", { style: { fontSize: 12, color: VERM, marginTop: 6 } }, edit.erro) : null,
              h("div", { style: { display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" } },
                h("button", { type: "button", onClick: () => salvarValor(r), style: btn("#fff", LAR, { flex: "1 1 100px", padding: "9px 12px" }) }, "Salvar"),
                h("button", { type: "button", onClick: () => excluir(r), style: btn(VERM, "#fef2f2", { flex: "1 1 100px", padding: "9px 12px" }) }, "Excluir lançamento"),
                h("button", { type: "button", onClick: () => setEdit(null), style: btn(CINZA, "#f1f5f9", { flex: "1 1 100%", padding: "9px 12px" }) }, "Cancelar"))) : null)),
          h("div", { style: { display: "flex", gap: 8, marginTop: 10 } },
            r0.pix ? h("button", { type: "button", onClick: () => copiar(r0.pix), style: btn(LAR_TXT, "#fff4ee", { flex: 1 }) }, copiado === r0.pix ? "Copiado ✓" : "Copiar chave Pix") : null,
            h("button", { type: "button", onClick: () => pagar(itens), style: btn("#fff", LAR, { flex: 1 }) }, "Marcar como pago")));
      }),
      !aPagar.length ? h("div", { style: { ...card, fontSize: 13, color: CINZA, textAlign: "center" } }, "Nenhum repasse pendente.") : null,
      h("button", { type: "button", onClick: () => setVerPagos(!verPagos), style: btn(CINZA, "transparent", { padding: "4px 0", fontSize: 12.5 }) }, verPagos ? "Esconder pagos" : "Ver pagos"),
      verPagos ? lista.filter((r) => r.status === "pago").map((r) => h("div", { key: r.id, style: { display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12.5, padding: "7px 2px", borderTop: "1px solid " + BORDA } }, h("span", null, (r.parceiro_nome || "") + " · " + (r.aluno_nome || "") + " · pago em " + dataBR(r.pago_em)), h("div", { style: { textAlign: "right", whiteSpace: "nowrap" } }, h("b", null, brl(r.valor)), h("div", null, h("button", { type: "button", onClick: () => desfazer(r), style: linkS }, "Desfazer"))))) : null);
  }

  function AlunoPacotes() {
    const [lista, setLista] = useState([]);
    const [form, setForm] = useState(null);
    const [msg, setMsg] = useState("");
    const carregar = () => { const sb = supa(); if (sb && sb.rpc) sb.rpc("rpc_pacote_aluno_listar").then((r) => setLista(r && r.data || [])).catch(() => {}); };
    useEffect(() => { carregar(); }, []);
    const hoje = hojeISO();
    const cards = [];
    lista.forEach((pac) => {
      (pac.consultas || []).some((c) => {
        if (c.status === "realizada" || c.status === "cancelada") return false;
        if (c.data) { if (c.data >= hoje) { cards.push({ pac, c, tipo: "data" }); return true; } return false; }
        const pv = prevista(pac, c);
        if (!pv || somaDias(pv, -7) <= hoje) cards.push({ pac, c, tipo: "agendar" });
        return true;
      });
    });
    if (!cards.length) return null;
    const enviar = async () => {
      if (!form.data) return setMsg("Escolha a data.");
      const r = await supa().rpc("rpc_pacote_aluno_informar", { p_id: form.pac, p_n: form.n, p_data: form.data, p_hora: form.hora || "", p_formato: form.formato });
      if (r && r.data === "ok") { setForm(null); setMsg(""); carregar(); } else setMsg("Confira a data e tente de novo.");
    };
    const quando = (d) => d === hoje ? "Hoje" : d === somaDias(hoje, 1) ? "Amanhã" : dataBR(d);
    return h("div", { style: { display: "flex", flexDirection: "column", gap: 8, margin: "4px 0 10px" } }, cards.map(({ pac, c, tipo }) => {
      const k = pac.id + "-" + c.n, aberto = form && form.k === k;
      const quem = pac.parceiro_nome || "o parceiro";
      if (tipo === "data") return h("div", { key: k, style: { background: "#fff", border: "1.5px solid " + BORDA, borderRadius: 16, padding: 14, display: "flex", gap: 12, alignItems: "center" } },
        h("div", { style: { width: 42, height: 42, borderRadius: 12, background: "#fff4ee", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, h("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: LAR_TXT, strokeWidth: 2, "aria-hidden": "true" }, h("rect", { x: 3, y: 5, width: 18, height: 16, rx: 3 }), h("path", { d: "M3 10h18M8 3v4M16 3v4" }))),
        h("div", { style: { flex: 1, minWidth: 0 } }, h("div", { style: { fontWeight: 800, fontSize: 14.5, color: ESC } }, c.nome + " com " + quem), h("div", { style: { fontSize: 13, color: CINZA } }, quando(c.data) + (c.hora ? " às " + c.hora : "") + " · " + (c.formato || "online"))),
        h("span", { style: { fontSize: 11, fontWeight: 800, borderRadius: 20, padding: "3px 10px", color: c.status === "confirmada" ? VERDE : AMBAR, background: c.status === "confirmada" ? "#dcfce7" : "#fef3c7" } }, c.status === "confirmada" ? "Confirmada" : "Aguardando"));
      const num = wa(pac.parceiro_whatsapp);
      return h("div", { key: k, style: { background: "#fff", border: "1.5px solid #fed7aa", borderRadius: 16, padding: 14 } },
        h("div", { style: { fontSize: 11, fontWeight: 800, color: LAR_TXT, letterSpacing: "0.04em" } }, ("SUA CONSULTA COM " + quem).toUpperCase()),
        h("div", { style: { fontSize: 16, fontWeight: 800, color: ESC, marginTop: 4, lineHeight: 1.3 } }, c.semana ? "Hora de marcar o " + String(c.nome || "retorno").toLowerCase() : "Já agendou a " + String(c.nome || "consulta").toLowerCase() + "?"),
        h("div", { style: { fontSize: 13, color: CINZA, marginTop: 4, lineHeight: 1.45 } }, (pac.produto ? "Faz parte do seu " + nomeProd(pac.produto) + ". " : "") + "Combine o horário direto com " + quem + " e me conte a data aqui."),
        aberto ? h("div", { style: { marginTop: 12 } },
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } },
            h("label", { style: lblS }, "Data", h("input", { type: "date", value: form.data, onChange: (e) => setForm({ ...form, data: e.target.value }), style: { ...inpS, marginTop: 4 } })),
            h("label", { style: lblS }, "Horário", h("input", { type: "time", value: form.hora, onChange: (e) => setForm({ ...form, hora: e.target.value }), style: { ...inpS, marginTop: 4 } }))),
          h("div", { style: { display: "flex", gap: 6, marginTop: 10 } }, h("button", { type: "button", onClick: () => setForm({ ...form, formato: "online" }), style: segBtn(form.formato === "online") }, "Online"), h("button", { type: "button", onClick: () => setForm({ ...form, formato: "presencial" }), style: segBtn(form.formato === "presencial") }, "Presencial")),
          msg ? h("div", { style: { fontSize: 12.5, color: VERM, marginTop: 8 } }, msg) : null,
          h("button", { type: "button", onClick: enviar, style: btn("#fff", LAR, { width: "100%", height: 46, marginTop: 12, fontSize: 14 }) }, "Enviar para o meu personal"),
          h("button", { type: "button", onClick: () => setForm(null), style: btn(CINZA, "transparent", { width: "100%", marginTop: 4 }) }, "Cancelar"))
        : h("div", null,
          num ? h("a", { href: "https://wa.me/" + num + "?text=" + encodeURIComponent("Olá! Sou aluna " + LVMarca.a("do") + LVMarca.primeiro + " (" + (pac.produto ? nomeProd(pac.produto) : "Longevus") + ") e gostaria de agendar a " + String(c.nome || "consulta").toLowerCase() + "."), target: "_blank", rel: "noopener noreferrer", style: { display: "block", marginTop: 12, height: 44, lineHeight: "44px", textAlign: "center", borderRadius: 22, background: "#16a34a", color: "#fff", fontWeight: 800, fontSize: 14, textDecoration: "none" } }, "Chamar " + quem) : null,
          h("button", { type: "button", onClick: () => { setMsg(""); setForm({ k, pac: pac.id, n: c.n, data: "", hora: "", formato: "online" }); }, style: { marginTop: 8, width: "100%", height: 44, borderRadius: 22, border: "1.5px solid " + LAR, background: "#fff", color: LAR_TXT, fontWeight: 800, fontSize: 14, cursor: "pointer", fontFamily: "inherit" } }, "Já agendei, informar data")));
    }));
  }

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
      h(Pacotes, { st }),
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
    const texto = "Olá! Aqui é " + LVMarca.a("o") + LVMarca.nome + ", personal trainer. Compartilho a avaliação de " + (st.name || "nosso aluno") + " para alinharmos o cuidado.\n\n" + link + "\n\nO link é só de leitura" + (c.status === "aguardando" ? " e libera assim que " + (primeiro || "o aluno") + " autorizar no app" : "") + ". No final da página você pode me deixar uma devolutiva.";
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
    if (!lista.length) return h(AlunoPacotes, null);
    const nomes = (it) => (it || []).map((k) => ((ITENS.find((i) => i[0] === k) || [k, k])[1]).toLowerCase()).join(", ");
    return h("div", null, h(AlunoPacotes, null), h("div", { style: { display: "flex", flexDirection: "column", gap: 8, margin: "4px 0 10px" } }, lista.map((c) => c.status === "aguardando" ?
      h("div", { key: c.id, style: { background: "#fff", border: "1.5px solid #fed7aa", borderRadius: 16, padding: 14 } },
        h("div", { style: { fontSize: 11, fontWeight: 800, color: LAR_TXT, letterSpacing: "0.04em" } }, "PEDIDO DE AUTORIZAÇÃO"),
        h("div", { style: { fontSize: 15, fontWeight: 800, color: ESC, marginTop: 4, lineHeight: 1.3 } }, "Seu personal quer compartilhar sua avaliação com " + (c.parceiro_nome || "um parceiro")),
        h("div", { style: { fontSize: 13, color: CINZA, marginTop: 4, lineHeight: 1.45 } }, "Itens: " + nomes(c.itens) + ". O profissional só consegue ver, até " + dataBR(c.expira_em) + ", e você pode parar quando quiser."),
        h("div", { style: { display: "flex", gap: 8, marginTop: 12 } },
          h("button", { type: "button", disabled: ocupado === c.id, onClick: () => responder(c.id, "autorizar"), style: btn("#fff", LAR, { flex: 1, height: 46, fontSize: 14 }) }, "Autorizar"),
          h("button", { type: "button", disabled: ocupado === c.id, onClick: () => responder(c.id, "recusar"), style: btn(CINZA, "#f1f5f9", { flex: 1, height: 46, fontSize: 14 }) }, "Agora não"))) :
      h("div", { key: c.id, style: { background: "#fff", border: "1.5px solid " + BORDA, borderRadius: 14, padding: "10px 12px", display: "flex", alignItems: "center", gap: 10 } },
        h("div", { style: { flex: 1, minWidth: 0, fontSize: 12.5, color: "#334155", lineHeight: 1.4 } }, h("b", null, c.parceiro_nome || "Parceiro"), " vê sua avaliação até " + dataBR(c.expira_em)),
        h("button", { type: "button", disabled: ocupado === c.id, onClick: () => responder(c.id, "revogar"), style: btn(CINZA, "#f1f5f9", { padding: "8px 10px", fontSize: 12 }) }, "Parar")))));
  }

  window.LongevusCompartilhar = { Painel, Aluno, montarSnapshot, adivinharModelo, AcordoEditor, Repasses };
})();
