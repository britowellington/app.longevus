// Edge Function: copilot-lead
// Copiloto de conversas de WhatsApp para os leads do Longevus.
// Ações: "primeira" (primeira mensagem), "entrada" (o lead chamou primeiro), "retomar" (lead sumiu), "analisar" (lê a resposta do lead e sugere a próxima), "transcrever" (áudio do Cérebro do Produto).
// Segredos necessários: GEMINI_API_KEY. Opcional: PROFESSOR_ID (só esse usuário pode usar).

const MODELOS = ["gemini-3.8-flash", "gemini-flash-latest", "gemini-flash-lite-latest"];
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models/";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const ETAPAS = [
  "Novo Lead",
  "Contato Iniciado",
  "Qualificado",
  "Aula Experimental Agendada",
  "Aula Experimental Realizada",
  "Proposta/Fechamento",
  "Cliente Fechado",
  "Follow-up/Recuperação",
  "Perdido/Sem Interesse",
];

const CLASSIFICACOES = [
  "Interessado",
  "Curioso",
  "Indeciso",
  "Cético",
  "Ocupado",
  "Quer saber preço",
  "Pediu desconto",
  "Não interessado",
  "Não respondeu",
];

const CONFIG_JSON = {
  responseMimeType: "application/json",
  responseSchema: {
    type: "OBJECT",
    properties: {
      classificacao: { type: "STRING", enum: CLASSIFICACOES },
      leitura: { type: "STRING" },
      mensagem: { type: "STRING" },
      etapaSugerida: { type: "STRING", enum: ETAPAS },
      proximoPasso: { type: "STRING" },
    },
    required: ["classificacao", "leitura", "mensagem", "etapaSugerida", "proximoPasso"],
  },
};

function resposta(corpo: unknown, status = 200) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

function usuarioDoToken(req: Request): string | null {
  try {
    const token = (req.headers.get("authorization") || "").replace("Bearer ", "");
    const payload = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload.sub || null;
  } catch {
    return null;
  }
}

function instrucaoSistema(produto: string) {
  return `Você é o Copiloto de conversas do Wellington Brito, personal trainer em São Bernardo do Campo, especialista em Envelhecimento e Longevidade, criador do método Longevus. Você escreve as mensagens de WhatsApp que o próprio Wellington vai enviar, em primeira pessoa, como se fosse ele.

O objetivo da conversa é levar o lead, com calma, a agendar uma aula experimental ou uma avaliação.

CONHECIMENTO DO PRODUTO (uso interno, não repetir para o lead):
${produto || "Personal trainer com foco em adultos 50+, treino neurofuncional, força, equilíbrio e autonomia no dia a dia. Filosofia: autonomia é o melhor resultado."}

REGRAS OBRIGATÓRIAS:
1. A apresentação pessoal é exclusiva da primeira mensagem. Depois disso, nunca se reapresente nem repita a descrição do serviço.
2. Leia todo o histórico. Não repita o que já foi dito, não reinicie o assunto e não volte a explicações anteriores.
3. Depois da primeira mensagem, siga esta lógica: valide ou reconheça o que o lead disse, responda de forma direta e termine com uma pergunta que conduza naturalmente ao agendamento.
4. Tom humano, acolhedor, consultivo e respeitoso, adequado a adultos de 50 anos ou mais. Sem pressão, sem parecer roteiro. Português natural do Brasil.
5. Foque em apenas uma dor ou objetivo por mensagem.
6. Não mencione preços, planos ou descontos. Se o lead perguntar valor, acolha a pergunta e explique que o valor depende do que ele precisa, que isso fica claro na aula experimental ou avaliação, e convide para agendar.
7. Não use termos técnicos. Fale de ganhos práticos do cotidiano: subir escada, carregar sacola, brincar com os netos, ter segurança para caminhar.
8. Formato: texto puro, um parágrafo único e fluido, curto como uma mensagem real de WhatsApp. Proibido emojis, asteriscos, sublinhados, listas, títulos, travessões ou qualquer formatação.
9. Descubra o que o lead valoriza antes de apresentar o serviço. Quando ele revelar o que importa para ele (atenção, segurança, paciência, resultado, pontualidade, preço justo), cite isso na sua leitura e reforce esses pontos nas mensagens seguintes, em vez de falar de tudo.
10. Nunca mande mensagem de cobrança, como "alguma novidade?", "conseguiu analisar?", "conseguiu decidir?" ou "você ainda tem interesse?". Toda mensagem precisa dar ao lead um motivo para responder: uma pergunta melhor ou algo útil. Pergunta boa abre conversa, pressão encerra.
11. Se o lead pedir desconto, nunca diga sim e nunca diga não. Concorde sem dar o desconto ("consigo trabalhar o valor com você") e pergunte, com interesse genuíno, o que ele gostaria de tirar da entrega, por exemplo uma das sessões da semana, as reavaliações periódicas ou o acompanhamento pelo app. O valor só muda se a entrega mudar: quem paga menos leva menos. Não invente valores nem percentuais.`;
}

function descreverLead(lead: any) {
  const partes = [
    "Nome: " + (lead.nome || "não informado"),
    lead.idade ? "Idade: " + lead.idade : "",
    lead.sexo ? "Sexo: " + lead.sexo : "",
    lead.origem ? "Origem: " + lead.origem : "",
    lead.indicadoPor ? "Indicado por: " + lead.indicadoPor : "",
    lead.objetivo ? "Objetivo: " + lead.objetivo : "",
    lead.dor ? "Necessidade/dor: " + lead.dor : "",
    lead.temperatura ? "Temperatura: " + lead.temperatura : "",
    lead.etapa ? "Etapa atual: " + lead.etapa : "",
  ];
  return partes.filter(Boolean).join("\n");
}

function descreverHistorico(conversas: any[]) {
  if (!conversas || !conversas.length) return "Início da conversa";
  return conversas
    .map((c) => (c.enviada ? "Wellington: " + c.enviada + "\n" : "") + "Lead: " + (c.resposta || "(sem resposta)"))
    .join("\n---\n");
}

async function chamarGemini(body: unknown) {
  const chave = Deno.env.get("GEMINI_API_KEY");
  if (!chave) throw new Error("GEMINI_API_KEY não configurada");
  let ultimoErro = "";
  for (const modelo of MODELOS) {
    try {
      const r = await fetch(GEMINI_BASE + modelo + ":generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": chave },
        body: JSON.stringify(body),
      });
      const json = await r.json();
      if (!r.ok) {
        ultimoErro = json?.error?.message || "Erro " + r.status;
        if (r.status === 401 || r.status === 403) break;
        continue;
      }
      const texto = (json?.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || "").join("");
      if (texto.trim()) return texto.trim();
      ultimoErro = modelo + " respondeu vazio";
    } catch (e) {
      ultimoErro = String((e as Error).message || e);
    }
  }
  throw new Error(ultimoErro || "Erro no Gemini");
}

function limparMensagem(t: string) {
  return t.replace(/[*_#`]/g, "").replace(/\s*[—–]\s*/g, ", ").replace(/\s+\n/g, "\n").trim();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return resposta({ erro: "Método não permitido" }, 405);

  const professor = Deno.env.get("PROFESSOR_ID");
  if (professor && usuarioDoToken(req) !== professor) return resposta({ erro: "Acesso negado" }, 403);

  try {
    const { acao, lead, produto, respostaLead, quemFala, tema, prazo, audioBase64, mimeType } = await req.json();

    if (acao === "primeira") {
      const prompt = `Gere a PRIMEIRA MENSAGEM de WhatsApp para este lead.

${descreverLead(lead || {})}

ESTRUTURA:
1. Comece com uma apresentação curta e natural: "Oi, [primeiro nome], tudo bem? Aqui é o Wellington, personal trainer" e, se houver indicação, cite quem indicou de forma natural.
2. Em seguida, conecte de forma sutil com o objetivo ou a dor mais relevante, sem listar problemas.
3. Termine com uma pergunta aberta que convide a responder.`;
      const texto = await chamarGemini({
        systemInstruction: { parts: [{ text: instrucaoSistema(produto) }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      });
      return resposta({ mensagem: limparMensagem(texto) });
    }

    if (acao === "analisar") {
      if (!respostaLead) return resposta({ erro: "Resposta do lead vazia" }, 400);
      const prompt = `${descreverLead(lead || {})}

HISTÓRICO DA CONVERSA:
${descreverHistorico(lead?.conversas)}

RESPOSTA MAIS RECENTE DO LEAD:
"${respostaLead}"

TAREFA:
1. Classifique a intenção do lead.
2. Explique em uma ou duas frases a sua leitura (para o Wellington, não para o lead).
3. Gere UMA ÚNICA próxima mensagem pronta para enviar, seguindo todas as regras.
4. Sugira a etapa do funil mais adequada agora.
5. Diga em poucas palavras o próximo passo esperado.`;
      const texto = await chamarGemini({
        systemInstruction: { parts: [{ text: instrucaoSistema(produto) }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: CONFIG_JSON,
      });
      let dados: any;
      try {
        dados = JSON.parse(texto);
      } catch {
        return resposta({ erro: "A IA respondeu fora do formato. Tente de novo." }, 502);
      }
      dados.mensagem = limparMensagem(dados.mensagem || "");
      return resposta(dados);
    }

    if (acao === "entrada") {
      if (!respostaLead) return resposta({ erro: "Mensagem do lead vazia" }, 400);
      const prompt = `O LEAD ENTROU EM CONTATO PRIMEIRO pelo WhatsApp. Esta é a primeira resposta do Wellington.

${descreverLead(lead || {})}
${quemFala === "familiar" ? "Quem está escrevendo é um familiar buscando o serviço para outra pessoa (ex.: filho ou filha para o pai ou a mãe). Fale com quem escreveu e pergunte sobre a pessoa que vai treinar." : "Quem está escrevendo é a própria pessoa que vai treinar."}
${tema ? "Tema do anúncio ou conteúdo que trouxe o lead: " + tema : ""}

MENSAGEM QUE O LEAD ENVIOU:
"${respostaLead}"

COMO ABRIR, CONFORME A ORIGEM:
- Indicação: nunca responda só "que legal, como posso te ajudar?". Responda com entusiasmo e pergunte o que quem indicou falou sobre o Wellington que fez a pessoa querer entrar em contato. Tom de referência: "Poxa, que bacana! Mas me conta uma coisa, o que a Maria te falou sobre mim que fez você querer me chamar?". A resposta dela vai mostrar o que ela valoriza.
- Anúncio: agradeça o contato e cite o tema do anúncio, perguntando o que mais chamou a atenção.
- Instagram (post ou reels): diga que é bom o conteúdo ter chegado até a pessoa e pergunte o que ela gostaria de melhorar no dia a dia.
- Academia ou condomínio: pergunte se já treina por lá ou se estaria começando.
- Ex-aluno: demonstre alegria genuína com o retorno e pergunte o que motivou voltar agora.
- Pergunta de preço logo de cara: acolha, explique que o valor depende do formato ideal para a pessoa e pergunte o objetivo.
- Mensagem genérica ("oi", "quero informações"): agradeça e peça para a pessoa contar um pouco sobre ela e o que a fez procurar um personal.

ESTRUTURA DA RESPOSTA:
1. Cumprimente pelo primeiro nome e agradeça o contato.
2. Apresente-se em poucas palavras: "aqui é o Wellington".
3. Acolha o que a pessoa disse, seguindo a orientação da origem.
4. Termine com UMA pergunta. Na indicação, a pergunta é sobre o que quem indicou falou; nos outros casos, sobre o objetivo ou a situação.

TAREFA: classifique a intenção do lead, explique sua leitura em uma ou duas frases (para o Wellington), gere a resposta pronta para enviar, sugira a etapa do funil e o próximo passo.`;
      const texto = await chamarGemini({
        systemInstruction: { parts: [{ text: instrucaoSistema(produto) }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: CONFIG_JSON,
      });
      let dados: any;
      try {
        dados = JSON.parse(texto);
      } catch {
        return resposta({ erro: "A IA respondeu fora do formato. Tente de novo." }, 502);
      }
      dados.mensagem = limparMensagem(dados.mensagem || "");
      return resposta(dados);
    }

    if (acao === "retomar") {
      const prompt = `O LEAD PAROU DE RESPONDER. Na maioria das vezes ele não perdeu o interesse: voltou para a rotina (família, trabalho, saúde) e a conversa deixou de ser prioridade. Ele também pode não saber o que responder ou não querer explicar por que ainda não decidiu.

${descreverLead(lead || {})}

HISTÓRICO DA CONVERSA:
${descreverHistorico(lead?.conversas)}

${prazo ? "Existe um prazo real para a condição oferecida: " + prazo + ". Pode mencioná-lo, sem pressionar." : "NÃO existe prazo ou validade real. Não invente prazo nem urgência."}

Gere TRÊS mensagens alternativas de retomada, todas sem cobrar resposta:
1. semPressao: tire a pressão da conversa. Mostre que respeita o tempo da pessoa, deixe a porta aberta e deixe claro qual seria o próximo passo quando fizer sentido para ela.
2. comValor: volte entregando algo útil ligado à dor ou ao objetivo que o lead contou. Comece com algo como "lembrei do que você me contou sobre..." e traga uma dica prática curta, dentro da própria mensagem. Não pergunte sobre compra, plano ou aula.
3. comPergunta: uma única pergunta curta e respeitosa que ajude a trazer à tona o que está travando a decisão, adaptada ao que já foi conversado. Referências de tom: "Percebi que nossa conversa ficou em aberto. Existe algum ponto que esteja impedindo você de avançar?", "O que você precisaria ver ou entender para decidir com mais segurança?", "Talvez eu não tenha explicado tudo da melhor forma. O que ficou faltando para você se sentir confortável?", "Ainda faz sentido cuidar disso agora ou sua prioridade mudou?", "Se eu pudesse esclarecer apenas uma dúvida sua agora, qual seria?".

Na leitura, diga em uma frase qual das três você usaria agora e por quê.`;
      const texto = await chamarGemini({
        systemInstruction: { parts: [{ text: instrucaoSistema(produto) }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            properties: {
              semPressao: { type: "STRING" },
              comValor: { type: "STRING" },
              comPergunta: { type: "STRING" },
              leitura: { type: "STRING" },
            },
            required: ["semPressao", "comValor", "comPergunta", "leitura"],
          },
        },
      });
      let dados: any;
      try {
        dados = JSON.parse(texto);
      } catch {
        return resposta({ erro: "A IA respondeu fora do formato. Tente de novo." }, 502);
      }
      dados.semPressao = limparMensagem(dados.semPressao || "");
      dados.comValor = limparMensagem(dados.comValor || "");
      dados.comPergunta = limparMensagem(dados.comPergunta || "");
      return resposta(dados);
    }

    if (acao === "transcrever") {
      if (!audioBase64) return resposta({ erro: "Áudio vazio" }, 400);
      const texto = await chamarGemini({
        contents: [{
          role: "user",
          parts: [
            { inlineData: { mimeType: (mimeType || "audio/webm").split(";")[0], data: audioBase64 } },
            { text: "Transcreva este áudio em que um personal trainer descreve um serviço. Organize em texto corrido: o que é, para quem é, que problema resolve e diferenciais. Retorne só o texto." },
          ],
        }],
      });
      return resposta({ texto });
    }

    return resposta({ erro: "Ação desconhecida" }, 400);
  } catch (e) {
    return resposta({ erro: String((e as Error).message || e) }, 500);
  }
});
