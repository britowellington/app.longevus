(function() {
  const { useState, useEffect, useRef } = React;
  const K = { tx: "#1C1812", sub: "#5C5046", bd: "#E6DED2", bg: "#FBF8F4", cor: "#B4552F", forte: "#8A3D20", claro: "#F8ECE4", ok: "#166534", okBg: "#E3F3E6" };
  const SERIF = "'Cormorant Garamond', Georgia, serif";
  const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"], DIAS_L = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];
  const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const MOD = { caminhada: "Caminhada", esteira: "Esteira", corrida: "Corrida", bike: "Bike", eliptico: "Elíptico", natacao: "Natação" };
  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const mais = (s, n) => {
    const d = /* @__PURE__ */ new Date(s + "T12:00:00");
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  const entre = (a, b) => Math.round((/* @__PURE__ */ new Date(b + "T12:00:00") - /* @__PURE__ */ new Date(a + "T12:00:00")) / 864e5);
  const ddmm = (s) => s.slice(8, 10) + "/" + s.slice(5, 7);
  const porExtenso = (s) => Number(s.slice(8, 10)) + " de " + MESES[Number(s.slice(5, 7)) - 1];
  const num = (v) => String(v).replace(".", ",");
  const lerNum = (t) => {
    const v = parseFloat(String(t == null ? "" : t).replace(",", "."));
    return isNaN(v) || v < 0 ? null : v;
  };
  const relogio = (s) => {
    s = Math.max(0, Math.round(s));
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s % 60).padStart(2, "0");
  };
  const fmtMin = (v) => v < 1 ? Math.round(v * 60) + " s" : v % 1 === 0 ? v + " min" : Math.floor(v) + " min " + Math.round(v % 1 * 60) + " s";
  const plural = (n, a, b) => n + " " + (n === 1 ? a : b);
  const totalSes = (x) => x.partes.reduce((a, p) => a + (p.reps || 1) * p.val, 0);
  const deslocW = (pausas, w) => w - 1 + (pausas || []).filter((x) => x.depois < w).reduce((a, x) => a + x.n, 0);
  const inicioSem = (pl, w) => mais(pl.dataInicio, deslocW(pl.periodizacao.pausas, w) * 7);
  const situacao = (pl, data) => {
    const N = pl.periodizacao.calendario.length;
    if (data < pl.dataInicio) return { fase: "antes", w: 1 };
    for (let w = N; w >= 1; w--) {
      const i = inicioSem(pl, w);
      if (data >= i) return data <= mais(i, 6) ? { fase: "semana", w } : w === N ? { fase: "fim", w: N } : { fase: "pausa", w, volta: inicioSem(pl, w + 1) };
    }
    return { fase: "antes", w: 1 };
  };
  const tarefas = (pl, w, regs2) => {
    const P = pl.periodizacao, seq = pl.divisao && pl.divisao.sequencia || [], out = [];
    let iF = 0;
    const acha = (id) => (regs2 || []).filter((r) => r.w === w && r.tarefa === id).pop() || null;
    const forca = (dia) => {
      const key = seq[iF], id = "F" + iF;
      iF++;
      if (!key) return;
      out.push({ id, tipo: "forca", key, dia, nome: (pl.nomesTreinos || {})[key] || key, reg: acha(id) });
    };
    P.dias.forEach((d, i) => {
      if (String(d).includes("F")) forca(i);
      (pl.aerobio && pl.aerobio.semanas[w] || []).filter((x) => x.dia === i).forEach((x) => out.push({ id: x.id, tipo: "aer", ses: x, dia: i, nome: MOD[x.mod], junto: String(d).includes("F"), reg: acha(x.id) }));
    });
    while (iF < seq.length) forca(null);
    return out;
  };
  const sugerida = (ts, dia) => ts.find((t) => !t.reg && t.dia === dia) || ts.find((t) => !t.reg && (t.dia === null || t.dia < dia)) || null;
  const etapas = (ses) => {
    const out = [], ps = ses.partes;
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i], b = ps[i + 1];
      if (a.reps > 1 && b && b.papel === "recupera" && b.reps === a.reps) {
        for (let k = 1; k <= a.reps; k++) out.push({ ...a, seg: a.val * 60, volta: k, de: a.reps }, { ...b, seg: b.val * 60, volta: k, de: a.reps });
        i++;
      } else for (let k = 1; k <= (a.reps || 1); k++) out.push({ ...a, seg: a.val * 60, ...a.reps > 1 ? { volta: k, de: a.reps } : {} });
    }
    return out;
  };
  const etapaEm = (es, t) => {
    let a = 0;
    for (let i = 0; i < es.length; i++) {
      if (t < a + es[i].seg) return { i, resta: a + es[i].seg - t, ini: a };
      a += es[i].seg;
    }
    return { i: es.length, resta: 0, ini: a };
  };
  const sentir = (esf) => {
    const n = Math.max(...String(esf || "").split(/\D+/).filter(Boolean).map(Number), 0);
    return n <= 3 ? "Bem fácil: dá para conversar à vontade" : n <= 5 ? "Dá para conversar em frases curtas" : n <= 7 ? "Só dá para falar poucas palavras" : "Quase não dá para falar";
  };
  const repsTopo = (r) => Math.max(0, ...String(r || "").split(/\D+/).filter(Boolean).map(Number));
  const usaPeso = (ex) => {
    if (!ex) return true;
    const x = ((ex.nome || "") + " " + (ex.material || "")).toLowerCase();
    if (/el[áa]stic|faixa|miniband/.test(x)) return false;
    if (ex.grupo === "Academia") return true;
    return (ex.grupo === "Equilíbrio" ? /halter/ : /halter|barra\b|anilha|kettlebell|medicine|carga|máquina|polia|leg press/).test(x);
  };
  const segDe = (r) => {
    const m = /^(\d+)\s*s(eg)?\.?$/.exec(String(r || ""));
    return m ? Number(m[1]) : 0;
  };
  const ultimaCarga = (regs2, exId, antesDe) => {
    let u = null;
    (regs2 || []).forEach((r) => {
      const c = r.cargas && r.cargas[exId];
      if (c && c.kg != null && (!antesDe || r.id !== antesDe) && (!u || r.date + r.at >= u.date + u.at)) u = { kg: c.kg, reps: c.reps, date: r.date, at: r.at };
    });
    return u;
  };
  const dicaCarga = (ult, reps, tipo) => {
    if (!ult) return "Comece com um peso que você controla bem.";
    const a = repsTopo(ult.reps), b = repsTopo(reps);
    if (tipo === "leve") return "Semana leve: use o mesmo peso ou menos.";
    if (a && b && b < a) return "Hoje são menos repetições: pode tentar um pouco mais.";
    if (a && b && b > a) return "Hoje são mais repetições: use um pouco menos.";
    return "Se a última série ficou fácil, pode subir um pouco.";
  };
  const resumoCiclo = (pl, regs2, ateW) => {
    const N = Math.min(ateW || pl.periodizacao.calendario.length, pl.periodizacao.calendario.length);
    let prev = 0, feitos = 0;
    for (let w = 1; w <= N; w++) tarefas(pl, w, regs2).forEach((t) => {
      prev++;
      if (t.reg) feitos++;
    });
    const ex = {};
    [...regs2 || []].sort((a, b) => (a.date + a.at).localeCompare(b.date + b.at)).forEach((r) => Object.keys(r.cargas || {}).forEach((id) => {
      const c = r.cargas[id];
      if (c.kg == null || c.kg === 0) return;
      const e = ex[id] || (ex[id] = { id, nome: c.nome, a: c.kg, repsA: c.reps, n: 0 });
      e.b = c.kg;
      e.repsB = c.reps;
      e.n++;
    }));
    return { prev, feitos, pct: prev ? Math.round(feitos / prev * 100) : 0, cargas: Object.values(ex).filter((e) => e.n > 1).sort((a, b) => b.n - a.n), dores: (regs2 || []).filter((r) => r.dor) };
  };
  let D = null;
  const CH = "longevus_registros_teste", TAB = "/rest/v1/periodizacao_consultoria";
  const cache = { ler() {
    try {
      return JSON.parse(localStorage.getItem(CH)) || {};
    } catch (e) {
      return {};
    }
  }, por(v) {
    try {
      localStorage.setItem(CH, JSON.stringify(v));
      return true;
    } catch (e) {
      return false;
    }
  } };
  const regs = {
    de: (id) => (cache.ler()[id] || {}).itens || [],
    // A lista do aparelho é gravada antes da rede: sem internet, o registro não se perde e sobe depois.
    async salvar(pl, itens, tirar) {
      const c = cache.ler(), e = c[pl.id] || {}, fora = [...e.fora || [], ...tirar ? [tirar] : []];
      c[pl.id] = { itens: itens.filter((x) => !fora.includes(x.id)), fora, pend: true, aluno: pl.studentId };
      cache.por(c);
      return regs.subir(pl.id);
    },
    async subir(id) {
      const e = cache.ler()[id];
      if (!e || !e.pend) return true;
      const foto = JSON.stringify(e);
      try {
        const { data: s } = await D.supa.auth.getSession();
        const dono = s && s.session && s.session.user && s.session.user.id;
        if (!dono) return false;
        const r = await fetch(D.SUPA_URL + TAB, { method: "POST", headers: { ...await D.authHeadersFn(), "Prefer": "resolution=merge-duplicates" }, body: JSON.stringify({ id: "reg_" + id, owner_id: dono, student_id: e.aluno, bloco_numero: 1, status: "teste", data: { regDe: id, itens: e.itens, fora: e.fora || [] }, updated_at: (/* @__PURE__ */ new Date()).toISOString() }) });
        if (!r.ok) return false;
        const c = cache.ler();
        if (c[id] && JSON.stringify(c[id]) === foto) {
          c[id].pend = false;
          cache.por(c);
        }
        return true;
      } catch (x) {
        return false;
      }
    },
    async carregar(ids) {
      try {
        const r = await fetch(D.SUPA_URL + TAB + "?status=eq.teste&select=data&id=in.(" + ids.map((x) => encodeURIComponent('"reg_' + x + '"')).join(",") + ")", { headers: await D.authHeadersFn() });
        if (!r.ok) return false;
        const lin = (await r.json()).map((x) => x.data).filter((d) => d && d.regDe), c = cache.ler();
        lin.forEach((d) => {
          const e = c[d.regDe];
          if (e && e.pend) {
            const fora = [.../* @__PURE__ */ new Set([...e.fora || [], ...d.fora || []])], meus = e.itens.map((x) => x.id);
            e.fora = fora;
            e.itens = [...(d.itens || []).filter((x) => !meus.includes(x.id)), ...e.itens].filter((x) => !fora.includes(x.id));
          } else c[d.regDe] = { itens: d.itens || [], fora: d.fora || [], pend: false, aluno: e && e.aluno };
        });
        cache.por(c);
        await Promise.all(ids.map((id) => regs.subir(id)));
        return true;
      } catch (x) {
        return false;
      }
    },
    async apagar(id) {
      const c = cache.ler();
      delete c[id];
      cache.por(c);
      try {
        const r = await fetch(D.SUPA_URL + TAB + "?id=eq." + encodeURIComponent("reg_" + id) + "&status=eq.teste", { method: "DELETE", headers: await D.authHeadersFn() });
        return r.ok;
      } catch (e) {
        return false;
      }
    }
  };
  const CR = "longevus_aluno_rascunho_teste";
  const rasc = { todos() {
    try {
      return JSON.parse(localStorage.getItem(CR)) || {};
    } catch (e) {
      return {};
    }
  }, get(k) {
    return rasc.todos()[k] || null;
  }, set(k, v) {
    const t = rasc.todos();
    if (v) t[k] = v;
    else delete t[k];
    try {
      localStorage.setItem(CR, JSON.stringify(t));
    } catch (e) {
    }
  } };
  let ac = null;
  const som = () => {
    try {
      const A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      ac = ac || new A();
      if (ac.state === "suspended") ac.resume();
      return ac;
    } catch (e) {
      return null;
    }
  };
  const bipe = (n) => {
    const a = som();
    if (a) try {
      for (let i = 0; i < n; i++) {
        const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * 0.3;
        o.type = "square";
        o.frequency.value = i === n - 1 ? 1500 : 1100;
        o.connect(g);
        g.connect(a.destination);
        g.gain.setValueAtTime(0.25, t);
        g.gain.exponentialRampToValueAtTime(1e-4, t + 0.24);
        o.start(t);
        o.stop(t + 0.26);
      }
    } catch (e) {
    }
    try {
      navigator.vibrate && navigator.vibrate(n > 1 ? [300, 120, 300] : 200);
    } catch (e) {
    }
  };
  const useBatida = (on) => {
    const [, f] = useState(0);
    useEffect(() => {
      if (!on) return;
      const t = setInterval(() => f((x) => x + 1), 250);
      return () => clearInterval(t);
    }, [on]);
  };
  const useTelaAcesa = (on) => useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let w = null, vivo = true;
    const pede = () => {
      if (document.visibilityState === "visible") navigator.wakeLock.request("screen").then((x) => {
        if (vivo) w = x;
        else x.release();
      }).catch(() => {
      });
    };
    pede();
    document.addEventListener("visibilitychange", pede);
    return () => {
      vivo = false;
      document.removeEventListener("visibilitychange", pede);
      if (w) w.release().catch(() => {
      });
    };
  }, [on]);
  const passou = (c) => c ? (c.acc || 0) + (c.ini ? (Date.now() - c.ini) / 1e3 : 0) : 0;
  const Caixa = ({ children, style }) => /* @__PURE__ */ React.createElement("section", { style: { background: "#fff", border: "1px solid " + K.bd, borderRadius: 16, padding: "14px 16px", ...style } }, children);
  const Btn = ({ children, sec, style, ...p }) => /* @__PURE__ */ React.createElement("button", { type: "button", ...p, style: { width: "100%", minHeight: sec ? 48 : 54, borderRadius: 14, border: sec ? "1.5px solid " + K.bd : "none", background: sec ? "#fff" : K.cor, color: sec ? K.tx : "#fff", fontFamily: "inherit", fontSize: sec ? 15 : 17, fontWeight: 800, padding: "0 14px", cursor: p.disabled ? "not-allowed" : "pointer", opacity: p.disabled ? 0.5 : 1, ...style } }, children);
  const Check = ({ t }) => /* @__PURE__ */ React.createElement("svg", { width: t || 18, height: t || 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "3", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M5 13l5 5 9-11" }));
  const Voltar = ({ onClick, t }) => /* @__PURE__ */ React.createElement("button", { type: "button", onClick, style: { minHeight: 44, padding: "0 14px 0 8px", border: "1px solid " + K.bd, borderRadius: 12, background: "#fff", color: K.tx, fontFamily: "inherit", fontSize: 15, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4, cursor: "pointer" } }, /* @__PURE__ */ React.createElement("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.4", strokeLinecap: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M15 5l-7 7 7 7" })), t || "Voltar");
  const Topo = ({ voltar, sobre, t, s, dir }) => /* @__PURE__ */ React.createElement("header", { style: { marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 } }, voltar ? /* @__PURE__ */ React.createElement(Voltar, { onClick: voltar }) : /* @__PURE__ */ React.createElement("span", null), dir), sobre && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, color: K.forte, marginTop: voltar ? 12 : 0 } }, sobre), /* @__PURE__ */ React.createElement("h1", { style: { margin: "2px 0 0", fontFamily: SERIF, fontSize: 34, lineHeight: 1.08, fontWeight: 600, color: K.tx } }, t), s && /* @__PURE__ */ React.createElement("p", { style: { margin: "6px 0 0", fontSize: 15, lineHeight: 1.45, color: K.sub } }, s));
  const Pe = ({ children }) => /* @__PURE__ */ React.createElement("div", { style: { position: "sticky", bottom: "var(--lvap-pe, 0px)", background: "linear-gradient(to top, " + K.bg + " 78%, rgba(251,248,244,0))", padding: "18px 0 14px", marginTop: "auto", zIndex: 4 } }, children);
  const Etiq = ({ children, verde }) => /* @__PURE__ */ React.createElement("span", { style: { background: verde ? "#DDF1EE" : K.claro, color: verde ? "#0F5F59" : K.forte, borderRadius: 8, padding: "4px 10px", fontSize: 14, fontWeight: 800 } }, children);
  const Opcao = ({ on, t, s, onClick }) => /* @__PURE__ */ React.createElement("button", { type: "button", "aria-pressed": on, onClick, style: { width: "100%", textAlign: "left", minHeight: 54, border: "2px solid " + (on ? K.cor : K.bd), background: on ? K.claro : "#fff", borderRadius: 14, padding: "10px 14px", marginBottom: 8, fontFamily: "inherit", color: K.tx, cursor: "pointer" } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 16 } }, t), s && /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 14, lineHeight: 1.4, color: K.sub, marginTop: 1 } }, s));
  const campo = { width: "100%", boxSizing: "border-box", minHeight: 48, border: "1.5px solid #D9CCC3", borderRadius: 11, padding: "0 12px", background: "#fff", color: K.tx, fontFamily: "inherit", fontSize: 17, fontWeight: 800 };
  const Campo = ({ t, ...p }) => /* @__PURE__ */ React.createElement("label", { style: { display: "flex", flexDirection: "column", gap: 5, fontSize: 14, fontWeight: 700, color: K.sub, minWidth: 0 } }, t, /* @__PURE__ */ React.createElement("input", { type: "text", inputMode: "decimal", autoComplete: "off", ...p, style: campo }));
  const AVISO = "Tontura, dor no peito ou falta de ar fora do normal: pare e peça ajuda.";
  const Semana = ({ pl, ano, outras, nome, hoje, itens, abrir, irPlano, irFeitos, comigo, prof, andando }) => {
    const st = situacao(pl, hoje), w = st.w, cal = pl.periodizacao.calendario, dia = Math.max(0, Math.min(6, entre(inicioSem(pl, w), hoje))), ts = tarefas(pl, w, itens), naSem = st.fase === "semana";
    const com = (t) => t.tipo === "forca" && !!comigo && comigo(t.key), sug = naSem ? sugerida(ts.filter((t) => !com(t)), dia) : null, comHoje = naSem && ts.some((t) => com(t) && t.dia === dia && !t.reg), atrasada = sug && sug.dia !== null && sug.dia < dia, feitas = ts.filter((t) => t.reg).length, feitoHoje = ts.some((t) => t.dia === dia && t.reg);
    const bl = (pl.blocosConfig || []).find((b) => b.key === "b" + w), tipo = bl && bl.tipo || cal[w - 1].tipo, c = ano && ano.anual.ciclos.find((x) => x.planoId === pl.id);
    const frase = { leve: "Semana leve, para o corpo se recuperar.", forte: "Semana forte. Durma e se alimente bem.", normal: null, teste: "Semana de teste." }[tipo];
    const desc = (t) => com(t) ? "com " + (prof || "seu personal") : t.tipo === "forca" ? plural((((pl.prescricao || {})["b" + w] || {})[t.key] || { principal: [] }).principal.length, "exercício", "exercícios") : (t.ses.un === "m" ? totalSes(t.ses) + " m" : fmtMin(totalSes(t.ses))) + ", " + t.ses.titulo.toLowerCase();
    const porDia = DIAS.map((_, i) => ts.filter((t) => t.dia === i)), soltas = ts.filter((t) => t.dia === null), outDe = (i) => (outras || []).filter((o) => o.dias.includes(i)), semDia = (outras || []).filter((o) => !o.dias.length), outHoje = outDe(dia);
    const linha = (t) => /* @__PURE__ */ React.createElement("button", { key: t.id, type: "button", disabled: !naSem || com(t), onClick: () => abrir(t), "aria-label": t.nome + (t.reg ? ", feito" : ""), style: { width: "100%", minWidth: 0, minHeight: 44, textAlign: "left", border: "none", background: "transparent", padding: 0, fontFamily: "inherit", color: K.tx, cursor: naSem ? "pointer" : "default", display: "flex", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { flex: 1, minWidth: 0 } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 15.5 } }, t.nome), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13.5, color: K.sub } }, " ", desc(t))), t.reg ? /* @__PURE__ */ React.createElement("span", { style: { width: 26, height: 26, borderRadius: 13, background: K.ok, color: "#fff", display: "grid", placeItems: "center", flexShrink: 0 } }, /* @__PURE__ */ React.createElement(Check, { t: 15 })) : naSem && !com(t) ? /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true", style: { color: K.cor, fontSize: 22, fontWeight: 700 } }, "›") : null);
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Topo, { sobre: naSem ? "Semana " + w + " de " + cal.length + (c ? ", " + c.nomeAluno.toLowerCase() : "") : c ? c.nomeAluno : pl.titulo, t: "Olá, " + nome, s: naSem ? frase : null }), st.fase === "antes" && /* @__PURE__ */ React.createElement(Caixa, { style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 18 } }, "Seu plano começa em ", porExtenso(pl.dataInicio)), /* @__PURE__ */ React.createElement("p", { style: { margin: "4px 0 0", fontSize: 15, color: K.sub } }, "Veja abaixo como vai ser a primeira semana.")), st.fase === "pausa" && /* @__PURE__ */ React.createElement(Caixa, { style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 18 } }, "Você está em pausa"), /* @__PURE__ */ React.createElement("p", { style: { margin: "4px 0 0", fontSize: 15, color: K.sub } }, "Os treinos voltam em ", porExtenso(st.volta), ", do ponto em que você parou.")), st.fase === "fim" && /* @__PURE__ */ React.createElement(Caixa, { style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 18 } }, "Você chegou ao fim desta etapa"), /* @__PURE__ */ React.createElement("p", { style: { margin: "4px 0 0", fontSize: 15, lineHeight: 1.45, color: K.sub } }, plural(itens.length, "treino registrado", "treinos registrados"), ". Seu professor vai montar a próxima.")), sug && /* @__PURE__ */ React.createElement("section", { style: { background: K.tx, color: "#fff", borderRadius: 20, padding: "16px 18px", marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, color: "#F2B79C" } }, atrasada ? "Ficou de " + DIAS_L[sug.dia] + ", ainda dá tempo" : sug.dia === null ? "Para fazer nesta semana" : "Hoje"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 25, lineHeight: 1.2, fontWeight: 800, marginTop: 2 } }, sug.nome), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, color: "#E6DED2", marginTop: 2 } }, desc(sug)), /* @__PURE__ */ React.createElement(Btn, { onClick: () => abrir(sug), style: { marginTop: 12 } }, (andando ? andando(sug) : rasc.get(pl.id + "|" + w + "|" + sug.id)) ? "Continuar" : "Começar")), naSem && !sug && /* @__PURE__ */ React.createElement(Caixa, { style: { marginBottom: 12, background: feitoHoje ? K.okBg : "#fff" } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 18 } }, feitas === ts.length && ts.length ? "Semana completa" : feitoHoje ? "Por hoje é só" : comHoje ? "Hoje tem treino com " + (prof || "seu personal") : outHoje.length ? "Hoje é dia de " + outHoje.map((o) => o.nome.toLowerCase()).join(" e ") : "Hoje é dia livre"), /* @__PURE__ */ React.createElement("p", { style: { margin: "3px 0 0", fontSize: 15, color: K.sub } }, feitas === ts.length && ts.length ? "Você fez tudo o que estava planejado." : comHoje ? "Ele conduz o treino com você." : (outHoje.length && !feitoHoje ? "" : "Descanse. ") + "O próximo treino já está marcado abaixo.")), st.fase !== "fim" && /* @__PURE__ */ React.createElement(Caixa, { style: { padding: "4px 14px", marginBottom: 12 } }, porDia.map((l, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", alignItems: "center", gap: 12, minHeight: 44, borderBottom: i < 6 || soltas.length ? "1px solid #F1EAE4" : "none" } }, /* @__PURE__ */ React.createElement("span", { style: { width: 40, flexShrink: 0, textAlign: "center", borderRadius: 9, padding: "5px 0", fontSize: 13.5, fontWeight: 800, background: naSem && i === dia ? K.cor : "transparent", color: naSem && i === dia ? "#fff" : K.sub } }, DIAS[i]), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 0 } }, l.map(linha), outDe(i).map((o) => /* @__PURE__ */ React.createElement("div", { key: o.id, style: { display: "flex", justifyContent: "space-between", gap: 8, padding: "6px 0", fontSize: 15.5 } }, /* @__PURE__ */ React.createElement("span", null, o.nome), o.hora && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, color: K.sub } }, o.hora.replace(/^0/, "").replace(":", "h").replace("h00", "h")))), !l.length && !outDe(i).length && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 15, color: K.sub } }, "Livre")))), soltas.map((t) => /* @__PURE__ */ React.createElement("div", { key: t.id, style: { display: "flex", gap: 12, alignItems: "center" } }, /* @__PURE__ */ React.createElement("span", { style: { width: 40 } }), linha(t)))), st.fase !== "fim" && semDia.length > 0 && /* @__PURE__ */ React.createElement("p", { style: { margin: "0 0 14px", fontSize: 15, lineHeight: 1.45, color: K.sub } }, "Também nesta semana: ", semDia.map((o) => o.nome.toLowerCase()).join(", ").replace(/, ([^,]*)$/, " e $1"), "."), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, paddingBottom: 16 } }, /* @__PURE__ */ React.createElement(Btn, { sec: true, onClick: irPlano }, "Meu plano"), /* @__PURE__ */ React.createElement(Btn, { sec: true, onClick: irFeitos }, "O que já fiz")));
  };
  const Midia = ({ ex }) => {
    const [falhou, setF] = useState(false);
    if (!ex) return null;
    const foto = ex.foto && !falhou;
    if (!foto && !ex.video) return null;
    return /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 12 } }, foto && /* @__PURE__ */ React.createElement("img", { src: ex.foto, alt: "Como fazer: " + ex.nome, loading: "lazy", onError: () => setF(true), style: { display: "block", width: "100%", height: 190, objectFit: "contain", background: "#fff", borderRadius: 12, border: "1px solid #F1EAE4" } }), ex.video && /* @__PURE__ */ React.createElement("a", { href: ex.video, target: "_blank", rel: "noopener noreferrer", style: { display: "inline-flex", alignItems: "center", minHeight: 44, color: K.forte, fontSize: 15, fontWeight: 800 } }, "Ver o vídeo"));
  };
  const Forca = ({ pl, w, t, bib, todos, chave, sair, concluir }) => {
    const tr = ((pl.prescricao || {})["b" + w] || {})[t.key] || { inicial: [], principal: [], final: [] }, bl = (pl.blocosConfig || []).find((b) => b.key === "b" + w) || {};
    const pr = tr.principal || [], nomeEx = (id) => (pl.nomesExercicios || {})[id] || bib[id] && bib[id].nome || "Exercício";
    const [d, setD] = useState(() => rasc.get(chave) || { ini: null, feitas: {}, kg: {}, parte: {}, aberto: 0, peso: {} });
    const [cr, setCr] = useState(null), tocou = useRef(null);
    const up = (o) => setD((a) => {
      const n = { ...a, ...o };
      rasc.set(chave, n);
      return n;
    });
    const nS = (it) => Math.max(1, parseInt(it.series, 10) || 1), feita = (i, s) => !!(d.feitas[i] || [])[s], qt = (i) => (d.feitas[i] || []).filter(Boolean).length;
    const total = pr.reduce((a, it) => a + nS(it), 0), feito = pr.reduce((a, it, i) => a + Math.min(nS(it), qt(i)), 0);
    useBatida(!!cr || !!d.ini);
    useTelaAcesa(!!d.ini);
    const marcar = (i, s, val) => {
      const f = [...d.feitas[i] || []];
      f[s] = val === void 0 ? !f[s] : val;
      const todas = { ...d.feitas, [i]: f }, n = f.filter(Boolean).length, fim = n >= nS(pr[i]);
      let aberto = d.aberto;
      const prox = fim ? pr.findIndex((x, k) => (todas[k] || []).filter(Boolean).length < nS(x)) : i;
      if (f[s] && fim) aberto = prox < 0 ? null : prox;
      up({ feitas: todas, aberto, ini: d.ini || Date.now() });
      const desc = parseInt(pr[i].descanso, 10);
      if (f[s] && desc > 0 && prox >= 0) {
        som();
        tocou.current = null;
        setCr({ tipo: "desc", fim: Date.now() + desc * 1e3, dur: desc, i: aberto });
      } else if (!f[s] || prox < 0) setCr(null);
    };
    const executar = (i, s) => {
      som();
      tocou.current = null;
      up({ ini: d.ini || Date.now() });
      setCr({ tipo: "prep", fim: Date.now() + 5e3, dur: 5, i, s, exec: segDe(pr[i].reps) });
    };
    useEffect(() => {
      if (!cr) return;
      const r = (cr.fim - Date.now()) / 1e3;
      if (r > 0) return;
      const marca = cr.tipo + cr.fim;
      if (tocou.current === marca) return;
      tocou.current = marca;
      if (cr.tipo === "prep") {
        bipe(1);
        setCr({ ...cr, tipo: "exec", fim: Date.now() + cr.exec * 1e3, dur: cr.exec });
      } else if (cr.tipo === "exec") {
        bipe(3);
        marcar(cr.i, cr.s, true);
      } else {
        bipe(2);
        setCr(null);
      }
    });
    const fechar = () => {
      const cargas = {}, series = {};
      pr.forEach((it, i) => {
        if (!qt(i)) return;
        const kg = lerNum(d.kg[i]);
        series[it.exId] = { feitas: qt(i), de: nS(it) };
        cargas[it.exId] = { nome: nomeEx(it.exId), kg, reps: it.reps, series: qt(i) };
      });
      concluir({ cargas, minutos: d.ini && Date.now() - d.ini < 108e5 ? Math.max(1, Math.round((Date.now() - d.ini) / 6e4)) : null, feitas: feito, total });
    };
    const parte = ({ id, tit, lista }) => {
      const ab = d.parte[id] === "aberta", ok = d.parte[id] === "feita";
      return !lista.length ? null : /* @__PURE__ */ React.createElement(Caixa, { style: { padding: "4px 16px", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("button", { type: "button", "aria-expanded": ab, onClick: () => up({ parte: { ...d.parte, [id]: ab ? ok ? "feita" : "" : "aberta" } }), style: { width: "100%", minHeight: 50, display: "flex", alignItems: "center", gap: 10, border: "none", background: "transparent", padding: 0, fontFamily: "inherit", color: K.tx, textAlign: "left", cursor: "pointer" } }, /* @__PURE__ */ React.createElement("span", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 16 } }, tit), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, color: K.sub } }, " ", plural(lista.length, "exercício", "exercícios"))), ok ? /* @__PURE__ */ React.createElement("span", { style: { color: K.ok } }, /* @__PURE__ */ React.createElement(Check, null)) : /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, fontWeight: 800, color: K.forte } }, ab ? "Fechar" : "Abrir")), ab && /* @__PURE__ */ React.createElement("div", { style: { paddingBottom: 12 } }, lista.map((it, k) => /* @__PURE__ */ React.createElement("div", { key: k, style: { borderTop: "1px solid #F1EAE4", paddingTop: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 8 } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 16 } }, nomeEx(it.exId)), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 15, color: K.sub, whiteSpace: "nowrap" } }, it.reps)), /* @__PURE__ */ React.createElement(Midia, { ex: bib[it.exId] }))), /* @__PURE__ */ React.createElement(Btn, { sec: true, onClick: () => up({ parte: { ...d.parte, [id]: "feita" }, ini: d.ini || Date.now() }) }, "Pronto, fiz")));
    };
    const resta = cr ? Math.max(0, Math.ceil((cr.fim - Date.now()) / 1e3)) : 0;
    return /* @__PURE__ */ React.createElement("div", { style: { flex: 1, display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement(Topo, { voltar: sair, sobre: (t.dia === null ? "" : DIAS_L[t.dia].charAt(0).toUpperCase() + DIAS_L[t.dia].slice(1) + ", ") + "semana " + w, t: t.nome, s: String(bl.desc || "").replace(/\.$/, " repetições."), dir: d.ini ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 16, fontWeight: 800, fontVariantNumeric: "tabular-nums" } }, relogio((Date.now() - d.ini) / 1e3)) : null }), parte({ id: "inicial", tit: "Aquecimento", lista: tr.inicial || [] }), pr.map((it, i) => {
      const n = nS(it), ok = qt(i) >= n, ab = d.aberto === i, u = ultimaCarga(todos, it.exId), tempo = segDe(it.reps), semPeso = tempo > 0 || /cada|\d\s*s\b/.test(it.reps), ex = bib[it.exId], pede = usaPeso(ex) || (d.peso || {})[i] || !!u || !!d.kg[i];
      if (!ab) return /* @__PURE__ */ React.createElement("button", { key: i, type: "button", onClick: () => up({ aberto: i }), style: { width: "100%", display: "flex", alignItems: "center", gap: 10, textAlign: "left", background: "#fff", border: "1px solid " + K.bd, borderRadius: 16, padding: "12px 16px", marginBottom: 10, minHeight: 62, fontFamily: "inherit", color: K.tx, cursor: "pointer" } }, /* @__PURE__ */ React.createElement("span", { style: { flex: 1, minWidth: 0 } }, /* @__PURE__ */ React.createElement("b", { style: { display: "block", fontSize: 16 } }, nomeEx(it.exId)), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, color: K.sub } }, plural(n, "série", "séries"), " de ", it.reps, qt(i) && !ok ? ", " + qt(i) + " feita" + (qt(i) > 1 ? "s" : "") : "")), ok ? /* @__PURE__ */ React.createElement("span", { style: { width: 28, height: 28, borderRadius: 14, background: K.ok, color: "#fff", display: "grid", placeItems: "center" } }, /* @__PURE__ */ React.createElement(Check, { t: 16 })) : lerNum(d.kg[i]) != null || u ? /* @__PURE__ */ React.createElement("b", { style: { fontSize: 15, color: K.forte, whiteSpace: "nowrap" } }, num(lerNum(d.kg[i]) != null ? lerNum(d.kg[i]) : u.kg), " kg") : null);
      return /* @__PURE__ */ React.createElement(Caixa, { key: i, style: { marginBottom: 10, border: "2px solid " + K.cor } }, /* @__PURE__ */ React.createElement("b", { style: { display: "block", fontSize: 19, lineHeight: 1.2 } }, nomeEx(it.exId)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 16, color: K.sub, margin: "3px 0 12px" } }, plural(n, "série", "séries"), " de ", it.reps, it.metodo ? ", método " + it.metodo : ""), /* @__PURE__ */ React.createElement(Midia, { ex }), !semPeso && !pede && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => up({ peso: { ...d.peso, [i]: true } }), style: { border: "none", background: "transparent", padding: 0, minHeight: 44, marginBottom: 4, color: K.forte, fontFamily: "inherit", fontSize: 15, fontWeight: 800, cursor: "pointer" } }, "Usei peso neste"), !semPeso && pede && /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, alignItems: "end" } }, /* @__PURE__ */ React.createElement(Campo, { t: "Peso de hoje (kg)", value: d.kg[i] || "", placeholder: u ? num(u.kg) : "", onChange: (e) => up({ kg: { ...d.kg, [i]: e.target.value.replace(/[^\d.,]/g, "").slice(0, 6) } }) }), u ? /* @__PURE__ */ React.createElement(Btn, { sec: true, onClick: () => up({ kg: { ...d.kg, [i]: num(u.kg) } }) }, "Repetir ", num(u.kg), " kg") : /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, lineHeight: 1.35, color: K.sub, paddingBottom: 4 } }, "Sem peso? Deixe em branco.")), /* @__PURE__ */ React.createElement("p", { style: { margin: "8px 0 0", fontSize: 14, lineHeight: 1.4, color: K.sub } }, u ? "Última vez: " + num(u.kg) + " kg, " + u.reps + ". " : "", dicaCarga(u, it.reps, bl.tipo))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, color: K.sub, marginBottom: 7 } }, tempo ? "Toque na série para o relógio contar" : "Terminou a série? Toque nela"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, Array.from({ length: n }, (_, s) => {
        const on = feita(i, s);
        return /* @__PURE__ */ React.createElement("button", { key: s, type: "button", "aria-pressed": on, "aria-label": "Série " + (s + 1) + (on ? ", feita" : ""), onClick: () => tempo && !on ? executar(i, s) : marcar(i, s), style: { flex: 1, minHeight: 52, borderRadius: 12, border: "1.5px solid " + (on ? K.cor : "#D9CCC3"), background: on ? K.cor : "#fff", color: on ? "#fff" : K.sub, fontFamily: "inherit", fontSize: 17, fontWeight: 800, display: "grid", placeItems: "center", cursor: "pointer" } }, on ? /* @__PURE__ */ React.createElement(Check, { t: 20 }) : s + 1);
      })), it.obs && !/^Exercício âncora/.test(it.obs) && /* @__PURE__ */ React.createElement("p", { style: { margin: "10px 0 0", fontSize: 14, lineHeight: 1.4, color: K.sub } }, it.obs));
    }), parte({ id: "final", tit: "Alongamento", lista: tr.final || [] }), /* @__PURE__ */ React.createElement("p", { style: { margin: "4px 0 0", fontSize: 14, lineHeight: 1.45, color: K.sub } }, AVISO), /* @__PURE__ */ React.createElement(Pe, null, cr && /* @__PURE__ */ React.createElement("div", { role: "timer", style: { display: "flex", alignItems: "center", gap: 12, background: K.tx, color: "#fff", borderRadius: 16, padding: "12px 14px 12px 18px", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, color: "#F2B79C" } }, cr.tipo === "desc" ? "Descanse" : cr.tipo === "prep" ? "Prepare-se" : "Segure firme"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 34, lineHeight: 1.05, fontWeight: 800, fontVariantNumeric: "tabular-nums" } }, relogio(resta))), cr.tipo === "desc" && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setCr({ ...cr, fim: cr.fim + 15e3 }), style: { minHeight: 46, padding: "0 12px", borderRadius: 12, border: "1.5px solid #5C5046", background: "transparent", color: "#fff", fontFamily: "inherit", fontSize: 15, fontWeight: 800, cursor: "pointer" } }, "+15 s"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setCr(null), style: { minHeight: 46, padding: "0 14px", borderRadius: 12, border: "none", background: "#fff", color: K.tx, fontFamily: "inherit", fontSize: 15, fontWeight: 800, cursor: "pointer" } }, cr.tipo === "desc" ? "Pular" : "Parar")), /* @__PURE__ */ React.createElement(Btn, { disabled: !feito, onClick: fechar }, feito >= total ? "Concluir treino" : feito ? "Concluir com " + feito + " de " + total + " séries" : "Marque as séries para concluir")));
  };
  const Guiado = ({ ses, w, t, quedas, chave, sair, concluir }) => {
    const es = etapas(ses), tot = es.reduce((a, e2) => a + e2.seg, 0), [c, setC] = useState(() => rasc.get(chave)), ant = useRef(null);
    const por = (x) => {
      setC(x);
      rasc.set(chave, x);
    }, t0 = Math.min(tot, passou(c)), e = etapaEm(es, t0), at = es[Math.min(e.i, es.length - 1)], prox = es[e.i + 1], acabou = !!c && e.i >= es.length, roda = !!(c && c.ini) && !acabou;
    useBatida(roda);
    useTelaAcesa(roda);
    useEffect(() => {
      if (roda && ant.current !== null && ant.current !== e.i) bipe(2);
      if (acabou && ant.current !== null && ant.current < es.length) {
        bipe(3);
      }
      ant.current = c ? e.i : null;
    }, [e.i, roda]);
    const dica = [ses.mod === "esteira" && quedas ? "Segure no apoio da esteira sempre que precisar." : "", AVISO].filter(Boolean).join(" ");
    return /* @__PURE__ */ React.createElement("div", { style: { flex: 1, display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement(Topo, { voltar: sair, sobre: DIAS_L[t.dia].charAt(0).toUpperCase() + DIAS_L[t.dia].slice(1) + ", semana " + w, t: t.nome, s: c ? null : ses.titulo + ", " + fmtMin(totalSes(ses)) + " no total." }), c ? /* @__PURE__ */ React.createElement("section", { style: { background: K.tx, color: "#fff", borderRadius: 20, padding: "20px 18px", textAlign: "center", marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800 } }, acabou ? "Terminou" : "Agora: " + at.nome.toLowerCase()), /* @__PURE__ */ React.createElement("div", { role: "timer", style: { fontSize: 76, lineHeight: 1.1, fontWeight: 800, fontVariantNumeric: "tabular-nums" } }, relogio(Math.ceil(e.resta))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, color: "#E6DED2", minHeight: 22 } }, acabou ? "Muito bem. Toque em concluir." : at.de ? "Volta " + at.volta + " de " + at.de : "Faltam " + relogio(Math.ceil(tot - t0)) + " no total"), /* @__PURE__ */ React.createElement("div", { "aria-hidden": "true", style: { display: "flex", gap: 3, marginTop: 16 } }, es.map((x, i) => /* @__PURE__ */ React.createElement("span", { key: i, style: { flex: x.seg, height: 10, borderRadius: 3, background: i < e.i ? x.papel === "principal" ? "#E98A62" : "#8FBFC2" : i === e.i ? "#fff" : "#5C5046" } })))) : null, c && !acabou && /* @__PURE__ */ React.createElement(Caixa, { style: { marginBottom: 12 } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 17 } }, sentir(at.esf)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, lineHeight: 1.45, color: K.sub, marginTop: 2 } }, "Esforço ", at.esf, " de 10", at.ref && at.ref !== "bem leve" ? ", " + at.ref : "", "."), prox && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, marginTop: 8, paddingTop: 8, borderTop: "1px solid #F1EAE4" } }, /* @__PURE__ */ React.createElement("span", { style: { color: K.sub } }, "Depois: "), /* @__PURE__ */ React.createElement("b", null, prox.nome.toLowerCase(), ", ", fmtMin(prox.seg / 60)))), !c && /* @__PURE__ */ React.createElement(Caixa, { style: { padding: "4px 16px", marginBottom: 12 } }, ses.partes.map((x, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { padding: "11px 0", borderBottom: i < ses.partes.length - 1 ? "1px solid #F1EAE4" : "none" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", gap: 10 } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 16 } }, x.nome), /* @__PURE__ */ React.createElement("b", { style: { fontSize: 16, whiteSpace: "nowrap" } }, x.reps > 1 ? x.reps + " × " : "", fmtMin(x.val))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, lineHeight: 1.4, color: K.sub, marginTop: 2 } }, sentir(x.esf), x.ref && x.ref !== "bem leve" ? ". " + x.ref.charAt(0).toUpperCase() + x.ref.slice(1) : "", ".")))), /* @__PURE__ */ React.createElement("p", { style: { margin: 0, fontSize: 14, lineHeight: 1.45, color: K.sub } }, dica), /* @__PURE__ */ React.createElement(Pe, null, !c ? /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Btn, { onClick: () => {
      som();
      por({ ini: Date.now(), acc: 0 });
    } }, "Começar"), /* @__PURE__ */ React.createElement(Btn, { sec: true, onClick: () => concluir({ minutos: null, semRelogio: true }), style: { marginTop: 9 } }, "Já fiz, só registrar")) : acabou ? /* @__PURE__ */ React.createElement(Btn, { onClick: () => concluir({ minutos: Math.round(tot / 60) }) }, "Concluir") : /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 } }, /* @__PURE__ */ React.createElement(Btn, { onClick: () => roda ? por({ ini: null, acc: passou(c) }) : (som(), por({ ini: Date.now(), acc: c.acc || 0 })), style: { gridColumn: "1 / -1" } }, roda ? "Pausar" : "Continuar"), /* @__PURE__ */ React.createElement(Btn, { sec: true, onClick: () => por({ ini: c.ini ? Date.now() : null, acc: e.ini + at.seg }) }, "Pular etapa"), /* @__PURE__ */ React.createElement(Btn, { sec: true, onClick: () => {
      por({ ini: null, acc: passou(c) });
      concluir({ minutos: Math.max(1, Math.round(t0 / 60)) });
    } }, "Encerrar"))));
  };
  const Nado = ({ ses, w, t, piscina, sair, concluir }) => {
    const ac2 = [...new Set(ses.partes.flatMap((x) => x.ac || []))], pis = (m) => plural(Math.round(m / piscina * 10) / 10, "piscina", "piscinas"), tot = totalSes(ses), pr = ses.partes.find((x) => x.papel === "principal");
    return /* @__PURE__ */ React.createElement("div", { style: { flex: 1, display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement(Topo, { voltar: sair, sobre: DIAS_L[t.dia].charAt(0).toUpperCase() + DIAS_L[t.dia].slice(1) + ", semana " + w, t: "Natação, " + tot + " m", s: "Leia antes de entrar na água. São " + pis(tot) + " de " + piscina + " m." }), ac2.length > 0 && /* @__PURE__ */ React.createElement(Caixa, { style: { display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10, padding: "12px 16px" } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 16 } }, "Leve para a piscina"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, ac2.map((x) => /* @__PURE__ */ React.createElement(Etiq, { key: x }, x)))), /* @__PURE__ */ React.createElement(Caixa, { style: { padding: "4px 16px", marginBottom: 10 } }, ses.partes.map((x, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { padding: "11px 0", borderBottom: i < ses.partes.length - 1 ? "1px solid #F1EAE4" : "none" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 16 } }, i + 1, ". ", x.nome), /* @__PURE__ */ React.createElement("b", { style: { fontSize: 16, whiteSpace: "nowrap" } }, x.reps > 1 ? x.reps + " × " : "", pis(x.val))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 6 } }, x.est && /* @__PURE__ */ React.createElement(Etiq, { verde: true }, x.est), (x.ac || []).map((y) => /* @__PURE__ */ React.createElement(Etiq, { key: y }, y)), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, color: K.sub } }, x.desc && x.reps > 1 ? "descanse " + x.desc + " s" : "sem parar", ", esforço ", x.esf))))), pr && /* @__PURE__ */ React.createElement(Caixa, { style: { padding: "12px 16px", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 16 } }, "Na ", pr.nome.toLowerCase().startsWith("teste") ? "hora do teste" : pr.nome.toLowerCase()), /* @__PURE__ */ React.createElement("p", { style: { margin: "3px 0 0", fontSize: 15, lineHeight: 1.45, color: K.sub } }, "Respiração no esforço ", pr.esf, " de 10, sem perder a técnica. Se perder, descanse mais.")), /* @__PURE__ */ React.createElement("p", { style: { margin: 0, fontSize: 14, lineHeight: 1.45, color: K.sub } }, AVISO), /* @__PURE__ */ React.createElement(Pe, null, /* @__PURE__ */ React.createElement(Btn, { onClick: () => concluir({ metros: tot, minutos: null, nado: true }) }, "Saí da água, registrar")));
  };
  const ESF = [["leve", "Leve", "Sobrou energia"], ["moderado", "Moderado", "Cansou, mas na medida"], ["intenso", "Intenso", "Foi no limite"]];
  const ComoFoi = ({ t, r, voltar, salvar, ocupado, erro, kcalDe }) => {
    const [f, setF] = useState({ esforco: null, dor: null, nivel: null, rel: false, kcal: "", fc: "", onde: "", minutos: r.minutos ? String(r.minutos) : "", metros: r.metros ? String(r.metros) : "" }), set = (o) => setF((a) => ({ ...a, ...o }));
    return /* @__PURE__ */ React.createElement("div", { style: { flex: 1, display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement(Topo, { voltar, sobre: t.nome, t: "Como foi?" }), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: r.nado ? "1fr 1fr" : "1fr", gap: 10, marginBottom: 16 } }, r.nado && /* @__PURE__ */ React.createElement(Campo, { t: "Metros nadados", value: f.metros, onChange: (e) => set({ metros: e.target.value.replace(/\D/g, "").slice(0, 5) }) }), /* @__PURE__ */ React.createElement(Campo, { t: "Tempo (minutos)", value: f.minutos, onChange: (e) => set({ minutos: e.target.value.replace(/\D/g, "").slice(0, 3) }) })), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 16, fontWeight: 800, marginBottom: 8 } }, "O esforço foi"), ESF.map(([id, n, s]) => /* @__PURE__ */ React.createElement(Opcao, { key: id, on: f.esforco === id, t: n, s, onClick: () => set({ esforco: id }) })), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 16, fontWeight: 800, margin: "10px 0 8px" } }, "Sentiu alguma dor?"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 } }, /* @__PURE__ */ React.createElement(Opcao, { on: f.dor === false, t: "Não", onClick: () => set({ dor: false, onde: "" }) }), /* @__PURE__ */ React.createElement(Opcao, { on: f.dor === true, t: "Sim", onClick: () => set({ dor: true }) })), f.dor && kcalDe && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 700, color: K.sub, marginBottom: 6 } }, "Quanto doeu?"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 } }, [["leve", "Leve"], ["moderada", "Média"], ["alta", "Forte"]].map(([id, n]) => /* @__PURE__ */ React.createElement(Opcao, { key: id, on: f.nivel === id, t: n, onClick: () => set({ nivel: id }) })))), f.dor && /* @__PURE__ */ React.createElement("label", { style: { display: "flex", flexDirection: "column", gap: 5, fontSize: 14, fontWeight: 700, color: K.sub } }, "Onde e em qual exercício?", /* @__PURE__ */ React.createElement("input", { type: "text", value: f.onde, maxLength: 120, onChange: (e) => set({ onde: e.target.value }), style: { ...campo, fontSize: 16 } })), kcalDe && /* @__PURE__ */ React.createElement(Caixa, { style: { marginTop: 14 } }, /* @__PURE__ */ React.createElement("b", { style: { fontSize: 16 } }, "Calorias"), /* @__PURE__ */ React.createElement("p", { style: { margin: "2px 0 10px", fontSize: 15, lineHeight: 1.45, color: K.sub } }, !lerNum(f.minutos) ? "Informe o tempo para calcular." : kcalDe(lerNum(f.minutos)) ? "Cerca de " + kcalDe(lerNum(f.minutos)) + " kcal, pela conta do app." : "Registre seu peso na aba Evolução para o app calcular."), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 } }, /* @__PURE__ */ React.createElement(Opcao, { on: !f.rel, t: "Usar a do app", onClick: () => set({ rel: false }) }), /* @__PURE__ */ React.createElement(Opcao, { on: f.rel, t: "Tenho relógio", onClick: () => set({ rel: true }) })), f.rel && /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: 4 } }, /* @__PURE__ */ React.createElement(Campo, { t: "Calorias ativas", value: f.kcal, onChange: (e) => set({ kcal: e.target.value.replace(/\D/g, "").slice(0, 4) }) }), /* @__PURE__ */ React.createElement(Campo, { t: "FC média, se tiver", value: f.fc, onChange: (e) => set({ fc: e.target.value.replace(/\D/g, "").slice(0, 3) }) }))), erro && /* @__PURE__ */ React.createElement("p", { role: "alert", style: { margin: "12px 0 0", fontSize: 15, fontWeight: 700, color: "#B91C1C" } }, erro), /* @__PURE__ */ React.createElement(Pe, null, /* @__PURE__ */ React.createElement(Btn, { disabled: !f.esforco || f.dor === null || ocupado || !!kcalDe && (!lerNum(f.minutos) || f.dor && !f.nivel || f.rel && !lerNum(f.kcal)), onClick: () => salvar({ ...kcalDe ? { nivel: f.dor ? f.nivel : "nenhuma", kcalRel: f.rel ? lerNum(f.kcal) : null, fc: f.rel ? lerNum(f.fc) : null } : {}, esforco: f.esforco, dor: f.dor ? f.onde.trim() || "Sem detalhe" : null, minutos: lerNum(f.minutos), ...r.nado ? { metros: lerNum(f.metros) } : {} }) }, ocupado ? "Salvando..." : "Salvar")));
  };
  const Parabens = ({ reg, t, seguinte, abrir, fim, feitas, de, naoSubiu }) => {
    const cs = Object.values(reg.cargas || {}).filter((c) => c.kg), l = [["Tempo", reg.minutos ? reg.minutos + " min" : null], ["Distância", reg.metros ? reg.metros + " m" : null], ["Séries", reg.feitas ? reg.feitas + " de " + reg.total : null], ["Esforço", (ESF.find((x) => x[0] === reg.esforco) || [])[1]], ["Calorias", reg.kcal ? (reg.relogio ? "" : "cerca de ") + reg.kcal + " kcal" : null]].filter((x) => x[1]);
    return /* @__PURE__ */ React.createElement("div", { style: { flex: 1, display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement("div", { style: { width: 64, height: 64, borderRadius: 32, background: K.ok, color: "#fff", display: "grid", placeItems: "center", margin: "22px 0 14px" } }, /* @__PURE__ */ React.createElement(Check, { t: 34 })), /* @__PURE__ */ React.createElement(Topo, { sobre: t.nome, t: "Muito bem!", s: feitas >= de ? "Você completou a semana." : "Você já fez " + feitas + " de " + de + " nesta semana." }), /* @__PURE__ */ React.createElement(Caixa, { style: { padding: "4px 16px", marginBottom: 12 } }, l.map(([a, b], i) => /* @__PURE__ */ React.createElement("div", { key: a, style: { display: "flex", justifyContent: "space-between", padding: "11px 0", fontSize: 16, borderBottom: i < l.length - 1 ? "1px solid #F1EAE4" : "none" } }, /* @__PURE__ */ React.createElement("span", { style: { color: K.sub } }, a), /* @__PURE__ */ React.createElement("b", null, b)))), cs.length > 0 && /* @__PURE__ */ React.createElement(Caixa, { style: { padding: "4px 16px", marginBottom: 12 } }, cs.map((c, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", justifyContent: "space-between", gap: 10, padding: "9px 0", fontSize: 15, borderBottom: i < cs.length - 1 ? "1px solid #F1EAE4" : "none" } }, /* @__PURE__ */ React.createElement("span", null, c.nome), /* @__PURE__ */ React.createElement("b", { style: { whiteSpace: "nowrap" } }, num(c.kg), " kg")))), reg.dor && /* @__PURE__ */ React.createElement(Caixa, { style: { marginBottom: 12, background: "#FEF3C7", border: "1px solid #F3DDA0", color: "#78350F", fontSize: 15, lineHeight: 1.45 } }, "A dor ficou anotada para o seu professor ver. Se for forte ou não passar, avise antes do próximo treino."), naoSubiu && /* @__PURE__ */ React.createElement("p", { role: "status", style: { margin: "0 0 12px", fontSize: 14, lineHeight: 1.45, color: K.sub } }, "Está guardado neste aparelho. Quando a internet voltar, o app envia."), /* @__PURE__ */ React.createElement(Pe, null, seguinte ? /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Btn, { onClick: () => abrir(seguinte) }, "Fazer agora: ", seguinte.nome.toLowerCase()), /* @__PURE__ */ React.createElement(Btn, { sec: true, onClick: fim, style: { marginTop: 9 } }, "Deixar para depois")) : /* @__PURE__ */ React.createElement(Btn, { onClick: fim }, "Ver minha semana")));
  };
  const FASE_ALUNO = [["Começar bem", "Aprender os movimentos e preparar o corpo."], ["Construir", "Fazer um pouco mais a cada semana."], ["Subir a intensidade", "Menos quantidade, mais esforço."], ["Firmar", "Manter o que você ganhou."]];
  const Plano = ({ pl, ano, hoje, voltar }) => {
    const cal = pl.periodizacao.calendario, mostraAno = ano && ano.anual.alunoVe !== false, et = [];
    if (mostraAno) {
      let a = 0;
      ano.anual.ciclos.forEach((c) => {
        const n = c.sem + (c.pausas || []).reduce((x, y) => x + y.n, 0), ini = mais(ano.anual.inicio, a * 7);
        a += n;
        et.push({ n: c.nomeAluno, s: c.fraseAluno, ini, fim: mais(ano.anual.inicio, a * 7 - 1) });
      });
    } else {
      const fs = [];
      cal.forEach((s) => {
        const u = fs[fs.length - 1];
        if (u && u.f === s.f) u.b = s.w;
        else fs.push({ f: s.f, a: s.w, b: s.w });
      });
      fs.forEach((x) => et.push({ n: FASE_ALUNO[x.f][0], s: FASE_ALUNO[x.f][1], ini: inicioSem(pl, x.a), fim: mais(inicioSem(pl, x.b), 6) }));
    }
    const fimT = et[et.length - 1].fim, iA = et.findIndex((x) => hoje >= x.ini && hoje <= x.fim), av = mostraAno && iA >= 0 ? et[iA].fim : mais(inicioSem(pl, cal.length), 6);
    const mes = (s) => MESES[Number(s.slice(5, 7)) - 1], per = (x) => mes(x.ini) === mes(x.fim) ? mes(x.ini).charAt(0).toUpperCase() + mes(x.ini).slice(1) : "De " + mes(x.ini) + " a " + mes(x.fim);
    return /* @__PURE__ */ React.createElement("div", { style: { flex: 1, display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement(Topo, { voltar, t: mostraAno ? "Seu ano de treino" : "Seu plano", s: "O caminho que preparamos até " + mes(fimT) + " de " + fimT.slice(0, 4) + "." }), /* @__PURE__ */ React.createElement(Caixa, { style: { padding: "20px 18px 4px", marginBottom: 14 } }, et.map((x, i) => {
      const on = i === iA, ja = hoje > x.fim, ult = i === et.length - 1;
      return /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", gap: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", width: 24 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 24, height: 24, boxSizing: "border-box", borderRadius: 12, background: on || ja ? K.cor : "#fff", border: "3px solid " + (on || ja ? K.cor : "#D9CCC3"), color: "#fff", display: "grid", placeItems: "center" } }, ja && /* @__PURE__ */ React.createElement(Check, { t: 13 })), !ult && /* @__PURE__ */ React.createElement("span", { style: { width: 3, flex: 1, background: ja ? K.cor : K.bd, marginTop: 4 } })), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, paddingBottom: 18 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800 } }, x.n), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, color: K.forte, marginTop: 1 } }, on ? "Você está aqui, até " + porExtenso(x.fim) : per(x)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, lineHeight: 1.45, color: K.sub, marginTop: 2 } }, x.s)));
    })), /* @__PURE__ */ React.createElement(Caixa, null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, color: K.forte } }, "Sua próxima avaliação"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 19, fontWeight: 800, marginTop: 2 } }, "Semana de ", porExtenso(mais(av, -6))), /* @__PURE__ */ React.createElement("p", { style: { margin: "4px 0 0", fontSize: 15, lineHeight: 1.45, color: K.sub } }, "Vamos comparar com o começo e preparar a próxima etapa.")), /* @__PURE__ */ React.createElement(Pe, null, /* @__PURE__ */ React.createElement(Btn, { onClick: voltar }, "Ver minha semana")));
  };
  const Feitos = ({ itens, voltar }) => {
    const l = [...itens].sort((a, b) => (b.date + b.at).localeCompare(a.date + a.at)), [ab, setAb] = useState(null);
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(Topo, { voltar, t: "O que já fiz", s: l.length ? plural(l.length, "treino registrado", "treinos registrados") + "." : "Seus treinos concluídos aparecem aqui." }), l.map((r) => {
      const cs = Object.values(r.cargas || {}), on = ab === r.id;
      return /* @__PURE__ */ React.createElement(Caixa, { key: r.id, style: { padding: "0 16px", marginBottom: 9 } }, /* @__PURE__ */ React.createElement("button", { type: "button", "aria-expanded": on, disabled: !cs.length, onClick: () => setAb(on ? null : r.id), style: { width: "100%", minHeight: 62, display: "flex", alignItems: "center", gap: 10, border: "none", background: "transparent", padding: "8px 0", fontFamily: "inherit", color: K.tx, textAlign: "left", cursor: cs.length ? "pointer" : "default" } }, /* @__PURE__ */ React.createElement("span", { style: { flex: 1, minWidth: 0 } }, /* @__PURE__ */ React.createElement("b", { style: { display: "block", fontSize: 16 } }, r.nome), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, color: K.sub } }, [ddmm(r.date), r.minutos ? r.minutos + " min" : "", r.metros ? r.metros + " m" : "", (ESF.find((x) => x[0] === r.esforco) || [])[1]].filter(Boolean).join(", "))), cs.length > 0 && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, fontWeight: 800, color: K.forte } }, on ? "Fechar" : "Ver")), on && /* @__PURE__ */ React.createElement("div", { style: { paddingBottom: 8 } }, cs.map((c, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", justifyContent: "space-between", gap: 10, padding: "8px 0", borderTop: "1px solid #F1EAE4", fontSize: 15 } }, /* @__PURE__ */ React.createElement("span", null, c.nome, /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 13.5, color: K.sub } }, c.series, " × ", c.reps)), /* @__PURE__ */ React.createElement("b", { style: { whiteSpace: "nowrap" } }, c.kg ? num(c.kg) + " kg" : "sem peso")))));
    }));
  };
  const App = ({ plano, ano, programs, bib, nome, onSair }) => {
    const irmaos = ano ? ano.anual.ciclos.map((c) => c.planoId).filter(Boolean) : [plano.id];
    const [v, setV] = useState(0), [tela, setTela] = useState({ t: "semana" }), [ocup, setOcup] = useState(false), [erro, setErro] = useState(""), cx = useRef(null);
    const hj = iso(/* @__PURE__ */ new Date()), detal = irmaos.map((id) => programs.find((p) => p.id === id)).filter(Boolean).sort((a, b) => a.dataInicio.localeCompare(b.dataInicio));
    const [dia, setDia] = useState(() => hj < detal[0].dataInicio ? detal[0].dataInicio : hj);
    const pl = [...detal].reverse().find((p) => dia >= p.dataInicio) || detal[0], itens = regs.de(pl.id), todos = irmaos.flatMap((id) => regs.de(id));
    useEffect(() => {
      if (document.getElementById("lvap-fontes")) return;
      const l = document.createElement("link");
      l.id = "lvap-fontes";
      l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=Manrope:wght@400;500;600;700;800&display=swap";
      document.head.appendChild(l);
    }, []);
    useEffect(() => {
      let vivo = true;
      regs.carregar(irmaos).then(() => vivo && setV((x) => x + 1));
      const ov = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        vivo = false;
        document.body.style.overflow = ov;
      };
    }, []);
    const ir = (x) => {
      setErro("");
      setTela(x);
      if (cx.current) cx.current.scrollTop = 0;
    };
    const w = tela.w || situacao(pl, dia).w, abrir = (t) => {
      const ww = situacao(pl, dia).w;
      ir(t.reg ? { t: "feito", tarefa: t, reg: t.reg, w: ww, revendo: true } : { t: "treino", tarefa: t, w: ww });
    }, chave = tela.tarefa ? pl.id + "|" + w + "|" + tela.tarefa.id : "";
    const salvar = async (x) => {
      setOcup(true);
      const tf2 = tela.tarefa, { semRelogio, nado, ...r } = tela.r, reg = { id: "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), w, tarefa: tf2.id, tipo: tf2.tipo, nome: tf2.nome, ...tf2.tipo === "forca" ? { key: tf2.key } : { mod: tf2.ses.mod }, date: dia, at: (/* @__PURE__ */ new Date()).toISOString(), ...r, ...x };
      const lista = [...regs.de(pl.id), reg];
      const ok = await regs.salvar(pl, lista);
      setOcup(false);
      if (!regs.de(pl.id).some((y) => y.id === reg.id)) return setErro("Não consegui guardar. Libere espaço no aparelho e toque de novo.");
      rasc.set(chave, null);
      setV(v + 1);
      ir({ t: "feito", tarefa: tf2, reg, w, naoSubiu: !ok });
    };
    const sem = () => ir({ t: "semana" }), sim = { minHeight: 40, minWidth: 44, border: "1px solid #94a3b8", borderRadius: 9, background: "transparent", color: "#fff", fontFamily: "inherit", fontSize: 18, fontWeight: 700, cursor: "pointer" };
    let corpo;
    const tf = tela.tarefa;
    if (tela.t === "treino") {
      const p = { w, t: tf, chave, sair: sem, concluir: (r) => ir({ t: "como", tarefa: tf, w, r }) };
      corpo = tf.tipo === "forca" ? /* @__PURE__ */ React.createElement(Forca, { key: chave, pl, bib, todos, ...p }) : tf.ses.mod === "natacao" ? /* @__PURE__ */ React.createElement(Nado, { ses: tf.ses, piscina: pl.periodizacao.piscina || 25, ...p }) : /* @__PURE__ */ React.createElement(Guiado, { key: chave, ses: tf.ses, quedas: pl.periodizacao.quedas, ...p });
    } else if (tela.t === "como") corpo = /* @__PURE__ */ React.createElement(ComoFoi, { t: tf, r: tela.r, ocupado: ocup, erro, voltar: () => ir({ t: "treino", tarefa: tf, w }), salvar });
    else if (tela.t === "feito") {
      const ts = tarefas(pl, w, itens), i = ts.findIndex((x) => x.id === tf.id);
      corpo = /* @__PURE__ */ React.createElement(Parabens, { reg: tela.reg, t: tf, naoSubiu: tela.naoSubiu, feitas: ts.filter((x) => x.reg).length, de: ts.length, seguinte: tela.revendo ? null : ts.slice(i + 1).find((x) => x.dia === tf.dia && !x.reg) || null, abrir, fim: sem });
    } else if (tela.t === "plano") corpo = /* @__PURE__ */ React.createElement(Plano, { pl, ano, hoje: dia, voltar: sem });
    else if (tela.t === "feitos") corpo = /* @__PURE__ */ React.createElement(Feitos, { itens: todos, voltar: sem });
    else corpo = /* @__PURE__ */ React.createElement(Semana, { pl, outras: (ano || pl).outras, ano: ano && ano.anual.alunoVe !== false ? ano : null, nome, hoje: dia, itens, abrir, irPlano: () => ir({ t: "plano" }), irFeitos: () => ir({ t: "feitos" }) });
    const dsem = ((/* @__PURE__ */ new Date(dia + "T12:00:00")).getDay() + 6) % 7, livre = tela.t === "semana" || tela.t === "plano";
    return /* @__PURE__ */ React.createElement("div", { role: "dialog", "aria-label": "App do aluno, teste", style: { position: "fixed", inset: 0, zIndex: 2147483640, background: K.bg, display: "flex", flexDirection: "column", fontFamily: "Manrope, system-ui, -apple-system, sans-serif", color: K.tx } }, /* @__PURE__ */ React.createElement("div", { style: { background: "#334155", color: "#fff", padding: "6px 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { maxWidth: 480, margin: "0 auto", display: "flex", alignItems: "center", gap: 8 } }, livre ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": "Dia anterior", onClick: () => setDia(mais(dia, -1)), style: sim }, "‹"), /* @__PURE__ */ React.createElement("span", { style: { flex: 1, textAlign: "center", fontSize: 13, lineHeight: 1.25 } }, "Teste: simulando", /* @__PURE__ */ React.createElement("br", null), /* @__PURE__ */ React.createElement("b", null, DIAS[dsem].toLowerCase(), ", ", ddmm(dia))), /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": "Próximo dia", onClick: () => setDia(mais(dia, 1)), style: sim }, "›"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setDia(mais(dia, 7)), style: { ...sim, fontSize: 13, padding: "0 9px" } }, "+1 sem.")) : /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 13 } }, "Teste: vendo como o aluno"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onSair, style: { ...sim, background: "#fff", color: "#0f172a", fontSize: 13, padding: "0 12px" } }, "Sair"))), /* @__PURE__ */ React.createElement("div", { ref: cx, style: { flex: 1, minHeight: 0, overflowY: "auto" } }, /* @__PURE__ */ React.createElement("div", { style: { maxWidth: 480, minHeight: "100%", margin: "0 auto", padding: "16px 16px 0", boxSizing: "border-box", display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, display: "flex", flexDirection: "column" } }, corpo))));
  };
  const MARGEM = { display: "flex", flexDirection: "column", fontFamily: "Manrope, system-ui, -apple-system, sans-serif", color: K.tx, "--lvap-pe": "calc(66px + env(safe-area-inset-bottom))" };
  const ESF_N = { leve: 1, moderado: 3, intenso: 5 }, N_ESF = { 1: "leve", 2: "leve", 3: "moderado", 4: "intenso", 5: "intenso" };
  const MET = { caminhada: [2.8, 3.5, 4.3, 5], esteira: [3, 4, 5.5, 7], bike: [3.5, 5, 6.8, 8], eliptico: [4, 5, 6, 7.5], corrida: [3.5, 7, 8.3, 9.8], natacao: [4.5, 5.8, 7, 8.3] };
  const nivelEsf = (e) => {
    const n = repsTopo(e);
    return n <= 3 ? 0 : n <= 5 ? 1 : n <= 6 ? 2 : 3;
  };
  const gasto = (ses, minutos, peso) => {
    const t = MET[ses.mod] || MET.caminhada;
    let a = 0, b = 0;
    ses.partes.forEach((p) => {
      const q = (p.reps || 1) * p.val;
      a += q * (t[nivelEsf(p.esf)] - 1);
      b += q;
    });
    const kg = b && minutos ? a / b * minutos / 60 : 0;
    return { kg: Math.round(kg * 1e3) / 1e3, kcal: peso ? Math.round(kg * peso) : null };
  };
  const regsDe = (pl, sessoes, cks) => {
    const seq = pl.divisao && pl.divisao.sequencia || [], out = [], usados = {}, l = (sessoes || []).filter((s) => s && s.programId === pl.id).sort((a, b) => String(a.date + (a.createdAt || "")).localeCompare(String(b.date + (b.createdAt || ""))));
    l.forEach((s, n) => {
      if (s.lvp) {
        out.push({ id: "s" + n, w: s.lvp.w, tarefa: s.lvp.t, tipo: "aer", mod: s.cardioErgo, nome: MOD[s.cardioErgo] || "Aeróbio", date: s.date, at: s.createdAt || "", minutos: s.cardioMin || null, metros: s.lvp.m || null, esforco: s.lvp.esforco || null, dor: s.lvp.dor && s.lvp.dor !== "nenhuma" ? s.lvp.onde || "dor " + s.lvp.dor : null, kcal: s.cardioKcal || null, relogio: s.cardioKcalFonte === "relogio", cargas: {} });
        return;
      }
      const m = /^b(\d+)$/.exec(s.blocoKey || "");
      if (!m || !s.treinoKey || s.source === "atividade_extra" || s.source === "cardio_separado") return;
      const w = Number(m[1]), u = usados[w] = usados[w] || {}, i = seq.findIndex((k, j) => k === s.treinoKey && !u[j]);
      if (i < 0) return;
      u[i] = true;
      const ck = (cks || []).find((c) => c.date === s.date && c.treinoKey === s.treinoKey) || (s.source === "professor_presencial" ? (cks || []).find((c) => c.date === s.date && c.source === "professor_presencial") : null) || {}, cargas = {};
      Object.values(s.cargas || {}).forEach((c) => {
        if (c && c.exId) {
          const e = (s.exercicios || []).find((x) => x && x.exId === c.exId) || {};
          cargas[c.exId] = { nome: c.nome, kg: lerNum(String(c.carga).replace(/[^\d.,]/g, "")), reps: e.reps || "", series: e.series || "" };
        }
      });
      out.push({ id: "s" + n, w, tarefa: "F" + i, tipo: "forca", key: s.treinoKey, nome: (pl.nomesTreinos || {})[s.treinoKey] || s.treinoKey, date: s.date, at: s.createdAt || "", minutos: lerNum(ck.duracao) || s.duracaoMin || null, feitas: s.completedEx || null, total: s.totalEx || null, unid: "exercícios", esforco: N_ESF[ck.esforco] || null, dor: ck.dor && ck.dor !== "nenhuma" ? ck.obs || "dor " + ck.dor : null, cargas });
    });
    return out;
  };
  const semanaIdx = (pl, data) => {
    const n = ((pl.periodizacao || {}).calendario || []).length;
    return Math.max(0, Math.min(n - 1, situacao(pl, data || iso(/* @__PURE__ */ new Date())).w - 1));
  };
  const treinoDaVez = (pl, sessoes, data) => {
    const d = data || iso(/* @__PURE__ */ new Date()), w = semanaIdx(pl, d) + 1, ts = tarefas(pl, w, regsDe(pl, sessoes)).filter((t) => t.tipo === "forca"), dia = entre(inicioSem(pl, w), d);
    return (sugerida(ts, dia) || ts.find((t) => !t.reg) || ts[0] || {}).key || null;
  };
  const rotuloHoje = (pl, sessoes, data) => {
    const d = data || iso(/* @__PURE__ */ new Date()), st = situacao(pl, d);
    if (st.fase !== "semana") return st.fase === "pausa" ? "Em pausa" : "Etapa concluída";
    const dia = entre(inicioSem(pl, st.w), d), ts = tarefas(pl, st.w, regsDe(pl, sessoes)), s = sugerida(ts, dia);
    return s ? s.nome : ts.some((t) => t.dia === dia && t.reg) ? "Feito por hoje" : "Dia livre";
  };
  const fontes = () => {
    if (document.getElementById("lvap-fontes")) return;
    const l = document.createElement("link");
    l.id = "lvap-fontes";
    l.rel = "stylesheet";
    l.href = "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&family=Manrope:wght@400;500;600;700;800&display=swap";
    document.head.appendChild(l);
  };
  const guardaAno = {};
  const Casa = ({ pl, nome, prof, sessoes, cabecalhos, url, comigo, andando, onForca, onAerobio, onHistorico }) => {
    const id = pl.periodizacao.anoId, [ano, setAno] = useState(id ? guardaAno[id] || null : null), [tela, setTela] = useState("semana"), hoje = iso(/* @__PURE__ */ new Date()), itens = regsDe(pl, sessoes);
    useEffect(() => {
      fontes();
      if (!id) return;
      let vivo = true;
      (async () => {
        try {
          const r = await fetch(url + "/rest/v1/rpc/lv_plano_ano_aluno", { method: "POST", headers: await cabecalhos(), body: JSON.stringify({ p_ano: id }) });
          const v = r.ok ? await r.json() : null;
          if (v && vivo) {
            guardaAno[id] = v;
            setAno(v);
          }
        } catch (e) {
        }
      })();
      return () => {
        vivo = false;
      };
    }, [id]);
    const comAno = ano && ano.anual && ano.anual.ciclos ? ano : null, ir = (t) => {
      setTela(t);
      window.scrollTo(0, 0);
    };
    return /* @__PURE__ */ React.createElement("div", { style: { ...MARGEM, padding: "16px 16px 0" } }, tela === "plano" ? /* @__PURE__ */ React.createElement(Plano, { pl, ano: comAno, hoje, voltar: () => ir("semana") }) : /* @__PURE__ */ React.createElement(Semana, { pl, ano: comAno, outras: (ano || pl).outras, nome, prof, hoje, itens, comigo, andando: (t) => t.tipo === "forca" ? andando(t.key) : !!rasc.get(pl.id + "|" + situacao(pl, hoje).w + "|" + t.id), abrir: (t) => t.tipo === "forca" ? t.reg ? onHistorico() : onForca(t.key) : onAerobio({ id: t.id, w: situacao(pl, hoje).w }), irPlano: () => ir("plano"), irFeitos: onHistorico }));
  };
  const Aerobio = ({ pl, alvo, sessoes, peso, aluno, dono, cabecalhos, url, onSalvou, onForca, sair }) => {
    const w = alvo.w, ts = tarefas(pl, w, regsDe(pl, sessoes)), t = ts.find((x) => x.id === alvo.id), chave = pl.id + "|" + w + "|" + alvo.id, [tela, setTela] = useState(t && t.reg ? { t: "feito", reg: t.reg, revendo: true } : { t: "treino" }), [ocup, setOcup] = useState(false), [erro, setErro] = useState(""), sid = useRef(null);
    useEffect(() => {
      fontes();
    }, []);
    const ir = (x) => {
      setErro("");
      setTela(x);
      window.scrollTo(0, 0);
    };
    if (!t) return /* @__PURE__ */ React.createElement("div", { style: MARGEM }, /* @__PURE__ */ React.createElement(Topo, { voltar: sair, t: "Treino não encontrado", s: "Volte para a sua semana." }));
    const ses = t.ses, p = { ses, w, t, chave, sair, concluir: (r) => ir({ t: "como", r }) };
    const salvar = async (x) => {
      setOcup(true);
      setErro("");
      const g = gasto(ses, x.minutos, peso), previsto = ses.un === "m" ? null : Math.round(totalSes(ses)), kcal = x.kcalRel || g.kcal || null, agora = (/* @__PURE__ */ new Date()).toISOString(), hoje = iso(/* @__PURE__ */ new Date());
      sid.current = sid.current || "aer" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      const texto = ses.titulo + (ses.un === "m" ? ", " + (x.metros || totalSes(ses)) + " m" : ", " + previsto + " min");
      const dado = { studentId: aluno, programId: pl.id, cardioTreinoKey: "lvp-" + t.id, date: hoje, cardio: { ergo: ses.mod, semana: w, texto, total: previsto || x.minutos, fracao: previsto ? Math.min(1, Math.round(x.minutos / previsto * 100) / 100) : x.metros ? Math.min(1, Math.round(x.metros / totalSes(ses) * 100) / 100) : 1, min: x.minutos, kcal }, cardioMin: x.minutos, cardioKcal: kcal, cardioKcalFonte: x.kcalRel ? "relogio" : "app", cardioFcMedia: x.fc || null, cardioKcalKg: g.kg, cardioErgo: ses.mod, momento: t.junto ? "pos_treino" : "outro_horario", source: "cardio_separado", lvp: { w, t: t.id, esforco: x.esforco, dor: x.nivel, onde: x.dor && x.dor !== "Sem detalhe" ? x.dor : "", m: x.metros || null }, createdAt: agora };
      let ok = false;
      try {
        const r = await fetch(url + "/rest/v1/sessions", { method: "POST", headers: await cabecalhos(), body: JSON.stringify({ id: sid.current, data: dado, owner_id: dono, student_id: aluno }) });
        ok = r.ok || r.status === 409;
      } catch (e) {
      }
      if (ok && x.nivel !== "nenhuma") try {
        await fetch(url + "/rest/v1/checkins", { method: "POST", headers: await cabecalhos(), body: JSON.stringify({ id: sid.current + "d", owner_id: dono, student_id: aluno, type: "dor_aerobio", data: { date: hoje, dor: x.nivel, obs: t.nome + (dado.lvp.onde ? ": " + dado.lvp.onde : ""), esforco: ESF_N[x.esforco], treinoKey: "aer", source: "aluno_checkin", createdAt: agora } }) });
      } catch (e) {
      }
      setOcup(false);
      if (!ok) return setErro("Não consegui salvar agora. Confira a internet e toque em Salvar de novo.");
      rasc.set(chave, null);
      onSalvou(dado);
      ir({ t: "feito", reg: regsDe(pl, [dado])[0] });
    };
    let c;
    if (tela.t === "treino") c = ses.mod === "natacao" ? /* @__PURE__ */ React.createElement(Nado, { piscina: pl.periodizacao.piscina || 25, ...p }) : /* @__PURE__ */ React.createElement(Guiado, { quedas: pl.periodizacao.quedas, ...p });
    else if (tela.t === "como") c = /* @__PURE__ */ React.createElement(ComoFoi, { t, r: tela.r, ocupado: ocup, erro, voltar: () => ir({ t: "treino" }), salvar, kcalDe: (m) => gasto(ses, m, peso).kcal });
    else {
      const prox = tela.revendo ? null : ts.slice(ts.findIndex((x) => x.id === t.id) + 1).find((x) => x.dia === t.dia && !x.reg && x.tipo === "forca") || null;
      c = /* @__PURE__ */ React.createElement(Parabens, { reg: tela.reg, t, feitas: ts.filter((x) => x.reg || x.id === t.id).length, de: ts.length, seguinte: prox, abrir: (x) => onForca(x.key), fim: sair });
    }
    return /* @__PURE__ */ React.createElement("div", { style: { ...MARGEM, minHeight: "calc(100dvh - 160px)" } }, c);
  };
  const reais = {}, lidos = {
    de: (id) => reais[id] || [],
    async apagar() {
      return true;
    },
    async salvar() {
      return false;
    },
    async carregar(ids) {
      try {
        const h = await D.authHeadersFn(), ps = D.LS.get("longevus_programs", []).filter((p) => ids.includes(p.id)), al = [...new Set(ps.map((p) => p.studentId))];
        if (!al.length) return false;
        const q = async (t) => {
          const r = await fetch(D.SUPA_URL + "/rest/v1/" + t, { headers: h });
          if (!r.ok) throw 0;
          return (await r.json()).map((x) => x.data).filter(Boolean);
        }, s = [], c = [];
        for (const a of al) {
          const e = encodeURIComponent(a);
          s.push(...await q("sessions?select=data&student_id=eq." + e + "&order=created_at.desc&limit=1000"));
          c.push(...await q("checkins?select=data&student_id=eq." + e + "&type=eq.pos_treino&order=created_at.desc&limit=1000"));
        }
        ps.forEach((p) => {
          reais[p.id] = regsDe(p, s, c);
        });
        return true;
      } catch (x) {
        return false;
      }
    }
  };
  window.LVAlunoPlano = { App, Casa, Aerobio, regsDe, semanaIdx, treinoDaVez, rotuloHoje, gasto, regs: typeof location !== "undefined" && /longevus-programa\.html/.test(location.pathname) ? lidos : regs, iniciar: (dep) => {
    if (!D) D = dep;
  }, regras: { situacao, tarefas, sugerida, etapas, etapaEm, sentir, ultimaCarga, dicaCarga, resumoCiclo, inicioSem, segDe, lerNum, usaPeso, totalSes } };
})();
