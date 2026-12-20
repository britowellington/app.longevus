(function() {
  const { useState, useEffect, useRef } = React;
  const SUPA_URL = "https://jpduxfbigcdxmtcozqpp.supabase.co";
  const SUPA_KEY = "sb_publishable_VZSgcxu5ps3eR9UAjuRr4Q_B65WTx_h";
  const nutriSupa = () => window.__LV_SUPA;
  const antroSupa = () => window.__LV_SUPA;
  const NUTRI_MACROS = [
    { k: "prot", nome: "Proteína", curto: "P" },
    { k: "carb", nome: "Carboidratos", curto: "C" },
    { k: "gord", nome: "Gorduras", curto: "G" },
    { k: "fibra", nome: "Fibras", curto: "F" }
  ];
  const NUTRI_TIPOS = [
    ["cafe", "Café da manhã"],
    ["lanche_manha", "Lanche da manhã"],
    ["almoco", "Almoço"],
    ["lanche_tarde", "Lanche da tarde"],
    ["jantar", "Jantar"],
    ["ceia", "Ceia"],
    ["extra", "Extras"]
  ];
  const NUTRI_TIPOS_FIXOS = ["cafe", "almoco", "lanche_tarde", "jantar"];
  const NUTRI_LIMITE_DIA = 15;
  const NUTRI_OBJETIVOS = [["manter", "Manter"], ["massa", "Ganhar massa"], ["gordura", "Perder gordura"]];
  const NUTRI_FATORES = { manter: { prot: 1.2, carb: 3, gord: 0.9 }, massa: { prot: 1.6, carb: 3.5, gord: 1 }, gordura: { prot: 1.5, carb: 2, gord: 0.8 } };
  const nutriSugerirMacros = (peso, objetivo, kcalRef) => {
    if (!peso) return null;
    const fx = NUTRI_FATORES[objetivo] || NUTRI_FATORES.manter;
    const prot = Math.round(peso * fx.prot / 5) * 5;
    const kcal = nutriNum(kcalRef);
    let gord, carb;
    if (kcal) {
      gord = Math.max(Math.round(peso * 0.6 / 5) * 5, Math.round(kcal * (objetivo === "massa" ? 0.25 : 0.28) / 9 / 5) * 5);
      carb = Math.max(Math.round(peso * 1.5 / 10) * 10, Math.round((kcal - prot * 4 - gord * 9) / 4 / 10) * 10);
    } else {
      gord = Math.round(peso * fx.gord / 5) * 5;
      carb = Math.round(peso * fx.carb / 10) * 10;
    }
    const total = kcal || prot * 4 + carb * 4 + gord * 9;
    return { prot, carb, gord, fibra: Math.max(25, Math.round(total / 1e3 * 14)), kcalBase: kcal ? Math.round(kcal) : null };
  };
  const NUTRI_ESCURO = "#0f172a";
  const NUTRI_LARANJA = "#FF5603";
  const NUTRI_LARANJA_TXT = "#c2410c";
  const nutriTipoNome = (k) => (NUTRI_TIPOS.find((t) => t[0] === k) || [k, "Refeição"])[1];
  const nutriISO = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const nutriHoje = () => nutriISO(/* @__PURE__ */ new Date());
  const nutriDiaMais = (iso, n) => {
    const p = iso.split("-").map(Number);
    return nutriISO(new Date(p[0], p[1] - 1, p[2] + n));
  };
  const nutriNum = (v) => {
    const n = parseFloat(String(v == null ? "" : v).replace(",", "."));
    return isFinite(n) && n > 0 ? n : 0;
  };
  const nutriFmt = (n) => {
    const v = Math.round(nutriNum(n));
    return v.toLocaleString("pt-BR");
  };
  const nutriFmtG = (n) => {
    const v = nutriNum(n);
    if (v > 0 && v < 10) {
      const d = Math.round(v * 10) / 10;
      return String(d).replace(".", ",");
    }
    return nutriFmt(v);
  };
  const nutriId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const nutriZero = () => ({ kcal: 0, prot: 0, carb: 0, gord: 0, fibra: 0 });
  const nutriSomar = (lista) => (lista || []).reduce((t, i) => ({
    kcal: t.kcal + nutriNum(i.kcal),
    prot: t.prot + nutriNum(i.prot),
    carb: t.carb + nutriNum(i.carb),
    gord: t.gord + nutriNum(i.gord),
    fibra: t.fibra + nutriNum(i.fibra)
  }), nutriZero());
  const nutriDataCurta = (iso) => {
    if (!iso) return "";
    const p = iso.slice(0, 10).split("-");
    return p[2] + "/" + p[1];
  };
  const nutriDiaSemana = (iso) => {
    const p = iso.split("-").map(Number);
    return ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"][new Date(p[0], p[1] - 1, p[2]).getDay()];
  };
  const NUTRI_AGUA_ML_KG = 30;
  const nutriAguaSug = (peso) => {
    const p = nutriNum(peso);
    return p ? Math.round(p * NUTRI_AGUA_ML_KG / 100) * 100 : 0;
  };
  const nutriMetaAgua = (metas, peso) => nutriNum(metas && metas.agua) || nutriAguaSug(peso || metas && metas.peso);
  const nutriAguaDia = (metas, dia) => nutriNum(metas && metas.aguaDias && metas.aguaDias[dia]);
  const nutriFmtL = (ml) => (Math.round(nutriNum(ml) / 100) / 10).toFixed(1).replace(".", ",") + " L";
  const nutriSemAcento = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const NUTRI_ALCOOL = /cerveja|chope|chopp|vinho|cachaca|caipirinha|caipiroska|whisk|vodka|\bgin\b|licor|espumante|drink|\brum\b|tequila|\bsake\b/;
  const NUTRI_BEBIDA = /^(suco|cha\b|cafe|cappuccino|capuccino|leite(?! condensado| em po)|agua|refrigerante|refri\b|isotonico|bebida|vitamina|achocolatado|kefir|kombucha|limonada|mate\b|chimarrao|terere|shake|smoothie|iogurte (liquido|para beber)|energetico|coca|guarana|soda|tonica)/;
  const nutriEhAlcool = (n) => NUTRI_ALCOOL.test(nutriSemAcento(n));
  const nutriEhBebida = (n) => {
    const t = nutriSemAcento(n).trim();
    return !NUTRI_ALCOOL.test(t) && NUTRI_BEBIDA.test(t);
  };
  const nutriItemLiquido = (i) => !!i && !nutriEhAlcool(i.nome) && (i.liquido != null ? !!i.liquido : nutriEhBebida(i.nome));
  const nutriLiqItens = (r) => (r && r.itens || []).filter(nutriItemLiquido).map((i) => ({ nome: i.nome, ml: Math.round(nutriNum(i.gramas)) })).filter((x) => x.ml > 0);
  const nutriLiqRef = (r) => nutriLiqItens(r).reduce((s, x) => s + x.ml, 0);
  const nutriLiqDia = (refs, dia) => (refs || []).filter((r) => r.date === dia).reduce((s, r) => s + nutriLiqRef(r), 0);
  const nutriAguaTotal = (metas, dia, refs) => nutriAguaDia(metas, dia) + nutriLiqDia(refs, dia);
  const nutriAguaLista = (metas, dia) => {
    const l = (metas && metas.aguaLog && metas.aguaLog[dia] || []).slice();
    const antigo = nutriAguaDia(metas, dia) - l.reduce((s, x) => s + nutriNum(x.ml), 0);
    if (antigo > 0) l.unshift({ id: "antes", h: "", ml: Math.round(antigo), antigo: true });
    return l;
  };
  const nutriAguaAplicar = (metas, dia, op) => {
    const m = metas || {};
    const dias = { ...m.aguaDias || {} }, logs = { ...m.aguaLog || {} };
    const limite = nutriDiaMais(nutriHoje(), -400);
    Object.keys(dias).forEach((d) => {
      if (d < limite) delete dias[d];
    });
    Object.keys(logs).forEach((d) => {
      if (d < limite) delete logs[d];
    });
    let l = nutriAguaLista(m, dia);
    if (op.add) l.push({ id: op.id || nutriId(), h: op.h || "", ml: Math.round(op.add) });
    if (op.remove) l = l.filter((x) => x.id !== op.remove);
    const tot = l.reduce((s, x) => s + nutriNum(x.ml), 0);
    if (l.length) logs[dia] = l;
    else delete logs[dia];
    if (tot > 0) dias[dia] = tot;
    else delete dias[dia];
    const desde = tot > 0 && (!m.aguaDesde || dia < m.aguaDesde) ? dia : m.aguaDesde || null;
    return { ...m, aguaDias: dias, aguaLog: logs, aguaDesde: desde };
  };
  const nutriApi = {
    async headers() {
      var _a;
      const { data } = await nutriSupa().auth.getSession();
      const token = ((_a = data == null ? void 0 : data.session) == null ? void 0 : _a.access_token) || SUPA_KEY;
      return { "apikey": SUPA_KEY, "Authorization": "Bearer " + token, "Content-Type": "application/json" };
    },
    async usuarioId() {
      var _a, _b;
      const { data } = await nutriSupa().auth.getSession();
      return ((_b = (_a = data == null ? void 0 : data.session) == null ? void 0 : _a.user) == null ? void 0 : _b.id) || null;
    },
    async listar(studentId, desde, ate) {
      try {
        const h = await this.headers();
        const q = "select=id,data&student_id=eq." + encodeURIComponent(studentId) + "&data->>date=gte." + desde + "&data->>date=lte." + ate + "&order=created_at.asc&limit=500";
        const r = await fetch(SUPA_URL + "/rest/v1/refeicoes_registro?" + q, { headers: h });
        if (!r.ok) return null;
        const rows = await r.json();
        return (rows || []).filter((x) => x && x.data).map((x) => ({ ...x.data, id: x.id }));
      } catch (e) {
        return null;
      }
    },
    async salvar(studentId, ownerId, refeicao) {
      try {
        const h = { ...await this.headers(), "Prefer": "resolution=merge-duplicates" };
        const { id, ...data } = refeicao;
        const body = { id, data, owner_id: ownerId, student_id: studentId, updated_at: (/* @__PURE__ */ new Date()).toISOString() };
        const r = await fetch(SUPA_URL + "/rest/v1/refeicoes_registro", { method: "POST", headers: h, body: JSON.stringify(body) });
        return r.ok;
      } catch (e) {
        return false;
      }
    },
    async remover(id) {
      try {
        const h = await this.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/refeicoes_registro?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: h });
        return r.ok;
      } catch (e) {
        return false;
      }
    },
    async metas(studentId) {
      try {
        const h = await this.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/metas_alimentares?select=data&student_id=eq." + encodeURIComponent(studentId) + "&limit=1", { headers: h });
        if (!r.ok) return null;
        const rows = await r.json();
        return rows && rows.length ? rows[0].data || {} : {};
      } catch (e) {
        return null;
      }
    },
    async salvarMetas(studentId, ownerId, metas) {
      try {
        const h = { ...await this.headers(), "Prefer": "resolution=merge-duplicates" };
        const body = { id: "meta_" + studentId, data: metas, owner_id: ownerId, student_id: studentId, updated_at: (/* @__PURE__ */ new Date()).toISOString() };
        const r = await fetch(SUPA_URL + "/rest/v1/metas_alimentares", { method: "POST", headers: h, body: JSON.stringify(body) });
        return r.ok;
      } catch (e) {
        return false;
      }
    },
    async salvarAgua(studentId, ownerId, dia, op) {
      const atual = await this.metas(studentId);
      if (atual === null) return null;
      const novo = nutriAguaAplicar(atual, dia, op);
      const ok = await this.salvarMetas(studentId, ownerId, novo);
      return ok ? novo : null;
    },
    async salvarMarmitas(studentId, ownerId, fn) {
      const atual = await this.metas(studentId);
      if (atual === null) return null;
      const lista = fn((atual.marmitas || []).slice());
      const ok = await this.salvarMetas(studentId, ownerId, { ...atual, marmitas: lista });
      return ok ? lista : null;
    },
    async analisar(payload) {
      const h = await this.headers();
      let r;
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = setTimeout(() => {
        if (ctrl) ctrl.abort();
      }, 45e3);
      try {
        r = await fetch(SUPA_URL + "/functions/v1/analisar-refeicao", { method: "POST", headers: h, body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : void 0 });
      } catch (e) {
        clearTimeout(timer);
        if (e && e.name === "AbortError") throw new Error("A análise demorou demais. Tente de novo, descreva a refeição em texto ou preencha manualmente.");
        throw new Error("Não consegui conectar ao serviço de análise. Tente de novo em instantes ou preencha manualmente.");
      }
      clearTimeout(timer);
      let j = null;
      try {
        j = await r.json();
      } catch (e) {
      }
      if (!r.ok || !j || j.erro) {
        const msg = j && j.erro || "Falha na análise (HTTP " + r.status + ")";
        const det = j && j.detalhe ? String(j.detalhe).slice(0, 220) : "";
        throw new Error(det ? msg + "\n\nDetalhe técnico: " + det : msg);
      }
      return j;
    }
  };
  const nutriComprimirFoto = (file) => new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error("Não consegui ler a foto."));
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Formato de foto não suportado."));
      img.onload = () => {
        const max = 1024;
        const esc = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.round(img.width * esc), h = Math.round(img.height * esc);
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        c.getContext("2d").drawImage(img, 0, 0, w, h);
        const url = c.toDataURL("image/jpeg", 0.72);
        c.width = 0;
        c.height = 0;
        resolve(url.split(",")[1]);
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
  const nutriUsoHoje = {
    chave: () => "nutri_uso_" + nutriHoje(),
    get() {
      try {
        return parseInt(localStorage.getItem(this.chave()) || "0", 10) || 0;
      } catch (e) {
        return 0;
      }
    },
    somar() {
      try {
        localStorage.setItem(this.chave(), String(this.get() + 1));
      } catch (e) {
      }
    }
  };
  const NutriBarra = ({ valor, meta, cor, fundo, altura }) => {
    const pct = meta ? Math.min(100, Math.round(nutriNum(valor) / meta * 100)) : 0;
    return /* @__PURE__ */ React.createElement("div", { style: { height: altura || 8, borderRadius: 99, background: fundo || "#e2e8f0", overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { width: pct + "%", height: "100%", borderRadius: 99, background: cor || NUTRI_LARANJA, transition: "width 0.3s" } }));
  };
  const NutriResumoDia = ({ totais, metas, qtd, energia }) => {
    const m = metas || {};
    const eOk = energia && !energia.semTmb;
    const resta = eOk ? energia.meta - Math.round(totais.kcal) : 0;
    const faltaProt = m.prot ? Math.max(0, Math.round(m.prot - totais.prot)) : null;
    return /* @__PURE__ */ React.createElement("div", { style: { background: NUTRI_ESCURO, color: "#f8fafc", borderRadius: 18, padding: 18, marginBottom: 14 } }, eOk ? /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 10, marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#cbd5e1" } }, resta >= 0 ? "Ainda pode consumir" : "Passou da meta em"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 34, fontWeight: 800, color: "#fb923c" } }, nutriFmt(Math.abs(resta)), " kcal")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#cbd5e1", textAlign: "right" } }, "meta", /* @__PURE__ */ React.createElement("br", null), /* @__PURE__ */ React.createElement("b", { style: { color: "#f8fafc" } }, nutriFmt(energia.meta), " kcal"))), /* @__PURE__ */ React.createElement(NutriBarra, { valor: totais.kcal, meta: energia.meta, cor: "#fb923c", fundo: "#334155", altura: 10 }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 8 } }, /* @__PURE__ */ React.createElement("span", null, "Consumido ", /* @__PURE__ */ React.createElement("b", null, nutriFmt(totais.kcal), " kcal")), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#cbd5e1" } }, qtd, " ", qtd === 1 ? "refeição" : "refeições"))) : /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "baseline", gap: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 34, fontWeight: 800 } }, nutriFmt(totais.kcal)), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: "#cbd5e1" } }, "kcal", m.kcal ? " de " + nutriFmt(m.kcal) : "")), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#cbd5e1" } }, qtd, " ", qtd === 1 ? "refeição" : "refeições")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 700 } }, "Proteína"), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", { style: { color: "#fb923c" } }, nutriFmt(totais.prot), " g"), /* @__PURE__ */ React.createElement("span", { style: { color: "#cbd5e1" } }, m.prot ? " de " + nutriFmt(m.prot) + " g" : ""))), /* @__PURE__ */ React.createElement(NutriBarra, { valor: totais.prot, meta: m.prot || 0, cor: "#fb923c", fundo: "#334155", altura: 10 }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#cbd5e1", marginTop: 6, marginBottom: 14 } }, m.prot ? faltaProt > 0 ? "Faltam " + faltaProt + " g para a meta de hoje" : "Meta de proteína atingida" : "Defina suas metas para acompanhar o progresso"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 } }, NUTRI_MACROS.slice(1).map((mc) => /* @__PURE__ */ React.createElement("div", { key: mc.k, style: { background: "#1e293b", borderRadius: 12, padding: "9px 10px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#cbd5e1" } }, mc.nome), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 700, margin: "2px 0 6px" } }, nutriFmt(totais[mc.k]), " g", /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, fontWeight: 500, color: "#94a3b8" } }, m[mc.k] ? " / " + nutriFmt(m[mc.k]) : "")), /* @__PURE__ */ React.createElement(NutriBarra, { valor: totais[mc.k], meta: m[mc.k] || 0, cor: "#e2e8f0", fundo: "#334155", altura: 4 })))));
  };
  const NutriStepper = ({ nome, dica, valor, un, passo, onChange, compacto, primeiro }) => {
    const b = compacto ? 34 : 40;
    const caixa = compacto ? { padding: "7px 0", borderTop: primeiro ? "none" : "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } : { background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 14, padding: "8px 10px 8px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8 };
    const bt = { width: b, height: b, borderRadius: b / 2, border: "1.5px solid #e2e8f0", background: "#f8fafc", fontSize: compacto ? 18 : 20, lineHeight: 1, padding: 0, cursor: "pointer", color: "#0f172a", flexShrink: 0 };
    return /* @__PURE__ */ React.createElement("div", { style: caixa }, /* @__PURE__ */ React.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: compacto ? 13.5 : 14, fontWeight: 700 } }, nome), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, dica)), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: compacto ? 2 : 4, flexShrink: 0 } }, /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": "Diminuir " + nome, onClick: () => onChange(Math.max(0, nutriNum(valor) - passo)), style: bt }, "−"), /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", value: valor === "" || valor == null ? "" : String(valor), onChange: (e) => onChange(e.target.value.replace(/[^0-9.,]/g, "")), placeholder: "—", style: { width: compacto ? 50 : 62, height: b, textAlign: "center", border: "none", background: "transparent", fontSize: compacto ? 15 : 16, fontWeight: 800, fontFamily: "inherit", color: "#0f172a", padding: 0 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: "#64748b", width: compacto ? 22 : 26 } }, un), /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": "Aumentar " + nome, onClick: () => onChange(nutriNum(valor) + passo), style: bt }, "+")));
  };
  const NUTRI_AJUSTE_KCAL = { manter: 0, massa: 250, gordura: -400 };
  const NutriMetasEditor = ({ studentId, ownerId, metas, papel, pesoSugerido, kcalRef, objetivoPlano, tmbRef, onSalvo, onCancelar, compacto }) => {
    const ini = metas || {};
    const kcalSug = (obj) => tmbRef && tmbRef.v ? Math.max(tmbRef.v, Math.round((tmbRef.v * 1.35 + (NUTRI_AJUSTE_KCAL[obj] || 0)) / 50) * 50) : null;
    const objPlano = objetivoPlano === "emagrecer" ? "gordura" : objetivoPlano === "massa" ? "massa" : objetivoPlano === "manter" ? "manter" : null;
    const [f, setF] = useState(() => {
      const b = {
        peso: String(pesoSugerido && pesoSugerido.v || ini.peso || "").replace(".", ","),
        objetivo: ini.objetivo || objPlano || "manter",
        kcal: ini.kcal || "",
        prot: ini.prot || "",
        carb: ini.carb || "",
        gord: ini.gord || "",
        fibra: ini.fibra || "",
        agua: ini.agua || ""
      };
      if (!kcalRef && !nutriNum(b.kcal)) {
        const k = kcalSug(b.objetivo);
        if (k) {
          b.kcal = k;
          b.sugerido = true;
        }
      }
      const sug = nutriSugerirMacros(nutriNum(b.peso), b.objetivo, kcalRef || nutriNum(b.kcal));
      if (sug) ["prot", "carb", "gord", "fibra"].forEach((k) => {
        if (!nutriNum(b[k])) {
          b[k] = sug[k];
          b.sugerido = true;
        }
      });
      if (!nutriNum(b.agua)) {
        const a = nutriAguaSug(b.peso);
        if (a) {
          b.agua = a;
          b.sugerido = true;
        }
      }
      return b;
    });
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
    const peso = nutriNum(f.peso);
    const aplicarSugestao = (objetivo) => {
      const k = kcalRef ? null : kcalSug(objetivo) || nutriNum(f.kcal) || null;
      const sug = nutriSugerirMacros(peso, objetivo, kcalRef || k);
      if (!sug) {
        setF((p) => ({ ...p, objetivo, kcal: k || p.kcal }));
        setErro("Informe o peso para calcular a sugestão.");
        return;
      }
      setErro("");
      setF((p) => ({ ...p, objetivo, kcal: k || p.kcal, prot: sug.prot, carb: sug.carb, gord: sug.gord, fibra: sug.fibra, agua: nutriAguaSug(peso) || p.agua, sugerido: true }));
    };
    const usarBase = () => aplicarSugestao(f.objetivo);
    const gpk = (k) => peso && nutriNum(f[k]) ? (Math.round(nutriNum(f[k]) / peso * 10) / 10).toString().replace(".", ",") + " g por kg" : "por dia";
    const nomeObj = (NUTRI_OBJETIVOS.find((o) => o[0] === f.objetivo) || ["", "Manter"])[1];
    const salvar = async () => {
      setSalvando(true);
      setErro("");
      const limpo = { ...ini, peso: nutriNum(f.peso) || null, objetivo: f.objetivo };
      ["kcal", "prot", "carb", "gord", "fibra", "agua"].forEach((k) => {
        limpo[k] = nutriNum(f[k]) || null;
      });
      const fresco = await nutriApi.metas(studentId);
      if (fresco) {
        if (fresco.aguaDias) limpo.aguaDias = fresco.aguaDias;
        if (fresco.aguaDesde) limpo.aguaDesde = fresco.aguaDesde;
        if (fresco.aguaLog) limpo.aguaLog = fresco.aguaLog;
        if (fresco.marmitas) limpo.marmitas = fresco.marmitas;
      }
      limpo.atualizadoPor = papel;
      limpo.atualizadoEm = (/* @__PURE__ */ new Date()).toISOString();
      const ok = await nutriApi.salvarMetas(studentId, ownerId, limpo);
      setSalvando(false);
      if (!ok) {
        setErro("Não consegui salvar. Confira a conexão e tente de novo.");
        return;
      }
      onSalvo && onSalvo(limpo);
    };
    const porKg = peso && nutriNum(f.prot) ? (Math.round(nutriNum(f.prot) / peso * 10) / 10).toString().replace(".", ",") + " g por kg" : "por dia";
    const aguaDica = peso ? "30 ml por kg: " + nutriFmtL(nutriAguaSug(peso)) : "30 ml por kg de peso";
    const quem = ini.atualizadoPor ? "Atualizado " + (ini.atualizadoPor === papel ? "por você" : ini.atualizadoPor === "aluno" ? "pelo aluno" : "pelo professor") + " em " + nutriDataCurta(ini.atualizadoEm) : "";
    const temPlano = !!(ini.energia && ini.energia.objetivo);
    if (compacto) return /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 auto", minHeight: 0, display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", padding: "12px 18px 6px", display: "flex", flexDirection: "column", gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", borderRadius: 16, boxShadow: "0 1px 2px rgba(15,23,42,0.06)", padding: "10px 14px" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 } }, /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "baseline", gap: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#64748b" } }, "Peso"), /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", value: String(f.peso || ""), onChange: (e) => set("peso")(e.target.value.replace(/[^0-9.,]/g, "")), placeholder: "—", style: { width: 54, border: "none", borderBottom: "1.5px solid #e2e8f0", fontSize: 17, fontWeight: 800, fontFamily: "inherit", padding: "2px 0", color: "#0f172a", background: "transparent" } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#64748b" } }, "kg")), pesoSugerido && pesoSugerido.v ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "#64748b", textAlign: "right" } }, "último: " + String(pesoSugerido.v).replace(".", ",") + " kg" + (pesoSugerido.date ? " em " + nutriDataCurta(pesoSugerido.date) : "")) : null), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 4, background: "#F1F5F9", borderRadius: 12, padding: 3, marginTop: 10 } }, NUTRI_OBJETIVOS.map((o) => {
      const ativo = f.objetivo === o[0];
      return /* @__PURE__ */ React.createElement("button", { key: o[0], type: "button", onClick: () => aplicarSugestao(o[0]), style: { height: 32, borderRadius: 9, border: "none", background: ativo ? NUTRI_ESCURO : "transparent", color: ativo ? "#fff" : "#475569", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", padding: 0 } }, o[1]);
    })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "#64748b", lineHeight: 1.35 } }, f.sugerido ? kcalRef ? "Macros fechando a meta de calorias." : "Sugestão pelo seu peso e objetivo." : "Ajuste o que precisar."), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: usarBase, style: { background: "transparent", border: "none", padding: "6px 0", color: NUTRI_LARANJA_TXT, fontSize: 12.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap", textDecoration: "underline" } }, "Recalcular"))), /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", borderRadius: 16, boxShadow: "0 1px 2px rgba(15,23,42,0.06)", padding: "2px 12px 2px 14px" } }, temPlano ? /* @__PURE__ */ React.createElement("div", { style: { padding: "9px 0", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, fontWeight: 700 } }, "Calorias"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#64748b" } }, "do seu plano, muda com o treino")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 800, whiteSpace: "nowrap" } }, kcalRef ? nutriFmt(kcalRef) + " kcal" : "—")) : /* @__PURE__ */ React.createElement(NutriStepper, { compacto: true, primeiro: true, nome: "Calorias", dica: tmbRef && tmbRef.v ? "TMB " + nutriFmt(tmbRef.v) : "opcional", valor: f.kcal, un: "kcal", passo: 50, onChange: set("kcal") }), /* @__PURE__ */ React.createElement(NutriStepper, { compacto: true, nome: "Proteína", dica: porKg, valor: f.prot, un: "g", passo: 5, onChange: set("prot") }), /* @__PURE__ */ React.createElement(NutriStepper, { compacto: true, nome: "Carboidratos", dica: gpk("carb"), valor: f.carb, un: "g", passo: 10, onChange: set("carb") }), /* @__PURE__ */ React.createElement(NutriStepper, { compacto: true, nome: "Gorduras", dica: gpk("gord"), valor: f.gord, un: "g", passo: 5, onChange: set("gord") }), /* @__PURE__ */ React.createElement(NutriStepper, { compacto: true, nome: "Fibras", dica: "referência 25 a 30 g", valor: f.fibra, un: "g", passo: 1, onChange: set("fibra") }), /* @__PURE__ */ React.createElement(NutriStepper, { compacto: true, nome: "Água", dica: aguaDica, valor: f.agua, un: "ml", passo: 100, onChange: set("agua") })), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, color: "#94a3b8", textAlign: "center", lineHeight: 1.4 } }, "Ponto de partida. Com nutricionista, vale a meta definida por ele.")), /* @__PURE__ */ React.createElement("div", { style: { padding: "6px 18px 10px", flexShrink: 0 } }, erro && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "#dc2626", textAlign: "center", marginBottom: 6 } }, erro), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, onCancelar && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onCancelar, style: { flex: 1, height: 46, borderRadius: 23, border: "1.5px solid #e2e8f0", background: "#fff", fontSize: 14.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", color: "#0f172a" } }, "Cancelar"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: salvar, disabled: salvando, style: { flex: 1.4, height: 46, borderRadius: 23, border: "none", background: NUTRI_LARANJA, color: "#fff", fontSize: 14.5, fontWeight: 800, cursor: "pointer", opacity: salvando ? 0.6 : 1, fontFamily: "inherit" } }, salvando ? "Salvando..." : "Salvar metas"))));
    return /* @__PURE__ */ React.createElement("div", null, quem && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", marginBottom: 12 } }, quem), /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 14, padding: 14, marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b" } }, "Peso atual"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "baseline", gap: 4 } }, /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", value: String(f.peso || ""), onChange: (e) => set("peso")(e.target.value.replace(/[^0-9.,]/g, "")), placeholder: "—", style: { width: 70, border: "none", borderBottom: "1.5px solid #e2e8f0", fontSize: 18, fontWeight: 800, fontFamily: "inherit", padding: "2px 0", color: "#0f172a", background: "transparent" } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: "#64748b" } }, "kg"))), pesoSugerido && pesoSugerido.v ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "#64748b", textAlign: "right" } }, "Último registro: " + String(pesoSugerido.v).replace(".", ",") + " kg" + (pesoSugerido.date ? " (" + nutriDataCurta(pesoSugerido.date) + ")" : "")) : null), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", marginBottom: 6 } }, "Objetivo"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 } }, NUTRI_OBJETIVOS.map((o) => {
      const ativo = f.objetivo === o[0];
      return /* @__PURE__ */ React.createElement("button", { key: o[0], type: "button", onClick: () => aplicarSugestao(o[0]), style: { height: 36, padding: "0 14px", borderRadius: 18, border: "1.5px solid " + (ativo ? NUTRI_ESCURO : "#e2e8f0"), background: ativo ? NUTRI_ESCURO : "#fff", color: ativo ? "#fff" : "#0f172a", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, o[1]);
    })), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: usarBase, style: { width: "100%", height: 42, borderRadius: 21, border: "1.5px solid " + NUTRI_LARANJA, background: "#fff", color: NUTRI_LARANJA_TXT, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, "Recalcular sugestão"), f.sugerido && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", marginTop: 8, lineHeight: 1.45 } }, "Sugestão para " + nomeObj.toLowerCase() + (kcalRef ? ", fechando " + nutriFmt(kcalRef) + " kcal do plano energético" : tmbRef && tmbRef.v ? ", a partir da TMB de " + nutriFmt(tmbRef.v) + " kcal (" + tmbRef.rotulo.toLowerCase() + ")" : ", pelo peso") + ". Ajuste o que precisar.")), ini.energia && ini.energia.objetivo ? /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 14, padding: "10px 14px", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700 } }, "Calorias"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b" } }, "Do plano energético. Sobe nos dias de treino.")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 16, fontWeight: 800, whiteSpace: "nowrap" } }, kcalRef ? nutriFmt(kcalRef) + " kcal" : "—")) : /* @__PURE__ */ React.createElement(NutriStepper, { nome: "Calorias", dica: tmbRef && tmbRef.v ? "TMB " + nutriFmt(tmbRef.v) + " (" + tmbRef.rotulo + ")" : "opcional", valor: f.kcal, un: "kcal", passo: 50, onChange: set("kcal") }), /* @__PURE__ */ React.createElement(NutriStepper, { nome: "Proteína", dica: porKg, valor: f.prot, un: "g", passo: 5, onChange: set("prot") }), /* @__PURE__ */ React.createElement(NutriStepper, { nome: "Carboidratos", dica: gpk("carb"), valor: f.carb, un: "g", passo: 10, onChange: set("carb") }), /* @__PURE__ */ React.createElement(NutriStepper, { nome: "Gorduras", dica: gpk("gord"), valor: f.gord, un: "g", passo: 5, onChange: set("gord") }), /* @__PURE__ */ React.createElement(NutriStepper, { nome: "Fibras", dica: "referência geral 25 a 30 g", valor: f.fibra, un: "g", passo: 1, onChange: set("fibra") }), /* @__PURE__ */ React.createElement(NutriStepper, { nome: "Água e líquidos", dica: aguaDica, valor: f.agua, un: "ml", passo: 100, onChange: set("agua") }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", textAlign: "center", margin: "10px 0 12px", lineHeight: 1.5 } }, "A base sugerida é só um ponto de partida. Se houver acompanhamento com nutricionista, use as metas definidas por ele."), erro && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#dc2626", textAlign: "center", marginBottom: 10 } }, erro), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, onCancelar && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onCancelar, style: { flex: 1, height: 48, borderRadius: 24, border: "1.5px solid #e2e8f0", background: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", color: "#0f172a" } }, "Cancelar"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: salvar, disabled: salvando, style: { flex: 1.4, height: 48, borderRadius: 24, border: "none", background: NUTRI_LARANJA, color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", opacity: salvando ? 0.6 : 1, fontFamily: "inherit" } }, salvando ? "Salvando..." : "Salvar metas")));
  };
  const ANTRO_MEMBROS = [["bracoRelaxado", "Braço relaxado"], ["bracoContraido", "Braço contraído"], ["antebraco", "Antebraço"], ["coxa", "Coxa"], ["panturrilha", "Panturrilha"]];
  const ANTRO_TRONCO = [["torax", "Tórax"], ["cintura", "Cintura"], ["abdomen", "Abdômen"], ["quadril", "Quadril"]];
  const ANTRO_DOBRAS = [["peitoral", "Peitoral"], ["axilar", "Axilar média"], ["triceps", "Tríceps"], ["subescapular", "Subescapular"], ["abdominal", "Abdominal"], ["suprailiaca", "Suprailíaca"], ["coxa", "Coxa"]];
  const ANTRO_BIO = [["gordura", "Gordura corporal", "%"], ["massaGorda", "Massa de gordura", "kg"], ["massaMagra", "Massa magra", "kg"], ["mme", "Massa muscular esquelética", "kg"], ["agua", "Água corporal", "L"], ["visceral", "Gordura visceral", "nível"], ["tmb", "Taxa metabólica basal", "kcal"]];
  const ANTRO_LARANJA = "#FF5603";
  const ANTRO_LARANJA_TXT = "#c2410c";
  const ANTRO_ESCURO = "#0f172a";
  const ANTRO_VERDE = "#0f766e";
  const antroNum = (v) => {
    if (v === null || v === void 0 || v === "") return null;
    if (typeof v === "number") return isFinite(v) && v > 0 ? v : null;
    let t = String(v).trim();
    if (t.indexOf(",") >= 0) t = t.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    const n = parseFloat(t);
    return isFinite(n) && n > 0 ? n : null;
  };
  const antroFmt = (n, d) => {
    if (n === null || n === void 0 || !isFinite(n)) return "—";
    return Number(n).toLocaleString("pt-BR", { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  };
  const antroInput = (n) => n === null || n === void 0 ? "" : String(n).replace(".", ",");
  const antroISO = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const antroHoje = () => antroISO(/* @__PURE__ */ new Date());
  const antroData = (iso) => {
    if (!iso) return "";
    const p = String(iso).slice(0, 10).split("-");
    return p[2] + "/" + p[1] + "/" + p[0];
  };
  const antroDataCurta = (iso) => {
    if (!iso) return "";
    const p = String(iso).slice(0, 10).split("-");
    return p[2] + "/" + p[1];
  };
  const antroId = () => "an_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const antroIdade = (dob, ref) => {
    if (!dob) return null;
    const a = String(dob).slice(0, 10).split("-").map(Number), b = String(ref || antroHoje()).slice(0, 10).split("-").map(Number);
    if (a.length < 3 || !a[0]) return null;
    let id = b[0] - a[0];
    if (b[1] < a[1] || b[1] === a[1] && b[2] < a[2]) id--;
    return id > 0 && id < 120 ? id : null;
  };
  const antroSitios = (protocolo, sexo) => {
    if (protocolo === 7) return ANTRO_DOBRAS.map((x) => x[0]);
    return sexo === "F" ? ["triceps", "suprailiaca", "coxa"] : ["peitoral", "abdominal", "coxa"];
  };
  const antroCalcDobras = (protocolo, sexo, idade, valores, peso) => {
    if (!sexo || !idade) return null;
    const sitios = antroSitios(protocolo, sexo);
    let S = 0;
    for (let i = 0; i < sitios.length; i++) {
      const v = antroNum(valores[sitios[i]]);
      if (!v) return null;
      S += v;
    }
    let D;
    if (protocolo === 7) D = sexo === "F" ? 1.097 - 46971e-8 * S + 56e-8 * S * S - 12828e-8 * idade : 1.112 - 43499e-8 * S + 55e-8 * S * S - 28826e-8 * idade;
    else D = sexo === "F" ? 1.0994921 - 9929e-7 * S + 23e-7 * S * S - 1392e-7 * idade : 1.10938 - 8267e-7 * S + 16e-7 * S * S - 2574e-7 * idade;
    const g = 495 / D - 450;
    if (!isFinite(g) || g <= 0 || g > 70) return null;
    const r = { soma: Math.round(S * 10) / 10, gordura: Math.round(g * 10) / 10 };
    if (peso) {
      r.massaGorda = Math.round(peso * g / 10) / 10;
      r.massaMagra = Math.round(peso * (100 - g) / 10) / 10;
    }
    return r;
  };
  const antroCalcBase = (peso, altura, cintura, quadril) => {
    const r = {};
    if (peso && altura) r.imc = Math.round(peso / Math.pow(altura / 100, 2) * 10) / 10;
    if (cintura && quadril) r.rcq = Math.round(cintura / quadril * 100) / 100;
    if (cintura && altura) r.rcest = Math.round(cintura / altura * 100) / 100;
    return r;
  };
  const antroTipos = (r) => {
    const t = [];
    if (r.membros || r.tronco) t.push("Medidas");
    if (r.dobras) t.push("Dobras");
    if (r.bio) t.push("Bioimpedância");
    return t.length ? t.join(" · ") : "Peso e altura";
  };
  const antroMedia = (o) => {
    if (!o) return null;
    const d = antroNum(o.d), e = antroNum(o.e);
    if (d && e) return (d + e) / 2;
    return d || e || null;
  };
  const antroMedidas = (antroLista, avalLista, metas) => {
    const cands = [];
    (antroLista || []).forEach((r2) => cands.push({ date: r2.date, fonte: "antropometria", peso: r2.peso, altura: r2.altura, cintura: r2.tronco && r2.tronco.cintura, quadril: r2.tronco && r2.tronco.quadril, panturrilha: antroMedia(r2.membros && r2.membros.panturrilha) }));
    (avalLista || []).forEach((a) => {
      const h = a && a.aha || {};
      cands.push({ date: a && a.date, fonte: "avaliacao", peso: h.weight, altura: h.height, cintura: h.waist, quadril: h.hip, panturrilha: h.calf });
    });
    if (metas && metas.peso) cands.push({ date: String(metas.atualizadoEm || "").slice(0, 10), fonte: "metas", peso: metas.peso });
    (avalLista && avalLista.pesosReg || []).forEach((p) => cands.push({ date: p.date, fonte: "registro", peso: p.peso }));
    const r = {};
    ["peso", "altura", "cintura", "quadril", "panturrilha"].forEach((k) => {
      let best = null;
      cands.forEach((c) => {
        const v = antroNum(c[k]);
        if (v && (!best || String(c.date || "") > String(best.date || ""))) best = { v: Math.round(v * 10) / 10, date: c.date || "", fonte: c.fonte };
      });
      if (best) r[k] = best;
    });
    return r;
  };
  const antroApi = {
    async headers() {
      var _a;
      const { data } = await antroSupa().auth.getSession();
      const token = ((_a = data == null ? void 0 : data.session) == null ? void 0 : _a.access_token) || SUPA_KEY;
      return { "apikey": SUPA_KEY, "Authorization": "Bearer " + token, "Content-Type": "application/json" };
    },
    async usuarioId() {
      var _a, _b;
      const { data } = await antroSupa().auth.getSession();
      return ((_b = (_a = data == null ? void 0 : data.session) == null ? void 0 : _a.user) == null ? void 0 : _b.id) || null;
    },
    async listar(studentId) {
      try {
        const h = await this.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/avaliacoes_antropometricas?select=id,data&student_id=eq." + encodeURIComponent(studentId) + "&limit=200", { headers: h });
        if (!r.ok) return null;
        const rows = await r.json();
        return (rows || []).filter((x) => x && x.data).map((x) => ({ ...x.data, id: x.id })).sort((a, b) => ((a.date || "") + (a.criadoEm || "")).localeCompare((b.date || "") + (b.criadoEm || "")));
      } catch (e) {
        return null;
      }
    },
    async salvar(studentId, ownerId, rec) {
      try {
        const h = { ...await this.headers(), "Prefer": "resolution=merge-duplicates" };
        const { id, ...data } = rec;
        const body = { id, data, owner_id: ownerId, student_id: studentId, updated_at: (/* @__PURE__ */ new Date()).toISOString() };
        const r = await fetch(SUPA_URL + "/rest/v1/avaliacoes_antropometricas", { method: "POST", headers: h, body: JSON.stringify(body) });
        return r.ok;
      } catch (e) {
        return false;
      }
    },
    async fontesMedidas(studentId) {
      const out = { aval: [], metas: null };
      try {
        const h = await this.headers();
        const [ra, rm] = await Promise.all([
          fetch(SUPA_URL + "/rest/v1/assessments?select=data&student_id=eq." + encodeURIComponent(studentId) + "&limit=50", { headers: h }),
          fetch(SUPA_URL + "/rest/v1/metas_alimentares?select=data&student_id=eq." + encodeURIComponent(studentId) + "&limit=1", { headers: h })
        ]);
        if (ra.ok) out.aval = (await ra.json() || []).map((x) => x.data).filter(Boolean);
        try {
          const rp = await fetch(SUPA_URL + "/rest/v1/registros_peso?select=data&student_id=eq." + encodeURIComponent(studentId) + "&limit=1000", { headers: h });
          const todos = rp.ok ? (await rp.json() || []).map((x) => x.data).filter((d) => d && d.date && d.peso) : [];
          out.aval.pesosTodos = todos;
          out.aval.pesosReg = todos.filter((d) => d.status === "aprovado");
        } catch (e2) {
        }
        if (rm.ok) {
          const m = await rm.json();
          out.metas = m && m.length ? m[0].data : null;
        }
      } catch (e) {
      }
      return out;
    },
    async medidas(studentId) {
      const [l, f] = await Promise.all([this.listar(studentId), this.fontesMedidas(studentId)]);
      return antroMedidas(l || [], f.aval, f.metas);
    },
    async remover(id) {
      try {
        const h = await this.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/avaliacoes_antropometricas?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: h });
        return r.ok;
      } catch (e) {
        return false;
      }
    }
  };
  const antroParaForm = (r) => {
    const f = { date: r.date || antroHoje(), peso: antroInput(r.peso), altura: antroInput(r.altura), protocolo: r.dobras && r.dobras.protocolo || 7, aparelho: r.bio && r.bio.aparelho || "" };
    ANTRO_MEMBROS.forEach((m) => {
      const o = (r.membros || {})[m[0]] || {};
      f["m_" + m[0] + "_d"] = antroInput(o.d);
      f["m_" + m[0] + "_e"] = antroInput(o.e);
    });
    ANTRO_TRONCO.forEach((t) => {
      f["t_" + t[0]] = antroInput((r.tronco || {})[t[0]]);
    });
    ANTRO_DOBRAS.forEach((d) => {
      f["d_" + d[0]] = antroInput(((r.dobras || {}).valores || {})[d[0]]);
    });
    ANTRO_BIO.forEach((b) => {
      f["b_" + b[0]] = antroInput((r.bio || {})[b[0]]);
    });
    return f;
  };
  const AntroCampo = ({ rotulo, valor, onChange, largura, un, destaque }) => /* @__PURE__ */ React.createElement("label", { style: { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#64748b", minWidth: 0 } }, /* @__PURE__ */ React.createElement("span", null, rotulo, un ? " (" + un + ")" : ""), /* @__PURE__ */ React.createElement(
    "input",
    {
      inputMode: "decimal",
      value: valor || "",
      onChange: (e) => onChange(e.target.value.replace(/[^0-9.,]/g, "")),
      placeholder: "—",
      style: { width: largura || "100%", boxSizing: "border-box", height: 42, borderRadius: 10, border: "1.5px solid " + (destaque ? ANTRO_LARANJA : "#e2e8f0"), padding: "0 10px", fontSize: 16, fontWeight: 700, fontFamily: "inherit", color: ANTRO_ESCURO, background: "#fff" }
    }
  ));
  const AntroBloco = ({ titulo, extra, children, escuro }) => /* @__PURE__ */ React.createElement("div", { style: { background: escuro ? ANTRO_ESCURO : "#fff", color: escuro ? "#f8fafc" : ANTRO_ESCURO, border: escuro ? "none" : "1.5px solid #e2e8f0", borderRadius: 16, padding: "14px 16px", marginBottom: 12 } }, (titulo || extra) && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 800 } }, titulo), extra ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: escuro ? "#cbd5e1" : "#64748b", textAlign: "right" } }, extra) : null), children);
  const AntroBotao = ({ children, onClick, tipo, disabled, style }) => {
    const s = tipo === "sec" ? { border: "1.5px solid #e2e8f0", background: "#fff", color: ANTRO_ESCURO } : tipo === "perigo" ? { border: "1.5px solid #fecaca", background: "#fff", color: "#dc2626" } : { border: "none", background: ANTRO_LARANJA, color: "#fff" };
    return /* @__PURE__ */ React.createElement("button", { type: "button", onClick: disabled ? void 0 : onClick, disabled, style: { height: 50, borderRadius: 25, fontSize: 15, fontWeight: 700, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.55 : 1, fontFamily: "inherit", width: "100%", ...s, ...style || {} } }, children);
  };
  const AntroForm = ({ rec, papel, sexo, dob, onSalvar, onCancelar, onApagar, abaInicial, prefill }) => {
    const [f, setF] = useState(() => {
      const b = antroParaForm(rec || {});
      if (prefill && !(rec && rec.id)) {
        if (!b.peso && prefill.peso) b.peso = antroInput(prefill.peso.v);
        if (!b.altura && prefill.altura) b.altura = antroInput(prefill.altura.v);
      }
      return b;
    });
    const veioDoUltimo = !!(prefill && !(rec && rec.id) && (prefill.peso || prefill.altura));
    const dataUltimo = veioDoUltimo ? antroDataCurta((prefill.peso || prefill.altura).date) : "";
    const [aba, setAba] = useState(papel === "aluno" ? "bio" : abaInicial || "medidas");
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const set = (k) => (v) => setF((p) => ({ ...p, [k]: v }));
    const peso = antroNum(f.peso), altura = antroNum(f.altura);
    const base = antroCalcBase(peso, altura, antroNum(f.t_cintura), antroNum(f.t_quadril));
    const idade = antroIdade(dob, f.date);
    const valoresDobras = {};
    ANTRO_DOBRAS.forEach((d) => {
      valoresDobras[d[0]] = f["d_" + d[0]];
    });
    const calcDob = antroCalcDobras(f.protocolo, sexo, idade, valoresDobras, peso);
    const pendente = rec && rec.status === "pendente";
    const montar = () => {
      const r = { ...rec || {}, id: rec && rec.id || antroId(), date: f.date || antroHoje(), peso, altura };
      if (papel === "professor") {
        const membros = {};
        let temM = false;
        ANTRO_MEMBROS.forEach((m) => {
          const d = antroNum(f["m_" + m[0] + "_d"]), e = antroNum(f["m_" + m[0] + "_e"]);
          if (d || e) {
            membros[m[0]] = { d, e };
            temM = true;
          }
        });
        const tronco = {};
        let temT = false;
        ANTRO_TRONCO.forEach((t) => {
          const v = antroNum(f["t_" + t[0]]);
          if (v) {
            tronco[t[0]] = v;
            temT = true;
          }
        });
        r.membros = temM ? membros : null;
        r.tronco = temT ? tronco : null;
        const valores = {};
        let temD = false;
        antroSitios(f.protocolo, sexo || "M").forEach((k) => {
          const v = antroNum(f["d_" + k]);
          if (v) {
            valores[k] = v;
            temD = true;
          }
        });
        r.dobras = temD ? { protocolo: f.protocolo, valores, ...calcDob || {} } : null;
      }
      const bio = { aparelho: (f.aparelho || "").trim() || null };
      let temB = false;
      ANTRO_BIO.forEach((b) => {
        const v = antroNum(f["b_" + b[0]]);
        if (v) {
          bio[b[0]] = v;
          temB = true;
        }
      });
      r.bio = temB ? bio : null;
      Object.assign(r, { imc: base.imc || null, rcq: base.rcq || null, rcest: base.rcest || null });
      const agora = (/* @__PURE__ */ new Date()).toISOString();
      if (!r.criadoEm) r.criadoEm = agora;
      r.atualizadoEm = agora;
      r.atualizadoPor = papel;
      if (papel === "aluno") {
        r.origem = r.origem || "aluno";
        r.status = "pendente";
      } else {
        r.origem = r.origem || "professor";
        r.status = "conferido";
        r.conferidoEm = agora;
      }
      return r;
    };
    const salvar = async () => {
      setErro("");
      if (!f.date) {
        setErro("Informe a data.");
        return;
      }
      if (papel === "aluno") {
        if (!peso || !altura) {
          setErro("Peso e altura são obrigatórios.");
          return;
        }
        if (!ANTRO_BIO.some((b) => antroNum(f["b_" + b[0]]))) {
          setErro("Preencha pelo menos um resultado do laudo.");
          return;
        }
      } else if (!peso && !altura && !ANTRO_TRONCO.some((t) => antroNum(f["t_" + t[0]])) && !ANTRO_MEMBROS.some((m) => antroNum(f["m_" + m[0] + "_d"]) || antroNum(f["m_" + m[0] + "_e"])) && !ANTRO_DOBRAS.some((d) => antroNum(f["d_" + d[0]])) && !ANTRO_BIO.some((b) => antroNum(f["b_" + b[0]]))) {
        setErro("Preencha pelo menos uma medida.");
        return;
      }
      setSalvando(true);
      const ok = await onSalvar(montar());
      setSalvando(false);
      if (!ok) setErro("Não consegui salvar. Confira a conexão e tente de novo.");
    };
    const abas = papel === "aluno" ? [] : [["medidas", "Medidas"], ["dobras", "Dobras"], ["bio", "Bioimpedância"]];
    const sitios = antroSitios(f.protocolo, sexo || "M");
    const nomeDobra = (k) => (ANTRO_DOBRAS.find((d) => d[0] === k) || [k, k])[1];
    const rcqAlto = base.rcq && (sexo === "F" ? base.rcq > 0.85 : base.rcq > 0.9);
    return /* @__PURE__ */ React.createElement("div", null, abas.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 4, background: "#f1f5f9", borderRadius: 14, padding: 4, marginBottom: 12 } }, abas.map((a) => /* @__PURE__ */ React.createElement("button", { key: a[0], type: "button", onClick: () => setAba(a[0]), style: { height: 40, borderRadius: 10, border: "none", background: aba === a[0] ? ANTRO_ESCURO : "transparent", color: aba === a[0] ? "#fff" : ANTRO_ESCURO, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, a[1]))), /* @__PURE__ */ React.createElement(AntroBloco, { titulo: papel === "aluno" ? "Seus dados" : "Básico", extra: veioDoUltimo ? "do último registro (" + dataUltimo + ")" : papel === "aluno" ? "obrigatório" : null }, /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 } }, /* @__PURE__ */ React.createElement(AntroCampo, { rotulo: "Peso", un: "kg", valor: f.peso, onChange: set("peso"), destaque: papel === "aluno" && !peso }), /* @__PURE__ */ React.createElement(AntroCampo, { rotulo: "Altura", un: "cm", valor: f.altura, onChange: set("altura"), destaque: papel === "aluno" && !altura }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#64748b" } }, /* @__PURE__ */ React.createElement("span", null, "IMC"), /* @__PURE__ */ React.createElement("div", { style: { height: 42, borderRadius: 10, background: "#f8fafc", display: "flex", alignItems: "center", padding: "0 10px", fontSize: 16, fontWeight: 700, color: ANTRO_ESCURO } }, base.imc ? antroFmt(base.imc, 1) : "—"))), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#64748b", marginTop: 10 } }, /* @__PURE__ */ React.createElement("span", null, papel === "aluno" ? "Data do exame" : "Data da avaliação"), /* @__PURE__ */ React.createElement("input", { type: "date", value: f.date, onChange: (e) => set("date")(e.target.value), style: { height: 42, borderRadius: 10, border: "1.5px solid #e2e8f0", padding: "0 10px", fontSize: 15, fontFamily: "inherit", color: ANTRO_ESCURO, background: "#fff" } }))), aba === "medidas" && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(AntroBloco, { titulo: "Membros (cm)", extra: "direito · esquerdo · diferença" }, ANTRO_MEMBROS.map((m) => {
      const d = antroNum(f["m_" + m[0] + "_d"]), e = antroNum(f["m_" + m[0] + "_e"]);
      const dif = d && e ? Math.abs(d - e) : null;
      return /* @__PURE__ */ React.createElement("div", { key: m[0], style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 14, minWidth: 0 } }, m[1]), /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", "aria-label": m[1] + " direito", placeholder: "D", value: f["m_" + m[0] + "_d"] || "", onChange: (ev) => set("m_" + m[0] + "_d")(ev.target.value.replace(/[^0-9.,]/g, "")), style: { width: 58, height: 40, borderRadius: 10, border: "1.5px solid #e2e8f0", textAlign: "center", fontSize: 15, fontWeight: 700, fontFamily: "inherit", color: ANTRO_ESCURO } }), /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", "aria-label": m[1] + " esquerdo", placeholder: "E", value: f["m_" + m[0] + "_e"] || "", onChange: (ev) => set("m_" + m[0] + "_e")(ev.target.value.replace(/[^0-9.,]/g, "")), style: { width: 58, height: 40, borderRadius: 10, border: "1.5px solid #e2e8f0", textAlign: "center", fontSize: 15, fontWeight: 700, fontFamily: "inherit", color: ANTRO_ESCURO } }), /* @__PURE__ */ React.createElement("span", { style: { width: 34, textAlign: "right", fontSize: 12, fontWeight: dif > 2 ? 700 : 500, color: dif > 2 ? ANTRO_LARANJA_TXT : "#64748b" } }, dif !== null ? antroFmt(dif, 1) : ""));
    }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#64748b" } }, "Diferença em laranja quando passa de 2 cm entre os lados.")), /* @__PURE__ */ React.createElement(AntroBloco, { titulo: "Tronco (cm)" }, /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } }, ANTRO_TRONCO.map((t) => /* @__PURE__ */ React.createElement(AntroCampo, { key: t[0], rotulo: t[1], valor: f["t_" + t[0]], onChange: set("t_" + t[0]) })))), /* @__PURE__ */ React.createElement(AntroBloco, { titulo: "Calculado", escuro: true }, /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { background: "#1e293b", borderRadius: 12, padding: "10px 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#cbd5e1" } }, "Cintura / quadril"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800 } }, base.rcq ? antroFmt(base.rcq, 2) : "—"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: rcqAlto ? "#fdba74" : "#94a3b8" } }, base.rcq ? rcqAlto ? "acima de " + (sexo === "F" ? "0,85" : "0,90") : "dentro da referência" : "informe cintura e quadril")), /* @__PURE__ */ React.createElement("div", { style: { background: "#1e293b", borderRadius: 12, padding: "10px 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#cbd5e1" } }, "Cintura / estatura"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800 } }, base.rcest ? antroFmt(base.rcest, 2) : "—"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: base.rcest > 0.5 ? "#fdba74" : "#94a3b8" } }, base.rcest ? base.rcest > 0.5 ? "acima de 0,50" : "até 0,50" : "informe cintura e altura"))))), aba === "dobras" && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(AntroBloco, { titulo: "Protocolo", extra: (sexo === "F" ? "Feminino" : sexo === "M" ? "Masculino" : "Sexo não informado") + (idade ? " · " + idade + " anos" : "") }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, [3, 7].map((n) => /* @__PURE__ */ React.createElement("button", { key: n, type: "button", onClick: () => set("protocolo")(n), style: { flex: 1, height: 44, borderRadius: 22, border: "1.5px solid " + (f.protocolo === n ? ANTRO_ESCURO : "#e2e8f0"), background: f.protocolo === n ? ANTRO_ESCURO : "#fff", color: f.protocolo === n ? "#fff" : ANTRO_ESCURO, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, "Jackson & Pollock ", n))), (!sexo || !idade) && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#dc2626", marginTop: 10 } }, "Para calcular o % de gordura, preencha sexo e data de nascimento na ficha do aluno.")), /* @__PURE__ */ React.createElement(AntroBloco, { titulo: "Dobras (mm)", extra: "lado direito" }, sitios.map((k) => /* @__PURE__ */ React.createElement("div", { key: k, style: { display: "flex", alignItems: "center", gap: 10, marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 14 } }, nomeDobra(k)), /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", "aria-label": nomeDobra(k) + " em milímetros", value: f["d_" + k] || "", onChange: (ev) => set("d_" + k)(ev.target.value.replace(/[^0-9.,]/g, "")), placeholder: "—", style: { width: 72, height: 42, borderRadius: 10, border: "1.5px solid #e2e8f0", textAlign: "center", fontSize: 16, fontWeight: 700, fontFamily: "inherit", color: ANTRO_ESCURO } })))), /* @__PURE__ */ React.createElement(AntroBloco, { escuro: true }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "baseline", gap: 8, marginBottom: 10 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 34, fontWeight: 800, color: "#fdba74" } }, calcDob ? antroFmt(calcDob.gordura, 1) + "%" : "—"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: "#cbd5e1" } }, "de gordura corporal")), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 } }, [["Soma", calcDob ? antroFmt(calcDob.soma, 1) + " mm" : "—"], ["Massa gorda", calcDob && calcDob.massaGorda ? antroFmt(calcDob.massaGorda, 1) + " kg" : "—"], ["Massa magra", calcDob && calcDob.massaMagra ? antroFmt(calcDob.massaMagra, 1) + " kg" : "—"]].map((x) => /* @__PURE__ */ React.createElement("div", { key: x[0], style: { background: "#1e293b", borderRadius: 12, padding: "9px 10px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#cbd5e1" } }, x[0]), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 800 } }, x[1])))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#94a3b8", marginTop: 10 } }, "Jackson & Pollock ", f.protocolo, " dobras, equação de Siri.", peso ? "" : " Informe o peso para ver massa gorda e magra."))), aba === "bio" && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(AntroBloco, { titulo: papel === "aluno" ? "Resultado do laudo" : "Bioimpedância", extra: "preencha o que tiver" }, /* @__PURE__ */ React.createElement("label", { style: { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#64748b", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("span", null, "Aparelho"), /* @__PURE__ */ React.createElement("input", { value: f.aparelho || "", onChange: (e) => set("aparelho")(e.target.value), placeholder: "Ex.: InBody 270, Tanita BC-601", style: { height: 42, borderRadius: 10, border: "1.5px solid #e2e8f0", padding: "0 10px", fontSize: 15, fontFamily: "inherit", color: ANTRO_ESCURO } })), ANTRO_BIO.map((b) => /* @__PURE__ */ React.createElement("div", { key: b[0], style: { display: "flex", alignItems: "center", gap: 10, marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 14, minWidth: 0 } }, b[1]), /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", "aria-label": b[1], value: f["b_" + b[0]] || "", onChange: (ev) => set("b_" + b[0])(ev.target.value.replace(/[^0-9.,]/g, "")), placeholder: "—", style: { width: 84, height: 42, borderRadius: 10, border: "1.5px solid #e2e8f0", textAlign: "center", fontSize: 16, fontWeight: 700, fontFamily: "inherit", color: ANTRO_ESCURO } }), /* @__PURE__ */ React.createElement("span", { style: { width: 36, fontSize: 12, color: "#64748b" } }, b[2]))), papel === "aluno" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b" } }, "O nome do aparelho fica no topo do laudo. Ajuda a comparar os próximos exames.")), papel === "aluno" && /* @__PURE__ */ React.createElement("div", { style: { background: "#fff4ee", borderRadius: 12, padding: "12px 14px", fontSize: 13, color: "#7c2d12", lineHeight: 1.45, marginBottom: 12 } }, 'Os números já aparecem na sua evolução, marcados como "aguardando conferência" até seu personal revisar.')), erro && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#dc2626", textAlign: "center", marginBottom: 10 } }, erro), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, onCancelar && /* @__PURE__ */ React.createElement(AntroBotao, { tipo: "sec", onClick: onCancelar, style: { flex: 1 } }, "Cancelar"), /* @__PURE__ */ React.createElement(AntroBotao, { onClick: salvar, disabled: salvando, style: { flex: 1.4 } }, salvando ? "Salvando..." : papel === "aluno" ? "Enviar para o personal" : pendente ? "Salvar e confirmar" : "Salvar avaliação")), onApagar && rec && rec.id && /* @__PURE__ */ React.createElement(AntroBotao, { tipo: "perigo", onClick: onApagar, style: { marginTop: 10, height: 44, fontSize: 14 } }, "Apagar esta avaliação"));
  };
  const ANTRO_INDICADORES = [
    { k: "peso", nome: "Peso", un: " kg", d: 1, bom: null, get: (r) => r.peso, curto: "de peso" },
    { k: "cintura", nome: "Cintura", un: " cm", d: 1, bom: "cai", get: (r) => r.tronco && r.tronco.cintura, curto: "de cintura" },
    { k: "gBio", nome: "Gordura corporal (bioimpedância)", un: "%", d: 1, bom: "cai", get: (r) => r.bio && r.bio.gordura, curto: "de gordura" },
    { k: "gDob", nome: "Gordura corporal (dobras)", un: "%", d: 1, bom: "cai", get: (r) => r.dobras && r.dobras.gordura, curto: "de gordura" },
    { k: "mme", nome: "Massa muscular esquelética", un: " kg", d: 1, bom: "sobe", get: (r) => r.bio && r.bio.mme, curto: "de massa muscular" },
    { k: "pant", nome: "Panturrilha (média dos lados)", un: " cm", d: 1, bom: "sobe", get: (r) => antroMedia(r.membros && r.membros.panturrilha), curto: "de panturrilha" },
    { k: "braco", nome: "Braço contraído (média dos lados)", un: " cm", d: 1, bom: "sobe", get: (r) => antroMedia(r.membros && r.membros.bracoContraido), curto: "de braço" },
    { k: "rcest", nome: "Cintura / estatura", un: "", d: 2, bom: "cai", get: (r) => r.rcest, curto: "na cintura/estatura" },
    { k: "visceral", nome: "Gordura visceral", un: "", d: 0, bom: "cai", get: (r) => r.bio && r.bio.visceral, curto: "níveis de gordura visceral" }
  ];
  const AntroEvolucao = ({ lista, papel }) => {
    const ord = (lista || []).slice().sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    if (!ord.length) return null;
    const pendentes = ord.filter((r) => r.status === "pendente");
    const linhas = ANTRO_INDICADORES.map((ind) => {
      const pts = ord.map((r) => ({ v: antroNum(ind.get(r)), r })).filter((p) => p.v);
      if (!pts.length) return null;
      const ini = pts[0], fim = pts[pts.length - 1];
      const dif = pts.length > 1 ? fim.v - ini.v : 0;
      const melhorou = ind.bom === "cai" ? dif < 0 : ind.bom === "sobe" ? dif > 0 : null;
      return { ind, pts, ini, fim, dif, melhorou, rel: ini.v ? Math.abs(dif) / ini.v : 0 };
    }).filter(Boolean);
    const destaques = linhas.filter((l) => l.pts.length > 1 && l.melhorou === true).sort((a, b) => b.rel - a.rel).filter((l, i, arr) => arr.findIndex((x) => x.ind.curto === l.ind.curto) === i).slice(0, 3);
    const aparelhos = {};
    ord.forEach((r) => {
      if (r.bio && r.bio.aparelho) aparelhos[r.bio.aparelho.trim().toLowerCase()] = true;
    });
    const variosAparelhos = Object.keys(aparelhos).length > 1;
    const corDe = (l) => l.melhorou === true ? ANTRO_VERDE : l.melhorou === false ? ANTRO_LARANJA_TXT : "#64748b";
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#64748b", marginBottom: 10 } }, ord.length, " ", ord.length === 1 ? "avaliação" : "avaliações", " · ", ord.length > 1 ? "de " + antroDataCurta(ord[0].date) + " a " + antroDataCurta(ord[ord.length - 1].date) : antroData(ord[0].date)), pendentes.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { background: "#fff4ee", border: "1.5px solid #fed7aa", borderRadius: 12, padding: "10px 12px", marginBottom: 12, fontSize: 13, color: "#7c2d12", lineHeight: 1.45 } }, papel === "aluno" ? "Seu laudo de " + antroDataCurta(pendentes[pendentes.length - 1].date) + " está aguardando a conferência do seu personal." : pendentes.length + " " + (pendentes.length === 1 ? "laudo lançado pelo aluno aguardando" : "laudos lançados pelo aluno aguardando") + " sua conferência."), destaques.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { background: ANTRO_ESCURO, color: "#f8fafc", borderRadius: 18, padding: 16, marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#cbd5e1", marginBottom: 10 } }, "Desde a primeira avaliação"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(" + destaques.length + ", minmax(0, 1fr))", gap: 8 } }, destaques.map((l) => /* @__PURE__ */ React.createElement("div", { key: l.ind.k, style: { background: "#1e293b", borderRadius: 12, padding: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 19, fontWeight: 800, color: "#fdba74" } }, (l.dif > 0 ? "+" : "") + antroFmt(l.dif, l.ind.d) + l.ind.un), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#e2e8f0", lineHeight: 1.3 } }, l.ind.curto))))), linhas.map((l) => {
      const ult = l.pts.slice(-6);
      const vals = ult.map((p) => p.v);
      const min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
      return /* @__PURE__ */ React.createElement("div", { key: l.ind.k, style: { background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 14, padding: "12px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b" } }, l.ind.nome), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800, color: ANTRO_ESCURO } }, antroFmt(l.fim.v, l.ind.d) + l.ind.un, l.fim.r.status === "pendente" ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: ANTRO_LARANJA_TXT, marginLeft: 6 } }, "aguardando conferência") : null), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700, color: corDe(l) } }, l.pts.length > 1 ? (l.dif > 0 ? "+" : "") + antroFmt(l.dif, l.ind.d) + l.ind.un + " desde " + antroDataCurta(l.ini.r.date) : "primeiro registro em " + antroDataCurta(l.fim.r.date))), /* @__PURE__ */ React.createElement("div", { "aria-hidden": "true", style: { display: "flex", alignItems: "flex-end", gap: 4, height: 44, width: 92 } }, ult.map((p, i) => {
        const h = max === min ? 28 : Math.round(12 + (p.v - min) / (max - min) * 32);
        const ultima = i === ult.length - 1;
        const cor = !ultima ? "#cbd5e1" : l.melhorou === true ? ANTRO_VERDE : l.melhorou === false ? "#ea580c" : "#64748b";
        return /* @__PURE__ */ React.createElement("div", { key: i, style: { flex: 1, height: h, borderRadius: "4px 4px 0 0", background: cor, opacity: p.r.status === "pendente" ? 0.55 : 1 } });
      })));
    }), variosAparelhos && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", margin: "6px 2px 0", lineHeight: 1.45 } }, "Há laudos de aparelhos diferentes. Valores de bioimpedância de marcas diferentes não se comparam bem."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 14, fontSize: 11, color: "#64748b", margin: "10px 2px 0", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: ANTRO_VERDE } }), "melhorou"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: "#ea580c" } }), "piorou"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: "#64748b" } }), "sem direção (peso)")));
  };
  const ENERGIA_ATIVIDADES = [
    ["caminhada", "Caminhada", 3.5],
    ["caminhada_rapida", "Caminhada rápida", 4.3],
    ["hidro", "Hidroginástica", 4],
    ["natacao", "Natação", 6],
    ["bicicleta", "Bicicleta", 5.5],
    ["danca", "Dança", 4.5],
    ["pilates", "Pilates", 3],
    ["yoga", "Yoga / alongamento", 2.5],
    ["corrida", "Corrida leve", 7],
    ["corrida_moderada", "Corrida moderada", 9],
    ["corrida_intensa", "Corrida intensa", 11],
    ["musculacao", "Musculação", 3.5],
    ["outra", "Outra atividade moderada", 4]
  ];
  const ENERGIA_DURACOES = [30, 45, 60, 75, 90];
  const ENERGIA_MET_ESFORCO = { 1: 3.5, 2: 4, 3: 4.5, 4: 5.5, 5: 6 };
  const ENERGIA_FATORES = [[1.2, "Sedentária"], [1.35, "Leve"], [1.5, "Ativa"]];
  const ENERGIA_OBJETIVOS = [["manter", "Manter"], ["emagrecer", "Emagrecer"], ["massa", "Ganhar massa"]];
  const ENERGIA_AJUSTES = { emagrecer: [300, 400, 500], massa: [150, 250, 350], manter: [] };
  const energiaKcal = (met, peso, minutos) => met && peso && minutos ? Math.max(0, Math.round((met - 1) * peso * minutos / 60)) : 0;
  const energiaApi = {
    async checkins(studentId, desde, ate) {
      try {
        const h = await nutriApi.headers();
        const q = "select=data&student_id=eq." + encodeURIComponent(studentId) + "&type=eq.pos_treino&data->>date=gte." + desde + "&data->>date=lte." + ate + "&limit=200";
        const r = await fetch(SUPA_URL + "/rest/v1/checkins?" + q, { headers: h });
        if (!r.ok) return [];
        const rows = await r.json();
        let lista = (rows || []).map((x) => x.data).filter(Boolean);
        try {
          const q2 = "select=data&student_id=eq." + encodeURIComponent(studentId) + "&data->>source=eq.cardio_separado&data->>date=gte." + desde + "&data->>date=lte." + ate + "&limit=200";
          const r2 = await fetch(SUPA_URL + "/rest/v1/sessions?" + q2, { headers: h });
          if (r2.ok) lista = lista.concat(((await r2.json()) || []).map((x) => x.data).filter(Boolean));
        } catch (e2) {
        }
        return lista;
      } catch (e) {
        return [];
      }
    },
    async atividades(studentId, desde, ate) {
      try {
        const h = await nutriApi.headers();
        const q = "select=id,data&student_id=eq." + encodeURIComponent(studentId) + "&data->>date=gte." + desde + "&data->>date=lte." + ate + "&limit=200";
        const r = await fetch(SUPA_URL + "/rest/v1/gasto_atividades?" + q, { headers: h });
        if (!r.ok) return [];
        const rows = await r.json();
        return (rows || []).filter((x) => x && x.data).map((x) => ({ ...x.data, id: x.id }));
      } catch (e) {
        return [];
      }
    },
    async salvarAtividade(studentId, ownerId, a) {
      try {
        const h = { ...await nutriApi.headers(), "Prefer": "resolution=merge-duplicates" };
        const { id, ...data } = a;
        const r = await fetch(SUPA_URL + "/rest/v1/gasto_atividades", { method: "POST", headers: h, body: JSON.stringify({ id, data, owner_id: ownerId, student_id: studentId, updated_at: (/* @__PURE__ */ new Date()).toISOString() }) });
        return r.ok;
      } catch (e) {
        return false;
      }
    },
    async removerAtividade(id) {
      try {
        const h = await nutriApi.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/gasto_atividades?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: h });
        return r.ok;
      } catch (e) {
        return false;
      }
    }
  };
  const energiaBase = (sd, antroLista, med) => {
    const l = (antroLista || []).slice().sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    const ultimo = (f) => {
      for (let i = l.length - 1; i >= 0; i--) {
        const v = f(l[i]);
        if (v) return { v, r: l[i] };
      }
      return null;
    };
    const peso = med && med.peso && med.peso.v || null;
    const altura = med && med.altura && med.altura.v || null;
    const sexo = sd && sd.sex, idade = antroIdade(sd && sd.dob, nutriHoje());
    const opcoes = [];
    const conferidos = l.filter((r) => r.status !== "pendente");
    let bio = null;
    for (let i = conferidos.length - 1; i >= 0 && !bio; i--) {
      const v = antroNum(conferidos[i].bio && conferidos[i].bio.tmb);
      if (v) bio = { v, r: conferidos[i] };
    }
    if (!bio) bio = ultimo((r) => antroNum(r.bio && r.bio.tmb));
    if (bio) opcoes.push({ k: "bio", rotulo: "Bioimpedância", sub: "laudo de " + nutriDataCurta(bio.r.date) + (bio.r.status === "pendente" ? " (aguardando conferência)" : ""), v: Math.round(bio.v) });
    const magra = ultimo((r) => antroNum(r.dobras && r.dobras.massaMagra || r.bio && r.bio.massaMagra));
    if (magra) opcoes.push({ k: "km", rotulo: "Katch-McArdle", sub: "massa magra de " + nutriFmt(magra.v) + " kg (" + nutriDataCurta(magra.r.date) + ")", v: Math.round(370 + 21.6 * magra.v) });
    if (peso && altura && idade && (sexo === "M" || sexo === "F")) opcoes.push({ k: "mif", rotulo: "Mifflin-St Jeor", sub: "peso, altura, idade e sexo", v: Math.round(10 * peso + 6.25 * altura - 5 * idade + (sexo === "M" ? 5 : -161)) });
    return { opcoes, peso, altura, sexo, idade };
  };
  const energiaTmb = (base, fonte) => {
    if (!base || !base.opcoes.length) return null;
    return base.opcoes.find((o) => o.k === fonte) || base.opcoes[0];
  };
  const energiaExercicio = (checkins, atividades, peso) => {
    const porDia = {};
    const comPresencial = {};
    (checkins || []).forEach((c) => {
      if (c.source === "professor_presencial" && nutriNum(c.duracao)) comPresencial[c.date] = true;
    });
    const add = (date, item) => {
      if (!date) return;
      const d = porDia[date] || (porDia[date] = { kcal: 0, itens: [] });
      d.kcal += item.kcal;
      d.itens.push(item);
    };
    const cardioKcalDe = (c) => nutriNum(c.cardioKcal) || (nutriNum(c.cardioKcalKg) && peso ? Math.round(nutriNum(c.cardioKcalKg) * peso) : 0);
    (checkins || []).forEach((c) => {
      if (c.source === "cardio_separado") {
        const mC = nutriNum(c.cardioMin);
        add(c.date, { rotulo: "Cardio" + (mC ? " · " + Math.round(mC) + " min" : "") + (c.cardioKcalFonte === "relogio" ? " · relógio" : ""), kcal: cardioKcalDe(c), semDuracao: !mC, tipo: "treino" });
        return;
      }
      const presencial0 = c.source === "professor_presencial";
      if (!presencial0 && comPresencial[c.date]) return;
      if (presencial0 && !nutriNum(c.duracao) && (checkins || []).some((o) => o.date === c.date && o.source !== "professor_presencial" && nutriNum(o.duracao))) return;
      const min = nutriNum(c.duracao), met = ENERGIA_MET_ESFORCO[c.esforco] || 4;
      const presencial = c.source === "professor_presencial";
      const relM = c.musculacaoKcalFonte === "relogio" && nutriNum(c.musculacaoKcal) > 0;
      add(c.date, { rotulo: (presencial ? "Treino presencial" : "Treino") + (min ? " · " + Math.round(min) + " min" : "") + (relM ? " · relógio" : ""), kcal: relM ? Math.round(nutriNum(c.musculacaoKcal)) : energiaKcal(met, peso, min), semDuracao: !min && !relM, tipo: "treino" });
      if (nutriNum(c.cardioMin) && cardioKcalDe(c)) add(c.date, { rotulo: "Cardio do treino · " + Math.round(nutriNum(c.cardioMin)) + " min" + (c.cardioKcalFonte === "relogio" ? " · relógio" : ""), kcal: cardioKcalDe(c), tipo: "treino" });
    });
    (atividades || []).forEach((a) => {
      const def = (a.modalidade ? null : ENERGIA_ATIVIDADES.find((x) => x[0] === a.tipo)) || [a.tipo, a.rotulo || "Atividade", nutriNum(a.met) || 4];
      const minA = Math.round(nutriNum(a.minutos));
      const doRelogio = a.fonte === "relogio" && nutriNum(a.kcal) > 0; const kcalFixo = doRelogio || (a.tipo === "treino_pronto" && nutriNum(a.kcal) > 0);
      add(a.date, { id: a.id, rotulo: def[1] + (minA ? " · " + minA + " min" : "") + (doRelogio ? " · relógio" : ""), kcal: kcalFixo ? Math.round(nutriNum(a.kcal)) : energiaKcal(def[2], peso, minA), tipo: "extra" });
    });
    return porDia;
  };
  const energiaDia = (plano, base, exercicioKcal) => {
    if (!plano || !plano.objetivo) return null;
    const t = energiaTmb(base, plano.fonte);
    if (!t) return { semTmb: true };
    const fator = nutriNum(plano.fator) || 1.2;
    const rotina = Math.round(t.v * fator);
    const ex = Math.round(exercicioKcal || 0);
    const gasto = rotina + ex;
    const sinal = plano.objetivo === "emagrecer" ? -1 : plano.objetivo === "massa" ? 1 : 0;
    const ajuste = sinal ? nutriNum(plano.ajuste) || 0 : 0;
    const fixa = plano.metaFixa ? nutriNum(plano.metaFixa) : null;
    if (fixa) return { tmb: t, fator, rotina, rotinaExtra: rotina - t.v, exercicio: ex, gasto, sinal: 0, ajuste: 0, meta: Math.round(fixa), travou: false, fixa: true };
    let meta = gasto + sinal * ajuste;
    let bonus = 0;
    if (sinal < 0) {
      // Emagrecer: a comida segue o plano (dia sem treino); todo o treino vira déficit extra
      meta = rotina - ajuste;
      bonus = ex;
    }
    const travou = false;
    return { tmb: t, fator, rotina, rotinaExtra: rotina - t.v, exercicio: ex, gasto, sinal, ajuste, meta: Math.round(meta), travou, bonus: Math.round(bonus) };
  };
  const EnergiaChip = ({ ativo, onClick, children, style }) => /* @__PURE__ */ React.createElement("button", { type: "button", onClick, style: { minHeight: 44, padding: "0 10px", borderRadius: 12, border: "1.5px solid " + (ativo ? NUTRI_ESCURO : "#e2e8f0"), background: ativo ? NUTRI_ESCURO : "#fff", color: ativo ? "#fff" : NUTRI_ESCURO, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", ...style || {} } }, children);
  const EnergiaPlanoEditor = ({ base, metas, studentId, ownerId, exercicioMedio, onSalvo, onCancelar }) => {
    const ini = metas && metas.energia || {};
    const [p, setP] = useState({ fonte: ini.fonte || ((base.opcoes[0] || {}).k || "bio"), fator: ini.fator || 1.2, objetivo: ini.objetivo || "emagrecer", ajuste: ini.ajuste || 400, metaFixa: ini.metaFixa || null });
    const [usarFixa, setUsarFixa] = useState(!!ini.metaFixa);
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const semTreino = energiaDia(p, base, 0);
    const comTreino = energiaDia(p, base, exercicioMedio || 0);
    const opcoesAjuste = ENERGIA_AJUSTES[p.objetivo] || [];
    const salvar = async () => {
      if (!base.opcoes.length && !usarFixa) {
        setErro("Sem dados para calcular a TMB. Lance uma avaliação com peso e altura.");
        return;
      }
      if (usarFixa && !nutriNum(p.metaFixa)) {
        setErro("Informe a meta calórica do nutricionista.");
        return;
      }
      if (!usarFixa && p.objetivo !== "manter" && !nutriNum(p.ajuste)) {
        setErro("Informe o valor do ajuste por dia.");
        return;
      }
      setSalvando(true);
      setErro("");
      const energia = { ...p, metaFixa: usarFixa ? nutriNum(p.metaFixa) : null, atualizadoEm: (/* @__PURE__ */ new Date()).toISOString() };
      const novas = { ...metas || {}, energia };
      const ok = await nutriApi.salvarMetas(studentId, ownerId, novas);
      setSalvando(false);
      if (!ok) {
        setErro("Não consegui salvar. Confira a conexão e tente de novo.");
        return;
      }
      onSalvo(novas);
    };
    const bloco = { background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 16, padding: "14px 16px", marginBottom: 12 };
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: bloco }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 800, marginBottom: 10 } }, "1. Metabolismo em repouso (TMB)"), base.opcoes.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#dc2626", lineHeight: 1.5 } }, "Sem dados para calcular. É preciso uma bioimpedância, ou dobras, ou peso e altura com sexo e data de nascimento na ficha.") : base.opcoes.map((o) => {
      const ativo = p.fonte === o.k;
      return /* @__PURE__ */ React.createElement("button", { key: o.k, type: "button", onClick: () => setP((x) => ({ ...x, fonte: o.k })), style: { width: "100%", textAlign: "left", borderRadius: 12, padding: "10px 12px", marginBottom: 6, border: "1.5px solid " + (ativo ? NUTRI_ESCURO : "#e2e8f0"), background: ativo ? NUTRI_ESCURO : "#fff", color: ativo ? "#fff" : NUTRI_ESCURO, cursor: "pointer", fontFamily: "inherit", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 14, fontWeight: 700 } }, o.rotulo), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 11, color: ativo ? "#cbd5e1" : "#64748b" } }, o.sub)), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 16, fontWeight: 800, whiteSpace: "nowrap" } }, nutriFmt(o.v), " kcal"));
    })), /* @__PURE__ */ React.createElement("div", { style: bloco }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 800, marginBottom: 10 } }, "2. Rotina fora do treino"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6 } }, ENERGIA_FATORES.map((f) => /* @__PURE__ */ React.createElement(EnergiaChip, { key: f[0], ativo: p.fator === f[0], onClick: () => setP((x) => ({ ...x, fator: f[0] })), style: { flex: 1, padding: "6px 4px" } }, /* @__PURE__ */ React.createElement("span", { style: { display: "block" } }, f[1]), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 11, fontWeight: 500 } }, "x " + String(f[0]).replace(".", ","))))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", marginTop: 8 } }, "Sem contar o exercício, que entra separado, dia a dia.")), /* @__PURE__ */ React.createElement("div", { style: bloco }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 800, marginBottom: 10 } }, "3. Objetivo"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: opcoesAjuste.length ? 8 : 0 } }, ENERGIA_OBJETIVOS.map((o) => /* @__PURE__ */ React.createElement(EnergiaChip, { key: o[0], ativo: p.objetivo === o[0], onClick: () => setP((x) => ({ ...x, objetivo: o[0], ajuste: o[0] === "emagrecer" ? 400 : o[0] === "massa" ? 250 : 0 })), style: { flex: 1 } }, o[1]))), opcoesAjuste.length > 0 && !usarFixa && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6 } }, opcoesAjuste.map((v) => /* @__PURE__ */ React.createElement(EnergiaChip, { key: v, ativo: p.ajuste === v, onClick: () => setP((x) => ({ ...x, ajuste: v })), style: { flex: 1, borderRadius: 22 } }, (p.objetivo === "emagrecer" ? "- " : "+ ") + v + " kcal"))), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 10, fontSize: 13, color: "#475569" } }, /* @__PURE__ */ React.createElement("span", null, p.objetivo === "emagrecer" ? "Outro déficit por dia" : "Outro superávit por dia"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("input", { inputMode: "numeric", value: p.ajuste ? String(p.ajuste) : "", onChange: (e) => {
      const v = parseInt(e.target.value.replace(/[^0-9]/g, ""), 10);
      setP((x) => ({ ...x, ajuste: isFinite(v) ? Math.min(v, 1500) : 0 }));
    }, placeholder: "—", style: { width: 76, height: 42, borderRadius: 10, border: "1.5px solid " + (opcoesAjuste.indexOf(p.ajuste) < 0 && p.ajuste ? NUTRI_LARANJA : "#e2e8f0"), textAlign: "center", fontSize: 16, fontWeight: 800, fontFamily: "inherit", color: NUTRI_ESCURO } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#64748b" } }, "kcal")))), /* @__PURE__ */ React.createElement("div", { style: { borderTop: "1px solid #f1f5f9", marginTop: 12, paddingTop: 12 } }, /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 10, fontSize: 14, fontWeight: 700, cursor: "pointer" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: usarFixa, onChange: (e) => {
      const on = e.target.checked;
      setUsarFixa(on);
      if (!on) setP((x) => ({ ...x, metaFixa: null }));
    }, style: { width: 20, height: 20 } }), "Usar meta definida pelo nutricionista"), usarFixa && /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 10, fontSize: 13, color: "#475569" } }, /* @__PURE__ */ React.createElement("span", null, "Meta calórica diária"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("input", { inputMode: "numeric", value: p.metaFixa ? String(p.metaFixa) : "", onChange: (e) => {
      const v = parseInt(e.target.value.replace(/[^0-9]/g, ""), 10);
      setP((x) => ({ ...x, metaFixa: isFinite(v) ? v : null }));
    }, placeholder: "Ex.: 1800", style: { width: 90, height: 42, borderRadius: 10, border: "1.5px solid " + NUTRI_LARANJA, textAlign: "center", fontSize: 16, fontWeight: 800, fontFamily: "inherit", color: NUTRI_ESCURO } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#64748b" } }, "kcal"))), usarFixa && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", marginTop: 8, lineHeight: 1.45 } }, "A meta fica fixa todos os dias, sem somar o exercício. O gasto estimado continua aparecendo para você acompanhar."))), semTreino && !semTreino.semTmb && /* @__PURE__ */ React.createElement("div", { style: { background: NUTRI_ESCURO, color: "#f8fafc", borderRadius: 18, padding: 16, marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { background: "#1e293b", borderRadius: 12, padding: "10px 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#cbd5e1" } }, "Meta em dia sem treino"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 20, fontWeight: 800, color: "#fdba74" } }, nutriFmt(semTreino.meta), " kcal")), /* @__PURE__ */ React.createElement("div", { style: { background: "#1e293b", borderRadius: 12, padding: "10px 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#cbd5e1" } }, "Em dia de treino"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 20, fontWeight: 800, color: "#fdba74" } }, exercicioMedio ? nutriFmt(comTreino.meta) + " kcal" : "—"))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#e2e8f0", marginTop: 10, lineHeight: 1.45 } }, usarFixa ? "Meta fixa do nutricionista: " + nutriFmt(nutriNum(p.metaFixa) || 0) + " kcal por dia. Gasto estimado em dia sem treino: " + nutriFmt(semTreino.gasto) + " kcal." : p.objetivo === "emagrecer" ? "Déficit de " + p.ajuste + " kcal por dia. Tendência estimada de cerca de " + (p.ajuste * 7 / 7700).toFixed(2).replace(".", ",") + " kg por semana, mantendo a proteína." : p.objetivo === "massa" ? "Superávit de " + p.ajuste + " kcal por dia, junto com a meta de proteína e o treino de força." : "Meta igual ao gasto estimado do dia.", exercicioMedio ? "" : " A meta de dia de treino aparece quando houver treinos com duração registrada."), semTreino.travou && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#fdba74", marginTop: 8, lineHeight: 1.45 } }, "A meta foi limitada à TMB. Um déficit maior exigiria comer abaixo do metabolismo em repouso.")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", textAlign: "center", marginBottom: 12, lineHeight: 1.5 } }, "Se o aluno tem nutricionista, use a meta calórica definida por ele. O app faz a conta e acompanha."), erro && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#dc2626", textAlign: "center", marginBottom: 10 } }, erro), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onCancelar, style: { flex: 1, height: 48, borderRadius: 24, border: "1.5px solid #e2e8f0", background: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", color: NUTRI_ESCURO } }, "Cancelar"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: salvar, disabled: salvando, style: { flex: 1.4, height: 48, borderRadius: 24, border: "none", background: NUTRI_LARANJA, color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", opacity: salvando ? 0.6 : 1, fontFamily: "inherit" } }, salvando ? "Salvando..." : "Salvar plano")), ini.objetivo && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: async () => {
      if (!window.confirm("Desligar o plano energético deste aluno?")) return;
      const novas = { ...metas || {} };
      delete novas.energia;
      const ok = await nutriApi.salvarMetas(studentId, ownerId, novas);
      if (ok) onSalvo(novas);
      else alert("Não consegui salvar.");
    }, style: { display: "block", margin: "12px auto 0", background: "transparent", border: "none", color: "#64748b", fontSize: 13, cursor: "pointer", fontFamily: "inherit", padding: 8 } }, "Desligar plano energético"));
  };
  const EnergiaComoCalculado = ({ e, itens, onApagarAtividade }) => {
    const [aberto, setAberto] = useState(false);
    if (!e || e.semTmb) return null;
    const linha = (rot, val, cor, forte, borda) => /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", gap: 10, padding: "6px 0", borderTop: borda ? "1px solid #f1f5f9" : "none", fontSize: forte ? 15 : 14 } }, /* @__PURE__ */ React.createElement("span", { style: { fontWeight: forte ? 800 : 500 } }, rot), /* @__PURE__ */ React.createElement("b", { style: { color: cor || NUTRI_ESCURO, whiteSpace: "nowrap" } }, val));
    return /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 14, padding: "12px 14px", marginBottom: 14 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setAberto((a) => !a), "aria-expanded": aberto, style: { width: "100%", background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", display: "flex", justifyContent: "space-between", alignItems: "center", color: NUTRI_ESCURO } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, fontWeight: 800 } }, "Como sua meta foi calculada"), /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true", style: { fontSize: 12, color: "#64748b" } }, aberto ? "▲" : "▼")), aberto && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, linha("Metabolismo em repouso", nutriFmt(e.tmb.v)), linha("Rotina do dia a dia", "+ " + nutriFmt(e.rotinaExtra)), (itens || []).map((it, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "6px 0", fontSize: 14 } }, /* @__PURE__ */ React.createElement("span", null, it.rotulo, it.semDuracao ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "#64748b" } }, " · sem duração") : null), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("b", { style: { color: "#0f766e", whiteSpace: "nowrap" } }, "+ " + nutriFmt(it.kcal)), it.tipo === "extra" && onApagarAtividade && /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": "Remover " + it.rotulo, onClick: () => onApagarAtividade(it.id), style: { width: 28, height: 28, borderRadius: 14, border: "none", background: "#f1f5f9", color: "#64748b", cursor: "pointer", fontSize: 14 } }, "×")))), linha("Gasto estimado", nutriFmt(e.gasto), null, false, true), e.sinal !== 0 && linha(e.sinal < 0 ? "Déficit definido pelo seu personal" : "Superávit definido pelo seu personal", (e.sinal < 0 ? "- " : "+ ") + nutriFmt(e.ajuste), NUTRI_LARANJA_TXT), e.fixa && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", padding: "4px 0" } }, "Sua meta foi definida pelo seu nutricionista e não muda com o exercício."), linha("Meta do dia", nutriFmt(e.meta) + " kcal", null, true, true), e.travou && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", marginTop: 4 } }, "A meta nunca fica abaixo do seu metabolismo em repouso."), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", marginTop: 6, lineHeight: 1.45 } }, "Nos dias com treino a meta sobe. Todos os valores são estimativas.")));
  };
  const ENERGIA_MODALIDADES = [
    ["caminhada", "Caminhada", [2.8, 3.5, 4.3]],
    ["corrida", "Corrida", [7, 9, 11]],
    ["bicicleta", "Bicicleta", [4, 6, 8]],
    ["natacao", "Natação", [5, 6, 8]],
    ["hidro", "Hidroginástica", [3, 4, 5.5]],
    ["danca", "Dança", [3.5, 4.5, 6]],
    ["pilates", "Pilates", [2.5, 3, 4]],
    ["yoga", "Yoga / alongamento", [2, 2.5, 3.5]],
    ["musculacao", "Musculação", [3, 3.5, 5]],
    ["outra", "Outra atividade", [3, 4, 6]]
  ];
  const ENERGIA_INTENSIDADES = [["leve", "Leve", "Dá para conversar fácil"], ["moderada", "Moderada", "Fala, mas não canta"], ["intensa", "Intensa", "Fala com dificuldade"]];
  const ENERGIA_TEMPOS = [15, 20, 30, 45, 60, 90];
  const EnergiaAtividadeForm = ({ dia, peso, studentId, ownerId, onSalvo, onCancelar }) => {
    const [tipo, setTipo] = useState("caminhada");
    const [intens, setIntens] = useState("moderada");
    const [min, setMin] = useState(30);
    const [minTxt, setMinTxt] = useState("");
    const [fonte, setFonte] = useState("estimado");
    const [kcalTxt, setKcalTxt] = useState("");
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const modal = ENERGIA_MODALIDADES.find((x) => x[0] === tipo) || ENERGIA_MODALIDADES[0];
    const iInt = Math.max(0, ENERGIA_INTENSIDADES.findIndex((x) => x[0] === intens));
    const def = [tipo + "_" + intens, modal[1] + " " + ENERGIA_INTENSIDADES[iInt][1].toLowerCase(), modal[2][iInt]];
    const minutos = minTxt !== "" ? Math.round(nutriNum(minTxt)) : min;
    const relogio = fonte === "relogio";
    const kcalRel = Math.round(nutriNum(kcalTxt));
    const kcal = relogio ? kcalRel : energiaKcal(def[2], peso, minutos);
    const podeSalvar = relogio ? kcalRel > 0 && kcalRel <= 3e3 : !!peso && minutos > 0 && minutos <= 600;
    const salvar = async () => {
      if (!podeSalvar) {
        setErro(relogio ? "Digite as calorias que o relógio mostrou." : "Escolha ou digite o tempo da atividade.");
        return;
      }
      setSalvando(true);
      setErro("");
      const a = { id: "at_" + nutriId(), date: dia, tipo: def[0], modalidade: tipo, intensidade: intens, rotulo: def[1], minutos: minutos > 0 ? minutos : null, met: def[2], kcal, fonte, createdAt: (/* @__PURE__ */ new Date()).toISOString() };
      const ok = await energiaApi.salvarAtividade(studentId, ownerId, a);
      setSalvando(false);
      if (!ok) {
        setErro("Não consegui salvar. Confira a conexão e tente de novo.");
        return;
      }
      onSalvo(a);
    };
    const campo = { height: 44, borderRadius: 12, border: "1.5px solid #e2e8f0", padding: "0 12px", fontSize: 16, fontWeight: 700, fontFamily: "inherit", color: NUTRI_ESCURO, boxSizing: "border-box", background: "#fff" };
    return /* @__PURE__ */ React.createElement("div", { style: { padding: "14px 16px 16px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 20, fontWeight: 800, marginBottom: 2 } }, "Outra atividade"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#64748b", marginBottom: 8 } }, "O que você fez fora do treino com o personal."), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6, marginBottom: 12 } }, ENERGIA_MODALIDADES.map((a) => /* @__PURE__ */ React.createElement(EnergiaChip, { key: a[0], ativo: tipo === a[0], onClick: () => setTipo(a[0]), style: { minHeight: 40, fontSize: 12, lineHeight: 1.15, padding: "2px 4px" } }, a[0] === "yoga" ? "Yoga / alongar" : a[0] === "outra" ? "Outra" : a[1]))), React.createElement("div", { style: { fontSize: 14, fontWeight: 700, marginBottom: 6 } }, "Qual foi a intensidade?"), React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6, marginBottom: 12 } }, ENERGIA_INTENSIDADES.map((x) => React.createElement(EnergiaChip, { key: x[0], ativo: intens === x[0], onClick: () => setIntens(x[0]), style: { minHeight: 52, padding: "4px 4px", flexDirection: "column", gap: 1 } }, React.createElement("span", { style: { display: "block", fontSize: 13.5, fontWeight: 800 } }, x[1]), React.createElement("span", { style: { display: "block", fontSize: 10.5, fontWeight: 500, opacity: 0.8, lineHeight: 1.2 } }, x[2])))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, marginBottom: 6 } }, "Por quanto tempo?", relogio ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, fontWeight: 600, color: "#64748b" } }, " (opcional)") : null), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 6 } }, ENERGIA_TEMPOS.map((m) => /* @__PURE__ */ React.createElement(EnergiaChip, { key: m, ativo: minTxt === "" && min === m, onClick: () => {
      setMin(m);
      setMinTxt("");
    }, style: { flex: 1, padding: "0 2px", minHeight: 40 } }, m + " min"))), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 12, fontSize: 13, color: "#475569" } }, "Outro tempo:", /* @__PURE__ */ React.createElement("input", { inputMode: "numeric", value: minTxt, onChange: (e) => setMinTxt(e.target.value.replace(/[^0-9]/g, "").slice(0, 3)), placeholder: "ex.: 37", "aria-label": "Outro tempo em minutos", style: { ...campo, width: 90, height: 40, border: "1.5px solid " + (minTxt !== "" ? NUTRI_ESCURO : "#e2e8f0") } }), "min"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, background: "#f1f5f9", borderRadius: 12, padding: 3, marginBottom: 8 } }, [["estimado", "Calcular pelo tempo"], ["relogio", "Tenho do relógio"]].map((o) => /* @__PURE__ */ React.createElement("button", { key: o[0], type: "button", onClick: () => {
      setFonte(o[0]);
      setErro("");
    }, style: { height: 36, borderRadius: 10, border: "none", background: fonte === o[0] ? NUTRI_ESCURO : "transparent", color: fonte === o[0] ? "#fff" : "#475569", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, o[1]))), relogio ? /* @__PURE__ */ React.createElement("div", { style: { background: "#ecfdf5", borderRadius: 12, padding: "10px 14px", marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: "#065f46" } }, "Calorias do relógio"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("input", { inputMode: "numeric", value: kcalTxt, onChange: (e) => setKcalTxt(e.target.value.replace(/[^0-9]/g, "").slice(0, 4)), placeholder: "ex.: 320", "aria-label": "Calorias do relógio", style: { ...campo, width: 96, textAlign: "right" } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, fontWeight: 700, color: "#065f46" } }, "kcal"))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: "#065f46", marginTop: 6, lineHeight: 1.4 } }, "Use as calorias ", /* @__PURE__ */ React.createElement("b", null, "ativas"), ' da atividade (no relógio aparecem como "ativas" ou "de movimento").')) : /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", background: "#ecfdf5", borderRadius: 12, padding: "12px 14px", marginBottom: 12 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: "#065f46" } }, "Gasto estimado"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 20, fontWeight: 800, color: "#065f46" } }, peso && minutos > 0 ? nutriFmt(kcal) + " kcal" : "—")), !relogio && !peso && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#dc2626", marginBottom: 10 } }, "Precisamos do seu peso para calcular. Peça ao seu personal para registrar uma avaliação, ou use as calorias do relógio."), erro && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#dc2626", textAlign: "center", marginBottom: 10 } }, erro), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onCancelar, style: { flex: 1, height: 48, borderRadius: 24, border: "1.5px solid #e2e8f0", background: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", color: NUTRI_ESCURO } }, "Cancelar"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: salvar, disabled: salvando, style: { flex: 1.4, height: 48, borderRadius: 24, border: "none", background: NUTRI_LARANJA, color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", opacity: salvando || !podeSalvar ? 0.55 : 1, fontFamily: "inherit" } }, salvando ? "Salvando..." : "Salvar atividade")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#94a3b8", textAlign: "center", marginTop: 10 } }, relogio ? "O valor do relógio entra no seu gasto do dia como foi digitado." : "Cálculo pelo seu peso e pela intensidade típica da atividade. É uma estimativa."));
  };
  const EnergiaSemana = ({ dias, plano, onDia }) => {
    const comReg = dias.filter((d) => d.consumido > 0 && d.e && !d.e.semTmb && !d.hoje);
    const deficits = comReg.map((d) => d.e.gasto - d.consumido);
    const medio = deficits.length ? Math.round(deficits.reduce((a, b) => a + b, 0) / deficits.length) : null;
    const acumulado = deficits.reduce((a, b) => a + b, 0);
    const exTotal = dias.reduce((s, d) => s + (d.e ? d.e.exercicio : 0), 0);
    const sessoes = dias.reduce((s, d) => s + d.sessoes, 0);
    const semDur = dias.reduce((s, d) => s + d.semDuracao, 0);
    const max = Math.max(1, ...dias.map((d) => Math.max(d.consumido, d.e && !d.e.semTmb ? d.e.meta : 0)));
    const alvoTxt = plano.objetivo === "emagrecer" ? "déficit de " + plano.ajuste + " kcal/dia" : plano.objetivo === "massa" ? "superávit de " + plano.ajuste + " kcal/dia" : "manter o peso";
    const card = (tit, val, sub, escuro) => /* @__PURE__ */ React.createElement("div", { style: { background: escuro ? NUTRI_ESCURO : "#fff", color: escuro ? "#f8fafc" : NUTRI_ESCURO, border: escuro ? "none" : "1.5px solid #e2e8f0", borderRadius: 14, padding: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: escuro ? "#cbd5e1" : "#64748b" } }, tit), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 19, fontWeight: 800, color: escuro ? "#fdba74" : NUTRI_ESCURO } }, val), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: escuro ? "#cbd5e1" : "#64748b" } }, sub));
    return /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 16 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#94a3b8", marginBottom: 6 } }, "Balanço energético · objetivo: ", alvoTxt), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginBottom: 10 } }, card(plano.objetivo === "massa" ? "Saldo médio" : "Déficit médio", medio === null ? "—" : nutriFmt(Math.abs(medio)), medio === null ? "sem dias completos" : medio >= 0 ? "kcal/dia abaixo do gasto" : "kcal/dia acima do gasto", true), card("Exercício", nutriFmt(exTotal), "kcal · " + sessoes + " " + (sessoes === 1 ? "registro" : "registros")), card("Dias completos", String(comReg.length), "com refeições")), /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 14, padding: 16 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 15 } }, "Consumido x meta do dia"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#94a3b8" } }, "kcal")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "flex-end", gap: 6, height: 130, borderBottom: "1px solid #e2e8f0" } }, dias.map((d) => {
      const meta = d.e && !d.e.semTmb ? d.e.meta : 0;
      const acima = meta && d.consumido > meta;
      return /* @__PURE__ */ React.createElement("div", { key: d.date, onClick: onDia ? () => onDia(d.date) : void 0, style: { flex: 1, display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 2, height: "100%", cursor: onDia ? "pointer" : "default" } }, /* @__PURE__ */ React.createElement("div", { title: "Meta " + nutriFmt(meta), style: { width: "45%", height: meta ? Math.max(3, Math.round(meta / max * 120)) : 3, background: "#e2e8f0", borderRadius: "4px 4px 0 0" } }), /* @__PURE__ */ React.createElement("div", { title: "Consumido " + nutriFmt(d.consumido), style: { width: "45%", height: d.consumido ? Math.max(3, Math.round(d.consumido / max * 120)) : 3, background: !d.consumido ? "#f1f5f9" : acima ? NUTRI_LARANJA_TXT : NUTRI_LARANJA, opacity: d.hoje ? 0.55 : 1, borderRadius: "4px 4px 0 0" } }));
    })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 6 } }, dias.map((d) => /* @__PURE__ */ React.createElement("div", { key: d.date, onClick: onDia ? () => onDia(d.date) : void 0, style: { flex: 1, textAlign: "center", cursor: onDia ? "pointer" : "default" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#64748b" } }, nutriDiaSemana(d.date)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 9, fontWeight: 700, color: "#0f766e", minHeight: 12 } }, d.sessoes ? "treino" : "")))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, fontSize: 11, color: "#64748b", marginTop: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: "#e2e8f0" } }), "meta"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: NUTRI_LARANJA } }), "consumido"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: NUTRI_LARANJA_TXT } }), "acima da meta")), onDia && React.createElement("div", { style: { fontSize: 11, color: "#94a3b8", marginTop: 6 } }, "Toque num dia para ver o resumo completo."), comReg.length > 0 && plano.objetivo !== "manter" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#475569", marginTop: 10, lineHeight: 1.5 } }, (acumulado >= 0 ? "Déficit" : "Superávit") + " acumulado estimado de " + nutriFmt(Math.abs(acumulado)) + " kcal em " + comReg.length + " " + (comReg.length === 1 ? "dia" : "dias") + ", perto de " + (Math.abs(acumulado) / 7700).toFixed(1).replace(".", ",") + " kg."), semDur > 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: NUTRI_LARANJA_TXT, marginTop: 6 } }, semDur + " " + (semDur === 1 ? "treino sem duração registrada, não entrou" : "treinos sem duração registrada, não entraram") + " na conta.")));
  };
  const CARD_EQUIP = ["Fogão", "Air fryer", "Micro-ondas", "Frigideira", "Forno", "Sem fogo"];
  const CARD_TEMPOS = [10, 20, 30];
  const CARD_PESO = { cafe: 0.25, lanche_manha: 0.1, almoco: 0.32, lanche_tarde: 0.12, jantar: 0.28, ceia: 0.08 };
  const CARD_PADRAO = ["cafe", "almoco", "lanche_tarde", "jantar"];
  const CARD_CURTO = { cafe: "CAFÉ", lanche_manha: "LAN.", almoco: "ALM.", lanche_tarde: "LAN.", jantar: "JANT.", ceia: "CEIA" };
  const CARD_DIA_LONGO = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  const CARD_CATS = ["Proteínas", "Hortifrúti", "Laticínios", "Mercearia", "Temperos"];
  const cardapioApi = {
    async listar(studentId) {
      try {
        const h = await nutriApi.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/cardapios?select=id,data,created_at&student_id=eq." + encodeURIComponent(studentId) + "&order=created_at.desc&limit=40", { headers: h });
        if (!r.ok) return null;
        const rows = await r.json();
        return (rows || []).filter((x) => x && x.data).map((x) => ({ ...x.data, id: x.id }));
      } catch (e) {
        return null;
      }
    },
    async salvar(studentId, ownerId, c) {
      try {
        const h = { ...await nutriApi.headers(), "Prefer": "resolution=merge-duplicates" };
        const { id, ...data } = c;
        const r = await fetch(SUPA_URL + "/rest/v1/cardapios", { method: "POST", headers: h, body: JSON.stringify({ id, data, owner_id: ownerId, student_id: studentId, updated_at: (/* @__PURE__ */ new Date()).toISOString() }) });
        return r.ok;
      } catch (e) {
        return false;
      }
    },
    async remover(id) {
      try {
        const h = await nutriApi.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/cardapios?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: h });
        return r.ok;
      } catch (e) {
        return false;
      }
    },
    async gerar(payload) {
      const h = await nutriApi.headers();
      const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = setTimeout(() => {
        if (ctrl) ctrl.abort();
      }, 62e3);
      let r;
      try {
        r = await fetch(SUPA_URL + "/functions/v1/analisar-refeicao", { method: "POST", headers: h, body: JSON.stringify({ modo: "cardapio", ...payload }), signal: ctrl ? ctrl.signal : void 0 });
      } catch (e) {
        clearTimeout(timer);
        throw new Error(e && e.name === "AbortError" ? "Demorou demais para responder." : "Não consegui conectar ao serviço.");
      }
      clearTimeout(timer);
      let j = null;
      try {
        j = await r.json();
      } catch (e) {
      }
      if (!r.ok || !j || j.erro || !Array.isArray(j.pratos)) {
        const msg = j && j.erro || "Falha ao montar (HTTP " + r.status + ")";
        throw new Error(j && j.detalhe ? msg + "\n\nDetalhe técnico: " + String(j.detalhe).slice(0, 200) : msg);
      }
      return j;
    }
  };
  const cardapioAlvos = (tipos, metaDia, unica) => {
    const base = unica ? Array.from(new Set(CARD_PADRAO.concat(tipos))) : tipos;
    const soma = base.reduce((t, k) => t + (CARD_PESO[k] || 0.1), 0) || 1;
    return tipos.map((k) => {
      const f = (CARD_PESO[k] || 0.1) / soma;
      return { tipo: k, nome: nutriTipoNome(k), kcal: Math.round(nutriNum(metaDia.kcal) * f), prot: Math.round(nutriNum(metaDia.prot) * f) };
    });
  };
  const cardArred = (v, un) => {
    const u = String(un || "").toLowerCase();
    if (u === "g" || u === "ml") return v >= 20 ? Math.round(v / 5) * 5 : Math.max(1, Math.round(v));
    return Math.max(0.5, Math.round(v * 2) / 2);
  };
  const cardapioEscalar = (p, alvoKcal) => {
    const k = nutriNum(p.kcal);
    const f = alvoKcal && k ? Math.min(1.3, Math.max(0.75, alvoKcal / k)) : 1;
    const r1 = (v) => Math.round(nutriNum(v) * f * 10) / 10;
    return {
      ...p,
      alvoKcal: alvoKcal || k,
      kcal: Math.round(k * f),
      prot: r1(p.prot),
      carb: r1(p.carb),
      gord: r1(p.gord),
      fibra: r1(p.fibra),
      ingredientes: (p.ingredientes || []).map((i) => nutriNum(i.qtd) ? { ...i, qtd: cardArred(nutriNum(i.qtd) * f, i.un) } : i)
    };
  };
  const cardapioEncaixar = (alvos, pratos) => {
    const livres = (pratos || []).slice();
    return alvos.map((a) => {
      let i = livres.findIndex((p2) => p2.tipo === a.tipo);
      if (i < 0) i = 0;
      const p = livres.splice(i, 1)[0];
      return p ? { ...cardapioEscalar(p, a.kcal), tipo: a.tipo, alvoProt: a.prot, uid: "pr_" + nutriId() } : null;
    }).filter(Boolean);
  };
  const cardNum = (v) => String(Math.round(v * 10) / 10).replace(".", ",");
  const cardQtd = (i) => {
    const q = nutriNum(i.qtd), u = String(i.un || "").trim();
    if (!q) return u && u !== "a gosto" ? u : "a gosto";
    const ul = u.toLowerCase();
    if (ul === "g" && q >= 1e3) return cardNum(q / 1e3) + " kg";
    if (ul === "ml" && q >= 1e3) return cardNum(q / 1e3) + " l";
    if (ul === "g" || ul === "ml") return Math.round(q) + " " + ul;
    return cardNum(q) + (u ? " " + u : "");
  };
  const cardTotaisDia = (d) => nutriSomar(d && d.refeicoes || []);
  const CARD_SEM_ACENTO = (t) => String(t || "").normalize("NFD").replace(/[̀-ͯ]/g, "");
  const CARD_DESCRITORES = /\b(cozid[oa]s?|crus?|crua?s?|assad[oa]s?|grelhad[oa]s?|refogad[oa]s?|em cubos|em fil[eé]s?|em tiras|em rodelas|em fatias|em peda[cç]os|em po\b|picad[oa]s?|ralad[oa]s?|desfiad[oa]s?|fatiad[oa]s?|amassad[oa]s?|cortad[oa]s?|descascad[oa]s?|sem pele|sem osso|sem casca|congelad[oa]s?|fresc[oa]s?|de galinha|caipira|prata|nanica|extra ?virgem|filtrada|a gosto|pequen[oa]s?|medi[oa]s?|grandes?|maduras?|madur[oa]s?)\b/g;
  const cardChaveNome = (nome) => {
    let t = CARD_SEM_ACENTO(nome).toLowerCase().replace(/\(.*?\)/g, " ");
    if (/\bclaras?\b/.test(t)) return "clara de ovo";
    t = t.replace(CARD_DESCRITORES, " ").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
    t = t.split(" ").filter((w) => w && w !== "de" && w !== "do" && w !== "da" && w !== "e").map((w) => w.length > 3 && /s$/.test(w) && !/ss$/.test(w) ? /[oa]es$/.test(w) ? w.slice(0, -3) + "ao" : w.slice(0, -1) : w).join(" ");
    return t;
  };
  const cardNomeLimpo = (nome) => {
    const n = String(nome || "").replace(/\(.*?\)/g, " ").replace(/\b(cozid[oa]s?|crus?|crua?s?|assad[oa]s?|grelhad[oa]s?|em cubos|em fil[eé]s?|em tiras|em rodelas|picad[oa]s?|ralad[oa]s?|desfiad[oa]s?|fatiad[oa]s?|amassad[oa]s?|de galinha|a gosto)\b/gi, " ").replace(/\s+/g, " ").trim();
    return n ? n.charAt(0).toUpperCase() + n.slice(1) : String(nome || "");
  };
  const CARD_PESO_UN = { ovo: 50, banana: 100, maca: 150, pera: 150, laranja: 180, tomate: 100, cebola: 120, batata: 150, "batata doce": 200, cenoura: 100, limao: 70, abobrinha: 250, pepino: 200, "pao frances": 50, kiwi: 80, mamao: 500, abacate: 350, tangerina: 150, "clara ovo": 33, "clara de ovo": 33 };
  const CARD_NAO_COMPRA = /^(agua|agua quente|agua gelada|gelo)$/;
  const cardapioCompras = (c) => {
    const mapa = {};
    (c && c.dias || []).forEach((d) => (d.refeicoes || []).forEach((p) => (p.ingredientes || []).forEach((i) => {
      const nome = String(i.nome || "").trim();
      if (!nome) return;
      const chave = cardChaveNome(nome);
      if (!chave || CARD_NAO_COMPRA.test(chave)) return;
      let un = String(i.un || "").trim().toLowerCase();
      const q = /gosto/.test(un) ? 0 : nutriNum(i.qtd);
      if (!mapa[chave]) mapa[chave] = { chave, nomes: {}, cats: {}, g: 0, ml: 0, un: 0, cha: 0, outros: {} };
      const m = mapa[chave];
      const limpo = cardNomeLimpo(nome);
      m.nomes[limpo] = (m.nomes[limpo] || 0) + 1;
      if (q) {
        const ct = CARD_CATS.indexOf(i.cat) >= 0 ? i.cat : "Mercearia";
        m.cats[ct] = (m.cats[ct] || 0) + 1;
      }
      if (!q) return;
      if (un === "g" || un === "gr" || un === "gramas") m.g += q;
      else if (un === "kg") m.g += q * 1e3;
      else if (un === "ml") m.ml += q;
      else if (un === "l" || un === "litro" || un === "litros") m.ml += q * 1e3;
      else if (/col.*sopa/.test(un)) m.cha += q * 3;
      else if (/col.*ch/.test(un)) m.cha += q;
      else if (un === "un" || un === "unidade" || un === "unidades" || !un) m.un += q;
      else m.outros[un] = (m.outros[un] || 0) + q;
    })));
    const liquido = /azeite|oleo|vinagre|shoyu|molho|leite|mel\b|suco/;
    const itens = Object.values(mapa).map((m) => {
      if (m.cha) {
        if (m.ml || !m.g && liquido.test(m.chave) && m.cha > 6) {
          m.ml += m.cha * 5;
          m.cha = 0;
        } else if (m.g) {
          m.g += m.cha * 5;
          m.cha = 0;
        }
      }
      const pesoUn = CARD_PESO_UN[m.chave];
      if (m.un && m.g && pesoUn) {
        m.un += m.g / pesoUn;
        m.g = 0;
      }
      const partes = [];
      if (m.g) partes.push(m.g >= 1e3 ? cardNum(Math.round(m.g / 100) / 10) + " kg" : (m.g >= 20 ? Math.round(m.g / 10) * 10 : Math.round(m.g)) + " g");
      if (m.ml) partes.push(m.ml >= 1e3 ? cardNum(Math.round(m.ml / 100) / 10) + " l" : (m.ml >= 20 ? Math.round(m.ml / 10) * 10 : Math.round(m.ml)) + " ml");
      if (m.un) partes.push(Math.ceil(m.un) + " un");
      if (m.cha) partes.push(m.cha >= 3 ? cardNum(Math.round(m.cha / 3 * 2) / 2) + " col. sopa" : cardNum(Math.round(m.cha * 2) / 2) + " col. chá");
      Object.keys(m.outros).forEach((u) => partes.push(cardNum(Math.round(m.outros[u] * 2) / 2) + " " + u));
      const nome = Object.keys(m.nomes).sort((a, b) => m.nomes[b] - m.nomes[a] || a.length - b.length)[0];
      const cats = Object.keys(m.cats).sort((a, b) => m.cats[b] - m.cats[a]);
      return { chave: m.chave, nome, cat: partes.length ? cats[0] || "Mercearia" : "Temperos", qtd: partes.length ? 1 : 0, txt: partes.length ? partes.join(" + ") : "a gosto" };
    });
    return CARD_CATS.map((cat) => ({ cat, itens: itens.filter((x) => x.cat === cat).sort((a, b) => a.nome.localeCompare(b.nome)) })).filter((g) => g.itens.length);
  };
  const cardapioComprasTexto = (c) => {
    const gr = cardapioCompras(c);
    return "Lista de compras · " + cardapioTitulo(c) + "\n\n" + gr.map((g) => g.cat.toUpperCase() + "\n" + g.itens.map((x) => "- " + x.nome + " · " + x.txt).join("\n")).join("\n\n");
  };
  const cardapioTitulo = (c) => {
    const d = c && c.dias || [];
    if (!d.length) return "Cardápio";
    if (c.periodo === "semana") return "Semana de " + nutriDataCurta(d[0].date) + " a " + nutriDataCurta(d[d.length - 1].date);
    if (c.periodo === "refeicao") return nutriTipoNome(((d[0].refeicoes || [])[0] || {}).tipo || c.params && c.params.refeicoes && c.params.refeicoes[0]) + " · " + nutriDataCurta(d[0].date);
    return "Dia " + nutriDataCurta(d[0].date);
  };
  const CardapioVer = ({ c }) => {
    const [aberto, setAberto] = useState(null);
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", marginBottom: 10, lineHeight: 1.5 } }, "Meta usada: " + nutriFmt(c.meta && c.meta.kcal) + " kcal e " + nutriFmt(c.meta && c.meta.prot) + " g de proteína por dia.", c.params && c.params.gostos && c.params.gostos.length ? " Gosta de: " + c.params.gostos.join(", ") + "." : "", c.params && c.params.naoCome ? " Não come: " + c.params.naoCome + "." : ""), (c.dias || []).map((d) => {
      const t = cardTotaisDia(d);
      return /* @__PURE__ */ React.createElement("div", { key: d.date, style: { border: "1.5px solid #e2e8f0", borderRadius: 14, padding: "10px 12px", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 800, marginBottom: 4 } }, /* @__PURE__ */ React.createElement("span", null, nutriDiaSemana(d.date) + " · " + nutriDataCurta(d.date)), /* @__PURE__ */ React.createElement("span", { style: { color: "#64748b", fontWeight: 700 } }, d.pendente ? "não gerado" : nutriFmt(t.kcal) + " kcal · " + nutriFmt(t.prot) + " g prot.")), (d.refeicoes || []).map((p) => /* @__PURE__ */ React.createElement("div", { key: p.uid, style: { borderTop: "1px solid #f1f5f9", padding: "6px 0" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setAberto(aberto === p.uid ? null : p.uid), style: { width: "100%", textAlign: "left", background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", color: "#0f172a" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, fontWeight: 700 } }, nutriTipoNome(p.tipo) + ": " + p.nome), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: "#64748b" } }, (p.equipamento || "") + " · " + p.minutos + " min · " + nutriFmt(p.kcal) + " kcal · " + nutriFmt(p.prot) + " g prot.")), aberto === p.uid && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#334155", marginTop: 6, lineHeight: 1.5 } }, (p.ingredientes || []).map((i, k) => /* @__PURE__ */ React.createElement("div", { key: k }, "• " + i.nome + " · " + cardQtd(i))), (p.passos || []).map((s, k) => /* @__PURE__ */ React.createElement("div", { key: "s" + k, style: { marginTop: k ? 2 : 6 } }, k + 1 + ". " + s))))));
    }));
  };
  const NutriCard = ({ children, style, onClick }) => /* @__PURE__ */ React.createElement("div", { onClick, style: { background: "#fff", borderRadius: 14, border: "1.5px solid #e2e8f0", boxShadow: "0 1px 6px #0001", padding: 18, cursor: onClick ? "pointer" : void 0, ...style || {} } }, children);
  const macroEstado = (k, v, meta) => {
    if (!meta) return null;
    const p = (v || 0) / meta;
    if (k === "carb" || k === "gord") {
      if (Math.round(Math.abs((v || 0) - meta)) < 1) return { cor: "#F59E0B", txt: "#B45309", bg: "#FFFBEB", borda: "#FDE68A", rot: "no limite" };
      if (p > 1) return { cor: "#DC2626", txt: "#B91C1C", bg: "#FEF2F2", borda: "#FECACA", rot: "+" + nutriFmt((v || 0) - meta) + "g acima" };
      if (p >= 0.85) return { cor: "#F59E0B", txt: "#B45309", bg: "#FFFBEB", borda: "#FDE68A", rot: "faltam " + nutriFmt(meta - (v || 0)) + "g" };
      return null;
    }
    if (p >= 1) return { cor: "#16A34A", txt: "#15803D", bg: "#F0FDF4", borda: "#BBF7D0", rot: "meta atingida" };
    return null;
  };
  const nutriApagarVarios = async (tabela, ids) => {
    const apagados = [];
    let h = null;
    try { h = { ...await nutriApi.headers(), "Prefer": "return=representation" }; } catch (e) { return apagados; }
    for (const id of ids) {
      try {
        const r = await fetch(SUPA_URL + "/rest/v1/" + tabela + "?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: h });
        if (r.ok) {
          const rows = await r.json().catch(() => []);
          if (Array.isArray(rows) && rows.length) apagados.push(id);
        }
      } catch (e) {}
    }
    return apagados;
  };
  const NutriSelBarra = ({ n, apagando, onExcluir }) => React.createElement("button", { type: "button", disabled: !n || apagando, onClick: onExcluir, style: { position: "sticky", bottom: 76, zIndex: 5, width: "100%", height: 46, marginTop: 10, borderRadius: 23, border: "none", background: n ? "#dc2626" : "#cbd5e1", color: "#fff", fontWeight: 800, fontSize: 14, cursor: n && !apagando ? "pointer" : "default", fontFamily: "inherit", boxShadow: "0 4px 12px rgba(15,23,42,0.15)" } }, apagando ? "Excluindo..." : n ? "Excluir " + n + (n === 1 ? " registro" : " registros") : "Toque nos registros para selecionar");
  const NutriCheck = ({ on }) => React.createElement("span", { "aria-hidden": "true", style: { width: 22, height: 22, borderRadius: 7, flexShrink: 0, border: "2px solid " + (on ? "#dc2626" : "#cbd5e1"), background: on ? "#dc2626" : "#fff", color: "#fff", fontSize: 13, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" } }, on ? "✓" : "");
  const NutriDiaDetalhe = ({ dia, dias, hoje, refeicoes, metas, peso, e, ex, onVoltar, onTrocar, onApagar }) => {
    const [grupoAberto, setGrupoAberto] = useState(null);
    const [selModo, setSelModo] = useState(false);
    const [sel, setSel] = useState({});
    const [apagando, setApagando] = useState(false);
    const nSel = Object.keys(sel).filter((k) => sel[k]).length;
    const alternar = (k) => setSel((p) => ({ ...p, [k]: !p[k] }));
    const excluir = async () => {
      const ks = Object.keys(sel).filter((k) => sel[k]);
      if (!ks.length || !window.confirm("Excluir " + ks.length + (ks.length === 1 ? " registro" : " registros") + "? Não dá para desfazer.")) return;
      setApagando(true);
      const falhas = await onApagar(ks.filter((k) => k.indexOf("r:") === 0).map((k) => k.slice(2)), ks.filter((k) => k.indexOf("a:") === 0).map((k) => k.slice(2)));
      setApagando(false);
      setSel({});
      setSelModo(false);
      if (falhas) alert(falhas + (falhas === 1 ? " registro não foi excluído." : " registros não foram excluídos.") + " Confira a conexão ou a permissão no Supabase.");
    };
    const h = React.createElement;
    const m = metas || {};
    const regs = (refeicoes || []).filter((r) => r.date === dia);
    const tot = nutriSomar(regs.map((r) => r.totais || {}));
    const metaKcal = e && !e.semTmb ? e.meta : nutriNum(m.kcal);
    const resta = metaKcal ? metaKcal - Math.round(tot.kcal) : null;
    const corKcal = resta === null ? "#FF7A3D" : resta < 0 ? "#F87171" : resta < metaKcal * 0.15 ? "#FBBF24" : "#FF7A3D";
    const idx = dias.indexOf(dia);
    const p = dia.split("-").map(Number);
    const nomeDia = CARD_DIA_LONGO[new Date(p[0], p[1] - 1, p[2]).getDay()];
    const titulo = (dia === hoje ? "Hoje" : nomeDia.charAt(0).toUpperCase() + nomeDia.slice(1)) + ", " + nutriDataCurta(dia);
    const grupos = NUTRI_TIPOS.map((t) => ({ k: t[0], nome: t[1], regs: regs.filter((r) => r.tipo === t[0]) })).filter((g) => g.regs.length);
    const outros = regs.filter((r) => !NUTRI_TIPOS.some((t) => t[0] === r.tipo));
    if (outros.length) grupos.push({ k: "outros", nome: "Outros", regs: outros });
    const semReg = NUTRI_TIPOS.filter((t) => t[0] !== "extra" && !regs.some((r) => r.tipo === t[0])).map((t) => t[1]);
    const itensAt = (ex && ex.itens) || [];
    const kcalAt = (ex && ex.kcal) || 0;
    const seta = (dir) => {
      const alvo = dias[idx + dir];
      return h("button", { type: "button", disabled: !alvo, onClick: () => alvo && onTrocar(alvo), "aria-label": dir < 0 ? "Dia anterior" : "Próximo dia", style: { width: 36, height: 36, borderRadius: 18, border: "1.5px solid #e2e8f0", background: "#fff", color: alvo ? NUTRI_ESCURO : "#cbd5e1", fontSize: 18, fontWeight: 800, cursor: alvo ? "pointer" : "default", fontFamily: "inherit" } }, dir < 0 ? "‹" : "›");
    };
    const rotulo = (txt) => h("div", { style: { fontWeight: 800, fontSize: 15, margin: "14px 0 8px" } }, txt);
    return h("div", null,
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10 } },
        h("button", { type: "button", onClick: onVoltar, style: { background: "transparent", border: "none", padding: "6px 0", color: NUTRI_LARANJA_TXT, fontWeight: 800, fontSize: 13, cursor: "pointer", fontFamily: "inherit" } }, "‹ Voltar aos gráficos"),
        h("div", { style: { display: "flex", gap: 6, alignItems: "center" } }, onApagar && h("button", { type: "button", onClick: () => { setSelModo(!selModo); setSel({}); }, style: { height: 36, padding: "0 12px", borderRadius: 18, border: "1.5px solid " + (selModo ? "#fecaca" : "#e2e8f0"), background: "#fff", color: selModo ? "#dc2626" : NUTRI_ESCURO, fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" } }, selModo ? "Cancelar" : "Selecionar"), !selModo && seta(-1), !selModo && seta(1))),
      h("div", { style: { background: NUTRI_ESCURO, color: "#f8fafc", borderRadius: 18, padding: "16px 16px 18px" } },
        h("div", { style: { fontSize: 18, fontWeight: 800 } }, titulo),
        h("div", { style: { fontSize: 12, color: "#94A3B8", marginTop: 2 } }, regs.length + (regs.length === 1 ? " refeição registrada" : " refeições registradas") + (dia === hoje ? " · dia em andamento" : "")),
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 10, marginTop: 12 } },
          h("div", null,
            h("div", { style: { fontSize: 11.5, color: "#94A3B8" } }, "Consumido"),
            h("div", { style: { fontSize: 26, fontWeight: 800, color: corKcal, lineHeight: 1.1 } }, nutriFmt(tot.kcal) + " kcal")),
          metaKcal ? h("div", { style: { fontSize: 11.5, color: "#94A3B8", textAlign: "right", lineHeight: 1.5 } },
            "meta ", h("b", { style: { color: "#fff" } }, nutriFmt(metaKcal)), h("br", null),
            resta >= 0 ? "faltaram " : "passou ", h("b", { style: { color: resta >= 0 ? "#fff" : "#F87171" } }, nutriFmt(Math.abs(resta))),
            e && !e.semTmb && e.gasto ? h("span", null, h("br", null), "gasto estimado ", h("b", { style: { color: "#fff" } }, nutriFmt(e.gasto))) : null) : null),
        metaKcal ? h("div", { style: { height: 7, borderRadius: 4, background: "#334155", marginTop: 10, overflow: "hidden" } }, h("div", { style: { width: Math.min(100, Math.round(tot.kcal / metaKcal * 100)) + "%", height: 7, borderRadius: 4, background: resta < 0 ? "#F87171" : resta < metaKcal * 0.15 ? "#FBBF24" : NUTRI_LARANJA } })) : null,
        e && !e.semTmb && e.bonus > 0 ? h("div", { style: { marginTop: 10, background: "rgba(134,239,172,0.14)", color: "#86EFAC", borderRadius: 10, padding: "7px 10px", fontSize: 12, fontWeight: 700, lineHeight: 1.4 } }, "Treino somou " + nutriFmt(e.bonus) + " kcal de déficit extra. A comida do aluno segue o plano.") : null,
        e && !e.semTmb && e.sinal < 0 && dia < hoje && tot.kcal > 0 && e.gasto - tot.kcal >= e.ajuste + 500 ? h("div", { style: { marginTop: 8, background: "rgba(251,191,36,0.16)", color: "#FBBF24", borderRadius: 10, padding: "7px 10px", fontSize: 12, fontWeight: 700, lineHeight: 1.4 } }, "Déficit real de " + nutriFmt(e.gasto - tot.kcal) + " kcal, " + nutriFmt(e.gasto - tot.kcal - e.ajuste) + " acima do planejado. Vale conversar com o aluno ou com o nutricionista.") : null),
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginTop: 10 } }, NUTRI_MACROS.map((mc) => {
        const v = tot[mc.k], mt = nutriNum(m[mc.k]);
        const es = macroEstado(mc.k, v, mt);
        return h("div", { key: mc.k, style: { borderRadius: 14, padding: 12, background: es ? es.bg : "#fff", border: "1.5px solid " + (es ? es.borda : "#e2e8f0") } },
          h("div", { style: { fontSize: 12, color: "#64748b" } }, mc.nome),
          h("div", { style: { fontSize: 20, fontWeight: 800, margin: "2px 0 6px", color: es ? es.txt : NUTRI_ESCURO } }, nutriFmtG(v) + " g"),
          h(NutriBarra, { valor: v, meta: mt || 0, cor: es ? es.cor : NUTRI_LARANJA, fundo: "#f1f5f9", altura: 4 }),
          h("div", { style: { fontSize: 11, marginTop: 5, color: es ? es.txt : "#64748b", fontWeight: es ? 800 : 400 } }, es ? es.rot + " · meta " + nutriFmt(mt) + " g" : mt ? "meta " + nutriFmt(mt) + " g" : "sem meta definida"));
      })),
      (function() {
        const ml = nutriAguaTotal(m, dia, refeicoes), mt = nutriMetaAgua(m, peso), ok = mt && ml >= mt;
        return h("div", { style: { borderRadius: 14, padding: 12, marginTop: 8, background: ok ? "#F0FDF4" : "#fff", border: "1.5px solid " + (ok ? "#BBF7D0" : "#e2e8f0") } },
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 } },
            h("span", { style: { fontSize: 12, color: "#64748b" } }, "Água e líquidos"),
            h("span", { style: { fontSize: 11, color: ok ? "#15803D" : "#64748b", fontWeight: ok ? 800 : 400 } }, !mt ? "sem meta definida" : ok ? "meta atingida · meta " + nutriFmtL(mt) : "faltaram " + nutriFmtL(mt - ml) + " · meta " + nutriFmtL(mt))),
          h("div", { style: { fontSize: 20, fontWeight: 800, margin: "2px 0 6px", color: ok ? "#15803D" : NUTRI_ESCURO } }, nutriFmtL(ml)),
          h(NutriBarra, { valor: ml, meta: mt || 0, cor: ok ? "#16A34A" : "#0284C7", fundo: "#f1f5f9", altura: 4 }));
      })(),
      rotulo("Refeições do dia"),
      grupos.length === 0 ? h(NutriCard, { style: { textAlign: "center", padding: 20, color: "#94a3b8", fontSize: 13 } }, "Nenhuma refeição registrada neste dia.") : selModo ? regs.slice().sort((a, b) => (a.hora || "").localeCompare(b.hora || "")).map((r) => {
        const t = r.totais || {};
        const k = "r:" + r.id;
        return h(NutriCard, { key: r.id, onClick: () => alternar(k), style: { padding: "12px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 12, border: "1.5px solid " + (sel[k] ? "#fecaca" : "#e2e8f0"), background: sel[k] ? "#fef2f2" : "#fff" } },
          h(NutriCheck, { on: !!sel[k] }),
          h("div", { style: { flex: 1, minWidth: 0 } },
            h("div", { style: { fontWeight: 700, fontSize: 14 } }, nutriTipoNome(r.tipo) + (r.hora ? " · " + r.hora : "")),
            h("div", { style: { fontSize: 12, color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, (r.itens || []).map((i) => i.nome).filter(Boolean).join(", ") || "P " + nutriFmt(t.prot) + " · C " + nutriFmt(t.carb) + " · G " + nutriFmt(t.gord))),
          h("span", { style: { fontWeight: 700, fontSize: 14, whiteSpace: "nowrap" } }, nutriFmt(t.kcal) + " kcal"));
      }) : grupos.map((g) => {
        const tg = nutriSomar(g.regs.map((r) => r.totais || {}));
        const aberto = grupoAberto === g.k;
        return h(NutriCard, { key: g.k, onClick: () => setGrupoAberto(aberto ? null : g.k), style: { padding: "12px 14px", marginBottom: 8 } },
          h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 } },
            h("div", { style: { minWidth: 0 } },
              h("div", { style: { fontWeight: 700, fontSize: 14 } }, g.nome, g.regs.length > 1 ? h("span", { style: { fontWeight: 500, color: "#64748b", fontSize: 12 } }, " · " + g.regs.length + " registros") : null),
              h("div", { style: { fontSize: 12, color: "#64748b" } }, "P " + nutriFmt(tg.prot) + " · C " + nutriFmt(tg.carb) + " · G " + nutriFmt(tg.gord) + " · F " + nutriFmt(tg.fibra) + " g")),
            h("span", { style: { fontWeight: 700, fontSize: 14, whiteSpace: "nowrap" } }, nutriFmt(tg.kcal) + " kcal")),
          aberto && h("div", { style: { marginTop: 10, borderTop: "1px solid #f1f5f9", paddingTop: 8 } }, g.regs.map((r) => (r.itens && r.itens.length ? r.itens : [{ nome: r.descricao || "Registro", kcal: r.totais && r.totais.kcal, prot: r.totais && r.totais.prot }]).map((i, ix) => h("div", { key: r.id + "_" + ix, style: { display: "flex", justifyContent: "space-between", fontSize: 12, padding: "4px 0", gap: 8 } },
            h("span", { style: { color: "#334155" } }, (r.hora && ix === 0 ? r.hora + " · " : "") + (i.nome || "Item"), nutriNum(i.gramas) ? " (" + nutriFmt(i.gramas) + " g)" : ""),
            h("span", { style: { color: "#64748b", whiteSpace: "nowrap" } }, nutriFmt(i.kcal) + " kcal · P " + nutriFmt(i.prot)))))));
      }),
      semReg.length > 0 && h("div", { style: { fontSize: 12, color: "#94a3b8", margin: "2px 2px 0" } }, "Sem registro: " + semReg.join(", ") + "."),
      rotulo("Atividades" + (kcalAt ? " · " + nutriFmt(kcalAt) + " kcal" : "")),
      itensAt.length === 0 ? h(NutriCard, { style: { textAlign: "center", padding: 16, color: "#94a3b8", fontSize: 13 } }, "Nenhuma atividade registrada neste dia.") : h(NutriCard, { style: { padding: "6px 14px" } }, itensAt.map((it, i) => h("div", { key: i, onClick: selModo && it.tipo === "extra" && it.id ? () => alternar("a:" + it.id) : void 0, style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "9px 0", borderTop: i ? "1px solid #f1f5f9" : "none", fontSize: 13, cursor: selModo && it.tipo === "extra" ? "pointer" : "default", opacity: selModo && it.tipo !== "extra" ? 0.5 : 1 } },
        selModo && it.tipo === "extra" && it.id ? h(NutriCheck, { on: !!sel["a:" + it.id] }) : null,
        h("span", { style: { flex: 1 } }, it.rotulo, it.semDuracao ? h("span", { style: { fontSize: 11, color: "#64748b" } }, " · sem duração") : null),
        h("span", { style: { display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" } },
          h("b", null, nutriFmt(it.kcal) + " kcal"),
          h("span", { style: { fontSize: 10, fontWeight: 800, borderRadius: 10, padding: "2px 7px", background: it.tipo === "extra" ? "#FFF4EE" : "#E9F5F2", color: it.tipo === "extra" ? NUTRI_LARANJA_TXT : "#0F766E" } }, it.tipo === "extra" ? "extra" : "automático"))))),
      selModo && h("div", { style: { fontSize: 11.5, color: "#94a3b8", marginTop: 8 } }, "O treino automático vem do check-in e é excluído pela aba Check-in."),
      selModo && h(NutriSelBarra, { n: nSel, apagando, onExcluir: excluir }));
  };
  const JornadaAdesao = ({ st, antroLista, metas, eBase, onAjustar }) => {
    const LA = window.LongevusAntropometria;
    const conf = (antroLista || []).filter((r) => r && r.status !== "pendente").sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    const rec = conf[conf.length - 1] || null;
    const LP = window.LongevusPeso;
    const ajuste = LP && LP.metaAjuste ? LP.metaAjuste(st, antroLista) : null;
    const info = rec && LA && LA.etapaAtual ? LA.etapaAtual(rec, LA.anteriorDe ? LA.anteriorDe(antroLista, rec) : null, st, ajuste) : null;
    const e = info && info.etapa;
    const hoje = nutriHoje();
    const ini14 = nutriDiaMais(hoje, -14);
    const iniEt = e && e.inicioISO ? (e.inicioISO > hoje ? hoje : e.inicioISO) : null;
    const desde = iniEt && iniEt < ini14 ? iniEt : ini14;
    const [dados, setDados] = useState(null);
    useEffect(() => {
      if (!e) return;
      let vivo = true;
      (async () => {
        const [refs, ck, at] = await Promise.all([nutriApi.listar(st.id, desde, hoje), energiaApi.checkins(st.id, desde, hoje), energiaApi.atividades(st.id, desde, hoje)]);
        if (vivo) setDados({ refs: refs || [], ck: ck || [], at: at || [] });
      })();
      return () => { vivo = false; };
    }, [st.id, desde]);
    if (!e || !e.deficitDia || !e.kcalEtapa) return null;
    const card = (filhos) => /* @__PURE__ */ React.createElement(NutriCard, { style: { padding: 14, marginBottom: 12, border: "1.5px solid #FED7AA" } }, filhos);
    if (e.inicioISO && e.inicioISO > hoje) return card([React.createElement("div", { key: "t", style: { fontSize: 14, fontWeight: 800, color: "#0F172A" } }, "Jornada · começa em " + e.inicioISO.slice(8, 10) + "/" + e.inicioISO.slice(5, 7)), React.createElement("div", { key: "s", style: { fontSize: 12.5, color: "#64748B", marginTop: 4, lineHeight: 1.45 } }, "Até lá, nenhum dia entra na conta do déficit. Para mudar, ajuste o início da jornada no relatório da avaliação.")]);
    const cab = /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 } },
      /* @__PURE__ */ React.createElement("div", null,
        /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 800, color: "#0F172A" } }, "Jornada · " + (e.final ? "meta final" : "etapa " + e.i + " de " + info.n)),
        /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748B" } }, "Rumo aos " + (Math.round(e.W * 10) / 10).toFixed(1).replace(".", ",") + " kg · termina em " + e.fimISO.slice(8, 10) + "/" + e.fimISO.slice(5, 7))));
    if (!dados) return card([cab, /* @__PURE__ */ React.createElement("div", { key: "c", style: { fontSize: 12, color: "#94A3B8", marginTop: 8 } }, "Calculando a adesão...")]);
    const plano = metas && metas.energia && metas.energia.objetivo ? metas.energia : null;
    const ex = energiaExercicio(dados.ck, dados.at, eBase.peso);
    const porDia = {};
    dados.refs.forEach((r) => {
      const d = porDia[r.date] || (porDia[r.date] = { kcal: 0, prot: 0 });
      const t = r.totais || {};
      d.kcal += nutriNum(t.kcal);
      d.prot += nutriNum(t.prot);
    });
    const diaInfo = (d) => {
      const x = ex[d] || { kcal: 0, itens: [] };
      const en = plano ? energiaDia(plano, eBase, x.kcal) : null;
      const gasto = en && !en.semTmb ? en.gasto : null;
      const c = porDia[d];
      return { d, cons: c ? c.kcal : 0, prot: c ? c.prot : 0, gasto, treinos: (x.itens || []).filter((i) => i.tipo === "treino").length };
    };
    const lista = [];
    for (let d = desde; d < hoje; d = nutriDiaMais(d, 1)) lista.push(diaInfo(d));
    const ult14 = lista.filter((x) => x.d >= ini14);
    const reg14 = ult14.filter((x) => x.cons > 0);
    const def14 = reg14.filter((x) => x.gasto);
    const media = def14.length >= 3 ? def14.reduce((t, x) => t + (x.gasto - x.cons), 0) / def14.length : null;
    const protMedia = reg14.length ? reg14.reduce((t, x) => t + x.prot, 0) / reg14.length : null;
    const treinos = ult14.reduce((t, x) => t + x.treinos, 0);
    const naEtapa = lista.filter((x) => x.d >= iniEt && x.cons > 0 && x.gasto);
    const acumulado = naEtapa.reduce((t, x) => t + (x.gasto - x.cons), 0);
    const metaPlano = plano && plano.objetivo === "emagrecer" && !plano.metaFixa ? nutriNum(plano.ajuste) : 0;
    const metaDef = Math.round((metaPlano || e.deficitDia) / 10) * 10;
    const prot = info.proteina;
    const diasRest = Math.max(1, Math.round((new Date(e.fimISO + "T12:00:00") - new Date(hoje + "T12:00:00")) / 864e5));
    let previsao = null, atraso = null, status = null;
    if (media && media > 0) {
      previsao = nutriDiaMais(hoje, Math.ceil(Math.max(0, e.kcalEtapa - acumulado) / media));
      atraso = Math.round((new Date(previsao + "T12:00:00") - new Date(e.fimISO + "T12:00:00")) / 864e5);
      status = atraso <= 3 ? "ok" : atraso <= 21 ? "leve" : "fora";
    } else if (media !== null) status = "fora";
    const selo = !plano ? ["Sem plano de calorias", "#475569", "#E2E8F0"] : status === "ok" ? ["No caminho", "#065F46", "#CCFBF1"] : status === "leve" ? ["Ajustar leve", "#92400E", "#FEF3C7"] : status === "fora" ? ["Fora do ritmo", "#991B1B", "#FEE2E2"] : ["Poucos registros", "#475569", "#E2E8F0"];
    const faltaDef = media ? Math.max(0, Math.round(((e.kcalEtapa - acumulado) / diasRest - media) / 10) * 10) : null;
    const faltaProt = prot && protMedia ? Math.max(0, Math.round(prot - protMedia)) : null;
    const nome = String(st.name || "").split(" ")[0];
    const fmtD = (iso) => iso.slice(8, 10) + "/" + iso.slice(5, 7);
    const partes = [];
    if (reg14.length >= 10) partes.push("Você registrou " + reg14.length + " dos últimos 14 dias, muito bom.");
    else partes.push("Você registrou " + reg14.length + " dos últimos 14 dias. Quanto mais registros, mais preciso fica o acompanhamento.");
    if (status === "ok") partes.push("No ritmo atual você chega aos " + (Math.round(e.W * 10) / 10).toFixed(1).replace(".", ",") + " kg dentro do prazo. Continue assim!");
    else if (previsao) partes.push("No ritmo atual você chega aos " + (Math.round(e.W * 10) / 10).toFixed(1).replace(".", ",") + " kg por volta de " + fmtD(previsao) + ". Para voltar ao prazo, faltam cerca de " + faltaDef + " kcal de déficit por dia" + (faltaProt > 5 ? " e " + faltaProt + " g de proteína" : "") + ". Um lanche trocado já ajuda.");
    else if (media !== null) partes.push("Nos últimos dias o consumo ficou acima do gasto. Vamos conversar para ajustar a estratégia?");
    else if (faltaProt > 5) partes.push("Tente chegar em " + prot + " g de proteína por dia para proteger o músculo.");
    const msgWa = "Oi, " + nome + "! " + partes.join(" ");
    const wa = String(st.whatsapp || "").replace(/\D/g, "");
    const waNum = wa.length >= 10 ? (wa.length <= 11 ? "55" + wa : wa) : null;
    const tile = (rot, v, sub, bom) => /* @__PURE__ */ React.createElement("div", { style: { background: "#F8FAFC", borderRadius: 10, padding: 10 } },
      /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#64748B" } }, rot),
      /* @__PURE__ */ React.createElement("div", { style: { fontSize: 17, fontWeight: 800, color: "#0F172A" } }, v),
      sub ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: bom ? "#0F766E" : "#B45309" } }, sub) : null);
    return card([
      /* @__PURE__ */ React.createElement("div", { key: "h", style: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 } }, cab,
        /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, fontWeight: 800, color: selo[1], background: selo[2], borderRadius: 6, padding: "3px 8px", whiteSpace: "nowrap" } }, selo[0])),
      /* @__PURE__ */ React.createElement("div", { key: "l", style: { fontSize: 12, color: "#475569", margin: "10px 0 6px" } }, "Últimos 14 dias"),
      /* @__PURE__ */ React.createElement("div", { key: "g", style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } },
        tile("Dias registrados", reg14.length + " de 14", reg14.length >= 10 ? "Boa adesão" : "Adesão baixa", reg14.length >= 10),
        tile("Déficit médio", media !== null ? Math.round(media / 10) * 10 + " kcal" : "—", "Meta " + metaDef, media !== null && media >= metaDef - 30),
        tile("Proteína média", protMedia !== null ? Math.round(protMedia) + " g" : "—", prot ? "Meta " + prot + " g" : null, protMedia !== null && prot && protMedia >= prot - 5),
        tile("Treinos registrados", String(treinos), "check-ins e atividades", true)),
      /* @__PURE__ */ React.createElement("div", { key: "p", style: { fontSize: 12.5, lineHeight: 1.5, marginTop: 10, borderRadius: 9, padding: "8px 10px", background: status === "ok" ? "#ECFDF5" : "#FEF3C7", color: status === "ok" ? "#065F46" : "#92400E" } },
        !plano ? "O aluno ainda não tem plano de calorias. Defina o plano energético para acompanhar o déficit da etapa." : previsao ? "No ritmo atual, chega aos " + (Math.round(e.W * 10) / 10).toFixed(1).replace(".", ",") + " kg por volta de " + fmtD(previsao) + (atraso <= 3 ? ", dentro do prazo." : ", cerca de " + atraso + " dias depois do prazo.") : media !== null ? "Nos últimos dias o consumo ficou acima do gasto." : "Poucos registros para prever. São necessários pelo menos 3 dias registrados."),
      /* @__PURE__ */ React.createElement("div", { key: "s", style: { marginTop: 10, border: "1.5px solid #E2E8F0", borderRadius: 10, padding: "10px 12px" } },
        /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 800, marginBottom: 4 } }, "Sugestão para a conversa"),
        /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "#475569", lineHeight: 1.55 } }, msgWa)),
      /* @__PURE__ */ React.createElement("div", { key: "b", style: { display: "flex", gap: 8, marginTop: 10 } },
        waNum ? /* @__PURE__ */ React.createElement("a", { href: "https://wa.me/" + waNum + "?text=" + encodeURIComponent(msgWa), target: "_blank", rel: "noopener", style: { flex: 1, background: "#FF5603", color: "#fff", borderRadius: 9, padding: "10px", textAlign: "center", fontSize: 13, fontWeight: 800, textDecoration: "none" } }, "Enviar ao aluno") : /* @__PURE__ */ React.createElement("div", { style: { flex: 1, fontSize: 11.5, color: "#94A3B8", alignSelf: "center" } }, "Cadastre o WhatsApp do aluno para enviar."),
        onAjustar ? /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onAjustar, style: { flex: 1, border: "1.5px solid #E2E8F0", background: "#fff", borderRadius: 9, padding: "10px", fontSize: 13, fontWeight: 800, color: "#475569", cursor: "pointer", fontFamily: "inherit" } }, "Ajustar metas") : null)
    ]);
  };
  // ---------- Plano do nutricionista (painel) ----------
  const PLANO_TIPOS = [["cafe", "Café"], ["lanche_manha", "Lanche manhã"], ["almoco", "Almoço"], ["lanche_tarde", "Lanche tarde"], ["jantar", "Jantar"], ["ceia", "Ceia"]];
  const planoArquivo = (file) => new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error("Não consegui ler o arquivo."));
    if (/pdf/i.test(file.type || file.name || "")) {
      fr.onload = () => resolve({ data: String(fr.result).split(",")[1], mime: "application/pdf" });
      fr.readAsDataURL(file);
      return;
    }
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Formato de arquivo não suportado. Use foto ou PDF."));
      img.onload = () => {
        const esc = Math.min(1, 1700 / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * esc);
        c.height = Math.round(img.height * esc);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        const url = c.toDataURL("image/jpeg", 0.82);
        c.width = 0;
        c.height = 0;
        resolve({ data: url.split(",")[1], mime: "image/jpeg" });
      };
      img.src = fr.result;
    };
    fr.readAsDataURL(file);
  });
  const planoLer = async (payload) => {
    const h = await nutriApi.headers();
    let r, j = null;
    try {
      r = await fetch(SUPA_URL + "/functions/v1/ler-plano-nutri", { method: "POST", headers: h, body: JSON.stringify(payload) });
      j = await r.json();
    } catch (e) {
      throw new Error("Não consegui conectar para ler o plano. Tente de novo.");
    }
    if (!r.ok || !j || j.erro) throw new Error(j && j.erro || "Não consegui ler o plano agora.");
    return j;
  };
  const planoComIds = (refeicoes) => {
    const out = {};
    Object.keys(refeicoes || {}).forEach((k) => {
      out[k] = (refeicoes[k] || []).map((i) => ({ ...i, id: i.id || nutriId(), subs: (i.subs || []).map((s) => ({ ...s })) }));
    });
    return out;
  };
  const planoTotal = (itens) => nutriSomar(itens || []);
  const planoSalvar = async (studentId, ownerId, fn) => {
    const atual = await nutriApi.metas(studentId);
    if (atual === null) return null;
    const novo = fn({ ...atual });
    const ok = await nutriApi.salvarMetas(studentId, ownerId, novo);
    return ok ? novo : null;
  };
  const NutriPlanoPainel = ({ studentId, ownerId }) => {
    const h = React.createElement;
    const [salvo, setSalvo] = useState(undefined);
    const [ed, setEd] = useState(null);
    const [tipoEd, setTipoEd] = useState("almoco");
    const [lendo, setLendo] = useState(false);
    const [msg, setMsg] = useState("");
    const [texto, setTexto] = useState(null);
    const [add, setAdd] = useState(null);
    const [aberto, setAberto] = useState(false);
    const arqRef = React.useRef(null);
    const [metasAt, setMetasAt] = useState(null);
    useEffect(() => {
      nutriApi.metas(studentId).then((m) => {
        setMetasAt(m || {});
        setSalvo(m && m.planoNutri || null);
      }).catch(() => setSalvo(null));
    }, [studentId]);
    const inp = { width: "100%", boxSizing: "border-box", borderRadius: 10, border: "1.5px solid #e2e8f0", padding: "9px 11px", fontSize: 13.5, fontFamily: "inherit" };
    const bt = (prim, extra) => ({ height: 40, borderRadius: 20, border: prim ? "none" : "1.5px solid #e2e8f0", background: prim ? NUTRI_LARANJA : "#fff", color: prim ? "#fff" : "#0f172a", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", padding: "0 14px", ...extra || {} });
    const primeiroTipo = (ref) => (PLANO_TIPOS.find(([k]) => ref[k] && ref[k].length) || ["almoco"])[0];
    const aplicarLeitura = (j, base) => {
      const refeicoes = planoComIds(j.refeicoes);
      setEd({ ...(base || {}), nutri: j.nutricionista || base && base.nutri || "", kcalDia: j.kcalDia || base && base.kcalDia || 0, obs: j.observacoes || "", refeicoes, liberado: false });
      setTipoEd(primeiroTipo(refeicoes));
      setMsg("Confira cada refeição antes de liberar. Corrija o que precisar.");
    };
    const onArquivos = async (ev) => {
      const fs = Array.from(ev.target.files || []).slice(0, 6);
      ev.target.value = "";
      if (!fs.length) return;
      setLendo(true);
      setMsg("");
      try {
        const arquivos = [];
        for (const f of fs) arquivos.push(await planoArquivo(f));
        const j = await planoLer({ arquivos });
        aplicarLeitura(j, salvo);
      } catch (e) {
        setMsg(e.message || "Não consegui ler o plano.");
      }
      setLendo(false);
    };
    const lerTexto = async () => {
      if (!texto || texto.trim().length < 10) return setMsg("Cole ou digite o plano, refeição por refeição.");
      setLendo(true);
      setMsg("");
      try {
        aplicarLeitura(await planoLer({ texto: texto.trim() }), salvo);
        setTexto(null);
      } catch (e) {
        setMsg(e.message || "Não consegui ler o plano.");
      }
      setLendo(false);
    };
    const estimar = async (t) => {
      const j = await nutriApi.analisar({ texto: t, tipo: nutriTipoNome(tipoEd) });
      const i = (j.itens || [])[0];
      if (!i) throw new Error("Não identifiquei esse alimento.");
      return { nome: i.nome, qtd: "", gramas: Math.round(nutriNum(i.gramas)), kcal: Math.round(nutriNum(i.kcal)), prot: Math.round(nutriNum(i.prot) * 10) / 10, carb: Math.round(nutriNum(i.carb) * 10) / 10, gord: Math.round(nutriNum(i.gord) * 10) / 10, fibra: Math.round(nutriNum(i.fibra) * 10) / 10 };
    };
    const mudaItens = (fn) => setEd((p) => ({ ...p, refeicoes: { ...p.refeicoes, [tipoEd]: fn((p.refeicoes[tipoEd] || []).slice()) } }));
    const confirmarAdd = async () => {
      if (!add || add.texto.trim().length < 3) return;
      setAdd((a) => ({ ...a, calc: true }));
      try {
        const novo = await estimar((add.qtd.trim() + " " + add.texto.trim()).trim());
        novo.qtd = add.qtd.trim();
        if (add.alvo) mudaItens((l) => l.map((i) => i.id === add.alvo ? { ...i, subs: [...i.subs || [], novo] } : i));
        else mudaItens((l) => [...l, { ...novo, id: nutriId(), subs: [] }]);
        setAdd(null);
      } catch (e) {
        setAdd((a) => ({ ...a, calc: false, erro: e.message }));
      }
    };
    const guardar = async (liberar) => {
      const vazio = !Object.keys(ed.refeicoes || {}).some((k) => (ed.refeicoes[k] || []).length);
      if (vazio) return setMsg("O plano está sem itens.");
      const plano = { ...ed, liberado: !!liberar, pendente: false, conferidoEm: (/* @__PURE__ */ new Date()).toISOString(), atualizadoEm: (/* @__PURE__ */ new Date()).toISOString() };
      delete plano.usarMeta;
      const usarMeta = ed.usarMeta && nutriNum(ed.kcalDia);
      const novo = await planoSalvar(studentId, ownerId, (m) => {
        const r = { ...m, planoNutri: plano };
        delete r.planoNutriAnterior;
        delete r.planoRecusa;
        if (usarMeta && m.energia) r.energia = { ...m.energia, metaFixa: Math.round(nutriNum(ed.kcalDia)) };
        else if (usarMeta) r.energia = { objetivo: "manter", ajuste: 0, metaFixa: Math.round(nutriNum(ed.kcalDia)), fator: 1.2 };
        return r;
      });
      if (!novo) return setMsg("Não consegui salvar. Confira a conexão.");
      setSalvo(plano);
      setMetasAt(novo);
      setEd(null);
      setMsg(liberar ? "Plano liberado. Já aparece para o aluno em Registrar refeição › Plano." : "Plano salvo como rascunho. O aluno ainda não vê.");
    };
    const remover = async () => {
      if (!window.confirm("Remover o plano do nutricionista deste aluno?")) return;
      const novo = await planoSalvar(studentId, ownerId, (m) => {
        const r = { ...m };
        delete r.planoNutri;
        return r;
      });
      if (novo) {
        setSalvo(null);
        setMsg("Plano removido.");
      }
    };
    const titulo = h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", margin: "16px 0 8px", gap: 8 } },
      h("div", { style: { fontWeight: 800, fontSize: 15 } }, "Plano do nutricionista"),
      salvo && !ed && h("span", { style: { fontSize: 11, fontWeight: 800, borderRadius: 99, padding: "3px 9px", background: salvo.pendente ? "#FFF4EE" : salvo.liberado ? "#F0FDF4" : "#FFFBEB", color: salvo.pendente ? "#C2410C" : salvo.liberado ? "#15803D" : "#B45309" } }, salvo.pendente ? "aguardando sua conferência" : salvo.liberado ? "liberado" : "rascunho"));
    const aprovar = async () => {
      const n = await planoSalvar(studentId, ownerId, (m) => {
        const r = { ...m, planoNutri: { ...m.planoNutri, pendente: false, liberado: true, conferidoEm: (/* @__PURE__ */ new Date()).toISOString() } };
        delete r.planoNutriAnterior;
        delete r.planoRecusa;
        return r;
      });
      if (n) {
        setSalvo(n.planoNutri);
        setMetasAt(n);
        setMsg("Plano aprovado e salvo em definitivo.");
      } else setMsg("Não consegui salvar. Confira a conexão.");
    };
    const recusar = async () => {
      const motivo = window.prompt("Motivo para o aluno (ele vê esta mensagem). Ex.: a foto ficou cortada, envie de novo.", "");
      if (motivo === null) return;
      const n = await planoSalvar(studentId, ownerId, (m) => {
        const r = { ...m, planoRecusa: { motivo: motivo.trim(), em: (/* @__PURE__ */ new Date()).toISOString() } };
        if (m.planoNutriAnterior) r.planoNutri = m.planoNutriAnterior;
        else delete r.planoNutri;
        delete r.planoNutriAnterior;
        return r;
      });
      if (n) {
        setSalvo(n.planoNutri || null);
        setMetasAt(n);
        setMsg(n.planoNutri ? "Envio recusado. O aluno voltou para o plano anterior." : "Envio recusado. O aluno vai ver o pedido para enviar de novo.");
      } else setMsg("Não consegui salvar. Confira a conexão.");
    };
    const entrada = h("input", { ref: arqRef, type: "file", accept: "image/*,application/pdf", multiple: true, onChange: onArquivos, style: { display: "none" } });
    const aviso = msg && h("div", { style: { fontSize: 12.5, color: /Não|sem itens/.test(msg) ? "#dc2626" : "#475569", margin: "8px 0", lineHeight: 1.45 } }, msg);
    if (salvo === undefined) return h("div", null, titulo, h(NutriCard, { style: { padding: 12, color: "#94a3b8", fontSize: 13 } }, "Carregando..."));
    if (lendo) return h("div", null, titulo, h(NutriCard, { style: { padding: 18, textAlign: "center" } }, h("div", { style: { width: 40, height: 40, borderRadius: 20, border: "4px solid #ffe8d5", borderTopColor: NUTRI_LARANJA, margin: "0 auto 10px", animation: "nutriGira 0.9s linear infinite" } }), h("style", null, "@keyframes nutriGira{to{transform:rotate(360deg)}}"), h("div", { style: { fontWeight: 800, fontSize: 14 } }, "Lendo o plano do nutricionista"), h("div", { style: { fontSize: 12.5, color: "#64748b", marginTop: 4 } }, "Pode levar até 1 minuto. O arquivo não fica salvo.")));
    if (ed) {
      const itens = ed.refeicoes[tipoEd] || [];
      const tot = planoTotal(itens);
      const totDia = PLANO_TIPOS.reduce((t, [k]) => t + planoTotal(ed.refeicoes[k]).kcal, 0);
      return h("div", null, titulo, h(NutriCard, { style: { padding: 14, border: "1.5px solid " + NUTRI_LARANJA } },
        h("div", { style: { display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 8 } },
          h("input", { value: ed.nutri || "", onChange: (e) => setEd((p) => ({ ...p, nutri: e.target.value })), placeholder: "Nome do nutricionista", style: inp }),
          h("input", { value: ed.kcalDia || "", inputMode: "numeric", onChange: (e) => setEd((p) => ({ ...p, kcalDia: e.target.value.replace(/\D/g, "") })), placeholder: "kcal do dia", style: inp })),
        h("div", { style: { fontSize: 11.5, color: "#64748b", margin: "6px 0 8px" } }, "Soma dos itens do plano: " + nutriFmt(totDia) + " kcal por dia"),
        h("div", { style: { display: "flex", gap: 4, background: "#FFF4EE", border: "1.5px solid #FED7AA", borderRadius: 12, padding: 3, overflowX: "auto" } }, PLANO_TIPOS.map(([k, l]) => {
          const on = k === tipoEd, n = (ed.refeicoes[k] || []).length;
          return h("button", { key: k, type: "button", onClick: () => { setTipoEd(k); setAdd(null); }, style: { flex: "1 0 auto", border: "none", borderRadius: 7, padding: "7px 8px", fontSize: 11.5, fontWeight: 700, background: on ? NUTRI_LARANJA : "transparent", color: on ? "#fff" : n ? "#C2410C" : "#94a3b8", boxShadow: on ? "0 2px 6px rgba(255,86,3,0.3)" : "none", cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" } }, l + (n ? " · " + n : ""));
        })),
        !itens.length && h("div", { style: { fontSize: 12.5, color: "#94a3b8", padding: "12px 0" } }, "Nenhum item nesta refeição."),
        itens.map((i) => h("div", { key: i.id, style: { borderTop: "1px solid #f1f5f9", padding: "10px 0" } },
          h("div", { style: { display: "grid", gridTemplateColumns: "1.6fr 1fr 28px", gap: 6, alignItems: "center" } },
            h("input", { value: i.nome, onChange: (e) => mudaItens((l) => l.map((x) => x.id === i.id ? { ...x, nome: e.target.value } : x)), style: { ...inp, fontWeight: 700 } }),
            h("input", { value: i.qtd || "", placeholder: "quantidade", onChange: (e) => mudaItens((l) => l.map((x) => x.id === i.id ? { ...x, qtd: e.target.value } : x)), style: inp }),
            h("button", { type: "button", "aria-label": "Remover item", onClick: () => mudaItens((l) => l.filter((x) => x.id !== i.id)), style: { border: "none", background: "transparent", color: "#94a3b8", fontSize: 18, cursor: "pointer" } }, "×")),
          h("div", { style: { display: "flex", gap: 6, alignItems: "center", marginTop: 6, fontSize: 11.5, color: "#64748b" } },
            h("input", { value: i.kcal || "", inputMode: "numeric", onChange: (e) => mudaItens((l) => l.map((x) => x.id === i.id ? { ...x, kcal: nutriNum(e.target.value) } : x)), style: { ...inp, width: 70, padding: "5px 7px", fontSize: 12 } }), "kcal",
            h("input", { value: i.prot || "", inputMode: "decimal", onChange: (e) => mudaItens((l) => l.map((x) => x.id === i.id ? { ...x, prot: nutriNum(e.target.value) } : x)), style: { ...inp, width: 60, padding: "5px 7px", fontSize: 12 } }), "g prot"),
          h("div", { style: { display: "flex", flexWrap: "wrap", gap: 5, marginTop: 7 } },
            h("span", { style: { fontSize: 11, color: "#94a3b8", alignSelf: "center" } }, "Trocas:"),
            (i.subs || []).map((s, si) => h("span", { key: si, style: { display: "inline-flex", alignItems: "center", gap: 4, background: "#f1f5f9", borderRadius: 99, padding: "3px 4px 3px 9px", fontSize: 11.5, color: "#334155" } }, s.nome + (s.qtd ? " · " + s.qtd : ""), h("button", { type: "button", onClick: () => mudaItens((l) => l.map((x) => x.id === i.id ? { ...x, subs: x.subs.filter((_, z) => z !== si) } : x)), style: { border: "none", background: "transparent", color: "#94a3b8", cursor: "pointer", fontSize: 13, padding: "0 3px" } }, "×"))),
            h("button", { type: "button", onClick: () => setAdd({ alvo: i.id, texto: "", qtd: "" }), style: { border: "1.5px dashed #fed7aa", background: "#fff", color: "#c2410c", borderRadius: 99, padding: "3px 9px", fontSize: 11.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, "+ troca")))),
        add && h("div", { style: { background: "#FFF7ED", border: "1.5px solid #FED7AA", borderRadius: 12, padding: 10, marginTop: 8 } },
          h("div", { style: { fontSize: 12, fontWeight: 800, color: "#9A3412", marginBottom: 6 } }, add.alvo ? "Nova troca para " + ((itens.find((x) => x.id === add.alvo) || {}).nome || "o item") : "Novo item em " + nutriTipoNome(tipoEd)),
          h("div", { style: { display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 6 } },
            h("input", { value: add.texto, onChange: (e) => setAdd((a) => ({ ...a, texto: e.target.value, erro: "" })), placeholder: "Alimento, ex.: batata cozida", style: inp }),
            h("input", { value: add.qtd, onChange: (e) => setAdd((a) => ({ ...a, qtd: e.target.value })), placeholder: "qtd, ex.: 150 g", style: inp })),
          add.erro && h("div", { style: { fontSize: 12, color: "#dc2626", marginTop: 6 } }, add.erro),
          h("div", { style: { display: "flex", gap: 8, marginTop: 8 } },
            h("button", { type: "button", onClick: () => setAdd(null), style: bt(false, { flex: 1 }) }, "Cancelar"),
            h("button", { type: "button", disabled: add.calc, onClick: confirmarAdd, style: bt(true, { flex: 1.3 }) }, add.calc ? "Calculando..." : "Adicionar"))),
        !add && h("button", { type: "button", onClick: () => setAdd({ alvo: null, texto: "", qtd: "" }), style: { ...bt(false), width: "100%", marginTop: 8, borderStyle: "dashed", color: "#c2410c" } }, "+ Adicionar item em " + nutriTipoNome(tipoEd)),
        itens.length > 0 && h("div", { style: { display: "flex", justifyContent: "space-between", background: "#f8fafc", borderRadius: 10, padding: "8px 10px", marginTop: 10, fontSize: 12.5 } }, h("span", null, nutriTipoNome(tipoEd)), h("b", null, "≈ " + nutriFmt(tot.kcal) + " kcal · " + nutriFmtG(tot.prot) + " g proteína")),
        nutriNum(ed.kcalDia) > 0 && h("label", { style: { display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12.5, color: "#334155", marginTop: 10, cursor: "pointer", lineHeight: 1.4 } }, h("input", { type: "checkbox", checked: !!ed.usarMeta, onChange: (e) => setEd((p) => ({ ...p, usarMeta: e.target.checked })), style: { marginTop: 2 } }), "Usar " + nutriFmt(ed.kcalDia) + " kcal do plano como meta do dia do aluno"),
        aviso,
        h("div", { style: { display: "flex", gap: 8, marginTop: 10 } },
          h("button", { type: "button", onClick: () => { setEd(null); setMsg(""); setAdd(null); }, style: bt(false, { flex: 1 }) }, "Cancelar"),
          h("button", { type: "button", onClick: () => guardar(false), style: bt(false, { flex: 1 }) }, "Salvar rascunho")),
        h("button", { type: "button", onClick: () => guardar(true), style: bt(true, { width: "100%", marginTop: 8, height: 44 }) }, "Confirmar e liberar para o aluno")));
    }
    if (texto !== null) return h("div", null, titulo, h(NutriCard, { style: { padding: 14 } },
      h("div", { style: { fontSize: 12.5, color: "#475569", marginBottom: 8, lineHeight: 1.45 } }, "Cole ou digite o plano como o nutricionista passou, refeição por refeição, com as trocas. O app organiza para você conferir."),
      h("textarea", { value: texto, onChange: (e) => setTexto(e.target.value), rows: 8, placeholder: "Almoço: 4 col. sopa de arroz integral (ou 1 batata média), 1 concha de feijão, 120 g de frango grelhado (ou peixe), salada à vontade...", style: { ...inp, resize: "vertical" } }),
      aviso,
      h("div", { style: { display: "flex", gap: 8, marginTop: 8 } }, h("button", { type: "button", onClick: () => { setTexto(null); setMsg(""); }, style: bt(false, { flex: 1 }) }, "Cancelar"), h("button", { type: "button", onClick: lerTexto, style: bt(true, { flex: 1.3 }) }, "Organizar plano"))));
    if (!salvo) return h("div", null, titulo, entrada, h(NutriCard, { style: { padding: 14 } },
      h("div", { style: { fontSize: 12.5, color: "#475569", lineHeight: 1.5, marginBottom: 10 } }, "Suba a foto ou o PDF do plano que o nutricionista passou. O app monta cada refeição com as quantidades e as trocas permitidas, e você confere antes de liberar."),
      h("button", { type: "button", onClick: () => arqRef.current && arqRef.current.click(), style: bt(true, { width: "100%", height: 44 }) }, "Ler foto ou PDF do plano"),
      h("button", { type: "button", onClick: () => { setTexto(""); setMsg(""); }, style: bt(false, { width: "100%", marginTop: 8 }) }, "Digitar o plano"),
      aviso));
    const tiposCom = PLANO_TIPOS.filter(([k]) => (salvo.refeicoes[k] || []).length);
    return h("div", null, titulo, entrada, h(NutriCard, { style: { padding: 14 } },
      h("div", { style: { fontSize: 12.5, color: "#475569" } }, [salvo.nutri ? "Plano de " + salvo.nutri : "Plano do nutricionista", salvo.kcalDia ? nutriFmt(salvo.kcalDia) + " kcal por dia" : null, "atualizado " + nutriDataCurta(String(salvo.atualizadoEm || "").slice(0, 10))].filter(Boolean).join(" · ")),
      metasAt && metasAt.energia && nutriNum(metasAt.energia.metaFixa) && salvo.kcalDia && Math.round(nutriNum(metasAt.energia.metaFixa)) === Math.round(nutriNum(salvo.kcalDia)) ? h("div", { style: { fontSize: 11.5, color: "#15803d", fontWeight: 700, marginTop: 3 } }, "Meta do dia do aluno segue o plano") : null,
      h("button", { type: "button", onClick: () => setAberto(!aberto), style: { display: "flex", justifyContent: "space-between", width: "100%", background: "none", border: "none", borderTop: "1px solid #f1f5f9", marginTop: 10, padding: "10px 0 4px", fontSize: 12.5, fontWeight: 800, color: "#0f172a", cursor: "pointer", fontFamily: "inherit" } }, h("span", null, tiposCom.length + " " + (tiposCom.length === 1 ? "refeição" : "refeições")), h("span", { style: { color: "#64748b" } }, aberto ? "fechar ▴" : "ver ▾")),
      aberto && tiposCom.map(([k, l]) => h("div", { key: k, style: { padding: "6px 0", fontSize: 12.5, color: "#475569", lineHeight: 1.5 } }, h("b", { style: { color: "#0f172a" } }, nutriTipoNome(k) + ": "), salvo.refeicoes[k].map((i) => i.nome + (i.qtd ? " (" + i.qtd + ")" : "") + (i.subs && i.subs.length ? " ou " + i.subs.map((s) => s.nome).join(", ") : "")).join(" · "))),
      salvo.pendente && h("div", { style: { background: "#FFF7ED", border: "1.5px solid #FED7AA", borderRadius: 12, padding: "10px 12px", marginTop: 10 } },
        h("div", { style: { fontSize: 12.5, color: "#9A3412", lineHeight: 1.45 } }, h("b", null, "Enviado pelo aluno em " + nutriDataCurta(String(salvo.enviadoEm || salvo.atualizadoEm || "").slice(0, 10)) + "."), " Ele já está usando. Confira e aprove para salvar em definitivo."),
        h("div", { style: { display: "flex", gap: 8, marginTop: 8 } },
          h("button", { type: "button", onClick: aprovar, style: bt(true, { flex: 1.2 }) }, "Aprovar como está"),
          h("button", { type: "button", onClick: recusar, style: bt(false, { flex: 1, color: "#b91c1c" }) }, "Recusar"))),
      aviso,
      h("div", { style: { display: "flex", gap: 8, marginTop: 10 } },
        h("button", { type: "button", onClick: () => { setEd({ ...salvo, refeicoes: planoComIds(salvo.refeicoes), usarMeta: !!(metasAt && metasAt.energia && nutriNum(metasAt.energia.metaFixa) && Math.round(nutriNum(metasAt.energia.metaFixa)) === Math.round(nutriNum(salvo.kcalDia))) }); setTipoEd(primeiroTipo(salvo.refeicoes)); setMsg(""); }, style: bt(!salvo.pendente, { flex: 1 }) }, salvo.pendente ? "Conferir e corrigir" : "Editar"),
        h("button", { type: "button", onClick: () => arqRef.current && arqRef.current.click(), style: bt(false, { flex: 1 }) }, "Ler plano novo")),
      !salvo.liberado && h("button", { type: "button", onClick: async () => { const n = await planoSalvar(studentId, ownerId, (m) => ({ ...m, planoNutri: { ...m.planoNutri, liberado: true } })); if (n) { setSalvo(n.planoNutri); setMsg("Plano liberado para o aluno."); } }, style: bt(false, { width: "100%", marginTop: 8, color: "#15803d" }) }, "Liberar para o aluno"),
      h("button", { type: "button", onClick: remover, style: { display: "block", margin: "8px auto 0", background: "transparent", border: "none", color: "#94a3b8", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, "Remover plano")));
  };
  const NutriPlanosPendentes = ({ students, nav }) => {
    const [lista, setLista] = useState(null);
    const chave = (students || []).map((x) => x && x.id).join(",");
    useEffect(() => {
      let vivo = true;
      (async () => {
        try {
          const h = await nutriApi.headers();
          const r = await fetch(SUPA_URL + "/rest/v1/metas_alimentares?select=student_id,data", { headers: h });
          const rows = r.ok ? await r.json() : [];
          const ids = {};
          (rows || []).forEach((x) => { if (x.data && x.data.planoNutri && x.data.planoNutri.pendente) ids[x.student_id] = x.data.planoNutri.enviadoEm || ""; });
          if (vivo) setLista((students || []).filter((x) => x && ids[x.id] !== void 0).map((x) => ({ s: x, em: ids[x.id] })));
        } catch (e) {
        }
      })();
      return () => { vivo = false; };
    }, [chave]);
    if (!lista || !lista.length) return null;
    return React.createElement("div", { style: { background: "#FFF7ED", border: "1.5px solid #FED7AA", borderRadius: 14, padding: "12px 14px", marginBottom: 14 } },
      React.createElement("div", { style: { fontWeight: 800, fontSize: 14, color: "#0f172a" } }, lista.length + (lista.length === 1 ? " plano do nutricionista para conferir" : " planos do nutricionista para conferir")),
      React.createElement("div", { style: { fontSize: 11.5, color: "#9A3412", marginTop: 2 } }, "enviados pelos alunos e já em uso"),
      React.createElement("div", { style: { marginTop: 8 } }, lista.slice(0, 4).map((x) => React.createElement("button", { key: x.s.id, type: "button", onClick: () => nav("studentDetail", { studentId: x.s.id, initialTab: "alim" }), style: { display: "flex", justifyContent: "space-between", width: "100%", background: "transparent", border: "none", borderTop: "1px solid #fde2c8", padding: "6px 0", fontSize: 13, color: "#0f172a", cursor: "pointer", fontFamily: "inherit", textAlign: "left" } }, React.createElement("span", null, x.s.name, x.em ? React.createElement("span", { style: { display: "block", fontSize: 11.5, color: "#64748b" } }, "enviado em " + nutriDataCurta(String(x.em).slice(0, 10))) : null), React.createElement("span", { style: { color: "#C2410C", fontWeight: 800 } }, "Conferir ›")))));
  };
  const NutriMarmitasPainel = ({ studentId, ownerId }) => {
    const [lista, setLista] = useState(null);
    const [nova, setNova] = useState(null);
    const [msg, setMsg] = useState("");
    useEffect(() => {
      nutriApi.metas(studentId).then((m) => setLista(m && m.marmitas || [])).catch(() => setLista([]));
    }, [studentId]);
    const calcular = async () => {
      if (!nova || nova.texto.trim().length < 3) return setMsg("Descreva os itens com o peso, por exemplo: 150 g de frango grelhado, 180 g de batata-doce.");
      setMsg("");
      setNova((n) => ({ ...n, calculando: true }));
      try {
        const j = await nutriApi.analisar({ texto: nova.texto.trim(), tipo: "Almoço" });
        const itens = (j.itens || []).map((i) => ({ nome: i.nome || "Alimento", liquido: nutriEhBebida(i.nome), gramas: Math.round(nutriNum(i.gramas)), kcal: Math.round(nutriNum(i.kcal)), prot: Math.round(nutriNum(i.prot) * 10) / 10, carb: Math.round(nutriNum(i.carb) * 10) / 10, gord: Math.round(nutriNum(i.gord) * 10) / 10, fibra: Math.round(nutriNum(i.fibra) * 10) / 10 }));
        setNova((n) => ({ ...n, itens, calculando: false }));
        if (!itens.length) setMsg(j.observacao || "Não identifiquei os alimentos. Tente descrever de outro jeito.");
      } catch (e) {
        setNova((n) => ({ ...n, calculando: false }));
        setMsg(e && e.message || "Não consegui calcular agora.");
      }
    };
    const salvar = async () => {
      if (!nova.nome.trim()) return setMsg("Dê um nome para a marmita.");
      if (!nova.itens || !nova.itens.length) return setMsg("Calcule os itens antes de salvar.");
      const t = nutriSomar(nova.itens);
      const tot = {};
      Object.keys(t).forEach((k) => tot[k] = Math.round(t[k] * 10) / 10);
      tot.kcal = Math.round(tot.kcal);
      const l = await nutriApi.salvarMarmitas(studentId, ownerId, (x) => [...x, { id: nutriId(), nome: nova.nome.trim(), itens: nova.itens, totais: tot, usos: 0, criadoPor: "professor", criadoEm: new Date().toISOString() }]);
      if (!l) return setMsg("Não consegui salvar. Confira a conexão.");
      setLista(l);
      setNova(null);
      setMsg("Marmita salva. Ela já aparece para o aluno em Registrar refeição › Marmitas.");
    };
    const excluir = async (m) => {
      if (!window.confirm("Excluir a marmita " + m.nome + "?")) return;
      const l = await nutriApi.salvarMarmitas(studentId, ownerId, (x) => x.filter((y) => y.id !== m.id));
      if (l) setLista(l);
    };
    const inp = { width: "100%", boxSizing: "border-box", borderRadius: 10, border: "1.5px solid #e2e8f0", padding: "10px 12px", fontSize: 14, fontFamily: "inherit", marginBottom: 8 };
    return React.createElement("div", null,
      React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", margin: "16px 0 8px" } },
        React.createElement("div", { style: { fontWeight: 800, fontSize: 15 } }, "Marmitas do aluno"),
        !nova && React.createElement("button", { type: "button", onClick: () => {
          setNova({ nome: "", texto: "", itens: null });
          setMsg("");
        }, style: { background: "#FFF4EE", border: "1.5px solid #FED7AA", color: "#C2410C", borderRadius: 99, padding: "6px 12px", fontSize: 12.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, "+ Nova marmita")),
      nova && React.createElement(NutriCard, { style: { padding: 14, marginBottom: 10, border: "1.5px solid #FF5603" } },
        React.createElement("input", { value: nova.nome, onChange: (e) => setNova((n) => ({ ...n, nome: e.target.value })), placeholder: "Nome, ex.: Almoço do plano da nutri", style: inp }),
        React.createElement("textarea", { value: nova.texto, onChange: (e) => setNova((n) => ({ ...n, texto: e.target.value, itens: null })), rows: 3, placeholder: "Itens com o peso, como no plano: 150 g de frango grelhado, 180 g de batata-doce, 80 g de brócolis", style: { ...inp, resize: "vertical" } }),
        nova.itens && nova.itens.length > 0 && React.createElement("div", { style: { background: "#f8fafc", borderRadius: 10, padding: "8px 10px", marginBottom: 8 } }, nova.itens.map((i, ix) => React.createElement("div", { key: ix, style: { display: "flex", justifyContent: "space-between", gap: 8, fontSize: 12.5, padding: "4px 0" } }, React.createElement("span", null, i.nome, i.gramas ? " · " + i.gramas + " g" : ""), React.createElement("span", { style: { color: "#64748b", whiteSpace: "nowrap" } }, i.kcal + " kcal · " + nutriFmtG(i.prot) + " g prot"))), React.createElement("div", { style: { fontSize: 12.5, fontWeight: 800, marginTop: 4 } }, "Total: " + nutriFmt(nutriSomar(nova.itens).kcal) + " kcal · " + nutriFmtG(nutriSomar(nova.itens).prot) + " g proteína")),
        React.createElement("div", { style: { display: "flex", gap: 8 } },
          React.createElement("button", { type: "button", onClick: () => setNova(null), style: { flex: 1, height: 42, borderRadius: 21, border: "1.5px solid #e2e8f0", background: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, "Cancelar"),
          nova.itens && nova.itens.length ? React.createElement("button", { type: "button", onClick: salvar, style: { flex: 1.3, height: 42, borderRadius: 21, border: "none", background: "#FF5603", color: "#fff", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, "Salvar marmita") : React.createElement("button", { type: "button", onClick: calcular, disabled: nova.calculando, style: { flex: 1.3, height: 42, borderRadius: 21, border: "none", background: "#0f172a", color: "#fff", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, nova.calculando ? "Calculando..." : "Calcular macros"))),
      msg && React.createElement("div", { style: { fontSize: 12, color: /salva/.test(msg) ? "#15803d" : "#b91c1c", fontWeight: 700, margin: "0 0 8px" } }, msg),
      lista === null ? React.createElement(NutriCard, { style: { padding: 12, color: "#94a3b8", fontSize: 13 } }, "Carregando marmitas...") : !lista.length ? React.createElement(NutriCard, { style: { padding: 12, color: "#64748b", fontSize: 12.5, lineHeight: 1.5 } }, "Nenhuma marmita ainda. Monte a partir do plano da nutricionista ou deixe o aluno salvar as dele.") :
      lista.map((m) => React.createElement(NutriCard, { key: m.id, style: { padding: "10px 12px", marginBottom: 8 } },
        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" } }, React.createElement("b", { style: { fontSize: 13.5 } }, m.nome), React.createElement("span", { style: { fontSize: 11, color: "#94a3b8", whiteSpace: "nowrap" } }, (m.criadoPor === "professor" ? "você" : "aluno") + (m.usos ? " · usada " + m.usos + "x" : ""))),
        React.createElement("div", { style: { fontSize: 12, color: "#64748b", marginTop: 2 } }, (m.itens || []).map((i) => i.nome + (nutriNum(i.gramas) ? " " + Math.round(nutriNum(i.gramas)) + " g" : "")).join(" · ")),
        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", marginTop: 4 } }, React.createElement("span", { style: { fontSize: 12, fontWeight: 700, color: "#475569" } }, nutriFmt((m.totais || {}).kcal) + " kcal · " + nutriFmtG((m.totais || {}).prot) + " g proteína"), React.createElement("button", { type: "button", onClick: () => excluir(m), style: { background: "transparent", border: "none", color: "#94a3b8", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, "Excluir")))));
  };
  const NutriPainel = ({ st, assessments }) => {
    const [carregando, setCarregando] = useState(true);
    const [falhou, setFalhou] = useState(false);
    const [refeicoes, setRefeicoes] = useState([]);
    const [metas, setMetas] = useState(null);
    const [sel, setSel] = useState("prot");
    const [editando, setEditando] = useState(false);
    const [ownerId, setOwnerId] = useState(null);
    const [aberta, setAberta] = useState(null);
    const [antroLista, setAntroLista] = useState([]);
    const [ckSemana, setCkSemana] = useState([]);
    const [atSemana, setAtSemana] = useState([]);
    const [planoAberto, setPlanoAberto] = useState(false);
    const [cardapios, setCardapios] = useState(null);
    const [cardAberto, setCardAberto] = useState(null);
    const [diaAberto, setDiaAberto] = useState(null);
    const [selUlt, setSelUlt] = useState(null);
    const [apagandoUlt, setApagandoUlt] = useState(false);
    const apagarRegistros = async (refIds, atIds) => {
      const okR = refIds.length ? await nutriApagarVarios("refeicoes_registro", refIds) : [];
      const okA = atIds.length ? await nutriApagarVarios("gasto_atividades", atIds) : [];
      if (okR.length) setRefeicoes((p) => p.filter((r) => okR.indexOf(r.id) < 0));
      if (okA.length) setAtSemana((p) => p.filter((a) => okA.indexOf(a.id) < 0));
      return refIds.length + atIds.length - okR.length - okA.length;
    };
    const hoje = nutriHoje();
    const inicio = nutriDiaMais(hoje, -6);
    useEffect(() => {
      (async () => {
        setCarregando(true);
        const [lista, m2, uidProf, al, ck, at] = await Promise.all([nutriApi.listar(st.id, inicio, hoje), nutriApi.metas(st.id), nutriApi.usuarioId(), antroApi.listar(st.id), energiaApi.checkins(st.id, inicio, hoje), energiaApi.atividades(st.id, inicio, hoje)]);
        setAntroLista(al || []);
        setCkSemana(ck);
        setAtSemana(at);
        cardapioApi.listar(st.id).then((l) => setCardapios(l));
        setFalhou(lista === null);
        setRefeicoes(lista || []);
        setMetas(m2 || {});
        setOwnerId(uidProf);
        setCarregando(false);
      })();
    }, [st.id]);
    const pesoAval = (() => {
      const l = (assessments || []).filter((a) => a.studentId === st.id && a.aha && nutriNum(a.aha.weight)).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      return l.length ? nutriNum(l[0].aha.weight) : null;
    })();
    if (carregando) return /* @__PURE__ */ React.createElement(NutriCard, { style: { textAlign: "center", padding: 32, color: "#94a3b8" } }, "Carregando alimentação...");
    const alturaAval = (() => {
      const l = (assessments || []).filter((a) => a.studentId === st.id && a.aha && nutriNum(a.aha.height)).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      return l.length ? nutriNum(l[0].aha.height) : null;
    })();
    const med = antroMedidas(antroLista, (assessments || []).filter((a) => a.studentId === st.id), metas);
    const eBase = energiaBase(st, antroLista, med);
    const eExSemana = energiaExercicio(ckSemana, atSemana, eBase.peso);
    const eDiasTreino = Object.keys(eExSemana).filter((d) => eExSemana[d].kcal > 0);
    const eExMedio = eDiasTreino.length ? Math.round(eDiasTreino.reduce((s, d) => s + eExSemana[d].kcal, 0) / eDiasTreino.length) : 0;
    const ePlano = metas && metas.energia && metas.energia.objetivo ? metas.energia : null;
    if (planoAberto) {
      return /* @__PURE__ */ React.createElement(NutriCard, { style: { padding: 16 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 16, marginBottom: 4 } }, "Plano energético"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#94a3b8", marginBottom: 12 } }, "TMB da avaliação, rotina, exercício do dia e objetivo. O aluno vê a meta e quanto ainda pode consumir."), /* @__PURE__ */ React.createElement(
        EnergiaPlanoEditor,
        {
          base: eBase,
          metas,
          studentId: st.id,
          ownerId,
          exercicioMedio: eExMedio,
          onCancelar: () => setPlanoAberto(false),
          onSalvo: (m2) => {
            setMetas(m2);
            setPlanoAberto(false);
          }
        }
      ));
    }
    if (editando) {
      return /* @__PURE__ */ React.createElement(NutriCard, { style: { padding: 16 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 16, marginBottom: 4 } }, "Metas diárias"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#94a3b8", marginBottom: 12 } }, "O aluno também pode ajustar pelo app dele."), /* @__PURE__ */ React.createElement(
        NutriMetasEditor,
        {
          studentId: st.id,
          ownerId,
          metas,
          papel: "professor",
          pesoSugerido: med.peso,
          kcalRef: (function() {
            const r = energiaDia(ePlano, eBase, 0);
            return r && !r.semTmb ? r.meta : null;
          })(),
          objetivoPlano: ePlano && ePlano.objetivo,
          tmbRef: energiaTmb(eBase, ePlano && ePlano.fonte),
          onCancelar: () => setEditando(false),
          onSalvo: (m2) => {
            setMetas(m2);
            setEditando(false);
          }
        }
      ));
    }
    const m = metas || {};
    const dias = Array.from({ length: 7 }, (_, i) => nutriDiaMais(inicio, i));
    const porDia = {};
    dias.forEach((d) => {
      porDia[d] = { ...nutriZero(), n: 0 };
    });
    refeicoes.forEach((r) => {
      const d = porDia[r.date];
      if (!d) return;
      const t = r.totais || {};
      ["kcal", "prot", "carb", "gord", "fibra"].forEach((k) => {
        d[k] += nutriNum(t[k]);
      });
      d.n += 1;
    });
    const comRegistro = dias.filter((d) => porDia[d].n > 0);
    const completos = comRegistro.filter((d) => d !== hoje);
    const baseMedia = completos.length ? completos : comRegistro;
    const media = (k) => baseMedia.length ? Math.round(baseMedia.reduce((s, d) => s + porDia[d][k], 0) / baseMedia.length) : 0;
    const macroSel = NUTRI_MACROS.find((x) => x.k === sel);
    const metaSel = nutriNum(m[sel]);
    const maxSerie = Math.max(metaSel * 1.15, ...dias.map((d) => porDia[d][sel]), 1);
    const alturaGraf = 120;
    const bateuMeta = metaSel ? completos.filter((d) => porDia[d][sel] >= metaSel).length : 0;
    const ultimos = refeicoes.slice().sort((a, b) => ((b.date || "") + (b.hora || "")).localeCompare((a.date || "") + (a.hora || ""))).slice(0, 6);
    if (diaAberto) {
      return /* @__PURE__ */ React.createElement(NutriDiaDetalhe, { dia: diaAberto, dias, hoje, refeicoes, metas: m, peso: eBase.peso, e: energiaDia(ePlano, eBase, (eExSemana[diaAberto] || { kcal: 0 }).kcal), ex: eExSemana[diaAberto], onVoltar: () => setDiaAberto(null), onTrocar: setDiaAberto, onApagar: apagarRegistros });
    }
    const quem = m.atualizadoPor ? "Metas atualizadas " + (m.atualizadoPor === "aluno" ? "pelo aluno" : "por você") + " em " + nutriDataCurta(m.atualizadoEm) : "Metas ainda não definidas";
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(JornadaAdesao, { st, antroLista, metas, eBase, onAjustar: () => setPlanoAberto(true) }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#94a3b8" } }, "Últimos 7 dias · ", comRegistro.length, " de 7 com registro"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: m.atualizadoPor === "aluno" ? NUTRI_LARANJA_TXT : "#94a3b8", marginTop: 2 } }, quem)), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setPlanoAberto(true), style: { height: 36, padding: "0 14px", borderRadius: 10, border: "none", background: NUTRI_LARANJA, color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" } }, "Plano energético"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setEditando(true), style: { height: 36, padding: "0 14px", borderRadius: 10, border: "1.5px solid " + NUTRI_LARANJA, background: "transparent", color: NUTRI_LARANJA_TXT, fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" } }, "Ajustar metas"))), ePlano && /* @__PURE__ */ React.createElement(EnergiaSemana, { plano: ePlano, onDia: setDiaAberto, dias: dias.map((d) => {
      const ex = eExSemana[d] || { kcal: 0, itens: [] };
      return { date: d, hoje: d === hoje, consumido: Math.round(porDia[d].kcal), e: energiaDia(ePlano, eBase, ex.kcal), sessoes: ex.itens.length, semDuracao: ex.itens.filter((i) => i.semDuracao).length };
    }) }), !ePlano && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setPlanoAberto(true), style: { width: "100%", textAlign: "left", background: "#fff4ee", border: "1.5px solid #fed7aa", borderRadius: 14, padding: "12px 14px", marginBottom: 12, cursor: "pointer", fontFamily: "inherit" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 800, color: NUTRI_LARANJA_TXT } }, "Ativar plano energético"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b", marginTop: 2 } }, "Meta de calorias diária a partir da TMB da avaliação e do gasto dos treinos.")), falhou && /* @__PURE__ */ React.createElement(NutriCard, { style: { padding: 12, marginBottom: 10, color: "#dc2626", fontSize: 13 } }, "Não consegui carregar os registros. Confira se os SQLs do registro alimentar foram rodados."), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#94a3b8", marginBottom: 6 } }, "Média diária", completos.length ? " (dias completos)" : "", media("kcal") ? " · " + nutriFmt(media("kcal")) + " kcal" + (m.kcal ? " de " + nutriFmt(m.kcal) : "") : ""), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginBottom: 12 } }, NUTRI_MACROS.map((mc) => {
      const ativo = mc.k === sel;
      const md = media(mc.k);
      const mt = nutriNum(m[mc.k]);
      return /* @__PURE__ */ React.createElement("button", { key: mc.k, type: "button", onClick: () => setSel(mc.k), style: { textAlign: "left", borderRadius: 14, padding: 12, cursor: "pointer", fontFamily: "inherit", border: "1.5px solid " + (ativo ? NUTRI_ESCURO : "#e2e8f0"), background: ativo ? NUTRI_ESCURO : "#fff", color: ativo ? "#f8fafc" : "#0f172a" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: ativo ? "#cbd5e1" : "#64748b" } }, mc.nome), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 20, fontWeight: 800, margin: "2px 0 6px" } }, md, " g"), /* @__PURE__ */ React.createElement(NutriBarra, { valor: md, meta: mt || 0, cor: NUTRI_LARANJA, fundo: ativo ? "#334155" : "#f1f5f9", altura: 4 }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, marginTop: 5, color: ativo ? "#cbd5e1" : "#64748b" } }, mt ? "meta " + nutriFmt(mt) + " g" : "sem meta definida"));
    })), (function() {
      const mt = nutriMetaAgua(m, eBase.peso);
      const comAgua = dias.filter((d) => nutriAguaTotal(m, d, refeicoes) > 0);
      const base = comAgua.filter((d) => d !== hoje).length ? comAgua.filter((d) => d !== hoje) : comAgua;
      const med = base.length ? Math.round(base.reduce((s, d) => s + nutriAguaTotal(m, d, refeicoes), 0) / base.length) : 0;
      const contam = dias.filter((d) => d !== hoje && m.aguaDesde && d >= m.aguaDesde);
      const bateu = mt ? contam.filter((d) => nutriAguaTotal(m, d, refeicoes) >= mt).length : 0;
      const maxA = Math.max(mt, ...dias.map((d) => nutriAguaTotal(m, d, refeicoes)), 1);
      return React.createElement(NutriCard, { style: { padding: "12px 14px", marginBottom: 12 } },
        React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 } },
          React.createElement("div", null,
            React.createElement("div", { style: { fontSize: 12, color: "#64748b" } }, "Água e líquidos"),
            React.createElement("div", { style: { fontSize: 20, fontWeight: 800 } }, comAgua.length ? nutriFmtL(med) : "—", React.createElement("span", { style: { fontSize: 12, fontWeight: 600, color: "#64748b" } }, mt ? " de " + nutriFmtL(mt) + " por dia" : " por dia"))),
          React.createElement("div", { style: { fontSize: 11, color: "#94a3b8", textAlign: "right" } }, !mt ? "sem meta definida" : contam.length ? "bateu em " + bateu + " de " + contam.length : comAgua.length ? "dia em andamento" : "ainda sem registro")),
        React.createElement("div", { style: { display: "flex", alignItems: "flex-end", gap: 6, height: 34, marginTop: 8 } }, dias.map((d) => {
          const v = nutriAguaTotal(m, d, refeicoes);
          const ok = mt && v >= mt;
          return React.createElement("div", { key: d, onClick: () => setDiaAberto(d), style: { flex: 1, height: v ? Math.max(4, Math.round(v / maxA * 34)) : 4, background: !v ? "#e2e8f0" : d === hoje ? "#7DD3FC" : ok ? "#16A34A" : "#0284C7", borderRadius: "4px 4px 0 0", cursor: "pointer" } });
        })),
        React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 4 } }, dias.map((d) => React.createElement("span", { key: d, style: { flex: 1, textAlign: "center", fontSize: 10.5, color: "#94a3b8" } }, nutriDiaSemana(d)))));
    })(), /* @__PURE__ */ React.createElement(NutriCard, { style: { padding: 16, marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12, gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 15 } }, macroSel.nome, " por dia (g)"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#94a3b8", textAlign: "right" } }, metaSel ? "linha = meta · bateu em " + bateuMeta + " de " + completos.length : "defina a meta para ver a linha")), /* @__PURE__ */ React.createElement("div", { style: { position: "relative", height: alturaGraf + 20, display: "flex", alignItems: "flex-end", gap: 6, borderBottom: "1px solid #e2e8f0" } }, metaSel ? /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", left: 0, right: 0, bottom: Math.round(metaSel / maxSerie * alturaGraf), borderTop: "1.5px dashed " + NUTRI_ESCURO, zIndex: 1 } }) : null, dias.map((d) => {
      const v = porDia[d][sel];
      const ehHoje = d === hoje;
      const bateu = metaSel && v >= metaSel;
      const cor = !porDia[d].n ? "#e2e8f0" : ehHoje ? "#fdba74" : bateu ? NUTRI_LARANJA_TXT : NUTRI_LARANJA;
      const h = porDia[d].n ? Math.max(4, Math.round(v / maxSerie * alturaGraf)) : 4;
      return /* @__PURE__ */ React.createElement("div", { key: d, onClick: () => setDiaAberto(d), style: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", gap: 3, height: "100%", cursor: "pointer" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#64748b" } }, porDia[d].n ? Math.round(v) : "·"), /* @__PURE__ */ React.createElement("div", { style: { width: "100%", height: h, background: cor, borderRadius: "6px 6px 0 0" } }));
    })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 6 } }, dias.map((d) => /* @__PURE__ */ React.createElement("span", { key: d, style: { flex: 1, textAlign: "center", fontSize: 11, color: "#64748b" } }, nutriDiaSemana(d)))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#94a3b8", marginTop: 8 } }, "Hoje aparece mais claro porque o dia ainda não terminou. Toque num dia para ver o resumo completo.")), React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 } }, React.createElement("div", { style: { fontWeight: 800, fontSize: 15 } }, "Últimos registros"), ultimos.length > 0 && React.createElement("button", { type: "button", onClick: () => setSelUlt(selUlt ? null : {}), style: { height: 32, padding: "0 12px", borderRadius: 16, border: "1.5px solid " + (selUlt ? "#fecaca" : "#e2e8f0"), background: "#fff", color: selUlt ? "#dc2626" : NUTRI_ESCURO, fontWeight: 700, fontSize: 12, cursor: "pointer", fontFamily: "inherit" } }, selUlt ? "Cancelar" : "Selecionar")), ultimos.length === 0 ? /* @__PURE__ */ React.createElement(NutriCard, { style: { textAlign: "center", padding: 24, color: "#94a3b8", fontSize: 13 } }, "Nenhuma refeição registrada nos últimos 7 dias.") : ultimos.map((r) => {
      const t = r.totais || {};
      const aberto = !selUlt && aberta === r.id;
      const marcado = !!(selUlt && selUlt[r.id]);
      return /* @__PURE__ */ React.createElement(NutriCard, { key: r.id, onClick: () => selUlt ? setSelUlt((p) => ({ ...p, [r.id]: !p[r.id] })) : setAberta(aberto ? null : r.id), style: { padding: "12px 14px", marginBottom: 8, border: "1.5px solid " + (marcado ? "#fecaca" : "#e2e8f0"), background: marcado ? "#fef2f2" : "#fff" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 } }, selUlt && React.createElement(NutriCheck, { on: marcado }), /* @__PURE__ */ React.createElement("div", { style: { minWidth: 0, flex: 1 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 700, fontSize: 14 } }, (r.date === hoje ? "Hoje" : nutriDiaSemana(r.date) + " " + nutriDataCurta(r.date)) + " · " + nutriTipoNome(r.tipo)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#64748b" } }, "P " + nutriFmt(t.prot) + " · C " + nutriFmt(t.carb) + " · G " + nutriFmt(t.gord) + " · F " + nutriFmt(t.fibra) + " g · " + (r.origem === "foto" ? "por foto" : r.origem === "texto" ? "por descrição" : r.origem === "cardapio" ? "do cardápio" : "manual"))), /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 700, fontSize: 14, whiteSpace: "nowrap" } }, nutriFmt(t.kcal), " kcal")), aberto && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 10, borderTop: "1px solid #f1f5f9", paddingTop: 8 } }, (r.itens || []).map((i, idx) => /* @__PURE__ */ React.createElement("div", { key: idx, style: { display: "flex", justifyContent: "space-between", fontSize: 12, padding: "4px 0", gap: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { color: "#334155" } }, i.nome, nutriNum(i.gramas) ? " (" + nutriFmt(i.gramas) + " g)" : ""), /* @__PURE__ */ React.createElement("span", { style: { color: "#64748b", whiteSpace: "nowrap" } }, nutriFmt(i.kcal), " kcal · P ", nutriFmt(i.prot))))));
    }), selUlt && React.createElement(NutriSelBarra, { n: Object.keys(selUlt).filter((k) => selUlt[k]).length, apagando: apagandoUlt, onExcluir: async () => {
      const ids = Object.keys(selUlt).filter((k) => selUlt[k]);
      if (!ids.length || !window.confirm("Excluir " + ids.length + (ids.length === 1 ? " registro" : " registros") + "? Não dá para desfazer.")) return;
      setApagandoUlt(true);
      const falhas = await apagarRegistros(ids, []);
      setApagandoUlt(false);
      setSelUlt(null);
      if (falhas) alert(falhas + (falhas === 1 ? " registro não foi excluído." : " registros não foram excluídos.") + " Confira a conexão ou a permissão no Supabase.");
    } }), React.createElement(NutriPlanoPainel, { studentId: st.id, ownerId }), React.createElement(NutriMarmitasPainel, { studentId: st.id, ownerId }));
  };
  const pesoAluno = async (studentId) => {
    const [m, al, fm] = await Promise.all([nutriApi.metas(studentId), antroApi.listar(studentId), antroApi.fontesMedidas(studentId)]);
    const semAval = [];
    semAval.pesosReg = fm && fm.aval && fm.aval.pesosReg || [];
    const med = antroMedidas(al || [], semAval, m || {});
    return med.peso && med.peso.v || nutriNum(m && m.peso) || null;
  };
  const resumoAlimentar = async (st, ini, fim, assessments) => {
    const [lista, m, al, ck, at, fm] = await Promise.all([nutriApi.listar(st.id, ini, fim), nutriApi.metas(st.id), antroApi.listar(st.id), energiaApi.checkins(st.id, ini, fim), energiaApi.atividades(st.id, ini, fim), antroApi.fontesMedidas(st.id)]);
    const metas = m || {};
    const antro = al || [];
    const avalAluno = (assessments || []).filter((a) => a.studentId === st.id);
    const pesosReg = fm && fm.aval && fm.aval.pesosReg || [];
    avalAluno.pesosReg = pesosReg;
    const med = antroMedidas(antro, avalAluno, metas);
    const eBase = energiaBase(st, antro, med);
    const ex = energiaExercicio(ck || [], at || [], eBase.peso);
    const plano = metas.energia && metas.energia.objetivo ? metas.energia : null;
    const porDia = {};
    (lista || []).forEach((r) => {
      if (!r.date) return;
      if (!porDia[r.date]) porDia[r.date] = { kcal: 0, prot: 0 };
      porDia[r.date].kcal += nutriNum(r.totais && r.totais.kcal);
      porDia[r.date].prot += nutriNum(r.totais && r.totais.prot);
    });
    const dias = [];
    for (let d = ini; d <= fim; d = nutriDiaMais(d, 1)) dias.push(d);
    const reg = dias.filter((d) => porDia[d] && porDia[d].kcal > 0);
    const media = (l) => l.length ? Math.round(l.reduce((a, b) => a + b, 0) / l.length) : null;
    const defDia = (d) => {
      const e = energiaDia(plano, eBase, ex[d] ? ex[d].kcal : 0);
      return e && e.gasto ? e.gasto - porDia[d].kcal : null;
    };
    const defs = reg.map(defDia).filter((v) => v != null);
    const aguaMeta = nutriMetaAgua(metas, eBase.peso);
    const aguaDe = (d) => nutriAguaTotal(metas, d, lista);
    const comAgua = dias.filter((d) => aguaDe(d) > 0);
    const diasLista = dias.map((d) => ({ date: d, kcal: porDia[d] ? Math.round(porDia[d].kcal) : 0, prot: porDia[d] ? Math.round(porDia[d].prot) : 0, def: porDia[d] && porDia[d].kcal > 0 ? defDia(d) : null, agua: aguaDe(d) }));
    const pesos = antro.filter((r) => r.status !== "pendente" && antroNum(r.peso) && r.date && r.date <= fim).map((r) => ({ date: r.date, peso: r.peso }))
      .concat(pesosReg.filter((p) => p.date <= fim).map((p) => ({ date: p.date, peso: p.peso })))
      .concat(avalAluno.filter((a) => a.date && a.aha && antroNum(a.aha.weight) && a.date <= fim).map((a) => ({ date: a.date, peso: a.aha.weight })))
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const ult = pesos[pesos.length - 1], ant = pesos[pesos.length - 2];
    const pesoVar = ult && ant && ult.date >= ini ? Math.round((antroNum(ult.peso) - antroNum(ant.peso)) * 10) / 10 : null;
    return {
      dias: dias.length, registrados: reg.length, deficitMedio: media(defs),
      kcalMedia: media(reg.map((d) => porDia[d].kcal)), metaKcal: plano && plano.metaFixa ? nutriNum(plano.metaFixa) || null : null, objetivoBase: plano ? plano.objetivo : null,
      planoRefeicoes: metas.planoNutri && metas.planoNutri.liberado !== false && metas.planoNutri.refeicoes || null,
      metaDeficit: plano && plano.objetivo === "emagrecer" ? nutriNum(plano.ajuste) || null : null,
      protMedia: media(reg.map((d) => porDia[d].prot)), metaProt: nutriNum(metas.prot) || null,
      aguaMeta, aguaDiasMeta: aguaMeta ? dias.filter((d) => aguaDe(d) >= aguaMeta).length : 0, aguaReg: comAgua.length,
      aguaMedia: comAgua.length ? Math.round(comAgua.reduce((s, d) => s + aguaDe(d), 0) / comAgua.length) : null,
      objetivo: plano ? (plano.metaFixa ? "fixa" : plano.objetivo) : null, metaAjuste: plano ? nutriNum(plano.ajuste) || null : null, diasLista,
      peso: ult ? antroNum(ult.peso) : eBase.peso || null, pesoData: ult ? ult.date : null, pesosLista: pesos.slice(-8).map((p) => ({ date: p.date, peso: antroNum(p.peso) })), pesoVar, pesoAntesData: ant ? ant.date : null
    };
  };
  window.LongevusAlimentacao = { Painel: NutriPainel, PlanosPendentes: NutriPlanosPendentes, peso: pesoAluno, resumoAlimentar };
})();
