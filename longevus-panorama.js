// Longevus · Agenda: panorama da semana (lotação por período e horários livres)
(function () {
  const useState=(...a)=>React.useState(...a), useEffect=(...a)=>React.useEffect(...a);
  const h = React.createElement;
  const LAR = "#FF5603", ESC = "#0F172A", CINZA = "#64748B";
  const CANCEL = ["cancelada_professor", "cancelada_aluno_prazo", "cancelada_aluno_sem_prazo"];
  const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const DIAS_LONGO = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const PERIODOS = [{ k: "manha", rot: "Manhã", de: 0, ate: 12 }, { k: "tarde", rot: "Tarde", de: 12, ate: 18 }, { k: "noite", rot: "Noite", de: 18, ate: 24 }];
  const PADRAO = { semana: { de: 6, ate: 21 }, sabado: { ativo: true, de: 7, ate: 13 }, bloqueios: [] };
  const CHAVE = "lv_agenda_config";

  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const lerLocal = () => {
    try {
      const v = JSON.parse(localStorage.getItem(CHAVE) || "null");
      return v && v.semana ? v : null;
    } catch (e) {
      return null;
    }
  };
  const gravarLocal = (c) => {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(c));
    } catch (e) {
    }
  };
  const api = {
    async cab() {
      const hd = await DB.authHeaders();
      return { apikey: hd.apikey, Authorization: hd.Authorization, "Content-Type": "application/json" };
    },
    async uid() {
      try {
        const r = await window.__LV_SUPA.auth.getSession();
        return r && r.data && r.data.session && r.data.session.user && r.data.session.user.id || null;
      } catch (e) {
        return null;
      }
    },
    async carregar() {
      try {
        const id = await this.uid();
        if (!id) return null;
        const r = await fetch(SUPA_URL + "/rest/v1/professionals?select=agenda_config&id=eq." + id, { headers: await this.cab() });
        const rows = r.ok ? await r.json() : [];
        return rows[0] && rows[0].agenda_config || null;
      } catch (e) {
        return null;
      }
    },
    async salvar(c) {
      const id = await this.uid();
      if (!id) return false;
      const r = await fetch(SUPA_URL + "/rest/v1/professionals?id=eq." + id, { method: "PATCH", headers: { ...await this.cab(), Prefer: "return=representation" }, body: JSON.stringify({ agenda_config: c }) });
      const rows = r.ok ? await r.json() : [];
      return rows.length > 0;
    }
  };

  // Horas de atendimento de um dia da semana (0 = domingo)
  const horasDoDia = (cfg, dow) => {
    let de, ate;
    if (dow === 0) return [];
    if (dow === 6) {
      if (!cfg.sabado || !cfg.sabado.ativo) return [];
      de = cfg.sabado.de;
      ate = cfg.sabado.ate;
    } else {
      de = cfg.semana.de;
      ate = cfg.semana.ate;
    }
    const bl = cfg.bloqueios || [];
    const out = [];
    for (let x = de; x < ate; x++) if (bl.indexOf(x) < 0) out.push(x);
    return out;
  };
  const corDe = (n, cap) => {
    if (!cap) return ["#F8FAFC", "#CBD5E1"];
    const pc = n / cap;
    return pc === 0 ? ["#F1F5F9", CINZA] : pc <= 0.4 ? ["#FFE4D4", "#9A3412"] : pc <= 0.75 ? ["#FFA071", "#431407"] : ["#C2410C", "#FFFFFF"];
  };

  const Panorama = ({ weekDates, agendaEntries, students, leads, nav, onAgendar }) => {
    const [cfg, setCfg] = useState(() => lerLocal() || PADRAO);
    const [sel, setSel] = useState(null);
    const [enviar, setEnviar] = useState(false);
    const [ajustar, setAjustar] = useState(false);
    useEffect(() => {
      let vivo = true;
      api.carregar().then((c) => {
        if (vivo && c && c.semana) {
          setCfg(c);
          gravarLocal(c);
        }
      });
      return () => {
        vivo = false;
      };
    }, []);
    const dias = (weekDates || []).slice(1, 7).map((d) => ({ d, iso: iso(d), dow: d.getDay() }));
    const nomeDe = (e) => {
      const st = (students || []).find((s) => s.id === e.studentId);
      if (st) return String(st.name || "").trim().split(/\s+/)[0];
      const ld = (leads || []).find((l) => l.id === e.leadId);
      return ld ? String(ld.name || "").trim().split(/\s+/)[0] + " (experimental)" : "Aluno";
    };
    // ocupação: dia -> hora -> [nomes]
    const ocup = {};
    (agendaEntries || []).forEach((e) => {
      if (!e || !e.date || CANCEL.indexOf(e.status) >= 0) return;
      const hr = parseInt(String(e.time || "").slice(0, 2), 10);
      if (isNaN(hr)) return;
      const dd = ocup[e.date] = ocup[e.date] || {};
      const nm = nomeDe(e);
      dd[hr] = dd[hr] || [];
      if (dd[hr].indexOf(nm) < 0) dd[hr].push(nm);
    });
    const hoje = iso(new Date());
    const grade = PERIODOS.map((p) => ({ p, cels: dias.map((x) => {
      const hs = horasDoDia(cfg, x.dow).filter((hr) => hr >= p.de && hr < p.ate);
      const o = ocup[x.iso] || {};
      const usados = hs.filter((hr) => o[hr]);
      const extras = Object.keys(o).map(Number).filter((hr) => hr >= p.de && hr < p.ate && hs.indexOf(hr) < 0);
      return { x, hs, n: usados.length + extras.length, cap: hs.length, extras };
    }) }));
    let tot = 0, ocupados = 0;
    grade.forEach((g) => g.cels.forEach((c) => {
      tot += c.cap;
      ocupados += Math.min(c.n, c.cap);
    }));
    const livres = Math.max(0, tot - ocupados);
    const pct = tot ? Math.round(ocupados / tot * 100) : 0;
    const selCel = sel ? grade[sel.p] && grade[sel.p].cels[sel.d] : null;

    const card = { background: "#fff", border: "1px solid #E2E8F0", borderRadius: 16, padding: "14px 12px", marginBottom: 12 };
    const stat = (v, rot, cor) => h("div", { style: { background: "#fff", border: "1px solid #E2E8F0", borderRadius: 14, padding: "11px 10px" } }, h("div", { style: { fontSize: 21, fontWeight: 800, color: cor || ESC } }, v), h("div", { style: { fontSize: 11.5, color: CINZA, fontWeight: 600 } }, rot));

    // horas do período selecionado
    let detalhe = null;
    if (selCel) {
      const o = ocup[selCel.x.iso] || {};
      const horas = selCel.hs.concat(selCel.extras).sort((a, b) => a - b);
      const passado = selCel.x.iso < hoje;
      const nLiv = selCel.hs.filter((hr) => !o[hr]).length;
      detalhe = h("div", { style: { ...card, border: "1.5px solid #FFD2BC", padding: "14px 14px 6px" } },
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline" } },
          h("div", { style: { fontSize: 15, fontWeight: 800 } }, DIAS_LONGO[selCel.x.dow] + " " + selCel.x.d.getDate() + " · " + grade[sel.p].p.rot),
          h("div", { style: { fontSize: 12, fontWeight: 700, color: "#C2410C" } }, selCel.cap ? nLiv + (nLiv === 1 ? " livre" : " livres") : "")),
        !horas.length ? h("div", { style: { fontSize: 13, color: CINZA, padding: "10px 0" } }, "Você não atende nesse período.") : null,
        horas.map((hr) => h("div", { key: hr, style: { display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderTop: "1px solid #F1F5F9" } },
          h("div", { style: { width: 46, fontSize: 13, fontWeight: 700, color: "#475569" } }, hr + ":00"),
          o[hr] ? h("div", { style: { flex: 1, fontSize: 13.5, fontWeight: 600 } }, o[hr].join(" e ") + (o[hr].length > 1 ? " · dupla" : "")) : h("div", { style: { flex: 1, fontSize: 13.5, fontWeight: 700, color: "#15803D" } }, "Livre"),
          !o[hr] && !passado && onAgendar ? h("button", { type: "button", onClick: () => onAgendar(selCel.x.iso, String(hr).padStart(2, "0") + ":00"), style: { border: "none", background: "none", color: "#C2410C", fontWeight: 700, fontSize: 12.5, cursor: "pointer", padding: "6px 0" } }, "Agendar ›") : null)));
    }

    return h("div", null,
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginBottom: 12 } },
        stat(ocupados, "horários ocupados"), stat(livres, "horários livres", "#15803D"), stat(pct + "%", "de lotação", "#C2410C")),
      h("div", { style: card },
        h("div", { style: { display: "grid", gridTemplateColumns: "60px repeat(6, minmax(0, 1fr))", gap: 5, alignItems: "center" } },
          h("div", null),
          dias.map((x) => h("div", { key: x.iso, style: { textAlign: "center", fontSize: 12, fontWeight: 700, color: x.iso === hoje ? "#C2410C" : "#475569" } }, DIAS[x.dow], h("div", { style: { fontSize: 10.5, fontWeight: 500, color: CINZA } }, x.d.getDate()))),
          grade.map((g, pi) => [
            h("div", { key: "r" + pi, style: { fontSize: 12, fontWeight: 700, lineHeight: 1.2 } }, g.p.rot),
            g.cels.map((c, di) => {
              const [bg, fg] = !c.cap && c.n ? ["#FFE4D4", "#9A3412"] : corDe(c.n, c.cap);
              const on = sel && sel.p === pi && sel.d === di;
              return h("button", { key: pi + "-" + di, type: "button", onClick: () => setSel(on ? null : { p: pi, d: di }), "aria-label": DIAS_LONGO[c.x.dow] + " " + g.p.rot + ": " + c.n + " de " + c.cap, style: { height: 46, borderRadius: 10, border: on ? "2.5px solid " + ESC : "1px solid " + (c.n ? bg : "#E2E8F0"), background: bg, color: fg, fontSize: 12.5, fontWeight: 800, cursor: "pointer", padding: 0, fontFamily: "inherit" } }, c.cap ? c.n + "/" + c.cap : c.n ? "+" + c.n : "—");
            })
          ])),
        h("div", { style: { display: "flex", alignItems: "center", gap: 12, marginTop: 12, fontSize: 11, color: CINZA, flexWrap: "wrap" } },
          [["#F1F5F9", "Livre"], ["#FFE4D4", "Até 40%"], ["#FFA071", "Até 75%"], ["#C2410C", "Cheio"]].map(([c, t]) => h("span", { key: t, style: { display: "flex", alignItems: "center", gap: 5 } }, h("span", { style: { width: 12, height: 12, borderRadius: 4, background: c, border: "1px solid #E2E8F0" } }), t)),
          h("span", null, "· toque num período"))),
      detalhe,
      h("div", { style: { display: "flex", gap: 8, marginBottom: 12 } },
        h("button", { type: "button", onClick: () => setEnviar(true), style: { flex: 1.5, height: 46, border: "none", background: LAR, color: "#fff", borderRadius: 12, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, "Enviar horários livres"),
        h("button", { type: "button", onClick: () => setAjustar(true), style: { flex: 1, height: 46, border: "1.5px solid #E2E8F0", background: "#fff", color: ESC, borderRadius: 12, fontSize: 13.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, "Meus horários")),
      enviar ? h(EnviarLivres, { dias, cfg, ocup, hoje, onClose: () => setEnviar(false) }) : null,
      ajustar ? h(Ajustes, { cfg, onClose: () => setAjustar(false), onSalvo: (c) => {
        setCfg(c);
        gravarLocal(c);
        setAjustar(false);
      } }) : null);
  };

  const EnviarLivres = ({ dias, cfg, ocup, hoje, onClose }) => {
    const [per, setPer] = useState("todos");
    const [copiado, setCopiado] = useState(false);
    const lista = dias.filter((x) => x.iso >= hoje).map((x) => {
      const o = ocup[x.iso] || {};
      const hs = horasDoDia(cfg, x.dow).filter((hr) => !o[hr]).filter((hr) => per === "todos" || PERIODOS.find((p) => p.k === per && hr >= p.de && hr < p.ate));
      return { x, hs };
    });
    const rotPer = { todos: "", manha: " de manhã", tarde: " à tarde", noite: " à noite" }[per];
    const msg = "Oi! Estes são meus horários livres" + rotPer + " nesta semana:\n" + lista.filter((l) => l.hs.length).map((l) => DIAS[l.x.dow] + " " + l.x.d.getDate() + ": " + l.hs.map((hr) => hr + "h").join(", ")).join("\n") + "\nQual fica melhor para você?";
    const copiar = async () => {
      try {
        await navigator.clipboard.writeText(msg);
        setCopiado(true);
      } catch (e) {
        window.prompt("Copie a mensagem:", msg);
      }
    };
    const filtro = (k, rot) => h("button", { key: k, type: "button", onClick: () => setPer(k), style: { flex: 1, height: 40, borderRadius: 99, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", border: per === k ? "none" : "1px solid #E2E8F0", background: per === k ? ESC : "#fff", color: per === k ? "#fff" : "#475569" } }, rot);
    return h(Modal, { title: "Horários livres", onClose },
      h("div", { style: { display: "flex", gap: 6, marginBottom: 12 } }, filtro("todos", "Todos"), filtro("manha", "Manhã"), filtro("tarde", "Tarde"), filtro("noite", "Noite")),
      lista.map((l) => h("div", { key: l.x.iso, style: { padding: "9px 0", borderTop: "1px solid #F1F5F9" } },
        h("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 6 } }, h("span", { style: { fontSize: 13.5, fontWeight: 800 } }, DIAS_LONGO[l.x.dow] + " " + l.x.d.getDate()), h("span", { style: { fontSize: 12, fontWeight: 700, color: "#15803D" } }, l.hs.length + (l.hs.length === 1 ? " livre" : " livres"))),
        h("div", { style: { display: "flex", flexWrap: "wrap", gap: 5 } }, l.hs.length ? l.hs.map((hr) => h("span", { key: hr, style: { fontSize: 12.5, fontWeight: 700, padding: "5px 9px", borderRadius: 8, background: "#ECFDF5", color: "#166534" } }, hr + "h")) : h("span", { style: { fontSize: 12.5, color: CINZA } }, "Sem horário livre")))),
      h("div", { style: { fontSize: 12, fontWeight: 800, letterSpacing: "0.06em", color: CINZA, margin: "14px 0 6px" } }, "MENSAGEM PRONTA"),
      h("div", { style: { fontSize: 13, lineHeight: 1.5, color: "#334155", whiteSpace: "pre-line", background: "#F8FAFC", borderRadius: 10, padding: "10px 12px" } }, msg),
      h("div", { style: { display: "flex", gap: 8, marginTop: 10 } },
        h("button", { type: "button", onClick: copiar, style: { flex: 1, height: 46, border: "1.5px solid #E2E8F0", background: "#fff", borderRadius: 12, fontSize: 14, fontWeight: 700, color: ESC, cursor: "pointer", fontFamily: "inherit" } }, copiado ? "Copiado ✓" : "Copiar"),
        h("a", { href: "https://wa.me/?text=" + encodeURIComponent(msg), target: "_blank", rel: "noopener noreferrer", style: { flex: 1.4, height: 46, display: "flex", alignItems: "center", justifyContent: "center", background: LAR, borderRadius: 12, fontSize: 14, fontWeight: 700, color: "#fff", textDecoration: "none" } }, "Enviar no WhatsApp")));
  };

  const Ajustes = ({ cfg, onClose, onSalvo }) => {
    const [c, setC] = useState(() => JSON.parse(JSON.stringify(cfg)));
    const [salvando, setSalvando] = useState(false);
    const horas = [];
    for (let x = 5; x <= 23; x++) horas.push(x);
    const sel = (val, onChange) => h("select", { value: val, onChange: (e) => onChange(Number(e.target.value)), style: { width: "100%", border: "1.5px solid #E2E8F0", borderRadius: 10, padding: "9px 10px", fontSize: 14, fontFamily: "inherit", background: "#fff" } }, horas.map((x) => h("option", { key: x, value: x }, x + "h")));
    const rot = { fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 5 };
    const bl = c.bloqueios || [];
    const salvar = async () => {
      if (c.semana.ate <= c.semana.de || c.sabado.ativo && c.sabado.ate <= c.sabado.de) {
        alert("O horário de término precisa ser depois do início.");
        return;
      }
      setSalvando(true);
      const ok = await api.salvar(c);
      setSalvando(false);
      if (!ok) alert("Salvei só neste aparelho. Não consegui salvar na sua conta agora.");
      onSalvo(c);
    };
    return h(Modal, { title: "Meus horários de atendimento", onClose },
      h("div", { style: { fontSize: 13, fontWeight: 800, marginBottom: 8 } }, "Segunda a sexta"),
      h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 } },
        h("div", null, h("div", { style: rot }, "Começo"), sel(c.semana.de, (v) => setC({ ...c, semana: { ...c.semana, de: v } }))),
        h("div", null, h("div", { style: rot }, "Último horário termina"), sel(c.semana.ate, (v) => setC({ ...c, semana: { ...c.semana, ate: v } })))),
      h("label", { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 800, marginBottom: 8, cursor: "pointer" } },
        h("input", { type: "checkbox", checked: !!c.sabado.ativo, onChange: (e) => setC({ ...c, sabado: { ...c.sabado, ativo: e.target.checked } }) }), "Atendo aos sábados"),
      c.sabado.ativo ? h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 } },
        h("div", null, h("div", { style: rot }, "Começo"), sel(c.sabado.de, (v) => setC({ ...c, sabado: { ...c.sabado, de: v } }))),
        h("div", null, h("div", { style: rot }, "Último horário termina"), sel(c.sabado.ate, (v) => setC({ ...c, sabado: { ...c.sabado, ate: v } })))) : null,
      h("div", { style: { fontSize: 13, fontWeight: 800, marginBottom: 4 } }, "Horários bloqueados"),
      h("div", { style: { fontSize: 12, color: CINZA, marginBottom: 8 } }, "Almoço, deslocamento ou outro compromisso fixo. Não contam como vaga."),
      h("div", { style: { display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 } }, horas.slice(0, -1).map((x) => {
        const on = bl.indexOf(x) >= 0;
        return h("button", { key: x, type: "button", onClick: () => setC({ ...c, bloqueios: on ? bl.filter((y) => y !== x) : bl.concat([x]).sort((a, b) => a - b) }), style: { minWidth: 48, height: 38, borderRadius: 9, fontSize: 12.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", border: on ? "none" : "1px solid #E2E8F0", background: on ? "#334155" : "#fff", color: on ? "#fff" : "#475569" } }, x + "h");
      })),
      h("div", { style: { fontSize: 12, color: CINZA, marginBottom: 12 } }, "Cada horário de 1 hora é uma vaga. Dupla ocupa um horário só."),
      h(Btn, { full: true, onClick: salvar, disabled: salvando }, salvando ? "Salvando..." : "Salvar"));
  };

  window.LongevusPanorama = { Panorama };
})();
