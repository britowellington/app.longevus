/* Longevus: formalização 2027 (fase 1).
   Dados da empresa (Meu Perfil), quem paga o plano (ficha do aluno › Contrato › Quem paga),
   status da nota em cada entrada do Extrato, tela de emitir nota e relatório do contador.
   Tabelas: professionals.empresa (jsonb), fiscal_tomadores e fiscal_notas (só o professor lê). */
(function () {
  if (window.LongevusFiscal) return;
  const { useState, useEffect } = React;
  const h = React.createElement;

  const COR = { tinta: "#15171C", cinza: "#5E6470", cinza2: "#94A3B8", borda: "#E2E8F0", linha: "#EEF0F3", laranja: "#C2410C", laranjaBg: "#FFF4EC", navy: "#14213D", ok: "#166534", okBg: "#DCFCE7", pend: "#9A3412", pendBg: "#FFEDD5" };
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const EMISSOR_URL = "https://www.nfse.gov.br/EmissorNacional";
  const PADRAO_DESDE = "2027-01-01";

  const pad = (n) => (n < 10 ? "0" : "") + n;
  const hoje = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  const brl = (v) => "R$ " + (Number(v) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dataBR = (iso) => { const p = String(iso || "").split("-"); return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : ""; };
  const mesRef = (iso) => { const p = String(iso || "").split("-"); return p.length >= 2 ? MESES[Number(p[1]) - 1] + "/" + p[0] : ""; };
  const soDig = (v) => String(v || "").replace(/\D/g, "");
  const mascCPF = (v) => { const d = soDig(v).slice(0, 11); return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2"); };
  const mascCNPJ = (v) => { const d = soDig(v).slice(0, 14); return d.replace(/^(\d{2})(\d)/, "$1.$2").replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1/$2").replace(/(\d{4})(\d)/, "$1-$2"); };
  const mascCEP = (v) => { const d = soDig(v).slice(0, 8); return d.length > 5 ? d.slice(0, 5) + "-" + d.slice(5) : d; };
  const mascFone = (v) => { const d = soDig(v).slice(0, 11); if (d.length <= 2) return d; if (d.length <= 7) return "(" + d.slice(0, 2) + ") " + d.slice(2); return "(" + d.slice(0, 2) + ") " + d.slice(2, d.length - 4) + "-" + d.slice(-4); };
  const waLink = (fone, txt) => { let d = soDig(fone); if (d && d.length <= 11) d = "55" + d; return "https://wa.me/" + d + "?text=" + encodeURIComponent(txt); };
  const abrirUrl = (url) => { const a = document.createElement("a"); a.href = url; a.target = "_blank"; a.rel = "noopener"; document.body.appendChild(a); a.click(); a.remove(); };
  const copiar = async (txt) => {
    try { await navigator.clipboard.writeText(txt); return true; } catch (e) {
      try { const t = document.createElement("textarea"); t.value = txt; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); return true; } catch (e2) { return false; }
    }
  };
  const authHeaders = async () => (typeof DB !== "undefined" ? DB.authHeaders() : {});
  const supaUrl = () => (typeof SUPA_URL !== "undefined" ? SUPA_URL : "");

  /* ---------- store ---------- */
  const store = {
    st: { empresa: {}, perfil: {}, tomadores: {}, notas: {}, convites: {}, carregado: false, semBanco: false },
    ouvintes: new Set(),
    DB: null,
    carregando: false,
    set(parcial) { this.st = { ...this.st, ...parcial }; this.ouvintes.forEach((f) => f(this.st)); },
    async carregar(db) {
      this.DB = db || (typeof DB !== "undefined" ? DB : null);
      if (this.carregando || this.st.carregado || !this.DB) return;
      this.carregando = true;
      let empresa = {}, perfil = {};
      try {
        const { data } = await supa.auth.getSession();
        const uid = data?.session?.user?.id;
        if (uid) {
          const r = await fetch(supaUrl() + "/rest/v1/professionals?select=nome,whatsapp,cref,especializacao,empresa&id=eq." + uid, { headers: await authHeaders() });
          const rows = r.ok ? await r.json() : [];
          const p = rows?.[0] || {};
          empresa = p.empresa || {};
          perfil = { nome: p.nome || "", whatsapp: p.whatsapp || "", cref: p.cref || "", especializacao: p.especializacao || "" };
        }
      } catch (e) {}
      const [t, n, cv] = await Promise.all([this.DB.load("fiscal_tomadores"), this.DB.load("fiscal_notas"), this.carregarConvites()]);
      const porId = (lista, campo) => { const m = {}; (lista || []).forEach((x) => { if (x && x[campo]) m[x[campo]] = x; }); return m; };
      this.set({ empresa, perfil, tomadores: porId(t, "studentId"), notas: porId(n, "id"), convites: cv, carregado: true, semBanco: t === null || n === null });
      this.carregando = false;
    },
    async carregarConvites() {
      try {
        const r = await fetch(supaUrl() + "/rest/v1/fiscal_convites?select=token,student_id,created_at,expires_at,used_at&origem=eq.link&order=created_at.desc", { headers: await authHeaders() });
        const rows = r.ok ? await r.json() : [];
        const m = {};
        rows.forEach((c) => { if (!m[c.student_id]) m[c.student_id] = c; });
        return m;
      } catch (e) { return {}; }
    },
    async criarConvite(studentId) {
      const r = await fetch(supaUrl() + "/rest/v1/fiscal_convites", { method: "POST", headers: { ...(await authHeaders()), Prefer: "return=representation" }, body: JSON.stringify({ student_id: studentId }) });
      if (!r.ok) return null;
      const rows = await r.json();
      const c = rows && rows[0];
      if (c) this.set({ convites: { ...this.st.convites, [studentId]: c } });
      return c || null;
    },
    async recarregarTomadores() {
      const t = await this.DB.load("fiscal_tomadores");
      if (!t) return;
      const m = {}; t.forEach((x) => { if (x && x.studentId) m[x.studentId] = x; });
      this.set({ tomadores: m, convites: await this.carregarConvites() });
    },
    async salvarEmpresa(empresa) {
      const { data } = await supa.auth.getSession();
      const uid = data?.session?.user?.id;
      if (!uid) return false;
      const r = await fetch(supaUrl() + "/rest/v1/professionals?id=eq." + uid, { method: "PATCH", headers: { ...(await authHeaders()), Prefer: "return=minimal" }, body: JSON.stringify({ empresa }) });
      if (r.ok) this.set({ empresa });
      return r.ok;
    },
    async salvarTomador(studentId, dados) {
      const item = { ...dados, studentId, atualizadoEm: new Date().toISOString() };
      const ok = await this.DB.save("fiscal_tomadores", studentId, item, studentId);
      if (ok) this.set({ tomadores: { ...this.st.tomadores, [studentId]: item } });
      return ok;
    },
    async salvarNota(nota) {
      const item = { ...nota, atualizadoEm: new Date().toISOString() };
      const ok = await this.DB.save("fiscal_notas", item.id, item, item.studentId || undefined);
      if (ok) this.set({ notas: { ...this.st.notas, [item.id]: item } });
      return ok;
    },
    async removerNota(id) {
      const ok = await this.DB.remove("fiscal_notas", id);
      if (ok) { const n = { ...this.st.notas }; delete n[id]; this.set({ notas: n }); }
      return ok;
    }
  };
  const useFiscal = (db) => {
    const [st, setSt] = useState(store.st);
    useEffect(() => { store.ouvintes.add(setSt); store.carregar(db); return () => store.ouvintes.delete(setSt); }, []);
    return st;
  };

  /* ---------- regras ---------- */
  // status: "emitida" | "dispensada" | "pendente" | "contador" | null (antes da empresa existir)
  const statusNota = (st, m) => {
    if (!m || m.tipo !== "e") return null;
    const n = st.notas[m.id];
    if (n && n.status) return n.status;
    if (!st.empresa?.cnpj) return null;
    if (m.data < (st.empresa.notasDesde || PADRAO_DESDE)) return null;
    if (m.cat === "Achadinhos") return "contador";
    return "pendente";
  };
  const ROTULO = {
    emitida: (n) => ["NFS-e" + (n?.numero ? " nº " + n.numero : " emitida"), COR.okBg, COR.ok],
    dispensada: () => ["Sem nota", "#EEF0F4", "#3A445C"],
    pendente: () => ["Nota pendente", COR.pendBg, COR.pend],
    contador: () => ["Conferir com o contador", "#EEF0F4", "#3A445C"]
  };
  const tagNota = (st, m) => {
    const s = statusNota(st, m);
    if (!s) return null;
    const r = ROTULO[s](st.notas[m.id]);
    return h("span", { key: "nota", style: { fontSize: 10, fontWeight: 800, padding: "2px 6px", borderRadius: 6, background: r[1], color: r[2] } }, r[0]);
  };
  const tomadorDe = (st, studentId, students) => {
    const al = (students || []).find((s) => s.id === studentId);
    const t = st.tomadores[studentId];
    if (!t) return { falta: true, aluno: al };
    if (t.quem === "aluno") return { ...t, nome: al?.name || "", email: t.email || al?.email || "", whatsapp: al?.whatsapp || al?.phone || "", aluno: al };
    return { ...t, aluno: al };
  };

  /* ---------- link para o aluno preencher ---------- */
  const linkConvite = (token, pagador) => new URL("dados-fiscais.html?t=" + token + (pagador ? "&p=1" : ""), location.href).href;
  const temDados = (st, id) => { const t = st.tomadores[id]; return !!(t && soDig(t.cpf).length === 11); };
  const situacao = (st, id) => {
    const t = st.tomadores[id];
    if (temDados(st, id)) return { tipo: "ok", txt: (t.origem === "link" && t.recebidoEm ? "Recebido pelo link em " + dataBR(String(t.recebidoEm).slice(0, 10)) : "Dados completos") + (t.aceiteResponsavelEm ? ". Aceite de responsável financeiro em " + dataBR(String(t.aceiteResponsavelEm).slice(0, 10)) + "." : t.quem === "outro" ? ". Sem aceite de quem paga: envie o link para ela confirmar." : "") };
    const c = st.convites[id];
    if (c && !c.used_at && new Date(c.expires_at) > new Date()) return { tipo: "enviado", txt: "Link enviado em " + dataBR(String(c.created_at).slice(0, 10)) + " · vale até " + dataBR(String(c.expires_at).slice(0, 10)) };
    if (c && !c.used_at) return { tipo: "vencido", txt: "Link vencido, envie outro" };
    return { tipo: "nada", txt: "Ainda sem dados" };
  };
  const enviarLink = async (aluno, destino) => {
    const janela = window.open("about:blank", "_blank");
    const c = await store.criarConvite(aluno.id);
    if (!c) { if (janela) janela.close(); window.alert("Não foi possível criar o link. Tente de novo."); return false; }
    const nomeAluno = String(aluno.name || "").trim().split(" ")[0];
    const paraPagador = !!(destino && destino.fone);
    const nome = paraPagador ? String(destino.nome || "").trim().split(" ")[0] : nomeAluno;
    const prof = String(store.st.perfil?.nome || "").trim().split(" ")[0];
    const corpo = paraPagador
      ? "Como conversamos, a partir de janeiro as mensalidades terão nota fiscal. Preencha aqui os seus dados para a nota do plano " + (nomeAluno ? "de " + nomeAluno : "") + ", leva 1 minuto:"
      : "Como conversamos, a partir de janeiro as mensalidades terão nota fiscal. Preencha aqui os dados de quem paga o plano, leva 1 minuto:";
    const txt = "Olá" + (nome ? ", " + nome : "") + "! " + corpo + "\n\n" + linkConvite(c.token, paraPagador) + "\n\nO link é exclusivo e vale por 30 dias." + (prof ? " Qualquer dúvida, é só me chamar. " + prof : "");
    const url = waLink(paraPagador ? destino.fone : (aluno.whatsapp || aluno.phone || ""), txt);
    if (janela) janela.location.href = url; else location.href = url;
    return true;
  };
  const corSit = { ok: [COR.okBg, COR.ok], enviado: ["#DBEAFE", "#1E40AF"], vencido: [COR.pendBg, COR.pend], nada: ["#EEF0F4", "#3A445C"] };

  /* ---------- peças ---------- */
  const cartao = (extra) => ({ background: "#fff", border: "1px solid " + COR.borda, borderRadius: 18, padding: 16, marginBottom: 12, ...(extra || {}) });
  const rotulo = { fontSize: 12, fontWeight: 700, color: "#475569", display: "block", marginBottom: 5 };
  const campoSt = { width: "100%", boxSizing: "border-box", height: 46, padding: "0 12px", borderRadius: 10, border: "1.5px solid " + COR.borda, fontSize: 15, fontFamily: "inherit", background: "#fff", color: COR.tinta };
  const campo = (label, valor, onChange, extra) => h("label", { style: { display: "block", marginBottom: 12, minWidth: 0 } },
    h("span", { style: rotulo }, label),
    h("input", { value: valor || "", onChange: (e) => onChange(e.target.value), style: campoSt, ...(extra || {}) }));
  const dupla = (a, b) => h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } }, a, b);
  const secTitulo = (txt) => h("div", { style: { fontSize: 11, fontWeight: 800, color: COR.cinza, textTransform: "uppercase", letterSpacing: "0.07em", margin: "6px 0 10px" } }, txt);
  const botao = (txt, onClick, tipo, extra) => h("button", { type: "button", onClick, disabled: extra?.disabled, style: { height: 48, width: "100%", borderRadius: 12, fontSize: 15, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", border: tipo === "linha" ? "1.5px solid " + COR.navy : "none", background: tipo === "linha" ? "#fff" : tipo === "navy" ? COR.navy : tipo === "ok" ? COR.ok : COR.laranja, color: tipo === "linha" ? COR.navy : "#fff", opacity: extra?.disabled ? 0.6 : 1 } }, txt);
  const icone = (d, tam, cor) => h("svg", { width: tam || 18, height: tam || 18, viewBox: "0 0 24 24", fill: "none", stroke: cor || "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, h("path", { d }));
  const avisoBox = (txt) => h("div", { style: { display: "flex", gap: 10, alignItems: "flex-start", background: COR.laranjaBg, borderRadius: 10, padding: 12, marginBottom: 12 } },
    h("span", { style: { flexShrink: 0, marginTop: 1 } }, icone("M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM12 8v5M12 16.5v.5", 18, COR.laranja)),
    h("div", { style: { fontSize: 13, lineHeight: 1.45, color: "#7C2D12" } }, txt));

  /* ---------- 1. Dados da empresa (Meu Perfil) ---------- */
  const DadosEmpresa = () => {
    const st = useFiscal();
    const [aberto, setAberto] = useState(false);
    const [f, setF] = useState(null);
    const [msg, setMsg] = useState("");
    const [salvando, setSalvando] = useState(false);
    const e = st.empresa || {};
    const editar = () => { setF({ regime: "Simples Nacional", notasDesde: PADRAO_DESDE, ...e }); setAberto(true); setMsg(""); };
    const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
    const salvar = async () => {
      setSalvando(true);
      const ok = await store.salvarEmpresa({ ...f, cnpj: mascCNPJ(f.cnpj) });
      setSalvando(false);
      if (ok) { setAberto(false); setMsg("Dados da empresa salvos."); } else setMsg("Não foi possível salvar. Tente de novo.");
    };
    const perfil = st.perfil || {};
    const cabeca = h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 } },
      h("div", null, h("div", { style: { fontWeight: 800, fontSize: 16 } }, "Dados da empresa"),
        h("div", { style: { fontSize: 12, color: COR.cinza, marginTop: 2 } }, "Usados nos contratos, nas notas e no relatório do contador.")),
      !aberto ? h("button", { type: "button", onClick: editar, style: { flexShrink: 0, height: 40, padding: "0 14px", borderRadius: 10, border: "1.5px solid " + COR.borda, background: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" } }, e.cnpj ? "Editar" : "Preencher") : null);
    if (!aberto) {
      return h("div", { style: cartao({ marginTop: 16 }) }, cabeca,
        e.cnpj ? h("div", { style: { fontSize: 14, lineHeight: 1.6 } },
          h("div", { style: { fontWeight: 700 } }, e.razaoSocial || e.nomeFantasia || "Empresa"),
          h("div", { style: { color: COR.cinza } }, "CNPJ " + e.cnpj + (e.regime ? " · " + e.regime : "")),
          h("div", { style: { color: COR.cinza } }, "Notas a partir de " + dataBR(e.notasDesde || PADRAO_DESDE)),
          e.contadorNome ? h("div", { style: { color: COR.cinza } }, "Contador: " + e.contadorNome) : null)
          : h("div", { style: { fontSize: 13, color: COR.cinza } }, "Ainda sem CNPJ. Enquanto estiver vazio, o app não cobra notas no Financeiro."),
        msg ? h("div", { style: { fontSize: 12, color: COR.ok, marginTop: 8 } }, msg) : null);
    }
    return h("div", { style: cartao({ marginTop: 16 }) }, cabeca,
      secTitulo("Empresa"),
      campo("Razão social", f.razaoSocial, set("razaoSocial")),
      campo("Nome fantasia", f.nomeFantasia, set("nomeFantasia"), { placeholder: "Longevus" }),
      dupla(campo("CNPJ", f.cnpj, (v) => set("cnpj")(mascCNPJ(v)), { inputMode: "numeric", placeholder: "00.000.000/0001-00" }), campo("Inscrição municipal", f.inscricaoMunicipal, set("inscricaoMunicipal"), { inputMode: "numeric" })),
      campo("Endereço da empresa", f.endereco, set("endereco"), { placeholder: "Rua, nº, bairro" }),
      campo("Cidade/UF", f.cidadeUf, set("cidadeUf"), { placeholder: "São Bernardo do Campo/SP" }),
      secTitulo("Tributação"),
      h("label", { style: { display: "block", marginBottom: 12 } }, h("span", { style: rotulo }, "Regime tributário"),
        h("select", { value: f.regime || "", onChange: (ev) => set("regime")(ev.target.value), style: campoSt }, ["Simples Nacional", "Lucro Presumido", "MEI"].map((o) => h("option", { key: o, value: o }, o)))),
      campo("Código do serviço (do contador)", f.servicoCodigo, set("servicoCodigo")),
      campo("Descrição padrão do serviço", f.servicoDescricao, set("servicoDescricao"), { placeholder: "Treinamento personalizado" }),
      campo("Cobrar notas a partir de", f.notasDesde, set("notasDesde"), { type: "date" }),
      avisoBox("Código do serviço e anexo do Simples vêm do contador. O app só guarda e repete em cada nota."),
      secTitulo("Responsável técnico"),
      h("div", { style: { fontSize: 14, marginBottom: 14, lineHeight: 1.5 } }, h("div", { style: { fontWeight: 700 } }, perfil.nome || "—"), h("div", { style: { color: COR.cinza } }, [perfil.cref ? "CREF " + perfil.cref : "", perfil.especializacao].filter(Boolean).join(" · "))),
      secTitulo("Contador"),
      campo("Nome ou escritório", f.contadorNome, set("contadorNome")),
      dupla(campo("WhatsApp", f.contadorWhats, (v) => set("contadorWhats")(mascFone(v)), { inputMode: "tel" }), campo("E-mail", f.contadorEmail, set("contadorEmail"), { type: "email" })),
      msg ? h("div", { style: { fontSize: 12, color: "#dc2626", marginBottom: 10 } }, msg) : null,
      h("div", { style: { display: "grid", gridTemplateColumns: "1fr 2fr", gap: 8 } },
        botao("Cancelar", () => setAberto(false), "linha"),
        botao(salvando ? "Salvando..." : "Salvar dados da empresa", salvar, null, { disabled: salvando })));
  };

  /* ---------- 2. Quem paga (ficha do aluno) ---------- */
  // busca pelo nome de quem paga ou do aluno; a lista só aparece depois de digitar
  const semAcento = (v) => String(v || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const BuscaPagador = (p) => {
    const [q, setQ] = useState("");
    const [usado, setUsado] = useState("");
    const t = semAcento(q);
    const achados = t.length < 2 ? [] : p.fontes.filter((x) => [x.nomePag].concat(x.alunos).some((n) => semAcento(n).indexOf(t) >= 0)).slice(0, 8);
    return h("div", { style: cartao() },
      h("label", { style: { display: "block" } },
        h("span", { style: { display: "block", fontSize: 15, fontWeight: 800 } }, "Quem paga já paga outro plano?"),
        h("span", { style: { display: "block", fontSize: 13, color: COR.cinza, lineHeight: 1.45, margin: "4px 0 10px" } }, "Procure pelo nome para copiar os dados."),
        h("input", { type: "search", value: q, onChange: (e) => { setQ(e.target.value); setUsado(""); }, placeholder: "Nome de quem paga ou do aluno", autoComplete: "off", style: campoSt })),
      t.length >= 2 && !achados.length ? h("div", { role: "status", style: { fontSize: 13, color: COR.cinza, lineHeight: 1.45, marginTop: 10 } }, "Ninguém com esse nome tem os dados fiscais completos.") : null,
      achados.map((x, i) => h("button", { key: x.aluno.id, type: "button", onClick: () => { p.onEscolher(x); setUsado(x.nomePag); setQ(""); }, style: { display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: 56, padding: "8px 2px", marginTop: i ? 0 : 6, border: "none", borderTop: i ? "1px solid " + COR.linha : "none", background: "none", textAlign: "left", cursor: "pointer", fontFamily: "inherit", color: COR.tinta } },
        h("span", { style: { flex: 1, minWidth: 0 } },
          h("span", { style: { display: "block", fontSize: 15, fontWeight: 700 } }, x.nomePag),
          h("span", { style: { display: "block", fontSize: 12, color: COR.cinza, marginTop: 1 } }, x.t.quem === "aluno" && x.alunos.length === 1 ? "Paga o próprio plano" : "Paga o plano de " + x.alunos.map((n) => String(n || "").trim().split(" ")[0]).join(" e "))),
        h("span", { style: { fontSize: 13, fontWeight: 800, color: COR.laranja, flexShrink: 0 } }, "Usar"))),
      usado ? h("div", { role: "status", style: { fontSize: 13, fontWeight: 700, color: COR.ok, lineHeight: 1.45, marginTop: 10 } }, "Dados de " + usado + " copiados. Confira o parentesco e salve.") : null);
  };
  const Responsavel = (p) => {
    const st = useFiscal(p.DB);
    const al = p.st || {};
    const salvo = st.tomadores[al.id];
    const [f, setF] = useState(null);
    const [msg, setMsg] = useState("");
    const [salvando, setSalvando] = useState(false);
    useEffect(() => { if (st.carregado && !f) setF(salvo || { quem: al.responsibleName ? "outro" : "aluno", nome: al.responsibleName || "", whatsapp: al.responsiblePhone || "" }); }, [st.carregado]);
    if (!f) return h("div", { style: { padding: 20, color: COR.cinza2, fontSize: 13 } }, "Carregando...");
    const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
    const buscarCep = async (v) => {
      const cep = mascCEP(v);
      set("cep")(cep);
      if (soDig(cep).length !== 8) return;
      try {
        const r = await fetch("https://viacep.com.br/ws/" + soDig(cep) + "/json/");
        const j = await r.json();
        if (!j.erro) setF((x) => ({ ...x, cidade: j.localidade + "/" + j.uf, endereco: x.endereco || [j.logradouro, j.bairro].filter(Boolean).join(", ") }));
      } catch (e) {}
    };
    const salvar = async () => {
      setSalvando(true);
      const ok = await store.salvarTomador(al.id, f);
      setSalvando(false);
      setMsg(ok ? "Salvo." : "Não foi possível salvar. Tente de novo.");
    };
    const outro = f.quem === "outro";
    const fontes = [];
    (p.students || []).forEach((s) => {
      if (s.id === al.id) return;
      const t = st.tomadores[s.id];
      if (!t || soDig(t.cpf).length !== 11) return;
      const nomePag = t.quem === "aluno" ? s.name : t.nome;
      if (!nomePag) return;
      const ja = fontes.find((x) => soDig(x.t.cpf) === soDig(t.cpf));
      if (ja) { ja.alunos.push(s.name); return; }
      fontes.push({ nomePag, aluno: s, t, alunos: [s.name] });
    });
    const copiarDe = (x) => {
      const t = x.t;
      setF((y) => ({ ...y, quem: "outro", nome: x.nomePag, cpf: t.cpf || "", email: t.email || (t.quem === "aluno" ? x.aluno.email || "" : ""), whatsapp: t.quem === "aluno" ? mascFone(x.aluno.whatsapp || x.aluno.phone || "") : t.whatsapp || "", cep: t.cep || "", cidade: t.cidade || "", endereco: t.endereco || "", rua: t.rua || "", numero: t.numero || "", complemento: t.complemento || "", bairro: t.bairro || "", copiadoDe: x.aluno.id }));
      setMsg("Dados de " + String(x.nomePag).split(" ")[0] + " copiados. Confira o parentesco e salve.");
    };
    const opcao = (v, txt) => h("button", { type: "button", onClick: () => set("quem")(v), "aria-pressed": f.quem === v, style: { height: 52, borderRadius: 12, fontSize: 15, fontFamily: "inherit", cursor: "pointer", border: f.quem === v ? "2px solid " + COR.laranja : "1.5px solid " + COR.borda, background: f.quem === v ? COR.laranjaBg : "#fff", color: f.quem === v ? "#9A3412" : "#3A445C", fontWeight: f.quem === v ? 800 : 600 } }, txt);
    const sit = situacao(st, al.id);
    return h("div", null,
      st.semBanco ? avisoBox("As tabelas fiscais ainda não existem no banco.") : null,
      h(CardLink, { aluno: al, sit, onRecebido: (t) => setF({ ...t }) }),
      h("div", { style: cartao() },
        h("div", { style: { fontWeight: 800, fontSize: 16 } }, "Quem paga o plano?"),
        h("div", { style: { fontSize: 13, color: COR.cinza, lineHeight: 1.45, margin: "4px 0 12px" } }, "A nota fiscal e o contrato saem no nome de quem paga. O aluno continua sendo quem treina."),
        h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } }, opcao("aluno", "O próprio aluno"), opcao("outro", "Outra pessoa"))),
      fontes.length ? h(BuscaPagador, { fontes, onEscolher: copiarDe }) : null,
      outro ? h("div", { style: cartao() },
        secTitulo("Responsável financeiro"),
        campo("Nome completo", f.nome, set("nome")),
        dupla(h("label", { style: { display: "block", marginBottom: 12, minWidth: 0 } }, h("span", { style: rotulo }, "Parentesco"),
          h("select", { value: f.parentesco || "", onChange: (ev) => set("parentesco")(ev.target.value), style: campoSt }, ["", "Filha", "Filho", "Cônjuge", "Neta", "Neto", "Outro"].map((o) => h("option", { key: o, value: o }, o || "Escolha")))),
          campo("CPF", f.cpf, (v) => set("cpf")(mascCPF(v)), { inputMode: "numeric", placeholder: "000.000.000-00" })),
        dupla(campo("WhatsApp", f.whatsapp, (v) => set("whatsapp")(mascFone(v)), { inputMode: "tel" }), campo("E-mail para a nota", f.email, set("email"), { type: "email" }))) : null,
      h("div", { style: cartao() },
        secTitulo(outro ? "Endereço do responsável" : "Dados do aluno para a nota"),
        !outro ? dupla(campo("CPF do aluno", f.cpf, (v) => set("cpf")(mascCPF(v)), { inputMode: "numeric", placeholder: "000.000.000-00" }), campo("E-mail para a nota", f.email || al.email, set("email"), { type: "email" })) : null,
        h("div", { style: { display: "grid", gridTemplateColumns: "130px 1fr", gap: 10 } },
          campo("CEP", f.cep, buscarCep, { inputMode: "numeric", placeholder: "09700-000" }),
          campo("Cidade/UF", f.cidade, set("cidade"))),
        campo("Endereço", f.endereco, set("endereco"), { placeholder: "Rua, nº, complemento" }),
        h("div", { style: { fontSize: 12, color: COR.cinza } }, "O CEP preenche cidade e rua sozinho.")),
      h("div", { style: { display: "flex", gap: 10, alignItems: "flex-start", padding: "0 4px", marginBottom: 12 } },
        h("span", { style: { flexShrink: 0 } }, icone("M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3", 18, "#3A445C")),
        h("div", { style: { fontSize: 12, lineHeight: 1.45, color: "#3A445C" } }, "CPF e endereço ficam só no seu painel. O aluno não vê esses dados no app dele.")),
      msg ? h("div", { style: { fontSize: 13, color: msg.indexOf("Não") === 0 ? "#dc2626" : COR.ok, marginBottom: 8, textAlign: "center", fontWeight: 700 } }, msg) : null,
      botao(salvando ? "Salvando..." : "Salvar", salvar, null, { disabled: salvando }));
  };

  const CardLink = (p) => {
    const st = useFiscal();
    const [enviando, setEnviando] = useState(false);
    const [atualizando, setAtualizando] = useState(false);
    const t0 = st.tomadores[p.aluno.id] || {};
    const [para, setPara] = useState(t0.quem === "outro" || p.aluno.responsiblePhone ? "pagador" : "aluno");
    const [dest, setDest] = useState({ nome: t0.quem === "outro" ? t0.nome || "" : p.aluno.responsibleName || "", fone: mascFone(t0.quem === "outro" ? t0.whatsapp || "" : p.aluno.responsiblePhone || "") });
    const sit = p.sit;
    const tAtual = st.tomadores[p.aluno.id] || {};
    const precisaAceite = sit.tipo === "ok" && tAtual.quem === "outro" && !tAtual.aceiteResponsavelEm;
    const mostraEnvio = sit.tipo !== "ok" || precisaAceite;
    const cor = corSit[sit.tipo];
    const foneAluno = p.aluno.whatsapp || p.aluno.phone || "";
    const enviar = async () => {
      if (para === "pagador" && soDig(dest.fone).length < 10) { window.alert("Informe o WhatsApp de quem paga."); return; }
      setEnviando(true); await enviarLink(p.aluno, para === "pagador" ? dest : null); setEnviando(false);
    };
    const opPara = (v, txt) => h("button", { type: "button", onClick: () => setPara(v), "aria-pressed": para === v, style: { height: 44, borderRadius: 10, fontSize: 13, fontFamily: "inherit", cursor: "pointer", border: para === v ? "2px solid " + COR.laranja : "1.5px solid " + COR.borda, background: para === v ? COR.laranjaBg : "#fff", color: para === v ? "#9A3412" : "#3A445C", fontWeight: para === v ? 800 : 600 } }, txt);
    const atualizar = async () => { setAtualizando(true); await store.recarregarTomadores(); setAtualizando(false); const t = store.st.tomadores[p.aluno.id]; if (t && p.onRecebido) p.onRecebido(t); };
    return h("div", { style: cartao() },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 } },
        h("div", null,
          h("div", { style: { fontWeight: 800, fontSize: 15 } }, "Pedir os dados pelo link"),
          h("div", { style: { fontSize: 12, color: COR.cinza, lineHeight: 1.45, marginTop: 3 } }, "O aluno ou quem paga preenche sozinho. Os dados caem aqui.")),
        h("span", { style: { flexShrink: 0, fontSize: 11, fontWeight: 800, padding: "3px 8px", borderRadius: 8, background: cor[0], color: cor[1] } }, sit.tipo === "ok" ? "Recebido" : sit.tipo === "enviado" ? "Aguardando" : sit.tipo === "vencido" ? "Vencido" : "Pendente")),
      h("div", { style: { fontSize: 13, color: "#3A445C", margin: "10px 0 12px" } }, sit.txt),
      !mostraEnvio ? null : h("div", { style: { marginBottom: 12 } },
        h("span", { style: rotulo }, "Enviar para"),
        h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 } }, opPara("aluno", "WhatsApp do aluno"), opPara("pagador", "Quem paga")),
        para === "aluno" ? h("div", { style: { fontSize: 12, color: COR.cinza, marginTop: 8 } }, foneAluno ? "Vai para " + mascFone(foneAluno) : "Este aluno não tem WhatsApp cadastrado.") :
          h("div", { style: { marginTop: 10 } }, dupla(campo("Nome de quem paga", dest.nome, (v) => setDest({ ...dest, nome: v }), { placeholder: "Ex.: Fernanda" }), campo("WhatsApp", dest.fone, (v) => setDest({ ...dest, fone: mascFone(v) }), { inputMode: "tel" })))),
      !mostraEnvio ? null : h("div", { style: { display: "grid", gridTemplateColumns: sit.tipo === "enviado" ? "1fr 1fr" : "1fr", gap: 8 } },
        botao(enviando ? "Abrindo..." : precisaAceite ? "Pedir o aceite de quem paga" : sit.tipo === "nada" ? "Enviar link pelo WhatsApp" : "Reenviar link", enviar, sit.tipo === "enviado" ? "linha" : null, { disabled: enviando }),
        sit.tipo === "enviado" ? botao(atualizando ? "Buscando..." : "Ver se respondeu", atualizar, "navy", { disabled: atualizando }) : null));
  };

  /* ---------- Progresso da coleta (Financeiro) ---------- */
  // mesma regra do card no app do aluno (rpc_fiscal_aluno_convite): VIP e cortesia não têm nota
  const pagaPlano = (s) => { const b = s.billing || {}; return String(b.ativo) === "true" && String(b.cortesia) !== "true" && !/^vip/i.test(String(b.plano || "").trim()); };
  const ProgressoDados = (p) => {
    const st = useFiscal();
    const [aberto, setAberto] = useState(false);
    const [env, setEnv] = useState("");
    if (!st.carregado) return null;
    const ativos = (p.students || []).filter((s) => s.status !== "inativo" && pagaPlano(s));
    const faltam = ativos.filter((s) => !temDados(st, s.id));
    if (!ativos.length || !faltam.length) return null;
    const feitos = ativos.length - faltam.length;
    return h("div", { style: cartao({ padding: 14 }) },
      h("button", { type: "button", onClick: () => setAberto(!aberto), "aria-expanded": aberto, style: { display: "flex", alignItems: "center", gap: 12, width: "100%", border: "none", background: "none", padding: 0, textAlign: "left", cursor: "pointer", fontFamily: "inherit", color: COR.tinta } },
        h("span", { style: { flex: 1 } },
          h("span", { style: { display: "block", fontSize: 15, fontWeight: 800 } }, "Dados fiscais: " + feitos + " de " + ativos.length + " alunos"),
          h("span", { style: { display: "block", height: 6, borderRadius: 3, background: COR.linha, marginTop: 8, overflow: "hidden" } },
            h("span", { style: { display: "block", height: 6, width: Math.round((feitos / ativos.length) * 100) + "%", background: COR.ok } }))),
        h("span", { style: { fontSize: 12, fontWeight: 700, color: COR.laranja, flexShrink: 0 } }, aberto ? "Fechar" : "Ver quem falta")),
      aberto ? h("div", { style: { marginTop: 12 } }, faltam.map((s) => {
        const sit = situacao(st, s.id); const cor = corSit[sit.tipo];
        return h("div", { key: s.id, style: { display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderTop: "1px solid " + COR.linha } },
          h("div", { style: { flex: 1, minWidth: 0 } },
            h("div", { style: { fontSize: 14, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, s.name),
            h("span", { style: { display: "inline-block", marginTop: 3, fontSize: 11, fontWeight: 700, padding: "2px 6px", borderRadius: 6, background: cor[0], color: cor[1] } }, sit.tipo === "nada" ? "Sem link" : sit.txt)),
          h("button", { type: "button", disabled: env === s.id, onClick: async () => { setEnv(s.id); await enviarLink(s); setEnv(""); }, style: { flexShrink: 0, height: 40, padding: "0 12px", borderRadius: 10, border: "none", background: sit.tipo === "enviado" ? COR.linha : COR.laranja, color: sit.tipo === "enviado" ? COR.tinta : "#fff", fontWeight: 800, fontSize: 13, cursor: "pointer", fontFamily: "inherit" } }, sit.tipo === "enviado" ? "Reenviar" : "Enviar link"));
      }),
      h("button", { type: "button", onClick: () => store.recarregarTomadores(), style: { marginTop: 6, width: "100%", height: 40, border: "none", background: "none", color: COR.cinza, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, "Atualizar respostas")) : null);
  };

  /* ---------- 3. Emitir nota ---------- */
  const canal = { abrir: null };
  const abrirNota = (m) => { if (canal.abrir) canal.abrir(m); };

  const textoNota = (st, m, tom) => {
    const e = st.empresa || {};
    const aluno = tom.aluno?.name || m.titulo;
    const desc = (e.servicoDescricao || "Treinamento personalizado") + (e.nomeFantasia ? " · " + e.nomeFantasia : "") + ". Aluno(a): " + aluno + ". Referente a " + mesRef(m.data) + ".";
    return { desc, linhas: [
      "Tomador: " + (tom.nome || "[cadastrar quem paga]"),
      "CPF: " + (tom.cpf || "[CPF]"),
      tom.email ? "E-mail: " + tom.email : null,
      (tom.endereco || tom.cidade) ? "Endereço: " + [tom.endereco, tom.cep, tom.cidade].filter(Boolean).join(" · ") : null,
      e.servicoCodigo ? "Código do serviço: " + e.servicoCodigo : null,
      "Descrição: " + desc,
      "Valor: " + brl(m.valor),
      "Recebido em: " + dataBR(m.data)
    ].filter(Boolean).join("\n") };
  };

  const Modal = (p) => {
    const st = useFiscal();
    const [m, setM] = useState(null);
    const [f, setF] = useState({});
    const [copiado, setCopiado] = useState(false);
    const [avisar, setAvisar] = useState(true);
    const [salvando, setSalvando] = useState(false);
    useEffect(() => {
      canal.abrir = (x) => { const n = store.st.notas[x.id] || {}; setM(x); setF({ numero: n.numero || "", dataEmissao: n.dataEmissao || hoje(), link: n.link || "" }); setCopiado(false); };
      return () => { canal.abrir = null; };
    }, []);
    if (!m) return null;
    const fechar = () => setM(null);
    const tom = m.studentId ? tomadorDe(st, m.studentId, p.students) : { nome: "", aluno: null };
    const nota = st.notas[m.id];
    const status = statusNota(st, m);
    const { linhas } = textoNota(st, m, tom);
    const gravar = async (novoStatus) => {
      setSalvando(true);
      const ok = await store.salvarNota({ id: m.id, studentId: m.studentId || null, status: novoStatus, numero: novoStatus === "emitida" ? f.numero : "", dataEmissao: novoStatus === "emitida" ? f.dataEmissao : "", link: novoStatus === "emitida" ? f.link : "", valor: m.valor, dataRecebimento: m.data, tomadorNome: tom.nome || "", tomadorCpf: tom.cpf || "" });
      setSalvando(false);
      if (!ok) return;
      if (novoStatus === "emitida" && avisar && tom.whatsapp) {
        const nome = String(tom.nome || "").split(" ")[0];
        abrirUrl(waLink(tom.whatsapp, "Olá" + (nome ? ", " + nome : "") + "! A nota fiscal da mensalidade de " + mesRef(m.data) + " foi emitida" + (f.numero ? " (nº " + f.numero + ")" : "") + "." + (f.link ? " Segue o link: " + f.link : "")));
      }
      fechar();
    };
    const passo = (n, txt) => h("div", { style: { display: "flex", alignItems: "center", gap: 10, marginBottom: 12 } },
      h("span", { style: { width: 28, height: 28, borderRadius: 14, background: COR.navy, color: "#fff", fontSize: 14, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, n),
      h("div", { style: { fontSize: 16, fontWeight: 800 } }, txt));
    const item = (rot, val, sub) => h("div", { style: { marginBottom: 10 } },
      h("div", { style: { fontSize: 11, fontWeight: 800, color: COR.cinza, textTransform: "uppercase", letterSpacing: "0.06em" } }, rot),
      h("div", { style: { fontSize: 15, fontWeight: 700, marginTop: 2 } }, val), sub ? h("div", { style: { fontSize: 13, color: "#3A445C" } }, sub) : null);
    return h("div", { role: "dialog", "aria-modal": "true", "aria-label": "Emitir nota", style: { position: "fixed", inset: 0, zIndex: 1000, background: "rgba(15,23,42,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center" }, onClick: fechar },
      h("div", { onClick: (ev) => ev.stopPropagation(), style: { background: "#F6F4EF", width: "100%", maxWidth: 520, maxHeight: "92vh", overflowY: "auto", borderRadius: "20px 20px 0 0", padding: "18px 16px 28px", boxSizing: "border-box", color: COR.tinta } },
        h("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 14 } },
          h("button", { type: "button", onClick: fechar, "aria-label": "Voltar", style: { border: "none", background: "#fff", borderRadius: 10, width: 40, height: 40, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" } }, icone("M15 18l-6-6 6-6", 20)),
          h("div", null, h("div", { style: { fontSize: 18, fontWeight: 800 } }, "Emitir nota"),
            h("div", { style: { fontSize: 13, color: COR.cinza } }, (tom.aluno?.name || m.titulo) + " · " + mesRef(m.data)))),
        !st.empresa?.cnpj ? avisoBox("Preencha os dados da empresa em Meu Perfil para o resumo sair completo.") : null,
        h("div", { style: cartao() },
          passo("1", "Dados para a nota"),
          tom.falta && m.studentId ? avisoBox("Falta cadastrar quem paga: ficha do aluno › Contrato › Quem paga.") : null,
          item("Tomador (quem paga)", tom.nome || "—", tom.cpf ? "CPF " + tom.cpf : "CPF não cadastrado"),
          item("Serviço", textoNota(st, m, tom).desc),
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } }, item("Valor", brl(m.valor)), item("Recebido em", dataBR(m.data))),
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 4 } },
            botao(copiado ? "Copiado" : "Copiar tudo", async () => { if (await copiar(linhas)) setCopiado(true); }, "linha"),
            botao("Abrir Emissor", () => abrirUrl(EMISSOR_URL), "navy"))),
        h("div", { style: cartao() },
          passo("2", "Depois de emitir"),
          dupla(campo("Nº da NFS-e", f.numero, (v) => setF((x) => ({ ...x, numero: v })), { inputMode: "numeric" }), campo("Data de emissão", f.dataEmissao, (v) => setF((x) => ({ ...x, dataEmissao: v })), { type: "date" })),
          campo("Link da nota (opcional)", f.link, (v) => setF((x) => ({ ...x, link: v })), { placeholder: "Cole aqui o link do PDF" }),
          tom.whatsapp ? h("label", { style: { display: "flex", alignItems: "center", gap: 10, minHeight: 44, fontSize: 14, color: "#3A445C", marginBottom: 10 } },
            h("input", { type: "checkbox", checked: avisar, onChange: (ev) => setAvisar(ev.target.checked), style: { width: 20, height: 20, accentColor: COR.laranja } }),
            "Avisar " + (String(tom.nome || "").split(" ")[0] || "quem paga") + " no WhatsApp") : null,
          botao(salvando ? "Salvando..." : status === "emitida" ? "Atualizar nota" : "Marcar nota como emitida", () => gravar("emitida"), status === "emitida" ? "ok" : null, { disabled: salvando || !String(f.numero).trim() }),
          h("div", { style: { display: "flex", justifyContent: "center", gap: 18, marginTop: 12 } },
            status !== "dispensada" ? h("button", { type: "button", onClick: () => gravar("dispensada"), style: { border: "none", background: "none", color: COR.cinza, fontSize: 13, fontWeight: 700, cursor: "pointer", minHeight: 40 } }, "Não precisa de nota") : null,
            nota ? h("button", { type: "button", onClick: async () => { await store.removerNota(m.id); fechar(); }, style: { border: "none", background: "none", color: COR.pend, fontSize: 13, fontWeight: 700, cursor: "pointer", minHeight: 40 } }, "Voltar para pendente") : null))));
  };

  /* ---------- 4. Card de pendentes ---------- */
  const BannerPendentes = (p) => {
    const st = useFiscal();
    const n = (p.ents || []).filter((m) => statusNota(st, m) === "pendente").length;
    if (!n) return null;
    return h("button", { type: "button", onClick: p.onAbrir, style: { display: "flex", alignItems: "center", gap: 12, width: "100%", border: "none", borderRadius: 16, background: COR.laranja, color: "#fff", padding: 14, marginBottom: 12, textAlign: "left", cursor: "pointer", fontFamily: "inherit" } },
      h("span", { style: { width: 40, height: 40, borderRadius: 12, background: "rgba(255,255,255,0.18)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, icone("M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h4", 20, "#fff")),
      h("span", { style: { flex: 1 } }, h("span", { style: { display: "block", fontSize: 16, fontWeight: 800 } }, n + (n === 1 ? " nota para emitir" : " notas para emitir")),
        h("span", { style: { display: "block", fontSize: 12, color: "#FFE4D4" } }, "Recebimentos deste mês sem NFS-e")),
      icone("M9 6l6 6-6 6", 20, "#fff"));
  };

  /* ---------- 5. Relatório do contador ---------- */
  const Relatorio = (p) => {
    const st = useFiscal();
    if (!st.empresa?.cnpj) return null;
    const e = st.empresa;
    const ents = p.ents || [];
    const ehCat = (s, id, nome) => (s.saida && s.saida.categoriaId === id) || s.cat === nome;
    const prolabore = (p.sais || []).filter((s) => ehCat(s, "cat_s_prolabore", "Pró-labore"));
    const colab = (p.sais || []).filter((s) => ehCat(s, "cat_s_colab", "Colaboradores"));
    const encargos = (p.sais || []).filter((s) => ehCat(s, "cat_s_encargos", "Encargos (INSS)"));
    const custos = (p.sais || []).filter((s) => s.natureza !== "retirada" && prolabore.indexOf(s) < 0 && colab.indexOf(s) < 0 && encargos.indexOf(s) < 0);
    const retiradas = (p.sais || []).filter((s) => s.natureza === "retirada");
    const soma = (l) => l.reduce((a, x) => a + (Number(x.valor) || 0), 0);
    const emitidas = ents.filter((m) => statusNota(st, m) === "emitida");
    const pend = ents.filter((m) => statusNota(st, m) === "pendente");
    const resumo = () => [
      "Relatório " + p.rotuloMes + " · " + (e.razaoSocial || e.nomeFantasia || "") + " (CNPJ " + e.cnpj + ")",
      "Faturamento do mês: " + brl(soma(ents)),
      "Notas emitidas: " + emitidas.length + " (" + brl(soma(emitidas)) + ")",
      "Notas pendentes: " + pend.length,
      "Pró-labore: " + brl(soma(prolabore)),
      "Colaboradores: " + brl(soma(colab)) + (colab.length ? " (" + colab.length + " pagamento" + (colab.length > 1 ? "s" : "") + ")" : ""),
      "Encargos (INSS): " + brl(soma(encargos)),
      "Outras despesas da empresa: " + brl(soma(custos)),
      "Retiradas: " + brl(soma(retiradas)),
      "Faturamento dos últimos 12 meses: " + brl(p.fat12 || 0)
    ].join("\n");
    const pdf = () => {
      if (!window.jspdf) return;
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      let y = 18;
      const linha = (txt, tam, negrito) => { if (y > 280) { doc.addPage(); y = 18; } doc.setFont("helvetica", negrito ? "bold" : "normal"); doc.setFontSize(tam || 10); doc.text(String(txt), 14, y); y += (tam || 10) * 0.5 + 2; };
      linha("Relatório para o contador · " + p.rotuloMes, 15, true);
      linha((e.razaoSocial || e.nomeFantasia || "") + " · CNPJ " + e.cnpj + (e.regime ? " · " + e.regime : ""), 10);
      y += 3;
      resumo().split("\n").slice(1).forEach((l) => linha(l, 11));
      y += 4; linha("Entradas", 12, true);
      ents.slice().sort((a, b) => a.data.localeCompare(b.data)).forEach((m) => {
        const s = statusNota(st, m); const n = st.notas[m.id];
        linha(dataBR(m.data) + "  " + m.titulo + " (" + m.cat + ")  " + brl(m.valor) + "  " + (s === "emitida" ? "NFS-e " + (n?.numero || "") : s === "pendente" ? "nota pendente" : s === "dispensada" ? "sem nota" : s === "contador" ? "conferir" : "-"), 9);
      });
      y += 4; linha("Saídas", 12, true);
      (p.sais || []).slice().sort((a, b) => a.data.localeCompare(b.data)).forEach((s) => linha(dataBR(s.data) + "  " + s.titulo + " (" + s.cat + ", " + (s.natureza === "retirada" ? "retirada" : ehCat(s, "cat_s_prolabore", "Pró-labore") ? "pró-labore" : ehCat(s, "cat_s_encargos", "Encargos (INSS)") ? "encargos" : ehCat(s, "cat_s_colab", "Colaboradores") ? "colaborador" + (s.saida && s.saida.pessoa ? ": " + s.saida.pessoa : "") : "despesa") + ")  " + brl(s.valor), 9));
      doc.save("relatorio-contador-" + p.chave + ".pdf");
    };
    return h("div", { style: cartao({ marginTop: 4 }) },
      h("div", { style: { fontSize: 15, fontWeight: 800 } }, "Relatório do contador"),
      h("div", { style: { fontSize: 12, color: COR.cinza, lineHeight: 1.45, margin: "4px 0 12px" } }, "Faturamento do mês, notas, pró-labore, colaboradores, encargos, despesas e faturamento dos últimos 12 meses."),
      h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 } },
        botao("Baixar PDF", pdf, "linha"),
        botao("Enviar no WhatsApp", () => abrirUrl(e.contadorWhats ? waLink(e.contadorWhats, resumo()) : "https://wa.me/?text=" + encodeURIComponent(resumo())), "navy")));
  };

  window.LongevusFiscal = { store, useFiscal, statusNota, tagNota, abrirNota, DadosEmpresa, Responsavel, Modal, BannerPendentes, Relatorio, ProgressoDados, enviarLink };
})();
