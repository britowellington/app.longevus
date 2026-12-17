// Longevus · Jornada semanal do aluno (painel do professor). Sem Babel.
(function() {
  const { useState, useEffect } = React;
  const h = React.createElement;
  const SUPA_URL = "https://jpduxfbigcdxmtcozqpp.supabase.co";
  const SUPA_KEY = "sb_publishable_VZSgcxu5ps3eR9UAjuRr4Q_B65WTx_h";
  const supa = () => window.__LV_SUPA;
  const LAR = "#FF5603";
  const NOMES = { A: "Treino A", B: "Treino B", C: "Treino C", D: "Treino D", FB: "Full Body", FBA: "Full Body A", FBB: "Full Body B", FBC: "Full Body C", FBD: "Full Body D", FBE: "Full Body E", SUP: "Superior", INF: "Inferior", PUSH: "Push", PULL: "Pull", LEGS: "Legs", PEITO: "Peito", COSTAS: "Costas", PERNA: "Perna", OMBRO: "Ombro", EMP: "Empurrar", PUX: "Puxar", X1: "Treino extra", X2: "Treino extra", X3: "Treino extra", X4: "Treino extra" };
  const ERGOS = { esteira: "Esteira", bike: "Bike", eliptico: "Elíptico", caminhada: "Caminhada", corrida: "Corrida", natacao: "Natação" };
  const EXTRA_NOME = { caminhada: "caminhada", corrida: "corrida", bicicleta: "bicicleta", natacao: "natação", hidro: "hidroginástica", danca: "dança", pilates: "pilates", yoga: "yoga", musculacao: "musculação extra" };
  const EXTRA_CARDIO = ["caminhada", "corrida", "bicicleta", "natacao", "hidro", "danca"];
  const extrasTxt = (l) => {
    const g = {};
    (l || []).forEach((x) => { g[x.rotulo] = (g[x.rotulo] || 0) + 1; });
    const p = Object.keys(g).map((k) => g[k] === 1 ? "1 sessão de " + k : g[k] + " de " + k);
    return p.length > 1 ? p.slice(0, -1).join(", ") + " e " + p[p.length - 1] : p[0] || "";
  };
  const ESF = { 1: "leve", 2: "leve a moderado", 3: "moderado", 4: "moderado a intenso", 5: "intenso" };
  const DSEM = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const pad = (n) => String(n).padStart(2, "0");
  const isoDe = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const hojeISO = () => isoDe(new Date());
  const maisDias = (s, n) => {
    const d = new Date(s + "T12:00:00");
    d.setDate(d.getDate() + n);
    return isoDe(d);
  };
  const segundaDe = (s) => {
    const d = new Date(s + "T12:00:00");
    d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return isoDe(d);
  };
  const semanaPassada = () => maisDias(segundaDe(hojeISO()), -7);
  const dm = (s) => s ? s.slice(8, 10) + "/" + s.slice(5, 7) : "";
  const diaSem = (s) => DSEM[new Date(s + "T12:00:00").getDay()];
  const num = (v) => {
    const n = parseFloat(String(v == null ? "" : v).replace(",", "."));
    return isNaN(n) ? 0 : n;
  };
  const fmtKg = (v) => (Math.round(v * 10) / 10).toFixed(1).replace(".", ",");
  const plural = (n, a, b) => n === 1 ? a : b;
  const primeiroNome = (st) => String(st && st.name || "").trim().split(/\s+/)[0] || "";

  const api = {
    async headers() {
      const r = await supa().auth.getSession();
      const token = r && r.data && r.data.session && r.data.session.access_token || SUPA_KEY;
      return { "apikey": SUPA_KEY, "Authorization": "Bearer " + token };
    },
    async carregar(studentId) {
      const hd = await this.headers();
      const q = (path) => fetch(SUPA_URL + "/rest/v1/" + path, { headers: hd }).then((r) => r.ok ? r.json() : []).catch(() => []);
      const id = encodeURIComponent(studentId);
      const [rp, rs, rc, rq, rg, rx] = await Promise.all([
        q("programs?select=data&student_id=eq." + id + "&limit=50"),
        q("sessions?select=id,data&student_id=eq." + id + "&limit=1000"),
        q("checkins?select=id,data&student_id=eq." + id + "&type=eq.pos_treino&limit=500"),
        q("checkins?select=id,data&student_id=eq." + id + "&type=eq.pre_treino&limit=500"),
        q("gasto_atividades?select=id,data&student_id=eq." + id + "&limit=1000"),
        q("atividades_extras?select=id,data&student_id=eq." + id + "&limit=500")
      ]);
      const dados = (l) => (l || []).filter((x) => x && x.data).map((x) => ({ ...x.data, __id: x.id }));
      return { progs: (rp || []).map((x) => x && x.data).filter(Boolean), sess: dados(rs), ckPos: dados(rc), ckPre: dados(rq), gasto: dados(rg), extrasProf: dados(rx) };
    }
  };

  // ---------- leitura da semana ----------
  const programaDa = (progs, fim) => {
    // Plano da nova periodização só conta a partir do início; no plano anual, vale o ciclo da semana.
    const l = (progs || []).filter((p) => p && !p.anual && !(p.periodizacao && String(p.dataInicio || "") > fim)).sort((a, b) => String(b.criadoEm || "").localeCompare(String(a.criadoEm || "")) || String(b.dataInicio || "").localeCompare(String(a.dataInicio || "")));
    return l.find((p) => String(p.criadoEm || "").slice(0, 10) <= fim) || l[0] || null;
  };
  const nomeTreino = (prog, t) => (prog && prog.nomesTreinos && prog.nomesTreinos[t] || "").trim() || NOMES[t] || t || "Treino";
  const treinosSemana = (d, ini, fim) => {
    const prog = programaDa(d.progs, fim);
    const dentro = (s) => s && s.date >= ini && s.date <= fim;
    const seq = prog ? [...new Set(prog.divisao && prog.divisao.sequencia || [])] : [];
    const cfg = prog && prog.cardio && prog.cardio.treinos || {};
    const comCardio = Object.keys(cfg).filter((t) => cfg[t] && ERGOS[cfg[t].ergo]);
    const freq = prog ? parseInt(prog.freq) || seq.length || 0 : 0;
    const ckDe = (s) => d.ckPos.find((k) => k.date === s.date && k.treinoKey && k.treinoKey === s.treinoKey) || d.ckPos.find((k) => k.date === s.date && k.source === "professor_presencial") || d.ckPos.find((k) => k.date === s.date && !k.treinoKey);
    const musc = d.sess.filter((s) => dentro(s) && s.treinoKey && s.source !== "cardio_separado" && s.source !== "atividade_extra").sort((a, b) => (a.date + (a.createdAt || "")).localeCompare(b.date + (b.createdAt || ""))).map((s) => {
      const ck = ckDe(s) || {};
      const tot = parseInt(s.totalEx) || 0, feitos = parseInt(s.completedEx) || 0;
      const parcial = ck.completude === "parcial" || ck.completude === "nao" || tot && feitos < tot;
      return {
        date: s.date, treinoKey: s.treinoKey, nome: nomeTreino(prog, s.treinoKey), status: parcial ? "parcial" : "completo",
        presencial: s.source === "professor_presencial" || ck.source === "professor_presencial",
        duracao: num(ck.duracao), esforco: ESF[ck.esforco] || "", tot, feitos,
        kcal: num(ck.musculacaoKcal), relogio: ck.musculacaoKcalFonte === "relogio",
        dor: ck.dor && ck.dor !== "nenhuma" ? ck.dor : "", obs: String(ck.obs || "").trim(), coment: String(s.comentarioProf || "").trim()
      };
    });
    const cardios = d.sess.filter((s) => dentro(s) && s.source === "cardio_separado").map((s) => {
      const c = s.cardio || {};
      const fr = c.fracao != null ? num(c.fracao) : 1;
      const tot = num(c.total);
      const min = num(s.cardioMin) || tot;
      return {
        date: s.date, treinoKey: s.cardioTreinoKey, ergo: ERGOS[c.ergo || s.cardioErgo] || "Cardio", min, total: tot,
        status: fr < 0.95 ? "parcial" : "completo", texto: c.texto || "", kcal: num(s.cardioKcal),
        relogio: s.cardioKcalFonte === "relogio", fc: num(s.cardioFcMedia), createdAt: s.createdAt || ""
      };
    });
    d.ckPos.filter((k) => dentro(k) && k.source === "professor_presencial" && num(k.cardioMin)).forEach((k) => {
      cardios.push({ date: k.date, treinoKey: null, ergo: ERGOS[k.cardioErgo] || "Cardio", min: num(k.cardioMin), total: num(k.cardioMin), status: "completo", texto: "presencial", kcal: num(k.cardioKcal), relogio: k.cardioKcalFonte === "relogio", fc: num(k.cardioFcMedia), createdAt: k.createdAt || "" });
    });
    cardios.sort((a, b) => (a.date + a.createdAt).localeCompare(b.date + b.createdAt));
    const naoFeitos = [];
    musc.forEach((m) => {
      const tr = cfg[m.treinoKey];
      if (!tr || !ERGOS[tr.ergo] || tr.onde === "separado") return;
      if (cardios.some((c) => c.date === m.date)) return;
      naoFeitos.push({ date: m.date, ergo: ERGOS[tr.ergo], obs: "previsto junto do " + m.nome });
    });
    const cardioPrev = seq.length && comCardio.length ? Math.round(freq * comCardio.length / seq.length) : 0;
    const resto = Math.max(0, cardioPrev - cardios.length - naoFeitos.length);
    const minCardio = Math.round(cardios.reduce((s, c) => s + c.min, 0));
    const extras = [];
    (d.gasto || []).filter((g) => dentro(g)).forEach((g) => {
      const mod = g.modalidade || String(g.tipo || "").split("_")[0];
      extras.push({ date: g.date, rotulo: EXTRA_NOME[mod] || g.rotulo || "atividade extra", cardio: !!EXTRA_NOME[mod] && EXTRA_CARDIO.indexOf(mod) >= 0, min: num(g.minutos), kcal: num(g.kcal), origem: "aluno", createdAt: g.createdAt || "" });
    });
    d.sess.filter((s) => dentro(s) && s.source === "atividade_extra").forEach((s) => {
      const ax = (d.extrasProf || []).find((x) => x.__id === s.atividadeExtraId || x.id === s.atividadeExtraId) || {};
      const tit = String(ax.titulo || "").trim();
      const mod = Object.keys(EXTRA_NOME).find((k) => tit.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").indexOf(k) >= 0 || k === "bicicleta" && /\bbike\b/i.test(tit));
      extras.push({ date: s.date, rotulo: mod ? EXTRA_NOME[mod] : tit ? tit.charAt(0).toLowerCase() + tit.slice(1) : "atividade extra", cardio: EXTRA_CARDIO.indexOf(mod) >= 0, min: 0, kcal: 0, origem: "professor", createdAt: s.createdAt || "" });
    });
    extras.sort((a, b) => (a.date + a.createdAt).localeCompare(b.date + b.createdAt));
    const extrasCardio = extras.filter((x) => x.cardio).length;
    const hj = hojeISO();
    const fimEf = fim < hj ? fim : hj;
    const diasSemana = fimEf < ini ? 0 : Math.round((new Date(fimEf + "T12:00:00") - new Date(ini + "T12:00:00")) / 864e5) + 1;
    const diasAtivos = new Set([...musc, ...cardios, ...extras].map((x) => x.date)).size;
    const pre = d.ckPre.filter((k) => dentro(k));
    const media = (f) => {
      const v = pre.map(f).map(num).filter((x) => x > 0);
      return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0;
    };
    return { prog, freq, musc, cardios, naoFeitos, resto, cardioPrev, minCardio, extras, extrasCardio, diasAtivos, diasSemana, disp: media((k) => k.disposicao), sono: media((k) => k.sono), nPre: pre.length };
  };
  const DISP = (v) => v >= 4.5 ? "animado" : v >= 3.5 ? "disposto" : v >= 2.5 ? "neutro" : "cansado";
  const SONO = (v) => v >= 3.5 ? "ótimo" : v >= 2.5 ? "bom" : v >= 1.5 ? "regular" : "ruim";

  // Balanço energético conforme o objetivo: v > 0 é déficit, v < 0 é superávit
  const balSt = (obj, meta, v) => {
    if (obj === "emagrecer" && meta) return v > meta * 1.5 ? "excesso" : v > meta * 1.2 ? "acima" : v >= meta * 0.8 ? "ok" : v > 0 ? "baixo" : "contra";
    if (obj === "massa" && meta) return -v >= meta * 0.8 ? "ok" : v < 0 ? "baixo" : "contra";
    if (obj === "manter") return Math.abs(v) <= 200 ? "ok" : "baixo";
    return null;
  };
  const balanco = (a) => {
    if (!a || a.deficitMedio == null) return null;
    const v = a.deficitMedio, obj = a.objetivo, meta = a.metaAjuste;
    const alvo = obj === "emagrecer" && meta ? "déficit de " + meta + " kcal" : obj === "massa" && meta ? "superávit de " + meta + " kcal" : obj === "manter" ? "manter o peso" : null;
    return { tipo: v >= 0 ? "Déficit" : "Superávit", abs: Math.abs(v), alvo, st: balSt(obj, meta, v), obj, meta };
  };
  const faltaSup = (a) => a && a.objetivo === "massa" && a.metaAjuste && a.deficitMedio != null && -a.deficitMedio < a.metaAjuste * 0.8 ? Math.round(a.metaAjuste + a.deficitMedio) : 0;
  const r10 = (n) => Math.round(n / 10) * 10;
  const fmtK = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  // Sugestões para fechar as calorias que faltaram, só com alimentos do plano da nutricionista
  const SUG_FORA = /\bch[aá]\b|^[aá]gua|azeite|salada|legumes|molho|caf[eé]\b/i;
  const REF_NOME = { cafe: "o café da manhã", almoco: "o almoço", jantar: "o jantar" };
  const sugestoes = (plano, falta, protBaixa, seed) => {
    if (!plano || !falta || falta < 80) return [];
    const ok = (x) => x && x.nome && num(x.kcal) >= 40 && !SUG_FORA.test(x.nome);
    const uniq = (l) => l.filter((x, i) => l.findIndex((y) => y.nome.toLowerCase() === x.nome.toLowerCase()) === i);
    const ord = (l) => l.slice().sort(protBaixa ? (a, b) => num(b.prot) / num(b.kcal) - num(a.prot) / num(a.kcal) : (a, b) => num(b.kcal) - num(a.kcal));
    const gira = (l, k) => l.length ? l.slice(k % l.length).concat(l.slice(0, k % l.length)) : l;
    const monta = (l) => {
      const out = [];
      let k = 0, p = 0;
      for (const x of l) {
        if (out.length >= 4 || k >= falta * 0.85) break;
        if (k + num(x.kcal) > falta) continue;
        out.push(x); k += num(x.kcal); p += num(x.prot);
      }
      return out.length && k >= falta * 0.5 ? { itens: out, kcal: k, prot: p } : null;
    };
    const res = [];
    // Lanche: no máximo uma opção de cada item do plano (o item ou uma das substituições dele)
    const slots = gira((plano.lanche_tarde || []).concat(plano.lanche_manha || []).map((i) => [i].concat(i.subs || []).filter(ok)).filter((l) => l.length), seed);
    let lanche = null;
    {
      const out = [];
      let k = 0, p = 0;
      slots.forEach((op, si) => {
        if (out.length >= 4 || k >= falta * 0.85) return;
        const x = gira(ord(op), Math.floor(seed / Math.max(1, slots.length)) + si).find((o) => k + num(o.kcal) <= falta && !out.some((y) => y.nome.toLowerCase() === o.nome.toLowerCase()));
        if (x) { out.push(x); k += num(x.kcal); p += num(x.prot); }
      });
      if (out.length && k >= falta * 0.5) lanche = { itens: out, kcal: k, prot: p };
    }
    if (lanche) res.push({ tipo: "Um lanche a mais", ...lanche });
    const refs = ["cafe", "almoco", "jantar"];
    for (let i = 0; i < refs.length && res.length < 2; i++) {
      const r = refs[(i + seed) % refs.length];
      const c = monta(ord(uniq((plano[r] || []).filter(ok)).filter((x) => !lanche || !lanche.itens.some((y) => y.nome === x.nome))));
      if (c) res.push({ tipo: (res.length ? "Ou reforçar " : "Reforçar ") + REF_NOME[r] + " com mais", ...c });
    }
    return res;
  };
  const itemTxt = (x) => x.nome.charAt(0).toLowerCase() + x.nome.slice(1) + (x.qtd ? " (" + x.qtd + ")" : "");
  const listaTxt = (l) => l.length > 1 ? l.slice(0, -1).join(", ") + " e " + l[l.length - 1] : l[0] || "";
  const sugTxt = (s) => s.tipo + ": " + listaTxt(s.itens.map(itemTxt)) + ". Dá cerca de " + r10(s.kcal) + " kcal e " + Math.round(s.prot) + " g de proteína";
  const faltaKcal = (a) => {
    const mf = metaFixa(a);
    return mf && mf.st === "faltou" ? -mf.dif : faltaSup(a);
  };
  const sugDe = (a, seed) => sugestoes(a && a.planoRefeicoes, faltaKcal(a), !!(a && a.protMedia != null && a.metaProt && a.protMedia < a.metaProt), seed || 0);

  // Meta fixa do plano (nutricionista): compara o consumo médio com as kcal do plano
  const metaFixa = (a) => {
    if (!a || a.objetivo !== "fixa" || !a.metaKcal || !a.kcalMedia) return null;
    const dif = a.kcalMedia - a.metaKcal, pct = a.kcalMedia / a.metaKcal;
    return { meta: a.metaKcal, media: a.kcalMedia, dif, st: pct < 0.9 ? "faltou" : pct > 1.1 ? "passou" : "ok" };
  };
  const BAL_COR = { ok: "#15803d", acima: "#15803d", excesso: "#b45309", baixo: "#b45309", contra: "#b91c1c" };
  const destaques = (t, a) => {
    const out = [];
    const ok = (x) => out.push(["ok", x]), at = (x) => out.push(["at", x]);
    const nm = t.musc.length, np = t.freq;
    if (t.extras.length) (t.diasAtivos >= 3 ? ok : at)("Ativo em " + t.diasAtivos + " de " + t.diasSemana + " dias, com " + extrasTxt(t.extras) + " por conta própria");
    if (np) nm >= np ? ok("Fez " + (nm > 1 ? "os " + nm + " treinos" : "o treino") + " de musculação previsto" + (nm > 1 ? "s" : "")) : at("Musculação: " + nm + " de " + np + " treinos");
    const parc = t.musc.filter((m) => m.status === "parcial");
    if (parc.length) at(parc.length + " " + plural(parc.length, "treino ficou parcial", "treinos ficaram parciais") + (parc.some((m) => m.obs) ? ", com observação do aluno" : ""));
    const dores = t.musc.filter((m) => m.dor === "moderada" || m.dor === "alta");
    if (dores.length) at("Relatou dor " + dores.map((m) => m.dor).join(" e ") + " em " + dores.length + " " + plural(dores.length, "treino", "treinos"));
    const nc = t.cardios.length, cp = t.cardioPrev;
    if (cp) nc >= cp ? ok("Fez " + nc + " de " + cp + " cardios previstos") : at("Cardio: " + nc + " de " + cp + " previstos" + (t.extrasCardio ? ", mais " + t.extrasCardio + " " + plural(t.extrasCardio, "extra", "extras") : ""));
    if (nc) t.minCardio >= 150 ? ok(t.minCardio + " min de cardio, acima dos 150 min recomendados") : at("Cardio somou " + t.minCardio + " de 150 min recomendados");
    if (a) {
      if (a.registrados >= 5) ok("Registrou a alimentação em " + a.registrados + " de 7 dias");
      else at("Alimentação registrada em " + a.registrados + " de 7 dias");
      const b = balanco(a);
      const fs = faltaSup(a), mf = metaFixa(a);
      if (mf) mf.st === "ok" ? ok("Consumo médio de " + fmtK(mf.media) + " kcal, dentro da meta do plano (" + fmtK(mf.meta) + " kcal)") : at("Consumo médio de " + fmtK(mf.media) + " kcal, " + (mf.st === "faltou" ? "faltaram " + fmtK(-mf.dif) : "passou " + fmtK(mf.dif)) + " kcal/dia da meta do plano (" + fmtK(mf.meta) + " kcal)");
      else if (fs) at(b.st === "baixo" ? "Superávit médio de " + b.abs + " kcal, faltam " + fs + " kcal/dia para a meta de " + a.metaAjuste : "Faltaram " + fs + " kcal/dia para o superávit de " + a.metaAjuste + " kcal (comeu " + b.abs + " kcal abaixo do gasto)");
      else if (b && b.alvo) b.st === "acima" ? ok(b.tipo + " médio de " + b.abs + " kcal, acima da meta (" + b.alvo + ")") : b.st === "excesso" ? at(b.tipo + " médio de " + b.abs + " kcal, bem acima da meta (" + b.alvo + "). Atenção à massa muscular") : b.st === "ok" ? ok(b.tipo + " médio de " + b.abs + " kcal, dentro da meta (" + b.alvo + ")") : at(b.tipo + " médio de " + b.abs + " kcal, e a meta é " + b.alvo);
      if (a.protMedia != null && a.metaProt) a.protMedia >= a.metaProt ? ok("Proteína média de " + a.protMedia + " g, dentro da meta") : at("Proteína média de " + a.protMedia + " g, abaixo da meta de " + a.metaProt + " g");
      if (a.aguaMeta) a.aguaReg ? a.aguaDiasMeta >= 5 ? ok("Bateu a meta de água em " + a.aguaDiasMeta + " dias") : at("Meta de água em " + a.aguaDiasMeta + " de 7 dias") : at("Não registrou a água na semana");
      if (a.pesoVar != null && a.pesoVar < 0) ok("Peso " + fmtKg(Math.abs(a.pesoVar)) + " kg menor desde a última pesagem");
    }
    return out;
  };

  const focoAluno = (t, a) => {
    const f = [];
    if (a && a.protMedia != null && a.metaProt && a.protMedia < a.metaProt) f.push("caprichar na proteína (a meta é " + a.metaProt + " g e a média foi " + a.protMedia + " g)");
    const faltaC = t.cardioPrev - t.cardios.length - t.extrasCardio;
    if (faltaC > 0) f.push("encaixar " + (faltaC === 1 ? "mais 1 cardio" : "mais " + faltaC + " cardios"));
    if (t.freq && t.musc.length < t.freq) f.push("completar os " + t.freq + " treinos de musculação");
    if (a && a.registrados < 5) f.push("registrar a alimentação todos os dias");
    else if (metaFixa(a) && metaFixa(a).st === "faltou") f.push("chegar às " + fmtK(a.metaKcal) + " kcal do seu plano (faltaram cerca de " + r10(-metaFixa(a).dif) + " por dia)");
    else if (metaFixa(a) && metaFixa(a).st === "passou") f.push("ficar mais perto das " + fmtK(a.metaKcal) + " kcal do seu plano");
    else if (faltaSup(a)) f.push("acrescentar cerca de " + r10(faltaSup(a)) + " kcal por dia, como um lanche a mais do seu plano");
    else if (balanco(a) && balanco(a).st === "excesso") f.push("comer um pouco mais para ficar perto do déficit de " + a.metaAjuste + " kcal e preservar a massa muscular");
    else if (balanco(a) && balanco(a).st && balanco(a).st !== "ok" && balanco(a).st !== "acima") f.push(a.objetivo === "massa" ? "comer um pouco mais para chegar ao superávit de " + a.metaAjuste + " kcal" : a.objetivo === "emagrecer" ? "chegar mais perto do déficit de " + a.metaAjuste + " kcal" : "equilibrar a alimentação para manter o peso");
    if (a && a.aguaMeta && a.aguaDiasMeta < 5) f.push("beber mais água ao longo do dia");
    const kc = f.findIndex((x) => x.indexOf("kcal do seu plano") >= 0 || x.indexOf("acrescentar cerca de") === 0);
    if (kc > 0) f.unshift(f.splice(kc, 1)[0]);
    return f.slice(0, 2);
  };
  const mensagem = (st, t, a, tom, cg, seed) => {
    const sug = faltaKcal(a) ? sugDe(a, seed) : [];
    const cm = cogMsg(cg, tom);
    const nome = primeiroNome(st);
    const nm = t.musc.length, np = t.freq, nc = t.cardios.length, cp = t.cardioPrev;
    const parc = t.musc.filter((m) => m.status === "parcial");
    if (tom === "d") {
      const l = [];
      if (np) l.push("• Musculação: " + nm + " de " + np + (parc.length ? " (" + parc.length + " " + plural(parc.length, "parcial", "parciais") + ")" : ""));
      if (cp || nc) l.push("• Cardio: " + nc + (cp ? " de " + cp : "") + (nc ? " · " + t.minCardio + " min" : ""));
      if (t.extras.length) l.push("• Atividades extras: " + extrasTxt(t.extras));
      if (t.extras.length) l.push("• Dias ativos: " + t.diasAtivos + " de " + t.diasSemana);
      if (a) {
        l.push("• Alimentação registrada: " + a.registrados + " de 7 dias");
        if (metaFixa(a)) l.push("• Consumo médio: " + fmtK(a.kcalMedia) + " kcal (meta do plano: " + fmtK(a.metaKcal) + " kcal)");
        else if (faltaSup(a)) l.push("• Faltaram " + faltaSup(a) + " kcal/dia para o superávit de " + a.metaAjuste + " kcal");
        else if (balanco(a)) l.push("• " + balanco(a).tipo + " médio: " + balanco(a).abs + " kcal" + (balanco(a).alvo ? " (meta: " + balanco(a).alvo + ")" : ""));
        if (a.protMedia != null) l.push("• Proteína média: " + a.protMedia + " g" + (a.metaProt ? " (meta " + a.metaProt + " g)" : ""));
        if (a.aguaMeta) l.push("• Água na meta: " + a.aguaDiasMeta + " de 7 dias");
        if (a.pesoVar != null) l.push("• Peso: " + (a.pesoVar > 0 ? "+" : a.pesoVar < 0 ? "−" : "") + fmtKg(Math.abs(a.pesoVar)) + " kg");
      }
      sug.forEach((s) => l.push("• " + sugTxt(s)));
      cm.linhas.forEach((x) => l.push(x));
      const foco = focoAluno(t, a);
      return nome + ", resumo da semana:\n\n" + l.join("\n") + (foco.length ? "\n\nFoco desta semana: " + foco.join(" e ") + "." : "\n\nSemana redonda. Vamos manter!");
    }
    const p = [];
    p.push("Oi, " + nome + "! Passando para fechar a sua semana 💪");
    const ext = t.extras, exC = ext.filter((x) => x.cardio), exO = ext.filter((x) => !x.cardio);
    if (ext.length) {
      if (t.diasAtivos >= 3) p.push(t.diasAtivos >= t.diasSemana && t.diasSemana >= 7 ? "Você se movimentou todos os dias, 7 de 7. Isso é constância de verdade! 👏" : "Você se movimentou em " + t.diasAtivos + " de " + t.diasSemana + " dias." + (t.diasAtivos >= 5 ? " Isso é constância de verdade! 👏" : ""));
      if (np) p.push(nm >= np ? "Na musculação, você fez " + (nm > 1 ? "os " + nm + " treinos" : "o treino") + " do programa." : "Na musculação, foram " + nm + " de " + np + " treinos.");
      if (cp) p.push("No cardio, você fez " + (nc >= cp ? "os " + cp : nc + " dos " + cp) + " que programamos" + (exC.length ? " e, além deles, mais " + extrasTxt(exC) + "." : "."));
      else if (nc || exC.length) p.push("No cardio, " + [nc ? nc + " " + plural(nc, "sessão", "sessões") + " do programa" : "", exC.length ? extrasTxt(exC) : ""].filter(Boolean).join(" e mais ") + ".");
      if (exO.length) p.push((np || cp || nc || exC.length ? "E ainda encaixou " : "Na semana, você fez ") + extrasTxt(exO) + ".");
    }
    const t1 = [];
    if (ext.length) {} else if (np) t1.push(nm >= np ? "Você fez " + (nm > 1 ? "os " + nm + " treinos" : "o treino") + " de musculação" : "Você fez " + nm + " de " + np + " treinos de musculação");
    if (!ext.length && (cp || nc)) t1.push(nc >= cp && nc ? nc + " " + plural(nc, "cardio", "cardios") + " (" + t.minCardio + " min)" : nc + " de " + cp + " cardios");
    if (t1.length) p.push(t1.join(" e ") + (nm >= np && (!cp || nc >= cp) ? ". Isso é constância de verdade!" : "."));
    if (parc.some((m) => m.obs || m.dor)) p.push("Vi o que você comentou no treino. Vamos ajustar juntos para você treinar com segurança.");
    if (a) {
      const t2 = [];
      if (a.registrados) t2.push("registrou as refeições em " + a.registrados + " de 7 dias");
      const fs = faltaSup(a), mf = metaFixa(a);
      if (mf) t2.push(mf.st === "ok" ? "sua média ficou em " + fmtK(mf.media) + " kcal por dia, dentro da meta de " + fmtK(mf.meta) + " do seu plano" : "sua média ficou em " + fmtK(mf.media) + " kcal por dia")
      else if (balanco(a) && !fs) t2.push("seu " + balanco(a).tipo.toLowerCase() + " ficou em " + balanco(a).abs + " kcal por dia" + (balanco(a).alvo ? balanco(a).st === "acima" ? ", acima da meta de " + a.metaAjuste + ". Disciplina total! 👏" : balanco(a).st === "excesso" ? ", bem acima da meta de " + a.metaAjuste : balanco(a).st === "ok" ? ", dentro da meta" : " (a meta é " + balanco(a).alvo + ")" : ""));
      if (t2.length) p.push(("Você " + t2.join(" e ") + ".").replace("👏.", "👏"));
      if (mf && mf.st === "faltou") p.push("A meta do seu plano é " + fmtK(mf.meta) + " kcal por dia, então ficaram faltando cerca de " + r10(-mf.dif) + " kcal por dia." + (a.objetivoBase === "massa" ? " Para ganhar massa, esse é o ponto principal a acertar." : ""));
      if (mf && mf.st === "passou") p.push("A meta do seu plano é " + fmtK(mf.meta) + " kcal por dia, então passou cerca de " + r10(mf.dif) + " kcal por dia.");
      if (fs) p.push(balanco(a).st === "baixo" ? "Você ficou com " + r10(balanco(a).abs) + " kcal de sobra por dia. Está no caminho, faltam só uns " + r10(fs) + " kcal para a meta." : "Para ganhar massa, a meta é comer " + a.metaAjuste + " kcal a mais do que você gasta. Na média, ficaram faltando cerca de " + r10(fs) + " kcal por dia, então o corpo empatou o que gastou e não sobrou energia para construir músculo.");
      if (faltaKcal(a)) {
        if (sug.length) {
          p.push((sug.length > 1 ? "Duas ideias" : "Uma ideia") + " com alimentos do seu próprio plano para fechar essa diferença:");
          p.push(sug.map((s) => "• " + sugTxt(s) + ".").join("\n\n"));
        } else p.push("Vale alinhar com a sua nutricionista, ou comigo, o melhor jeito de encaixar isso na rotina.");
      }
      if (balanco(a) && balanco(a).st === "acima") p.push("Só não precisa apertar mais que isso: com a proteína em dia, esse ritmo já traz resultado e preserva a sua massa muscular.");
      if (a.pesoVar != null && a.pesoVar < 0) p.push("Na balança, foram " + fmtKg(Math.abs(a.pesoVar)) + " kg a menos. 👏");
    }
    cm.fala.forEach((x) => p.push(x));
    const foco = focoAluno(t, a);
    if (foco.length) p.push("Para esta semana, " + (foco.length > 1 ? "dois ajustes: " : "um ajuste: ") + foco.join(" e ") + ".");
    p.push("Sigo com você. Qualquer dúvida, me chama!");
    return p.join("\n\n");
  };

  // ---------- visual ----------
  const Caixa = ({ children, style }) => h("div", { style: { background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 14, padding: "12px 14px", marginBottom: 12, ...style || {} } }, children);
  const Rot = ({ children, cor }) => h("div", { style: { fontSize: 11, fontWeight: 800, color: cor || "#64748b", letterSpacing: 0.4, textTransform: "uppercase" } }, children);
  const Met = ({ k, v, s, sc, pct, cor }) => h("div", { style: { background: "#f8fafc", borderRadius: 10, padding: "8px 10px", minWidth: 0 } },
    h("div", { style: { fontSize: 11.5, color: "#64748b" } }, k),
    h("div", { style: { fontSize: 18, fontWeight: 800, color: "#0f172a" } }, v),
    pct != null && h("div", { style: { height: 6, background: "#e2e8f0", borderRadius: 3, marginTop: 5 } }, h("div", { style: { width: Math.max(0, Math.min(100, pct)) + "%", height: 6, borderRadius: 3, background: cor || LAR } })),
    s && h("div", { style: { fontSize: 11, color: sc || "#64748b", marginTop: pct != null ? 4 : 0 } }, s));
  const g2 = { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginTop: 8 };
  const ST = { completo: ["✓", "#DCFCE7", "#15803D", "completo"], parcial: ["!", "#FEF3C7", "#B45309", "parcial"], nao: ["✕", "#FEE2E2", "#B91C1C", "não feito"], extra: ["+", "#E0F2FE", "#0369A1", "extra"] };
  const Item = ({ st, titulo, det, obs, rot }) => {
    const c = ST[st];
    return h("div", { style: { display: "flex", gap: 10, padding: "9px 0", borderTop: "1px solid #f1f5f9" } },
      h("div", { style: { width: 26, height: 26, borderRadius: 8, background: c[1], color: c[2], display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800, flexShrink: 0 } }, c[0]),
      h("div", { style: { flex: 1, minWidth: 0 } },
        h("div", { style: { display: "flex", justifyContent: "space-between", gap: 6, alignItems: "baseline" } },
          h("span", { style: { fontWeight: 800, fontSize: 13, color: "#0f172a" } }, titulo),
          h("span", { style: { fontSize: 10.5, fontWeight: 800, borderRadius: 99, padding: "2px 8px", background: c[1], color: c[2], whiteSpace: "nowrap" } }, rot || c[3])),
        det && h("div", { style: { fontSize: 11.5, color: "#64748b", marginTop: 1 } }, det),
        obs && h("div", { style: { fontSize: 11.5, color: "#475569", background: "#f8fafc", borderRadius: 8, padding: "5px 8px", marginTop: 4, lineHeight: 1.4 } }, obs)));
  };
  const ItemExtra = ({ x }) => h(Item, { st: "extra",
    titulo: DSEM[new Date(x.date + "T12:00:00").getDay()] + " " + x.date.slice(8, 10) + " · " + x.rotulo.charAt(0).toUpperCase() + x.rotulo.slice(1) + (x.min ? " · " + Math.round(x.min) + " min" : ""),
    det: [x.kcal ? Math.round(x.kcal) + " kcal" : null, x.origem === "professor" ? "atividade extra passada por você" : "registrada pelo aluno, fora do programa"].filter(Boolean).join(" · ") });
  const Abre = ({ titulo, resumo, aberto, onClick }) => h("button", { type: "button", onClick, "aria-expanded": aberto, style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, width: "100%", background: "none", border: "none", borderTop: "1px solid #f1f5f9", marginTop: 10, padding: "11px 0 9px", cursor: "pointer", fontFamily: "inherit", textAlign: "left" } },
    h("span", { style: { fontSize: 12.5, fontWeight: 800, color: "#0f172a" } }, titulo),
    h("span", { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 11.5, color: "#64748b", whiteSpace: "nowrap" } }, resumo,
      h("span", { style: { width: 26, height: 26, borderRadius: 13, background: "#f1f5f9", color: "#475569", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, transform: aberto ? "rotate(180deg)" : "none", transition: "transform .2s" } }, "▾")));
  const fmtL = (ml) => (Math.round(ml / 100) / 10).toFixed(1).replace(".", ",") + " L";
  const fmtN = (v) => Math.round(v).toLocaleString("pt-BR");
  const Sub = ({ children }) => h("div", { style: { fontSize: 11, fontWeight: 800, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 0.3, margin: "12px 0 0" } }, children);
  const btn = (prim, extra) => ({ flex: 1, height: 44, borderRadius: 12, border: prim ? "none" : "1.5px solid #e2e8f0", background: prim || "#fff", color: prim ? "#fff" : "#475569", fontWeight: 800, fontSize: 13, cursor: "pointer", fontFamily: "inherit", ...extra || {} });

  // ---------- Mente Ativa e Elo 60+ ----------
  const ELO_F = "or=(modelo_id.eq.mente-ativa-30,modelo_id.like.elo60-m*)";
  const mesElo = (id) => id === "mente-ativa-30" ? 1 : Number(String(id || "").replace("elo60-m", "")) || 1;
  const TEMAS_ELO = ["Base", "Força para o dia a dia", "Equilíbrio firme", "Do chão para cima", "Caminhar melhor", "Mãos e braços fortes", "Reação rápida", "Mente e corpo juntos", "Prevenção de quedas", "Fôlego", "Coordenação", "Vitalidade"];
  const AREA_JOGO = { pares: "Memória", sequencia: "Memória", padroes: "Memória", baloes: "Atenção", caca: "Atenção", genio: "Atenção", listar: "Linguagem", completar: "Linguagem" };
  const digC = (v) => String(v || "").replace(/\D/g, "");
  const diaTS = (ts) => ts ? isoDe(new Date(ts)) : "";
  const difD = (a, b) => Math.round((new Date(a + "T12:00:00") - new Date(b + "T12:00:00")) / 864e5);
  const casaElo = (m, st) => {
    const email = String(st.portalEmail || st.email || "").trim().toLowerCase();
    const tel = digC(st.whatsapp || st.phone || st.telefone).slice(-9);
    if (email && Object.values(m || {}).some((v) => typeof v === "string" && v.trim().toLowerCase() === email)) return true;
    const w = digC(m.whatsapp || m.telefone || m.phone).slice(-9);
    return tel.length >= 8 && w && w === tel;
  };
  const menteAtiva = (st) => {
    const l = st && st.mente || {};
    return l.status === "pago" && (!l.vencimento || l.vencimento >= hojeISO()) || l.status === "bonus" && (!l.bonusAte || l.bonusAte >= hojeISO());
  };
  const eloContratado = (m) => !!m && m.status !== "bloqueado" && (m.pagamento_status === "pago" || m.pagamento_status === "isento");
  const eloAtual = (mats) => {
    const hj = hojeISO();
    let cur = null;
    (mats || []).forEach((m) => {
      const vale = (x) => String(x.inicio || "").slice(0, 10) <= hj;
      if (!cur || vale(m) && (!vale(cur) || mesElo(m.modelo_id) > mesElo(cur.modelo_id))) cur = m;
    });
    return cur;
  };
  api.cognitivo = async function(st) {
    const hd = await this.headers();
    const q = (path) => fetch(SUPA_URL + "/rest/v1/" + path, { headers: hd }).then((r) => r.ok ? r.json() : []).catch(() => []);
    const desde = maisDias(hojeISO(), -120);
    const [mr, mats] = await Promise.all([
      q("mente_resultados?select=jogo,pontos,created_at&student_id=eq." + encodeURIComponent(st.id) + "&created_at=gte." + desde + "&order=created_at.desc&limit=1000"),
      q("ma_jornada_matriculas?select=*&" + ELO_F)
    ]);
    const m0 = (mats || []).find((m) => casaElo(m, st));
    const doAluno = m0 ? mats.filter((x) => m0.user_id ? x.user_id === m0.user_id : x.id === m0.id) : [];
    let elo = null;
    if (doAluno.length) {
      const ids = doAluno.map((x) => x.id).join(",");
      const [prog, tes] = await Promise.all([
        q("ma_jornada_progresso?select=matricula_id,dia,concluido_em&matricula_id=in.(" + ids + ")"),
        q("ma_jornada_testes?select=*&matricula_id=in.(" + ids + ")")
      ]);
      elo = { mats: doAluno, prog: prog || [], tes: tes || [] };
    }
    return { mente: mr || [], elo };
  };
  const cogSemana = (cg, st, ini, fim) => {
    if (!cg) return null;
    const out = { mente: null, elo: null };
    const mr = cg.mente || [];
    if (menteAtiva(st)) {
      const sem = mr.filter((r) => { const d = diaTS(r.created_at); return d >= ini && d <= fim; });
      const antes = mr.filter((r) => { const d = diaTS(r.created_at); return d < ini && d >= maisDias(ini, -28); });
      const dias = {};
      sem.forEach((r) => { dias[diaTS(r.created_at)] = true; });
      const media = (l, j) => { const v = l.filter((r) => r.jogo === j).map((r) => num(r.pontos)).filter((x) => x > 0); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };
      const porArea = {};
      Object.keys(AREA_JOGO).forEach((j) => {
        const a = media(sem, j), b = media(antes, j);
        if (a && b) (porArea[AREA_JOGO[j]] = porArea[AREA_JOGO[j]] || []).push((a - b) / b * 100);
      });
      const areas = Object.keys(porArea).map((k) => ({ area: k, pct: Math.round(porArea[k].reduce((x, y) => x + y, 0) / porArea[k].length) })).sort((x, y) => y.pct - x.pct);
      const ult = mr.length ? diaTS(mr[0].created_at) : "";
      out.mente = { dias, nDias: Object.keys(dias).length, jogos: sem.length, areas, ult, ativo: menteAtiva(st) };
    }
    const e = cg.elo;
    const cur = e && eloAtual(e.mats);
    if (cur && eloContratado(cur)) {
      const hj = hojeISO();
      const daCur = e.prog.filter((p) => p.matricula_id === cur.id);
      const ultimo = daCur.reduce((x, p) => Math.max(x, Number(p.dia) || 0), 0);
      const sem = e.prog.filter((p) => { const d = diaTS(p.concluido_em); return d >= ini && d <= fim; });
      const dias = {};
      sem.forEach((p) => { dias[diaTS(p.concluido_em)] = true; });
      const ultData = e.prog.reduce((x, p) => { const d = diaTS(p.concluido_em); return d > x ? d : x; }, "");
      const semAula = difD(hj, ultData || diaTS(cur.created_at) || hj);
      const mesId = {};
      e.mats.forEach((x) => { mesId[x.id] = mesElo(x.modelo_id); });
      const tes = e.tes.filter((t) => mesId[t.matricula_id]).map((t) => Object.assign({ mes: mesId[t.matricula_id] }, t)).sort((a, b) => a.mes - b.mes || a.dia - b.dia);
      const mes = mesElo(cur.modelo_id);
      const pag = cur.status === "bloqueado" ? "bloqueado" : cur.pagamento_status === "isento" ? "bônus" : cur.pagamento_status === "pago" ? "pago" : "aguardando pagamento";
      out.elo = { mes, tema: TEMAS_ELO[mes - 1] || "", dia: ultimo, aulas: sem.length, dias, semAula, parado: cur.status === "ativo" && ultimo < 30 && semAula >= 3, concluiu: ultimo >= 30, primeiro: tes[0] || null, ultimoTeste: tes.length > 1 ? tes[tes.length - 1] : null, pag, inicio: String(cur.inicio || "").slice(0, 10), whatsapp: cur.whatsapp };
    }
    return out.mente || out.elo ? out : null;
  };
  const Pontos = ({ ini, dias, cor }) => h("div", { style: { display: "flex", gap: 5, marginTop: 8 } }, [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const d = maisDias(ini, i), on = dias && dias[d];
    return h("div", { key: i, style: { flex: 1, textAlign: "center", fontSize: 9.5, fontWeight: 700, color: "#94a3b8" } }, h("div", { style: { height: 20, borderRadius: 6, background: on ? cor : "#f1f5f9", marginBottom: 3 } }), DSEM[new Date(d + "T12:00:00").getDay()].slice(0, 1));
  }));
  const pctTxt = (p) => (p > 0 ? "+" : p < 0 ? "−" : "") + Math.abs(p) + "%";
  const IcMente = () => h("svg", { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "#7c3aed", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" }, h("path", { d: "M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24A2.5 2.5 0 0 1 9.5 2Z" }), h("path", { d: "M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 4.96.44 2.5 2.5 0 0 0 2.96-3.08 3 3 0 0 0 .34-5.58 2.5 2.5 0 0 0-1.32-4.24A2.5 2.5 0 0 0 14.5 2Z" }));
  const IcElo = () => h("svg", { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: LAR, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" }, h("path", { d: "M9 17H7A5 5 0 0 1 7 7h2" }), h("path", { d: "M15 7h2a5 5 0 1 1 0 10h-2" }), h("path", { d: "M8 12h8" }));
  const Titulo = ({ ic, txt, pill, pb, pc }) => h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } },
    h("div", { style: { display: "flex", alignItems: "center", gap: 7 } }, h(ic), h(Rot, null, txt)),
    pill && h("span", { style: { fontSize: 10.5, fontWeight: 800, borderRadius: 99, padding: "3px 9px", background: pb, color: pc, whiteSpace: "nowrap" } }, pill));
  const CaixaMente = ({ m, ini }) => h(Caixa, null,
    h(Titulo, { ic: IcMente, txt: "Mente Ativa", pill: m.nDias + " " + plural(m.nDias, "dia", "dias"), pb: "#f5f3ff", pc: "#7c3aed" }),
    h(Pontos, { ini, dias: m.dias, cor: "#7c3aed" }),
    h("div", { style: g2 },
      h(Met, { k: "Jogos na semana", v: String(m.jogos), s: m.ult ? "último em " + dm(m.ult) : "nenhum jogo ainda" }),
      h(Met, { k: m.areas.length ? "Áreas" : "Comparação", v: m.areas.length ? m.areas[0].area + " " + pctTxt(m.areas[0].pct) : "—", s: m.areas.length > 1 ? m.areas.slice(1).map((a) => a.area + " " + pctTxt(a.pct)).join(" · ") : m.areas.length ? "vs. 4 semanas antes" : "precisa de jogos nas semanas anteriores", sc: m.areas.length && m.areas[m.areas.length - 1].pct < 0 ? "#b91c1c" : null })),
    !m.ativo && h("div", { style: { fontSize: 11.5, color: "#94a3b8", marginTop: 8 } }, "Acesso não está liberado agora. Veja na aba Vitrine."));
  const CaixaElo = ({ e, ini, st, aberto, onAbre }) => {
    const wa = () => {
      let tel = digC(e.whatsapp || st.phone);
      if (tel && tel.length <= 11) tel = "55" + tel;
      window.open("https://wa.me/" + tel + "?text=" + encodeURIComponent("Oi, " + primeiroNome(st) + "! Aqui é " + LVMarca.o + ". Senti sua falta nas aulas do Elo 60+. Tudo bem por aí? Bora retomar hoje?"), "_blank");
    };
    const T = [["Levantar 30 s", "forca_reps", ""], ["Um pé", "equilibrio_seg", " s"], ["Memória", "memoria_nivel", ""]];
    const p0 = e.primeiro, p1 = e.ultimoTeste;
    return h(Caixa, null,
      h(Titulo, { ic: IcElo, txt: "Elo 60+", pill: "Mês " + e.mes + (e.tema ? " · " + e.tema : ""), pb: "#fff4ee", pc: "#c2410c" }),
      h("div", { style: { fontSize: 12, color: "#475569", marginTop: 6 } }, (e.concluiu ? "Concluiu o mês" : "Dia " + e.dia + " de 30") + " · " + e.aulas + " " + plural(e.aulas, "aula", "aulas") + " na semana · " + e.pag),
      h(Pontos, { ini, dias: e.dias, cor: LAR }),
      e.parado && h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: "7px 9px", marginTop: 8, fontSize: 12, color: "#b91c1c", fontWeight: 700 } }, "Sem aula há " + e.semAula + " dias",
        h("button", { type: "button", onClick: wa, style: { background: "#16A34A", color: "#fff", border: "none", borderRadius: 8, padding: "6px 10px", fontSize: 11.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, "WhatsApp")),
      h(Abre, { titulo: "Testes · dia 1 › agora", resumo: p0 ? (p1 ? "Mês " + p1.mes + " · dia " + p1.dia : "só o dia 1") : "sem teste", aberto, onClick: onAbre }),
      aberto && (!p0 ? h("div", { style: { fontSize: 12, color: "#94a3b8" } }, "Ainda não fez o teste do dia 1.") : h("div", null,
        h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 6 } }, T.map(([n, k, u]) => {
          const a = p0[k], b = p1 ? p1[k] : null, sobe = b != null && a != null && Number(b) > Number(a);
          return h("div", { key: k, style: { background: "#f8fafc", borderRadius: 9, padding: "7px 4px", textAlign: "center", fontSize: 11, color: "#64748b" } }, n, h("div", { style: { fontSize: 14, fontWeight: 800, color: "#0f172a" } }, (a == null ? "-" : Number(a) + u) + (p1 ? " › " + (b == null ? "-" : Number(b) + u) : "")), sobe && h("div", { style: { color: "#15803d", fontWeight: 800 } }, "melhorou"));
        })),
        (p1 || p0).percepcao != null && h("div", { style: { fontSize: 12, color: "#475569", marginTop: 6 } }, "Como se sente: ", h("b", null, String((p1 || p0).percepcao))))));
  };
  const cogMsg = (c, tom) => {
    if (!c) return { linhas: [], fala: [] };
    const linhas = [], fala = [];
    const m = c.mente, e = c.elo;
    if (m) {
      linhas.push("• Mente Ativa: " + m.nDias + " de 7 dias · " + m.jogos + " " + plural(m.jogos, "jogo", "jogos") + (m.areas.length && m.areas[0].pct > 0 ? " · " + m.areas[0].area.toLowerCase() + " " + pctTxt(m.areas[0].pct) : ""));
      if (m.nDias) fala.push("Na Mente Ativa você jogou em " + m.nDias + " " + plural(m.nDias, "dia", "dias") + (m.areas.length && m.areas[0].pct > 0 ? " e a " + m.areas[0].area.toLowerCase() + " subiu " + m.areas[0].pct + "%" : "") + ". 🧠");
      else if (m.ativo) fala.push("Na Mente Ativa, que tal separar uns minutinhos por dia para os jogos nesta semana? 🧠");
    }
    if (e) {
      linhas.push("• Elo 60+: " + e.aulas + " " + plural(e.aulas, "aula", "aulas") + " · " + (e.concluiu ? "mês " + e.mes + " concluído" : "dia " + e.dia + " de 30 do mês " + e.mes));
      const a = e.primeiro && num(e.primeiro.forca_reps), b = e.ultimoTeste && num(e.ultimoTeste.forca_reps);
      const t = [];
      if (e.aulas) t.push("No Elo 60+ " + plural(e.aulas, "foi 1 aula", "foram " + e.aulas + " aulas") + " nesta semana");
      if (a && b && b > a) t.push((t.length ? "e você" : "No Elo 60+ você") + " já levanta da cadeira " + b + " vezes, eram " + a + " no começo");
      if (t.length) fala.push(t.join(" ") + ".");
      if (e.parado) fala.push("Bora voltar às aulas do Elo 60+ nesta semana?");
      else if (e.concluiu) fala.push("Você concluiu o mês " + e.mes + " do Elo 60+. Parabéns pela dedicação! 👏");
      else if (!t.length) fala.push("No Elo 60+ você está no dia " + e.dia + " de 30 do mês " + e.mes + (e.tema ? " (" + e.tema + ")" : "") + ". Seguimos firmes!");
    }
    return { linhas, fala };
  };
  const cogDestaques = (c) => {
    const d = [];
    if (!c) return d;
    if (c.mente && c.mente.ativo && !c.mente.nDias) d.push(["at", "Não jogou a Mente Ativa nesta semana"]);
    if (c.mente && c.mente.areas.length && c.mente.areas[0].pct >= 5) d.push(["ok", "Mente Ativa: " + c.mente.areas[0].area.toLowerCase() + " " + pctTxt(c.mente.areas[0].pct)]);
    if (c.mente) c.mente.areas.filter((a) => a.pct <= -5).forEach((a) => d.push(["at", "Mente Ativa: " + a.area.toLowerCase() + " " + pctTxt(a.pct)]));
    if (c.elo && c.elo.parado) d.push(["at", "Sem aula no Elo 60+ há " + c.elo.semAula + " dias"]);
    return d;
  };

  const Aba = ({ st, setStudents, assessments }) => {
    const [dados, setDados] = useState(null);
    const [erro, setErro] = useState(false);
    const [ini, setIni] = useState(semanaPassada());
    const [alimBruto, setAlim] = useState(undefined);
    const alim = alimBruto === undefined || LVMarca.tem("calorias") ? alimBruto : null;
    const [abertos, setAbertos] = useState({});
    const alterna = (k) => setAbertos((o) => ({ ...o, [k]: !o[k] }));
    const [tom, setTom] = useState("a");
    const [msg, setMsg] = useState("");
    const [editada, setEditada] = useState(false);
    const [ideia, setIdeia] = useState(0);
    const [aviso, setAviso] = useState("");
    const [cgDados, setCgDados] = useState(undefined);
    const fim = maisDias(ini, 6);
    const hoje = hojeISO();
    const atual = ini === segundaDe(hoje);
    useEffect(() => {
      let vivo = true;
      if (!st || !st.id || !supa()) {
        setErro(true);
        return;
      }
      api.carregar(st.id).then((d) => vivo && setDados(d)).catch(() => vivo && setErro(true));
      return () => {
        vivo = false;
      };
    }, [st && st.id]);
    useEffect(() => {
      let vivo = true;
      setAlim(undefined);
      const LA = window.LongevusAlimentacao;
      if (!LA || !LA.resumoAlimentar) {
        setAlim(null);
        return;
      }
      LA.resumoAlimentar(st, ini, atual ? hoje : fim, assessments).then((r) => vivo && setAlim(r || null)).catch(() => vivo && setAlim(null));
      return () => {
        vivo = false;
      };
    }, [st && st.id, ini]);
    useEffect(() => {
      let vivo = true;
      setCgDados(undefined);
      if (!st || !st.id || !supa()) { setCgDados(null); return; }
      api.cognitivo(st).then((d) => vivo && setCgDados(d)).catch(() => vivo && setCgDados(null));
      return () => {
        vivo = false;
      };
    }, [st && st.id]);
    const t = dados ? treinosSemana(dados, ini, fim) : null;
    const cg = cogSemana(cgDados, st, ini, fim);
    useEffect(() => {
      if (t && alim !== undefined && !editada) setMsg(mensagem(st, t, alim, tom, cg, ideia));
    }, [dados, alim, tom, ini, editada, cgDados, ideia]);
    if (erro) return h(Caixa, { style: { textAlign: "center", color: "#94a3b8" } }, "Não foi possível carregar a jornada agora.");
    if (!t || alim === undefined) return h(Caixa, { style: { textAlign: "center", color: "#94a3b8" } }, "Montando a semana...");
    const envios = st.jornadaEnvios || {};
    const env = envios[ini];
    const trocar = (n) => {
      const nv = maisDias(ini, n * 7);
      if (nv > segundaDe(hoje)) return;
      setIni(nv);
      setEditada(false);
      setAviso("");
    };
    const marcar = (modo) => {
      if (!setStudents) return;
      setStudents((p) => p.map((s) => s.id === st.id ? { ...s, jornadaEnvios: { ...s.jornadaEnvios || {}, [ini]: { em: new Date().toISOString(), modo } } } : s));
    };
    const enviarWhats = () => {
      let tel = String(st.phone || "").replace(/\D/g, "");
      if (tel && tel.length <= 11) tel = "55" + tel;
      const url = (tel ? "https://wa.me/" + tel : "https://wa.me/") + "?text=" + encodeURIComponent(msg);
      window.open(url, "_blank");
      marcar("whatsapp");
      setAviso(tel ? "Mensagem aberta no WhatsApp. Semana marcada como enviada." : "O aluno não tem telefone cadastrado. Escolha o contato no WhatsApp.");
    };
    const copiar = () => {
      try {
        navigator.clipboard.writeText(msg);
        setAviso("Mensagem copiada.");
      } catch (e) {
        setAviso("Não consegui copiar. Selecione o texto e copie.");
      }
    };
    const a = alim;
    const dest = destaques(t, a).concat(cogDestaques(cg));
    const nm = t.musc.length, nc = t.cardios.length;
    const parc = t.musc.filter((m) => m.status === "parcial").length;
    const cardPrevTxt = t.cardioPrev ? nc + " de " + t.cardioPrev : String(nc);
    return h("div", null,
      h(Caixa, { style: { borderColor: "#FED7AA" } },
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } },
          h("button", { type: "button", onClick: () => trocar(-1), "aria-label": "Semana anterior", style: { border: "1.5px solid #e2e8f0", background: "#fff", borderRadius: 9, width: 36, height: 36, cursor: "pointer", fontSize: 16 } }, "‹"),
          h("div", { style: { textAlign: "center" } },
            h("div", { style: { fontWeight: 800, fontSize: 15, color: "#0f172a" } }, "Semana " + dm(ini) + " a " + dm(fim)),
            h("div", { style: { fontSize: 11.5, color: "#64748b" } }, atual ? "semana atual · em andamento" : ini === semanaPassada() ? "semana passada · completa" : "semana completa")),
          h("button", { type: "button", onClick: () => trocar(1), "aria-label": "Próxima semana", style: { border: "1.5px solid #e2e8f0", background: "#fff", borderRadius: 9, width: 36, height: 36, cursor: "pointer", fontSize: 16, opacity: atual ? 0.3 : 1 } }, "›")),
        h("div", { style: { fontSize: 12, marginTop: 10, color: env ? "#15803d" : "#9a3412", fontWeight: 700, textAlign: "center" } }, env ? "Feedback enviado em " + dm(env.em.slice(0, 10)) + (env.modo === "manual" ? " (marcado por você)" : " pelo WhatsApp") : "Feedback desta semana ainda não enviado")),
      h(Caixa, null,
        h(Rot, null, "Treinos"),
        h("div", { style: g2 },
          h(Met, { k: "Musculação", v: t.freq ? nm + " de " + t.freq : String(nm), pct: t.freq ? nm / t.freq * 100 : null, s: nm ? (nm - parc) + " " + plural(nm - parc, "completo", "completos") + (parc ? " · " + parc + " " + plural(parc, "parcial", "parciais") : "") : "nenhum na semana" }),
          h(Met, { k: "Cardio", v: cardPrevTxt, pct: t.cardioPrev ? nc / t.cardioPrev * 100 : null, cor: "#e11d48", s: t.minCardio + " de 150 min na semana" + (t.extrasCardio ? " · +" + t.extrasCardio + " " + plural(t.extrasCardio, "extra", "extras") : "") })),
        t.musc.length > 0 && h(Abre, { titulo: "Musculação da semana", resumo: nm + " " + plural(nm, "feito", "feitos") + (t.freq > nm ? " · " + (t.freq - nm) + " " + plural(t.freq - nm, "previsto", "previstos") : ""), aberto: !!abertos.musc, onClick: () => alterna("musc") }),
        abertos.musc && t.musc.map((m, i) => h(Item, { key: "m" + i, st: m.status, titulo: diaSem(m.date) + " " + m.date.slice(8, 10) + " · " + m.nome,
          det: [m.duracao ? Math.round(m.duracao) + " min" : null, m.esforco || null, m.tot ? m.feitos + " de " + m.tot + " exercícios" : null, m.kcal ? m.kcal + " kcal" + (m.relogio ? " (relógio)" : "") : null, m.presencial ? "presencial" : "app"].filter(Boolean).join(" · "),
          obs: [m.obs || m.dor ? (m.obs ? "“" + m.obs + "”" : "") + (m.obs && m.dor ? " · " : "") + (m.dor ? "dor " + m.dor : "") : null, m.coment ? "Seu comentário: " + m.coment : null].filter(Boolean).join(" · ") || null })),
        (t.cardios.length > 0 || t.naoFeitos.length > 0 || t.resto > 0 || t.extrasCardio > 0) && h(Abre, { titulo: "Cardio da semana", resumo: nc + " " + plural(nc, "feito", "feitos") + (t.naoFeitos.length + t.resto ? " · " + (t.naoFeitos.length + t.resto) + " " + plural(t.naoFeitos.length + t.resto, "pendente", "pendentes") : "") + (t.extrasCardio ? " · +" + t.extrasCardio + " " + plural(t.extrasCardio, "extra", "extras") : ""), aberto: !!abertos.cardio, onClick: () => alterna("cardio") }),
        abertos.cardio && t.cardios.map((c, i) => h(Item, { key: "c" + i, st: c.status, titulo: diaSem(c.date) + " " + c.date.slice(8, 10) + " · " + c.ergo + " · " + (c.status === "parcial" && c.total ? Math.round(c.min) + " de " + Math.round(c.total) : Math.round(c.min)) + " min",
          det: [c.texto || null, c.kcal ? c.kcal + " kcal" + (c.relogio ? " (relógio)" : "") : null, c.fc ? "FC média " + c.fc : null].filter(Boolean).join(" · ") })),
        abertos.cardio && t.naoFeitos.map((c, i) => h(Item, { key: "n" + i, st: "nao", titulo: diaSem(c.date) + " " + c.date.slice(8, 10) + " · " + c.ergo, det: c.obs })),
        abertos.cardio && t.resto > 0 && h(Item, { key: "r", st: "nao", titulo: t.resto + " " + plural(t.resto, "cardio previsto", "cardios previstos"), det: atual ? "ainda dá tempo nesta semana" : "não registrados na semana" }),
        abertos.cardio && t.extras.filter((x) => x.cardio).map((x, i) => h(ItemExtra, { key: "xc" + i, x })),
        t.extras.some((x) => !x.cardio) && h(Abre, { titulo: "Outras atividades extras", resumo: t.extras.filter((x) => !x.cardio).length + " na semana", aberto: !!abertos.extras, onClick: () => alterna("extras") }),
        abertos.extras && t.extras.filter((x) => !x.cardio).map((x, i) => h(ItemExtra, { key: "xo" + i, x })),
        !t.musc.length && !t.cardios.length && h("div", { style: { fontSize: 12, color: "#94a3b8", marginTop: 8 } }, "Nenhum treino registrado nesta semana.")),
      cg && cg.mente && h(CaixaMente, { m: cg.mente, ini }),
      cg && cg.elo && h(CaixaElo, { e: cg.elo, ini, st, aberto: !!abertos.elo, onAbre: () => alterna("elo") }),
      LVMarca.tem("calorias") && h(Caixa, null,
        h(Rot, null, "Alimentação"),
        !a ? h("div", { style: { fontSize: 12, color: "#94a3b8", marginTop: 6 } }, "Sem dados de alimentação para esta semana.") :
        h("div", { style: g2 },
          h(Met, { k: "Dias registrados", v: a.registrados + " de " + a.dias, s: a.registrados >= 5 ? "adesão boa" : a.registrados >= 3 ? "adesão média" : "adesão baixa", sc: a.registrados >= 5 ? "#15803d" : a.registrados >= 3 ? "#b45309" : "#c2410c" }),
          (() => {
            const b = balanco(a);
            const metaTxt = a.objetivo === "fixa" ? "meta do nutricionista" : a.objetivo === "massa" && a.metaAjuste ? "meta: superávit " + a.metaAjuste : a.objetivo === "emagrecer" && a.metaAjuste ? "meta: déficit " + a.metaAjuste : a.objetivo === "manter" ? "meta: manter o peso" : "sem meta definida";
            const mf = metaFixa(a);
            if (mf) return h(Met, { k: "Consumo médio", v: fmtK(mf.media) + " kcal", s: "meta do plano " + fmtK(mf.meta) + (mf.st === "faltou" ? " · faltaram " + fmtK(-mf.dif) : mf.st === "passou" ? " · passou " + fmtK(mf.dif) : ""), sc: mf.st === "ok" ? "#15803d" : "#c2410c" });
            if (faltaSup(a)) return h(Met, { k: "Faltou por dia", v: faltaSup(a) + " kcal", s: metaTxt, sc: "#c2410c" });
            return h(Met, { k: b ? b.tipo + " médio" : a.objetivo === "massa" ? "Superávit médio" : "Déficit médio", v: b ? b.abs + " kcal" : "—", s: metaTxt, sc: b && b.st ? BAL_COR[b.st] : null });
          })(),
          h(Met, { k: "Proteína média", v: a.protMedia != null ? a.protMedia + " g" : "—", s: a.metaProt ? "meta " + a.metaProt + " g" : "sem meta" }),
          h(Met, { k: "Água média", v: a.aguaMedia ? fmtL(a.aguaMedia) : "—", s: a.aguaMeta ? "meta " + fmtL(a.aguaMeta) + " por dia" : "sem meta", sc: a.aguaMedia && a.aguaMeta ? a.aguaMedia >= a.aguaMeta ? "#15803d" : "#b45309" : null })),
        a && a.diasLista && a.diasLista.length > 0 && h(Abre, { titulo: "Dia a dia da semana", resumo: a.registrados + " " + plural(a.registrados, "dia registrado", "dias registrados"), aberto: !!abertos.alim, onClick: () => alterna("alim") }),
        a && a.diasLista && abertos.alim && a.diasLista.slice().reverse().map((d) => {
          const reg = d.kcal > 0;
          const defOk = d.def == null || balSt(a.objetivo, a.metaAjuste, d.def) !== "contra" && balSt(a.objetivo, a.metaAjuste, d.def) !== "baixo";
          const protOk = !a.metaProt || d.prot >= a.metaProt;
          const aguaOk = !a.aguaMeta || d.agua >= a.aguaMeta;
          const ok = reg && defOk && protOk && aguaOk;
          return h(Item, { key: "d" + d.date, st: !reg ? "nao" : ok ? "completo" : "parcial", rot: !reg ? "sem registro" : ok ? "na meta" : "atenção", titulo: diaSem(d.date) + " " + d.date.slice(8, 10),
            det: reg ? [fmtN(d.kcal) + " kcal", a.objetivo === "fixa" && a.metaKcal ? (d.kcal < a.metaKcal * 0.9 ? "faltaram " + fmtN(Math.round(a.metaKcal - d.kcal)) : d.kcal > a.metaKcal * 1.1 ? "passou " + fmtN(Math.round(d.kcal - a.metaKcal)) : "na meta do plano") : d.def != null ? a.objetivo === "massa" && a.metaAjuste && -d.def < a.metaAjuste ? "faltaram " + fmtN(Math.round(a.metaAjuste + d.def)) : (d.def >= 0 ? "déficit " : "superávit ") + fmtN(Math.abs(d.def)) : null, "proteína " + d.prot + " g", d.agua ? "água " + fmtL(d.agua) : "água não registrada"].filter(Boolean).join(" · ") : d.agua ? "nenhuma refeição lançada · água " + fmtL(d.agua) : "nenhuma refeição lançada" });
        })),
      h(Caixa, null,
        h(Rot, null, "Corpo e bem-estar"),
        h("div", { style: g2 },
          h(Met, { k: "Peso", v: a && a.peso ? fmtKg(a.peso) + " kg" : "—", s: a && a.pesoVar != null ? (a.pesoVar > 0 ? "+" : a.pesoVar < 0 ? "−" : "") + fmtKg(Math.abs(a.pesoVar)) + " kg desde " + dm(a.pesoAntesData) : a && a.pesoData ? "última pesagem " + dm(a.pesoData) : "sem pesagem", sc: a && a.pesoVar < 0 ? "#15803d" : "#64748b" }),
          h(Met, { k: "Disposição e sono", v: t.nPre ? DISP(t.disp) : "—", s: t.nPre ? (t.sono ? "sono " + SONO(t.sono) + " · " : "") + t.nPre + " check-in" + (t.nPre > 1 ? "s" : "") : "sem check-in na semana" })),
        a && a.pesosLista && a.pesosLista.length > 1 && h(Abre, { titulo: "Evolução do peso", resumo: a.pesosLista.length + " pesagens", aberto: !!abertos.peso, onClick: () => alterna("peso") }),
        a && a.pesosLista && abertos.peso && a.pesosLista.slice().reverse().map((p, i, l) => {
          const prox = l[i + 1];
          const dif = prox ? Math.round((p.peso - prox.peso) * 10) / 10 : null;
          return h(Item, { key: "p" + p.date + i, st: "completo", rot: dif == null ? "início" : (dif > 0 ? "+" : dif < 0 ? "−" : "") + fmtKg(Math.abs(dif)) + " kg", titulo: dm(p.date) + "/" + String(p.date).slice(2, 4) + " · " + fmtKg(p.peso) + " kg" });
        })),
      dest.length > 0 && h(Caixa, null, h(Rot, null, "Destaques e atenção"), h("div", { style: { marginTop: 6, fontSize: 12.5, lineHeight: 1.6, color: "#0f172a" } }, dest.map((x, i) => h("div", { key: i }, (x[0] === "ok" ? "✅ " : "⚠️ ") + x[1])))),
      h(Caixa, { style: { borderColor: LAR } },
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } },
          h(Rot, { cor: "#c2410c" }, "Mensagem da semana"),
          h("div", { style: { display: "flex", gap: 4 } }, [["a", "Acolhedora"], ["d", "Direta"]].map(([k, l]) => h("button", { key: k, type: "button", onClick: () => {
            setTom(k);
            setEditada(false);
          }, style: { fontSize: 11.5, fontWeight: 800, padding: "5px 10px", borderRadius: 99, border: "1.5px solid " + (tom === k ? LAR : "#e2e8f0"), background: tom === k ? "#fff4ee" : "#fff", color: tom === k ? "#c2410c" : "#64748b", cursor: "pointer", fontFamily: "inherit" } }, l)))),
        h("textarea", { value: msg, onChange: (e) => {
          setMsg(e.target.value);
          setEditada(true);
        }, style: { width: "100%", boxSizing: "border-box", minHeight: 190, marginTop: 8, border: "1.5px solid #e2e8f0", borderRadius: 10, padding: 10, fontFamily: "inherit", fontSize: 13, lineHeight: 1.5, color: "#0f172a", resize: "vertical" } }),
        h("div", { style: { fontSize: 11, color: "#94a3b8", marginTop: 4 } }, editada ? "Editada por você. Trocar o tom ou a semana gera de novo." : "Gerada com os números da semana. Você pode editar antes de enviar."),
        alim && sugDe(alim, 0).length > 0 && h("button", { type: "button", onClick: () => {
          setIdeia((i) => i + 1);
          setEditada(false);
        }, style: { marginTop: 8, border: "1.5px solid #e2e8f0", background: "#fff", color: "#475569", borderRadius: 99, padding: "6px 12px", fontSize: 12, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } }, "🔄 Trocar ideias de alimentação"),
        h("div", { style: { display: "flex", gap: 8, marginTop: 10 } },
          h("button", { type: "button", onClick: enviarWhats, style: btn("#16A34A", { flex: 1.4 }) }, "Enviar pelo WhatsApp"),
          h("button", { type: "button", onClick: copiar, style: btn(null) }, "Copiar")),
        !env && h("button", { type: "button", onClick: () => {
          marcar("manual");
          setAviso("Semana marcada como feita.");
        }, style: btn(null, { width: "100%", marginTop: 8, height: 40, fontSize: 12.5 }) }, "Já mandei (áudio ou outro canal)"),
        aviso && h("div", { style: { fontSize: 12, fontWeight: 700, color: "#15803d", marginTop: 8, textAlign: "center" } }, aviso)));
  };

  const LembreteFb = ({ students, nav }) => {
    const ini = semanaPassada();
    const pend = (students || []).filter((s) => s && (s.status || "ativo") === "ativo" && !(s.jornadaEnvios && s.jornadaEnvios[ini]));
    if (!pend.length) return null;
    const mostra = pend.slice(0, 3);
    return h("div", { style: { background: "#FFF7ED", border: "1.5px solid #FED7AA", borderRadius: 14, padding: "12px 14px", marginBottom: 14 } },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } },
        h("div", null,
          h("div", { style: { fontWeight: 800, fontSize: 14, color: "#0f172a" } }, pend.length + " " + plural(pend.length, "aluno sem feedback da semana", "alunos sem feedback da semana")),
          h("div", { style: { fontSize: 11.5, color: "#9A3412", marginTop: 2 } }, "semana " + dm(ini) + " a " + dm(maisDias(ini, 6)))),
        h("span", { style: { fontSize: 20 } }, "💬")),
      h("div", { style: { marginTop: 8 } }, mostra.map((s) => h("button", { key: s.id, type: "button", onClick: () => nav("studentDetail", { studentId: s.id, initialTab: "jornada" }), style: { display: "flex", justifyContent: "space-between", width: "100%", background: "transparent", border: "none", padding: "6px 0", fontSize: 13, color: "#0f172a", cursor: "pointer", fontFamily: "inherit", borderTop: "1px solid #fde2c8" } }, h("span", null, s.name), h("span", { style: { color: "#C2410C", fontWeight: 800 } }, "Abrir ›")))),
      pend.length > 3 && h("div", { style: { fontSize: 12, color: "#9A3412", fontWeight: 700, marginTop: 4 } }, "e mais " + (pend.length - 3)),
      h("div", { style: { fontSize: 11, color: "#9A3412", marginTop: 6 } }, "Some quando você envia ou marca como feito na aba Jornada."));
  };

  const LembreteCog = ({ students, nav }) => {
    const [lista, setLista] = useState(null);
    const chave = (students || []).map((s) => s && s.id).join(",");
    useEffect(() => {
      let vivo = true;
      (async () => {
        try {
          if (!supa()) return;
          const ativos = (students || []).filter((s) => s && (s.status || "ativo") === "ativo");
          if (!ativos.length) return;
          const hd = await api.headers();
          const q = (path) => fetch(SUPA_URL + "/rest/v1/" + path, { headers: hd }).then((r) => r.ok ? r.json() : []).catch(() => []);
          const hj = hojeISO();
          const comMente = ativos.filter(menteAtiva);
          const [mr, mats, prog] = await Promise.all([
            comMente.length ? q("mente_resultados?select=student_id,created_at&student_id=in.(" + comMente.map((s) => '"' + s.id + '"').join(",") + ")&created_at=gte." + maisDias(hj, -60) + "&order=created_at.desc&limit=5000") : [],
            q("ma_jornada_matriculas?select=*&" + ELO_F),
            q("ma_jornada_progresso?select=matricula_id,dia,concluido_em")
          ]);
          const ult = {};
          (mr || []).forEach((r) => { const d = diaTS(r.created_at); if (!ult[r.student_id] || d > ult[r.student_id]) ult[r.student_id] = d; });
          const out = [];
          comMente.forEach((s) => {
            const u = ult[s.id];
            const base = u || String(s.mente && s.mente.atualizadoEm || "").slice(0, 10);
            const n = base ? difD(hj, base) : 99;
            if (n > 5) out.push({ s, txt: "Mente Ativa · " + (u ? n + " dias sem jogar" : "ainda não jogou"), n });
          });
          ativos.forEach((s) => {
            const m0 = (mats || []).find((m) => casaElo(m, s));
            if (!m0) return;
            const doAluno = mats.filter((x) => m0.user_id ? x.user_id === m0.user_id : x.id === m0.id);
            const cur = eloAtual(doAluno);
            if (!cur || cur.status !== "ativo" || !eloContratado(cur)) return;
            const ids = {};
            doAluno.forEach((x) => { ids[x.id] = true; });
            const meus = (prog || []).filter((p) => ids[p.matricula_id]);
            const ultimo = meus.filter((p) => p.matricula_id === cur.id).reduce((x, p) => Math.max(x, Number(p.dia) || 0), 0);
            if (ultimo >= 30) return;
            const ud = meus.reduce((x, p) => { const d = diaTS(p.concluido_em); return d > x ? d : x; }, "") || diaTS(cur.created_at);
            const n = ud ? difD(hj, ud) : 0;
            if (n > 5) out.push({ s, txt: "Elo 60+ · " + n + " dias sem aula", n });
          });
          if (vivo) setLista(out.sort((a, b) => b.n - a.n));
        } catch (e) {
        }
      })();
      return () => {
        vivo = false;
      };
    }, [chave]);
    if (!lista || !lista.length) return null;
    const mostra = lista.slice(0, 4);
    return h("div", { style: { background: "#f5f3ff", border: "1.5px solid #ddd6fe", borderRadius: 14, padding: "12px 14px", marginBottom: 14 } },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 } },
        h("div", null,
          h("div", { style: { fontWeight: 800, fontSize: 14, color: "#0f172a" } }, lista.length + " " + plural(lista.length, "aluno parado", "alunos parados") + " na Mente Ativa ou no Elo 60+"),
          h("div", { style: { fontSize: 11.5, color: "#6d28d9", marginTop: 2 } }, "mais de 5 dias sem atividade")),
        h(IcMente)),
      h("div", { style: { marginTop: 8 } }, mostra.map((x, i) => h("button", { key: x.s.id + i, type: "button", onClick: () => nav("studentDetail", { studentId: x.s.id, initialTab: "jornada" }), style: { display: "flex", justifyContent: "space-between", gap: 8, width: "100%", background: "transparent", border: "none", padding: "6px 0", fontSize: 13, color: "#0f172a", cursor: "pointer", fontFamily: "inherit", borderTop: "1px solid #ede9fe", textAlign: "left" } }, h("span", null, x.s.name, h("span", { style: { display: "block", fontSize: 11.5, color: "#64748b" } }, x.txt)), h("span", { style: { color: "#6d28d9", fontWeight: 800, whiteSpace: "nowrap" } }, "Abrir ›")))),
      lista.length > 4 && h("div", { style: { fontSize: 12, color: "#6d28d9", fontWeight: 700, marginTop: 4 } }, "e mais " + (lista.length - 4)));
  };
  const Lembrete = (p) => h(React.Fragment, null, h(LembreteFb, p), h(LembreteCog, p));

  window.LongevusJornada = { Aba, Lembrete, _treinosSemana: treinosSemana, _mensagem: mensagem, _destaques: destaques };
})();
