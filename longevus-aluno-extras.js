(function() {
  const { useState, useEffect, useRef } = React;
  const SERIF = "'Cormorant Garamond', Georgia, serif";
  const SUPA_URL = "https://jpduxfbigcdxmtcozqpp.supabase.co";
  const SUPA_KEY = "sb_publishable_VZSgcxu5ps3eR9UAjuRr4Q_B65WTx_h";
  // Fotos do card "Treino de hoje": uma por dia, em rodízio. Para incluir outra, é só somar o arquivo na lista.
  const FOTOS_TREINO = ["foto-treino-hoje.jpg", "foto-treino-hoje-2.jpg", "foto-treino-hoje-3.jpg", "foto-treino-hoje-4.jpg"];
  window.LongevusFotoTreino = (d) => {
    const x = d || new Date();
    return FOTOS_TREINO[Math.floor(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / 864e5) % FOTOS_TREINO.length];
  };
  const nutriSupa = () => window.__LV_SUPA;
  const antroSupa = () => window.__LV_SUPA;
  const Modal = function(p) {
    return React.createElement(window.__LV_Modal, p);
  };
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
  const NUTRI_ESCURO = "#1C1812";
  const NUTRI_LARANJA = "#FF5603";
  const NUTRI_LARANJA_TXT = "#B85C38";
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
    },
    async transcrever(audio, mime) {
      const h = await this.headers();
      let r, j = null;
      try {
        r = await fetch(SUPA_URL + "/functions/v1/transcrever-audio", { method: "POST", headers: h, body: JSON.stringify({ audio, mime }) });
        j = await r.json();
      } catch (e) {
        throw new Error("Não consegui transcrever agora. Tente de novo ou digite.");
      }
      if (!r.ok || !j || j.erro) throw new Error(j && j.erro || "Não consegui transcrever agora. Tente de novo ou digite.");
      return j;
    }
  };
  const nutriMimeAudio = () => {
    try {
      if (typeof MediaRecorder === "undefined") return null;
      const op = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus", "audio/aac"];
      for (const m of op) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m;
      return "";
    } catch (e) {
      return null;
    }
  };
  const NutriVozTexto = ({ texto, setTexto }) => {
    const h = React.createElement;
    const [fase, setFase] = React.useState("parado");
    const [seg, setSeg] = React.useState(0);
    const [aviso, setAviso] = React.useState(null);
    const ref = React.useRef({});
    React.useEffect(() => () => {
      const r = ref.current;
      try { r.timer && clearInterval(r.timer); r.rec && r.rec.state !== "inactive" && r.rec.stop(); r.stream && r.stream.getTracks().forEach((t) => t.stop()); } catch (e) {}
    }, []);
    const parar = () => {
      const r = ref.current;
      if (r.timer) clearInterval(r.timer);
      try { if (r.rec && r.rec.state !== "inactive") r.rec.stop(); } catch (e) {}
    };
    const iniciar = async () => {
      setAviso(null);
      const mime = nutriMimeAudio();
      if (mime === null || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setAviso(["erro", "Este celular não grava áudio aqui. Use o microfone do teclado para ditar."]);
        return;
      }
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) {
        setAviso(["erro", "Libere o microfone para o app nas permissões do celular e tente de novo."]);
        return;
      }
      const partes = [];
      const rec = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      ref.current = { rec, stream, ini: Date.now() };
      rec.ondataavailable = (ev) => { if (ev.data && ev.data.size) partes.push(ev.data); };
      rec.onstop = () => {
        try { stream.getTracks().forEach((t) => t.stop()); } catch (e) {}
        const tipo = (rec.mimeType || mime || "audio/webm").split(";")[0];
        const blob = new Blob(partes, { type: tipo });
        if (Date.now() - ref.current.ini < 800 || !blob.size) {
          setFase("parado");
          setAviso(["erro", "Áudio muito curto. Toque no microfone e fale com calma."]);
          return;
        }
        setFase("transcrevendo");
        const fr = new FileReader();
        fr.onload = async () => {
          try {
            const b64 = String(fr.result || "").split(",")[1] || "";
            const j = await nutriApi.transcrever(b64, tipo);
            const t = String(j.texto || "").trim();
            if (!t) setAviso(["erro", "Não entendi o áudio. Tente de novo, um pouco mais perto do celular."]);
            else {
              setTexto((ant) => (ant && ant.trim() ? ant.trim() + " " : "") + t);
              setAviso(["ok", "Pronto. Confira o texto. Se precisar, corrija ou grave de novo."]);
            }
          } catch (e) {
            setAviso(["erro", e.message || "Não consegui transcrever agora. Tente de novo ou digite."]);
          }
          setFase("parado");
        };
        fr.onerror = () => { setFase("parado"); setAviso(["erro", "Não consegui ler o áudio. Tente de novo."]); };
        fr.readAsDataURL(blob);
      };
      rec.start();
      setSeg(0);
      setFase("gravando");
      ref.current.timer = setInterval(() => {
        const s = Math.floor((Date.now() - ref.current.ini) / 1e3);
        setSeg(s);
        if (s >= 60) parar();
      }, 250);
    };
    const gravando = fase === "gravando", ocupado = fase === "transcrevendo";
    if (typeof document !== "undefined" && !document.getElementById("lv-voz-css")) {
      const st = document.createElement("style");
      st.id = "lv-voz-css";
      st.textContent = "@keyframes lvPulso{0%{box-shadow:0 0 0 0 rgba(220,38,38,.45)}70%{box-shadow:0 0 0 12px rgba(220,38,38,0)}100%{box-shadow:0 0 0 0 rgba(220,38,38,0)}}@keyframes lvGira{to{transform:rotate(360deg)}}";
      document.head.appendChild(st);
    }
    const mic = h("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "#fff", strokeWidth: 2.2, strokeLinecap: "round" }, h("rect", { x: 9, y: 2, width: 6, height: 12, rx: 3 }), h("path", { d: "M5 10a7 7 0 0 0 14 0M12 17v4" }));
    const stop = h("svg", { width: 16, height: 16, viewBox: "0 0 24 24" }, h("rect", { x: 5, y: 5, width: 14, height: 14, rx: 2, fill: "#fff" }));
    const tempo = Math.floor(seg / 60) + ":" + String(seg % 60).padStart(2, "0");
    return h("div", { style: { marginBottom: 8 } },
      h("div", { style: { position: "relative" } },
        h("textarea", { value: texto, onChange: (e) => setTexto(e.target.value), placeholder: gravando ? "Estou ouvindo. O texto aparece aqui quando você terminar." : ocupado ? "Escrevendo o que você falou..." : "Ex.: 1 concha de feijão, 4 colheres de arroz, 1 filé de frango grelhado", rows: 3, disabled: gravando || ocupado, style: { width: "100%", boxSizing: "border-box", borderRadius: 12, border: "1.5px solid " + (gravando ? "#fca5a5" : aviso && aviso[0] === "ok" ? NUTRI_LARANJA : "#E6DED2"), padding: "12px 58px 12px 12px", fontSize: 14, fontFamily: "inherit", resize: "vertical", background: gravando ? "#fef2f2" : "#fff", display: "block" } }),
        !gravando && h("button", { type: "button", onClick: iniciar, disabled: ocupado, "aria-label": "Falar a refeição", style: { position: "absolute", right: 8, bottom: 8, width: 44, height: 44, borderRadius: 99, border: "none", background: "#1C1812", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", opacity: ocupado ? 0.4 : 1 } }, ocupado ? h("span", { style: { width: 18, height: 18, borderRadius: 99, border: "2.5px solid rgba(255,255,255,.35)", borderTopColor: "#fff", animation: "lvGira .8s linear infinite" } }) : mic)),
      gravando ? h("div", { style: { marginTop: 8, background: "#fef2f2", border: "1.5px solid #fecaca", borderRadius: 14, padding: "12px 12px 12px" } },
        h("div", { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 800, color: "#b91c1c" } },
          h("span", { style: { width: 11, height: 11, borderRadius: 99, background: "#dc2626", animation: "lvPulso 1.4s infinite" } }), "Gravando · " + tempo),
        h("div", { style: { fontSize: 13, color: "#7f1d1d", marginTop: 4, lineHeight: 1.45 } }, "Pode falar o que você comeu. Quando terminar, toque no botão vermelho abaixo e o texto vai aparecer no quadro."),
        h("button", { type: "button", onClick: parar, style: { width: "100%", marginTop: 10, height: 48, borderRadius: 99, border: "none", background: "#dc2626", color: "#fff", fontSize: 15, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, cursor: "pointer", fontFamily: "inherit", animation: "lvPulso 1.4s infinite" } }, stop, "Terminei de falar"))
      : h("div", { style: { fontSize: 12, marginTop: 6, lineHeight: 1.45, fontWeight: ocupado || aviso ? 700 : 500, color: ocupado ? "#5C5046" : aviso ? aviso[0] === "ok" ? "#15803d" : "#dc2626" : "#7A6B5F" } },
        ocupado ? "Escrevendo o que você falou. Só um instante..." : aviso ? (aviso[0] === "ok" ? "✓ " : "") + aviso[1] : "Prefere falar? Toque no microfone e conte o que comeu."));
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
    return /* @__PURE__ */ React.createElement("div", { style: { height: altura || 8, borderRadius: 99, background: fundo || "#E6DED2", overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { width: pct + "%", height: "100%", borderRadius: 99, background: cor || NUTRI_LARANJA, transition: "width 0.3s" } }));
  };
  const NutriResumoDia = ({ totais, metas, qtd, energia }) => {
    const m = metas || {};
    const eOk = energia && !energia.semTmb;
    const resta = eOk ? energia.meta - Math.round(totais.kcal) : 0;
    const faltaProt = m.prot ? Math.max(0, Math.round(m.prot - totais.prot)) : null;
    return /* @__PURE__ */ React.createElement("div", { style: { background: NUTRI_ESCURO, color: "#FBF8F4", borderRadius: 18, padding: 18, marginBottom: 14 } }, eOk ? /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 10, marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#D8CEC2" } }, resta >= 0 ? "Ainda pode consumir" : "Passou da meta em"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 34, fontWeight: 800, color: "#fb923c" } }, nutriFmt(Math.abs(resta)), " kcal")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#D8CEC2", textAlign: "right" } }, "meta", /* @__PURE__ */ React.createElement("br", null), /* @__PURE__ */ React.createElement("b", { style: { color: "#FBF8F4" } }, nutriFmt(energia.meta), " kcal"))), /* @__PURE__ */ React.createElement(NutriBarra, { valor: totais.kcal, meta: energia.meta, cor: "#fb923c", fundo: "#3D352C", altura: 10 }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 13, marginTop: 8 } }, /* @__PURE__ */ React.createElement("span", null, "Consumido ", /* @__PURE__ */ React.createElement("b", null, nutriFmt(totais.kcal), " kcal")), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#D8CEC2" } }, qtd, " ", qtd === 1 ? "refeição" : "refeições")), energia.bonus > 0 ? React.createElement("div", { style: { marginTop: 10, background: "rgba(134,239,172,0.14)", color: "#86EFAC", borderRadius: 12, padding: "8px 11px", fontSize: 12.5, fontWeight: 700, lineHeight: 1.4 } }, "Seu treino somou +" + nutriFmt(energia.bonus) + " kcal de déficit extra. A alimentação continua a do seu plano.") : null) : /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "baseline", gap: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 34, fontWeight: 800 } }, nutriFmt(totais.kcal)), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: "#D8CEC2" } }, "kcal", m.kcal ? " de " + nutriFmt(m.kcal) : "")), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#D8CEC2" } }, qtd, " ", qtd === 1 ? "refeição" : "refeições")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 700 } }, "Proteína"), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", { style: { color: "#fb923c" } }, nutriFmt(totais.prot), " g"), /* @__PURE__ */ React.createElement("span", { style: { color: "#D8CEC2" } }, m.prot ? " de " + nutriFmt(m.prot) + " g" : ""))), /* @__PURE__ */ React.createElement(NutriBarra, { valor: totais.prot, meta: m.prot || 0, cor: "#fb923c", fundo: "#3D352C", altura: 10 }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#D8CEC2", marginTop: 6, marginBottom: 14 } }, m.prot ? faltaProt > 0 ? "Faltam " + faltaProt + " g para a meta de hoje" : "Meta de proteína atingida" : "Defina suas metas para acompanhar o progresso"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 } }, NUTRI_MACROS.slice(1).map((mc) => /* @__PURE__ */ React.createElement("div", { key: mc.k, style: { background: "#2E2820", borderRadius: 12, padding: "9px 10px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#D8CEC2" } }, mc.nome), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 700, margin: "2px 0 6px" } }, nutriFmt(totais[mc.k]), " g", /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, fontWeight: 500, color: "#A0928A" } }, m[mc.k] ? " / " + nutriFmt(m[mc.k]) : "")), /* @__PURE__ */ React.createElement(NutriBarra, { valor: totais[mc.k], meta: m[mc.k] || 0, cor: "#E6DED2", fundo: "#3D352C", altura: 4 })))));
  };
  const NutriStepper = ({ nome, dica, valor, un, passo, onChange, compacto, primeiro }) => {
    const b = compacto ? 34 : 40;
    const caixa = compacto ? { padding: "7px 0", borderTop: primeiro ? "none" : "1px solid #EFEAE3", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } : { background: "#fff", border: "1.5px solid #E6DED2", borderRadius: 14, padding: "8px 10px 8px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 8 };
    const bt = { width: b, height: b, borderRadius: b / 2, border: "1.5px solid #E6DED2", background: "#FBF8F4", fontSize: compacto ? 18 : 20, lineHeight: 1, padding: 0, cursor: "pointer", color: "#1C1812", flexShrink: 0 };
    return /* @__PURE__ */ React.createElement("div", { style: caixa }, /* @__PURE__ */ React.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: compacto ? 13.5 : 14, fontWeight: 700 } }, nome), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#7A6B5F", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, dica)), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: compacto ? 2 : 4, flexShrink: 0 } }, /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": "Diminuir " + nome, onClick: () => onChange(Math.max(0, nutriNum(valor) - passo)), style: bt }, "−"), /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", value: valor === "" || valor == null ? "" : String(valor), onChange: (e) => onChange(e.target.value.replace(/[^0-9.,]/g, "")), placeholder: "—", style: { width: compacto ? 50 : 62, height: b, textAlign: "center", border: "none", background: "transparent", fontSize: compacto ? 15 : 16, fontWeight: 800, fontFamily: "inherit", color: "#1C1812", padding: 0 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, color: "#7A6B5F", width: compacto ? 22 : 26 } }, un), /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": "Aumentar " + nome, onClick: () => onChange(nutriNum(valor) + passo), style: bt }, "+")));
  };
  const NUTRI_AJUSTE_KCAL = { manter: 0, massa: 250, gordura: -400 };
  // O aluno tem plano do nutricionista em uso? (aprovado e liberado, ou meta fixa do nutricionista)
  const nutriTemPlanoNutri = (m) => {
    const pl = m && m.planoNutri;
    const ok = pl && pl.liberado && !pl.pendente && (nutriNum(pl.kcalDia) > 0 || Object.keys(pl.refeicoes || {}).length > 0);
    return !!(ok || m && m.energia && m.energia.metaFixa);
  };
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
    if (papel === "aluno") {
      const kc = kcalRef || nutriNum(f.kcal);
      const g = (k) => nutriNum(f[k]) ? Math.round(nutriNum(f[k])) : null;
      const tile = (rot, val, un, cor, fundo) => React.createElement("div", { key: rot, style: { background: fundo, borderRadius: 16, padding: "14px 10px", textAlign: "center" } },
        React.createElement("div", { style: { fontSize: 13, color: "#5C5046", fontWeight: 700 } }, rot),
        React.createElement("div", { style: { fontSize: 26, fontWeight: 800, color: cor, marginTop: 4, lineHeight: 1.1 } }, val == null ? "--" : val, val == null ? null : React.createElement("span", { style: { fontSize: 15, fontWeight: 700, marginLeft: 3 } }, un)));
      return React.createElement("div", { style: { padding: "16px 16px 20px", overflowY: "auto", flex: "1 1 auto", minHeight: 0 } },
        React.createElement("div", { style: { background: "#FFFFFF", border: "1px solid #E6DED2", borderRadius: 18, padding: "16px 14px", textAlign: "center", marginBottom: 12 } },
          React.createElement("div", { style: { fontSize: 13, color: "#7A6B5F", fontWeight: 700 } }, "Objetivo"),
          React.createElement("div", { style: { fontSize: 19, fontWeight: 800, color: "#1C1812", marginTop: 2 } }, nomeObj),
          React.createElement("div", { style: { height: 1, background: "#EFEAE3", margin: "12px 0" } }),
          React.createElement("div", { style: { fontSize: 13, color: "#7A6B5F", fontWeight: 700 } }, "Calorias por dia"),
          React.createElement("div", { style: { fontSize: 34, fontWeight: 800, color: "#B85C38", marginTop: 2, lineHeight: 1.1 } }, kc ? Math.round(kc).toLocaleString("pt-BR") : "--", kc ? React.createElement("span", { style: { fontSize: 17, marginLeft: 4 } }, "kcal") : null)),
        React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 } },
          tile("Proteína", g("prot"), "g", "#15803D", "#F0FDF4"),
          tile("Carboidrato", g("carb"), "g", "#B45309", "#FFFBEB"),
          tile("Gorduras", g("gord"), "g", "#B91C1C", "#FEF2F2"),
          tile("Fibras", g("fibra"), "g", "#B85C38", "#F8ECE4"),
          React.createElement("div", { key: "agua", style: { gridColumn: "1 / -1", background: "#F0F9FF", borderRadius: 16, padding: "14px 10px", textAlign: "center" } },
            React.createElement("div", { style: { fontSize: 13, color: "#5C5046", fontWeight: 700 } }, "Água"),
            React.createElement("div", { style: { fontSize: 26, fontWeight: 800, color: "#0369A1", marginTop: 4 } }, nutriNum(f.agua) ? nutriFmtL(f.agua) : "--"))),
        React.createElement("div", { style: { background: "#F8ECE4", border: "1.5px solid #EBCFBE", borderRadius: 14, padding: "12px 14px", fontSize: 14, color: "#8F4426", lineHeight: 1.45, marginTop: 14, textAlign: "center" } }, nutriTemPlanoNutri(ini) ? [React.createElement("b", { key: "a" }, "Suas metas seguem o plano do seu nutricionista, ajustado com o seu professor."), React.createElement("br", { key: "b" }), "Se quiser mudar alguma, converse com eles."] : [React.createElement("b", { key: "a" }, "Suas metas foram calculadas pelo seu professor com base na sua avaliação"), " (bioimpedância e gasto de energia do seu corpo).", React.createElement("br", { key: "b" }), "Se quiser mudar alguma, converse com ele."]),
        quem ? React.createElement("div", { style: { fontSize: 12.5, color: "#7A6B5F", marginTop: 10, textAlign: "center" } }, quem) : null);
    }
    const temPlano = !!(ini.energia && ini.energia.objetivo);
    if (compacto) return /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 auto", minHeight: 0, display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", padding: "12px 18px 6px", display: "flex", flexDirection: "column", gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", borderRadius: 16, boxShadow: "0 1px 2px rgba(28,24,18,0.06)", padding: "10px 14px" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 } }, /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "baseline", gap: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#7A6B5F" } }, "Peso"), /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", value: String(f.peso || ""), onChange: (e) => set("peso")(e.target.value.replace(/[^0-9.,]/g, "")), placeholder: "—", style: { width: 54, border: "none", borderBottom: "1.5px solid #E6DED2", fontSize: 17, fontWeight: 800, fontFamily: "inherit", padding: "2px 0", color: "#1C1812", background: "transparent" } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#7A6B5F" } }, "kg")), pesoSugerido && pesoSugerido.v ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "#7A6B5F", textAlign: "right" } }, "último: " + String(pesoSugerido.v).replace(".", ",") + " kg" + (pesoSugerido.date ? " em " + nutriDataCurta(pesoSugerido.date) : "")) : null), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 4, background: "#EFEAE3", borderRadius: 12, padding: 3, marginTop: 10 } }, NUTRI_OBJETIVOS.map((o) => {
      const ativo = f.objetivo === o[0];
      return /* @__PURE__ */ React.createElement("button", { key: o[0], type: "button", onClick: () => aplicarSugestao(o[0]), style: { height: 32, borderRadius: 9, border: "none", background: ativo ? NUTRI_ESCURO : "transparent", color: ativo ? "#fff" : "#5C5046", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", padding: 0 } }, o[1]);
    })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "#7A6B5F", lineHeight: 1.35 } }, f.sugerido ? kcalRef ? "Macros fechando a meta de calorias." : "Sugestão pelo seu peso e objetivo." : "Ajuste o que precisar."), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: usarBase, style: { background: "transparent", border: "none", padding: "6px 0", color: NUTRI_LARANJA_TXT, fontSize: 12.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap", textDecoration: "underline" } }, "Recalcular"))), /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", borderRadius: 16, boxShadow: "0 1px 2px rgba(28,24,18,0.06)", padding: "2px 12px 2px 14px" } }, temPlano ? /* @__PURE__ */ React.createElement("div", { style: { padding: "9px 0", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, fontWeight: 700 } }, "Calorias"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#7A6B5F" } }, "do seu plano, muda com o treino")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 800, whiteSpace: "nowrap" } }, kcalRef ? nutriFmt(kcalRef) + " kcal" : "—")) : /* @__PURE__ */ React.createElement(NutriStepper, { compacto: true, primeiro: true, nome: "Calorias", dica: tmbRef && tmbRef.v ? "TMB " + nutriFmt(tmbRef.v) : "opcional", valor: f.kcal, un: "kcal", passo: 50, onChange: set("kcal") }), /* @__PURE__ */ React.createElement(NutriStepper, { compacto: true, nome: "Proteína", dica: porKg, valor: f.prot, un: "g", passo: 5, onChange: set("prot") }), /* @__PURE__ */ React.createElement(NutriStepper, { compacto: true, nome: "Carboidratos", dica: gpk("carb"), valor: f.carb, un: "g", passo: 10, onChange: set("carb") }), /* @__PURE__ */ React.createElement(NutriStepper, { compacto: true, nome: "Gorduras", dica: gpk("gord"), valor: f.gord, un: "g", passo: 5, onChange: set("gord") }), /* @__PURE__ */ React.createElement(NutriStepper, { compacto: true, nome: "Fibras", dica: "referência 25 a 30 g", valor: f.fibra, un: "g", passo: 1, onChange: set("fibra") }), /* @__PURE__ */ React.createElement(NutriStepper, { compacto: true, nome: "Água", dica: aguaDica, valor: f.agua, un: "ml", passo: 100, onChange: set("agua") })), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, color: "#A0928A", textAlign: "center", lineHeight: 1.4 } }, "Ponto de partida. Com nutricionista, vale a meta definida por ele.")), /* @__PURE__ */ React.createElement("div", { style: { padding: "6px 18px 10px", flexShrink: 0 } }, erro && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "#dc2626", textAlign: "center", marginBottom: 6 } }, erro), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, onCancelar && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onCancelar, style: { flex: 1, height: 46, borderRadius: 23, border: "1.5px solid #E6DED2", background: "#fff", fontSize: 14.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", color: "#1C1812" } }, "Cancelar"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: salvar, disabled: salvando, style: { flex: 1.4, height: 46, borderRadius: 23, border: "none", background: NUTRI_LARANJA, color: "#fff", fontSize: 14.5, fontWeight: 800, cursor: "pointer", opacity: salvando ? 0.6 : 1, fontFamily: "inherit" } }, salvando ? "Salvando..." : "Salvar metas"))));
    return /* @__PURE__ */ React.createElement("div", null, quem && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", marginBottom: 12 } }, quem), /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", border: "1.5px solid #E6DED2", borderRadius: 14, padding: 14, marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F" } }, "Peso atual"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "baseline", gap: 4 } }, /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", value: String(f.peso || ""), onChange: (e) => set("peso")(e.target.value.replace(/[^0-9.,]/g, "")), placeholder: "—", style: { width: 70, border: "none", borderBottom: "1.5px solid #E6DED2", fontSize: 18, fontWeight: 800, fontFamily: "inherit", padding: "2px 0", color: "#1C1812", background: "transparent" } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: "#7A6B5F" } }, "kg"))), pesoSugerido && pesoSugerido.v ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "#7A6B5F", textAlign: "right" } }, "Último registro: " + String(pesoSugerido.v).replace(".", ",") + " kg" + (pesoSugerido.date ? " (" + nutriDataCurta(pesoSugerido.date) + ")" : "")) : null), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", marginBottom: 6 } }, "Objetivo"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 } }, NUTRI_OBJETIVOS.map((o) => {
      const ativo = f.objetivo === o[0];
      return /* @__PURE__ */ React.createElement("button", { key: o[0], type: "button", onClick: () => aplicarSugestao(o[0]), style: { height: 36, padding: "0 14px", borderRadius: 18, border: "1.5px solid " + (ativo ? NUTRI_ESCURO : "#E6DED2"), background: ativo ? NUTRI_ESCURO : "#fff", color: ativo ? "#fff" : "#1C1812", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, o[1]);
    })), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: usarBase, style: { width: "100%", height: 42, borderRadius: 21, border: "1.5px solid " + NUTRI_LARANJA, background: "#fff", color: NUTRI_LARANJA_TXT, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, "Recalcular sugestão"), f.sugerido && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", marginTop: 8, lineHeight: 1.45 } }, "Sugestão para " + nomeObj.toLowerCase() + (kcalRef ? ", fechando " + nutriFmt(kcalRef) + " kcal do plano energético" : tmbRef && tmbRef.v ? ", a partir da TMB de " + nutriFmt(tmbRef.v) + " kcal (" + tmbRef.rotulo.toLowerCase() + ")" : ", pelo peso") + ". Ajuste o que precisar.")), ini.energia && ini.energia.objetivo ? /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", border: "1.5px solid #E6DED2", borderRadius: 14, padding: "10px 14px", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700 } }, "Calorias"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F" } }, "Do plano energético. Sobe nos dias de treino.")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 16, fontWeight: 800, whiteSpace: "nowrap" } }, kcalRef ? nutriFmt(kcalRef) + " kcal" : "—")) : /* @__PURE__ */ React.createElement(NutriStepper, { nome: "Calorias", dica: tmbRef && tmbRef.v ? "TMB " + nutriFmt(tmbRef.v) + " (" + tmbRef.rotulo + ")" : "opcional", valor: f.kcal, un: "kcal", passo: 50, onChange: set("kcal") }), /* @__PURE__ */ React.createElement(NutriStepper, { nome: "Proteína", dica: porKg, valor: f.prot, un: "g", passo: 5, onChange: set("prot") }), /* @__PURE__ */ React.createElement(NutriStepper, { nome: "Carboidratos", dica: gpk("carb"), valor: f.carb, un: "g", passo: 10, onChange: set("carb") }), /* @__PURE__ */ React.createElement(NutriStepper, { nome: "Gorduras", dica: gpk("gord"), valor: f.gord, un: "g", passo: 5, onChange: set("gord") }), /* @__PURE__ */ React.createElement(NutriStepper, { nome: "Fibras", dica: "referência geral 25 a 30 g", valor: f.fibra, un: "g", passo: 1, onChange: set("fibra") }), /* @__PURE__ */ React.createElement(NutriStepper, { nome: "Água e líquidos", dica: aguaDica, valor: f.agua, un: "ml", passo: 100, onChange: set("agua") }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", textAlign: "center", margin: "10px 0 12px", lineHeight: 1.5 } }, "A base sugerida é só um ponto de partida. Se houver acompanhamento com nutricionista, use as metas definidas por ele."), erro && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#dc2626", textAlign: "center", marginBottom: 10 } }, erro), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, onCancelar && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onCancelar, style: { flex: 1, height: 48, borderRadius: 24, border: "1.5px solid #E6DED2", background: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", color: "#1C1812" } }, "Cancelar"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: salvar, disabled: salvando, style: { flex: 1.4, height: 48, borderRadius: 24, border: "none", background: NUTRI_LARANJA, color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", opacity: salvando ? 0.6 : 1, fontFamily: "inherit" } }, salvando ? "Salvando..." : "Salvar metas")));
  };
  const NUTRI_PORCOES = [["Pequena", 0.7], ["Média", 1], ["Grande", 1.3]];
  const nutriItemDaIA = (i) => ({
    uid: nutriId(),
    nome: i.nome || "Alimento",
    manual: false,
    fator: 1,
    liquido: i.liquido != null ? !!i.liquido : void 0,
    base: { gramas: nutriNum(i.gramas), kcal: nutriNum(i.kcal), prot: nutriNum(i.prot), carb: nutriNum(i.carb), gord: nutriNum(i.gord), fibra: nutriNum(i.fibra) }
  });
  const nutriItemManual = () => ({ uid: nutriId(), nome: "", manual: true, fator: 1, base: { gramas: "", kcal: "", prot: "", carb: "", gord: "", fibra: "" } });
  const nutriValores = (it) => {
    const f = it.manual ? 1 : it.fator || 1;
    const r = {};
    ["gramas", "kcal", "prot", "carb", "gord", "fibra"].forEach((k) => {
      r[k] = Math.round(nutriNum(it.base[k]) * f * 10) / 10;
    });
    r.kcal = Math.round(r.kcal);
    r.gramas = Math.round(r.gramas);
    return r;
  };
  const nutriLinhaMacros = (v) => nutriFmtG(v.prot) + " g proteína · " + nutriFmtG(v.carb) + " g carbo · " + nutriFmtG(v.gord) + " g gordura · " + nutriFmtG(v.fibra) + " g fibra";
  const NutriBotao = ({ children, onClick, tipo, disabled, style }) => {
    const s = tipo === "sec" ? { border: "1.5px solid #E6DED2", background: "#fff", color: "#1C1812" } : { border: "none", background: NUTRI_LARANJA, color: "#fff", boxShadow: "0 2px 8px rgba(255,86,3,0.28)" };
    return /* @__PURE__ */ React.createElement("button", { type: "button", onClick: disabled ? void 0 : onClick, disabled, style: { height: 50, borderRadius: 25, fontSize: 15, fontWeight: 700, cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.55 : 1, fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, width: "100%", ...s, ...style || {} } }, children);
  };
  const NutriCamera = ({ cor }) => /* @__PURE__ */ React.createElement("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: cor || "#fff", strokeWidth: "1.9", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M4 8h3l2-3h6l2 3h3v11H4z" }), /* @__PURE__ */ React.createElement("circle", { cx: "12", cy: "13", r: "3.5" }));
  const nutriItensLinha = (itens) => (itens || []).map((i) => i.nome + (nutriNum(i.gramas) ? " " + nutriFmt(i.gramas) + " g" : "")).join(" · ");
  // ---------- Meu plano (plano do nutricionista enviado pelo aluno) ----------
  const MP_TIPOS = [["cafe", "Café da manhã"], ["lanche_manha", "Lanche da manhã"], ["almoco", "Almoço"], ["lanche_tarde", "Lanche da tarde"], ["jantar", "Jantar"], ["ceia", "Ceia"]];
  const mpArquivo = (file) => new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error("Não consegui ler o arquivo."));
    if (/pdf/i.test(file.type || file.name || "")) {
      fr.onload = () => resolve({ data: String(fr.result).split(",")[1], mime: "application/pdf" });
      fr.readAsDataURL(file);
      return;
    }
    fr.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Use uma foto ou um PDF do plano."));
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
  const mpLer = async (arquivos) => {
    const h = await nutriApi.headers();
    let r, j = null;
    try {
      r = await fetch(SUPA_URL + "/functions/v1/ler-plano-nutri", { method: "POST", headers: h, body: JSON.stringify({ arquivos }) });
      j = await r.json();
    } catch (e) {
      throw new Error("Não consegui conectar para ler o plano. Tente de novo.");
    }
    if (!r.ok || !j || j.erro) throw new Error(j && j.erro || "Não consegui ler o plano agora.");
    return j;
  };
  const MpRefeicoes = ({ refeicoes }) => React.createElement("div", null, MP_TIPOS.filter(([k]) => (refeicoes[k] || []).length).map(([k, l]) => {
    const itens = refeicoes[k];
    const t = nutriSomar(itens);
    return React.createElement("div", { key: k, style: { background: "#fff", border: "1.5px solid #E6DED2", borderRadius: 14, padding: "11px 13px", marginBottom: 8 } },
      React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 4 } }, React.createElement("b", { style: { fontSize: 14.5, color: "#1C1812" } }, l), React.createElement("span", { style: { fontSize: 12, color: "#7A6B5F", whiteSpace: "nowrap" } }, "≈ " + nutriFmt(t.kcal) + " kcal")),
      itens.map((i, ix) => React.createElement("div", { key: ix, style: { padding: "6px 0", borderTop: ix ? "1px solid #EFEAE3" : "none", fontSize: 13, color: "#3D352C", lineHeight: 1.45 } },
        React.createElement("b", { style: { color: "#1C1812" } }, i.nome), i.qtd ? " · " + i.qtd : "",
        i.subs && i.subs.length > 0 && React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F" } }, "ou " + i.subs.map((s) => s.nome + (s.qtd ? " (" + s.qtd + ")" : "")).join(", ")))));
  }));
  const MP_TIPOS_CURTO = [["cafe", "Café"], ["lanche_manha", "Lanche manhã"], ["almoco", "Almoço"], ["lanche_tarde", "Lanche tarde"], ["jantar", "Jantar"], ["ceia", "Ceia"]];
  const MpEditor = ({ inicial, onSalvar, onCancelar, salvando, rotuloSalvar, rodape }) => {
    const h = React.createElement;
    const [ed, setEd] = useState(() => {
      const refeicoes = {};
      Object.keys(inicial.refeicoes || {}).forEach((k) => {
        refeicoes[k] = (inicial.refeicoes[k] || []).map((i) => ({ ...i, id: i.id || nutriId(), subs: (i.subs || []).map((s) => ({ ...s })) }));
      });
      return { ...inicial, refeicoes };
    });
    const [tipoEd, setTipoEd] = useState(() => (MP_TIPOS_CURTO.find(([k]) => inicial.refeicoes && (inicial.refeicoes[k] || []).length) || ["almoco"])[0]);
    const [add, setAdd] = useState(null);
    const [msg, setMsg] = useState("");
    const inp = { width: "100%", boxSizing: "border-box", borderRadius: 10, border: "1.5px solid #E6DED2", padding: "9px 11px", fontSize: 14, fontFamily: "inherit", background: "#fff" };
    const bt = (prim, extra) => ({ height: 44, borderRadius: 22, border: prim ? "none" : "1.5px solid #E6DED2", background: prim ? NUTRI_LARANJA : "#fff", color: prim ? "#fff" : "#1C1812", fontSize: 14, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", padding: "0 14px", ...extra || {} });
    const itens = ed.refeicoes[tipoEd] || [];
    const tot = nutriSomar(itens);
    const totDia = MP_TIPOS_CURTO.reduce((t, [k]) => t + nutriSomar(ed.refeicoes[k] || []).kcal, 0);
    const mudaItens = (fn) => setEd((p) => ({ ...p, refeicoes: { ...p.refeicoes, [tipoEd]: fn((p.refeicoes[tipoEd] || []).slice()) } }));
    const confirmarAdd = async () => {
      if (!add || add.texto.trim().length < 2) return;
      setAdd((a) => ({ ...a, calc: true, erro: "" }));
      try {
        const j = await nutriApi.analisar({ texto: (add.qtd.trim() + " " + add.texto.trim()).trim(), tipo: nutriTipoNome(tipoEd) });
        const i = (j.itens || [])[0];
        if (!i) throw new Error("Não identifiquei esse alimento. Escreva de outro jeito.");
        const novo = { nome: i.nome || add.texto.trim(), qtd: add.qtd.trim(), gramas: Math.round(nutriNum(i.gramas)), kcal: Math.round(nutriNum(i.kcal)), prot: Math.round(nutriNum(i.prot) * 10) / 10, carb: Math.round(nutriNum(i.carb) * 10) / 10, gord: Math.round(nutriNum(i.gord) * 10) / 10, fibra: Math.round(nutriNum(i.fibra) * 10) / 10 };
        if (add.alvo) mudaItens((l) => l.map((x) => x.id === add.alvo ? { ...x, subs: [...x.subs || [], novo] } : x));
        else mudaItens((l) => [...l, { ...novo, id: nutriId(), subs: [] }]);
        setAdd(null);
      } catch (e) {
        setAdd((a) => ({ ...a, calc: false, erro: e.message || "Não consegui calcular." }));
      }
    };
    const salvar = () => {
      if (!Object.keys(ed.refeicoes).some((k) => (ed.refeicoes[k] || []).length)) return setMsg("O plano está sem itens.");
      setMsg("");
      onSalvar(ed);
    };
    return h("div", null,
      h("div", { style: { background: "#fff", border: "1.5px solid " + NUTRI_LARANJA, borderRadius: 16, padding: 14 } },
        h("div", { style: { display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: 8 } },
          h("input", { value: ed.nutri || "", onChange: (e) => setEd((p) => ({ ...p, nutri: e.target.value })), placeholder: "Nome do nutricionista", style: inp }),
          h("input", { value: ed.kcalDia || "", inputMode: "numeric", onChange: (e) => setEd((p) => ({ ...p, kcalDia: e.target.value.replace(/\D/g, "") })), placeholder: "kcal do dia", style: inp })),
        h("div", { style: { fontSize: 12, color: "#7A6B5F", margin: "6px 0 8px" } }, "Soma dos itens do plano: " + nutriFmt(totDia) + " kcal por dia"),
        h("div", { style: { display: "flex", gap: 4, background: "#F8ECE4", border: "1.5px solid #EBCFBE", borderRadius: 12, padding: 3, overflowX: "auto" } }, MP_TIPOS_CURTO.map(([k, l]) => {
          const on = k === tipoEd, n = (ed.refeicoes[k] || []).length;
          return h("button", { key: k, type: "button", onClick: () => { setTipoEd(k); setAdd(null); }, style: { flex: "1 0 auto", border: "none", borderRadius: 7, padding: "8px 9px", fontSize: 12, fontWeight: 700, background: on ? NUTRI_LARANJA : "transparent", color: on ? "#fff" : n ? "#B85C38" : "#A0928A", boxShadow: on ? "0 2px 6px rgba(255,86,3,0.3)" : "none", cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" } }, l + (n ? " · " + n : ""));
        })),
        !itens.length && h("div", { style: { fontSize: 13, color: "#A0928A", padding: "12px 0" } }, "Nenhum item nesta refeição."),
        itens.map((i) => h("div", { key: i.id, style: { borderTop: "1px solid #EFEAE3", padding: "10px 0" } },
          h("div", { style: { display: "grid", gridTemplateColumns: "1.6fr 1fr 28px", gap: 6, alignItems: "center" } },
            h("input", { value: i.nome, onChange: (e) => mudaItens((l) => l.map((x) => x.id === i.id ? { ...x, nome: e.target.value } : x)), style: { ...inp, fontWeight: 700 } }),
            h("input", { value: i.qtd || "", placeholder: "quantidade", onChange: (e) => mudaItens((l) => l.map((x) => x.id === i.id ? { ...x, qtd: e.target.value } : x)), style: inp }),
            h("button", { type: "button", "aria-label": "Remover item", onClick: () => mudaItens((l) => l.filter((x) => x.id !== i.id)), style: { border: "none", background: "transparent", color: "#A0928A", fontSize: 20, cursor: "pointer" } }, "×")),
          h("div", { style: { display: "flex", gap: 6, alignItems: "center", marginTop: 6, fontSize: 12, color: "#7A6B5F" } },
            h("input", { value: i.kcal || "", inputMode: "numeric", onChange: (e) => mudaItens((l) => l.map((x) => x.id === i.id ? { ...x, kcal: nutriNum(e.target.value) } : x)), style: { ...inp, width: 70, padding: "6px 8px", fontSize: 13 } }), "kcal",
            h("input", { value: i.prot || "", inputMode: "decimal", onChange: (e) => mudaItens((l) => l.map((x) => x.id === i.id ? { ...x, prot: nutriNum(e.target.value) } : x)), style: { ...inp, width: 62, padding: "6px 8px", fontSize: 13 } }), "g prot"),
          h("div", { style: { display: "flex", flexWrap: "wrap", gap: 5, marginTop: 7 } },
            h("span", { style: { fontSize: 11.5, color: "#A0928A", alignSelf: "center" } }, "Trocas:"),
            (i.subs || []).map((s, si) => h("span", { key: si, style: { display: "inline-flex", alignItems: "center", gap: 4, background: "#EFEAE3", borderRadius: 99, padding: "4px 4px 4px 10px", fontSize: 12, color: "#3D352C" } }, s.nome + (s.qtd ? " · " + s.qtd : ""), h("button", { type: "button", "aria-label": "Remover troca", onClick: () => mudaItens((l) => l.map((x) => x.id === i.id ? { ...x, subs: x.subs.filter((_, z) => z !== si) } : x)), style: { border: "none", background: "transparent", color: "#A0928A", cursor: "pointer", fontSize: 14, padding: "0 4px" } }, "×"))),
            h("button", { type: "button", onClick: () => setAdd({ alvo: i.id, texto: "", qtd: "" }), style: { border: "1.5px dashed #EBCFBE", background: "#fff", color: "#B85C38", borderRadius: 99, padding: "4px 10px", fontSize: 12, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, "+ troca")))),
        add && h("div", { style: { background: "#F8ECE4", border: "1.5px solid #EBCFBE", borderRadius: 12, padding: 10, marginTop: 8 } },
          h("div", { style: { fontSize: 12.5, fontWeight: 800, color: "#8F4426", marginBottom: 6 } }, add.alvo ? "Nova troca para " + ((itens.find((x) => x.id === add.alvo) || {}).nome || "o item") : "Novo item em " + nutriTipoNome(tipoEd)),
          h("div", { style: { display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 6 } },
            h("input", { value: add.texto, onChange: (e) => setAdd((a) => ({ ...a, texto: e.target.value, erro: "" })), placeholder: "Alimento, ex.: batata cozida", style: inp }),
            h("input", { value: add.qtd, onChange: (e) => setAdd((a) => ({ ...a, qtd: e.target.value })), placeholder: "qtd, ex.: 150 g", style: inp })),
          add.erro && h("div", { style: { fontSize: 12.5, color: "#dc2626", marginTop: 6 } }, add.erro),
          h("div", { style: { display: "flex", gap: 8, marginTop: 8 } },
            h("button", { type: "button", onClick: () => setAdd(null), style: bt(false, { flex: 1, height: 40 }) }, "Cancelar"),
            h("button", { type: "button", disabled: add.calc, onClick: confirmarAdd, style: bt(true, { flex: 1.3, height: 40 }) }, add.calc ? "Calculando..." : "Adicionar"))),
        !add && h("button", { type: "button", onClick: () => setAdd({ alvo: null, texto: "", qtd: "" }), style: { ...bt(false, { height: 40 }), width: "100%", marginTop: 8, borderStyle: "dashed", color: "#B85C38" } }, "+ Adicionar item em " + nutriTipoNome(tipoEd)),
        itens.length > 0 && h("div", { style: { display: "flex", justifyContent: "space-between", background: "#FBF8F4", borderRadius: 10, padding: "8px 10px", marginTop: 10, fontSize: 13 } }, h("span", null, nutriTipoNome(tipoEd)), h("b", null, "≈ " + nutriFmt(tot.kcal) + " kcal · " + nutriFmtG(tot.prot) + " g proteína"))),
      msg && h("div", { style: { fontSize: 13, color: "#dc2626", textAlign: "center", marginTop: 10 } }, msg),
      h("button", { type: "button", disabled: salvando, onClick: salvar, style: bt(true, { width: "100%", marginTop: 12, height: 50, fontSize: 15 }) }, salvando ? "Salvando..." : rotuloSalvar),
      h("button", { type: "button", onClick: onCancelar, style: bt(false, { width: "100%", marginTop: 8 }) }, "Cancelar"),
      rodape && h("div", { style: { fontSize: 12, color: "#7A6B5F", textAlign: "center", marginTop: 12, lineHeight: 1.5 } }, rodape));
  };
  const TelaMeuPlano = ({ studentId, ownerId, onVoltar }) => {
    const h = React.createElement;
    const [metas, setMetas] = useState(undefined);
    const [lido, setLido] = useState(null);
    const [editando, setEditando] = useState(false);
    const [lendo, setLendo] = useState(false);
    const [erro, setErro] = useState("");
    const [salvando, setSalvando] = useState(false);
    const arqRef = useRef(null);
    useEffect(() => {
      nutriApi.metas(studentId).then((m) => setMetas(m || {})).catch(() => setMetas(null));
    }, [studentId]);
    const plano = metas && metas.planoNutri && metas.planoNutri.liberado ? metas.planoNutri : null;
    const recusa = metas && metas.planoRecusa;
    const onArquivos = async (ev) => {
      const fs = Array.from(ev.target.files || []).slice(0, 6);
      ev.target.value = "";
      if (!fs.length) return;
      setErro("");
      setLendo(true);
      try {
        const arquivos = [];
        for (const f of fs) arquivos.push(await mpArquivo(f));
        const j = await mpLer(arquivos);
        setLido({ nutri: j.nutricionista || "", kcalDia: j.kcalDia || 0, obs: j.observacoes || "", refeicoes: j.refeicoes || {} });
      } catch (e) {
        setErro(e.message || "Não consegui ler o plano.");
      }
      setLendo(false);
    };
    const usar = async (pl) => {
      setSalvando(true);
      setErro("");
      const atual = await nutriApi.metas(studentId);
      if (atual === null) {
        setSalvando(false);
        return setErro("Não consegui salvar. Confira a internet e tente de novo.");
      }
      const refeicoes = {};
      Object.keys(pl.refeicoes || {}).forEach((k) => {
        if ((pl.refeicoes[k] || []).length) refeicoes[k] = pl.refeicoes[k].map((i) => ({ ...i, id: i.id || nutriId(), subs: i.subs || [] }));
      });
      const agora = (/* @__PURE__ */ new Date()).toISOString();
      const ant = atual.planoNutri && !atual.planoNutri.pendente ? atual.planoNutri : atual.planoNutriAnterior || null;
      const novo = { ...atual, planoNutri: { nutri: pl.nutri || "", kcalDia: nutriNum(pl.kcalDia) || 0, obs: pl.obs || "", refeicoes, liberado: true, pendente: true, origem: "aluno", enviadoEm: agora, atualizadoEm: agora }, planoNutriAnterior: ant };
      delete novo.planoRecusa;
      const ok = await nutriApi.salvarMetas(studentId, ownerId, novo);
      setSalvando(false);
      if (!ok) return setErro("Não consegui salvar. Confira a internet e tente de novo.");
      setMetas(novo);
      setLido(null);
      setEditando(false);
    };
    const topo = h(PrTopo, null, h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } }, h("button", { type: "button", onClick: onVoltar, style: { background: "transparent", border: "none", padding: "6px 0", color: "#D8CEC2", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" } }, "‹ Voltar")), h("div", { style: { fontSize: 20, fontWeight: 800, marginTop: 6 } }, "Meu plano"), h("div", { style: { fontSize: 12, color: PR.cinzaClaro, marginTop: 2 } }, "O plano alimentar que o seu nutricionista passou"));
    const entrada = h("input", { ref: arqRef, type: "file", accept: "image/*,application/pdf", multiple: true, onChange: onArquivos, style: { display: "none" } });
    const corpo = (filhos) => h("div", { style: { height: PR_ALT, display: "flex", flexDirection: "column", background: PR.fundo } }, topo, entrada, h("div", { style: { flex: 1, overflowY: "auto", padding: "14px 16px 24px" } }, filhos));
    const btEnviar = (txt, sec) => h(NutriBotao, { tipo: sec ? "sec" : void 0, onClick: () => arqRef.current && arqRef.current.click() }, txt);
    const erroEl = erro && h("div", { style: { fontSize: 13, color: "#dc2626", textAlign: "center", margin: "10px 0", lineHeight: 1.5 } }, erro);
    if (metas === undefined) return corpo(h("div", { style: { textAlign: "center", color: "#A0928A", padding: 30 } }, "Carregando..."));
    if (lendo) return corpo(h("div", { style: { padding: "60px 12px", textAlign: "center" } }, h("div", { style: { width: 52, height: 52, borderRadius: 26, border: "4px solid #ffe8d5", borderTopColor: NUTRI_LARANJA, margin: "0 auto 16px", animation: "nutriGira 0.9s linear infinite" } }), h("style", null, "@keyframes nutriGira{to{transform:rotate(360deg)}}"), h("div", { style: { fontWeight: 800, fontSize: 16 } }, "Lendo o seu plano"), h("div", { style: { fontSize: 13, color: "#7A6B5F", marginTop: 6, lineHeight: 1.5 } }, "Pode levar até 1 minuto. O arquivo não fica salvo.")));
    if (lido) return corpo([
      h("div", { key: "a", style: { fontSize: 13.5, color: "#3D352C", lineHeight: 1.5, marginBottom: 10 } }, "Confira se o app leu certo o seu plano. Corrija, apague ou adicione o que precisar."),
      h(MpEditor, { key: "e", inicial: lido, salvando, rotuloSalvar: "Está certo, usar este plano", onSalvar: usar, onCancelar: () => setLido(null), rodape: "Você já pode usar o plano. Seu professor confere depois e corrige o que precisar." }),
      erroEl,
      h("div", { key: "n", style: { marginTop: 8 } }, btEnviar("Ler outra foto ou PDF", true))]);
    if (editando && plano) return corpo([
      h(MpEditor, { key: "e", inicial: plano, salvando, rotuloSalvar: "Salvar alterações", onSalvar: usar, onCancelar: () => setEditando(false), rodape: "As alterações valem na hora. Seu professor confere depois." }),
      erroEl]);
    if (!plano) return corpo([
      recusa && h("div", { key: "x", style: { background: "#fef2f2", border: "1.5px solid #fecaca", borderRadius: 14, padding: "11px 13px", marginBottom: 12, fontSize: 13, color: "#991b1b", lineHeight: 1.5 } }, h("b", null, "Seu professor pediu para enviar de novo."), recusa.motivo ? " " + recusa.motivo : ""),
      h("div", { key: "c", style: { background: "#fff", border: "1.5px solid #E6DED2", borderRadius: 16, padding: "18px 16px", textAlign: "center", marginBottom: 12 } },
        h("div", { style: { fontSize: 34, marginBottom: 6 } }, "📋"),
        h("div", { style: { fontSize: 16, fontWeight: 800, color: "#1C1812" } }, "Envie o plano do seu nutricionista"),
        h("div", { style: { fontSize: 13, color: "#7A6B5F", marginTop: 6, lineHeight: 1.5 } }, "Tire foto das folhas do plano ou escolha o PDF. O app organiza cada refeição para você registrar com um toque.")),
      btEnviar("Enviar foto ou PDF do plano"),
      erroEl,
      h("div", { key: "l", style: { fontSize: 12, color: "#A0928A", textAlign: "center", marginTop: 12, lineHeight: 1.5 } }, "O app não monta dieta. Ele só acompanha o plano que o nutricionista passou para você.")]);
    return corpo([
      plano.pendente && h("div", { key: "p", style: { background: "#FFFBEB", border: "1.5px solid #FDE68A", borderRadius: 14, padding: "10px 13px", marginBottom: 12, fontSize: 13, color: "#92400E", lineHeight: 1.5 } }, h("b", null, "Aguardando a conferência do seu professor."), " Você já pode usar o plano normalmente."),
      h("div", { key: "h", style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 10 } }, h("div", { style: { fontSize: 13, color: "#5C5046" } }, (plano.nutri ? "Plano de " + plano.nutri : "Plano do nutricionista") + (plano.kcalDia ? " · " + nutriFmt(plano.kcalDia) + " kcal/dia" : "")), h("span", { style: { fontSize: 11.5, color: "#A0928A", whiteSpace: "nowrap" } }, "atualizado " + nutriDataCurta(String(plano.atualizadoEm || "").slice(0, 10)))),
      h(MpRefeicoes, { key: "r", refeicoes: plano.refeicoes || {} }),
      h("div", { key: "d", style: { fontSize: 12.5, color: "#7A6B5F", textAlign: "center", margin: "6px 0 12px", lineHeight: 1.5 } }, "Para registrar, toque em Registrar refeição e escolha Plano."),
      h(NutriBotao, { key: "ed", tipo: "sec", onClick: () => setEditando(true) }, "Corrigir o plano"),
      h("div", { key: "nv", style: { marginTop: 8 } }, btEnviar("Enviar um plano novo", true)),
      erroEl]);
  };
  const NutriHoraCampo = ({ valor, onMudar, rotulo, style }) => React.createElement("label", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, background: "#fff", border: "1.5px solid #E6DED2", borderRadius: 14, padding: "6px 8px 6px 14px", ...(style || {}) } }, React.createElement("span", { style: { fontSize: 13, fontWeight: 700, color: "#1C1812" } }, rotulo || "Horário"), React.createElement("input", { type: "time", value: valor || "", onChange: (e) => onMudar(e.target.value), style: { height: 36, border: "none", background: "#F7F3EE", borderRadius: 10, padding: "0 10px", fontSize: 15, fontWeight: 700, color: "#1C1812", fontFamily: "inherit" } }));
  const NutriEditarRef = ({ refeicao, onSalvar, onCancelar }) => {
    const [tipo, setTipo] = useState(refeicao.tipo || "almoco");
    const [hora, setHora] = useState((refeicao.hora || "").slice(0, 5));
    const [salvando, setSalvando] = useState(false);
    const mudou = tipo !== refeicao.tipo || hora !== (refeicao.hora || "").slice(0, 5);
    const salvar = async () => {
      if (!/^\d{2}:\d{2}$/.test(hora || "")) {
        alert("Informe o horário.");
        return;
      }
      setSalvando(true);
      await onSalvar({ tipo, hora });
      setSalvando(false);
    };
    return React.createElement("div", { style: { background: "#FBF8F4", border: "1.5px solid #E6DED2", borderRadius: 16, padding: 12, marginBottom: 10 } }, React.createElement("div", { style: { fontSize: 13, fontWeight: 800, color: "#1C1812", marginBottom: 8 } }, "Em qual refeição fica?"), React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 } }, NUTRI_TIPOS.map((t) => {
      const ativo = tipo === t[0];
      return React.createElement("button", { key: t[0], type: "button", onClick: () => setTipo(t[0]), style: { height: 34, padding: "0 12px", borderRadius: 17, border: "1.5px solid " + (ativo ? NUTRI_ESCURO : "#E6DED2"), background: ativo ? NUTRI_ESCURO : "#fff", color: ativo ? "#fff" : "#1C1812", fontSize: 12.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, t[1]);
    })), React.createElement(NutriHoraCampo, { valor: hora, onMudar: setHora, rotulo: "Horário", style: { marginBottom: 10 } }), React.createElement("div", { style: { display: "flex", gap: 8 } }, React.createElement("button", { type: "button", onClick: onCancelar, style: { flex: 1, height: 42, borderRadius: 21, border: "1.5px solid #E6DED2", background: "#fff", fontSize: 13, fontWeight: 700, color: "#1C1812", cursor: "pointer", fontFamily: "inherit" } }, "Cancelar"), React.createElement("button", { type: "button", onClick: salvar, disabled: !mudou || salvando, style: { flex: 1, height: 42, borderRadius: 21, border: "none", background: NUTRI_ESCURO, opacity: !mudou || salvando ? 0.5 : 1, fontSize: 13, fontWeight: 800, color: "#fff", cursor: "pointer", fontFamily: "inherit" } }, salvando ? "Salvando..." : "Salvar")));
  };
  const NutriRegistro = ({ dia, tipoInicial, onCancelar, onSalvo, studentId, ownerId }) => {
    const [aba, setAba] = useState("foto");
    const [marmitas, setMarmitas] = useState(null);
    const [recentes, setRecentes] = useState(null);
    const [escolha, setEscolha] = useState(null);
    const [planoN, setPlanoN] = useState(null);
    const [trocas, setTrocas] = useState({});
    const [trocaDe, setTrocaDe] = useState(null);
    useEffect(() => {
      nutriApi.metas(studentId).then((m) => {
        const pl = m && m.planoNutri;
        if (pl && pl.liberado && pl.refeicoes) setPlanoN(pl);
      }).catch(() => {});
    }, [studentId]);
    useEffect(() => {
      if (aba === "marmitas" && marmitas === null) nutriApi.metas(studentId).then((m) => setMarmitas(m && m.marmitas || [])).catch(() => setMarmitas([]));
      if (aba === "recentes" && recentes === null) nutriApi.listar(studentId, nutriDiaMais(dia, -14), dia).then((l) => {
        const vistos = {};
        const out = (l || []).filter((r) => (r.itens || []).length).sort((a, b) => ((b.date || "") + (b.hora || "")).localeCompare((a.date || "") + (a.hora || ""))).filter((r) => {
          const k = (r.itens || []).map((i) => (i.nome || "").toLowerCase() + ":" + Math.round(nutriNum(i.gramas))).join("|");
          if (vistos[k]) return false;
          vistos[k] = 1;
          return true;
        }).slice(0, 20);
        setRecentes(out);
      }).catch(() => setRecentes([]));
    }, [aba]);
    const [etapa, setEtapa] = useState("inicio");
    const [tipo, setTipo] = useState(tipoInicial || "almoco");
    const [horaReg, setHoraReg] = useState(() => {
      const a = new Date();
      return String(a.getHours()).padStart(2, "0") + ":" + String(a.getMinutes()).padStart(2, "0");
    });
    const [texto, setTexto] = useState("");
    const [itens, setItens] = useState([]);
    const [origem, setOrigem] = useState("foto");
    const [erro, setErro] = useState("");
    const [obs, setObs] = useState("");
    const [addTexto, setAddTexto] = useState("");
    const [adicionando, setAdicionando] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const camRef = useRef(null);
    const galRef = useRef(null);
    const [segundos, setSegundos] = useState(0);
    useEffect(() => {
      if (etapa !== "analisando") {
        setSegundos(0);
        return;
      }
      const t = setInterval(() => setSegundos((s) => s + 1), 1e3);
      return () => clearInterval(t);
    }, [etapa]);
    const podeAnalisar = () => {
      if (nutriUsoHoje.get() >= NUTRI_LIMITE_DIA) {
        setErro("Você chegou ao limite de " + NUTRI_LIMITE_DIA + " análises hoje. Ainda dá para preencher manualmente.");
        return false;
      }
      return true;
    };
    const rodar = async (payload, modo) => {
      setErro("");
      setObs("");
      if (!podeAnalisar()) return;
      setEtapa("analisando");
      try {
        const j = await nutriApi.analisar({ ...payload, tipo: nutriTipoNome(tipo) });
        nutriUsoHoje.somar();
        const novos = (j.itens || []).map(nutriItemDaIA);
        setItens(novos);
        setOrigem(modo);
        setObs(j.observacao || "");
        if (!novos.length) setErro(j.observacao || "Não identifiquei alimentos. Tente outra foto ou preencha manualmente.");
        setEtapa("revisao");
      } catch (e) {
        setErro(e && e.message || "Não consegui analisar agora.");
        setEtapa("inicio");
      }
    };
    const onFoto = async (ev) => {
      const file = ev.target.files && ev.target.files[0];
      ev.target.value = "";
      if (!file) return;
      let b64 = null;
      try {
        b64 = await nutriComprimirFoto(file);
      } catch (e) {
        setErro(e.message);
        return;
      }
      await rodar({ imagem: b64, mime: "image/jpeg", texto: texto.trim() }, "foto");
      b64 = null;
    };
    const porTexto = () => {
      if (texto.trim().length < 3) {
        setErro("Descreva o que você comeu, por exemplo: 2 ovos mexidos e 1 pão francês.");
        return;
      }
      rodar({ texto: texto.trim() }, "texto");
    };
    const manual = () => {
      setErro("");
      setItens([nutriItemManual()]);
      setOrigem("manual");
      setEtapa("revisao");
    };
    const adicionarTexto = async () => {
      if (addTexto.trim().length < 3) return;
      if (!podeAnalisar()) return;
      setAdicionando(true);
      setErro("");
      try {
        const j = await nutriApi.analisar({ texto: addTexto.trim(), tipo: nutriTipoNome(tipo) });
        nutriUsoHoje.somar();
        setItens((p) => [...p, ...(j.itens || []).map(nutriItemDaIA)]);
        setAddTexto("");
      } catch (e) {
        setErro(e && e.message || "Não consegui adicionar.");
      }
      setAdicionando(false);
    };
    const atualizar = (uid, patch) => setItens((p) => p.map((i) => i.uid === uid ? { ...i, ...patch } : i));
    const atualizarBase = (uid, k, v) => setItens((p) => p.map((i) => i.uid === uid ? { ...i, base: { ...i.base, [k]: v } } : i));
    const remover = (uid) => setItens((p) => p.filter((i) => i.uid !== uid));
    const valoresLista = itens.map((i) => ({ nome: (i.nome || "").trim() || "Alimento", vazio: !(i.nome || "").trim() && !nutriNum(i.base.kcal), ...nutriValores(i), liquido: nutriItemLiquido(i) })).filter((i) => !i.vazio).map(({ vazio, ...resto }) => resto);
    const totais = nutriSomar(valoresLista);
    const salvar = async (listaOpc, origemOpc, marmitaId) => {
      const lista = Array.isArray(listaOpc) ? listaOpc : valoresLista;
      const tot = Array.isArray(listaOpc) ? nutriSomar(lista) : totais;
      if (!lista.length) {
        setErro("Adicione pelo menos um alimento.");
        return;
      }
      setSalvando(true);
      setErro("");
      const agora = /* @__PURE__ */ new Date();
      const t = {};
      Object.keys(tot).forEach((k) => {
        t[k] = Math.round(tot[k] * 10) / 10;
      });
      t.kcal = Math.round(t.kcal);
      const refeicao = {
        id: nutriId(),
        date: dia,
        hora: /^\d{2}:\d{2}/.test(horaReg || "") ? horaReg.slice(0, 5) : String(agora.getHours()).padStart(2, "0") + ":" + String(agora.getMinutes()).padStart(2, "0"),
        tipo,
        origem: typeof origemOpc === "string" ? origemOpc : origem,
        itens: lista,
        totais: t,
        createdAt: agora.toISOString()
      };
      const ok = await nutriApi.salvar(studentId, ownerId, refeicao);
      setSalvando(false);
      if (!ok) {
        setErro("Não consegui salvar. Confira a conexão e tente de novo.");
        return;
      }
      if (typeof marmitaId === "string") nutriApi.salvarMarmitas(studentId, ownerId, (l) => l.map((m) => m.id === marmitaId ? { ...m, usos: (m.usos || 0) + 1 } : m));
      onSalvo(refeicao);
    };
    const chipTipo = /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, overflowX: "auto", paddingBottom: 4, marginBottom: 14 } }, NUTRI_TIPOS.map((t) => {
      const ativo = tipo === t[0];
      return /* @__PURE__ */ React.createElement("button", { key: t[0], type: "button", onClick: () => setTipo(t[0]), style: { flexShrink: 0, height: 36, padding: "0 14px", borderRadius: 18, border: "1.5px solid " + (ativo ? NUTRI_ESCURO : "#E6DED2"), background: ativo ? NUTRI_ESCURO : "#fff", color: ativo ? "#fff" : "#1C1812", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, t[1]);
    }));
    const chipTipoHora = React.createElement("div", null, chipTipo, React.createElement(NutriHoraCampo, { valor: horaReg, onMudar: setHoraReg, rotulo: "Horário da refeição", style: { marginTop: -6, marginBottom: 14 } }));
    const cabecalho = (titulo, sub) => /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, marginBottom: 14 } }, /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": "Voltar", onClick: onCancelar, style: { width: 40, height: 40, borderRadius: 20, border: "1.5px solid #E6DED2", background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, /* @__PURE__ */ React.createElement("svg", { width: "18", height: "18", viewBox: "0 0 24 24", fill: "none", stroke: "#1C1812", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("path", { d: "M15 5l-7 7 7 7" }))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 19, fontWeight: 800 } }, titulo), sub && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F" } }, sub)));
    if (etapa === "analisando") {
      return /* @__PURE__ */ React.createElement("div", { style: { padding: "80px 24px", textAlign: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { width: 56, height: 56, borderRadius: 28, border: "4px solid #ffe8d5", borderTopColor: NUTRI_LARANJA, margin: "0 auto 18px", animation: "nutriGira 0.9s linear infinite" } }), /* @__PURE__ */ React.createElement("style", null, "@keyframes nutriGira{to{transform:rotate(360deg)}}"), /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 16, marginBottom: 6 } }, segundos < 12 ? "Analisando sua refeição" : "Quase lá..."), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#7A6B5F", lineHeight: 1.5 } }, segundos < 12 ? "Identificando os alimentos e as porções. A foto não fica salva." : segundos < 25 ? "Está levando um pouco mais que o normal. Calculando os macros." : "O serviço está mais lento agora. Se passar de 45 segundos, eu aviso e você pode descrever a refeição."));
    }
    if (etapa === "inicio") {
      return /* @__PURE__ */ React.createElement("div", { style: { padding: "18px 16px 24px" } }, cabecalho("Registrar refeição", dia === nutriHoje() ? "Hoje" : nutriDiaSemana(dia) + ", " + nutriDataCurta(dia)), chipTipoHora, React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 14 } }, [["foto", "📷 Foto"], ["marmitas", "🍱 Marmitas"], ["recentes", "🕘 Recentes"]].concat(planoN ? [["plano", "📋 Plano"]] : []).map(([k, l]) => React.createElement("button", { key: k, type: "button", onClick: () => {
        setAba(k);
        setEscolha(null);
        setErro("");
      }, style: { flex: 1, minWidth: 0, height: 40, borderRadius: 12, border: "1.5px solid " + (aba === k ? NUTRI_LARANJA : "#E6DED2"), background: aba === k ? "#F8ECE4" : "#fff", color: aba === k ? NUTRI_LARANJA_TXT : "#7A6B5F", fontSize: planoN ? 12 : 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap", overflow: "hidden", padding: "0 2px" } }, l))), aba === "plano" && planoN && (() => {
        const itensP = planoN.refeicoes[tipo] || [];
        const efetivo = (i) => {
          const ix = trocas[tipo + "|" + i.id] || 0;
          return ix && i.subs && i.subs[ix - 1] ? i.subs[ix - 1] : i;
        };
        const lista = itensP.map(efetivo);
        const tot = nutriSomar(lista);
        const paraSalvar = () => lista.map((e) => ({ nome: e.nome || "Alimento", ...nutriValores(nutriItemDaIA(e)), liquido: nutriItemLiquido(e) }));
        const qtdTxt = (e) => [e.qtd, nutriNum(e.gramas) && !/\d\s*g\b/i.test(e.qtd || "") ? nutriFmt(e.gramas) + " g" : null].filter(Boolean).join(" · ");
        const nomeNutri = planoN.nutri ? planoN.nutri : "seu nutricionista";
        if (!itensP.length) return React.createElement("div", { style: { textAlign: "center", color: "#7A6B5F", fontSize: 13, padding: "20px 8px", lineHeight: 1.5 } }, "O plano de " + nomeNutri + " não tem itens para " + nutriTipoNome(tipo).toLowerCase() + ". Escolha outra refeição acima ou registre por foto.");
        const item = trocaDe && itensP.find((i) => i.id === trocaDe);
        return React.createElement("div", null,
          React.createElement("div", { style: { background: "#fff", border: "1.5px solid #E6DED2", borderRadius: 14, padding: "10px 13px", marginBottom: 10 } },
            React.createElement("div", { style: { fontSize: 11, fontWeight: 800, color: "#A0928A", letterSpacing: 0.3, textTransform: "uppercase", marginBottom: 2 } }, nutriTipoNome(tipo) + " do seu plano"),
            itensP.map((i, ix) => {
              const e = efetivo(i), trocado = e !== i;
              return React.createElement("div", { key: i.id, style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, padding: "9px 0", borderTop: ix ? "1px solid #EFEAE3" : "none" } },
                React.createElement("div", { style: { minWidth: 0 } }, React.createElement("div", { style: { fontSize: 14, fontWeight: 800, color: "#1C1812" } }, e.nome), React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F" } }, qtdTxt(e) || " ", trocado && React.createElement("span", { style: { color: "#16a34a", fontWeight: 800 } }, (qtdTxt(e) ? " · " : "") + "trocado"))),
                i.subs && i.subs.length > 0 && React.createElement("button", { type: "button", onClick: () => setTrocaDe(i.id), style: { flexShrink: 0, border: "1.5px solid #E6DED2", background: "#fff", color: NUTRI_LARANJA_TXT, borderRadius: 10, padding: "7px 11px", fontSize: 12, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, "Trocar"));
            }),
            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", background: "#FBF8F4", borderRadius: 10, padding: "8px 10px", marginTop: 6, fontSize: 12.5, color: "#5C5046" } }, React.createElement("span", null, "Total"), React.createElement("b", { style: { color: "#1C1812" } }, "≈ " + nutriFmt(tot.kcal) + " kcal · " + nutriFmtG(tot.prot) + " g proteína"))),
          React.createElement(NutriBotao, { disabled: salvando, onClick: () => salvar(paraSalvar(), "plano") }, salvando ? "Salvando..." : "Comi assim"),
          React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 8 } },
            React.createElement(NutriBotao, { tipo: "sec", style: { fontSize: 13.5, height: 46 }, onClick: () => { setItens(lista.map(nutriItemDaIA)); setOrigem("plano"); setEtapa("revisao"); } }, "Ajustar quantidades"),
            React.createElement(NutriBotao, { tipo: "sec", style: { fontSize: 13.5, height: 46 }, onClick: () => setAba("foto") }, "Comi diferente")),
          React.createElement("div", { style: { fontSize: 11.5, color: "#A0928A", textAlign: "center", marginTop: 10, lineHeight: 1.45 } }, "Plano de " + nomeNutri + ". As trocas são só as indicadas no plano."),
          item && React.createElement("div", { onClick: () => setTrocaDe(null), style: { position: "fixed", inset: 0, zIndex: 1200, background: "rgba(28,24,18,0.45)", display: "flex", alignItems: "flex-end" } },
            React.createElement("div", { onClick: (ev) => ev.stopPropagation(), style: { width: "100%", maxWidth: 520, margin: "0 auto", background: "#fff", borderRadius: "22px 22px 0 0", padding: "16px 18px 24px", maxHeight: "80vh", overflowY: "auto" } },
              React.createElement("div", { style: { width: 40, height: 4, borderRadius: 99, background: "#E6DED2", margin: "0 auto 12px" } }),
              React.createElement("div", { style: { fontSize: 16, fontWeight: 800, color: "#1C1812" } }, "Trocar " + item.nome.toLowerCase() + " por"),
              React.createElement("div", { style: { fontSize: 12.5, color: "#7A6B5F", margin: "2px 0 12px" } }, "Opções do seu plano, já na quantidade certa"),
              [item].concat(item.subs || []).map((op, ox) => {
                const on = (trocas[tipo + "|" + item.id] || 0) === ox;
                return React.createElement("button", { key: ox, type: "button", onClick: () => { setTrocas((t) => ({ ...t, [tipo + "|" + item.id]: ox })); setTrocaDe(null); }, style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, width: "100%", textAlign: "left", border: "1.5px solid " + (on ? "#16a34a" : "#E6DED2"), background: on ? "#f0fdf4" : "#fff", borderRadius: 12, padding: "11px 12px", marginBottom: 7, cursor: "pointer", fontFamily: "inherit" } },
                  React.createElement("span", { style: { fontSize: 13.5, color: "#1C1812" } }, React.createElement("b", null, op.nome), qtdTxt(op) ? " · " + qtdTxt(op) : ""),
                  React.createElement("span", { style: { fontSize: 12, color: on ? "#16a34a" : "#A0928A", fontWeight: 800, whiteSpace: "nowrap" } }, on ? "✓" : nutriFmt(op.kcal) + " kcal"));
              }))));
      })(), aba !== "foto" && aba !== "plano" && (() => {
        const lista = aba === "marmitas" ? marmitas : recentes;
        if (lista === null) return React.createElement("div", { style: { textAlign: "center", color: "#A0928A", fontSize: 13, padding: "24px 0" } }, "Carregando...");
        if (!lista.length) return React.createElement("div", { style: { textAlign: "center", color: "#7A6B5F", fontSize: 13, padding: "20px 8px", lineHeight: 1.5 } }, aba === "marmitas" ? "Você ainda não tem marmitas salvas. Abra uma refeição registrada e toque em Salvar como marmita." : "Nenhuma refeição registrada nos últimos 14 dias.");
        const ontem = nutriDiaMais(nutriHoje(), -1);
        return React.createElement("div", null, React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", marginBottom: 6 } }, aba === "marmitas" ? "Suas refeições salvas, com o peso de cada item." : "Suas refeições dos últimos 14 dias."), lista.map((r) => {
          const id = r.id;
          const on = escolha === id;
          const titulo = aba === "marmitas" ? r.nome : (r.date === nutriHoje() ? "Hoje" : r.date === ontem ? "Ontem" : nutriDiaSemana(r.date) + " " + nutriDataCurta(r.date)) + " · " + nutriTipoNome(r.tipo);
          const tt = r.totais || nutriSomar(r.itens || []);
          return React.createElement("div", { key: id, onClick: () => setEscolha(on ? null : id), style: { border: "1.5px solid " + (on ? "#16A34A" : "#E6DED2"), background: on ? "#F0FDF4" : "#fff", borderRadius: 14, padding: "11px 13px", marginBottom: 8, cursor: "pointer" } },
            React.createElement("div", { style: { display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" } }, React.createElement("b", { style: { fontSize: 14, color: "#1C1812" } }, titulo), React.createElement("span", { style: { fontSize: 11, color: "#A0928A", whiteSpace: "nowrap" } }, aba === "marmitas" ? r.usos ? "usada " + r.usos + "x" : r.criadoPor === "professor" ? "do seu professor" : "" : r.hora || "")),
            React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", marginTop: 2, lineHeight: 1.4 } }, nutriItensLinha(r.itens)),
            React.createElement("div", { style: { fontSize: 12, color: "#5C5046", fontWeight: 700, marginTop: 4 } }, nutriFmt(tt.kcal) + " kcal · " + nutriFmtG(tt.prot) + " g proteína"),
            on && React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 10 } },
              React.createElement("button", { type: "button", onClick: (ev) => {
                ev.stopPropagation();
                setItens((r.itens || []).map(nutriItemDaIA));
                setOrigem(aba === "marmitas" ? "marmita" : "repetida");
                setEtapa("revisao");
              }, style: { flex: 1, height: 42, borderRadius: 21, border: "1.5px solid #E6DED2", background: "#fff", fontSize: 13, fontWeight: 700, color: "#1C1812", cursor: "pointer", fontFamily: "inherit" } }, "Ajustar itens"),
              React.createElement("button", { type: "button", disabled: salvando, onClick: (ev) => {
                ev.stopPropagation();
                const l = (r.itens || []).map((i) => nutriValores(nutriItemDaIA(i))).map((v, ix) => ({ nome: (r.itens[ix].nome || "Alimento"), ...v, liquido: nutriItemLiquido(r.itens[ix]) }));
                salvar(l, aba === "marmitas" ? "marmita" : "repetida", aba === "marmitas" ? id : null);
              }, style: { flex: 1.3, height: 42, borderRadius: 21, border: "none", background: NUTRI_LARANJA, color: "#fff", fontSize: 13, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, salvando ? "Salvando..." : "Registrar igual")),
            on && aba === "marmitas" && React.createElement("button", { type: "button", onClick: async (ev) => {
              ev.stopPropagation();
              if (!window.confirm("Excluir a marmita " + r.nome + "?")) return;
              const nl = await nutriApi.salvarMarmitas(studentId, ownerId, (l) => l.filter((m) => m.id !== id));
              if (nl) {
                setMarmitas(nl);
                setEscolha(null);
              } else alert("Não consegui excluir. Tente de novo.");
            }, style: { display: "block", margin: "8px auto 0", background: "transparent", border: "none", color: "#A0928A", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, "Excluir marmita"));
        }));
      })(), aba === "foto" && React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("input", { ref: camRef, type: "file", accept: "image/*", capture: "environment", onChange: onFoto, style: { display: "none" } }), /* @__PURE__ */ React.createElement("input", { ref: galRef, type: "file", accept: "image/*", onChange: onFoto, style: { display: "none" } }), /* @__PURE__ */ React.createElement(NutriBotao, { onClick: () => camRef.current && camRef.current.click() }, /* @__PURE__ */ React.createElement(NutriCamera, null), "Tirar foto do prato"), /* @__PURE__ */ React.createElement(NutriBotao, { tipo: "sec", onClick: () => galRef.current && galRef.current.click(), style: { marginTop: 8 } }, "Escolher foto da galeria"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, margin: "20px 0 12px", color: "#A0928A", fontSize: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, height: 1, background: "#E6DED2" } }), "ou descreva", /* @__PURE__ */ React.createElement("div", { style: { flex: 1, height: 1, background: "#E6DED2" } })), React.createElement(NutriVozTexto, { texto, setTexto }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#A0928A", marginBottom: 10 } }, 'Se tirar foto, esse texto ajuda a análise (ex.: "frito no azeite").'), /* @__PURE__ */ React.createElement(NutriBotao, { tipo: "sec", onClick: porTexto }, "Analisar só pela descrição"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: manual, style: { display: "block", margin: "14px auto 0", background: "transparent", border: "none", color: NUTRI_LARANJA_TXT, fontSize: 14, fontWeight: 700, cursor: "pointer", padding: 8, fontFamily: "inherit" } }, "Preencher manualmente")), erro && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12, fontSize: 13, color: "#dc2626", textAlign: "center", lineHeight: 1.5, whiteSpace: "pre-line", wordBreak: "break-word" } }, erro), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 18, fontSize: 11, color: "#A0928A", textAlign: "center", lineHeight: 1.5 } }, "Os valores são estimativas para acompanhamento e não substituem a orientação de um nutricionista."));
    }
    return /* @__PURE__ */ React.createElement("div", { style: { height: PR_ALT, display: "flex", flexDirection: "column", background: PR.fundo } }, /* @__PURE__ */ React.createElement("div", { style: { padding: "12px 16px 8px", flexShrink: 0 } }, cabecalho(nutriTipoNome(tipo), origem === "foto" ? "Foto analisada e descartada. Confira e ajuste." : origem === "texto" ? "Estimativa pela sua descrição. Confira e ajuste." : "Preencha e confira antes de salvar."), obs && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", marginTop: -6, lineHeight: 1.4 } }, obs)), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", padding: "0 16px 6px" } }, itens.map((it) => {
      const v = nutriValores(it);
      return /* @__PURE__ */ React.createElement("div", { key: it.uid, style: { background: "#fff", borderRadius: 14, boxShadow: "0 1px 2px rgba(28,24,18,0.06)", padding: "8px 10px 9px 12px", marginBottom: 6 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center" } }, /* @__PURE__ */ React.createElement("input", { value: it.nome, onChange: (e) => atualizar(it.uid, { nome: e.target.value }), placeholder: "Nome do alimento", style: { flex: 1, minWidth: 0, border: "none", fontSize: 14, fontWeight: 700, fontFamily: "inherit", color: "#1C1812", background: "transparent", padding: "2px 0" } }), !it.manual && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13.5, fontWeight: 800, whiteSpace: "nowrap" } }, nutriFmt(v.kcal), " kcal"), /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": "Remover " + (it.nome || "item"), onClick: () => remover(it.uid), style: { width: 28, height: 28, borderRadius: 14, border: "none", background: "#EFEAE3", color: "#7A6B5F", cursor: "pointer", fontSize: 14, flexShrink: 0, padding: 0 } }, "×")), !it.manual ? /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 5, alignItems: "center", margin: "5px 0 4px" } }, NUTRI_PORCOES.map((p) => {
        const ativo = Math.abs((it.fator || 1) - p[1]) < 0.01;
        return /* @__PURE__ */ React.createElement("button", { key: p[0], type: "button", onClick: () => atualizar(it.uid, { fator: p[1], gTxt: null }), style: { height: 28, padding: "0 10px", borderRadius: 14, border: "1.5px solid " + (ativo ? NUTRI_ESCURO : "#E6DED2"), background: ativo ? NUTRI_ESCURO : "#fff", color: ativo ? "#fff" : "#1C1812", fontSize: 11.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, p[0]);
      }), nutriNum(it.base.gramas) > 0 && /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 3, marginLeft: "auto" } }, /* @__PURE__ */ React.createElement("input", { inputMode: "numeric", value: it.gTxt != null ? it.gTxt : String(v.gramas), onFocus: (e) => {
        const el = e.target;
        setTimeout(() => {
          try {
            el.select();
          } catch (x) {
          }
        }, 0);
      }, onChange: (e) => {
        const txt = e.target.value.replace(/[^0-9]/g, "").slice(0, 4);
        const g = nutriNum(txt);
        atualizar(it.uid, g > 0 ? { gTxt: txt, fator: g / nutriNum(it.base.gramas) } : { gTxt: txt });
      }, onBlur: () => atualizar(it.uid, { gTxt: null }), "aria-label": "Gramas", style: { width: 46, height: 28, borderRadius: 8, border: "1.5px solid #E6DED2", textAlign: "center", fontSize: 13, fontFamily: "inherit", padding: 0 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#7A6B5F" } }, nutriItemLiquido(it) ? "ml" : "g"))), nutriEhAlcool(it.nome) ? React.createElement("div", { style: { fontSize: 11.5, color: "#A0928A", margin: "0 0 6px" } }, "Bebida alcoólica não conta como líquido.") : nutriEhBebida(it.nome) || it.liquido != null ? React.createElement("button", { type: "button", onClick: () => atualizar(it.uid, { liquido: !nutriItemLiquido(it) }), style: { display: "inline-flex", alignItems: "center", gap: 6, height: 30, padding: "0 12px", borderRadius: 15, margin: "0 0 6px", border: "1.5px solid " + (nutriItemLiquido(it) ? "#7DD3FC" : "#E6DED2"), background: nutriItemLiquido(it) ? "#F0F9FF" : "#fff", color: nutriItemLiquido(it) ? "#075985" : "#A0928A", fontSize: 12, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, nutriItemLiquido(it) ? "💧 Conta como líquido · " + v.gramas + " ml" : "Não conta como líquido") : null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#7A6B5F" } }, nutriLinhaMacros(v))) : /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6, marginTop: 6 } }, [["gramas", "Gramas"], ["kcal", "kcal"], ["prot", "Proteína g"], ["carb", "Carbo g"], ["gord", "Gordura g"], ["fibra", "Fibra g"]].map((c) => /* @__PURE__ */ React.createElement("label", { key: c[0], style: { display: "flex", flexDirection: "column", gap: 2, fontSize: 11, color: "#7A6B5F" } }, c[1], /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", value: String(it.base[c[0]]), onChange: (e) => atualizarBase(it.uid, c[0], e.target.value.replace(/[^0-9.,]/g, "")), style: { height: 34, borderRadius: 8, border: "1.5px solid #E6DED2", padding: "0 8px", fontSize: 14, fontFamily: "inherit" } })))));
    }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, margin: "2px 0 2px" } }, /* @__PURE__ */ React.createElement("input", { value: addTexto, onChange: (e) => setAddTexto(e.target.value), placeholder: "Faltou algo? Ex.: 1 colher de azeite", style: { flex: 1, minWidth: 0, height: 38, borderRadius: 12, border: "1.5px solid #E6DED2", padding: "0 12px", fontSize: 13.5, fontFamily: "inherit", background: "#fff" } }), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: adicionarTexto, disabled: adicionando, style: { height: 38, padding: "0 12px", borderRadius: 12, border: "none", background: NUTRI_ESCURO, color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", opacity: adicionando ? 0.6 : 1 } }, adicionando ? "..." : "Adicionar")), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setItens((p) => [...p, nutriItemManual()]), style: { background: "transparent", border: "none", color: NUTRI_LARANJA_TXT, fontSize: 12.5, fontWeight: 700, cursor: "pointer", padding: "6px 2px", fontFamily: "inherit" } }, "+ Adicionar item manualmente")), /* @__PURE__ */ React.createElement("div", { style: { padding: "6px 16px 10px", flexShrink: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { background: NUTRI_ESCURO, color: "#FBF8F4", borderRadius: 14, padding: "8px 12px", display: "grid", gridTemplateColumns: "repeat(5, minmax(0, 1fr))", gap: 4, marginBottom: 8 } }, [["kcal", "kcal"], ["prot", "Proteína"], ["carb", "Carbo"], ["gord", "Gordura"], ["fibra", "Fibra"]].map((c) => /* @__PURE__ */ React.createElement("div", { key: c[0], style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#D8CEC2" } }, c[1]), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14.5, fontWeight: 800, color: c[0] === "kcal" ? "#FF7A3D" : "#FBF8F4" } }, nutriFmt(totais[c[0]]), c[0] === "kcal" ? "" : "g")))), erro && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: "#dc2626", textAlign: "center", marginBottom: 6, lineHeight: 1.4 } }, erro), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement(NutriBotao, { tipo: "sec", onClick: () => {
      setItens([]);
      setErro("");
      setEtapa("inicio");
    }, style: { flex: 1, height: 46 } }, "Refazer"), /* @__PURE__ */ React.createElement(NutriBotao, { onClick: salvar, disabled: salvando, style: { flex: 1.4, height: 46 } }, salvando ? "Salvando..." : "Salvar refeição"))));
  };
  const CalEtapaCard = ({ studentId, ownerId, studentData, antroLista, metas, eBase, onMetas }) => {
    const LA = window.LongevusAntropometria;
    const sd = studentData || {};
    const st = { id: studentId, name: sd.name || sd.nome || "", sex: sd.sex, dob: sd.dob };
    const lib = (antroLista || []).filter((r) => r && r.liberadoAluno && r.status !== "pendente").sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    const rec = lib[lib.length - 1] || null;
    const LP = window.LongevusPeso;
    const ajuste = LP && LP.metaAjuste ? LP.metaAjuste({ ...sd, sex: sd.sex, dob: sd.dob }, antroLista) : null;
    const info = rec && LA && LA.etapaAtual ? LA.etapaAtual(rec, LA.anteriorDe ? LA.anteriorDe(antroLista, rec) : null, st, ajuste) : null;
    const e = info && info.etapa;
    const hoje = nutriHoje();
    const inicio = e && e.inicioISO ? (e.inicioISO > hoje ? hoje : e.inicioISO) : null;
    const [dados, setDados] = useState(null);
    const [msg, setMsg] = useState("");
    useEffect(() => {
      if (!inicio) return;
      let vivo = true;
      setDados(null);
      (async () => {
        const [refs, ck, at] = await Promise.all([nutriApi.listar(studentId, inicio, hoje), energiaApi.checkins(studentId, inicio, hoje), energiaApi.atividades(studentId, inicio, hoje)]);
        if (vivo) setDados({ refs: refs || [], ck: ck || [], at: at || [] });
      })();
      return () => { vivo = false; };
    }, [studentId, inicio, hoje]);
    if (!e || !e.deficitDia || !e.kcalEtapa) return null;
    if (e.inicioISO && e.inicioISO > hoje) return React.createElement("div", { style: { background: "#F8ECE4", border: "1.5px solid #EBCFBE", borderRadius: 16, padding: 14, marginBottom: 12, color: PR.escuro } },
      React.createElement("div", { style: { fontSize: 14.5, fontWeight: 800 } }, "Sua jornada começa em " + e.inicioISO.slice(8, 10) + "/" + e.inicioISO.slice(5, 7)),
      React.createElement("div", { style: { fontSize: 12.5, color: PR.cinza, marginTop: 4, lineHeight: 1.45 } }, "Até lá, use o app à vontade. A contagem do seu déficit começa nesse dia."));
    const plano = metas && metas.energia;
    const nDias = inicio ? Math.round((new Date(hoje + "T12:00:00") - new Date(inicio + "T12:00:00")) / 864e5) + 1 : 0;
    const todos = Array.from({ length: Math.max(0, nDias) }, (_, i) => nutriDiaMais(inicio, i));
    const dias = dados && eBase ? prCalcularDias({ dias: todos, refeicoes: dados.refs, checkins: dados.ck, atividades: dados.at, metas: metas || {}, eBase }) : [];
    const comDeficit = dias.filter((d) => d.cons > 0 && d.gasto && !d.futuro).map((d) => ({ date: d.date, def: d.gasto - d.cons, hoje: d.hoje }));
    const acumulado = comDeficit.reduce((t, d) => t + d.def, 0);
    const recentes = comDeficit.filter((d) => !d.hoje).slice(-14);
    const media = recentes.length >= 3 ? recentes.reduce((t, d) => t + d.def, 0) / recentes.length : null;
    const diaN = Math.min(e.dias, Math.max(1, nDias));
    const pct = Math.max(0, Math.min(100, acumulado / e.kcalEtapa * 100));
    let previsao = null, status = null;
    if (media && media > 0) {
      const falta = Math.max(0, e.kcalEtapa - acumulado);
      const prev = nutriDiaMais(hoje, Math.ceil(falta / media));
      previsao = prev;
      const atraso = Math.round((new Date(prev + "T12:00:00") - new Date(e.fimISO + "T12:00:00")) / 864e5);
      status = atraso <= 3 ? "ok" : atraso <= 21 ? "leve" : "fora";
    } else if (media !== null) status = "fora";
    const selo = status === "ok" ? ["No caminho", "#065F46", "#CCFBF1"] : status === "leve" ? ["Ajustar leve", "#92400E", "#FEF3C7"] : status === "fora" ? ["Fora do ritmo", "#991B1B", "#FEE2E2"] : ["Começando", "#5C5046", "#E6DED2"];
    const sugAjuste = Math.round(e.deficitDia / 10) * 10;
    const prot = info.proteina;
    const fixa = plano && plano.metaFixa;
    const ajusteAtual = plano && plano.objetivo === "emagrecer" ? nutriNum(plano.ajuste) : null;
    const precisaAplicar = !fixa && (Math.abs((ajusteAtual || 0) - sugAjuste) > 20 || (prot && Math.abs(nutriNum(metas && metas.prot) - prot) > 5));
    const aplicar = async () => {
      setMsg("salvando");
      const op = eBase && eBase.opcoes && eBase.opcoes[0];
      const novo = { ...(metas || {}), prot: prot || (metas && metas.prot), energia: { ...(plano || {}), objetivo: "emagrecer", ajuste: sugAjuste, metaFixa: null, fonte: plano && plano.fonte || (op && op.k) || null, fator: plano && plano.fator || 1.2, atualizadoEm: (/* @__PURE__ */ new Date()).toISOString() } };
      const ok = await nutriApi.salvarMetas(studentId, ownerId, novo);
      if (ok && onMetas) onMetas(novo);
      setMsg(ok ? "ok" : "erro");
    };
    const fmtD = (iso) => iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) : "";
    const fmt1 = (v) => (Math.round(v * 10) / 10).toFixed(1).replace(".", ",");
    const diasRest = Math.max(1, Math.round((new Date(e.fimISO + "T12:00:00") - new Date(hoje + "T12:00:00")) / 864e5));
    const faltaDia = media ? Math.max(10, Math.round(((e.kcalEtapa - acumulado) / diasRest - media) / 10) * 10) : 0;
    return /* @__PURE__ */ React.createElement("div", { style: { background: "#F8ECE4", border: "1.5px solid #EBCFBE", borderRadius: 16, padding: 14, marginBottom: 12, color: PR.escuro } },
      /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } },
        /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, fontWeight: 800, color: "#8F4426" } }, (e.final ? "Meta final" : "Etapa " + e.i) + " · rumo aos " + fmt1(e.W) + " kg"),
        /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, fontWeight: 800, color: selo[1], background: selo[2], borderRadius: 6, padding: "2px 8px", whiteSpace: "nowrap" } }, selo[0])),
      /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#8F4426", margin: "3px 0 10px" } }, "Dia " + diaN + " de " + e.dias + " · termina em " + fmtD(e.fimISO)),
      /* @__PURE__ */ React.createElement("div", { style: { height: 8, background: "#FDE7D6", borderRadius: 4, marginTop: 5, overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { width: pct + "%", height: 8, background: PR.laranja } })), React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 11, color: "#8F4426", marginTop: 4 } }, React.createElement("span", null, "início"), React.createElement("span", null, "meta")),
      !dados ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: PR.cinza, marginTop: 8 } }, "Calculando o seu ritmo...") : !(plano && plano.objetivo) ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#5C5046", marginTop: 8, lineHeight: 1.5 } }, "Seu personal vai definir a sua meta para esta etapa.") : previsao ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, lineHeight: 1.5, marginTop: 10, borderRadius: 9, padding: "8px 10px", background: status === "ok" ? "#ECFDF5" : "#FEF3C7", color: status === "ok" ? "#065F46" : "#92400E" } }, status === "ok" ? "Você está no ritmo para chegar aos " + fmt1(e.W) + " kg no prazo." : "Um pouco abaixo do ritmo. Capriche nos próximos dias para chegar no prazo.") : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#5C5046", marginTop: 8, lineHeight: 1.5 } }, media !== null && media <= 0 ? "Nos últimos dias, o consumo ficou acima do gasto. Vamos ajustar o ritmo?" : "Registre suas refeições por pelo menos 3 dias para ver se você está no ritmo."),
      fixa ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: PR.cinza, marginTop: 8 } }, "Meta do nutricionista em uso. A previsão usa os seus registros.") : null,
      msg === "ok" ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: PR.verde, fontWeight: 800, marginTop: 6 } }, "Meta atualizada.") : msg === "erro" ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#dc2626", fontWeight: 800, marginTop: 6 } }, "Não consegui salvar. Tente de novo.") : null);
  };
  const AGUA_COR = "#0284C7";
  const AguaCard = ({ ml, meta, onSomar, onAbrir }) => {
    const ok = meta && ml >= meta;
    const bt = { height: 34, padding: "0 10px", borderRadius: 17, border: "1.5px solid #BAE6FD", background: "#F0F9FF", color: "#075985", fontSize: 12.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 };
    return React.createElement(PrCard, { style: Object.assign({ padding: "8px 10px 9px 12px", borderRadius: 14, marginBottom: 10, flexShrink: 0 }, ok ? { background: "#F0FDF4", border: "1.5px solid #BBF7D0", boxShadow: "none" } : {}) },
      React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
        React.createElement("button", { type: "button", onClick: onAbrir, style: { flex: 1, minWidth: 0, background: "transparent", border: "none", padding: 0, textAlign: "left", cursor: "pointer", fontFamily: "inherit", color: PR.escuro } },
          React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 6, marginBottom: 5 } },
            React.createElement("span", { style: { fontSize: 13, fontWeight: 800, whiteSpace: "nowrap" } }, "Água ", React.createElement("span", { style: { color: ok ? "#15803D" : AGUA_COR } }, nutriFmtL(ml))),
            React.createElement("span", { style: { fontSize: 10.5, color: ok ? "#15803D" : PR.cinza, fontWeight: ok ? 800 : 400, whiteSpace: "nowrap" } }, !meta ? "sem meta" : ok ? "meta atingida" : "de " + nutriFmtL(meta))),
          React.createElement(PrBarra, { pct: meta ? ml / meta * 100 : 0, alt: 4, cor: ok ? "#16A34A" : AGUA_COR })),
        React.createElement("button", { type: "button", onClick: () => onSomar(200), "aria-label": "Somar um copo de 200 ml", style: bt }, "+200"),
        React.createElement("button", { type: "button", onClick: () => onSomar(500), "aria-label": "Somar uma garrafa de 500 ml", style: bt }, "+500")));
  };
  let pedidoRegistrarRef = 0;
  const TelaAlimentacao = ({ studentId, ownerId, studentData, abrirAtividade, onAtividadeAberta }) => {
    const [dia, setDia] = useState(nutriHoje());
    const [refeicoes, setRefeicoes] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [falhou, setFalhou] = useState(false);
    const [metas, setMetas] = useState(null);
    const [avalLista, setAvalLista] = useState([]);
    const [antroLista, setAntroLista] = useState([]);
    const [ckDia, setCkDia] = useState([]);
    const [atDia, setAtDia] = useState([]);
    const [modo, setModo] = useState(() => Date.now() - pedidoRegistrarRef < 3000 ? "registrar" : "dia");
    useEffect(() => {
      pedidoRegistrarRef = 0;
    }, []);
    useEffect(() => {
      if (abrirAtividade && !carregando) {
        setModo("atividade");
        if (onAtividadeAberta) onAtividadeAberta();
      }
    }, [abrirAtividade, carregando]);
    const [aba, setAba] = useState("dia");
    const [tipoSel, setTipoSel] = useState(null);
    const [detalhe, setDetalhe] = useState(null);
    const [grupo, setGrupo] = useState(null);
    const [apagando, setApagando] = useState(false);
    const [editandoRef, setEditandoRef] = useState(false);
    const [aguaAberta, setAguaAberta] = useState(false);
    const [aguaTxt, setAguaTxt] = useState("");
    const aguaSeq = useRef(0);
    useEffect(() => {
      (async () => {
        const m2 = await nutriApi.metas(studentId);
        setMetas(m2 || {});
        const al = await antroApi.listar(studentId);
        setAntroLista(al || []);
        try {
          const h = await nutriApi.headers();
          const r = await fetch(SUPA_URL + "/rest/v1/assessments?select=data&student_id=eq." + encodeURIComponent(studentId) + "&order=updated_at.desc&limit=20", { headers: h });
          if (r.ok) {
            const rows = await r.json();
            setAvalLista((rows || []).map((x) => x.data).filter(Boolean));
          }
        } catch (e) {
        }
      })();
    }, [studentId]);
    useEffect(() => {
      (async () => {
        setCarregando(true);
        const lista = await nutriApi.listar(studentId, dia, dia);
        setFalhou(lista === null);
        setRefeicoes((lista || []).sort((a, b) => (a.hora || "").localeCompare(b.hora || "")));
        setCarregando(false);
        const [ck, at] = await Promise.all([energiaApi.checkins(studentId, dia, dia), energiaApi.atividades(studentId, dia, dia)]);
        setCkDia(ck);
        setAtDia(at);
      })();
    }, [studentId, dia]);
    const totais = nutriSomar(refeicoes.map((r) => r.totais || {}));
    const med = antroMedidas(antroLista, avalLista, metas);
    const eBase = energiaBase(studentData, antroLista, med);
    const eEx = energiaExercicio(ckDia, atDia, eBase.peso)[dia] || { kcal: 0, itens: [] };
    const eDia = energiaDia(metas && metas.energia, eBase, eEx.kcal);
    const metasEf = (function() {
      const mm = metas || {};
      if (nutriNum(mm.prot) && nutriNum(mm.carb) && nutriNum(mm.gord) && nutriNum(mm.fibra)) return metas;
      const e0 = energiaDia(mm.energia, eBase, 0);
      const kRef = e0 && !e0.semTmb ? e0.meta : nutriNum(mm.kcal);
      const ob = mm.objetivo || (mm.energia && mm.energia.objetivo === "emagrecer" ? "gordura" : mm.energia && mm.energia.objetivo) || "manter";
      const peso = nutriNum(med.peso && med.peso.v || mm.peso || eBase.peso);
      const sug = nutriSugerirMacros(peso, ob, kRef);
      if (!sug) return metas;
      const n = { ...mm };
      ["prot", "carb", "gord", "fibra"].forEach((k) => {
        if (!nutriNum(n[k])) n[k] = sug[k];
      });
      return n;
    })();
    const aguaManual = nutriAguaDia(metas, dia);
    const aguaRefs = (refeicoes || []).filter((r) => r.date === dia || !r.date);
    const aguaMl = aguaManual + aguaRefs.reduce((t, r) => t + nutriLiqRef(r), 0);
    const aguaMeta = nutriMetaAgua(metas, eBase.peso);
    const mudarAgua = async (op) => {
      const antes = metas;
      const seq = ++aguaSeq.current;
      setMetas((p) => nutriAguaAplicar(p, dia, op));
      const r = await nutriApi.salvarAgua(studentId, ownerId, dia, op);
      if (seq !== aguaSeq.current) return;
      if (r) setMetas(r);
      else {
        setMetas(antes);
        alert("Não consegui salvar a água. Confira a conexão e tente de novo.");
      }
    };
    const somarAgua = (n) => {
      const ag = new Date();
      if (n > 0) mudarAgua({ add: Math.min(5e3, n), id: nutriId(), h: String(ag.getHours()).padStart(2, "0") + ":" + String(ag.getMinutes()).padStart(2, "0") });
    };
    const removerAgua = (id) => mudarAgua({ remove: id });
    const repetirHoje = async (r) => {
      const agora = new Date();
      const hojeD = nutriHoje();
      const nova = { ...r, id: nutriId(), date: hojeD, hora: String(agora.getHours()).padStart(2, "0") + ":" + String(agora.getMinutes()).padStart(2, "0"), origem: "repetida", createdAt: agora.toISOString() };
      const ok = await nutriApi.salvar(studentId, ownerId, nova);
      if (!ok) {
        alert("Não consegui repetir. Confira a conexão e tente de novo.");
        return;
      }
      setDetalhe(null);
      setGrupo(null);
      if (dia === hojeD) setRefeicoes((p) => [...p, nova].sort((a, b) => (a.hora || "").localeCompare(b.hora || "")));
      else alert("Refeição registrada em hoje.");
    };
    const salvarComoMarmita = async (r) => {
      const sug = (r.itens || []).slice(0, 2).map((i) => i.nome).join(" e ");
      const nome = window.prompt("Nome da marmita", sug ? "Marmita " + sug.toLowerCase() : "Minha marmita");
      if (!nome || !nome.trim()) return;
      const l = await nutriApi.salvarMarmitas(studentId, ownerId, (lista) => [...lista, { id: nutriId(), nome: nome.trim(), itens: r.itens || [], totais: r.totais || nutriSomar(r.itens || []), usos: 0, criadoPor: "aluno", criadoEm: new Date().toISOString() }]);
      alert(l ? "Marmita salva. Na próxima vez, toque em Registrar refeição e depois em Marmitas." : "Não consegui salvar a marmita. Tente de novo.");
    };
    const apagarAtividade = async (id) => {
      if (!window.confirm("Remover esta atividade?")) return;
      const ok = await energiaApi.removerAtividade(id);
      if (ok) setAtDia((p) => p.filter((a) => a.id !== id));
      else alert("Não consegui remover. Tente de novo.");
    };
    const ehHoje = dia === nutriHoje();
    const tituloDia = ehHoje ? "Hoje" : dia === nutriDiaMais(nutriHoje(), -1) ? "Ontem" : nutriDiaSemana(dia) + ", " + nutriDataCurta(dia);
    const salvarEdicaoRef = async (mud) => {
      if (!detalhe) return;
      const nova = { ...detalhe, tipo: mud.tipo, hora: mud.hora, editadoEm: (/* @__PURE__ */ new Date()).toISOString() };
      const ok = await nutriApi.salvar(studentId, ownerId, nova);
      if (!ok) {
        alert("Não consegui salvar a alteração. Confira a conexão e tente de novo.");
        return;
      }
      setRefeicoes((p) => p.map((r) => r.id === nova.id ? nova : r).sort((a, b) => (a.hora || "").localeCompare(b.hora || "")));
      setEditandoRef(false);
      setDetalhe(null);
      setGrupo(null);
    };
    const apagar = async () => {
      if (!detalhe || !window.confirm("Apagar este registro?")) return;
      setApagando(true);
      const ok = await nutriApi.remover(detalhe.id);
      setApagando(false);
      if (ok) {
        setRefeicoes((p) => p.filter((r) => r.id !== detalhe.id));
        setDetalhe(null);
        setGrupo(null);
      } else alert("Não consegui apagar. Tente de novo.");
    };
    if (modo === "registrar") {
      return /* @__PURE__ */ React.createElement(
        NutriRegistro,
        {
          dia,
          tipoInicial: tipoSel,
          studentId,
          ownerId,
          onCancelar: () => setModo("dia"),
          onSalvo: (r) => {
            setRefeicoes((p) => [...p, r].sort((a, b) => (a.hora || "").localeCompare(b.hora || "")));
            setModo("dia");
          }
        }
      );
    }
    if (modo === "atividade") {
      return /* @__PURE__ */ React.createElement("div", { style: { height: PR_ALT, overflowY: "auto", background: PR.fundo } }, /* @__PURE__ */ React.createElement(
        EnergiaAtividadeForm,
        {
          dia,
          peso: eBase.peso,
          studentId,
          ownerId,
          onCancelar: () => setModo("dia"),
          onSalvo: (a) => {
            setAtDia((p) => [...p, a]);
            setModo("dia");
          }
        }
      ));
    }
    if (modo === "meuplano") {
      return React.createElement(TelaMeuPlano, { studentId, ownerId, onVoltar: () => setModo("dia") });
    }
    if (modo === "deficit" && eDia && !eDia.semTmb) {
      return /* @__PURE__ */ React.createElement(
        EnergiaDeficitTela,
        {
          e: eDia,
          itens: eEx.itens,
          consumido: Math.round(totais.kcal),
          ehHoje: dia === nutriHoje(),
          tituloDia,
          peso: eBase.peso,
          simular: (k) => energiaDia(metas && metas.energia, eBase, eEx.kcal + k),
          onVoltar: () => setModo("dia"),
          onAtividade: () => setModo("atividade"),
          onApagarAtividade: apagarAtividade
        }
      );
    }
    if (modo === "metas") {
      return /* @__PURE__ */ React.createElement("div", { style: { height: PR_ALT, display: "flex", flexDirection: "column", background: PR.fundo } }, /* @__PURE__ */ React.createElement(PrTopo, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setModo("dia"), style: { background: "transparent", border: "none", padding: "6px 0", color: "#D8CEC2", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" } }, "‹ Voltar"), metas && metas.atualizadoPor ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: PR.cinzaClaro } }, "atualizado " + (metas.atualizadoPor === "aluno" ? "por você" : "pelo personal") + " em " + nutriDataCurta(metas.atualizadoEm)) : null), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 20, fontWeight: 800 } }, "Metas do dia"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: PR.cinzaClaro, marginTop: 2 } }, nutriTemPlanoNutri(metas) ? "Definidas pelo seu nutricionista e personal." : "Calculadas pelo seu personal com base na sua avaliação."))), /* @__PURE__ */ React.createElement(
        NutriMetasEditor,
        {
          compacto: true,
          studentId,
          ownerId,
          metas,
          papel: "aluno",
          pesoSugerido: med.peso,
          kcalRef: (function() {
            const r = energiaDia(metas && metas.energia, eBase, 0);
            return r && !r.semTmb ? r.meta : null;
          })(),
          objetivoPlano: metas && metas.energia && metas.energia.objetivo,
          tmbRef: energiaTmb(eBase, metas && metas.energia && metas.energia.fonte),
          onCancelar: () => setModo("dia"),
          onSalvo: (m2) => {
            setMetas(m2);
            setModo("dia");
          }
        }
      ));
    }
    const metaKcalDia = eDia && !eDia.semTmb ? eDia.meta : nutriNum(metas && metas.kcal);
    const registrados = {};
    refeicoes.forEach((r) => {
      registrados[r.tipo] = true;
    });
    const gradeTipos = NUTRI_TIPOS.filter((t) => t[0] !== "extra").map((t) => ({ k: t[0], nome: t[1], regs: refeicoes.filter((r) => r.tipo === t[0]) }));
    const extras = refeicoes.filter((r) => r.tipo === "extra");
    const outros = refeicoes.filter((r) => !NUTRI_TIPOS.some((t) => t[0] === r.tipo));
    if (outros.length) gradeTipos.push({ k: "outros", nome: "Outros", regs: outros });
    const tiposFeitos = gradeTipos.filter((g) => g.regs.length && g.k !== "outros").length;
    const nPrincipais = NUTRI_TIPOS.length - 1;
    const semMetas = !metaKcalDia && !(metasEf && (metasEf.prot || metasEf.kcal || metasEf.carb || metasEf.gord || metasEf.fibra));
    const obj = prObjetivo(metas);
    const objTxt = metas && metas.energia && metas.energia.objetivo ? metas.energia.metaFixa ? "Meta do nutricionista" : obj === "emagrecer" ? ["Objetivo: Emagrecer", "Déficit de " + nutriFmt(metas.energia.ajuste) + " kcal/dia"] : obj === "massa" ? ["Objetivo: Ganhar massa", "Superávit de " + nutriFmt(metas.energia.ajuste) + " kcal/dia"] : "Objetivo: manter" : obj === "emagrecer" ? "Objetivo: perder gordura" : obj === "massa" ? "Objetivo: ganhar massa" : obj === "manter" ? "Objetivo: manter" : "Seu acompanhamento";
    const cabecalho = /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 20, fontWeight: 800 } }, "Calorias"), (Array.isArray(objTxt) ? objTxt : [objTxt]).map((t, ix) => React.createElement("div", { key: ix, style: { fontSize: 12, color: PR.cinzaClaro, marginTop: ix ? 1 : 3, lineHeight: 1.35 } }, t))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexShrink: 0 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setModo("meuplano"), style: { height: 34, padding: "0 12px", borderRadius: 18, border: "none", background: PR.laranja, color: "#fff", fontSize: 12, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, "Meu plano"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setModo("metas"), style: { height: 34, padding: "0 12px", borderRadius: 18, border: "1px solid " + PR.borda, background: "transparent", color: "#D8CEC2", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, "Metas"))), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 4, background: PR.escuro2, borderRadius: 14, padding: 4 } }, [["dia", "Dia"], ["semana", "Semana"], ["mes", "Mês"]].map((a) => /* @__PURE__ */ React.createElement("button", { key: a[0], type: "button", onClick: () => setAba(a[0]), style: { height: 36, borderRadius: 10, border: "none", background: aba === a[0] ? PR.laranja : "transparent", color: aba === a[0] ? "#fff" : "#D8CEC2", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, a[1]))));
    if (aba !== "dia") return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(AlimPeriodo, { key: aba, modo: aba, studentId, studentData, metas: metasEf, antroLista, avalLista, cabecalho }));
    const eOk = eDia && !eDia.semTmb;
    const metaKcal = eOk ? eDia.meta : nutriNum(metas && metas.kcal);
    const resta = metaKcal ? metaKcal - Math.round(totais.kcal) : null;
    const m = metasEf || {};
    const setaDia = (lbl, n, off) => /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": lbl, disabled: off, onClick: () => setDia((d) => nutriDiaMais(d, n)), style: { width: 30, height: 30, borderRadius: 15, border: "1px solid " + PR.borda, background: "transparent", color: "#D8CEC2", cursor: off ? "default" : "pointer", opacity: off ? 0.3 : 1, fontSize: 15, lineHeight: 1, padding: 0 } }, n < 0 ? "‹" : "›");
    return /* @__PURE__ */ React.createElement("div", { style: { height: PR_ALT, display: "flex", flexDirection: "column", background: PR.fundo } }, /* @__PURE__ */ React.createElement(PrTopo, null, cabecalho, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6 } }, setaDia("Dia anterior", -1, false), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, fontWeight: 700, minWidth: 70, textAlign: "center" } }, tituloDia), setaDia("Próximo dia", 1, ehHoje)), eOk ? /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setModo("deficit"), style: { background: "transparent", border: "none", padding: "6px 0", color: PR.laranja2, fontSize: 12.5, fontWeight: 700, textDecoration: "underline", cursor: "pointer", fontFamily: "inherit" } }, "ver cálculo") : null), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 10 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: PR.cinzaClaro } }, resta === null ? "Consumido " + (ehHoje ? "hoje" : "no dia") : resta >= 0 ? "Ainda pode consumir" : eDia && eDia.sinal < 0 && !eDia.fixa ? "Passou do plano em" : "Passou da meta em"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 28, fontWeight: 800, color: kcalCor(resta, metaKcal) || PR.laranja2, lineHeight: 1.15 } }, nutriFmt(resta === null ? totais.kcal : Math.abs(resta)) + " kcal")), metaKcal ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: PR.cinzaClaro, textAlign: "right", lineHeight: 1.5 } }, "consumido ", /* @__PURE__ */ React.createElement("b", { style: { color: "#FBF8F4" } }, nutriFmt(totais.kcal)), /* @__PURE__ */ React.createElement("br", null), "meta ", /* @__PURE__ */ React.createElement("b", { style: { color: "#FBF8F4" } }, nutriFmt(metaKcal) + " kcal")) : null), metaKcal ? /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, /* @__PURE__ */ React.createElement(PrBarra, { pct: totais.kcal / metaKcal * 100, fundo: PR.escuro2, alt: 8, cor: kcalCor(resta, metaKcal) || void 0 })) : null,
      metaKcal && eDia && !eDia.semTmb && eDia.sinal < 0 && !eDia.fixa && eDia.exercicio > 0 && totais.kcal > 0 ? (function() {
        const realD = Math.round(eDia.gasto - totais.kcal), alvoD = eDia.ajuste || 0, excD = Math.round(totais.kcal - metaKcal);
        const okD = realD >= alvoD;
        const txt = (excD > 0 ? "O treino compensou " + nutriFmt(Math.min(eDia.exercicio, excD)) : "Treino de bônus +" + nutriFmt(eDia.exercicio)) + " · déficit do dia: " + nutriFmt(Math.max(0, realD)) + " de " + nutriFmt(alvoD);
        return React.createElement("button", { type: "button", onClick: () => setModo("deficit"), style: { marginTop: 8, width: "100%", textAlign: "left", border: "none", cursor: "pointer", fontFamily: "inherit", background: okD ? "rgba(134,239,172,0.14)" : "rgba(253,186,116,0.14)", color: okD ? "#86EFAC" : "#FDBA74", borderRadius: 10, padding: "7px 10px", fontSize: 12.5, fontWeight: 700, lineHeight: 1.35 } }, txt);
      })() : null, !metaKcal && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: PR.cinzaClaro, marginTop: 6 } }, refeicoes.length + " " + (refeicoes.length === 1 ? "refeição" : "refeições") + " · defina suas metas em Metas"))), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 auto", minHeight: 0, display: "flex", flexDirection: "column", padding: "10px 18px 4px" } }, semMetas && /* @__PURE__ */ React.createElement(PrCard, { onClick: () => setModo("metas"), style: { marginBottom: 10, padding: "10px 12px", background: "#F8ECE4", boxShadow: "none", border: "1.5px solid #EBCFBE", flexShrink: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 800, color: PR.laranjaTxt } }, "Defina suas metas do dia"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: PR.cinza, marginTop: 2 } }, "Calorias, proteína, carboidratos, gorduras, fibras e água já vêm sugeridos.")), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6, marginBottom: 10, flexShrink: 0 } }, NUTRI_MACROS.map((mc) => { const es = macroEstado(mc.k, totais[mc.k], m[mc.k]); return /* @__PURE__ */ React.createElement(PrCard, { key: mc.k, style: Object.assign({ padding: "8px 8px 9px", borderRadius: 14 }, es ? { background: es.bg, border: "1.5px solid " + es.borda, boxShadow: "none" } : {}) }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, color: PR.cinza, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, mc.k === "carb" ? "Carbo" : mc.nome), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 800, color: es ? es.txt : void 0 } }, nutriFmt(totais[mc.k]) + "g"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: es ? es.txt : PR.cinza, fontWeight: es ? 800 : 400, marginBottom: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, es ? es.rot : m[mc.k] ? "de " + nutriFmt(m[mc.k]) + "g" : "sem meta"), /* @__PURE__ */ React.createElement(PrBarra, { pct: m[mc.k] ? totais[mc.k] / m[mc.k] * 100 : 0, alt: 4, cor: es ? es.cor : void 0 })); })), React.createElement(AguaCard, { ml: aguaMl, meta: aguaMeta, onSomar: somarAgua, onAbrir: () => setAguaAberta(true) }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", margin: "0 0 6px", flexShrink: 0 } }, /* @__PURE__ */ React.createElement(PrRotulo, null, ehHoje ? "Refeições de hoje" : "Refeições do dia"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11.5, fontWeight: 800, color: PR.cinza } }, tiposFeitos + " de " + nPrincipais)), carregando ? /* @__PURE__ */ React.createElement("div", { style: { padding: "20px 0", textAlign: "center", color: PR.cinzaClaro, fontSize: 13 } }, "Carregando...") : /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto" } }, dia === nutriHoje() && /* @__PURE__ */ React.createElement(CalEtapaCard, { studentId, ownerId, studentData, antroLista, metas, eBase, onMetas: setMetas }), falhou && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#dc2626", marginBottom: 8 } }, "Não consegui carregar os registros. Confira a conexão."), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 6 } }, gradeTipos.map((g) => {
      const n = g.regs.length;
      if (!n) return /* @__PURE__ */ React.createElement("button", { key: g.k, type: "button", onClick: () => {
        setTipoSel(g.k);
        setModo("registrar");
      }, style: { height: 50, boxSizing: "border-box", textAlign: "left", background: "transparent", border: "1.5px dashed #D8CEC2", borderRadius: 13, padding: "6px 10px", cursor: "pointer", fontFamily: "inherit", color: PR.escuro, minWidth: 0 } }, /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 13, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, "+ " + g.nome), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 11, color: PR.cinza } }, "toque para registrar"));
      const t = nutriSomar(g.regs.map((r) => r.totais || {}));
      return /* @__PURE__ */ React.createElement("button", { key: g.k, type: "button", onClick: () => {
        if (n === 1) setDetalhe(g.regs[0]);
        else setGrupo(g);
      }, style: { height: 50, boxSizing: "border-box", textAlign: "left", background: "#fff", border: "none", borderLeft: "3px solid " + PR.laranja, borderRadius: 13, boxShadow: PR.sombra, padding: "6px 10px", cursor: "pointer", fontFamily: "inherit", color: PR.escuro, minWidth: 0 } }, /* @__PURE__ */ React.createElement("span", { style: { display: "flex", justifyContent: "space-between", gap: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, fontWeight: 800, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, g.nome), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, fontWeight: 800 } }, nutriFmt(t.kcal))), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 11, color: PR.cinza, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, (n === 1 ? (g.regs[0].hora || "").slice(0, 5) : n + " registros") + " · " + nutriFmtG(t.prot) + " g proteína"));
    }), (function() {
      const n = extras.length;
      const abrir = () => {
        if (!n) {
          setTipoSel("extra");
          setModo("registrar");
        } else if (n === 1) setDetalhe(extras[0]);
        else setGrupo({ k: "extra", nome: "Extras", regs: extras });
      };
      const t = nutriSomar(extras.map((r) => r.totais || {}));
      return /* @__PURE__ */ React.createElement("div", { style: { gridColumn: "1 / -1", display: "flex", gap: 7 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: abrir, style: { flex: 1, minWidth: 0, height: 42, boxSizing: "border-box", textAlign: "left", background: n ? "#fff" : "transparent", border: n ? "none" : "1.5px dashed #D8CEC2", borderLeft: n ? "3px solid " + PR.verde : void 0, borderRadius: 13, boxShadow: n ? PR.sombra : "none", padding: "4px 10px", cursor: "pointer", fontFamily: "inherit", color: PR.escuro, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 13, fontWeight: 800 } }, n ? "Extras" : "+ Extras"), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 11, color: PR.cinza, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, n ? (n === 1 ? "1 registro" : n + " registros") + " · " + nutriFmtG(t.prot) + " g proteína" : "beliscou algo fora das refeições?")), n ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, fontWeight: 800, whiteSpace: "nowrap" } }, nutriFmt(t.kcal)) : null), n ? /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": "Adicionar extra", onClick: () => {
        setTipoSel("extra");
        setModo("registrar");
      }, style: { width: 42, height: 42, borderRadius: 13, border: "1.5px dashed #D8CEC2", background: "transparent", fontSize: 20, color: PR.escuro, cursor: "pointer", flexShrink: 0, padding: 0 } }, "+") : null);
    })())), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, marginTop: 8, flexShrink: 0 } }, /* @__PURE__ */ React.createElement(NutriBotao, { onClick: () => {
      setTipoSel(null);
      setModo("registrar");
    }, style: { height: 48, flex: 1 } }, /* @__PURE__ */ React.createElement(NutriCamera, null), "Registrar refeição"), eOk && /* @__PURE__ */ React.createElement(NutriBotao, { tipo: "sec", onClick: () => setModo("atividade"), style: { height: 48, width: "auto", flex: "0 0 auto", padding: "0 14px", fontSize: 13 } }, "+ Atividade")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, color: PR.cinzaClaro, textAlign: "center", marginTop: 4, flexShrink: 0 } }, "Valores estimados. A foto é lida e descartada.")), aguaAberta && React.createElement(Modal, { title: "Água · " + tituloDia, onClose: () => {
      setAguaAberta(false);
      setAguaTxt("");
    } }, React.createElement("div", { style: { textAlign: "center", margin: "4px 0 8px" } },
      React.createElement("div", { style: { fontSize: 30, fontWeight: 800, color: aguaMeta && aguaMl >= aguaMeta ? "#15803D" : AGUA_COR } }, nutriFmtL(aguaMl)),
      React.createElement("div", { style: { fontSize: 13, color: "#7A6B5F" } }, aguaMeta ? aguaMl >= aguaMeta ? "Meta de " + nutriFmtL(aguaMeta) + " atingida" : "Faltam " + nutriFmtL(aguaMeta - aguaMl) + " para a meta de " + nutriFmtL(aguaMeta) : "Defina a meta de água em Metas")),
    React.createElement("div", { style: { height: 6, background: "#E6DED2", borderRadius: 3, margin: "6px 0 14px" } }, React.createElement("div", { style: { height: 6, borderRadius: 3, width: (aguaMeta ? Math.min(100, aguaMl / aguaMeta * 100) : 0) + "%", background: aguaMeta && aguaMl >= aguaMeta ? "#16A34A" : AGUA_COR } })),
    React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6, marginBottom: 8 } }, [150, 200, 300, 500].map((v) => React.createElement("button", { key: v, type: "button", onClick: () => somarAgua(v), style: { height: 44, borderRadius: 12, border: "1.5px solid #BAE6FD", background: "#F0F9FF", color: "#075985", fontSize: 14, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, "+" + v))),
    React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 14 } },
      React.createElement("input", { inputMode: "numeric", value: aguaTxt, onChange: (e) => setAguaTxt(e.target.value.replace(/[^0-9]/g, "").slice(0, 4)), placeholder: "Outro valor em ml", style: { flex: 1, minWidth: 0, height: 42, borderRadius: 12, border: "1.5px solid #E6DED2", padding: "0 12px", fontSize: 15, fontFamily: "inherit" } }),
      React.createElement("button", { type: "button", onClick: () => {
        const v = nutriNum(aguaTxt);
        if (!v) return;
        somarAgua(v);
        setAguaTxt("");
      }, style: { height: 42, padding: "0 16px", borderRadius: 12, border: "none", background: AGUA_COR, color: "#fff", fontSize: 14, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, "Somar")),
    (() => {
      const lst = nutriAguaLista(metas, dia).map((x) => ({ ...x, tipo: "a" }));
      aguaRefs.forEach((r) => nutriLiqItens(r).forEach((x, ix) => lst.push({ id: r.id + "-" + ix, h: r.hora || "", ml: x.ml, tipo: "r", nome: x.nome + " · " + nutriTipoNome(r.tipo).toLowerCase() })));
      lst.sort((a, b) => (b.h || "").localeCompare(a.h || ""));
      return React.createElement("div", null,
        React.createElement("div", { style: { fontSize: 11, fontWeight: 800, color: "#A0928A", letterSpacing: 0.3 } }, ehHoje ? "O QUE VOCÊ TOMOU HOJE" : "O QUE VOCÊ TOMOU NESSE DIA"),
        !lst.length && React.createElement("div", { style: { fontSize: 13, color: "#A0928A", padding: "12px 0" } }, "Nada registrado ainda."),
        lst.map((x) => React.createElement("div", { key: x.id, style: { display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid #EFEAE3" } },
          React.createElement("span", { style: { fontSize: 12.5, fontWeight: 800, color: "#7A6B5F", width: 42, flexShrink: 0 } }, x.h || "—"),
          React.createElement("span", { style: { width: 28, height: 28, borderRadius: 9, background: x.tipo === "a" ? "#F0F9FF" : "#F8ECE4", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, flexShrink: 0 } }, x.tipo === "a" ? "💧" : "🍽️"),
          React.createElement("div", { style: { flex: 1, minWidth: 0 } }, React.createElement("div", { style: { fontSize: 14, fontWeight: 800, color: PR.escuro } }, x.ml + " ml"), React.createElement("div", { style: { fontSize: 11.5, color: "#7A6B5F" } }, x.tipo === "a" ? x.antigo ? "registrado antes" : "água" : x.nome)),
          x.tipo === "a" && React.createElement("button", { type: "button", "aria-label": "Remover", onClick: () => removerAgua(x.id), style: { background: "transparent", border: "none", color: "#A0928A", fontSize: 18, cursor: "pointer", padding: "2px 6px", fontFamily: "inherit" } }, "×"))),
        React.createElement("div", { style: { fontSize: 11, color: "#A0928A", marginTop: 8, lineHeight: 1.45 } }, "💧 água que você somou · 🍽️ bebida registrada numa refeição. Para tirar uma bebida da refeição, abra a refeição."));
    })()), grupo && !detalhe && /* @__PURE__ */ React.createElement(Modal, { title: grupo.nome, onClose: () => setGrupo(null) }, grupo.regs.map((r) => /* @__PURE__ */ React.createElement("button", { key: r.id, type: "button", onClick: () => setDetalhe(r), style: { width: "100%", display: "flex", justifyContent: "space-between", gap: 10, padding: "12px 0", border: "none", borderBottom: "1px solid #EFEAE3", background: "transparent", cursor: "pointer", fontFamily: "inherit", color: PR.escuro, textAlign: "left" } }, /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 14, fontWeight: 700 } }, (r.hora || "").slice(0, 5)), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 12, color: "#7A6B5F" } }, nutriLinhaMacros(r.totais || {}))), /* @__PURE__ */ React.createElement("b", { style: { fontSize: 14, whiteSpace: "nowrap" } }, nutriFmt((r.totais || {}).kcal), " kcal")))), detalhe && /* @__PURE__ */ React.createElement(Modal, { title: nutriTipoNome(detalhe.tipo) + " · " + (detalhe.hora || ""), onClose: () => {
      setEditandoRef(false);
      setDetalhe(null);
    } }, (detalhe.itens || []).map((i, idx) => /* @__PURE__ */ React.createElement("div", { key: idx, style: { display: "flex", justifyContent: "space-between", gap: 10, padding: "10px 0", borderBottom: "1px solid #EFEAE3" } }, /* @__PURE__ */ React.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700 } }, i.nome), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F" } }, (nutriNum(i.gramas) ? nutriFmt(i.gramas) + " g · " : "") + nutriLinhaMacros(i))), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, fontWeight: 700, whiteSpace: "nowrap" } }, nutriFmt(i.kcal), " kcal"))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", padding: "12px 0", fontWeight: 800 } }, /* @__PURE__ */ React.createElement("span", null, "Total"), /* @__PURE__ */ React.createElement("span", null, nutriFmt((detalhe.totais || {}).kcal), " kcal")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", marginBottom: 16 } }, nutriLinhaMacros(detalhe.totais || {})), editandoRef ? React.createElement(NutriEditarRef, { refeicao: detalhe, onSalvar: salvarEdicaoRef, onCancelar: () => setEditandoRef(false) }) : React.createElement("button", { type: "button", onClick: () => setEditandoRef(true), style: { width: "100%", height: 44, marginBottom: 10, borderRadius: 22, border: "1.5px solid #E6DED2", background: "#fff", fontSize: 13, fontWeight: 700, color: "#1C1812", cursor: "pointer", fontFamily: "inherit" } }, "✏️ Mudar refeição ou horário"), React.createElement("div", { style: { display: "flex", gap: 8, marginBottom: 10 } }, React.createElement("button", { type: "button", onClick: () => repetirHoje(detalhe), style: { flex: 1, height: 44, borderRadius: 22, border: "1.5px solid #E6DED2", background: "#fff", fontSize: 13, fontWeight: 700, color: "#1C1812", cursor: "pointer", fontFamily: "inherit" } }, "🔁 Repetir hoje"), React.createElement("button", { type: "button", onClick: () => salvarComoMarmita(detalhe), style: { flex: 1, height: 44, borderRadius: 22, border: "1.5px solid #EBCFBE", background: "#F8ECE4", fontSize: 13, fontWeight: 800, color: "#B85C38", cursor: "pointer", fontFamily: "inherit" } }, "🍱 Salvar como marmita")), /* @__PURE__ */ React.createElement(NutriBotao, { tipo: "sec", onClick: apagar, disabled: apagando, style: { color: "#dc2626" } }, apagando ? "Apagando..." : "Apagar registro")));
  };
  const ANTRO_MEMBROS = [["bracoRelaxado", "Braço relaxado"], ["bracoContraido", "Braço contraído"], ["antebraco", "Antebraço"], ["coxa", "Coxa"], ["panturrilha", "Panturrilha"]];
  const ANTRO_TRONCO = [["torax", "Tórax"], ["cintura", "Cintura"], ["abdomen", "Abdômen"], ["quadril", "Quadril"]];
  const ANTRO_DOBRAS = [["peitoral", "Peitoral"], ["axilar", "Axilar média"], ["triceps", "Tríceps"], ["subescapular", "Subescapular"], ["abdominal", "Abdominal"], ["suprailiaca", "Suprailíaca"], ["coxa", "Coxa"]];
  const ANTRO_BIO = [["gordura", "Gordura corporal", "%"], ["massaGorda", "Massa de gordura", "kg"], ["massaMagra", "Massa magra", "kg"], ["mme", "Massa muscular esquelética", "kg"], ["agua", "Água corporal", "L"], ["visceral", "Gordura visceral", "nível"], ["tmb", "Taxa metabólica basal", "kcal"]];
  const ANTRO_LARANJA = "#FF5603";
  const ANTRO_LARANJA_TXT = "#B85C38";
  const ANTRO_ESCURO = "#1C1812";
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
  const AntroCampo = ({ rotulo, valor, onChange, largura, un, destaque }) => /* @__PURE__ */ React.createElement("label", { style: { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#7A6B5F", minWidth: 0 } }, /* @__PURE__ */ React.createElement("span", null, rotulo, un ? " (" + un + ")" : ""), /* @__PURE__ */ React.createElement(
    "input",
    {
      inputMode: "decimal",
      value: valor || "",
      onChange: (e) => onChange(e.target.value.replace(/[^0-9.,]/g, "")),
      placeholder: "—",
      style: { width: largura || "100%", boxSizing: "border-box", height: 42, borderRadius: 10, border: "1.5px solid " + (destaque ? ANTRO_LARANJA : "#E6DED2"), padding: "0 10px", fontSize: 16, fontWeight: 700, fontFamily: "inherit", color: ANTRO_ESCURO, background: "#fff" }
    }
  ));
  const AntroBloco = ({ titulo, extra, children, escuro }) => /* @__PURE__ */ React.createElement("div", { style: { background: escuro ? ANTRO_ESCURO : "#fff", color: escuro ? "#FBF8F4" : ANTRO_ESCURO, border: escuro ? "none" : "1.5px solid #E6DED2", borderRadius: 16, padding: "14px 16px", marginBottom: 12 } }, (titulo || extra) && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, marginBottom: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 800 } }, titulo), extra ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: escuro ? "#D8CEC2" : "#7A6B5F", textAlign: "right" } }, extra) : null), children);
  const AntroBotao = ({ children, onClick, tipo, disabled, style }) => {
    const s = tipo === "sec" ? { border: "1.5px solid #E6DED2", background: "#fff", color: ANTRO_ESCURO } : tipo === "perigo" ? { border: "1.5px solid #fecaca", background: "#fff", color: "#dc2626" } : { border: "none", background: ANTRO_LARANJA, color: "#fff" };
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
    return /* @__PURE__ */ React.createElement("div", null, abas.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 4, background: "#EFEAE3", borderRadius: 14, padding: 4, marginBottom: 12 } }, abas.map((a) => /* @__PURE__ */ React.createElement("button", { key: a[0], type: "button", onClick: () => setAba(a[0]), style: { height: 40, borderRadius: 10, border: "none", background: aba === a[0] ? ANTRO_ESCURO : "transparent", color: aba === a[0] ? "#fff" : ANTRO_ESCURO, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, a[1]))), /* @__PURE__ */ React.createElement(AntroBloco, { titulo: papel === "aluno" ? "Seus dados" : "Básico", extra: veioDoUltimo ? "do último registro (" + dataUltimo + ")" : papel === "aluno" ? "obrigatório" : null }, /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 } }, /* @__PURE__ */ React.createElement(AntroCampo, { rotulo: "Peso", un: "kg", valor: f.peso, onChange: set("peso"), destaque: papel === "aluno" && !peso }), /* @__PURE__ */ React.createElement(AntroCampo, { rotulo: "Altura", un: "cm", valor: f.altura, onChange: set("altura"), destaque: papel === "aluno" && !altura }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#7A6B5F" } }, /* @__PURE__ */ React.createElement("span", null, "IMC"), /* @__PURE__ */ React.createElement("div", { style: { height: 42, borderRadius: 10, background: "#FBF8F4", display: "flex", alignItems: "center", padding: "0 10px", fontSize: 16, fontWeight: 700, color: ANTRO_ESCURO } }, base.imc ? antroFmt(base.imc, 1) : "—"))), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#7A6B5F", marginTop: 10 } }, /* @__PURE__ */ React.createElement("span", null, papel === "aluno" ? "Data do exame" : "Data da avaliação"), /* @__PURE__ */ React.createElement("input", { type: "date", value: f.date, onChange: (e) => set("date")(e.target.value), style: { height: 42, borderRadius: 10, border: "1.5px solid #E6DED2", padding: "0 10px", fontSize: 15, fontFamily: "inherit", color: ANTRO_ESCURO, background: "#fff" } }))), aba === "medidas" && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(AntroBloco, { titulo: "Membros (cm)", extra: "direito · esquerdo · diferença" }, ANTRO_MEMBROS.map((m) => {
      const d = antroNum(f["m_" + m[0] + "_d"]), e = antroNum(f["m_" + m[0] + "_e"]);
      const dif = d && e ? Math.abs(d - e) : null;
      return /* @__PURE__ */ React.createElement("div", { key: m[0], style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 14, minWidth: 0 } }, m[1]), /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", "aria-label": m[1] + " direito", placeholder: "D", value: f["m_" + m[0] + "_d"] || "", onChange: (ev) => set("m_" + m[0] + "_d")(ev.target.value.replace(/[^0-9.,]/g, "")), style: { width: 58, height: 40, borderRadius: 10, border: "1.5px solid #E6DED2", textAlign: "center", fontSize: 15, fontWeight: 700, fontFamily: "inherit", color: ANTRO_ESCURO } }), /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", "aria-label": m[1] + " esquerdo", placeholder: "E", value: f["m_" + m[0] + "_e"] || "", onChange: (ev) => set("m_" + m[0] + "_e")(ev.target.value.replace(/[^0-9.,]/g, "")), style: { width: 58, height: 40, borderRadius: 10, border: "1.5px solid #E6DED2", textAlign: "center", fontSize: 15, fontWeight: 700, fontFamily: "inherit", color: ANTRO_ESCURO } }), /* @__PURE__ */ React.createElement("span", { style: { width: 34, textAlign: "right", fontSize: 12, fontWeight: dif > 2 ? 700 : 500, color: dif > 2 ? ANTRO_LARANJA_TXT : "#7A6B5F" } }, dif !== null ? antroFmt(dif, 1) : ""));
    }), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#7A6B5F" } }, "Diferença em laranja quando passa de 2 cm entre os lados.")), /* @__PURE__ */ React.createElement(AntroBloco, { titulo: "Tronco (cm)" }, /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } }, ANTRO_TRONCO.map((t) => /* @__PURE__ */ React.createElement(AntroCampo, { key: t[0], rotulo: t[1], valor: f["t_" + t[0]], onChange: set("t_" + t[0]) })))), /* @__PURE__ */ React.createElement(AntroBloco, { titulo: "Calculado", escuro: true }, /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { background: "#2E2820", borderRadius: 12, padding: "10px 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#D8CEC2" } }, "Cintura / quadril"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800 } }, base.rcq ? antroFmt(base.rcq, 2) : "—"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: rcqAlto ? "#fdba74" : "#A0928A" } }, base.rcq ? rcqAlto ? "acima de " + (sexo === "F" ? "0,85" : "0,90") : "dentro da referência" : "informe cintura e quadril")), /* @__PURE__ */ React.createElement("div", { style: { background: "#2E2820", borderRadius: 12, padding: "10px 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#D8CEC2" } }, "Cintura / estatura"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800 } }, base.rcest ? antroFmt(base.rcest, 2) : "—"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: base.rcest > 0.5 ? "#fdba74" : "#A0928A" } }, base.rcest ? base.rcest > 0.5 ? "acima de 0,50" : "até 0,50" : "informe cintura e altura"))))), aba === "dobras" && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(AntroBloco, { titulo: "Protocolo", extra: (sexo === "F" ? "Feminino" : sexo === "M" ? "Masculino" : "Sexo não informado") + (idade ? " · " + idade + " anos" : "") }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, [3, 7].map((n) => /* @__PURE__ */ React.createElement("button", { key: n, type: "button", onClick: () => set("protocolo")(n), style: { flex: 1, height: 44, borderRadius: 22, border: "1.5px solid " + (f.protocolo === n ? ANTRO_ESCURO : "#E6DED2"), background: f.protocolo === n ? ANTRO_ESCURO : "#fff", color: f.protocolo === n ? "#fff" : ANTRO_ESCURO, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, "Jackson & Pollock ", n))), (!sexo || !idade) && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#dc2626", marginTop: 10 } }, "Para calcular o % de gordura, preencha sexo e data de nascimento na ficha do aluno.")), /* @__PURE__ */ React.createElement(AntroBloco, { titulo: "Dobras (mm)", extra: "lado direito" }, sitios.map((k) => /* @__PURE__ */ React.createElement("div", { key: k, style: { display: "flex", alignItems: "center", gap: 10, marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 14 } }, nomeDobra(k)), /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", "aria-label": nomeDobra(k) + " em milímetros", value: f["d_" + k] || "", onChange: (ev) => set("d_" + k)(ev.target.value.replace(/[^0-9.,]/g, "")), placeholder: "—", style: { width: 72, height: 42, borderRadius: 10, border: "1.5px solid #E6DED2", textAlign: "center", fontSize: 16, fontWeight: 700, fontFamily: "inherit", color: ANTRO_ESCURO } })))), /* @__PURE__ */ React.createElement(AntroBloco, { escuro: true }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "baseline", gap: 8, marginBottom: 10 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 34, fontWeight: 800, color: "#fdba74" } }, calcDob ? antroFmt(calcDob.gordura, 1) + "%" : "—"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: "#D8CEC2" } }, "de gordura corporal")), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 } }, [["Soma", calcDob ? antroFmt(calcDob.soma, 1) + " mm" : "—"], ["Massa gorda", calcDob && calcDob.massaGorda ? antroFmt(calcDob.massaGorda, 1) + " kg" : "—"], ["Massa magra", calcDob && calcDob.massaMagra ? antroFmt(calcDob.massaMagra, 1) + " kg" : "—"]].map((x) => /* @__PURE__ */ React.createElement("div", { key: x[0], style: { background: "#2E2820", borderRadius: 12, padding: "9px 10px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#D8CEC2" } }, x[0]), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 800 } }, x[1])))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#A0928A", marginTop: 10 } }, "Jackson & Pollock ", f.protocolo, " dobras, equação de Siri.", peso ? "" : " Informe o peso para ver massa gorda e magra."))), aba === "bio" && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(AntroBloco, { titulo: papel === "aluno" ? "Resultado do laudo" : "Bioimpedância", extra: "preencha o que tiver" }, /* @__PURE__ */ React.createElement("label", { style: { display: "flex", flexDirection: "column", gap: 4, fontSize: 12, color: "#7A6B5F", marginBottom: 10 } }, /* @__PURE__ */ React.createElement("span", null, "Aparelho"), /* @__PURE__ */ React.createElement("input", { value: f.aparelho || "", onChange: (e) => set("aparelho")(e.target.value), placeholder: "Ex.: InBody 270, Tanita BC-601", style: { height: 42, borderRadius: 10, border: "1.5px solid #E6DED2", padding: "0 10px", fontSize: 15, fontFamily: "inherit", color: ANTRO_ESCURO } })), ANTRO_BIO.map((b) => /* @__PURE__ */ React.createElement("div", { key: b[0], style: { display: "flex", alignItems: "center", gap: 10, marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { flex: 1, fontSize: 14, minWidth: 0 } }, b[1]), /* @__PURE__ */ React.createElement("input", { inputMode: "decimal", "aria-label": b[1], value: f["b_" + b[0]] || "", onChange: (ev) => set("b_" + b[0])(ev.target.value.replace(/[^0-9.,]/g, "")), placeholder: "—", style: { width: 84, height: 42, borderRadius: 10, border: "1.5px solid #E6DED2", textAlign: "center", fontSize: 16, fontWeight: 700, fontFamily: "inherit", color: ANTRO_ESCURO } }), /* @__PURE__ */ React.createElement("span", { style: { width: 36, fontSize: 12, color: "#7A6B5F" } }, b[2]))), papel === "aluno" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F" } }, "O nome do aparelho fica no topo do laudo. Ajuda a comparar os próximos exames.")), papel === "aluno" && /* @__PURE__ */ React.createElement("div", { style: { background: "#F8ECE4", borderRadius: 12, padding: "12px 14px", fontSize: 13, color: "#7c2d12", lineHeight: 1.45, marginBottom: 12 } }, 'Os números já aparecem na sua evolução, marcados como "aguardando conferência" até seu personal revisar.')), erro && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#dc2626", textAlign: "center", marginBottom: 10 } }, erro), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, onCancelar && /* @__PURE__ */ React.createElement(AntroBotao, { tipo: "sec", onClick: onCancelar, style: { flex: 1 } }, "Cancelar"), /* @__PURE__ */ React.createElement(AntroBotao, { onClick: salvar, disabled: salvando, style: { flex: 1.4 } }, salvando ? "Salvando..." : papel === "aluno" ? "Enviar para o personal" : pendente ? "Salvar e confirmar" : "Salvar avaliação")), onApagar && rec && rec.id && /* @__PURE__ */ React.createElement(AntroBotao, { tipo: "perigo", onClick: onApagar, style: { marginTop: 10, height: 44, fontSize: 14 } }, "Apagar esta avaliação"));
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
    const corDe = (l) => l.melhorou === true ? ANTRO_VERDE : l.melhorou === false ? ANTRO_LARANJA_TXT : "#7A6B5F";
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#7A6B5F", marginBottom: 10 } }, ord.length, " ", ord.length === 1 ? "avaliação" : "avaliações", " · ", ord.length > 1 ? "de " + antroDataCurta(ord[0].date) + " a " + antroDataCurta(ord[ord.length - 1].date) : antroData(ord[0].date)), pendentes.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { background: "#F8ECE4", border: "1.5px solid #EBCFBE", borderRadius: 12, padding: "10px 12px", marginBottom: 12, fontSize: 13, color: "#7c2d12", lineHeight: 1.45 } }, papel === "aluno" ? "Seu laudo de " + antroDataCurta(pendentes[pendentes.length - 1].date) + " está aguardando a conferência do seu personal." : pendentes.length + " " + (pendentes.length === 1 ? "laudo lançado pelo aluno aguardando" : "laudos lançados pelo aluno aguardando") + " sua conferência."), destaques.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { background: ANTRO_ESCURO, color: "#FBF8F4", borderRadius: 18, padding: 16, marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#D8CEC2", marginBottom: 10 } }, "Desde a primeira avaliação"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(" + destaques.length + ", minmax(0, 1fr))", gap: 8 } }, destaques.map((l) => /* @__PURE__ */ React.createElement("div", { key: l.ind.k, style: { background: "#2E2820", borderRadius: 12, padding: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 19, fontWeight: 800, color: "#fdba74" } }, (l.dif > 0 ? "+" : "") + antroFmt(l.dif, l.ind.d) + l.ind.un), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#E6DED2", lineHeight: 1.3 } }, l.ind.curto))))), linhas.map((l) => {
      const ult = l.pts.slice(-6);
      const vals = ult.map((p) => p.v);
      const min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
      return /* @__PURE__ */ React.createElement("div", { key: l.ind.k, style: { background: "#fff", border: "1.5px solid #E6DED2", borderRadius: 14, padding: "12px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F" } }, l.ind.nome), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800, color: ANTRO_ESCURO } }, antroFmt(l.fim.v, l.ind.d) + l.ind.un, l.fim.r.status === "pendente" ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: ANTRO_LARANJA_TXT, marginLeft: 6 } }, "aguardando conferência") : null), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700, color: corDe(l) } }, l.pts.length > 1 ? (l.dif > 0 ? "+" : "") + antroFmt(l.dif, l.ind.d) + l.ind.un + " desde " + antroDataCurta(l.ini.r.date) : "primeiro registro em " + antroDataCurta(l.fim.r.date))), /* @__PURE__ */ React.createElement("div", { "aria-hidden": "true", style: { display: "flex", alignItems: "flex-end", gap: 4, height: 44, width: 92 } }, ult.map((p, i) => {
        const h = max === min ? 28 : Math.round(12 + (p.v - min) / (max - min) * 32);
        const ultima = i === ult.length - 1;
        const cor = !ultima ? "#D8CEC2" : l.melhorou === true ? ANTRO_VERDE : l.melhorou === false ? "#ea580c" : "#7A6B5F";
        return /* @__PURE__ */ React.createElement("div", { key: i, style: { flex: 1, height: h, borderRadius: "4px 4px 0 0", background: cor, opacity: p.r.status === "pendente" ? 0.55 : 1 } });
      })));
    }), variosAparelhos && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", margin: "6px 2px 0", lineHeight: 1.45 } }, "Há laudos de aparelhos diferentes. Valores de bioimpedância de marcas diferentes não se comparam bem."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 14, fontSize: 11, color: "#7A6B5F", margin: "10px 2px 0", flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: ANTRO_VERDE } }), "melhorou"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: "#ea580c" } }), "piorou"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: "#7A6B5F" } }), "sem direção (peso)")));
  };
  const AntroAluno = ({ studentId, ownerId, studentData, onIrCalorias, bloqueado360, avaliacaoEl }) => {
    const [lista, setLista] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [lancando, setLancando] = useState(false);
    const [aberto, setAberto] = useState(true);
    const [fontes, setFontes] = useState({ aval: [], metas: null });
    const [vendo, setVendo] = useState(null);
    let [abaEv, setAbaEvRaw] = useState(() => {
      try {
        return sessionStorage.getItem("lv_ev_aba") || "corpo";
      } catch (e) {
        return "corpo";
      }
    });
    const setAbaEv = (k) => {
      setAbaEvRaw(k);
      try {
        sessionStorage.setItem("lv_ev_aba", k);
      } catch (e) {}
    };
    const [docsAviso, setDocsAviso] = useState(0);
    useEffect(() => {
      let vivo = true;
      if (window.LongevusDocumentos && window.LongevusDocumentos.api) {
        window.LongevusDocumentos.api.listar(studentId).then((l) => {
          if (vivo) setDocsAviso((l || []).filter((d) => d.status === "recusado").length);
        });
      }
      return () => {
        vivo = false;
      };
    }, [studentId, abaEv]);
    const [dispEv, setDispEv] = useState(null);
    useEffect(() => {
      let vivo = true;
      if (window.LongevusEvolucaoAluno && window.LongevusEvolucaoAluno.disponibilidade) {
        window.LongevusEvolucaoAluno.disponibilidade(studentId).then((d) => {
          if (vivo) setDispEv(d);
        });
      }
      return () => {
        vivo = false;
      };
    }, [studentId]);
    const sd = studentData || {};
    const LA = window.LongevusAntropometria;
    const stRel = { id: studentId, name: sd.name || sd.nome || "", sex: sd.sex, dob: sd.dob };
    const liberadas = lista.filter((r) => r.liberadoAluno && r.status !== "pendente").slice().reverse();
    const anteriorDe = (r) => LA && LA.anteriorDe ? LA.anteriorDe(lista, r) : null;
    const baixar = (r) => {
      if (LA && LA.imprimir) LA.imprimir({ st: stRel, rec: r, anterior: anteriorDe(r) });
    };
    useEffect(() => {
      (async () => {
        setCarregando(true);
        const [l, fm] = await Promise.all([antroApi.listar(studentId), antroApi.fontesMedidas(studentId)]);
        setLista(l || []);
        setFontes(fm);
        setCarregando(false);
      })();
    }, [studentId]);
    const salvar = async (rec) => {
      const ok = await antroApi.salvar(studentId, ownerId, rec);
      if (ok) {
        setLista((p) => p.filter((x) => x.id !== rec.id).concat([rec]).sort((a, b) => (a.date || "").localeCompare(b.date || "")));
        setLancando(false);
      }
      return ok;
    };
    if (vendo && LA && LA.Relatorio) {
      return /* @__PURE__ */ React.createElement("div", { style: { padding: "12px 12px 24px" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 12 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setVendo(null), style: { height: 38, padding: "0 14px", borderRadius: 10, border: "none", background: "#EFEAE3", color: "#1C1812", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit" } }, "← Voltar"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => baixar(vendo), "aria-label": "Baixar avaliação completa", style: { height: 38, padding: "0 14px", borderRadius: 10, border: "none", background: "#FF5603", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("svg", { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ React.createElement("path", { d: "M12 3v12M7 10l5 5 5-5M5 21h14" })), "Baixar PDF")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: "#A0928A", margin: "-4px 2px 10px" } }, 'Na tela de impressão, escolha "Salvar como PDF".'), /* @__PURE__ */ React.createElement("div", { style: { borderRadius: 14, overflow: "hidden", border: "1.5px solid #E6DED2" } }, /* @__PURE__ */ React.createElement(LA.Relatorio, { key: vendo.id, st: stRel, rec: vendo, anterior: anteriorDe(vendo), papel: "aluno", onIrCalorias, bloqueado360 })));
    }
    if (lancando) {
      const ultimoBio = lista.slice().reverse().find((r) => r.bio && r.bio.aparelho);
      const base = { bio: ultimoBio ? { aparelho: ultimoBio.bio.aparelho } : null };
      return /* @__PURE__ */ React.createElement("div", { style: { padding: "16px 16px 24px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 20, fontWeight: 800, marginBottom: 2 } }, "Minha bioimpedância"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#7A6B5F", marginBottom: 14 } }, "Copie os números do seu laudo."), /* @__PURE__ */ React.createElement(AntroForm, { rec: base, papel: "aluno", sexo: sd.sex, dob: sd.dob, prefill: antroMedidas(lista, fontes.aval, fontes.metas), onSalvar: salvar, onCancelar: () => setLancando(false) }));
    }
    const ABAS_EV_TODAS = [["corpo", "Corpo"], ["forca", "Força"], ["aval", "Avaliações"], ["exames", "Exames"], ["passos", "Passos"]];
    const visEv = window.LongevusEvolucaoAluno && window.LongevusEvolucaoAluno.visiveis ? window.LongevusEvolucaoAluno.visiveis(sd.evolucaoAbas, dispEv) : ABAS_EV_TODAS.map((t) => t[0]);
    const ABAS_EV = ABAS_EV_TODAS.filter((t) => visEv.indexOf(t[0]) >= 0);
    if (ABAS_EV.length && !ABAS_EV.some((t) => t[0] === abaEv)) abaEv = ABAS_EV[0][0];
    const barraEv = React.createElement("div", { role: "tablist", style: { display: "flex", gap: 6, overflowX: "auto", margin: "0 0 14px", paddingBottom: 2 } }, ABAS_EV.map((t) => React.createElement("button", { key: t[0], type: "button", role: "tab", "aria-selected": abaEv === t[0], onClick: () => {
      setAbaEv(t[0]);
      window.scrollTo(0, 0);
    }, style: { flex: "0 0 auto", height: 36, padding: "0 14px", borderRadius: 99, border: abaEv === t[0] ? "1.5px solid #FF5603" : "1.5px solid #E6DED2", background: abaEv === t[0] ? "#FF5603" : "#fff", color: abaEv === t[0] ? "#fff" : "#3D352C", fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", gap: 6 } }, t[1], t[0] === "exames" && docsAviso > 0 ? React.createElement("span", { style: { background: abaEv === t[0] ? "#fff" : "#DC2626", color: abaEv === t[0] ? "#DC2626" : "#fff", fontSize: 11, fontWeight: 800, borderRadius: 99, minWidth: 18, height: 18, padding: "0 5px", display: "inline-flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" } }, docsAviso) : null)));
    return React.createElement(React.Fragment, null, React.createElement("div", { style: { padding: "16px 16px 0" } }, React.createElement("div", { style: { fontFamily: SERIF, fontWeight: 600, fontSize: 30, lineHeight: 1.1, color: "#1C1812", marginBottom: 12 } }, "Minha evolução"), barraEv, abaEv === "corpo" && React.createElement(React.Fragment, null, window.LongevusPeso && React.createElement(window.LongevusPeso.Aluno, { studentId, ownerId, studentData, antro: lista, aval: fontes.aval }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 10 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setAberto((a) => !a), "aria-expanded": aberto, style: { background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", color: "#1C1812", display: "flex", alignItems: "center", gap: 6, textAlign: "left", flex: "1 1 auto", minWidth: 0 } }, /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 700, fontSize: 18, whiteSpace: "nowrap" } }, "Composição corporal"), /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true", style: { fontSize: 14, color: "#7A6B5F" } }, aberto ? "▲" : "▼")), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setLancando(true), style: { height: 36, padding: "0 12px", borderRadius: 18, border: "1.5px solid #FF5603", background: "#fff", color: "#B85C38", fontWeight: 700, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" } }, "+ Bioimpedância")), aberto && (carregando ? /* @__PURE__ */ React.createElement("div", { style: { padding: "14px 0", color: "#A0928A", fontSize: 13 } }, "Carregando...") : lista.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", border: "1.5px solid #E6DED2", borderRadius: 14, padding: "16px", fontSize: 13, color: "#7A6B5F", lineHeight: 1.5 } }, 'Ainda não há medidas registradas. Se você fez uma bioimpedância, toque em "+ Bioimpedância" para lançar o resultado.') : /* @__PURE__ */ React.createElement("div", null, liberadas.length > 0 && LA && LA.Relatorio && /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 14 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, fontWeight: 800, color: "#1C1812", margin: "2px 2px 8px" } }, "Meus resultados"), liberadas.map((r) => /* @__PURE__ */ React.createElement("div", { key: r.id, style: { display: "flex", alignItems: "center", gap: 10, background: "#fff", border: "1.5px solid #EBCFBE", borderRadius: 14, padding: "12px 12px 12px 14px", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => { setVendo(r); window.scrollTo(0, 0); }, style: { flex: 1, minWidth: 0, background: "transparent", border: "none", padding: 0, textAlign: "left", cursor: "pointer", fontFamily: "inherit" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 800, color: "#1C1812" } }, "Avaliação de " + nutriDataCurta(r.date) + "/" + String(r.date || "").slice(0, 4)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#B85C38", fontWeight: 700, marginTop: 2 } }, "Ver resultado ›")), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => baixar(r), "aria-label": "Baixar avaliação completa", style: { width: 42, height: 42, flexShrink: 0, borderRadius: 12, border: "none", background: "#FF5603", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" } }, /* @__PURE__ */ React.createElement("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ React.createElement("path", { d: "M12 3v12M7 10l5 5 5-5M5 21h14" })))))), /* @__PURE__ */ React.createElement(AntroEvolucao, { lista, papel: "aluno" })))), abaEv === "forca" && (window.LongevusEvolucaoAluno ? React.createElement(window.LongevusEvolucaoAluno.Forca, { studentId }) : null), abaEv === "aval" && window.LongevusEvolucaoAluno && React.createElement(window.LongevusEvolucaoAluno.Testes, { studentId }), abaEv === "passos" && (window.LongevusPassos && React.createElement(window.LongevusPassos.Aluno, { studentId, ownerId, studentData })), abaEv === "exames" && (window.LongevusDocumentos && React.createElement(window.LongevusDocumentos.Aluno, { studentId, ownerId }))), abaEv === "aval" && (avaliacaoEl || React.createElement("div", { style: { padding: "0 16px", fontSize: 13, color: "#7A6B5F" } }, "Feche e abra o app para ver suas avaliações.")));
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
        add(c.date, { rotulo: "Cardio" + (mC ? " · " + Math.round(mC) + " min" : "") + (c.cardioKcalFonte === "relogio" ? " · relógio" : ""), kcal: cardioKcalDe(c), min: mC, semDuracao: !mC, tipo: "treino" });
        return;
      }
      const presencial0 = c.source === "professor_presencial";
      if (!presencial0 && comPresencial[c.date]) return;
      if (presencial0 && !nutriNum(c.duracao) && (checkins || []).some((o) => o.date === c.date && o.source !== "professor_presencial" && nutriNum(o.duracao))) return;
      const min = nutriNum(c.duracao), met = ENERGIA_MET_ESFORCO[c.esforco] || 4;
      const presencial = c.source === "professor_presencial";
      const relM = c.musculacaoKcalFonte === "relogio" && nutriNum(c.musculacaoKcal) > 0;
      add(c.date, { rotulo: (presencial ? "Treino presencial" : "Treino") + (min ? " · " + Math.round(min) + " min" : "") + (relM ? " · relógio" : ""), kcal: relM ? Math.round(nutriNum(c.musculacaoKcal)) : energiaKcal(met, peso, min), min, semDuracao: !min && !relM, tipo: "treino" });
      if (nutriNum(c.cardioMin) && cardioKcalDe(c)) add(c.date, { rotulo: "Cardio do treino · " + Math.round(nutriNum(c.cardioMin)) + " min" + (c.cardioKcalFonte === "relogio" ? " · relógio" : ""), kcal: cardioKcalDe(c), min: nutriNum(c.cardioMin), tipo: "treino" });
    });
    (atividades || []).forEach((a) => {
      const def = (a.modalidade ? null : ENERGIA_ATIVIDADES.find((x) => x[0] === a.tipo)) || [a.tipo, a.rotulo || "Atividade", nutriNum(a.met) || 4];
      const minA = Math.round(nutriNum(a.minutos));
      const doRelogio = a.fonte === "relogio" && nutriNum(a.kcal) > 0; const kcalFixo = doRelogio || (a.tipo === "treino_pronto" && nutriNum(a.kcal) > 0);
      add(a.date, { id: a.id, rotulo: def[1] + (minA ? " · " + minA + " min" : "") + (doRelogio ? " · relógio" : ""), kcal: kcalFixo ? Math.round(nutriNum(a.kcal)) : energiaKcal(def[2], peso, minA), min: minA, tipo: "extra" });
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
  const EnergiaChip = ({ ativo, onClick, children, style }) => /* @__PURE__ */ React.createElement("button", { type: "button", onClick, style: { minHeight: 44, padding: "0 10px", borderRadius: 12, border: "1.5px solid " + (ativo ? NUTRI_ESCURO : "#E6DED2"), background: ativo ? NUTRI_ESCURO : "#fff", color: ativo ? "#fff" : NUTRI_ESCURO, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", ...style || {} } }, children);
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
    const bloco = { background: "#fff", border: "1.5px solid #E6DED2", borderRadius: 16, padding: "14px 16px", marginBottom: 12 };
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: bloco }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 800, marginBottom: 10 } }, "1. Metabolismo em repouso (TMB)"), base.opcoes.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#dc2626", lineHeight: 1.5 } }, "Sem dados para calcular. É preciso uma bioimpedância, ou dobras, ou peso e altura com sexo e data de nascimento na ficha.") : base.opcoes.map((o) => {
      const ativo = p.fonte === o.k;
      return /* @__PURE__ */ React.createElement("button", { key: o.k, type: "button", onClick: () => setP((x) => ({ ...x, fonte: o.k })), style: { width: "100%", textAlign: "left", borderRadius: 12, padding: "10px 12px", marginBottom: 6, border: "1.5px solid " + (ativo ? NUTRI_ESCURO : "#E6DED2"), background: ativo ? NUTRI_ESCURO : "#fff", color: ativo ? "#fff" : NUTRI_ESCURO, cursor: "pointer", fontFamily: "inherit", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 14, fontWeight: 700 } }, o.rotulo), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 11, color: ativo ? "#D8CEC2" : "#7A6B5F" } }, o.sub)), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 16, fontWeight: 800, whiteSpace: "nowrap" } }, nutriFmt(o.v), " kcal"));
    })), /* @__PURE__ */ React.createElement("div", { style: bloco }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 800, marginBottom: 10 } }, "2. Rotina fora do treino"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6 } }, ENERGIA_FATORES.map((f) => /* @__PURE__ */ React.createElement(EnergiaChip, { key: f[0], ativo: p.fator === f[0], onClick: () => setP((x) => ({ ...x, fator: f[0] })), style: { flex: 1, padding: "6px 4px" } }, /* @__PURE__ */ React.createElement("span", { style: { display: "block" } }, f[1]), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 11, fontWeight: 500 } }, "x " + String(f[0]).replace(".", ","))))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", marginTop: 8 } }, "Sem contar o exercício, que entra separado, dia a dia.")), /* @__PURE__ */ React.createElement("div", { style: bloco }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 800, marginBottom: 10 } }, "3. Objetivo"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: opcoesAjuste.length ? 8 : 0 } }, ENERGIA_OBJETIVOS.map((o) => /* @__PURE__ */ React.createElement(EnergiaChip, { key: o[0], ativo: p.objetivo === o[0], onClick: () => setP((x) => ({ ...x, objetivo: o[0], ajuste: o[0] === "emagrecer" ? 400 : o[0] === "massa" ? 250 : 0 })), style: { flex: 1 } }, o[1]))), opcoesAjuste.length > 0 && !usarFixa && /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6 } }, opcoesAjuste.map((v) => /* @__PURE__ */ React.createElement(EnergiaChip, { key: v, ativo: p.ajuste === v, onClick: () => setP((x) => ({ ...x, ajuste: v })), style: { flex: 1, borderRadius: 22 } }, (p.objetivo === "emagrecer" ? "- " : "+ ") + v + " kcal"))), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 10, fontSize: 13, color: "#5C5046" } }, /* @__PURE__ */ React.createElement("span", null, p.objetivo === "emagrecer" ? "Outro déficit por dia" : "Outro superávit por dia"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("input", { inputMode: "numeric", value: p.ajuste ? String(p.ajuste) : "", onChange: (e) => {
      const v = parseInt(e.target.value.replace(/[^0-9]/g, ""), 10);
      setP((x) => ({ ...x, ajuste: isFinite(v) ? Math.min(v, 1500) : 0 }));
    }, placeholder: "—", style: { width: 76, height: 42, borderRadius: 10, border: "1.5px solid " + (opcoesAjuste.indexOf(p.ajuste) < 0 && p.ajuste ? NUTRI_LARANJA : "#E6DED2"), textAlign: "center", fontSize: 16, fontWeight: 800, fontFamily: "inherit", color: NUTRI_ESCURO } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#7A6B5F" } }, "kcal")))), /* @__PURE__ */ React.createElement("div", { style: { borderTop: "1px solid #EFEAE3", marginTop: 12, paddingTop: 12 } }, /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 10, fontSize: 14, fontWeight: 700, cursor: "pointer" } }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: usarFixa, onChange: (e) => {
      const on = e.target.checked;
      setUsarFixa(on);
      if (!on) setP((x) => ({ ...x, metaFixa: null }));
    }, style: { width: 20, height: 20 } }), "Usar meta definida pelo nutricionista"), usarFixa && /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 10, fontSize: 13, color: "#5C5046" } }, /* @__PURE__ */ React.createElement("span", null, "Meta calórica diária"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("input", { inputMode: "numeric", value: p.metaFixa ? String(p.metaFixa) : "", onChange: (e) => {
      const v = parseInt(e.target.value.replace(/[^0-9]/g, ""), 10);
      setP((x) => ({ ...x, metaFixa: isFinite(v) ? v : null }));
    }, placeholder: "Ex.: 1800", style: { width: 90, height: 42, borderRadius: 10, border: "1.5px solid " + NUTRI_LARANJA, textAlign: "center", fontSize: 16, fontWeight: 800, fontFamily: "inherit", color: NUTRI_ESCURO } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#7A6B5F" } }, "kcal"))), usarFixa && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", marginTop: 8, lineHeight: 1.45 } }, "A meta fica fixa todos os dias, sem somar o exercício. O gasto estimado continua aparecendo para você acompanhar."))), semTreino && !semTreino.semTmb && /* @__PURE__ */ React.createElement("div", { style: { background: NUTRI_ESCURO, color: "#FBF8F4", borderRadius: 18, padding: 16, marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { background: "#2E2820", borderRadius: 12, padding: "10px 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#D8CEC2" } }, "Meta em dia sem treino"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 20, fontWeight: 800, color: "#fdba74" } }, nutriFmt(semTreino.meta), " kcal")), /* @__PURE__ */ React.createElement("div", { style: { background: "#2E2820", borderRadius: 12, padding: "10px 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#D8CEC2" } }, "Em dia de treino"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 20, fontWeight: 800, color: "#fdba74" } }, exercicioMedio ? nutriFmt(comTreino.meta) + " kcal" : "—"))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#E6DED2", marginTop: 10, lineHeight: 1.45 } }, usarFixa ? "Meta fixa do nutricionista: " + nutriFmt(nutriNum(p.metaFixa) || 0) + " kcal por dia. Gasto estimado em dia sem treino: " + nutriFmt(semTreino.gasto) + " kcal." : p.objetivo === "emagrecer" ? "Déficit de " + p.ajuste + " kcal por dia. Tendência estimada de cerca de " + (p.ajuste * 7 / 7700).toFixed(2).replace(".", ",") + " kg por semana, mantendo a proteína." : p.objetivo === "massa" ? "Superávit de " + p.ajuste + " kcal por dia, junto com a meta de proteína e o treino de força." : "Meta igual ao gasto estimado do dia.", exercicioMedio ? "" : " A meta de dia de treino aparece quando houver treinos com duração registrada."), semTreino.travou && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#fdba74", marginTop: 8, lineHeight: 1.45 } }, "A meta foi limitada à TMB. Um déficit maior exigiria comer abaixo do metabolismo em repouso.")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", textAlign: "center", marginBottom: 12, lineHeight: 1.5 } }, "Se o aluno tem nutricionista, use a meta calórica definida por ele. O app faz a conta e acompanha."), erro && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#dc2626", textAlign: "center", marginBottom: 10 } }, erro), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onCancelar, style: { flex: 1, height: 48, borderRadius: 24, border: "1.5px solid #E6DED2", background: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", color: NUTRI_ESCURO } }, "Cancelar"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: salvar, disabled: salvando, style: { flex: 1.4, height: 48, borderRadius: 24, border: "none", background: NUTRI_LARANJA, color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", opacity: salvando ? 0.6 : 1, fontFamily: "inherit" } }, salvando ? "Salvando..." : "Salvar plano")), ini.objetivo && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: async () => {
      if (!window.confirm("Desligar o plano energético deste aluno?")) return;
      const novas = { ...metas || {} };
      delete novas.energia;
      const ok = await nutriApi.salvarMetas(studentId, ownerId, novas);
      if (ok) onSalvo(novas);
      else alert("Não consegui salvar.");
    }, style: { display: "block", margin: "12px auto 0", background: "transparent", border: "none", color: "#7A6B5F", fontSize: 13, cursor: "pointer", fontFamily: "inherit", padding: 8 } }, "Desligar plano energético"));
  };
  const EnergiaComoCalculado = ({ e, itens, onApagarAtividade }) => {
    const [aberto, setAberto] = useState(false);
    if (!e || e.semTmb) return null;
    const linha = (rot, val, cor, forte, borda) => /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", gap: 10, padding: "6px 0", borderTop: borda ? "1px solid #EFEAE3" : "none", fontSize: forte ? 15 : 14 } }, /* @__PURE__ */ React.createElement("span", { style: { fontWeight: forte ? 800 : 500 } }, rot), /* @__PURE__ */ React.createElement("b", { style: { color: cor || NUTRI_ESCURO, whiteSpace: "nowrap" } }, val));
    return /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", border: "1.5px solid #E6DED2", borderRadius: 14, padding: "12px 14px", marginBottom: 14 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setAberto((a) => !a), "aria-expanded": aberto, style: { width: "100%", background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", display: "flex", justifyContent: "space-between", alignItems: "center", color: NUTRI_ESCURO } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 14, fontWeight: 800 } }, "Como sua meta foi calculada"), /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true", style: { fontSize: 12, color: "#7A6B5F" } }, aberto ? "▲" : "▼")), aberto && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 8 } }, linha("Metabolismo em repouso", nutriFmt(e.tmb.v)), linha("Rotina do dia a dia", "+ " + nutriFmt(e.rotinaExtra)), (itens || []).map((it, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "6px 0", fontSize: 14 } }, /* @__PURE__ */ React.createElement("span", null, it.rotulo, it.semDuracao ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "#7A6B5F" } }, " · sem duração") : null, React.createElement("span", { style: { marginLeft: 6, fontSize: 10, fontWeight: 800, borderRadius: 10, padding: "2px 7px", whiteSpace: "nowrap", verticalAlign: "1px", background: it.tipo === "extra" ? "#F8ECE4" : "#E9F5F2", color: it.tipo === "extra" ? PR.laranjaTxt : PR.verde } }, it.tipo === "extra" ? "extra" : "automático")), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("b", { style: { color: "#0f766e", whiteSpace: "nowrap" } }, "+ " + nutriFmt(it.kcal)), it.tipo === "extra" && onApagarAtividade && /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": "Remover " + it.rotulo, onClick: () => onApagarAtividade(it.id), style: { width: 28, height: 28, borderRadius: 14, border: "none", background: "#EFEAE3", color: "#7A6B5F", cursor: "pointer", fontSize: 14 } }, "×")))), linha("Gasto estimado", nutriFmt(e.gasto), null, false, true), e.sinal !== 0 && linha(e.sinal < 0 ? "Déficit definido pelo seu personal" : "Superávit definido pelo seu personal", (e.sinal < 0 ? "- " : "+ ") + nutriFmt(e.ajuste), NUTRI_LARANJA_TXT), e.fixa && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", padding: "4px 0" } }, "Sua meta foi definida pelo seu nutricionista e não muda com o exercício."), linha("Meta do dia", nutriFmt(e.meta) + " kcal", null, true, true), e.travou && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", marginTop: 4 } }, "A meta nunca fica abaixo do seu metabolismo em repouso."), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", marginTop: 6, lineHeight: 1.45 } }, "Nos dias com treino a meta sobe. Todos os valores são estimativas.")));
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
    const campo = { height: 44, borderRadius: 12, border: "1.5px solid #E6DED2", padding: "0 12px", fontSize: 16, fontWeight: 700, fontFamily: "inherit", color: NUTRI_ESCURO, boxSizing: "border-box", background: "#fff" };
    return /* @__PURE__ */ React.createElement("div", { style: { padding: "14px 16px 16px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 20, fontWeight: 800, marginBottom: 2 } }, "Outra atividade"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#7A6B5F", marginBottom: 8 } }, "O que você fez fora do treino com o personal."), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6, marginBottom: 12 } }, ENERGIA_MODALIDADES.map((a) => /* @__PURE__ */ React.createElement(EnergiaChip, { key: a[0], ativo: tipo === a[0], onClick: () => setTipo(a[0]), style: { minHeight: 40, fontSize: 12, lineHeight: 1.15, padding: "2px 4px" } }, a[0] === "yoga" ? "Yoga / alongar" : a[0] === "outra" ? "Outra" : a[1]))), React.createElement("div", { style: { fontSize: 14, fontWeight: 700, marginBottom: 6 } }, "Qual foi a intensidade?"), React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6, marginBottom: 12 } }, ENERGIA_INTENSIDADES.map((x) => React.createElement(EnergiaChip, { key: x[0], ativo: intens === x[0], onClick: () => setIntens(x[0]), style: { minHeight: 52, padding: "4px 4px", flexDirection: "column", gap: 1 } }, React.createElement("span", { style: { display: "block", fontSize: 13.5, fontWeight: 800 } }, x[1]), React.createElement("span", { style: { display: "block", fontSize: 10.5, fontWeight: 500, opacity: 0.8, lineHeight: 1.2 } }, x[2])))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, marginBottom: 6 } }, "Por quanto tempo?", relogio ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, fontWeight: 600, color: "#7A6B5F" } }, " (opcional)") : null), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginBottom: 6 } }, ENERGIA_TEMPOS.map((m) => /* @__PURE__ */ React.createElement(EnergiaChip, { key: m, ativo: minTxt === "" && min === m, onClick: () => {
      setMin(m);
      setMinTxt("");
    }, style: { flex: 1, padding: "0 2px", minHeight: 40 } }, m + " min"))), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 8, marginBottom: 12, fontSize: 13, color: "#5C5046" } }, "Outro tempo:", /* @__PURE__ */ React.createElement("input", { inputMode: "numeric", value: minTxt, onChange: (e) => setMinTxt(e.target.value.replace(/[^0-9]/g, "").slice(0, 3)), placeholder: "ex.: 37", "aria-label": "Outro tempo em minutos", style: { ...campo, width: 90, height: 40, border: "1.5px solid " + (minTxt !== "" ? NUTRI_ESCURO : "#E6DED2") } }), "min"), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, background: "#EFEAE3", borderRadius: 12, padding: 3, marginBottom: 8 } }, [["estimado", "Calcular pelo tempo"], ["relogio", "Tenho do relógio"]].map((o) => /* @__PURE__ */ React.createElement("button", { key: o[0], type: "button", onClick: () => {
      setFonte(o[0]);
      setErro("");
    }, style: { height: 36, borderRadius: 10, border: "none", background: fonte === o[0] ? NUTRI_ESCURO : "transparent", color: fonte === o[0] ? "#fff" : "#5C5046", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, o[1]))), relogio ? /* @__PURE__ */ React.createElement("div", { style: { background: "#ecfdf5", borderRadius: 12, padding: "10px 14px", marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: "#065f46" } }, "Calorias do relógio"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("input", { inputMode: "numeric", value: kcalTxt, onChange: (e) => setKcalTxt(e.target.value.replace(/[^0-9]/g, "").slice(0, 4)), placeholder: "ex.: 320", "aria-label": "Calorias do relógio", style: { ...campo, width: 96, textAlign: "right" } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, fontWeight: 700, color: "#065f46" } }, "kcal"))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: "#065f46", marginTop: 6, lineHeight: 1.4 } }, "Use as calorias ", /* @__PURE__ */ React.createElement("b", null, "ativas"), ' da atividade (no relógio aparecem como "ativas" ou "de movimento").')) : /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", background: "#ecfdf5", borderRadius: 12, padding: "12px 14px", marginBottom: 12 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: "#065f46" } }, "Gasto estimado"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 20, fontWeight: 800, color: "#065f46" } }, peso && minutos > 0 ? nutriFmt(kcal) + " kcal" : "—")), !relogio && !peso && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#dc2626", marginBottom: 10 } }, "Precisamos do seu peso para calcular. Peça ao seu personal para registrar uma avaliação, ou use as calorias do relógio."), erro && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#dc2626", textAlign: "center", marginBottom: 10 } }, erro), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onCancelar, style: { flex: 1, height: 48, borderRadius: 24, border: "1.5px solid #E6DED2", background: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", color: NUTRI_ESCURO } }, "Cancelar"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: salvar, disabled: salvando, style: { flex: 1.4, height: 48, borderRadius: 24, border: "none", background: NUTRI_LARANJA, color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", opacity: salvando || !podeSalvar ? 0.55 : 1, fontFamily: "inherit" } }, salvando ? "Salvando..." : "Salvar atividade")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#A0928A", textAlign: "center", marginTop: 10 } }, relogio ? "O valor do relógio entra no seu gasto do dia como foi digitado." : "Cálculo pelo seu peso e pela intensidade típica da atividade. É uma estimativa."));
  };
  const EnergiaSemana = ({ dias, plano }) => {
    const comReg = dias.filter((d) => d.consumido > 0 && d.e && !d.e.semTmb && !d.hoje);
    const deficits = comReg.map((d) => d.e.gasto - d.consumido);
    const medio = deficits.length ? Math.round(deficits.reduce((a, b) => a + b, 0) / deficits.length) : null;
    const acumulado = deficits.reduce((a, b) => a + b, 0);
    const exTotal = dias.reduce((s, d) => s + (d.e ? d.e.exercicio : 0), 0);
    const sessoes = dias.reduce((s, d) => s + d.sessoes, 0);
    const semDur = dias.reduce((s, d) => s + d.semDuracao, 0);
    const max = Math.max(1, ...dias.map((d) => Math.max(d.consumido, d.e && !d.e.semTmb ? d.e.meta : 0)));
    const alvoTxt = plano.objetivo === "emagrecer" ? "déficit de " + plano.ajuste + " kcal/dia" : plano.objetivo === "massa" ? "superávit de " + plano.ajuste + " kcal/dia" : "manter o peso";
    const card = (tit, val, sub, escuro) => /* @__PURE__ */ React.createElement("div", { style: { background: escuro ? NUTRI_ESCURO : "#fff", color: escuro ? "#FBF8F4" : NUTRI_ESCURO, border: escuro ? "none" : "1.5px solid #E6DED2", borderRadius: 14, padding: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: escuro ? "#D8CEC2" : "#7A6B5F" } }, tit), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 19, fontWeight: 800, color: escuro ? "#fdba74" : NUTRI_ESCURO } }, val), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: escuro ? "#D8CEC2" : "#7A6B5F" } }, sub));
    return /* @__PURE__ */ React.createElement("div", { style: { marginBottom: 16 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#A0928A", marginBottom: 6 } }, "Balanço energético · objetivo: ", alvoTxt), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginBottom: 10 } }, card(plano.objetivo === "massa" ? "Saldo médio" : "Déficit médio", medio === null ? "—" : nutriFmt(Math.abs(medio)), medio === null ? "sem dias completos" : medio >= 0 ? "kcal/dia abaixo do gasto" : "kcal/dia acima do gasto", true), card("Exercício", nutriFmt(exTotal), "kcal · " + sessoes + " " + (sessoes === 1 ? "registro" : "registros")), card("Dias completos", String(comReg.length), "com refeições")), /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", border: "1.5px solid #E6DED2", borderRadius: 14, padding: 16 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { fontWeight: 800, fontSize: 15 } }, "Consumido x meta do dia"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#A0928A" } }, "kcal")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "flex-end", gap: 6, height: 130, borderBottom: "1px solid #E6DED2" } }, dias.map((d) => {
      const meta = d.e && !d.e.semTmb ? d.e.meta : 0;
      const acima = meta && d.consumido > meta;
      return /* @__PURE__ */ React.createElement("div", { key: d.date, style: { flex: 1, display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 2, height: "100%" } }, /* @__PURE__ */ React.createElement("div", { title: "Meta " + nutriFmt(meta), style: { width: "45%", height: meta ? Math.max(3, Math.round(meta / max * 120)) : 3, background: "#E6DED2", borderRadius: "4px 4px 0 0" } }), /* @__PURE__ */ React.createElement("div", { title: "Consumido " + nutriFmt(d.consumido), style: { width: "45%", height: d.consumido ? Math.max(3, Math.round(d.consumido / max * 120)) : 3, background: !d.consumido ? "#EFEAE3" : acima ? NUTRI_LARANJA_TXT : NUTRI_LARANJA, opacity: d.hoje ? 0.55 : 1, borderRadius: "4px 4px 0 0" } }));
    })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 6 } }, dias.map((d) => /* @__PURE__ */ React.createElement("div", { key: d.date, style: { flex: 1, textAlign: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#7A6B5F" } }, nutriDiaSemana(d.date)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 9, fontWeight: 700, color: "#0f766e", minHeight: 12 } }, d.sessoes ? "treino" : "")))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, fontSize: 11, color: "#7A6B5F", marginTop: 8, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: "#E6DED2" } }), "meta"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: NUTRI_LARANJA } }), "consumido"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: NUTRI_LARANJA_TXT } }), "acima da meta")), comReg.length > 0 && plano.objetivo !== "manter" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#5C5046", marginTop: 10, lineHeight: 1.5 } }, (acumulado >= 0 ? "Déficit" : "Superávit") + " acumulado estimado de " + nutriFmt(Math.abs(acumulado)) + " kcal em " + comReg.length + " " + (comReg.length === 1 ? "dia" : "dias") + ", perto de " + (Math.abs(acumulado) / 7700).toFixed(1).replace(".", ",") + " kg."), semDur > 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: NUTRI_LARANJA_TXT, marginTop: 6 } }, semDur + " " + (semDur === 1 ? "treino sem duração registrada, não entrou" : "treinos sem duração registrada, não entraram") + " na conta.")));
  };
  const PR = { escuro: "#1C1812", escuro2: "#2E2820", borda: "#3D352C", laranja: "#FF5603", laranja2: "#FF7A3D", laranjaTxt: "#B85C38", fundo: "#F7F3EE", cinza: "#7A6B5F", cinzaClaro: "#A0928A", verde: "#0F766E", sombra: "0 1px 2px rgba(28,24,18,0.06)" };
  const PR_ALT = "calc(100dvh - 66px - env(safe-area-inset-bottom))";
  const PR_MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  const PR_SEMANA_LONGA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const prData = (iso) => {
    const p = iso.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  };
  const prObjetivo = (metas) => {
    const e = metas && metas.energia && metas.energia.objetivo;
    if (e) return e;
    const o = metas && metas.objetivo;
    return o === "gordura" ? "emagrecer" : o || null;
  };
  const prStatusDia = (obj, cons, meta) => {
    if (!cons) return "sem";
    if (!meta) return "registro";
    const r = cons / meta;
    if (obj === "massa") return r >= 0.95 ? "ok" : "abaixo";
    if (obj === "manter") return r > 1.1 ? "acima" : r < 0.9 ? "abaixo" : "ok";
    return r <= 1.05 ? "ok" : "acima";
  };
  const PrCard = ({ children, style, onClick }) => onClick ? /* @__PURE__ */ React.createElement("button", { type: "button", onClick, style: { textAlign: "left", width: "100%", fontFamily: "inherit", color: PR.escuro, background: "#fff", border: "none", borderRadius: 18, padding: 14, boxShadow: PR.sombra, cursor: "pointer", ...style || {} } }, children) : /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", borderRadius: 18, padding: 14, boxShadow: PR.sombra, ...style || {} } }, children);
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
  const kcalCor = (resta, meta) => resta === null || !meta ? null : resta < 0 ? "#F87171" : resta < meta * 0.15 ? "#FBBF24" : null;
  const PrBarra = ({ pct, cor, fundo, alt }) => /* @__PURE__ */ React.createElement("div", { style: { height: alt || 5, borderRadius: 99, background: fundo || "#EFEAE3", overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { width: Math.max(0, Math.min(100, pct || 0)) + "%", height: "100%", borderRadius: 99, background: cor || PR.laranja } }));
  const PrRotulo = ({ children, style }) => /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", color: PR.cinza, textTransform: "uppercase", ...style || {} } }, children);
  const PrTopo = ({ children }) => /* @__PURE__ */ React.createElement("div", { style: { background: PR.escuro, color: "#FBF8F4", padding: "14px 18px 16px", borderRadius: "0 0 26px 26px", display: "flex", flexDirection: "column", gap: 12, flexShrink: 0 } }, children);
  const prCalcularDias = ({ dias, refeicoes, checkins, atividades, metas, eBase }) => {
    const plano = metas && metas.energia && metas.energia.objetivo ? metas.energia : null;
    const obj = prObjetivo(metas);
    const ex = energiaExercicio(checkins, atividades, eBase.peso);
    const porDia = {};
    dias.forEach((d) => {
      porDia[d] = { kcal: 0, prot: 0, n: 0 };
    });
    (refeicoes || []).forEach((r) => {
      const d = porDia[r.date];
      if (!d) return;
      const t = r.totais || {};
      d.kcal += nutriNum(t.kcal);
      d.prot += nutriNum(t.prot);
      d.n++;
    });
    const hoje = nutriHoje();
    const aguaMeta = nutriMetaAgua(metas, eBase.peso);
    const aguaDesde = metas && metas.aguaDesde;
    const liqDia = {};
    (refeicoes || []).forEach((r) => {
      const l = nutriLiqRef(r);
      if (l && r.date) liqDia[r.date] = (liqDia[r.date] || 0) + l;
    });
    return dias.map((d) => {
      const x = ex[d] || { kcal: 0, itens: [] };
      const e = plano ? energiaDia(plano, eBase, x.kcal) : null;
      const eOk = e && !e.semTmb;
      const meta = eOk ? e.meta : nutriNum(metas && metas.kcal) || null;
      const cons = Math.round(porDia[d].kcal);
      const modoDef = !!(eOk && e.sinal < 0 && !e.fixa && e.ajuste);
      const def = modoDef ? Math.round(e.gasto - cons) : null;
      const status = modoDef ? (!cons ? "sem" : def >= e.ajuste * 0.97 ? "ok" : "acima") : prStatusDia(obj, cons, meta);
      const protMin = nutriNum(metas && metas.prot);
      const protOk = !protMin || porDia[d].prot >= protMin;
      const agua = nutriAguaDia(metas, d) + (liqDia[d] || 0);
      const aguaConta = !!(aguaMeta && aguaDesde && d >= aguaDesde);
      const aguaOk = !aguaConta || agua >= aguaMeta;
      return { date: d, hoje: d === hoje, futuro: d > hoje, cons, prot: porDia[d].prot, n: porDia[d].n, meta, modoDef, def, alvoDef: modoDef ? e.ajuste : null, compensou: modoDef && cons > meta && def >= e.ajuste * 0.97, gasto: eOk ? e.gasto : null, exercicio: x.kcal, treinos: x.itens.length, status, protOk, agua, aguaMeta, aguaConta, aguaOk, metaOk: (status === "ok" || status === "registro") && protOk && aguaOk };
    });
  };
  const PlIc = ({ d, fundo, cor }) => React.createElement("span", { style: { width: 40, height: 40, borderRadius: 12, background: fundo, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } },
    React.createElement("svg", { width: 21, height: 21, viewBox: "0 0 24 24", fill: "none", stroke: cor, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, d.map((x, k) => React.createElement("path", { key: k, d: x }))));
  const IC_PRATO = ["M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2", "M7 2v20", "M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3zm0 0v7"];
  const IC_MENTE = ["M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2z", "M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24 2.5 2.5 0 0 0-1.98-3A2.5 2.5 0 0 0 14.5 2z"];
  const IC_ELO = ["M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71", "M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"];
  const IC_SERV = ["M9 2h6v3H9z", "M9 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3", "M8 13l3 3 5-6"];
  const montarPlanos = ({ l360, mente, d, resta, onIr, principal, extras }) => {
    const tem360 = !!(l360 && l360.ativo && !l360.bloqueado) && principal !== "l360";
    const temMente = !!(mente && mente.carregado && !mente.bloqueado) && principal !== "mente";
    const aviso = tem360 ? (l360.incluido ? "Incluído" : l360.status === "bonus" ? "Bônus" : l360.dias !== null && l360.dias <= (l360.avisoDias || 7) ? (l360.dias > 0 ? "Vence em " + l360.dias + (l360.dias === 1 ? " dia" : " dias") : l360.dias === 0 ? "Vence hoje" : "Venceu") : null) : null;
    const cards = [];
    if (tem360) cards.push({ k: "l360", titulo: (l360.cfg && l360.cfg.nome) || "Longevus 360", selo: aviso, seloVerde: l360.status === "bonus", sub: !d ? "Carregando..." : resta !== null ? (resta >= 0 ? "Ainda pode consumir " + nutriFmt(resta) + " kcal" : "Acima da meta em " + nutriFmt(-resta) + " kcal") : d.n ? nutriFmt(d.cons) + " kcal consumidas hoje" : "Nenhuma refeição registrada hoje", acao: "Registrar", onClick: () => onIr && onIr("alimentacao"), ic: IC_PRATO, fundo: "#F6E6DC", cor: "#FF5603" });
    if (temMente) cards.push({ k: "mente", titulo: (mente.cfg && mente.cfg.nome) || "Mente Ativa", sub: "Seu desafio de hoje está pronto", acao: "Jogar", href: "longevus-hub.html?aluno=1", ic: IC_MENTE, fundo: "#EEF2FF", cor: "#6366F1" });
    (extras || []).forEach((x) => cards.push({ seloVerde: true, ...x }));
    return cards;
  };
  const SeusPlanos = (p) => {
    const cards = montarPlanos(p);
    if (!cards.length) return null;
    const unico = cards.length === 1;
    return React.createElement("div", { style: { flexShrink: 0, paddingTop: 18 } },
      React.createElement("div", { style: { fontSize: 11.5, fontWeight: 700, letterSpacing: "0.08em", color: PR.cinza, textTransform: "uppercase", padding: "0 18px", marginBottom: 9 } }, "Seus planos"),
      React.createElement("div", { style: { display: "flex", gap: 10, overflowX: "auto", scrollSnapType: "x mandatory", padding: "2px 16px 10px", scrollPaddingLeft: 16, scrollbarWidth: "none", WebkitOverflowScrolling: "touch" } },
        cards.map((x) => React.createElement(x.href ? "a" : "button", Object.assign(x.href ? { href: x.href, target: x.externo ? "_blank" : undefined, rel: x.externo ? "noopener noreferrer" : undefined } : { type: "button", onClick: x.onClick }, { key: x.k, style: { flex: unico ? "1 1 100%" : "0 0 76%", minWidth: 0, scrollSnapAlign: "start", boxSizing: "border-box", borderRadius: 16, padding: "13px 14px 12px", background: "#fff", border: "none", textAlign: "left", fontFamily: "inherit", cursor: "pointer", color: PR.escuro, textDecoration: "none", display: "flex", gap: 12, alignItems: "flex-start", boxShadow: "0 1px 2px rgba(28,24,18,0.05), 0 6px 18px rgba(28,24,18,0.05)" } }),
          React.createElement("span", { style: { flex: 1, minWidth: 0 } },
            React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 6, minHeight: 16 } },
              React.createElement("span", { style: { fontSize: 10, fontWeight: 800, letterSpacing: "0.06em", color: PR.laranjaTxt, textTransform: "uppercase" } }, "Seu plano"),
              x.selo ? React.createElement("span", { style: { fontSize: 10, fontWeight: 800, borderRadius: 10, padding: "2px 7px", background: x.seloVerde ? "#E9F5F2" : "#F8ECE4", color: x.seloVerde ? PR.verde : PR.laranjaTxt, whiteSpace: "nowrap" } }, x.selo) : null),
            React.createElement("span", { style: { display: "block", fontSize: 15, fontWeight: 800, lineHeight: 1.2, marginTop: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, x.titulo),
            React.createElement("span", { style: { display: "block", fontSize: 12, color: PR.cinza, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, x.sub),
            React.createElement("span", { style: { display: "block", fontSize: 13, fontWeight: 800, color: PR.laranjaTxt, marginTop: 9 } }, x.acao + " ›")),
          React.createElement("span", { style: { width: 56, height: 56, borderRadius: 16, background: x.fundo || "#F8ECE4", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } },
            React.createElement("svg", { width: 26, height: 26, viewBox: "0 0 24 24", fill: "none", stroke: x.cor || "#FF5603", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, x.ic.map((dd, i) => React.createElement("path", { key: i, d: dd }))))))));
  };

  const PlanosAtalhos = ({ cards, onIr }) => {
    if (!cards || !cards.length) return null;
    const lista = cards.slice(0, 3);
    const circ = (key, rot, ic, cor, props) => React.createElement(props.href ? "a" : "button", Object.assign(props.href ? { href: props.href, target: props.externo ? "_blank" : undefined, rel: props.externo ? "noopener noreferrer" : undefined } : { type: "button", onClick: props.onClick }, { key, style: { width: 76, display: "flex", flexDirection: "column", alignItems: "center", gap: 7, border: "none", background: "transparent", padding: 0, cursor: "pointer", fontFamily: "inherit", textDecoration: "none", color: PR.escuro } }),
      React.createElement("span", { style: { width: 58, height: 58, borderRadius: 29, background: "#fff", border: "2px solid #FFD2BA", display: "flex", alignItems: "center", justifyContent: "center" } },
        React.createElement("svg", { width: 25, height: 25, viewBox: "0 0 24 24", fill: "none", stroke: cor || "#B85C38", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, ic.map((dd, i) => React.createElement("path", { key: i, d: dd })))),
      React.createElement("span", { style: { fontSize: 12.5, fontWeight: 600, textAlign: "center", lineHeight: 1.2 } }, rot));
    const curto = (t) => String(t || "").replace(/^Longevus 360$/i, "Calorias");
    return React.createElement("div", { style: { flexShrink: 0, padding: "4px 16px 0" } },
      React.createElement("div", { style: { fontSize: 16, fontWeight: 700, color: PR.escuro, padding: "0 2px", marginBottom: 12 } }, "Seus planos"),
      React.createElement("div", { style: { display: "flex", justifyContent: "flex-start", gap: 14 } },
        lista.map((x) => circ(x.k, curto(x.titulo), x.ic, x.k === "l360" ? "#B85C38" : x.cor, x)),
        circ("__todos", "Ver todos", ["M3 7h18v13H3z", "M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"], "#B85C38", { onClick: () => onIr && onIr("planos") })));
  };
  const BotaoExtras = ({ onClick }) => React.createElement("button", { type: "button", onClick, style: { margin: "0 16px", display: "flex", alignItems: "center", gap: 16, padding: "20px 18px", borderRadius: 20, border: "1.5px dashed #FDBA8C", background: "#FFF7F2", textAlign: "left", fontFamily: "inherit", cursor: "pointer", color: PR.escuro, width: "calc(100% - 32px)", boxSizing: "border-box" } },
    React.createElement("span", { style: { width: 54, height: 54, borderRadius: 27, background: PR.laranja, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } },
      React.createElement("svg", { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "#fff", strokeWidth: 2.6, strokeLinecap: "round", "aria-hidden": "true" }, React.createElement("path", { d: "M12 5v14M5 12h14" }))),
    React.createElement("span", { style: { flex: 1, minWidth: 0 } },
      React.createElement("span", { style: { display: "block", fontSize: 18, fontWeight: 700 } }, "Extras"),
      React.createElement("span", { style: { display: "block", fontSize: 12.5, color: PR.cinza, marginTop: 1 } }, "Registrar uma atividade ou fazer um treino do seu personal")),
    React.createElement("span", { style: { color: PR.laranjaTxt, fontWeight: 800, fontSize: 18 } }, "›"));
  const ExtrasTela = ({ treinos, aberto, onAbrir, onRegistrar, onVoltar, renderCard }) => {
    const lista = treinos || [];
    return React.createElement("div", { style: { padding: "16px 16px 24px" } },
      React.createElement("button", { type: "button", onClick: onVoltar, style: { border: "none", background: "transparent", padding: 0, fontSize: 14, fontWeight: 700, color: "#B85C38", cursor: "pointer", fontFamily: "inherit" } }, "‹ Voltar"),
      React.createElement("div", { style: { fontFamily: SERIF, fontSize: 30, fontWeight: 600, lineHeight: 1.1, color: "#1C1812", marginTop: 8 } }, "Extras"),
      React.createElement("div", { style: { fontSize: 13, color: "#7A6B5F", marginTop: 2, marginBottom: 14 } }, "Além do seu programa, quando quiser. Não muda a sequência dos seus treinos."),
      window.LongevusRota && window.LongevusRota.Card ? React.createElement(window.LongevusRota.Card, { onRegistrar }) : null,
      React.createElement("button", { type: "button", onClick: onRegistrar, style: { width: "100%", display: "flex", alignItems: "center", gap: 14, padding: "12px 14px", borderRadius: 16, border: "none", boxShadow: "0 1px 2px rgba(28,24,18,0.04), 0 10px 28px rgba(28,24,18,0.07)", background: "#FDFCFA", textAlign: "left", fontFamily: "inherit", cursor: "pointer", color: "#1C1812", marginBottom: 18 } },
        React.createElement("span", { style: { width: 40, height: 40, borderRadius: 20, background: "#B85C38", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } },
          React.createElement("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "#fff", strokeWidth: 2.6, strokeLinecap: "round", "aria-hidden": "true" }, React.createElement("path", { d: "M12 5v14M5 12h14" }))),
        React.createElement("span", { style: { flex: 1 } },
          React.createElement("span", { style: { display: "block", fontSize: 15, fontWeight: 700 } }, "Registrar o que você fez"),
          React.createElement("span", { style: { display: "block", fontSize: 12.5, color: "#7A6B5F" } }, "Caminhada, bike, natação, corrida"))),
      lista.length ? React.createElement("div", null,
        React.createElement("div", { style: { fontSize: 16, fontWeight: 700, color: "#1C1812", marginBottom: 10 } }, "Treinos do seu personal"),
        aberto ? lista.filter((w) => w._id === aberto).map((w) => React.createElement("div", { key: w._id }, renderCard(w, true)))
          : lista.map((w) => React.createElement("button", { key: w._id, type: "button", onClick: () => onAbrir(w._id), style: { width: "100%", display: "flex", alignItems: "center", gap: 14, padding: "12px 14px", marginBottom: 8, borderRadius: 16, border: "none", boxShadow: "0 1px 2px rgba(28,24,18,0.04), 0 10px 28px rgba(28,24,18,0.07)", background: "#FDFCFA", textAlign: "left", fontFamily: "inherit", cursor: "pointer", color: "#1C1812" } },
            React.createElement("span", { style: { width: 40, height: 40, borderRadius: 12, background: "#F6E6DC", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } },
              React.createElement("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "#B85C38", strokeWidth: 2, strokeLinecap: "round", "aria-hidden": "true" }, React.createElement("path", { d: "M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12" }))),
            React.createElement("span", { style: { flex: 1, minWidth: 0 } },
              React.createElement("span", { style: { display: "block", fontSize: 15, fontWeight: 700 } }, w.titulo),
              React.createElement("span", { style: { display: "block", fontSize: 12.5, color: "#7A6B5F", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, [w.duracao, w.nivel].filter(Boolean).join(" · ") || ((w.exercicios || []).length + " exercícios"))),
            React.createElement("span", { style: { color: "#A0928A", fontSize: 18 } }, "›"))),
        aberto ? React.createElement("button", { type: "button", onClick: () => onAbrir(null), style: { border: "none", background: "transparent", padding: "6px 0", fontSize: 14, fontWeight: 700, color: "#B85C38", cursor: "pointer", fontFamily: "inherit" } }, "Ver todos os treinos") : null)
      : React.createElement("div", { style: { fontSize: 13, color: "#7A6B5F", background: "#FDFCFA", border: "none", boxShadow: "0 1px 2px rgba(28,24,18,0.04), 0 10px 28px rgba(28,24,18,0.07)", borderRadius: 14, padding: 14 } }, "Seu personal ainda não liberou treinos extras para você."));
  };
  const planosExtras = (studentData, itensV, profNome, profWhats, principal) => {
    const eloSt = studentData && studentData.eloAcesso;
    const persP = String(profNome || "Wellington").split(" ")[0];
    const waP = (t) => { const dg = String(profWhats || "").replace(/\D/g, ""); return dg ? "https://wa.me/" + (dg.length >= 12 && dg.indexOf("55") === 0 ? dg : "55" + dg) + "?text=" + encodeURIComponent(t) : null; };
    const servs = (studentData && studentData.servicos) || {};
    const out = [];
    if (principal !== "elo" && eloSt && (eloSt.status === "bonus" || eloSt.status === "pago")) out.push({ k: "elo", titulo: "Elo 60+", selo: eloSt.status === "bonus" ? "Bônus" : null, sub: "Sua aula de hoje está pronta", acao: "Abrir", href: "elo60.html?ctx=aluno", ic: IC_ELO });
    (itensV || []).forEach((it) => {
      if (!it || it.tipo === "parceiro" || it.produto) return;
      const st = servs[it.id] && servs[it.id].status;
      if (st !== "bonus" && st !== "pago") return;
      out.push({ k: it.id, titulo: it.titulo || "Serviço", selo: st === "bonus" ? "Bônus" : "Pago", sub: "Liberado para você", acao: "Agendar", href: waP("Oi, " + persP + "! Vi no app que " + (st === "bonus" ? "ganhei de bônus" : "já está liberado") + ": " + (it.titulo || "um serviço") + ". Quando podemos agendar?"), externo: true, ic: IC_SERV });
    });
    return out;
  };
  const PlanosTela = ({ studentId, studentData, l360, mente, ownerId, onIr, profNome, profWhats }) => {
    const useItensV = (window.LongevusVitrine && window.LongevusVitrine.useItens) || (() => null);
    const itensV = useItensV(ownerId);
    const cards = [];
    if (l360 && l360.ativo) cards.push({ k: "l360", titulo: (l360.cfg && l360.cfg.nome) || "Longevus 360", selo: l360.bloqueado ? "Renovar" : l360.status === "bonus" ? "Bônus" : "Ativo", seloVerde: !l360.bloqueado, sub: l360.bloqueado ? "Renove para voltar a registrar" : "Calorias e refeições do dia", acao: "Abrir", onClick: () => onIr && onIr("alimentacao"), ic: IC_PRATO, cor: "#FF5603", fundo: "#F6E6DC" });
    if (mente && mente.carregado && !mente.bloqueado) cards.push({ k: "mente", titulo: (mente.cfg && mente.cfg.nome) || "Mente Ativa", selo: "Ativo", seloVerde: true, sub: "Seu desafio de hoje está pronto", acao: "Jogar", href: "longevus-hub.html?aluno=1", ic: IC_MENTE, fundo: "#EEF2FF", cor: "#6366F1" });
    planosExtras(studentData, itensV, profNome, profWhats, null).forEach((x) => cards.push({ seloVerde: true, ...x }));
    const item = (x) => React.createElement(x.href ? "a" : "button", Object.assign(x.href ? { href: x.href, target: x.externo ? "_blank" : undefined, rel: x.externo ? "noopener noreferrer" : undefined } : { type: "button", onClick: x.onClick }, { key: x.k, style: { width: "100%", boxSizing: "border-box", display: "flex", alignItems: "center", gap: 14, padding: 16, marginBottom: 10, borderRadius: 18, border: "none", boxShadow: "0 1px 2px rgba(28,24,18,0.04), 0 10px 28px rgba(28,24,18,0.07)", background: "#FDFCFA", textAlign: "left", fontFamily: "inherit", cursor: "pointer", textDecoration: "none", color: "#1C1812" } }),
      React.createElement("span", { style: { width: 46, height: 46, borderRadius: 14, background: x.fundo || "#F6E6DC", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } },
        React.createElement("svg", { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: x.cor || "#B85C38", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, x.ic.map((dd, i) => React.createElement("path", { key: i, d: dd })))),
      React.createElement("span", { style: { flex: 1, minWidth: 0 } },
        React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 16, fontWeight: 700 } }, x.titulo, x.selo ? React.createElement("span", { style: { fontSize: 11, fontWeight: 700, borderRadius: 99, padding: "2px 8px", background: x.seloVerde ? "#DCFCE7" : "#F8ECE4", color: x.seloVerde ? "#166534" : "#B85C38" } }, x.selo) : null),
        React.createElement("span", { style: { display: "block", fontSize: 13, color: "#7A6B5F", marginTop: 2 } }, x.sub)),
      React.createElement("span", { style: { fontSize: 14, fontWeight: 700, color: "#B85C38" } }, x.acao));
    const V = window.LongevusVitrine;
    return React.createElement("div", { style: { paddingBottom: 24 } },
      React.createElement("div", { style: { padding: "16px 16px 8px" } },
        React.createElement("div", { style: { fontFamily: SERIF, fontSize: 32, fontWeight: 600, lineHeight: 1.1, color: "#1C1812" } }, "Seus planos"),
        React.createElement("div", { style: { fontSize: 13.5, color: "#7A6B5F", marginTop: 2, marginBottom: 16 } }, "Tudo o que você contratou, num lugar só"),
        cards.length ? cards.map(item) : React.createElement("div", { style: { fontSize: 13.5, color: "#7A6B5F", background: "#FDFCFA", border: "none", boxShadow: "0 1px 2px rgba(28,24,18,0.04), 0 10px 28px rgba(28,24,18,0.07)", borderRadius: 16, padding: 16, marginBottom: 10 } }, "Por enquanto, seu plano é o treino com o seu personal.")),
      V && V.Carrossel ? React.createElement("div", { style: { marginTop: 12 } }, React.createElement(V.Carrossel, { ownerId, studentId, studentData, l360, mente, onIr, profNome, profWhats, semIndique: true })) : null);
  };
  // Semana clicável do Início: um toque no dia abre o que o aluno fez naquela data.
  // selo do plano no fundo claro: [fundo, letra]
  const PLANO_CLARO = { "#86EFAC": ["#E1F0E5", "#1F6B40"], "#FCA5A5": ["#FBE4E0", "#A82A1C"], "#FDBA74": ["#FBE7D6", "#914410"] };
  const DIA_ESFORCO = { 1: "Leve", 2: "Leve a moderado", 3: "Moderado", 4: "Moderado a intenso", 5: "Intenso" };
  const DIA_IC = {
    halter: ["M6 7v10", "M3 9.5v5", "M18 7v10", "M21 9.5v5", "M6 12h12"],
    cardio: ["M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l8.8 8.8 8.8-8.8a5.5 5.5 0 0 0 0-7.8z"],
    extra: ["M13 2.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z", "M9 21l2.5-6 3 2.5V21", "M12.5 8l-1 7", "M7 12l1.5-3 4-1 2.5 3 3 1"],
    pulso: ["M3 12h4l3-8 4 16 3-8h4"],
    recado: ["M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5z"],
    historico: ["M3 12a9 9 0 1 0 3-6.7", "M3 4v5h5", "M12 8v4l3 2"]
  };
  const diaSvg = (ds, cor, tam, esp) => React.createElement("svg", { width: tam, height: tam, viewBox: "0 0 24 24", fill: "none", stroke: cor, strokeWidth: esp || 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", style: { flexShrink: 0 } }, ds.map((d, k) => React.createElement("path", { key: k, d })));
  const DIA_CARD = { background: "#FDFCFA", borderRadius: 20, boxShadow: "0 1px 2px rgba(28,24,18,0.04), 0 10px 28px rgba(28,24,18,0.07)", boxSizing: "border-box" };
  const FaixaSemana = ({ semana, hoje, feitos, extras, sel, onDia }) => React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 2 } }, semana.map((dd) => {
    const feito = !!(feitos && feitos[dd]), extra = !!(extras && extras[dd]), soExtra = !feito && extra, ehHoje = dd === hoje, futuro = dd > hoje, on = dd === sel;
    const dt = prData(dd);
    const aro = soExtra || (!feito && ehHoje);
    return React.createElement("button", { key: dd, type: "button", disabled: futuro, onClick: () => onDia(dd), "aria-current": on ? "date" : undefined, "aria-label": PR_SEMANA_LONGA[dt.getDay()] + ", dia " + dt.getDate() + (futuro ? "" : feito ? ", treino feito" + (extra ? " e atividade extra" : "") : soExtra ? ", atividade extra" : ehHoje ? ", hoje" : ", sem registro"), style: { border: "none", background: on ? "#F6E6DC" : "transparent", borderRadius: 14, padding: "7px 0", cursor: futuro ? "default" : "pointer", fontFamily: "inherit", display: "flex", flexDirection: "column", alignItems: "center", gap: 5, minWidth: 0, opacity: futuro ? 0.55 : 1, WebkitTapHighlightColor: "transparent" } },
      React.createElement("span", { style: { position: "relative", width: 34, height: 34, borderRadius: 17, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", background: feito ? "#B85C38" : aro ? "transparent" : on ? "#E3D3C7" : "#EDE8E0", border: aro ? "2px solid #B85C38" : "none" } },
        feito ? diaSvg(["M6 12.5l4 4 8-9"], "#fff", 18, 2.8) : soExtra ? diaSvg(DIA_IC.pulso, "#B85C38", 16, 2.6) : ehHoje ? React.createElement("span", { style: { width: 6, height: 6, borderRadius: 3, background: "#B85C38" } }) : null,
        feito && extra ? React.createElement("span", { style: { position: "absolute", right: -2, bottom: -1, width: 11, height: 11, borderRadius: 6, background: "#FDBA74", border: "2px solid #FDFCFA", boxSizing: "border-box" } }) : null),
      React.createElement("span", { style: { fontSize: 13, fontWeight: on ? 800 : 600, color: on ? "#1C1812" : "#7A6B5F", whiteSpace: "nowrap" } }, "DSTQQSS"[dt.getDay()]));
  }));
  const DiaTela = ({ dia, onDia, onVoltar, onHistorico, semana, hoje, info, studentId, profNome, dados }) => {
    const [reg, setReg] = useState(null);
    const [erro, setErro] = useState(false);
    const [vez, setVez] = useState(0);
    const rolo = useRef(null);
    useEffect(() => {
      let vivo = true;
      setErro(false);
      (async () => {
        try {
          const h = await nutriApi.headers();
          const sid = encodeURIComponent(studentId);
          const [r1, r2] = await Promise.all([
            fetch(SUPA_URL + "/rest/v1/sessions?select=data&student_id=eq." + sid + "&data->>date=gte." + semana[0] + "&data->>date=lte." + semana[6] + "&limit=200", { headers: h }),
            fetch(SUPA_URL + "/rest/v1/programs?select=id,oculto:data->ocultoAluno,comigo:data->treinosComigo,nomesTreinos:data->nomesTreinos&student_id=eq." + sid, { headers: h })
          ]);
          if (!r1.ok) throw new Error("sessions");
          const sessoes = ((await r1.json()) || []).map((x) => x.data).filter((x) => x && x.date && x.source !== "cardio_separado").sort((a, b) => String(a.createdAt || "").localeCompare(String(b.createdAt || "")));
          const progs = {};
          if (r2.ok) ((await r2.json()) || []).forEach((p) => { progs[p.id] = p; });
          if (vivo) setReg({ sessoes, progs });
        } catch (e) {
          if (vivo) setErro(true);
        }
      })();
      return () => { vivo = false; };
    }, [studentId, semana[0], vez]);
    useEffect(() => {
      window.addEventListener("lv-nav", onVoltar);
      return () => window.removeEventListener("lv-nav", onVoltar);
    }, []);
    useEffect(() => { if (rolo.current) rolo.current.scrollTop = 0; }, [dia]);
    const D = dados || {};
    const prof = String(profNome || "").trim().split(" ")[0] || "seu personal";
    const dt = prData(dia);
    const nomeDia = PR_SEMANA_LONGA[dt.getDay()] + (dt.getDay() > 0 && dt.getDay() < 6 ? "-feira" : "");
    const cks = ((info && info.ck) || []).filter((c) => c.date === dia);
    const ats = ((info && info.at) || []).filter((a) => a.date === dia);
    const pos = cks.filter((c) => c.source !== "cardio_separado");
    const presMin = pos.some((c) => c.source === "professor_presencial" && nutriNum(c.duracao));
    const alunoMin = pos.some((c) => c.source !== "professor_presencial" && nutriNum(c.duracao));
    // mesma regra do gasto do dia: presencial e check-in do aluno no mesmo dia não contam duas vezes
    const posVale = pos.filter((c) => c.source === "professor_presencial" ? nutriNum(c.duracao) || !alunoMin : !presMin);
    const gasto = energiaExercicio(cks, ats, info && info.peso)[dia];
    const kcal = gasto ? Math.round(gasto.kcal) : 0;
    const minutos = gasto ? Math.round(gasto.itens.reduce((t, i) => t + (nutriNum(i.min) || 0), 0)) : 0;
    const esf = (posVale.filter((c) => DIA_ESFORCO[c.esforco]).pop() || {}).esforco;
    const sess = reg ? reg.sessoes.filter((s) => s.date === dia) : [];
    const musc = sess.filter((s) => s.treinoKey && s.source !== "atividade_extra");
    const ativs = sess.filter((s) => s.source === "atividade_extra" && !s.treinoPronto && nutriNum(s.completedEx));
    const cardios = cks.filter((c) => c.source === "cardio_separado" || posVale.indexOf(c) >= 0 && nutriNum(c.cardioMin));
    const recados = sess.filter((s) => s.comentarioProf && !s.comentarioProfPrivado).map((s) => s.comentarioProf);
    const nomeT = (s) => {
      const p = reg && reg.progs[s.programId];
      return D.nomeTreino ? D.nomeTreino(p || null, s.treinoKey) : "Treino " + s.treinoKey;
    };
    // treino marcado como "Comigo" ou de programa oculto: o aluno vê que treinou, sem a lista de exercícios
    const reservado = (s) => {
      const p = reg && reg.progs[s.programId];
      if (p) return p.oculto === true || Array.isArray(p.comigo) && p.comigo.indexOf(s.treinoKey) >= 0;
      return s.source === "professor_presencial";
    };
    const exerciciosDe = (s) => {
      if (s.exercicios && s.exercicios.length) return s.exercicios;
      const pg = D.prog && D.prog.id === s.programId && D.prog.prescricao && D.prog.prescricao[s.blocoKey] && D.prog.prescricao[s.blocoKey][s.treinoKey];
      if (!pg) return Object.values(s.cargas || {}).map((c) => ({ nome: c.nome, carga: c.carga }));
      const l = [];
      ["inicial", "principal", "final"].forEach((g) => (pg[g] || []).forEach((y, k) => {
        if (!y || y.isCognitivo || y.exId === "cognitivo") return;
        const c = (s.cargas || {})[g + "-" + k];
        l.push({ nome: D.nomeEx && D.nomeEx(y.exId) || c && c.nome || "Exercício", series: y.series || "", reps: y.reps || "", carga: c ? c.carga : "" });
      }));
      return l;
    };
    const txtEx = (x) => [x.series ? x.series + (String(x.series) === "1" ? " série" : " séries") : null, x.reps ? /^[\d\s\-–a]+$/.test(String(x.reps)) ? x.reps + " repetições" : x.reps : null].filter(Boolean).join(" · ");
    const txtCarga = (c) => /[a-z]/i.test(String(c)) ? String(c) : c + " kg";
    const titulo = (ic, rot, nome) => React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 11 } },
      React.createElement("span", { style: { width: 40, height: 40, borderRadius: 12, background: "#F6E6DC", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, diaSvg(ic, "#B85C38", 21)),
      React.createElement("div", { style: { flex: 1, minWidth: 0 } },
        React.createElement("div", { style: { fontSize: 12.5, fontWeight: 700, color: "#B85C38" } }, rot),
        React.createElement("div", { style: { fontSize: 16.5, fontWeight: 800, lineHeight: 1.25 } }, nome)));
    const simples = (k, ic, rot, nome, linha) => React.createElement("div", { key: k, style: { ...DIA_CARD, padding: "15px 16px" } }, titulo(ic, rot, nome), linha ? React.createElement("div", { style: { fontSize: 14.5, lineHeight: 1.4, color: "#7A6B5F", padding: "8px 0 0 51px" } }, linha) : null);
    const cartaoTreino = (s, i) => {
      if (reservado(s)) return simples("m" + i, DIA_IC.halter, "Treino presencial", "Treino com " + prof, "Você fez este treino acompanhado.");
      const exs = exerciciosDe(s);
      return React.createElement("div", { key: "m" + i, style: { ...DIA_CARD, padding: "15px 16px 7px" } },
        React.createElement("div", { style: { paddingBottom: 12 } }, titulo(DIA_IC.halter, s.source === "professor_presencial" ? "Treino presencial" : "Musculação", nomeT(s))),
        exs.length ? exs.map((x, k) => React.createElement("div", { key: k, style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "9px 0", borderTop: "1px solid #EDE8E0" } },
          React.createElement("div", { style: { minWidth: 0 } },
            React.createElement("div", { style: { fontSize: 15, fontWeight: 700, lineHeight: 1.3 } }, x.nome || "Exercício"),
            txtEx(x) ? React.createElement("div", { style: { fontSize: 13.5, color: "#7A6B5F" } }, txtEx(x)) : null),
          x.feito === false ? React.createElement("div", { style: { fontSize: 13.5, fontWeight: 600, color: "#7A6B5F", whiteSpace: "nowrap" } }, "Não feito")
            : x.carga ? React.createElement("div", { style: { fontSize: 16, fontWeight: 800, whiteSpace: "nowrap" } }, txtCarga(x.carga)) : null))
          : React.createElement("div", { style: { fontSize: 14, color: "#7A6B5F", padding: "10px 0 8px", borderTop: "1px solid #EDE8E0" } }, "Os exercícios não foram detalhados neste registro."));
    };
    const cartaoCardio = (c, i) => {
      const erg = c.cardioErgo || c.cardio && c.cardio.ergo;
      const min = Math.round(nutriNum(c.cardioMin) || nutriNum(c.cardio && c.cardio.min) || 0);
      const k = Math.round(nutriNum(c.cardioKcal) || 0);
      return simples("c" + i, DIA_IC.cardio, "Cardio", erg && D.nomeErgo && D.nomeErgo(erg) || "Cardio", [min ? min + " min" : null, k ? c.cardioKcalFonte === "relogio" ? k + " kcal (relógio)" : "cerca de " + k + " kcal" : null, c.cardioFcMedia ? "FC média " + c.cardioFcMedia : null].filter(Boolean).join(" · "));
    };
    const cartaoExtra = (a, i) => {
      const def = ENERGIA_ATIVIDADES.find((x) => x[0] === a.tipo);
      const it = gasto && gasto.itens.find((x) => x.tipo === "extra" && x.id === a.id);
      const min = Math.round(nutriNum(a.minutos) || 0), k = it ? Math.round(it.kcal) : 0;
      return simples("x" + i, DIA_IC.extra, "Atividade extra", a.rotulo || def && def[1] || "Atividade", [min ? min + " min" : null, k ? a.fonte === "relogio" ? k + " kcal (relógio)" : "cerca de " + k + " kcal" : null].filter(Boolean).join(" · "));
    };
    const blocos = reg ? [].concat(
      musc.map(cartaoTreino),
      !musc.length && posVale.length ? [simples("ck", DIA_IC.halter, "Treino feito", posVale[0].source === "professor_presencial" ? "Treino com " + prof : posVale[0].treinoKey && D.nomeTreino ? D.nomeTreino(D.prog, posVale[0].treinoKey) : "Treino", "Os exercícios não foram detalhados neste registro.")] : [],
      cardios.map(cartaoCardio),
      ats.map(cartaoExtra),
      ativs.map((s, i) => simples("a" + i, DIA_IC.extra, "Atividade", s.titulo || "Atividade do programa", s.completedEx + " de " + (s.totalEx || s.completedEx) + " exercícios")),
      recados.map((t, i) => React.createElement("div", { key: "r" + i, style: { borderRadius: 20, background: "#F6E6DC", padding: "14px 16px", display: "flex", gap: 11 } }, diaSvg(DIA_IC.recado, "#B85C38", 21),
        React.createElement("div", { style: { minWidth: 0 } }, React.createElement("div", { style: { fontSize: 13.5, fontWeight: 800, color: "#8F4325" } }, "Recado de " + prof), React.createElement("div", { style: { fontSize: 15, lineHeight: 1.4, whiteSpace: "pre-line", overflowWrap: "anywhere" } }, t))))
    ) : [];
    const resumo = [minutos ? [minutos + " min", "de movimento"] : null, kcal ? [nutriFmt(kcal) + " kcal", "gastas"] : null, esf ? [DIA_ESFORCO[esf], "esforço"] : null].filter(Boolean);
    const aviso = (t, sub, acao) => React.createElement("div", { style: { ...DIA_CARD, padding: "28px 22px", textAlign: "center" } }, React.createElement("div", { style: { fontSize: 18, fontWeight: 800 } }, t), sub ? React.createElement("div", { style: { fontSize: 15, lineHeight: 1.45, color: "#7A6B5F", paddingTop: 6 } }, sub) : null, acao || null);
    const tela = React.createElement("div", { ref: rolo, role: "dialog", "aria-label": "O que você fez em " + nomeDia, style: { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 300, background: "#F7F3EE", color: "#1C1812", overflowY: "auto", overscrollBehavior: "contain", fontFamily: "Manrope, 'DM Sans', sans-serif" } },
      React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 13, padding: "calc(18px + env(safe-area-inset-top)) 16px calc(90px + env(safe-area-inset-bottom))", maxWidth: 560, margin: "0 auto", boxSizing: "border-box" } },
        React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 12 } },
          React.createElement("button", { type: "button", onClick: onVoltar, style: { display: "flex", alignItems: "center", gap: 4, height: 44, padding: "0 15px 0 9px", borderRadius: 22, border: "none", background: "#FDFCFA", boxShadow: "0 3px 10px rgba(28,24,18,0.08)", color: "#1C1812", fontFamily: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer", flexShrink: 0 } }, diaSvg(["M15 6l-6 6 6 6"], "#1C1812", 19, 2.4), "Voltar"),
          React.createElement("div", { style: { minWidth: 0 } },
            React.createElement("div", { style: { fontFamily: SERIF, fontSize: 28, fontWeight: 600, lineHeight: 1.05 } }, nomeDia),
            React.createElement("div", { style: { fontSize: 13.5, color: "#7A6B5F" } }, (dia === hoje ? "Hoje, " : "") + dt.getDate() + " de " + PR_MESES[dt.getMonth()]))),
        React.createElement("div", { style: { ...DIA_CARD, padding: 8 } }, React.createElement(FaixaSemana, { semana, hoje, feitos: info && info.feitos, extras: info && info.extras, sel: dia, onDia })),
        erro ? aviso("Não consegui carregar este dia", "Confira a internet e tente de novo.", React.createElement("button", { type: "button", onClick: () => setVez(vez + 1), style: { marginTop: 14, height: 46, padding: "0 22px", border: "none", borderRadius: 14, background: "#B85C38", color: "#fff", fontFamily: "inherit", fontSize: 15.5, fontWeight: 700, cursor: "pointer" } }, "Tentar de novo"))
          : !reg || !info ? aviso("Carregando...")
          : React.createElement(React.Fragment, null,
            blocos.length && resumo.length ? React.createElement("div", { style: { ...DIA_CARD, padding: "13px 8px", display: "grid", gridTemplateColumns: "repeat(" + resumo.length + ", minmax(0, 1fr))", alignItems: "center" } }, resumo.map((r, i) => React.createElement("div", { key: i, style: { textAlign: "center", borderLeft: i ? "1px solid #EDE8E0" : "none", padding: "0 3px" } },
              React.createElement("div", { style: { fontSize: r[0].length > 9 ? 14.5 : 18, fontWeight: 800, lineHeight: 1.2 } }, r[0]), React.createElement("div", { style: { fontSize: 13, color: "#7A6B5F" } }, r[1])))) : null,
            blocos.length ? blocos : dia === hoje ? aviso("Nada registrado hoje ainda", "Quando você terminar um treino ou registrar uma atividade, aparece aqui.") : aviso("Nenhum registro neste dia", "Descansar também faz parte do treino. Toque em outro dia para ver o que você fez.")),
        onHistorico ? React.createElement("button", { type: "button", onClick: onHistorico, style: { height: 48, borderRadius: 15, border: "1.5px solid #D9CFC3", background: "transparent", color: "#1C1812", fontFamily: "inherit", fontSize: 15, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, flexShrink: 0 } }, diaSvg(DIA_IC.historico, "#1C1812", 19), "Ver histórico completo") : null));
    return window.ReactDOM && window.ReactDOM.createPortal ? window.ReactDOM.createPortal(tela, document.body) : tela;
  };
  const InicioTopo = ({ firstName, treinoHojeLabel, semTreino, onIrTreino, onLogout, onIr, studentId, studentData, l360, mente, ownerId, profNome, profWhats, onAtividadeExtra, enxuto, onExtras, onHistorico, dadosDia }) => {
    const [info, setInfo] = useState(null);
    const [menu, setMenu] = useState(false);
    const [conta, setConta] = useState(false);
    const [diaAberto, setDiaAberto] = useState(null);
    const hoje = nutriHoje();
    const dHoje = prData(hoje);
    const seg = nutriDiaMais(hoje, -((dHoje.getDay() + 6) % 7));
    const semana = Array.from({ length: 7 }, (_, i) => nutriDiaMais(seg, i));
    useEffect(() => {
      let vivo = true;
      (async () => {
        const [metas, antro, fontes, refs, ck, at] = await Promise.all([
          nutriApi.metas(studentId),
          antroApi.listar(studentId),
          antroApi.fontesMedidas(studentId),
          nutriApi.listar(studentId, hoje, hoje),
          energiaApi.checkins(studentId, seg, semana[6]),
          energiaApi.atividades(studentId, seg, semana[6])
        ]);
        if (!vivo) return;
        const m = metas || {};
        const med = antroMedidas(antro || [], fontes.aval, m);
        const eBase = energiaBase(studentData, antro || [], med);
        const dia = prCalcularDias({ dias: [hoje], refeicoes: refs || [], checkins: (ck || []).filter((c) => c.date === hoje), atividades: (at || []).filter((a) => a.date === hoje), metas: m, eBase })[0];
        const feitos = {};
        (ck || []).forEach((c) => {
          if (c.date) feitos[c.date] = true;
        });
        const extras = {};
        (at || []).forEach((a) => {
          if (a && a.date) extras[a.date] = true;
        });
        const comBio = (antro || []).filter((r) => r.bio && antroNum(r.bio.gordura)).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
        let comp = null;
        if (comBio.length > 1) {
          const a = comBio[0], b = comBio[comBio.length - 1];
          comp = { valor: antroNum(b.bio.gordura) - antroNum(a.bio.gordura), un: "%", txt: "de gordura desde " + PR_MESES[prData(a.date).getMonth()] };
        } else {
          const pesos = (antro || []).filter((r) => antroNum(r.peso)).map((r) => ({ d: r.date, v: antroNum(r.peso) })).concat((fontes.aval || []).filter((a) => a.aha && antroNum(a.aha.weight)).map((a) => ({ d: a.date, v: antroNum(a.aha.weight) }))).concat((fontes.aval && fontes.aval.pesosReg || []).map((p) => ({ d: p.date, v: antroNum(p.peso) }))).sort((a, b) => String(a.d).localeCompare(String(b.d)));
          if (pesos.length > 1) comp = { valor: pesos[pesos.length - 1].v - pesos[0].v, un: " kg", txt: "de peso desde " + PR_MESES[prData(pesos[0].d).getMonth()] };
        }
        const ultBio = comBio.length ? comBio[comBio.length - 1] : null;
        const ultFunc = (fontes.aval || []).filter((a) => a && a.date).sort((a, b) => String(a.date).localeCompare(String(b.date))).pop() || null;
        const aval = ultBio && (!ultFunc || String(ultBio.date) >= String(ultFunc.date)) ? { tipo: "bio", date: ultBio.date, base: (ultBio.relatorio && ultBio.relatorio.inicioJornada) || ultBio.date, gordura: antroNum(ultBio.bio.gordura), musculo: antroNum(ultBio.bio.mmePct) } : ultFunc ? { tipo: "funcional", date: ultFunc.date } : null;
        const pesoDevido = !!(window.LongevusPeso && window.LongevusPeso.devido((fontes.aval && fontes.aval.pesosTodos) || [], studentData));
        setInfo({ dia, feitos, extras, ck: ck || [], at: at || [], peso: eBase.peso, comp, temMeta: !!dia.meta, obj: prObjetivo(m), aval, pesoDevido });
      })();
      return () => {
        vivo = false;
      };
    }, [studentId]);
    const bil = (studentData && studentData.billing) || null;
    const plano = (() => {
      if (!bil || !bil.ativo) return null;
      if (!bil.vencimento) return { txt: "Plano ativo", cor: "#86EFAC", bg: "rgba(134,239,172,0.12)", linha: "" };
      const dv = Math.round((prData(String(bil.vencimento).slice(0, 10)) - dHoje) / 86400000);
      const venc = String(bil.vencimento).slice(0, 10).split("-").reverse().slice(0, 2).join("/");
      if (dv < 0) return { txt: "Plano vencido", cor: "#FCA5A5", bg: "rgba(252,165,165,0.14)", linha: "Venceu em " + venc };
      if (dv <= 7) return { txt: dv === 0 ? "Vence hoje" : "Vence em " + dv + (dv === 1 ? " dia" : " dias"), cor: "#FDBA74", bg: "rgba(253,186,116,0.14)", linha: "Vencimento " + venc };
      return { txt: "Plano em dia", cor: "#86EFAC", bg: "rgba(134,239,172,0.12)", linha: "Em dia até " + venc };
    })();
    const diaLabel = PR_SEMANA_LONGA[dHoje.getDay()] + ", " + dHoje.getDate() + " de " + PR_MESES[dHoje.getMonth()];
    const eloSt = studentData && studentData.eloAcesso;
    const c50 = studentData && studentData.consultoria50 && studentData.consultoria50.status === "liberado" ? studentData.consultoria50 : null;
    const LC = window.LongevusConsultoria;
    const principal = (!semTreino || (bil && bil.ativo)) ? "treino"
      : (l360 && l360.ativo && !l360.bloqueado) ? "l360"
      : (mente && mente.carregado && !mente.bloqueado) ? "mente"
      : (eloSt && eloSt.status && eloSt.status !== "bloqueado") ? "elo"
      : (info && info.aval) ? "avaliacao" : "treino";
    const av = info && info.aval;
    const avDias = av ? Math.round((dHoje - prData(String(av.base || av.date).slice(0, 10))) / 86400000) : 0;
    const avFalta = 90 - avDias;
    const nTreinos = info ? semana.filter((d2) => info.feitos[d2]).length : 0;
    const nSoExtra = info ? semana.filter((d2) => !info.feitos[d2] && info.extras && info.extras[d2]).length : 0;
    const nAtivos = nTreinos + nSoExtra;
    const useItensV = (window.LongevusVitrine && window.LongevusVitrine.useItens) || (() => null);
    const itensV = useItensV(ownerId);
    const persP = String(profNome || "Wellington").split(" ")[0];
    const waP = (t) => { const dg = String(profWhats || "").replace(/\D/g, ""); return dg ? "https://wa.me/" + (dg.length >= 12 && dg.indexOf("55") === 0 ? dg : "55" + dg) + "?text=" + encodeURIComponent(t) : null; };
    const servs = (studentData && studentData.servicos) || {};
    const extrasPlanos = [];
    if (principal !== "elo" && eloSt && (eloSt.status === "bonus" || eloSt.status === "pago")) extrasPlanos.push({ k: "elo", titulo: "Elo 60+", selo: eloSt.status === "bonus" ? "Bônus" : null, sub: "Sua aula de hoje está pronta", acao: "Abrir", href: "elo60.html?ctx=aluno", ic: IC_ELO });
    (itensV || []).forEach((it) => {
      if (!it || it.tipo === "parceiro" || it.produto) return;
      const st = servs[it.id] && servs[it.id].status;
      if (st !== "bonus" && st !== "pago") return;
      extrasPlanos.push({ k: it.id, titulo: it.titulo || "Serviço", selo: st === "bonus" ? "Bônus" : "Pago", sub: "Liberado para você", acao: "Agendar", href: waP("Oi, " + persP + "! Vi no app que " + (st === "bonus" ? "ganhei de bônus" : "já está liberado") + ": " + (it.titulo || "um serviço") + ". Quando podemos agendar?"), externo: true, ic: IC_SERV });
    });
    const d = info && info.dia;
    const resta = d && d.meta ? d.meta - d.cons : null;
    const HERO = {
      l360: { rot: "LONGEVUS 360 · HOJE", tit: !d ? "Carregando..." : resta !== null ? (resta >= 0 ? "Pode consumir " + nutriFmt(resta) + " kcal" : "Acima da meta em " + nutriFmt(-resta) + " kcal") : d.n ? nutriFmt(d.cons) + " kcal hoje" : "Registre sua refeição", sub: d && d.meta ? null : "Foto do prato e pronto", barra: d && d.meta ? Math.max(0, Math.min(100, d.cons / d.meta * 100)) : null, ic: IC_PRATO, ir: () => onIr && onIr("alimentacao") },
      mente: { rot: "MENTE ATIVA · HOJE", tit: "Seu desafio está pronto", sub: "Memória, atenção e linguagem", ic: IC_MENTE, href: "longevus-hub.html?aluno=1" },
      elo: { rot: "ELO 60+ · HOJE", tit: "Sua aula de hoje", sub: "Corpo e mente, em casa", href: "elo60.html?ctx=aluno" },
      avaliacao: av ? { rot: av.tipo === "bio" ? "SUA BIOIMPEDÂNCIA" : "SUA AVALIAÇÃO FUNCIONAL",
        tit: av.tipo === "bio" && av.gordura ? antroFmt(av.gordura, 1) + "% de gordura" : "Veja o seu resultado",
        sub: avFalta > 0 ? "Feita em " + String(av.date).slice(0, 10).split("-").reverse().slice(0, 2).join("/") + " · reavaliação em " + avFalta + (avFalta === 1 ? " dia" : " dias") : "Hora de reavaliar e comparar",
        ic: ["M9 2h6v3H9z", "M9 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-3", "M8 13l3 3 5-6"], ir: () => onIr && onIr("avaliacao") } : null
    }[principal] || null;
    const compBom = info && info.comp ? info.comp.un === "%" ? info.comp.valor < 0 : info.obj === "massa" ? info.comp.valor > 0 : info.comp.valor < 0 : false;
    const K = enxuto ? { fundo: "#F7F3EE", topo: "#F7F3EE", tx: "#1C1812", sub: "#7A6B5F", bd: "#DDD5C5", av: "#EDE8E0", acc: "#B85C38", vazio: "#EDE8E0" } : { topo: PR.escuro, tx: "#FBF8F4", sub: PR.cinzaClaro, bd: PR.borda, av: PR.escuro2, acc: PR.laranja2, vazio: PR.escuro2 };
    const hh = new Date().getHours();
    const saudacao = hh < 12 ? "Bom dia" : hh < 18 ? "Boa tarde" : "Boa noite";
    const cardClaro = (x) => React.createElement("div", { style: { background: "#FDFCFA", color: "#1C1812", borderRadius: 20, padding: 14, display: "flex", flexDirection: "column", gap: 12, minWidth: 0, boxShadow: "0 1px 2px rgba(28,24,18,0.04), 0 10px 28px rgba(28,24,18,0.07)" } },
      React.createElement("button", { type: "button", onClick: x.onClick, style: { flex: 1, display: "flex", flexDirection: "column", alignItems: "stretch", justifyContent: "flex-start", gap: 4, textAlign: "left", border: "none", padding: 0, background: "transparent", color: "inherit", fontFamily: "inherit", cursor: "pointer" } },
        React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 6, marginBottom: 4 } },
          React.createElement("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "#B85C38", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", style: { flexShrink: 0 } }, x.ic.map((dd, k) => React.createElement("path", { key: k, d: dd }))),
          React.createElement("span", { style: { fontSize: "clamp(11.5px, 3.85vw, 14px)", fontWeight: 700, whiteSpace: "nowrap", letterSpacing: "-0.01em" } }, x.rot)),
        x.corpo),
      React.createElement("button", { type: "button", onClick: x.onAcao || x.onClick, "aria-label": x.acaoLabel || x.acao, style: { height: 48, border: "none", borderRadius: 14, background: x.leve ? "#F6E6DC" : "#B85C38", color: x.leve ? "#8F4325" : "#fff", fontFamily: "inherit", fontSize: 15.5, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, flexShrink: 0 } },
        x.leve ? null : React.createElement("svg", { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "#fff", strokeWidth: 2.8, strokeLinecap: "round", "aria-hidden": "true" }, React.createElement("path", { d: "M12 5v14M5 12h14" })), x.acao));
    const heroClaro = (x) => React.createElement(x.href ? "a" : "button", Object.assign(x.href ? { href: x.href } : { type: "button", onClick: x.onClick }, { style: { width: "100%", boxSizing: "border-box", textDecoration: "none", textAlign: "left", border: "none", cursor: "pointer", fontFamily: "inherit", background: "#FDFCFA", color: "#1C1812", borderRadius: 24, padding: x.foto ? "0 0 18px" : "18px 18px 18px", overflow: "hidden", display: "flex", flexDirection: "column", gap: 12, boxShadow: "0 1px 2px rgba(28,24,18,0.04), 0 10px 28px rgba(28,24,18,0.07)", marginTop: 4 } }),
      x.foto ? React.createElement("img", { src: x.foto, alt: "", style: { display: "block", width: "100%", height: 150, objectFit: "cover", objectPosition: "50% 15%" } }) : null,
      React.createElement("span", { style: { padding: x.foto ? "0 18px" : 0 } },
        React.createElement("span", { style: { display: "block", fontSize: 11.5, fontWeight: 700, letterSpacing: "0.1em", color: "#B85C38" } }, x.rot),
        React.createElement("span", { style: { display: "block", fontSize: 22, fontWeight: 800, lineHeight: 1.2, letterSpacing: "-0.01em", marginTop: 4, overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" } }, x.tit),
        x.sub ? React.createElement("span", { style: { display: "block", fontSize: 13.5, color: "#7A6B5F", marginTop: 3 } }, x.sub) : null),
      x.acao ? React.createElement("span", { style: { margin: x.foto ? "0 18px" : 0, height: 52, borderRadius: 16, background: "#FF5603", color: "#fff", fontSize: 16.5, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 } },
        React.createElement("svg", { width: 16, height: 16, viewBox: "0 0 24 24", fill: "#fff", "aria-hidden": "true" }, React.createElement("path", { d: "M8 5v14l11-7z" })), x.acao) : null);
    return /* @__PURE__ */ React.createElement("div", { style: { flex: enxuto ? "1 0 auto" : undefined, flexShrink: 0, display: "flex", flexDirection: "column", background: enxuto ? K.fundo : undefined } }, /* @__PURE__ */ React.createElement("div", { style: { background: K.topo, color: K.tx, padding: enxuto ? "22px 18px 6px" : "12px 16px 13px", borderRadius: enxuto ? 0 : "0 0 24px 24px", display: "flex", flexDirection: "column", gap: 11, flexShrink: 0, position: "relative" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 10, minWidth: 0 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setMenu(!menu), "aria-label": "Menu da conta", style: { width: 36, height: 36, borderRadius: 18, border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", fontSize: enxuto ? 17 : 15, width: enxuto ? 44 : 36, height: enxuto ? 44 : 36, borderRadius: enxuto ? 22 : 18, background: K.av, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: K.acc, flexShrink: 0 } }, (firstName || "?").slice(0, 1).toUpperCase()), /* @__PURE__ */ React.createElement("div", { style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: enxuto ? 13.5 : 11.5, color: K.sub } }, diaLabel), /* @__PURE__ */ React.createElement("div", { style: enxuto ? { fontFamily: SERIF, fontSize: 28, fontWeight: 600, lineHeight: 1.1, marginTop: 2 } : { fontSize: 17, fontWeight: 800 } }, (enxuto ? saudacao : "Olá") + (firstName ? ", " + firstName : "")))), (plano ? React.createElement("button", { type: "button", onClick: () => setMenu(!menu), style: { flexShrink: 0, border: "none", cursor: "pointer", fontFamily: "inherit", background: enxuto ? PLANO_CLARO[plano.cor][0] : plano.bg, color: enxuto ? PLANO_CLARO[plano.cor][1] : plano.cor, fontSize: enxuto ? 12 : 11.5, fontWeight: 700, borderRadius: 20, padding: "6px 10px", whiteSpace: "nowrap" } }, (plano.txt === "Plano em dia" || plano.txt === "Plano ativo" ? "✓ " : "") + plano.txt + " ›") : onLogout ? React.createElement("button", { type: "button", onClick: onLogout, style: { flexShrink: 0, height: 32, padding: "0 12px", borderRadius: 16, border: "1px solid " + K.bd, background: "transparent", color: K.sub, fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" } }, "Sair") : null)), menu ? React.createElement("div", { style: { position: "absolute", top: 56, left: 12, right: 12, zIndex: 30, background: "#fff", color: PR.escuro, borderRadius: 16, boxShadow: "0 12px 30px rgba(28,24,18,0.35)", padding: 6 } },
      plano ? React.createElement("div", { style: { padding: "10px 12px", borderBottom: "1px solid #EFEAE3" } }, React.createElement("div", { style: { fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", color: PR.cinza } }, "SEU PLANO"), React.createElement("div", { style: { fontSize: 14.5, fontWeight: 800, marginTop: 2 } }, bil.plano || "Plano"), plano.linha ? React.createElement("div", { style: { fontSize: 12, color: PR.cinza, marginTop: 1 } }, plano.linha) : null) : null,
      window.LongevusContrato ? React.createElement("button", { type: "button", onClick: () => { setMenu(false); setConta(true); }, style: { display: "flex", alignItems: "center", gap: 10, width: "100%", textAlign: "left", border: "none", borderBottom: "1px solid #EFEAE3", background: "transparent", padding: "12px 12px", fontSize: 14.5, fontWeight: 700, color: PR.escuro, cursor: "pointer", fontFamily: "inherit" } }, React.createElement("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "#FF5603", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, React.createElement("path", { d: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" }), React.createElement("path", { d: "M14 2v6h6" }), React.createElement("path", { d: "M8 13h8M8 17h6" })), React.createElement("span", { style: { flex: 1 } }, "Minha conta, plano e contrato"), React.createElement("span", { style: { color: PR.cinza } }, "›")) : null,
      onLogout ? React.createElement("button", { type: "button", onClick: () => { setMenu(false); onLogout(); }, style: { display: "block", width: "100%", textAlign: "left", border: "none", background: "transparent", padding: "11px 12px", fontSize: 14, fontWeight: 700, color: "#B91C1C", cursor: "pointer", fontFamily: "inherit" } }, "Sair da conta") : null,
      React.createElement("button", { type: "button", onClick: () => setMenu(false), style: { display: "block", width: "100%", textAlign: "left", border: "none", background: "transparent", padding: "9px 12px", fontSize: 13, color: PR.cinza, cursor: "pointer", fontFamily: "inherit" } }, "Fechar")) : null, conta && window.LongevusContrato ? React.createElement(window.LongevusContrato.MinhaConta, { studentId, ownerId, studentData, studentName: (studentData && (studentData.name || studentData.nome)) || firstName, profNome, profWhats, onClose: () => setConta(false) }) : null, c50 && LC ? React.createElement(LC.Faixa, { c50 }) : null, enxuto ? (HERO ? heroClaro({ rot: HERO.rot, tit: HERO.tit, sub: HERO.sub, href: HERO.href, onClick: HERO.ir, acao: "Abrir" }) : heroClaro({ rot: semTreino ? "SEU PROGRAMA" : "TREINO DE HOJE", tit: semTreino ? "Em preparação" : treinoHojeLabel || "Seu treino", sub: semTreino ? "Seu personal está montando seu treino" : null, onClick: onIrTreino, acao: semTreino ? null : dadosDia && dadosDia.prog && dadosDia.prog.periodizacao ? "Ver minha semana" : "Começar treino", foto: semTreino ? null : window.LongevusFotoTreino() })) : HERO ? React.createElement(HERO.href ? "a" : "button", Object.assign(HERO.href ? { href: HERO.href } : { type: "button", onClick: HERO.ir }, { style: { width: "100%", boxSizing: "border-box", textDecoration: "none", textAlign: "left", border: "none", cursor: "pointer", fontFamily: "inherit", background: "linear-gradient(135deg, #FF5603 0%, #FF7A3D 100%)", borderRadius: 16, padding: "10px 11px 10px 14px", display: "flex", alignItems: "center", gap: 12 } }),
      React.createElement("span", { style: { flex: 1, minWidth: 0 } },
        React.createElement("span", { style: { display: "block", fontSize: 10.5, fontWeight: 700, letterSpacing: "0.12em", color: "#FFE4D6" } }, HERO.rot),
        React.createElement("span", { style: { display: "block", fontSize: 19, fontWeight: 800, color: "#fff", lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, HERO.tit),
        HERO.sub ? React.createElement("span", { style: { display: "block", fontSize: 11.5, color: "#FFF1EA", marginTop: 1 } }, HERO.sub) : null,
        HERO.barra !== null && HERO.barra !== undefined ? React.createElement("span", { style: { display: "block", height: 5, borderRadius: 3, background: "rgba(255,255,255,0.3)", marginTop: 7, overflow: "hidden" } }, React.createElement("span", { style: { display: "block", width: HERO.barra + "%", height: 5, borderRadius: 3, background: "#fff" } })) : null),
      React.createElement("span", { "aria-hidden": "true", style: { width: 40, height: 40, borderRadius: 20, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } },
        HERO.ic ? React.createElement("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: PR.laranjaTxt, strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" }, HERO.ic.map((dd, k) => React.createElement("path", { key: k, d: dd }))) : React.createElement("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: PR.laranjaTxt }, React.createElement("path", { d: "M8 5v14l11-7z" })))) : /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onIrTreino, style: { width: "100%", textAlign: "left", border: "none", cursor: "pointer", fontFamily: "inherit", background: "linear-gradient(135deg, #FF5603 0%, #FF7A3D 100%)", borderRadius: 16, padding: "10px 11px 10px 14px", display: "flex", alignItems: "center", gap: 12 } }, /* @__PURE__ */ React.createElement("span", { style: { flex: 1, minWidth: 0 } }, /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 10.5, fontWeight: 700, letterSpacing: "0.12em", color: "#FFE4D6" } }, semTreino ? "SEU PROGRAMA" : "TREINO DE HOJE"), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 19, fontWeight: 800, color: "#fff", lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, semTreino ? "Em preparação" : treinoHojeLabel || "Seu treino"), /* @__PURE__ */ (semTreino ? React.createElement("span", { style: { display: "block", fontSize: 11.5, color: "#FFF1EA", marginTop: 1 } }, "Seu personal está montando seu treino") : null)), /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true", style: { width: 40, height: 40, borderRadius: 20, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, /* @__PURE__ */ React.createElement("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: PR.laranjaTxt }, /* @__PURE__ */ React.createElement("path", { d: "M8 5v14l11-7z" })))), info && info.pesoDevido && window.LongevusPeso && onIr ? React.createElement(window.LongevusPeso.LembreteAluno, { onIr: () => onIr("avaliacao") }) : null, window.LongevusCompartilhar ? React.createElement(window.LongevusCompartilhar.Aluno, null) : null, principal !== "treino" ? null : enxuto ? React.createElement("div", { style: { ...DIA_CARD, padding: "13px 10px 12px", marginTop: 3 } },
      React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, padding: "0 6px 5px" } },
        React.createElement("span", { style: { fontSize: 16, fontWeight: 800 } }, "Sua semana"),
        React.createElement("span", { style: { fontSize: 13.5, color: K.sub, whiteSpace: "nowrap" } }, React.createElement("b", { style: { color: K.tx } }, nTreinos), nTreinos === 1 ? " treino" : " treinos", nSoExtra ? " + " + nSoExtra + (nSoExtra === 1 ? " extra" : " extras") : "")),
      React.createElement(FaixaSemana, { semana, hoje, feitos: info && info.feitos, extras: info && info.extras, onDia: setDiaAberto }),
      React.createElement("div", { style: { textAlign: "center", fontSize: 13, color: K.sub, paddingTop: 6 } }, "Toque em um dia para ver o que você fez"),
      diaAberto ? React.createElement(DiaTela, { dia: diaAberto, onDia: setDiaAberto, onVoltar: () => setDiaAberto(null), onHistorico, semana, hoje, info, studentId, profNome, dados: dadosDia }) : null) : /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { order: 2, textAlign: "right", fontSize: 11, color: K.sub, lineHeight: 1.25 } }, React.createElement("b", { style: { display: "block", fontSize: enxuto ? 17 : 15, color: K.tx } }, nSoExtra ? nAtivos : nTreinos), nSoExtra ? (nAtivos === 1 ? "dia ativo na semana" : "dias ativos na semana") : (nTreinos === 1 ? "treino na semana" : "treinos na semana"), nSoExtra ? React.createElement("span", { style: { display: "block", fontSize: 10, color: "#A0928A", marginTop: 1 } }, nTreinos + (nTreinos === 1 ? " treino + " : " treinos + ") + nSoExtra + (nSoExtra === 1 ? " extra" : " extras")) : null), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: enxuto ? 9 : 7 } }, semana.map((dd) => {
      const feito = info && info.feitos[dd], extra = !!(info && info.extras && info.extras[dd]), soExtra = !feito && extra, ehHoje = dd === hoje;
      return /* @__PURE__ */ React.createElement("div", { key: dd, style: { display: "flex", flexDirection: "column", alignItems: "center", gap: 3 } }, /* @__PURE__ */ React.createElement("div", { style: {
        width: enxuto ? 30 : 24,
        height: enxuto ? 30 : 24,
        borderRadius: enxuto ? 15 : 12,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 11,
        fontWeight: 800,
        position: "relative",
        background: feito ? K.acc : soExtra || ehHoje ? "transparent" : K.vazio,
        border: soExtra ? "2px solid " + K.acc : !feito && ehHoje ? "2px solid " + K.acc : "none",
        color: feito ? "#fff" : ehHoje ? K.acc : K.sub
      } }, feito ? "✓" : soExtra ? React.createElement("svg", { width: 13, height: 13, viewBox: "0 0 24 24", fill: "none", stroke: K.acc, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" }, React.createElement("path", { d: "M3 12h4l3-8 4 16 3-8h4" })) : ehHoje ? "•" : "", feito && extra ? React.createElement("span", { style: { position: "absolute", right: -2, bottom: -2, width: 9, height: 9, borderRadius: 5, background: "#FDBA74", border: "2px solid " + K.topo, boxSizing: "border-box" } }) : null), /* @__PURE__ */ React.createElement("span", { style: { fontSize: enxuto ? 11 : 9.5, color: K.sub } }, "DSTQQSS"[prData(dd).getDay()]));
    }))), onAtividadeExtra ? React.createElement("button", { type: "button", onClick: onAtividadeExtra, style: { width: "100%", textAlign: "left", fontFamily: "inherit", cursor: "pointer", border: "none", borderTop: "1px solid #2E2820", background: "transparent", color: "#FBF8F4", borderRadius: 0, padding: "11px 0 0", display: "flex", alignItems: "center", gap: 10 } },
      React.createElement("span", { style: { width: 22, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } },
        React.createElement("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "#FF8A3D", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" }, React.createElement("path", { d: "M3 12h4l3-8 4 16 3-8h4" }))),
      React.createElement("span", { style: { flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } },
        React.createElement("span", { style: { fontSize: 13.5, fontWeight: 800 } }, "Atividade extra"),
        React.createElement("span", { style: { fontSize: 12, color: "#A0928A" } }, "  caminhada, bike...")),
      React.createElement("span", { style: { flexShrink: 0, color: "#FF8A3D", fontWeight: 800, fontSize: 13 } }, "Registrar ›")) : null), enxuto ? React.createElement("div", { style: { flex: "1 0 auto", display: "flex", flexDirection: "column", gap: 14, padding: "14px 16px 22px" } },
      c50 && LC ? React.createElement(LC.Lembrete, { c50, margem: "0", onClick: () => onIr && onIr("programacao") }) : null,
      window.LongevusFiscalAluno ? React.createElement(window.LongevusFiscalAluno.Card, { studentId }) : null,
      React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 } },
        cardClaro(l360 && l360.ativo && !l360.bloqueado
          ? { rot: "Calorias hoje", ic: IC_PRATO, onClick: () => onIr && onIr("alimentacao"), acao: "Registrar", acaoLabel: "Registrar refeição", onAcao: () => { pedidoRegistrarRef = Date.now(); if (onIr) onIr("alimentacao"); }, corpo: !d ? React.createElement("span", { style: { fontSize: 14, color: "#7A6B5F" } }, "Carregando...") : React.createElement(React.Fragment, null,
              React.createElement("span", { style: { fontSize: 25, fontWeight: 800, letterSpacing: "-0.01em" } }, nutriFmt(resta !== null ? Math.abs(resta) : d.cons), " ", React.createElement("span", { style: { fontSize: 13, fontWeight: 500, color: "#7A6B5F" } }, "kcal")),
              React.createElement("span", { style: { fontSize: 12, color: "#7A6B5F" } }, resta !== null ? (resta >= 0 ? "ainda pode consumir" : "acima da meta") : "consumidas hoje"),
              React.createElement("span", { style: { display: "block", height: 6, borderRadius: 3, background: "#EDE8E0", marginTop: 4 } }, React.createElement("span", { style: { display: "block", height: 6, borderRadius: 3, background: "#B85C38", width: Math.max(4, Math.min(100, d.meta ? d.cons / d.meta * 100 : 0)) + "%" } }))) }
          : { rot: "Seus planos", ic: ["M3 7h18v13H3z", "M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"], onClick: () => onIr && onIr("planos"), acao: "Ver planos", leve: true, corpo: React.createElement("span", { style: { fontSize: 13, lineHeight: 1.4, color: "#7A6B5F" } }, "Tudo o que você contratou e as novidades") }),
        onExtras ? cardClaro({ rot: "Atividade extra", ic: ["M13 2.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2z", "M9 21l2.5-6 3 2.5V21", "M12.5 8l-1 7", "M7 12l1.5-3 4-1 2.5 3 3 1"], onClick: onExtras, acao: "Registrar", acaoLabel: "Registrar atividade extra", corpo: React.createElement("span", { style: { fontSize: 13, lineHeight: 1.4, color: "#7A6B5F" } }, semTreino ? "Caminhada, natação, dança e outras" : "Caminhada, natação, dança ou treino do personal") }) : null),
      window.LongevusVitrine ? React.createElement("div", { style: { flexShrink: 0 } }, React.createElement(window.LongevusVitrine.Carrossel, { ownerId, studentId, studentData, l360, mente, onIr, profNome, profWhats, soIndique: true, semTitulo: true, tema: "claro" })) : null,
      l360 && l360.ativo && !l360.bloqueado ? React.createElement("button", { type: "button", onClick: () => onIr && onIr("planos"), style: { display: "flex", alignItems: "center", gap: 14, padding: "14px 16px", borderRadius: 20, border: "none", background: "#FDFCFA", color: "#1C1812", textAlign: "left", fontFamily: "inherit", cursor: "pointer", boxShadow: "0 1px 2px rgba(28,24,18,0.04), 0 10px 28px rgba(28,24,18,0.07)" } },
        React.createElement("span", { style: { width: 42, height: 42, borderRadius: 12, background: "#F6E6DC", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, React.createElement("svg", { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "#B85C38", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, React.createElement("path", { d: "M3 7h18v13H3z" }), React.createElement("path", { d: "M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" }))),
        React.createElement("span", { style: { flex: 1, minWidth: 0 } }, React.createElement("span", { style: { display: "block", fontSize: 15, fontWeight: 700 } }, "Seus planos"), React.createElement("span", { style: { display: "block", fontSize: 12.5, color: "#7A6B5F" } }, "Tudo o que você contratou e as novidades")),
        React.createElement("span", { style: { color: "#B85C38", fontSize: 18, fontWeight: 800 } }, "›")) : null) : null, enxuto ? null : l360 && l360.ativo ? null : /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 auto", minHeight: 96, maxHeight: 180, boxSizing: "border-box", padding: "12px 18px 0", display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 } }, /* @__PURE__ */ React.createElement(PrCard, { onClick: () => onIr && onIr("alimentacao"), style: { display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 4, padding: 12 } }, /* @__PURE__ */ React.createElement("span", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: PR.cinza } }, "Calorias"), l360 && l360.ativo ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, fontWeight: 800, borderRadius: 10, padding: "2px 7px", whiteSpace: "nowrap", background: l360.status === "bonus" ? "#E9F5F2" : l360.dias !== null && l360.dias <= (l360.avisoDias || 7) ? "#F8ECE4" : "#EFEAE3", color: l360.status === "bonus" ? PR.verde : l360.dias !== null && l360.dias <= (l360.avisoDias || 7) ? PR.laranjaTxt : PR.cinza } }, l360.status === "bonus" ? "bônus" : l360.dias !== null && l360.dias <= (l360.avisoDias || 7) ? l360.dias > 0 ? "vence em " + l360.dias + "d" : l360.dias === 0 ? "vence hoje" : "venceu" : "360") : null), !d ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: PR.cinzaClaro } }, "Carregando...") : resta !== null ? /* @__PURE__ */ React.createElement("span", { style: { display: "block" } }, /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 21, fontWeight: 800 } }, nutriFmt(Math.abs(resta)), " ", /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, fontWeight: 600, color: PR.cinza } }, "kcal")), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 11.5, color: PR.cinza, marginBottom: 6 } }, resta >= 0 ? "ainda pode consumir" : "acima da meta de hoje"), /* @__PURE__ */ React.createElement(PrBarra, { pct: d.meta ? d.cons / d.meta * 100 : 0 })) : /* @__PURE__ */ React.createElement("span", { style: { display: "block" } }, /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 21, fontWeight: 800 } }, nutriFmt(d.cons), " ", /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, fontWeight: 600, color: PR.cinza } }, "kcal")), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 11.5, color: PR.cinza } }, d.n ? "consumidas hoje" : "toque para registrar"))), /* @__PURE__ */ React.createElement(PrCard, { onClick: () => onIr && onIr("avaliacao"), style: { display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 4, padding: 12 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: PR.cinza } }, "Composição"), !info ? /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13, color: PR.cinzaClaro } }, "Carregando...") : info.comp ? /* @__PURE__ */ React.createElement("span", { style: { display: "block" } }, /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 21, fontWeight: 800, color: compBom ? PR.verde : PR.escuro } }, (info.comp.valor > 0 ? "+" : "") + antroFmt(info.comp.valor, 1) + info.comp.un), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 11.5, color: PR.cinza } }, info.comp.txt)) : /* @__PURE__ */ React.createElement("span", { style: { display: "block" } }, /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 15, fontWeight: 800 } }, "Sua evolução"), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 11.5, color: PR.cinza } }, "aparece a partir da 2ª avaliação")))), !enxuto && c50 && LC ? React.createElement(LC.Lembrete, { c50, margem: "14px 16px 0", onClick: () => onIr && onIr("programacao") }) : null, enxuto ? null : React.createElement(SeusPlanos, { l360: c50 && l360 && l360.status === "bonus" ? { ...l360, incluido: true } : l360, mente: c50 ? null : mente, d, resta, onIr, principal, extras: c50 ? [] : extrasPlanos }), !enxuto && window.LongevusVitrine ? React.createElement("div", { style: { marginTop: 18, flexShrink: 0 } }, React.createElement(window.LongevusVitrine.Carrossel, { ownerId, studentId, studentData, l360, mente, onIr, profNome, profWhats, soIndique: !!c50 })) : null);
  };
  const AlimPeriodo = ({ modo, studentId, studentData, metas, antroLista, avalLista, cabecalho }) => {
    const hoje = nutriHoje();
    const [mesRef, setMesRef] = useState(hoje.slice(0, 7));
    const [dados, setDados] = useState(null);
    const ano = Number(mesRef.slice(0, 4)), mesN = Number(mesRef.slice(5, 7));
    const ultimoDiaMes = new Date(ano, mesN, 0).getDate();
    const desde = modo === "semana" ? nutriDiaMais(hoje, -6) : mesRef + "-01";
    const fimMes = mesRef + "-" + String(ultimoDiaMes).padStart(2, "0");
    const ate = modo === "semana" ? hoje : fimMes < hoje ? fimMes : hoje;
    useEffect(() => {
      let vivo = true;
      setDados(null);
      (async () => {
        const [refs, ck, at] = await Promise.all([nutriApi.listar(studentId, desde, ate), energiaApi.checkins(studentId, desde, ate), energiaApi.atividades(studentId, desde, ate)]);
        if (vivo) setDados({ refs: refs || [], ck: ck || [], at: at || [], falhou: refs === null });
      })();
      return () => {
        vivo = false;
      };
    }, [studentId, desde, ate]);
    const m = metas || {};
    const obj = prObjetivo(m);
    const med = antroMedidas(antroLista, avalLista, m);
    const eBase = energiaBase(studentData, antroLista, med);
    const nDias = modo === "semana" ? 7 : ultimoDiaMes;
    const todosDias = Array.from({ length: nDias }, (_, i) => nutriDiaMais(desde, i));
    const dias = dados ? prCalcularDias({ dias: todosDias, refeicoes: dados.refs, checkins: dados.ck, atividades: dados.at, metas: m, eBase }) : [];
    const completos = dias.filter((x) => x.cons > 0 && !x.hoje && !x.futuro);
    const modoDef = dias.some((x) => x.modoDef);
    const kcalOk = completos.filter((x) => x.status === "ok").length;
    const naMeta = modoDef ? kcalOk : completos.filter((x) => x.metaOk && x.status === "ok").length;
    const compensados = completos.filter((x) => x.compensou).length;
    const comGasto = completos.filter((x) => x.gasto);
    const deficits = comGasto.map((x) => x.gasto - x.cons);
    const acum = deficits.reduce((a, b) => a + b, 0);
    const medio = deficits.length ? Math.round(acum / deficits.length) : null;
    const kg = acum / 7700;
    const protMeta = nutriNum(m.prot);
    const protMedia = completos.length ? Math.round(completos.reduce((s, x) => s + x.prot, 0) / completos.length) : 0;
    const protBateu = protMeta ? completos.filter((x) => x.prot >= protMeta).length : 0;
    const aguaDiasConta = completos.filter((x) => x.aguaConta).length;
    const aguaBateu = completos.filter((x) => x.aguaConta && x.aguaOk).length;
    const exTotal = dias.reduce((s, x) => s + x.exercicio, 0), treinos = dias.reduce((s, x) => s + x.treinos, 0);
    const temMeta = dias.some((x) => x.meta);
    const ehDeficit = obj !== "massa";
    const tituloMes = PR_MESES[mesN - 1].charAt(0).toUpperCase() + PR_MESES[mesN - 1].slice(1) + (ano !== Number(hoje.slice(0, 4)) ? " " + ano : "");
    const podeAvancar = mesRef < hoje.slice(0, 7);
    const navMes = (n) => {
      const dt = new Date(ano, mesN - 1 + n, 1);
      setMesRef(dt.getFullYear() + "-" + String(dt.getMonth() + 1).padStart(2, "0"));
    };
    let heroTit, heroNum, heroLado, heroSub, heroGrade = null;
    if (modo === "semana") {
      heroTit = temMeta ? "Dentro da meta" : "Dias com registro";
      heroNum = temMeta ? naMeta + " de " + completos.length + " " + (completos.length === 1 ? "dia" : "dias") : completos.length + " de 7 dias";
      heroLado = medio !== null ? [ehDeficit ? "déficit médio" : "saldo médio", (ehDeficit ? nutriFmt(Math.max(medio, 0)) : (medio < 0 ? "+" : "") + nutriFmt(Math.abs(medio))) + " kcal/dia"] : null;
      heroSub = medio !== null ? (acum >= 0 ? "Déficit acumulado de " : "Superávit acumulado de ") + nutriFmt(Math.abs(acum)) + " kcal, perto de " + antroFmt(Math.abs(kg), 1) + " kg" + (acum >= 0 ? " de gordura." : ".") : temMeta ? "Últimos 7 dias, sem contar hoje." : "Defina um plano energético com seu personal para ver o déficit.";
    } else {
      const mesAtual = mesRef === hoje.slice(0, 7);
      const passados = dias.filter((x) => !x.futuro);
      const regDias = passados.filter((x) => x.cons > 0).length;
      let seq = 0;
      const ordem = passados.slice().reverse();
      for (let k = 0; k < ordem.length; k++) {
        if (ordem[k].cons > 0) seq++;
        else if (k === 0 && ordem[k].hoje) continue;
        else break;
      }
      const aguaNaMeta = passados.filter((x) => x.aguaMeta && x.agua >= x.aguaMeta).length;
      const pesosM = (antroLista || []).filter((r) => antroNum(r.peso) && r.date && r.date <= ate).map((r) => ({ d: r.date, v: antroNum(r.peso) })).concat((avalLista || []).filter((a) => a.aha && antroNum(a.aha.weight) && a.date && a.date <= ate).map((a) => ({ d: a.date, v: antroNum(a.aha.weight) }))).sort((a, b) => String(a.d).localeCompare(String(b.d)));
      const ultPeso = pesosM[pesosM.length - 1];
      const nomeMes = PR_MESES[mesN - 1];
      heroTit = "Seu " + nomeMes + (mesAtual ? " até agora" : "");
      heroNum = mesAtual && seq >= 2 ? seq + " dias seguidos registrando 🔥" : regDias ? regDias + " " + (regDias === 1 ? "dia" : "dias") + " com registro" : "Comece registrando hoje";
      heroLado = null;
      heroSub = "";
      heroGrade = [[regDias, regDias === 1 ? "dia" : "dias", "com refeições registradas"], [treinos, treinos === 1 ? "treino" : "treinos", "feitos no mês"], [aguaNaMeta, aguaNaMeta === 1 ? "dia" : "dias", "com a água na meta"], ultPeso ? [antroFmt(ultPeso.v, 1), "kg", "última pesagem · " + antroDataCurta(ultPeso.d)] : [naMeta, naMeta === 1 ? "dia" : "dias", "dentro da meta"]];
    }
    const evol = (() => {
      const l = (antroLista || []).slice().sort((a, b) => (a.date || "").localeCompare(b.date || ""));
      const pesos = l.filter((r) => antroNum(r.peso)).map((r) => ({ d: r.date, v: antroNum(r.peso) })).concat((avalLista || []).filter((a) => a.aha && antroNum(a.aha.weight)).map((a) => ({ d: a.date, v: antroNum(a.aha.weight) }))).sort((a, b) => String(a.d).localeCompare(String(b.d)));
      const serie = (f) => l.filter((r) => antroNum(f(r))).map((r) => ({ d: r.date, v: antroNum(f(r)) }));
      const linhas = [];
      const add = (nome, s, un, d, bomQuando) => {
        if (s.length < 2) return;
        const a = s[0], b = s[s.length - 1], dif = b.v - a.v;
        const bom = bomQuando === "cai" ? dif < 0 : bomQuando === "sobe" ? dif > 0 : null;
        linhas.push({ nome, sub: "desde " + antroDataCurta(a.d) + ": " + antroFmt(a.v, d) + " → " + antroFmt(b.v, d) + un, valor: (dif > 0 ? "+" : "") + antroFmt(dif, d) + un, cor: bom === true ? PR.verde : bom === false ? PR.laranjaTxt : PR.cinza });
      };
      add("Peso", pesos, " kg", 1, obj === "emagrecer" ? "cai" : obj === "massa" ? "sobe" : null);
      add("Gordura corporal", serie((r) => r.bio && r.bio.gordura).length > 1 ? serie((r) => r.bio && r.bio.gordura) : serie((r) => r.dobras && r.dobras.gordura), "%", 1, "cai");
      add("Massa muscular", serie((r) => r.bio && r.bio.mme), " kg", 1, "sobe");
      add("Cintura", serie((r) => r.tronco && r.tronco.cintura), " cm", 1, "cai");
      return linhas;
    })();
    const leitura = (() => {
      if (!completos.length) return "Ainda não há dias completos registrados. Registre as refeições para ver o resumo.";
      const acima = completos.filter((x) => x.status === "acima").map((x) => PR_SEMANA_LONGA[prData(x.date).getDay()].toLowerCase());
      const abaixo = completos.filter((x) => x.status === "abaixo").map((x) => PR_SEMANA_LONGA[prData(x.date).getDay()].toLowerCase());
      const sem = dias.filter((x) => !x.cons && !x.hoje && !x.futuro).map((x) => PR_SEMANA_LONGA[prData(x.date).getDay()].toLowerCase());
      const partes = [];
      const protAbaixo = protMeta ? completos.length - protBateu : 0;
      if (temMeta) {
        if (naMeta === completos.length) partes.push(protMeta && aguaDiasConta ? "Todos os dias registrados ficaram dentro da meta de calorias, proteína e água." : protMeta ? "Todos os dias registrados ficaram dentro da meta de calorias e de proteína." : "Todos os dias registrados ficaram dentro da meta.");
        else if (kcalOk === completos.length && !protAbaixo && aguaBateu < aguaDiasConta) partes.push("Calorias e proteína ficaram dentro da meta em todos os dias, mas a água não chegou à meta em " + (aguaDiasConta - aguaBateu) + " de " + aguaDiasConta + " " + (aguaDiasConta === 1 ? "dia" : "dias") + ".");
        else if (kcalOk === completos.length && protAbaixo) partes.push("As calorias ficaram dentro da meta em todos os dias, mas a proteína não atingiu o mínimo em " + protAbaixo + " de " + completos.length + " " + (completos.length === 1 ? "dia" : "dias") + ".");
        else partes.push(naMeta >= completos.length / 2 ? "Boa semana, a maioria dos dias ficou dentro da meta." : "Semana mais difícil, poucos dias ficaram dentro da meta.");
      }
      if (modoDef && compensados) partes.push("Em " + compensados + " " + (compensados === 1 ? "dia" : "dias") + " a comida passou do plano, mas o treino compensou.");
      if (acima.length) partes.push(modoDef ? (acima.length === 1 ? (acima[0] === "sábado" || acima[0] === "domingo" ? "O " : "A ") + acima[0] + " ficou" : "Os dias " + acima.join(", ") + " ficaram") + " abaixo do déficit da meta." : (acima.length === 1 ? (acima[0] === "sábado" || acima[0] === "domingo" ? "O " : "A ") + acima[0] + " passou" : "Os dias " + acima.join(", ") + " passaram") + " da meta.");
      if (abaixo.length && obj === "massa") partes.push("Faltou comer o suficiente em " + abaixo.join(", ") + ".");
      if (protMeta && protBateu < completos.length && !(temMeta && kcalOk === completos.length)) partes.push("A proteína atingiu o mínimo em " + protBateu + " de " + completos.length + " " + (completos.length === 1 ? "dia" : "dias") + ".");
      if (aguaDiasConta && aguaBateu < aguaDiasConta && !(temMeta && kcalOk === completos.length && !protAbaixo)) partes.push("A água chegou à meta em " + aguaBateu + " de " + aguaDiasConta + " " + (aguaDiasConta === 1 ? "dia" : "dias") + ".");
      if (sem.length) partes.push((sem.length === 1 ? "Ficou sem registro: " : "Sem registro: ") + sem.join(", ") + ".");
      return partes.join(" ");
    })();
    const leituraBoa = !completos.length || naMeta >= completos.length / 2 || !temMeta && (!protMeta || protBateu >= completos.length / 2);
    const max = Math.max(1, ...dias.map((x) => Math.max(x.cons, x.meta || 0)));
    const corBarra = (x) => !x.cons ? "#EFEAE3" : x.status === "acima" || x.status === "abaixo" ? "#8F4426" : PR.laranja;
    const offset = prData(desde).getDay();
    return /* @__PURE__ */ React.createElement("div", { style: { height: PR_ALT, display: "flex", flexDirection: "column", background: PR.fundo } }, /* @__PURE__ */ React.createElement(PrTopo, null, cabecalho, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 10 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: PR.cinzaClaro } }, heroTit), /* @__PURE__ */ React.createElement("div", { style: { fontSize: heroGrade ? 22 : 28, fontWeight: 800, color: heroGrade ? "#FBF8F4" : PR.laranja2, lineHeight: 1.15 } }, dados ? heroNum : "...")), heroLado && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: PR.cinzaClaro, textAlign: "right" } }, heroLado[0], /* @__PURE__ */ React.createElement("br", null), /* @__PURE__ */ React.createElement("b", { style: { color: "#FBF8F4" } }, heroLado[1]))), heroGrade && dados ? React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginTop: 10 } }, heroGrade.map((g, ix) => React.createElement("div", { key: ix, style: { background: "rgba(255,255,255,.08)", borderRadius: 12, padding: "8px 10px" } }, React.createElement("div", { style: { fontSize: 19, fontWeight: 800, color: "#fff" } }, g[0], React.createElement("span", { style: { fontSize: 12, color: PR.cinzaClaro, fontWeight: 600 } }, " " + g[1])), React.createElement("div", { style: { fontSize: 11, color: PR.cinzaClaro, marginTop: 1 } }, g[2])))) : /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: PR.cinzaClaro, marginTop: 6, lineHeight: 1.4 } }, dados ? heroSub : "Carregando..."))), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", padding: "12px 18px 10px", display: "flex", flexDirection: "column", gap: 10 } }, !dados ? /* @__PURE__ */ React.createElement("div", { style: { textAlign: "center", color: PR.cinzaClaro, fontSize: 13, padding: 20 } }, "Carregando...") : modo === "semana" ? /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 10 } }, /* @__PURE__ */ React.createElement(PrCard, { style: { padding: "12px 14px" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 15, fontWeight: 800 } }, modoDef ? "Déficit do dia x meta" : temMeta ? "Consumido x meta" : "Consumido por dia"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: PR.cinza } }, "kcal")), /* @__PURE__ */ (modoDef ? (function() {
      const alvoW = Math.max(...dias.map((x) => x.alvoDef || 0));
      const maxD = Math.max(1, alvoW * 1.35, ...dias.map((x) => x.cons ? x.def || 0 : 0));
      const yAlvo = Math.round(alvoW / maxD * 90);
      return React.createElement("div", { style: { position: "relative", display: "flex", alignItems: "flex-end", gap: 6, height: 96, borderBottom: "1px solid #E6DED2" } },
        React.createElement("div", { style: { position: "absolute", left: 0, right: 0, bottom: yAlvo, borderTop: "2px dashed #0F766E", zIndex: 1 } }),
        React.createElement("span", { style: { position: "absolute", right: 0, bottom: yAlvo + 3, fontSize: 10, fontWeight: 800, color: "#0F766E", background: "#fff", padding: "0 3px", zIndex: 2 } }, "meta " + nutriFmt(alvoW)),
        dias.map((x) => React.createElement("div", { key: x.date, style: { flex: 1, display: "flex", alignItems: "flex-end", justifyContent: "center", height: "100%" } },
          React.createElement("div", { title: x.cons ? "Déficit " + nutriFmt(Math.max(0, x.def || 0)) : "Sem registro", style: { width: "62%", height: x.cons ? Math.max(3, Math.round(Math.max(0, x.def || 0) / maxD * 90)) : 3, background: !x.cons ? "#EFEAE3" : x.status === "ok" ? PR.laranja : "#FBD5BD", opacity: x.hoje ? 0.5 : 1, borderRadius: "4px 4px 0 0" } }))));
    })() : React.createElement("div", { style: { display: "flex", alignItems: "flex-end", gap: 6, height: 96, borderBottom: "1px solid #E6DED2" } }, dias.map((x) => /* @__PURE__ */ React.createElement("div", { key: x.date, style: { flex: 1, display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 2, height: "100%" } }, temMeta && /* @__PURE__ */ React.createElement("div", { style: { width: "44%", height: x.meta ? Math.max(3, Math.round(x.meta / max * 90)) : 3, background: "#E6DED2", borderRadius: "4px 4px 0 0" } }), /* @__PURE__ */ React.createElement("div", { style: { width: temMeta ? "44%" : "60%", height: x.cons ? Math.max(3, Math.round(x.cons / max * 90)) : 3, background: corBarra(x), opacity: x.hoje ? 0.5 : 1, borderRadius: "4px 4px 0 0" } }))))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, marginTop: 6 } }, dias.map((x) => /* @__PURE__ */ React.createElement("div", { key: x.date, style: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: PR.cinza } }, x.hoje ? "Hoje" : nutriDiaSemana(x.date)), /* @__PURE__ */ React.createElement("span", { style: { width: 6, height: 6, borderRadius: 3, background: !x.cons || x.hoje ? "#E6DED2" : x.metaOk ? PR.verde : "#8F4426" } })))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, fontSize: 10.5, color: PR.cinza, marginTop: 6, flexWrap: "wrap" } }, modoDef ? [React.createElement("span", { key: "a", style: { display: "flex", alignItems: "center", gap: 5 } }, React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: PR.laranja } }), "dentro da meta"), React.createElement("span", { key: "b", style: { display: "flex", alignItems: "center", gap: 5 } }, React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: "#FBD5BD" } }), "fora da meta"), React.createElement("span", { key: "c", style: { display: "flex", alignItems: "center", gap: 5 } }, React.createElement("span", { style: { width: 14, borderTop: "2px dashed #0F766E" } }), "meta de déficit")] : [temMeta && /* @__PURE__ */ React.createElement("span", { key: "a", style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: "#E6DED2" } }), "meta"), /* @__PURE__ */ React.createElement("span", { key: "b", style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: PR.laranja } }), "consumido"), temMeta && /* @__PURE__ */ React.createElement("span", { key: "c", style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: "#8F4426" } }), obj === "massa" ? "abaixo da meta" : "fora da meta")], protMeta ? /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 6, height: 6, borderRadius: 3, background: PR.verde } }), aguaDiasConta ? "dia completo: calorias, proteína e água" : "dia completo: calorias e proteína") : null)), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 } }, /* @__PURE__ */ React.createElement(PrCard, { style: { padding: "10px 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: PR.cinza } }, "Proteína média"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800 } }, protMedia, " ", /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, fontWeight: 600, color: PR.cinza } }, protMeta ? "de " + nutriFmt(protMeta) + " g mín." : "g")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: protMeta && protBateu < completos.length ? "#8F4426" : PR.cinza } }, protMeta ? "atingiu o mínimo em " + protBateu + " " + (protBateu === 1 ? "dia" : "dias") : "sem meta definida")), /* @__PURE__ */ React.createElement(PrCard, { style: { padding: "10px 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: PR.cinza } }, "Exercício"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 18, fontWeight: 800 } }, nutriFmt(exTotal), " ", /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, fontWeight: 600, color: PR.cinza } }, "kcal")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: PR.cinza } }, treinos + " " + (treinos === 1 ? "registro" : "registros") + " na semana"))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, background: leituraBoa ? "#E9F5F2" : "#FEF3C7", borderRadius: 16, padding: "10px 12px" } }, /* @__PURE__ */ React.createElement("svg", { "aria-hidden": "true", width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", stroke: leituraBoa ? PR.verde : "#B45309", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", style: { flexShrink: 0 } }, /* @__PURE__ */ React.createElement("path", { d: "M4 18l5-6 4 3 7-9" })), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, color: leituraBoa ? "#115E59" : "#92400E", lineHeight: 1.4 } }, leitura))) : /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 10 } }, /* @__PURE__ */ React.createElement(PrCard, { style: { padding: "10px 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 } }, /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": "Mês anterior", onClick: () => navMes(-1), style: { width: 36, height: 36, borderRadius: 18, border: "1.5px solid #E6DED2", background: "#fff", cursor: "pointer", fontSize: 16, color: PR.escuro } }, "‹"), /* @__PURE__ */ React.createElement("div", { style: { textAlign: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 15, fontWeight: 800 } }, tituloMes), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: PR.cinza } }, temMeta ? naMeta + " de " + completos.length + " dias na meta" : completos.length + " dias com registro")), /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": "Próximo mês", disabled: !podeAvancar, onClick: () => navMes(1), style: { width: 36, height: 36, borderRadius: 18, border: "1.5px solid #E6DED2", background: "#fff", cursor: podeAvancar ? "pointer" : "default", opacity: podeAvancar ? 1 : 0.35, fontSize: 16, color: PR.escuro } }, "›")), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 } }, ["D", "S", "T", "Q", "Q", "S", "S"].map((l, i) => /* @__PURE__ */ React.createElement("span", { key: i, style: { textAlign: "center", fontSize: 10, fontWeight: 700, color: PR.cinzaClaro } }, l)), Array.from({ length: offset }, (_, i) => /* @__PURE__ */ React.createElement("span", { key: "v" + i })), dias.map((x) => {
      const st = x.futuro ? { background: "transparent", color: "#D8CEC2", border: "1px solid #EFEAE3" } : !x.cons ? { background: "#EFEAE3", color: PR.cinzaClaro } : x.hoje ? { background: "#fff", color: PR.laranjaTxt, border: "2px solid " + PR.laranja } : (x.modoDef ? x.status === "ok" : x.metaOk) ? { background: PR.laranja, color: "#fff" } : { background: "#EBCFBE", color: "#8F4426" };
      return /* @__PURE__ */ React.createElement("div", { key: x.date, style: { height: 30, boxSizing: "border-box", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, ...st } }, prData(x.date).getDate());
    })), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 12, fontSize: 10.5, color: PR.cinza, marginTop: 6, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: PR.laranja } }), temMeta ? "dentro da meta" : "com registro"), temMeta && /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: "#EBCFBE" } }), obj === "massa" ? "abaixo" : "fora da meta"), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, /* @__PURE__ */ React.createElement("span", { style: { width: 10, height: 10, borderRadius: 3, background: "#EFEAE3" } }), "sem registro"))), /* @__PURE__ */ React.createElement(PrCard, { style: { padding: "10px 12px" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 800, marginBottom: 6 } }, "Evolução rumo ao objetivo"), evol.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12.5, color: PR.cinza, lineHeight: 1.45 } }, "A evolução aparece quando houver pelo menos duas avaliações ou bioimpedâncias.") : /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } }, evol.map((e) => /* @__PURE__ */ React.createElement("div", { key: e.nome, style: { background: "#FBF8F4", borderRadius: 12, padding: "8px 10px", minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: PR.cinza } }, e.nome), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 17, fontWeight: 800, color: e.cor } }, e.valor), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, color: PR.cinza, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, e.sub.replace("desde ", ""))))))), dados && dados.falhou && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: "#dc2626", textAlign: "center" } }, "Não consegui carregar os registros. Confira a conexão.")));
  };
  const EnergiaDeficitTela = ({ e, itens, consumido, ehHoje, tituloDia, peso, simular, onVoltar, onAtividade, onApagarAtividade }) => {
    const corpo = e.rotina, treino = e.exercicio, gasto = e.gasto, meta = e.meta;
    const total = gasto - meta;
    const alim = corpo - meta;
    const perde = total > 0;
    const alimP = Math.max(0, Math.min(total, alim));
    const ativP = Math.max(0, total - alimP);
    const fmtS = (v) => (v > 0 ? "−" : v < 0 ? "+" : "") + nutriFmt(Math.abs(v));
    const resta = meta - consumido;
    const real = gasto - consumido;
    const alvo = e.ajuste || 0;
    const exc = consumido - meta, comp = Math.min(treino, Math.max(0, exc)), falta = alvo - real;
    const pctR = alvo ? Math.max(0, Math.min(100, Math.round(real / alvo * 100))) : 0;
    const okR = consumido > 0 && real >= alvo;
    const leitura = consumido <= 0 ? "Registre suas refeições para ver o resultado " + (ehHoje ? "de hoje." : "do dia.")
      : real <= 0 ? "Você comeu mais do que gastou" + (ehHoje ? " até agora." : " neste dia.") + (ehHoje ? " Um treino ou caminhada ainda ajuda." : "")
      : exc <= 0 ? (treino > 0 ? "Comida no plano e treino de bônus: déficit de " + nutriFmt(real) + ", acima da meta." : ehHoje ? "Comida dentro do plano até agora. Assim a meta do dia está garantida." : "Comida dentro do plano: meta do dia batida.")
      : treino > 0 ? (okR ? "A comida passou " + nutriFmt(exc) + " do plano, mas o treino compensou. Meta batida." : "A comida passou " + nutriFmt(exc) + " do plano e o treino compensou " + nutriFmt(comp) + ". Faltaram " + nutriFmt(falta) + " kcal para a meta.")
      : "A comida passou " + nutriFmt(exc) + " do plano" + (ehHoje ? ". Um treino ou caminhada ainda pode compensar." : " e o déficit ficou em " + nutriFmt(real) + ".");
    const sim = ehHoje && perde && !e.fixa && peso && simular ? (function() {
      const k = energiaKcal(3.5, peso, 30);
      const r = simular(k);
      return r && !r.semTmb && treino <= 0 ? { k, meta: r.meta, treino: treino + k, alim: r.rotina - r.meta } : null;
    })() : null;
    const tit = e.fixa ? "Sua meta do nutricionista" : perde ? ehHoje ? "Seu déficit de hoje" : "Seu déficit · " + tituloDia.toLowerCase() : e.sinal > 0 ? "Seu superávit do dia" : "Seu equilíbrio do dia";
    const sub = e.fixa ? "a meta é fixa e o treino soma ao déficit" : perde ? "sua meta é gastar mais do que come, todo dia" : e.sinal > 0 ? "o treino é reposto na meta, para construir massa" : "comer o mesmo que você gasta";
    const pct = (v) => Math.max(0, v) / Math.max(1, gasto) * 100;
    const caixa = (v, rot, cor, destaque) => /* @__PURE__ */ React.createElement("div", { style: { background: destaque ? PR.laranja : PR.escuro2, borderRadius: 12, padding: "6px 4px", textAlign: "center", minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 17, fontWeight: 800, lineHeight: 1.2, color: destaque ? "#fff" : cor } }, v), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, color: destaque ? "#FFE4D6" : PR.cinzaClaro } }, rot));
    const op = (t) => /* @__PURE__ */ React.createElement("div", { style: { fontSize: 16, fontWeight: 800, color: PR.cinza } }, t);
    const hach = "repeating-linear-gradient(135deg,#FFE4D6 0 6px,#FFD2BB 6px 12px)";
    return /* @__PURE__ */ React.createElement("div", { style: { height: PR_ALT, display: "flex", flexDirection: "column", background: PR.fundo } }, /* @__PURE__ */ React.createElement(PrTopo, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onVoltar, style: { background: "transparent", border: "none", padding: "6px 0", color: "#D8CEC2", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" } }, "‹ Voltar"), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: PR.cinzaClaro } }, e.fixa ? "Meta: " + nutriFmt(meta) + " kcal/dia" : e.sinal < 0 ? "Meta: déficit de " + nutriFmt(e.ajuste) + " kcal/dia" : e.sinal > 0 ? "Meta: superávit de " + nutriFmt(e.ajuste) + " kcal/dia" : "Meta: manter o peso")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 19, fontWeight: 800 } }, tit), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: PR.cinzaClaro, marginTop: 1 } }, sub)), perde && !e.fixa ? React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 8 } },
      React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline" } }, React.createElement("span", { style: { fontSize: 12.5, color: "#D8CEC2" } }, ehHoje ? "Resultado até agora" : "Resultado do dia"), React.createElement("span", null, React.createElement("b", { style: { fontSize: 24, color: "#fff" } }, consumido > 0 ? nutriFmt(Math.max(0, real)) : "--"), React.createElement("span", { style: { fontSize: 12.5, color: "#D8CEC2" } }, " de " + nutriFmt(alvo) + " kcal"))),
      React.createElement("div", { style: { height: 12, background: "#2E2820", borderRadius: 6, overflow: "hidden" } }, React.createElement("div", { style: { width: (consumido > 0 ? pctR : 0) + "%", height: 12, background: okR ? "#14B8A6" : PR.laranja, borderRadius: 6 } })),
      React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 11.5, color: "#A0928A" } }, React.createElement("span", null, consumido > 0 ? (real >= alvo ? Math.round(real / Math.max(1, alvo) * 100) : pctR) + "% da meta" : "meta " + nutriFmt(alvo) + " kcal"), React.createElement("span", null, consumido > 0 ? (ehHoje && exc < 0 && treino <= 0 ? "ainda pode comer " + nutriFmt(-exc) : okR ? "+" + nutriFmt(real - alvo) + " acima" : "faltam " + nutriFmt(falta)) : "")),
      React.createElement("div", { style: { background: okR ? "rgba(134,239,172,0.14)" : "rgba(253,186,116,0.14)", color: okR ? "#86EFAC" : "#FDBA74", borderRadius: 12, padding: "8px 11px", fontSize: 12.5, fontWeight: 700, lineHeight: 1.4 } }, leitura)) : perde ? /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr auto 1fr auto 1fr", alignItems: "center", gap: 4 } }, caixa(fmtS(alim), "alimentação", PR.laranja2), op("+"), caixa(fmtS(treino), "treino", "#5EEAD4"), op("="), caixa(fmtS(total), "meta do dia", null, true)) : /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr auto 1fr auto 1fr", alignItems: "center", gap: 4 } }, caixa(nutriFmt(corpo), "corpo", "#FBF8F4"), op("+"), caixa(nutriFmt(treino), "treino", "#5EEAD4"), op(e.sinal > 0 ? "+" : "="), caixa(e.sinal > 0 ? "+" + nutriFmt(e.ajuste) : nutriFmt(meta), e.sinal > 0 ? "superávit" : "meta do dia", null, true)), perde && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: PR.cinzaClaro } }, "Mantendo " + nutriFmt(total - (e.bonus || 0)) + " por dia, cerca de ", /* @__PURE__ */ React.createElement("b", { style: { color: "#FBF8F4" } }, ((total - (e.bonus || 0)) * 7 / 7700).toFixed(2).replace(".", ",") + " kg a menos por semana"), ".")), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 auto", minHeight: 0, overflowY: "auto", padding: "10px 18px 8px", display: "flex", flexDirection: "column", gap: 8 } }, (perde && !e.fixa ? React.createElement(PrCard, { style: { padding: "12px 14px", flexShrink: 0 } },
      React.createElement(PrRotulo, null, ehHoje ? "A conta de hoje" : "A conta do dia"),
      [[(ehHoje ? "Gastou até agora " : "Gastou ") + nutriFmt(gasto) + " kcal", nutriFmt(corpo) + " do corpo e da rotina" + (treino > 0 ? " + " + nutriFmt(treino) + " do treino e atividades" : "")],
       ["Comeu " + nutriFmt(consumido) + " kcal", "Limite do plano: " + nutriFmt(meta) + " (" + nutriFmt(corpo) + " do dia − " + nutriFmt(alvo) + " da meta). O treino é extra"],
       ["Déficit real: " + (consumido > 0 ? nutriFmt(Math.max(0, real)) : "--") + " kcal", nutriFmt(gasto) + " gastos − " + nutriFmt(consumido) + " comidos · meta " + nutriFmt(alvo)]
      ].map((x, i) => React.createElement("div", { key: i, style: { display: "flex", gap: 10, padding: "8px 0", borderTop: i ? "1px solid #EFEAE3" : "none" } },
        React.createElement("span", { style: { width: 22, height: 22, borderRadius: 11, background: "#F8ECE4", color: PR.laranjaTxt, fontWeight: 800, fontSize: 11.5, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 1 } }, i + 1),
        React.createElement("span", null, React.createElement("b", { style: { display: "block", fontSize: 13.5, color: PR.escuro } }, x[0]), React.createElement("span", { style: { fontSize: 11.5, color: PR.cinza, lineHeight: 1.4 } }, x[1]))))) : /* @__PURE__ */ React.createElement(PrCard, { style: { padding: "10px 14px", flexShrink: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 } }, /* @__PURE__ */ React.createElement(PrRotulo, null, ehHoje ? "Seu gasto hoje" : "Seu gasto no dia"), /* @__PURE__ */ React.createElement("b", { style: { fontSize: 16 } }, nutriFmt(gasto) + " kcal")), /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "1fr auto 1fr auto 1fr", alignItems: "center", gap: 4, marginTop: 8, textAlign: "center" } }, [[e.tmb.v, "TMB · repouso", false], [e.rotinaExtra, "rotina do dia", false], [treino, "treino", true]].map((x, i) => [
      i > 0 ? /* @__PURE__ */ React.createElement("span", { key: "m" + i, style: { color: PR.cinzaClaro, fontWeight: 800 } }, "+") : null,
      /* @__PURE__ */ React.createElement("div", { key: "q" + i, style: { background: x[2] ? "#E9F5F2" : "#EFEAE3", borderRadius: 10, padding: "5px 2px", minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 800, color: x[2] ? PR.verde : PR.escuro } }, nutriFmt(x[0])), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: PR.cinza, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, x[1]))
    ])), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", height: 32, borderRadius: 10, overflow: "hidden", marginTop: 8, fontSize: 11, fontWeight: 800, background: "#EFEAE3" } }, /* @__PURE__ */ React.createElement("div", { style: { width: pct(Math.min(meta, gasto)) + "%", background: PR.laranja, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", whiteSpace: "nowrap", overflow: "hidden" } }, "pode comer até " + nutriFmt(meta)), perde && alim > 0 && /* @__PURE__ */ React.createElement("div", { style: { width: pct(alim) + "%", background: hach, color: PR.laranjaTxt, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" } }, pct(alim) > 12 ? fmtS(alim) : ""), treino > 0 && perde && /* @__PURE__ */ React.createElement("div", { style: { width: pct(Math.min(treino, total)) + "%", background: PR.verde, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" } }, pct(treino) > 12 ? fmtS(treino) : "")), perde && e.bonus > 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: PR.verde, marginTop: 6, lineHeight: 1.4 } }, "Seu treino de hoje passou do déficit planejado em " + nutriFmt(e.bonus) + " kcal. Esse extra é bônus: siga a alimentação do seu plano."), !e.travou && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, color: PR.cinza, marginTop: 6, lineHeight: 1.4 } }, "A meta nunca fica abaixo da TMB. Seu limite de " + nutriFmt(meta) + " está acima dos " + nutriFmt(e.tmb.v) + " do repouso."), e.travou && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, color: PR.cinza, marginTop: 6, lineHeight: 1.4 } }, "A meta nunca fica abaixo da TMB, por isso ficou nos " + nutriFmt(meta) + " do repouso."))), /* @__PURE__ */ React.createElement(PrCard, { style: { padding: "10px 14px", flexShrink: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline" } }, /* @__PURE__ */ React.createElement(PrRotulo, null, ehHoje ? "Hoje até agora" : "Como fechou o dia"), perde && !ehHoje && consumido > 0 && /* @__PURE__ */ React.createElement("b", { style: { fontSize: 13, color: real >= total ? PR.verde : PR.laranjaTxt } }, "déficit real " + nutriFmt(Math.max(0, real)))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 12, marginTop: 6 } }, /* @__PURE__ */ React.createElement("span", null, "Alimentação · " + nutriFmt(consumido) + " de " + nutriFmt(meta)), /* @__PURE__ */ React.createElement("b", { style: { color: resta >= 0 ? PR.laranjaTxt : "#B91C1C" } }, resta >= 0 ? ehHoje ? "ainda " + nutriFmt(resta) : "sobrou " + nutriFmt(resta) : "passou " + nutriFmt(-resta))), /* @__PURE__ */ React.createElement("div", { style: { marginTop: 6 } }, /* @__PURE__ */ React.createElement(PrBarra, { pct: consumido / Math.max(1, meta) * 100, alt: 7 })), (itens || []).length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 12, marginTop: 8 } }, /* @__PURE__ */ React.createElement("span", null, "Treino · nenhum registro"), /* @__PURE__ */ React.createElement("b", { style: { color: PR.cinza } }, "0 kcal")) : (itens || []).map((it, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, fontSize: 12, marginTop: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { minWidth: 0 } }, it.rotulo, it.semDuracao ? /* @__PURE__ */ React.createElement("span", { style: { color: PR.cinza } }, " · sem duração") : null), /* @__PURE__ */ React.createElement("span", { style: { display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("b", { style: { color: PR.verde, whiteSpace: "nowrap" } }, nutriFmt(it.kcal) + " kcal"), it.tipo === "extra" && onApagarAtividade && /* @__PURE__ */ React.createElement("button", { type: "button", "aria-label": "Remover " + it.rotulo, onClick: () => onApagarAtividade(it.id), style: { width: 26, height: 26, borderRadius: 13, border: "none", background: "#EFEAE3", color: PR.cinza, cursor: "pointer", fontSize: 13, padding: 0 } }, "×"))))), sim && /* @__PURE__ */ React.createElement("div", { style: { background: "#E9F5F2", borderRadius: 14, padding: "8px 12px", fontSize: 12, color: "#115E59", lineHeight: 1.4, flexShrink: 0 } }, React.createElement("b", null, "O treino soma ao déficit."), " Uma caminhada moderada de 30 min (cerca de " + nutriFmt(sim.k) + " kcal) aumenta o seu resultado de hoje.")));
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
    return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#7A6B5F", marginBottom: 10, lineHeight: 1.5 } }, "Meta usada: " + nutriFmt(c.meta && c.meta.kcal) + " kcal e " + nutriFmt(c.meta && c.meta.prot) + " g de proteína por dia.", c.params && c.params.gostos && c.params.gostos.length ? " Gosta de: " + c.params.gostos.join(", ") + "." : "", c.params && c.params.naoCome ? " Não come: " + c.params.naoCome + "." : ""), (c.dias || []).map((d) => {
      const t = cardTotaisDia(d);
      return /* @__PURE__ */ React.createElement("div", { key: d.date, style: { border: "1.5px solid #E6DED2", borderRadius: 14, padding: "10px 12px", marginBottom: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 13, fontWeight: 800, marginBottom: 4 } }, /* @__PURE__ */ React.createElement("span", null, nutriDiaSemana(d.date) + " · " + nutriDataCurta(d.date)), /* @__PURE__ */ React.createElement("span", { style: { color: "#7A6B5F", fontWeight: 700 } }, d.pendente ? "não gerado" : nutriFmt(t.kcal) + " kcal · " + nutriFmt(t.prot) + " g prot.")), (d.refeicoes || []).map((p) => /* @__PURE__ */ React.createElement("div", { key: p.uid, style: { borderTop: "1px solid #EFEAE3", padding: "6px 0" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setAberto(aberto === p.uid ? null : p.uid), style: { width: "100%", textAlign: "left", background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", color: "#1C1812" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, fontWeight: 700 } }, nutriTipoNome(p.tipo) + ": " + p.nome), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: "#7A6B5F" } }, (p.equipamento || "") + " · " + p.minutos + " min · " + nutriFmt(p.kcal) + " kcal · " + nutriFmt(p.prot) + " g prot.")), aberto === p.uid && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#3D352C", marginTop: 6, lineHeight: 1.5 } }, (p.ingredientes || []).map((i, k) => /* @__PURE__ */ React.createElement("div", { key: k }, "• " + i.nome + " · " + cardQtd(i))), (p.passos || []).map((s, k) => /* @__PURE__ */ React.createElement("div", { key: "s" + k, style: { marginTop: k ? 2 : 6 } }, k + 1 + ". " + s))))));
    }));
  };
  const CdTopo = ({ voltar, onVoltar, direita, children }) => /* @__PURE__ */ React.createElement(PrTopo, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onVoltar, style: { background: "transparent", border: "none", padding: "6px 0", color: "#D8CEC2", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" } }, "‹ " + voltar), direita), children);
  const CdChip = ({ ativo, onClick, children, laranja }) => /* @__PURE__ */ React.createElement("button", { type: "button", onClick, style: { height: 28, padding: "0 10px", borderRadius: 14, border: "1.5px solid " + (laranja ? "#EBCFBE" : ativo ? PR.escuro : "#E6DED2"), background: laranja ? "#F8ECE4" : ativo ? PR.escuro : "#fff", color: laranja ? PR.laranjaTxt : ativo ? "#fff" : PR.escuro, fontSize: 11.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" } }, children);
  const cdBotao = (prim) => ({ flex: 1, height: 46, borderRadius: 23, border: prim ? "none" : "1.5px solid #E6DED2", background: prim ? PR.laranja : "#fff", color: prim ? "#fff" : PR.escuro, fontSize: 14.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" });
  const CdRot = ({ children, style }) => /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, fontWeight: 800, letterSpacing: "0.08em", color: PR.cinza, marginBottom: 5, ...style || {} } }, children);
  const CdCard = ({ children, style }) => /* @__PURE__ */ React.createElement("div", { style: { background: "#fff", borderRadius: 14, boxShadow: PR.sombra, padding: "10px 12px", ...style || {} } }, children);
  const CdMacros = ({ t, meta }) => /* @__PURE__ */ React.createElement(CdCard, { style: { display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 4, padding: "8px 10px", flexShrink: 0 } }, [["kcal", "kcal", ""], ["prot", "Proteína", "g"], ["carb", "Carbo", "g"], ["gord", "Gordura", "g"]].map((c) => /* @__PURE__ */ React.createElement("div", { key: c[0], style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, color: PR.cinza } }, c[1]), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14.5, fontWeight: 800, color: c[0] === "kcal" ? PR.laranjaTxt : PR.escuro } }, nutriFmt(t[c[0]]) + c[2]), meta && nutriNum(meta[c[0]]) ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 9.5, color: PR.cinzaClaro } }, "meta " + nutriFmt(meta[c[0]])) : null)));
  const TelaCardapio = ({ studentId, ownerId, metaDia, onVoltar, onComi }) => {
    const [vista, setVista] = useState("carregando");
    const [lista, setLista] = useState([]);
    const [atual, setAtual] = useState(null);
    const [diaIdx, setDiaIdx] = useState(0);
    const [recIdx, setRecIdx] = useState(0);
    const [prog, setProg] = useState({ feitos: 0, total: 0, rotulo: "" });
    const [erro, setErro] = useState("");
    const [trocando, setTrocando] = useState(null);
    const [lancado, setLancado] = useState({});
    const [f, setF] = useState({ periodo: "dia", refeicoes: CARD_PADRAO.slice(), unica: "almoco", gostos: [], naoCome: "", equip: ["Fogão", "Air fryer", "Micro-ondas", "Frigideira"], tempo: 20, repetir: true });
    const [novoGosto, setNovoGosto] = useState("");
    const vivo = useRef(true);
    useEffect(() => () => {
      vivo.current = false;
    }, []);
    useEffect(() => {
      let ok = true;
      (async () => {
        const l = await cardapioApi.listar(studentId);
        if (!ok) return;
        if (l === null) {
          setErro("Não consegui carregar os cardápios. Confira se o SQL dos cardápios foi rodado.");
          setVista("montar");
          return;
        }
        setLista(l);
        const ult = l[0];
        if (ult && ult.params) setF((x) => ({ ...x, ...ult.params, periodo: x.periodo }));
        setVista(l.length ? "lista" : "montar");
      })();
      return () => {
        ok = false;
      };
    }, [studentId]);
    const semMeta = !nutriNum(metaDia && metaDia.kcal);
    const guardar = async (c2) => {
      setAtual(c2);
      setLista((p) => [c2].concat(p.filter((x) => x.id !== c2.id)));
      await cardapioApi.salvar(studentId, ownerId, c2);
    };
    const gerarDia = async (date, alvos, jaUsados, params, evitar) => {
      const payload = {
        refeicoes: alvos,
        gostos: params.gostos,
        naoCome: params.naoCome,
        equip: params.equip,
        tempo: params.tempo,
        repetir: params.periodo === "semana" && params.repetir,
        jaUsados,
        evitar: evitar || [],
        dia: CARD_DIA_LONGO[(/* @__PURE__ */ new Date(date + "T12:00:00")).getDay()]
      };
      let ult = null;
      for (let t2 = 0; t2 < 2; t2++) {
        try {
          const j = await cardapioApi.gerar(payload);
          return { pratos: cardapioEncaixar(alvos, j.pratos), dica: j.dica || "" };
        } catch (e) {
          ult = e;
        }
      }
      throw ult;
    };
    const gerar = async () => {
      setErro("");
      const params = { ...f };
      const tipos = params.periodo === "refeicao" ? [params.unica] : params.refeicoes.filter((k) => CARD_PESO[k]);
      if (!tipos.length) {
        setErro("Escolha pelo menos uma refeição.");
        return;
      }
      if (!params.equip.length) {
        setErro("Escolha pelo menos um jeito de preparar.");
        return;
      }
      const alvos = cardapioAlvos(tipos, metaDia, params.periodo === "refeicao");
      const hoje = nutriHoje();
      const datas = params.periodo === "semana" ? [1, 2, 3, 4, 5, 6, 7].map((n) => nutriDiaMais(hoje, n)) : [hoje];
      const c2 = {
        id: "cd_" + nutriId(),
        criadoEm: (/* @__PURE__ */ new Date()).toISOString(),
        periodo: params.periodo,
        params,
        meta: { kcal: Math.round(nutriNum(metaDia.kcal)), prot: Math.round(nutriNum(metaDia.prot)), carb: Math.round(nutriNum(metaDia.carb)), gord: Math.round(nutriNum(metaDia.gord)) },
        alvos,
        favorito: false,
        compras: {},
        dias: datas.map((d2) => ({ date: d2, refeicoes: [], dica: "", pendente: true }))
      };
      setVista("gerando");
      setProg({ feitos: 0, total: datas.length, rotulo: "" });
      const usados = [];
      let falhou = null;
      for (let i = 0; i < datas.length; i++) {
        if (!vivo.current) return;
        setProg({ feitos: i, total: datas.length, rotulo: datas.length > 1 ? nutriDiaSemana(datas[i]) : "" });
        try {
          const r = await gerarDia(datas[i], alvos, usados.slice(-24), params);
          c2.dias[i] = { date: datas[i], refeicoes: r.pratos, dica: r.dica, pendente: false };
          r.pratos.forEach((p) => usados.push(p.nome));
        } catch (e) {
          falhou = e;
        }
      }
      if (!vivo.current) return;
      if (c2.dias.every((d2) => d2.pendente)) {
        setErro(falhou && falhou.message || "Não consegui montar agora. Tente de novo.");
        setVista("montar");
        return;
      }
      await guardar(c2);
      setDiaIdx(0);
      setVista("ver");
      if (falhou) setErro("Alguns dias não foram gerados. Toque em “Gerar este dia” para tentar de novo.");
    };
    const gerarPendente = async (i) => {
      if (!atual) return;
      setErro("");
      setTrocando("dia" + i);
      try {
        const usados = [];
        atual.dias.forEach((d2) => (d2.refeicoes || []).forEach((p) => usados.push(p.nome)));
        const r = await gerarDia(atual.dias[i].date, atual.alvos, usados.slice(-24), atual.params);
        const dias = atual.dias.slice();
        dias[i] = { date: dias[i].date, refeicoes: r.pratos, dica: r.dica, pendente: false };
        await guardar({ ...atual, dias });
      } catch (e) {
        setErro(e.message || "Não consegui gerar esse dia.");
      }
      setTrocando(null);
    };
    const trocar = async (p) => {
      if (!atual || trocando) return;
      setErro("");
      setTrocando(p.uid);
      try {
        const d2 = atual.dias[diaIdx];
        const alvo = { tipo: p.tipo, nome: nutriTipoNome(p.tipo), kcal: p.alvoKcal || p.kcal, prot: p.alvoProt || p.prot };
        const evitar = (d2.refeicoes || []).map((x) => x.nome);
        const j = await cardapioApi.gerar({
          refeicoes: [alvo],
          gostos: atual.params.gostos,
          naoCome: atual.params.naoCome,
          equip: atual.params.equip,
          tempo: atual.params.tempo,
          evitar,
          dia: CARD_DIA_LONGO[(/* @__PURE__ */ new Date(d2.date + "T12:00:00")).getDay()]
        });
        const novo = cardapioEncaixar([alvo], j.pratos)[0];
        if (!novo) throw new Error("Não veio outra opção. Tente de novo.");
        const dias = atual.dias.slice();
        dias[diaIdx] = { ...d2, refeicoes: d2.refeicoes.map((x) => x.uid === p.uid ? novo : x) };
        await guardar({ ...atual, dias });
      } catch (e) {
        setErro(e.message || "Não consegui trocar agora.");
      }
      setTrocando(null);
    };
    const comi = async (p) => {
      const agora = /* @__PURE__ */ new Date();
      const r = {
        id: "rf_" + nutriId(),
        date: nutriHoje(),
        hora: String(agora.getHours()).padStart(2, "0") + ":" + String(agora.getMinutes()).padStart(2, "0"),
        tipo: p.tipo,
        origem: "cardapio",
        itens: [{ nome: p.nome, gramas: 0, kcal: p.kcal, prot: p.prot, carb: p.carb, gord: p.gord, fibra: p.fibra }],
        totais: { kcal: p.kcal, prot: p.prot, carb: p.carb, gord: p.gord, fibra: p.fibra },
        createdAt: agora.toISOString()
      };
      setLancado((x) => ({ ...x, [p.uid]: "..." }));
      const ok = await nutriApi.salvar(studentId, ownerId, r);
      setLancado((x) => ({ ...x, [p.uid]: ok ? "ok" : "erro" }));
      if (ok && onComi) onComi(r);
    };
    const tela = (conteudo) => /* @__PURE__ */ React.createElement("div", { style: { height: PR_ALT, display: "flex", flexDirection: "column", background: PR.fundo } }, conteudo);
    const meio = { flex: "1 1 auto", minHeight: 0, overflowY: "auto", padding: "10px 16px 4px", display: "flex", flexDirection: "column", gap: 8 };
    const rodape = { padding: "6px 16px 10px", flexShrink: 0 };
    const erroTxt = erro ? /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#B91C1C", textAlign: "center", lineHeight: 1.4, whiteSpace: "pre-line", marginBottom: 6 } }, erro) : null;
    if (vista === "carregando") return tela(/* @__PURE__ */ React.createElement("div", { style: { margin: "auto", color: PR.cinzaClaro, fontSize: 13 } }, "Carregando..."));
    if (vista === "gerando") return tela(
      /* @__PURE__ */ React.createElement("div", { style: { margin: "auto", padding: 24, textAlign: "center", maxWidth: 320 } }, /* @__PURE__ */ React.createElement("div", { style: { width: 44, height: 44, borderRadius: 22, border: "4px solid #EBCFBE", borderTopColor: PR.laranja, margin: "0 auto 16px", animation: "lvgira 0.9s linear infinite" } }), /* @__PURE__ */ React.createElement("style", null, "@keyframes lvgira{to{transform:rotate(360deg)}}"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 17, fontWeight: 800 } }, prog.total > 1 ? "Montando sua semana" : "Montando seu cardápio"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13, color: PR.cinza, marginTop: 6, lineHeight: 1.5 } }, prog.total > 1 ? prog.rotulo ? "Agora: " + prog.rotulo + " · " + prog.feitos + " de " + prog.total + " dias prontos" : "" : "Isso leva alguns segundos."), prog.total > 1 && /* @__PURE__ */ React.createElement("div", { style: { marginTop: 12 } }, /* @__PURE__ */ React.createElement(PrBarra, { pct: prog.feitos / prog.total * 100, alt: 6 })), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: PR.cinzaClaro, marginTop: 14 } }, "Pode deixar a tela aberta. A semana leva cerca de 1 minuto."))
    );
    if (vista === "lista") {
      const ord = lista.slice().sort((a, b) => (b.favorito ? 1 : 0) - (a.favorito ? 1 : 0));
      return tela(/* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(CdTopo, { voltar: "Calorias", onVoltar }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 19, fontWeight: 800 } }, "Cardápios"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: PR.cinzaClaro, marginTop: 1 } }, "sugestões práticas no seu número"))), /* @__PURE__ */ React.createElement("div", { style: meio }, ord.map((c2) => {
        const n = (c2.alvos || []).length;
        return /* @__PURE__ */ React.createElement("button", { key: c2.id, type: "button", onClick: () => {
          setAtual(c2);
          setDiaIdx(0);
          setErro("");
          setVista("ver");
        }, style: { textAlign: "left", background: "#fff", border: "none", borderRadius: 14, boxShadow: PR.sombra, padding: "10px 12px", cursor: "pointer", fontFamily: "inherit", color: PR.escuro, display: "flex", alignItems: "center", gap: 10, flexShrink: 0 } }, /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true", style: { fontSize: 16, color: c2.favorito ? PR.laranja : "#D8CEC2" } }, c2.favorito ? "♥" : "♡"), /* @__PURE__ */ React.createElement("span", { style: { flex: 1, minWidth: 0 } }, /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 13.5, fontWeight: 800 } }, cardapioTitulo(c2)), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 11, color: PR.cinza } }, (c2.periodo === "refeicao" ? "1 refeição" : n + " refeições por dia") + " · " + nutriFmt(c2.meta && c2.meta.kcal) + " kcal/dia")), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 16, color: PR.cinzaClaro } }, "›"));
      })), /* @__PURE__ */ React.createElement("div", { style: rodape }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => {
        setErro("");
        setVista("montar");
      }, style: { ...cdBotao(true), width: "100%" } }, "Montar novo cardápio"))));
    }
    if (vista === "montar") {
      const tog = (k, v) => setF((x) => ({ ...x, [k]: x[k].indexOf(v) >= 0 ? x[k].filter((y) => y !== v) : x[k].concat([v]) }));
      const addGosto = () => {
        const novos = novoGosto.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
        if (novos.length) setF((x) => ({ ...x, gostos: Array.from(new Set(x.gostos.concat(novos))).slice(0, 25) }));
        setNovoGosto("");
      };
      const tiposRef = NUTRI_TIPOS.filter((t2) => CARD_PESO[t2[0]]);
      const curtoNome = { lanche_manha: "Lanche manhã", lanche_tarde: "Lanche tarde", cafe: "Café" };
      return tela(/* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
        CdTopo,
        {
          voltar: lista.length ? "Cardápios" : "Calorias",
          onVoltar: () => lista.length ? setVista("lista") : onVoltar(),
          direita: /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: PR.cinzaClaro } }, semMeta ? "defina suas metas" : "meta " + nutriFmt(metaDia.kcal) + " kcal · " + nutriFmt(metaDia.prot) + " g prot.")
        },
        /* @__PURE__ */ React.createElement("div", { style: { fontSize: 19, fontWeight: 800 } }, "Montar cardápio"),
        /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", background: PR.escuro2, borderRadius: 12, padding: 3 } }, [["refeicao", "Uma refeição"], ["dia", "Um dia"], ["semana", "Semana"]].map((o) => /* @__PURE__ */ React.createElement("button", { key: o[0], type: "button", onClick: () => setF((x) => ({ ...x, periodo: o[0] })), style: { height: 30, borderRadius: 10, border: "none", background: f.periodo === o[0] ? PR.laranja : "transparent", color: f.periodo === o[0] ? "#fff" : "#D8CEC2", fontSize: 12.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, o[1])))
      ), /* @__PURE__ */ React.createElement("div", { style: { ...meio, gap: 6 } }, /* @__PURE__ */ React.createElement(CdCard, { style: { flexShrink: 0, padding: "8px 12px" } }, /* @__PURE__ */ React.createElement(CdRot, null, f.periodo === "refeicao" ? "QUAL REFEIÇÃO" : "QUAIS REFEIÇÕES"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 5 } }, tiposRef.map((t2) => /* @__PURE__ */ React.createElement(CdChip, { key: t2[0], ativo: f.periodo === "refeicao" ? f.unica === t2[0] : f.refeicoes.indexOf(t2[0]) >= 0, onClick: () => f.periodo === "refeicao" ? setF((x) => ({ ...x, unica: t2[0] })) : tog("refeicoes", t2[0]) }, curtoNome[t2[0]] || t2[1])))), /* @__PURE__ */ React.createElement(CdCard, { style: { flexShrink: 0, padding: "8px 12px" } }, /* @__PURE__ */ React.createElement(CdRot, null, "GOSTO OU TENHO EM CASA"), f.gostos.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 5 } }, f.gostos.map((g) => /* @__PURE__ */ React.createElement(CdChip, { key: g, laranja: true, onClick: () => setF((x) => ({ ...x, gostos: x.gostos.filter((y) => y !== g) })) }, g + " ×"))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6 } }, /* @__PURE__ */ React.createElement("input", { value: novoGosto, onChange: (e) => setNovoGosto(e.target.value), onKeyDown: (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          addGosto();
        }
      }, placeholder: "ex.: frango, ovo, batata-doce", style: { flex: 1, minWidth: 0, height: 32, borderRadius: 10, border: "1.5px solid #E6DED2", padding: "0 10px", fontSize: 13, fontFamily: "inherit" } }), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: addGosto, style: { height: 32, padding: "0 12px", borderRadius: 10, border: "none", background: PR.escuro, color: "#fff", fontSize: 12.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, "Adicionar")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, marginTop: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10.5, fontWeight: 800, letterSpacing: "0.08em", color: PR.cinza, whiteSpace: "nowrap" } }, "NÃO COMO"), /* @__PURE__ */ React.createElement("input", { value: f.naoCome, onChange: (e) => setF((x) => ({ ...x, naoCome: e.target.value.slice(0, 200) })), placeholder: "alergias ou o que não gosta", style: { flex: 1, minWidth: 0, boxSizing: "border-box", height: 32, borderRadius: 10, border: "1.5px solid #E6DED2", padding: "0 10px", fontSize: 13, fontFamily: "inherit" } }))), /* @__PURE__ */ React.createElement(CdCard, { style: { flexShrink: 0, padding: "8px 12px" } }, /* @__PURE__ */ React.createElement(CdRot, null, "ONDE VAI PREPARAR"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 5 } }, CARD_EQUIP.map((q) => /* @__PURE__ */ React.createElement(CdChip, { key: q, ativo: f.equip.indexOf(q) >= 0, onClick: () => tog("equip", q) }, q))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 5, marginTop: 7 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10.5, fontWeight: 800, letterSpacing: "0.08em", color: PR.cinza, marginRight: 3 } }, "TEMPO"), CARD_TEMPOS.map((t2) => /* @__PURE__ */ React.createElement(CdChip, { key: t2, ativo: f.tempo === t2, onClick: () => setF((x) => ({ ...x, tempo: t2 })) }, "até " + t2 + " min")))), f.periodo === "semana" && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setF((x) => ({ ...x, repetir: !x.repetir })), style: { display: "flex", alignItems: "center", gap: 8, background: "transparent", border: "none", padding: "0 2px", fontSize: 12.5, color: "#3D352C", cursor: "pointer", fontFamily: "inherit", textAlign: "left", flexShrink: 0 } }, /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true", style: { width: 18, height: 18, borderRadius: 5, border: "1.5px solid " + (f.repetir ? PR.verde : "#D8CEC2"), background: f.repetir ? PR.verde : "#fff", color: "#fff", fontSize: 12, lineHeight: "16px", textAlign: "center", flexShrink: 0 } }, f.repetir ? "✓" : ""), "Repetir preparos para facilitar as compras")), /* @__PURE__ */ React.createElement("div", { style: rodape }, erroTxt, /* @__PURE__ */ React.createElement("button", { type: "button", disabled: semMeta, onClick: gerar, style: { ...cdBotao(true), width: "100%", height: 44, opacity: semMeta ? 0.5 : 1 } }, f.periodo === "semana" ? "Gerar minha semana" : f.periodo === "dia" ? "Gerar meu dia" : "Gerar refeição"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10.5, color: PR.cinza, textAlign: "center", marginTop: 3 } }, semMeta ? "Defina suas metas em Calorias › Metas para montar o cardápio." : "Sugestão prática. Não substitui a orientação de um nutricionista."))));
    }
    const c = atual;
    if (!c) return tela(/* @__PURE__ */ React.createElement("div", { style: { margin: "auto" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setVista("lista"), style: cdBotao(false) }, "Voltar aos cardápios")));
    const d = c.dias[Math.min(diaIdx, c.dias.length - 1)] || { refeicoes: [] };
    const tituloC = c.periodo === "semana" ? "Sua semana" : c.periodo === "dia" ? "Seu dia" : nutriTipoNome((c.alvos[0] || {}).tipo);
    const favoritar = () => guardar({ ...c, favorito: !c.favorito });
    if (vista === "compras") {
      const gr = cardapioCompras(c);
      const marcar = (k) => guardar({ ...c, compras: { ...c.compras || {}, [k]: !(c.compras || {})[k] } });
      return tela(/* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
        CdTopo,
        {
          voltar: tituloC,
          onVoltar: () => setVista("ver"),
          direita: /* @__PURE__ */ React.createElement("a", { href: "https://wa.me/?text=" + encodeURIComponent(cardapioComprasTexto(c)), target: "_blank", rel: "noopener noreferrer", style: { fontSize: 12.5, fontWeight: 700, color: "#D8CEC2", textDecoration: "none" } }, "Compartilhar")
        },
        /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 19, fontWeight: 800 } }, "Lista de compras"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: PR.cinzaClaro, marginTop: 1 } }, cardapioTitulo(c) + " · " + (c.alvos || []).length + " refeições por dia"))
      ), /* @__PURE__ */ React.createElement("div", { style: meio }, gr.map((g) => /* @__PURE__ */ React.createElement(CdCard, { key: g.cat, style: { flexShrink: 0 } }, /* @__PURE__ */ React.createElement(CdRot, null, g.cat.toUpperCase()), g.itens.map((x) => {
        const ok = !!(c.compras || {})[x.chave];
        return /* @__PURE__ */ React.createElement("button", { key: x.chave, type: "button", onClick: () => marcar(x.chave), style: { width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "4px 0", background: "transparent", border: "none", cursor: "pointer", fontFamily: "inherit", color: PR.escuro, textAlign: "left" } }, /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true", style: { width: 18, height: 18, borderRadius: 5, border: "1.5px solid " + (ok ? PR.verde : "#D8CEC2"), background: ok ? PR.verde : "#fff", color: "#fff", fontSize: 12, lineHeight: "16px", textAlign: "center", flexShrink: 0 } }, ok ? "✓" : ""), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12.5, textDecoration: ok ? "line-through" : "none", color: ok ? PR.cinza : PR.escuro, flex: 1, minWidth: 0 } }, x.nome), /* @__PURE__ */ React.createElement("b", { style: { fontSize: 12, color: "#5C5046", whiteSpace: "nowrap" } }, x.txt));
      })))), /* @__PURE__ */ React.createElement("div", { style: { ...rodape, fontSize: 10.5, color: PR.cinza, textAlign: "center" } }, "Quantidades aproximadas. Marque o que já comprou.")));
    }
    if (vista === "receita") {
      const recs = d.refeicoes || [];
      const p = recs[Math.min(recIdx, recs.length - 1)];
      if (!p) return tela(/* @__PURE__ */ React.createElement("div", { style: { margin: "auto" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setVista("ver"), style: cdBotao(false) }, "Voltar")));
      const st = lancado[p.uid];
      return tela(/* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
        CdTopo,
        {
          voltar: c.dias.length > 1 ? CARD_DIA_LONGO[(/* @__PURE__ */ new Date(d.date + "T12:00:00")).getDay()].replace("-feira", "") : tituloC,
          onVoltar: () => setVista("ver"),
          direita: recs.length > 1 ? /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setRecIdx((recIdx + 1) % recs.length), style: { background: "transparent", border: "none", padding: "6px 0", fontSize: 11.5, color: PR.cinzaClaro, cursor: "pointer", fontFamily: "inherit" } }, "receita " + (recIdx + 1) + " de " + recs.length + " · ", /* @__PURE__ */ React.createElement("span", { style: { color: "#FBF8F4" } }, "próxima ›")) : null
        },
        /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 800, letterSpacing: "0.1em", color: PR.laranja2 } }, nutriTipoNome(p.tipo).toUpperCase()), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 19, fontWeight: 800, lineHeight: 1.2 } }, p.nome)),
        /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, [p.equipamento, p.minutos + " min", p.porcao].filter(Boolean).map((x, k) => /* @__PURE__ */ React.createElement("span", { key: k, style: { height: 26, padding: "0 11px", borderRadius: 13, background: PR.escuro2, color: "#FBF8F4", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center" } }, x)))
      ), /* @__PURE__ */ React.createElement("div", { style: meio }, /* @__PURE__ */ React.createElement(CdMacros, { t: p }), /* @__PURE__ */ React.createElement(CdCard, { style: { flexShrink: 0, padding: "8px 12px" } }, /* @__PURE__ */ React.createElement(CdRot, null, "INGREDIENTES"), (p.ingredientes || []).map((i, k) => /* @__PURE__ */ React.createElement("div", { key: k, style: { display: "flex", justifyContent: "space-between", gap: 10, fontSize: 12.5, padding: "3px 0" } }, /* @__PURE__ */ React.createElement("span", null, i.nome), /* @__PURE__ */ React.createElement("b", { style: { fontSize: 12, color: "#5C5046", whiteSpace: "nowrap" } }, cardQtd(i))))), /* @__PURE__ */ React.createElement(CdCard, { style: { flexShrink: 0, padding: "8px 12px" } }, /* @__PURE__ */ React.createElement(CdRot, null, "MODO DE PREPARO"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6 } }, (p.passos || []).map((s, k) => /* @__PURE__ */ React.createElement("div", { key: k, style: { display: "flex", gap: 8, fontSize: 12.5, lineHeight: 1.4 } }, /* @__PURE__ */ React.createElement("b", { style: { color: PR.laranjaTxt } }, k + 1), /* @__PURE__ */ React.createElement("span", null, s))))), p.dica && /* @__PURE__ */ React.createElement("div", { style: { background: "#E9F5F2", borderRadius: 12, padding: "7px 12px", fontSize: 11.5, color: "#115E59", lineHeight: 1.4, flexShrink: 0 } }, /* @__PURE__ */ React.createElement("b", null, "Dica:"), " " + p.dica)), /* @__PURE__ */ React.createElement("div", { style: rodape }, erroTxt, st === "erro" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#B91C1C", textAlign: "center", marginBottom: 6 } }, "Não consegui lançar. Tente de novo."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => trocar(p), disabled: !!trocando, style: { ...cdBotao(false), opacity: trocando ? 0.6 : 1 } }, trocando === p.uid ? "Trocando..." : "Trocar prato"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => comi(p), disabled: st === "ok" || st === "...", style: { ...cdBotao(true), flex: 1.3, background: st === "ok" ? PR.verde : PR.laranja } }, st === "ok" ? "Lançado hoje ✓" : st === "..." ? "Lançando..." : "Comi isso")))));
    }
    const t = cardTotaisDia(d);
    const pendente = d.pendente;
    return tela(/* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
      CdTopo,
      {
        voltar: "Cardápios",
        onVoltar: () => {
          setErro("");
          setVista("lista");
        },
        direita: /* @__PURE__ */ React.createElement("button", { type: "button", onClick: favoritar, style: { background: "transparent", border: "none", padding: "6px 0", fontSize: 13, fontWeight: 800, color: PR.laranja2, cursor: "pointer", fontFamily: "inherit" } }, c.favorito ? "♥ Salvo" : "♡ Salvar")
      },
      /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 19, fontWeight: 800 } }, tituloC), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11.5, color: PR.cinzaClaro, marginTop: 1 } }, c.periodo === "refeicao" ? "cerca de " + nutriFmt((c.alvos[0] || {}).kcal) + " kcal e " + nutriFmt((c.alvos[0] || {}).prot) + " g de proteína" : nutriFmt(c.meta.kcal) + " kcal e " + nutriFmt(c.meta.prot) + " g de proteína por dia")),
      c.dias.length > 1 && /* @__PURE__ */ React.createElement("div", { style: { display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 4 } }, c.dias.map((x, i) => /* @__PURE__ */ React.createElement("button", { key: x.date, type: "button", onClick: () => setDiaIdx(i), style: { height: 40, borderRadius: 10, border: "none", background: i === diaIdx ? PR.laranja : PR.escuro2, color: i === diaIdx ? "#fff" : x.pendente ? "#7A6B5F" : "#D8CEC2", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", lineHeight: 1.25, padding: 0 } }, nutriDiaSemana(x.date), /* @__PURE__ */ React.createElement("br", null), x.date.slice(8, 10))))
    ), /* @__PURE__ */ React.createElement("div", { style: meio }, pendente ? /* @__PURE__ */ React.createElement(CdCard, { style: { textAlign: "center", padding: "18px 14px", flexShrink: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 13.5, fontWeight: 700, marginBottom: 10 } }, "Esse dia ainda não foi gerado."), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => gerarPendente(diaIdx), disabled: !!trocando, style: { ...cdBotao(true), width: "100%", flex: "none", opacity: trocando ? 0.6 : 1 } }, trocando ? "Gerando..." : "Gerar este dia")) : /* @__PURE__ */ React.createElement(React.Fragment, null, c.periodo !== "refeicao" && /* @__PURE__ */ React.createElement(CdMacros, { t, meta: c.meta }), /* @__PURE__ */ React.createElement(CdCard, { style: { padding: "2px 12px", flexShrink: 0 } }, (d.refeicoes || []).map((p, i) => /* @__PURE__ */ React.createElement("div", { key: p.uid, style: { display: "flex", gap: 10, alignItems: "center", padding: "8px 0", borderTop: i ? "1px solid #EFEAE3" : "none" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => {
      setRecIdx(i);
      setVista("receita");
    }, style: { flex: 1, minWidth: 0, display: "flex", gap: 10, alignItems: "center", background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit", color: PR.escuro, textAlign: "left" } }, /* @__PURE__ */ React.createElement("span", { "aria-hidden": "true", style: { width: 36, height: 34, borderRadius: 10, background: "#F8ECE4", color: PR.laranjaTxt, fontSize: 9.5, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, CARD_CURTO[p.tipo] || "REF."), /* @__PURE__ */ React.createElement("span", { style: { minWidth: 0 } }, /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 13, fontWeight: 800, lineHeight: 1.25 } }, p.nome), /* @__PURE__ */ React.createElement("span", { style: { display: "block", fontSize: 10.5, color: PR.cinza, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, [p.equipamento, p.minutos + " min", nutriFmt(p.kcal) + " kcal", nutriFmt(p.prot) + " g prot."].filter(Boolean).join(" · ")))), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => trocar(p), disabled: !!trocando, style: { background: "transparent", border: "none", padding: "6px 0", fontSize: 11.5, fontWeight: 800, color: PR.laranjaTxt, textDecoration: "underline", cursor: "pointer", fontFamily: "inherit", opacity: trocando && trocando !== p.uid ? 0.4 : 1, flexShrink: 0 } }, trocando === p.uid ? "..." : "trocar")))), d.dica && /* @__PURE__ */ React.createElement("div", { style: { background: "#E9F5F2", borderRadius: 12, padding: "8px 12px", fontSize: 11.5, color: "#115E59", lineHeight: 1.4, flexShrink: 0 } }, /* @__PURE__ */ React.createElement("b", null, "Dica:"), " " + d.dica))), /* @__PURE__ */ React.createElement("div", { style: rodape }, erroTxt, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, c.periodo !== "refeicao" && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setVista("compras"), style: cdBotao(false) }, "Lista de compras"), /* @__PURE__ */ React.createElement("button", { type: "button", disabled: pendente, onClick: () => {
      setRecIdx(0);
      setVista("receita");
    }, style: { ...cdBotao(true), opacity: pendente ? 0.5 : 1 } }, c.periodo === "refeicao" ? "Ver receita" : "Ver receitas")))));
  };
  const pesoAtual = async (id) => {
    try {
      const [m, antro, fontes] = await Promise.all([nutriApi.metas(id), antroApi.listar(id), antroApi.fontesMedidas(id)]);
      const med = antroMedidas(antro || [], fontes && fontes.aval, m || {});
      return med && med.peso && med.peso.v || null;
    } catch (e) {
      return null;
    }
  };
  window.LongevusAlunoExtras = { TelaAlimentacao, AntroAluno, InicioTopo, PlanosTela, ExtrasTela, BotaoExtras, peso: pesoAtual };
})();
