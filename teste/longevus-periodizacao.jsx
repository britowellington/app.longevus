/* Longevus: nova periodização (força + aeróbio).
   O mesmo código serve as duas páginas. No Programa oficial (longevus-periodizacao.js na raiz) os planos ficam em programs;
   no Programa de teste (teste/longevus-periodizacao.js) ficam à parte, como explicado abaixo.
   Fonte em JSX. A página carrega o longevus-periodizacao.js, gerado a partir deste arquivo:
   npx esbuild teste/longevus-periodizacao.jsx --outfile=teste/longevus-periodizacao.js --jsx=transform --charset=utf8 --target=es2019
   Os planos feitos aqui ficam em periodizacao_consultoria com status "teste": não entram em programs,
   então não aparecem no painel oficial nem no app do aluno. */
(function () {
  // ═══ 1. MOTOR (sem tela) ═══════════════════════════════════════════════════
  const OBJETIVOS = [
    { id:"saude",  nome:"Saúde e autonomia",     sem:24, mod:"ond", comp:"FA", tipos:["musc","func","equi"], aer:["caminhada","bike"] },
    { id:"quedas", nome:"Prevenção de quedas",   sem:16, mod:"lin", comp:"FA", tipos:["func","equi"],        aer:["caminhada"] },
    { id:"massa",  nome:"Ganho de massa",        sem:16, mod:"mis", comp:"FA", tipos:["musc"],               aer:["bike"] },
    { id:"emag",   nome:"Emagrecimento",         sem:24, mod:"ond", comp:"FA", tipos:["musc","func"],        aer:["esteira","bike"] },
    { id:"forca",  nome:"Força",                 sem:12, mod:"lin", comp:"FA", tipos:["musc","equi"],        aer:["bike"] },
    { id:"cond",   nome:"Condicionamento",       sem:16, mod:"mis", comp:"FA", tipos:["musc","equi"],        aer:["bike","eliptico"] },
    { id:"prova",  nome:"Prova",                 sem:16, mod:"mis", comp:"FA", tipos:["musc","pot"],         aer:["corrida"] },
    { id:"clin",   nome:"Condição clínica",      sem:12, mod:"lin", comp:"FA", tipos:["func","equi"],        aer:["caminhada"] },
  ];
  const MODELOS = {
    lin:{ nome:"Linear", desc:"A intensidade sobe e o volume cai, fase por fase." },
    ond:{ nome:"Ondulatória", desc:"Alterna semanas ou sessões mais leves e mais fortes." },
    mis:{ nome:"Mista", desc:"Fases que sobem, com variação dentro de cada uma." },
  };
  const FASES = ["Base","Desenvolvimento","Intensificação","Consolidação"];
  const FASE_COR = [
    { bg:"#FFF7ED", border:"#FED7AA", texto:"#9A3412", dot:"#FDBA8C" },
    { bg:"#FFF1EA", border:"#FDBA8C", texto:"#9A3412", dot:"#FB8A4C" },
    { bg:"#FFE9DE", border:"#FB8A4C", texto:"#7C2D12", dot:"#C84300" },
    { bg:"#F5F0ED", border:"#D6C5BB", texto:"#7C2D12", dot:"#7C2D12" },
  ];
  const TIPO_NOME = { normal:"Ordinário", forte:"Choque", leve:"Recuperativo", teste:"Teste" };
  const SEQ_FASES = { 1:[0], 2:[0,2], 3:[0,1,2], 4:[0,1,1,2], 5:[0,1,1,2,3], 6:[0,1,1,2,2,3] };

  // Divide o plano em mesociclos de 3 a 5 semanas. A última de cada um é leve e a penúltima é forte.
  const calendario = (total) => {
    const n = Math.max(1, Math.min(6, Math.round(total / 4)));
    const out = []; let w = 1;
    for (let i = 0; i < n; i++) {
      const len = Math.floor(total / n) + (i < total % n ? 1 : 0);
      for (let j = 0; j < len; j++) {
        out.push({ w, f: SEQ_FASES[n][i], meso: i, j, tipo: j === len - 1 ? "leve" : j === len - 2 ? "forte" : "normal" });
        w++;
      }
    }
    return out;
  };
  const calendarioTransicao = (n) => Array.from({ length:n }, (_, i) => ({ w:i + 1, f:3, meso:0, j:i, tipo:"leve" }));
  const blocosDeFase = (cal) => {
    const r = [];
    cal.forEach((s) => { const u = r[r.length - 1]; if (u && u.f === s.f) u.fim = s.w; else r.push({ f: s.f, ini: s.w, fim: s.w }); });
    return r;
  };

  // Faixas de repetição, da mais pesada para a mais leve.
  const FAIXAS = ["3 a 5","4 a 6","6 a 8","8 a 10","10 a 12","12 a 15","15 a 20"];
  const DESCANSO = [180,150,120,90,75,60,45];
  const CENTRO = { saude:[5,4,3,4], quedas:[4,4,3,4], massa:[4,3,2,3], emag:[5,4,3,4], forca:[4,3,2,2], cond:[5,4,3,4], prova:[4,3,2,2], clin:[5,4,4,4] };
  const RESERVA = { normal:[[4,4],[3,3],[3,3],[3,3]], forte:[[3,3],[2,3],[2,2],[3,3]], leve:[[4,4],[4,4],[4,4],[4,4]] };
  const faixaIdade = (i) => (i == null || isNaN(i)) ? "ate_39" : i >= 55 ? "55_mais" : i >= 40 ? "40_54" : "ate_39";
  const par = (a) => a[0] === a[1] ? String(a[0]) : a[0] + " a " + a[1];

  // Repetição mínima por segurança: iniciante não desce de 8 a 10, 55+ não desce de 6 a 8.
  const pisoReps = (p) => p.nivel === "iniciante" ? 3 : p.faixa === "55_mais" ? 2 : 0;
  // Prescrição de força de uma semana, para o treino de posição `pos` (0, 1, 2...).
  const forcaSemana = (p, s, pos, ajuste) => {
    const tipo = (ajuste && ajuste.tipo) || s.tipo, desloc = (ajuste && ajuste.reserva) || 0;
    const fN = p.continua && s.f === 0 ? 1 : s.f; // ciclo seguinte: não volta às faixas e séries de iniciante
    const centro = (CENTRO[p.objetivo] || CENTRO.saude)[fN];
    let off = 0;
    if (p.modelo === "ond") off = p.ritmo === "sessao" ? [1,-1,0][pos % 3] : tipo === "leve" ? 1 : tipo === "forte" ? -1 : (s.j === 0 ? 1 : 0);
    if (p.modelo === "mis") off = p.ritmo === "semana" ? (tipo === "leve" ? 1 : tipo === "forte" ? 0 : (s.j === 0 ? 1 : 0)) : [[0,1,0],[0,1,1],[0,2,1],[0,1,0]][fN][pos % 3];
    const piso = pisoReps(p);
    const i = Math.max(piso, Math.min(5, centro + off));
    let series = (fN === 0 && (p.nivel === "iniciante" || p.objetivo === "saude" || p.objetivo === "quedas")) ? 2 : 3;
    if (tipo === "leve") series = 2;
    const extra = tipo === "forte" && fN > 0 ? 1 : 0; // série a mais só nos 3 principais
    let res = RESERVA[tipo === "teste" ? "leve" : tipo][fN].map((x) => x + desloc + (p.faixa === "55_mais" ? 0 : -1) + (p.nivel === "iniciante" ? 1 : 0));
    res = res.map((x) => Math.max(1, Math.min(5, x)));
    const desc = p.objetivo === "emag" ? Math.min(DESCANSO[i], 60) : DESCANSO[i];
    return { series, extra, reps: FAIXAS[i], idx: i, reserva: par(res), descanso: desc, tipo };
  };

  // ─── Exercícios: sugestões por grupo e equipamento, sempre com vídeo ou GIF ───
  const CAT = {
    quad:  { maq:["gf207","hi20","acad215"], hal:["hi58","aq05","gf016"], ela:["fn019","fn125"], bar:["hi59"], cor:["fc01","aq02","ch08","aq03"] },
    post:  { maq:["hi23","acad059","gf244"], hal:["acad230","fn105"], bar:["gf209","gf389"], ela:["fn173","fn107","fn106"], cor:["pr78","fn112"] },
    glut:  { maq:["hi25","gf092","gf229"], hal:["acad250"], bar:["gf091"], ela:["fn074","fn118","fn004"], cor:["fn082","fn006","fn075"] },
    peito: { maq:["gf402","hi04","gf426"], hal:["gf061","gf397","pr38"], bar:["gf432"], ela:["fn175"], cor:["ch13","fn109","fn110"] },
    costas:{ maq:["hi06","hi05","gf299","hi36"], hal:["hi38","gf313","hi32"], bar:["gf285"], ela:["fn150","fn145","fn151","fn149"], cor:[] },
    ombro: { maq:["gf082","gf132"], hal:["gf125","gf081","gf128"], bar:["acad076"], ela:["fn068","fn085","el11"], cor:[] },
    biceps:{ maq:["hi31","gf236"], hal:["hi46","hi41","bi11"], bar:["gf334"], ela:["fn152","fn154"], cor:[] },
    triceps:{ maq:["gf178","gf177"], hal:["gf172"], bar:["gf180"], ela:["fn182","fn183"], cor:["fn102"] },
    pant:  { maq:["gf108","gf110"], hal:["hi54"], bar:["gf105"], ela:["fn078"], cor:["bi02","fn083","nc27"] },
    core:  { cor:["fn137","pr56","fc08","hi49","ch02","ch05"] },
    equi:  { cor:["bi17","lc10","eq16","bi18","eq06","lc01","lc09"] },
    func:  { cor:["ep11","lc13","fn026","fc03"], ela:["fn089","fn171"] },
    pot:   { cor:["fc10","fn134"] },
    potA:  { cor:["fn124","fn122","fn159"] },
    mob:   { cor:["mob008","mob009","mo20","mo04","mo16","nc22","mo32"] },
    mobSup:{ cor:["mo20","nc22","mob009","mo21","nc19","mob006","mo19"] },
    mobInf:{ cor:["mob008","mo04","mo16","mob005","mo32"] },
    alInf: { cor:["al29","al39","al01","al27"] },
    alSup: { cor:["al46","al35","al43","nc05"] },
  };
  const ROTULO = { quad:"quadríceps", post:"posterior", glut:"glúteos", peito:"peito", costas:"costas", ombro:"ombros", biceps:"bíceps", triceps:"tríceps", pant:"panturrilha", core:"core", equi:"equilíbrio", func:"funcional", pot:"potência", potA:"potência" };
  const SLOTS = {
    FB:["quad","peito","costas","post","ombro","core"], FBA:["quad","peito","costas","post","ombro","core"], FBB:["glut","costas","peito","quad","biceps","core"],
    FBC:["quad","costas","peito","glut","triceps","pant"], FBD:["post","peito","costas","quad","ombro","core"], FBE:["glut","costas","peito","quad","biceps","pant"],
    SUP:["peito","costas","ombro","costas","biceps","triceps"], INF:["quad","post","glut","quad","pant","core"],
    PUSH:["peito","ombro","peito","triceps","core"], PULL:["costas","costas","biceps","core"], LEGS:["quad","post","glut","quad","pant"],
  };
  const NOMES_TREINO = { FB:"Corpo todo", FBA:"Corpo todo A", FBB:"Corpo todo B", FBC:"Corpo todo C", FBD:"Corpo todo D", FBE:"Corpo todo E", SUP:"Superior", INF:"Inferior", PUSH:"Empurrar", PULL:"Puxar", LEGS:"Pernas" };
  const divisoes = (n, semPuxar) => {
    const cic = (a) => Array.from({ length:n }, (_, i) => a[i % a.length]);
    const r = [{ id:"corpo", nome:"Corpo todo", seq: n === 1 ? ["FBA"] : ["FBA","FBB","FBC","FBD","FBE","FBA","FBB"].slice(0, n) }];
    if (n >= 2) r.push({ id:"supinf", nome:"Superior / Inferior", seq: cic(["SUP","INF"]) });
    if (n === 3) r.push({ id:"supinffb", nome:"Superior / Inferior / Corpo todo", seq:["SUP","INF","FB"] });
    if (n >= 3 && !semPuxar) r.push({ id:"epp", nome:"Empurrar / Puxar / Pernas", seq: cic(["PUSH","PULL","LEGS"]) });
    return r;
  };
  const ORDEM_EQ = ["maq","hal","bar","ela","cor"];
  const opcoesSlot = (slot, p, bib) => {
    const c = CAT[slot] || {};
    const musc = p.tipos.includes("musc");
    const eq = ORDEM_EQ.filter((e) => e === "cor" || (p.equip.includes(e) && (musc || e !== "maq") && (e !== "bar" || p.nivel !== "iniciante")));
    const ids = eq.flatMap((e) => c[e] || []).filter((id) => bib[id] && (bib[id].foto || bib[id].video));
    return ids;
  };
  const PRINCIPAIS = ["quad","peito","costas","post","glut"];
  const tempoFase = (f, base) => [base, base + 10, base + 15, base + 10][f] + "s";

  const montarTreino = (p, key, pos, s, presc, bib, clinica) => {
    const usados = new Set(); const extraSlots = [];
    let slots = [...(SLOTS[key] || SLOTS.FB)];
    const temForca = p.tipos.includes("musc") || p.tipos.includes("func");
    if (!temForca) slots = [];
    if (!p.tipos.includes("musc") && slots.length > 4) slots = slots.filter((x) => !["biceps","triceps","ombro"].includes(x)).slice(0, 4);
    const superior = ["SUP","PUSH","PULL"].includes(key);
    if (p.tipos.includes("pot")) extraSlots.push(p.nivel === "avancado" && p.faixa !== "55_mais" ? "potA" : "pot");
    if (p.tipos.includes("equi") && !superior) { extraSlots.push("equi"); if (p.objetivo === "quedas") extraSlots.push("equi"); }
    if (p.tipos.includes("func") && !superior) extraSlots.push("func");
    if (p.enfase === "superior" && !["INF","LEGS"].includes(key)) slots.push(pos % 2 ? "costas" : "peito");
    if (p.enfase === "inferior" && !superior) slots.push(pos % 2 ? "glut" : "quad");
    if ((p.enfase === "core" || (p.tipos.includes("equi") && !temForca)) && !slots.includes("core")) slots.push("core");
    if (p.metodos && p.nivel !== "iniciante" && /^FB/.test(key)) { // bi-set precisa de dois músculos de braço seguidos
      const i = slots.findIndex((x) => ["ombro","biceps","triceps"].includes(x)); if (i >= 0) slots.splice(i + 1, 0, slots[i] === "biceps" ? "triceps" : "biceps");
    }
    slots = [...extraSlots, ...slots];
    const escolhe = (slot, giro) => {
      const ops = opcoesSlot(slot, p, bib); if (!ops.length) return null;
      const lim = Math.min(ops.length, 4);
      for (let k = 0; k < ops.length; k++) { const id = k < lim ? ops[(giro + k) % lim] : ops[k]; if (!usados.has(id)) { usados.add(id); return id; } }
      return null;
    };
    let nPrinc = 0;
    const principal = clinica ? clinica(pos, s).map((e) => ({ exId:e.id, series:String(Math.min(3, presc.series)), reps:e.reps || presc.reps, descanso:presc.descanso + "s", obs:e.obs || "" })) : slots.map((slot, i) => {
      const ancora = PRINCIPAIS.includes(slot) && i < extraSlots.length + 2;
      const id = escolhe(slot, pos + (ancora ? 0 : s.f + (p.giro || 0))); // âncora fica o plano todo; o resto troca a cada fase
      if (!id) return null;
      const nome = (bib[id].nome || "").toLowerCase();
      const it = { exId:id, series:String(presc.series), reps:presc.reps, descanso:presc.descanso + "s", obs: ancora ? "Exercício âncora: fica o plano todo" : "", _m:ROTULO[slot] };
      if (slot === "equi") { it.reps = /caminhad|desloc|linha|transfer/.test(nome) ? "10 cada" : tempoFase(s.f, 20); it.descanso = "30s"; it.series = String(Math.min(3, presc.series)); }
      else if (slot === "core") { it.reps = /prancha/.test(nome) ? tempoFase(s.f, 20) : ["10","12","15","12"][s.f]; it.descanso = "45s"; }
      else if (slot === "pot" || slot === "potA") { it.reps = "6"; it.series = String(Math.min(3, presc.series)); it.descanso = "90s"; it.obs = "Rápido na subida, controlado na volta"; }
      else if (slot === "func") { it.reps = ["8","10","12","10"][s.f]; it.descanso = "60s"; }
      else if (nPrinc < 3) { nPrinc++; it.series = String(presc.series + presc.extra); }
      return it;
    }).filter(Boolean);
    if (!clinica) for (const slot of superior ? ["peito","core","triceps","core","core"] : ["quad","glut","core","peito","pant","post","core"]) { // sem equipamento, completa o treino com peso do corpo
      if (principal.length >= 4) break;
      const id = escolhe(slot, pos + s.f); if (!id) continue;
      const pr = /prancha/i.test(bib[id].nome || "");
      principal.push({ exId:id, series:String(presc.series), reps: slot === "core" ? (pr ? tempoFase(s.f, 20) : ["10","12","15","12"][s.f]) : presc.reps, descanso: slot === "core" ? "45s" : presc.descanso + "s", obs:"", _m:ROTULO[slot] });
    }
    const lista = (cat, n, giro, reps, pausa) => { const ids = opcoesSlot(cat, p, bib); return ids.slice(0).map((_, i) => ids[(giro + i) % ids.length]).slice(0, n).map((id) => ({ exId:id, series:"1", reps, descanso:pausa, obs:"" })); };
    // Aquecimento da região do dia: mobilidade e um alongamento leve, diferente do alongamento do final.
    const nMob = (p.tipos.includes("mob") ? 4 : 2) + (p.faixa !== "ate_39" ? 1 : 0), inferior = ["INF","LEGS"].includes(key);
    const inicial = superior ? [...lista("mobSup", nMob, pos, "10 cada", "15s"), ...lista("alSup", 1, pos + 2, "20s cada", "10s")]
      : inferior ? [...lista("mobInf", nMob, pos, "10 cada", "15s"), ...lista("alInf", 1, pos + 2, "20s cada", "10s")]
      : [...lista("mobInf", Math.ceil(nMob / 2), pos, "10 cada", "15s"), ...lista("mobSup", Math.floor(nMob / 2) || 1, pos, "10 cada", "15s"), ...lista("alInf", 1, pos + 1, "20s cada", "10s"), ...lista("alSup", 1, pos + 1, "20s cada", "10s")];
    const final = superior ? lista("alSup", 2, pos, "20s cada", "10s") : ["INF","LEGS"].includes(key) ? lista("alInf", 2, pos, "20s cada", "10s") : [...lista("alInf", 1, pos, "20s cada", "10s"), ...lista("alSup", 1, pos, "20s cada", "10s")];
    return { inicial, principal, final };
  };

  const descReserva = (r) => "Termine a série sentindo que daria para fazer mais " + r.replace(" a ", " ou ") + ".";
  const blocoDaSemana = (s, presc, treinos) => ({
    key:"b" + s.w, label:FASES[s.f] + " · " + TIPO_NOME[presc.tipo].toLowerCase(), semanas:String(s.w), semanasCount:1,
    cor:FASE_COR[s.f], desc:descReserva(presc.reserva), cicloIdx:s.f, faseIdx:s.f, treinos, tipo:presc.tipo,
    series:presc.series, reps:presc.reps, rir:presc.reserva, descanso_segundos:presc.descanso,
  });
  const METODOS_FASE = [[],["B7"],["TRI7","DROP7"],[]];
  const gerarForca = (p, seq, cal, bib, clinica, aplicarMetodos) => {
    const unicos = [...new Set(seq)], prescricao = {}, blocos = [];
    cal.forEach((s) => {
      prescricao["b" + s.w] = {};
      unicos.forEach((key, pos) => {
        const presc = forcaSemana(p, s, pos);
        const t = montarTreino(p, key, pos, s, presc, bib, clinica);
        if (p.metodos && aplicarMetodos && p.nivel !== "iniciante" && presc.tipo !== "leve") {
          const lst = METODOS_FASE[s.f]; if (lst.length) t.principal = aplicarMetodos(t.principal, p.faixa === "55_mais" ? ["B7"] : lst);
        }
        t.principal = t.principal.map(({ _m, ...r }) => r);
        prescricao["b" + s.w][key] = t;
      });
      blocos.push(blocoDaSemana(s, forcaSemana(p, s, 0), unicos));
    });
    return { prescricao, blocos };
  };

  // ─── Aeróbio ──────────────────────────────────────────────────────────────
  const AER = {
    caminhada:{ nome:"Caminhada", ref:{ 2:"passo firme", 3:"passo rápido", 4:"subida ou passo muito rápido" } },
    esteira:{ nome:"Esteira (caminhando)", ref:{ 2:"passo firme, inclinação de 0 a 2%", 3:"mesma velocidade, inclinação de 3 a 5%", 4:"inclinação de 6 a 8%, sem correr" } },
    corrida:{ nome:"Corrida", ref:{} },
    bike:{ nome:"Bike", ref:{ 2:"carga leve a moderada, 60 a 80 rpm", 3:"aumente a carga e mantenha o giro", 4:"carga alta, sem acelerar as pernas" } },
    eliptico:{ nome:"Elíptico", ref:{ 2:"ritmo confortável, resistência baixa", 3:"aumente a resistência", 4:"resistência alta, usando as alças" } },
    natacao:{ nome:"Natação", ref:{} },
  };
  const ESFORCO = { 1:"2 a 3", 2:"4 a 5", 3:"6", 4:"7 a 8" };
  const ESTILOS = ["Crawl","Costas","Peito","Borboleta","Medley","Livre"];
  const ACESSORIOS = ["Prancha","Pull buoy","Nadadeira","Palmar","Snorkel","Macarrão"];
  const total = (ses) => ses.partes.reduce((a, x) => a + (x.reps || 1) * x.val, 0);
  const fmtMin = (v) => v < 1 ? Math.round(v * 60) + " s" : v % 1 === 0 ? v + " min" : Math.floor(v) + "min" + String(Math.round((v % 1) * 60)).padStart(2, "0");
  const fmtQtd = (x, un) => (x.reps > 1 ? x.reps + " × " : "") + (un === "m" ? x.val + " m" : fmtMin(x.val));
  const resumoSessao = (ses) => {
    const m = ses.partes.filter((x) => x.papel === "principal")[0] || ses.partes[0], r = ses.partes.filter((x) => x.papel === "recupera")[0];
    return fmtQtd(m, ses.un) + (m.nome && ses.mod === "corrida" ? " " + m.nome.toLowerCase() : "") + (m.est ? " " + m.est.toLowerCase() : "") + (r ? ", " + fmtMin(r.val) + " leve" : "");
  };
  // Corrida para quem ainda está começando: [vezes, minutos correndo]. Cada degrau vale uma semana que não seja leve.
  const DEGRAUS = [[8,1],[8,1.5],[8,2],[7,3],[6,4],[5,5],[3,8],[3,10],[2,15],[2,18],[1,30],[1,35]];
  const LONGOS = [[30,0],[35,0],[40,0],[35,5],[30,10],[30,15],[0,20],[0,25],[0,30],[0,33],[0,36],[0,40]];
  const ANDANDO = [30,30,35,35,35,40,30,30,25,25,25,25];
  const INICIO_CORRIDA = { zero:0, dez:4, vinte:7 };
  const parte = (nome, papel, reps, val, o) => ({ nome, papel, reps, val, ...(o || {}) });

  const gerarAerobio = (p, sessoes, cal) => {
    const out = {}; const ult = cal[cal.length - 1].w; let passo = -1;
    const ritmo = p.ritmoCorrida || 7.5, vel = (Math.round(600 / ritmo) / 10).toFixed(1).replace(".", ",");
    const pace = Math.floor(ritmo) + "min" + String(Math.round((ritmo % 1) * 60)).padStart(2, "0") + " por km";
    const refC = p.ondeCorre === "esteira" ? vel + " km/h, inclinação 1%" : "ritmo de " + pace;
    const refA = p.ondeCorre === "esteira" ? "5,5 km/h, inclinação 1%" : "andando, passo rápido";
    cal.forEach((s) => {
      if (s.tipo !== "leve") passo++;
      const leve = s.tipo === "leve", forte = s.tipo === "forte";
      out[s.w] = sessoes.map((se, k) => {
        const base = { id:se.id, dia:se.dia, mod:se.mod, un: se.mod === "natacao" ? "m" : "min" };
        const daMod = sessoes.filter((x) => x.mod === se.mod), pos = daMod.indexOf(se);
        if (se.mod === "natacao") return { ...base, ...natacao(p, s, pos, s.w === ult && !p.transicao) };
        if (se.mod === "corrida") return { ...base, ...corrida(s, pos, daMod.length, leve, passo, s.w === ult && !p.transicao) };
        return { ...base, ...ergometro(se, s, k) };
      });
    });
    function ergometro(se, s, k) {
      const junto = !!se.junto, aq = junto ? 3 : 5, vc = junto ? 2 : 5, teto = junto ? 25 : 40, leve = s.tipo === "leve", forte = s.tipo === "forte";
      const ini = Math.min(teto, se.tempo || (junto ? 20 : 25)), f = p.continua && s.f === 0 ? 1 : s.f;
      const tetoZ = (f === 0 || p.nivel === "iniciante" || (p.quedas && ["esteira","caminhada"].includes(se.mod))) ? 3 : 4;
      let v = p.continua ? [1, 1.1, 1.1, 1][s.f] : [1 + 0.05 * Math.min(s.j, 3), 1.2, 1.15, 1][s.f], z = [2,3,3,3][f];
      const m = p.modeloAer;
      if (m === "lin") { z = [2,3,4,3][f]; if (!p.continua) v = [1 + 0.05 * Math.min(s.j, 3), 1.25, 1.1, 0.95][s.f]; }
      if (m === "ond") { z = (f === 0 ? 1 : 2) + Math.min(2, s.j); v *= [1.1,1,0.9,0.9][Math.min(3, s.j)]; if (forte) z = f === 0 ? 3 : 4; }
      if (m === "mis") { z = [2,3,3,3][f] + (forte ? 1 : 0); if (forte) v *= 0.95; }
      const intervalada = k === sessoes.findIndex((x) => !["natacao","corrida"].includes(x.mod)); // só uma sessão intervalada por semana
      if (leve) { z = 2; v = 0.7 * Math.max(1, v); }
      z = Math.max(2, Math.min(tetoZ, z)); if (!intervalada) z = 2;
      const tot = Math.max(10, Math.min(teto, Math.round(ini * v))), meio = tot - aq - vc, ref = AER[se.mod].ref;
      const pa = parte("Aquecimento","aquece",1,aq,{ ref:"bem leve", esf:ESFORCO[1] }), pv = parte("Volta à calma","volta",1,vc,{ ref:"bem leve", esf:ESFORCO[1] });
      if (z === 2 || meio < 6) return { titulo: leve ? "Contínuo leve" : "Contínuo", partes:[pa, parte("Ritmo constante","principal",1,meio,{ ref:ref[2], esf:ESFORCO[2] }), pv] };
      const on = z === 4 ? [1,1,1,1][s.f] : [1,2,2,2][s.f], off = z === 4 ? 1 : [2,2,1.5,1.5][s.f];
      const n = Math.max(3, Math.min(10, Math.round(meio / (on + off))));
      return { titulo:"Intervalado", partes:[pa, parte("Forte","principal",n,on,{ ref:ref[z], esf:ESFORCO[z] }), parte("Leve","recupera",n,off,{ ref:"bem leve", esf:ESFORCO[1] }), pv] };
    }
    function corrida(s, pos, n, leve, passo, fim) {
      const aq = parte("Aquecimento","aquece",1,5,{ ref:"andando", esf:ESFORCO[1] }), vc = parte("Volta à calma","volta",1,5,{ ref:"andando", esf:ESFORCO[1] });
      const C = (nome, r, v, e) => parte(nome, "principal", r, v, { ref:refC, esf:e }), A = (nome, r, v, papel, e) => parte(nome, papel, r, v, { ref:refA, esf:e || "3 a 4" });
      const papel = n === 1 ? "int" : pos === 0 ? "int" : pos === n - 1 ? "longo" : "leve";
      if (p.corre === "trinta") { // já corre 30 min ou mais
        const lon = Math.round(35 * [1 + 0.06 * Math.min(s.j, 3), 1.25 + 0.04 * Math.min(s.j, 3), 1.4, 1.15][s.f]);
        if (leve) return fim && papel !== "leve" && pos === n - 1 ? { titulo:"Teste", partes:[aq, C("Correr",1,30,"7 a 8"), vc] } : { titulo:"Corrida leve", partes:[aq, C("Correr",1,20,"4"), vc] };
        if (papel === "longo") return { titulo:"Corrida longa", partes:[aq, C("Correr",1,lon,"4 a 5"), vc] };
        if (papel === "leve") return { titulo:"Corrida leve", partes:[aq, C("Correr",1,[25,30,30,25][s.f],"4"), vc] };
        const q = [[6,1,2],[3,6,2],[5,3,2],[4,3,2]][s.f];
        return { titulo:"Intervalado", partes:[aq, C("Correr forte",q[0] + (s.tipo === "forte" ? 1 : 0),q[1],s.f === 1 ? "6" : "7 a 8"), A("Andar",q[0] + (s.tipo === "forte" ? 1 : 0),q[2],"recupera","3"), vc] };
      }
      const ini = p.corridaIni != null ? p.corridaIni : INICIO_CORRIDA[p.corre] || 0, i = Math.min(DEGRAUS.length - 1, ini + Math.max(0, passo));
      if (papel === "leve") return { titulo:"Caminhada", partes:[aq, A("Andar",1,leve ? 20 : ANDANDO[i],"principal","3 a 4"), vc] };
      if (papel === "longo") {
        if (fim) return { titulo:"Teste", partes:[aq, C("Correr sem parar",1,Math.max(5, LONGOS[i][1] ? LONGOS[i][1] + (LONGOS[i][0] ? 0 : 5) : 5),"6"), vc] };
        if (leve) return { titulo:"Caminhada longa", partes:[aq, A("Andar",1,30,"principal"), vc] };
        const L = LONGOS[i], pr = [];
        if (L[0]) pr.push(A("Andar",1,L[0],L[1] ? "recupera" : "principal")); if (L[1]) pr.push(C("Correr",1,L[1],"5"));
        return { titulo: L[0] ? (L[1] ? "Longo, andando e correndo" : "Caminhada longa") : "Corrida longa", partes:[aq, ...pr, vc] };
      }
      if (leve) { if (fim && n > 1) return { titulo:"Caminhada", partes:[aq, A("Andar",1,20,"principal"), vc] }; const d = DEGRAUS[Math.max(ini, i - 1)]; const r = Math.max(2, d[0] - 2); return { titulo:"Correndo e andando", partes:[aq, C("Correr",r,Math.min(d[1], 10),"5"), A("Andar",r,2,"recupera"), vc] }; }
      const d = DEGRAUS[i]; return { titulo: d[0] > 1 ? "Correndo e andando" : "Corrida contínua", partes:[aq, C("Correr",d[0],d[1],"5 a 6"), ...(d[0] > 1 ? [A("Andar",d[0],2,"recupera")] : []), vc] };
    }
    function natacao(p, s, pos, fim) {
      const M0 = p.nadaHoje || 200, pis = p.piscina || 25, leve = s.tipo === "leve";
      const est = p.estilos && p.estilos.length ? p.estilos : ["Crawl"], e1 = est[0], e2 = est[1] || est[0], tem = (a) => (p.acessorios || []).includes(a);
      let foco;
      if (fim) foco = "Teste"; else if (leve) foco = "Leve";
      else if (p.modeloAer === "ond") foco = ["Técnica","Volume","Ritmo"][Math.min(2, s.j)];
      else if (p.modeloAer === "lin") foco = ["Técnica","Volume","Ritmo","Ritmo"][s.f];
      else foco = [["Técnica","Volume"],["Volume","Técnica"],["Ritmo","Volume"],["Ritmo","Técnica"]][s.f][pos % 2];
      const mult = { "Técnica":[1,1.5,2,1.75], "Volume":[1.5,2,2.5,2], "Ritmo":[1.25,1.5,2,1.75], "Leve":[0.75,1,1,1], "Teste":[1,1,1,1] }[foco][s.f];
      const min = Math.max(pis, 25), arred = (v, d) => Math.max(1, Math.round(v / d)) * d;
      const alvo = arred(M0 * mult, 50);
      let d, vezes;
      if (pos === 0) { d = { "Técnica":[25,50,50,50], "Volume":[50,100,100,100], "Ritmo":[25,50,50,50], "Leve":[25,50,50,50], "Teste":[200,200,200,200] }[foco][s.f]; if (foco === "Teste") d = M0 >= 300 ? 400 : 200; d = Math.max(d, min); vezes = foco === "Teste" ? 1 : Math.max(2, Math.round(alvo / d)); }
      else { const t = [100,200,250,200][s.f], mr = s.f === 0 ? 3 : 2; d = [250,200,100,50].find((x) => x <= t && x % pis === 0 && alvo % x === 0 && alvo / x >= mr) || min; vezes = Math.max(1, Math.round(alvo / d)); }
      const estP = pos === 0 ? (leve && !fim ? e2 : e1) : (leve && !fim ? e1 : foco === "Volume" ? e1 : e2);
      const acEd = foco === "Técnica" && s.f > 0 && tem("Nadadeira") ? ["Nadadeira"] : (foco === "Técnica" || foco === "Ritmo") && tem("Prancha") ? ["Prancha"] : [];
      const acPr = foco === "Volume" && tem("Pull buoy") ? ["Pull buoy"] : [];
      const desc = { "Técnica":30, "Volume":20, "Ritmo":40, "Leve":30, "Teste":0 }[foco];
      const esf = { "Técnica":"4", "Volume":"5", "Ritmo":"6 a 7", "Leve":"3", "Teste":"7" }[foco];
      return { titulo:foco, foco, partes:[
        parte("Aquecimento","aquece",1,100,{ est:e1, ac:[], esf:"2 a 3" }),
        parte(acEd.includes("Prancha") ? "Pernada" : "Educativos","educativo",Math.round(100 / min),min,{ est:e1, ac:acEd, desc:20, esf:"3 a 4" }),
        parte(foco === "Teste" ? "Teste" : pos === 0 ? "Série principal" : "Série contínua","principal",vezes,d,{ est:estP, ac:acPr, desc, esf: pos === 0 ? esf : leve ? "3" : "4 a 5" }),
        parte("Soltar","volta",1,100,{ est:e2, ac:[], esf:"2" }),
      ] };
    }
    return out;
  };

  // Ajuste feito numa semana. Com `adiante`, estilo e acessório seguem iguais e as quantidades mudam na mesma proporção. Nunca altera semanas anteriores.
  const ajustarSessao = (aer, w, id, nova, adiante) => {
    const sem = { ...aer.semanas }, ant = (sem[w] || []).find((x) => x.id === id);
    sem[w] = sem[w].map((x) => x.id === id ? { ...nova, ajustado:true } : x);
    if (adiante && ant) Object.keys(sem).map(Number).filter((k) => k > w).forEach((k) => {
      sem[k] = sem[k].map((x) => x.id !== id ? x : { ...x, ajustado:true, partes: x.partes.map((pt) => {
        const i = ant.partes.findIndex((y) => y.papel === pt.papel), a = ant.partes[i], n = nova.partes[i]; if (!a || !n) return pt;
        const r = { ...pt };
        if (n.est !== a.est) r.est = n.est;
        if (JSON.stringify(n.ac || []) !== JSON.stringify(a.ac || [])) r.ac = n.ac;
        if (n.desc !== a.desc) r.desc = n.desc;
        if (n.ref !== a.ref) r.ref = n.ref;
        if (n.reps !== a.reps && pt.reps > 1) r.reps = Math.max(1, Math.round(pt.reps * n.reps / a.reps));
        if (n.val !== a.val) { const p = x.un === "m" ? 25 : 0.5; r.val = Math.max(p, Math.round(pt.val * n.val / a.val / p) * p); }
        return r;
      }) });
    });
    return { ...aer, semanas: sem };
  };
  // Muda o tipo da semana de força (leve, normal, forte). `adiante` desloca a reserva das semanas seguintes.
  const ajustarForca = (plano, w, tipo, adiante) => {
    const P = plano.periodizacao, aj = { ...(P.ajustesForca || {}) };
    aj[w] = { ...(aj[w] || {}), tipo };
    if (adiante) P.calendario.filter((s) => s.w > w).forEach((s) => { aj[s.w] = { ...(aj[s.w] || {}), reserva: tipo === "leve" ? 1 : tipo === "forte" ? -1 : 0 }; });
    const presc = { ...plano.prescricao }, blocos = plano.blocosConfig.map((b) => ({ ...b }));
    P.calendario.filter((s) => s.w === w || (adiante && s.w > w)).forEach((s) => {
      const k = "b" + s.w, i = blocos.findIndex((b) => b.key === k); if (i < 0) return;
      if (s.w === w) {
        const sess = {};
        Object.keys(presc[k] || {}).forEach((key) => {
          const pos = Math.max(0, (blocos[i].treinos || []).indexOf(key)), antes = forcaSemana(P, s, pos, (P.ajustesForca || {})[w]), agora = forcaSemana(P, s, pos, aj[w]);
          sess[key] = { ...presc[k][key], principal: (presc[k][key].principal || []).map((it) => {
            const r = { ...it }, n = parseInt(it.series, 10);
            if (!it.metodo && it.reps === antes.reps) { r.reps = agora.reps; r.descanso = agora.descanso + "s"; }
            if (n === antes.series + antes.extra && antes.extra) r.series = String(agora.series + agora.extra); else if (n === antes.series) r.series = String(agora.series);
            return r;
          }) };
        });
        presc[k] = sess;
      }
      const g = forcaSemana(P, s, 0, aj[s.w]);
      blocos[i] = { ...blocos[i], label:FASES[s.f] + " · " + TIPO_NOME[g.tipo].toLowerCase(), tipo:g.tipo, rir:g.reserva, desc:descReserva(g.reserva), series:g.series, reps:g.reps, descanso_segundos:g.descanso };
    });
    return { ...plano, prescricao:presc, blocosConfig:blocos, periodizacao:{ ...P, ajustesForca:aj } };
  };
  // ─── Prescrição do menor para o maior: muda a sessão e leva a mudança para a frente ───
  // Sobe ou desce um degrau: nas faixas de repetição, anda na escada; em segundos, de 5 em 5; no resto, de 1 em 1.
  const passoReps = (r, d) => { const i = FAIXAS.indexOf(r); if (i >= 0) return FAIXAS[Math.max(0, Math.min(FAIXAS.length - 1, i + d))]; const k = /\d\s*s\b/.test(r) ? 5 : 1; return /\d/.test(r) ? r.replace(/\d+/g, (n) => String(Math.max(k, Number(n) + d * k))) : r; };
  // Aplica em `outro` a mesma mudança feita de `antes` para `agora`, para a progressão não se perder.
  const levarReps = (antes, agora, outro, piso) => { if (antes === agora) return outro; const a = FAIXAS.indexOf(antes), b = FAIXAS.indexOf(agora), c = FAIXAS.indexOf(outro); if (a >= 0 && b >= 0 && c >= 0) return FAIXAS[Math.max(Math.min(piso || 0, b, c), Math.min(FAIXAS.length - 1, c + b - a))];
    const mol = (x) => x.replace(/\d+/g, "#"), num = (x) => (x.match(/\d+/g) || []).map(Number); if (mol(antes) === mol(agora) && mol(agora) === mol(outro)) { const A = num(antes), B = num(agora); let k = 0; return outro.replace(/\d+/g, (n) => { const v = Math.max(1, Number(n) + B[k] - A[k]); k++; return String(v); }); } return agora; };
  const semanasDoEscopo = (P, w, escopo) => { const at = P.calendario.find((x) => x.w === w); return P.calendario.filter((x) => x.w === w || (x.w > w && (escopo === "adiante" || (escopo === "meso" && x.meso === at.meso)))); };
  const soltarGrupo = (lista, gid, reps) => !gid ? lista : lista.map((x) => { if (x.grupoId !== gid) return x; const { metodo, grupoId, ...r } = x; return { ...r, reps }; });
  // acao: { tipo: editar | trocar | remover | incluir | subir, exId, novo:{ series, reps, descanso, obs }, para }. Semanas passadas nunca mudam.
  const prescrever = (plano, w, key, acao, escopo) => {
    const P = plano.periodizacao, aj = P.ajustesForca || {}, presc = { ...plano.prescricao }, piso = pisoReps(P), maisS = (v, d, alvo) => { const x = parseInt(v, 10) || 1; return String(Math.max(1, d > 0 ? Math.max(x, Math.min(Math.max(5, alvo), x + d)) : x + d)); }, pos = Math.max(0, [...new Set(plano.divisao.sequencia)].indexOf(key)), mexidas = [];
    const lista0 = ((presc["b" + w] || {})[key] || {}).principal || [], base = lista0.find((x) => x.exId === acao.exId), fw = (x) => forcaSemana(P, x, pos, aj[x.w]), f0 = fw(P.calendario.find((x) => x.w === w));
    semanasDoEscopo(P, w, escopo).forEach((sm) => {
      const b = presc["b" + sm.w], t = b && b[key]; if (!t) return; const pr = t.principal || [], i = pr.findIndex((x) => x.exId === acao.exId), aqui = sm.w === w, f = fw(sm); let novo = null;
      if (acao.tipo === "editar" && i >= 0) { const n = acao.novo, nS = parseInt(n.series, 10), dS = nS - (parseInt(base.series, 10) || 0), d0 = parseInt(base.descanso, 10) || 0, dD = (parseInt(n.descanso, 10) || 0) - d0;
        novo = pr.map((x, k) => k !== i ? (n.series !== base.series && x.grupoId && x.grupoId === pr[i].grupoId ? { ...x, series:aqui ? String(nS) : maisS(x.series, dS, nS) } : x) : aqui ? { ...x, ...n } : { ...x, series:maisS(x.series, dS, nS), reps: x.metodo && x.metodo !== "DROP7" ? x.reps : levarReps(base.reps, n.reps, x.reps, piso), descanso: dD ? Math.max(0, (parseInt(x.descanso, 10) || 0) + dD) + "s" : x.descanso, obs: n.obs !== base.obs ? n.obs : x.obs }); }
      if (acao.tipo === "trocar" && i >= 0 && !pr.some((x) => x.exId === acao.para)) novo = pr.map((x, k) => k === i ? { ...x, exId:acao.para, obs:/^Exercício âncora/.test(x.obs || "") ? x.obs : "" } : x);
      if (acao.tipo === "remover" && i >= 0 && pr.length > 1) novo = soltarGrupo(pr, pr[i].grupoId, f.reps).filter((_, k) => k !== i);
      if (acao.tipo === "incluir" && !pr.some((x) => x.exId === acao.exId)) novo = [...pr, { exId:acao.exId, obs:"", ...acao.novo, series:String(aqui ? acao.novo.series : Math.max(1, Math.min(8, parseInt(acao.novo.series, 10) + f.series - f0.series))), reps: aqui ? acao.novo.reps : levarReps(f0.reps, f.reps, acao.novo.reps, piso) }];
      if (acao.tipo === "subir" && i > 0 && pr[i - 1].exId === acao.para) { novo = [...pr]; [novo[i - 1], novo[i]] = [novo[i], novo[i - 1]]; }
      if (novo) { presc["b" + sm.w] = { ...b, [key]:{ ...t, principal:novo } }; mexidas.push(sm.w); }
    });
    return { plano:{ ...plano, prescricao:presc }, semanas:mexidas };
  };
  const seriesSemana = (plano, w) => { const b = (plano.prescricao || {})["b" + w] || {}; return (plano.divisao && plano.divisao.sequencia || []).reduce((a, k) => a + ((b[k] && b[k].principal) || []).reduce((c, it) => c + (parseInt(it.series, 10) || 0), 0), 0); };

  // ─── Plano longo: ciclos encadeados. Só o ciclo em andamento é detalhado ───
  // [nome, objetivo, modelo, tipos de força, nome e frase para o aluno]
  const SEQ_ANO = {
    saude:[["Base e adaptação","saude","ond",["musc","func","equi"],"Criar a base","Aprender os movimentos e ganhar fôlego."],["Ganho de força","forca","mis",["musc","equi"],"Ganhar força","Levantar, subir escada e carregar peso com mais facilidade."],["Potência e equilíbrio","saude","mis",["musc","pot","equi"],"Agilidade e equilíbrio","Reagir rápido e se sentir firme ao andar."]],
    quedas:[["Confiança e equilíbrio","quedas","lin",["func","equi"],"Ganhar confiança","Ficar mais firme em pé e ao andar."],["Força de pernas","forca","lin",["musc","equi"],"Pernas fortes","Levantar da cadeira e subir degraus sem esforço."],["Reação e equilíbrio","quedas","mis",["func","pot","equi"],"Reagir rápido","Recuperar o equilíbrio em situações do dia a dia."]],
    massa:[["Base","massa","lin",["musc"],"Criar a base","Aprender os movimentos e preparar o corpo."],["Volume","massa","mis",["musc"],"Ganhar músculo","Mais séries e mais estímulo."],["Força","forca","mis",["musc"],"Ganhar força","Cargas maiores, com segurança."]],
    emag:[["Base e gasto","emag","ond",["musc","func"],"Criar o hábito","Treinar com constância e gastar mais energia."],["Manter músculo","massa","mis",["musc"],"Proteger o músculo","Emagrecer sem perder força."],["Condicionamento","emag","mis",["musc","func"],"Ganhar fôlego","Aguentar mais e recuperar mais rápido."]],
    forca:[["Base","massa","lin",["musc","equi"],"Criar a base","Aprender os movimentos e preparar o corpo."],["Força","forca","lin",["musc","equi"],"Ganhar força","Cargas maiores, com segurança."],["Força e potência","forca","mis",["musc","pot","equi"],"Força com velocidade","Usar a força mais rápido."]],
    cond:[["Base aeróbia","cond","lin",["musc","equi"],"Criar a base","Aumentar o tempo sem cansar."],["Força e fôlego","cond","mis",["musc","equi"],"Ganhar fôlego","Sustentar esforços maiores."],["Ritmo","cond","ond",["musc","equi"],"Ganhar ritmo","Fazer mais em menos tempo."]],
    prova:[["Base","cond","lin",["musc","equi"],"Criar a base","Preparar o corpo para o volume."],["Construção","prova","mis",["musc"],"Construir","Somar distância e força."],["Específico","prova","mis",["musc","pot"],"Afinar para a prova","Treinar no ritmo da prova."]],
    clin:[["Fase inicial","clin","lin",["func","equi"],"Começar com segurança","Mover sem dor e com controle."],["Evolução","clin","lin",["func","equi"],"Evoluir","Ganhar força aos poucos."],["Autonomia","saude","ond",["musc","func","equi"],"Autonomia","Voltar às atividades do dia a dia."]],
  };
  const TAMANHOS = { 26:[12,12,2], 39:[12,12,12,3], 52:[16,16,16,4] };
  const ciclosDoAno = (objetivo, total) => { const sq = SEQ_ANO[objetivo] || SEQ_ANO.saude, t = TAMANHOS[total], n = t.length - 1;
    return [...sq.slice(0, n).map((c, i) => ({ id:"c" + (i + 1), nome:c[0], objetivo:c[1], modelo:c[2], tipos:c[3], nomeAluno:c[4], fraseAluno:c[5], sem:t[i], pausas:[], planoId:null })),
      { id:"t", nome:"Transição", transicao:true, objetivo, modelo:"lin", tipos:sq[0][3], nomeAluno:"Recuperar e comemorar", fraseAluno:"Semanas leves e a avaliação do período.", sem:t[n], pausas:[], planoId:null }]; };
  const somaPausa = (x) => (x.pausas || []).reduce((a, y) => a + y.n, 0);
  // Semana do calendário (0, 1, 2...) em que começa cada ciclo, contando pausas.
  const linhaDoAno = (ciclos) => { let a = 0; return ciclos.map((c) => { const ini = a, n = c.sem + somaPausa(c); a += n; return { ini, n, fim:a - 1 }; }); };
  // Semana do calendário em que cai a semana w do ciclo. Uma pausa guarda a semana depois da qual ela acontece.
  const deslocW = (pausas, w) => w - 1 + (pausas || []).filter((x) => x.depois < w).reduce((a, x) => a + x.n, 0);
  // Tira semanas de um plano detalhado e renumera o resto.
  const removerSemanas = (plano, fora) => {
    const P = plano.periodizacao, novo = {}; let k = 0; const cal = P.calendario.filter((s) => !fora.includes(s.w)).map((s) => { novo[s.w] = ++k; return { ...s, w:k }; });
    const rem = (o, pre) => { const r = {}; Object.keys(o || {}).forEach((c) => { const w = Number(String(c).replace(pre, "")); if (novo[w]) r[pre + novo[w]] = o[c]; }); return r; };
    return { ...plano, semanas:k, prescricao:rem(plano.prescricao, "b"), ...(plano.prescricaoInativa ? { prescricaoInativa:rem(plano.prescricaoInativa, "b") } : {}), blocosConfig:(plano.blocosConfig || []).filter((b) => novo[+b.key.slice(1)]).map((b) => ({ ...b, key:"b" + novo[+b.key.slice(1)], semanas:String(novo[+b.key.slice(1)]) })), aerobio: plano.aerobio ? { ...plano.aerobio, semanas:rem(plano.aerobio.semanas, "") } : null, periodizacao:{ ...P, calendario:cal, ajustesForca:rem(P.ajustesForca, ""), pausas:(P.pausas || []) } };
  };
  const aliviar = (plano, w) => { let r = plano.freq > 0 ? ajustarForca(plano, w, "leve", false) : plano; if (r.aerobio && r.aerobio.semanas[w] && r.periodizacao.calendario[w - 1].tipo !== "leve") r = { ...r, aerobio:{ ...r.aerobio, semanas:{ ...r.aerobio.semanas, [w]: r.aerobio.semanas[w].map((x) => ({ ...x, ajustado:true, partes:x.partes.map((y) => !["principal","recupera"].includes(y.papel) ? y : y.reps > 2 ? { ...y, reps:Math.max(2, Math.round(y.reps * 0.7)) } : { ...y, val:Math.max(x.un === "m" ? 25 : 1, x.un === "m" ? Math.round(y.val * 0.7 / 25) * 25 : Math.round(y.val * 0.7)) }) })) } } }; return r; };
  // Pausa de n semanas. manter = true segura a data final, tirando semanas normais deste ciclo e, se faltar, dos próximos.
  const pausarAno = (ano, plano, i, depois, n, manter) => {
    let ciclos = ano.ciclos.map((c) => ({ ...c, pausas:[...(c.pausas || [])] })), falta = manter ? n : 0, pl = plano; const c = ciclos[i];
    if (pl) { c.pausas.push({ depois, n });
      if (falta) { const alvo = pl.periodizacao.calendario.filter((s) => s.w > depois + 1 && s.tipo === "normal").map((s) => s.w).reverse().slice(0, Math.min(falta, Math.max(0, c.sem - 4))); if (alvo.length) { pl = removerSemanas(pl, alvo); c.sem -= alvo.length; falta -= alvo.length; } }
      if (n >= 2 && depois < c.sem) pl = aliviar(pl, depois + 1);
      pl = { ...pl, periodizacao:{ ...pl.periodizacao, pausas:c.pausas } };
    } else { c.pausas.push({ depois:0, n }); const t = Math.min(falta, Math.max(0, c.sem - (c.transicao ? 1 : 8))); c.sem -= t; falta -= t; }
    for (let k = i + 1; falta > 0 && k < ciclos.length; k++) { if (ciclos[k].planoId) continue; const t = Math.min(falta, Math.max(0, ciclos[k].sem - (ciclos[k].transicao ? 1 : 8))); ciclos[k].sem -= t; falta -= t; }
    return { ano:{ ...ano, ciclos }, plano:pl, sobrou:falta };
  };
  // Ponto de partida do próximo ciclo, lido do fim do anterior.
  const herdar = (plano) => {
    const P = plano.periodizacao, A = plano.aerobio, h = { continua:true, giro:(P.giro || 0) + 2 }; if (!A) return h;
    const uteis = P.calendario.filter((s) => s.tipo !== "leve").map((s) => s.w), ult = uteis[uteis.length - 1] || P.calendario.length, ses = A.semanas[ult] || [];
    const erg = uteis.flatMap((w) => A.semanas[w] || []).filter((x) => !["corrida","natacao"].includes(x.mod)).map(total); if (erg.length) h.tempo = Math.max(15, Math.min(40, Math.round(Math.max(...erg) / 5) * 5));
    if (ses.some((x) => x.mod === "corrida") && P.corre !== "trinta") { const i = (P.corridaIni != null ? P.corridaIni : INICIO_CORRIDA[P.corre] || 0) + uteis.length - 1; if (i >= 10) { h.corre = "trinta"; h.corridaIni = null; } else h.corridaIni = Math.max(0, i - 1); }
    const nado = Object.keys(A.semanas).flatMap((w) => A.semanas[w]).filter((x) => x.mod === "natacao").map((x) => x.partes.filter((y) => y.papel === "principal").reduce((a, y) => a + y.reps * y.val, 0)); if (nado.length) h.nadaHoje = Math.max(200, Math.min(500, Math.round(Math.max(...nado) * 0.7 / 50) * 50));
    return h;
  };

  const motor = { prescrever, passoReps, levarReps, semanasDoEscopo, SEQ_ANO, ciclosDoAno, linhaDoAno, deslocW, removerSemanas, pausarAno, herdar, calendarioTransicao, OBJETIVOS, MODELOS, FASES, calendario, blocosDeFase, forcaSemana, gerarForca, gerarAerobio, ajustarSessao, ajustarForca, divisoes, faixaIdade, total, fmtQtd, resumoSessao, seriesSemana, CAT, montarTreino };
  window.LVPeriodizacao = { motor };

  // ═══ 2. ARMAZENAMENTO ══════════════════════════════════════════════════════
  const OFICIAL = typeof location !== "undefined" && !/-teste/.test(location.pathname);
  // Os planos novos ficam separados dos programas reais, tanto no banco quanto no aparelho.
  let D = null; // funções da página, recebidas em iniciar()
  const CHAVE = "longevus_periodizacao_teste";
  const TAB = "/rest/v1/periodizacao_consultoria";
  const ehAno = (p) => !!(p && p.anual && p.anual.v);
  const ehPlano = (p) => !!(p && ((p.periodizacao && p.periodizacao.v) || ehAno(p)));
  const guardar = (set, programs, itens, tirar) => { const ids = [...itens.map((x) => x.id), ...(tirar || [])]; const l = [...D.LS.get("longevus_programs", programs).filter((x) => !ids.includes(x.id)), ...itens]; set(l); D.LS.set("longevus_programs", l); };
  const local = { get(){ try { return JSON.parse(localStorage.getItem(CHAVE)) || []; } catch (e) { return []; } }, set(v){ try { localStorage.setItem(CHAVE, JSON.stringify(v)); } catch (e) {} } };
  const Store = {
    async load(){ try { const r = await fetch(D.SUPA_URL + TAB + "?status=eq.teste&select=data&order=updated_at.asc", { headers: await D.authHeadersFn() }); if (!r.ok) return null; return (await r.json()).map((x) => x.data).filter(ehPlano); } catch (e) { return null; } },
    async save(p){ try {
      const { data:s } = await D.supa.auth.getSession(); const dono = s && s.session && s.session.user && s.session.user.id; if (!dono) return false;
      const r = await fetch(D.SUPA_URL + TAB, { method:"POST", headers:{ ...(await D.authHeadersFn()), "Prefer":"resolution=merge-duplicates" }, body:JSON.stringify({ id:p.id, owner_id:dono, student_id:p.studentId, bloco_numero:1, status:"teste", data:p, updated_at:new Date().toISOString() }) });
      return r.ok; } catch (e) { return false; } },
    async remove(id){ try { const r = await fetch(D.SUPA_URL + TAB + "?id=eq." + encodeURIComponent(id) + "&status=eq.teste", { method:"DELETE", headers: await D.authHeadersFn() }); return r.ok; } catch (e) { return false; } },
  };
  const iniciar = (dep) => {
    if (D) return; D = dep; if (window.LVAlunoPlano) LVAlunoPlano.iniciar(dep);
    if (OFICIAL) { // planos em programs; só confere a resposta do banco antes de dizer que salvou
      const P = dep.ProgDB, salva = P.save, tira = P.remove, T = "/rest/v1/programs";
      P.save = async (p) => { if (!ehPlano(p)) return salva.call(P, p); try { const { data:s } = await D.supa.auth.getSession(), dono = s && s.session && s.session.user && s.session.user.id; if (!dono) return false;
        const r = await fetch(D.SUPA_URL + T, { method:"POST", headers:{ ...(await D.authHeadersFn()), "Prefer":"resolution=merge-duplicates" }, body:JSON.stringify({ id:p.id, owner_id:dono, student_id:p.studentId, data:p, updated_at:new Date().toISOString() }) }); return r.ok; } catch (e) { return false; } };
      P.remove = async (id) => { if (!dep.LS.get("longevus_programs", []).some((p) => p.id === id && ehPlano(p))) return tira.call(P, id); try { const r = await fetch(D.SUPA_URL + T + "?id=eq." + encodeURIComponent(id), { method:"DELETE", headers: await D.authHeadersFn() }); return r.ok; } catch (e) { return false; } };
      return; }
    const { ProgDB, LS } = dep, o = { load:ProgDB.load, save:ProgDB.save, remove:ProgDB.remove, get:LS.get, set:LS.set }, K = "longevus_programs";
    LS.get = (k, d) => k !== K ? o.get(k, d) : [...(o.get(k, d) || []).filter((p) => !ehPlano(p)), ...local.get()];
    LS.set = (k, v) => { if (k !== K) return o.set(k, v); o.set(k, (v || []).filter((p) => !ehPlano(p))); local.set((v || []).filter(ehPlano)); };
    ProgDB.load = async () => { const [a, b] = await Promise.all([o.load.call(ProgDB), Store.load()]); return a === null ? null : [...a.filter((p) => !ehPlano(p)), ...(b === null ? local.get() : b)]; };
    ProgDB.save = (p) => ehPlano(p) ? Store.save(p) : o.save.call(ProgDB, p);
    ProgDB.remove = (id) => local.get().some((p) => p.id === id) ? Store.remove(id) : o.remove.call(ProgDB, id);
  };

  // ═══ 3. TELAS ══════════════════════════════════════════════════════════════
  const { useState, useEffect } = React;
  const C = { forca:"#9A3412", forcaBg:"#FFF1EA", aer:"#075985", aerBg:"#E0F2FE", btn:"#C84300", tx:"#0f172a", sub:"#475569", bd:"#e2e8f0" };
  const DIAS = ["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"], DIAS_L = ["segunda","terça","quarta","quinta","sexta","sábado","domingo"];
  const Caixa = ({ children, style }) => <div style={{ background:"#fff", border:"1px solid " + C.bd, borderRadius:14, padding:"14px 16px", marginBottom:12, ...style }}>{children}</div>;
  const Rot = ({ children }) => <div style={{ fontSize:13, fontWeight:700, color:C.sub, marginBottom:8 }}>{children}</div>;
  const Chip = ({ on, onClick, children, cor, style }) => <button type="button" aria-pressed={!!on} onClick={onClick} style={{ minHeight:44, padding:"6px 12px", borderRadius:10, border:"1.5px solid " + (on ? (cor || C.btn) : "#cbd5e1"), background: on ? (cor === C.aer ? C.aerBg : C.forcaBg) : "#fff", color: on ? (cor || C.forca) : "#334155", fontFamily:"inherit", fontSize:13, fontWeight:700, cursor:"pointer", ...style }}>{children}</button>;
  const Grupo = ({ t, ops, v, set, multi, cols, cor, min }) => <div style={{ marginBottom:18 }}>{t && <Rot>{t}</Rot>}<div style={cols ? { display:"grid", gridTemplateColumns:"repeat(" + cols + ", minmax(0, 1fr))", gap:8 } : { display:"flex", flexWrap:"wrap", gap:8 }}>
    {ops.map(([id, n]) => { const on = multi ? v.includes(id) : v === id; return <Chip key={id} on={on} cor={cor} style={cols ? { padding:"6px 4px" } : null} onClick={() => { if (!multi) return set(id); const r = on ? v.filter((x) => x !== id) : [...v, id]; if (r.length >= (min === undefined ? 1 : min)) set(r); }}>{n}</Chip>; })}</div></div>;
  const Linha = ({ a, b }) => <div style={{ display:"flex", justifyContent:"space-between", gap:12, padding:"9px 0", borderBottom:"1px solid #f1f5f9", fontSize:14 }}><span style={{ color:C.sub }}>{a}</span><span style={{ fontWeight:700, textAlign:"right" }}>{b}</span></div>;
  const Botao = ({ children, sec, ...p }) => <button type="button" {...p} style={{ minHeight:48, borderRadius:12, border: sec ? "1.5px solid #cbd5e1" : "none", background: sec ? "#fff" : C.btn, color: sec ? C.tx : "#fff", fontFamily:"inherit", fontSize:15, fontWeight:800, cursor: p.disabled ? "not-allowed" : "pointer", opacity: p.disabled ? 0.5 : 1, padding:"0 14px", flex: sec ? 1 : 2, width:"100%", ...(p.style || {}) }}>{children}</button>;
  const Passinho = ({ v, set, min, max, passo, un, rot }) => <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:10, padding:"6px 0" }}><span style={{ fontSize:14, color:C.sub }}>{rot}</span><span style={{ display:"flex", alignItems:"center", gap:8 }}>
    <button type="button" aria-label={"Diminuir " + rot} onClick={() => set(Math.max(min, v - passo))} style={bt}>−</button><b style={{ minWidth:64, textAlign:"center", fontSize:15 }}>{v} {un}</b><button type="button" aria-label={"Aumentar " + rot} onClick={() => set(Math.min(max, v + passo))} style={bt}>+</button></span></div>;
  const bt = { width:44, height:44, borderRadius:10, border:"1.5px solid #cbd5e1", background:"#fff", fontSize:20, fontWeight:700, color:C.tx, cursor:"pointer", fontFamily:"inherit" };
  const isoLocal = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const proxSegunda = () => { const d = new Date(); d.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); return isoLocal(d); };
  const maisDias = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return isoLocal(d); };
  const br = (iso) => iso ? iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4) : "";
  const juntar = (a) => a.length > 1 ? a.slice(0, -1).join(", ") + " e " + a[a.length - 1] : String(a[0]);

  const Grafico = ({ vals, cal, cor, claro, fmt, sel, onSel }) => { const mx = Math.max(1, ...vals); return <div>
    <div style={{ display:"flex", alignItems:"flex-end", gap: vals.length > 16 ? 2 : 4, height:96 }}>{vals.map((v, i) => { const t = cal[i].tipo; return <button key={i} type="button" onClick={() => onSel && onSel(i + 1)} aria-label={"Semana " + (i + 1) + ": " + fmt(v)} style={{ flex:1, minWidth:0, height:"100%", padding:0, border:"none", background:"transparent", cursor: onSel ? "pointer" : "default", display:"flex", flexDirection:"column", justifyContent:"flex-end", alignItems:"stretch" }}>
      <span style={{ display:"block", height:Math.max(3, Math.round(v / mx * 88)), borderRadius:"4px 4px 0 0", background: t === "leve" ? "#cbd5e1" : t === "forte" ? cor : claro, outline: sel === i + 1 ? "2px solid " + C.tx : "none" }}/></button>; })}</div>
    <div style={{ display:"flex", justifyContent:"space-between", fontSize:12, color:C.sub, marginTop:5 }}><span>sem. 1</span><span>sem. {vals.length}</span></div></div>; };
  const Legenda = ({ cor, claro }) => <div style={{ display:"flex", gap:12, flexWrap:"wrap", fontSize:12, color:C.sub, marginTop:6 }}>{[["ordinário", claro],["choque", cor],["recuperativo", "#cbd5e1"]].map(([n, c]) => <span key={n} style={{ display:"flex", alignItems:"center", gap:5 }}><span style={{ width:10, height:10, borderRadius:3, background:c }}/>{n}</span>)}</div>;
  const Curva = ({ mod }) => { const cal = calendario(12); const I = cal.map((s) => { const p = (s.w - 1) / 11; const lv = s.tipo === "leve" ? 14 : 0; return mod === "lin" ? 38 + p * 46 - lv : mod === "ond" ? 40 + p * 14 + [0,14,28,2][s.j] : 36 + [0,18,36][s.f] + [0,6,14,-8][s.j]; });
    const pt = (a) => a.map((v, i) => ((i + 0.5) / 12 * 100).toFixed(1) + "," + (100 - v).toFixed(1)).join(" ");
    return <svg width="96" height="56" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{ flexShrink:0 }}><polyline points={pt(I.map((v, i) => (cal[i].tipo === "leve" ? 34 : 112 - v * 0.9)))} fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="4 3" vectorEffect="non-scaling-stroke"/><polyline points={pt(I)} fill="none" stroke="#FF5603" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/></svg>; };

  // Lê a avaliação como o painel grava: functional, physical e anamnese.
  const lerAvaliacao = (av) => {
    if (!av) return { quedas:false, pontos:[], dor:"", cond:"" };
    const fr = av.functional || av.funcRisk || {}, ph = av.physical || av.phys || {}, an = av.anamnese || {}, tug = parseFloat(ph.tug), pontos = [];
    if (fr.falls) pontos.push("queda nos últimos 12 meses"); if (fr.balance) pontos.push("limitação de equilíbrio"); if (tug > 13.5) pontos.push("TUG de " + String(tug).replace(".", ",") + " s"); if (fr.physlim) pontos.push("limitação física");
    return { quedas:!!(fr.falls || fr.balance || tug > 13.5), pontos, dor:String(an.painLocation || "").trim(), cond:String(an.pathologies || "").trim() };
  };
  const MEDIDAS = [["sppbChair","Sentar e levantar 5 vezes","s",-1],["tug","TUG (levantar e andar)","s",-1],["grip","Força da mão","kg",1],["march","Marcha de 2 min","passos",1],["sitreach","Flexibilidade","cm",1]];
  const SEMANA_PADRAO = { 1:["FA","","","","","",""], 2:["FA","","","FA","","",""], 3:["FA","","FA","","FA","",""], 4:["F","A","F","","FA","",""], 5:["F","A","F","A","FA","",""], 6:["F","A","F","A","F","A",""] };
  const TIPOS = [["musc","Musculação"],["func","Funcional"],["equi","Equilíbrio e core"],["pot","Potência"],["mob","Mobilidade"]];
  const EQUIPS = [["maq","Máquinas"],["hal","Halteres"],["bar","Barra"],["ela","Elásticos"]];
  const indexar = (bib) => { const r = {}; (D.EXERCISES || []).forEach((e) => { r[e.id] = { ...e, nome:e.nome || e.name }; }); (bib || []).forEach((e) => { r[e.id] = e; }); return r; };

  // Ícones simples de traço, um por opção.
  const ICO = { saude:"M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20zM7 11.5h2.5l1.2-2.3 2 4.3 1.3-2H17", quedas:"M12 3l8 3v6c0 5-3.6 8-8 9-4.4-1-8-4-8-9V6zM8.5 12l2.5 2.5 4.5-5", massa:"M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12", emag:"M12 3c1 3.5 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2 .8-3.3 2-4.5.3 1.7 1 2.4 1.8 2.6C10.5 8.5 10.5 5.500 12 3z", forca:"M2 12h20M5 8v8M8 5v14M16 5v14M19 8v8", cond:"M3 12h4l2.5-7 5 14 2.5-7h4", prova:"M6 21V4M6 4h11l-2 4 2 4H6", clin:"M9.5 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500z", FA:"M2 8h9M4 5.500v5M9 5.500v5M13 18h2l1.500-4 3 7L21 17h1",
    musc:"M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12", func:"M9 8.500a3 3 0 1 1 6 0M8 8.500h8l2 5a6 6 0 0 1-2 7H8a6 6 0 0 1-2-7z", equi:"M12 4.500a2 2 0 1 0 .01 0M12 8.500v6M7 11h10M4 17h16M9 21l3-4 3 4", pot:"M13 3L5 14h6l-1 7 8-11h-6z", mob:"M4 12a8 8 0 0 1 14-5.300M20 12a8 8 0 0 1-14 5.300M18 3v4h-4M6 21v-4h4",
    maq:"M6 3h12v18H6zM9 7h6M9 10.500h6M9 14h6M12 14v4", hal:"M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12", bar:"M2 12h20M5 8v8M8 5v14M16 5v14M19 8v8", ela:"M5 8c0-4 14-4 14 0s-14 4-14 8 14 4 14 0",
    caminhada:"M3 16v-5l4 1 3 3 7 1.500c2.500.5 4 1.500 4 3.500H3zM10 15l1.500-1.500M13 15.700l1.200-1.400", esteira:"M3 19h15M18 19l3-12h-4M11 5a1.500 1.500 0 1 0 .01 0M11 8l-2 4 3 2-1 4M9 12l-3 4", corrida:"M14 4.500a1.700 1.700 0 1 0 .01 0M13 8l-3.500 4.500L13 15v5M9.500 12.500L6 17.500H3M13 8l-4-.5-2.500 2.500M13 8l2.500 3.500H19", bike:"M6 18a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M18 18a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M6 14.500l4-7h5l3 7M10 7.500l3.500 7H6M8 7.500h3", eliptico:"M5 20h14M8 20l2-13M16 20l-4-9 4-3M10 7h4M12 4a1 1 0 1 0 .01 0", natacao:"M3 15c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0M3 19c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0M16.500 7.500a1.800 1.800 0 1 0 .01 0M6 12l6-4.500 3 3.500" };
  const Tijolos = ({ ops, v, onTap, um, alto, cor, corDe }) => <div style={{ display:"grid", gridTemplateColumns: um ? "1fr" : "repeat(2, minmax(0, 1fr))", gap:8 }}>{ops.map(([id, n, ic]) => { const on = v.includes(id), k = (corDe && corDe(id)) || cor || C.btn, az = k === C.aer; return <button key={id} type="button" aria-pressed={on} onClick={() => onTap(id)} style={{ display:"flex", flexDirection: alto ? "column" : "row", alignItems: alto ? "flex-start" : "center", gap: alto ? 7 : 9, minHeight:58, textAlign:"left", border:"2px solid " + (on ? k : C.bd), background: on ? (az ? C.aerBg : C.forcaBg) : "#fff", color: on ? (az ? C.aer : C.forca) : C.tx, borderRadius:14, padding:"8px 10px", fontFamily:"inherit", cursor:"pointer" }}><span style={{ width:34, height:34, borderRadius:11, background: on ? k : "#F1F5F9", color: on ? "#fff" : C.sub, display:"grid", placeItems:"center", flexShrink:0 }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICO[ic]}/></svg></span><b style={{ flex: alto ? "none" : 1, minWidth:0, fontSize:14, lineHeight:1.2 }}>{n}</b></button>; })}</div>;
  const Nota = ({ children }) => <p style={{ margin:"10px 0 0", fontSize:13.5, lineHeight:1.45, color:C.sub }}>{children}</p>;
  const Mais = ({ t, children, aberto }) => { const [on, setOn] = useState(!!aberto); return <div style={{ marginTop:8 }}><button type="button" aria-expanded={on} onClick={() => setOn(!on)} style={{ minHeight:44, border:"none", background:"none", padding:0, color:C.forca, fontFamily:"inherit", fontSize:14, fontWeight:800, cursor:"pointer" }}>{on ? "− " : "+ "}{t}</button>{on && <div style={{ paddingTop:6 }}>{children}</div>}</div>; };
  // O plano no topo: barras de volume por semana, e a linha de intensidade depois que o modelo é escolhido.
  const Desenho = ({ plano, temF, temA, cor, linha, foco }) => {
    const P = plano.periodizacao, cal = P.calendario, n = cal.length, vF = temF || !cor ? cal.map((s) => seriesSemana(plano, s.w)) : null, sa = temA && plano.aerobio ? somaAer(plano) : null, vA = cor ? sa && sa.v : cal.map(() => 1);
    const esfA = (w) => Math.max(0, ...((plano.aerobio && plano.aerobio.semanas[w]) || []).flatMap((x) => x.partes.filter((y) => y.papel === "principal").map((y) => Math.max(0, ...String(y.esf || "").split(/\D+/).filter(Boolean).map(Number)))));
    const media = (a) => a.reduce((x, y) => x + y, 0) / a.length, seq = [...new Set(plano.divisao.sequencia || [])];
    const bruto = cal.map((s) => seq.length ? media(seq.map((_, i) => { const r = forcaSemana(P, s, i); return -r.idx - parseFloat(r.reserva) * 0.5; })) : esfA(s.w)), mi = Math.min(...bruto), mx = Math.max(...bruto), pt = bruto.map((x, i) => ((i + 0.5) / n * 100).toFixed(1) + "," + (90 - (mx > mi ? (x - mi) / (mx - mi) : 0.5) * 78).toFixed(1)).join(" ");
    const faixa = (nome, vals, h, c, tom) => { const m = Math.max(1, ...vals); return <div style={{ display:"flex", alignItems:"flex-end", gap:8 }}><span style={{ width:52, flexShrink:0, fontSize:12.5, fontWeight:700, color:tom }}>{nome}</span><div style={{ flex:1, minWidth:0, position:"relative", height:h, display:"flex", alignItems:"flex-end", gap: n > 16 ? 2 : 4 }}>{vals.map((v, i) => <span key={i} style={{ flex:1, minWidth:0, height: cor ? Math.max(8, v / m * 100) + "%" : "45%", borderRadius:"3px 3px 0 0", transition:"height .3s", opacity: foco && !foco(i + 1) ? 0.3 : 1, background: !cor ? "#334155" : cal[i].tipo === "leve" ? "#94A3B8" : cal[i].tipo === "forte" ? c[1] : c[0] }}/>)}{linha && cor && (nome === "Força" || !vF) && <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{ position:"absolute", inset:0, width:"100%", height:"100%" }}><polyline points={pt} fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/></svg>}</div></div>; };
    return <div role="img" aria-label={cor ? "Desenho do plano, " + n + " semanas" : "O plano ainda não foi desenhado"} style={{ display:"flex", flexDirection:"column", gap:7, marginTop:10 }}>{vF && vF.length > 0 && (!cor || seq.length > 0) && faixa("Força", vF, 42, ["#FDBA8C","#EA580C"], "#FDBA8C")}{vA && faixa("Aeróbio", vA, vF && (!cor || seq.length) ? 28 : 42, ["#A5D8F3","#0284C7"], "#A5D8F3")}<div style={{ display:"flex", justifyContent:"space-between", fontSize:11.5, color:"#CBD5E1", paddingLeft:60 }}><span>sem. 1</span>{linha && cor && <span>linha: intensidade</span>}<span>sem. {n}</span></div></div>; };

  const Assistente = ({ students, assessments, programs, setPrograms, bibCustom, nav, prefillStudentId, cicloDe }) => {
    const CI = cicloDe || null; // { ano, i, base, mudar }: montando um ciclo de um plano longo
    const [ab, setAb] = useState(CI ? "obj" : "aluno"), [feitos, setFeitos] = useState([]), [salvando, setSalvando] = useState(false), [erro, setErro] = useState("");
    const [pats, setPats] = useState(null), [exPat, setExPat] = useState([]);
    const [f, setF] = useState(() => { const o = OBJETIVOS[0]; return { sid:prefillStudentId || "", nivel:"iniciante", freq:3, equip:["maq","hal","ela"], objetivo:o.id, comp:o.comp, tipos:o.tipos, aer:[...o.aer], aerModo:"misto", enfase:"nenhuma", metodos:false, sem:o.sem, inicio:proxSegunda(), modelo:o.mod, ritmo:"semana", aerMesmo:true, dias:[...SEMANA_PADRAO[3]], modDia:{}, div:"corpo", tempo:20, corre:"zero", ondeCorre:"rua", ritmoCorrida:7.5, nadaHoje:200, piscina:25, estilos:["Crawl","Costas"], acessorios:["Prancha","Pull buoy"], titulo:"", patologiaId:"", longo:false, meses:52, ciclos:null, ...(CI ? { ...CI.base, aerModo:(CI.base.aer || o.aer).length > 1 ? "misto" : "um" } : {}) }; });
    const set = (x) => setF((a) => ({ ...a, ...x }));
    const al = students.find((s) => s.id === f.sid), idade = al && al.dob ? parseInt(D.calcAge(al.dob), 10) : null, faixa = faixaIdade(idade);
    const av = (assessments || []).filter((a) => a.studentId === f.sid).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0];
    const leitura = lerAvaliacao(av), quedas = leitura.quedas;
    const anteriores = programs.filter((p) => p.studentId === f.sid && !ehAno(p)).length;
    const obj = OBJETIVOS.find((o) => o.id === f.objetivo);
    const temF = f.comp !== "A", temA = f.comp !== "F";
    const dias = f.dias.map((d) => !d ? "" : f.comp === "FA" ? d : f.comp);
    const nF = dias.filter((d) => d.includes("F")).length, nA = dias.filter((d) => d.includes("A")).length;
    const semPuxar = !f.equip.some((e) => ["maq","hal","ela"].includes(e));
    const divs = divisoes(Math.max(1, nF), semPuxar), div = divs.find((d) => d.id === f.div) || divs[0];
    const ciclos = f.ciclos || ciclosDoAno(f.objetivo, f.meses), longo = f.longo && !CI, N1 = longo ? ciclos[0].sem : f.sem;
    const cal = CI && CI.transicao ? calendarioTransicao(N1) : calendario(N1), fases = blocosDeFase(cal);
    const sessoes = (() => { let k = 0; return dias.map((d, i) => d.includes("A") ? { id:"a" + i, dia:i, mod: f.aer.includes(f.modDia[i]) ? f.modDia[i] : f.aer[(k++) % f.aer.length], junto:d === "FA", tempo: d === "FA" ? Math.min(25, f.tempo) : f.tempo } : null).filter(Boolean); })();
    const objP = longo ? ciclos[0].objetivo : f.objetivo;
    const P = { v:1, objetivo:objP, componentes:f.comp, nivel:f.nivel, faixa, idade, quedas, tipos:f.tipos, equip:f.equip, enfase:f.enfase, metodos:f.metodos, modelo:f.modelo, ritmo:f.ritmo, modeloAer: f.aerMesmo ? f.modelo : (f.modelo === "lin" ? "ond" : "lin"), dias, divisao:div.id, corre:f.corre, ondeCorre:f.ondeCorre, ritmoCorrida:f.ritmoCorrida, nadaHoje:f.nadaHoje, piscina:f.piscina, estilos:f.estilos, acessorios:f.acessorios, patologiaId: objP === "clin" ? f.patologiaId || null : null, calendario:cal, ...(CI ? { continua:!!f.continua, giro:f.giro || 0, transicao:!!CI.transicao, ...(f.corridaIni != null ? { corridaIni:f.corridaIni } : {}) } : {}) };
    const escolherObj = (id) => { const o0 = OBJETIVOS.find((x) => x.id === id), c1 = f.longo && !CI ? ciclosDoAno(id, f.meses)[0] : null, o = c1 ? { ...o0, mod:c1.modelo, tipos:c1.tipos } : o0; set({ objetivo:id, sem:o.sem, modelo:o.mod, ritmo: o.mod === "mis" ? "sessao" : "semana", tipos: quedas && !o.tipos.includes("equi") ? [...o.tipos, "equi"] : o.tipos, ...(CI ? {} : { aer:[...o.aer], aerModo:o.aer.length > 1 ? "misto" : "um", modDia:{} }), ...(CI ? { sem:f.sem } : { ciclos:null }) }); };
    const usarLongo = (v) => { const c = ciclosDoAno(f.objetivo, f.meses)[0]; set(v ? { longo:true, ciclos:null, modelo:c.modelo, ritmo: c.modelo === "mis" ? "sessao" : "semana", tipos: quedas && !c.tipos.includes("equi") ? [...c.tipos, "equi"] : c.tipos } : { longo:false, modelo:obj.mod, ritmo: obj.mod === "mis" ? "sessao" : "semana" }); };
    const sugMod = longo ? ciclos[0].modelo : CI ? CI.sugestao : obj.mod;
    useEffect(() => { if (quedas && !f.tipos.includes("equi")) set({ tipos:[...f.tipos, "equi"] }); }, [f.sid]);
    useEffect(() => { if (f.objetivo === "clin" && pats === null) D.fetchPatologias().then((r) => setPats(r || [])); }, [f.objetivo]);
    useEffect(() => { let vivo = true; setExPat([]); if (f.objetivo === "clin" && f.patologiaId) D.fetchExerciciosPatologia(f.patologiaId).then((r) => { if (vivo) setExPat(r || []); }); return () => { vivo = false; }; }, [f.patologiaId, f.objetivo]);

    const gerar = () => {
      const bib = indexar(bibCustom); let clinica = null;
      if (objP === "clin" && exPat.length) {
        const porNome = {}; Object.values(bib).forEach((e) => { porNome[(e.nome || "").trim().toLowerCase()] = e; });
        const lista = exPat.filter((x) => x.papel !== "Contraindicado").map((x) => ({ x, e: porNome[(x.exercicio_nome_temp || "").trim().toLowerCase()] })).filter((r) => r.e && (r.e.foto || r.e.video) && (f.equip.includes("maq") || r.e.grupo !== "Academia"));
        if (lista.length) clinica = (pos, s) => { const alvo = ["Inicial","Intermediaria","Avancada","Avancada"][s.f]; const ord = [...lista.filter((r) => r.x.fase_recomendada === alvo), ...lista.filter((r) => r.x.fase_recomendada !== alvo && !(s.f === 0 && r.x.fase_recomendada === "Avancada"))]; const n = Math.min(6, ord.length), ini = (pos * n) % ord.length; return Array.from({ length:n }, (_, i) => ord[(ini + i) % ord.length]).map((r) => ({ id:r.e.id, obs:r.x.observacao_tecnica || "" })); };
      }
      const g = temF && nF ? gerarForca(P, div.seq, cal, bib, clinica, D.aplicarMetodosAuto) : { prescricao:{}, blocos:[] };
      const seq = temF && nF ? div.seq : [], nomes = {}; [...new Set(seq)].forEach((k) => { nomes[k] = NOMES_TREINO[k] || k; });
      return { id:D.uid(), studentId:f.sid, titulo:(f.titulo || "").trim() || (CI ? CI.nome : longo ? ciclos[0].nome : obj.nome), semanas:N1, freq:seq.length, divisao:{ modelo:"periodizacao_" + div.id, label:div.nome + (seq.length ? " (" + seq.length + "×)" : ""), desc:[...new Set(seq)].map((k) => nomes[k]).join(", "), sequencia:seq }, nomesTreinos:nomes, obs:"", prescricao:g.prescricao, blocosConfig:g.blocos, criadoEm:isoLocal(new Date()), dataInicio:f.inicio, assessmentRef:(av && av.id) || null, origem:"periodizacao", patologiaId:P.patologiaId, local: f.equip.includes("maq") ? "academia" : "casa", enfase: f.enfase === "nenhuma" ? null : f.enfase, ciclo:anteriores + 1, variante:1, ocultoAluno:true, cardio:null, componentes:{ musculacao:seq.length > 0, cardio:temA && nA > 0 }, periodizacao:P, aerobio: temA && nA ? { v:1, sessoes, semanas:gerarAerobio(P, sessoes, cal) } : null };
    };
    const bibIdx = React.useMemo(() => indexar(bibCustom), [bibCustom]);
    const previa = React.useMemo(gerar, [JSON.stringify(f), exPat, bibCustom, quedas, idade]); // o gráfico do topo usa o plano de verdade
    const salvar = async () => {
      setSalvando(true); setErro(""); let p = previa, a = null;
      if (longo) { const id = D.uid(); p = { ...p, titulo:ciclos[0].nome, periodizacao:{ ...p.periodizacao, anoId:id, pausas:[] } }; a = { id, studentId:f.sid, titulo:(f.titulo || "").trim() || obj.nome + ", plano de " + ({ 26:6, 39:9, 52:12 })[f.meses] + " meses", semanas:ciclos.reduce((x, c) => x + c.sem, 0), freq:p.freq, divisao:{ label:(ciclos.length - 1) + " ciclos e transição", sequencia:[] }, prescricao:{}, criadoEm:p.criadoEm, dataInicio:f.inicio, origem:"periodizacao", ocultoAluno:true, cardio:null, componentes:p.componentes, aerobio: p.aerobio ? { sessoes:[], semanas:{} } : null, anual:{ v:1, objetivo:f.objetivo, inicio:f.inicio, alunoVe:true, ciclos:ciclos.map((c, i) => i ? c : { ...c, planoId:p.id, modelo:f.modelo, tipos:f.tipos }) } }; }
      if (CI) { const pAnt = CI.i > 0 && programs.find((x) => x.id === CI.ciclos[CI.i - 1].planoId); p = { ...p, ocultoAluno: !pAnt || pAnt.ocultoAluno !== false, periodizacao:{ ...p.periodizacao, anoId:CI.ano.id, pausas:CI.ciclos[CI.i].pausas || [] } }; const atual = programs.find((x) => x.id === CI.ano.id) || CI.ano; a = { ...atual, semanas:linhaDoAno(CI.ciclos).pop().fim + 1, anual:{ ...atual.anual, ciclos:CI.ciclos.map((c, i) => i === CI.i ? { ...c, planoId:p.id, sem:N1, objetivo:f.objetivo, modelo:f.modelo, tipos:f.tipos } : c) } }; }
      let ok = await D.ProgDB.save(p); if (ok && a) { ok = await D.ProgDB.save(a); if (!ok) { if (OFICIAL) await fetch(D.SUPA_URL + "/rest/v1/programs?id=eq." + encodeURIComponent(p.id), { method:"DELETE", headers: await D.authHeadersFn() }).catch(() => {}); else await Store.remove(p.id); } }
      setSalvando(false); if (!ok) return setErro("Não consegui salvar agora. Confira a internet e toque de novo.");
      guardar(setPrograms, programs, a ? [p, a] : [p]); nav("ver", { id:p.id });
    };
    // Perguntas na ordem. Equipamento só existe com força; modalidade e ponto de partida, só com aeróbio.
    const etapas = [...(CI ? [] : ["aluno"]), "obj", "comp", ...(temF ? ["tf", ...(f.objetivo === "clin" ? [] : ["eq"])] : []), ...(temA ? ["ae","ini"] : []), ...(CI ? [] : ["sem"]), "mod", "semana"];
    const aerOk = f.aerModo === "um" ? f.aer.length === 1 : f.aer.length > 1;
    const vale = { aluno:!!f.sid, obj:f.objetivo !== "clin" || !!f.patologiaId, comp:true, tf:f.objetivo === "clin" ? exPat.length > 0 : f.tipos.length > 0, eq:true, ae:aerOk, ini:true, sem:!!f.inicio, mod:true, semana:(!temF || nF > 0) && (!temA || nA > 0) };
    const ok = (k) => feitos.includes(k) && vale[k], tudo = etapas.every(ok), topoRef = React.useRef(null), abRef = React.useRef(null), primeira = React.useRef(true);
    useEffect(() => { if (primeira.current) { primeira.current = false; return; } const e = abRef.current; if (e) window.scrollTo({ top:Math.max(0, e.getBoundingClientRect().top + window.scrollY - (topoRef.current ? topoRef.current.offsetHeight : 0) - 70), behavior: window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [ab]);
    const avancar = () => { const fs = feitos.includes(ab) ? feitos : [...feitos, ab]; setFeitos(fs); setAb(etapas.find((k) => !(fs.includes(k) && vale[k])) || "fim"); };
    // Trocar o objetivo ou o que entra refaz as sugestões: as respostas que dependem disso voltam a ser perguntadas.
    const refazer = (ks) => setFeitos((a) => a.filter((k) => !ks.includes(k)));
    const juntaMin = (l) => juntar(l.map((x, i) => i ? x.toLowerCase() : x));
    const semDia = temA ? f.aer.filter((m) => !sessoes.some((x) => x.mod === m)) : [];
    const PERG = { aluno:["Aluno","Quem vai treinar?"], obj:["Objetivo","Qual é o objetivo?"], comp:["O que entra","O que o plano vai ter?"], tf:["Força","Que tipo de força?"], eq:["Equipamento","Com que equipamento?"], ae:["Aeróbio","Qual aeróbio?"], ini:["Ponto de partida","Qual é o ponto de partida?"], sem:["Tempo","Quanto tempo?"], mod:["Evolução","Como a carga evolui?"], semana:["Semana","Como fica a semana?"] };
    const resposta = { aluno:((al && al.name) || "").trim() + ", " + ({ iniciante:"iniciante", intermediario:"intermediário", avancado:"avançado" })[f.nivel], obj:obj.nome, comp:({ FA:"Força e aeróbio", F:"Só força", A:"Só aeróbio" })[f.comp], tf:f.objetivo === "clin" ? "Exercícios da condição" : juntaMin(TIPOS.filter((x) => f.tipos.includes(x[0])).map((x) => x[1])) + (f.enfase !== "nenhuma" ? ", ênfase em " + f.enfase : ""), eq:f.equip.length ? juntaMin(EQUIPS.filter((x) => f.equip.includes(x[0])).map((x) => x[1])) : "Só peso do corpo",
      ae:f.aer.length ? (f.aerModo === "um" ? "Só " + AER[f.aer[0]].nome.toLowerCase() : "Misto: " + juntar(f.aer.map((m) => AER[m].nome.toLowerCase()))) : "Escolher", ini:[f.aer.some((m) => !["corrida","natacao"].includes(m)) ? f.tempo + " min" : "", f.aer.includes("corrida") ? "corrida: " + ({ zero:"ainda não corre", dez:"5 a 10 min", vinte:"15 a 20 min", trinta:"30 min ou mais" })[f.corre] : "", f.aer.includes("natacao") ? "nado " + f.estilos[0].toLowerCase() : ""].filter(Boolean).join(", "), sem:longo ? linhaDoAno(ciclos).pop().fim + 1 + " semanas em ciclos" : f.sem + " semanas", mod:MODELOS[f.modelo].nome, semana:[temF ? nF + " de força" : "", temA ? nA + " de aeróbio" : ""].filter(Boolean).join(" e ") };
    const alternar = (i, q) => { const n = [...dias], tF = n[i].includes("F"), tA = n[i].includes("A"), a = q === "F" ? !tF : tF, b = q === "A" ? !tA : tA; n[i] = (a ? "F" : "") + (b ? "A" : ""); set({ dias:n, modDia:Object.fromEntries(sessoes.map((x) => [x.dia, x.mod])) }); };

    const corpo = {
      aluno:() => <div><select aria-label="Aluno" value={f.sid} onChange={(e) => set({ sid:e.target.value })} style={{ width:"100%", minHeight:50, padding:"0 12px", borderRadius:12, border:"1.5px solid #cbd5e1", background:"#fff", fontSize:16, fontWeight:700, marginBottom:12 }}><option value="">Escolha o aluno</option>{[...students].sort((a, b) => (a.name || "").localeCompare(b.name || "")).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        {al && <div style={{ marginBottom:14 }}><p style={{ margin:"0 0 8px", fontSize:14, color:C.sub }}>{[idade ? idade + " anos" : "Sem data de nascimento", av ? "avaliação em " + br(av.date) : "sem avaliação", (anteriores + 1) + "ª periodização"].join(", ")}</p><div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>{[...leitura.pontos.map((x) => x.charAt(0).toUpperCase() + x.slice(1)), leitura.dor ? "Dor: " + leitura.dor : "", ...(leitura.cond ? [leitura.cond] : []), faixa === "55_mais" ? "55+, mais reserva e aquecimento" : idade && faixa === "40_54" ? "40 a 54, mais aquecimento" : ""].filter(Boolean).map((x) => <span key={x} style={{ background:"#FEF3C7", color:"#78350F", borderRadius:9, padding:"6px 10px", fontSize:13, lineHeight:1.35, fontWeight:700 }}>{x}</span>)}</div>{(leitura.dor || leitura.cond || leitura.pontos.includes("limitação física")) && <p style={{ margin:"9px 0 0", fontSize:13, lineHeight:1.45, color:C.sub }}>O app ainda não troca exercícios por causa de dor ou condição. Confira a lista depois.</p>}</div>}
        <Grupo t="Nível de treino" cols={3} ops={[["iniciante","Iniciante"],["intermediario","Intermediário"],["avancado","Avançado"]]} v={f.nivel} set={(v) => set({ nivel:v })}/></div>,
      obj:() => <div><Tijolos alto ops={OBJETIVOS.map((o) => [o.id, o.nome, o.id])} v={[f.objetivo]} onTap={(id) => { if (id !== f.objetivo) refazer(["tf","eq","ae","ini","sem","mod","semana"]); escolherObj(id); }}/>
        {f.objetivo === "clin" && <div style={{ marginTop:12 }}><Rot>Condição</Rot><select aria-label="Condição" value={f.patologiaId} onChange={(e) => set({ patologiaId:e.target.value })} style={{ width:"100%", minHeight:48, padding:"0 12px", borderRadius:12, border:"1.5px solid #cbd5e1", background:"#fff", fontSize:15 }}><option value="">{pats === null ? "Carregando..." : "Escolha a condição"}</option>{(pats || []).map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></div>}<Nota>O objetivo já sugere tempo, modelo e tipos de treino.</Nota></div>,
      comp:() => <div><Tijolos um ops={[["FA","Força e aeróbio","FA"],["F","Só força","massa"],["A","Só aeróbio","cond"]]} v={[f.comp]} corDe={(id) => id === "A" ? C.aer : null} onTap={(v) => { if (v !== f.comp) { refazer(["tf","eq","ae","ini","mod","semana"]); set({ comp:v, dias:[...SEMANA_PADRAO[f.freq]], modDia:{} }); } }}/></div>,
      tf:() => f.objetivo === "clin" ? <p style={{ margin:0, fontSize:15, lineHeight:1.5, color:C.sub }}>{exPat.length ? exPat.length + " exercícios cadastrados para essa condição. O app usa os da fase certa em cada etapa." : "Não achei exercícios cadastrados para essa condição. Escolha outra ou use Só aeróbio."}</p> : <div><Tijolos ops={TIPOS.map((x) => [x[0], x[1], x[0]])} v={f.tipos} onTap={(id) => { const r = f.tipos.includes(id) ? f.tipos.filter((x) => x !== id) : [...f.tipos, id]; if (r.length) set({ tipos:r }); }}/>
        <Mais t="Dar ênfase a uma região" aberto={f.enfase !== "nenhuma"}><Grupo cols={4} ops={[["nenhuma","Nenhuma"],["superior","Superior"],["inferior","Inferior"],["core","Core"]]} v={f.enfase} set={(v) => set({ enfase:v })}/></Mais></div>,
      eq:() => <div><Tijolos ops={EQUIPS.map((x) => [x[0], x[1], x[0]])} v={f.equip} onTap={(id) => set({ equip: f.equip.includes(id) ? f.equip.filter((x) => x !== id) : [...f.equip, id] })}/><Nota>{semPuxar ? "Só com peso do corpo, o plano fica sem exercício de puxar para as costas. Um elástico já resolve." : "Peso do corpo sempre entra."}</Nota></div>,
      ae:() => <div><div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8, marginBottom:12 }}>{[["um","Um só","Todas as sessões iguais"],["misto","Misto","Dois ou mais na semana"]].map(([id, n, d]) => { const on = f.aerModo === id; return <button key={id} type="button" aria-pressed={on} onClick={() => { if (on) return; refazer(["ini","semana"]); set(id === "um" ? { aerModo:"um", aer:f.aer.slice(0, 1), modDia:{} } : { aerModo:"misto", modDia:{} }); }} style={{ minHeight:64, textAlign:"left", border:"2px solid " + (on ? C.aer : C.bd), background: on ? C.aerBg : "#fff", color: on ? C.aer : C.tx, borderRadius:14, padding:"9px 12px", fontFamily:"inherit", cursor:"pointer" }}><b style={{ display:"block", fontSize:16 }}>{n}</b><span style={{ fontSize:12.5, lineHeight:1.3, color:C.sub }}>{d}</span></button>; })}</div>
        <Tijolos cor={C.aer} ops={Object.keys(AER).map((k) => [k, k === "esteira" ? "Esteira, andando" : AER[k].nome, k])} v={f.aer} onTap={(id) => { if (f.aerModo === "um" ? f.aer[0] === id : f.aer.length === 1 && f.aer[0] === id) return; refazer(["ini","semana"]); set({ modDia:{}, aer: f.aerModo === "um" ? [id] : f.aer.includes(id) ? f.aer.filter((x) => x !== id) : [...f.aer, id] }); }}/>
        <Nota>{f.aerModo === "um" ? (f.aer.length ? "Só " + AER[f.aer[0]].nome.toLowerCase() + " no plano todo." : "Toque na modalidade.") : f.aer.length > 1 ? "O dia de cada um você escolhe na pergunta da semana." : "Marque pelo menos duas modalidades."}</Nota></div>,
      ini:() => <div>{f.aer.some((m) => !["corrida","natacao"].includes(m)) && <Passinho rot={juntaMin(f.aer.filter((m) => !["corrida","natacao"].includes(m)).map((m) => AER[m].nome)) + ", por sessão"} v={f.tempo} set={(v) => set({ tempo:v })} min={15} max={40} passo={5} un="min"/>}
          {f.aer.includes("corrida") && <div style={{ marginTop:8 }}><Grupo t="Corre sem parar" cols={2} cor={C.aer} ops={[["zero","Ainda não corre"],["dez","Uns 5 a 10 min"],["vinte","Uns 15 a 20 min"],["trinta","30 min ou mais"]]} v={f.corre} set={(v) => set({ corre:v })}/><Grupo t="Onde corre" cols={2} cor={C.aer} ops={[["rua","Rua"],["esteira","Esteira"]]} v={f.ondeCorre} set={(v) => set({ ondeCorre:v })}/><Grupo t="Ritmo confortável por km" cols={4} cor={C.aer} ops={[[6.5,"6min30"],[7,"7min"],[7.5,"7min30"],[8,"8min"]]} v={f.ritmoCorrida} set={(v) => set({ ritmoCorrida:v })}/></div>}
          {f.aer.includes("natacao") && <div style={{ marginTop:8 }}><Grupo t="Nada hoje por sessão" cols={3} cor={C.aer} ops={[[200,"Até 500 m"],[300,"600 a 900 m"],[500,"1.000 m ou mais"]]} v={f.nadaHoje} set={(v) => set({ nadaHoje:v })}/><Grupo t="Piscina" cols={2} cor={C.aer} ops={[[25,"25 m"],[50,"50 m"]]} v={f.piscina} set={(v) => set({ piscina:v })}/><Grupo t="Estilos que nada (o primeiro marcado é o principal)" multi cols={3} cor={C.aer} ops={ESTILOS.map((x) => [x, x])} v={f.estilos} set={(v) => set({ estilos:v })}/><Grupo t="Acessórios que tem" multi min={0} cols={3} cor={C.aer} ops={ACESSORIOS.map((x) => [x, x])} v={f.acessorios} set={(v) => set({ acessorios:v })}/></div>}</div>,
      sem:() => <div><Grupo cols={2} ops={[[false,"Um ciclo"],[true,"Plano longo"]]} v={f.longo} set={(v) => { refazer(["mod"]); usarLongo(v); }}/>
        {longo ? <PassoLongo f={f} set={set} ciclos={ciclos}/> : <div><div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}><button type="button" aria-label="Menos uma semana" onClick={() => set({ sem:Math.max(4, f.sem - 1) })} style={{ ...bt, width:52, height:52, fontSize:26 }}>−</button><div style={{ textAlign:"center" }}><div style={{ fontSize:48, lineHeight:1, fontWeight:800 }}>{f.sem}</div><div style={{ fontSize:14, color:C.sub, marginTop:2 }}>semanas</div></div><button type="button" aria-label="Mais uma semana" onClick={() => set({ sem:Math.min(24, f.sem + 1) })} style={{ ...bt, width:52, height:52, fontSize:26 }}>+</button></div>
        <Grupo cols={6} ops={[4,8,12,16,20,24].map((n) => [n, n])} v={f.sem} set={(v) => set({ sem:v })}/>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"0 0 8px", fontSize:14 }}><label htmlFor="lvp-ini" style={{ color:C.sub }}>Começa em</label><input id="lvp-ini" type="date" value={f.inicio} onChange={(e) => set({ inicio:e.target.value })} style={{ minHeight:44, border:"1.5px solid #cbd5e1", borderRadius:9, padding:"0 8px", fontSize:15, fontWeight:700, background:"#fff" }}/></div>
        <Nota>Para {obj.nome.toLowerCase()}, a sugestão é {obj.sem} semanas.{f.inicio ? " Termina em " + br(maisDias(f.inicio, f.sem * 7 - 1)) + "." : ""} Reavaliação {fases.length > 1 ? "nas semanas " : "na semana "}{juntar(fases.map((x) => x.fim))}.</Nota></div>}</div>,
      mod:() => <div>{Object.keys(MODELOS).map((k) => { const on = f.modelo === k; return <button key={k} type="button" aria-pressed={on} onClick={() => set({ modelo:k, ritmo: k === "mis" ? "sessao" : "semana" })} style={{ width:"100%", textAlign:"left", display:"flex", alignItems:"center", gap:12, border:"2px solid " + (on ? C.btn : C.bd), background: on ? C.forcaBg : "#fff", borderRadius:14, padding:"10px 12px", marginBottom:8, fontFamily:"inherit", color:C.tx, cursor:"pointer" }}><span style={{ flex:1, minWidth:0 }}><b style={{ fontSize:16 }}>{MODELOS[k].nome}</b>{sugMod === k && <span style={{ marginLeft:7, background:C.tx, color:"#fff", borderRadius:7, padding:"3px 7px", fontSize:11.5, fontWeight:700 }}>Sugerida</span>}<span style={{ display:"block", fontSize:13, lineHeight:1.35, color:C.sub, marginTop:2 }}>{MODELOS[k].desc}</span></span><Curva mod={k}/></button>; })}
        <div style={{ display:"flex", gap:18, fontSize:13, color:C.sub, margin:"2px 0 6px" }}><span style={{ display:"flex", alignItems:"center", gap:6 }}><span style={{ width:18, height:3, background:"#FF5603" }}/>Intensidade</span><span style={{ display:"flex", alignItems:"center", gap:6 }}><span style={{ width:18, borderTop:"2px dashed #94a3b8" }}/>Volume</span></div>
        {((f.modelo !== "lin" && temF) || (temF && temA) || (temF && f.nivel !== "iniciante")) && <Mais t="Ajustes finos">
          {f.modelo !== "lin" && temF && <Grupo t="Na força, a variação acontece" cols={2} ops={[["semana","Por semana"],["sessao","Por sessão"]]} v={f.ritmo} set={(v) => set({ ritmo:v })}/>}
          {temF && temA && <Grupo t="No aeróbio, usar" cols={2} cor={C.aer} ops={[[true,"O mesmo modelo"],[false, f.modelo === "lin" ? "Ondulatória" : "Linear"]]} v={f.aerMesmo} set={(v) => set({ aerMesmo:v })}/>}
          {temF && f.nivel !== "iniciante" && <Grupo t="Métodos de intensificação (B7, Tri7, Drop7)" cols={2} ops={[[false,"Não usar"],[true,"Incluir"]]} v={f.metodos} set={(v) => set({ metodos:v })}/>}</Mais>}
        {temA && f.aer.includes("corrida") && f.corre !== "trinta" && <Nota>Para quem ainda não corre 30 minutos, a corrida sempre progride aos poucos, em qualquer modelo.</Nota>}</div>,
      semana:() => <div><Grupo t="Dias por semana" cols={5} ops={[2,3,4,5,6].map((n) => [n, n + "x"])} v={dias.filter(Boolean).length} set={(v) => set({ freq:v, dias:[...SEMANA_PADRAO[v]], modDia:{} })}/>
        {dias.map((d, i) => { const iF = dias.slice(0, i).filter((x) => x.includes("F")).length, se = sessoes.find((x) => x.dia === i), tF = d.includes("F"), pil = { minHeight:44, borderRadius:10, fontFamily:"inherit", fontSize:13, fontWeight:700, cursor:"pointer", padding:"4px 6px", flex:1, minWidth:0 };
          return <div key={i} style={{ display:"flex", alignItems:"center", gap:7, padding:"4px 0", borderTop: i ? "1px solid #f1f5f9" : "none" }}><b style={{ width:34, fontSize:14, flexShrink:0 }}>{DIAS[i]}</b>
            {temF && <button type="button" aria-pressed={tF} aria-label={"Força na " + DIAS_L[i]} onClick={() => alternar(i, "F")} style={{ ...pil, border: tF ? "1.5px solid " + C.btn : "1.5px dashed #cbd5e1", background: tF ? C.forcaBg : "#fff", color: tF ? C.forca : "#64748b" }}>{tF ? NOMES_TREINO[div.seq[iF]] : "+ Força"}</button>}
            {temA && (se ? <span style={{ ...pil, flex:1.35, padding:0, display:"flex", border:"1.5px solid " + C.aer, background:C.aerBg, overflow:"hidden" }}>{f.aer.length > 1 ? <select aria-label={"Aeróbio de " + DIAS_L[i]} value={se.mod} onChange={(e) => set({ modDia:{ ...Object.fromEntries(sessoes.map((x) => [x.dia, x.mod])), [i]:e.target.value } })} style={{ flex:1, minWidth:0, border:"none", background:"transparent", color:C.aer, fontFamily:"inherit", fontSize:13, fontWeight:700, padding:"0 0 0 4px" }}>{f.aer.map((m) => <option key={m} value={m}>{AER[m].nome}</option>)}</select> : <span style={{ flex:1, minWidth:0, alignSelf:"center", textAlign:"center", color:C.aer }}>{AER[se.mod].nome}</span>}<button type="button" aria-label={"Tirar o aeróbio de " + DIAS_L[i]} onClick={() => alternar(i, "A")} style={{ width:32, border:"none", background:"transparent", color:C.aer, fontSize:18, fontWeight:700, cursor:"pointer" }}>×</button></span> : <button type="button" aria-label={"Aeróbio na " + DIAS_L[i]} onClick={() => alternar(i, "A")} style={{ ...pil, flex:1.35, border:"1.5px dashed #cbd5e1", background:"#fff", color:"#64748b" }}>+ Aeróbio</button>)}</div>; })}
        {semDia.length > 0 && nA > 0 && <p role="status" style={{ margin:"10px 0 0", background:"#FEF3C7", color:"#78350F", borderRadius:10, padding:"9px 12px", fontSize:13.5, lineHeight:1.45 }}>{juntaMin(semDia.map((m) => AER[m].nome))} {semDia.length > 1 ? "ficaram" : "ficou"} sem dia. Escolha em qual dia entra ou some mais um dia de aeróbio.</p>}
        <Nota>{!vale.semana ? "Marque pelo menos um dia de cada." : dias.includes("FA") ? "No dia com os dois, a força vem primeiro. Esteira, bike, elíptico e caminhada têm até 25 min." : temF && temA ? "Força e aeróbio em dias separados." : "Toque no dia para marcar ou tirar."}</Nota>
        {temF && nF > 1 && divs.length > 1 && <div style={{ marginTop:12 }}><Grupo t="Divisão da força" ops={divs.map((d) => [d.id, d.nome])} v={div.id} set={(v) => set({ div:v })}/></div>}</div>,
    };
    const viuComp = feitos.includes("comp") || !["aluno","obj","comp"].includes(ab);

    return <div style={{ margin:"-20px -16px 0" }}>
      <div ref={topoRef} style={{ position:"sticky", top:60, zIndex:30, background:"#0F172A", color:"#fff", padding:"10px 16px 12px", borderRadius:"0 0 20px 20px" }}><div style={{ display:"flex", alignItems:"center", gap:10 }}><button type="button" aria-label="Voltar" onClick={() => CI ? nav("ver", { id:CI.ano.id }) : nav("lista")} style={{ width:44, height:44, border:"none", borderRadius:12, background:"#1E293B", color:"#fff", fontSize:22, fontWeight:700, cursor:"pointer" }}>‹</button><div style={{ flex:1, minWidth:0 }}><div style={{ fontSize:17, fontWeight:800, lineHeight:1.2 }}>{CI ? CI.nome : al ? "Plano de " + (al.name || "").trim().split(/\s+/)[0] : "Nova periodização"}</div><div style={{ fontSize:13, color:"#CBD5E1" }}>{viuComp ? (CI && !f.objetivo ? "" : obj.nome + ", " + (longo ? "ciclo 1 de " : "") + N1 + " semanas") : "Vai se desenhando a cada resposta"}</div></div></div>
        <Desenho plano={previa} temF={temF} temA={temA} cor={viuComp} linha={["mod","semana","fim"].includes(ab) || feitos.includes("mod")}/></div>
      <div style={{ padding:"8px 16px 0" }}>
        {etapas.map((k) => ab === k ? <section key={k} ref={abRef} data-etapa={k} style={{ border:"2px solid " + C.btn, background:"#fff", borderRadius:18, padding:14, margin:"10px 0" }}><h1 style={{ margin:"0 0 12px", fontSize:20, lineHeight:1.2 }}>{PERG[k][1]}</h1>{corpo[k]()}<Botao disabled={!vale[k]} onClick={avancar} style={{ marginTop:14, minHeight:50 }}>Próximo</Botao></section>
          : feitos.includes(k) ? <button key={k} type="button" onClick={() => setAb(k)} style={{ width:"100%", minHeight:48, display:"flex", alignItems:"center", gap:10, textAlign:"left", border:"none", borderBottom:"1px solid " + C.bd, background:"none", padding:"6px 2px", fontFamily:"inherit", color:C.tx, cursor:"pointer" }}><span aria-hidden="true" style={{ width:22, height:22, borderRadius:11, background: vale[k] ? "#166534" : "#B45309", color:"#fff", display:"grid", placeItems:"center", fontSize:13, fontWeight:800, flexShrink:0 }}>{vale[k] ? "✓" : "!"}</span><span style={{ width:88, flexShrink:0, fontSize:13, color:C.sub }}>{PERG[k][0]}</span><b style={{ flex:1, minWidth:0, fontSize:15, lineHeight:1.25 }}>{resposta[k]}</b><span style={{ color:C.forca, fontSize:13, fontWeight:800 }}>Mudar</span></button> : null)}
        {ab !== "fim" && etapas.filter((k) => k !== ab && !feitos.includes(k)).length > 0 && <p style={{ margin:"4px 2px 0", fontSize:13.5, lineHeight:1.45, color:C.sub }}>Depois: {juntar(etapas.filter((k) => k !== ab && !feitos.includes(k)).map((k) => PERG[k][0].toLowerCase()))}.</p>}
        {ab === "fim" && <section ref={abRef} data-etapa="fim" style={{ marginTop:16 }}><h1 style={{ margin:"0 0 4px", fontSize:20 }}>Pronto para prescrever</h1><p style={{ margin:"0 0 12px", fontSize:14, lineHeight:1.45, color:C.sub }}>O app deixou uma sugestão em cada sessão. Ao salvar, você começa pela primeira e ajusta exercício por exercício. O que mudar segue para as próximas semanas.</p>
          {longo && <p style={{ margin:"0 0 12px", fontSize:14, lineHeight:1.45, color:C.sub }}>Abaixo está o ciclo 1 de {ciclos.length - 1}: {ciclos[0].nome}. Os próximos ficam em linhas gerais até a reavaliação.</p>}
          <div style={{ marginBottom:14 }}><Rot>Nome do plano</Rot><input aria-label="Nome do plano" value={f.titulo} onChange={(e) => set({ titulo:e.target.value })} placeholder={longo ? obj.nome + ", plano de " + ({ 26:6, 39:9, 52:12 })[f.meses] + " meses" : previa.titulo} maxLength={60} style={{ width:"100%", minHeight:46, border:"1.5px solid #cbd5e1", borderRadius:11, padding:"0 12px", fontSize:15, background:"#fff" }}/></div>
          <Rot>Semana 1</Rot>{(() => { const b1 = (previa.prescricao || {}).b1 || {}; let k = 0; return dias.map((d, i) => { if (!d) return null; const key = d.includes("F") ? previa.divisao.sequencia[k++] : null, a = previa.aerobio && (previa.aerobio.semanas[1] || []).find((x) => x.dia === i), pr = key && b1[key] ? b1[key].principal : []; return <Caixa key={i} style={{ padding:"10px 14px", marginBottom:8 }}><b style={{ fontSize:15 }}>{DIAS[i]}</b>{key && <div style={{ fontSize:13.5, lineHeight:1.4, marginTop:2 }}><b style={{ color:C.forca }}>{NOMES_TREINO[key] || key}:</b> {pr.map((x) => ((bibIdx[x.exId] || {}).nome || "").trim()).filter(Boolean).join(", ")}</div>}{a && <div style={{ fontSize:13.5, lineHeight:1.4, marginTop:2 }}><b style={{ color:C.aer }}>{AER[a.mod].nome}:</b> {a.titulo.toLowerCase()}, {a.un === "m" ? total(a) + " m" : fmtMin(total(a))}</div>}</Caixa>; }); })()}
          <Mais t="Ver o plano todo"><Resumo plano={previa}/></Mais>
          {erro && <p role="alert" style={{ color:"#b91c1c", fontSize:14, fontWeight:700 }}>{erro}</p>}
          <div style={{ position:"sticky", bottom:52, background:"#f8fafc", padding:"10px 0 12px", zIndex:5 }}><Botao disabled={!tudo || salvando} onClick={salvar}>{salvando ? "Salvando..." : "Salvar e prescrever"}</Botao></div></section>}
      </div>
    </div>;
  };

  const COR_CICLO = ["#FB8A4C","#C84300","#7C2D12","#B45309","#94A3B8"];
  const corCiclo = (c, i) => c.transicao ? "#94A3B8" : COR_CICLO[i % 4];
  const Faixa = ({ ciclos, marca }) => { const tot = ciclos.reduce((a, c) => a + c.sem + somaPausa(c), 0); return <div style={{ position:"relative", paddingTop: marca != null ? 14 : 0 }}>{marca != null && <span aria-hidden="true" style={{ position:"absolute", top:0, left:Math.min(99, Math.max(1, (marca + 0.5) / tot * 100)) + "%", transform:"translateX(-6px)", borderLeft:"6px solid transparent", borderRight:"6px solid transparent", borderTop:"8px solid " + C.tx }}/>}<div style={{ display:"flex", gap:3 }}>{ciclos.map((c, i) => <div key={c.id} style={{ flex:c.sem + somaPausa(c), height:14, borderRadius:4, background:corCiclo(c, i) }}/>)}</div></div>; };
  const PassoLongo = ({ f, set, ciclos }) => { const ln = linhaDoAno(ciclos), tot = ln[ln.length - 1].fim + 1; const muda = (i, v) => { const c = ciclos[i], s = Math.max(c.transicao ? 1 : 8, Math.min(c.transicao ? 6 : 24, c.sem + v)); set({ ciclos:ciclos.map((x, k) => k === i ? { ...x, sem:s } : x) }); };
    return <div><Grupo t="Quanto tempo" cols={3} ops={[[26,"6 meses"],[39,"9 meses"],[52,"12 meses"]]} v={f.meses} set={(v) => set({ meses:v, ciclos:null })}/>
      <Caixa><div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10, fontSize:14 }}><label htmlFor="lvp-ini2" style={{ color:C.sub }}>Começa em</label><input id="lvp-ini2" type="date" value={f.inicio} onChange={(e) => set({ inicio:e.target.value })} style={{ minHeight:40, border:"1.5px solid #cbd5e1", borderRadius:9, padding:"0 8px", fontSize:15, fontWeight:700, background:"#fff" }}/></div><div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:10 }}><b style={{ fontSize:17 }}>{tot} semanas</b>{f.inicio && <span style={{ fontSize:13, color:C.sub }}>até {br(maisDias(f.inicio, tot * 7 - 1))}</span>}</div><Faixa ciclos={ciclos}/></Caixa>
      {ciclos.map((c, i) => <div key={c.id} style={{ display:"flex", alignItems:"center", gap:10, background:"#fff", border:"1px solid " + C.bd, borderRadius:14, padding:"12px 14px", marginBottom:8 }}><span style={{ width:10, alignSelf:"stretch", borderRadius:3, background:corCiclo(c, i) }}/><div style={{ flex:1, minWidth:0 }}><div style={{ fontSize:15, fontWeight:800 }}>{c.transicao ? "" : (i + 1) + ". "}{c.nome}</div><div style={{ fontSize:13, lineHeight:1.4, color:C.sub }}>{c.transicao ? "Leve, com reavaliação geral" : MODELOS[c.modelo].nome}{f.inicio && <span><br/>{br(maisDias(f.inicio, ln[i].ini * 7)).slice(0, 5)} a {br(maisDias(f.inicio, ln[i].fim * 7 + 6)).slice(0, 5)}</span>}</div></div><button type="button" aria-label={"Menos uma semana em " + c.nome} onClick={() => muda(i, -1)} style={bt}>−</button><b style={{ minWidth:24, textAlign:"center", fontSize:16 }}>{c.sem}</b><button type="button" aria-label={"Mais uma semana em " + c.nome} onClick={() => muda(i, 1)} style={bt}>+</button>
        {!c.transicao && i > 0 && <button type="button" aria-label={"Antecipar " + c.nome} onClick={() => { const n = [...ciclos]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; set({ ciclos:n, ...(i === 1 ? { modelo:n[0].modelo, tipos:n[0].tipos, ritmo: n[0].modelo === "mis" ? "sessao" : "semana" } : {}) }); }} style={{ ...bt, width:36, fontSize:15 }}>↑</button>}</div>)}
      <p style={{ margin:"4px 0 18px", fontSize:13, lineHeight:1.45, color:C.sub }}>Só o primeiro ciclo é montado agora, com exercícios e séries. Os outros ficam em linhas gerais. A seta muda a ordem.</p></div>; };

  const somaAer = (plano) => { const A = plano.aerobio; if (!A) return null; const ws = plano.periodizacao.calendario.map((s) => s.w); const soNado = A.sessoes.every((x) => x.mod === "natacao"); const v = ws.map((w) => (A.semanas[w] || []).reduce((a, x) => a + (soNado || x.un !== "m" ? total(x) : 0), 0)); return { v:v.map(Math.round), un: soNado ? "metros" : "minutos", misto: !soNado && A.sessoes.some((x) => x.mod === "natacao") }; };
  const Resumo = ({ plano, sel, onSel }) => { const P = plano.periodizacao, cal = P.calendario, temF = plano.freq > 0, sa = somaAer(plano), fases = blocosDeFase(cal); const tipos = (w) => ({ tipo: ((P.ajustesForca || {})[w] || {}).tipo });
    const calF = cal.map((s) => ({ ...s, tipo: tipos(s.w).tipo || s.tipo }));
    return <div>
      {temF && <Caixa><div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", gap:8, marginBottom:8 }}><h2 style={{ margin:0, fontSize:15, color:C.forca }}>Força</h2><span style={{ fontSize:12, color:C.sub, textAlign:"right" }}>{plano.freq}x, séries por semana</span></div><Grafico vals={cal.map((s) => seriesSemana(plano, s.w))} cal={calF} cor="#C2410C" claro="#FFC9AB" fmt={(v) => v + " séries"} sel={sel} onSel={onSel}/><Legenda cor="#C2410C" claro="#FFC9AB"/></Caixa>}
      {sa && <Caixa><div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", gap:8, marginBottom:8 }}><h2 style={{ margin:0, fontSize:15, color:C.aer }}>Aeróbio</h2><span style={{ fontSize:12, color:C.sub, textAlign:"right" }}>{plano.aerobio.sessoes.length}x, {sa.un} por semana</span></div><Grafico vals={sa.v} cal={cal} cor="#075985" claro="#A5D8F3" fmt={(v) => v + " " + sa.un} sel={sel} onSel={onSel}/><Legenda cor="#075985" claro="#A5D8F3"/>{sa.misto && <p style={{ margin:"6px 0 0", fontSize:12, color:C.sub }}>A natação conta em metros e não entra neste gráfico.</p>}</Caixa>}
      {fases.map((x) => { const s = cal.find((c) => c.w === x.ini), b = (plano.blocosConfig || []).find((y) => y.key === "b" + x.ini), at = plano.aerobio ? [...new Set((plano.aerobio.semanas[Math.max(x.ini, x.fim - 1)] || []).map((y) => AER[y.mod].nome + ": " + resumoSessao(y)))] : []; return <Caixa key={x.ini} style={{ padding:"10px 14px", marginBottom:8 }}><div style={{ display:"flex", justifyContent:"space-between", fontSize:14 }}><b>{FASES[x.f]}</b><span style={{ color:C.sub, fontSize:13 }}>{x.ini === x.fim ? "sem. " + x.ini : "sem. " + x.ini + " a " + x.fim}</span></div>{b && <div style={{ fontSize:13, color:C.forca, marginTop:4 }}>Força: {b.series} × {[...new Set((plano.divisao.sequencia || []).slice(0, 3).map((_, i) => forcaSemana(P, s, i).reps))].join(" / ")}, reserva {b.rir}</div>}{at.slice(0, 3).map((t) => <div key={t} style={{ fontSize:13, color:C.aer, marginTop:3 }}>{t}</div>)}</Caixa>; })}
    </div>; };

  const EditorAer = ({ ses, onSalvar, onFechar }) => {
    const [s, setS] = useState(() => JSON.parse(JSON.stringify(ses))), [i, setI] = useState(Math.max(0, ses.partes.findIndex((x) => x.papel === "principal"))), [adiante, setAdiante] = useState(true);
    const nado = s.mod === "natacao", x = s.partes[i], up = (o) => setS((a) => ({ ...a, partes:a.partes.map((y, k) => k === i ? { ...y, ...o } : y) }));
    const avisos = []; if (nado) { if ((x.ac || []).includes("Palmar")) avisos.push("Palmar exige mais do ombro."); if (x.est === "Borboleta") avisos.push("Borboleta exige mais do ombro."); if (x.est === "Peito") avisos.push("Peito exige mais do joelho."); }
    return <div style={{ marginTop:10 }}>{s.partes.map((y, k) => <button key={k} type="button" aria-pressed={k === i} onClick={() => setI(k)} style={{ width:"100%", display:"flex", alignItems:"center", gap:10, textAlign:"left", minHeight:54, padding:"8px 12px", marginBottom:7, border:"1.5px solid " + (k === i ? C.aer : "#cbd5e1"), background: k === i ? C.aerBg : "#fff", borderRadius:12, fontFamily:"inherit", color:C.tx, cursor:"pointer" }}><span style={{ flex:1, minWidth:0 }}><b style={{ display:"block", fontSize:14 }}>{y.nome}</b><span style={{ fontSize:13, color:C.sub }}>{nado ? y.est + ", " + ((y.ac || []).length ? "com " + y.ac.join(" e ").toLowerCase() : "sem acessório") : y.ref}</span></span><b style={{ fontSize:14, whiteSpace:"nowrap" }}>{fmtQtd(y, s.un)}</b></button>)}
      <div style={{ fontSize:15, fontWeight:800, margin:"12px 0 8px" }}>Editar: {x.nome}</div>
      {nado && <div><Grupo t="Estilo" cols={3} cor={C.aer} ops={ESTILOS.map((e) => [e, e])} v={x.est} set={(v) => up({ est:v })}/><Grupo t="Acessório (pode marcar mais de um)" cols={3} multi min={0} cor={C.aer} ops={ACESSORIOS.map((e) => [e, e])} v={x.ac || []} set={(v) => up({ ac:v })}/>{avisos.length > 0 && <p style={{ margin:"0 0 12px", background:"#fef3c7", color:"#78350f", borderRadius:10, padding:"9px 12px", fontSize:13 }}>{avisos.join(" ")} Confira as restrições do aluno.</p>}</div>}
      <Passinho rot="Repetições" v={x.reps || 1} set={(v) => up({ reps:v })} min={1} max={20} passo={1} un="x"/>
      {nado ? <Passinho rot="Distância" v={x.val} set={(v) => up({ val:v })} min={25} max={1500} passo={25} un="m"/> : <Passinho rot="Tempo" v={x.val} set={(v) => up({ val:v })} min={0.5} max={60} passo={x.val < 3 ? 0.5 : 1} un="min"/>}
      {nado && x.desc !== undefined && <Passinho rot="Descanso" v={x.desc} set={(v) => up({ desc:v })} min={0} max={120} passo={5} un="s"/>}
      <p style={{ fontSize:14, margin:"8px 0 12px" }}><b>Total: {s.un === "m" ? total(s) + " m" : fmtMin(total(s))}</b></p>
      <Grupo t="Vale para" cols={2} cor={C.aer} ops={[[false,"Só esta semana"],[true,"Daqui em diante"]]} v={adiante} set={setAdiante}/>
      <div style={{ display:"flex", gap:10 }}><Botao sec onClick={onFechar}>Cancelar</Botao><Botao onClick={() => onSalvar(s, adiante)}>Salvar ajuste</Botao></div></div>;
  };

  // Abre as telas do aluno por cima do painel, para o professor testar antes de liberar.
  const BotaoAluno = ({ plano, ano, programs, bibCustom, al, onFechou }) => { const [on, setOn] = useState(false), bib = React.useMemo(() => on ? indexar(bibCustom) : null, [on, bibCustom]); if (OFICIAL || !window.LVAlunoPlano) return null;
    return <div style={{ marginBottom:14 }}><Botao sec onClick={() => setOn(true)} style={{ borderColor:C.btn, color:C.forca }}>Ver como o aluno</Botao>{on && ReactDOM.createPortal(<LVAlunoPlano.App plano={plano} ano={ano} programs={programs} bib={bib} nome={((al && al.name) || "Aluno").trim().split(/\s+/)[0]} onSair={() => { setOn(false); if (onFechou) onFechou(); }}/>, document.body)}</div>; };
  // Registros do aluno, relidos ao abrir a tela e ao voltar do app do aluno.
  const useRegs = (ids) => { const [v, setV] = useState(0); useEffect(() => { let vivo = true; if (window.LVAlunoPlano && ids.length) LVAlunoPlano.regs.carregar(ids).then(() => vivo && setV((x) => x + 1)); return () => { vivo = false; }; }, [ids.join()]); return { de:(id) => window.LVAlunoPlano ? LVAlunoPlano.regs.de(id) : [], reler:() => setV(v + 1) }; };
  const ESF_NOME = { leve:"leve", moderado:"moderado", intenso:"intenso" };
  const Feito = ({ r, onExcluir }) => { const cs = Object.values(r.cargas || {}); return <div style={{ background:"#f0fdf4", border:"1px solid #bbf7d0", borderRadius:11, padding:"10px 12px", margin:"10px 0" }}><div style={{ display:"flex", alignItems:"center", gap:8 }}><div style={{ flex:1, minWidth:0, fontSize:13.5, lineHeight:1.45 }}><b style={{ color:"#166534" }}>Feito em {br(r.date).slice(0, 5)}</b><br/>{[r.minutos ? r.minutos + " min" : "", r.metros ? r.metros + " m" : "", r.feitas ? r.feitas + " de " + r.total + " " + (r.unid || "séries") : "", r.esforco ? "esforço " + ESF_NOME[r.esforco] : ""].filter(Boolean).join(", ")}</div>{!OFICIAL && <button type="button" onClick={onExcluir} style={{ minHeight:40, padding:"0 10px", borderRadius:9, border:"1px solid #fecaca", background:"#fff", color:"#b91c1c", fontFamily:"inherit", fontSize:13, fontWeight:700, cursor:"pointer" }}>Excluir</button>}</div>{r.dor && <p style={{ margin:"8px 0 0", background:"#fef3c7", color:"#78350f", borderRadius:8, padding:"7px 10px", fontSize:13 }}><b>Dor:</b> {r.dor}</p>}{cs.some((c) => c.kg) && <p style={{ margin:"8px 0 0", fontSize:13, lineHeight:1.5, color:"#334155" }}>{cs.filter((c) => c.kg).map((c) => c.nome + " " + String(c.kg).replace(".", ",") + " kg").join(", ")}</p>}</div>; };

  // Escolher exercício: primeiro os parecidos que o aluno tem como fazer, depois a biblioteca toda.
  const Escolher = ({ bib, P, atual, usados, onEscolher, onFechar }) => {
    const [b, setB] = useState(""), sem = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), slots = Object.keys(CAT).filter((k) => atual && Object.values(CAT[k]).some((l) => l.includes(atual)));
    const parecidos = [...new Set(slots.flatMap((k) => ORDEM_EQ.filter((e) => e === "cor" || P.equip.includes(e)).flatMap((e) => CAT[k][e] || [])))].filter((id) => bib[id] && !usados.includes(id)).slice(0, 12);
    const achados = b.trim().length > 1 ? Object.values(bib).filter((e) => !usados.includes(e.id) && sem(b).trim().split(/\s+/).every((x) => sem(e.nome + " " + (e.grupo || "")).includes(x))).sort((x, y) => (y.foto || y.video ? 1 : 0) - (x.foto || x.video ? 1 : 0)).slice(0, 30) : null, ids = achados ? achados.map((e) => e.id) : parecidos;
    return <div style={{ marginTop:10 }}><input aria-label="Buscar exercício" value={b} onChange={(e) => setB(e.target.value)} placeholder="Buscar na biblioteca" style={{ width:"100%", minHeight:46, border:"1.5px solid #cbd5e1", borderRadius:11, padding:"0 12px", fontSize:16, background:"#fff" }}/>
      <div style={{ fontSize:13, fontWeight:700, color:C.sub, margin:"10px 0 4px" }}>{achados ? (ids.length ? "Encontrados" : "Nada encontrado com esse nome") : ids.length ? "Parecidos" : "Digite o nome do exercício"}</div>
      <div style={{ maxHeight:260, overflowY:"auto" }}>{ids.map((id) => <button key={id} type="button" onClick={() => onEscolher(id)} style={{ width:"100%", minHeight:46, display:"flex", alignItems:"center", gap:8, textAlign:"left", border:"none", borderBottom:"1px solid #f1f5f9", background:"none", padding:"6px 2px", fontFamily:"inherit", color:C.tx, cursor:"pointer" }}><b style={{ flex:1, minWidth:0, fontSize:14.5, lineHeight:1.25 }}>{bib[id].nome}</b><span style={{ fontSize:12, color:C.sub, flexShrink:0 }}>{bib[id].foto || bib[id].video ? bib[id].grupo : "sem vídeo"}</span></button>)}</div>
      <Botao sec onClick={onFechar} style={{ marginTop:10 }}>Cancelar</Botao></div>; };
  const ESCOPOS = [["sessao","Só esta"],["meso","Até o fim do meso"],["adiante","Daqui em diante"]];
  const faixaSem = (l) => l.length === 1 ? "só a semana " + l[0] : l[l.length - 1] - l[0] === l.length - 1 ? "as semanas " + l[0] + " a " + l[l.length - 1] : "as semanas " + juntar(l);

  // Editor de um exercício, aberto na própria linha.
  const EditorEx = ({ plano, w, chave, it, ant, escopo, setEscopo, bib, usados, onAcao, onFechar }) => {
    const [f, setF] = useState({ series:parseInt(it.series, 10) || 1, reps:it.reps || "", descanso:parseInt(it.descanso, 10) || 0, obs:/^Exercício âncora/.test(it.obs || "") ? "" : it.obs || "" }), [troca, setTroca] = useState(false), [pr, setPr] = useState(null);
    const up = (o) => setF((a) => ({ ...a, ...o })), P = plano.periodizacao, trava = it.metodo && it.metodo !== "DROP7";
    const novo = { series:String(f.series), reps:f.reps.trim() || it.reps, descanso:f.descanso + "s", obs: f.obs || (/^Exercício âncora/.test(it.obs || "") ? it.obs : "") }, mudou = novo.series !== String(it.series) || novo.reps !== it.reps || f.descanso !== (parseInt(it.descanso, 10) || 0) || novo.obs !== (it.obs || "");
    const r = prescrever(plano, w, chave, { tipo:"editar", exId:it.exId, novo }, escopo), ev = P.calendario.map((x) => { const e = (((r.plano.prescricao["b" + x.w] || {})[chave] || {}).principal || []).find((y) => y.exId === it.exId); return { x, e }; });
    const passo = (rot, v, menos, mais, meio) => <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:8, padding:"5px 0" }}><span style={{ fontSize:14, color:C.sub }}>{rot}</span><span style={{ display:"flex", alignItems:"center", gap:7 }}><button type="button" aria-label={"Diminuir " + rot} onClick={menos} style={bt}>−</button>{meio || <b style={{ width:92, textAlign:"center", fontSize:16 }}>{v}</b>}<button type="button" aria-label={"Aumentar " + rot} onClick={mais} style={bt}>+</button></span></div>;
    const pend = pr && { trocar:["Trocar por " + ((bib[pr.para] || {}).nome || ""), "Trocar"], remover:["Tirar este exercício da sessão", "Tirar"] }[pr.tipo], sP = pr && prescrever(plano, w, chave, pr, escopo).semanas;
    return <div style={{ padding:"4px 0 12px" }}>
      {troca ? <Escolher bib={bib} P={P} atual={it.exId} usados={usados} onFechar={() => setTroca(false)} onEscolher={(id) => { setTroca(false); setPr({ tipo:"trocar", exId:it.exId, para:id }); }}/> : <div>
      {!pr && <div>{passo("Séries", f.series, () => up({ series:Math.max(1, f.series - 1) }), () => up({ series:Math.min(8, f.series + 1) }))}
        {trava ? <p style={{ margin:"4px 0", fontSize:13.5, color:C.sub }}>Método {it.metodo}: {it.reps} repetições, definidas pelo método.</p> : passo("Repetições", f.reps, () => up({ reps:passoReps(f.reps, -1) }), () => up({ reps:passoReps(f.reps, 1) }), <input aria-label="Repetições" value={f.reps} maxLength={16} onChange={(e) => up({ reps:e.target.value })} style={{ width:92, minHeight:44, textAlign:"center", border:"1.5px solid #cbd5e1", borderRadius:10, fontSize:16, fontWeight:700, background:"#fff", padding:"0 4px" }}/>)}
        {passo("Descanso", f.descanso + " s", () => up({ descanso:Math.max(0, f.descanso - 15) }), () => up({ descanso:Math.min(300, f.descanso + 15) }))}
        <input aria-label="Observação para o aluno" value={f.obs} onChange={(e) => up({ obs:e.target.value })} maxLength={140} placeholder="Observação para o aluno (opcional)" style={{ width:"100%", minHeight:44, border:"1.5px solid #cbd5e1", borderRadius:10, padding:"0 12px", fontSize:15, background:"#fff", margin:"6px 0 10px" }}/></div>}
      {pend && <p style={{ margin:"6px 0 10px", fontSize:15, fontWeight:700, lineHeight:1.4 }}>{pend[0]}?</p>}
      <Grupo t="Vale para" cols={3} ops={ESCOPOS} v={escopo} set={setEscopo}/>
      <p style={{ margin:"-8px 0 10px", fontSize:13, lineHeight:1.45, color:C.sub }}>{pr ? (sP.length ? "Muda " + faixaSem(sP) + "." : "Não dá para fazer essa mudança nesta sessão.") : "Muda " + faixaSem(r.semanas) + (r.semanas.length > 1 ? ", mantendo a progressão." : ".")}{(pr ? sP : r.semanas).length > 0 && escopo === "adiante" && (pr ? sP : r.semanas).slice(-1)[0] < P.calendario.length ? " Depois disso a sugestão usa outro exercício no lugar." : ""}</p>
      {!pr && <div style={{ display:"grid", gridTemplateColumns:"repeat(6, minmax(0, 1fr))", gap:4, marginBottom:12 }}>{ev.map(({ x, e }) => <span key={x.w} style={{ textAlign:"center", borderRadius:8, padding:"4px 0", fontSize:11.5, lineHeight:1.25, background: x.w === w ? C.tx : !e ? "#fff" : x.tipo === "leve" ? "#F1F5F9" : C.forcaBg, color: x.w === w ? "#fff" : e ? C.tx : "#64748b" }}>S{x.w}<b style={{ display:"block" }}>{e ? e.series + "×" : "–"}</b><b style={{ display:"block", letterSpacing:"-.02em" }}>{e ? e.reps.replace(" a ", "-") : ""}</b></span>)}</div>}
      <div style={{ display:"flex", gap:8 }}><Botao sec onClick={() => pr ? setPr(null) : onFechar()}>Cancelar</Botao>{pr ? <Botao disabled={!sP.length} onClick={() => onAcao(pr, escopo)}>{pend[1]}</Botao> : <Botao disabled={!mudou} onClick={() => onAcao({ tipo:"editar", exId:it.exId, novo }, escopo)}>Salvar</Botao>}</div>
      {!pr && <div style={{ display:"flex", flexWrap:"wrap", gap:"0 18px", marginTop:6 }}>{[["Trocar exercício", () => setTroca(true)], ant ? ["Subir na ordem", () => onAcao({ tipo:"subir", exId:it.exId, para:ant }, escopo)] : null, usados.length > 1 ? ["Tirar da sessão", () => setPr({ tipo:"remover", exId:it.exId })] : null].filter(Boolean).map(([n, go]) => <button key={n} type="button" onClick={go} style={{ minHeight:44, border:"none", background:"none", padding:0, color: n === "Tirar da sessão" ? "#b91c1c" : C.forca, fontFamily:"inherit", fontSize:14, fontWeight:800, cursor:"pointer" }}>{n}</button>)}</div>}</div>}</div>; };

  // O plano em quatro níveis. Abre na sessão, que é onde se prescreve; dali se amplia até o macro.
  const NIVEIS = [["sessao","Sessão"],["micro","Micro"],["meso","Meso"],["macro","Macro"]];
  const COR_MESO = ["#FDBA8C","#FB8A4C","#C2410C","#7C2D12"], FOCO_FASE = ["Aprender os movimentos e ganhar tolerância.","Fazer mais séries e mais tempo.","Mais intensidade, menos volume.","Firmar o que ganhou."];
  const TIPO_COR = { normal:["#E2E8F0","#334155"], forte:["#0F172A","#fff"], leve:["#DCFCE7","#166534"], teste:["#E0F2FE","#075985"] };
  const faixaNum = (l) => { const n = l.filter((x) => x != null && !isNaN(x)); if (!n.length) return "–"; const a = Math.min(...n), b = Math.max(...n); return a === b ? String(a) : a + " a " + b; }, numsDe = (t) => (String(t || "").match(/\d+/g) || []).map(Number);

  // Outras atividades da semana (pilates, hidro...): rotina fixa, fora da prescrição. Valem para o ano todo quando há plano anual.
  const SUG_OUTRAS = ["Pilates","Hidroginástica","Alongamento","Yoga","Dança","Caminhada"];
  const horaBr = (h) => h ? h.replace(/^0/, "").replace(":", "h").replace("h00", "h") : "";
  const Outras = ({ lista, onSalvar }) => {
    const [f, setF] = useState(null), [nome, setNome] = useState(""), [ocup, setOcup] = useState(false), [erro, setErro] = useState(false), muda = (id, o) => setF(f.map((x) => x.id === id ? { ...x, ...o } : x));
    const por = (n) => { const t = n.trim().slice(0, 40); if (t && !f.some((x) => x.nome.toLowerCase() === t.toLowerCase())) setF([...f, { id:D.uid(), nome:t, dias:[], hora:"" }]); setNome(""); };
    return <Caixa><div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:8 }}><b style={{ fontSize:16 }}>Outras atividades</b>{!f && <button type="button" onClick={() => setF(lista.map((x) => ({ ...x })))} aria-label="Editar outras atividades" style={{ minHeight:44, border:"none", background:"none", padding:"0 0 0 12px", color:C.forca, fontFamily:"inherit", fontSize:14, fontWeight:800, cursor:"pointer" }}>{lista.length ? "Editar" : "Incluir"}</button>}</div>
      {!f && (lista.length ? lista.map((x) => <div key={x.id} style={{ display:"flex", justifyContent:"space-between", gap:10, padding:"7px 0", borderTop:"1px solid #f1f5f9", fontSize:14 }}><b>{x.nome}</b><span style={{ color: x.dias.length ? C.sub : "#92400E", textAlign:"right" }}>{x.dias.length ? x.dias.map((d) => DIAS[d]).join(", ") + (x.hora ? ", " + horaBr(x.hora) : "") : "falta marcar o dia"}</span></div>) : <p style={{ margin:0, fontSize:13.5, lineHeight:1.45, color:C.sub }}>O que o aluno faz fora do seu treino, como pilates ou hidro. Aparece na semana dele.</p>)}
      {f && <div>{f.map((x) => <div key={x.id} style={{ borderTop:"1px solid #f1f5f9", padding:"10px 0 12px" }}><div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:8 }}><b style={{ fontSize:15 }}>{x.nome}</b><button type="button" aria-label={"Tirar " + x.nome} onClick={() => setF(f.filter((y) => y.id !== x.id))} style={{ minHeight:44, border:"none", background:"none", padding:"0 0 0 12px", color:"#b91c1c", fontFamily:"inherit", fontSize:13.5, fontWeight:700, cursor:"pointer" }}>Tirar</button></div>
        <div style={{ display:"grid", gridTemplateColumns:"repeat(7, minmax(0, 1fr))", gap:4 }}>{DIAS.map((d, i) => <Chip key={i} on={x.dias.includes(i)} style={{ padding:"6px 0" }} onClick={() => muda(x.id, { dias: x.dias.includes(i) ? x.dias.filter((y) => y !== i) : [...x.dias, i].sort() })}>{d}</Chip>)}</div>
        <label style={{ display:"flex", alignItems:"center", gap:10, marginTop:8, fontSize:13.5, color:C.sub }}>Horário, se quiser<input type="time" value={x.hora || ""} onChange={(e) => muda(x.id, { hora:e.target.value })} style={{ minHeight:44, border:"1.5px solid #cbd5e1", borderRadius:10, padding:"0 10px", fontSize:16, fontFamily:"inherit", background:"#fff", color:C.tx }}/></label></div>)}
        <div style={{ borderTop:"1px solid #f1f5f9", paddingTop:12 }}><Rot>Incluir</Rot><div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:8 }}>{SUG_OUTRAS.filter((n) => !f.some((x) => x.nome.toLowerCase() === n.toLowerCase())).map((n) => <Chip key={n} onClick={() => por(n)}>{n}</Chip>)}</div>
          <div style={{ display:"flex", gap:8, marginBottom:14 }}><input aria-label="Outra atividade" value={nome} maxLength={40} placeholder="Outra atividade" onChange={(e) => setNome(e.target.value)} onKeyDown={(e) => e.key === "Enter" && por(nome)} style={{ flex:1, minWidth:0, minHeight:48, border:"1.5px solid #cbd5e1", borderRadius:11, padding:"0 12px", fontSize:16, fontFamily:"inherit", background:"#fff" }}/><Chip onClick={() => por(nome)} style={{ minHeight:48 }}>Incluir</Chip></div></div>
        <div style={{ display:"flex", gap:8 }}><Botao sec disabled={ocup} onClick={() => { setF(null); setNome(""); }}>Cancelar</Botao><Botao disabled={ocup} onClick={async () => { setOcup(true); const ok = await onSalvar(nome.trim() && !f.some((x) => x.nome.toLowerCase() === nome.trim().toLowerCase()) ? [...f, { id:D.uid(), nome:nome.trim(), dias:[], hora:"" }] : f); setOcup(false); setErro(ok === false); if (ok !== false) { setF(null); setNome(""); } }}>{ocup ? "Salvando..." : "Salvar atividades"}</Botao></div>{erro && <p role="alert" style={{ margin:"10px 0 0", fontSize:13.5, fontWeight:700, color:"#b91c1c" }}>Não consegui salvar agora. Confira a internet e toque em Salvar de novo.</p>}</div>}</Caixa>;
  };

  // Quem vê o treino. Todo plano nasce oculto; liberar mostra a semana no app do aluno.
  const Visivel = ({ planos, ano, onMudar }) => { if (!OFICIAL || !planos.length) return <p style={{ margin:"0 0 10px", fontSize:12.5, lineHeight:1.45, color:C.sub }}>Plano de teste: só você vê. Não aparece no app do aluno nem no painel oficial.</p>;
    const mostra = planos.some((p) => p.ocultoAluno !== true);
    return <Caixa><Rot>{ano ? "Treinos no app do aluno, o ano todo" : "Treino no app do aluno"}</Rot><Grupo cols={2} ops={[[false,"Só eu vejo"],[true,"Aluno vê"]]} v={mostra} set={(v) => { if (v !== mostra && window.confirm(v ? "Liberar este treino para o aluno ver no app dele?" : "Ocultar este treino do aluno?")) onMudar(!v); }}/><p style={{ margin:"-8px 0 0", fontSize:13, lineHeight:1.45, color:C.sub }}>{mostra ? "O aluno vê a semana dele a partir da data de início, com força, aeróbio e outras atividades. Os cuidados ficam só com você." : "O aluno não vê este treino. O resto do app dele continua igual."}</p></Caixa>; };

  const VerPlano = ({ plano, students, setPrograms, programs, bibCustom, nav }) => {
    const P = plano.periodizacao, cal = P.calendario, N = cal.length, iniW = (k) => maisDias(plano.dataInicio, deslocW(P.pausas, k) * 7), ano = P.anoId ? programs.find((x) => x.id === P.anoId) : null, hoje = isoLocal(new Date());
    const atual = (() => { for (let k = N; k > 1; k--) if (iniW(k) <= hoje) return k; return 1; })(), seq = (plano.divisao && plano.divisao.sequencia) || [], unicos = [...new Set(seq)];
    // Uma sessão é um dia de treino: força, aeróbio ou os dois.
    const sessoesDe = (k) => { let iF = 0; const l = P.dias.map((d, i) => { const tF = "F" + iF, key = d.includes("F") ? seq[iF++] : null; return { i, key, tF, a: plano.aerobio ? (plano.aerobio.semanas[k] || []).filter((x) => x.dia === i) : [] }; }).filter((x) => x.key || x.a.length); seq.slice(iF).forEach((key, n) => l.push({ i:null, key, tF:"F" + (iF + n), a:[] })); return l; };
    const ini = (() => { const l = sessoesDe(atual), d = Math.round((new Date(hoje + "T12:00:00") - new Date(iniW(atual) + "T12:00:00")) / 864e5); if (d < 0 || d > 6) return 0; const k = l.findIndex((x) => x.i !== null && x.i >= d); return k < 0 ? 0 : k; })();
    const [nv, setNv] = useState("sessao"), [w, setW] = useState(atual), [si, setSi] = useState(ini), [ed, setEd] = useState(null), [msg, setMsg] = useState(""), [adF, setAdF] = useState(false), [escopo, setEscopo] = useState("adiante"), [inc, setInc] = useState(false), topo = React.useRef(null);
    const al = students.find((x) => x.id === plano.studentId), bib = React.useMemo(() => indexar(bibCustom), [bibCustom]), s = cal[w - 1], bloco = (k) => (plano.blocosConfig || []).find((x) => x.key === "b" + k), tipoDe = (k) => (bloco(k) || {}).tipo || cal[k - 1].tipo, b = bloco(w);
    const grava = async (novo, ok) => { const lista = D.LS.get("longevus_programs", programs).map((p) => p.id === novo.id ? novo : p); setPrograms(lista); D.LS.set("longevus_programs", lista); setMsg("Salvando..."); const bem = await D.ProgDB.save(novo); setMsg(bem ? ok || "Salvo." : "Não consegui salvar agora. Confira a internet e tente de novo."); return bem; };
    const dono = ano || plano, outras = dono.outras || [], cuidados = dono.cuidados || plano.cuidados || plano.obs;
    const R = useRegs([plano.id]), itens = R.de(plano.id), regDe = (t, k) => itens.filter((r) => r.w === (k || w) && r.tarefa === t).pop();
    const excluir = async (r) => { if (!window.confirm("Excluir este registro do aluno?")) return; setMsg("Salvando..."); const ok = await LVAlunoPlano.regs.salvar(plano, itens, r.id); R.reler(); setMsg(ok ? "Registro excluído." : "Não consegui salvar agora. O app tenta de novo quando você voltar aqui."); };
    const remover = async () => { if (!window.confirm("Remover este plano?")) return; const ok = await D.ProgDB.remove(plano.id); if (!ok) return setMsg("Não consegui remover agora. Tente de novo."); if (window.LVAlunoPlano) await LVAlunoPlano.regs.apagar(plano.id); const l = D.LS.get("longevus_programs", programs).filter((p) => p.id !== plano.id); setPrograms(l); D.LS.set("longevus_programs", l); nav("lista"); };
    const nomeT = (k) => (plano.nomesTreinos || {})[k] || NOMES_TREINO[k] || k, nomeEx = (id) => (plano.nomesExercicios || {})[id] || (bib[id] && bib[id].nome) || "Exercício", treino = (k, key) => ((plano.prescricao || {})["b" + k] || {})[key] || { inicial:[], principal:[], final:[] };
    const ir = (n, o) => { setNv(n); setEd(null); setInc(false); setMsg(""); if (o) { if (o.w) setW(o.w); if (o.si != null) setSi(o.si); } window.scrollTo(0, 0); };
    const series = (k, key) => (treino(k, key).principal || []).reduce((a, x) => a + (parseInt(x.series, 10) || 0), 0), minutos = (x) => x.un === "m" ? 0 : Math.round(total(x)), volA = (k) => ((plano.aerobio && plano.aerobio.semanas[k]) || []).reduce((a, x) => a + minutos(x), 0), metros = (k) => ((plano.aerobio && plano.aerobio.semanas[k]) || []).reduce((a, x) => a + (x.un === "m" ? total(x) : 0), 0);
    const temF = plano.freq > 0, temA = !!plano.aerobio, txtAer = (x) => AER[x.mod].nome.replace(" (caminhando)", "") + " " + (x.un === "m" ? total(x) + " m" : minutos(x) + " min"), repsDe = (k, key) => { const e = (treino(k, key).principal || []).filter((x) => FAIXAS.includes(x.reps)); return e.length ? faixaNum(e.flatMap((x) => numsDe(x.reps))) : "–"; };
    const mesos = [...new Set(cal.map((x) => x.meso))].map((m) => { const ws = cal.filter((x) => x.meso === m), f = ws[0].f, ig = [...new Set(cal.filter((x) => x.f === f).map((x) => x.meso))]; return { m, f, ws, nome:FASES[f] + (ig.length > 1 ? " " + (ig.indexOf(m) + 1) : "") }; }), M = mesos.find((x) => x.m === s.meso);
    const ses = sessoesDe(w), S = ses[Math.min(si, ses.length - 1)], T = S && S.key ? treino(w, S.key) : null, dia = (x) => x.i === null ? "Sem dia" : DIAS_L[x.i].charAt(0).toUpperCase() + DIAS_L[x.i].slice(1), repete = S && S.key && seq.filter((k) => k === S.key).length > 1;
    const acao = (a, esc) => { const r = prescrever(plano, w, S.key, a, esc); setEd(null); setInc(false); if (!r.semanas.length) return setMsg("Não deu para fazer essa mudança."); grava(r.plano, "Salvo. Mudou " + faixaSem(r.semanas) + "."); };
    const setaSem = <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}><button type="button" aria-label="Semana anterior" disabled={w <= 1} onClick={() => { setW(w - 1); setEd(null); setInc(false); }} style={{ ...bt, opacity: w <= 1 ? 0.4 : 1 }}>‹</button><div style={{ flex:1, textAlign:"center" }}><b style={{ fontSize:18 }}>Semana {w} de {N}</b><div style={{ fontSize:13, color:C.sub }}>{br(iniW(w)).slice(0, 5)} a {br(maisDias(iniW(w), 6)).slice(0, 5)}, {M.nome.toLowerCase()}, {TIPO_NOME[tipoDe(w)].toLowerCase()}{w === atual && iniW(w) <= hoje ? ", atual" : ""}{(P.pausas || []).some((x) => x.depois === w - 1) ? ", volta da pausa" : ""}</div></div><button type="button" aria-label="Próxima semana" disabled={w >= N} onClick={() => { setW(w + 1); setEd(null); setInc(false); }} style={{ ...bt, opacity: w >= N ? 0.4 : 1 }}>›</button></div>;
    const simples = (t, l) => l.length > 0 && <Mais t={t + ", " + l.length + (l.length > 1 ? " exercícios" : " exercício")}>{l.map((x, k) => <div key={k} style={{ display:"flex", justifyContent:"space-between", gap:10, padding:"6px 0", fontSize:14 }}><span>{nomeEx(x.exId)}</span><b style={{ whiteSpace:"nowrap" }}>{x.reps}</b></div>)}</Mais>;

    const nivel = {
      sessao:() => !S ? <p>Sem sessões nesta semana.</p> : <div>{setaSem}
        <div style={{ display:"flex", gap:7, overflowX:"auto", marginBottom:12 }}>{ses.map((x, k) => { const on = x === S, feito = (x.key && regDe(x.tF)) || x.a.some((y) => regDe(y.id)); return <Chip key={k} on={on} onClick={() => { setSi(k); setEd(null); setInc(false); }} style={{ flex:"1 0 auto", minWidth:64 }}>{x.i === null ? "Sem dia" : DIAS[x.i]}{feito ? " ✓" : ""}</Chip>; })}</div>
        {cuidados && <div style={{ background:"#FEF3C7", color:"#78350F", borderRadius:14, padding:"2px 14px", marginBottom:12 }}><Mais t="Cuidados antes de começar">{String(cuidados).split("\n").filter(Boolean).map((x, k) => <p key={k} style={{ margin:"0 0 8px", fontSize:14, lineHeight:1.45 }}>{x}</p>)}<p style={{ margin:"0 0 10px", fontSize:12.5 }}>Só você vê. Não vai para o app do aluno.</p></Mais></div>}
        {S.key && <Caixa style={{ paddingBottom:10 }}><div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", gap:8 }}><h1 style={{ margin:0, fontSize:20, color:C.forca }}>{nomeT(S.key)}</h1><b style={{ fontSize:14 }}>{series(w, S.key)} séries</b></div><p style={{ margin:"3px 0 0", fontSize:13.5, lineHeight:1.4, color:C.sub }}>{b ? b.desc.replace(/\.$/, " repetições.") : ""}{repete ? " Este treino se repete na semana: o que mudar aqui muda nos dois dias." : ""}</p>
          {regDe(S.tF) && <Feito r={regDe(S.tF)} onExcluir={() => excluir(regDe(S.tF))}/>}{simples("Aquecimento", T.inicial || [])}
          {(T.principal || []).map((it, k) => { const on = ed === it.exId; return <div key={it.exId + k} style={{ borderTop:"1px solid #f1f5f9" }}><button type="button" aria-expanded={on} onClick={() => { setEd(on ? null : it.exId); setInc(false); setMsg(""); }} style={{ width:"100%", minHeight:56, display:"flex", alignItems:"center", gap:10, textAlign:"left", border:"none", background:"none", padding:"8px 0", fontFamily:"inherit", color:C.tx, cursor:"pointer" }}><span style={{ flex:1, minWidth:0 }}><b style={{ display:"block", fontSize:15, lineHeight:1.25 }}>{nomeEx(it.exId)}</b><span style={{ fontSize:12.5, color:C.sub }}>descanso {it.descanso}{it.metodo ? ", método " + it.metodo : ""}</span></span><b style={{ fontSize:15, whiteSpace:"nowrap" }}>{it.series} × {it.reps}</b><span aria-hidden="true" style={{ color:C.forca, fontSize:13, fontWeight:800 }}>{on ? "Fechar" : "Editar"}</span></button>
            {on && <EditorEx key={plano.id + w + it.exId} plano={plano} w={w} chave={S.key} it={it} ant={k > 0 && !it.grupoId && !T.principal[k - 1].grupoId ? T.principal[k - 1].exId : null} escopo={escopo} setEscopo={setEscopo} bib={bib} usados={T.principal.map((x) => x.exId)} onFechar={() => setEd(null)} onAcao={acao}/>}</div>; })}
          {inc ? <Incluir plano={plano} w={w} chave={S.key} escopo={escopo} setEscopo={setEscopo} bib={bib} usados={T.principal.map((x) => x.exId)} padrao={forcaSemana(P, s, Math.max(0, unicos.indexOf(S.key)), (P.ajustesForca || {})[w])} onFechar={() => setInc(false)} onAcao={acao}/> : <button type="button" onClick={() => { setInc(true); setEd(null); }} style={{ width:"100%", minHeight:48, marginTop:8, borderRadius:12, border:"1.5px dashed " + C.btn, background:"#fff", color:C.forca, fontFamily:"inherit", fontSize:14.5, fontWeight:800, cursor:"pointer" }}>+ Incluir exercício</button>}
          {simples("Alongamento", T.final || [])}<button type="button" onClick={() => nav("ver", { id:plano.id, classico:true, autoEdit:true })} style={{ minHeight:44, border:"none", background:"none", padding:0, color:C.sub, fontFamily:"inherit", fontSize:13.5, fontWeight:700, textDecoration:"underline", cursor:"pointer" }}>Editar aquecimento, alongamento e métodos</button></Caixa>}
        {S.a.map((a) => <Caixa key={a.id}><div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", gap:8 }}><h1 style={{ margin:0, fontSize:20, color:C.aer }}>{AER[a.mod].nome}</h1><b style={{ fontSize:14 }}>{a.un === "m" ? total(a) + " m" : fmtMin(total(a))}</b></div><p style={{ margin:"3px 0 0", fontSize:13.5, color:C.sub }}>{a.titulo}{S.key ? ", depois da força" : ""}{a.ajustado ? ", ajustado" : ""}</p>{regDe(a.id) && <Feito r={regDe(a.id)} onExcluir={() => excluir(regDe(a.id))}/>}
          {ed === a.id ? <EditorAer key={a.id + w} ses={a} onFechar={() => setEd(null)} onSalvar={(nova, ad) => { grava({ ...plano, aerobio:ajustarSessao(plano.aerobio, w, a.id, nova, ad) }, "Salvo. Mudou " + (ad && w < N ? "as semanas " + w + " a " + N : "só a semana " + w) + "."); setEd(null); }}/> : <div>{a.partes.map((x, k) => <div key={k} style={{ display:"flex", gap:10, padding:"8px 0", borderBottom:"1px solid #f1f5f9" }}><div style={{ flex:1, minWidth:0 }}><b style={{ fontSize:14.5 }}>{x.nome}</b><div style={{ fontSize:12.5, lineHeight:1.4, color:C.sub }}>{[x.est, (x.ac || []).length ? "com " + x.ac.join(" e ").toLowerCase() : "", x.ref, x.desc ? "descanso " + x.desc + " s" : "", x.esf ? "esforço " + x.esf : ""].filter(Boolean).join(", ")}</div></div><b style={{ fontSize:14.5, whiteSpace:"nowrap" }}>{fmtQtd(x, a.un)}</b></div>)}<button type="button" onClick={() => { setEd(a.id); setInc(false); }} style={{ width:"100%", minHeight:46, marginTop:10, borderRadius:12, border:"1.5px solid #cbd5e1", background:"#fff", color:C.aer, fontFamily:"inherit", fontSize:14, fontWeight:800, cursor:"pointer" }}>Editar este aeróbio</button></div>}</Caixa>)}</div>,
      micro:() => { const ant = w > 1 ? w - 1 : null, sF = seriesSemana(plano, w), mA = volA(w), mt = metros(w), dif = (x, y, u) => !ant ? "primeira semana" : x === y ? "igual à anterior" : (x > y ? "+" : "−") + Math.abs(x - y) + " " + u + " que a anterior";
        return <div>{setaSem}<div style={{ display:"flex", gap:8, marginBottom:12 }}>{temF && <div style={{ flex:1, background:C.forcaBg, borderRadius:14, padding:"10px 12px" }}><b style={{ fontSize:18, color:C.forca }}>{sF} séries</b><div style={{ fontSize:12.5, lineHeight:1.35, color:C.sub }}>{dif(sF, ant && seriesSemana(plano, ant), "séries")}</div></div>}{temA && <div style={{ flex:1, background:C.aerBg, borderRadius:14, padding:"10px 12px" }}><b style={{ fontSize:18, color:C.aer }}>{mA ? mA + " min" : mt + " m"}</b><div style={{ fontSize:12.5, lineHeight:1.35, color:C.sub }}>{mA ? (mt ? "e " + mt + " m de natação" : dif(mA, ant && volA(ant), "min")) : dif(mt, ant && metros(ant), "m")}</div></div>}</div>
          {[...ses.map((x, k) => ({ d: x.i === null ? 7 : x.i, el:<button key={k} type="button" onClick={() => ir("sessao", { si:k })} style={{ width:"100%", textAlign:"left", border:"1px solid " + C.bd, background:"#fff", borderRadius:14, padding:"11px 14px", marginBottom:9, fontFamily:"inherit", color:C.tx, cursor:"pointer" }}><span style={{ display:"flex", justifyContent:"space-between", gap:8 }}><b style={{ fontSize:16 }}>{dia(x)}{(x.key && regDe(x.tF)) || x.a.some((y) => regDe(y.id)) ? " ✓" : ""}</b><span style={{ fontSize:13, fontWeight:800, color:C.forca }}>Abrir sessão</span></span>{x.key && <span style={{ display:"block", fontSize:14, lineHeight:1.4, marginTop:3 }}><b style={{ color:C.forca }}>{nomeT(x.key)}, {series(w, x.key)} séries</b><br/><span style={{ fontSize:13, color:C.sub }}>{(treino(w, x.key).principal || []).map((e) => nomeEx(e.exId)).join(", ")}</span></span>}{x.a.map((a) => <b key={a.id} style={{ display:"block", fontSize:14, color:C.aer, marginTop:4 }}>{txtAer(a)}, {a.titulo.toLowerCase()}</b>)}</button> })), ...outras.flatMap((o) => o.dias.map((d) => ({ d:d + 0.5, el:<div key={o.id + d} style={{ display:"flex", justifyContent:"space-between", gap:8, border:"1px dashed #cbd5e1", borderRadius:14, padding:"11px 14px", marginBottom:9, fontSize:14 }}><span><b style={{ fontSize:15 }}>{DIAS_L[d].charAt(0).toUpperCase() + DIAS_L[d].slice(1)}</b>, {o.nome.toLowerCase()}</span><span style={{ color:C.sub }}>{horaBr(o.hora)}</span></div> })))].sort((x, y) => x.d - y.d).map((x) => x.el)}
          <Outras lista={outras} onSalvar={(l) => grava({ ...dono, outras:l }, "Atividades salvas.")}/>
          {temF && <Caixa><Rot>Tipo desta semana na força</Rot><Grupo cols={2} ops={[[false,"Só esta semana"],[true,"Daqui em diante"]]} v={adF} set={setAdF}/><div style={{ display:"grid", gridTemplateColumns:"repeat(3, 1fr)", gap:8 }}>{["normal","forte","leve"].map((t) => <Chip key={t} on={tipoDe(w) === t} style={{ padding:"6px 2px" }} onClick={() => grava(ajustarForca(plano, w, t, adF))}>{TIPO_NOME[t]}</Chip>)}</div><p style={{ margin:"10px 0 0", fontSize:13, lineHeight:1.45, color:C.sub }}>{adF ? "Recuperativo deixa 1 repetição a mais na reserva das próximas semanas. Choque tira 1. Ordinário volta ao plano." : "Muda séries e repetições que ainda estão na sugestão do app. O que você editou à mão fica."}</p></Caixa>}</div>; },
      meso:() => { const cols = ses.map((x) => x.i); return <div><div style={{ fontSize:13, fontWeight:700, color:C.sub }}>Meso {M.m + 1} de {mesos.length}, semanas {M.ws[0].w} a {M.ws[M.ws.length - 1].w}</div><h1 style={{ margin:"1px 0 2px", fontSize:22 }}>{M.nome}</h1><p style={{ margin:"0 0 12px", fontSize:14, color:C.sub }}>{FOCO_FASE[M.f]}</p>
        <div style={{ overflowX:"auto", margin:"0 -16px", padding:"0 16px" }}><div style={{ minWidth:82 + cols.length * 86, display:"grid", gridTemplateColumns:"82px repeat(" + cols.length + ", minmax(81px, 1fr))", gap:5 }}><span/>{cols.map((c, k) => <b key={k} style={{ fontSize:13, color:C.sub, textAlign:"center" }}>{c === null ? "–" : DIAS[c]}</b>)}
          {M.ws.map((x) => { const tc = TIPO_COR[tipoDe(x.w)]; return <React.Fragment key={x.w}><button type="button" onClick={() => ir("micro", { w:x.w })} style={{ border:"1px solid " + C.bd, outline: x.w === atual && iniW(atual) <= hoje ? "2px solid " + C.btn : "none", borderRadius:12, background:tc[0], color:tc[1], fontFamily:"inherit", padding:"6px 2px", minHeight:82, cursor:"pointer" }}><b style={{ display:"block", fontSize:17 }}>S{x.w}</b><span style={{ display:"block", fontSize:11, fontWeight:700 }}>{TIPO_NOME[tipoDe(x.w)]}</span><span style={{ fontSize:11.5 }}>{br(iniW(x.w)).slice(0, 5)}</span></button>
            {sessoesDe(x.w).map((y, k) => <button key={k} type="button" aria-label={"Abrir " + dia(y).toLowerCase() + ", semana " + x.w} onClick={() => ir("sessao", { w:x.w, si:k })} style={{ border:"1px solid " + C.bd, borderRadius:12, background:"#fff", fontFamily:"inherit", padding:"6px 5px", textAlign:"left", cursor:"pointer", display:"flex", flexDirection:"column", justifyContent:"center", gap:3 }}>{y.key && <b style={{ fontSize:12.5, lineHeight:1.3, color:C.forca }}>{series(x.w, y.key)} séries<br/>{repsDe(x.w, y.key)} rep</b>}{y.a.map((a) => <b key={a.id} style={{ fontSize:12, lineHeight:1.25, color:C.aer }}>{txtAer(a)}</b>)}</button>)}</React.Fragment>; })}</div></div>
        <Nota>Toque na semana para abrir o micro, ou no dia para abrir a sessão.</Nota></div>; },
      macro:() => <div>{mesos.map((x) => <button key={x.m} type="button" onClick={() => ir("meso", { w:x.ws[0].w })} style={{ width:"100%", textAlign:"left", border:"1px solid " + C.bd, background:"#fff", borderRadius:16, padding:"12px 14px", marginBottom:10, fontFamily:"inherit", color:C.tx, cursor:"pointer" }}><span style={{ display:"flex", alignItems:"center", gap:8 }}><b style={{ background:COR_MESO[x.f], color: x.f > 1 ? "#fff" : "#431407", borderRadius:8, padding:"4px 9px", fontSize:12 }}>Meso {x.m + 1}</b><b style={{ flex:1, minWidth:0, fontSize:16 }}>{x.nome}</b><span style={{ fontSize:13, color:C.sub, whiteSpace:"nowrap" }}>{br(iniW(x.ws[0].w)).slice(0, 5)} a {br(maisDias(iniW(x.ws[x.ws.length - 1].w), 6)).slice(0, 5)}</span></span>
          <span style={{ display:"flex", gap:12, marginTop:9 }}>{[temF && ["Séries, sem.", faixaNum(x.ws.map((y) => seriesSemana(plano, y.w)))], temF && ["Repetições", faixaNum(x.ws.flatMap((y) => unicos.flatMap((k) => numsDe(repsDe(y.w, k)))))], temF && ["Reserva", faixaNum(x.ws.flatMap((y) => numsDe((bloco(y.w) || {}).rir)))], temA && (volA(x.ws[0].w) ? ["Aeróbio, sem.", faixaNum(x.ws.map((y) => volA(y.w))) + " min"] : ["Natação, sem.", faixaNum(x.ws.map((y) => metros(y.w))) + " m"])].filter(Boolean).map(([t, v]) => <span key={t} style={{ flex:"1 1 auto" }}><span style={{ display:"block", fontSize:12, color:C.sub }}>{t}</span><b style={{ fontSize:13.5 }}>{v}</b></span>)}</span>
          <span style={{ display:"flex", gap:4, marginTop:9 }}>{x.ws.map((y) => <b key={y.w} style={{ flex:1, textAlign:"center", borderRadius:7, padding:"4px 0", fontSize:12, background:TIPO_COR[tipoDe(y.w)][0], color:TIPO_COR[tipoDe(y.w)][1], outline: y.w === atual && iniW(atual) <= hoje ? "2px solid " + C.btn : "none" }}>S{y.w}</b>)}</span></button>)}
        <div style={{ display:"flex", gap:12, flexWrap:"wrap", fontSize:12.5, color:C.sub, marginBottom:16 }}>{["normal","forte","leve"].map((t) => <span key={t} style={{ display:"flex", alignItems:"center", gap:6 }}><span style={{ width:12, height:12, borderRadius:4, background:TIPO_COR[t][0] }}/>{TIPO_NOME[t].toLowerCase()}</span>)}</div>
        {ano ? <Botao sec onClick={() => nav("ver", { id:ano.id })}>Ver o ano, com todos os ciclos</Botao> : <button type="button" onClick={remover} style={{ width:"100%", minHeight:48, borderRadius:12, border:"1.5px solid #fecaca", background:"#fff", color:"#b91c1c", fontFamily:"inherit", fontSize:14, fontWeight:700, cursor:"pointer" }}>Remover plano</button>}</div>,
    };
    const sub = { sessao:S ? (S.i === null ? "" : DIAS[S.i] + ", S" + w) : "", micro:"Semana " + w, meso:(M.m + 1) + " de " + mesos.length, macro:N + " sem." }, amplo = nv === "meso" || nv === "macro";
    return <div style={{ margin:"-20px -16px 0" }}>
      <div ref={topo} style={{ position:"sticky", top:60, zIndex:30, background:"#0F172A", color:"#fff", padding:"10px 16px 12px", borderRadius:"0 0 20px 20px" }}><div style={{ display:"flex", alignItems:"center", gap:10 }}><button type="button" aria-label="Voltar" onClick={() => ano ? nav("ver", { id:ano.id }) : nav("lista")} style={{ width:44, height:44, border:"none", borderRadius:12, background:"#1E293B", color:"#fff", fontSize:22, fontWeight:700, cursor:"pointer", flexShrink:0 }}>‹</button><div style={{ flex:1, minWidth:0 }}><div style={{ fontSize:17, fontWeight:800, lineHeight:1.2 }}>{((al && al.name) || "Aluno").trim()}</div><div style={{ fontSize:13, color:"#CBD5E1" }}>{plano.titulo}, {MODELOS[P.modelo].nome.toLowerCase()}</div></div></div>
        {amplo && <div><Desenho plano={plano} temF={temF} temA={temA} cor linha foco={nv === "meso" ? (k) => cal[k - 1].meso === M.m : null}/><div style={{ display:"flex", gap:3, marginTop:6, paddingLeft:60 }}>{mesos.map((x) => <button key={x.m} type="button" aria-label={"Meso " + (x.m + 1) + ", " + x.nome} onClick={() => ir("meso", { w:x.ws[0].w })} style={{ flex:x.ws.length, minWidth:0, minHeight:44, border:"none", background:"none", padding:0, fontFamily:"inherit", color:"#fff", textAlign:"left", cursor:"pointer" }}><span style={{ display:"block", height:6, borderRadius:3, background:COR_MESO[x.f] === "#7C2D12" ? "#B45309" : COR_MESO[x.f], opacity: nv === "meso" && x.m !== M.m ? 0.35 : 1 }}/><b style={{ display:"block", fontSize:12, marginTop:5, overflow:"hidden", whiteSpace:"nowrap" }}>{mesos.length > 4 ? "M" : "Meso "}{x.m + 1}</b></button>)}</div></div>}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(4, minmax(0, 1fr))", gap:3, background:"#1E293B", borderRadius:13, padding:3, marginTop:10 }}>{NIVEIS.map(([id, n]) => { const on = nv === id; return <button key={id} type="button" aria-pressed={on} onClick={() => ir(id)} style={{ minHeight:46, border:"none", borderRadius:10, background: on ? "#fff" : "transparent", color: on ? C.tx : "#CBD5E1", fontFamily:"inherit", padding:2, cursor:"pointer" }}><b style={{ display:"block", fontSize:14 }}>{n}</b><span style={{ display:"block", fontSize:11.5, fontWeight:600 }}>{sub[id]}</span></button>; })}</div>{msg && <p role="status" style={{ margin:"9px 0 0", fontSize:13.5, lineHeight:1.35, fontWeight:700, background: msg.startsWith("Não") ? "#FEE2E2" : "#DCFCE7", color: msg.startsWith("Não") ? "#991B1B" : "#166534", borderRadius:9, padding:"7px 11px" }}>{msg}</p>}</div>
      <div style={{ padding:"14px 16px 0" }}>{nivel[nv]()}
        <div style={{ marginTop:14 }}><BotaoAluno plano={plano} ano={ano} programs={programs} bibCustom={bibCustom} al={al} onFechou={R.reler}/></div><Visivel planos={[plano]} onMudar={(v) => grava({ ...plano, ocultoAluno:v })}/></div>
    </div>;
  };
  const Incluir = ({ plano, w, chave, escopo, setEscopo, bib, usados, padrao, onAcao, onFechar }) => { const [id, setId] = useState(null), novo = { series:String(padrao.series), reps:/prancha/i.test((bib[id] || {}).nome || "") ? "20s" : padrao.reps, descanso:padrao.descanso + "s" }, sem = id ? prescrever(plano, w, chave, { tipo:"incluir", exId:id, novo }, escopo).semanas : [];
    return id ? <div style={{ paddingTop:10 }}><p style={{ margin:"0 0 10px", fontSize:15, lineHeight:1.4 }}><b>{bib[id].nome}</b>, {novo.series} × {novo.reps}, descanso {novo.descanso}. Depois de incluir, toque nele para editar.</p><Grupo t="Vale para" cols={3} ops={ESCOPOS} v={escopo} set={setEscopo}/><p style={{ margin:"-8px 0 10px", fontSize:13, color:C.sub }}>Entra {sem.length === 1 ? "só na semana " + sem[0] : "n" + faixaSem(sem)}.</p><div style={{ display:"flex", gap:8 }}><Botao sec onClick={() => setId(null)}>Voltar</Botao><Botao onClick={() => onAcao({ tipo:"incluir", exId:id, novo }, escopo)}>Incluir</Botao></div></div> : <Escolher bib={bib} P={plano.periodizacao} atual={usados[usados.length - 1]} usados={usados} onFechar={onFechar} onEscolher={setId}/>; };
  // Ciclos detalhados ficam dentro do plano do ano, sem repetir na lista.
  const naLista = (p, todos) => !(p && p.periodizacao && p.periodizacao.anoId && todos.some((x) => x.id === p.periodizacao.anoId));

  const FimDeCiclo = ({ ano, i, assessments, programs, onMontar, onFechar, inicioDe }) => {
    const A = ano.anual, ant = A.ciclos[i - 1], prox = A.ciclos[i], [op, setOp] = useState("seguir"), [obj, setObj] = useState(prox.objetivo);
    const avs = (assessments || []).filter((a) => a.studentId === ano.studentId && a.date).sort((a, b) => a.date.localeCompare(b.date));
    const ini = inicioDe(i - 1), antes = avs.filter((a) => a.date <= maisDias(ini, 21)).pop(), depois = avs.filter((a) => a.date > maisDias(ini, 21)).pop();
    const linhas = antes && depois ? MEDIDAS.map(([k, n, un, s]) => { const a = parseFloat((antes.physical || {})[k]), b = parseFloat((depois.physical || {})[k]); return isNaN(a) || isNaN(b) ? null : { n, un, a, b, bom:(b - a) * s > 0, igual:a === b }; }).filter(Boolean) : [];
    const num = (v) => String(v).replace(".", ",");
    const plAnt = programs.find((p) => p.id === ant.planoId), RA = useRegs(plAnt ? [plAnt.id] : []), rs = plAnt && window.LVAlunoPlano ? LVAlunoPlano.regras.resumoCiclo(plAnt, RA.de(plAnt.id)) : null;
    const ops = [["seguir","Seguir o planejado", prox.nome + ", " + prox.sem + " semanas. Começa do nível em que o ciclo anterior terminou."]];
    if (!prox.transicao) ops.push(["repetir","Repetir a base","Mais 8 semanas de " + ant.nome.toLowerCase() + ", com exercícios novos. Para quem faltou muito ou ainda sente dor. As 8 semanas saem dos próximos ciclos."], ["mudar","Mudar o objetivo","Escolher outro objetivo para este ciclo."]);
    return <div><Caixa><h2 style={{ margin:"0 0 4px", fontSize:16 }}>O que mudou no ciclo {i}</h2>
      {linhas.length ? <div>{linhas.map((l) => <div key={l.n} style={{ display:"flex", alignItems:"center", gap:8, padding:"9px 0", borderBottom:"1px solid #f1f5f9", fontSize:14 }}><span style={{ flex:1, color:C.sub }}>{l.n}</span><span style={{ color:C.sub }}>{num(l.a)}</span><span aria-label="para">→</span><b style={{ minWidth:74, textAlign:"right" }}>{num(l.b)} {l.un}</b><span style={{ width:62, textAlign:"right", fontSize:12, fontWeight:700, color: l.igual ? C.sub : l.bom ? "#166534" : "#92400e" }}>{l.igual ? "igual" : l.bom ? "melhorou" : "atenção"}</span></div>)}<p style={{ margin:"8px 0 0", fontSize:12.5, color:C.sub }}>Avaliações de {br(antes.date)} e {br(depois.date)}.</p></div>
        : <p style={{ margin:0, fontSize:14, lineHeight:1.5, color:C.sub }}>{avs.length ? "Falta a avaliação do fim do ciclo. Você pode montar mesmo assim, mas o ideal é reavaliar antes." : "Este aluno ainda não tem avaliação. Com uma no início e outra no fim, a comparação aparece aqui."}</p>}
      </Caixa>
      {rs && <Caixa><h2 style={{ margin:"0 0 2px", fontSize:16 }}>Treinos e cargas</h2><Linha a="Treinos feitos" b={rs.feitos + " de " + rs.prev + " (" + rs.pct + "%)"}/>{rs.cargas.slice(0, 5).map((c) => <div key={c.id} style={{ display:"flex", alignItems:"baseline", gap:8, padding:"9px 0", borderBottom:"1px solid #f1f5f9", fontSize:14 }}><span style={{ flex:1, minWidth:0, color:C.sub }}>{c.nome}</span><span style={{ textAlign:"right" }}><b>{num(c.a)} → {num(c.b)} kg</b><span style={{ display:"block", fontSize:12, color:C.sub }}>{c.repsA === c.repsB ? c.repsA + " repetições" : c.repsA + " → " + c.repsB + " repetições"}</span></span></div>)}{rs.dores.length > 0 && <p style={{ margin:"10px 0 0", background:"#fef3c7", color:"#78350f", borderRadius:10, padding:"9px 12px", fontSize:13, lineHeight:1.45 }}><b>Dor anotada {rs.dores.length === 1 ? "1 vez" : rs.dores.length + " vezes"}:</b> {[...new Set(rs.dores.map((r) => r.dor))].slice(0, 4).join("; ")}</p>}{!rs.cargas.length && <p style={{ margin:"8px 0 0", fontSize:12.5, lineHeight:1.45, color:C.sub }}>A evolução das cargas aparece quando um exercício é registrado com peso em dois treinos ou mais.</p>}</Caixa>}
      <Rot>Como seguir</Rot>{ops.map(([id, n, d]) => { const on = op === id; return <button key={id} type="button" aria-pressed={on} onClick={() => setOp(id)} style={{ width:"100%", textAlign:"left", border:"2px solid " + (on ? C.btn : C.bd), background: on ? C.forcaBg : "#fff", borderRadius:14, padding:"12px 14px", marginBottom:9, fontFamily:"inherit", color:C.tx, cursor:"pointer" }}><b style={{ fontSize:15 }}>{n}</b><span style={{ display:"block", fontSize:13, lineHeight:1.45, color:C.sub, marginTop:3 }}>{d}</span></button>; })}
      {op === "mudar" && <Grupo t="Novo objetivo" cols={2} ops={OBJETIVOS.filter((o) => o.id !== "clin").map((o) => [o.id, o.nome])} v={obj} set={setObj}/>}
      <div style={{ display:"flex", gap:10, marginTop:6 }}><Botao sec onClick={onFechar}>Voltar</Botao><Botao onClick={() => onMontar(op, obj)}>Montar este ciclo</Botao></div></div>;
  };

  const VerAno = ({ ano, students, assessments, programs, setPrograms, bibCustom, nav }) => {
    const A = ano.anual, ciclos = A.ciclos, ln = linhaDoAno(ciclos), tot = ln[ln.length - 1].fim + 1, al = students.find((s) => s.id === ano.studentId);
    const [tela, setTela] = useState(null), [msg, setMsg] = useState(""), [ocup, setOcup] = useState(false), [pz, setPz] = useState({ data:"", n:2, manter:true });
    const dias = Math.floor((new Date(isoLocal(new Date()) + "T12:00:00") - new Date(A.inicio + "T12:00:00")) / 864e5), semHoje = Math.max(0, Math.min(tot - 1, Math.floor(dias / 7))), comecou = dias >= 0;
    const inicioDe = (i) => maisDias(A.inicio, ln[i].ini * 7), fimDe = (i) => maisDias(A.inicio, ln[i].fim * 7 + 6);
    const iAtual = Math.max(0, ln.findIndex((l) => semHoje <= l.fim)), plAtual = programs.find((p) => p.id === ciclos[iAtual].planoId), prox = ciclos.findIndex((c) => !c.planoId);
    const faltam = ln[iAtual].fim - semHoje;
    const gravar = async (itens, ok) => { setOcup(true); setMsg("Salvando..."); let bem = true; for (const x of itens) if (bem) bem = await D.ProgDB.save(x); setOcup(false); if (!bem) { setMsg("Não consegui salvar agora. Confira a internet e tente de novo."); return false; } guardar(setPrograms, programs, itens); setMsg(ok); return true; };
    const montar = (op, obj) => {
      const i = prox, ant = programs.find((p) => p.id === ciclos[i - 1].planoId); let cs = ciclos.map((c) => ({ ...c })), c = cs[i], P0 = ant ? ant.periodizacao : null;
      if (op === "repetir") { let tira = 8; const novo = { ...cs[i - 1], id:"r" + Date.now(), nome:ciclos[i - 1].nome + ", reforço", sem:8, pausas:[], planoId:null }; for (let k = i; k < cs.length && tira > 0; k++) { const t = Math.min(tira, Math.max(0, cs[k].sem - (cs[k].transicao ? 1 : 8))); cs[k].sem -= t; tira -= t; } cs.splice(i, 0, novo); c = novo; }
      if (op === "mudar") { const o = OBJETIVOS.find((x) => x.id === obj); c = cs[i] = { ...c, objetivo:obj, modelo:o.mod, tipos:o.tipos, nome:o.nome, nomeAluno:o.nome, fraseAluno:"Nova etapa do seu plano." }; }
      const h = ant ? herdar(ant) : {}; if (op === "repetir") h.continua = false;
      const base = P0 ? { sid:ano.studentId, nivel:P0.nivel, freq:P0.dias.filter(Boolean).length, equip:P0.equip, comp:P0.componentes, enfase:P0.enfase, metodos:P0.metodos, dias:[...P0.dias], div:P0.divisao, aer: ant.aerobio ? [...new Set(ant.aerobio.sessoes.map((x) => x.mod))] : ["caminhada"], modDia: ant.aerobio ? Object.fromEntries(ant.aerobio.sessoes.map((x) => [x.dia, x.mod])) : {}, corre:P0.corre, ondeCorre:P0.ondeCorre, ritmoCorrida:P0.ritmoCorrida, nadaHoje:P0.nadaHoje, piscina:P0.piscina, estilos:P0.estilos, acessorios:P0.acessorios, patologiaId:P0.patologiaId || "" } : { sid:ano.studentId };
      const t = linhaDoAno(cs)[i];
      nav("novo", { studentId:ano.studentId, cicloDe:{ ano, i, ciclos:cs, nome:c.nome, sugestao:c.modelo, transicao:!!c.transicao, base:{ ...base, ...h, objetivo:c.objetivo, tipos:c.tipos, modelo:c.modelo, ritmo: c.modelo === "mis" ? "sessao" : "semana", sem:c.sem, inicio:maisDias(A.inicio, t.ini * 7) } } });
    };
    const pausar = async () => {
      const k = Math.floor((new Date(pz.data + "T12:00:00") - new Date(A.inicio + "T12:00:00")) / 6048e5), i = ln.findIndex((l) => k >= l.ini && k <= l.fim); if (!pz.data || i < 0) return setMsg("Não achei essa data dentro do plano. Escolha outra.");
      if (k < (comecou ? semHoje : 0)) return setMsg("Não dá para marcar pausa numa semana que já passou.");
      const pl = programs.find((p) => p.id === ciclos[i].planoId); let depois = 0; if (pl) for (let w = 1; w <= ciclos[i].sem; w++) if (deslocW(ciclos[i].pausas, w) < k - ln[i].ini) depois = w;
      const r = pausarAno(A, pl, i, depois, pz.n, pz.manter), novoAno = { ...ano, anual:r.ano, semanas:linhaDoAno(r.ano.ciclos).pop().fim + 1 };
      const l2 = linhaDoAno(r.ano.ciclos), outros = r.ano.ciclos.map((c, j) => { const x = j !== i && c.planoId && programs.find((p) => p.id === c.planoId); const d = maisDias(A.inicio, l2[j].ini * 7); return x && x.dataInicio !== d ? { ...x, dataInicio:d } : null; }).filter(Boolean);
      const fim = br(maisDias(A.inicio, l2[l2.length - 1].fim * 7 + 6)); if (await gravar([...(r.plano && pl ? [r.plano] : []), ...outros, novoAno], "Pausa marcada. O plano termina em " + fim + "." + (pz.manter && r.sobrou ? " Não coube tudo: a data final andou " + r.sobrou + " semanas." : ""))) setTela(null);
    };
    useRegs(ciclos.map((c) => c.planoId).filter(Boolean));
    const remover = async () => { if (!window.confirm("Remover o plano inteiro, com todos os ciclos?")) return; const ids = [...ciclos.map((c) => c.planoId).filter(Boolean), ano.id]; for (const id of ids) if (!(await D.ProgDB.remove(id))) return setMsg("Não consegui remover agora. Tente de novo."); if (window.LVAlunoPlano) for (const id of ids) if (id !== ano.id) await LVAlunoPlano.regs.apagar(id); guardar(setPrograms, programs, [], ids); nav("lista"); };
    const cab = (t, s, v) => <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:12 }}><button type="button" aria-label="Voltar" onClick={v} style={{ width:44, height:44, border:"none", borderRadius:10, background:"#f1f5f9", color:"#334155", fontSize:22, fontWeight:700, cursor:"pointer" }}>‹</button><div style={{ flex:1, minWidth:0 }}><h1 style={{ margin:0, fontSize:18, lineHeight:1.2 }}>{t}</h1><div style={{ fontSize:13, color:C.sub }}>{s}</div></div></div>;
    const aviso = msg && <p role="status" style={{ margin:"0 0 12px", fontSize:13, fontWeight:700, color: msg.startsWith("Não") ? "#b91c1c" : "#166534" }}>{msg}</p>;
    if (tela === "ciclo") return <div>{cab("Próximo ciclo", ((al && al.name) || "Aluno") + ", depois do ciclo " + prox, () => setTela(null))}<FimDeCiclo ano={ano} i={prox} assessments={assessments} programs={programs} inicioDe={inicioDe} onFechar={() => setTela(null)} onMontar={montar}/></div>;
    if (tela === "pausa") return <div>{cab("Marcar pausa", "Viagem, doença ou férias", () => { setTela(null); setMsg(""); })}{aviso}<Caixa><label htmlFor="lvp-pz" style={{ display:"block", fontSize:13, fontWeight:700, color:C.sub, marginBottom:8 }}>Primeiro dia parado</label><input id="lvp-pz" type="date" value={pz.data} onChange={(e) => setPz({ ...pz, data:e.target.value })} style={{ width:"100%", minHeight:48, border:"1.5px solid #cbd5e1", borderRadius:11, padding:"0 12px", fontSize:16, fontWeight:700, background:"#fff", marginBottom:8 }}/><Passinho rot="Quantas semanas" v={pz.n} set={(v) => setPz({ ...pz, n:v })} min={1} max={8} passo={1} un="sem."/></Caixa>
      <Grupo t="E a data final?" cols={2} ops={[[true,"Manter"],[false,"Empurrar"]]} v={pz.manter} set={(v) => setPz({ ...pz, manter:v })}/><p style={{ margin:"-6px 0 16px", fontSize:13, lineHeight:1.45, color:C.sub }}>{pz.manter ? "O ciclo fica mais curto. Saem semanas normais; as fortes e as leves continuam." : "Tudo depois da pausa anda " + pz.n + (pz.n > 1 ? " semanas" : " semana") + "."} A pausa conta a semana inteira, e com 2 semanas ou mais a volta é leve.</p><div style={{ display:"flex", gap:10 }}><Botao sec onClick={() => { setTela(null); setMsg(""); }}>Cancelar</Botao><Botao disabled={!pz.data || ocup} onClick={pausar}>{ocup ? "Salvando..." : "Marcar pausa"}</Botao></div></div>;
    return <div>{cab(ano.titulo, ((al && al.name) || "Aluno") + ", " + br(A.inicio) + " a " + br(fimDe(ciclos.length - 1)), () => nav("lista"))}
      {!OFICIAL && <div style={{ background:"#F1F5F9", borderRadius:10, padding:"9px 12px", fontSize:13, color:"#334155", marginBottom:12 }}>Plano de teste: só você vê. Não aparece no app do aluno nem no painel oficial.</div>}{aviso}
      <BotaoAluno plano={plAtual || programs.find((p) => p.id === ciclos[0].planoId)} ano={ano} programs={programs} bibCustom={bibCustom} al={al}/>
      <Caixa><div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:8 }}><b style={{ fontSize:17 }}>{comecou ? "Semana " + (semHoje + 1) + " de " + tot : "Começa em " + br(A.inicio)}</b><span style={{ fontSize:13, color:C.sub }}>{comecou ? ciclos[iAtual].nome : tot + " semanas"}</span></div><Faixa ciclos={ciclos} marca={comecou ? semHoje : null}/></Caixa>
      {comecou && iAtual + 1 < ciclos.length && faltam <= 2 && <div style={{ background:"#fef3c7", color:"#78350f", borderRadius:12, padding:"11px 14px", fontSize:14, lineHeight:1.45, marginBottom:12 }}><b>Hora de reavaliar.</b> {faltam === 0 ? "Esta é a última semana do ciclo." : "O ciclo termina em " + faltam + (faltam > 1 ? " semanas." : " semana.")} {prox === iAtual + 1 ? "Faça a avaliação e monte o próximo." : "Faça a avaliação e confira se o próximo ciclo, que já está montado, ainda serve."}</div>}
      {ciclos.map((c, i) => { const det = !!c.planoId, at = comecou && i === iAtual, pas = somaPausa(c); return <button key={c.id} type="button" disabled={!det && i !== prox} onClick={() => det ? nav("ver", { id:c.planoId }) : setTela("ciclo")} style={{ width:"100%", display:"flex", gap:12, textAlign:"left", background:"#fff", border:"1px solid " + C.bd, borderRadius:14, padding:"12px 14px", marginBottom:9, fontFamily:"inherit", color:C.tx, cursor: det || i === prox ? "pointer" : "default" }}><span style={{ width:10, borderRadius:3, background:corCiclo(c, i), flexShrink:0 }}/><span style={{ flex:1, minWidth:0 }}><span style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:8 }}><b style={{ fontSize:15 }}>{c.transicao ? "" : (i + 1) + ". "}{c.nome}</b><span style={{ background: at ? C.tx : det ? "#dcfce7" : "#f1f5f9", color: at ? "#fff" : det ? "#166534" : "#334155", borderRadius:7, padding:"4px 9px", fontSize:12, fontWeight:700, whiteSpace:"nowrap" }}>{at ? "Em andamento" : comecou && ln[i].fim < semHoje ? "Concluído" : det ? "Montado" : "Linhas gerais"}</span></span><span style={{ display:"block", fontSize:13, lineHeight:1.45, color:C.sub, marginTop:3 }}>{br(inicioDe(i)).slice(0, 5)} a {br(fimDe(i)).slice(0, 5)}, {c.sem} semanas{pas ? " e " + pas + " de pausa" : ""}</span><span style={{ display:"block", fontSize:13, fontWeight:700, color: det || i === prox ? C.forca : C.sub, marginTop:2 }}>{det ? "Abrir o ciclo" : i === prox ? "Reavaliar e montar" : "Será montado depois do anterior"}</span></span></button>; })}
      <Outras lista={ano.outras || []} onSalvar={(l) => gravar([{ ...ano, outras:l }], "Atividades salvas.")}/>
      <div style={{ display:"flex", gap:10, marginTop:12 }}><Botao sec onClick={() => { setMsg(""); setPz({ ...pz, data: pz.data || isoLocal(new Date()) < A.inicio ? A.inicio : isoLocal(new Date()) }); setTela("pausa"); }}>Marcar pausa</Botao></div>
      {OFICIAL ? <div style={{ marginTop:12 }}><Visivel ano planos={ciclos.map((c) => programs.find((p) => p.id === c.planoId)).filter(Boolean)} onMudar={(v) => gravar(ciclos.map((c) => programs.find((p) => p.id === c.planoId)).filter(Boolean).map((p) => ({ ...p, ocultoAluno:v })), "Salvo.")}/></div> : null}
      {<div style={{ marginTop:16 }}><Grupo t="Mostrar o ano no app do aluno" cols={2} ops={[[true,"Mostrar"],[false,"Esconder"]]} v={A.alunoVe !== false} set={(v) => gravar([{ ...ano, anual:{ ...A, alunoVe:v } }], "Salvo.")}/><p style={{ margin:"-8px 0 14px", fontSize:12.5, color:C.sub }}>Escondido, o aluno vê só o ciclo em que está.</p></div>}
      <button type="button" onClick={remover} style={{ width:"100%", minHeight:48, borderRadius:12, border:"1.5px solid #fecaca", background:"#fff", color:"#b91c1c", fontFamily:"inherit", fontSize:14, fontWeight:700, cursor:"pointer" }}>Remover plano</button></div>;
  };

  // Decide a tela do programa: plano novo abre aqui; programa antigo (ou a edição de exercícios) abre na tela de sempre.
  const Ver = ({ Classico, classico, ...p }) => {
    const plano = p.programs.find((x) => x.id === p.programId);
    if (plano && ehAno(plano)) return <VerAno key={plano.id} ano={plano} {...p}/>;
    if (plano && ehPlano(plano) && !classico) return <VerPlano key={plano.id} plano={plano} {...p}/>;
    const nav = plano && ehPlano(plano) ? (pg, o) => pg === "lista" && D.LS.get("longevus_programs", []).some((x) => x.id === plano.id) ? p.nav("ver", { id:plano.id }) : p.nav(pg, o) : p.nav;
    return <Classico {...p} nav={nav}/>;
  };
  Object.assign(window.LVPeriodizacao, { iniciar, ehPlano, naLista, Assistente, VerPlano, Ver });
})();
