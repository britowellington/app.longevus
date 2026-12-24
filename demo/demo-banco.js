/* Longevus · demonstração. Banco simulado dentro do navegador, no lugar do Supabase.
   Todos os nomes, telefones, medidas e valores são inventados. Os dados vivem no sessionStorage
   da aba, separados do app oficial, e somem quando a aba é fechada. */
(function () {
  "use strict";
  var SUPA = "https://jpduxfbigcdxmtcozqpp.supabase.co";
  var PROF = "64f27a4b-4cba-450c-9e52-e799c3c0b8d8"; // o app compara com este id para saber quem é o professor
  var USER_ALUNO = "00000000-0000-4000-8000-000000000001";
  var ALUNA = "demo_al1";
  var CH_LS = "lvdemo_ls", CH_DB = "lvdemo_db_v1";
  var fetchReal = window.fetch.bind(window);
  var ss = window.sessionStorage;

  /* ---------- localStorage próprio da demonstração ---------- */
  var mem = {};
  try { mem = JSON.parse(ss.getItem(CH_LS) || "{}"); } catch (e) {}
  var tLS = null;
  // Listas que o app recarrega do banco não precisam ser guardadas de novo
  var naoGuardar = /^longevus_(exercicios_biblioteca|students|assessments|programs|sessions|checkins)$/;
  var gravarLS = function () { tLS = null; try { var o = {}; Object.keys(mem).forEach(function (k) { if (!naoGuardar.test(k)) o[k] = mem[k]; }); ss.setItem(CH_LS, JSON.stringify(o)); } catch (e) {} };
  var agendarLS = function () { if (!tLS) tLS = setTimeout(gravarLS, 250); };
  var loja = {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
    setItem: function (k, v) { mem[k] = String(v); agendarLS(); },
    removeItem: function (k) { delete mem[k]; agendarLS(); },
    clear: function () { mem = {}; agendarLS(); },
    key: function (i) { return Object.keys(mem)[i] || null; }
  };
  Object.defineProperty(loja, "length", { get: function () { return Object.keys(mem).length; } });
  Object.defineProperty(window, "localStorage", { configurable: true, get: function () { return loja; } });
  if (window.localStorage !== loja) { document.documentElement.innerHTML = "Este navegador não permite abrir a demonstração."; throw new Error("demo: armazenamento não isolado"); }

  /* ---------- sessões de login já abertas ---------- */
  var b64 = function (o) { return btoa(JSON.stringify(o)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_"); };
  var EXP = Math.floor(Date.now() / 1000) + 86400 * 30;
  var usuario = function (id, email, nome) { return { id: id, aud: "authenticated", role: "authenticated", email: email, email_confirmed_at: "2026-01-05T12:00:00Z", app_metadata: { provider: "email" }, user_metadata: { nome: nome }, created_at: "2026-01-05T12:00:00Z" }; };
  var U_PROF = usuario(PROF, "professor@demonstracao.example", "Wellington Brito");
  var U_ALUNA = usuario(USER_ALUNO, "helena@demonstracao.example", "Helena Duarte");
  var sessao = function (u) { return { access_token: b64({ alg: "none", typ: "JWT" }) + "." + b64({ sub: u.id, exp: EXP, role: "authenticated", email: u.email }) + ".ZGVtbw", refresh_token: "demo", token_type: "bearer", expires_in: 86400 * 30, expires_at: EXP, user: u }; };
  var S_PROF = sessao(U_PROF), S_ALUNA = sessao(U_ALUNA);
  mem["sb-jpduxfbigcdxmtcozqpp-auth-token"] = JSON.stringify(S_PROF);
  mem["lv-aluno-auth"] = JSON.stringify(S_ALUNA);

  /* ---------- datas e sorteio estável ---------- */
  var p2 = function (n) { return String(n).padStart(2, "0"); };
  var iso = function (d) { return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); };
  var H = new Date(); H.setHours(12, 0, 0, 0);
  var dia = function (n) { var d = new Date(H); d.setDate(d.getDate() + n); return iso(d); };
  var ts = function (n, h, m) { var d = new Date(H); d.setDate(d.getDate() + n); d.setHours(h || 9, m || 0, 0, 0); return d.toISOString(); };
  var dsem = function (n) { var d = new Date(H); d.setDate(d.getDate() + n); return d.getDay(); };
  var sem = 7; var rnd = function () { sem = (sem * 16807) % 2147483647; return sem / 2147483647; };
  var ate = function (a, b) { return a + Math.floor(rnd() * (b - a + 1)); };

  /* ---------- dados fictícios ---------- */
  function semear() {
    var db = {}; var n = 0;
    var por = function (tab, id, data, st, extra) {
      (db[tab] = db[tab] || []).push(Object.assign({ id: id, data: data, owner_id: PROF, student_id: st || null, created_at: ts(-200 + Math.min(199, n++ / 10)), updated_at: ts(-1) }, extra || {}));
    };
    var ALUNOS = [
      ["demo_al1", "Helena Duarte", "F", 63, "Presencial 3x", 890, 14, "Ganhar força e subir escada sem cansar", 68.4, 162, 1],
      ["demo_al2", "Antônio Prado", "M", 71, "Presencial 2x", 640, 6, "Equilíbrio e segurança para caminhar", 81.2, 172, 1],
      ["demo_al3", "Lúcia Ferraz", "F", 58, "Consultoria online", 250, 19, "Emagrecer com saúde", 74.9, 160, 1],
      ["demo_al4", "Roberto Salles", "M", 66, "Presencial 2x", 640, -3, "Voltar a treinar depois da artrose de joelho", 88.6, 176, 1],
      ["demo_al5", "Marta Queiroz", "F", 74, "Presencial 3x", 890, 11, "Manter a autonomia em casa", 59.7, 155, 1],
      ["demo_al6", "Celso Andrade", "M", 60, "Consultoria online", 250, 23, "Hipertrofia", 79.3, 174, 1],
      ["demo_al7", "Ivone Teles", "F", 69, "Presencial 2x", 640, 2, "Reduzir dores lombares", 66.1, 158, 1],
      ["demo_al8", "Paulo Menezes", "M", 55, "Aula avulsa", 0, 0, "Condicionamento", 84.0, 178, 0]
    ];
    var anoH = H.getFullYear();
    ALUNOS.forEach(function (a, i) {
      var avulso = a[4] === "Aula avulsa";
      por("students", a[0], {
        id: a[0], name: a[1], sex: a[2], dob: (anoH - a[3]) + "-0" + (i + 1) + "-1" + i, phone: "(11) 90000-000" + (i + 1), whatsapp: "(11) 90000-000" + (i + 1),
        email: i === 0 ? U_ALUNA.email : "aluno" + (i + 1) + "@demonstracao.example", responsibleName: "", responsiblePhone: "", doctorName: "", doctorPhone: "",
        notes: "Objetivo: " + a[7], status: a[10] ? "ativo" : "inativo", createdAt: dia(-190 + i * 22), preFieldsEnabled: true,
        billing: avulso ? { ativo: true, tipo: "avulso", plano: "Aula avulsa", valorAula: 110, creditos: 0 } :
          { ativo: true, tipo: "mensal", modoCobranca: "fixo", plano: a[4], valor: a[5], valorSessao: "", regraVencimento: "30dias", toleranciaDias: "5", vencimento: dia(a[6]), contratoTipo: "anual", contratoInicio: dia(-190 + i * 22), contratoFim: dia(175 + i * 22) },
        l360: { status: i < 3 ? "bonus" : "" }, mente: { status: i < 2 ? "bonus" : "" }, passos: { ativo: true, usarMeta: true, meta: 7000 }
      }, null, { user_id: i === 0 ? USER_ALUNO : null });
      delete db.students[i].student_id;
      if (a[10]) por("contrato_assinaturas", "demo_ct" + i, { nomeDigitado: a[1], cpf: "", assinaturaImg: "", textoAssinado: "Contrato de demonstração, sem valor. Plano " + a[4] + ".", dataAssinatura: ts(-185 + i * 22) }, a[0], { created_at: ts(-185 + i * 22) });
      // Pagamentos: 5 meses pagos e o próximo previsto
      if (!avulso) for (var m = 5; m >= 0; m--) {
        var venc = a[6] - m * 30, pago = m > 0;
        por("pagamentos", "demo_pg" + i + "_" + m, { id: "demo_pg" + i + "_" + m, studentId: a[0], tipo: "mensal", plano: a[4], modoCobranca: "fixo", valorSessao: 0, sessoes: null, periodoInicio: dia(venc - 30), periodoFim: dia(venc), dataPrevista: dia(venc), valorPrevisto: a[5], dataPagamento: pago ? dia(venc) : null, valorPago: pago ? a[5] : null, status: pago ? "pago" : "previsto", origem: "ciclo", agendaEntryId: null, obs: "", createdAt: dia(venc - 30) }, a[0]);
      }
      // Avaliação funcional (duas para a Helena e o Antônio, uma para os demais)
      (i < 2 ? [-150, -20] : [-60 + i * 4]).forEach(function (q, k) {
        var melhora = k * 1, id = "demo_av" + i + "_" + k;
        var hiper = i === 1 || i === 3, peso = a[8] + (i < 2 && !k ? 2.6 : 0), bmi = (peso / Math.pow(a[9] / 100, 2)).toFixed(1);
        var ahaS = (bmi >= 30 ? 2 : bmi >= 25 ? 1 : 0) + (hiper ? 3 : 0), fun = 72 + melhora * 10 + (a[3] < 62 ? 8 : 0), fis = 58 + melhora * 16 + (a[3] < 62 ? 10 : 0);
        var cv = Math.round(100 - ahaS / 13 * 100);
        por("assessments", id, { id: id, studentId: a[0], date: dia(q), modAtivos: { questionarios: true, fisico: true, cognitivo: true },
          anamnese: { pathologies: hiper ? "Hipertensão controlada" : i === 6 ? "Lombalgia" : "Nenhuma relatada", medications: hiper ? "Losartana" : "Nenhum", allergies: "Nenhuma", surgeries: "Nenhuma", physActivityHistory: "Caminhada", physActivityFreq: "2x por semana", physActivityType: "Caminhada", sleepHours: "7", sleepQuality: "Boa", dietQuality: "Regular", stressLevel: "Moderado", smoking: "nao", alcohol: "nao", alcoholFreq: "", mainComplaints: i === 6 ? "Dor lombar ao fim do dia" : "Cansaço ao subir escadas", painLocation: i === 3 ? "Joelho direito" : "", goals: a[7], observations: "" },
          parqApplied: true, parqFailed: hiper, parq: { q1: false, q2: false, q3: false, q4: false, q5: i === 3, q6: hiper, q7: false },
          aha: { weight: String(peso), height: String(a[9]), bmi: bmi, sbp: hiper ? "134" : "122", dbp: hiper ? "84" : "78", hr: "70", waist: String(82 + i * 2 - k * 3), hip: String(100 + i), calf: "35", smoker: false, diabetes: false, hypertension: hiper, hyperlipid: false, family: false, score: ahaS },
          avd: { eating: 2, bathing: 2, dressing: 2, toileting: 2, transferring: 2 }, aivd: { shopping: 2, finance: 2, transport: a[3] > 70 ? 1 : 2, medication: 2, housework: 1, telephone: 2 },
          functional: { falls: i === 1 && !k, balance: i === 1, physlim: i === 3, selfhealth: 1, score: fun },
          physical: { sppbSide: "1", sppbSemi: "1", sppbTandem: k ? "2" : "1", sppbChair: k ? "10.4" : "13.1", sppbChairUnable: false, grip: String((a[2] === "F" ? 21 : 32) + k * 4), tug: k ? "8.1" : "10.6", sitreach: k ? "18" : "11", march: k ? "96" : "78", selected: { sppbBalance: true, sppbChair: true, grip: true, tug: true, sitreach: true, march: true }, obs_sppbBalance: "", obs_sppbChair: "", obs_grip: "", obs_tug: "", obs_sitreach: "", obs_march: "", score: fis, sppbBalanceScore: k ? 3 : 2, sppbChairScore: k ? 4 : 3 },
          globalScore: Math.round(cv * 0.35 + fun * 0.35 + fis * 0.3), cardioMode: "pred",
          cardioAssessment: { ergo: { arrythmias: [], medications: [] }, pred: { age: String(a[3]), sex: a[2], fcRest: "70", pasSit: "124", padSit: "78", diabetes: false, hypertension: hiper, obesity: false, cardioDisease: false, sedentary: false, symptoms: false, formula: "tanaka", medications: [], functionalTest: "", ftValue: "" } },
          cognitiveData: { mmse: { q1: "5", q2: "5", q3: "3", q4: "4", q5: "2", q6: "2", q7: "1", q8: "3", q9: "2", q10: "1", total: "28" }, dualTask: { single: "10", dual: "11.5" }, verbalFluency: { score: "17", words: "" }, digitSpan: { direct: "6", inverse: "4" }, selected: { mmse: true, dualTask: true, verbalFluency: true, digitSpan: true }, notes: "", score: 82 } }, a[0], { updated_at: ts(q) });
      });
    });

    // Programas de treino
    var ex = function (id, s, r, d) { return { exId: id, series: s, reps: r, descanso: d, obs: "" }; };
    var TREINOS = {
      A: { inicial: [["mo04", "2", "10 cada lado", "15s"], ["mo16", "2", "10 cada lado", "15s"]], principal: ["gf207", "gf048", "gf244", "gf195", "gf110", "ch02"], final: [["al01", "2", "30s cada", "10s"], ["bi33", "1", "3 min", "—"]] },
      B: { inicial: [["dv036", "2", "12", "15s"], ["dv190", "2", "20s", "15s"]], principal: ["gf426", "gf267", "gf299", "gf132", "gf347", "gf447"], final: [["al14", "2", "20s", "10s"], ["bi33", "1", "3 min", "—"]] },
      C: { inicial: [["mo19", "2", "10 cada lado", "15s"], ["mo04", "2", "10 cada lado", "15s"]], principal: ["gf025", "gf402", "gf313", "gf250", "gf128", "bi14"], final: [["al09", "2", "30s", "15s"], ["bi33", "1", "3 min", "—"]] }
    };
    var FASES = { b1: ["2", "12", "60s"], b2: ["3", "10", "60s"], b3: ["3", "8", "75s"], b4: ["4", "10", "60s"] };
    var montar = function (seq) {
      var o = {}; Object.keys(FASES).forEach(function (b) { o[b] = {}; seq.forEach(function (t) { var T = TREINOS[t];
        o[b][t] = { inicial: T.inicial.map(function (x) { return ex(x[0], x[1], x[2], x[3]); }), principal: T.principal.map(function (id) { return ex(id, FASES[b][0], FASES[b][1], FASES[b][2]); }), final: T.final.map(function (x) { return ex(x[0], x[1], x[2], x[3]); }) }; }); });
      return o;
    };
    var CARGA = { gf207: 60, gf048: 20, gf244: 15, gf195: 15, gf110: 50, gf426: 15, gf267: 25, gf299: 25, gf132: 8, gf347: 5, gf447: 12, gf025: 8, gf402: 15, gf313: 8, gf250: 20, gf128: 3 };
    var programa = function (i, seq, dias, semanas) {
      var st = ALUNOS[i], pid = "demo_prog" + i, ini = -semanas * 7;
      por("programs", pid, { id: pid, studentId: st[0], titulo: seq.length === 3 ? "Força e autonomia" : "Força e equilíbrio", semanas: 24, freq: seq.length, divisao: { id: "demo", label: seq.join(" / "), sequencia: seq }, nomesTreinos: { A: "Inferiores", B: "Superiores", C: "Corpo todo" }, obs: "", prescricao: montar(seq), criadoEm: dia(ini), dataInicio: dia(ini), assessmentRef: null, ocultoAluno: false, origem: "padrao", patologiaId: null, local: "academia", enfase: null, ciclo: 1, variante: 1,
        cardio: i === 0 ? { treinos: { A: { ergo: "bike", tempo: 12, zona: 2, onde: "fim" }, B: { ergo: "esteira", tempo: 15, zona: 2, onde: "fim" }, C: { ergo: "esteira", tempo: 12, zona: 2, onde: "fim" } }, intervalado: "B", fcRepouso: "70", idade: String(st[3]) } : null }, st[0]);
      var c = 0;
      for (var q = ini; q < 0; q++) {
        if (dias.indexOf(dsem(q)) < 0) continue;
        if (c > 3 && rnd() < 0.08) continue; // uma falta de vez em quando
        var t = seq[c % seq.length], bk = c >= 6 * seq.length ? "b2" : "b1", T = TREINOS[t], cargas = {}, lista = [], prog = 1 + Math.floor(c / 6) * 0.08;
        T.inicial.forEach(function (x) { lista.push({ exId: x[0], nome: NOMES[x[0]] || "Exercício", series: x[1], reps: x[2], carga: "", feito: true }); });
        T.principal.forEach(function (id, k) { var kg = CARGA[id] ? String(Math.round(CARGA[id] * (st[2] === "M" ? 1.4 : 1) * prog)) : ""; if (kg) cargas["principal-" + k] = { exId: id, nome: NOMES[id] || "Exercício", carga: kg + " kg" }; lista.push({ exId: id, nome: NOMES[id] || "Exercício", series: FASES[bk][0], reps: FASES[bk][1], carga: kg ? kg + " kg" : "", feito: true }); });
        T.final.forEach(function (x) { lista.push({ exId: x[0], nome: NOMES[x[0]] || "Exercício", series: x[1], reps: x[2], carga: "", feito: true }); });
        var quando = ts(q, 9 + i, 5);
        por("sessions", "demo_s" + i + "_" + c, { studentId: st[0], programId: pid, blocoKey: bk, treinoKey: t, date: dia(q), totalEx: lista.length, completedEx: lista.length, cargas: cargas, exercicios: lista, source: "aluno_checkin", createdAt: quando }, st[0], { created_at: quando, updated_at: quando });
        por("checkins", "demo_ck" + i + "_" + c, { esforco: ate(2, 4), completude: "completo", dor: i === 3 && c % 5 === 4 ? "leve" : "nenhuma", obs: c % 7 === 3 ? "Hoje senti mais firmeza nas pernas" : "", duracao: ate(46, 58), treinoKey: t, blocoKey: bk, date: dia(q), musculacaoKcal: ate(150, 210), source: "aluno_checkin", createdAt: quando }, st[0], { type: "pos_treino", created_at: quando, updated_at: quando });
        if (i === 0) por("sessions", "demo_c" + c, { studentId: st[0], programId: pid, cardioTreinoKey: t, date: dia(q), cardio: { ergo: t === "A" ? "bike" : "esteira", semana: Math.floor(c / 3) + 1, texto: "15 min, ritmo confortável", total: 15, fracao: 1, min: 15, kcal: 70 }, cardioMin: 15, cardioKcal: 70, cardioKcalKg: 1.02, cardioErgo: t === "A" ? "bike" : "esteira", momento: "pos_treino", source: "cardio_separado", createdAt: quando }, st[0], { created_at: quando, updated_at: quando });
        c++;
      }
    };
    programa(0, ["A", "B", "C"], [1, 3, 5], 8); programa(1, ["A", "B"], [2, 4], 7); programa(2, ["A", "B", "C"], [1, 3, 5], 5);
    programa(3, ["A", "B"], [2, 4], 4); programa(4, ["A", "B", "C"], [1, 3, 5], 6); programa(5, ["A", "B", "C"], [1, 2, 4], 3); programa(6, ["A", "B"], [3, 5], 5);

    // Agenda: duas semanas para trás e três para a frente
    [[0, [1, 3, 5], "08:00"], [1, [2, 4], "09:00"], [3, [2, 4], "10:00"], [4, [1, 3, 5], "07:00"], [6, [3, 5], "16:00"]].forEach(function (g) {
      for (var q = -14; q <= 21; q++) if (g[1].indexOf(dsem(q)) >= 0) {
        var id = "demo_ag" + g[0] + "_" + (q + 14);
        por("agenda", id, { id: id, studentId: ALUNOS[g[0]][0], date: dia(q), time: g[2], status: q < 0 ? (rnd() < 0.08 ? "falta" : "realizada") : q < 3 ? "confirmada" : "agendado", obs: "" }, ALUNOS[g[0]][0]);
      }
    });

    // Peso, passos, medidas e alimentação da Helena
    for (var w = 8; w >= 0; w--) {
      por("registros_peso", "demo_pw" + w, { date: dia(-w * 7), peso: Math.round((68.4 + w * 0.32) * 10) / 10, status: "aprovado", enviadoEm: ts(-w * 7, 7), conferidoEm: ts(-w * 7, 10), origem: "aluno" }, ALUNA);
      var seg = -((dsem(0) + 6) % 7) - w * 7;
      if (w > 0) por("registros_passos", "passos_" + ALUNA + "_" + dia(seg), { semana: dia(seg), media: 5200 + (8 - w) * 260, percepcao: "bem", enviadoEm: ts(seg + 6, 19), vistoEm: "", origem: "aluno" }, ALUNA);
    }
    [[-150, 71, 38.2, 21.4, 92, 11], [-20, 68.6, 34.9, 22.6, 86, 9]].forEach(function (m, k) {
      var pd = function (v) { return { d: v, e: v - 0.4 }; };
      por("avaliacoes_antropometricas", "demo_an" + k, { date: dia(m[0]), peso: m[1], altura: 162, liberadoAluno: true, liberadoEm: ts(m[0], 15),
        membros: { bracoRelaxado: pd(29 + k * 0.4), bracoContraido: pd(30 + k * 0.6), antebraco: pd(24), coxa: pd(53 + k), panturrilha: pd(35 + k * 0.5) }, tronco: { torax: 94 - k, cintura: m[4], abdomen: m[4] + 5, quadril: 103 - k * 2 },
        bio: { aparelho: "Balança de demonstração", modo: "kg", gordura: m[2], massaGorda: Math.round(m[1] * m[2]) / 100, massaMagra: Math.round(m[1] * (100 - m[2])) / 100, mme: m[3], agua: 31 + k, visceral: m[5], tmb: 1290 + k * 25 } }, ALUNA);
    });
    var AG = {}, AL = {}; for (var g = 0; g < 7; g++) AG[dia(-g)] = g ? ate(1500, 2100) : 900;
    por("metas_alimentares", "meta_" + ALUNA, { objetivo: "gordura", kcal: 1500, prot: 95, carb: 150, gord: 50, fibra: 25, agua: 2100, peso: 68.4, aguaDias: AG, aguaLog: AL, energia: { fonte: "bio", fator: 1.3, objetivo: "emagrecer", ajuste: 300, metaFixa: null } }, ALUNA);
    var it = function (nome, qtd, g0, kcal, pr, cb, gd, fb) { return { nome: nome, qtd: qtd, gramas: g0, kcal: kcal, prot: pr, carb: cb, gord: gd, fibra: fb }; };
    var REF = {
      cafe: ["07:30", [it("Pão integral", "2 fatias", 50, 125, 5, 22, 2, 3.5), it("Ovo mexido", "2 unidades", 100, 150, 13, 1, 10, 0), it("Mamão", "1 fatia", 150, 60, 0.8, 15, 0.2, 2.7)]],
      almoco: ["12:30", [it("Arroz integral", "4 colheres", 120, 148, 3.1, 31, 1.2, 3.2), it("Feijão", "1 concha", 100, 76, 4.8, 13.6, 0.5, 8.5), it("Frango grelhado", "1 filé", 120, 190, 36, 0, 4, 0), it("Salada verde", "1 prato", 80, 16, 1, 3, 0.2, 1.8)]],
      lanche_tarde: ["16:00", [it("Iogurte natural", "1 pote", 170, 104, 7, 8, 5, 0), it("Banana", "1 unidade", 90, 80, 1, 20, 0.1, 1.8)]],
      jantar: ["19:30", [it("Sopa de legumes com carne", "1 prato fundo", 350, 260, 21, 26, 8, 5)]]
    };
    for (var d0 = 6; d0 >= 0; d0--) Object.keys(REF).forEach(function (tp, k) {
      if (d0 === 0 && k > 1) return;
      var tot = { kcal: 0, prot: 0, carb: 0, gord: 0, fibra: 0 }, li = REF[tp][1];
      li.forEach(function (x) { Object.keys(tot).forEach(function (c) { tot[c] = Math.round((tot[c] + x[c]) * 10) / 10; }); });
      por("refeicoes_registro", "demo_rf" + d0 + "_" + k, { date: dia(-d0), hora: REF[tp][0], tipo: tp, origem: "texto", itens: li, totais: tot, createdAt: ts(-d0, 8 + k * 4) }, ALUNA, { created_at: ts(-d0, 8 + k * 4) });
    });
    por("atividades_extras", "demo_ae1", { id: "demo_ae1", studentId: ALUNA, date: null, semData: true, titulo: "Mobilidade de 10 minutos", obs: "Para fazer nos dias sem treino", exercicios: [ex("mo04", "2", "10 cada lado", "15s"), ex("mo16", "2", "10 cada lado", "15s"), ex("mo19", "2", "10 cada lado", "15s")] }, ALUNA);

    // Leads, planos, financeiro e vitrine
    [["Sônia Bastos", "novo", "Instagram", "quente", 0], ["Edgar Lima", "contato", "Indicação", "morno", 1], ["Regina Alves", "exp_agendada", "WhatsApp", "quente", 2], ["Osvaldo Pires", "proposta", "Indicação", "quente", 1], ["Neusa Rocha", "followup", "Instagram", "frio", 4]].forEach(function (l, i) {
      por("leads", "demo_ld" + i, { id: "demo_ld" + i, name: l[0], whatsapp: "(11) 90000-010" + i, instagram: "", idade: String(58 + i * 3), sexo: i % 2 ? "M" : "F", origem: l[2], indicadoPor: "", objetivo: "Saúde e autonomia", necessidade: "", temperatura: l[3], etapa: l[1], status: "ativo", obs: "", proximaAcaoTipo: "Enviar mensagem", proximaAcaoData: dia(l[4]), proximaAcaoHorario: "", proximaAcaoObs: "", motivoNaoFechamento: "", motivoObs: "", valorPotencial: "640", createdAt: dia(-6 - i), historico: [{ ts: ts(-6 - i), texto: "Lead cadastrado" }] });
    });
    [["Presencial 3x", 890, "3x por semana"], ["Presencial 2x", 640, "2x por semana"], ["Consultoria online", 250, "Treino pelo app"]].forEach(function (x, i) {
      por("planos", "demo_pl" + i, { id: "demo_pl" + i, nome: x[0], cortesia: false, duracaoContrato: "anual", modoCobranca: "fixo", valor: x[1], valorSessao: "", frequencia: x[2], descricao: "", ativo: true, slugVenda: "demo" + i, regraVencimento: "30dias", toleranciaDias: "5", aceitaDupla: false, descontoDupla: 30, createdAt: dia(-190) });
    });
    [["cat_s_transp", "Combustível", 180, -4], ["cat_s_apps", "Aplicativos", 95, -9], ["cat_s_equip", "Elásticos e caneleiras", 240, -16], ["cat_s_mkt", "Impulsionamento", 150, -2], ["cat_s_transp", "Combustível", 170, -33]].forEach(function (x, i) {
      por("fin_saidas", "demo_sd" + i, { id: "demo_sd" + i, tipo: "avulsa", data: dia(x[3]), hora: "10:00", valor: x[2], pessoa: x[1], categoriaId: x[0], contaId: "", obs: "" });
    });
    por("receitas_extras", "demo_rx1", { id: "demo_rx1", descricao: "Palestra sobre envelhecimento ativo", categoria: "servico", recorrente: false, frequencia: null, status: "recebido", dataPrevista: dia(-8), valorPrevisto: 400, dataPagamento: dia(-8), valorPago: 400, obs: "", createdAt: dia(-20) });
    por("vitrine_itens", "demo_vi1", { tipo: "parceiro", categoria: "nutricao", titulo: "Nutrição para 50+", parceiro: "Clínica Exemplo", servico: "consulta de nutrição", texto: "Condição especial para alunos Longevus", preco: "R$ 180", whatsapp: "11900000200", publico: "todos", destino: "whatsapp", ativo: true }, null, { ativo: true, ordem: 1 });
    por("vitrine_itens", "demo_vi2", { tipo: "proprio", titulo: "Avaliação funcional completa", texto: "Força, equilíbrio e capacidade cardiorrespiratória em uma sessão", preco: "R$ 220", publico: "todos", destino: "whatsapp", ativo: true }, null, { ativo: true, ordem: 2 });
    por("professor_feedbacks", "demo_fb1", { id: "demo_fb1", studentId: ALUNA, date: dia(-5), text: "Helena, sua carga no leg press subiu bem nas últimas semanas. Vamos manter o ritmo!", createdAt: ts(-5, 18) }, ALUNA);
    db.professionals = [{ id: PROF, nome: "Wellington Brito", email: U_PROF.email, cref: "089836-G/SP", plano: "anual", status_assinatura: "ativo", is_admin: false, whatsapp: "11900000000", especializacao: "Envelhecimento e Longevidade", logo_url: "", trial_ends_at: null, pix_key: "pix@demonstracao.example", pix_key_type: "email", pix_merchant_name: "DEMONSTRACAO", pix_merchant_city: "SAO PAULO", aviso_vencimento_dias: 7, tolerancia_vencimento_dias: 5, l360: { ativo: true, nome: "Longevus 360", valor: 49.9 }, mente: { ativo: true, nome: "Mente Ativa", valor: 29.9 }, agenda_config: null, empresa: null, created_at: ts(-190), last_active: ts(0) }];
    db.plan_prices = [{ plano: "mensal", valor: 0 }, { plano: "anual", valor: 0 }];
    return db;
  }

  /* ---------- biblioteca de exercícios (amostra) ---------- */
  var NOMES = {}, EXS = [], db = null, tDB = null;
  var gravarDB = function () { tDB = null; if (!db) return; try { var c = Object.assign({}, db); delete c.exercises; ss.setItem(CH_DB, JSON.stringify({ d: iso(H), db: c })); } catch (e) {} };
  // Leitura síncrona: as páginas do app leem a lista de alunos do navegador logo ao abrir
  try { var x0 = new XMLHttpRequest(); x0.open("GET", "exercicios.json?v=1", false); x0.send(); EXS = JSON.parse(x0.responseText); } catch (e) {}
  EXS.forEach(function (e) { NOMES[e.id] = e.nome; });
  try { var s0 = JSON.parse(ss.getItem(CH_DB) || "null"); if (s0 && s0.d === iso(H)) db = s0.db; } catch (e) {}
  if (!db) { db = semear(); gravarDB(); }
  db.exercises = EXS;
  ["students", "assessments", "programs"].forEach(function (t) { mem["longevus_" + t] = JSON.stringify((db[t] || []).map(function (r) { return r.data; })); });
  window.__lvDemoDb = function () { return db; };

  /* ---------- API no formato do Supabase ---------- */
  var resp = function (corpo, status, cab) {
    var semCorpo = status === 204;
    return new Response(semCorpo ? null : JSON.stringify(corpo), { status: status || 200, headers: Object.assign({ "Content-Type": "application/json" }, cab || {}) });
  };
  var valor = function (row, campo) {
    var p = campo.split(/->>?/), v = row;
    for (var i = 0; i < p.length; i++) { if (v == null) return null; v = v[p[i]]; }
    return v;
  };
  var cmp = function (a, b) { if (a == null) return b == null ? 0 : 1; if (b == null) return -1; if (typeof a === "number" && !isNaN(Number(b))) return a - Number(b); return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0; };
  var passa = function (row, campo, cond) {
    if (cond.indexOf("not.") === 0) return !passa(row, campo, cond.slice(4));
    var i = cond.indexOf("."), op = cond.slice(0, i), v = cond.slice(i + 1), x = valor(row, campo);
    if (op === "is") return v === "null" ? x == null : String(x) === v;
    if (op === "in") return v.replace(/^\(|\)$/g, "").split(",").map(function (s) { return s.replace(/^"|"$/g, ""); }).indexOf(String(x)) >= 0;
    if (x == null) return false;
    if (typeof x === "object") return true;
    if (op === "eq") return String(x) === v;
    if (op === "neq") return String(x) !== v;
    if (op === "gte") return cmp(x, v) >= 0;
    if (op === "lte") return cmp(x, v) <= 0;
    if (op === "gt") return cmp(x, v) > 0;
    if (op === "lt") return cmp(x, v) < 0;
    if (op === "like" || op === "ilike") return String(x).toLowerCase().indexOf(v.replace(/[*%]/g, "").toLowerCase()) >= 0;
    return true;
  };
  var RESERV = { select: 1, order: 1, limit: 1, offset: 1, on_conflict: 1, or: 1, and: 1, columns: 1 };
  var RPC = {
    get_professional_pix_config: function () { var p = db.professionals[0]; return [p]; },
    get_longevus360_config: function () { return db.professionals[0].l360 || {}; },
    get_mente_config: function () { return db.professionals[0].mente || {}; },
    get_contratos_modelos: function () { return []; },
    rpc_criar_questionario_pendente: function () { return "demo"; },
    rpc_status_questionario: function () { return "revisado"; },
    rpc_ultimo_acesso_alunos: function () { return db.students.slice(0, 7).map(function (s, i) { return { student_id: s.id, last_sign_in_at: ts(-i, 8, 20) }; }); },
    rpc_listar_vinculados: function () { return [{ student_id: ALUNA, user_id: USER_ALUNO, email: U_ALUNA.email }]; },
    ma_minha_jornada: function () { return null; },
    rpc_marcar_acesso_aluno: function () { return true; }
  };
  var ehObjUnico = function (h) { return /pgrst\.object/.test(h.get("accept") || ""); };

  function banco(url, metodo, h, corpo) {
    var u = new URL(url), cam = u.pathname;
    if (cam.indexOf("/auth/v1/") === 0) {
      var tk = h.get("authorization") || "", al = tk.indexOf(S_ALUNA.access_token) >= 0;
      if (/\/user$/.test(cam)) return resp(al ? U_ALUNA : U_PROF);
      if (/\/token$/.test(cam)) return resp(al ? S_ALUNA : S_PROF);
      return resp({}, 200);
    }
    if (cam.indexOf("/functions/v1/") === 0) {
      if (/analisar-refeicao$/.test(cam)) return resp({ itens: [{ nome: "Arroz integral", gramas: 120, kcal: 148, prot: 3.1, carb: 31, gord: 1.2, fibra: 3.2 }, { nome: "Feijão", gramas: 100, kcal: 76, prot: 4.8, carb: 13.6, gord: 0.5, fibra: 8.5 }, { nome: "Peixe grelhado", gramas: 130, kcal: 168, prot: 34, carb: 0, gord: 3, fibra: 0 }], observacao: "Exemplo fixo: na demonstração a foto não é analisada." });
      return resp({ erro: "Este recurso fica desligado na demonstração." }, 400);
    }
    if (cam.indexOf("/rest/v1/") !== 0) return resp({ message: "Este recurso fica desligado na demonstração.", error: "demo" }, 400);
    var tab = cam.slice(9);
    if (tab.indexOf("rpc/") === 0) { var f = RPC[tab.slice(4)]; return resp(f ? f(corpo || {}) : []); }
    var aluna = (h.get("authorization") || "").indexOf(S_ALUNA.access_token) >= 0;
    var linhas = db[tab] || (db[tab] = []);
    var filtros = [];
    u.searchParams.forEach(function (v, k) { if (!RESERV[k]) filtros.push([k, v]); });
    // Mesmo papel das regras de acesso do banco real: a aluna só enxerga o que é dela
    var visivel = function (r) {
      if (!aluna) return true;
      if (tab === "students") return r.id === ALUNA;
      if (tab === "professionals") return false;
      return r.student_id == null || r.student_id === ALUNA;
    };
    var acha = function (r) { return visivel(r) && filtros.every(function (q) { return passa(r, q[0], q[1]); }); };
    var prefer = h.get("prefer") || "", devolve = /return=representation/.test(prefer);
    if (metodo === "GET" || metodo === "HEAD") {
      var l = linhas.filter(acha), ord = u.searchParams.get("order");
      if (ord) { var cs = ord.split(",").map(function (o) { var q = o.split("."); return [q[0], q.indexOf("desc") > 0 ? -1 : 1]; }); l = l.slice().sort(function (a, b) { for (var i = 0; i < cs.length; i++) { var c = cmp(valor(a, cs[i][0]), valor(b, cs[i][0])); if (c) return c * cs[i][1]; } return 0; }); }
      var total = l.length, de = Number(u.searchParams.get("offset")) || 0, ateN = Infinity, rg = /^(\d+)-(\d*)$/.exec(h.get("range") || "");
      if (rg) { de = Number(rg[1]); if (rg[2]) ateN = Number(rg[2]) + 1; }
      var lim = u.searchParams.get("limit"); if (lim) ateN = Math.min(ateN, de + Number(lim));
      l = l.slice(de, ateN);
      var cab = { "content-range": (l.length ? de + "-" + (de + l.length - 1) : "*") + "/" + total };
      if (ehObjUnico(h)) return l.length ? resp(l[0], 200, cab) : resp({ code: "PGRST116", message: "0 linhas", details: "The result contains 0 rows" }, 406);
      return resp(l, 200, cab);
    }
    var agora = new Date().toISOString(), saida = [];
    if (metodo === "POST") {
      // No banco real a sessão sem id não é gravada (o painel tenta regravar as que o aluno registrou)
      if (tab === "sessions" && corpo && !Array.isArray(corpo) && corpo.id == null) return resp(null, 201);
      (Array.isArray(corpo) ? corpo : [corpo || {}]).forEach(function (r) {
        var id = r.id != null ? r.id : "demo_" + Math.random().toString(36).slice(2, 10);
        var ja = linhas.find(function (x) { return x.id != null && String(x.id) === String(id); });
        if (ja) { Object.assign(ja, r); saida.push(ja); } else { var nv = Object.assign({ created_at: agora, updated_at: agora }, r, { id: id }); linhas.push(nv); saida.push(nv); }
      });
    } else if (metodo === "PATCH") {
      linhas.filter(acha).forEach(function (r) { Object.assign(r, corpo); saida.push(r); });
    } else if (metodo === "DELETE") {
      saida = linhas.filter(acha); db[tab] = linhas.filter(function (r) { return saida.indexOf(r) < 0; });
    }
    if (tab !== "exercises" && !tDB) tDB = setTimeout(gravarDB, 300);
    if (!devolve) return resp(null, metodo === "POST" ? 201 : 204);
    return ehObjUnico(h) ? resp(saida[0] || null, 200) : resp(saida, metodo === "POST" ? 201 : 200);
  }

  window.fetch = function (alvo, op) {
    var req = alvo instanceof Request ? alvo : null, url = req ? req.url : String(alvo);
    if (url.indexOf(SUPA) !== 0) return fetchReal(alvo, op);
    op = op || {};
    var h = new Headers(op.headers || (req ? req.headers : {})), m = (op.method || (req ? req.method : "GET")).toUpperCase();
    var pc = op.body != null ? Promise.resolve(op.body) : req && m !== "GET" ? req.clone().text() : Promise.resolve(null);
    return pc.then(function (txt) {
      var c = null; try { c = typeof txt === "string" && txt ? JSON.parse(txt) : null; } catch (e) {}
      return banco(url, m, h, c);
    });
  };
  window.addEventListener("pagehide", function () { if (tLS) { clearTimeout(tLS); gravarLS(); } if (tDB) { clearTimeout(tDB); gravarDB(); } });

  /* ---------- nada sai da demonstração ---------- */
  try { if ("serviceWorker" in navigator) navigator.serviceWorker.register = function () { return Promise.resolve({}); }; } catch (e) {}
  var toast = function (t) {
    var d = document.createElement("div"); d.textContent = t; d.setAttribute("role", "status");
    d.style.cssText = "position:fixed;left:16px;right:16px;bottom:88px;z-index:2147483647;background:#1C1812;color:#fff;font:600 14px/1.4 system-ui,sans-serif;padding:13px 16px;border-radius:12px;text-align:center;max-width:420px;margin:0 auto";
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3200);
  };
  var ehZap = function (u) { return /^https?:\/\/(wa\.me|api\.whatsapp\.com)/.test(String(u || "")); };
  var abrirReal = window.open.bind(window);
  window.open = function (u) { if (ehZap(u)) { toast("Aqui o app abriria o WhatsApp. Na demonstração, nada é enviado."); return null; } return abrirReal.apply(null, arguments); };
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("a[href]"); if (a && ehZap(a.href)) { e.preventDefault(); toast("Aqui o app abriria o WhatsApp. Na demonstração, nada é enviado."); } }, true);
  // Imagens que o app procura na própria pasta estão na pasta de cima
  var relativo = function (v) { return typeof v === "string" && v && !/^(https?:|data:|blob:|\/|\.\.|#)/.test(v); };
  var setAttr = HTMLImageElement.prototype.setAttribute;
  HTMLImageElement.prototype.setAttribute = function (k, v) { return setAttr.call(this, k, k === "src" && relativo(v) ? "../" + v : v); };
  var dSrc = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "src");
  Object.defineProperty(HTMLImageElement.prototype, "src", { configurable: true, enumerable: true, get: dSrc.get, set: function (v) { dSrc.set.call(this, relativo(v) ? "../" + v : v); } });
  window.addEventListener("error", function (e) {
    var i = e.target; if (!i || i.tagName !== "IMG" || i.dataset.demo) return;
    var s = i.getAttribute("src") || ""; if (/^(https?:|data:|blob:|\/|\.\.)/.test(s)) return;
    i.dataset.demo = "1"; i.src = "../" + s;
  }, true);

  /* ---------- faixa da demonstração ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    document.title = "Demonstração · " + document.title;
    if (window.top !== window) return;
    var pg = location.pathname.split("/").pop(), ehAluno = pg === "aluno.html" || /[?&](aluno=1|ctx=aluno)/.test(location.search);
    var b = document.createElement("div"); b.className = "no-print";
    b.style.cssText = "display:flex;align-items:center;gap:6px;background:#1C1812;color:#E9E2D8;font:600 12.5px/1.2 system-ui,sans-serif;padding:6px 12px;box-sizing:border-box";
    var est = "color:inherit;text-decoration:none;padding:9px 11px;border-radius:9px;";
    b.innerHTML = '<span style="flex:1;min-width:0">Dados fictícios</span>' +
      '<a style="' + est + (ehAluno ? "" : "background:#3a332a;color:#fff") + '" href="longevus-app.html">Painel</a>' +
      '<a style="' + est + (ehAluno ? "background:#3a332a;color:#fff" : "") + '" href="aluno.html">Aluno</a>' +
      '<a style="' + est + '" href="#" data-zerar="1">Reiniciar</a>';
    b.querySelector("[data-zerar]").addEventListener("click", function (e) { e.preventDefault(); clearTimeout(tLS); clearTimeout(tDB); tLS = tDB = null; db = null; mem = {}; ss.clear(); location.href = ehAluno ? "aluno.html" : "longevus-app.html"; });
    document.body.insertBefore(b, document.body.firstChild);
  });
})();
