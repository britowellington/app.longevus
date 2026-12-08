// Edge Function: ler-documento
// Lê um documento de saúde do aluno (exame, atestado, liberação, laudo, receita) em fotos ou PDF
// e devolve só o que está escrito nele, organizado. Não interpreta e não sugere nada. Nada é salvo aqui.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const MODELOS = [
  Deno.env.get("GEMINI_MODEL_DOC") || "",
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.8-flash",
].filter((m, i, a) => m && a.indexOf(m) === i);

const INSTRUCOES = `Você transcreve um documento de saúde de um paciente no Brasil (exame, atestado, liberação para atividade física, laudo, receita, encaminhamento).
Regra principal: copie apenas o que está escrito no documento. Não interprete, não diagnostique, não recomende e não complete nada que não esteja escrito. Campo sem informação fica vazio.
tipo: um destes valores: exame, atestado, liberacao, laudo, receita, encaminhamento, outro.
titulo: nome curto do documento, ex.: "Hemograma completo", "Atestado de aptidão física", "Ultrassom de joelho direito".
data_documento: data em que o documento foi emitido ou o exame coletado, no formato AAAA-MM-DD. validade: data final de validade se estiver escrita, AAAA-MM-DD, senão vazio.
medico, crm, especialidade, instituicao (laboratório, clínica ou hospital): como aparecem no documento.
resumo: 1 ou 2 frases neutras dizendo o que o documento é e o que ele registra, sem opinião.
exames: cada resultado com nome, valor, unidade e referencia (faixa de referência impressa). fora = true só quando o próprio documento marca o valor como alterado ou quando o valor está claramente fora da faixa de referência impressa; caso contrário false.
liberacao: "liberado", "liberado_com_restricoes", "nao_liberado" ou vazio, só se o documento disser isso. atividades: atividades citadas na liberação.
restricoes: cada restrição ou cuidado escrito pelo médico, como está no documento.
medicamentos: nome, dose e posologia como estão escritos.
conclusao: a conclusão ou impressão diagnóstica copiada do laudo, se houver.
Responda SOMENTE com JSON:
{"tipo":"exame","titulo":"","data_documento":"","validade":"","medico":"","crm":"","especialidade":"","instituicao":"","resumo":"","exames":[{"nome":"Glicose","valor":"98","unidade":"mg/dL","referencia":"70 a 99","fora":false}],"liberacao":"","atividades":"","restricoes":[""],"medicamentos":[{"nome":"","dose":"","posologia":""}],"conclusao":"","observacoes":""}`;

const resposta = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const txt = (v: unknown, n = 120) => String(v ?? "").trim().slice(0, n);
const dataIso = (v: unknown) => { const s = txt(v, 10); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : ""; };
const TIPOS = ["exame", "atestado", "liberacao", "laudo", "receita", "encaminhamento", "outro"];
const LIB = ["liberado", "liberado_com_restricoes", "nao_liberado"];
const extrair = (t: string) => {
  const l = t.replace(/```(json)?/gi, "").trim();
  try { return JSON.parse(l); } catch (_) { /* recorta */ }
  const a = l.indexOf("{"), b = l.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("sem JSON");
  return JSON.parse(l.slice(a, b + 1));
};
const limpar = (d: Record<string, unknown>) => ({
  tipo: TIPOS.includes(txt(d.tipo, 20)) ? txt(d.tipo, 20) : "outro",
  titulo: txt(d.titulo, 80),
  dataDocumento: dataIso(d.data_documento),
  validade: dataIso(d.validade),
  medico: txt(d.medico, 80), crm: txt(d.crm, 30), especialidade: txt(d.especialidade, 60), instituicao: txt(d.instituicao, 80),
  resumo: txt(d.resumo, 400),
  exames: (Array.isArray(d.exames) ? d.exames : []).slice(0, 80).map((e: Record<string, unknown>) => ({
    nome: txt(e.nome, 60), valor: txt(e.valor, 30), unidade: txt(e.unidade, 20), referencia: txt(e.referencia, 60), fora: e.fora === true,
  })).filter((e) => e.nome && e.valor),
  liberacao: LIB.includes(txt(d.liberacao, 30)) ? txt(d.liberacao, 30) : "",
  atividades: txt(d.atividades, 200),
  restricoes: (Array.isArray(d.restricoes) ? d.restricoes : []).map((r) => txt(r, 200)).filter(Boolean).slice(0, 20),
  medicamentos: (Array.isArray(d.medicamentos) ? d.medicamentos : []).slice(0, 20).map((m: Record<string, unknown>) => ({
    nome: txt(m.nome, 60), dose: txt(m.dose, 30), posologia: txt(m.posologia, 80),
  })).filter((m) => m.nome),
  conclusao: txt(d.conclusao, 600),
  observacoes: txt(d.observacoes, 400),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return resposta({ erro: "Método não permitido" }, 405);
  const chave = Deno.env.get("GEMINI_API_KEY");
  if (!chave) return resposta({ erro: "Chave GEMINI_API_KEY não configurada." }, 500);
  let e: { arquivos?: { data: string; mime: string }[] };
  try { e = await req.json(); } catch { return resposta({ erro: "Corpo inválido" }, 400); }
  const arqs = (Array.isArray(e.arquivos) ? e.arquivos : []).filter((a) => a && a.data).slice(0, 6);
  if (!arqs.length) return resposta({ erro: "Envie a foto ou o PDF do documento." }, 400);
  if (arqs.reduce((t, a) => t + a.data.length, 0) > 14_000_000) return resposta({ erro: "Arquivo muito grande. Envie menos páginas ou fotos menores." }, 413);
  const partes: unknown[] = [{ text: INSTRUCOES }];
  arqs.forEach((a) => partes.push({ inline_data: { mime_type: String(a.mime || "image/jpeg").slice(0, 40), data: a.data } }));
  const corpo = JSON.stringify({ contents: [{ role: "user", parts: partes }], generationConfig: { temperature: 0.1, responseMimeType: "application/json" } });
  let ultimo = "";
  const inicio = Date.now();
  for (const modelo of MODELOS) {
    const restante = 110000 - (Date.now() - inicio);
    if (restante < 5000) break;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), Math.min(60000, restante));
    try {
      const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + modelo + ":generateContent",
        { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": chave }, body: corpo, signal: ctrl.signal });
      clearTimeout(timer);
      if (!r.ok) { const t = await r.text(); ultimo = modelo + ": HTTP " + r.status + " " + t.replace(/\s+/g, " ").slice(0, 160); console.log("doc:", ultimo); continue; }
      const j = await r.json();
      const t = ((j?.candidates?.[0]?.content?.parts || []) as { text?: string; thought?: boolean }[]).filter((p) => !p.thought).map((p) => p.text || "").join("");
      const dados = limpar(extrair(t) as Record<string, unknown>);
      if (!dados.titulo && !dados.resumo && !dados.exames.length) { ultimo = modelo + ": vazio"; continue; }
      return resposta({ dados, modelo });
    } catch (err) {
      clearTimeout(timer);
      ultimo = modelo + ": " + (err instanceof Error ? err.message : String(err));
      console.log("doc:", ultimo);
    }
  }
  return resposta({ erro: "Não consegui ler o documento agora. Tente de novo com uma foto mais nítida.", detalhe: ultimo }, 503);
});
