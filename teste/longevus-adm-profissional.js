/* Longevus ADM: módulos e link de cada profissional */
(function () {
  const { useState, useEffect } = React;
  const h = React.createElement;
  const cx = { background: "#fff", borderRadius: 12, padding: 16, border: "1px solid #e2e8f0", marginBottom: 16 };
  const sugerir = (n) => String(n || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30).replace(/-+$/, "");
  // base do app: não tem chave de desligar
  const FIXOS = [
    ["Periodização", "24 semanas de força e cardio, 15 modelos 50+ prontos, modelos próprios e consultoria para outras idades"],
    ["Programa e biblioteca", "Montagem do treino, biblioteca de exercícios e os treinos prontos que ele criar"],
    ["Alunos, questionários e perfil", "Ficha, saúde e os dados do profissional"],
    ["App do aluno", "Com o nome e o logo do profissional"]
  ];
  const SLUG_OK = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;
  const Cartao = ({ prof, supaUrl, authHeaders }) => {
    const [on, setOn] = useState(null);
    const [slug, setSlug] = useState("");
    const [salvo, setSalvo] = useState("");
    const [msg, setMsg] = useState(null);
    const [indo, setIndo] = useState(false);
    const foto = (m, s) => JSON.stringify([[...m].sort(), s]);
    useEffect(() => {
      let vivo = true;
      setOn(null); setMsg(null);
      (async () => {
        try {
          const r = await fetch(supaUrl + "/rest/v1/profissionais_config?select=slug,modulos&owner_id=eq." + prof.id, { headers: await authHeaders() });
          if (!r.ok) throw new Error();
          const c = (await r.json())[0];
          if (!vivo) return;
          const m = c && Array.isArray(c.modulos) ? c.modulos : LVMarca.PADRAO;
          setOn(m); setSlug(c && c.slug || sugerir(prof.nome && !/@/.test(prof.nome) ? prof.nome : ""));
          setSalvo(c ? foto(m, c.slug || "") : "");
        } catch (e) { if (vivo) setMsg({ erro: true, t: "Não consegui carregar os módulos. Volte e abra de novo." }); }
      })();
      return () => { vivo = false; };
    }, [prof.id]);
    if (prof.id === LVMarca.DONO_ID) return h("div", { style: cx }, h("div", { style: { fontWeight: 800, fontSize: 16 } }, "Módulos"), h("div", { style: { fontSize: 13, color: "#64748b", marginTop: 4 } }, "Este é o seu cadastro de profissional. Ele tem tudo liberado."));
    if (!on) return h("div", { style: cx }, h("div", { style: { fontSize: 13, color: msg ? "#dc2626" : "#64748b" } }, msg ? msg.t : "Carregando módulos..."));
    const mudou = foto(on, slug) !== salvo;
    const igual = (l) => l.length === on.length && l.every((k) => on.includes(k));
    const salvar = async () => {
      if (!SLUG_OK.test(slug)) { setMsg({ erro: true, t: "O link precisa ter de 3 a 30 letras, números ou hífen, sem espaço." }); return; }
      setIndo(true); setMsg(null);
      try {
        const r = await fetch(supaUrl + "/rest/v1/profissionais_config?on_conflict=owner_id", { method: "POST", headers: { ...(await authHeaders()), Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify({ owner_id: prof.id, slug, modulos: on, updated_at: new Date().toISOString() }) });
        if (r.status === 409) throw new Error("Esse link já é de outro profissional. Escolha outro.");
        if (!r.ok) throw new Error("Não foi salvo. Tente de novo.");
        setSalvo(foto(on, slug)); setMsg({ t: "Salvo. Vale na próxima vez que ele abrir o app." });
      } catch (e) { setMsg({ erro: true, t: e.message }); }
      setIndo(false);
    };
    const grupos = [...new Set(LVMarca.MODULOS.map((m) => m.g))];
    const url = LVMarca.linkDe(slug);
    return h("div", { style: cx },
      h("div", { style: { fontWeight: 800, fontSize: 16 } }, "Módulos liberados"),
      h("div", { style: { background: "#f8fafc", borderRadius: 10, padding: 12, margin: "10px 0 14px" } },
        h("div", { style: { fontSize: 12, fontWeight: 700, color: "#15803d", marginBottom: 8 } }, "Incluído para todo profissional"),
        FIXOS.map((f, i) => h("div", { key: f[0], style: { marginTop: i ? 8 : 0 } }, h("div", { style: { fontSize: 14, fontWeight: 700, color: "#0f172a" } }, f[0]), h("div", { style: { fontSize: 12, color: "#64748b", lineHeight: 1.4 } }, f[1])))),
      h("div", { style: { fontSize: 13, color: "#64748b", margin: "0 0 10px" } }, "Escolha um pacote ou ligue um por um:"),
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } }, Object.keys(LVMarca.PACOTES).map((n) => h("button", { key: n, type: "button", "aria-pressed": igual(LVMarca.PACOTES[n]), onClick: () => { setOn(LVMarca.PACOTES[n]); setMsg(null); }, style: { minHeight: 44, borderRadius: 10, border: "1.5px solid " + (igual(LVMarca.PACOTES[n]) ? "#FF5603" : "#e2e8f0"), background: igual(LVMarca.PACOTES[n]) ? "#fff4ee" : "#fff", color: igual(LVMarca.PACOTES[n]) ? "#c2410c" : "#334155", fontSize: 14, fontWeight: 700, cursor: "pointer" } }, n))),
      grupos.map((g) => h("div", { key: g, style: { marginTop: 14 } }, h("div", { style: { fontSize: 12, fontWeight: 700, color: "#64748b", marginBottom: 2 } }, g),
        LVMarca.MODULOS.filter((m) => m.g === g).map((m) => { const v = on.includes(m.k); return h("button", { key: m.k, type: "button", role: "switch", "aria-checked": v, onClick: () => { setOn(v ? on.filter((x) => x !== m.k) : [...on, m.k]); setMsg(null); }, style: { width: "100%", minHeight: 54, display: "flex", alignItems: "center", gap: 12, border: "none", borderBottom: "1px solid #f1f5f9", background: "transparent", padding: "6px 0", textAlign: "left", cursor: "pointer", fontFamily: "inherit" } },
          h("span", { style: { flex: 1, minWidth: 0 } }, h("span", { style: { display: "block", fontSize: 14, fontWeight: 700, color: "#0f172a" } }, m.nome), h("span", { style: { display: "block", fontSize: 12, color: "#64748b" } }, m.desc)),
          h("span", { "aria-hidden": true, style: { width: 44, height: 26, borderRadius: 13, background: v ? "#c2410c" : "#cbd5e1", position: "relative", flexShrink: 0 } }, h("span", { style: { position: "absolute", top: 2, left: v ? 20 : 2, width: 22, height: 22, borderRadius: "50%", background: "#fff" } }))); }))),
      h("label", { htmlFor: "lv-slug", style: { display: "block", fontSize: 12, fontWeight: 700, color: "#64748b", margin: "16px 0 4px" } }, "Link do app para os alunos dele"),
      h("input", { id: "lv-slug", value: slug, placeholder: "ana-silva", autoCapitalize: "none", onChange: (e) => { setSlug(e.target.value.toLowerCase().replace(/\s+/g, "-")); setMsg(null); }, style: { width: "100%", boxSizing: "border-box", height: 44, padding: "0 12px", borderRadius: 8, border: "1.5px solid #e2e8f0", fontSize: 16 } }),
      h("div", { style: { fontSize: 12, color: "#64748b", marginTop: 4, wordBreak: "break-all" } }, slug ? url : "Escreva um nome curto para o link."),
      !mudou && slug ? h("button", { type: "button", onClick: () => { navigator.clipboard.writeText(url).then(() => setMsg({ t: "Link copiado." })).catch(() => setMsg({ erro: true, t: "Não consegui copiar. Segure o dedo no link acima." })); }, style: { marginTop: 10, minHeight: 44, width: "100%", borderRadius: 10, border: "1.5px solid #e2e8f0", background: "#fff", fontSize: 14, fontWeight: 700, color: "#334155", cursor: "pointer" } }, "Copiar link") : null,
      mudou ? h("button", { type: "button", onClick: salvar, disabled: indo, style: { marginTop: 10, minHeight: 48, width: "100%", borderRadius: 10, border: "none", background: "#c2410c", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer", opacity: indo ? 0.7 : 1 } }, indo ? "Salvando..." : "Salvar módulos e link") : null,
      msg ? h("div", { role: "status", style: { fontSize: 13, marginTop: 8, color: msg.erro ? "#dc2626" : "#15803d", fontWeight: 600 } }, msg.t) : null);
  };
  window.LongevusAdmProf = { Cartao };
})();
