// Longevus · Documentos de saúde (exames, atestados, liberações, laudos, receitas). Sem Babel.
// O arquivo passa pela Edge Function ler-documento (Gemini), o professor confere e só os dados ficam salvos.
// Tabela: documentos_saude (id, owner_id, student_id, data jsonb, updated_at).
// data = { status: "pendente" | "conferido", origem: "aluno" | "professor", enviadoEm, conferidoEm, corrigido,
//          dados: {...}, lidoIA: {...} (só enquanto pendente), arquivos: [{data, mime, nome}] (só enquanto pendente) }
(function() {
  const { useState, useEffect } = React;
  const h = React.createElement;
  const SUPA_URL = "https://jpduxfbigcdxmtcozqpp.supabase.co";
  const SUPA_KEY = "sb_publishable_VZSgcxu5ps3eR9UAjuRr4Q_B65WTx_h";
  const supa = () => window.__LV_SUPA;
  const LAR = "#FF5603", LAR_TXT = "#C2410C", ESC = "#0f172a", CINZA = "#64748b", CINZA2 = "#94a3b8", BORDA = "#e2e8f0";
  const VERDE = "#15803d", VERM = "#B91C1C", AMBAR = "#B45309";

  const TIPOS = [["exame", "Exame"], ["atestado", "Atestado"], ["liberacao", "Liberação médica"], ["laudo", "Laudo"], ["receita", "Receita"], ["encaminhamento", "Encaminhamento"], ["outro", "Outro"]];
  const LIBS = [["", "Não informado"], ["liberado", "Liberado"], ["liberado_com_restricoes", "Liberado com restrições"], ["nao_liberado", "Não liberado"]];
  const rotulo = (lista, v) => (lista.find((x) => x[0] === v) || ["", ""])[1];

  const pad = (n) => String(n).padStart(2, "0");
  const hojeISO = () => {
    const d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  };
  const dBR = (s) => s && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "";
  const dhBR = (iso) => {
    if (!iso) return "";
    const d = new Date(iso);
    return isNaN(d) ? "" : pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear() + " às " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  };
  const difDias = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 86400000);
  const novoId = () => "doc_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const VAZIO = { tipo: "outro", titulo: "", dataDocumento: "", validade: "", medico: "", crm: "", especialidade: "", instituicao: "", resumo: "", exames: [], liberacao: "", atividades: "", restricoes: [], medicamentos: [], conclusao: "", observacoes: "" };
  const normal = (d) => ({ ...VAZIO, ...(d || {}), exames: (d && d.exames || []).slice(), restricoes: (d && d.restricoes || []).slice(), medicamentos: (d && d.medicamentos || []).slice() });

  const card = (extra) => ({ background: "#fff", border: "1.5px solid " + BORDA, borderRadius: 16, padding: "14px", ...extra || {} });
  const btnPri = (extra) => ({ height: 48, borderRadius: 14, border: "none", background: LAR, color: "#fff", fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "inherit", width: "100%", ...extra || {} });
  const btnSec = (extra) => ({ height: 44, borderRadius: 12, border: "1.5px solid " + BORDA, background: "#fff", color: ESC, fontWeight: 700, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit", ...extra || {} });
  const inp = (extra) => ({ width: "100%", boxSizing: "border-box", height: 42, borderRadius: 10, border: "1.5px solid " + BORDA, padding: "0 10px", fontSize: 14, fontFamily: "inherit", color: ESC, background: "#fff", ...extra || {} });
  const rot = { fontSize: 12, fontWeight: 700, color: CINZA, margin: "10px 0 4px", display: "block" };

  // ---------- dados ----------
  const api = {
    async headers() {
      const r = await supa().auth.getSession();
      const token = r && r.data && r.data.session && r.data.session.access_token || SUPA_KEY;
      return { "apikey": SUPA_KEY, "Authorization": "Bearer " + token, "Content-Type": "application/json" };
    },
    mapa(x) {
      return { ...x.data, id: x.id, studentId: x.student_id, ownerId: x.owner_id };
    },
    async listar(studentId) {
      try {
        const hd = await this.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/documentos_saude?select=id,student_id,owner_id,data&student_id=eq." + encodeURIComponent(studentId) + "&order=updated_at.desc&limit=500", { headers: hd });
        if (!r.ok) return [];
        return (await r.json() || []).filter((x) => x && x.data).map(this.mapa);
      } catch (e) {
        return [];
      }
    },
    // Só o resumo dos pendentes (sem os arquivos), para o Início do painel
    async pendentes() {
      try {
        const hd = await this.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/documentos_saude?select=id,student_id,status:data->>status&data->>status=eq.pendente&limit=500", { headers: hd });
        if (!r.ok) return [];
        return (await r.json() || []).map((x) => ({ id: x.id, studentId: x.student_id, status: x.status }));
      } catch (e) {
        return [];
      }
    },
    async salvar(studentId, ownerId, rec) {
      try {
        const hd = { ...await this.headers(), "Prefer": "resolution=merge-duplicates" };
        const { id, studentId: _s, ownerId: _o, ...data } = rec;
        const dono = ownerId || rec.ownerId || await this.usuarioId();
        const body = { id, data, owner_id: dono, student_id: studentId, updated_at: new Date().toISOString() };
        const r = await fetch(SUPA_URL + "/rest/v1/documentos_saude", { method: "POST", headers: hd, body: JSON.stringify(body) });
        return r.ok;
      } catch (e) {
        return false;
      }
    },
    async remover(id) {
      try {
        const hd = await this.headers();
        const r = await fetch(SUPA_URL + "/rest/v1/documentos_saude?id=eq." + encodeURIComponent(id), { method: "DELETE", headers: hd });
        return r.ok;
      } catch (e) {
        return false;
      }
    },
    async usuarioId() {
      try {
        const r = await supa().auth.getSession();
        return r && r.data && r.data.session && r.data.session.user && r.data.session.user.id || null;
      } catch (e) {
        return null;
      }
    },
    async ler(arquivos) {
      const hd = await this.headers();
      const r = await fetch(SUPA_URL + "/functions/v1/ler-documento", { method: "POST", headers: hd, body: JSON.stringify({ arquivos: arquivos.map((a) => ({ data: a.data, mime: a.mime })) }) });
      let j = null;
      try {
        j = await r.json();
      } catch (e) {
        j = null;
      }
      if (!r.ok || !j || !j.dados) throw new Error(j && j.erro || "Não consegui ler o documento agora.");
      return normal(j.dados);
    }
  };

  // ---------- arquivos ----------
  const lerComoUrl = (f) => new Promise((ok, falha) => {
    const fr = new FileReader();
    fr.onload = () => ok(fr.result);
    fr.onerror = falha;
    fr.readAsDataURL(f);
  });
  const comprimir = (url) => new Promise((ok) => {
    const img = new Image();
    img.onload = () => {
      const max = 1800, esc = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * esc);
      c.height = Math.round(img.height * esc);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      ok(c.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => ok(url);
    img.src = url;
  });
  // Converte os arquivos escolhidos em [{data (base64), mime, nome}]
  const prepararArquivos = async (files) => {
    const lista = Array.from(files || []);
    const ehPdf = (f) => f.type === "application/pdf" || /\.pdf$/i.test(f.name || "");
    const pdf = lista.find(ehPdf);
    if (pdf) {
      if (pdf.size > 8 * 1024 * 1024) throw new Error("PDF muito grande (máximo 8 MB).");
      const url = await lerComoUrl(pdf);
      return [{ data: url.split(",")[1], mime: "application/pdf", nome: pdf.name }];
    }
    const imgs = lista.filter((f) => !ehPdf(f) && (/^image\//.test(f.type) || !f.type)).slice(0, 6);
    if (!imgs.length) throw new Error("Escolha fotos ou um PDF.");
    const out = [];
    for (const f of imgs) {
      const url = await comprimir(await lerComoUrl(f));
      out.push({ data: url.split(",")[1], mime: "image/jpeg", nome: f.name });
    }
    return out;
  };
  // Anexo antigo (dataURL salvo no documento) para o mesmo formato
  const doLegado = (d) => {
    const url = String(d.fileData || "");
    const m = /^data:([^;]+);base64,(.*)$/.exec(url);
    if (!m) return [];
    return [{ data: m[2], mime: m[1], nome: d.fileName || "documento" }];
  };
  const urlDe = (a) => "data:" + a.mime + ";base64," + a.data;
  const abrirPdf = (a) => {
    try {
      const bin = atob(a.data), arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      const u = URL.createObjectURL(new Blob([arr], { type: "application/pdf" }));
      const link = document.createElement("a");
      link.href = u;
      link.target = "_blank";
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (e) {}
  };

  // ---------- visual ----------
  const situacaoValidade = (v) => {
    if (!v) return null;
    const d = difDias(hojeISO(), v);
    if (d < 0) return { txt: "Vencida em " + dBR(v), cor: VERM, fundo: "#FEE2E2" };
    if (d <= 30) return { txt: "Vence em " + dBR(v) + (d === 0 ? " (hoje)" : " (" + d + (d === 1 ? " dia)" : " dias)")), cor: AMBAR, fundo: "#FEF3C7" };
    return { txt: "Válida até " + dBR(v), cor: VERDE, fundo: "#DCFCE7" };
  };
  const Selo = ({ s }) => s ? h("span", { style: { display: "inline-block", fontSize: 11.5, fontWeight: 800, color: s.cor, background: s.fundo, borderRadius: 99, padding: "3px 9px" } }, s.txt) : null;
  const Secao = ({ t, children }) => h("div", { style: { marginTop: 12 } }, h("div", { style: { fontSize: 11.5, fontWeight: 800, color: CINZA, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 5 } }, t), children);

  const Previa = ({ arquivos }) => {
    const [i, setI] = useState(0);
    if (!arquivos || !arquivos.length) return null;
    const a = arquivos[Math.min(i, arquivos.length - 1)];
    return h("div", { style: { background: "#0f172a", borderRadius: 14, padding: 8, marginBottom: 12 } },
      a.mime === "application/pdf"
        ? h("button", { type: "button", onClick: () => abrirPdf(a), style: btnSec({ width: "100%", background: "#1e293b", color: "#fff", border: "none" }) }, "Abrir o PDF para comparar")
        : h("img", { src: urlDe(a), alt: "Documento enviado", style: { width: "100%", maxHeight: 420, objectFit: "contain", borderRadius: 10, display: "block", background: "#1e293b" } }),
      arquivos.length > 1 ? h("div", { style: { display: "flex", gap: 6, justifyContent: "center", marginTop: 8 } }, arquivos.map((_, k) => h("button", { key: k, type: "button", onClick: () => setI(k), style: { height: 30, minWidth: 30, borderRadius: 8, border: "none", background: k === i ? LAR : "#334155", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer" } }, k + 1))) : null);
  };

  // Detalhe de um documento conferido
  const Detalhe = ({ d }) => {
    const x = normal(d.dados);
    return h("div", null,
      x.resumo ? h("div", { style: { fontSize: 13, color: "#334155", lineHeight: 1.45, marginTop: 8 } }, x.resumo) : null,
      x.liberacao ? h(Secao, { t: "Liberação" }, h("div", { style: { fontSize: 13.5, fontWeight: 700, color: x.liberacao === "nao_liberado" ? VERM : x.liberacao === "liberado" ? VERDE : AMBAR } }, rotulo(LIBS, x.liberacao)), x.atividades ? h("div", { style: { fontSize: 12.5, color: CINZA, marginTop: 2 } }, x.atividades) : null) : null,
      x.restricoes.length ? h(Secao, { t: "Restrições e cuidados" }, x.restricoes.map((r, i) => h("div", { key: i, style: { fontSize: 13, color: "#7C2D12", background: "#FFF7ED", borderRadius: 8, padding: "6px 10px", marginBottom: 4 } }, r))) : null,
      x.exames.length ? h(Secao, { t: "Resultados" }, h("div", { style: { border: "1px solid #F1F5F9", borderRadius: 10, overflow: "hidden" } }, x.exames.map((e, i) => h("div", { key: i, style: { display: "flex", justifyContent: "space-between", gap: 8, padding: "7px 10px", borderTop: i ? "1px solid #F1F5F9" : "none", background: e.fora ? "#FEF2F2" : "#fff" } },
        h("div", { style: { minWidth: 0 } }, h("div", { style: { fontSize: 13, fontWeight: 700, color: ESC } }, e.nome), e.referencia ? h("div", { style: { fontSize: 11, color: CINZA2 } }, "Ref.: " + e.referencia) : null),
        h("div", { style: { fontSize: 13.5, fontWeight: 800, color: e.fora ? VERM : ESC, whiteSpace: "nowrap" } }, e.valor + (e.unidade ? " " + e.unidade : "")))))) : null,
      x.medicamentos.length ? h(Secao, { t: "Medicamentos" }, x.medicamentos.map((m, i) => h("div", { key: i, style: { fontSize: 13, color: ESC, marginBottom: 3 } }, h("b", null, m.nome), [m.dose, m.posologia].filter(Boolean).length ? " · " + [m.dose, m.posologia].filter(Boolean).join(" · ") : ""))) : null,
      x.conclusao ? h(Secao, { t: "Conclusão do laudo" }, h("div", { style: { fontSize: 13, color: "#334155", lineHeight: 1.45 } }, x.conclusao)) : null,
      x.observacoes ? h(Secao, { t: "Observações" }, h("div", { style: { fontSize: 13, color: "#334155", lineHeight: 1.45 } }, x.observacoes)) : null);
  };
  const Registro = ({ d }) => h("div", { style: { fontSize: 11.5, color: CINZA2, marginTop: 10, lineHeight: 1.5, borderTop: "1px solid #F1F5F9", paddingTop: 8 } },
    "Enviado " + (d.origem === "aluno" ? "pelo aluno" : "pelo professor") + (d.enviadoEm ? " em " + dhBR(d.enviadoEm) : ""),
    d.conferidoEm ? h("br", null) : null,
    d.conferidoEm ? "Conferido em " + dhBR(d.conferidoEm) + (d.corrigido ? " · com correções" : " · sem correções") : null);

  // ---------- conferência ----------
  const Conferencia = ({ arquivos, dados, origem, enviadoEm, onConfirmar, onDescartar, salvando, erro }) => {
    const [x, setX] = useState(normal(dados));
    const set = (k, v) => setX((p) => ({ ...p, [k]: v }));
    const setLista = (k, i, patch) => setX((p) => ({ ...p, [k]: p[k].map((e, j) => j === i ? (typeof patch === "string" ? patch : { ...e, ...patch }) : e) }));
    const tirar = (k, i) => setX((p) => ({ ...p, [k]: p[k].filter((_, j) => j !== i) }));
    const porNa = (k, v) => setX((p) => ({ ...p, [k]: p[k].concat([v]) }));
    const campo = (k, label, extra) => h("label", { style: { display: "block", flex: 1, minWidth: 0 } }, h("span", { style: rot }, label), h("input", { value: x[k] || "", onChange: (e) => set(k, e.target.value), style: inp(), ...extra || {} }));
    const mini = { height: 36, fontSize: 13, padding: "0 8px" };
    const xis = (fn) => h("button", { type: "button", onClick: fn, "aria-label": "Remover", style: { width: 34, height: 36, flexShrink: 0, border: "none", background: "#FEE2E2", color: VERM, borderRadius: 8, fontWeight: 800, cursor: "pointer" } }, "×");
    const mais = (fn, t) => h("button", { type: "button", onClick: fn, style: { border: "1.5px dashed " + BORDA, background: "#fff", color: LAR_TXT, borderRadius: 10, height: 36, padding: "0 12px", fontSize: 12.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", marginTop: 4 } }, t);
    return h("div", null,
      h("div", { style: { fontSize: 12.5, color: CINZA, marginBottom: 8 } }, "Enviado " + (origem === "aluno" ? "pelo aluno" : "por você") + (enviadoEm ? " em " + dhBR(enviadoEm) : "") + ". Compare a imagem com os dados e corrija o que precisar."),
      h(Previa, { arquivos }),
      h("div", { style: card() },
        h("label", { style: { display: "block" } }, h("span", { style: { ...rot, marginTop: 0 } }, "Tipo"), h("select", { value: x.tipo, onChange: (e) => set("tipo", e.target.value), style: inp() }, TIPOS.map((t) => h("option", { key: t[0], value: t[0] }, t[1])))),
        campo("titulo", "Título"),
        h("div", { style: { display: "flex", gap: 8 } }, campo("dataDocumento", "Data do documento", { type: "date" }), campo("validade", "Validade", { type: "date" })),
        h("div", { style: { display: "flex", gap: 8 } }, campo("medico", "Médico"), campo("crm", "CRM")),
        h("div", { style: { display: "flex", gap: 8 } }, campo("especialidade", "Especialidade"), campo("instituicao", "Clínica ou laboratório")),
        h("label", { style: { display: "block" } }, h("span", { style: rot }, "Resumo"), h("textarea", { value: x.resumo, rows: 3, onChange: (e) => set("resumo", e.target.value), style: inp({ height: "auto", padding: "8px 10px", resize: "vertical" }) }))),
      h("div", { style: card({ marginTop: 10 }) },
        h("div", { style: { fontSize: 14, fontWeight: 800, color: ESC } }, "Resultados"),
        !x.exames.length ? h("div", { style: { fontSize: 12.5, color: CINZA2, marginTop: 4 } }, "Nenhum resultado lido.") : null,
        x.exames.map((e, i) => h("div", { key: i, style: { borderTop: "1px solid #F1F5F9", padding: "8px 0", marginTop: i ? 0 : 6 } },
          h("div", { style: { display: "flex", gap: 6 } }, h("input", { value: e.nome, placeholder: "Exame", "aria-label": "Nome do exame", onChange: (ev) => setLista("exames", i, { nome: ev.target.value }), style: inp({ ...mini, flex: 2 }) }), xis(() => tirar("exames", i))),
          h("div", { style: { display: "flex", gap: 6, marginTop: 6 } },
            h("input", { value: e.valor, placeholder: "Valor", "aria-label": "Valor", onChange: (ev) => setLista("exames", i, { valor: ev.target.value }), style: inp({ ...mini, flex: 1 }) }),
            h("input", { value: e.unidade, placeholder: "Unidade", "aria-label": "Unidade", onChange: (ev) => setLista("exames", i, { unidade: ev.target.value }), style: inp({ ...mini, flex: 1 }) }),
            h("input", { value: e.referencia, placeholder: "Referência", "aria-label": "Referência", onChange: (ev) => setLista("exames", i, { referencia: ev.target.value }), style: inp({ ...mini, flex: 1.4 }) })),
          h("label", { style: { display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: e.fora ? VERM : CINZA, marginTop: 6, fontWeight: 700 } }, h("input", { type: "checkbox", checked: !!e.fora, onChange: (ev) => setLista("exames", i, { fora: ev.target.checked }) }), "Fora da referência"))),
        mais(() => porNa("exames", { nome: "", valor: "", unidade: "", referencia: "", fora: false }), "+ Resultado")),
      h("div", { style: card({ marginTop: 10 }) },
        h("label", { style: { display: "block" } }, h("span", { style: { ...rot, marginTop: 0 } }, "Liberação para atividade física"), h("select", { value: x.liberacao, onChange: (e) => set("liberacao", e.target.value), style: inp() }, LIBS.map((t) => h("option", { key: t[0], value: t[0] }, t[1])))),
        x.liberacao ? campo("atividades", "Atividades citadas") : null,
        h("span", { style: rot }, "Restrições e cuidados"),
        x.restricoes.map((r, i) => h("div", { key: i, style: { display: "flex", gap: 6, marginBottom: 6 } }, h("input", { value: r, "aria-label": "Restrição", onChange: (e) => setLista("restricoes", i, e.target.value), style: inp(mini) }), xis(() => tirar("restricoes", i)))),
        mais(() => porNa("restricoes", ""), "+ Restrição"),
        h("span", { style: rot }, "Medicamentos"),
        x.medicamentos.map((m, i) => h("div", { key: i, style: { display: "flex", gap: 6, marginBottom: 6 } },
          h("input", { value: m.nome, placeholder: "Nome", "aria-label": "Medicamento", onChange: (e) => setLista("medicamentos", i, { nome: e.target.value }), style: inp({ ...mini, flex: 1.3 }) }),
          h("input", { value: m.dose, placeholder: "Dose", "aria-label": "Dose", onChange: (e) => setLista("medicamentos", i, { dose: e.target.value }), style: inp({ ...mini, flex: 0.8 }) }),
          h("input", { value: m.posologia, placeholder: "Como tomar", "aria-label": "Posologia", onChange: (e) => setLista("medicamentos", i, { posologia: e.target.value }), style: inp({ ...mini, flex: 1.2 }) }),
          xis(() => tirar("medicamentos", i)))),
        mais(() => porNa("medicamentos", { nome: "", dose: "", posologia: "" }), "+ Medicamento"),
        h("label", { style: { display: "block" } }, h("span", { style: rot }, "Conclusão do laudo"), h("textarea", { value: x.conclusao, rows: 2, onChange: (e) => set("conclusao", e.target.value), style: inp({ height: "auto", padding: "8px 10px", resize: "vertical" }) })),
        h("label", { style: { display: "block" } }, h("span", { style: rot }, "Observações"), h("textarea", { value: x.observacoes, rows: 2, onChange: (e) => set("observacoes", e.target.value), style: inp({ height: "auto", padding: "8px 10px", resize: "vertical" }) }))),
      h("div", { style: { display: "flex", gap: 10, alignItems: "flex-start", background: "#FFF7ED", border: "1.5px solid #FED7AA", borderRadius: 14, padding: "10px 12px", marginTop: 12, fontSize: 12.5, color: "#7C2D12", lineHeight: 1.4 } },
        "Ao confirmar, só os dados ficam salvos. O arquivo é apagado e não dá para voltar a ele."),
      erro ? h("div", { style: { fontSize: 13, color: VERM, marginTop: 10, textAlign: "center" } }, erro) : null,
      h("button", { type: "button", disabled: salvando, onClick: () => onConfirmar(limparEdicao(x)), style: btnPri({ marginTop: 12, opacity: salvando ? 0.6 : 1 }) }, salvando ? "Salvando..." : "Confirmar e salvar"),
      h("button", { type: "button", onClick: onDescartar, disabled: salvando, style: btnSec({ width: "100%", marginTop: 8 }) }, "Voltar sem salvar"));
  };
  const limparEdicao = (x) => ({
    ...x,
    titulo: (x.titulo || "").trim() || rotulo(TIPOS, x.tipo),
    exames: x.exames.filter((e) => (e.nome || "").trim() && (e.valor || "").trim()),
    restricoes: x.restricoes.map((r) => (r || "").trim()).filter(Boolean),
    medicamentos: x.medicamentos.filter((m) => (m.nome || "").trim())
  });
  const foiCorrigido = (lido, final) => !!lido && JSON.stringify(limparEdicao(normal(lido))) !== JSON.stringify(final);

  // Escolher arquivo (fotos ou PDF)
  const Escolher = ({ id, rotuloBtn, onArquivos, ocupado, estilo }) => h("label", { htmlFor: id, style: { ...btnPri(), display: "flex", alignItems: "center", justifyContent: "center", gap: 8, opacity: ocupado ? 0.6 : 1, pointerEvents: ocupado ? "none" : "auto", ...estilo || {} } },
    h("svg", { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "#fff", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, h("path", { d: "M4 7h3l2-3h6l2 3h3v13H4z" }), h("circle", { cx: 12, cy: 13, r: 4 })),
    rotuloBtn,
    h("input", { id, type: "file", accept: "image/*,application/pdf", multiple: true, style: { display: "none" }, onChange: (e) => {
      const f = Array.from(e.target.files || []);
      e.target.value = "";
      if (f.length) onArquivos(f);
    } }));

  // Evolução: exames que aparecem em mais de um documento
  const evolucaoDe = (docs) => {
    const m = {};
    docs.forEach((d) => {
      const x = normal(d.dados), dt = x.dataDocumento || String(d.conferidoEm || d.enviadoEm || "").slice(0, 10);
      x.exames.forEach((e) => {
        const k = (e.nome || "").trim().toLowerCase();
        if (!k) return;
        (m[k] = m[k] || { nome: e.nome, pts: [] }).pts.push({ dt, valor: e.valor, unidade: e.unidade, fora: e.fora });
      });
    });
    return Object.keys(m).map((k) => m[k]).filter((g) => g.pts.length > 1).map((g) => ({ ...g, pts: g.pts.sort((a, b) => String(a.dt).localeCompare(String(b.dt))) })).sort((a, b) => a.nome.localeCompare(b.nome));
  };

  // Recusar um envio do aluno, com motivo que ele vê
  const MOTIVOS = ["Foto sem nitidez", "Documento cortado", "Faltam páginas", "Não é um documento de saúde"];
  const Recusa = ({ onEnviar, onCancelar, salvando }) => {
    const [motivo, setMotivo] = useState(MOTIVOS[0]);
    const [livre, setLivre] = useState("");
    const chip = (ativo) => ({ fontSize: 12, padding: "7px 10px", borderRadius: 14, border: ativo ? "none" : "1.5px solid " + BORDA, background: ativo ? LAR : "#fff", color: ativo ? "#fff" : ESC, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" });
    return h("div", { style: { display: "flex", flexDirection: "column", gap: 8, marginTop: 10 } },
      h("div", { style: { fontSize: 12, color: CINZA } }, "Motivo (o aluno vê):"),
      h("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, MOTIVOS.map((m) => h("button", { key: m, type: "button", onClick: () => setMotivo(m), style: chip(motivo === m) }, m)), h("button", { type: "button", onClick: () => setMotivo("outro"), style: chip(motivo === "outro") }, "Outro")),
      motivo === "outro" ? h("input", { value: livre, placeholder: "Escreva o motivo", onChange: (e) => setLivre(e.target.value), style: inp() }) : null,
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } },
        h("button", { type: "button", onClick: onCancelar, style: btnSec() }, "Cancelar"),
        h("button", { type: "button", disabled: salvando, onClick: () => onEnviar(motivo === "outro" ? livre.trim() || "Envie o documento de novo, por favor." : motivo), style: btnPri({ height: 44, fontSize: 14, background: "#DC2626", opacity: salvando ? 0.6 : 1 }) }, salvando ? "Enviando..." : "Enviar recusa")));
  };

  // ---------------- PAINEL DO PROFESSOR (aba Documentos da ficha) ----------------
  const Painel = ({ st, legado, removerLegado }) => {
    const [docs, setDocs] = useState(null);
    const [conf, setConf] = useState(null); // { rec?, legadoId?, arquivos, dados, origem, enviadoEm }
    const [lendo, setLendo] = useState("");
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const [aberto, setAberto] = useState(null);
    const [editando, setEditando] = useState(null);
    const [recusando, setRecusando] = useState(null);
    const recarregar = async () => setDocs(await api.listar(st.id));
    useEffect(() => {
      recarregar();
    }, [st.id]);
    const ler = async (arquivos, extra) => {
      setErro("");
      setLendo(extra.legadoId || "novo");
      try {
        const dados = await api.ler(arquivos);
        setConf({ arquivos, dados, lido: dados, origem: "professor", enviadoEm: new Date().toISOString(), ...extra });
        window.scrollTo(0, 0);
      } catch (e) {
        setErro(e.message || "Não consegui ler o documento.");
      }
      setLendo("");
    };
    const novo = async (files) => {
      try {
        const arquivos = await prepararArquivos(files);
        ler(arquivos, {});
      } catch (e) {
        setErro(e.message);
      }
    };
    const confirmar = async (final) => {
      setSalvando(true);
      setErro("");
      const base = conf.rec || { id: novoId(), origem: conf.origem, enviadoEm: conf.enviadoEm };
      const rec = { id: base.id, origem: base.origem, enviadoEm: base.enviadoEm, status: "conferido", conferidoEm: new Date().toISOString(), corrigido: foiCorrigido(conf.lido || base.lidoIA, final), dados: final };
      const dono = conf.rec ? conf.rec.ownerId : null;
      const ok = await api.salvar(st.id, dono, rec);
      setSalvando(false);
      if (!ok) {
        setErro("Não consegui salvar. Confira a internet e tente de novo.");
        return;
      }
      if (conf.legadoId && removerLegado) removerLegado(conf.legadoId);
      setConf(null);
      recarregar();
    };
    const salvarEdicao = async (d, final) => {
      setSalvando(true);
      const ok = await api.salvar(st.id, d.ownerId, { ...d, dados: final, corrigido: true, editadoEm: new Date().toISOString() });
      setSalvando(false);
      if (ok) {
        setEditando(null);
        recarregar();
      } else setErro("Não consegui salvar.");
    };
    const recusar = async (d, motivo) => {
      setSalvando(true);
      setErro("");
      const rec = { id: d.id, origem: d.origem, enviadoEm: d.enviadoEm, status: "recusado", conferidoEm: new Date().toISOString(), motivo, titulo: normal(d.lidoIA).titulo || "Documento" };
      const ok = await api.salvar(st.id, d.ownerId, rec);
      setSalvando(false);
      if (!ok) {
        setErro("Não consegui salvar a recusa. Tente de novo.");
        return;
      }
      setRecusando(null);
      recarregar();
    };
    const excluir = async (d) => {
      if (!window.confirm("Excluir " + (normal(d.dados).titulo || d.titulo || normal(d.lidoIA).titulo || "este documento") + "? Os dados serão apagados.")) return;
      if (await api.remover(d.id)) recarregar();
      else setErro("Não consegui excluir.");
    };

    if (conf) return h("div", { style: { marginBottom: 18 } },
      h("div", { style: { fontWeight: 800, fontSize: 17, color: ESC, marginBottom: 6 } }, "Conferir documento"),
      h(Conferencia, { arquivos: conf.arquivos, dados: conf.dados, origem: conf.origem, enviadoEm: conf.enviadoEm, salvando, erro, onConfirmar: confirmar, onDescartar: () => {
        setConf(null);
        setErro("");
      } }));
    if (editando) return h("div", { style: { marginBottom: 18 } },
      h("div", { style: { fontWeight: 800, fontSize: 17, color: ESC, marginBottom: 6 } }, "Editar dados"),
      h(Conferencia, { arquivos: [], dados: editando.dados, origem: editando.origem, enviadoEm: editando.enviadoEm, salvando, erro, onConfirmar: (f) => salvarEdicao(editando, f), onDescartar: () => setEditando(null) }));

    const lista = docs || [];
    const pend = lista.filter((d) => d.status === "pendente");
    const conferidos = lista.filter((d) => d.status === "conferido").sort((a, b) => String(normal(b.dados).dataDocumento || b.conferidoEm).localeCompare(String(normal(a.dados).dataDocumento || a.conferidoEm)));
    const antigos = (legado || []).filter((d) => d && d.fileData);
    const recusados = lista.filter((d) => d.status === "recusado").sort((a, b) => String(b.conferidoEm || "").localeCompare(String(a.conferidoEm || "")));
    const alertas = conferidos.map((d) => ({ d, s: situacaoValidade(normal(d.dados).validade) })).filter((x) => x.s && x.s.cor !== VERDE);
    const evol = evolucaoDe(conferidos);

    return h("div", { style: { marginBottom: 18 } },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 } },
        h("div", { style: { fontWeight: 800, fontSize: 17, color: ESC } }, "Documentos de saúde")),
      h(Escolher, { id: "lv-doc-prof-" + st.id, rotuloBtn: lendo === "novo" ? "Lendo o documento..." : "Escanear documento", ocupado: !!lendo, onArquivos: novo }),
      h("div", { style: { fontSize: 12, color: CINZA, textAlign: "center", margin: "6px 0 12px" } }, "Foto (até 6 páginas) ou PDF. O app lê, você confere e o arquivo não fica salvo."),
      erro ? h("div", { style: { fontSize: 13, color: VERM, marginBottom: 10, textAlign: "center" } }, erro) : null,
      alertas.map(({ d, s }) => h("div", { key: "a" + d.id, style: { background: s.fundo, borderRadius: 12, padding: "9px 12px", marginBottom: 8, fontSize: 12.5, color: s.cor, fontWeight: 700 } }, (normal(d.dados).titulo || "Documento") + ": " + s.txt.toLowerCase())),
      pend.map((d) => h("div", { key: d.id, style: card({ border: "1.5px solid #FED7AA", marginBottom: 10 }) },
        h("div", { style: { fontSize: 13, fontWeight: 800, color: LAR_TXT } }, "Enviado pelo aluno · aguardando sua conferência"),
        h("div", { style: { fontSize: 14, fontWeight: 700, color: ESC, marginTop: 4 } }, normal(d.lidoIA).titulo || "Documento"),
        h("div", { style: { fontSize: 12, color: CINZA, marginTop: 2 } }, "Enviado em " + dhBR(d.enviadoEm)),
        h("button", { type: "button", onClick: async () => {
          if (d.lidoIA) {
            setConf({ rec: d, arquivos: d.arquivos || [], dados: d.lidoIA, lido: d.lidoIA, origem: "aluno", enviadoEm: d.enviadoEm });
            window.scrollTo(0, 0);
          } else if ((d.arquivos || []).length) {
            setLendo(d.id);
            try {
              const dados = await api.ler(d.arquivos);
              setConf({ rec: d, arquivos: d.arquivos, dados, lido: dados, origem: "aluno", enviadoEm: d.enviadoEm });
            } catch (e) {
              setErro(e.message);
            }
            setLendo("");
          }
        }, style: btnPri({ height: 44, fontSize: 14, marginTop: 10, display: recusando === d.id ? "none" : "block" }) }, lendo === d.id ? "Lendo..." : "Conferir"),
        recusando === d.id ? h(Recusa, { salvando, onEnviar: (m) => recusar(d, m), onCancelar: () => setRecusando(null) }) : h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginTop: 8 } },
          h("button", { type: "button", onClick: () => setRecusando(d.id), style: btnSec() }, "Recusar"),
          h("button", { type: "button", onClick: () => excluir(d), style: btnSec({ color: VERM }) }, "Excluir")))),
      antigos.length ? h("div", { style: card({ marginBottom: 10, background: "#F8FAFC" }) },
        h("div", { style: { fontSize: 13.5, fontWeight: 800, color: ESC } }, "Anexos antigos (" + antigos.length + ")"),
        h("div", { style: { fontSize: 12, color: CINZA, margin: "2px 0 8px" } }, "Escaneie cada um. Depois do seu OK, o anexo some e ficam só os dados."),
        antigos.map((d, i) => h("div", { key: d.id, style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "8px 0", borderTop: i ? "1px solid #E2E8F0" : "none" } },
          h("div", { style: { minWidth: 0 } }, h("div", { style: { fontSize: 13.5, fontWeight: 700, color: ESC, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, d.label || d.fileName || "Documento"), h("div", { style: { fontSize: 11.5, color: CINZA2 } }, dBR(d.date))),
          h("button", { type: "button", disabled: !!lendo, onClick: () => ler(doLegado(d), { legadoId: d.id, enviadoEm: d.date ? d.date + "T12:00:00" : new Date().toISOString() }), style: { flexShrink: 0, height: 36, padding: "0 14px", borderRadius: 18, border: "1.5px solid " + LAR, background: "#fff", color: LAR_TXT, fontWeight: 700, fontSize: 12.5, cursor: "pointer", fontFamily: "inherit" } }, lendo === d.id ? "Lendo..." : "Escanear")))) : null,
      docs === null ? h("div", { style: { fontSize: 13, color: CINZA2, padding: 8 } }, "Carregando...") : null,
      docs !== null && !conferidos.length && !pend.length && !antigos.length && !recusados.length ? h("div", { style: card({ textAlign: "center", color: CINZA, fontSize: 13 }) }, "Nenhum documento ainda.") : null,
      conferidos.map((d) => {
        const x = normal(d.dados), ab = aberto === d.id;
        return h("div", { key: d.id, style: card({ marginBottom: 10 }) },
          h("button", { type: "button", onClick: () => setAberto(ab ? null : d.id), style: { width: "100%", textAlign: "left", background: "transparent", border: "none", padding: 0, cursor: "pointer", fontFamily: "inherit" } },
            h("div", { style: { display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" } },
              h("div", { style: { minWidth: 0 } },
                h("div", { style: { fontSize: 11, fontWeight: 800, color: LAR_TXT, textTransform: "uppercase", letterSpacing: 0.4 } }, rotulo(TIPOS, x.tipo)),
                h("div", { style: { fontSize: 15, fontWeight: 800, color: ESC, marginTop: 2 } }, x.titulo || "Documento"),
                h("div", { style: { fontSize: 12, color: CINZA, marginTop: 2 } }, [dBR(x.dataDocumento), x.medico ? x.medico + (x.crm ? " · CRM " + x.crm : "") : "", x.especialidade].filter(Boolean).join(" · "))),
              h("span", { style: { fontSize: 18, color: CINZA2, flexShrink: 0 } }, ab ? "−" : "+")),
            h("div", { style: { display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 } },
              h(Selo, { s: situacaoValidade(x.validade) }),
              x.exames.filter((e) => e.fora).length ? h("span", { style: { fontSize: 11.5, fontWeight: 800, color: VERM, background: "#FEE2E2", borderRadius: 99, padding: "3px 9px" } }, x.exames.filter((e) => e.fora).length + " fora da referência") : null,
              x.restricoes.length ? h("span", { style: { fontSize: 11.5, fontWeight: 800, color: AMBAR, background: "#FEF3C7", borderRadius: 99, padding: "3px 9px" } }, x.restricoes.length + (x.restricoes.length === 1 ? " restrição" : " restrições")) : null)),
          ab ? h(React.Fragment, null,
            h(Detalhe, { d }),
            h(Registro, { d }),
            h("div", { style: { display: "flex", gap: 8, marginTop: 10 } },
              h("button", { type: "button", onClick: () => setEditando(d), style: btnSec({ flex: 1 }) }, "Editar dados"),
              h("button", { type: "button", onClick: () => excluir(d), style: btnSec({ flex: 1, color: VERM }) }, "Excluir"))) : null);
      }),
      recusados.length ? h("div", { style: { marginTop: 6, marginBottom: 10 } },
        h("div", { style: { fontSize: 13, fontWeight: 800, color: ESC, margin: "6px 2px 8px" } }, "Recusados"),
        h("div", { style: card({ padding: "2px 14px" }) }, recusados.map((d, i) => h("div", { key: d.id, style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, padding: "9px 0", borderTop: i ? "1px solid #F1F5F9" : "none" } },
          h("div", { style: { minWidth: 0 } },
            h("div", { style: { fontSize: 13.5, fontWeight: 700, color: ESC } }, d.titulo || "Documento"),
            h("div", { style: { fontSize: 11.5, color: CINZA } }, "Enviado em " + dhBR(d.enviadoEm) + " · " + (d.motivo || "recusado"))),
          h("button", { type: "button", onClick: () => excluir(d), style: btnSec({ height: 34, padding: "0 12px", fontSize: 12.5, color: VERM, flexShrink: 0 }) }, "Excluir"))))) : null,
      evol.length ? h("div", { style: { marginTop: 6 } },
        h("div", { style: { fontSize: 13, fontWeight: 800, color: ESC, margin: "6px 2px 8px" } }, "Evolução dos exames"),
        h("div", { style: card({ padding: "4px 14px" }) }, evol.map((g, i) => h("div", { key: g.nome, style: { padding: "9px 0", borderTop: i ? "1px solid #F1F5F9" : "none" } },
          h("div", { style: { fontSize: 13.5, fontWeight: 800, color: ESC, marginBottom: 4 } }, g.nome),
          h("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, g.pts.map((p, k) => h("span", { key: k, style: { fontSize: 12, borderRadius: 8, padding: "4px 8px", background: p.fora ? "#FEE2E2" : "#F1F5F9", color: p.fora ? VERM : ESC } }, (p.dt ? p.dt.slice(5, 7) + "/" + p.dt.slice(2, 4) + ": " : "") , h("b", null, p.valor), p.unidade ? " " + p.unidade : ""))))))) : null);
  };

  // ---------------- APP DO ALUNO ----------------
  const Aluno = ({ studentId, ownerId }) => {
    const [docs, setDocs] = useState(null);
    const [aceite, setAceite] = useState(false);
    const [etapa, setEtapa] = useState("");
    const [erro, setErro] = useState("");
    const [ok, setOk] = useState(false);
    const recarregar = async () => setDocs(await api.listar(studentId));
    useEffect(() => {
      recarregar();
    }, [studentId]);
    const enviar = async (files) => {
      if (!aceite) {
        setErro("Marque a autorização antes de enviar.");
        return;
      }
      setErro("");
      setOk(false);
      try {
        setEtapa("Preparando o arquivo...");
        const arquivos = await prepararArquivos(files);
        setEtapa("Lendo o documento...");
        let lido = null;
        try {
          lido = await api.ler(arquivos);
        } catch (e) {
          lido = null;
        }
        setEtapa("Enviando ao professor...");
        const rec = { id: novoId(), status: "pendente", origem: "aluno", enviadoEm: new Date().toISOString(), arquivos, lidoIA: lido, autorizado: true };
        const salvo = await api.salvar(studentId, ownerId, rec);
        if (!salvo) throw new Error("Não consegui enviar agora. Confira a internet e tente de novo.");
        setOk(true);
        recarregar();
      } catch (e) {
        setErro(e.message || "Não consegui enviar.");
      }
      setEtapa("");
    };
    const lista = (docs || []).slice().sort((a, b) => String(b.enviadoEm || "").localeCompare(String(a.enviadoEm || "")));
    return h("div", { style: { marginBottom: 18 } },
      h("div", { style: { fontWeight: 800, fontSize: 20, color: ESC, marginBottom: 4 } }, "Meus exames e documentos"),
      h("div", { style: { fontSize: 13, color: CINZA, marginBottom: 10, lineHeight: 1.4 } }, "Envie exames, atestados e liberações do seu médico. O professor confere e guarda as informações."),
      h("div", { style: card({ display: "flex", flexDirection: "column", gap: 10 }) },
        h("label", { style: { display: "flex", gap: 10, alignItems: "flex-start", fontSize: 12.5, color: "#334155", lineHeight: 1.4, cursor: "pointer" } },
          h("input", { type: "checkbox", checked: aceite, onChange: (e) => {
            setAceite(e.target.checked);
            setErro("");
          }, style: { marginTop: 2, width: 18, height: 18, flexShrink: 0 } }),
          "Autorizo o envio deste documento de saúde ao meu professor, para uso no meu acompanhamento."),
        h(Escolher, { id: "lv-doc-aluno-" + studentId, rotuloBtn: etapa || "Enviar foto ou PDF", ocupado: !!etapa || !aceite, onArquivos: enviar, estilo: !aceite ? { background: "#CBD5E1" } : null }),
        h("div", { style: { fontSize: 12, color: "#7C2D12", background: "#FFF7ED", borderRadius: 10, padding: "8px 10px", lineHeight: 1.4 } }, "Guarde o documento original com você. O app salva só as informações, não o arquivo."),
        erro ? h("div", { style: { fontSize: 13, color: VERM, textAlign: "center" } }, erro) : null,
        ok ? h("div", { style: { fontSize: 13, color: VERDE, textAlign: "center", fontWeight: 700 } }, "Enviado. O professor vai conferir.") : null),
      lista.length ? h("div", { style: card({ padding: "2px 14px", marginTop: 10 }) }, lista.map((d, i) => {
        const x = normal(d.status === "conferido" ? d.dados : d.lidoIA);
        const recus = d.status === "recusado";
        return h("div", { key: d.id, style: { padding: "10px 0", borderTop: i ? "1px solid #F1F5F9" : "none" } },
          h("div", { style: { display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" } },
            h("div", { style: { minWidth: 0 } },
              h("div", { style: { fontSize: 14, fontWeight: 700, color: ESC } }, (recus ? d.titulo : x.titulo) || "Documento"),
              h("div", { style: { fontSize: 11.5, color: CINZA } }, "Enviado em " + dhBR(d.enviadoEm))),
            h("span", { style: { fontSize: 12, fontWeight: 800, color: recus ? VERM : d.status === "conferido" ? VERDE : LAR_TXT, flexShrink: 0 } }, recus ? "Não aprovado" : d.status === "conferido" ? "Conferido" : "Aguardando")),
          recus ? h("div", { style: { fontSize: 12.5, color: "#7F1D1D", background: "#FEF2F2", borderRadius: 10, padding: "7px 10px", marginTop: 6, lineHeight: 1.4 } }, "Professor: “" + (d.motivo || "Envie de novo, por favor.") + "”. Você pode enviar de novo acima.") : null);
      })) : null);
  };

  window.LongevusDocumentos = { Painel, Aluno, api };
})();
