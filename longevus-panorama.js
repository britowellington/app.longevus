// Longevus · Agenda: panorama da semana (lotação por período e horários livres)
(function () {
  const useState=(...a)=>React.useState(...a), useEffect=(...a)=>React.useEffect(...a);
  const h = React.createElement;
  const LAR = "#FF5603", ESC = "#0F172A", CINZA = "#64748B";
  const CANCEL = ["cancelada_professor", "cancelada_aluno_prazo", "cancelada_aluno_sem_prazo"];
  const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const DIAS_LONGO = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const PERIODOS = [{ k: "manha", rot: "Manhã" }, { k: "tarde", rot: "Tarde" }, { k: "noite", rot: "Noite" }];
  const PADRAO = {
    v: 2,
    semana: { manha: { ativo: true, de: "06:00", ate: "12:00" }, tarde: { ativo: true, de: "13:00", ate: "18:00" }, noite: { ativo: true, de: "18:00", ate: "21:00" }, pausas: [] },
    sabado: { manha: { ativo: true, de: "07:00", ate: "13:00" }, tarde: { ativo: false, de: "13:00", ate: "18:00" }, noite: { ativo: false, de: "18:00", ate: "21:00" }, pausas: [] }
  };
  const min = (t) => {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(t || ""));
    return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
  };
  const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  const curto = (m) => Math.floor(m / 60) + "h" + (m % 60 ? String(m % 60).padStart(2, "0") : "");
  // Converte a configuração antiga (horário único + bloqueios por hora)
  const normalizar = (c) => {
    if (!c) return PADRAO;
    if (c.v === 2) return c;
    const g = (de, ate, ativo) => {
      const r = { ativo: !!ativo, pausas: (c.bloqueios || []).map((x) => ({ de: hhmm(x * 60), ate: hhmm(x * 60 + 60) })) };
      const faixa = (a, b) => ({ ativo: !!ativo && Math.max(de, a) < Math.min(ate, b), de: hhmm(Math.max(de, a) * 60), ate: hhmm(Math.min(ate, b) * 60) });
      r.manha = faixa(0, 12);
      r.tarde = faixa(12, 18);
      r.noite = faixa(18, 24);
      return r;
    };
    return { v: 2, semana: g(c.semana.de, c.semana.ate, true), sabado: g(c.sabado.de, c.sabado.ate, c.sabado.ativo) };
  };
  const CHAVE = "lv_agenda_config";

  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const lerLocal = () => {
    try {
      const v = JSON.parse(localStorage.getItem(CHAVE) || "null");
      return v && v.semana ? normalizar(v) : null;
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

  // Vagas (início em minutos) de um período num dia da semana (0 = domingo): blocos de 1 hora
  const vagas = (cfg, dow, pk) => {
    if (dow === 0) return [];
    const g = dow === 6 ? cfg.sabado : cfg.semana;
    const p = g && g[pk];
    if (!p || !p.ativo) return [];
    const a = min(p.de), b = min(p.ate);
    if (isNaN(a) || isNaN(b)) return [];
    const pausas = (g.pausas || []).map((x) => [min(x.de), min(x.ate)]).filter((x) => !isNaN(x[0]) && !isNaN(x[1]) && x[1] > x[0]);
    const out = [];
    for (let t = a; t + 60 <= b; t += 60) if (!pausas.some(([pa, pb]) => t < pb && t + 60 > pa)) out.push(t);
    return out;
  };
  // Livres reais de um período num dia: começa no início do período e pula aulas e pausas
  const livresDe = (cfg, dow, pk, aulas) => {
    if (dow === 0) return [];
    const g = dow === 6 ? cfg.sabado : cfg.semana;
    const p = g && g[pk];
    if (!p || !p.ativo) return [];
    const a = min(p.de), b = min(p.ate);
    if (isNaN(a) || isNaN(b)) return [];
    const blocos = (g.pausas || []).map((x) => [min(x.de), min(x.ate)]).filter((x) => !isNaN(x[0]) && !isNaN(x[1]) && x[1] > x[0]).concat(aulas.map((m) => [m, m + 60]));
    const out = [];
    let t = a;
    while (t + 60 <= b) {
      const bate = blocos.filter(([x, y]) => t < y && t + 60 > x);
      if (!bate.length) {
        out.push(t);
        t += 60;
      } else t = Math.max.apply(null, bate.map((x) => x[1]));
    }
    return out;
  };
  // Em qual período cai um horário fora das vagas
  const periodoDe = (cfg, dow, m) => {
    const g = dow === 6 ? cfg.sabado : cfg.semana;
    for (const p of PERIODOS) {
      const x = g && g[p.k];
      if (x && x.ativo && m >= min(x.de) && m < min(x.ate)) return p.k;
    }
    return m < 720 ? "manha" : m < 1080 ? "tarde" : "noite";
  };
  const corDe = (n, cap) => {
    if (!cap) return ["#F8FAFC", "#CBD5E1"];
    const pc = n / cap;
    return pc === 0 ? ["#F1F5F9", CINZA] : pc <= 0.4 ? ["#FFE4D4", "#9A3412"] : pc <= 0.75 ? ["#FFA071", "#431407"] : ["#C2410C", "#FFFFFF"];
  };

  const Panorama = ({ weekDates, agendaEntries, students, leads, nav, onAgendar }) => {
    const [cfg, setCfg] = useState(() => lerLocal() || PADRAO);
    const [aba, setAba] = useState("grade");
    const [per, setPer] = useState("todos");
    const [ajustar, setAjustar] = useState(false);
    useEffect(() => {
      let vivo = true;
      api.carregar().then((c) => {
        if (vivo && c && c.semana) {
          const n = normalizar(c);
          setCfg(n);
          gravarLocal(n);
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
    // compromissos por dia: [{ m, nome }]
    const comp = {};
    (agendaEntries || []).forEach((e) => {
      if (!e || !e.date || CANCEL.indexOf(e.status) >= 0) return;
      const m = min(e.time);
      if (isNaN(m)) return;
      (comp[e.date] = comp[e.date] || []).push({ m, nome: nomeDe(e) });
    });
    // monta as vagas de um dia/período com quem ocupa cada uma
    const montar = (x, pk) => {
      const g = x.dow === 6 ? cfg.sabado : cfg.semana;
      const per = g && g[pk];
      const dentroDoPeriodo = (m) => per && per.ativo && m >= min(per.de) && m < min(per.ate);
      const porHora = {};
      (comp[x.iso] || []).forEach((c) => {
        if (periodoDe(cfg, x.dow, c.m) !== pk) return;
        const o = porHora[c.m] = porHora[c.m] || [];
        if (o.indexOf(c.nome) < 0) o.push(c.nome);
      });
      const todas = Object.keys(porHora).map(Number).sort((a, b) => a - b);
      const aulas = todas.filter(dentroDoPeriodo).map((m) => ({ m, nomes: porHora[m] }));
      const fora = todas.filter((m) => !dentroDoPeriodo(m)).map((m) => ({ m, nomes: porHora[m] }));
      const livres = livresDe(cfg, x.dow, pk, (comp[x.iso] || []).map((c) => c.m));
      return { aulas, fora, livres };
    };
    const hoje = iso(new Date());
    const grade = PERIODOS.map((p) => ({ p, cels: dias.map((x) => {
      const { aulas, fora, livres } = montar(x, p.k);
      return { x, aulas, fora, livres, n: aulas.length, cap: aulas.length + livres.length };
    }) }));
    let tot = 0, ocupados = 0;
    grade.forEach((g) => g.cels.forEach((c) => {
      tot += c.cap;
      ocupados += c.n;
    }));
    const livres = tot - ocupados;
    const pct = tot ? Math.round(ocupados / tot * 100) : 0;
    const stat = (v, rot, cor) => h("div", { style: { background: "#fff", border: "1px solid #E2E8F0", borderRadius: 14, padding: "11px 10px" } }, h("div", { style: { fontSize: 21, fontWeight: 800, color: cor || ESC } }, v), h("div", { style: { fontSize: 11.5, color: CINZA, fontWeight: 600 } }, rot));
    const seg = (k, rot) => h("button", { key: k, type: "button", onClick: () => setAba(k), style: { flex: 1, height: 40, border: "none", borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", background: aba === k ? ESC : "transparent", color: aba === k ? "#fff" : "#475569" } }, rot);
    const chip = (k, rot) => h("button", { key: k, type: "button", onClick: () => setPer(k), style: { flex: 1, height: 38, borderRadius: 99, fontSize: 12.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", border: per === k ? "none" : "1px solid #E2E8F0", background: per === k ? ESC : "#fff", color: per === k ? "#fff" : "#475569" } }, rot);

    // Grade em meias horas: cada aula de 1 hora ocupa os dois meios onde cai (14:30 a 15:30, por exemplo)
    const MEIO = 30, ALT = 22, DUR = 60;
    const COLS = "40px repeat(6, minmax(0, 1fr))";
    const blocos = PERIODOS.filter((p) => per === "todos" || p.k === per).map((p) => {
      const cels = grade[PERIODOS.indexOf(p)].cels;
      let ini = Infinity, fim = -Infinity;
      cels.forEach((c) => {
        const g = c.x.dow === 6 ? cfg.sabado : cfg.semana;
        const x = g && g[p.k];
        if (c.x.dow !== 0 && x && x.ativo && !isNaN(min(x.de)) && !isNaN(min(x.ate))) {
          ini = Math.min(ini, min(x.de));
          fim = Math.max(fim, min(x.ate));
        }
        c.aulas.concat(c.fora).forEach((v) => {
          ini = Math.min(ini, v.m);
          fim = Math.max(fim, v.m + DUR);
        });
      });
      if (!isFinite(ini) || fim <= ini) return null;
      ini = Math.floor(ini / MEIO) * MEIO;
      fim = Math.ceil(fim / MEIO) * MEIO;
      return { p, cels, ini, n: (fim - ini) / MEIO };
    }).filter(Boolean);
    // Meia hora livre: dentro do período, fora das pausas e sem aula
    const meioLivre = (c, pk, t) => {
      if (c.x.dow === 0) return false;
      const g = c.x.dow === 6 ? cfg.sabado : cfg.semana;
      const x = g && g[pk];
      if (!x || !x.ativo || t < min(x.de) || t + MEIO > min(x.ate)) return false;
      if ((g.pausas || []).some((pa) => t < min(pa.ate) && t + MEIO > min(pa.de))) return false;
      return !(comp[c.x.iso] || []).some((a) => t < a.m + DUR && t + MEIO > a.m);
    };
    const traco = (t) => t % 60 ? "1px dashed #E8EDF3" : "1px solid #E2E8F0";
    const caixaTxt = { display: "block", maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
    const blocoView = (b) => {
      const itens = [];
      for (let r = 0; r < b.n; r++) {
        const t = b.ini + r * MEIO;
        itens.push(h("div", { key: "t" + r, style: { gridColumn: 1, gridRow: r + 1, borderTop: traco(t), fontSize: 10.5, lineHeight: "13px", paddingTop: 1, fontWeight: t % 60 ? 600 : 700, color: t % 60 ? "#94A3B8" : CINZA } }, hhmm(t)));
        b.cels.forEach((c, di) => {
          const livre = meioLivre(c, b.p.k, t) && c.x.iso >= hoje;
          itens.push(h("div", { key: "f" + r + "-" + di, style: { gridColumn: di + 2, gridRow: r + 1, borderTop: traco(t), background: livre ? "#F0FAF4" : "#F8FAFC" } }));
        });
      }
      const linhaDe = (m) => Math.floor((m - b.ini) / MEIO);
      b.cels.forEach((c, di) => {
        c.livres.forEach((t) => {
          const r = linhaDe(t);
          if (r < 0 || r >= b.n) return;
          const passado = c.x.iso < hoje;
          itens.push(h("button", { key: "l" + di + "-" + t, type: "button", disabled: passado || !onAgendar, onClick: () => onAgendar && onAgendar(c.x.iso, hhmm(t)), "aria-label": "Agendar " + hhmm(t), style: { gridColumn: di + 2, gridRow: r + 1 + " / span " + Math.min(2, b.n - r), margin: "2px 1px", borderRadius: 8, background: passado ? "#F8FAFC" : "#ECFDF5", border: "1px dashed " + (passado ? "#E2E8F0" : "#86EFAC"), color: passado ? "#CBD5E1" : "#166534", fontSize: 10, fontWeight: 600, fontFamily: "inherit", padding: 0, cursor: passado ? "default" : "pointer", zIndex: 1 } }, "livre"));
        });
        c.aulas.map((v) => [v, false]).concat(c.fora.map((v) => [v, true])).forEach(([v, fora]) => {
          const r = Math.max(0, linhaDe(v.m));
          const span = Math.max(1, Math.min(Math.ceil((v.m + DUR - b.ini) / MEIO) - r, b.n - r));
          itens.push(h("div", { key: "a" + di + "-" + v.m, style: { gridColumn: di + 2, gridRow: r + 1 + " / span " + span, margin: "2px 1px", borderRadius: 8, background: fora ? "#FFF7ED" : "#FFE4D4", border: fora ? "1px dashed #FDBA74" : "none", color: "#7C2D12", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", fontSize: 10, lineHeight: 1.2, padding: "2px 3px", overflow: "hidden", boxSizing: "border-box", zIndex: 2 } },
            v.nomes.map((nm, i) => h("span", { key: i, style: { ...caixaTxt, fontWeight: 700 } }, nm)),
            v.nomes.length === 1 && span >= 2 ? h("span", { style: { ...caixaTxt, fontSize: 9.5, fontWeight: 600, color: "#9A3412" } }, hhmm(v.m) + "–" + hhmm(v.m + DUR)) : null));
        });
      });
      return h("div", { key: b.p.k },
        h("div", { style: { fontSize: 11, fontWeight: 800, letterSpacing: "0.06em", color: CINZA, padding: "10px 2px 6px" } }, b.p.rot.toUpperCase()),
        h("div", { style: { display: "grid", gridTemplateColumns: COLS, gridAutoRows: ALT + "px", columnGap: 3 } }, itens));
    };
    const gradeView = h("div", null,
      h("div", { style: { display: "flex", gap: 6, marginBottom: 10 } }, chip("todos", "Todos"), chip("manha", "Manhã"), chip("tarde", "Tarde"), chip("noite", "Noite")),
      h("div", { style: { background: "#fff", border: "1px solid #E2E8F0", borderRadius: 16, padding: "10px 8px", marginBottom: 8 } },
        h("div", { style: { display: "grid", gridTemplateColumns: COLS, columnGap: 3 } },
          h("div", null),
          dias.map((x) => h("div", { key: x.iso, style: { textAlign: "center", fontSize: 11.5, fontWeight: 800, color: x.iso === hoje ? "#C2410C" : "#475569" } }, DIAS[x.dow] + " " + x.d.getDate()))),
        !blocos.length ? h("div", { style: { fontSize: 13, color: CINZA, padding: "14px 4px" } }, "Nenhum horário configurado nesse período.") : null,
        blocos.map(blocoView)),
      h("div", { style: { display: "flex", gap: 12, fontSize: 11, color: CINZA, flexWrap: "wrap", marginBottom: 12 } },
        h("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, h("span", { style: { width: 12, height: 12, borderRadius: 4, background: "#FFE4D4" } }), "Ocupado"),
        h("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, h("span", { style: { width: 12, height: 12, borderRadius: 4, background: "#ECFDF5", border: "1px dashed #86EFAC" } }), "Livre: toque para agendar"),
        h("span", { style: { display: "flex", alignItems: "center", gap: 5 } }, h("span", { style: { width: 12, height: 12, borderRadius: 4, background: "#FFF7ED", border: "1px dashed #FDBA74" } }), "Fora do seu horário")));

    return h("div", null,
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginBottom: 12 } },
        stat(ocupados, "horários ocupados"), stat(livres, "horários livres", "#15803D"), stat(pct + "%", "de lotação", "#C2410C")),
      h("div", { style: { display: "flex", gap: 4, background: "#fff", border: "1px solid #E2E8F0", padding: 4, borderRadius: 12, marginBottom: 12 } }, seg("grade", "Grade por horário"), seg("livres", "Horários livres")),
      aba === "grade" ? gradeView : h(EnviarLivres, { dias, grade, hoje, per, setPer }),
      h("button", { type: "button", onClick: () => setAjustar(true), style: { width: "100%", height: 46, border: "1.5px solid #E2E8F0", background: "#fff", color: ESC, borderRadius: 12, fontSize: 13.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", marginBottom: 12 } }, "Meus horários de atendimento"),
      ajustar ? h(Ajustes, { cfg, onClose: () => setAjustar(false), onSalvo: (c) => {
        setCfg(c);
        gravarLocal(c);
        setAjustar(false);
      } }) : null);
  };

  const EnviarLivres = ({ dias, grade, hoje, per, setPer }) => {
    const [copiado, setCopiado] = useState(false);
    const lista = dias.map((x, di) => ({ x, ts: grade.filter((g) => per === "todos" || g.p.k === per).reduce((a, g) => a.concat(g.cels[di].livres), []).sort((a, b) => a - b) })).filter((l) => l.x.iso >= hoje);
    const rotPer = { todos: "", manha: " de manhã", tarde: " à tarde", noite: " à noite" }[per];
    const msg = "Oi! Estes são meus horários livres" + rotPer + " nesta semana:\n" + lista.filter((l) => l.ts.length).map((l) => DIAS[l.x.dow] + " " + l.x.d.getDate() + ": " + l.ts.map(curto).join(", ")).join("\n") + "\nQual fica melhor para você?";
    const copiar = async () => {
      try {
        await navigator.clipboard.writeText(msg);
        setCopiado(true);
      } catch (e) {
        window.prompt("Copie a mensagem:", msg);
      }
    };
    const filtro = (k, rot) => h("button", { key: k, type: "button", onClick: () => setPer(k), style: { flex: 1, height: 40, borderRadius: 99, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", border: per === k ? "none" : "1px solid #E2E8F0", background: per === k ? ESC : "#fff", color: per === k ? "#fff" : "#475569" } }, rot);
    return h("div", { style: { background: "#fff", border: "1px solid #E2E8F0", borderRadius: 16, padding: "12px 12px 14px", marginBottom: 12 } },
      h("div", { style: { display: "flex", gap: 6, marginBottom: 12 } }, filtro("todos", "Todos"), filtro("manha", "Manhã"), filtro("tarde", "Tarde"), filtro("noite", "Noite")),
      lista.map((l) => h("div", { key: l.x.iso, style: { padding: "9px 0", borderTop: "1px solid #F1F5F9" } },
        h("div", { style: { display: "flex", justifyContent: "space-between", marginBottom: 6 } }, h("span", { style: { fontSize: 13.5, fontWeight: 800 } }, DIAS_LONGO[l.x.dow] + " " + l.x.d.getDate()), h("span", { style: { fontSize: 12, fontWeight: 700, color: "#15803D" } }, l.ts.length + (l.ts.length === 1 ? " livre" : " livres"))),
        h("div", { style: { display: "flex", flexWrap: "wrap", gap: 5 } }, l.ts.length ? l.ts.map((t) => h("span", { key: t, style: { fontSize: 12.5, fontWeight: 700, padding: "5px 9px", borderRadius: 8, background: "#ECFDF5", color: "#166534" } }, curto(t))) : h("span", { style: { fontSize: 12.5, color: CINZA } }, "Sem horário livre")))),
      h("div", { style: { fontSize: 12, fontWeight: 800, letterSpacing: "0.06em", color: CINZA, margin: "14px 0 6px" } }, "MENSAGEM PRONTA"),
      h("div", { style: { fontSize: 13, lineHeight: 1.5, color: "#334155", whiteSpace: "pre-line", background: "#F8FAFC", borderRadius: 10, padding: "10px 12px" } }, msg),
      h("div", { style: { display: "flex", gap: 8, marginTop: 10 } },
        h("button", { type: "button", onClick: copiar, style: { flex: 1, height: 46, border: "1.5px solid #E2E8F0", background: "#fff", borderRadius: 12, fontSize: 14, fontWeight: 700, color: ESC, cursor: "pointer", fontFamily: "inherit" } }, copiado ? "Copiado ✓" : "Copiar"),
        h("a", { href: "https://wa.me/?text=" + encodeURIComponent(msg), target: "_blank", rel: "noopener noreferrer", style: { flex: 1.4, height: 46, display: "flex", alignItems: "center", justifyContent: "center", background: LAR, borderRadius: 12, fontSize: 14, fontWeight: 700, color: "#fff", textDecoration: "none" } }, "Enviar no WhatsApp")));
  };

  const Ajustes = ({ cfg, onClose, onSalvo }) => {
    const [c, setC] = useState(() => JSON.parse(JSON.stringify(normalizar(cfg))));
    const [grupo, setGrupo] = useState("semana");
    const [salvando, setSalvando] = useState(false);
    const g = c[grupo];
    const setG = (patch) => setC((x) => ({ ...x, [grupo]: { ...x[grupo], ...patch } }));
    // Hora e minuto em duas listas: o relógio do Android corta o botão de confirmar
    const campoHora = (val, onChange, rot) => {
      const m = min(val);
      const hh = isNaN(m) ? 6 : Math.floor(m / 60), mm = isNaN(m) ? 0 : m % 60;
      const estilo = { flex: 1, minWidth: 0, border: "1.5px solid #E2E8F0", borderRadius: 10, padding: "9px 6px", fontSize: 14, fontFamily: "inherit", background: "#fff", color: ESC };
      const horas = [];
      for (let x = 5; x <= 23; x++) horas.push(x);
      const mins = [0, 15, 30, 45].indexOf(mm) >= 0 ? [0, 15, 30, 45] : [0, 15, 30, 45, mm].sort((a, b) => a - b);
      return h("div", { style: { flex: 1, minWidth: 0 } },
        h("span", { style: { display: "block", fontSize: 11.5, fontWeight: 600, color: "#475569", marginBottom: 4 } }, rot),
        h("div", { style: { display: "flex", alignItems: "center", gap: 4 } },
          h("select", { "aria-label": rot + " hora", value: hh, onChange: (e) => onChange(hhmm(Number(e.target.value) * 60 + mm)), style: estilo }, horas.map((x) => h("option", { key: x, value: x }, String(x).padStart(2, "0")))),
          h("span", { style: { fontWeight: 800, color: CINZA } }, ":"),
          h("select", { "aria-label": rot + " minutos", value: mm, onChange: (e) => onChange(hhmm(hh * 60 + Number(e.target.value))), style: estilo }, mins.map((x) => h("option", { key: x, value: x }, String(x).padStart(2, "0"))))));
    };
    const caixa = { border: "1px solid #E2E8F0", borderRadius: 12, padding: "10px 12px", marginBottom: 10 };
    const erros = [];
    PERIODOS.forEach((p) => ["semana", "sabado"].forEach((k) => {
      const x = c[k][p.k];
      if (x.ativo && !(min(x.ate) > min(x.de))) erros.push(p.rot + (k === "sabado" ? " de sábado" : " da semana") + ": o fim precisa ser depois do início.");
    }));
    const salvar = async () => {
      if (erros.length) {
        alert(erros[0]);
        return;
      }
      setSalvando(true);
      const ok = await api.salvar(c);
      setSalvando(false);
      if (!ok) alert("Salvei só neste aparelho. Não consegui salvar na sua conta agora.");
      onSalvo(c);
    };
    const nVagas = (x) => {
      const dow = grupo === "sabado" ? 6 : 1;
      return PERIODOS.reduce((a, p) => a + vagas(c, dow, p.k).length, 0);
    };
    const aba = (k, rot) => h("button", { key: k, type: "button", onClick: () => setGrupo(k), style: { flex: 1, height: 40, border: "none", borderRadius: 9, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", background: grupo === k ? LAR : "transparent", color: grupo === k ? "#fff" : "#475569" } }, rot);
    return h(Modal, { title: "Meus horários de atendimento", onClose },
      h("div", { style: { display: "flex", gap: 4, background: "#F1F5F9", padding: 4, borderRadius: 12, marginBottom: 14 } }, aba("semana", "Segunda a sexta"), aba("sabado", "Sábado")),
      PERIODOS.map((p) => {
        const x = g[p.k];
        return h("div", { key: p.k, style: { ...caixa, background: x.ativo ? "#fff" : "#F8FAFC" } },
          h("label", { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 800, cursor: "pointer", marginBottom: x.ativo ? 8 : 0 } },
            h("input", { type: "checkbox", checked: !!x.ativo, onChange: (e) => setG({ [p.k]: { ...x, ativo: e.target.checked } }) }), p.rot,
            !x.ativo ? h("span", { style: { fontSize: 12, fontWeight: 600, color: CINZA } }, "· não atendo") : null),
          x.ativo ? h("div", { style: { display: "flex", gap: 10 } },
            campoHora(x.de, (v) => setG({ [p.k]: { ...x, de: v } }), "Início"),
            campoHora(x.ate, (v) => setG({ [p.k]: { ...x, ate: v } }), "Fim")) : null);
      }),
      h("div", { style: { ...caixa } },
        h("div", { style: { fontSize: 14, fontWeight: 800 } }, "Pausas fixas"),
        h("div", { style: { fontSize: 12, color: CINZA, margin: "2px 0 8px" } }, "Intervalos dentro de um período, como seu treino ou um deslocamento. Almoço e jantar já ficam de fora quando um período termina antes do outro começar."),
        (g.pausas || []).map((pa, i) => h("div", { key: i, style: { display: "flex", gap: 8, alignItems: "flex-end", marginBottom: 8 } },
          campoHora(pa.de, (v) => setG({ pausas: g.pausas.map((y, j) => j === i ? { ...y, de: v } : y) }), "De"),
          campoHora(pa.ate, (v) => setG({ pausas: g.pausas.map((y, j) => j === i ? { ...y, ate: v } : y) }), "Até"),
          h("button", { type: "button", "aria-label": "Remover pausa", onClick: () => setG({ pausas: g.pausas.filter((_, j) => j !== i) }), style: { width: 44, height: 42, border: "1.5px solid #FECACA", background: "#fff", color: "#DC2626", borderRadius: 10, fontSize: 18, cursor: "pointer" } }, "×"))),
        h("button", { type: "button", onClick: () => setG({ pausas: (g.pausas || []).concat([{ de: "12:00", ate: "13:00" }]) }), style: { border: "1.5px dashed #CBD5E1", background: "#fff", borderRadius: 10, padding: "9px 12px", fontSize: 13, fontWeight: 700, color: "#334155", cursor: "pointer", fontFamily: "inherit" } }, "+ Adicionar pausa")),
      h("div", { style: { fontSize: 12.5, color: "#334155", background: "#FFF7ED", borderRadius: 10, padding: "10px 12px", marginBottom: 12 } }, "Cada aula ocupa 1 hora a partir do início do período. " + (grupo === "sabado" ? "No sábado" : "Em cada dia de semana") + " você fica com " + nVagas() + " horários de aula."),
      erros.length ? h("div", { style: { fontSize: 12.5, color: "#DC2626", marginBottom: 10 } }, erros[0]) : null,
      h(Btn, { full: true, onClick: salvar, disabled: salvando }, salvando ? "Salvando..." : "Salvar"));
  };

  window.LongevusPanorama = { Panorama };
})();
