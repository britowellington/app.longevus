(function () {
  const { useState, useEffect } = React;
  const h = React.createElement;

  const COR = {
    tinta: "#15171C", cinza: "#5E6470", cinza2: "#94A3B8", borda: "#E2E8F0", linha: "#EEF0F3", fundo: "#F6F7F9",
    ent: "#0B6E8A", entBg: "#E3F1F5", entClaro: "#3FB4D4",
    sai: "#B03A0A", saiBg: "#FBEDE4", saiClaro: "#F08A4B", barra: "#C2410C"
  };
  const PALETA = ["#C2410C", "#0B6E8A", "#6D5BD0", "#2F7D4F", "#B7791F", "#5E6470", "#BE185D", "#0E7490"];
  const FORMAS = ["Pix", "TED", "Cartão", "Dinheiro", "Boleto"];
  const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const DIAS_SEM = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

  const CATS_PADRAO = [
    ["cat_s_equip", "saida", "Equipamentos", "custo", "#B7791F"],
    ["cat_s_apps", "saida", "Apps e plataformas", "custo", "#6D5BD0"],
    ["cat_s_transp", "saida", "Transporte", "custo", "#0B6E8A"],
    ["cat_s_mkt", "saida", "Marketing", "custo", "#2F7D4F"],
    ["cat_s_prolabore", "saida", "Pró-labore", "custo", "#0E7490"],
    ["cat_s_colab", "saida", "Colaboradores", "custo", "#BE185D"],
    ["cat_s_encargos", "saida", "Encargos (INSS)", "custo", "#6D5BD0"],
    ["cat_s_taxas", "saida", "Taxas e impostos", "custo", "#5E6470"],
    ["cat_s_outros", "saida", "Outros", "custo", "#8A8F99"],
    ["cat_e_consult", "entrada", "Consultoria online", null, "#6D5BD0"],
    ["cat_e_parceria", "entrada", "Parceria", null, "#B7791F"],
    ["cat_e_palestra", "entrada", "Palestra ou evento", null, "#C2410C"],
    ["cat_e_outros", "entrada", "Outros", null, "#8A8F99"]
  ];
  const DICAS_CAT = {
    cat_s_equip: "halteres, elásticos, colchonetes, caneleiras, balança de bioimpedância, manutenção",
    cat_s_apps: "Supabase, domínio, Canva, CapCut, ferramentas de IA, plano de celular e internet",
    cat_s_transp: "combustível, estacionamento, pedágio, Uber, manutenção do carro",
    cat_s_mkt: "impulsionamento no Instagram, artes, impressos, brindes, fotos e vídeos",
    cat_s_prolabore: "sua retirada mensal fixa como sócio, no valor definido com o contador",
    cat_s_colab: "estagiário, professor parceiro, assistente, freelancer de edição ou design",
    cat_s_encargos: "INSS do pró-labore, INSS e FGTS de funcionário registrado",
    cat_s_taxas: "DAS do Simples, anuidade do CREF, honorários do contador, tarifas do banco e do Asaas, alvará",
    cat_s_outros: "cursos e congressos, material de escritório, o que não cabe nas outras",
    cat_e_consult: "50+ Leve, 50+ Forte, consultoria avulsa",
    cat_e_parceria: "comissões de parceiros, indicações pagas, repasses",
    cat_e_palestra: "palestras, workshops, aulas em eventos e ações comunitárias",
    cat_e_outros: "vendas avulsas, reembolsos, outras receitas"
  };
  const CATS_AUTO = [["Mensalidade", "Vem das cobranças dos alunos"], ["Aula avulsa", "Vem dos créditos e aulas avulsas"], ["Vitrine", "Vem das vendas da vitrine"]];

  const pad = (n) => (n < 10 ? "0" : "") + n;
  const isoLocal = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const hoje = () => isoLocal(new Date());
  const agoraHora = () => { const d = new Date(); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
  const novoId = (p) => p + "_" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  const num = (v) => {
    if (typeof v === "number") return v;
    let s = String(v || "").replace(/[^\d,.-]/g, "");
    if (s.indexOf(",") >= 0) s = s.replace(/\./g, "").replace(",", ".");
    const n = parseFloat(s);
    return isNaN(n) ? 0 : n;
  };
  const brl = (v) => "R$ " + (Number(v) || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const brlCurto = (v) => "R$ " + Math.round(Number(v) || 0).toLocaleString("pt-BR");
  const mesDe = (iso) => String(iso || "").slice(0, 7);
  const mesDesloc = (offset) => { const d = new Date(); return isoLocal(new Date(d.getFullYear(), d.getMonth() + offset, 1)).slice(0, 7); };
  const limitesMes = (chave) => { const [y, m] = chave.split("-").map(Number); return [isoLocal(new Date(y, m - 1, 1)), isoLocal(new Date(y, m, 0))]; };
  const rotuloMes = (chave) => { const [y, m] = chave.split("-").map(Number); return MESES[m - 1] + " " + y; };
  const rotuloDia = (iso) => {
    const d = new Date(iso + "T00:00:00");
    const dd = pad(d.getDate()) + "/" + pad(d.getMonth() + 1);
    if (iso === hoje()) return "Hoje, " + dd;
    const ont = new Date(); ont.setDate(ont.getDate() - 1);
    if (iso === isoLocal(ont)) return "Ontem, " + dd;
    return DIAS_SEM[d.getDay()] + ", " + dd;
  };
  const sigla = (txt) => String(txt || "?").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z ]/g, "").trim().slice(0, 2).toUpperCase() || "?";

  /* ---------- armazenamento compartilhado ---------- */
  const LS_KEY = "lv_financas_v1";
  const TABELAS = { saidas: "fin_saidas", categorias: "fin_categorias", contas: "fin_contas" };
  const lerLocal = () => { try { return JSON.parse(localStorage.getItem(LS_KEY)) || null; } catch (e) { return null; } };
  const gravarLocal = (st) => { try { localStorage.setItem(LS_KEY, JSON.stringify({ saidas: st.saidas, categorias: st.categorias, contas: st.contas })); } catch (e) {} };
  const inicial = lerLocal();
  const store = {
    st: { saidas: inicial?.saidas || [], categorias: inicial?.categorias || [], contas: inicial?.contas || [], carregado: false, semBanco: false },
    ouvintes: new Set(),
    DB: null,
    carregando: false,
    set(parcial) { this.st = { ...this.st, ...parcial }; gravarLocal(this.st); this.ouvintes.forEach((f) => f(this.st)); },
    async carregar(DB) {
      this.DB = DB;
      if (this.carregando || this.st.carregado) return;
      this.carregando = true;
      const [s, c, k] = await Promise.all([DB.load(TABELAS.saidas), DB.load(TABELAS.categorias), DB.load(TABELAS.contas)]);
      const semBanco = s === null || c === null || k === null;
      const juntar = (remoto, local, tabela) => {
        if (remoto === null) return local;
        const ids = new Set(remoto.map((x) => x.id));
        const soLocal = local.filter((x) => !ids.has(x.id));
        soLocal.forEach((x) => DB.save(tabela, x.id, x));
        return remoto.concat(soLocal);
      };
      let categorias = juntar(c, this.st.categorias, TABELAS.categorias);
      if (!categorias.length) {
        categorias = CATS_PADRAO.map((x, i) => ({ id: x[0], tipo: x[1], nome: x[2], natureza: x[3], cor: x[4], ordem: i, arquivada: false }));
        if (!semBanco) categorias.forEach((x) => DB.save(TABELAS.categorias, x.id, x));
      }
      this.set({ saidas: juntar(s, this.st.saidas, TABELAS.saidas), categorias, contas: juntar(k, this.st.contas, TABELAS.contas), carregado: true, semBanco });
      this.carregando = false;
    },
    salvar(colecao, item) {
      const lista = this.st[colecao];
      const existe = lista.some((x) => x.id === item.id);
      this.set({ [colecao]: existe ? lista.map((x) => (x.id === item.id ? item : x)) : lista.concat([item]) });
      if (this.DB) this.DB.save(TABELAS[colecao], item.id, item);
    },
    remover(colecao, id) {
      this.set({ [colecao]: this.st[colecao].filter((x) => x.id !== id) });
      if (this.DB) this.DB.remove(TABELAS[colecao], id);
    }
  };
  const useFin = (DB) => {
    const [st, setSt] = useState(store.st);
    useEffect(() => {
      store.ouvintes.add(setSt);
      if (DB) store.carregar(DB);
      return () => store.ouvintes.delete(setSt);
    }, []);
    return st;
  };

  /* lançar: canal simples para abrir o formulário de qualquer seção */
  const lancar = { abrir: null };
  const abrirLancar = (opts) => { if (lancar.abrir) lancar.abrir(opts || {}); };

  /* ---------- cálculos ---------- */
  const catPorId = (st, id) => st.categorias.find((c) => c.id === id);
  const contaPorId = (st, id) => st.contas.find((c) => c.id === id);
  const saidasReais = (st) => st.saidas.filter((x) => x.tipo !== "fixa");
  const fixasAtivas = (st) => st.saidas.filter((x) => x.tipo === "fixa" && x.ativo !== false);
  const naturezaDe = (st, s) => s.natureza || catPorId(st, s.categoriaId)?.natureza || "custo";
  const saidasNoPeriodo = (st, ini, fim) => saidasReais(st).filter((s) => s.data >= ini && s.data <= fim);
  const somaSaidas = (lista) => lista.reduce((a, s) => a + (Number(s.valor) || 0), 0);

  const entradasLista = (pagamentos, receitasExtras, students, st, ini, fim) => {
    const contaPadrao = st.contas.find((c) => c.padraoEntradas);
    const out = [];
    (pagamentos || []).filter((p) => p.status === "pago" && p.dataPagamento && p.dataPagamento >= ini && p.dataPagamento <= fim && p.origem !== "credito").forEach((p) => {
      const al = (students || []).find((s) => s.id === p.studentId);
      out.push({ id: "pg_" + p.id, fonte: "auto", data: p.dataPagamento, hora: p.horaPagamento || "", valor: Number(p.valorPago) || 0, titulo: al?.name || "Aluno", cat: p.tipo === "mensal" ? "Mensalidade" : "Aula avulsa", conta: contaPadrao?.banco || "", studentId: p.studentId });
    });
    (receitasExtras || []).filter((r) => r.status === "recebido" && r.dataPagamento && r.dataPagamento >= ini && r.dataPagamento <= fim).forEach((r) => {
      const cat = r.categoriaFin ? catPorId(st, r.categoriaFin)?.nome : ({ produto: "Produto", servico: "Serviço", vitrine: "Vitrine", afiliado: "Achadinhos", outro: "Outro" })[r.categoria] || "Extra";
      const conta = r.contaId ? contaPorId(st, r.contaId)?.banco : contaPadrao?.banco;
      out.push({ id: "rx_" + r.id, fonte: r.categoria === "vitrine" ? "auto" : "extra", data: r.dataPagamento, hora: r.hora || "", valor: Number(r.valorPago) || 0, titulo: r.descricao || cat, cat, conta: conta || "", extra: r });
    });
    return out;
  };
  const somaEnt = (lista) => lista.reduce((a, x) => a + x.valor, 0);

  const proximasFixas = (st) => {
    const hj = hoje();
    const reais = saidasReais(st);
    return fixasAtivas(st).map((f) => {
      const dia = Math.min(28, Number(f.dia) || 1);
      let ref = new Date();
      for (let i = 0; i < 3; i++) {
        const chave = isoLocal(new Date(ref.getFullYear(), ref.getMonth() + i, 1)).slice(0, 7);
        const pago = reais.some((s) => s.fixaId === f.id && mesDe(s.data) === chave);
        if (!pago) return { ...f, proxData: chave + "-" + pad(dia), atrasada: chave + "-" + pad(dia) < hj };
      }
      return { ...f, proxData: null };
    }).filter((f) => f.proxData).sort((a, b) => a.proxData.localeCompare(b.proxData));
  };

  /* ---------- peças visuais ---------- */
  const cartao = (extra) => ({ background: "#fff", border: "1px solid " + COR.borda, borderRadius: 18, padding: 16, marginBottom: 12, ...(extra || {}) });
  const tituloSec = (txt, dir) => h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 12 } },
    h("div", { style: { fontSize: 15, fontWeight: 800, color: COR.tinta } }, txt), dir || null);
  const linkBtn = (txt, onClick, cor) => h("button", { type: "button", onClick, style: { border: "none", background: "none", padding: 0, fontSize: 13, fontWeight: 700, color: cor || COR.ent, cursor: "pointer" } }, txt);
  const chip = (txt, ativo, onClick, corAtiva) => h("button", { key: txt, type: "button", onClick, style: { flexShrink: 0, height: 36, padding: "0 14px", borderRadius: 99, fontSize: 13, fontWeight: 700, cursor: "pointer", border: "1px solid " + (ativo ? (corAtiva || COR.tinta) : COR.borda), background: ativo ? (corAtiva || COR.tinta) : "#fff", color: ativo ? "#fff" : COR.tinta } }, txt);
  const icone = (d, tam, cor) => h("svg", { width: tam || 18, height: tam || 18, viewBox: "0 0 24 24", fill: "none", stroke: cor || "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, h("path", { d }));
  const avisoBanco = (st) => st.semBanco ? h("div", { style: { background: "#FFFBEB", border: "1px solid #FDE68A", color: "#92400E", borderRadius: 12, padding: "10px 12px", fontSize: 12, marginBottom: 12 } }, "As tabelas de saídas ainda não existem no banco. O que você lançar fica salvo neste aparelho e sobe sozinho quando o banco estiver pronto.") : null;
  const seletorMes = (chave, setOffset, offset) => h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", border: "1px solid " + COR.borda, borderRadius: 12, padding: "6px 8px", marginBottom: 12 } },
    h("button", { type: "button", "aria-label": "Mês anterior", onClick: () => setOffset(offset - 1), style: { border: "none", background: "#F1F5F9", borderRadius: 9, width: 40, height: 40, fontSize: 18, fontWeight: 800, cursor: "pointer" } }, "‹"),
    h("div", { style: { textAlign: "center" } }, h("div", { style: { fontSize: 15, fontWeight: 800 } }, rotuloMes(chave)),
      offset !== 0 ? h("button", { type: "button", onClick: () => setOffset(0), style: { border: "none", background: "none", padding: 0, fontSize: 11, fontWeight: 700, color: COR.barra, cursor: "pointer" } }, "Voltar ao mês atual") : null),
    h("button", { type: "button", "aria-label": "Mês seguinte", onClick: () => setOffset(offset + 1), style: { border: "none", background: "#F1F5F9", borderRadius: 9, width: 40, height: 40, fontSize: 18, fontWeight: 800, cursor: "pointer" } }, "›"));

  /* ---------- Visão geral: card do topo ---------- */
  const Resumo = (p) => {
    const st = useFin(p.DB);
    const ent = p.recebido != null ? p.recebido : somaEnt(entradasLista(p.pagamentos, p.receitasExtras, p.students, st, p.inicio, p.fim));
    const lista = saidasNoPeriodo(st, p.inicio, p.fim);
    const sai = somaSaidas(lista);
    const ret = somaSaidas(lista.filter((s) => naturezaDe(st, s) === "retirada"));
    const custos = sai - ret;
    const sobra = ent - sai;
    let comparacao = null;
    if (p.mesAnterior) {
      const [ai, af] = p.mesAnterior;
      const entA = somaEnt(entradasLista(p.pagamentos, p.receitasExtras, p.students, st, ai, af));
      const sobraA = entA - somaSaidas(saidasNoPeriodo(st, ai, af));
      if (sobraA > 0) {
        const pct = Math.round((sobra - sobraA) / sobraA * 100);
        comparacao = (pct >= 0 ? "+" : "") + pct + "% em relação ao mês anterior";
      }
    }
    const tot = ent + sai;
    return h("div", { style: { background: COR.tinta, color: "#fff", borderRadius: 20, padding: "18px 18px", marginBottom: 12 } },
      h("div", { style: { fontSize: 13, color: "#B9BDC6", fontWeight: 600 } }, p.rotulo || "Saldo do mês"),
      h("div", { style: { fontSize: 30, fontWeight: 900, letterSpacing: "-0.02em", margin: "2px 0" } }, brl(sobra)),
      comparacao ? h("div", { style: { fontSize: 12, fontWeight: 600, color: sobra >= 0 ? "#9FE0C9" : "#FDBA74" } }, comparacao) : null,
      h("div", { style: { display: "flex", height: 8, gap: 3, margin: "14px 0" } },
        h("div", { style: { flex: tot ? ent : 1, background: COR.entClaro, borderRadius: 4 } }),
        h("div", { style: { flex: tot ? sai : 0, background: COR.saiClaro, borderRadius: 4 } })),
      h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 } },
        h("div", null, h("div", { style: { fontSize: 12, color: "#B9BDC6", fontWeight: 600 } }, "Entradas"), h("div", { style: { fontSize: 18, fontWeight: 800 } }, brl(ent))),
        h("div", null, h("div", { style: { fontSize: 12, color: "#B9BDC6", fontWeight: 600 } }, "Saídas"), h("div", { style: { fontSize: 18, fontWeight: 800 } }, brl(sai)))),
      sai > 0 ? h("div", { style: { display: "flex", flexDirection: "column", gap: 4, marginTop: 12, paddingTop: 12, borderTop: "1px solid #2A2E36", fontSize: 13, color: "#E2E8F0" } },
        h("div", { style: { display: "flex", justifyContent: "space-between" } }, h("span", null, "Lucro do negócio"), h("b", null, brl(ent - custos))),
        h("div", { style: { display: "flex", justifyContent: "space-between" } }, h("span", null, "Retiradas pessoais"), h("b", null, brl(ret)))) : null
    );
  };

  /* ---------- Visão geral: bloco das saídas ---------- */
  const Saidas = (p) => {
    const st = useFin(p.DB);
    const lista = saidasNoPeriodo(st, p.inicio, p.fim);
    const total = somaSaidas(lista);
    const porCat = {};
    lista.forEach((s) => { porCat[s.categoriaId || "-"] = (porCat[s.categoriaId || "-"] || 0) + (Number(s.valor) || 0); });
    const cats = Object.entries(porCat).map(([id, v]) => ({ nome: catPorId(st, id)?.nome || "Sem categoria", v })).sort((a, b) => b.v - a.v);
    const max = cats.length ? cats[0].v : 1;
    const porConta = {};
    lista.forEach((s) => { const k = s.contaId || "-"; porConta[k] = porConta[k] || { v: 0, n: 0 }; porConta[k].v += Number(s.valor) || 0; porConta[k].n++; });
    const contas = Object.entries(porConta).map(([id, x]) => ({ id, c: contaPorId(st, id), ...x })).sort((a, b) => b.v - a.v);
    const prox = proximasFixas(st).slice(0, 3);
    return h("div", null,
      avisoBanco(st),
      h("div", { style: cartao() },
        tituloSec("Para onde foi o dinheiro", h("span", { style: { fontSize: 13, fontWeight: 800, color: COR.sai } }, brl(total))),
        cats.length === 0 ? h("div", { style: { fontSize: 13, color: COR.cinza, lineHeight: 1.5 } }, "Nenhuma saída lançada neste período. ", linkBtn("Lançar uma saída", () => abrirLancar({ tipo: "saida" }))) :
          cats.map((c) => h("div", { key: c.nome, style: { marginBottom: 10 } },
            h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 5 } }, h("span", { style: { fontWeight: 600 } }, c.nome), h("b", null, brl(c.v))),
            h("div", { style: { height: 6, background: "#F1EFEA", borderRadius: 3 } }, h("div", { style: { height: 6, width: Math.max(3, c.v / max * 100) + "%", background: COR.barra, borderRadius: 3 } }))))),
      contas.length > 0 ? h("div", { style: cartao() },
        tituloSec("Saiu de qual conta", linkBtn("Contas", () => p.irPara && p.irPara("ajustes", "contas"))),
        contas.map((x) => h("div", { key: x.id, style: { display: "flex", alignItems: "center", gap: 12, padding: "6px 0" } },
          h("div", { style: { width: 40, height: 40, borderRadius: 12, background: x.c ? (x.c.cor || COR.tinta) + "22" : "#F1F5F9", color: x.c?.cor || COR.cinza, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800 } }, x.c ? sigla(x.c.banco) : "?"),
          h("div", { style: { flex: 1, minWidth: 0 } }, h("div", { style: { fontSize: 14, fontWeight: 700 } }, x.c ? x.c.nome : "Sem conta informada"), h("div", { style: { fontSize: 12, color: COR.cinza } }, (x.c ? x.c.banco + " · " : "") + x.n + (x.n > 1 ? " saídas" : " saída"))),
          h("b", { style: { fontSize: 14 } }, brl(x.v))))) : null,
      h("div", { style: cartao() },
        tituloSec("Próximas saídas fixas", linkBtn("Ver todas", () => p.irPara && p.irPara("fluxo"))),
        prox.length === 0 ? h("div", { style: { fontSize: 13, color: COR.cinza, lineHeight: 1.5 } }, "Ao lançar uma saída, ligue \"Repetir todo mês\" para ela aparecer aqui.") :
          prox.map((f) => h("button", { key: f.id, type: "button", onClick: () => abrirLancar({ tipo: "saida", fixa: f }), style: { display: "flex", alignItems: "center", gap: 12, width: "100%", border: "none", background: "none", padding: "6px 0", textAlign: "left", cursor: "pointer", fontFamily: "inherit", color: COR.tinta } },
            h("div", { style: { width: 44, height: 44, borderRadius: 12, background: f.atrasada ? "#FEE2E2" : COR.saiBg, color: f.atrasada ? "#991B1B" : COR.sai, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 15, lineHeight: 1 } }, f.proxData.slice(8, 10), h("span", { style: { fontSize: 9 } }, MESES[Number(f.proxData.slice(5, 7)) - 1].slice(0, 3).toUpperCase())),
            h("div", { style: { flex: 1, minWidth: 0 } }, h("div", { style: { fontSize: 14, fontWeight: 700 } }, f.descricao), h("div", { style: { fontSize: 12, color: f.atrasada ? "#991B1B" : COR.cinza } }, (f.atrasada ? "Vencida · " : "") + (f.forma || "") + (contaPorId(st, f.contaId) ? " · " + contaPorId(st, f.contaId).banco : "") + " · toque para confirmar")),
            h("b", { style: { fontSize: 14 } }, brl(f.valor)))))
    );
  };

  /* ---------- Extrato ---------- */
  const Extrato = (p) => {
    const st = useFin(p.DB);
    const [offset, setOffset] = useState(0);
    const [filtro, setFiltro] = useState("Todas");
    const [busca, setBusca] = useState("");
    const F = window.LongevusFiscal;
    const fst = F ? F.useFiscal(p.DB) : null;
    const chave = mesDesloc(offset);
    const [ini, fim] = limitesMes(chave);
    const ents = entradasLista(p.pagamentos, p.receitasExtras, p.students, st, ini, fim).map((e) => ({ ...e, tipo: "e" }));
    const sais = saidasNoPeriodo(st, ini, fim).map((s) => {
      const c = catPorId(st, s.categoriaId);
      return { id: s.id, tipo: "s", data: s.data, hora: s.hora || "", valor: Number(s.valor) || 0, titulo: s.pessoa || c?.nome || "Saída", cat: c?.nome || "Saída", conta: contaPorId(st, s.contaId)?.banco || "", natureza: naturezaDe(st, s), saida: s };
    });
    const q = busca.trim().toLowerCase();
    const todos = ents.concat(sais).filter((m) => {
      if (filtro === "Entradas" && m.tipo !== "e") return false;
      if (filtro === "Saídas" && m.tipo !== "s") return false;
      if (filtro === "Extras" && m.fonte !== "extra") return false;
      if (filtro === "Notas" && !(fst && F.statusNota(fst, m))) return false;
      if (q && (m.titulo + " " + m.cat + " " + m.conta).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort((a, b) => (b.data + b.hora).localeCompare(a.data + a.hora));
    const dias = [];
    todos.forEach((m) => { const g = dias[dias.length - 1]; if (g && g.data === m.data) g.itens.push(m); else dias.push({ data: m.data, itens: [m] }); });
    const tag = (m) => m.tipo === "e" ? (m.fonte === "auto" ? ["Automático", "#DCFCE7", "#166534"] : ["Extra", "#DBEAFE", "#1E40AF"]) : (m.natureza === "retirada" ? ["Retirada", "#F1F5F9", "#334155"] : ["Custo", "#FFEDD5", "#9A3412"]);
    const abrir = (m) => {
      if (filtro === "Notas" && F) return F.abrirNota(m);
      if (m.tipo === "s") abrirLancar({ tipo: "saida", saida: m.saida });
      else if (m.extra && m.extra.categoriaFin) abrirLancar({ tipo: "entrada", extra: m.extra });
      else if (m.extra) p.irPara && p.irPara("extras");
      else if (m.studentId && p.nav) p.nav("studentDetail", { studentId: m.studentId });
    };
    return h("div", null,
      avisoBanco(st),
      h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 } },
        h("button", { type: "button", onClick: () => abrirLancar({ tipo: "entrada" }), style: { height: 48, borderRadius: 14, border: "1.5px solid " + COR.ent, background: "#fff", color: COR.ent, fontSize: 15, fontWeight: 800, cursor: "pointer" } }, "+ Entrada"),
        h("button", { type: "button", onClick: () => abrirLancar({ tipo: "saida" }), style: { height: 48, borderRadius: 14, border: "1.5px solid " + COR.sai, background: "#fff", color: COR.sai, fontSize: 15, fontWeight: 800, cursor: "pointer" } }, "− Saída")),
      seletorMes(chave, setOffset, offset),
      F ? h(F.BannerPendentes, { ents, onAbrir: () => setFiltro("Notas") }) : null,
      F && F.ProgressoDados ? h(F.ProgressoDados, { students: p.students }) : null,
      h("div", { style: { position: "relative", marginBottom: 10 } },
        h("span", { style: { position: "absolute", left: 12, top: 13, color: COR.cinza2 } }, icone("M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM20 20l-3.5-3.5", 16)),
        h("input", { value: busca, onChange: (e) => setBusca(e.target.value), placeholder: "Buscar aluno, pessoa ou categoria", "aria-label": "Buscar no extrato", style: { width: "100%", boxSizing: "border-box", height: 44, padding: "0 12px 0 36px", borderRadius: 12, border: "1px solid " + COR.borda, fontSize: 14, fontFamily: "inherit", background: "#fff" } })),
      h("div", { style: { display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2, marginBottom: 12 } }, ["Todas", "Entradas", "Saídas", "Extras"].concat(F ? ["Notas"] : []).map((f) => chip(f, filtro === f, () => setFiltro(f)))),
      filtro === "Notas" ? h("div", { style: { fontSize: 12, color: COR.cinza, marginBottom: 12 } }, "Toque numa entrada para emitir ou registrar a nota.") : null,
      h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 } },
        h("div", { style: { background: COR.entBg, borderRadius: 14, padding: 12 } }, h("div", { style: { fontSize: 12, fontWeight: 600, color: "#0B5A70" } }, "Entradas no mês"), h("div", { style: { fontSize: 17, fontWeight: 800, color: "#0B5A70" } }, brl(somaEnt(ents)))),
        h("div", { style: { background: COR.saiBg, borderRadius: 14, padding: 12 } }, h("div", { style: { fontSize: 12, fontWeight: 600, color: "#9A3309" } }, "Saídas no mês"), h("div", { style: { fontSize: 17, fontWeight: 800, color: "#9A3309" } }, brl(somaEnt(sais))))),
      filtro === "Extras" ? h("div", { style: { marginBottom: 12 } }, linkBtn("Ver extras previstos e recorrentes ›", () => p.irPara && p.irPara("extras"))) : null,
      dias.length === 0 ? h("div", { style: { textAlign: "center", color: COR.cinza, fontSize: 13, padding: "28px 0" } }, "Nada lançado neste mês.") :
        dias.map((g) => {
          const saldo = g.itens.reduce((a, m) => a + (m.tipo === "e" ? m.valor : -m.valor), 0);
          return h("div", { key: g.data, style: { marginBottom: 14 } },
            h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 700, color: COR.cinza, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 } }, h("span", null, rotuloDia(g.data)), h("span", null, (saldo >= 0 ? "+ " : "− ") + brl(Math.abs(saldo)))),
            h("div", { style: { background: "#fff", border: "1px solid " + COR.borda, borderRadius: 16, padding: "2px 14px" } },
              g.itens.map((m, i) => {
                const t = tag(m);
                return h("button", { key: m.id, type: "button", onClick: () => abrir(m), style: { display: "flex", alignItems: "center", gap: 12, width: "100%", minHeight: 62, border: "none", borderBottom: i < g.itens.length - 1 ? "1px solid " + COR.linha : "none", background: "none", padding: "8px 0", textAlign: "left", cursor: "pointer", fontFamily: "inherit", color: COR.tinta } },
                  h("div", { style: { width: 34, height: 34, flexShrink: 0, borderRadius: 17, background: m.tipo === "e" ? COR.entBg : COR.saiBg, color: m.tipo === "e" ? COR.ent : COR.sai, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 800 } }, m.tipo === "e" ? "+" : "−"),
                  h("div", { style: { flex: 1, minWidth: 0 } },
                    h("div", { style: { fontSize: 14, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, m.titulo),
                    h("div", { style: { display: "flex", alignItems: "center", gap: 6, marginTop: 3, flexWrap: "wrap" } },
                      h("span", { style: { fontSize: 10, fontWeight: 800, padding: "2px 6px", borderRadius: 6, background: t[1], color: t[2] } }, t[0]),
                      fst ? F.tagNota(fst, m) : null,
                      h("span", { style: { fontSize: 12, color: COR.cinza } }, [m.cat, m.hora, m.conta].filter(Boolean).join(" · ")))),
                  h("span", { style: { fontSize: 14, fontWeight: 800, color: m.tipo === "e" ? COR.ent : COR.sai, whiteSpace: "nowrap" } }, (m.tipo === "e" ? "+ " : "− ") + brl(m.valor)));
              })));
        }),
      F ? h(F.Relatorio, { ents, sais, chave, rotuloMes: rotuloMes(chave), fat12: (() => { const [y, mm] = chave.split("-").map(Number); return somaEnt(entradasLista(p.pagamentos, p.receitasExtras, p.students, st, isoLocal(new Date(y, mm - 12, 1)), fim)); })() }) : null,
      F ? h(F.Modal, { students: p.students }) : null
    );
  };

  /* ---------- Fluxo ---------- */
  const Fluxo = (p) => {
    const st = useFin(p.DB);
    const meses = [-5, -4, -3, -2, -1, 0].map((o) => {
      const chave = mesDesloc(o);
      const [ini, fim] = limitesMes(chave);
      const lista = saidasNoPeriodo(st, ini, fim);
      return { chave, ent: somaEnt(entradasLista(p.pagamentos, p.receitasExtras, p.students, st, ini, fim)), sai: somaSaidas(lista), ret: somaSaidas(lista.filter((s) => naturezaDe(st, s) === "retirada")) };
    });
    const max = Math.max(1, ...meses.map((m) => Math.max(m.ent, m.sai)));
    const atual = meses[5];
    const media = meses.reduce((a, m) => a + (m.ent - m.sai), 0) / 6;
    const custos = atual.sai - atual.ret;
    const fixas = fixasAtivas(st);
    const linha = (rot, val, cor, forte) => h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 14, padding: "5px 0" } }, h("span", { style: { fontWeight: forte ? 800 : 600 } }, rot), h("b", { style: { color: cor || COR.tinta } }, val));
    return h("div", null,
      avisoBanco(st),
      h("div", { style: cartao() },
        tituloSec("Entradas x Saídas", h("div", { style: { display: "flex", gap: 10, fontSize: 11, fontWeight: 700, color: COR.cinza } },
          h("span", null, h("span", { style: { display: "inline-block", width: 8, height: 8, borderRadius: 2, background: COR.ent, marginRight: 4 } }), "Entradas"),
          h("span", null, h("span", { style: { display: "inline-block", width: 8, height: 8, borderRadius: 2, background: "#E07A3F", marginRight: 4 } }), "Saídas"))),
        h("div", { style: { display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6, alignItems: "end", height: 160 } },
          meses.map((m, i) => h("div", { key: m.chave, style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 6 } },
            h("div", { style: { display: "flex", alignItems: "flex-end", gap: 3, height: 130 } },
              h("div", { title: brl(m.ent), style: { width: 13, height: Math.round(m.ent / max * 130), background: COR.ent, borderRadius: "4px 4px 0 0" } }),
              h("div", { title: brl(m.sai), style: { width: 13, height: Math.round(m.sai / max * 130), background: "#E07A3F", borderRadius: "4px 4px 0 0" } })),
            h("span", { style: { fontSize: 11, fontWeight: i === 5 ? 800 : 600, color: COR.cinza } }, MESES[Number(m.chave.slice(5, 7)) - 1].slice(0, 3))))),
        h("div", { style: { display: "flex", justifyContent: "space-between", paddingTop: 12, marginTop: 6, borderTop: "1px solid " + COR.linha, fontSize: 13 } }, h("span", { style: { color: COR.cinza, fontWeight: 600 } }, "Sobra média por mês"), h("b", null, brl(media)))),
      h("div", { style: cartao() },
        tituloSec("Resultado de " + MESES[Number(atual.chave.slice(5, 7)) - 1].toLowerCase()),
        linha("Entradas", brl(atual.ent), COR.ent),
        linha("Custos do negócio", "− " + brl(custos), COR.sai),
        h("div", { style: { background: COR.fundo, borderRadius: 10, padding: "4px 10px", margin: "4px -10px" } }, linha("Lucro do negócio", brl(atual.ent - custos), null, true)),
        linha("Retiradas pessoais", "− " + brl(atual.ret), COR.sai),
        h("div", { style: { borderTop: "1px solid " + COR.linha, marginTop: 6, paddingTop: 4 } }, linha("Sobra em caixa", brl(atual.ent - atual.sai), null, true))),
      h("div", { style: cartao() },
        tituloSec("Saídas fixas", h("b", { style: { fontSize: 13 } }, brl(somaSaidas(fixas)) + "/mês")),
        fixas.length === 0 ? h("div", { style: { fontSize: 13, color: COR.cinza, marginBottom: 8 } }, "Nenhuma saída fixa ainda.") :
          fixas.map((f) => h("div", { key: f.id, style: { display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: "1px solid " + COR.linha } },
            h("div", { style: { flex: 1, minWidth: 0 } }, h("div", { style: { fontSize: 14, fontWeight: 700 } }, f.descricao),
              h("div", { style: { fontSize: 12, color: COR.cinza } }, (naturezaDe(st, f) === "retirada" ? "Retirada pessoal" : "Custo") + " · dia " + pad(Number(f.dia) || 1) + (contaPorId(st, f.contaId) ? " · " + contaPorId(st, f.contaId).banco : ""))),
            h("b", { style: { fontSize: 14 } }, brl(f.valor)),
            h("button", { type: "button", "aria-label": "Parar de repetir " + f.descricao, onClick: () => { if (window.confirm("Parar de repetir \"" + f.descricao + "\"? As saídas já lançadas continuam no extrato.")) store.salvar("saidas", { ...f, ativo: false }); }, style: { border: "none", background: "none", color: COR.cinza2, fontSize: 18, cursor: "pointer", width: 36, height: 36 } }, "×"))),
        h("button", { type: "button", onClick: () => abrirLancar({ tipo: "saida", recorrente: true }), style: { marginTop: 10, border: "none", background: "none", padding: 0, color: COR.ent, fontSize: 14, fontWeight: 700, cursor: "pointer" } }, "+ Nova saída fixa"))
    );
  };

  /* ---------- Categorias e contas ---------- */
  const Ajustes = (p) => {
    const st = useFin(p.DB);
    const [aba, setAba] = useState(p.aba || "categorias");
    const [tipo, setTipo] = useState("saida");
    const [ed, setEd] = useState(null);
    useEffect(() => { if (p.aba) setAba(p.aba); }, [p.aba]);
    const usadaCat = (id) => st.saidas.some((s) => s.categoriaId === id) || (p.receitasExtras || []).some((r) => r.categoriaFin === id);
    const usadaConta = (id) => st.saidas.some((s) => s.contaId === id) || (p.receitasExtras || []).some((r) => r.contaId === id);
    const [ini, fim] = limitesMes(mesDesloc(0));
    const inp = { width: "100%", boxSizing: "border-box", height: 46, padding: "0 12px", borderRadius: 12, border: "1px solid " + COR.borda, fontSize: 14, fontFamily: "inherit", marginBottom: 12 };
    const salvarEd = () => {
      if (!ed.nome || !ed.nome.trim()) return;
      if (aba === "contas" && ed.padraoEntradas) st.contas.filter((c) => c.id !== ed.id && c.padraoEntradas).forEach((c) => store.salvar("contas", { ...c, padraoEntradas: false }));
      store.salvar(aba === "contas" ? "contas" : "categorias", { ...ed, nome: ed.nome.trim(), banco: (ed.banco || "").trim() });
      setEd(null);
    };
    const tirarEd = () => {
      const col = aba === "contas" ? "contas" : "categorias";
      const usada = aba === "contas" ? usadaConta(ed.id) : usadaCat(ed.id);
      if (usada) {
        if (window.confirm("Já existem lançamentos com \"" + ed.nome + "\". Ela vai ser arquivada: some das opções novas, e o histórico continua igual. Arquivar?")) { store.salvar(col, { ...ed, arquivada: true }); setEd(null); }
      } else if (window.confirm("Excluir \"" + ed.nome + "\"?")) { store.remover(col, ed.id); setEd(null); }
    };
    const listaCats = st.categorias.filter((c) => c.tipo === tipo && !c.arquivada).sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
    const listaContas = st.contas.filter((c) => !c.arquivada);
    const linhaItem = (key, cor, titulo, sub, onEdit) => h("div", { key, style: { display: "flex", alignItems: "center", gap: 12, minHeight: 58, borderBottom: "1px solid " + COR.linha } },
      h("span", { style: { width: 10, height: 10, borderRadius: 5, background: cor, flexShrink: 0 } }),
      h("div", { style: { flex: 1, minWidth: 0 } }, h("div", { style: { fontSize: 14, fontWeight: 700 } }, titulo), h("div", { style: { fontSize: 12, color: COR.cinza } }, sub)),
      onEdit ? h("button", { type: "button", onClick: onEdit, "aria-label": "Editar " + titulo, style: { border: "none", background: "none", width: 44, height: 44, color: COR.cinza, cursor: "pointer" } }, icone("M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z", 17)) : null);
    return h("div", null,
      h("button", { type: "button", onClick: () => p.irPara && p.irPara("dashboard"), style: { border: "none", background: "none", color: COR.cinza, fontSize: 13, fontWeight: 700, cursor: "pointer", padding: 0, marginBottom: 12 } }, "← Voltar"),
      h("div", { style: { display: "flex", gap: 8, marginBottom: 12 } }, chip("Categorias", aba === "categorias", () => { setAba("categorias"); setEd(null); }), chip("Contas", aba === "contas", () => { setAba("contas"); setEd(null); })),
      avisoBanco(st),
      aba === "categorias" ? h("div", null,
        h("div", { style: { display: "flex", gap: 4, background: "#EEF0F3", padding: 4, borderRadius: 12, marginBottom: 12 } },
          [["entrada", "Entradas", COR.ent], ["saida", "Saídas", COR.sai]].map((t) => h("button", { key: t[0], type: "button", onClick: () => setTipo(t[0]), style: { flex: 1, height: 40, border: "none", borderRadius: 9, fontSize: 14, fontWeight: 700, cursor: "pointer", background: tipo === t[0] ? "#fff" : "transparent", color: tipo === t[0] ? t[2] : COR.cinza } }, t[1]))),
        h("div", { style: cartao({ padding: "2px 14px" }) },
          tipo === "entrada" ? CATS_AUTO.map((c) => linhaItem(c[0], COR.ent, c[0], "Automático · " + c[1].toLowerCase(), null)) : null,
          listaCats.map((c) => linhaItem(c.id, c.cor || COR.cinza, c.nome, tipo === "saida" ? (c.natureza === "retirada" ? "Retirada pessoal" : "Custo do negócio") : "Lançamento manual", () => setEd({ ...c })))),
        !ed ? h("button", { type: "button", onClick: () => setEd({ id: novoId("cat"), tipo, nome: "", natureza: tipo === "saida" ? "custo" : null, cor: PALETA[listaCats.length % PALETA.length], ordem: listaCats.length + 20, arquivada: false }), style: { width: "100%", height: 48, borderRadius: 14, border: "1.5px dashed #C9C5BC", background: "transparent", fontSize: 14, fontWeight: 700, color: COR.tinta, cursor: "pointer" } }, "+ Nova categoria") : null
      ) : h("div", null,
        listaContas.length === 0 ? h("div", { style: { fontSize: 13, color: COR.cinza, marginBottom: 12 } }, "Cadastre as contas de onde o dinheiro sai e entra. Só nome e banco, nada de número de conta.") : null,
        listaContas.map((c) => {
          const s = somaSaidas(saidasNoPeriodo(st, ini, fim).filter((x) => x.contaId === c.id));
          const e = somaEnt(entradasLista(p.pagamentos, p.receitasExtras, p.students, st, ini, fim).filter((x) => x.extra ? x.extra.contaId === c.id || (!x.extra.contaId && c.padraoEntradas) : c.padraoEntradas));
          return h("div", { key: c.id, style: cartao() },
            h("div", { style: { display: "flex", alignItems: "center", gap: 12 } },
              h("div", { style: { width: 44, height: 44, borderRadius: 12, background: (c.cor || COR.tinta) + "22", color: c.cor || COR.tinta, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 800 } }, sigla(c.banco)),
              h("div", { style: { flex: 1, minWidth: 0 } }, h("div", { style: { fontSize: 15, fontWeight: 800 } }, c.nome), h("div", { style: { fontSize: 12, color: COR.cinza } }, c.banco + (c.padraoEntradas ? " · recebe as mensalidades" : ""))),
              h("span", { style: { fontSize: 11, fontWeight: 700, padding: "4px 8px", borderRadius: 8, background: "#F1F5F9", color: "#475569" } }, c.tipoConta === "pessoal" ? "Pessoal" : "Negócio"),
              h("button", { type: "button", onClick: () => setEd({ ...c }), "aria-label": "Editar " + c.nome, style: { border: "none", background: "none", width: 40, height: 40, color: COR.cinza, cursor: "pointer" } }, icone("M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z", 17))),
            h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 12, paddingTop: 12, borderTop: "1px solid " + COR.linha } },
              h("div", null, h("div", { style: { fontSize: 11, color: COR.cinza, fontWeight: 600 } }, "Entrou no mês"), h("b", { style: { color: COR.ent, fontSize: 14 } }, brl(e))),
              h("div", null, h("div", { style: { fontSize: 11, color: COR.cinza, fontWeight: 600 } }, "Saiu no mês"), h("b", { style: { color: COR.sai, fontSize: 14 } }, brl(s)))));
        }),
        !ed ? h("button", { type: "button", onClick: () => setEd({ id: novoId("cta"), nome: "", banco: "", tipoConta: "negocio", cor: PALETA[(listaContas.length + 2) % PALETA.length], padraoEntradas: listaContas.length === 0, arquivada: false }), style: { width: "100%", height: 48, borderRadius: 14, border: "1.5px dashed #C9C5BC", background: "transparent", fontSize: 14, fontWeight: 700, color: COR.tinta, cursor: "pointer" } }, "+ Nova conta") : null
      ),
      ed ? h("div", { style: cartao({ border: "1.5px solid " + COR.tinta, marginTop: 12 }) },
        h("div", { style: { fontSize: 15, fontWeight: 800, marginBottom: 12 } }, (aba === "contas" ? (st.contas.some((c) => c.id === ed.id) ? "Editar conta" : "Nova conta") : (st.categorias.some((c) => c.id === ed.id) ? "Editar categoria" : "Nova categoria"))),
        h("label", { style: { fontSize: 13, fontWeight: 700, display: "block", marginBottom: 6 } }, aba === "contas" ? "Nome da conta" : "Nome"),
        h("input", { value: ed.nome, onChange: (e) => setEd({ ...ed, nome: e.target.value }), placeholder: aba === "contas" ? "Ex.: Conta do negócio" : "Ex.: Curso e formação", style: inp }),
        aba === "contas" ? h(React.Fragment, null,
          h("label", { style: { fontSize: 13, fontWeight: 700, display: "block", marginBottom: 6 } }, "Banco"),
          h("input", { value: ed.banco || "", onChange: (e) => setEd({ ...ed, banco: e.target.value }), placeholder: "Ex.: Nubank", style: inp }),
          h("div", { style: { fontSize: 13, fontWeight: 700, marginBottom: 6 } }, "Tipo"),
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 } }, [["negocio", "Negócio"], ["pessoal", "Pessoal"]].map((t) => chip(t[1], (ed.tipoConta || "negocio") === t[0], () => setEd({ ...ed, tipoConta: t[0] })))),
          h("label", { style: { display: "flex", alignItems: "center", gap: 10, fontSize: 13, marginBottom: 12, cursor: "pointer" } }, h("input", { type: "checkbox", checked: !!ed.padraoEntradas, onChange: (e) => setEd({ ...ed, padraoEntradas: e.target.checked }), style: { width: 20, height: 20 } }), "É nesta conta que caem as mensalidades")
        ) : null,
        aba === "categorias" && ed.tipo === "saida" ? h(React.Fragment, null,
          h("div", { style: { fontSize: 13, fontWeight: 700, marginBottom: 6 } }, "Natureza"),
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 } }, [["custo", "Custo do negócio"], ["retirada", "Retirada pessoal"]].map((t) => chip(t[1], ed.natureza === t[0], () => setEd({ ...ed, natureza: t[0] }))))
        ) : null,
        h("div", { style: { fontSize: 13, fontWeight: 700, marginBottom: 6 } }, "Cor"),
        h("div", { style: { display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 14 } }, PALETA.map((c) => h("button", { key: c, type: "button", "aria-label": "Cor " + c, onClick: () => setEd({ ...ed, cor: c }), style: { width: 30, height: 30, borderRadius: 15, background: c, border: "none", cursor: "pointer", outline: ed.cor === c ? "2px solid " + COR.tinta : "none", outlineOffset: 2 } }))),
        h("div", { style: { display: "flex", gap: 8 } },
          (aba === "contas" ? st.contas : st.categorias).some((c) => c.id === ed.id) ? h("button", { type: "button", onClick: tirarEd, style: { height: 48, padding: "0 14px", borderRadius: 12, border: "1px solid #FECACA", background: "#fff", color: "#B91C1C", fontWeight: 700, cursor: "pointer" } }, "Excluir") : null,
          h("button", { type: "button", onClick: () => setEd(null), style: { height: 48, padding: "0 14px", borderRadius: 12, border: "1px solid " + COR.borda, background: "#fff", fontWeight: 700, cursor: "pointer" } }, "Cancelar"),
          h("button", { type: "button", onClick: salvarEd, disabled: !ed.nome.trim(), style: { flex: 1, height: 48, borderRadius: 12, border: "none", background: COR.tinta, color: "#fff", fontWeight: 800, cursor: "pointer", opacity: ed.nome.trim() ? 1 : 0.5 } }, "Salvar"))
      ) : null
    );
  };

  /* ---------- Formulário de lançamento ---------- */
  const Lancar = (p) => {
    const st = useFin(p.DB);
    const [f, setF] = useState(null);
    useEffect(() => {
      lancar.abrir = (o) => {
        const s = o.saida, fx = o.fixa, ex = o.extra;
        if (s) setF({ tipo: "saida", id: s.id, valor: String(s.valor).replace(".", ","), categoriaId: s.categoriaId, natureza: naturezaDe(st, s), pessoa: s.pessoa || "", forma: s.forma || "Pix", contaId: s.contaId || "", data: s.data, hora: s.hora || "", recorrente: false, obs: s.obs || "", fixaId: s.fixaId || null, editando: true });
        else if (ex) setF({ tipo: "entrada", id: ex.id, valor: String(ex.valorPago || ex.valorPrevisto).replace(".", ","), categoriaId: ex.categoriaFin, pessoa: ex.pessoa || ex.descricao || "", forma: ex.forma || "Pix", contaId: ex.contaId || "", data: ex.dataPagamento || ex.dataPrevista, hora: ex.hora || "", recorrente: false, obs: ex.obs || "", editando: true, extra: ex });
        else if (fx) {
          const d = fx.proxData && fx.proxData <= hoje() ? hoje() : fx.proxData || hoje();
          setF({ tipo: "saida", id: null, valor: String(fx.valor).replace(".", ","), categoriaId: fx.categoriaId, natureza: naturezaDe(st, fx), pessoa: fx.pessoa || "", forma: fx.forma || "Pix", contaId: fx.contaId || "", data: d, hora: agoraHora(), recorrente: false, obs: fx.obs || "", fixaId: fx.id, editando: false, deFixa: fx.descricao });
        } else {
          const tipo = o.tipo || "saida";
          const primeira = store.st.categorias.find((c) => c.tipo === tipo && !c.arquivada);
          const contaPadrao = store.st.contas.find((c) => !c.arquivada && (tipo === "entrada" ? c.padraoEntradas : c.tipoConta !== "pessoal")) || store.st.contas.find((c) => !c.arquivada);
          setF({ tipo, id: null, valor: "", categoriaId: primeira?.id || "", natureza: primeira?.natureza || "custo", pessoa: "", forma: "Pix", contaId: contaPadrao?.id || "", data: hoje(), hora: agoraHora(), recorrente: !!o.recorrente, obs: "", fixaId: null, editando: false });
        }
      };
      return () => { lancar.abrir = null; };
    }, [st]);
    if (!f) return null;
    const saida = f.tipo === "saida";
    const tom = saida ? COR.sai : COR.ent;
    const cats = st.categorias.filter((c) => c.tipo === f.tipo && (!c.arquivada || c.id === f.categoriaId)).sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
    const contas = st.contas.filter((c) => !c.arquivada || c.id === f.contaId);
    const valor = num(f.valor);
    const pode = valor > 0 && f.categoriaId && f.data;
    const fechar = () => setF(null);
    const rot = { fontSize: 13, fontWeight: 700, marginBottom: 8, display: "block", color: COR.tinta };
    const campo = { width: "100%", boxSizing: "border-box", height: 46, padding: "0 12px", borderRadius: 12, border: "1px solid " + COR.borda, fontSize: 14, fontFamily: "inherit", background: "#fff" };
    const salvar = () => {
      if (!pode) return;
      const cat = catPorId(st, f.categoriaId);
      if (saida) {
        const id = f.id || novoId("sai");
        let fixaId = f.fixaId;
        if (f.recorrente && !f.editando) {
          fixaId = novoId("fixa");
          store.salvar("saidas", { id: fixaId, tipo: "fixa", ativo: true, descricao: f.pessoa ? (cat?.nome === "Transferências familiares" ? "Transferência · " + f.pessoa : f.pessoa) : cat?.nome || "Saída fixa", valor, dia: Number(f.data.slice(8, 10)), categoriaId: f.categoriaId, natureza: f.natureza, pessoa: f.pessoa, forma: f.forma, contaId: f.contaId, obs: f.obs, criadoEm: hoje() });
        }
        store.salvar("saidas", { id, tipo: "saida", valor, data: f.data, hora: f.hora, categoriaId: f.categoriaId, natureza: f.natureza, pessoa: f.pessoa.trim(), forma: f.forma, contaId: f.contaId, obs: f.obs, fixaId: fixaId || null, criadoEm: hoje() });
      } else if (p.setReceitasExtras) {
        const base = { descricao: f.pessoa.trim() || cat?.nome || "Entrada", pessoa: f.pessoa.trim(), categoria: (f.extra && f.extra.categoria) || "outro", categoriaFin: f.categoriaId, forma: f.forma, contaId: f.contaId, hora: f.hora, obs: f.obs };
        if (f.editando && f.extra) {
          p.setReceitasExtras((lst) => lst.map((r) => r.id !== f.extra.id ? r : (r.status === "previsto" ? { ...r, ...base, dataPrevista: f.data, valorPrevisto: valor } : { ...r, ...base, dataPagamento: f.data, valorPago: valor, dataPrevista: f.data, valorPrevisto: valor })));
        } else {
          const rec = { id: novoId("rx"), ...base, recorrente: !!f.recorrente, frequencia: f.recorrente ? "mensal" : null, status: "recebido", dataPrevista: f.data, valorPrevisto: valor, dataPagamento: f.data, valorPago: valor, createdAt: hoje() };
          const novos = [rec];
          if (f.recorrente) {
            const d = new Date(f.data + "T00:00:00"); d.setMonth(d.getMonth() + 1);
            novos.push({ ...rec, id: novoId("rx"), status: "previsto", dataPrevista: isoLocal(d), dataPagamento: null, valorPago: null, hora: "" });
          }
          p.setReceitasExtras((lst) => lst.concat(novos));
        }
      }
      fechar();
    };
    const excluir = () => {
      if (!window.confirm("Excluir este lançamento?")) return;
      if (saida) store.remover("saidas", f.id);
      else if (p.setReceitasExtras && f.extra) { p.setReceitasExtras((lst) => lst.filter((r) => r.id !== f.extra.id)); if (p.DB) p.DB.remove("receitas_extras", f.extra.id); }
      fechar();
    };
    const trocarTipo = (t) => {
      if (f.editando || t === f.tipo) return;
      const primeira = st.categorias.find((c) => c.tipo === t && !c.arquivada);
      const conta = st.contas.find((c) => !c.arquivada && (t === "entrada" ? c.padraoEntradas : c.tipoConta !== "pessoal")) || st.contas.find((c) => !c.arquivada);
      setF({ ...f, tipo: t, categoriaId: primeira?.id || "", natureza: primeira?.natureza || "custo", contaId: conta?.id || f.contaId });
    };
    return h("div", { onClick: fechar, style: { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "flex-end", justifyContent: "center" } },
      h("div", { onClick: (e) => e.stopPropagation(), role: "dialog", "aria-label": "Novo lançamento", style: { width: "100%", maxWidth: 520, maxHeight: "92vh", overflowY: "auto", background: "#F6F7F9", borderRadius: "22px 22px 0 0", padding: "18px 16px calc(18px + env(safe-area-inset-bottom))", boxSizing: "border-box" } },
        h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 } },
          h("div", { style: { fontSize: 19, fontWeight: 800 } }, f.editando ? "Editar lançamento" : f.deFixa ? "Confirmar " + f.deFixa : "Novo lançamento"),
          h("button", { type: "button", onClick: fechar, "aria-label": "Fechar", style: { width: 40, height: 40, borderRadius: 20, border: "none", background: "#fff", fontSize: 20, cursor: "pointer" } }, "×")),
        h("div", { style: { display: "flex", gap: 4, background: "#E9E7E1", padding: 4, borderRadius: 14, marginBottom: 14, opacity: f.editando ? 0.6 : 1 } },
          [["entrada", "Entrada", COR.ent], ["saida", "Saída", COR.sai]].map((t) => h("button", { key: t[0], type: "button", onClick: () => trocarTipo(t[0]), style: { flex: 1, height: 44, border: "none", borderRadius: 10, fontSize: 14, fontWeight: 700, cursor: "pointer", background: f.tipo === t[0] ? "#fff" : "transparent", color: f.tipo === t[0] ? t[2] : "#4A505B" } }, t[1]))),
        h("div", { style: { background: "#fff", borderRadius: 18, padding: "14px 16px", textAlign: "center", marginBottom: 16 } },
          h("label", { htmlFor: "fin-valor", style: { fontSize: 12, fontWeight: 600, color: COR.cinza } }, "Valor"),
          h("input", { id: "fin-valor", inputMode: "decimal", value: f.valor, onChange: (e) => setF({ ...f, valor: e.target.value }), placeholder: "0,00", style: { width: "100%", border: "none", outline: "none", textAlign: "center", fontSize: 32, fontWeight: 900, color: tom, background: "transparent", fontFamily: "inherit" } })),
        h("span", { style: rot }, "Categoria"),
        h("div", { style: { display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 } },
          cats.map((c) => h("button", { key: c.id, type: "button", onClick: () => setF({ ...f, categoriaId: c.id, natureza: c.natureza || f.natureza }), style: { height: 38, padding: "0 13px", borderRadius: 19, fontSize: 13, fontWeight: 600, cursor: "pointer", border: "1px solid " + (f.categoriaId === c.id ? tom : COR.borda), background: f.categoriaId === c.id ? tom : "#fff", color: f.categoriaId === c.id ? "#fff" : COR.tinta } }, c.nome)),
          p.irPara ? h("button", { type: "button", onClick: () => { fechar(); p.irPara("ajustes", "categorias"); }, style: { height: 38, padding: "0 13px", borderRadius: 19, fontSize: 13, fontWeight: 700, cursor: "pointer", border: "1.5px dashed #C9C5BC", background: "transparent", color: COR.cinza } }, "+ Nova") : null,
          (() => { const c = cats.find((x) => x.id === f.categoriaId); const d = c && (c.dica || DICAS_CAT[c.id]); return d ? h("div", { style: { flexBasis: "100%", fontSize: 12, lineHeight: 1.45, color: COR.cinza, marginTop: 2 } }, "Inclui: " + d) : null; })()),
        saida ? h(React.Fragment, null,
          h("span", { style: rot }, "Natureza da saída"),
          h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 16 } },
            [["custo", "Custo do negócio", "Entra no lucro do mês"], ["retirada", "Retirada pessoal", "Sai do caixa, não é custo"]].map((t) => h("button", { key: t[0], type: "button", onClick: () => setF({ ...f, natureza: t[0] }), style: { textAlign: "left", padding: 12, borderRadius: 14, cursor: "pointer", fontFamily: "inherit", border: "1px solid " + (f.natureza === t[0] ? COR.tinta : COR.borda), background: f.natureza === t[0] ? COR.tinta : "#fff", color: f.natureza === t[0] ? "#fff" : COR.tinta } },
              h("div", { style: { fontSize: 13, fontWeight: 700 } }, t[1]), h("div", { style: { fontSize: 11, opacity: 0.75, marginTop: 2 } }, t[2]))))) : null,
        h("div", { style: { background: "#fff", borderRadius: 18, padding: "6px 14px", marginBottom: 16 } },
          h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, minHeight: 54, borderBottom: "1px solid " + COR.linha } },
            h("label", { htmlFor: "fin-pessoa", style: { fontSize: 13, color: COR.cinza, fontWeight: 600, flexShrink: 0 } }, saida ? "Para quem" : "Recebido de"),
            h("input", { id: "fin-pessoa", value: f.pessoa, onChange: (e) => setF({ ...f, pessoa: e.target.value }), placeholder: saida ? "Ex.: Karina" : "Ex.: nome ou empresa", style: { flex: 1, minWidth: 0, border: "none", outline: "none", textAlign: "right", fontSize: 14, fontWeight: 700, fontFamily: "inherit" } })),
          h("div", { style: { padding: "10px 0", borderBottom: "1px solid " + COR.linha } },
            h("div", { style: { fontSize: 13, color: COR.cinza, fontWeight: 600, marginBottom: 8 } }, "Forma"),
            h("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, FORMAS.map((fm) => h("button", { key: fm, type: "button", onClick: () => setF({ ...f, forma: fm }), style: { height: 34, padding: "0 12px", borderRadius: 10, border: "none", fontSize: 12, fontWeight: 700, cursor: "pointer", background: f.forma === fm ? COR.tinta : "#F1EFEA", color: f.forma === fm ? "#fff" : COR.tinta } }, fm)))),
          h("div", { style: { padding: "10px 0", borderBottom: "1px solid " + COR.linha } },
            h("div", { style: { fontSize: 13, color: COR.cinza, fontWeight: 600, marginBottom: 8 } }, saida ? "Saiu da conta" : "Entrou na conta"),
            contas.length === 0 ? h("div", { style: { fontSize: 13, color: COR.cinza } }, "Nenhuma conta cadastrada. ", p.irPara ? linkBtn("Cadastrar conta", () => { fechar(); p.irPara("ajustes", "contas"); }) : null) :
              h("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, contas.map((c) => h("button", { key: c.id, type: "button", onClick: () => setF({ ...f, contaId: f.contaId === c.id ? "" : c.id }), style: { display: "flex", alignItems: "center", gap: 6, height: 36, padding: "0 10px", borderRadius: 10, cursor: "pointer", fontSize: 12, fontWeight: 700, border: "1px solid " + (f.contaId === c.id ? COR.tinta : COR.borda), background: f.contaId === c.id ? COR.tinta : "#fff", color: f.contaId === c.id ? "#fff" : COR.tinta } }, c.nome + " · " + c.banco)))),
          h("div", { style: { display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 8, padding: "10px 0" } },
            h("div", null, h("label", { htmlFor: "fin-data", style: { fontSize: 13, color: COR.cinza, fontWeight: 600, display: "block", marginBottom: 6 } }, "Data"), h("input", { id: "fin-data", type: "date", value: f.data, onChange: (e) => setF({ ...f, data: e.target.value }), style: campo })),
            h("div", null, h("label", { htmlFor: "fin-hora", style: { fontSize: 13, color: COR.cinza, fontWeight: 600, display: "block", marginBottom: 6 } }, "Hora"), h("input", { id: "fin-hora", type: "time", value: f.hora, onChange: (e) => setF({ ...f, hora: e.target.value }), style: campo }))),
          !f.editando && !f.fixaId ? h("label", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, minHeight: 60, borderTop: "1px solid " + COR.linha, cursor: "pointer" } },
            h("div", null, h("div", { style: { fontSize: 14, fontWeight: 700 } }, "Repetir todo mês"), h("div", { style: { fontSize: 12, color: COR.cinza } }, "Todo dia " + (f.data ? f.data.slice(8, 10) : "") + (saida ? ", vira saída fixa" : ", fica prevista no próximo mês"))),
            h("input", { type: "checkbox", checked: f.recorrente, onChange: (e) => setF({ ...f, recorrente: e.target.checked }), style: { width: 22, height: 22 } })) : null),
        h("label", { htmlFor: "fin-obs", style: rot }, "Observação"),
        h("textarea", { id: "fin-obs", rows: 2, value: f.obs, onChange: (e) => setF({ ...f, obs: e.target.value }), style: { width: "100%", boxSizing: "border-box", borderRadius: 14, border: "1px solid " + COR.borda, padding: 12, fontSize: 14, fontFamily: "inherit", resize: "vertical", marginBottom: 16 } }),
        h("div", { style: { display: "flex", gap: 8 } },
          f.editando ? h("button", { type: "button", onClick: excluir, style: { height: 54, padding: "0 16px", borderRadius: 16, border: "1px solid #FECACA", background: "#fff", color: "#B91C1C", fontWeight: 700, cursor: "pointer" } }, "Excluir") : null,
          h("button", { type: "button", onClick: salvar, disabled: !pode, style: { flex: 1, height: 54, borderRadius: 16, border: "none", background: tom, color: "#fff", fontSize: 16, fontWeight: 800, cursor: pode ? "pointer" : "default", opacity: pode ? 1 : 0.5 } }, f.editando ? "Salvar alterações" : saida ? "Registrar saída" : "Registrar entrada")))
    );
  };

  const BotaoLancar = (p) => h(React.Fragment, null,
    h("button", { type: "button", onClick: () => abrirLancar({ tipo: "saida" }), style: { position: "fixed", right: 16, bottom: "calc(84px + env(safe-area-inset-bottom))", height: 54, padding: "0 20px", borderRadius: 27, border: "none", background: COR.tinta, color: "#fff", display: "flex", alignItems: "center", gap: 8, fontSize: 15, fontWeight: 800, cursor: "pointer", boxShadow: "0 8px 24px rgba(21,23,28,0.28)", zIndex: 150 } }, icone("M12 5v14M5 12h14", 18), "Lançar"),
    h(Lancar, p));

  window.LongevusFinancas = { Resumo, Saidas, Extrato, Fluxo, Ajustes, BotaoLancar, Lancar, abrirLancar, store };
})();
