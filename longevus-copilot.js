// Longevus · Copiloto de conversas (ficha do lead no painel do professor). Sem Babel.
// Usa a Edge Function copilot-lead e a tabela copilot_contextos (Cérebro do Produto).
(function() {
  const { useState, useEffect, useRef } = React;
  const h = React.createElement;
  const SUPA_URL = "https://jpduxfbigcdxmtcozqpp.supabase.co";
  const SUPA_KEY = "sb_publishable_VZSgcxu5ps3eR9UAjuRr4Q_B65WTx_h";
  const FN_URL = SUPA_URL + "/functions/v1/copilot-lead";
  const LS_CTX = "longevus_copilot_contextos";
  const LAR = "#FF5603";
  const supa = () => window.__LV_SUPA;

  const ETAPA_NOME = {
    novo: "Novo Lead",
    contato: "Contato Iniciado",
    qualificado: "Qualificado",
    exp_agendada: "Aula Experimental Agendada",
    exp_realizada: "Aula Experimental Realizada",
    proposta: "Proposta/Fechamento",
    fechado: "Cliente Fechado",
    followup: "Follow-up/Recuperação",
    perdido: "Perdido/Sem Interesse"
  };
  const ETAPA_ID = {};
  Object.keys(ETAPA_NOME).forEach((k) => { ETAPA_ID[ETAPA_NOME[k]] = k; });
  const TEMP_NOME = { quente: "Quente", morno: "Morno", frio: "Frio" };
  const TEMP_POR_CLASSE = { "Interessado": "quente", "Pediu desconto": "quente", "Curioso": "morno", "Indeciso": "morno", "Quer saber preço": "morno", "Não interessado": "frio" };
  const COR_CLASSE = {
    "Interessado": ["#dcfce7", "#15803d"],
    "Curioso": ["#dbeafe", "#1d4ed8"],
    "Indeciso": ["#fef9c3", "#a16207"],
    "Cético": ["#ede9fe", "#6d28d9"],
    "Ocupado": ["#e2e8f0", "#334155"],
    "Quer saber preço": ["#fee2e2", "#b91c1c"],
    "Pediu desconto": ["#fce7f3", "#be185d"],
    "Não interessado": ["#0f172a", "#ffffff"],
    "Não respondeu": ["#ffedd5", "#c2410c"]
  };

  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const novoId = () => "cp" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  const api = {
    async sessao() {
      const r = await supa().auth.getSession();
      const s = r && r.data && r.data.session;
      return { token: s && s.access_token || SUPA_KEY, userId: s && s.user && s.user.id || null };
    },
    async headers() {
      const s = await this.sessao();
      return { "apikey": SUPA_KEY, "Authorization": "Bearer " + s.token, "Content-Type": "application/json" };
    },
    async chamar(corpo) {
      const hd = await this.headers();
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const relogio = ctrl ? setTimeout(() => ctrl.abort(), 90000) : null;
      let r;
      try {
        r = await fetch(FN_URL, { method: "POST", headers: hd, body: JSON.stringify(corpo), signal: ctrl ? ctrl.signal : void 0 });
      } catch (e) {
        throw new Error(e && e.name === "AbortError" ? "A IA demorou demais para responder. Tente de novo." : "Sem conexão com o Copiloto. Confira a internet e tente de novo.");
      } finally {
        if (relogio) clearTimeout(relogio);
      }
      let j = {};
      try { j = await r.json(); } catch (e) {}
      if (!r.ok) {
        if (r.status === 404) throw new Error("A função copilot-lead não foi encontrada no Supabase.");
        if (r.status === 401 || r.status === 403) throw new Error("Sessão sem permissão para usar o Copiloto. Saia e entre de novo.");
        throw new Error(j.erro || j.message || "Erro " + r.status);
      }
      return j;
    },
    async listarContextos() {
      const hd = await this.headers();
      const r = await fetch(SUPA_URL + "/rest/v1/copilot_contextos?select=id,data&order=created_at.asc", { headers: hd });
      if (!r.ok) return null;
      const rows = await r.json();
      return rows.map((x) => ({ id: x.id, ...(x.data || {}) }));
    },
    async salvarContexto(ctx) {
      const s = await this.sessao();
      const hd = await this.headers();
      const data = { nome: ctx.nome, descricao: ctx.descricao, atualizado: new Date().toISOString() };
      const r = await fetch(SUPA_URL + "/rest/v1/copilot_contextos", {
        method: "POST",
        headers: { ...hd, "Prefer": "resolution=merge-duplicates" },
        body: JSON.stringify({ id: ctx.id, owner_id: s.userId, data, updated_at: data.atualizado })
      });
      return r.ok;
    },
    async apagarContexto(id) {
      const hd = await this.headers();
      const r = await fetch(SUPA_URL + "/rest/v1/copilot_contextos?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: hd });
      return r.ok;
    }
  };

  const st = {
    card: { background: "#fff", border: "1.5px solid " + LAR + "33", borderRadius: 14, marginBottom: 16, overflow: "hidden" },
    topo: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 14px", background: "#fff7f2", cursor: "pointer" },
    corpo: { padding: 14 },
    rot: { fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 0.5, margin: "0 0 6px" },
    area: { width: "100%", boxSizing: "border-box", border: "1.5px solid #e2e8f0", borderRadius: 10, padding: 10, fontSize: 14, fontFamily: "inherit", lineHeight: 1.45, resize: "vertical" },
    sel: { width: "100%", boxSizing: "border-box", border: "1.5px solid #e2e8f0", borderRadius: 10, padding: "9px 10px", fontSize: 14, background: "#fff" },
    btn: (cor, cheio) => ({ flex: 1, border: "1.5px solid " + cor, background: cheio ? cor : "#fff", color: cheio ? "#fff" : cor, borderRadius: 10, padding: "10px 12px", fontSize: 13, fontWeight: 700, cursor: "pointer", textAlign: "center", textDecoration: "none", display: "inline-block" }),
    linha: { display: "flex", gap: 8, marginTop: 8 },
    erro: { background: "#fee2e2", color: "#b91c1c", borderRadius: 10, padding: "8px 10px", fontSize: 12, marginTop: 8 },
    dica: { fontSize: 12, color: "#64748b", lineHeight: 1.45 }
  };

  const linkZap = (numero, texto) => {
    let d = String(numero || "").replace(/\D/g, "");
    if (d && d.length <= 11) d = "55" + d;
    return "https://wa.me/" + d + "?text=" + encodeURIComponent(texto || "");
  };

  // ---------- Cérebro do Produto ----------
  const Cerebro = ({ contextos, setContextos, onFechar }) => {
    const [editando, setEditando] = useState(null);
    const [salvando, setSalvando] = useState(false);
    const [gravando, setGravando] = useState(false);
    const [transcrevendo, setTranscrevendo] = useState(false);
    const [erro, setErro] = useState("");
    const recRef = useRef(null);
    const pedacos = useRef([]);

    const salvar = async () => {
      if (!editando.nome.trim() || !editando.descricao.trim()) return;
      setSalvando(true);
      setErro("");
      const ok = await api.salvarContexto(editando);
      const lista = contextos.some((c) => c.id === editando.id) ? contextos.map((c) => c.id === editando.id ? editando : c) : [...contextos, editando];
      setContextos(lista);
      lsSet(LS_CTX, lista);
      if (!ok) setErro("Salvo só neste aparelho. Confira se a tabela copilot_contextos foi criada no Supabase.");
      else setEditando(null);
      setSalvando(false);
    };
    const apagar = async (id) => {
      if (!confirm("Apagar este produto do Cérebro?")) return;
      await api.apagarContexto(id);
      const lista = contextos.filter((c) => c.id !== id);
      setContextos(lista);
      lsSet(LS_CTX, lista);
    };
    const gravar = async () => {
      setErro("");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const rec = new MediaRecorder(stream);
        recRef.current = rec;
        pedacos.current = [];
        rec.ondataavailable = (e) => { if (e.data && e.data.size) pedacos.current.push(e.data); };
        rec.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          const tipo = rec.mimeType || "audio/webm";
          const blob = new Blob(pedacos.current, { type: tipo });
          const leitor = new FileReader();
          leitor.onloadend = async () => {
            const b64 = String(leitor.result || "").split(",")[1];
            if (!b64) return;
            setTranscrevendo(true);
            try {
              const r = await api.chamar({ acao: "transcrever", audioBase64: b64, mimeType: tipo });
              setEditando((e) => ({ ...e, descricao: e.descricao ? e.descricao + "\n\n" + (r.texto || "") : (r.texto || "") }));
            } catch (err) {
              setErro(err.message);
            }
            setTranscrevendo(false);
          };
          leitor.readAsDataURL(blob);
        };
        rec.start();
        setGravando(true);
      } catch (e) {
        setErro("Não consegui acessar o microfone.");
      }
    };
    const parar = () => {
      if (recRef.current && gravando) recRef.current.stop();
      setGravando(false);
    };

    if (editando) {
      return h("div", null,
        h("div", { style: st.rot }, "Nome do produto"),
        h("input", { style: st.sel, value: editando.nome, placeholder: "Ex.: Personal presencial 50+", onChange: (e) => setEditando({ ...editando, nome: e.target.value }) }),
        h("div", { style: { ...st.rot, marginTop: 12 } }, "O que é, para quem é, que problema resolve"),
        h("textarea", { style: { ...st.area, minHeight: 170 }, value: editando.descricao, placeholder: "Fale como você explicaria para um amigo: o que o serviço entrega, para quem serve, diferenciais, objeções comuns e como você responde.", onChange: (e) => setEditando({ ...editando, descricao: e.target.value }) }),
        h("div", { style: st.linha },
          gravando
            ? h("button", { style: st.btn("#dc2626", true), onClick: parar }, "Parar gravação")
            : h("button", { style: st.btn("#0f172a", false), disabled: transcrevendo, onClick: gravar }, transcrevendo ? "Transcrevendo..." : "Ditar por áudio")
        ),
        erro && h("div", { style: st.erro }, erro),
        h("div", { style: st.linha },
          h("button", { style: st.btn("#64748b", false), onClick: () => setEditando(null) }, "Voltar"),
          h("button", { style: st.btn(LAR, true), disabled: salvando, onClick: salvar }, salvando ? "Salvando..." : "Salvar")
        )
      );
    }

    return h("div", null,
      h("div", { style: { ...st.dica, marginBottom: 10 } }, "Cadastre cada serviço que você oferece. Na conversa, você escolhe qual está oferecendo e o Copiloto usa esse contexto."),
      contextos.length === 0 && h("div", { style: { ...st.dica, fontStyle: "italic", marginBottom: 8 } }, "Nenhum produto cadastrado ainda."),
      contextos.map((c) => h("div", { key: c.id, style: { display: "flex", alignItems: "center", gap: 8, border: "1.5px solid #f1f5f9", borderRadius: 10, padding: "9px 10px", marginBottom: 6 } },
        h("div", { style: { flex: 1, fontSize: 14, fontWeight: 700, color: "#0f172a" } }, c.nome),
        h("button", { style: { ...st.btn(LAR, false), flex: "none", padding: "6px 10px" }, onClick: () => setEditando({ ...c }) }, "Editar"),
        h("button", { style: { ...st.btn("#94a3b8", false), flex: "none", padding: "6px 10px" }, onClick: () => apagar(c.id) }, "Apagar")
      )),
      h("div", { style: st.linha },
        h("button", { style: st.btn("#64748b", false), onClick: onFechar }, "Fechar"),
        h("button", { style: st.btn(LAR, true), onClick: () => setEditando({ id: novoId(), nome: "", descricao: "" }) }, "Novo produto")
      )
    );
  };

  // ---------- Bloco na ficha do lead ----------
  const Bloco = ({ lead, aplicar }) => {
    const [aberto, setAberto] = useState(false);
    const [verCerebro, setVerCerebro] = useState(false);
    const [contextos, setContextos] = useState(() => lsGet(LS_CTX, []));
    const [carregando, setCarregando] = useState("");
    const [erro, setErro] = useState("");
    const [respostaLead, setRespostaLead] = useState("");
    const [analise, setAnalise] = useState(null);
    const [copiado, setCopiado] = useState(false);
    const [verConversa, setVerConversa] = useState(false);
    const [modoEntrada, setModoEntrada] = useState(false);
    const [modoRetomar, setModoRetomar] = useState(false);
    const [prazo, setPrazo] = useState("");
    const [retomada, setRetomada] = useState(null);

    useEffect(() => {
      if (!aberto) return;
      api.listarContextos().then((lista) => {
        if (lista) { setContextos(lista); lsSet(LS_CTX, lista); }
      });
    }, [aberto]);

    const conversas = lead.conversas || [];
    const ultima = conversas[conversas.length - 1];
    const pendente = ultima && !ultima.resposta ? ultima : null;
    const produtoId = lead.copilotProduto || (contextos[0] && contextos[0].id) || "";
    const produto = contextos.find((c) => c.id === produtoId);

    const dadosLead = (lista) => ({
      nome: lead.name,
      idade: lead.idade,
      sexo: lead.sexo,
      origem: lead.origem,
      indicadoPor: lead.indicadoPor,
      objetivo: lead.objetivo,
      dor: lead.necessidade,
      temperatura: TEMP_NOME[lead.temperatura] || lead.temperatura,
      etapa: ETAPA_NOME[lead.etapa] || lead.etapa,
      conversas: (lista || conversas).map((c) => ({ enviada: c.enviada, resposta: c.resposta }))
    });
    const textoProduto = produto ? produto.nome + ". " + produto.descricao : "";

    const gerarPrimeira = async () => {
      setErro("");
      setCarregando("primeira");
      try {
        const r = await api.chamar({ acao: "primeira", lead: dadosLead([]), produto: textoProduto });
        const nova = { id: novoId(), ts: new Date().toISOString(), enviada: r.mensagem || "" };
        const lista = pendente && conversas.length === 1 ? [nova] : [...conversas, nova];
        aplicar({ conversas: lista }, conversas.length ? null : "💬 Copiloto: primeira mensagem sugerida");
      } catch (e) {
        setErro(e.message);
      }
      setCarregando("");
    };

    const analisar = async () => {
      if (!respostaLead.trim()) return;
      setErro("");
      setCarregando("analisar");
      try {
        const base = pendente ? conversas : [...conversas, { id: novoId(), ts: new Date().toISOString(), enviada: "" }];
        const comResposta = base.map((c, i) => i === base.length - 1 ? { ...c, resposta: respostaLead.trim() } : c);
        const r = await api.chamar({ acao: "analisar", lead: dadosLead(comResposta), produto: textoProduto, respostaLead: respostaLead.trim() });
        const fechada = comResposta.map((c, i) => i === comResposta.length - 1 ? { ...c, classificacao: r.classificacao, leitura: r.leitura } : c);
        const proxima = { id: novoId(), ts: new Date().toISOString(), enviada: r.mensagem || "" };
        aplicar({ conversas: [...fechada, proxima] }, "💬 Lead respondeu (" + (r.classificacao || "sem classificação") + ")");
        setAnalise(r);
        setRespostaLead("");
      } catch (e) {
        setErro(e.message);
      }
      setCarregando("");
    };

    const responderEntrada = async () => {
      if (!respostaLead.trim()) return;
      setErro("");
      setCarregando("entrada");
      try {
        const msg = respostaLead.trim();
        const r = await api.chamar({ acao: "entrada", lead: dadosLead([]), produto: textoProduto, respostaLead: msg, quemFala: lead.copilotQuemFala || "propria", tema: lead.copilotTema || "" });
        const recebida = { id: novoId(), ts: new Date().toISOString(), enviada: "", resposta: msg, classificacao: r.classificacao, leitura: r.leitura };
        const proxima = { id: novoId(), ts: new Date().toISOString(), enviada: r.mensagem || "" };
        aplicar({ conversas: [recebida, proxima] }, "💬 Lead chamou primeiro (" + (r.classificacao || "sem classificação") + ")");
        setAnalise(r);
        setRespostaLead("");
        setModoEntrada(false);
      } catch (e) {
        setErro(e.message);
      }
      setCarregando("");
    };

    const gerarRetomada = async () => {
      setErro("");
      setCarregando("retomar");
      try {
        const r = await api.chamar({ acao: "retomar", lead: dadosLead(), produto: textoProduto, prazo: prazo.trim() });
        setRetomada(r);
      } catch (e) {
        setErro(e.message);
      }
      setCarregando("");
    };

    const usarRetomada = (texto) => {
      const fechada = conversas.map((c, i) => i === conversas.length - 1 && !c.resposta ? { ...c, resposta: "(sem resposta)", classificacao: "Não respondeu" } : c);
      aplicar({ conversas: [...fechada, { id: novoId(), ts: new Date().toISOString(), enviada: texto }] }, "💬 Copiloto: retomada após silêncio");
      setRetomada(null);
      setModoRetomar(false);
      setPrazo("");
      setAnalise(null);
    };

    const editarPendente = (texto) => {
      aplicar({ conversas: conversas.map((c) => c.id === pendente.id ? { ...c, enviada: texto } : c) }, null);
    };

    const copiar = () => {
      if (!pendente) return;
      try { navigator.clipboard.writeText(pendente.enviada); } catch (e) {}
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    };

    const sugestaoEtapa = analise && ETAPA_ID[analise.etapaSugerida];
    const sugestaoTemp = analise && TEMP_POR_CLASSE[analise.classificacao];
    const mudaEtapa = sugestaoEtapa && sugestaoEtapa !== lead.etapa;
    const mudaTemp = sugestaoTemp && sugestaoTemp !== lead.temperatura;
    const aplicarSugestao = () => {
      const patch = {};
      const partes = [];
      if (mudaEtapa) { patch.etapa = sugestaoEtapa; partes.push("etapa " + ETAPA_NOME[sugestaoEtapa]); }
      if (mudaTemp) { patch.temperatura = sugestaoTemp; partes.push("temperatura " + TEMP_NOME[sugestaoTemp]); }
      aplicar(patch, "💬 Copiloto aplicado: " + partes.join(" e "));
      setAnalise({ ...analise, aplicado: true });
    };

    const resumo = conversas.length ? conversas.filter((c) => c.enviada).length + " mensagem(ns) na conversa" : "Sugestões de mensagem para o WhatsApp";

    return h("div", { style: st.card },
      h("div", { style: st.topo, onClick: () => setAberto(!aberto) },
        h("div", null,
          h("div", { style: { fontSize: 14, fontWeight: 800, color: LAR } }, "✨ Copiloto de conversa"),
          h("div", { style: { fontSize: 12, color: "#64748b", marginTop: 2 } }, resumo)
        ),
        h("div", { style: { fontSize: 18, color: LAR } }, aberto ? "▴" : "▾")
      ),
      aberto && h("div", { style: st.corpo },
        verCerebro
          ? h(Cerebro, { contextos, setContextos, onFechar: () => setVerCerebro(false) })
          : h("div", null,
            h("div", { style: { display: "flex", gap: 8, alignItems: "flex-end", marginBottom: 12 } },
              h("div", { style: { flex: 1 } },
                h("div", { style: st.rot }, "Produto oferecido"),
                h("select", { style: st.sel, value: produtoId, onChange: (e) => aplicar({ copilotProduto: e.target.value }, null) },
                  contextos.length === 0 && h("option", { value: "" }, "Padrão (personal 50+)"),
                  contextos.map((c) => h("option", { key: c.id, value: c.id }, c.nome))
                )
              ),
              h("button", { style: { ...st.btn("#0f172a", false), flex: "none" }, onClick: () => setVerCerebro(true) }, "Cérebro")
            ),

            conversas.length === 0 && !modoEntrada && h("div", null,
              h("div", { style: { ...st.dica, marginBottom: 8 } }, "Confira a origem na ficha (e quem indicou, se for o caso). O Copiloto usa esses dados para começar a conversa."),
              h("button", { style: { ...st.btn(LAR, true), width: "100%" }, disabled: !!carregando, onClick: gerarPrimeira }, carregando === "primeira" ? "Escrevendo..." : "Eu começo a conversa"),
              h("button", { style: { ...st.btn("#16a34a", false), width: "100%", marginTop: 8 }, disabled: !!carregando, onClick: () => setModoEntrada(true) }, "O lead me chamou")
            ),

            conversas.length === 0 && modoEntrada && h("div", null,
              h("div", { style: st.rot }, "Mensagem que o lead enviou"),
              h("textarea", { style: { ...st.area, minHeight: 80 }, value: respostaLead, placeholder: "Cole aqui a mensagem do WhatsApp", onChange: (e) => setRespostaLead(e.target.value) }),
              h("div", { style: { ...st.rot, marginTop: 10 } }, "Quem está escrevendo"),
              h("div", { style: { display: "flex", gap: 8 } },
                [["propria", "A própria pessoa"], ["familiar", "Um familiar"]].map(([v, rotulo]) => {
                  const ativo = (lead.copilotQuemFala || "propria") === v;
                  return h("button", { key: v, style: { ...st.btn(LAR, ativo), padding: "8px 10px" }, onClick: () => aplicar({ copilotQuemFala: v }, null) }, rotulo);
                })
              ),
              h("div", { style: { ...st.rot, marginTop: 10 } }, "Tema do anúncio ou post (opcional)"),
              h("input", { style: st.sel, value: lead.copilotTema || "", placeholder: "Ex.: equilíbrio depois dos 50", onChange: (e) => aplicar({ copilotTema: e.target.value }, null) }),
              h("div", { style: st.linha },
                h("button", { style: st.btn("#64748b", false), onClick: () => { setModoEntrada(false); setRespostaLead(""); } }, "Voltar"),
                h("button", { style: st.btn("#16a34a", true), disabled: !!carregando || !respostaLead.trim(), onClick: responderEntrada }, carregando === "entrada" ? "Escrevendo..." : "Sugerir resposta")
              )
            ),

            pendente && h("div", { style: { marginBottom: 14 } },
              h("div", { style: st.rot }, "Mensagem sugerida"),
              h("textarea", { style: { ...st.area, minHeight: 120, background: "#fffaf6" }, value: pendente.enviada, onChange: (e) => editarPendente(e.target.value) }),
              h("div", { style: st.linha },
                h("button", { style: st.btn(LAR, false), onClick: copiar }, copiado ? "Copiado" : "Copiar"),
                lead.whatsapp
                  ? h("a", { style: st.btn("#16a34a", true), href: linkZap(lead.whatsapp, pendente.enviada), target: "_blank", rel: "noopener" }, "Abrir no WhatsApp")
                  : null
              ),
              conversas.length === 1 && !conversas[0].resposta && h("button", { style: { ...st.btn("#64748b", false), width: "100%", marginTop: 8 }, disabled: !!carregando, onClick: gerarPrimeira }, carregando === "primeira" ? "Escrevendo..." : "Gerar outra versão")
            ),

            conversas.length > 0 && h("div", null,
              h("div", { style: st.rot }, "O que o lead respondeu?"),
              h("textarea", { style: { ...st.area, minHeight: 80 }, value: respostaLead, placeholder: "Cole aqui a resposta do WhatsApp", onChange: (e) => setRespostaLead(e.target.value) }),
              h("button", { style: { ...st.btn("#2563eb", true), width: "100%", marginTop: 8 }, disabled: !!carregando || !respostaLead.trim(), onClick: analisar }, carregando === "analisar" ? "Analisando..." : "Analisar e sugerir resposta"),
              !modoRetomar && h("button", { style: { ...st.btn("#64748b", false), width: "100%", marginTop: 8 }, disabled: !!carregando, onClick: () => setModoRetomar(true) }, "O lead sumiu"),
              modoRetomar && h("div", { style: { background: "#f8fafc", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: 12, marginTop: 10 } },
                h("div", { style: { ...st.dica, marginBottom: 8 } }, "Nada de \"conseguiu analisar?\". O Copiloto sugere três retomadas: tirar a pressão, entregar algo útil ou uma pergunta que destrava."),
                h("div", { style: st.rot }, "Prazo real da condição (opcional)"),
                h("input", { style: st.sel, value: prazo, placeholder: "Só preencha se existir, ex.: até sexta", onChange: (e) => setPrazo(e.target.value) }),
                !retomada && h("div", { style: st.linha },
                  h("button", { style: st.btn("#64748b", false), onClick: () => { setModoRetomar(false); setPrazo(""); } }, "Voltar"),
                  h("button", { style: st.btn(LAR, true), disabled: !!carregando, onClick: gerarRetomada }, carregando === "retomar" ? "Escrevendo..." : "Gerar retomada")
                ),
                retomada && h("div", { style: { marginTop: 10 } },
                  retomada.leitura && h("div", { style: { fontSize: 12, color: "#1e3a8a", background: "#eff6ff", borderRadius: 8, padding: "8px 10px", marginBottom: 10, lineHeight: 1.45 } }, retomada.leitura),
                  [["semPressao", "Tirar a pressão"], ["comValor", "Entregar algo útil"], ["comPergunta", "Pergunta que destrava"]].map(([k, rotulo]) => h("div", { key: k, style: { marginBottom: 10 } },
                    h("div", { style: st.rot }, rotulo),
                    h("textarea", { style: { ...st.area, minHeight: 100, background: "#fff" }, value: retomada[k] || "", onChange: (e) => setRetomada({ ...retomada, [k]: e.target.value }) }),
                    h("button", { style: { ...st.btn(LAR, true), width: "100%", marginTop: 6 }, onClick: () => usarRetomada(retomada[k] || "") }, "Usar esta")
                  )),
                  h("div", { style: st.linha },
                    h("button", { style: st.btn("#64748b", false), onClick: () => { setRetomada(null); setModoRetomar(false); setPrazo(""); } }, "Cancelar"),
                    h("button", { style: st.btn("#0f172a", false), disabled: !!carregando, onClick: gerarRetomada }, carregando === "retomar" ? "Escrevendo..." : "Gerar outras")
                  )
                )
              )
            ),

            erro && h("div", { style: st.erro }, erro),

            analise && h("div", { style: { background: "#eff6ff", border: "1.5px solid #bfdbfe", borderRadius: 12, padding: 12, marginTop: 12 } },
              h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 } },
                h("div", { style: { fontSize: 11, fontWeight: 800, color: "#1e3a8a", textTransform: "uppercase", letterSpacing: 0.5 } }, "Leitura do Copiloto"),
                analise.classificacao && h("span", { style: { fontSize: 11, fontWeight: 700, borderRadius: 6, padding: "2px 8px", background: (COR_CLASSE[analise.classificacao] || ["#e2e8f0"])[0], color: (COR_CLASSE[analise.classificacao] || ["", "#334155"])[1] } }, analise.classificacao)
              ),
              h("div", { style: { fontSize: 13, color: "#1e3a8a", lineHeight: 1.45 } }, analise.leitura),
              analise.proximoPasso && h("div", { style: { fontSize: 12, color: "#2563eb", fontWeight: 700, marginTop: 6 } }, "Próximo passo: " + analise.proximoPasso),
              (mudaEtapa || mudaTemp) && !analise.aplicado && h("button", { style: { ...st.btn("#2563eb", false), width: "100%", marginTop: 10 }, onClick: aplicarSugestao },
                "Aplicar: " + [mudaEtapa ? ETAPA_NOME[sugestaoEtapa] : "", mudaTemp ? "lead " + TEMP_NOME[sugestaoTemp] : ""].filter(Boolean).join(" · ")),
              analise.aplicado && h("div", { style: { fontSize: 12, color: "#15803d", fontWeight: 700, marginTop: 8 } }, "Aplicado na ficha. Toque em Salvar para registrar.")
            ),

            conversas.some((c) => c.resposta) && h("div", { style: { marginTop: 14 } },
              h("button", { style: { background: "none", border: "none", padding: 0, fontSize: 12, fontWeight: 700, color: "#64748b", cursor: "pointer" }, onClick: () => setVerConversa(!verConversa) }, (verConversa ? "▴ Ocultar" : "▾ Ver") + " conversa"),
              verConversa && h("div", { style: { marginTop: 8, display: "flex", flexDirection: "column", gap: 6, maxHeight: 260, overflowY: "auto" } },
                conversas.filter((c) => c.enviada || c.resposta).map((c) => h("div", { key: c.id },
                  c.enviada && h("div", { style: { background: "#f8fafc", borderRadius: 10, padding: "8px 10px", fontSize: 13, color: "#334155" } }, h("b", null, "Você: "), c.enviada),
                  c.resposta && h("div", { style: { background: "#f0fdf4", borderRadius: 10, padding: "8px 10px", fontSize: 13, color: "#14532d", marginTop: 4, marginLeft: 16 } }, h("b", null, "Lead: "), c.resposta, c.classificacao ? " (" + c.classificacao + ")" : "")
                ))
              )
            )
          )
      )
    );
  };

  window.LongevusCopilot = { Bloco };
})();
