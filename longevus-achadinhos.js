(function () {
  const { useState, useEffect } = React;
  const h = React.createElement;

  const COR = { tinta: "#15171C", cinza: "#5E6470", cinza2: "#94A3B8", borda: "#E2E8F0", linha: "#EEF0F3", fundo: "#F6F7F9", laranja: "#C2410C", ent: "#0B6E8A", entBg: "#E3F1F5", sai: "#B03A0A", saiBg: "#FBEDE4", ok: "#166534", okBg: "#E9F7EF", alerta: "#92400E", alertaBg: "#FEF3C7" };
  const PLATS = [["ml", "Mercado Livre", "#B7791F"], ["tiktok", "TikTok Shop", "#BE185D"], ["amazon", "Amazon", "#0B6E8A"], ["shopee", "Shopee", "#C2410C"]];
  const plat = (k) => PLATS.find((p) => p[0] === k) || ["outra", "Outra", "#8A8F99"];
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const TABELA = "achadinhos";
  const LS_KEY = "lv_achadinhos_v1";

  const pad = (n) => (n < 10 ? "0" : "") + n;
  const isoLocal = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const hoje = () => isoLocal(new Date());
  const agoraHora = () => { const d = new Date(); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
  const novoId = (p) => p + "_" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const num = (v) => { const s = String(v == null ? "" : v).replace(/[^\d,.-]/g, ""); const n = parseFloat(s.indexOf(",") >= 0 ? s.replace(/\./g, "").replace(",", ".") : s); return isNaN(n) ? 0 : n; };
  const brl = (v) => "R$ " + (Number(v) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const brlCurto = (v) => "R$ " + Math.round(Number(v) || 0).toLocaleString("pt-BR");
  const virg = (v) => (Number(v) || 0).toFixed(2).replace(".", ",");
  const mesDe = (iso) => String(iso || "").slice(0, 7);
  const mesSomar = (chave, n) => { const [y, m] = chave.split("-").map(Number); return isoLocal(new Date(y, m - 1 + n, 1)).slice(0, 7); };
  const limites = (chave) => { const [y, m] = chave.split("-").map(Number); return [isoLocal(new Date(y, m - 1, 1)), isoLocal(new Date(y, m, 0))]; };
  const rotuloMes = (chave) => { const [y, m] = chave.split("-").map(Number); return MESES[m - 1] + "/" + y; };
  const dataBR = (iso) => iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) : "";
  const diasEntre = (a, b) => Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 864e5) + 1;
  const ontem = () => { const d = new Date(); d.setDate(d.getDate() - 1); return isoLocal(d); };

  /* ---------- dados: config e meses ---------- */
  const lerLocal = () => { try { return JSON.parse(localStorage.getItem(LS_KEY)) || {}; } catch (e) { return {}; } };
  const store = {
    st: { itens: lerLocal(), carregado: false, semBanco: false },
    ouvintes: new Set(),
    DB: null,
    set(p) { this.st = { ...this.st, ...p }; try { localStorage.setItem(LS_KEY, JSON.stringify(this.st.itens)); } catch (e) {} this.ouvintes.forEach((f) => f(this.st)); },
    async carregar(DB) {
      this.DB = DB;
      if (this.st.carregado || this.carregando) return;
      this.carregando = true;
      const rem = DB ? await DB.load(TABELA) : null;
      const itens = { ...this.st.itens };
      if (rem) rem.forEach((x) => { if (x && x.id) itens[x.id] = x; });
      if (rem) Object.keys(this.st.itens).forEach((k) => { if (!rem.some((x) => x.id === k)) DB.save(TABELA, k, this.st.itens[k]); });
      this.set({ itens, carregado: true, semBanco: rem === null });
      this.carregando = false;
    },
    salvar(item) {
      this.set({ itens: { ...this.st.itens, [item.id]: item } });
      if (this.DB) this.DB.save(TABELA, item.id, item);
    }
  };
  const useAch = (DB) => {
    const [st, setSt] = useState(store.st);
    useEffect(() => { store.ouvintes.add(setSt); store.carregar(DB); return () => store.ouvintes.delete(setSt); }, []);
    return st;
  };
  const configDe = (st) => st.itens.config || { id: "config", periodos: [] };
  const mesReg = (st, chave) => st.itens["mes_" + chave] || { id: "mes_" + chave, mes: chave };

  /* impulsionamento: soma custo diário x dias ativos dentro do mês (até hoje) */
  const estimativaMes = (cfg, chave) => {
    const [ini, fim] = limites(chave);
    const teto = fim < hoje() ? fim : hoje();
    let total = 0, dias = 0;
    (cfg.periodos || []).forEach((p) => {
      const a = p.ini > ini ? p.ini : ini;
      const b0 = p.fim || teto;
      const b = b0 < teto ? b0 : teto;
      if (b >= a) { const d = diasEntre(a, b); dias += d; total += d * (Number(p.custoDia) || 0); }
    });
    return { total, dias };
  };
  const periodoAtivo = (cfg) => (cfg.periodos || []).find((p) => !p.fim);

  const comissoesMes = (rx, chave) => (rx || []).filter((r) => r.categoria === "afiliado" && (r.mesRef || mesDe(r.dataPrevista)) === chave);
  const valorCom = (r) => r.status === "recebido" ? Number(r.valorPago) || 0 : Number(r.valorPrevisto) || 0;

  /* ---------- estilos ---------- */
  const cartao = { background: "#fff", border: "1px solid " + COR.borda, borderRadius: 18, padding: 16, marginBottom: 18 };
  const rot = { fontSize: 13, fontWeight: 700, margin: "14px 0 8px", display: "block", color: COR.tinta };
  const campo = { width: "100%", boxSizing: "border-box", height: 46, padding: "0 12px", borderRadius: 12, border: "1px solid " + COR.borda, fontSize: 15, fontFamily: "inherit", background: "#fff", color: COR.tinta };
  const btn = (x) => ({ height: 40, padding: "0 14px", borderRadius: 12, border: "1px solid " + COR.borda, background: "#fff", color: COR.tinta, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", ...(x || {}) });
  const chipSel = (ativo, cor) => ({ height: 42, borderRadius: 12, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", border: "1px solid " + (ativo ? cor : COR.borda), background: ativo ? cor : "#fff", color: ativo ? "#fff" : COR.tinta });
  const metrica = { background: COR.fundo, borderRadius: 12, padding: "10px 12px" };
  const engrenagem = h("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" },
    h("circle", { cx: 12, cy: 12, r: 3 }),
    h("path", { d: "M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" }));

  const Folha = ({ titulo, onFechar, children }) => h("div", { onClick: onFechar, style: { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "flex-end", justifyContent: "center" } },
    h("div", { onClick: (e) => e.stopPropagation(), role: "dialog", "aria-label": titulo, style: { width: "100%", maxWidth: 520, maxHeight: "92vh", overflowY: "auto", background: COR.fundo, borderRadius: "22px 22px 0 0", padding: "18px 16px calc(18px + env(safe-area-inset-bottom))", boxSizing: "border-box" } },
      h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 } },
        h("div", { style: { fontSize: 19, fontWeight: 800, color: COR.tinta } }, titulo),
        h("button", { type: "button", onClick: onFechar, "aria-label": "Fechar", style: { width: 40, height: 40, borderRadius: 20, border: "none", background: "#fff", fontSize: 20, cursor: "pointer" } }, "×")),
      children));

  const contasFin = () => { const F = window.LongevusFinancas; return (F && F.store && F.store.st.contas || []).filter((c) => !c.arquivada); };
  const seletorConta = (valor, onChange) => {
    const contas = contasFin();
    if (!contas.length) return null;
    return h(React.Fragment, null,
      h("span", { style: rot }, "Conta"),
      h("select", { style: campo, value: valor || "", onChange: (e) => onChange(e.target.value) },
        h("option", { value: "" }, "Sem conta"),
        contas.map((c) => h("option", { key: c.id, value: c.id }, c.nome + (c.banco ? " · " + c.banco : "")))));
  };

  /* ---------- formulário de comissão ---------- */
  const FormComissao = ({ inicial, chave, onSalvar, onExcluir, onFechar }) => {
    const r = inicial;
    const [f, setF] = useState(() => r ? {
      plataforma: r.plataforma || "ml", mesRef: r.mesRef || mesDe(r.dataPrevista), valor: virg(valorCom(r)), status: r.status || "previsto",
      dataPrevista: r.dataPrevista || hoje(), dataPagamento: r.dataPagamento || hoje(), contaId: r.contaId || "", obs: r.obs || ""
    } : { plataforma: "ml", mesRef: chave, valor: "", status: "previsto", dataPrevista: hoje(), dataPagamento: hoje(), contaId: (contasFin().find((c) => c.padraoEntradas) || {}).id || "", obs: "" });
    const [erro, setErro] = useState("");
    const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); setErro(""); };
    const salvar = () => {
      const valor = num(f.valor);
      if (!(valor > 0)) return setErro("Informe o valor da comissão.");
      if (!/^\d{4}-\d{2}$/.test(f.mesRef)) return setErro("Escolha o mês de referência.");
      const p = plat(f.plataforma);
      const base = { categoria: "afiliado", plataforma: f.plataforma, mesRef: f.mesRef, descricao: "Achadinhos · " + p[1], pessoa: p[1], contaId: f.contaId, obs: f.obs, forma: "Pix" };
      const rec = f.status === "recebido"
        ? { ...base, status: "recebido", dataPrevista: f.dataPagamento, valorPrevisto: valor, dataPagamento: f.dataPagamento, valorPago: valor, hora: (r && r.hora) || agoraHora() }
        : { ...base, status: "previsto", dataPrevista: f.dataPrevista, valorPrevisto: valor, dataPagamento: null, valorPago: null };
      onSalvar(r ? { ...r, ...rec } : { id: novoId("rx"), recorrente: false, frequencia: null, createdAt: hoje(), ...rec });
    };
    return h(Folha, { titulo: r ? "Editar comissão" : "Nova comissão", onFechar },
      h("span", { style: rot }, "Plataforma"),
      h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 } }, PLATS.map((p) => h("button", { key: p[0], type: "button", onClick: () => set("plataforma", p[0]), style: chipSel(f.plataforma === p[0], p[2]) }, p[1]))),
      h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } },
        h("div", null, h("span", { style: rot }, "Mês das vendas"), h("input", { type: "month", style: campo, value: f.mesRef, onChange: (e) => set("mesRef", e.target.value) })),
        h("div", null, h("span", { style: rot }, "Valor"), h("input", { inputMode: "decimal", style: campo, value: f.valor, placeholder: "0,00", onChange: (e) => set("valor", e.target.value) }))),
      h("span", { style: rot }, "Situação"),
      h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 } },
        h("button", { type: "button", onClick: () => set("status", "previsto"), style: chipSel(f.status === "previsto", "#B7791F") }, "A receber"),
        h("button", { type: "button", onClick: () => set("status", "recebido"), style: chipSel(f.status === "recebido", COR.ent) }, "Recebido")),
      f.status === "previsto"
        ? h(React.Fragment, null, h("span", { style: rot }, "Previsão de pagamento"), h("input", { type: "date", style: campo, value: f.dataPrevista, onChange: (e) => set("dataPrevista", e.target.value) }))
        : h(React.Fragment, null, h("span", { style: rot }, "Data em que caiu"), h("input", { type: "date", style: campo, value: f.dataPagamento, onChange: (e) => set("dataPagamento", e.target.value) })),
      seletorConta(f.contaId, (v) => set("contaId", v)),
      h("span", { style: rot }, "Observação (opcional)"),
      h("input", { style: campo, value: f.obs, placeholder: "Ex.: semana da Black Friday", onChange: (e) => set("obs", e.target.value) }),
      erro ? h("div", { style: { color: "#B91C1C", fontSize: 13, marginTop: 10 } }, erro) : null,
      h("div", { style: { display: "flex", gap: 8, marginTop: 18 } },
        r ? h("button", { type: "button", onClick: () => { if (window.confirm("Excluir esta comissão?")) onExcluir(r); }, style: btn({ color: "#B91C1C", borderColor: "#FECACA", height: 48 }) }, "Excluir") : null,
        h("button", { type: "button", onClick: salvar, style: btn({ flex: 1, height: 48, background: COR.tinta, color: "#fff", borderColor: COR.tinta, fontSize: 15 }) }, "Salvar comissão")));
  };

  /* ---------- configuração do impulsionamento ---------- */
  const FormConfig = ({ cfg, onFechar }) => {
    const at = periodoAtivo(cfg);
    const ultimo = (cfg.periodos || [])[(cfg.periodos || []).length - 1];
    const [custo, setCusto] = useState(virg(at ? at.custoDia : ultimo ? ultimo.custoDia : 10));
    const [desde, setDesde] = useState(at ? at.ini : hoje());
    const [ativo, setAtivo] = useState(!!at);
    const salvar = () => {
      const c = num(custo);
      let periodos = (cfg.periodos || []).map((p) => ({ ...p }));
      const aberto = periodos.find((p) => !p.fim);
      if (ativo) {
        if (!aberto) periodos.push({ ini: desde || hoje(), fim: null, custoDia: c });
        else if (Number(aberto.custoDia) !== c) {
          if (aberto.ini >= hoje()) { aberto.custoDia = c; aberto.ini = desde || aberto.ini; }
          else { aberto.fim = ontem(); periodos.push({ ini: hoje(), fim: null, custoDia: c }); }
        } else aberto.ini = desde || aberto.ini;
      } else if (aberto) {
        aberto.fim = aberto.ini > ontem() ? aberto.ini : ontem();
      }
      periodos = periodos.filter((p) => !p.fim || p.fim >= p.ini);
      store.salvar({ ...cfg, id: "config", periodos });
      onFechar();
    };
    return h(Folha, { titulo: "Impulsionamento", onFechar },
      h("div", { style: { fontSize: 13, color: COR.cinza, lineHeight: 1.5 } }, "Enquanto estiver ativo, o app soma o custo diário no investimento do mês. No fechamento, você troca a estimativa pelo valor real cobrado."),
      h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } },
        h("div", null, h("span", { style: rot }, "Custo diário"), h("input", { inputMode: "decimal", style: campo, value: custo, onChange: (e) => setCusto(e.target.value) })),
        h("div", null, h("span", { style: rot }, "Desde"), h("input", { type: "date", style: { ...campo, opacity: at ? 0.6 : 1 }, value: desde, disabled: !!at && at.ini < hoje(), onChange: (e) => setDesde(e.target.value) }))),
      h("label", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", border: "1px solid " + COR.borda, borderRadius: 12, padding: "12px 14px", marginTop: 14, fontSize: 14, fontWeight: 700, cursor: "pointer" } },
        "Impulsionamento ativo",
        h("input", { type: "checkbox", checked: ativo, onChange: (e) => setAtivo(e.target.checked), style: { width: 22, height: 22 } })),
      at && Number(at.custoDia) !== num(custo) && at.ini < hoje() ? h("div", { style: { fontSize: 12, color: COR.cinza, marginTop: 8 } }, "O novo valor passa a contar a partir de hoje. Os dias anteriores seguem com o valor antigo.") : null,
      (cfg.periodos || []).length ? h("div", { style: { marginTop: 16 } },
        h("div", { style: { fontSize: 12, fontWeight: 700, color: COR.cinza, marginBottom: 6 } }, "Histórico"),
        (cfg.periodos || []).slice().reverse().map((p, i) => h("div", { key: i, style: { display: "flex", justifyContent: "space-between", fontSize: 13, padding: "7px 0", borderTop: "1px solid " + COR.linha } },
          h("span", null, dataBR(p.ini) + "/" + p.ini.slice(2, 4) + (p.fim ? " a " + dataBR(p.fim) + "/" + p.fim.slice(2, 4) : " até hoje")),
          h("span", { style: { fontWeight: 700 } }, brl(p.custoDia) + "/dia")))) : null,
      h("button", { type: "button", onClick: salvar, style: btn({ width: "100%", height: 48, marginTop: 18, background: COR.tinta, color: "#fff", borderColor: COR.tinta, fontSize: 15 }) }, "Salvar"));
  };

  /* ---------- valor real do mês (vira saída em Marketing) ---------- */
  const FormReal = ({ chave, reg, estimado, onFechar }) => {
    const F = window.LongevusFinancas;
    const fs = F && F.store;
    const saidaAnt = fs && reg.saidaId ? fs.st.saidas.find((s) => s.id === reg.saidaId) : null;
    const [valor, setValor] = useState(virg(reg.investReal != null ? reg.investReal : estimado));
    const [data, setData] = useState(saidaAnt ? saidaAnt.data : (limites(chave)[1] < hoje() ? limites(chave)[1] : hoje()));
    const [contaId, setContaId] = useState(saidaAnt ? saidaAnt.contaId || "" : ((contasFin().find((c) => c.tipoConta !== "pessoal") || {}).id || ""));
    const [erro, setErro] = useState("");
    const salvar = () => {
      const v = num(valor);
      if (!(v > 0)) return setErro("Informe o valor cobrado.");
      let saidaId = reg.saidaId || null;
      if (fs) {
        const cats = fs.st.categorias || [];
        const mkt = cats.find((c) => c.id === "cat_s_mkt" && !c.arquivada) || cats.find((c) => c.tipo === "saida" && /marketing/i.test(c.nome || "") && !c.arquivada) || cats.find((c) => c.tipo === "saida" && !c.arquivada);
        saidaId = saidaId || novoId("sai");
        fs.salvar("saidas", { ...(saidaAnt || {}), id: saidaId, tipo: "saida", valor: v, data, hora: (saidaAnt && saidaAnt.hora) || agoraHora(), categoriaId: mkt ? mkt.id : "", natureza: "custo", pessoa: "Impulsionamento Achadinhos " + rotuloMes(chave), forma: "Cartão", contaId, obs: "Lançado pelo Achadinhos", fixaId: null, criadoEm: (saidaAnt && saidaAnt.criadoEm) || hoje() });
      }
      store.salvar({ ...reg, investReal: v, saidaId });
      onFechar();
    };
    const desfazer = () => {
      if (!window.confirm("Voltar a usar a estimativa? A saída lançada no Financeiro será excluída.")) return;
      if (fs && reg.saidaId) fs.remover("saidas", reg.saidaId);
      const { investReal, saidaId, ...resto } = reg;
      store.salvar(resto);
      onFechar();
    };
    return h(Folha, { titulo: "Valor real de " + rotuloMes(chave), onFechar },
      h("div", { style: { fontSize: 13, color: COR.cinza, lineHeight: 1.5 } }, "Use o total que a Meta cobrou no mês. Ele substitui a estimativa e entra como saída em Marketing."),
      h("span", { style: rot }, "Valor cobrado"),
      h("input", { inputMode: "decimal", style: campo, value: valor, onChange: (e) => { setValor(e.target.value); setErro(""); } }),
      h("div", { style: { fontSize: 12, color: COR.cinza, marginTop: 6 } }, "Estimativa do app: " + brl(estimado)),
      h("span", { style: rot }, "Data da cobrança"),
      h("input", { type: "date", style: campo, value: data, onChange: (e) => setData(e.target.value) }),
      seletorConta(contaId, setContaId),
      erro ? h("div", { style: { color: "#B91C1C", fontSize: 13, marginTop: 10 } }, erro) : null,
      h("div", { style: { display: "flex", gap: 8, marginTop: 18 } },
        reg.investReal != null ? h("button", { type: "button", onClick: desfazer, style: btn({ height: 48 }) }, "Usar estimativa") : null,
        h("button", { type: "button", onClick: salvar, style: btn({ flex: 1, height: 48, background: COR.tinta, color: "#fff", borderColor: COR.tinta, fontSize: 15 }) }, "Salvar")));
  };

  /* ---------- membros do grupo ---------- */
  const FormMembros = ({ chave, reg, onFechar }) => {
    const [n, setN] = useState(reg.membros != null ? String(reg.membros) : "");
    const salvar = () => {
      const v = parseInt(String(n).replace(/\D/g, ""), 10);
      store.salvar(isNaN(v) ? (({ membros, membrosEm, ...r }) => r)(reg) : { ...reg, membros: v, membrosEm: hoje() });
      onFechar();
    };
    return h(Folha, { titulo: "Membros do grupo", onFechar },
      h("div", { style: { fontSize: 13, color: COR.cinza, lineHeight: 1.5 } }, "Total de participantes hoje no grupo do WhatsApp. Atualize uma vez por semana; vale o último número do mês."),
      h("span", { style: rot }, "Participantes em " + rotuloMes(chave)),
      h("input", { inputMode: "numeric", style: campo, value: n, placeholder: "0", onChange: (e) => setN(e.target.value) }),
      reg.membrosEm ? h("div", { style: { fontSize: 12, color: COR.cinza, marginTop: 6 } }, "Última atualização: " + dataBR(reg.membrosEm)) : null,
      h("button", { type: "button", onClick: salvar, style: btn({ width: "100%", height: 48, marginTop: 18, background: COR.tinta, color: "#fff", borderColor: COR.tinta, fontSize: 15 }) }, "Salvar"));
  };

  /* ---------- cartão no Financeiro ---------- */
  const Resumo = (p) => {
    const st = useAch(p.DB);
    const [chave, setChave] = useState(() => mesDe(p.inicio) || mesDe(hoje()));
    useEffect(() => { if (p.inicio) setChave(mesDe(p.inicio)); }, [p.inicio]);
    const [modal, setModal] = useState(null);
    const [aberta, setAberta] = useState(null);
    const cfg = configDe(st);
    const reg = mesReg(st, chave);
    const regAnt = mesReg(st, mesSomar(chave, -1));
    const est = estimativaMes(cfg, chave);
    const investido = reg.investReal != null ? Number(reg.investReal) : est.total;
    const lista = comissoesMes(p.receitasExtras, chave);
    const total = lista.reduce((a, r) => a + valorCom(r), 0);
    const recebido = lista.filter((r) => r.status === "recebido").reduce((a, r) => a + valorCom(r), 0);
    const resultado = total - investido;
    const ativo = periodoAtivo(cfg);
    const novos = reg.membros != null && regAnt.membros != null ? reg.membros - regAnt.membros : null;
    const porPlat = PLATS.map((pl) => ({ pl, itens: lista.filter((r) => (r.plataforma || "outra") === pl[0]) })).concat(lista.some((r) => !plat(r.plataforma) || !PLATS.some((x) => x[0] === r.plataforma)) ? [{ pl: plat("outra"), itens: lista.filter((r) => !PLATS.some((x) => x[0] === r.plataforma)) }] : []);
    const temAlgo = investido > 0 || lista.length > 0;

    const salvarCom = (r) => { p.setReceitasExtras((lst) => lst.some((x) => x.id === r.id) ? lst.map((x) => x.id === r.id ? r : x) : lst.concat([r])); setModal(null); };
    const excluirCom = (r) => { p.setReceitasExtras((lst) => lst.filter((x) => x.id !== r.id)); if (p.DB) p.DB.remove("receitas_extras", r.id); setModal(null); };
    const marcarRecebido = (r) => salvarCom({ ...r, status: "recebido", dataPagamento: hoje(), valorPago: Number(r.valorPrevisto) || 0, dataPrevista: hoje(), hora: agoraHora() });

    const linha = (rotulo, valor, key) => h("div", { key, style: { display: "flex", justifyContent: "space-between", padding: "8px 0", borderTop: "1px solid " + COR.linha, fontSize: 13 } }, h("span", { style: { color: COR.cinza } }, rotulo), h("span", { style: { fontWeight: 700, color: COR.tinta } }, valor));

    return h("div", { style: cartao },
      h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 } },
        h("div", null,
          h("div", { style: { fontSize: 15, fontWeight: 800, color: COR.tinta } }, "Achadinhos"),
          h("div", { style: { fontSize: 12, color: COR.cinza, marginTop: 2 } }, ativo ? "Impulsionando " + brl(ativo.custoDia) + "/dia" : "Impulsionamento pausado")),
        h("div", { style: { display: "flex", alignItems: "center", gap: 4 } },
          h("button", { type: "button", "aria-label": "Mês anterior", onClick: () => setChave(mesSomar(chave, -1)), style: { border: "none", background: COR.fundo, borderRadius: 9, width: 32, height: 32, cursor: "pointer", fontSize: 15 } }, "‹"),
          h("span", { style: { fontSize: 13, fontWeight: 700, minWidth: 62, textAlign: "center" } }, rotuloMes(chave)),
          h("button", { type: "button", "aria-label": "Mês seguinte", onClick: () => setChave(mesSomar(chave, 1)), style: { border: "none", background: COR.fundo, borderRadius: 9, width: 32, height: 32, cursor: "pointer", fontSize: 15 } }, "›"),
          h("button", { type: "button", "aria-label": "Configurar impulsionamento", onClick: () => setModal({ t: "config" }), style: { border: "none", background: "none", color: COR.cinza, cursor: "pointer", padding: 4, marginLeft: 2, display: "inline-flex" } }, engrenagem))),
      st.semBanco && st.carregado ? h("div", { style: { marginTop: 10, fontSize: 12, background: COR.alertaBg, color: COR.alerta, padding: "8px 10px", borderRadius: 10 } }, "Impulsionamento e membros estão salvos só neste aparelho. Rode o SQL do Achadinhos no Supabase para sincronizar.") : null,
      h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12 } },
        h("button", { type: "button", onClick: () => setModal({ t: "real" }), style: { ...metrica, border: "none", textAlign: "left", cursor: "pointer", fontFamily: "inherit" } },
          h("div", { style: { fontSize: 12, color: COR.cinza } }, "Investido"),
          h("div", { style: { fontSize: 19, fontWeight: 800, color: COR.sai, marginTop: 2 } }, brlCurto(investido)),
          h("div", { style: { fontSize: 11, color: COR.cinza, marginTop: 2 } }, reg.investReal != null ? "Valor real lançado" : est.dias ? "Estimado · " + est.dias + " dia" + (est.dias > 1 ? "s" : "") : "Sem impulsionamento")),
        h("div", { style: metrica },
          h("div", { style: { fontSize: 12, color: COR.cinza } }, "Comissões"),
          h("div", { style: { fontSize: 19, fontWeight: 800, color: COR.ent, marginTop: 2 } }, brlCurto(total)),
          h("div", { style: { fontSize: 11, color: COR.cinza, marginTop: 2 } }, brlCurto(recebido) + " já recebido"))),
      temAlgo ? h("div", { style: { marginTop: 8, borderRadius: 12, padding: "10px 12px", background: resultado >= 0 ? COR.okBg : COR.saiBg } },
        h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 800, color: resultado >= 0 ? COR.ok : COR.sai } },
          h("span", null, "Resultado do mês"), h("span", null, (resultado >= 0 ? "+ " : "- ") + brlCurto(Math.abs(resultado)))),
        investido > 0 ? h("div", { style: { fontSize: 12, marginTop: 2, color: resultado >= 0 ? COR.ok : COR.sai } }, "Cada R$ 1 investido voltou " + brl(total / investido)) : null) : null,
      h("div", { style: { marginTop: 10 } },
        porPlat.map(({ pl, itens }) => {
          const v = itens.reduce((a, r) => a + valorCom(r), 0);
          const pend = itens.filter((r) => r.status !== "recebido").length;
          const ab = aberta === pl[0];
          return h("div", { key: pl[0], style: { borderTop: "1px solid " + COR.linha } },
            h("button", { type: "button", onClick: () => setAberta(ab ? null : pl[0]), style: { display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "10px 0", border: "none", background: "none", cursor: "pointer", fontFamily: "inherit", textAlign: "left" } },
              h("span", { style: { width: 9, height: 9, borderRadius: 5, background: pl[2], flexShrink: 0 } }),
              h("span", { style: { flex: 1, fontSize: 14, color: COR.tinta } }, pl[1], itens.length ? h("span", { style: { display: "block", fontSize: 11.5, color: pend ? "#92400E" : COR.cinza } }, (pend ? pend + " a receber · " : "") + (ab ? "toque para fechar" : "toque para ver, editar ou excluir")) : null),
              h("span", { style: { fontSize: 14, fontWeight: 700, color: v ? COR.tinta : COR.cinza2 } }, brlCurto(v)),
              h("span", { style: { fontSize: 11, color: COR.cinza2, width: 10 } }, itens.length ? (ab ? "▴" : "▾") : "")),
            ab && itens.length ? h("div", { style: { paddingBottom: 8 } }, itens.map((r) => h("div", { key: r.id, style: { display: "flex", alignItems: "center", gap: 8, padding: "7px 10px", marginBottom: 6, background: COR.fundo, borderRadius: 10, fontSize: 13 } },
              h("button", { type: "button", onClick: () => setModal({ t: "com", r }), style: { flex: 1, border: "none", background: "none", padding: 0, textAlign: "left", cursor: "pointer", fontFamily: "inherit", fontSize: 13 } },
                h("div", { style: { fontWeight: 700 } }, brl(valorCom(r))),
                h("div", { style: { fontSize: 11.5, color: COR.cinza } }, r.status === "recebido" ? "Recebido em " + dataBR(r.dataPagamento) : "Previsto para " + dataBR(r.dataPrevista))),
              r.status !== "recebido" ? h("button", { type: "button", onClick: () => marcarRecebido(r), style: btn({ height: 32, padding: "0 10px", fontSize: 12, color: COR.ent }) }, "Caiu") : null,
              h("button", { type: "button", onClick: () => setModal({ t: "com", r }), style: btn({ height: 32, padding: "0 10px", fontSize: 12 }) }, "Editar"),
              h("button", { type: "button", onClick: () => { if (window.confirm("Excluir a comissão de " + brl(valorCom(r)) + "?")) excluirCom(r); }, style: btn({ height: 32, padding: "0 10px", fontSize: 12, color: "#B91C1C", borderColor: "#FECACA" }) }, "Excluir")))) : null);
        })),
      h("div", { style: { marginTop: 4 } },
        linha("Membros no grupo", reg.membros != null ? reg.membros.toLocaleString("pt-BR") + (novos != null ? " (" + (novos >= 0 ? "+" : "") + novos + " no mês)" : "") : "Não informado", "m"),
        novos > 0 && investido > 0 ? linha("Custo por membro novo", brl(investido / novos), "c") : null,
        reg.membros > 0 && total > 0 ? linha("Comissão por membro", brl(total / reg.membros), "r") : null),
      h("div", { style: { display: "flex", gap: 8, marginTop: 12 } },
        h("button", { type: "button", onClick: () => setModal({ t: "com" }), style: btn({ flex: 1, height: 44, background: COR.tinta, color: "#fff", borderColor: COR.tinta }) }, "+ Comissão"),
        h("button", { type: "button", onClick: () => setModal({ t: "membros" }), style: btn({ height: 44 }) }, "Membros"),
        h("button", { type: "button", onClick: () => setModal({ t: "real" }), style: btn({ height: 44 }) }, "Valor real")),
      modal && modal.t === "com" ? h(FormComissao, { inicial: modal.r, chave, onSalvar: salvarCom, onExcluir: excluirCom, onFechar: () => setModal(null) }) : null,
      modal && modal.t === "config" ? h(FormConfig, { cfg, onFechar: () => setModal(null) }) : null,
      modal && modal.t === "real" ? h(FormReal, { chave, reg, estimado: est.total, onFechar: () => setModal(null) }) : null,
      modal && modal.t === "membros" ? h(FormMembros, { chave, reg, onFechar: () => setModal(null) }) : null);
  };

  window.LongevusAchadinhos = { Resumo, PLATS };
})();
