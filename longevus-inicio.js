// Longevus · Início do painel: cards de ação e feed de atividade dos alunos
(function () {
  const { useState, useEffect } = React;
  const h = React.createElement;
  const LAR = "#FF5603";

  const iso = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const hojeISO = () => iso(new Date());
  const somaDias = (s, n) => {
    const d = new Date(s + "T12:00:00");
    d.setDate(d.getDate() + n);
    return iso(d);
  };
  const diasEntre = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const dataBR = (s) => s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "";
  const dataCurta = (s) => s ? s.slice(8, 10) + "/" + s.slice(5, 7) : "";
  const primeiro = (st) => String(st && st.name || "").trim().split(/\s+/)[0] || "";
  const ativo = (s) => (s.status || "ativo") === "ativo";
  const CANCEL = ["cancelada_professor", "cancelada_aluno_prazo", "cancelada_aluno_sem_prazo"];

  const foneWa = (st) => {
    let n = String(st && (st.whatsapp || st.phone || st.telefone) || "").replace(/\D/g, "");
    if (!n) return "";
    if (n.length === 10 || n.length === 11) n = "55" + n;
    return n;
  };
  const abrirWa = (st, msg) => {
    const n = foneWa(st);
    if (!n) return;
    window.location.href = "https://wa.me/" + n + "?text=" + encodeURIComponent(msg);
  };

  // Data de renovação: a que o professor definir, senão o aniversário do cadastro
  const renovacaoDe = (s, hoje) => {
    if (s.renovacaoEm) return { data: s.renovacaoEm, estimada: false };
    const base = String(s.createdAt || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(base)) return null;
    let ano = Number(hoje.slice(0, 4));
    let d = ano + base.slice(4);
    if (d < hoje) d = (ano + 1) + base.slice(4);
    if (diasEntre(base, d) < 300) return null;
    return { data: d, estimada: true };
  };

  // ---------- peças visuais ----------
  const Linha = ({ titulo, sub, direita, onClick, extra }) => h("div", { style: { display: "flex", alignItems: "center", gap: 10, padding: "11px 0", borderTop: "1px solid #f1f5f9" } },
    h("div", { onClick, style: { flex: 1, minWidth: 0, cursor: onClick ? "pointer" : "default" } },
      h("div", { style: { fontWeight: 700, fontSize: 14, color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, titulo),
      sub ? h("div", { style: { fontSize: 12, color: "#64748b", marginTop: 2 } }, sub) : null),
    direita ? h("div", { style: { fontSize: 13, fontWeight: 700, color: "#0f172a", whiteSpace: "nowrap" } }, direita) : null,
    extra || null);
  const BotaoWa = ({ st, msg, rotulo }) => foneWa(st) ? h("button", { type: "button", onClick: (e) => {
    e.stopPropagation();
    abrirWa(st, msg);
  }, style: { border: "none", background: "#dcfce7", color: "#15803d", borderRadius: 99, padding: "7px 11px", fontSize: 12, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap", flexShrink: 0 } }, rotulo || "WhatsApp") : null;
  const Vazio = ({ txt }) => h("div", { style: { fontSize: 13, color: "#64748b", padding: "8px 0 4px" } }, txt);
  const Rodape = ({ rotulo, onClick }) => h("button", { type: "button", onClick, style: { width: "100%", marginTop: 14, border: "none", background: LAR, color: "#fff", borderRadius: 12, padding: "12px", fontSize: 14, fontWeight: 700, cursor: "pointer" } }, rotulo);
  const Nota = ({ txt }) => h("div", { style: { fontSize: 12, color: "#94a3b8", marginBottom: 6 } }, txt);

  // ---------- cards ----------
  const Cards = ({ students, setStudents, assessments, pagamentos, agendaEntries, sessions, dailyLogs, programs, turmas, pendenciasLogin, pendingQCount, bioIds, valFin, nav }) => {
    const [aberto, setAberto] = useState(null);
    const [pesosPend, setPesosPend] = useState([]);
    useEffect(() => {
      let vivo = true;
      if (window.LongevusPeso && window.LongevusPeso.api) {
        window.LongevusPeso.api.todos().then((l) => {
          if (vivo) setPesosPend((l || []).filter((r) => r.status === "pendente"));
        });
      }
      return () => {
        vivo = false;
      };
    }, []);

    const hoje = hojeISO();
    const ativos = (students || []).filter(ativo);
    const porId = {};
    (students || []).forEach((s) => {
      porId[s.id] = s;
    });
    const nome = (id) => porId[id] && porId[id].name || "Aluno";
    const abrirAluno = (id) => {
      setAberto(null);
      nav("studentDetail", { studentId: id });
    };
    const ir = (pg, props) => {
      setAberto(null);
      nav(pg, props || {});
    };

    // Hoje
    const DIAS_C = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    const diaC = DIAS_C[(new Date()).getDay()];
    const atend = (agendaEntries || []).filter((e) => e.date === hoje && CANCEL.indexOf(e.status) < 0).sort((a, b) => String(a.time || "").localeCompare(String(b.time || "")));
    const turmasHoje = (turmas || []).filter((t) => (t.dias || []).indexOf(diaC) >= 0).sort((a, b) => String(a.horaInicio || "").localeCompare(String(b.horaInicio || "")));
    const nHoje = atend.length + turmasHoje.length;
    const subHoje = nHoje ? [atend.length ? atend.length + (atend.length === 1 ? " atendimento" : " atendimentos") : "", turmasHoje.length ? turmasHoje.length + (turmasHoje.length === 1 ? " turma" : " turmas") : ""].filter(Boolean).join(" · ") : "Agenda livre";

    // A receber (vencidos e vencendo em 7 dias)
    const limite = somaDias(hoje, 7);
    const receber = (pagamentos || []).filter((p) => p.status === "previsto" && p.dataPrevista && p.dataPrevista <= limite && porId[p.studentId]).sort((a, b) => a.dataPrevista.localeCompare(b.dataPrevista));
    const totalReceber = receber.reduce((a, p) => a + (Number(p.valorPrevisto) || 0), 0);
    const alunosReceber = [...new Set(receber.map((p) => p.studentId))];

    // Renovações (próximos 30 dias ou vencidas)
    const renov = ativos.map((s) => ({ s, r: renovacaoDe(s, hoje) })).filter((x) => x.r && diasEntre(hoje, x.r.data) <= 30).sort((a, b) => a.r.data.localeCompare(b.r.data));

    // Sumidos (7 dias ou mais sem registrar treino)
    const ultimoReg = {};
    const marca = (id, d) => {
      if (id && d && d <= hoje && (!ultimoReg[id] || d > ultimoReg[id])) ultimoReg[id] = d;
    };
    (sessions || []).forEach((x) => marca(x.studentId, x.date));
    (dailyLogs || []).forEach((x) => marca(x.studentId, x.date));
    (agendaEntries || []).forEach((x) => {
      if (x.status === "realizada") marca(x.studentId, x.date);
    });
    const progDe = (id) => (programs || []).filter((p) => p.studentId === id).sort((a, b) => String(b.criadoEm || "").localeCompare(String(a.criadoEm || "")))[0];
    const sumidos = ativos.map((s) => {
      const pr = progDe(s.id);
      if (!pr || pr.ocultoAluno === true) return null;
      const ult = ultimoReg[s.id];
      const desde = ult || String(pr.criadoEm || "").slice(0, 10);
      if (!desde) return null;
      const d = diasEntre(desde, hoje);
      return d >= 7 ? { s, d, nunca: !ult } : null;
    }).filter(Boolean).sort((a, b) => b.d - a.d);

    // Aprovar
    const pesoIds = [...new Set(pesosPend.map((r) => r.studentId).filter((id) => porId[id]))];
    const aprovar = [
      { k: "cad", t: "Cadastros para aprovar", n: (pendenciasLogin || []).length, go: () => ir("vincular") },
      { k: "q", t: "Questionários para revisar", n: pendingQCount || 0, go: () => ir("questionarios") },
      { k: "peso", t: "Pesos para conferir", n: pesoIds.length, go: () => {
        setAberto(null);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } },
      { k: "bio", t: "Bioimpedância para conferir", n: (bioIds || []).length, go: () => bioIds.length === 1 ? abrirAluno(bioIds[0]) : ir("students") }
    ].filter((x) => x.n > 0);
    const nAprovar = aprovar.reduce((a, x) => a + x.n, 0);

    // Reavaliar (última avaliação há 90 dias ou mais)
    const reav = ativos.map((s) => {
      const ult = (assessments || []).filter((a) => a.studentId === s.id && a.date).sort((a, b) => b.date.localeCompare(a.date))[0];
      if (!ult) return null;
      const d = diasEntre(ult.date.slice(0, 10), hoje);
      return d >= 90 ? { s, d, data: ult.date.slice(0, 10) } : null;
    }).filter(Boolean).sort((a, b) => b.d - a.d);

    const cards = [
      { k: "hoje", label: "Hoje", n: nHoje, sub: subHoje, icon: "calendar", color: "#0F6E56" },
      { k: "receber", label: "A receber", n: receber.length, sub: receber.length ? valFin(totalReceber) + " · " + alunosReceber.length + (alunosReceber.length === 1 ? " aluno" : " alunos") : "Tudo em dia", icon: "money", color: "#15803d" },
      { k: "renov", label: "Renovações", n: renov.length, sub: renov.length ? renov.length + " em 30 dias" : "Nenhuma próxima", icon: "zap", color: LAR },
      { k: "sumidos", label: "Sumidos", n: sumidos.length, sub: sumidos.length ? sumidos.length + (sumidos.length === 1 ? " aluno" : " alunos") + " há 7+ dias" : "Todos treinando", icon: "bell", color: "#dc2626" },
      { k: "aprovar", label: "Aprovar", n: nAprovar, sub: nAprovar ? nAprovar + (nAprovar === 1 ? " pendência" : " pendências") : "Nada pendente", icon: "inbox", color: "#6366f1" },
      { k: "reav", label: "Reavaliar", n: reav.length, sub: reav.length ? reav.length + " há 90+ dias" : "Avaliações em dia", icon: "clip", color: "#185FA5" }
    ];

    const grade = h("div", { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 22 } }, cards.map((c) => h(Card, { key: c.k, onClick: () => setAberto(c.k), style: { display: "flex", alignItems: "center", gap: 11, padding: "13px 12px", opacity: c.n ? 1 : 0.55 } },
      h("div", { style: { width: 38, height: 38, borderRadius: 11, background: c.color + "18", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, h(I, { n: c.icon, c: c.color, s: 19 })),
      h("div", { style: { minWidth: 0, flex: 1 } },
        h("div", { style: { display: "flex", alignItems: "center", gap: 6 } },
          h("div", { style: { fontWeight: 700, fontSize: 14, color: "#0f172a" } }, c.label),
          c.n ? h("span", { style: { background: c.color, color: "#fff", fontSize: 11, fontWeight: 800, borderRadius: 99, minWidth: 20, height: 20, padding: "0 6px", display: "inline-flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" } }, c.n) : null),
        h("div", { style: { fontSize: 11.5, color: "#94a3b8", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } }, c.sub)))));

    let folha = null;
    if (aberto === "hoje") {
      folha = h(Modal, { title: "Hoje", onClose: () => setAberto(null) },
        !nHoje ? h(Vazio, { txt: "Nenhum atendimento ou turma marcado para hoje." }) : null,
        atend.map((e) => h(Linha, { key: e.id, titulo: (e.time ? e.time + "  " : "") + nome(e.studentId), sub: STATUS_TXT[e.status] || "Agendado", onClick: e.studentId && porId[e.studentId] ? () => abrirAluno(e.studentId) : null })),
        turmasHoje.map((t, i) => h(Linha, { key: "t" + i, titulo: (t.horaInicio ? t.horaInicio + "  " : "") + (t.nome || "Turma de circuito"), sub: "Turma" + (t.local ? " · " + t.local : ""), onClick: () => {
          window.location.href = "longevus-circuito.html";
        } })),
        h(Rodape, { rotulo: "Abrir agenda", onClick: () => ir("agenda") }));
    } else if (aberto === "receber") {
      folha = h(Modal, { title: "A receber", onClose: () => setAberto(null) },
        h(Nota, { txt: "Em atraso e vencendo nos próximos 7 dias" }),
        !receber.length ? h(Vazio, { txt: "Nenhum pagamento em aberto." }) : null,
        receber.map((p) => {
          const st = porId[p.studentId];
          const atraso = p.dataPrevista < hoje;
          return h(Linha, { key: p.id, titulo: nome(p.studentId), sub: (atraso ? "Venceu em " : p.dataPrevista === hoje ? "Vence hoje, " : "Vence em ") + dataCurta(p.dataPrevista), direita: valFin(Number(p.valorPrevisto) || 0), onClick: () => abrirAluno(p.studentId), extra: atraso ? h(BotaoWa, { st, rotulo: "Lembrar", msg: "Oi, " + primeiro(st) + "! Tudo bem? Passando para lembrar do pagamento que venceu em " + dataCurta(p.dataPrevista) + ". Qualquer dúvida me chama. Obrigado!" }) : null });
        }),
        h(Rodape, { rotulo: "Abrir financeiro", onClick: () => ir("financeiro") }));
    } else if (aberto === "renov") {
      const salvar = (id, v) => setStudents((l) => l.map((x) => x.id === id ? { ...x, renovacaoEm: v || void 0 } : x));
      folha = h(Modal, { title: "Renovações", onClose: () => setAberto(null) },
        h(Nota, { txt: "Planos que renovam nos próximos 30 dias. Sem data definida, uso o aniversário do cadastro. Ajuste a data quando renovar." }),
        !renov.length ? h(Vazio, { txt: "Nenhuma renovação nos próximos 30 dias." }) : null,
        renov.map(({ s, r }) => {
          const d = diasEntre(hoje, r.data);
          const quando = d < 0 ? "Venceu há " + -d + (d === -1 ? " dia" : " dias") : d === 0 ? "Renova hoje" : "Em " + d + (d === 1 ? " dia" : " dias");
          return h("div", { key: s.id, style: { padding: "11px 0", borderTop: "1px solid #f1f5f9" } },
            h("div", { style: { display: "flex", alignItems: "center", gap: 10 } },
              h("div", { onClick: () => abrirAluno(s.id), style: { flex: 1, minWidth: 0, cursor: "pointer" } },
                h("div", { style: { fontWeight: 700, fontSize: 14, color: "#0f172a" } }, s.name),
                h("div", { style: { fontSize: 12, color: d < 0 ? "#dc2626" : "#64748b", marginTop: 2 } }, quando + (r.estimada ? " · estimada" : ""))),
              h(BotaoWa, { st: s, rotulo: "Chamar", msg: "Oi, " + primeiro(s) + "! Tudo bem? Seu plano renova em " + dataCurta(r.data) + ". Quero te mostrar a evolução até aqui e o que planejei para os próximos meses. Podemos conversar?" })),
            h("label", { style: { display: "flex", alignItems: "center", gap: 8, marginTop: 8, fontSize: 12, color: "#64748b" } }, "Renova em",
              h("input", { type: "date", value: r.data, onChange: (e) => salvar(s.id, e.target.value), style: { border: "1px solid #e2e8f0", borderRadius: 8, padding: "5px 8px", fontSize: 13, fontFamily: "inherit" } })));
        }));
    } else if (aberto === "sumidos") {
      folha = h(Modal, { title: "Sumidos", onClose: () => setAberto(null) },
        h(Nota, { txt: "Alunos com programa ativo sem registrar treino há 7 dias ou mais. Treinos ocultos (presenciais) ficam de fora." }),
        !sumidos.length ? h(Vazio, { txt: "Todo mundo registrou treino nos últimos 7 dias." }) : null,
        sumidos.map(({ s, d, nunca }) => h(Linha, { key: s.id, titulo: s.name, sub: nunca ? "Ainda não registrou treino (" + d + " dias)" : "Último treino há " + d + " dias", onClick: () => abrirAluno(s.id), extra: h(BotaoWa, { st: s, rotulo: "Chamar", msg: "Oi, " + primeiro(s) + "! Senti sua falta nos treinos esses dias. Está tudo bem? Se precisar, ajusto o treino para caber na sua rotina." }) })));
    } else if (aberto === "aprovar") {
      folha = h(Modal, { title: "Aprovar", onClose: () => setAberto(null) },
        !aprovar.length ? h(Vazio, { txt: "Nada esperando por você." }) : null,
        aprovar.map((x) => h(Linha, { key: x.k, titulo: x.t, direita: String(x.n), onClick: x.go })));
    } else if (aberto === "reav") {
      folha = h(Modal, { title: "Reavaliar", onClose: () => setAberto(null) },
        h(Nota, { txt: "Última avaliação feita há 90 dias ou mais" }),
        !reav.length ? h(Vazio, { txt: "Todas as avaliações estão em dia." }) : null,
        reav.map(({ s, d, data }) => h(Linha, { key: s.id, titulo: s.name, sub: "Última em " + dataBR(data) + " · " + Math.floor(d / 30) + " meses", onClick: () => abrirAluno(s.id) })),
        h(Rodape, { rotulo: "Nova avaliação", onClick: () => ir("newAssessment") }));
    }
    return h(React.Fragment, null, grade, folha);
  };
  const STATUS_TXT = { agendado: "Agendado", confirmada: "Confirmada", realizada: "Realizada", falta: "Falta" };

  // ---------- feed ----------
  const NOMES = { A: "Treino A", B: "Treino B", C: "Treino C", D: "Treino D", E: "Treino E", FB: "Full Body", FBA: "Full Body A", FBB: "Full Body B", FBC: "Full Body C", FBD: "Full Body D", FBE: "Full Body E", SUP: "Superior", INF: "Inferior", PUSH: "Push", PULL: "Pull", LEGS: "Legs", PEITO: "Peito", COSTAS: "Costas", PERNA: "Perna", OMBRO: "Ombro", EMP: "Empurrar", PUX: "Puxar", X1: "Treino extra", X2: "Treino extra", X3: "Treino extra", X4: "Treino extra" };
  const ERGOS = { esteira: "esteira", bike: "bike", eliptico: "elíptico" };
  const quando = (ts, data, hoje) => {
    const d = String(data || ts || "").slice(0, 10);
    const hora = ts && String(ts).length > 15 ? new Date(ts).toTimeString().slice(0, 5) : "";
    const dia = d === hoje ? "Hoje" : d === somaDias(hoje, -1) ? "Ontem" : dataCurta(d);
    return hora ? dia + ", " + hora : dia;
  };
  const fmtKg = (v) => (Math.round(Number(v) * 10) / 10).toFixed(1).replace(".", ",");

  const Feed = ({ students, sessions, programs, atividadesExtras, nav }) => {
    const [pesos, setPesos] = useState([]);
    const [mais, setMais] = useState(false);
    useEffect(() => {
      let vivo = true;
      if (window.LongevusPeso && window.LongevusPeso.api) {
        window.LongevusPeso.api.todos().then((l) => {
          if (vivo) setPesos(l || []);
        });
      }
      return () => {
        vivo = false;
      };
    }, []);
    const hoje = hojeISO();
    const desde = somaDias(hoje, -1);
    const porId = {};
    (students || []).forEach((s) => {
      porId[s.id] = s;
    });
    const progDe = (id) => (programs || []).filter((p) => p.studentId === id).sort((a, b) => String(b.criadoEm || "").localeCompare(String(a.criadoEm || "")))[0];
    const nomeTreino = (id, k) => {
      const pr = progDe(id);
      return (pr && pr.nomesTreinos && pr.nomesTreinos[k] || "").trim() || NOMES[k] || (k ? "Treino " + k : "Treino");
    };
    const itens = [];
    (sessions || []).forEach((s) => {
      const st = porId[s.studentId];
      if (!st || !s.date || s.date < desde || s.date > hoje) return;
      const ts = s.createdAt || s.date;
      const nm = primeiro(st);
      if (s.source === "cardio_separado") {
        const c = s.cardio || {};
        const min = Math.round(Number(s.cardioMin) || Number(c.total) || 0);
        const ergo = ERGOS[c.ergo || s.cardioErgo] || "cardio";
        itens.push({ k: "c" + (s.id || ts + s.studentId), ts, st, txt: "fez " + (min ? min + " min de " : "") + ergo, msg: "Boa, " + nm + "! Vi seu cardio de hoje. Constância é o que traz resultado. Parabéns!" });
      } else if (s.source === "atividade_extra") {
        const ax = (atividadesExtras || []).find((a) => a.id === s.atividadeExtraId);
        itens.push({ k: "x" + (s.id || ts + s.studentId), ts, st, txt: "fez a atividade " + (ax && ax.titulo ? "\"" + ax.titulo + "\"" : "extra"), msg: "Parabéns, " + nm + "! Vi que você fez a atividade extra. Muito bom!" });
      } else if (s.treinoKey) {
        const tot = parseInt(s.totalEx) || 0, feitos = parseInt(s.completedEx) || 0;
        const parcial = tot && feitos < tot;
        const tr = nomeTreino(s.studentId, s.treinoKey);
        itens.push({ k: "m" + (s.id || ts + s.studentId), ts, st, txt: (parcial ? "fez parte do " : "concluiu o ") + tr + (tot ? " · " + feitos + "/" + tot + " exercícios" : ""), msg: "Parabéns pelo " + tr + ", " + nm + "! Treino feito é saúde guardada. Continue assim!" });
      }
    });
    pesos.forEach((r) => {
      const st = porId[r.studentId];
      const d = String(r.enviadoEm || r.date || "").slice(0, 10);
      if (!st || !d || d < desde || d > hoje) return;
      const v = r.pesoEnviado || r.peso;
      itens.push({ k: "p" + r.id, ts: r.enviadoEm || r.date, st, txt: "registrou peso" + (v ? ": " + fmtKg(v) + " kg" : ""), msg: "Oi, " + primeiro(st) + "! Recebi seu registro de peso. Obrigado por manter em dia!" });
    });
    itens.sort((a, b) => String(b.ts).localeCompare(String(a.ts)));
    const mostra = mais ? itens : itens.slice(0, 8);
    return h(React.Fragment, null,
      h("div", { style: { fontWeight: 700, fontSize: 15, marginBottom: 10 } }, "Atividade dos alunos"),
      !itens.length ? h(Card, { style: { padding: "14px 16px", fontSize: 13, color: "#64748b" } }, "Nenhuma atividade registrada desde ontem.") :
        h(Card, { style: { padding: "4px 16px" } },
          mostra.map((it, i) => h("div", { key: it.k, style: { display: "flex", alignItems: "center", gap: 10, padding: "11px 0", borderTop: i ? "1px solid #f1f5f9" : "none" } },
            h("div", { onClick: () => nav("studentDetail", { studentId: it.st.id }), style: { flex: 1, minWidth: 0, cursor: "pointer" } },
              h("div", { style: { fontSize: 13.5, color: "#0f172a", lineHeight: 1.35 } }, h("b", null, primeiro(it.st)), " " + it.txt),
              h("div", { style: { fontSize: 11.5, color: "#94a3b8", marginTop: 2 } }, quando(it.ts, null, hoje))),
            h(BotaoWa, { st: it.st, rotulo: "👏 Parabéns", msg: it.msg }))),
          itens.length > 8 && !mais ? h("button", { type: "button", onClick: () => setMais(true), style: { border: "none", background: "transparent", color: "#c2410c", fontWeight: 700, fontSize: 13, padding: "4px 0 12px", cursor: "pointer" } }, "Ver mais " + (itens.length - 8)) : null));
  };

  window.LongevusInicio = { Cards, Feed };
})();
