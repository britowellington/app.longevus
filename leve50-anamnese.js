// ═══ Anamnese 50+ Leve e 50+ Forte ═══
// Aberta pelo longevus-questionario.html quando o questionário do aluno tem modelo "leve50" ou "forte50".
// As respostas ficam salvas no aparelho (localStorage) até o envio.
// Para trocar o vídeo de como medir a cintura, cole o link em VIDEO_CINTURA.
(function () {
  const VIDEO_CINTURA = "";
  const GIF_SENTAR = "elo-teste-sentar.webp";
  const { useState, useEffect, useRef } = React;
  const h = React.createElement;
  const C = { escuro: "#0F172A", laranja: "#FF5603", laranjaTxt: "#C2410C", laranjaClaro: "#FFF4EE", fundo: "#F4F5F7", borda: "#E2E8F0", cinza: "#475569", cinzaClaro: "#64748B", verde: "#16A34A", verdeClaro: "#DCFCE7", vermelho: "#DC2626", vermelhoClaro: "#FEE2E2" };

  const ETAPAS = ["Você e o seu objetivo", "Segurança", "Saúde da mulher 50+", "Rotina, sono e alimentação", "Onde e com o quê vai treinar", "Nutricionista e ponto de partida", "O que você espera"];
  const PARQ = [
    "Um médico já disse que você tem algum problema no coração?",
    "Sente dor no peito quando faz esforço físico?",
    "Sentiu dor no peito no último mês, mesmo parada?",
    "Já perdeu o equilíbrio por tontura ou desmaiou?",
    "Tem problema nos ossos ou articulações que piora com exercício?",
    "Toma remédio para pressão ou para o coração?",
    "Existe outro motivo para não fazer atividade física?"
  ];
  const EQUIP = ["Halteres", "Kettlebell", "Caneleiras", "Elásticos ou minibands", "Superband", "Fita de suspensão", "Step", "Bola suíça", "Colchonete", "Cadeira firme", "Bicicleta ergométrica", "Esteira", "Corda de pular", "Nenhum ainda"];
  const COM_PESO = { "Halteres": "Pesos dos halteres", "Kettlebell": "Peso do kettlebell", "Caneleiras": "Peso das caneleiras" };

  const VAZIO = {
    nascimento: "", profissao: "", horasSentada: "", objetivo: "", meta: "", porque: "",
    parq: [null, null, null, null, null, null, null], parqDetalhe: "",
    fase: "", reposicao: "", sintomas: [], osteo: "", fratura: "", ganhoBarriga: "",
    doencas: [], doencaOutra: "", remedios: "", remedioEmagrecer: "", dor: "", dorNota: "", cirurgias: "", quedas: "", exames: "",
    sonoHoras: "", sonoQualidade: "", estresse: "", refeicoes: "", agua: "", alcool: "", nutri: "", restricoes: "", desafioComida: "",
    jaPraticou: "", musculacao: "", local: "", academia: "", equipamentos: [], pesos: {}, espaco: "", comprarBasico: "", dias: "", tempoTreino: "", aerobico: [], naoGosta: "",
    nutriTem: [], peso: "", altura: "", cintura: "", quadril: "", braco: "", coxa: "", sentarLevantar: "",
    tentouAntes: "", desiste: "", valeuPena: "", compromisso: "", checkin: "", maisAlgo: "",
    decl: [false, false, false, false]
  };

  // ── Peças visuais ──
  const card = { background: "#fff", borderRadius: 16, padding: 14, display: "flex", flexDirection: "column", gap: 8 };
  const rotulo = (t, extra) => h("strong", { style: { fontSize: 14, lineHeight: 1.4 } }, t, extra ? h("span", { style: { fontWeight: 500, color: C.cinzaClaro } }, " " + extra) : null);
  const inputEst = { width: "100%", height: 46, borderRadius: 12, border: "1.5px solid " + C.borda, padding: "0 12px", fontSize: 16, fontWeight: 600, color: C.escuro, background: "#F8FAFC", outline: "none", fontFamily: "inherit" };
  const Texto = ({ valor, onChange, ph, tipo, modo }) => h("input", { type: tipo || "text", inputMode: modo, value: valor, placeholder: ph || "", onChange: (e) => onChange(e.target.value), style: inputEst });
  const Campo = ({ t, extra, children }) => h("div", { style: card }, rotulo(t, extra), children);
  const Chip = ({ ativo, onClick, children, larg }) => h("button", { type: "button", onClick, style: { minHeight: 40, padding: "6px 13px", borderRadius: larg ? 12 : 20, flex: larg ? 1 : "0 0 auto", border: "1.5px solid " + (ativo ? C.laranja : C.borda), background: ativo ? C.laranjaClaro : "#fff", color: ativo ? C.laranjaTxt : C.cinza, fontWeight: ativo ? 800 : 600, fontSize: 13.5, cursor: "pointer", fontFamily: "inherit", lineHeight: 1.25 } }, children);
  const Um = ({ opcoes, valor, onChange, larg }) => h("div", { style: { display: "flex", flexWrap: larg ? "nowrap" : "wrap", gap: 6 } }, opcoes.map((o) => h(Chip, { key: o, larg, ativo: valor === o, onClick: () => onChange(valor === o ? "" : o) }, o)));
  const Varios = ({ opcoes, valor, onChange, exclusivo }) => h("div", { style: { display: "flex", flexWrap: "wrap", gap: 6 } }, opcoes.map((o) => h(Chip, { key: o, ativo: valor.indexOf(o) >= 0, onClick: () => {
    if (valor.indexOf(o) >= 0) return onChange(valor.filter((x) => x !== o));
    if (exclusivo && o === exclusivo) return onChange([o]);
    onChange(valor.filter((x) => x !== exclusivo).concat(o));
  } }, o)));
  const SimNao = ({ valor, onChange }) => h("span", { style: { display: "flex", gap: 4, flexShrink: 0 } },
    h("button", { type: "button", onClick: () => onChange(true), style: { width: 52, height: 40, borderRadius: 10, border: "1.5px solid " + (valor === true ? C.vermelho : C.borda), background: valor === true ? C.vermelhoClaro : "#fff", color: valor === true ? "#991B1B" : C.cinzaClaro, fontWeight: 800, fontSize: 13, fontFamily: "inherit", cursor: "pointer" } }, "Sim"),
    h("button", { type: "button", onClick: () => onChange(false), style: { width: 52, height: 40, borderRadius: 10, border: "1.5px solid " + (valor === false ? C.verde : C.borda), background: valor === false ? C.verdeClaro : "#fff", color: valor === false ? "#166534" : C.cinzaClaro, fontWeight: 800, fontSize: 13, fontFamily: "inherit", cursor: "pointer" } }, "Não"));
  const Ico = (d, cor, tam) => h("svg", { width: tam || 18, height: tam || 18, viewBox: "0 0 24 24", fill: "none", stroke: cor || C.escuro, strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, h("path", { d }));

  // ── Cronômetro de 30 segundos do teste de sentar e levantar ──
  function Cronometro() {
    const [rest, setRest] = useState(null);
    const ref = useRef(null);
    useEffect(() => () => clearInterval(ref.current), []);
    const iniciar = () => {
      clearInterval(ref.current);
      setRest(30);
      ref.current = setInterval(() => setRest((r) => { if (r <= 1) { clearInterval(ref.current); try { navigator.vibrate && navigator.vibrate(400); } catch (e) {} return 0; } return r - 1; }), 1000);
    };
    const rodando = rest !== null && rest > 0;
    const txt = rest === null ? "Iniciar 30 segundos" : rest === 0 ? "Tempo! Fazer de novo" : rest + " s";
    return h("button", { type: "button", onClick: iniciar, style: { flex: 1, height: 48, borderRadius: 12, border: "1.5px solid " + C.escuro, background: rodando ? C.escuro : "#fff", color: rodando ? "#fff" : C.escuro, fontWeight: 800, fontSize: rodando ? 18 : 14, fontFamily: "inherit", cursor: "pointer" } }, txt);
  }

  function Leve50Anamnese({ token, firstName, rpc, onDone, programa }) {
    const forte = programa === "forte50";
    const NOME = forte ? "50+ Forte" : "50+ Leve";
    const INICIAL = forte ? { ...VAZIO, objetivo: "Ganhar massa muscular" } : VAZIO;
    const chave = "leve50_anamnese_" + token;
    const [r, setR] = useState(() => { try { const s = JSON.parse(localStorage.getItem(chave) || "null"); return s ? { ...INICIAL, ...s.r } : INICIAL; } catch (e) { return INICIAL; } });
    const [etapa, setEtapa] = useState(() => { try { const s = JSON.parse(localStorage.getItem(chave) || "null"); return s ? s.etapa || 0 : 0; } catch (e) { return 0; } });
    const [erro, setErro] = useState("");
    const [enviando, setEnviando] = useState(false);
    useEffect(() => { try { localStorage.setItem(chave, JSON.stringify({ r, etapa })); } catch (e) {} }, [r, etapa]);
    useEffect(() => { window.scrollTo(0, 0); }, [etapa]);
    const set = (k) => (v) => { setR((x) => ({ ...x, [k]: v })); setErro(""); };
    const casa = r.local === "Em casa" || r.local === "Mais de um lugar";
    const academia = r.local === "Na academia" || r.local === "Academia do condomínio" || r.local === "Mais de um lugar";

    const avancar = () => {
      if (etapa === 2 && r.parq.some((v) => v === null)) return setErro("Responda todas as perguntas de segurança.");
      if (etapa === 6 && !r.nutri) return setErro("Conte se já passou com nutricionista.");
      if (etapa === 6 && r.nutri === "Nunca passei" && (!r.peso || !r.altura)) return setErro("Informe o seu peso e a sua altura, mesmo que aproximados.");
      setErro("");
      setEtapa(etapa + 1);
    };

    const enviar = async () => {
      if (!r.decl[0] || !r.decl[1] || !r.decl[2]) return setErro("Para enviar, marque as três primeiras declarações.");
      setEnviando(true); setErro("");
      const num = (v) => { const n = parseFloat(String(v || "").replace(",", ".")); return isNaN(n) ? null : n; };
      const parq = {}; r.parq.forEach((v, i) => { parq["q" + (i + 1)] = v; });
      const doencas = r.doencas.filter((d) => d !== "Outra").concat(r.doencaOutra ? [r.doencaOutra] : []);
      const anamnese = {
        pathologies: doencas.join(", "),
        medications: r.remedios,
        surgeries: r.cirurgias,
        physActivityHistory: r.jaPraticou,
        physActivityType: r.aerobico.join(", "),
        physActivityFreq: r.dias,
        sleepHours: r.sonoHoras,
        sleepQuality: r.sonoQualidade,
        stressLevel: r.estresse,
        alcohol: r.alcool,
        mainComplaints: r.dor ? r.dor + (r.dorNota ? " (dor " + r.dorNota + "/10)" : "") : "",
        painLocation: r.dor,
        goals: [r.objetivo, r.meta].filter(Boolean).join(" · "),
        observations: [r.parqDetalhe, r.maisAlgo].filter(Boolean).join(" · ")
      };
      const leve50 = { ...r, programa: programa || "leve50", braco: num(r.braco), coxa: num(r.coxa), peso: num(r.peso), altura: num(r.altura), cintura: num(r.cintura), quadril: num(r.quadril), sentarLevantar: num(r.sentarLevantar), enviadoEm: new Date().toISOString() };
      const respostas = { modelo: programa || "leve50", anamnese, parq, funcRisk: { falls: r.quedas === "Sim" }, leve50 };
      const ok = await rpc("rpc_submit_questionario", { p_token: token, p_respostas: respostas });
      setEnviando(false);
      if (ok) { try { localStorage.removeItem(chave); } catch (e) {} onDone(); }
      else setErro("Não foi possível enviar. Verifique sua internet e tente de novo.");
    };

    // ── Boas-vindas ──
    if (etapa === 0) {
      return h("div", { style: { minHeight: "100vh", background: C.fundo, display: "flex", flexDirection: "column" } },
        h("div", { style: { background: C.escuro, color: "#fff", padding: "22px 22px 24px", display: "flex", flexDirection: "column", gap: 8 } },
          h("span", { style: { alignSelf: "flex-start", fontSize: 12, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "#FDBA74", border: "1px solid rgba(253,186,116,0.4)", padding: "6px 10px", borderRadius: 999 } }, NOME),
          h("div", { style: { fontSize: 15, color: "#CBD5E1", marginTop: 6 } }, "Olá" + (firstName ? ", " + firstName : "")),
          h("div", { style: { fontSize: 26, fontWeight: 800, lineHeight: 1.2 } }, "Vamos montar o seu ponto de partida"),
          h("div", { style: { fontSize: 15, lineHeight: 1.5, color: "#CBD5E1" } }, "É a partir daqui que eu monto o seu treino. As medidas e o teste de força a gente faz junto, na avaliação inicial.")),
        h("div", { style: { flex: 1, padding: "18px 18px 0", display: "flex", flexDirection: "column", gap: 12, maxWidth: 520, width: "100%", margin: "0 auto" } },
          h("div", { style: { background: "#fff", borderRadius: 14, padding: "12px 14px" } }, h("div", { style: { fontSize: 15, fontWeight: 800 } }, "7 etapas rápidas"), h("div", { style: { fontSize: 13, color: C.cinzaClaro, marginTop: 2 } }, "Suas respostas ficam salvas. Se parar, continua de onde parou.")),
          h("div", { style: { background: "#fff", borderRadius: 16, padding: "8px 16px" } }, ETAPAS.map((t, i) => h("div", { key: t, style: { display: "flex", alignItems: "center", gap: 12, padding: "8px 0", borderBottom: i < ETAPAS.length - 1 ? "1px solid #F1F5F9" : "none" } },
            h("span", { style: { width: 26, height: 26, borderRadius: 8, background: C.laranjaClaro, color: C.laranjaTxt, fontWeight: 800, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center" } }, i + 1),
            h("span", { style: { fontSize: 15, fontWeight: 600 } }, t)))),
          h("div", { style: { fontSize: 13, lineHeight: 1.5, color: C.cinza } }, "Depois, você assina o contrato do " + NOME + " e já entra no app.")),
        h("div", { style: { padding: "14px 18px 22px", maxWidth: 520, width: "100%", margin: "0 auto" } },
          h("button", { type: "button", onClick: () => setEtapa(1), style: { width: "100%", height: 56, borderRadius: 16, border: "none", background: C.laranja, color: "#fff", fontWeight: 800, fontSize: 19, fontFamily: "inherit", cursor: "pointer" } }, "Começar")));
    }

    // ── Conteúdo de cada etapa ──
    let titulo = ETAPAS[etapa - 1], sub = null, corpo;
    if (etapa === 1) {
      corpo = [
        h(Campo, { key: "a", t: "Data de nascimento" }, h(Texto, { valor: r.nascimento, onChange: set("nascimento"), tipo: "date" })),
        h(Campo, { key: "b", t: "Profissão e quantas horas por dia passa sentada" }, h(Texto, { valor: r.profissao, onChange: set("profissao"), ph: "Ex.: professora, umas 6 horas" })),
        h(Campo, { key: "c", t: "Seu principal objetivo nesses 6 meses" }, h(Um, { opcoes: forte ? ["Ganhar massa muscular", "Ganhar força", "Firmar braços e pernas", "Melhorar a postura", "Melhorar exames", "Outro"] : ["Emagrecer", "Diminuir a barriga", "Ganhar massa muscular", "Ganhar força e disposição", "Melhorar exames", "Outro"], valor: r.objetivo, onChange: set("objetivo") })),
        h(Campo, { key: "d", t: forte ? "Onde mais quer ver o resultado?" : "Quanto gostaria de perder de peso ou de cintura?", extra: forte ? null : "Pode ser uma estimativa" }, h(Texto, { valor: r.meta, onChange: set("meta"), ph: forte ? "Ex.: braços e pernas mais firmes" : "Ex.: 8 kg, ou 6 cm de cintura" })),
        h(Campo, { key: "e", t: "Por que isso é importante para você agora?" }, h(Texto, { valor: r.porque, onChange: set("porque") }))
      ];
    } else if (etapa === 2) {
      sub = "Se marcar \"Sim\" em alguma, eu peço uma liberação médica antes do primeiro treino.";
      corpo = [
        h("div", { key: "p", style: { background: "#fff", borderRadius: 16, padding: "4px 14px" } }, PARQ.map((q, i) => h("div", { key: i, style: { display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderBottom: i < PARQ.length - 1 ? "1px solid #F1F5F9" : "none" } },
          h("span", { style: { flex: 1, fontSize: 14, lineHeight: 1.4 } }, q),
          h(SimNao, { valor: r.parq[i], onChange: (v) => { const n = r.parq.slice(); n[i] = v; set("parq")(n); } })))),
        r.parq.some((v) => v === true) ? h("div", { key: "d", style: { background: "#FFF7ED", border: "1px solid #FED7AA", borderRadius: 14, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 6 } },
          h("strong", { style: { fontSize: 14, color: "#9A3412" } }, "Você marcou \"Sim\""),
          h("span", { style: { fontSize: 13, color: "#431407" } }, "Conte um pouco: o quê, onde e quando piora?"),
          h(Texto, { valor: r.parqDetalhe, onChange: set("parqDetalhe") })) : null
      ];
    } else if (etapa === 3) {
      sub = "Isso muda a escolha dos exercícios, a intensidade e o cuidado com os ossos.";
      corpo = [
        h(Campo, { key: "a", t: "Em que fase você está?" }, h(Um, { opcoes: ["Ainda menstruo", "Climatério", "Menopausa há menos de 5 anos", "Há mais de 5 anos", "Não sei"], valor: r.fase, onChange: set("fase") })),
        h(Campo, { key: "b", t: "Faz reposição hormonal?" }, h(Um, { larg: true, opcoes: ["Sim", "Não", "Já fiz e parei"], valor: r.reposicao, onChange: set("reposicao") })),
        h(Campo, { key: "c", t: "O que sente hoje?", extra: "Pode marcar mais de um" }, h(Varios, { exclusivo: "Nenhum", opcoes: ["Calorões", "Insônia", "Cansaço", "Inchaço", "Dor nas articulações", "Escape de urina no esforço", "Nenhum"], valor: r.sintomas, onChange: set("sintomas") })),
        h(Campo, { key: "d", t: "Osteopenia ou osteoporose?" }, h(Um, { larg: true, opcoes: ["Sim", "Não", "Nunca fiz o exame"], valor: r.osteo, onChange: set("osteo") }), h(Texto, { valor: r.fratura, onChange: set("fratura"), ph: "Teve fratura depois dos 40? Onde?" })),
        h(Campo, { key: "e", t: "Tem alguma doença diagnosticada?", extra: "Marque todas" }, h(Varios, { exclusivo: "Nenhuma", opcoes: ["Pressão alta", "Diabetes ou pré-diabetes", "Colesterol alto", "Hipotireoidismo", "Artrose", "Outra", "Nenhuma"], valor: r.doencas, onChange: set("doencas") }), r.doencas.indexOf("Outra") >= 0 ? h(Texto, { valor: r.doencaOutra, onChange: set("doencaOutra"), ph: "Qual?" }) : null),
        h(Campo, { key: "f", t: "Quais remédios toma regularmente?" }, h(Texto, { valor: r.remedios, onChange: set("remedios"), ph: "Nome e para que serve" })),
        h(Campo, { key: "g", t: "Usa ou já usou remédio para emagrecer?", extra: "Ozempic, Mounjaro ou similar" }, h(Um, { larg: true, opcoes: ["Uso hoje", "Já usei", "Nunca"], valor: r.remedioEmagrecer, onChange: set("remedioEmagrecer") })),
        h(Campo, { key: "h", t: "Sente alguma dor hoje? Onde?" }, h(Texto, { valor: r.dor, onChange: set("dor"), ph: "Se não sente, deixe em branco" }), r.dor ? h("div", null, h("div", { style: { fontSize: 13, color: C.cinza, margin: "4px 0 6px" } }, "De 0 a 10, quanto dói?"), h(Um, { opcoes: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], valor: r.dorNota, onChange: set("dorNota") })) : null),
        h(Campo, { key: "i", t: "Já fez alguma cirurgia? Qual e quando?" }, h(Texto, { valor: r.cirurgias, onChange: set("cirurgias") })),
        h(Campo, { key: "j", t: "Caiu alguma vez nos últimos 12 meses?" }, h(Um, { larg: true, opcoes: ["Sim", "Não"], valor: r.quedas, onChange: set("quedas") })),
        h(Campo, { key: "k", t: "Tem exames de sangue dos últimos 6 meses?" }, h(Um, { larg: true, opcoes: ["Sim, envio pelo WhatsApp", "Não"], valor: r.exames, onChange: set("exames") }))
      ];
    } else if (etapa === 4) {
      corpo = [
        h(Campo, { key: "a", t: "Quantas horas dorme por noite?" }, h(Um, { opcoes: ["Menos de 6", "6 a 7", "7 a 8", "Mais de 8"], valor: r.sonoHoras, onChange: set("sonoHoras") })),
        h(Campo, { key: "b", t: "Como é o seu sono?" }, h(Um, { larg: true, opcoes: ["Bom", "Regular", "Ruim"], valor: r.sonoQualidade, onChange: set("sonoQualidade") })),
        h(Campo, { key: "c", t: "Seu nível de estresse" }, h(Um, { larg: true, opcoes: ["Baixo", "Médio", "Alto"], valor: r.estresse, onChange: set("estresse") })),
        h(Campo, { key: "d", t: "Quantas refeições faz por dia? Costuma beliscar?" }, h(Texto, { valor: r.refeicoes, onChange: set("refeicoes"), ph: "Ex.: 4 refeições, belisco à tarde" })),
        h(Campo, { key: "e", t: "Quanto de água bebe por dia?" }, h(Um, { opcoes: ["Menos de 1 litro", "1 a 2 litros", "Mais de 2 litros"], valor: r.agua, onChange: set("agua") })),
        h(Campo, { key: "f", t: "Bebida alcoólica" }, h(Um, { opcoes: ["Não bebo", "1 a 2 vezes por semana", "3 ou mais vezes"], valor: r.alcool, onChange: set("alcool") })),
        h(Campo, { key: "h", t: "Tem alguma restrição ou alimento que não come?" }, h(Texto, { valor: r.restricoes, onChange: set("restricoes") })),
        h(Campo, { key: "i", t: "Seu maior desafio com a comida hoje" }, h(Texto, { valor: r.desafioComida, onChange: set("desafioComida"), ph: "Ex.: fome à noite, doce, fim de semana" }))
      ];
    } else if (etapa === 5) {
      corpo = [
        h(Campo, { key: "a", t: "Já pratica ou praticou atividade física?" }, h(Um, { opcoes: ["Nunca pratiquei", "Já pratiquei, parei", "De vez em quando", "Pratico hoje"], valor: r.jaPraticou, onChange: set("jaPraticou") })),
        h(Campo, { key: "b", t: "Já fez musculação?" }, h(Um, { opcoes: ["Nunca", "Menos de 6 meses", "Mais de 6 meses", "Faço hoje"], valor: r.musculacao, onChange: set("musculacao") })),
        h(Campo, { key: "c", t: "Onde você vai treinar?" }, h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 6 } }, ["Em casa", "Na academia", "Academia do condomínio", "Mais de um lugar"].map((o) => h(Chip, { key: o, larg: true, ativo: r.local === o, onClick: () => set("local")(r.local === o ? "" : o) }, o)))),
        academia ? h(Campo, { key: "d", t: "Qual academia?" }, h(Texto, { valor: r.academia, onChange: set("academia"), ph: "Nome e bairro" })) : null,
        casa ? h("div", { key: "e", style: { ...card, border: "1.5px solid #FED7AA" } }, rotulo("O que você tem em casa?", "Marque tudo"),
          h(Varios, { exclusivo: "Nenhum ainda", opcoes: EQUIP, valor: r.equipamentos, onChange: set("equipamentos") }),
          r.equipamentos.filter((e) => COM_PESO[e]).length ? h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8, marginTop: 2 } }, r.equipamentos.filter((e) => COM_PESO[e]).map((e) => h("label", { key: e, style: { display: "flex", flexDirection: "column", gap: 4, fontSize: 12.5, fontWeight: 600, color: C.cinza } }, COM_PESO[e], h("input", { type: "text", value: r.pesos[e] || "", placeholder: "Ex.: 2 kg e 4 kg", onChange: (ev) => set("pesos")({ ...r.pesos, [e]: ev.target.value }), style: { ...inputEst, height: 42, fontSize: 15 } })))) : null) : null,
        casa ? h(Campo, { key: "f", t: "Espaço livre em casa" }, h(Um, { larg: true, opcoes: ["Só para ficar de pé", "Dá para deitar no chão", "Bastante espaço"], valor: r.espaco, onChange: set("espaco") })) : null,
        casa && r.equipamentos.indexOf("Nenhum ainda") >= 0 ? h(Campo, { key: "g", t: "Topa comprar o básico (halteres e elástico) se eu indicar?" }, h(Um, { opcoes: ["Sim", "Prefiro só o peso do corpo"], valor: r.comprarBasico, onChange: set("comprarBasico") })) : null,
        h(Campo, { key: "h", t: "Quantos dias por semana consegue treinar?" }, h(Um, { larg: true, opcoes: ["2", "3", "4 ou mais"], valor: r.dias, onChange: set("dias") })),
        h(Campo, { key: "i", t: "Quanto tempo tem por treino?" }, h(Um, { larg: true, opcoes: ["30 min", "45 min", "1 hora"], valor: r.tempoTreino, onChange: set("tempoTreino") })),
        h(Campo, { key: "j", t: "Que aeróbico prefere?", extra: "Pode marcar mais de um" }, h(Varios, { opcoes: ["Caminhada", "Bicicleta", "Esteira ou elíptico", "Dança", "Natação ou hidro", "Outro"], valor: r.aerobico, onChange: set("aerobico") })),
        h(Campo, { key: "k", t: "Algum exercício que não gosta ou não consegue fazer?" }, h(Texto, { valor: r.naoGosta, onChange: set("naoGosta") }))
      ];
    } else if (etapa === 6) {
      sub = "As medidas e o teste de força eu faço com você na avaliação inicial, por vídeo ou pessoalmente. Aqui é só para eu me preparar.";
      const comNutri = r.nutri === "Sim, acompanho hoje" || r.nutri === "Já passei, mas parei";
      const toggleTem = (o) => set("nutriTem")(r.nutriTem.indexOf(o) >= 0 ? r.nutriTem.filter((x) => x !== o) : (o === "Nenhum desses" ? [o] : r.nutriTem.filter((x) => x !== "Nenhum desses").concat([o])));
      const medida = (k, t) => h("label", { style: { display: "flex", flexDirection: "column", gap: 4, fontSize: 12.5, fontWeight: 600, color: C.cinza } }, t, h("input", { type: "text", inputMode: "decimal", value: r[k], onChange: (e) => set(k)(e.target.value.replace(/[^\d,.]/g, "")), style: { ...inputEst, fontSize: 17, fontWeight: 700 } }));
      corpo = [
        h(Campo, { key: "a", t: "Já passou com nutricionista?" }, h(Um, { larg: true, opcoes: ["Sim, acompanho hoje", "Já passei, mas parei", "Nunca passei"], valor: r.nutri, onChange: set("nutri") })),
        comNutri ? h(Campo, { key: "b", t: "O que você tem em mãos?", extra: "Marque o que tiver" }, h("div", { style: { display: "flex", flexWrap: "wrap", gap: 8 } }, ["Plano alimentar (dieta)", "Bioimpedância", "Exames de sangue recentes", "Nenhum desses"].map((o) => { const on = r.nutriTem.indexOf(o) >= 0; return h("button", { key: o, type: "button", onClick: () => toggleTem(o), style: { padding: "10px 14px", borderRadius: 22, border: "1.5px solid " + (on ? C.laranja : C.borda), background: on ? C.laranjaClaro : "#fff", color: on ? C.laranjaTxt : C.escuro, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, o); }))) : null,
        comNutri ? h("div", { key: "c", style: { ...card, background: C.laranjaClaro } }, h("span", { style: { fontSize: 13.5, lineHeight: 1.5, color: "#9A3412" } }, "Deixe esses arquivos à mão para a nossa avaliação inicial. Eu registro tudo para acompanhar junto com o seu treino. O seu programa já inclui 2 consultas online com o nutricionista parceiro. Se preferir continuar com o seu, é só enviar o plano dele pelo app, em Calorias.")) : null,
        r.nutri === "Nunca passei" ? h("div", { key: "d", style: { ...card, background: C.laranjaClaro } }, h("span", { style: { fontSize: 13.5, lineHeight: 1.5, color: "#9A3412" } }, "Sem problema. O seu programa já inclui 2 consultas online com o nutricionista parceiro: uma logo depois da avaliação inicial e outra na semana 12.")) : null,
        r.nutri ? h("div", { key: "e", style: card },
          rotulo("Seu peso e a sua altura", r.nutri === "Nunca passei" ? "(podem ser aproximados)" : "(se souber)"),
          h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 } }, medida("peso", "Peso (kg)"), medida("altura", "Altura (cm)"))) : null
      ];
    } else if (etapa === 7) {
      const decl = ["As informações são verdadeiras e vou avisar se algo mudar na minha saúde.", "Entendo que o " + NOME + " é um programa de exercícios e não substitui acompanhamento médico ou nutricional.", "Se marquei \"Sim\" na segurança, vou enviar a liberação médica antes de começar.", "Autorizo o uso destes dados de saúde só para montar e acompanhar o meu treino (LGPD)."];
      corpo = [
        h(Campo, { key: "a", t: forte ? "O que já tentou antes para ganhar massa muscular?" : "O que já tentou antes para emagrecer?", extra: "O que funcionou e o que não" }, h(Texto, { valor: r.tentouAntes, onChange: set("tentouAntes") })),
        h(Campo, { key: "b", t: "O que costuma fazer você desistir?" }, h(Texto, { valor: r.desiste, onChange: set("desiste") })),
        h(Campo, { key: "c", t: "Daqui a 6 meses, o que precisa ter mudado para valer a pena?" }, h(Texto, { valor: r.valeuPena, onChange: set("valeuPena") })),
        h(Campo, { key: "d", t: "De 0 a 10, quanto está comprometida agora?" }, h(Um, { opcoes: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], valor: r.compromisso, onChange: set("compromisso") })),
        h(Campo, { key: "e", t: "Melhor dia e horário para o check-in semanal" }, h(Texto, { valor: r.checkin, onChange: set("checkin"), ph: "Ex.: segunda à noite" })),
        h(Campo, { key: "f", t: "Quer me contar mais alguma coisa?" }, h(Texto, { valor: r.maisAlgo, onChange: set("maisAlgo") })),
        h("div", { key: "g", style: card }, decl.map((t, i) => h("label", { key: i, style: { display: "flex", alignItems: "flex-start", gap: 10, fontSize: 13.5, lineHeight: 1.45, color: "#334155", padding: "4px 0", cursor: "pointer" } },
          h("input", { type: "checkbox", checked: r.decl[i], onChange: (e) => { const n = r.decl.slice(); n[i] = e.target.checked; set("decl")(n); }, style: { width: 22, height: 22, margin: 0, accentColor: C.laranja, flexShrink: 0, appearance: "auto" } }), t)))
      ];
    }

    const ultima = etapa === 7;
    return h("div", { style: { minHeight: "100vh", background: C.fundo, display: "flex", flexDirection: "column" } },
      h("div", { style: { background: "#fff", padding: "14px 18px", borderBottom: "1px solid " + C.borda, position: "sticky", top: 0, zIndex: 5 } },
        h("div", { style: { maxWidth: 520, margin: "0 auto", display: "flex", flexDirection: "column", gap: 10 } },
          h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } },
            h("button", { type: "button", onClick: () => { setErro(""); setEtapa(etapa - 1); }, style: { display: "inline-flex", alignItems: "center", gap: 6, height: 42, padding: "0 16px 0 10px", borderRadius: 21, border: "1.5px solid " + C.borda, background: "#fff", color: C.escuro, fontWeight: 700, fontSize: 14, fontFamily: "inherit", cursor: "pointer" } }, Ico("M15 18l-6-6 6-6"), "Voltar"),
            h("span", { style: { fontSize: 13, fontWeight: 700, color: C.cinza } }, "Etapa " + etapa + " de 7")),
          h("div", { style: { height: 6, borderRadius: 3, background: C.borda } }, h("div", { style: { width: Math.round(etapa / 7 * 100) + "%", height: 6, borderRadius: 3, background: C.laranja, transition: "width .3s" } })))),
      h("div", { style: { flex: 1, padding: "16px 18px 0", maxWidth: 520, width: "100%", margin: "0 auto", display: "flex", flexDirection: "column", gap: 10 } },
        h("div", { style: { fontSize: 22, fontWeight: 800 } }, titulo),
        sub ? h("div", { style: { fontSize: 14, lineHeight: 1.5, color: C.cinza } }, sub) : null,
        corpo),
      h("div", { style: { padding: "14px 18px 24px", maxWidth: 520, width: "100%", margin: "0 auto" } },
        erro ? h("div", { role: "alert", style: { background: "#FEF2F2", color: "#B91C1C", borderRadius: 12, padding: "10px 12px", fontSize: 14, marginBottom: 10 } }, erro) : null,
        h("button", { type: "button", disabled: enviando, onClick: ultima ? enviar : avancar, style: { width: "100%", height: 56, borderRadius: 16, border: "none", background: C.laranja, color: "#fff", fontWeight: 800, fontSize: 19, fontFamily: "inherit", cursor: "pointer", opacity: enviando ? 0.7 : 1 } }, ultima ? (enviando ? "Enviando..." : "Enviar e seguir para o contrato") : "Continuar")));
  }

  window.Leve50Anamnese = Leve50Anamnese;
})();
