// Treinos prontos: biblioteca de treinos extras liberados aluno por aluno (fonte: src/treinos-prontos.jsx compilado com esbuild).
(function() {
  const { useState, useEffect } = React;
  const LARANJA = "#FF5603";
  const TABELA = "treinos_prontos";
  let cache = null;
  const porNome = (a, b) => (a.nome || "").localeCompare(b.nome || "", "pt-BR", { sensitivity: "base", numeric: true });
  const carregar = async (forcar) => {
    if (cache && !forcar) return cache;
    const rows = await DB.loadRaw(TABELA, "select=id,data&order=created_at.asc");
    if (!rows) return cache || [];
    cache = rows.map((r) => ({ id: r.id, ...r.data || {} })).sort(porNome);
    return cache;
  };
  const salvar = async (t) => {
    const { id, ...data } = t;
    const ok = await DB.save(TABELA, id, data);
    if (ok && cache) cache = (cache.some((x) => x.id === id) ? cache.map((x) => x.id === id ? t : x) : [...cache, t]).sort(porNome);
    return ok;
  };
  const novoId = () => "tp_" + Math.random().toString(36).slice(2, 9);
  const useTreinos = () => {
    const [lista, setLista] = useState(cache);
    const [erro, setErro] = useState(false);
    const recarregar = async (forcar) => {
      const r = await carregar(forcar);
      if (!r || r.length === 0 && !cache) setErro(true);
      setLista(r || []);
    };
    useEffect(() => {
      recarregar(false);
    }, []);
    return { lista, setLista, erro, recarregar };
  };
  const Etiqueta = ({ children, cor }) => /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: cor || "#475569", background: "#f1f5f9", borderRadius: 6, padding: "3px 8px" } }, children);
  const Chave = ({ ligado, onClick }) => /* @__PURE__ */ React.createElement("button", { onClick, "aria-pressed": ligado, style: { width: 46, height: 26, borderRadius: 13, border: "none", cursor: "pointer", background: ligado ? LARANJA : "#cbd5e1", position: "relative", flexShrink: 0, transition: "background .15s" } }, /* @__PURE__ */ React.createElement("span", { style: { position: "absolute", top: 3, left: ligado ? 23 : 3, width: 20, height: 20, borderRadius: 10, background: "#fff", transition: "left .15s", boxShadow: "0 1px 3px #0003" } }));
  const campo = { width: "100%", padding: "9px 11px", borderRadius: 9, border: "1.5px solid #e2e8f0", background: "#f8fafc", fontSize: 14, color: "#0f172a", boxSizing: "border-box" };
  const campoMini = { ...campo, padding: "7px 8px", fontSize: 13 };
  const Linha = ({ rotulo, children }) => /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 5 } }, rotulo), children);
  const SECOES = [["inicial", "Aquecimento", "#22c55e"], ["principal", "Principal", "#3b82f6"], ["final", "Volta \xE0 calma", "#a855f7"]];
  const momentoDe = (e) => e && (e.momento === "inicial" || e.momento === "final") ? e.momento : "principal";
  const GastoBlocos = ({ f, setF }) => {
    const G = window.LVGastoTP;
    if (!G) return null;
    const bs = G.blocos(f);
    const mb = f.minBlocos || {};
    const setB = (campo2, k, v) => setF((p) => ({ ...p, [campo2]: { ...p[campo2] || {}, [k]: v } }));
    return /* @__PURE__ */ React.createElement("div", { style: { marginTop: 16, border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "12px 12px 10px", background: "#fff" } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 14 } }, "Gasto energ\xE9tico"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", margin: "2px 0 10px", lineHeight: 1.45 } }, "Defina o tempo e a intensidade de cada bloco. \xC9 o que o app usa para calcular as calorias de quem fizer este treino."), bs.map((b) => /* @__PURE__ */ React.createElement("div", { key: b.k, style: { marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, fontWeight: 700, flex: 1 } }, b.nome), /* @__PURE__ */ React.createElement("input", { style: { ...campoMini, width: 58, textAlign: "center" }, inputMode: "numeric", "aria-label": "Minutos de " + b.nome, value: mb[b.k] !== void 0 ? mb[b.k] : b.min, onChange: (e) => setB("minBlocos", b.k, e.target.value.replace(/\D/g, "")) }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#64748b" } }, "min"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, fontWeight: 800, color: "#9C4430", width: 56, textAlign: "right" } }, "MET ", String(b.met).replace(".", ","))), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6 } }, G.INTENSIDADES.map(([n, met]) => {
      const on = b.met === met;
      return /* @__PURE__ */ React.createElement("button", { key: n, type: "button", onClick: () => setB("metBlocos", b.k, met), style: { minHeight: 40, borderRadius: 10, border: on ? "2px solid #C2614A" : "1.5px solid #e2e8f0", background: on ? "#FBEFE9" : "#fff", fontSize: 11.5, fontWeight: 700, color: "#1F1B18", cursor: "pointer", padding: 4 } }, n);
    })))), /* @__PURE__ */ React.createElement("div", { style: { background: "#1F1B18", color: "#fff", borderRadius: 12, padding: "10px 12px", display: "flex", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { width: 92, fontSize: 11.5, fontWeight: 700, color: "#D8CEC4", lineHeight: 1.3 } }, "Estimativa em esfor\xE7o moderado"), [60, 72, 85].map((kg) => /* @__PURE__ */ React.createElement("div", { key: kg, style: { flex: 1, textAlign: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800 } }, G.calcular(f, kg, "Moderado").kcal), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#D8CEC4" } }, "kcal \xB7 ", kg, " kg")))));
  };
  const Editor = ({ treino, exerciciosBiblioteca, onFechar, onSalvo }) => {
    const [f, setF] = useState(() => {
      const b = { formato: "sequencia", nivel: "Leve", ativo: true, exercicios: [], ...treino };
      return { ...b, exercicios: (b.exercicios || []).map((e, i) => ({ ...e, _k: "k" + i })) };
    });
    const [crK, setCrK] = useState(() => {
      const c = treino.cronometro;
      if (!c || !c.blocos) return {};
      return { x: { blocos: c.blocos.map((b) => ({ ...b, itens: (b.itens || []).map((k) => "k" + String(k).split("-")[1]) })) } };
    });
    const crKeys = crK.x ? { x: { blocos: crK.x.blocos.map((b) => ({ ...b, itens: b.itens.map((k) => f.exercicios.findIndex((e) => e._k === k)).filter((i) => i >= 0).map((i) => "principal-" + i) })) } } : {};
    const setCrono = (up) => {
      const c = up(crKeys).x;
      setCrK(c ? { x: { blocos: c.blocos.map((b) => ({ ...b, itens: (b.itens || []).map((k) => (f.exercicios[Number(String(k).split("-")[1])] || {})._k).filter(Boolean) })) } } : {});
    };
    const [busca, setBusca] = useState({});
    const [salvando, setSalvando] = useState(false);
    const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
    const ordenar = (arr) => SECOES.flatMap(([m]) => arr.filter((e) => momentoDe(e) === m));
    const setEx = (i, k, v) => setF((p) => ({ ...p, exercicios: p.exercicios.map((e, j) => j === i ? { ...e, [k]: v } : e) }));
    const mover = (i, d) => setF((p) => {
      const arr = [...p.exercicios];
      const m = momentoDe(arr[i]);
      let j = i + d;
      while (j >= 0 && j < arr.length && momentoDe(arr[j]) !== m) j += d;
      if (j < 0 || j >= arr.length) return p;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      return { ...p, exercicios: arr };
    });
    const remover = (i) => setF((p) => ({ ...p, exercicios: p.exercicios.filter((_, j) => j !== i) }));
    const adicionar = (ex, m) => {
      const base = m === "principal" ? { series: Number(ex.default_series) || 3, reps: ex.default_reps || "10", descanso: ex.default_descanso || "45s" } : { series: 1, reps: ex.default_reps || "1 min", descanso: "0" };
      setF((p) => ({ ...p, exercicios: ordenar([...p.exercicios, { exId: ex.id, momento: m, ...base, _k: Math.random().toString(36).slice(2, 9) }]) }));
      setBusca((b) => ({ ...b, [m]: "" }));
    };
    const bib = exerciciosBiblioteca || [];
    const resultadosDe = (m) => {
      const termo = (busca[m] || "").trim().toLowerCase();
      return termo.length > 1 ? bib.filter((e) => (e.nome || "").toLowerCase().includes(termo)).slice(0, 8) : [];
    };
    const nomeEx = (id) => (bib.find((e) => e.id === id) || {}).nome || id;
    const pode = (f.nome || "").trim() && f.exercicios.some((e) => momentoDe(e) === "principal");
    const confirmar = async () => {
      if (!pode) return;
      setSalvando(true);
      const { _novo, _duplicado, ...resto } = f;
      const ord = ordenar(resto.exercicios || []);
      const cr = crK.x && crK.x.blocos ? { blocos: crK.x.blocos.map((b) => ({ ...b, itens: b.itens.map((k) => ord.findIndex((e) => e._k === k)).filter((i) => i >= 0).map((i) => "principal-" + i) })).filter((b) => b.itens.length) } : null;
      const t = { ...resto, nome: f.nome.trim(), exercicios: ord.map(({ _k, ...e }) => e), cronometro: cr && cr.blocos.length ? cr : null };
      const ok = await salvar(t);
      setSalvando(false);
      if (!ok) {
        alert("N\xE3o foi poss\xEDvel salvar agora. Verifique a conex\xE3o e tente de novo.");
        return;
      }
      onSalvo(t);
    };
    return /* @__PURE__ */ React.createElement(Modal, { title: treino._duplicado ? "Duplicar treino pronto" : treino._novo ? "Novo treino pronto" : "Editar treino pronto", onClose: onFechar }, /* @__PURE__ */ React.createElement("div", { style: { padding: "16px 20px" } }, /* @__PURE__ */ React.createElement(Linha, { rotulo: "Nome" }, /* @__PURE__ */ React.createElement("input", { style: campo, value: f.nome || "", onChange: (e) => set("nome", e.target.value), placeholder: "Ex.: Core e abd\xF4men" })), /* @__PURE__ */ React.createElement(Linha, { rotulo: "Objetivo (uma linha, o aluno v\xEA)" }, /* @__PURE__ */ React.createElement("input", { style: campo, value: f.objetivo || "", onChange: (e) => set("objetivo", e.target.value) })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Linha, { rotulo: "Dura\xE7\xE3o" }, /* @__PURE__ */ React.createElement("input", { style: campo, value: f.duracao || "", onChange: (e) => set("duracao", e.target.value), placeholder: "15 min" }))), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Linha, { rotulo: "N\xEDvel" }, /* @__PURE__ */ React.createElement("select", { style: campo, value: f.nivel || "Leve", onChange: (e) => set("nivel", e.target.value) }, /* @__PURE__ */ React.createElement("option", null, "Leve"), /* @__PURE__ */ React.createElement("option", null, "Moderado"), /* @__PURE__ */ React.createElement("option", null, "Intenso"))))), /* @__PURE__ */ React.createElement(Linha, { rotulo: "Equipamento" }, /* @__PURE__ */ React.createElement("input", { style: campo, value: f.equipamento || "", onChange: (e) => set("equipamento", e.target.value), placeholder: "Tapete e cadeira" })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Linha, { rotulo: "Formato" }, /* @__PURE__ */ React.createElement("select", { style: campo, value: f.formato || "sequencia", onChange: (e) => set("formato", e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "sequencia" }, "Sequ\xEAncia"), /* @__PURE__ */ React.createElement("option", { value: "circuito" }, "Circuito")))), f.formato === "circuito" && /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Linha, { rotulo: "Voltas" }, /* @__PURE__ */ React.createElement("input", { style: campo, type: "number", min: "1", value: f.voltas || 3, onChange: (e) => set("voltas", Number(e.target.value) || 1) }))), f.formato === "circuito" && /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(Linha, { rotulo: "Pausa entre voltas" }, /* @__PURE__ */ React.createElement("input", { style: campo, value: f.descansoVolta || "60s", onChange: (e) => set("descansoVolta", e.target.value) })))), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 14, margin: "8px 0 4px" } }, "Exerc\xEDcios (", f.exercicios.length, ")"), SECOES.map(([m, rotulo, cor]) => {
      const itens = f.exercicios.map((e, i) => [e, i]).filter(([e]) => momentoDe(e) === m);
      const resultados = resultadosDe(m);
      return /* @__PURE__ */ React.createElement("div", { key: m, style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 7, fontSize: 12, fontWeight: 800, color: "#475569", textTransform: "uppercase", letterSpacing: 0.3, marginBottom: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 8, height: 8, borderRadius: 99, background: cor, flexShrink: 0 } }), rotulo, m !== "principal" && /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 600, textTransform: "none", color: "#94a3b8", letterSpacing: 0 } }, "(opcional)")), m === "principal" && f.formato === "circuito" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#64748b", marginBottom: 6 } }, "As voltas do circuito valem s\xF3 para esta parte."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 8 } }, itens.map(([e, i], pos) => /* @__PURE__ */ React.createElement("div", { key: i + "-" + e.exId, style: { border: "1.5px solid #e2e8f0", borderLeft: "4px solid " + cor, borderRadius: 10, padding: "9px 11px", background: "#f8fafc" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, marginBottom: 7 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, fontWeight: 800, color: LARANJA, width: 18 } }, pos + 1), /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 13, fontWeight: 700 } }, nomeEx(e.exId)), /* @__PURE__ */ React.createElement("button", { onClick: () => mover(i, -1), disabled: pos === 0, style: { border: "none", background: "none", cursor: "pointer", fontSize: 15, color: pos === 0 ? "#cbd5e1" : "#475569" } }, "\u25B2"), /* @__PURE__ */ React.createElement("button", { onClick: () => mover(i, 1), disabled: pos === itens.length - 1, style: { border: "none", background: "none", cursor: "pointer", fontSize: 15, color: pos === itens.length - 1 ? "#cbd5e1" : "#475569" } }, "\u25BC"), /* @__PURE__ */ React.createElement("button", { onClick: () => remover(i), style: { border: "none", background: "none", cursor: "pointer", fontSize: 13, color: "#dc2626", fontWeight: 700 } }, "Remover")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6 } }, /* @__PURE__ */ React.createElement("div", { style: { width: 62 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#64748b" } }, "S\xE9ries"), /* @__PURE__ */ React.createElement("input", { style: campoMini, type: "number", min: "1", value: e.series, onChange: (ev) => setEx(i, "series", Number(ev.target.value) || 1) })), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#64748b" } }, "Reps ou tempo"), /* @__PURE__ */ React.createElement("input", { style: campoMini, value: e.reps || "", onChange: (ev) => setEx(i, "reps", ev.target.value) })), /* @__PURE__ */ React.createElement("div", { style: { width: 78 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#64748b" } }, "Descanso"), /* @__PURE__ */ React.createElement("input", { style: campoMini, value: e.descanso || "", onChange: (ev) => setEx(i, "descanso", ev.target.value) }))), /* @__PURE__ */ React.createElement("input", { style: { ...campoMini, marginTop: 6 }, value: e.obs || "", onChange: (ev) => setEx(i, "obs", ev.target.value), placeholder: "Observa\xE7\xE3o para o aluno (opcional)" })))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8, position: "relative" } }, /* @__PURE__ */ React.createElement("input", { style: campoMini, value: busca[m] || "", onChange: (e) => setBusca((b) => ({ ...b, [m]: e.target.value })), placeholder: "Adicionar exerc\xEDcio em " + rotulo.toLowerCase() }), resultados.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { border: "1.5px solid #e2e8f0", borderRadius: 10, marginTop: 4, background: "#fff", overflow: "hidden" } }, resultados.map((ex) => /* @__PURE__ */ React.createElement("button", { key: ex.id, onClick: () => adicionar(ex, m), style: { display: "block", width: "100%", textAlign: "left", padding: "9px 12px", border: "none", borderBottom: "1px solid #f1f5f9", background: "#fff", cursor: "pointer", fontSize: 13 } }, /* @__PURE__ */ React.createElement("b", null, ex.nome), " ", /* @__PURE__ */ React.createElement("span", { style: { color: "#94a3b8" } }, "\xB7 ", ex.grupo || ""))))));
    }), /* @__PURE__ */ React.createElement(GastoBlocos, { f, setF }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", margin: "16px 0", padding: "10px 12px", background: "#f8fafc", border: "1.5px solid #e2e8f0", borderRadius: 10 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, fontWeight: 700 } }, "Treino ativo"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#64748b" } }, "Desligado, some do app de todos os alunos")), /* @__PURE__ */ React.createElement(Chave, { ligado: f.ativo !== false, onClick: () => set("ativo", f.ativo === false) })), window.LvCircuitoConfig && f.exercicios.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 12 } }, React.createElement(window.LvCircuitoConfig, { treinos: ["x"], nomeT: () => f.nome || "Este treino", crono: crKeys, setCrono, prescricao: { b1: { x: { principal: f.exercicios } } }, nomeEx, rodape: "Depois, toque em Salvar treino.", semTitulo: false })), /* @__PURE__ */ React.createElement(Btn, { full: true, onClick: confirmar, disabled: !pode || salvando }, salvando ? "Salvando..." : "Salvar treino")));
  };
  const Tela = ({ exerciciosBiblioteca, students }) => {
    const { lista, setLista, erro, recarregar } = useTreinos();
    const [editando, setEditando] = useState(null);
    const contaAlunos = (id) => (students || []).filter((s) => (s.status || "ativo") === "ativo" && (s.treinosProntosLiberados || []).includes(id)).length;
    const duplicar = (t) => setEditando({ ...t, _novo: true, _duplicado: true, id: novoId(), nome: (t.nome || "") + " (c\xF3pia)", ordem: (lista || []).length + 1, exercicios: (t.exercicios || []).map((e) => ({ ...e })) });
    const aoSalvar = (t) => {
      setLista((p) => ((p || []).some((x) => x.id === t.id) ? p.map((x) => x.id === t.id ? t : x) : [...p || [], t]).sort(porNome));
      setEditando(null);
    };
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 20 } }, "Treinos Prontos"), /* @__PURE__ */ React.createElement(Btn, { sm: true, icon: "plus", onClick: () => setEditando({ _novo: true, id: novoId(), ordem: (lista || []).length + 1, exercicios: [] }) }, "Novo")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#64748b", marginBottom: 14 } }, "Treinos extras para o aluno fazer quando quiser, inclusive no mesmo dia do treino do programa. Voc\xEA libera cada um na ficha do aluno, em Treino \u203A Treinos extras. N\xE3o avan\xE7am a sequ\xEAncia do programa."), lista === null && /* @__PURE__ */ React.createElement("div", { style: { color: "#94a3b8", fontSize: 13 } }, "Carregando..."), erro && (lista || []).length === 0 && /* @__PURE__ */ React.createElement(Card, { style: { textAlign: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { color: "#64748b", fontSize: 13, marginBottom: 10 } }, "N\xE3o consegui carregar os treinos."), /* @__PURE__ */ React.createElement(Btn, { sm: true, variant: "secondary", onClick: () => recarregar(true) }, "Tentar de novo")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 10 } }, (lista || []).map((t) => {
      const n = contaAlunos(t.id);
      return /* @__PURE__ */ React.createElement(Card, { key: t.id, onClick: () => setEditando(t), style: { padding: "14px 16px", opacity: t.ativo === false ? 0.55 : 1 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 15 } }, t.nome), t.objetivo && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "#64748b", marginTop: 2 } }, t.objetivo), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 } }, t.duracao && /* @__PURE__ */ React.createElement(Etiqueta, null, t.duracao), t.nivel && /* @__PURE__ */ React.createElement(Etiqueta, null, t.nivel), /* @__PURE__ */ React.createElement(Etiqueta, null, (t.exercicios || []).length, " exerc\xEDcios"), t.formato === "circuito" && /* @__PURE__ */ React.createElement(Etiqueta, null, "Circuito ", t.voltas || 3, "x"), t.ativo === false && /* @__PURE__ */ React.createElement(Etiqueta, { cor: "#dc2626" }, "Desativado"))), /* @__PURE__ */ React.createElement("div", { style: { textAlign: "right", flexShrink: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 20, fontWeight: 800, color: n > 0 ? LARANJA : "#cbd5e1" } }, n), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, color: "#94a3b8" } }, n === 1 ? "aluno" : "alunos"), /* @__PURE__ */ React.createElement("button", { onClick: (ev) => {
        ev.stopPropagation();
        duplicar(t);
      }, style: { marginTop: 8, border: "1.5px solid #e2e8f0", background: "#fff", borderRadius: 8, padding: "4px 9px", fontSize: 11.5, fontWeight: 700, color: "#475569", cursor: "pointer" } }, "Duplicar"))));
    })), editando && /* @__PURE__ */ React.createElement(Editor, { treino: editando, exerciciosBiblioteca, onFechar: () => setEditando(null), onSalvo: aoSalvar }));
  };
  const BlocoAluno = ({ st, setStudents, nav }) => {
    const { lista, erro, recarregar } = useTreinos();
    const liberados = st.treinosProntosLiberados || [];
    const ativos = (lista || []).filter((t) => t.ativo !== false);
    const gravar = (novos) => setStudents((p) => p.map((x) => x.id === st.id ? { ...x, treinosProntosLiberados: novos } : x));
    const alternar = (id) => gravar(liberados.includes(id) ? liberados.filter((x) => x !== id) : [...liberados, id]);
    const todosLigados = ativos.length > 0 && ativos.every((t) => liberados.includes(t.id));
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Card, { style: { padding: "14px 16px", marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 15 } }, "Treinos extras liberados"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", marginTop: 2 } }, liberados.filter((id) => ativos.some((t) => t.id === id)).length, " de ", ativos.length, " liberados para ", (st.name || "o aluno").split(" ")[0])), ativos.length > 0 && /* @__PURE__ */ React.createElement(Btn, { sm: true, variant: "secondary", onClick: () => gravar(todosLigados ? [] : ativos.map((t) => t.id)) }, todosLigados ? "Desligar todos" : "Liberar todos")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: "#94a3b8", marginTop: 8 } }, 'O aluno v\xEA os treinos liberados em "Quando voc\xEA quiser" e pode fazer em qualquer dia. N\xE3o avan\xE7am a sequ\xEAncia do programa.')), lista === null && /* @__PURE__ */ React.createElement("div", { style: { color: "#94a3b8", fontSize: 13 } }, "Carregando..."), erro && ativos.length === 0 && /* @__PURE__ */ React.createElement(Btn, { sm: true, variant: "secondary", onClick: () => recarregar(true) }, "Tentar carregar de novo"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 8 } }, ativos.map((t) => {
      const on = liberados.includes(t.id);
      return /* @__PURE__ */ React.createElement(Card, { key: t.id, style: { padding: "12px 14px", borderColor: on ? LARANJA + "66" : "#e2e8f0" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, fontSize: 14 } }, t.nome), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b" } }, [t.duracao, t.nivel, t.equipamento].filter(Boolean).join(" \xB7 "))), /* @__PURE__ */ React.createElement(Chave, { ligado: on, onClick: () => alternar(t.id) })));
    })), nav && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement(Btn, { sm: true, variant: "ghost", onClick: () => nav("treinosprontos") }, "Editar os treinos prontos")));
  };
  window.LongevusTreinosProntos = { Tela, BlocoAluno, carregar };
})();
