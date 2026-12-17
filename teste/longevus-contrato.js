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
  const temContrato = (b) => !!(b && (b.ativo || b.cortesia || b.pendente || b.cancelamento));
  const comPrazo = (b) => !!(b && (b.contratoTipo === "semestral" || b.contratoTipo === "anual"));

  // Situação do contrato
  const situacao = (b) => {
    if (b && b.cancelamento) {
      const u = b.cancelamento.ultimoDia;
      if (valida(u) && u < hoje()) return { k: "encerrado", txt: "Encerrado em " + dataBR(u), cor: "#64748b", bg: "#f1f5f9" };
      return { k: "cancelado", txt: "Cancelado · até " + dataBR(u), cor: "#b91c1c", bg: "#fee2e2" };
    }
    if (b && b.trancamento && valida(b.trancamento.inicio) && valida(b.trancamento.fim) && b.trancamento.inicio <= hoje() && b.trancamento.fim >= hoje()) return { k: "trancado", txt: "Trancado até " + dataBR(b.trancamento.fim), cor: "#6d28d9", bg: "#ede9fe" };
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
          h("div", { style: { fontSize: 14, fontWeight: 800, color: "#0f172a", marginTop: 2 } }, !b.contratoTipo ? b.plano || (b.cancelamento ? "Plano cancelado" : "Defina em Editar, Cobrança") : b.contratoTipo === "mensal" ? "Desde " + dataBR(b.contratoInicio) : dataBR(b.contratoInicio) + " a " + dataBR(b.contratoFim))),
        h(Selo, { s })),
      comPrazo(b) && valida(b.contratoFim) && !b.cancelamento ? h("button", { type: "button", onClick: () => renovar(st, setStudents), style: { marginTop: 10, width: "100%", border: "1.5px solid #FF5603", background: s.k === "vencido" || s.k === "vencendo" ? "#FF5603" : "#fff", color: s.k === "vencido" || s.k === "vencendo" ? "#fff" : "#FF5603", borderRadius: 10, padding: "9px", fontSize: 13, fontWeight: 700, cursor: "pointer" } }, "Renovar contrato") : null,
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
  const baixarPdf = (assin, nomeAluno, prefixo) => {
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
    const nome = (prefixo || "contrato") + "-" + String(d.nomeDigitado || nomeAluno || "aluno").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-") + ".pdf";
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
    const prof = String(profNome || LVMarca.primeiro).split(" ")[0];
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
          !temPlano ? h("div", { style: { fontSize: 14, color: CINZA, lineHeight: 1.5 } }, "Você ainda não tem um plano ativo. Fale com " + LVMarca.a("o") + prof + " para conhecer as opções.") : h(React.Fragment, null,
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
        temPlano && !b.cancelamento ? h("div", { style: card },
          h("div", { style: rotulo }, "MUDAR DE PLANO"),
          h(MudancaConta, { b, studentId, ownerId, studentName, prof })) : null,
        podeTrancar(b) || trancAtual(b) ? h("div", { style: card },
          h("div", { style: rotulo }, "TRANCAR PLANO"),
          h(TrancConta, { b, studentId, ownerId, studentName, prof })) : null,
        temPlano ? h("div", { style: card },
          h("div", { style: rotulo }, "CANCELAMENTO"),
          b.cancelamento ? h(CancelConta, { c: b.cancelamento, studentName }) : pedidos === null ? h("div", { style: { fontSize: 14, color: CINZA } }, "Carregando...") : pendente ? h(React.Fragment, null,
            h("div", { style: { fontSize: 15, fontWeight: 700, color: ESC } }, "Solicitação enviada"),
            h("div", { style: { fontSize: 13.5, color: CINZA, marginTop: 4, lineHeight: 1.5 } }, "Você pediu o cancelamento em " + new Date(pendente.created_at).toLocaleDateString("pt-BR") + ". " + LVMarca.a("O") + prof + " vai entrar em contato para combinar os próximos passos."),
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
      h(MudancaPainel, { st, setStudents, assin }),
      h(TrancamentoPainel, { st, setStudents }),
      h(CancelamentoPainel, { st, setStudents, assin }),
      b.cancelamento && !assin ? null : docBtn,
      h("div", { style: box },
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: editando ? 10 : 0 } },
          h("div", null,
            h("div", { style: { fontSize: 12, color: "#64748b" } }, "Plano"),
            h("div", { style: { fontSize: 14, fontWeight: 700, color: "#0f172a" } }, (b.plano || "Sem nome") + (b.cortesia ? " · cortesia" : ""))),
          !editando && !b.cancelamento ? h("button", { type: "button", onClick: () => setRasc({ contratoTipo: b.contratoTipo || "mensal", contratoInicio: b.contratoInicio || hoje(), contratoFim: b.contratoFim || fimDe(b.contratoInicio || hoje(), b.contratoTipo || "mensal") }), style: { border: "1.5px solid #e2e8f0", background: "#fff", borderRadius: 9, padding: "7px 12px", fontSize: 12.5, fontWeight: 700, color: "#334155", cursor: "pointer" } }, b.contratoTipo ? "Editar datas" : "Definir contrato") : null),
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
            h("span", { style: { color: "#64748b" } }, (TIPOS[x.tipo] || TIPOS.mensal).rot + (x.canceladoEm ? " · cancelado em " + dataBR(x.canceladoEm) : x.renovadoEm ? " · renovado em " + dataBR(x.renovadoEm) : ""))))),
      h("div", { style: { fontSize: 11.5, color: "#94a3b8", lineHeight: 1.45 } }, "O aluno recebe aviso no app 30 dias antes do término. Tudo aqui também aparece em Financeiro, aba Contratos."));
  };

  // Lista no Financeiro
  const Lista = ({ students, setStudents, nav }) => {
    const lista = (students || []).filter((s) => (s.status || "ativo") === "ativo" && temContrato(s.billing)).map((s) => ({ s, sit: situacao(s.billing) }))
      .sort((a, b) => String(a.s.name || "").trim().localeCompare(String(b.s.name || "").trim(), "pt-BR", { sensitivity: "base", numeric: true }));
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
  const AvisoAluno = (p) => h(React.Fragment, null,
    p.billing && p.billing.mudanca && p.billing.mudanca.termoId && !p.billing.mudanca.cancelada && !p.billing.cancelamento ? h(AditivoAluno, p) : null,
    p.billing && p.billing.cancelamento ? h(CancelAluno, p) : h(AvisoRenov, p));
  const AvisoRenov = ({ billing, profPix, studentName }) => {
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
    const prof = (profPix && (profPix.nome || profPix.pix_merchant_name) || LVMarca.primeiro).split(" ")[0];
    const nome = String(studentName || "").split(" ")[0];
    const wa = profPix && profPix.whatsapp ? "https://wa.me/55" + String(profPix.whatsapp).replace(/\D/g, "") + "?text=" + encodeURIComponent("Oi, " + prof + "! Aqui é " + nome + ". Vi no app que meu plano " + TIPOS[b.contratoTipo].rot.toLowerCase() + " " + (s.k === "vencido" ? "venceu" : "vence em " + dataBR(b.contratoFim)) + ". Quero conversar sobre a renovação.") : null;
    const tipoTxt = TIPOS[b.contratoTipo].rot.toLowerCase();
    return h("div", { style: { position: "fixed", left: 12, right: 12, bottom: 84, zIndex: 900, background: "#fff", border: "1.5px solid " + s.cor + "66", borderRadius: 16, padding: "14px 16px", boxShadow: "0 10px 30px rgba(15,23,42,.18)", maxWidth: 560, margin: "0 auto" } },
      h("button", { type: "button", onClick: fechar, "aria-label": "Fechar", style: { position: "absolute", top: 8, right: 10, border: "none", background: "none", fontSize: 18, color: "#94a3b8", cursor: "pointer" } }, "×"),
      h("div", { style: { fontSize: 15, fontWeight: 800, color: "#0f172a", paddingRight: 20 } }, s.k === "vencido" ? "Seu plano " + tipoTxt + " venceu" : s.d === 0 ? "Seu plano " + tipoTxt + " vence hoje" : "Seu plano " + tipoTxt + " vence em " + s.d + (s.d === 1 ? " dia" : " dias")),
      h("div", { style: { fontSize: 13, color: "#64748b", marginTop: 4, lineHeight: 1.45 } }, "Período atual: " + dataBR(b.contratoInicio) + " a " + dataBR(b.contratoFim) + ". Fale com " + LVMarca.a("o") + prof + " para renovar e manter sua evolução."),
      wa ? h("a", { href: wa, target: "_blank", rel: "noopener noreferrer", style: { display: "block", marginTop: 10, textAlign: "center", background: "#FF5603", color: "#fff", borderRadius: 12, padding: "11px", fontSize: 14, fontWeight: 700, textDecoration: "none" } }, "Falar sobre a renovação") : null);
  };

  // ---------- Cancelamento do plano com termo ----------
  const TERMO_PADRAO = "TERMO DE CANCELAMENTO DE PLANO\n\nEu, {nome}, CPF {cpf}, declaro que solicitei em {data_pedido} o cancelamento do plano {plano} ({tipo_contrato}, iniciado em {inicio}), contratado com Wellington Brito, Personal Trainer, CREF 089836-G/SP.\n\n1. O atendimento segue normalmente até {ultimo_dia}, último dia do plano. A partir dessa data, não haverá novas aulas nem novas cobranças.\n\n2. Motivo informado: {motivo}.\n\n3. Valores em aberto ou multa por encerramento antecipado: {multa}.\n\n4. Quitados os valores acima, nenhuma das partes terá outras obrigações decorrentes do contrato, além das previstas em lei.\n\n5. O acesso ao app Longevus fica liberado até {ultimo_dia}. Os registros de avaliações e treinos continuam guardados com segurança.\n\nSão Bernardo do Campo, {data}.";
  const VARS_TERMO = ["{nome}", "{cpf}", "{plano}", "{tipo_contrato}", "{inicio}", "{data_pedido}", "{ultimo_dia}", "{motivo}", "{multa}", "{data}"];
  const moeda = (v) => {
    const n = Number(String(v || "").replace(",", "."));
    return n > 0 ? "R$ " + n.toFixed(2).replace(".", ",").replace(/\B(?=(\d{3})+(?!\d))/g, ".") : "";
  };
  const preencherTermo = (texto, v) => String(texto || "").replace(/\{(\w+)\}/g, (t, k) => v[k] !== undefined && v[k] !== "" ? v[k] : t === "{cpf}" ? "não informado" : t);

  const termos = {
    async porId(id) {
      try {
        const r = await fetch(LV_URL + "/rest/v1/termos_cancelamento?select=*&id=eq." + encodeURIComponent(id), { headers: await cabecalhos() });
        const rows = r.ok ? await r.json() : [];
        return rows[0] || null;
      } catch (e) {
        return null;
      }
    },
    async salvar(id, data, studentId) {
      if (typeof DB === "undefined" || !DB.save) return false;
      return DB.save("termos_cancelamento", id, data, studentId);
    },
    async modelo(chave, padrao) {
      const pad = LVMarca.contrato(padrao || TERMO_PADRAO);
      try {
        const r = await fetch(LV_URL + "/rest/v1/termos_cancelamento?select=*&student_id=eq." + (chave || "__modelo__") + "&limit=1", { headers: await cabecalhos() });
        const rows = r.ok ? await r.json() : [];
        return rows[0] && rows[0].data && rows[0].data.texto || pad;
      } catch (e) {
        return pad;
      }
    },
    async salvarModelo(texto, chave, prefixo) {
      let uid = "";
      try {
        const r = await window.__LV_SUPA.auth.getSession();
        uid = r.data.session.user.id;
      } catch (e) {
        try {
          const r2 = await supa.auth.getSession();
          uid = r2.data.session.user.id;
        } catch (e2) {
        }
      }
      if (!uid) return false;
      return termos.salvar((prefixo || "tcm-") + uid, { tipo: "modelo", texto }, chave || "__modelo__");
    },
    async assinarAluno(id, assinatura) {
      const r = await fetch(LV_URL + "/rest/v1/rpc/rpc_assinar_termo_cancelamento", { method: "POST", headers: await cabecalhos(), body: JSON.stringify({ p_id: id, p_assinatura: assinatura }) });
      if (!r.ok) throw new Error("rpc");
      return r.json();
    }
  };
  const pdfTermo = (termo, nomeAluno, prefixo) => {
    const d = termo && termo.data || {};
    const a = d.assinatura || {};
    baixarPdf({ created_at: d.assinadoEm || "", data: { textoAssinado: d.texto || "", nomeDigitado: a.nomeDigitado || nomeAluno || "", cpf: a.cpf || "", assinaturaImg: a.assinaturaImg || "" } }, nomeAluno, prefixo || "termo-cancelamento");
  };

  // Campo de assinatura com o dedo
  const AssinaturaPad = ({ onChange }) => {
    const ref = React.useRef(null);
    const desenhando = React.useRef(false);
    const temTraco = React.useRef(false);
    React.useEffect(() => {
      const c = ref.current;
      if (!c) return;
      const dpr = window.devicePixelRatio || 1;
      const larg = c.offsetWidth || 300;
      c.width = larg * dpr;
      c.height = 150 * dpr;
      const ctx = c.getContext("2d");
      ctx.scale(dpr, dpr);
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, larg, 150);
      ctx.lineWidth = 2.4;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#0f172a";
    }, []);
    const pos = (e) => {
      const r = ref.current.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    const ini = (e) => {
      e.preventDefault();
      desenhando.current = true;
      try {
        ref.current.setPointerCapture(e.pointerId);
      } catch (er) {
      }
      const ctx = ref.current.getContext("2d");
      const [x, y] = pos(e);
      ctx.beginPath();
      ctx.moveTo(x, y);
    };
    const mov = (e) => {
      if (!desenhando.current) return;
      e.preventDefault();
      const ctx = ref.current.getContext("2d");
      const [x, y] = pos(e);
      ctx.lineTo(x, y);
      ctx.stroke();
      temTraco.current = true;
    };
    const fim = () => {
      if (!desenhando.current) return;
      desenhando.current = false;
      if (temTraco.current) onChange(ref.current.toDataURL("image/png"));
    };
    const limpar = () => {
      const c = ref.current;
      const ctx = c.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      temTraco.current = false;
      onChange(null);
    };
    return h("div", null,
      h("canvas", { ref, onPointerDown: ini, onPointerMove: mov, onPointerUp: fim, onPointerLeave: fim, onPointerCancel: fim, style: { width: "100%", height: 150, display: "block", border: "1.5px dashed #cbd5e1", borderRadius: 12, background: "#fff", touchAction: "none" } }),
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6 } },
        h("span", { style: { fontSize: 12, color: "#94a3b8" } }, "Assine com o dedo no quadro acima"),
        h("button", { type: "button", onClick: limpar, style: { border: "none", background: "none", color: "#c2410c", fontSize: 13, fontWeight: 700, cursor: "pointer", padding: 4 } }, "Limpar")));
  };

  // Leitura e assinatura do termo (usado no app do aluno e no celular do professor)
  const TermoAssinar = ({ termo, nomePadrao, cpfPadrao, onAssinar, onDepois, rotuloDepois, rotuloAceite }) => {
    const d = termo && termo.data || {};
    const [nome, setNome] = React.useState(nomePadrao || d.nomeAluno || "");
    const [cpf, setCpf] = React.useState(cpfPadrao || d.cpf || "");
    const [img, setImg] = React.useState(null);
    const [ok, setOk] = React.useState(false);
    const [salvando, setSalvando] = React.useState(false);
    const [erro, setErro] = React.useState("");
    const campoT = { width: "100%", boxSizing: "border-box", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "11px 12px", fontSize: 15, fontFamily: "inherit", background: "#fff", marginBottom: 10 };
    const pode = nome.trim().length > 3 && img && ok && !salvando;
    const assinar = async () => {
      if (!pode) return;
      setSalvando(true);
      setErro("");
      try {
        await onAssinar({ nomeDigitado: nome.trim(), cpf: cpf.trim(), assinaturaImg: img });
      } catch (e) {
        setErro("Não consegui salvar a assinatura. Verifique a internet e tente de novo.");
      }
      setSalvando(false);
    };
    return h("div", null,
      h("div", { style: { fontSize: 13.5, color: "#334155", whiteSpace: "pre-wrap", background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 12, padding: "14px", lineHeight: 1.55, maxHeight: 320, overflowY: "auto", marginBottom: 14 } }, d.texto || ""),
      h("div", { style: { fontSize: 12.5, fontWeight: 700, color: "#475569", marginBottom: 5 } }, "Nome completo"),
      h("input", { value: nome, onChange: (e) => setNome(e.target.value), style: campoT }),
      h("div", { style: { fontSize: 12.5, fontWeight: 700, color: "#475569", marginBottom: 5 } }, "CPF"),
      h("input", { value: cpf, onChange: (e) => setCpf(e.target.value), inputMode: "numeric", placeholder: "000.000.000-00", style: campoT }),
      h(AssinaturaPad, { onChange: setImg }),
      h("label", { style: { display: "flex", gap: 10, alignItems: "flex-start", marginTop: 12, fontSize: 13.5, color: "#334155", lineHeight: 1.45, cursor: "pointer" } },
        h("input", { type: "checkbox", checked: ok, onChange: (e) => setOk(e.target.checked), style: { width: 20, height: 20, marginTop: 1, accentColor: "#FF5603", flexShrink: 0 } }),
        rotuloAceite || "Li o termo e concordo com o cancelamento nas condições acima."),
      erro ? h("div", { style: { fontSize: 13, color: "#dc2626", marginTop: 8 } }, erro) : null,
      h("button", { type: "button", onClick: assinar, disabled: !pode, style: { width: "100%", marginTop: 14, border: "none", background: "#FF5603", color: "#fff", borderRadius: 14, padding: "14px", fontSize: 15, fontWeight: 800, cursor: pode ? "pointer" : "default", opacity: pode ? 1 : 0.5, fontFamily: "inherit" } }, salvando ? "Salvando..." : "Assinar termo"),
      onDepois ? h("button", { type: "button", onClick: onDepois, style: { width: "100%", marginTop: 8, border: "1.5px solid #e2e8f0", background: "#fff", color: "#475569", borderRadius: 14, padding: "12px", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, rotuloDepois || "Assinar depois") : null);
  };

  // Painel: registrar, acompanhar e desfazer o cancelamento (aba Contrato da ficha)
  const CancelamentoPainel = ({ st, setStudents, assin }) => {
    const b = st && st.billing || {};
    const c = b.cancelamento;
    const [form, setForm] = React.useState(null);
    const [modeloTxt, setModeloTxt] = React.useState(null);
    const [editTexto, setEditTexto] = React.useState(null);
    const [salvando, setSalvando] = React.useState(false);
    const [termo, setTermo] = React.useState(undefined);
    const [modal, setModal] = React.useState(null);
    const carregarTermo = () => {
      if (!c || !c.termoId) {
        setTermo(null);
        return;
      }
      termos.porId(c.termoId).then(setTermo);
    };
    React.useEffect(carregarTermo, [c && c.termoId]);
    const box = { background: "#fff", border: "1.5px solid #fecaca", borderRadius: 14, padding: "12px 14px", marginBottom: 12 };
    const bt = (prim, cor) => ({ width: "100%", marginTop: 8, border: prim ? "none" : "1.5px solid " + (cor || "#e2e8f0"), background: prim ? "#FF5603" : "#fff", color: prim ? "#fff" : cor || "#334155", borderRadius: 10, padding: "10px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" });
    const campoP = { width: "100%", boxSizing: "border-box", border: "1.5px solid #e2e8f0", borderRadius: 10, padding: "9px 10px", fontSize: 14, fontFamily: "inherit", background: "#fff", marginBottom: 10 };
    const ad = assin && assin.data || {};
    const vars = (f) => ({
      nome: ad.nomeDigitado || st.name || "",
      cpf: ad.cpf || st.cpf || "",
      plano: b.plano || "contratado",
      tipo_contrato: (TIPOS[b.contratoTipo] || TIPOS.mensal).rot.toLowerCase(),
      inicio: dataBR(b.contratoInicio) || "data do contrato",
      data_pedido: dataBR(f.dataPedido),
      ultimo_dia: dataBR(f.ultimoDia),
      motivo: f.motivo || "não informado",
      multa: moeda(f.multa) ? moeda(f.multa) + (f.multaObs ? " (" + f.multaObs + ")" : "") : "nenhum valor",
      data: dataBR(hoje())
    });
    const abrir = async () => {
      const ped = (await solicitacoes.doAluno(st.id)).find((p) => p.data && p.data.status === "pendente");
      const dPed = ped ? iso(new Date(ped.created_at)) : hoje();
      const ultimo = somaDias(dPed, 30);
      setForm({ dataPedido: dPed, ultimoDia: ultimo, motivo: ped && ped.data.motivo || "", multa: "", multaObs: "", obs: ped && ped.data.obs || "" });
      setEditTexto(null);
      setModeloTxt(await termos.modelo());
    };
    const texto = form && modeloTxt !== null ? editTexto !== null ? editTexto : preencherTermo(modeloTxt, vars(form)) : "";
    const confirmar = async () => {
      if (!valida(form.dataPedido) || !valida(form.ultimoDia)) {
        alert("Preencha a data do pedido e o último dia.");
        return;
      }
      if (!window.confirm("Registrar o cancelamento do plano de " + st.name + "?\n\nÚltimo dia: " + dataBR(form.ultimoDia) + "\nA cobrança para agora, o aluno vai para Inativos e o termo fica pendente de assinatura.")) return;
      setSalvando(true);
      const id = "tc" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const v = vars(form);
      const dados = { status: "pendente", texto, nomeAluno: v.nome, cpf: ad.cpf || st.cpf || "", plano: b.plano || "", contratoTipo: b.contratoTipo || "", dataPedido: form.dataPedido, ultimoDia: form.ultimoDia, motivo: form.motivo, multa: form.multa, multaObs: form.multaObs, obs: form.obs, criadoEm: new Date().toISOString() };
      const ok = await termos.salvar(id, dados, st.id);
      if (!ok) {
        setSalvando(false);
        alert("Não consegui salvar o termo. Verifique a conexão e tente de novo.");
        return;
      }
      const canc = { termoId: id, dataPedido: form.dataPedido, ultimoDia: form.ultimoDia, motivo: form.motivo, multa: form.multa, registradoEm: hoje(), inativadoEm: hoje(), anterior: { ativo: !!b.ativo, cortesia: !!b.cortesia, status: st.status || "ativo" } };
      setStudents((l) => l.map((x) => {
        if (x.id !== st.id) return x;
        const xb = x.billing || {};
        const hist = (xb.contratoHistorico || []).concat(valida(xb.contratoInicio) ? [{ tipo: xb.contratoTipo || "mensal", inicio: xb.contratoInicio, fim: form.ultimoDia, canceladoEm: hoje() }] : []);
        return { ...x, status: "inativo", billing: { ...xb, ativo: false, cortesia: false, cancelamento: canc, contratoHistorico: hist } };
      }));
      try {
        const pend = (await solicitacoes.doAluno(st.id)).filter((p) => p.data && p.data.status === "pendente");
        for (const p of pend) await solicitacoes.resolver(p, "Cancelado, termo emitido");
      } catch (e) {
      }
      setSalvando(false);
      setForm(null);
    };
    const desfazer = async () => {
      if (!window.confirm("Reverter o cancelamento de " + st.name + "?\n\nO plano volta como estava, a cobrança é religada, o aluno volta para Ativos e o termo fica guardado como revogado.")) return;
      if (termo && termo.id) await termos.salvar(termo.id, { ...(termo.data || {}), status: "revogado", revogadoEm: new Date().toISOString() }, st.id);
      setStudents((l) => l.map((x) => {
        if (x.id !== st.id) return x;
        const xb = { ...(x.billing || {}) };
        const ant = xb.cancelamento && xb.cancelamento.anterior || {};
        const hist = (xb.contratoHistorico || []).slice();
        if (hist.length && hist[hist.length - 1].canceladoEm) hist.pop();
        const revertidos = (xb.cancelamentosRevertidos || []).concat(xb.cancelamento ? [{ ...xb.cancelamento, revertidoEm: hoje() }] : []);
        delete xb.cancelamento;
        return { ...x, status: ant.status || "ativo", billing: { ...xb, ativo: !!ant.ativo, cortesia: !!ant.cortesia, contratoHistorico: hist, cancelamentosRevertidos: revertidos } };
      }));
    };
    const assinarAqui = async (a) => {
      const novo = { ...(termo && termo.data || {}), status: "assinado", assinatura: a, assinadoEm: new Date().toISOString(), assinadoOnde: "presencial" };
      const ok = await termos.salvar(termo.id, novo, st.id);
      if (!ok) throw new Error("falha");
      setTermo({ ...termo, data: novo });
      setModal(null);
    };

    if (!c) return h("div", null,
      h("button", { type: "button", onClick: abrir, style: { ...bt(false, "#dc2626"), borderColor: "#fecaca", marginTop: 0, marginBottom: 12, padding: "11px" } }, "Cancelar plano"),
      form ? h(Modal, { title: "Cancelar plano", onClose: () => setForm(null) },
        h("div", { style: { fontSize: 12.5, color: "#64748b", lineHeight: 1.45, marginBottom: 12 } }, "Ao registrar, a cobrança para e o aluno vai para Inativos, com todos os dados guardados. Ele usa o app normalmente até o último dia e assina o termo no app dele ou aqui no seu celular."),
        h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } },
          h("div", null, h("div", { style: rot }, "Data do pedido"), h("input", { type: "date", value: form.dataPedido, onChange: (e) => setForm((f) => ({ ...f, dataPedido: e.target.value, ultimoDia: valida(e.target.value) ? somaDias(e.target.value, 30) : f.ultimoDia })), style: campoP })),
          h("div", null, h("div", { style: rot }, "Último dia"), h("input", { type: "date", value: form.ultimoDia, onChange: (e) => setForm((f) => ({ ...f, ultimoDia: e.target.value })), style: campoP }))),
        h("div", { style: rot }, "Motivo"),
        h("select", { value: form.motivo, onChange: (e) => setForm((f) => ({ ...f, motivo: e.target.value })), style: campoP }, [h("option", { key: "", value: "" }, "Selecione")].concat(MOTIVOS.map((m) => h("option", { key: m, value: m }, m)))),
        h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: 10 } },
          h("div", null, h("div", { style: rot }, "Multa ou valor em aberto (R$)"), h("input", { type: "number", inputMode: "decimal", value: form.multa, onChange: (e) => setForm((f) => ({ ...f, multa: e.target.value })), placeholder: "0", style: campoP })),
          h("div", null, h("div", { style: rot }, "Referente a (opcional)"), h("input", { value: form.multaObs, onChange: (e) => setForm((f) => ({ ...f, multaObs: e.target.value })), placeholder: "Ex.: mensalidade de dezembro", style: campoP }))),
        h("div", { style: rot }, "Observação interna (opcional)"),
        h("textarea", { value: form.obs, onChange: (e) => setForm((f) => ({ ...f, obs: e.target.value })), rows: 2, style: { ...campoP, resize: "vertical" } }),
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", margin: "4px 0 6px" } },
          h("div", { style: { fontSize: 13, fontWeight: 800, color: "#0f172a" } }, "Termo de cancelamento"),
          h("button", { type: "button", onClick: () => setEditTexto(editTexto === null ? texto : null), style: { border: "none", background: "none", color: "#c2410c", fontSize: 12.5, fontWeight: 700, cursor: "pointer" } }, editTexto === null ? "Editar texto" : "Voltar ao modelo")),
        modeloTxt === null ? h("div", { style: { fontSize: 13, color: "#94a3b8" } }, "Carregando modelo...") : editTexto !== null ? h("textarea", { value: editTexto, onChange: (e) => setEditTexto(e.target.value), rows: 12, style: { ...campoP, fontSize: 13, lineHeight: 1.5, resize: "vertical" } }) : h("div", { style: { fontSize: 12.5, color: "#334155", whiteSpace: "pre-wrap", background: "#f8fafc", borderRadius: 10, padding: "12px", lineHeight: 1.5, maxHeight: 260, overflowY: "auto", marginBottom: 10 } }, texto),
        h("button", { type: "button", onClick: confirmar, disabled: salvando || modeloTxt === null, style: { ...bt(false), background: "#dc2626", color: "#fff", border: "none", padding: "12px", fontSize: 14, opacity: salvando ? 0.6 : 1 } }, salvando ? "Registrando..." : "Registrar cancelamento e gerar termo")) : null);

    const encerrado = valida(c.ultimoDia) && c.ultimoDia < hoje();
    const td = termo && termo.data || {};
    const assinado = td.status === "assinado";
    return h("div", { style: box },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } },
        h("div", { style: { fontSize: 14, fontWeight: 800, color: "#0f172a" } }, encerrado ? "Plano encerrado" : "Plano cancelado"),
        termo === undefined ? null : h("span", { style: { fontSize: 11, fontWeight: 700, borderRadius: 99, padding: "3px 9px", color: assinado ? "#15803d" : "#b45309", background: assinado ? "#dcfce7" : "#fef3c7" } }, !termo ? "Termo não encontrado" : assinado ? "Termo assinado" : "Termo pendente")),
      h("div", { style: { fontSize: 12.5, color: "#475569", marginTop: 6, lineHeight: 1.6 } },
        "Pedido em " + dataBR(c.dataPedido) + " · último dia " + dataBR(c.ultimoDia), h("br"),
        "Motivo: " + (c.motivo || "não informado") + (moeda(c.multa) ? " · Multa/valor: " + moeda(c.multa) : ""),
        assinado ? h(React.Fragment, null, h("br"), "Assinado em " + new Date(td.assinadoEm).toLocaleDateString("pt-BR") + (td.assinadoOnde === "presencial" ? " no seu celular" : " pelo app do aluno")) : null,
        c.inativadoEm ? h(React.Fragment, null, h("br"), "Em Inativos desde " + dataBR(c.inativadoEm)) : null),
      termo && !assinado ? h("button", { type: "button", onClick: () => setModal("assinar"), style: bt(true) }, "Assinar agora no meu celular") : null,
      termo ? h("div", { style: { display: "flex", gap: 8 } },
        h("button", { type: "button", onClick: () => setModal("ver"), style: bt(false) }, "Ver termo"),
        assinado ? h("button", { type: "button", onClick: () => pdfTermo(termo, st.name), style: bt(false) }, "Baixar PDF") : h("button", { type: "button", onClick: carregarTermo, style: bt(false) }, "Atualizar")) : null,
      h("button", { type: "button", onClick: desfazer, style: { ...bt(false, "#15803d"), borderColor: "#bbf7d0", marginTop: 10 } }, "Reverter cancelamento"),
      modal === "assinar" && termo ? h(Modal, { title: "Assinatura do termo", onClose: () => setModal(null) },
        h("div", { style: { fontSize: 12.5, color: "#64748b", marginBottom: 12, lineHeight: 1.45 } }, "Entregue o celular ao aluno para ler e assinar."),
        h(TermoAssinar, { termo, nomePadrao: td.nomeAluno, cpfPadrao: td.cpf, onAssinar: assinarAqui })) : null,
      modal === "ver" && termo ? h(Modal, { title: "Termo de cancelamento", onClose: () => setModal(null) },
        h("div", { style: { fontSize: 12.5, color: "#334155", whiteSpace: "pre-wrap", background: "#f8fafc", borderRadius: 10, padding: "12px", lineHeight: 1.5, marginBottom: 12 } }, td.texto || ""),
        assinado && td.assinatura ? h(React.Fragment, null,
          h("div", { style: { fontSize: 12, color: "#64748b" } }, "Assinado por " + (td.assinatura.nomeDigitado || "") + (td.assinatura.cpf ? " · CPF " + td.assinatura.cpf : "")),
          td.assinatura.assinaturaImg ? h("img", { src: td.assinatura.assinaturaImg, alt: "Assinatura", style: { width: "100%", maxWidth: 320, border: "1.5px solid #e2e8f0", borderRadius: 9, marginTop: 8 } }) : null) : null) : null);
  };

  // Contrato › Modelos: texto do termo de cancelamento
  const ModeloTermo = ({ chave, prefixo, padrao, titulo, sub, vars } = {}) => {
    const PAD = LVMarca.contrato(padrao || TERMO_PADRAO);
    const [txt, setTxt] = React.useState(null);
    const [aberto, setAberto] = React.useState(false);
    const [msg, setMsg] = React.useState("");
    React.useEffect(() => {
      if (aberto && txt === null) termos.modelo(chave, PAD).then(setTxt);
    }, [aberto]);
    const salvar = async () => {
      const ok = await termos.salvarModelo(txt, chave, prefixo);
      setMsg(ok ? "Modelo salvo." : "Não consegui salvar. Tente de novo.");
    };
    return h("div", { style: { background: "#fff", border: "1.5px solid #fecaca", borderRadius: 14, padding: "14px 16px", marginBottom: 16 } },
      h("div", { onClick: () => setAberto((a) => !a), style: { display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" } },
        h("div", null,
          h("div", { style: { fontWeight: 700, fontSize: 14, color: "#0f172a" } }, titulo || "Termo de cancelamento"),
          h("div", { style: { fontSize: 11, color: "#94a3b8", marginTop: 2 } }, sub || "Usado ao cancelar o plano de um aluno")),
        h("span", { style: { color: "#94a3b8", fontSize: 18 } }, aberto ? "˅" : "›")),
      aberto ? txt === null ? h("div", { style: { fontSize: 13, color: "#94a3b8", marginTop: 10 } }, "Carregando...") : h("div", { style: { marginTop: 10 } },
        h("div", { style: { fontSize: 11, color: "#94a3b8", marginBottom: 8, lineHeight: 1.5 } }, "Preenchidos sozinhos: " + (vars || VARS_TERMO).join(", ")),
        h("textarea", { value: txt, onChange: (e) => {
          setTxt(e.target.value);
          setMsg("");
        }, rows: 14, style: { width: "100%", boxSizing: "border-box", padding: "12px 14px", borderRadius: 9, border: "1.5px solid #e2e8f0", background: "#f8fafc", fontSize: 13, fontFamily: "inherit", resize: "vertical", lineHeight: 1.5 } }),
        h("div", { style: { display: "flex", gap: 8, marginTop: 8 } },
          h("button", { type: "button", onClick: () => {
            setTxt(PAD);
            setMsg("");
          }, style: { flex: 1, border: "1.5px solid #e2e8f0", background: "#fff", borderRadius: 10, padding: "10px", fontSize: 13, fontWeight: 700, color: "#64748b", cursor: "pointer" } }, "Restaurar padrão"),
          h("button", { type: "button", onClick: salvar, style: { flex: 1, border: "none", background: "#FF5603", color: "#fff", borderRadius: 10, padding: "10px", fontSize: 13, fontWeight: 700, cursor: "pointer" } }, "Salvar")),
        msg ? h("div", { style: { fontSize: 12.5, color: msg === "Modelo salvo." ? "#15803d" : "#dc2626", marginTop: 8 } }, msg) : null) : null);
  };

  // Passa para inativo quem já passou do último dia
  const aplicarEncerramentos = (students, setStudents) => {
    const h0 = hoje();
    const ids = new Set((students || []).filter((s) => {
      const c = s.billing && s.billing.cancelamento;
      return c && !c.inativadoEm;
    }).map((s) => s.id));
    if (!ids.size) return;
    setStudents((l) => l.map((x) => ids.has(x.id) ? { ...x, status: "inativo", billing: { ...x.billing, cancelamento: { ...x.billing.cancelamento, inativadoEm: h0 } } } : x));
  };

  // Cancelado: não gera cobrança depois do último dia
  const podeCobrar = (billing, data) => {
    const c = billing && billing.cancelamento;
    return !(c && valida(c.ultimoDia) && data && data > c.ultimoDia);
  };
  // Apaga lançamentos previstos depois do último dia de quem cancelou
  const limparFuturos = (students, pagamentos, setPagamentos) => {
    const lim = {};
    (students || []).forEach((s) => {
      const c = s.billing && s.billing.cancelamento;
      if (c && valida(c.ultimoDia)) lim[s.id] = c.ultimoDia;
    });
    const sobra = (pagamentos || []).filter((pg) => lim[pg.studentId] && pg.status === "previsto" && pg.dataPrevista && pg.dataPrevista > lim[pg.studentId]);
    if (!sobra.length) return;
    const ids = new Set(sobra.map((pg) => pg.id));
    setPagamentos((l) => l.filter((pg) => !ids.has(pg.id)));
    if (typeof DB !== "undefined" && DB.remove) sobra.forEach((pg) => DB.remove("pagamentos", pg.id));
  };

  // App do aluno: termo pendente e fim do acesso
  const CancelAluno = ({ billing, profPix, studentName }) => {
    const c = billing.cancelamento;
    const [termo, setTermo] = React.useState(undefined);
    const [depois, setDepois] = React.useState(() => {
      try {
        return sessionStorage.getItem("lv_termo_depois") === c.termoId;
      } catch (e) {
        return false;
      }
    });
    const [aviso, setAviso] = React.useState(() => {
      try {
        return localStorage.getItem("lv_aviso_canc") !== hoje();
      } catch (e) {
        return true;
      }
    });
    React.useEffect(() => {
      if (c.termoId) termos.porId(c.termoId).then(setTermo);
      else setTermo(null);
    }, [c.termoId]);
    const prof = (profPix && (profPix.nome || profPix.pix_merchant_name) || LVMarca.primeiro).split(" ")[0];
    const nome = String(studentName || "").split(" ")[0];
    const wa = profPix && profPix.whatsapp ? "https://wa.me/55" + String(profPix.whatsapp).replace(/\D/g, "") + "?text=" + encodeURIComponent("Oi, " + prof + "! Aqui é " + nome + ". Quero voltar a treinar com você.") : null;
    const encerrado = valida(c.ultimoDia) && c.ultimoDia < hoje();
    const td = termo && termo.data || {};
    const pendente = termo && td.status !== "assinado";
    const tela = { position: "fixed", inset: 0, zIndex: 1200, background: "#F1F5F9", overflowY: "auto", fontFamily: "inherit" };
    const inner = { maxWidth: 560, margin: "0 auto", padding: "20px 16px 40px" };
    const adiar = () => {
      try {
        sessionStorage.setItem("lv_termo_depois", c.termoId);
      } catch (e) {
      }
      setDepois(true);
    };
    if (pendente && !depois) return h("div", { style: tela }, h("div", { style: inner },
      h("div", { style: { fontSize: 21, fontWeight: 800, color: "#0F172A" } }, "Termo de cancelamento"),
      h("div", { style: { fontSize: 14, color: "#64748B", margin: "6px 0 16px", lineHeight: 1.5 } }, LVMarca.a("O") + prof + " registrou o cancelamento do seu plano. Leia e assine o termo abaixo. Seu acesso segue liberado até " + dataBR(c.ultimoDia) + "."),
      h("div", { style: { background: "#fff", borderRadius: 18, padding: 16, boxShadow: "0 1px 3px rgba(15,23,42,0.06)" } },
        h(TermoAssinar, { termo, nomePadrao: td.nomeAluno || studentName, cpfPadrao: td.cpf, onDepois: encerrado ? null : adiar, onAssinar: async (a) => {
          const novo = await termos.assinarAluno(termo.id, a);
          setTermo({ ...termo, data: novo });
        } }))));
    if (encerrado) return h("div", { style: tela }, h("div", { style: { ...inner, paddingTop: 60, textAlign: "center" } },
      h("div", { style: { fontSize: 22, fontWeight: 800, color: "#0F172A" } }, "Seu plano foi encerrado"),
      h("div", { style: { fontSize: 15, color: "#64748B", margin: "10px 0 24px", lineHeight: 1.55 } }, "O plano terminou em " + dataBR(c.ultimoDia) + ". Obrigado pela confiança, " + nome + ". Quando quiser voltar, é só chamar o " + prof + "."),
      wa ? h("a", { href: wa, target: "_blank", rel: "noopener noreferrer", style: { display: "block", background: "#FF5603", color: "#fff", borderRadius: 14, padding: "14px", fontSize: 15, fontWeight: 700, textDecoration: "none", marginBottom: 10 } }, "Quero voltar a treinar") : null,
      termo && !pendente ? h("button", { type: "button", onClick: () => pdfTermo(termo, studentName), style: { width: "100%", border: "1.5px solid #E2E8F0", background: "#fff", color: "#0F172A", borderRadius: 14, padding: "13px", fontSize: 15, fontWeight: 700, cursor: "pointer", marginBottom: 10, fontFamily: "inherit" } }, "Baixar termo de cancelamento") : null,
      h("button", { type: "button", onClick: () => {
        try {
          window.__LV_SUPA.auth.signOut().then(() => location.reload(), () => location.reload());
        } catch (e) {
          location.reload();
        }
      }, style: { width: "100%", border: "none", background: "none", color: "#64748B", fontSize: 14, fontWeight: 700, cursor: "pointer", padding: 10, fontFamily: "inherit" } }, "Sair")));
    if (!aviso) return null;
    return h("div", { style: { position: "fixed", left: 12, right: 12, bottom: 84, zIndex: 900, background: "#fff", border: "1.5px solid #fecaca", borderRadius: 16, padding: "14px 16px", boxShadow: "0 10px 30px rgba(15,23,42,.18)", maxWidth: 560, margin: "0 auto" } },
      h("button", { type: "button", onClick: () => {
        try {
          localStorage.setItem("lv_aviso_canc", hoje());
        } catch (e) {
        }
        setAviso(false);
      }, "aria-label": "Fechar", style: { position: "absolute", top: 8, right: 10, border: "none", background: "none", fontSize: 18, color: "#94a3b8", cursor: "pointer" } }, "×"),
      h("div", { style: { fontSize: 15, fontWeight: 800, color: "#0f172a", paddingRight: 20 } }, "Seu plano termina em " + dataBR(c.ultimoDia)),
      h("div", { style: { fontSize: 13, color: "#64748b", marginTop: 4, lineHeight: 1.45 } }, pendente ? "Falta assinar o termo de cancelamento." : "Até lá, seus treinos seguem normalmente."),
      pendente ? h("button", { type: "button", onClick: () => setDepois(false), style: { width: "100%", marginTop: 10, border: "none", background: "#FF5603", color: "#fff", borderRadius: 12, padding: "11px", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, "Assinar termo agora") : null);
  };

  // Minha conta: situação do cancelamento
  const CancelConta = ({ c, studentName }) => {
    const [termo, setTermo] = React.useState(undefined);
    const [ver, setVer] = React.useState(false);
    React.useEffect(() => {
      if (c.termoId) termos.porId(c.termoId).then(setTermo);
      else setTermo(null);
    }, [c.termoId]);
    const td = termo && termo.data || {};
    const assinado = td.status === "assinado";
    const b2 = (prim) => ({ width: "100%", border: prim ? "none" : "1.5px solid #E2E8F0", background: prim ? "#FF5603" : "#fff", color: prim ? "#fff" : "#0F172A", borderRadius: 14, padding: "13px", fontSize: 15, fontWeight: 700, cursor: "pointer", marginTop: 10, fontFamily: "inherit" });
    return h(React.Fragment, null,
      h("div", { style: { fontSize: 15, fontWeight: 700, color: "#0F172A" } }, "Plano cancelado"),
      h("div", { style: { fontSize: 13.5, color: "#64748B", marginTop: 4, lineHeight: 1.5 } }, "Seu acesso segue liberado até " + dataBR(c.ultimoDia) + "." + (termo ? assinado ? " Termo assinado em " + new Date(td.assinadoEm).toLocaleDateString("pt-BR") + "." : " Falta assinar o termo." : "")),
      termo && !assinado ? h("button", { type: "button", onClick: () => {
        try {
          sessionStorage.removeItem("lv_termo_depois");
        } catch (e) {
        }
        location.reload();
      }, style: b2(true) }, "Assinar termo") : null,
      termo && assinado ? h("button", { type: "button", onClick: () => setVer((v) => !v), style: b2(false) }, ver ? "Fechar termo" : "Ver termo") : null,
      ver ? h("div", { style: { fontSize: 13, color: "#334155", whiteSpace: "pre-wrap", background: "#F8FAFC", borderRadius: 12, padding: "14px", lineHeight: 1.55, maxHeight: 360, overflowY: "auto", marginTop: 10 } }, td.texto || "") : null,
      termo && assinado ? h("button", { type: "button", onClick: () => pdfTermo(termo, studentName), style: b2(true) }, "Baixar PDF do termo") : null);
  };

  // ---------- Trancamento (cláusula 4.5: anual até 30 dias/ano, semestral até 15, taxa de 50%) ----------
  const TRANC_TAXA = 0.5, TRANC_ANTEC = 7;
  const tMax = (b) => b && b.contratoTipo === "anual" ? 30 : 15;
  const diasEntre = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5) + 1;
  const trancAtual = (b) => {
    const t = b && b.trancamento;
    const h0 = hoje();
    return t && valida(t.inicio) && valida(t.fim) && t.fim >= h0 ? t : null;
  };
  const trancDiasUsados = (b) => {
    const desde = somaDias(hoje(), -365);
    return (b && b.trancamentos || []).filter((t) => valida(t.inicio) && valida(t.fim) && t.fim >= desde).reduce((a, t) => a + diasEntre(t.inicio, t.fim), 0);
  };
  const podeTrancar = (b) => !!(b && comPrazo(b) && (b.ativo || b.pendente) && !b.cortesia && !b.cancelamento);
  const pedidosTranc = {
    async pendentes() {
      try {
        const r = await fetch(LV_URL + "/rest/v1/pedidos_trancamento?select=*&data->>status=eq.pendente&order=created_at.desc", { headers: await cabecalhos() });
        return r.ok ? await r.json() : [];
      } catch (e) {
        return [];
      }
    },
    async doAluno(studentId) {
      try {
        const r = await fetch(LV_URL + "/rest/v1/pedidos_trancamento?select=*&student_id=eq." + encodeURIComponent(studentId) + "&order=created_at.desc", { headers: await cabecalhos() });
        return r.ok ? await r.json() : [];
      } catch (e) {
        return [];
      }
    },
    async criar(studentId, ownerId, dados) {
      const row = { id: "pt" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), student_id: studentId, owner_id: ownerId, created_at: new Date().toISOString(), data: { ...dados, status: "pendente" } };
      const r = await fetch(LV_URL + "/rest/v1/pedidos_trancamento", { method: "POST", headers: { ...await cabecalhos(), Prefer: "return=minimal" }, body: JSON.stringify(row) });
      if (!r.ok) throw new Error("falha");
      return row;
    },
    async atualizar(row, patch) {
      const data = { ...(row.data || {}), ...patch };
      if (typeof DB !== "undefined" && DB.save) await DB.save("pedidos_trancamento", row.id, data, row.student_id);
      return { ...row, data };
    }
  };
  // Valida um período de trancamento; devolve texto de erro ou ""
  const erroTranc = (b, inicio, fim, exigirAntec) => {
    if (!valida(inicio) || !valida(fim)) return "Preencha a data de saída e a de volta.";
    if (fim < inicio) return "A volta precisa ser depois da saída.";
    if (exigirAntec && inicio < somaDias(hoje(), TRANC_ANTEC)) return "O pedido precisa de " + TRANC_ANTEC + " dias de antecedência. A saída mais próxima é " + dataBR(somaDias(hoje(), TRANC_ANTEC)) + ".";
    const resta = tMax(b) - trancDiasUsados(b);
    if (diasEntre(inicio, fim) > resta) return "Restam " + Math.max(0, resta) + " dia(s) de trancamento no ano. Este período tem " + diasEntre(inicio, fim) + ".";
    if (valida(b.contratoFim) && fim > b.contratoFim) return "O trancamento precisa terminar até o fim do contrato (" + dataBR(b.contratoFim) + ").";
    return "";
  };
  const aplicarTranc = (st, setStudents, inicio, fim, pedidoId) => {
    setStudents((l) => l.map((x) => {
      if (x.id !== st.id) return x;
      const xb = x.billing || {};
      const t = { id: "tr" + Date.now().toString(36), inicio, fim, dias: diasEntre(inicio, fim), registradoEm: hoje(), pedidoId: pedidoId || null };
      return { ...x, billing: { ...xb, trancamento: t, trancamentos: (xb.trancamentos || []).concat([t]) } };
    }));
  };
  // Mensalidade que vence dentro de um trancamento sai com 50%; fora dele volta ao valor cheio
  const ajustarTrancamentos = (students, pagamentos, setPagamentos) => {
    const porAluno = {};
    (students || []).forEach((s) => {
      const tr = (s.billing && s.billing.trancamentos || []).filter((t) => valida(t.inicio) && valida(t.fim));
      porAluno[s.id] = { tr, valor: Number(s.billing && s.billing.valor) || 0 };
    });
    const mud = {};
    (pagamentos || []).forEach((pg) => {
      if (pg.status !== "previsto" || pg.tipo !== "mensal" || !pg.dataPrevista || !porAluno[pg.studentId]) return;
      const a = porAluno[pg.studentId];
      const dentro = a.tr.some((t) => pg.dataPrevista >= t.inicio && pg.dataPrevista <= t.fim);
      if (dentro && !pg.trancamento) {
        const cheio = Number(pg.valorPrevisto) || a.valor;
        mud[pg.id] = { trancamento: true, valorCheio: cheio, valorPrevisto: Math.round(cheio * TRANC_TAXA * 100) / 100, obs: ((pg.obs || "") + " Taxa de reserva de horário (trancamento).").trim() };
      } else if (!dentro && pg.trancamento) {
        mud[pg.id] = { trancamento: false, valorPrevisto: Number(pg.valorCheio) || a.valor, obs: String(pg.obs || "").replace(" Taxa de reserva de horário (trancamento).", "").replace("Taxa de reserva de horário (trancamento).", "").trim() };
      }
    });
    const ids = Object.keys(mud);
    if (!ids.length) return;
    setPagamentos((l) => l.map((pg) => mud[pg.id] ? { ...pg, ...mud[pg.id] } : pg));
  };

  // Painel: pedidos, trancamento atual e registro manual
  const TrancamentoPainel = ({ st, setStudents }) => {
    const b = st && st.billing || {};
    const [pedidos, setPedidos] = React.useState([]);
    const [form, setForm] = React.useState(null);
    const [erro, setErro] = React.useState("");
    React.useEffect(() => {
      let vivo = true;
      pedidosTranc.doAluno(st.id).then((l) => vivo && setPedidos(l));
      return () => {
        vivo = false;
      };
    }, [st.id]);
    const atual = trancAtual(b);
    const pend = pedidos.filter((p) => p.data && p.data.status === "pendente");
    if (!podeTrancar(b) && !atual && !pend.length) return null;
    const usados = trancDiasUsados(b);
    const valor = Number(b.valor) || 0;
    const box = { background: "#fff", border: "1.5px solid #ddd6fe", borderRadius: 14, padding: "12px 14px", marginBottom: 12 };
    const bt = (cor, cheio) => ({ flex: 1, width: "100%", marginTop: 8, border: cheio ? "none" : "1.5px solid " + cor + "55", background: cheio ? cor : "#fff", color: cheio ? "#fff" : cor, borderRadius: 10, padding: "10px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" });
    const campoP = { width: "100%", boxSizing: "border-box", border: "1.5px solid #e2e8f0", borderRadius: 10, padding: "9px 10px", fontSize: 14, fontFamily: "inherit", background: "#fff", marginBottom: 10 };
    const aprovar = async (p) => {
      const e = erroTranc(b, p.data.inicio, p.data.fim, false);
      if (e && !window.confirm(e + "\n\nAprovar mesmo assim?")) return;
      if (!e && !window.confirm("Aprovar o trancamento de " + st.name + " de " + dataBR(p.data.inicio) + " a " + dataBR(p.data.fim) + "?\n\nA mensalidade que vencer nesse período sai com 50% do valor.")) return;
      aplicarTranc(st, setStudents, p.data.inicio, p.data.fim, p.id);
      const novo = await pedidosTranc.atualizar(p, { status: "aprovado", resolvidoEm: new Date().toISOString() });
      setPedidos((l) => l.map((x) => x.id === p.id ? novo : x));
    };
    const recusar = async (p) => {
      const motivo = window.prompt("Motivo da recusa (o aluno vê no app):", "");
      if (motivo === null) return;
      const novo = await pedidosTranc.atualizar(p, { status: "recusado", resposta: motivo, resolvidoEm: new Date().toISOString() });
      setPedidos((l) => l.map((x) => x.id === p.id ? novo : x));
    };
    const destrancar = () => {
      if (!window.confirm("Destrancar o plano de " + st.name + " hoje?\n\nO aluno volta ao valor cheio a partir da próxima mensalidade.")) return;
      const fimNovo = somaDias(hoje(), -1) < atual.inicio ? null : somaDias(hoje(), -1);
      setStudents((l) => l.map((x) => {
        if (x.id !== st.id) return x;
        const xb = x.billing || {};
        const lista = (xb.trancamentos || []).map((t) => t.id === atual.id ? fimNovo ? { ...t, fim: fimNovo, dias: diasEntre(t.inicio, fimNovo), destrancadoEm: hoje() } : null : t).filter(Boolean);
        const nb = { ...xb, trancamentos: lista };
        delete nb.trancamento;
        return { ...x, billing: nb };
      }));
    };
    const salvarManual = () => {
      const e = erroTranc(b, form.inicio, form.fim, false);
      if (e) {
        setErro(e);
        return;
      }
      aplicarTranc(st, setStudents, form.inicio, form.fim, null);
      setForm(null);
    };
    return h("div", { style: box },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } },
        h("div", { style: { fontSize: 14, fontWeight: 800, color: "#0f172a" } }, "Trancamento"),
        h("span", { style: { fontSize: 11, fontWeight: 700, color: "#6d28d9", background: "#ede9fe", borderRadius: 99, padding: "3px 9px" } }, usados + " de " + tMax(b) + " dias usados no ano")),
      pend.map((p) => h("div", { key: p.id, style: { background: "#faf5ff", borderRadius: 10, padding: "10px 12px", marginTop: 10 } },
        h("div", { style: { fontSize: 13, fontWeight: 700, color: "#0f172a" } }, "Pedido: " + dataBR(p.data.inicio) + " a " + dataBR(p.data.fim) + " (" + diasEntre(p.data.inicio, p.data.fim) + " dias)"),
        h("div", { style: { fontSize: 12, color: "#64748b", marginTop: 3, lineHeight: 1.45 } }, "Enviado em " + new Date(p.created_at).toLocaleDateString("pt-BR") + (p.data.motivo ? " · " + p.data.motivo : "") + (valor ? " · taxa de " + moeda(valor * TRANC_TAXA) : "")),
        h("div", { style: { display: "flex", gap: 8 } },
          h("button", { type: "button", onClick: () => recusar(p), style: bt("#dc2626") }, "Recusar"),
          h("button", { type: "button", onClick: () => aprovar(p), style: bt("#6d28d9", true) }, "Aprovar")))),
      atual ? h(React.Fragment, null,
        h("div", { style: { fontSize: 12.5, color: "#475569", marginTop: 8, lineHeight: 1.6 } },
          (atual.inicio > hoje() ? "Trancamento agendado: " : "Plano trancado: ") + dataBR(atual.inicio) + " a " + dataBR(atual.fim) + " (" + atual.dias + " dias)", h("br"),
          "Horário reservado. Mensalidade do período com taxa de " + (valor ? moeda(valor * TRANC_TAXA) : "50%") + "."),
        h("button", { type: "button", onClick: destrancar, style: bt("#6d28d9") }, atual.inicio > hoje() ? "Cancelar trancamento agendado" : "Destrancar agora"))
      : podeTrancar(b) && !form ? h("button", { type: "button", onClick: () => {
        setErro("");
        setForm({ inicio: hoje(), fim: somaDias(hoje(), Math.max(0, Math.min(tMax(b) - usados, tMax(b)) - 1)) });
      }, style: bt("#6d28d9") }, "Trancar plano") : null,
      form ? h("div", { style: { marginTop: 10 } },
        h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } },
          h("div", null, h("div", { style: rot }, "Saída"), h("input", { type: "date", value: form.inicio, onChange: (e) => setForm((f) => ({ ...f, inicio: e.target.value })), style: campoP })),
          h("div", null, h("div", { style: rot }, "Volta (último dia trancado)"), h("input", { type: "date", value: form.fim, onChange: (e) => setForm((f) => ({ ...f, fim: e.target.value })), style: campoP }))),
        valida(form.inicio) && valida(form.fim) && form.fim >= form.inicio ? h("div", { style: { fontSize: 12, color: "#64748b", marginBottom: 6 } }, diasEntre(form.inicio, form.fim) + " dias · restam " + Math.max(0, tMax(b) - usados) + " no ano") : null,
        erro ? h("div", { style: { fontSize: 12.5, color: "#dc2626", marginBottom: 6 } }, erro) : null,
        h("div", { style: { display: "flex", gap: 8 } },
          h("button", { type: "button", onClick: () => setForm(null), style: bt("#64748b") }, "Voltar"),
          h("button", { type: "button", onClick: salvarManual, style: bt("#6d28d9", true) }, "Registrar trancamento"))) : null);
  };

  // App do aluno: pedir trancamento (Minha conta)
  const TrancConta = ({ b, studentId, ownerId, studentName, wa, prof }) => {
    const [pedidos, setPedidos] = React.useState(null);
    const [form, setForm] = React.useState(null);
    const [erro, setErro] = React.useState("");
    const [enviando, setEnviando] = React.useState(false);
    React.useEffect(() => {
      pedidosTranc.doAluno(studentId).then(setPedidos);
    }, [studentId]);
    const ESC = "#0F172A", CINZA = "#64748B";
    const atual = trancAtual(b);
    const usados = trancDiasUsados(b);
    const resta = Math.max(0, tMax(b) - usados);
    const pend = (pedidos || []).find((p) => p.data && p.data.status === "pendente");
    const ultimo = (pedidos || []).find((p) => p.data && p.data.status === "recusado" && p.data.resolvidoEm && Date.now() - new Date(p.data.resolvidoEm).getTime() < 30 * 864e5);
    const campoA = { width: "100%", boxSizing: "border-box", border: "1.5px solid #E2E8F0", borderRadius: 12, padding: "11px 12px", fontSize: 15, fontFamily: "inherit", background: "#fff", marginBottom: 10 };
    const b2 = (prim) => ({ width: "100%", border: prim ? "none" : "1.5px solid #E2E8F0", background: prim ? "#6D28D9" : "#fff", color: prim ? "#fff" : ESC, borderRadius: 14, padding: "13px", fontSize: 15, fontWeight: 700, cursor: "pointer", marginTop: 10, fontFamily: "inherit" });
    const valor = Number(b.valor) || 0;
    const enviar = async () => {
      const e = erroTranc(b, form.inicio, form.fim, true);
      if (e) {
        setErro(e);
        return;
      }
      setEnviando(true);
      setErro("");
      try {
        const row = await pedidosTranc.criar(studentId, ownerId, { inicio: form.inicio, fim: form.fim, motivo: String(form.motivo || "").trim(), nome: studentName || "", plano: b.plano || "" });
        setPedidos((l) => [row, ...(l || [])]);
        setForm(null);
      } catch (er) {
        setErro("Não consegui enviar agora. Verifique sua internet e tente de novo.");
      }
      setEnviando(false);
    };
    if (pedidos === null) return h("div", { style: { fontSize: 14, color: CINZA } }, "Carregando...");
    if (atual) return h(React.Fragment, null,
      h("div", { style: { fontSize: 15, fontWeight: 700, color: ESC } }, atual.inicio > hoje() ? "Trancamento aprovado" : "Plano trancado"),
      h("div", { style: { fontSize: 13.5, color: CINZA, marginTop: 4, lineHeight: 1.5 } }, "De " + dataBR(atual.inicio) + " a " + dataBR(atual.fim) + ". Seu horário continua reservado, e a mensalidade do período fica em 50% do valor" + (valor ? " (" + moeda(valor * TRANC_TAXA) + ")" : "") + "."));
    if (pend) return h(React.Fragment, null,
      h("div", { style: { fontSize: 15, fontWeight: 700, color: ESC } }, "Pedido enviado"),
      h("div", { style: { fontSize: 13.5, color: CINZA, marginTop: 4, lineHeight: 1.5 } }, "Você pediu para trancar de " + dataBR(pend.data.inicio) + " a " + dataBR(pend.data.fim) + ". O " + prof + " vai confirmar em breve."));
    if (!form) return h(React.Fragment, null,
      ultimo ? h("div", { style: { fontSize: 13, color: "#B91C1C", background: "#FEF2F2", borderRadius: 10, padding: "10px 12px", marginBottom: 10, lineHeight: 1.45 } }, "Seu último pedido não foi aprovado" + (ultimo.data.resposta ? ": " + ultimo.data.resposta : ".")) : null,
      h("div", { style: { fontSize: 13.5, color: CINZA, lineHeight: 1.5 } }, "Vai viajar ou precisa de uma pausa? Você pode trancar o plano por até " + tMax(b) + " dias no ano, com " + TRANC_ANTEC + " dias de antecedência. Seu horário fica guardado e a mensalidade do período cai para 50% do valor" + (valor ? " (" + moeda(valor * TRANC_TAXA) + ")" : "") + "."),
      h("div", { style: { fontSize: 13, color: ESC, fontWeight: 700, marginTop: 8 } }, "Disponível: " + resta + " dia(s)"),
      resta > 0 ? h("button", { type: "button", onClick: () => {
        const ini = somaDias(hoje(), TRANC_ANTEC);
        setForm({ inicio: ini, fim: somaDias(ini, Math.min(resta, 14) - 1), motivo: "" });
        setErro("");
      }, style: b2(false) }, "Solicitar trancamento") : null);
    return h(React.Fragment, null,
      h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } },
        h("div", null, h("div", { style: { fontSize: 12.5, fontWeight: 700, color: "#475569", marginBottom: 5 } }, "Saída"), h("input", { type: "date", min: somaDias(hoje(), TRANC_ANTEC), value: form.inicio, onChange: (e) => setForm((f) => ({ ...f, inicio: e.target.value })), style: campoA })),
        h("div", null, h("div", { style: { fontSize: 12.5, fontWeight: 700, color: "#475569", marginBottom: 5 } }, "Último dia fora"), h("input", { type: "date", min: form.inicio, value: form.fim, onChange: (e) => setForm((f) => ({ ...f, fim: e.target.value })), style: campoA }))),
      valida(form.inicio) && valida(form.fim) && form.fim >= form.inicio ? h("div", { style: { fontSize: 13, color: CINZA, marginBottom: 8 } }, diasEntre(form.inicio, form.fim) + " dia(s) de " + resta + " disponíveis") : null,
      h("div", { style: { fontSize: 12.5, fontWeight: 700, color: "#475569", marginBottom: 5 } }, "Motivo (opcional)"),
      h("input", { value: form.motivo, onChange: (e) => setForm((f) => ({ ...f, motivo: e.target.value })), placeholder: "Ex.: viagem de férias", style: campoA }),
      erro ? h("div", { style: { fontSize: 13, color: "#DC2626", marginBottom: 6, lineHeight: 1.45 } }, erro) : null,
      h("button", { type: "button", onClick: enviar, disabled: enviando, style: { ...b2(true), opacity: enviando ? 0.6 : 1 } }, enviando ? "Enviando..." : "Enviar pedido"),
      h("button", { type: "button", onClick: () => setForm(null), style: b2(false) }, "Voltar"));
  };

  // ---------- Mudança de plano (cláusula 4.6): upgrade na hora com proporcional, downgrade com 30 dias, contrato novo e aditivo ----------
  const ADITIVO_PADRAO = "TERMO ADITIVO DE MUDANÇA DE PLANO\n\nEu, {nome}, CPF {cpf}, e Wellington Brito, Personal Trainer, CREF 089836-G/SP, acordamos a mudança do meu plano, conforme a cláusula 4.6 do contrato.\n\n1. Plano anterior: {plano_anterior}, {valor_anterior} por mês.\n\n2. Novo plano: {plano_novo}, {valor_novo} por mês, a partir de {data_inicio}.\n\n3. {regra_cobranca}\n\n4. Inicia-se nova vigência contratual ({tipo_contrato}) a partir de {data_inicio}{data_fim_txt}.\n\n5. As demais cláusulas do contrato permanecem inalteradas.\n\nSão Bernardo do Campo, {data}.";
  const VARS_ADITIVO = ["{nome}", "{cpf}", "{plano_anterior}", "{valor_anterior}", "{plano_novo}", "{valor_novo}", "{data_inicio}", "{regra_cobranca}", "{tipo_contrato}", "{data_fim_txt}", "{data}"];
  const num = (v) => Number(String(v == null ? "" : v).replace(",", ".")) || 0;
  const moedaZ = (v) => num(v) > 0 ? moeda(v) : "R$ 0,00";
  const rotMud = (de, para) => num(para) > num(de) ? "Upgrade" : num(para) < num(de) ? "Downgrade" : "Mudança de plano (mesmo valor)";
  const proxVenc = (b, v) => typeof proximoVencimentoMensal === "function" ? proximoVencimentoMensal(b, v) : somaDias(v, 30);
  // Quando a mudança vale e quanto custa o proporcional
  const calcMudanca = (b, novoValor, dataPedido) => {
    const atual = num(b.valor), novo = num(novoValor);
    const up = novo >= atual;
    if (up) {
      const v = valida(b.vencimento) && b.vencimento > dataPedido ? b.vencimento : null;
      const dias = v ? diasEntre(dataPedido, v) - 1 : 0;
      const prop = v ? Math.round((novo - atual) * Math.min(dias, 30) / 30 * 100) / 100 : 0;
      return { up, efetivaEm: dataPedido, dias, proporcional: prop, ateVenc: v };
    }
    const limite = somaDias(dataPedido, 30);
    let v = valida(b.vencimento) ? b.vencimento : limite, g = 0;
    while (v < limite && g < 24) {
      v = proxVenc(b, v);
      g++;
    }
    return { up, efetivaEm: v, dias: 0, proporcional: 0, ateVenc: null };
  };
  const aplicarNoBilling = (xb, m) => {
    const hist = (xb.contratoHistorico || []).concat(valida(xb.contratoInicio) || xb.plano ? [{ tipo: xb.contratoTipo || "mensal", inicio: xb.contratoInicio || "", fim: somaDias(m.efetivaEm, -1), plano: xb.plano || "", valor: xb.valor || "", mudancaEm: m.efetivaEm }] : []);
    return { ...xb, plano: m.para.plano, valor: String(m.para.valor), contratoTipo: m.para.tipo, contratoInicio: m.efetivaEm, contratoFim: fimDe(m.efetivaEm, m.para.tipo), contratoHistorico: hist, mudanca: { ...m, proporcionalLancado: xb.mudanca && xb.mudanca.id === m.id ? !!xb.mudanca.proporcionalLancado : !!m.proporcionalLancado, aplicado: true } };
  };
  const pedidosMud = {
    async pendentes() {
      try {
        const r = await fetch(LV_URL + "/rest/v1/pedidos_mudanca?select=*&data->>status=eq.pendente&order=created_at.desc", { headers: await cabecalhos() });
        return r.ok ? await r.json() : [];
      } catch (e) {
        return [];
      }
    },
    async doAluno(studentId) {
      try {
        const r = await fetch(LV_URL + "/rest/v1/pedidos_mudanca?select=*&student_id=eq." + encodeURIComponent(studentId) + "&order=created_at.desc", { headers: await cabecalhos() });
        return r.ok ? await r.json() : [];
      } catch (e) {
        return [];
      }
    },
    async criar(studentId, ownerId, dados) {
      const row = { id: "pm" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), student_id: studentId, owner_id: ownerId, created_at: new Date().toISOString(), data: { ...dados, status: "pendente" } };
      const r = await fetch(LV_URL + "/rest/v1/pedidos_mudanca", { method: "POST", headers: { ...await cabecalhos(), Prefer: "return=minimal" }, body: JSON.stringify(row) });
      if (!r.ok) throw new Error("falha");
      return row;
    },
    async atualizar(row, patch) {
      const data = { ...(row.data || {}), ...patch };
      if (typeof DB !== "undefined" && DB.save) await DB.save("pedidos_mudanca", row.id, data, row.student_id);
      return { ...row, data };
    }
  };
  const catalogoPlanos = async () => {
    if (window.__lvPlanos && window.__lvPlanos.length) return window.__lvPlanos;
    try {
      const r = await fetch(LV_URL + "/rest/v1/planos?select=*&order=created_at.asc", { headers: await cabecalhos() });
      return r.ok ? (await r.json()).map((x) => x.data) : [];
    } catch (e) {
      return [];
    }
  };

  // Efeito do painel: aplica downgrade no dia, ajusta mensalidades e lança o proporcional do upgrade
  const aplicarMudancas = (students, setStudents, pagamentos, setPagamentos) => {
    const h0 = hoje();
    const novosPg = [], mudPg = {}, mudSt = {};
    (students || []).forEach((s) => {
      let m = s.billing && s.billing.mudanca;
      if (!m || !m.id) return;
      if (!m.aplicado && !m.cancelada && !m.up && num(m.para.valor) === num(m.de.valor)) m = { ...m, up: true, efetivaEm: m.registradoEm && m.registradoEm < m.efetivaEm ? m.registradoEm : h0 };
      if (m.cancelada) {
        (pagamentos || []).forEach((pg) => {
          if (pg.studentId === s.id && pg.status === "previsto" && pg.mudancaId === m.id && pg.valorAntesMudanca != null) mudPg[pg.id] = { valorPrevisto: pg.valorAntesMudanca, plano: pg.planoAntesMudanca || pg.plano, mudancaId: null };
        });
        mudSt[s.id] = (xb) => {
          const nb = { ...xb };
          delete nb.mudanca;
          return nb;
        };
        return;
      }
      if (m.up && m.proporcional > 0 && !m.proporcionalLancado) {
        novosPg.push({ id: "pg" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), studentId: s.id, tipo: "avulso", plano: m.para.plano, dataPrevista: m.efetivaEm, valorPrevisto: m.proporcional, dataPagamento: null, valorPago: null, status: "previsto", origem: "mudanca", agendaEntryId: null, obs: "Diferença proporcional da mudança de plano (" + m.dias + " dias)", createdAt: h0 });
        mudSt[s.id] = (xb) => ({ ...xb, mudanca: { ...xb.mudanca, proporcionalLancado: true } });
      }
      (pagamentos || []).forEach((pg) => {
        if (pg.studentId !== s.id || pg.status !== "previsto" || pg.tipo !== "mensal" || !pg.dataPrevista || pg.trancamento) return;
        const entra = m.up ? pg.dataPrevista > m.efetivaEm : pg.dataPrevista >= m.efetivaEm;
        if (entra && pg.mudancaId !== m.id) mudPg[pg.id] = { valorPrevisto: num(m.para.valor), plano: m.para.plano, mudancaId: m.id, valorAntesMudanca: pg.valorPrevisto, planoAntesMudanca: pg.plano };
      });
      if (!m.aplicado && m.efetivaEm <= h0) {
        const ant = mudSt[s.id];
        mudSt[s.id] = (xb) => aplicarNoBilling(ant ? ant(xb) : xb, m);
      }
    });
    if (novosPg.length || Object.keys(mudPg).length) setPagamentos((l) => l.map((pg) => mudPg[pg.id] ? { ...pg, ...mudPg[pg.id] } : pg).concat(novosPg));
    if (Object.keys(mudSt).length) setStudents((l) => l.map((x) => mudSt[x.id] ? { ...x, billing: mudSt[x.id](x.billing || {}) } : x));
  };

  // Painel: pedidos, mudança agendada, aditivo e registro manual
  const MudancaPainel = ({ st, setStudents, assin }) => {
    const b = st && st.billing || {};
    const m = b.mudanca;
    const [pedidos, setPedidos] = React.useState([]);
    const [planos, setPlanos] = React.useState([]);
    const [form, setForm] = React.useState(null);
    const [modeloTxt, setModeloTxt] = React.useState(null);
    const [editTexto, setEditTexto] = React.useState(null);
    const [salvando, setSalvando] = React.useState(false);
    const [termo, setTermo] = React.useState(undefined);
    const [modal, setModal] = React.useState(null);
    React.useEffect(() => {
      let vivo = true;
      pedidosMud.doAluno(st.id).then((l) => vivo && setPedidos(l));
      catalogoPlanos().then((l) => vivo && setPlanos((l || []).filter((p) => p && p.nome)));
      return () => {
        vivo = false;
      };
    }, [st.id]);
    const carregarTermo = () => {
      if (m && m.termoId) termos.porId(m.termoId).then(setTermo);
      else setTermo(null);
    };
    React.useEffect(carregarTermo, [m && m.termoId]);
    if (b.cancelamento || !temContrato(b)) return null;
    const pend = pedidos.filter((p) => p.data && p.data.status === "pendente");
    const ad = assin && assin.data || {};
    const box = { background: "#fff", border: "1.5px solid #bfdbfe", borderRadius: 14, padding: "12px 14px", marginBottom: 12 };
    const bt = (cor, cheio) => ({ flex: 1, width: "100%", marginTop: 8, border: cheio ? "none" : "1.5px solid " + cor + "55", background: cheio ? cor : "#fff", color: cheio ? "#fff" : cor, borderRadius: 10, padding: "10px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" });
    const campoP = { width: "100%", boxSizing: "border-box", border: "1.5px solid #e2e8f0", borderRadius: 10, padding: "9px 10px", fontSize: 14, fontFamily: "inherit", background: "#fff", marginBottom: 10 };
    const calc = form ? calcMudanca(b, form.valor, form.dataPedido) : null;
    const vars = (f, c) => ({
      nome: ad.nomeDigitado || st.name || "",
      cpf: ad.cpf || st.cpf || "",
      plano_anterior: b.plano || "atual",
      valor_anterior: moedaZ(b.valor),
      plano_novo: f.plano,
      valor_novo: moedaZ(f.valor),
      data_inicio: dataBR(c.efetivaEm),
      regra_cobranca: c.up && num(f.valor) === num(b.valor) ? "Como o valor mensal permanece o mesmo, a mudança vale a partir de " + dataBR(c.efetivaEm) + ", sem diferença a cobrar." : c.up ? c.proporcional > 0 ? "Por se tratar de mudança para plano de maior valor, o novo valor vale a partir de " + dataBR(c.efetivaEm) + ", e será cobrada a diferença proporcional de " + moeda(c.proporcional) + ", referente a " + c.dias + " dia(s) até " + dataBR(c.ateVenc) + "." : "Por se tratar de mudança para plano de maior valor, o novo valor vale a partir de " + dataBR(c.efetivaEm) + "." : "Por se tratar de mudança para plano de menor valor, solicitada em " + dataBR(f.dataPedido) + ", o novo valor passa a valer a partir da mensalidade com vencimento em " + dataBR(c.efetivaEm) + ". Até lá, permanece o valor atual.",
      tipo_contrato: (TIPOS[f.tipo] || TIPOS.mensal).rot.toLowerCase(),
      data_fim_txt: fimDe(c.efetivaEm, f.tipo) ? " até " + dataBR(fimDe(c.efetivaEm, f.tipo)) : ", com renovação mensal",
      data: dataBR(hoje())
    });
    const texto = form && modeloTxt !== null ? editTexto !== null ? editTexto : preencherTermo(modeloTxt, vars(form, calc)) : "";
    const abrir = async (ped) => {
      const p0 = ped ? planos.find((p) => p.nome === ped.data.plano) : null;
      setForm({ pedido: ped || null, plano: ped ? ped.data.plano : "", valor: ped ? String(ped.data.valor || (p0 && p0.valor) || "") : "", tipo: b.contratoTipo || "mensal", dataPedido: ped ? iso(new Date(ped.created_at)) : hoje() });
      setEditTexto(null);
      setModeloTxt(await termos.modelo("__modelo_aditivo__", ADITIVO_PADRAO));
    };
    const escolherPlano = (nome) => {
      const p = planos.find((x) => x.nome === nome);
      setForm((f) => ({ ...f, plano: nome, valor: p ? String(num(p.valor)) : f.valor }));
      setEditTexto(null);
    };
    const confirmar = async () => {
      if (!form.plano) {
        alert("Escolha o novo plano.");
        return;
      }
      if (num(form.valor) === num(b.valor) && form.plano === b.plano) {
        alert("O plano e o valor são os mesmos de hoje.");
        return;
      }
      const c = calc;
      const msg = rotMud(b.valor, form.valor) + " de " + st.name + ":\n" + (b.plano || "plano atual") + " " + moedaZ(b.valor) + " → " + form.plano + " " + moedaZ(form.valor) + "\n\nVale a partir de " + dataBR(c.efetivaEm) + (c.proporcional > 0 ? "\nDiferença proporcional: " + moeda(c.proporcional) : "") + "\nNovo contrato " + (TIPOS[form.tipo] || TIPOS.mensal).rot.toLowerCase() + " a partir dessa data.\n\nConfirmar?";
      if (!window.confirm(msg)) return;
      setSalvando(true);
      const tid = "ta" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const ok = await termos.salvar(tid, { tipo: "aditivo", status: "pendente", texto, nomeAluno: ad.nomeDigitado || st.name || "", cpf: ad.cpf || st.cpf || "", criadoEm: new Date().toISOString() }, st.id);
      if (!ok) {
        setSalvando(false);
        alert("Não consegui salvar o aditivo. Verifique a conexão e tente de novo.");
        return;
      }
      const mud = { id: "md" + Date.now().toString(36), up: c.up, de: { plano: b.plano || "", valor: b.valor || "", tipo: b.contratoTipo || "" }, para: { plano: form.plano, valor: String(num(form.valor)), tipo: form.tipo }, dataPedido: form.dataPedido, efetivaEm: c.efetivaEm, dias: c.dias, proporcional: c.proporcional, proporcionalLancado: false, aplicado: false, termoId: tid, registradoEm: hoje(), pedidoId: form.pedido ? form.pedido.id : null };
      setStudents((l) => l.map((x) => {
        if (x.id !== st.id) return x;
        const xb = { ...(x.billing || {}), mudanca: mud };
        return { ...x, billing: mud.efetivaEm <= hoje() ? aplicarNoBilling(xb, mud) : xb };
      }));
      if (form.pedido) {
        const novo = await pedidosMud.atualizar(form.pedido, { status: "aprovado", resolvidoEm: new Date().toISOString() });
        setPedidos((l) => l.map((x) => x.id === novo.id ? novo : x));
      }
      setSalvando(false);
      setForm(null);
    };
    const recusar = async (p) => {
      const motivo = window.prompt("Motivo da recusa (o aluno vê no app):", "");
      if (motivo === null) return;
      const novo = await pedidosMud.atualizar(p, { status: "recusado", resposta: motivo, resolvidoEm: new Date().toISOString() });
      setPedidos((l) => l.map((x) => x.id === p.id ? novo : x));
    };
    const cancelarAgendada = async () => {
      if (!window.confirm("Cancelar a mudança agendada para " + dataBR(m.efetivaEm) + "?\n\nO plano e as mensalidades continuam como estão hoje, e o aditivo é revogado.")) return;
      if (termo && termo.id) await termos.salvar(termo.id, { ...(termo.data || {}), status: "revogado", revogadoEm: new Date().toISOString() }, st.id);
      setStudents((l) => l.map((x) => x.id === st.id ? { ...x, billing: { ...x.billing, mudanca: { ...x.billing.mudanca, cancelada: true } } } : x));
    };
    const assinarAqui = async (a) => {
      const novo = { ...(termo && termo.data || {}), status: "assinado", assinatura: a, assinadoEm: new Date().toISOString(), assinadoOnde: "presencial" };
      const ok = await termos.salvar(termo.id, novo, st.id);
      if (!ok) throw new Error("falha");
      setTermo({ ...termo, data: novo });
      setModal(null);
    };
    const td = termo && termo.data || {};
    const assinado = td.status === "assinado";
    const mostrarMud = m && !m.cancelada && (!m.aplicado || termo && td.status === "pendente" || m.registradoEm && diasEntre(m.registradoEm, hoje()) <= 30);
    return h("div", { style: box },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } },
        h("div", { style: { fontSize: 14, fontWeight: 800, color: "#0f172a" } }, "Mudança de plano"),
        mostrarMud && termo !== undefined ? h("span", { style: { fontSize: 11, fontWeight: 700, borderRadius: 99, padding: "3px 9px", color: assinado ? "#15803d" : "#b45309", background: assinado ? "#dcfce7" : "#fef3c7" } }, !termo ? "Sem aditivo" : assinado ? "Aditivo assinado" : td.status === "revogado" ? "Aditivo revogado" : "Aditivo pendente") : null),
      pend.map((p) => h("div", { key: p.id, style: { background: "#eff6ff", borderRadius: 10, padding: "10px 12px", marginTop: 10 } },
        h("div", { style: { fontSize: 13, fontWeight: 700, color: "#0f172a" } }, "Pedido: " + (p.data.planoAtual || b.plano || "atual") + " → " + p.data.plano + " (" + moedaZ(p.data.valor) + ")"),
        h("div", { style: { fontSize: 12, color: "#64748b", marginTop: 3 } }, "Enviado em " + new Date(p.created_at).toLocaleDateString("pt-BR") + (p.data.obs ? " · " + p.data.obs : "")),
        h("div", { style: { display: "flex", gap: 8 } },
          h("button", { type: "button", onClick: () => recusar(p), style: bt("#dc2626") }, "Recusar"),
          h("button", { type: "button", onClick: () => abrir(p), style: bt("#1d4ed8", true) }, "Aprovar")))),
      mostrarMud ? h("div", { style: { fontSize: 12.5, color: "#475569", marginTop: 8, lineHeight: 1.6 } },
        rotMud(m.de.valor, m.para.valor) + ": " + (m.de.plano || "plano anterior") + " " + moedaZ(m.de.valor) + " → " + m.para.plano + " " + moedaZ(m.para.valor), h("br"),
        (m.aplicado ? "Em vigor desde " : "Agendado para ") + dataBR(m.efetivaEm) + (m.proporcional > 0 ? " · proporcional de " + moeda(m.proporcional) + " lançado" : "")) : null,
      mostrarMud && !m.aplicado ? h("button", { type: "button", onClick: cancelarAgendada, style: bt("#64748b") }, "Cancelar mudança agendada") : null,
      mostrarMud && termo && !assinado && td.status === "pendente" ? h("button", { type: "button", onClick: () => setModal("assinar"), style: bt("#FF5603", true) }, "Assinar aditivo agora no meu celular") : null,
      mostrarMud && termo ? h("div", { style: { display: "flex", gap: 8 } },
        h("button", { type: "button", onClick: () => setModal("ver"), style: bt("#334155") }, "Ver aditivo"),
        assinado ? h("button", { type: "button", onClick: () => pdfTermo(termo, st.name, "termo-aditivo"), style: bt("#334155") }, "Baixar PDF") : h("button", { type: "button", onClick: carregarTermo, style: bt("#334155") }, "Atualizar")) : null,
      !form && !(m && !m.aplicado && !m.cancelada) ? h("button", { type: "button", onClick: () => abrir(null), style: bt("#1d4ed8") }, "Mudar plano (upgrade ou downgrade)") : null,
      form ? h(Modal, { title: "Mudar plano", onClose: () => setForm(null) },
        h("div", { style: { fontSize: 12.5, color: "#64748b", lineHeight: 1.45, marginBottom: 12 } }, "Plano atual: " + (b.plano || "sem nome") + " · " + moedaZ(b.valor) + (valida(b.vencimento) ? " · vence " + dataBR(b.vencimento) : "")),
        h("div", { style: rot }, "Novo plano"),
        h("select", { value: form.plano, onChange: (e) => escolherPlano(e.target.value), style: campoP }, [h("option", { key: "", value: "" }, "Selecione")].concat(planos.map((p) => h("option", { key: p.id || p.nome, value: p.nome }, p.nome + (num(p.valor) ? " · " + moeda(p.valor) : ""))))),
        h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } },
          h("div", null, h("div", { style: rot }, "Valor mensal (R$)"), h("input", { type: "number", inputMode: "decimal", value: form.valor, onChange: (e) => {
            setForm((f) => ({ ...f, valor: e.target.value }));
            setEditTexto(null);
          }, style: campoP })),
          h("div", null, h("div", { style: rot }, "Data do pedido"), h("input", { type: "date", value: form.dataPedido, onChange: (e) => {
            setForm((f) => ({ ...f, dataPedido: e.target.value }));
            setEditTexto(null);
          }, style: campoP }))),
        h("div", { style: rot }, "Novo contrato"),
        h("select", { value: form.tipo, onChange: (e) => {
          setForm((f) => ({ ...f, tipo: e.target.value }));
          setEditTexto(null);
        }, style: campoP }, TIPOS_OPTS.map((o) => h("option", { key: o.v, value: o.v }, o.l))),
        form.plano && valida(form.dataPedido) ? h("div", { style: { background: calc.up ? "#eff6ff" : "#fff7ed", borderRadius: 10, padding: "10px 12px", fontSize: 12.5, color: "#334155", lineHeight: 1.6, marginBottom: 10 } },
          h("b", null, rotMud(b.valor, form.valor)), h("br"),
          "Vale a partir de " + dataBR(calc.efetivaEm) + (calc.up ? "" : " (1ª mensalidade após 30 dias)"), h("br"),
          calc.up ? calc.proporcional > 0 ? "Diferença proporcional: " + moeda(calc.proporcional) + " (" + calc.dias + " dias até " + dataBR(calc.ateVenc) + ")" : "Sem proporcional a cobrar" : "Até lá, cobra o valor atual", h("br"),
          "Contrato " + (TIPOS[form.tipo] || TIPOS.mensal).rot.toLowerCase() + ": " + dataBR(calc.efetivaEm) + (fimDe(calc.efetivaEm, form.tipo) ? " a " + dataBR(fimDe(calc.efetivaEm, form.tipo)) : "")) : null,
        form.plano ? h(React.Fragment, null,
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", margin: "4px 0 6px" } },
            h("div", { style: { fontSize: 13, fontWeight: 800, color: "#0f172a" } }, "Termo aditivo"),
            h("button", { type: "button", onClick: () => setEditTexto(editTexto === null ? texto : null), style: { border: "none", background: "none", color: "#c2410c", fontSize: 12.5, fontWeight: 700, cursor: "pointer" } }, editTexto === null ? "Editar texto" : "Voltar ao modelo")),
          modeloTxt === null ? h("div", { style: { fontSize: 13, color: "#94a3b8" } }, "Carregando modelo...") : editTexto !== null ? h("textarea", { value: editTexto, onChange: (e) => setEditTexto(e.target.value), rows: 12, style: { ...campoP, fontSize: 13, lineHeight: 1.5, resize: "vertical" } }) : h("div", { style: { fontSize: 12.5, color: "#334155", whiteSpace: "pre-wrap", background: "#f8fafc", borderRadius: 10, padding: "12px", lineHeight: 1.5, maxHeight: 240, overflowY: "auto", marginBottom: 10 } }, texto),
          h("button", { type: "button", onClick: confirmar, disabled: salvando || modeloTxt === null, style: { ...bt("#1d4ed8", true), padding: "12px", fontSize: 14, opacity: salvando ? 0.6 : 1 } }, salvando ? "Registrando..." : "Confirmar mudança e gerar aditivo")) : null) : null,
      modal === "assinar" && termo ? h(Modal, { title: "Assinatura do aditivo", onClose: () => setModal(null) },
        h("div", { style: { fontSize: 12.5, color: "#64748b", marginBottom: 12, lineHeight: 1.45 } }, "Entregue o celular ao aluno para ler e assinar."),
        h(TermoAssinar, { termo, nomePadrao: td.nomeAluno, cpfPadrao: td.cpf, onAssinar: assinarAqui, rotuloAceite: "Li o termo aditivo e concordo com a mudança de plano." })) : null,
      modal === "ver" && termo ? h(Modal, { title: "Termo aditivo", onClose: () => setModal(null) },
        h("div", { style: { fontSize: 12.5, color: "#334155", whiteSpace: "pre-wrap", background: "#f8fafc", borderRadius: 10, padding: "12px", lineHeight: 1.5, marginBottom: 12 } }, td.texto || ""),
        assinado && td.assinatura && td.assinatura.assinaturaImg ? h("img", { src: td.assinatura.assinaturaImg, alt: "Assinatura", style: { width: "100%", maxWidth: 320, border: "1.5px solid #e2e8f0", borderRadius: 9 } }) : null) : null);
  };

  // Planos com "Promoção" ou "Ex-alunos" no nome não aparecem para o aluno na troca de plano
  const planoReservado = (p) => /promo|ex[\s-]?alun/i.test(String(p.nome || ""));
  const detalhePlano = (p) => [String(p.frequencia || "").replace("/", " por "), p.duracaoContrato && TIPOS[p.duracaoContrato] ? TIPOS[p.duracaoContrato].rot.toLowerCase() : ""].filter(Boolean).join(" · ");

  // App do aluno: pedir mudança de plano (Minha conta)
  const MudancaConta = ({ b, studentId, ownerId, studentName, prof }) => {
    const [pedidos, setPedidos] = React.useState(null);
    const [planos, setPlanos] = React.useState([]);
    const [esc, setEsc] = React.useState(null);
    const [abrir, setAbrir] = React.useState(false);
    const [erro, setErro] = React.useState("");
    const [enviando, setEnviando] = React.useState(false);
    React.useEffect(() => {
      pedidosMud.doAluno(studentId).then(setPedidos);
      catalogoPlanos().then((l) => setPlanos((l || []).filter((p) => p && p.nome && !p.cortesia && num(p.valor) > 0 && p.nome !== b.plano && !planoReservado(p))));
    }, [studentId]);
    const ESC = "#0F172A", CINZA = "#64748B";
    const b2 = (prim) => ({ width: "100%", border: prim ? "none" : "1.5px solid #E2E8F0", background: prim ? "#1D4ED8" : "#fff", color: prim ? "#fff" : ESC, borderRadius: 14, padding: "13px", fontSize: 15, fontWeight: 700, cursor: "pointer", marginTop: 10, fontFamily: "inherit" });
    const m = b.mudanca;
    const pend = (pedidos || []).find((p) => p.data && p.data.status === "pendente");
    const recusado = (pedidos || []).find((p) => p.data && p.data.status === "recusado" && p.data.resolvidoEm && Date.now() - new Date(p.data.resolvidoEm).getTime() < 30 * 864e5);
    if (pedidos === null) return h("div", { style: { fontSize: 14, color: CINZA } }, "Carregando...");
    if (m && !m.aplicado && !m.cancelada) return h(React.Fragment, null,
      h("div", { style: { fontSize: 15, fontWeight: 700, color: ESC } }, "Mudança agendada"),
      h("div", { style: { fontSize: 13.5, color: CINZA, marginTop: 4, lineHeight: 1.5 } }, "Seu plano passa para " + m.para.plano + " (" + moedaZ(m.para.valor) + " por mês) a partir de " + dataBR(m.efetivaEm) + "."));
    if (pend) return h(React.Fragment, null,
      h("div", { style: { fontSize: 15, fontWeight: 700, color: ESC } }, "Pedido enviado"),
      h("div", { style: { fontSize: 13.5, color: CINZA, marginTop: 4, lineHeight: 1.5 } }, "Você pediu para mudar para " + pend.data.plano + ". O " + prof + " vai confirmar em breve."));
    const enviar = async () => {
      if (!esc) {
        setErro("Escolha o novo plano.");
        return;
      }
      setEnviando(true);
      setErro("");
      try {
        const c = calcMudanca(b, esc.valor, hoje());
        const row = await pedidosMud.criar(studentId, ownerId, { plano: esc.nome, valor: String(num(esc.valor)), planoAtual: b.plano || "", valorAtual: b.valor || "", up: c.up, efetivaPrevista: c.efetivaEm, nome: studentName || "" });
        setPedidos((l) => [row, ...(l || [])]);
        setAbrir(false);
      } catch (e) {
        setErro("Não consegui enviar agora. Verifique sua internet e tente de novo.");
      }
      setEnviando(false);
    };
    if (!abrir) return h(React.Fragment, null,
      recusado ? h("div", { style: { fontSize: 13, color: "#B91C1C", background: "#FEF2F2", borderRadius: 10, padding: "10px 12px", marginBottom: 10, lineHeight: 1.45 } }, "Seu último pedido não foi aprovado" + (recusado.data.resposta ? ": " + recusado.data.resposta : ".")) : null,
      h("div", { style: { fontSize: 13.5, color: CINZA, lineHeight: 1.5 } }, "Quer treinar mais ou menos vezes? Peça a mudança de plano. Para um plano maior, ela vale assim que aprovada. Para um menor, vale com 30 dias de aviso."),
      planos.length ? h("button", { type: "button", onClick: () => {
        setAbrir(true);
        setEsc(null);
        setErro("");
      }, style: b2(false) }, "Mudar de plano") : null);
    const c = esc ? calcMudanca(b, esc.valor, hoje()) : null;
    return h(React.Fragment, null,
      planos.map((p) => {
        const sel = !!esc && (esc.id || esc.nome) === (p.id || p.nome);
        return h("div", { key: p.id || p.nome, onClick: () => setEsc(p), style: { border: "1.5px solid " + (sel ? "#1D4ED8" : "#E2E8F0"), background: sel ? "#EFF6FF" : "#fff", borderRadius: 14, padding: "12px 14px", marginBottom: 8, cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 } },
          h("div", null, h("div", { style: { fontSize: 15, fontWeight: 700, color: ESC } }, p.nome), detalhePlano(p) ? h("div", { style: { fontSize: 13, color: CINZA, marginTop: 2 } }, detalhePlano(p)) : null),
          h("div", { style: { fontSize: 14, fontWeight: 700, color: sel ? "#1D4ED8" : CINZA } }, moeda(p.valor) + "/mês"));
      }),
      c ? h("div", { style: { fontSize: 13, color: "#334155", background: "#F8FAFC", borderRadius: 12, padding: "12px 14px", lineHeight: 1.55, marginTop: 4 } }, c.up ? "Vale a partir da aprovação " + LVMarca.a("do") + prof + "." + (c.proporcional > 0 ? " Você paga a diferença proporcional até o próximo vencimento (cerca de " + moeda(c.proporcional) + " se aprovado hoje)." : "") : "Vale a partir da mensalidade de " + dataBR(c.efetivaEm) + ". Até lá, continua o valor atual.", " Começa um novo contrato a partir dessa data, e você assina um termo aditivo no app.") : null,
      erro ? h("div", { style: { fontSize: 13, color: "#DC2626", marginTop: 8 } }, erro) : null,
      h("button", { type: "button", onClick: enviar, disabled: enviando || !esc, style: { ...b2(true), opacity: enviando || !esc ? 0.5 : 1 } }, enviando ? "Enviando..." : "Enviar pedido"),
      h("button", { type: "button", onClick: () => setAbrir(false), style: b2(false) }, "Voltar"));
  };

  // App do aluno: aditivo pendente para assinar
  const AditivoAluno = ({ billing, studentName }) => {
    const m = billing.mudanca;
    const [termo, setTermo] = React.useState(undefined);
    const [depois, setDepois] = React.useState(() => {
      try {
        return sessionStorage.getItem("lv_aditivo_depois") === m.termoId;
      } catch (e) {
        return false;
      }
    });
    React.useEffect(() => {
      termos.porId(m.termoId).then(setTermo);
    }, [m.termoId]);
    const td = termo && termo.data || {};
    if (!termo || td.status !== "pendente" || depois) return null;
    return h("div", { style: { position: "fixed", inset: 0, zIndex: 1200, background: "#F1F5F9", overflowY: "auto", fontFamily: "inherit" } }, h("div", { style: { maxWidth: 560, margin: "0 auto", padding: "20px 16px 40px" } },
      h("div", { style: { fontSize: 21, fontWeight: 800, color: "#0F172A" } }, "Termo aditivo"),
      h("div", { style: { fontSize: 14, color: "#64748B", margin: "6px 0 16px", lineHeight: 1.5 } }, "Seu plano vai mudar para " + m.para.plano + " a partir de " + dataBR(m.efetivaEm) + ". Leia e assine o termo abaixo."),
      h("div", { style: { background: "#fff", borderRadius: 18, padding: 16, boxShadow: "0 1px 3px rgba(15,23,42,0.06)" } },
        h(TermoAssinar, { termo, nomePadrao: td.nomeAluno || studentName, cpfPadrao: td.cpf, rotuloAceite: "Li o termo aditivo e concordo com a mudança de plano.", onDepois: () => {
          try {
            sessionStorage.setItem("lv_aditivo_depois", m.termoId);
          } catch (e) {
          }
          setDepois(true);
        }, onAssinar: async (a) => {
          const novo = await termos.assinarAluno(termo.id, a);
          setTermo({ ...termo, data: novo });
        } }))));
  };

  window.LongevusContrato = { MinhaConta, solicitacoes, PedidosAluno, baixarPdf, Aba, excluirAssinatura, BotaoExcluirAssinatura, AVISO_DIAS, TIPOS, TIPOS_OPTS, fimDe, doPlano, situacao, renovar, comPrazo, temContrato, Campos, Ficha, Lista, AvisoAluno, ModeloTermo, aplicarEncerramentos, limparFuturos, podeCobrar, ajustarTrancamentos, pedidosTranc, aplicarMudancas, pedidosMud, MudancaPainel, ADITIVO_PADRAO, VARS_ADITIVO, CancelamentoPainel, TrancamentoPainel, termos, TERMO_PADRAO };
})();
