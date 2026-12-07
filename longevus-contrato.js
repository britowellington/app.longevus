// Longevus · Contratos (mensal, semestral, anual): datas, situação, renovação e avisos
(function () {
  const h = React.createElement;
  const AVISO_DIAS = 30;
  const TIPOS = { mensal: { rot: "Mensal", meses: 1 }, semestral: { rot: "Semestral", meses: 6 }, anual: { rot: "Anual", meses: 12 } };
  const TIPOS_OPTS = [{ v: "mensal", l: "Mensal (renova todo mês)" }, { v: "semestral", l: "Semestral (6 meses)" }, { v: "anual", l: "Anual (12 meses)" }];

  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const hoje = () => iso(new Date());
  const valida = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ""));
  const dataBR = (s) => valida(s) ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "";
  const dias = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const somaDias = (s, n) => {
    const d = new Date(s + "T12:00:00");
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  // Término = início + N meses - 1 dia
  const fimDe = (inicio, tipo) => {
    const t = TIPOS[tipo];
    if (!valida(inicio) || !t || tipo === "mensal") return "";
    const [a, m, d] = inicio.split("-").map(Number);
    const ult = new Date(a, m - 1 + t.meses + 1, 0).getDate();
    const alvo = new Date(a, m - 1 + t.meses, Math.min(d, ult));
    alvo.setDate(alvo.getDate() - 1);
    return iso(alvo);
  };
  const temContrato = (b) => !!(b && (b.ativo || b.cortesia || b.pendente));
  const comPrazo = (b) => !!(b && (b.contratoTipo === "semestral" || b.contratoTipo === "anual"));

  // Situação do contrato
  const situacao = (b) => {
    if (!b || !b.contratoTipo) return { k: "sem", txt: "Sem contrato cadastrado", cor: "#64748b", bg: "#f1f5f9" };
    if (b.contratoTipo === "mensal") return { k: "mensal", txt: "Mensal · renova todo mês", cor: "#0f766e", bg: "#ccfbf1" };
    if (!valida(b.contratoFim)) return { k: "sem", txt: "Sem data de término", cor: "#b45309", bg: "#fef3c7" };
    const d = dias(hoje(), b.contratoFim);
    if (d < 0) return { k: "vencido", d, txt: "Vencido há " + -d + (d === -1 ? " dia" : " dias"), cor: "#dc2626", bg: "#fee2e2" };
    if (d <= AVISO_DIAS) return { k: "vencendo", d, txt: d === 0 ? "Vence hoje" : "Vence em " + d + (d === 1 ? " dia" : " dias"), cor: "#b45309", bg: "#fef3c7" };
    const meses = Math.floor(d / 30);
    return { k: "vigente", d, txt: "Vigente · faltam " + (meses >= 1 ? meses + (meses === 1 ? " mês" : " meses") : d + " dias"), cor: "#15803d", bg: "#dcfce7" };
  };

  // Campos de contrato a partir de um plano (ao vincular o aluno)
  const doPlano = (pl, billingAtual) => {
    const tipo = pl && pl.duracaoContrato || "mensal";
    const b = billingAtual || {};
    const inicio = b.contratoTipo === tipo && valida(b.contratoInicio) ? b.contratoInicio : hoje();
    return { contratoTipo: tipo, contratoInicio: inicio, contratoFim: b.contratoTipo === tipo && valida(b.contratoFim) ? b.contratoFim : fimDe(inicio, tipo) };
  };

  // Novo período a partir do dia seguinte ao término
  const renovado = (b) => {
    const tipo = b.contratoTipo || "mensal";
    const inicio = valida(b.contratoFim) ? somaDias(b.contratoFim, 1) : hoje();
    const hist = (b.contratoHistorico || []).concat(valida(b.contratoInicio) ? [{ tipo, inicio: b.contratoInicio, fim: b.contratoFim || "", renovadoEm: hoje() }] : []);
    return { ...b, contratoTipo: tipo, contratoInicio: inicio, contratoFim: fimDe(inicio, tipo), contratoHistorico: hist };
  };
  const renovar = (st, setStudents) => {
    const b = st.billing || {};
    const nb = renovado(b);
    if (!window.confirm("Renovar o contrato " + (TIPOS[nb.contratoTipo] || TIPOS.mensal).rot.toLowerCase() + " de " + st.name + "?\n\nNovo período: " + dataBR(nb.contratoInicio) + (nb.contratoFim ? " a " + dataBR(nb.contratoFim) : ""))) return;
    setStudents((l) => l.map((x) => x.id === st.id ? { ...x, billing: nb } : x));
  };

  const Selo = ({ s }) => h("span", { style: { fontSize: 11, fontWeight: 700, color: s.cor, background: s.bg, borderRadius: 99, padding: "3px 9px", whiteSpace: "nowrap" } }, s.txt);
  const campo = { width: "100%", boxSizing: "border-box", border: "1.5px solid #e2e8f0", borderRadius: 10, padding: "9px 10px", fontSize: 14, fontFamily: "inherit", background: "#fff" };
  const rot = { fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 5 };

  // Campos dentro do formulário de cobrança do aluno
  const Campos = ({ billing, onChange }) => {
    const b = billing || {};
    const tipo = b.contratoTipo || "mensal";
    const set = (patch) => {
      const n = { ...b, ...patch };
      if ("contratoTipo" in patch || "contratoInicio" in patch) n.contratoFim = fimDe(n.contratoInicio, n.contratoTipo || "mensal");
      onChange(n);
    };
    return h("div", { style: { background: "#f8fafc", borderRadius: 10, padding: "12px", marginBottom: 12 } },
      h("div", { style: { fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 10 } }, "📄 Contrato"),
      h("div", { style: rot }, "Tipo"),
      h("select", { value: tipo, onChange: (e) => set({ contratoTipo: e.target.value, contratoInicio: b.contratoInicio || hoje() }), style: { ...campo, marginBottom: 10 } }, TIPOS_OPTS.map((o) => h("option", { key: o.v, value: o.v }, o.l))),
      h("div", { style: { display: "grid", gridTemplateColumns: tipo === "mensal" ? "1fr" : "1fr 1fr", gap: 10 } },
        h("div", null, h("div", { style: rot }, "Início"), h("input", { type: "date", value: b.contratoInicio || "", onChange: (e) => set({ contratoInicio: e.target.value, contratoTipo: tipo }), style: campo })),
        tipo !== "mensal" ? h("div", null, h("div", { style: rot }, "Término"), h("input", { type: "date", value: b.contratoFim || "", onChange: (e) => onChange({ ...b, contratoTipo: tipo, contratoFim: e.target.value }), style: campo })) : null),
      h("div", { style: { fontSize: 11, color: "#94a3b8", marginTop: 6 } }, tipo === "mensal" ? "Sem término: renova todo mês." : "O término é calculado pelo início e pode ser ajustado."));
  };

  // Resumo na ficha do aluno
  const Ficha = ({ st, setStudents, soAlerta, onAbrir, semHist }) => {
    const b = st && st.billing;
    if (!temContrato(b)) return null;
    const s = situacao(b);
    if (soAlerta && s.k !== "vencendo" && s.k !== "vencido") return null;
    const hist = b.contratoHistorico || [];
    return h("div", { style: { background: "#fff", border: "1.5px solid " + (s.k === "vencido" || s.k === "vencendo" ? s.cor + "55" : "#e2e8f0"), borderRadius: 14, padding: "12px 14px", marginBottom: 16 } },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } },
        h("div", { style: { minWidth: 0 } },
          h("div", { style: { fontSize: 12, fontWeight: 700, color: "#64748b" } }, "📄 Contrato" + (b.contratoTipo ? " " + TIPOS[b.contratoTipo].rot.toLowerCase() : "")),
          h("div", { style: { fontSize: 14, fontWeight: 800, color: "#0f172a", marginTop: 2 } }, !b.contratoTipo ? "Defina em Editar, Cobrança" : b.contratoTipo === "mensal" ? "Desde " + dataBR(b.contratoInicio) : dataBR(b.contratoInicio) + " a " + dataBR(b.contratoFim))),
        h(Selo, { s })),
      comPrazo(b) && valida(b.contratoFim) ? h("button", { type: "button", onClick: () => renovar(st, setStudents), style: { marginTop: 10, width: "100%", border: "1.5px solid #FF5603", background: s.k === "vencido" || s.k === "vencendo" ? "#FF5603" : "#fff", color: s.k === "vencido" || s.k === "vencendo" ? "#fff" : "#FF5603", borderRadius: 10, padding: "9px", fontSize: 13, fontWeight: 700, cursor: "pointer" } }, "Renovar contrato") : null,
      onAbrir ? h("button", { type: "button", onClick: onAbrir, style: { marginTop: 8, border: "none", background: "none", color: "#c2410c", fontSize: 12.5, fontWeight: 700, cursor: "pointer", padding: 0 } }, "Ver aba Contrato ›") : null,
      !onAbrir && !semHist && hist.length ? h("div", { style: { fontSize: 11, color: "#94a3b8", marginTop: 8 } }, "Anteriores: " + hist.slice(-3).map((x) => dataBR(x.inicio) + " a " + dataBR(x.fim)).join(" · ")) : null);
  };

  // Exclui uma assinatura para o aluno assinar de novo
  const excluirAssinatura = async (assin, st, setStudents, setContratoAssinaturas) => {
    if (!assin || !assin.id) return false;
    if (!window.confirm("Excluir a assinatura de " + (st && st.name || "este aluno") + "?\n\nO contrato volta a ficar pendente e o aluno precisa assinar de novo no próximo acesso ao app. O prazo para assinar recomeça hoje.")) return false;
    try {
      const hd = await DB.authHeaders();
      const r = await fetch(SUPA_URL + "/rest/v1/contrato_assinaturas?id=eq." + encodeURIComponent(assin.id), { method: "DELETE", headers: { ...hd, Prefer: "return=representation" } });
      const apagadas = r.ok ? await r.json() : [];
      if (!r.ok || !apagadas.length) {
        alert("Não consegui excluir a assinatura. Tente de novo.");
        return false;
      }
    } catch (e) {
      alert("Não consegui excluir a assinatura. Verifique a conexão.");
      return false;
    }
    if (setContratoAssinaturas) setContratoAssinaturas((l) => {
      const n = (l || []).filter((x) => x.id !== assin.id);
      try {
        LS.set("longevus_contrato_assinaturas", n);
      } catch (e) {
      }
      return n;
    });
    if (st && setStudents) setStudents((l) => l.map((x) => x.id === st.id ? { ...x, contratoPrazoLiberadoEm: hoje() } : x));
    return true;
  };
  const BotaoExcluirAssinatura = ({ onClick }) => h("button", { type: "button", onClick, style: { width: "100%", marginTop: 8, border: "1.5px solid #fecaca", background: "#fff", color: "#dc2626", borderRadius: 12, padding: "11px", fontSize: 13.5, fontWeight: 700, cursor: "pointer" } }, "Excluir assinatura e pedir nova");


  // ---------- Solicitações de cancelamento ----------
  const LV_URL = "https://jpduxfbigcdxmtcozqpp.supabase.co";
  const LV_KEY = "sb_publishable_VZSgcxu5ps3eR9UAjuRr4Q_B65WTx_h";
  const cabecalhos = async () => {
    try {
      if (typeof DB !== "undefined" && DB.authHeaders) {
        const hd = await DB.authHeaders();
        return { apikey: hd.apikey, Authorization: hd.Authorization, "Content-Type": "application/json" };
      }
    } catch (e) {
    }
    let token = LV_KEY;
    try {
      const r = await window.__LV_SUPA.auth.getSession();
      token = r && r.data && r.data.session && r.data.session.access_token || LV_KEY;
    } catch (e) {
    }
    return { apikey: LV_KEY, Authorization: "Bearer " + token, "Content-Type": "application/json" };
  };
  const solicitacoes = {
    async doAluno(studentId) {
      try {
        const r = await fetch(LV_URL + "/rest/v1/solicitacoes_cancelamento?select=*&student_id=eq." + encodeURIComponent(studentId) + "&order=created_at.desc", { headers: await cabecalhos() });
        return r.ok ? await r.json() : [];
      } catch (e) {
        return [];
      }
    },
    async pendentes() {
      try {
        const r = await fetch(LV_URL + "/rest/v1/solicitacoes_cancelamento?select=*&data->>status=eq.pendente&order=created_at.desc", { headers: await cabecalhos() });
        return r.ok ? await r.json() : [];
      } catch (e) {
        return [];
      }
    },
    async criar(studentId, ownerId, dados) {
      const row = { id: "sc" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), student_id: studentId, owner_id: ownerId, created_at: new Date().toISOString(), data: { ...dados, status: "pendente" } };
      const r = await fetch(LV_URL + "/rest/v1/solicitacoes_cancelamento", { method: "POST", headers: { ...await cabecalhos(), Prefer: "return=representation" }, body: JSON.stringify(row) });
      if (!r.ok) throw new Error("falha");
      return row;
    },
    async resolver(row, desfecho) {
      const data = { ...(row.data || {}), status: "resolvida", desfecho: desfecho || "", resolvidoEm: new Date().toISOString() };
      const r = await fetch(LV_URL + "/rest/v1/solicitacoes_cancelamento?id=eq." + encodeURIComponent(row.id), { method: "PATCH", headers: { ...await cabecalhos(), Prefer: "return=representation" }, body: JSON.stringify({ data }) });
      const out = r.ok ? await r.json() : [];
      return out.length ? out[0] : null;
    }
  };

  // PDF do contrato assinado
  const baixarPdf = (assin, nomeAluno) => {
    const d = assin && assin.data || {};
    if (!window.jspdf || !window.jspdf.jsPDF) {
      alert("Não consegui gerar o PDF agora. Tente de novo em instantes.");
      return;
    }
    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
    const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), m = 18, mw = W - m * 2;
    let y = m;
    const quebra = (alt) => {
      if (y + alt > H - m) {
        doc.addPage();
        y = m;
      }
    };
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(30);
    String(d.textoAssinado || "").split("\n").forEach((linha) => {
      const partes = doc.splitTextToSize(linha || " ", mw);
      partes.forEach((p) => {
        quebra(5);
        doc.text(p, m, y);
        y += 5;
      });
    });
    y += 6;
    quebra(50);
    doc.setDrawColor(226, 232, 240);
    doc.line(m, y, W - m, y);
    y += 7;
    doc.setFontSize(9);
    doc.setTextColor(90);
    doc.text("Assinado eletronicamente por " + (d.nomeDigitado || nomeAluno || "") + (d.cpf ? " · CPF " + d.cpf : ""), m, y);
    y += 5;
    doc.text("Data e hora: " + (assin.created_at ? new Date(assin.created_at).toLocaleString("pt-BR") : ""), m, y);
    y += 4;
    if (d.assinaturaImg) {
      try {
        doc.addImage(d.assinaturaImg, "PNG", m, y, 70, 28);
      } catch (e) {
      }
    }
    const nome = "contrato-" + String(d.nomeDigitado || nomeAluno || "aluno").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-") + ".pdf";
    doc.save(nome);
  };

  // ---------- Tela do aluno: Meu plano e contrato ----------
  // ---------- Meus dados (cadastro, e-mail, senha, WhatsApp) ----------
  const rpc = async (nome, corpo) => {
    const r = await fetch(LV_URL + "/rest/v1/rpc/" + nome, { method: "POST", headers: await cabecalhos(), body: JSON.stringify(corpo || {}) });
    if (!r.ok) throw new Error("rpc");
    return r.json();
  };
  const MeusDados = ({ studentData, onWhats }) => {
    const sd = studentData || {};
    const [emailAtual, setEmailAtual] = React.useState(sd.portalEmail || sd.email || "");
    const [modo, setModo] = React.useState(null);
    const [f, setF] = React.useState({});
    const [msg, setMsg] = React.useState(null);
    const [ocupado, setOcupado] = React.useState(false);
    const [whats, setWhats] = React.useState(sd.whatsapp || sd.phone || "");
    const [ver, setVer] = React.useState({});
    React.useEffect(() => {
      try {
        window.__LV_SUPA.auth.getUser().then((r) => {
          const u = r && r.data && r.data.user;
          if (u && u.email) setEmailAtual(u.email);
        });
      } catch (e) {
      }
    }, []);
    const ESC = "#0F172A", CINZA = "#64748B", LAR = "#FF5603";
    const linha = (k, v, acao) => h("div", { style: { display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderTop: "1px solid #F1F5F9", fontSize: 14 } },
      h("span", { style: { color: CINZA, flexShrink: 0 } }, k),
      h("span", { style: { flex: 1, minWidth: 0, fontWeight: 700, color: ESC, textAlign: "right", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, v || "—"),
      acao || null);
    const linkBtn = (txt, onClick) => h("button", { type: "button", onClick, style: { border: "none", background: "none", color: "#C2410C", fontSize: 13, fontWeight: 700, cursor: "pointer", padding: "4px 0 4px 6px", fontFamily: "inherit", flexShrink: 0 } }, txt);
    const olho = (aberto) => h("svg", { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "#64748B", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" },
      h("path", { d: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" }), h("circle", { cx: 12, cy: 12, r: 3 }), aberto ? null : h("path", { d: "M3 3l18 18" }));
    const campo = (k, rot, tipo, ph) => {
      const senha = tipo === "password";
      const mostrar = senha && ver[k];
      return h("label", { key: k, style: { display: "block", marginBottom: 10 } },
        h("span", { style: { display: "block", fontSize: 12.5, fontWeight: 600, color: "#475569", marginBottom: 5 } }, rot),
        h("div", { style: { position: "relative" } },
          h("input", { type: mostrar ? "text" : tipo, value: f[k] || "", placeholder: ph || "", autoComplete: senha ? "new-password" : tipo === "email" ? "email" : "tel", autoCapitalize: "none", autoCorrect: "off", spellCheck: false, onChange: (e) => setF((x) => ({ ...x, [k]: e.target.value })), style: { width: "100%", boxSizing: "border-box", border: "1.5px solid #E2E8F0", borderRadius: 12, padding: senha ? "12px 52px 12px 12px" : "12px", fontSize: 15, fontFamily: "inherit" } }),
          senha ? h("button", { type: "button", onClick: (e) => {
            e.preventDefault();
            setVer((v) => ({ ...v, [k]: !v[k] }));
          }, "aria-label": mostrar ? "Esconder senha" : "Mostrar senha", style: { position: "absolute", right: 4, top: "50%", transform: "translateY(-50%)", width: 44, height: 44, border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" } }, olho(!!mostrar)) : null));
    };
    const abrir = (m) => {
      setModo(m);
      setMsg(null);
      setF(m === "whats" ? { whats } : {});
      setVer({});
    };
    const botoes = (txtOk, onOk) => h("div", { style: { display: "flex", gap: 8, marginTop: 4 } },
      h("button", { type: "button", onClick: () => abrir(null), style: { flex: 1, height: 46, border: "1.5px solid #E2E8F0", background: "#fff", borderRadius: 12, fontSize: 14, fontWeight: 700, color: ESC, cursor: "pointer", fontFamily: "inherit" } }, "Cancelar"),
      h("button", { type: "button", onClick: onOk, disabled: ocupado, style: { flex: 1.4, height: 46, border: "none", background: LAR, borderRadius: 12, fontSize: 14, fontWeight: 700, color: "#fff", cursor: "pointer", fontFamily: "inherit", opacity: ocupado ? 0.6 : 1 } }, ocupado ? "Salvando..." : txtOk));
    const trocarEmail = async () => {
      const novo = String(f.email || "").trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(novo)) return setMsg({ erro: true, t: "Digite um e-mail válido." });
      if (novo !== String(f.email2 || "").trim().toLowerCase()) return setMsg({ erro: true, t: "Os dois e-mails precisam ser iguais." });
      if (novo === String(emailAtual).toLowerCase()) return setMsg({ erro: true, t: "Esse já é o seu e-mail de acesso." });
      setOcupado(true);
      try {
        const pr = await rpc("rpc_aluno_preparar_troca_email", { p_novo: novo });
        if (!pr || !pr.ok) {
          setOcupado(false);
          return setMsg({ erro: true, t: pr && pr.erro === "email_em_uso" ? "Esse e-mail já está cadastrado para outra pessoa." : "Não consegui iniciar a troca agora. Tente de novo." });
        }
        const { error } = await window.__LV_SUPA.auth.updateUser({ email: novo }, { emailRedirectTo: location.origin + location.pathname });
        if (error) throw error;
        setModo(null);
        setMsg({ t: "Enviamos um link de confirmação para " + novo + ". Abra o e-mail e toque no link. Pode chegar também uma confirmação no e-mail atual. Até confirmar, você continua entrando com " + emailAtual + "." });
      } catch (e) {
        setMsg({ erro: true, t: "Não consegui trocar o e-mail agora. Tente de novo em alguns minutos." });
      }
      setOcupado(false);
    };
    const trocarSenha = async () => {
      const a = String(f.senha || ""), b = String(f.senha2 || "");
      if (a.length < 6) return setMsg({ erro: true, t: "A senha precisa ter pelo menos 6 caracteres." });
      if (a !== b) return setMsg({ erro: true, t: "As duas senhas precisam ser iguais." });
      setOcupado(true);
      try {
        const { error } = await window.__LV_SUPA.auth.updateUser({ password: a });
        if (error) throw error;
        try {
          await rpc("rpc_confirmar_senha_definida", {});
        } catch (e2) {
        }
        setModo(null);
        setMsg({ t: "Senha alterada. Use a nova senha na próxima vez que entrar." });
      } catch (e) {
        setMsg({ erro: true, t: e && /different|same/i.test(String(e.message || "")) ? "A nova senha precisa ser diferente da atual." : "Não consegui alterar a senha agora. Tente de novo." });
      }
      setOcupado(false);
    };
    const trocarWhats = async () => {
      const v = String(f.whats || "").trim();
      const dg = v.replace(/\D/g, "");
      if (dg.length < 10 || dg.length > 13) return setMsg({ erro: true, t: "Digite o número com DDD, como (11) 98765-4321." });
      setOcupado(true);
      try {
        const r = await rpc("rpc_aluno_atualizar_whatsapp", { p_whatsapp: v });
        if (!r || !r.ok) throw new Error("x");
        setWhats(v);
        if (onWhats) onWhats(v);
        setModo(null);
        setMsg({ t: "WhatsApp atualizado." });
      } catch (e) {
        setMsg({ erro: true, t: "Não consegui salvar o número agora. Tente de novo." });
      }
      setOcupado(false);
    };
    const nasc = valida(sd.dob) ? dataBR(sd.dob) : "";
    const sexo = sd.sex === "F" ? "Feminino" : sd.sex === "M" ? "Masculino" : "";
    const pend = sd.emailPendente && String(sd.emailPendente).toLowerCase() !== String(emailAtual).toLowerCase() ? sd.emailPendente : null;
    return h("div", null,
      linha("Nome", sd.name || sd.nome),
      linha("E-mail de acesso", emailAtual, linkBtn("Alterar", () => abrir("email"))),
      pend && !msg ? h("div", { style: { fontSize: 12.5, color: "#B45309", background: "#FEF3C7", borderRadius: 10, padding: "8px 10px", marginBottom: 6 } }, "Troca para " + pend + " aguardando confirmação pelo link enviado ao e-mail.") : null,
      linha("Senha", "••••••••", linkBtn("Alterar", () => abrir("senha"))),
      linha("WhatsApp", whats, linkBtn("Alterar", () => abrir("whats"))),
      nasc ? linha("Nascimento", nasc) : null,
      sexo ? linha("Sexo", sexo) : null,
      modo === "email" ? h("div", { style: { background: "#F8FAFC", borderRadius: 14, padding: "12px", marginTop: 8 } },
        campo("email", "Novo e-mail", "email", "seu@email.com"), campo("email2", "Confirme o novo e-mail", "email"),
        h("div", { style: { fontSize: 12.5, color: CINZA, marginBottom: 10, lineHeight: 1.45 } }, "Você vai receber um link no novo e-mail para confirmar. Depois disso, ele passa a ser o seu login no app e o contato usado pelo seu personal."),
        botoes("Trocar e-mail", trocarEmail)) : null,
      modo === "senha" ? h("div", { style: { background: "#F8FAFC", borderRadius: 14, padding: "12px", marginTop: 8 } },
        campo("senha", "Nova senha", "password", "Pelo menos 6 caracteres"), campo("senha2", "Repita a nova senha", "password"),
        botoes("Salvar senha", trocarSenha)) : null,
      modo === "whats" ? h("div", { style: { background: "#F8FAFC", borderRadius: 14, padding: "12px", marginTop: 8 } },
        campo("whats", "WhatsApp com DDD", "tel", "(11) 98765-4321"),
        botoes("Salvar", trocarWhats)) : null,
      msg ? h("div", { style: { fontSize: 13, lineHeight: 1.45, marginTop: 10, borderRadius: 10, padding: "10px 12px", color: msg.erro ? "#B91C1C" : "#166534", background: msg.erro ? "#FEE2E2" : "#DCFCE7" } }, msg.t) : null,
      !modo ? h("div", { style: { fontSize: 12, color: "#94A3B8", marginTop: 8 } }, "Para corrigir nome, nascimento ou sexo, fale com o seu personal.") : null);
  };

  const MOTIVOS = ["Mudança de rotina ou horários", "Questões financeiras", "Saúde", "Mudança de cidade", "Não estou satisfeito(a)", "Outro motivo"];
  const MinhaConta = ({ studentId, ownerId, studentData, studentName, profNome, profWhats, onClose }) => {
    const b = studentData && studentData.billing || {};
    const [assin, setAssin] = React.useState(undefined);
    const [pedidos, setPedidos] = React.useState(null);
    const [verTexto, setVerTexto] = React.useState(false);
    const [form, setForm] = React.useState(null);
    const [enviando, setEnviando] = React.useState(false);
    const [erro, setErro] = React.useState("");
    React.useEffect(() => {
      let vivo = true;
      (async () => {
        try {
          const r = await fetch(LV_URL + "/rest/v1/contrato_assinaturas?student_id=eq." + encodeURIComponent(studentId) + "&select=*&order=created_at.desc&limit=1", { headers: await cabecalhos() });
          const rows = r.ok ? await r.json() : [];
          if (vivo) setAssin(rows[0] || null);
        } catch (e) {
          if (vivo) setAssin(null);
        }
        const l = await solicitacoes.doAluno(studentId);
        if (vivo) setPedidos(l);
      })();
      return () => {
        vivo = false;
      };
    }, [studentId]);
    const prof = String(profNome || "Wellington").split(" ")[0];
    const nome = String(studentName || "").split(" ")[0];
    const wa = (t) => {
      const dg = String(profWhats || "").replace(/\D/g, "");
      return dg ? "https://wa.me/" + (dg.length >= 12 && dg.indexOf("55") === 0 ? dg : "55" + dg) + "?text=" + encodeURIComponent(t) : null;
    };
    const sit = situacao(b);
    const pendente = (pedidos || []).find((p) => p.data && p.data.status === "pendente");
    const ad = assin && assin.data || {};
    const titulo = String(ad.textoAssinado || "").split("\n").find((x) => x.trim()) || "Contrato";
    const temPlano = temContrato(b);
    const ESC = "#0F172A", CINZA = "#64748B", LAR = "#FF5603";
    const card = { background: "#fff", borderRadius: 18, padding: "16px", marginBottom: 12, boxShadow: "0 1px 3px rgba(15,23,42,0.06)" };
    const rotulo = { fontSize: 11, fontWeight: 800, letterSpacing: "0.08em", color: CINZA, marginBottom: 8 };
    const linha = (k, v) => h("div", { style: { display: "flex", justifyContent: "space-between", gap: 10, padding: "9px 0", borderTop: "1px solid #F1F5F9", fontSize: 14 } }, h("span", { style: { color: CINZA } }, k), h("span", { style: { fontWeight: 700, color: ESC, textAlign: "right" } }, v));
    const btn = (txt, onClick, prim, extra) => h("button", { type: "button", onClick, disabled: extra && extra.disabled, style: { width: "100%", border: prim ? "none" : "1.5px solid #E2E8F0", background: prim ? LAR : "#fff", color: prim ? "#fff" : ESC, borderRadius: 14, padding: "13px", fontSize: 15, fontWeight: 700, cursor: "pointer", marginTop: 10, fontFamily: "inherit", opacity: extra && extra.disabled ? 0.6 : 1, ...(extra && extra.style || {}) } }, txt);
    const enviar = async () => {
      if (!form.motivo) {
        setErro("Escolha o motivo.");
        return;
      }
      setEnviando(true);
      setErro("");
      try {
        const row = await solicitacoes.criar(studentId, ownerId, { motivo: form.motivo, obs: String(form.obs || "").trim(), plano: b.plano || "", contratoTipo: b.contratoTipo || "", contratoFim: b.contratoFim || "", nome: studentName || "" });
        setPedidos((l) => [row, ...(l || [])]);
        setForm(null);
      } catch (e) {
        setErro("Não consegui enviar agora. Verifique sua internet e tente de novo.");
      }
      setEnviando(false);
    };
    const tipoTxt = b.contratoTipo ? TIPOS[b.contratoTipo].rot : "";
    return h("div", { style: { position: "fixed", inset: 0, zIndex: 1000, background: "#F1F5F9", overflowY: "auto", fontFamily: "inherit" } },
      h("div", { style: { maxWidth: 560, margin: "0 auto", padding: "16px 16px 40px" } },
        h("div", { style: { display: "flex", alignItems: "center", gap: 10, marginBottom: 16 } },
          h("button", { type: "button", onClick: onClose, "aria-label": "Voltar", style: { width: 40, height: 40, borderRadius: 20, border: "none", background: "#fff", fontSize: 20, color: ESC, cursor: "pointer", boxShadow: "0 1px 3px rgba(15,23,42,0.08)" } }, "‹"),
          h("div", { style: { fontSize: 20, fontWeight: 800, color: ESC } }, "Minha conta")),
        h("div", { style: card },
          h("div", { style: rotulo }, "MEUS DADOS"),
          h(MeusDados, { studentData })),
        h("div", { style: card },
          h("div", { style: rotulo }, "MEU PLANO"),
          !temPlano ? h("div", { style: { fontSize: 14, color: CINZA, lineHeight: 1.5 } }, "Você ainda não tem um plano ativo. Fale com o " + prof + " para conhecer as opções.") : h(React.Fragment, null,
            h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 6 } },
              h("div", { style: { fontSize: 18, fontWeight: 800, color: ESC } }, b.plano || "Plano"),
              b.contratoTipo ? h(Selo, { s: sit }) : null),
            b.cortesia ? linha("Modalidade", "Cortesia, sem cobrança") : null,
            !b.cortesia && b.dupla && b.dupla.parceiroNome ? linha("Modalidade", "Em dupla com " + b.dupla.parceiroNome) : null,
            tipoTxt ? linha("Contrato", tipoTxt) : null,
            valida(b.contratoInicio) ? linha("Início", dataBR(b.contratoInicio)) : null,
            comPrazo(b) && valida(b.contratoFim) ? linha("Término", dataBR(b.contratoFim)) : null,
            b.contratoTipo === "mensal" ? linha("Renovação", "Automática, todo mês") : null,
            !b.cortesia && b.ativo && valida(b.vencimento) ? linha("Próxima mensalidade", dataBR(b.vencimento)) : null,
            (sit.k === "vencendo" || sit.k === "vencido") && wa("Oi, " + prof + "! Aqui é " + nome + ". Quero conversar sobre a renovação do meu plano.") ? h("a", { href: wa("Oi, " + prof + "! Aqui é " + nome + ". Quero conversar sobre a renovação do meu plano."), target: "_blank", rel: "noopener noreferrer", style: { display: "block", textAlign: "center", marginTop: 12, background: LAR, color: "#fff", borderRadius: 14, padding: "13px", fontSize: 15, fontWeight: 700, textDecoration: "none" } }, "Falar sobre a renovação") : null)),
        h("div", { style: card },
          h("div", { style: rotulo }, "CONTRATO ASSINADO"),
          assin === undefined ? h("div", { style: { fontSize: 14, color: CINZA } }, "Carregando...") : !assin ? h("div", { style: { fontSize: 14, color: CINZA, lineHeight: 1.5 } }, "Nenhum contrato assinado por aqui ainda.") : h(React.Fragment, null,
            h("div", { style: { fontSize: 15, fontWeight: 700, color: ESC, lineHeight: 1.35 } }, titulo),
            h("div", { style: { fontSize: 13, color: CINZA, marginTop: 4 } }, "Assinado em " + (assin.created_at ? new Date(assin.created_at).toLocaleDateString("pt-BR") : "") + (ad.nomeDigitado ? " por " + ad.nomeDigitado : "")),
            btn(verTexto ? "Fechar contrato" : "Ver contrato", () => setVerTexto((v) => !v)),
            verTexto ? h("div", { style: { marginTop: 10 } },
              h("div", { style: { fontSize: 13, color: "#334155", whiteSpace: "pre-wrap", background: "#F8FAFC", borderRadius: 12, padding: "14px", lineHeight: 1.55, maxHeight: 360, overflowY: "auto" } }, ad.textoAssinado || ""),
              ad.assinaturaImg ? h("img", { src: ad.assinaturaImg, alt: "Sua assinatura", style: { width: "100%", maxWidth: 320, display: "block", margin: "10px auto 0", border: "1.5px solid #E2E8F0", borderRadius: 10, background: "#fff" } }) : null) : null,
            btn("Baixar PDF", () => baixarPdf(assin, studentName), true))),
        temPlano ? h("div", { style: card },
          h("div", { style: rotulo }, "CANCELAMENTO"),
          pedidos === null ? h("div", { style: { fontSize: 14, color: CINZA } }, "Carregando...") : pendente ? h(React.Fragment, null,
            h("div", { style: { fontSize: 15, fontWeight: 700, color: ESC } }, "Solicitação enviada"),
            h("div", { style: { fontSize: 13.5, color: CINZA, marginTop: 4, lineHeight: 1.5 } }, "Você pediu o cancelamento em " + new Date(pendente.created_at).toLocaleDateString("pt-BR") + ". O " + prof + " vai entrar em contato para combinar os próximos passos."),
            wa("Oi, " + prof + "! Aqui é " + nome + ". Enviei pelo app um pedido de cancelamento do meu plano.") ? h("a", { href: wa("Oi, " + prof + "! Aqui é " + nome + ". Enviei pelo app um pedido de cancelamento do meu plano."), target: "_blank", rel: "noopener noreferrer", style: { display: "block", textAlign: "center", marginTop: 12, border: "1.5px solid #E2E8F0", color: ESC, borderRadius: 14, padding: "12px", fontSize: 14.5, fontWeight: 700, textDecoration: "none" } }, "Avisar pelo WhatsApp") : null)
          : !form ? h(React.Fragment, null,
            h("div", { style: { fontSize: 13.5, color: CINZA, lineHeight: 1.5 } }, "Se quiser encerrar seu plano, envie uma solicitação. O cancelamento segue as regras do seu contrato, e o " + prof + " vai conversar com você antes de concluir."),
            btn("Solicitar cancelamento", () => setForm({ motivo: "", obs: "" }), false, { style: { color: "#DC2626", borderColor: "#FECACA" } }))
          : h(React.Fragment, null,
            h("div", { style: { fontSize: 14, fontWeight: 700, color: ESC, marginBottom: 8 } }, "Qual o principal motivo?"),
            MOTIVOS.map((mo) => h("button", { key: mo, type: "button", onClick: () => setForm((f) => ({ ...f, motivo: mo })), style: { display: "block", width: "100%", textAlign: "left", border: "1.5px solid " + (form.motivo === mo ? LAR : "#E2E8F0"), background: form.motivo === mo ? "#FFF4EE" : "#fff", color: ESC, borderRadius: 12, padding: "11px 12px", fontSize: 14, marginBottom: 6, cursor: "pointer", fontFamily: "inherit" } }, mo)),
            h("textarea", { value: form.obs, onChange: (e) => setForm((f) => ({ ...f, obs: e.target.value })), placeholder: "Quer contar mais alguma coisa? (opcional)", rows: 3, style: { width: "100%", boxSizing: "border-box", border: "1.5px solid #E2E8F0", borderRadius: 12, padding: "11px 12px", fontSize: 14, fontFamily: "inherit", marginTop: 4, resize: "vertical" } }),
            erro ? h("div", { style: { fontSize: 13, color: "#DC2626", marginTop: 8 } }, erro) : null,
            btn(enviando ? "Enviando..." : "Enviar solicitação", enviar, true, { disabled: enviando, style: { background: "#DC2626" } }),
            btn("Voltar", () => {
              setForm(null);
              setErro("");
            }))) : null));
  };

  // ---------- Painel: pedidos de cancelamento ----------
  const PedidosAluno = ({ st }) => {
    const [lista, setLista] = React.useState(null);
    React.useEffect(() => {
      let vivo = true;
      solicitacoes.doAluno(st.id).then((l) => {
        if (vivo) setLista(l);
      });
      return () => {
        vivo = false;
      };
    }, [st.id]);
    if (!lista || !lista.length) return null;
    const resolver = async (row) => {
      const desfecho = window.prompt("Como foi resolvido? (ex.: cancelado, renegociado, desistiu do cancelamento)", "");
      if (desfecho === null) return;
      const novo = await solicitacoes.resolver(row, desfecho);
      if (!novo) {
        alert("Não consegui salvar. Tente de novo.");
        return;
      }
      setLista((l) => l.map((x) => x.id === row.id ? novo : x));
    };
    return h("div", { style: { background: "#fff", border: "1.5px solid #fecaca", borderRadius: 14, padding: "12px 14px", marginBottom: 12 } },
      h("div", { style: { fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 6 } }, "Pedidos de cancelamento"),
      lista.map((r, i) => {
        const d = r.data || {};
        const pend = d.status === "pendente";
        return h("div", { key: r.id, style: { padding: "8px 0", borderTop: i ? "1px solid #f1f5f9" : "none" } },
          h("div", { style: { display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" } },
            h("div", { style: { fontSize: 13.5, fontWeight: 700, color: "#0f172a" } }, new Date(r.created_at).toLocaleDateString("pt-BR") + " · " + (d.motivo || "")),
            h("span", { style: { fontSize: 11, fontWeight: 700, borderRadius: 99, padding: "3px 9px", color: pend ? "#dc2626" : "#15803d", background: pend ? "#fee2e2" : "#dcfce7" } }, pend ? "Pendente" : "Resolvido")),
          d.obs ? h("div", { style: { fontSize: 12.5, color: "#475569", marginTop: 3 } }, "“" + d.obs + "”") : null,
          !pend && d.desfecho ? h("div", { style: { fontSize: 12, color: "#64748b", marginTop: 3 } }, "Desfecho: " + d.desfecho) : null,
          pend ? h("button", { type: "button", onClick: () => resolver(r), style: { marginTop: 6, border: "1.5px solid #e2e8f0", background: "#fff", borderRadius: 9, padding: "6px 11px", fontSize: 12, fontWeight: 700, color: "#334155", cursor: "pointer" } }, "Marcar como resolvido") : null);
      }));
  };

  // Aba Contrato na ficha do aluno
  const Aba = ({ st, setStudents, assin, nav, setContratoAssinaturas }) => {
    const b = st && st.billing || {};
    const [rasc, setRasc] = React.useState(null);
    const [verAssin, setVerAssin] = React.useState(false);
    const ad = assin && assin.data || {};
    const editando = rasc !== null;
    const hist = (b.contratoHistorico || []).slice().reverse();
    const salvar = () => {
      setStudents((l) => l.map((x) => x.id === st.id ? { ...x, billing: { ...(x.billing || {}), contratoTipo: rasc.contratoTipo || "mensal", contratoInicio: rasc.contratoInicio || "", contratoFim: rasc.contratoFim || "" } } : x));
      setRasc(null);
    };
    const box = { background: "#fff", border: "1px solid #e2e8f0", borderRadius: 14, padding: "12px 14px", marginBottom: 12 };
    const docBtn = h("div", { onClick: () => assin ? setVerAssin(true) : nav && nav("contrato"), style: { ...box, display: "flex", alignItems: "center", gap: 12, cursor: "pointer" } },
      h("div", { style: { width: 40, height: 40, borderRadius: 11, background: assin ? "#dcfce7" : "#fef3c7", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } },
        h("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: assin ? "#15803d" : "#b45309", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" }, h("path", { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" }), h("path", { d: "M14 2v6h6" }), assin ? h("path", { d: "m9 15 2 2 4-4" }) : h("path", { d: "M12 12v4M12 18h.01" }))),
      h("div", { style: { flex: 1, minWidth: 0 } },
        h("div", { style: { fontSize: 14, fontWeight: 700, color: "#0f172a" } }, assin ? "Ver contrato assinado" : "Contrato ainda não assinado"),
        h("div", { style: { fontSize: 12, color: "#64748b", marginTop: 2 } }, assin ? "Assinado em " + (assin.created_at ? new Date(assin.created_at).toLocaleDateString("pt-BR") : "") + (ad.nomeDigitado ? " por " + ad.nomeDigitado : "") : "Toque para enviar o contrato para assinatura")),
      h("span", { style: { color: "#94a3b8", fontSize: 18 } }, "›"));
    const modal = verAssin && assin ? h(Modal, { title: "Contrato assinado", onClose: () => setVerAssin(false) },
      h("div", { style: { fontSize: 12, color: "#94a3b8", marginBottom: 4 } }, "Assinado por"),
      h("div", { style: { fontWeight: 700, fontSize: 15, marginBottom: 2 } }, ad.nomeDigitado || st.name),
      ad.cpf ? h("div", { style: { fontSize: 12, color: "#94a3b8", marginBottom: 4 } }, "CPF: " + ad.cpf) : null,
      h("div", { style: { fontSize: 12, color: "#94a3b8", marginBottom: 14 } }, assin.created_at ? new Date(assin.created_at).toLocaleString("pt-BR") : ""),
      ad.assinaturaImg ? h("img", { src: ad.assinaturaImg, alt: "Assinatura", style: { width: "100%", border: "1.5px solid #e2e8f0", borderRadius: 9, background: "#fff", marginBottom: 14 } }) : null,
      h("div", { style: { fontSize: 11, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", marginBottom: 6 } }, "Texto assinado"),
      h("div", { style: { fontSize: 12, color: "#334155", whiteSpace: "pre-wrap", background: "#f8fafc", borderRadius: 9, padding: "12px 14px", lineHeight: 1.5, maxHeight: 280, overflowY: "auto", marginBottom: 14 } }, ad.textoAssinado || ""),
      typeof baixarContratoHTML === "function" ? h("button", { type: "button", onClick: () => baixarContratoHTML(assin), style: { width: "100%", border: "none", background: "#FF5603", color: "#fff", borderRadius: 12, padding: "12px", fontSize: 14, fontWeight: 700, cursor: "pointer" } }, "Baixar contrato") : null,
      h(BotaoExcluirAssinatura, { onClick: async () => {
        if (await excluirAssinatura(assin, st, setStudents, setContratoAssinaturas)) setVerAssin(false);
      } })) : null;
    if (!temContrato(b)) return h("div", null, modal, h("div", { style: box }, h("div", { style: { fontSize: 14, fontWeight: 700, color: "#0f172a" } }, "Aluno sem plano"), h("div", { style: { fontSize: 12.5, color: "#64748b", marginTop: 4, lineHeight: 1.45 } }, "Vincule um plano em Editar, Cobrança. O contrato é criado com o tipo do plano.")), docBtn);
    return h("div", null,
      modal,
      h(PedidosAluno, { st }),
      h(Ficha, { st, setStudents, semHist: true }),
      docBtn,
      h("div", { style: box },
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: editando ? 10 : 0 } },
          h("div", null,
            h("div", { style: { fontSize: 12, color: "#64748b" } }, "Plano"),
            h("div", { style: { fontSize: 14, fontWeight: 700, color: "#0f172a" } }, (b.plano || "Sem nome") + (b.cortesia ? " · cortesia" : ""))),
          !editando ? h("button", { type: "button", onClick: () => setRasc({ contratoTipo: b.contratoTipo || "mensal", contratoInicio: b.contratoInicio || hoje(), contratoFim: b.contratoFim || fimDe(b.contratoInicio || hoje(), b.contratoTipo || "mensal") }), style: { border: "1.5px solid #e2e8f0", background: "#fff", borderRadius: 9, padding: "7px 12px", fontSize: 12.5, fontWeight: 700, color: "#334155", cursor: "pointer" } }, b.contratoTipo ? "Editar datas" : "Definir contrato") : null),
        editando ? h(React.Fragment, null,
          h(Campos, { billing: rasc, onChange: (nb) => setRasc(nb) }),
          h("div", { style: { display: "flex", gap: 8 } },
            h("button", { type: "button", onClick: () => setRasc(null), style: { flex: 1, border: "1.5px solid #e2e8f0", background: "#fff", borderRadius: 10, padding: "10px", fontSize: 13, fontWeight: 700, color: "#64748b", cursor: "pointer" } }, "Cancelar"),
            h("button", { type: "button", onClick: salvar, style: { flex: 1, border: "none", background: "#FF5603", color: "#fff", borderRadius: 10, padding: "10px", fontSize: 13, fontWeight: 700, cursor: "pointer" } }, "Salvar"))) : null),
      h("div", { style: box },
        h("div", { style: { fontSize: 13, fontWeight: 800, color: "#0f172a", marginBottom: 6 } }, "Histórico de contratos"),
        !hist.length ? h("div", { style: { fontSize: 12.5, color: "#94a3b8" } }, "Nenhuma renovação registrada ainda.") :
          hist.map((x, i) => h("div", { key: i, style: { display: "flex", justifyContent: "space-between", gap: 8, fontSize: 13, padding: "8px 0", borderTop: i ? "1px solid #f1f5f9" : "none" } },
            h("span", { style: { color: "#0f172a" } }, dataBR(x.inicio) + (x.fim ? " a " + dataBR(x.fim) : "")),
            h("span", { style: { color: "#64748b" } }, (TIPOS[x.tipo] || TIPOS.mensal).rot + (x.renovadoEm ? " · renovado em " + dataBR(x.renovadoEm) : ""))))),
      h("div", { style: { fontSize: 11.5, color: "#94a3b8", lineHeight: 1.45 } }, "O aluno recebe aviso no app 30 dias antes do término. Tudo aqui também aparece em Financeiro, aba Contratos."));
  };

  // Lista no Financeiro
  const Lista = ({ students, setStudents, nav }) => {
    const ordem = { vencido: 0, vencendo: 1, sem: 2, vigente: 3, mensal: 4 };
    const lista = (students || []).filter((s) => (s.status || "ativo") === "ativo" && temContrato(s.billing)).map((s) => ({ s, sit: situacao(s.billing) }))
      .sort((a, b) => ordem[a.sit.k] - ordem[b.sit.k] || String(a.s.billing.contratoFim || "9").localeCompare(String(b.s.billing.contratoFim || "9")));
    const n = (k) => lista.filter((x) => x.sit.k === k).length;
    if (!lista.length) return h("div", { style: { textAlign: "center", color: "#94a3b8", fontSize: 13, padding: 24 } }, "Nenhum aluno com plano ainda.");
    return h("div", null,
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8, marginBottom: 14 } },
        [["Vencidos", n("vencido"), "#dc2626"], ["Vencem em 30 dias", n("vencendo"), "#b45309"], ["Sem datas", n("sem"), "#64748b"]].map(([l, v, c]) => h("div", { key: l, style: { background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "10px 8px", textAlign: "center" } },
          h("div", { style: { fontSize: 20, fontWeight: 900, color: v ? c : "#cbd5e1" } }, v), h("div", { style: { fontSize: 11, color: "#64748b" } }, l)))),
      lista.map(({ s, sit }) => {
        const b = s.billing;
        return h("div", { key: s.id, style: { background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "11px 14px", marginBottom: 8 } },
          h("div", { onClick: () => nav("studentDetail", { studentId: s.id }), style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, cursor: "pointer" } },
            h("div", { style: { minWidth: 0 } },
              h("div", { style: { fontSize: 14, fontWeight: 700, color: "#0f172a" } }, s.name),
              h("div", { style: { fontSize: 12, color: "#64748b", marginTop: 2 } }, (b.plano || "Sem plano") + (b.cortesia ? " (cortesia)" : "") + (b.contratoTipo ? " · " + TIPOS[b.contratoTipo].rot + (b.contratoTipo === "mensal" ? " desde " + dataBR(b.contratoInicio) : valida(b.contratoInicio) ? " · " + dataBR(b.contratoInicio) + " a " + dataBR(b.contratoFim) : "") : ""))),
            h(Selo, { s: sit })),
          (sit.k === "vencido" || sit.k === "vencendo") ? h("button", { type: "button", onClick: () => renovar(s, setStudents), style: { marginTop: 8, border: "none", background: "#FF5603", color: "#fff", borderRadius: 9, padding: "7px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" } }, "Renovar") : null);
      }));
  };

  // Aviso no app do aluno (30 dias antes do término e depois de vencido)
  const AvisoAluno = ({ billing, profPix, studentName }) => {
    const b = billing;
    const [fechado, setFechado] = React.useState(() => {
      try {
        return localStorage.getItem("lv_aviso_contrato") === (b && b.contratoFim) + "|" + hoje();
      } catch (e) {
        return false;
      }
    });
    if (!b || !comPrazo(b) || !valida(b.contratoFim) || fechado) return null;
    const s = situacao(b);
    if (s.k !== "vencendo" && s.k !== "vencido") return null;
    const fechar = () => {
      try {
        localStorage.setItem("lv_aviso_contrato", b.contratoFim + "|" + hoje());
      } catch (e) {
      }
      setFechado(true);
    };
    const prof = (profPix && (profPix.nome || profPix.pix_merchant_name) || "Wellington").split(" ")[0];
    const nome = String(studentName || "").split(" ")[0];
    const wa = profPix && profPix.whatsapp ? "https://wa.me/55" + String(profPix.whatsapp).replace(/\D/g, "") + "?text=" + encodeURIComponent("Oi, " + prof + "! Aqui é " + nome + ". Vi no app que meu plano " + TIPOS[b.contratoTipo].rot.toLowerCase() + " " + (s.k === "vencido" ? "venceu" : "vence em " + dataBR(b.contratoFim)) + ". Quero conversar sobre a renovação.") : null;
    const tipoTxt = TIPOS[b.contratoTipo].rot.toLowerCase();
    return h("div", { style: { position: "fixed", left: 12, right: 12, bottom: 84, zIndex: 900, background: "#fff", border: "1.5px solid " + s.cor + "66", borderRadius: 16, padding: "14px 16px", boxShadow: "0 10px 30px rgba(15,23,42,.18)", maxWidth: 560, margin: "0 auto" } },
      h("button", { type: "button", onClick: fechar, "aria-label": "Fechar", style: { position: "absolute", top: 8, right: 10, border: "none", background: "none", fontSize: 18, color: "#94a3b8", cursor: "pointer" } }, "×"),
      h("div", { style: { fontSize: 15, fontWeight: 800, color: "#0f172a", paddingRight: 20 } }, s.k === "vencido" ? "Seu plano " + tipoTxt + " venceu" : s.d === 0 ? "Seu plano " + tipoTxt + " vence hoje" : "Seu plano " + tipoTxt + " vence em " + s.d + (s.d === 1 ? " dia" : " dias")),
      h("div", { style: { fontSize: 13, color: "#64748b", marginTop: 4, lineHeight: 1.45 } }, "Período atual: " + dataBR(b.contratoInicio) + " a " + dataBR(b.contratoFim) + ". Fale com o " + prof + " para renovar e manter sua evolução."),
      wa ? h("a", { href: wa, target: "_blank", rel: "noopener noreferrer", style: { display: "block", marginTop: 10, textAlign: "center", background: "#FF5603", color: "#fff", borderRadius: 12, padding: "11px", fontSize: 14, fontWeight: 700, textDecoration: "none" } }, "Falar sobre a renovação") : null);
  };

  window.LongevusContrato = { MinhaConta, solicitacoes, PedidosAluno, baixarPdf, Aba, excluirAssinatura, BotaoExcluirAssinatura, AVISO_DIAS, TIPOS, TIPOS_OPTS, fimDe, doPlano, situacao, renovar, comPrazo, temContrato, Campos, Ficha, Lista, AvisoAluno };
})();
