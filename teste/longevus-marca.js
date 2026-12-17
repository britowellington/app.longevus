/* Longevus: identidade do profissional (nome, CREF, especialidade, logo).
   Único lugar com os dados fixos do dono da plataforma. Todo o resto do app pergunta aqui.
   Painel: definido com o perfil de quem fez login. App do aluno: definido com o profissional do aluno.
   Na conta do dono, campo vazio no perfil usa o padrão abaixo. Nas outras contas, nunca usa os dados dele. */
(function () {
  if (window.LVMarca) return;
  var DONO_ID = "64f27a4b-4cba-450c-9e52-e799c3c0b8d8";
  var DONO = { nome: "Wellington Brito", legal: "Wellington Fabiano Brito", cref: "089836-G/SP", esp: "Envelhecimento e Longevidade" };
  var id = null, dados = {};
  var limpo = function (v) { return String(v == null ? "" : v).trim(); };
  var M = {
    DONO_ID: DONO_ID,
    // definir(id) troca o profissional; definir(id, perfil) completa os dados
    definir: function (novoId, perfil) {
      novoId = novoId ? String(novoId) : null;
      if (novoId !== id) { id = novoId; dados = {}; }
      if (perfil) for (var k in perfil) if (perfil[k] != null) dados[k] = perfil[k];
    },
    // sem ninguém definido (tela de login) vale o dono, como sempre foi
    get dono() { return !id || id === DONO_ID; },
    get nome() { return limpo(dados.nome) || limpo(dados.pix_merchant_name) || (M.dono ? DONO.nome : "Seu personal"); },
    get primeiro() { return M.nome === "Seu personal" ? "seu personal" : M.nome.split(/\s+/)[0]; },
    get legal() { return M.dono ? DONO.legal : M.nome; },
    get cref() { return limpo(dados.cref).replace(/^CREF\s*(n[º°.]*)?\s*:?\s*/i, "") || (M.dono ? DONO.cref : ""); },
    get esp() { return limpo(dados.especializacao) || (M.dono ? DONO.esp : ""); },
    get logo() { return limpo(dados.logo_url); },
    // logo do dono na conta do dono; nas outras, a do perfil ou as iniciais
    logoOu: function (logoDono) {
      if (M.dono) return logoDono;
      if (M.logo) return M.logo;
      var p = M.nome.split(/\s+/), ini = (p[0].charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : "")).toUpperCase().replace(/[<>&]/g, "");
      return "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" rx="44" fill="#1C1812"/><text x="100" y="128" font-family="Arial, sans-serif" font-size="80" font-weight="700" fill="#fff" text-anchor="middle">' + ini + "</text></svg>");
    },
    get crefTxt() { return M.cref ? "CREF " + M.cref : ""; },
    get cargo() { return ["Personal Trainer", M.crefTxt].filter(Boolean).join(" · "); },      // Personal Trainer · CREF X
    get assina() { return [M.nome, M.crefTxt].filter(Boolean).join(" · "); },                   // Nome · CREF X
    get credencial() { return M.nome + " — " + M.cargo; },                                      // Nome — Personal Trainer · CREF X
    get legalCargo() { return [M.nome, "Personal Trainer", M.crefTxt].filter(Boolean).join(", "); }, // Nome, Personal Trainer, CREF X
    // frases com artigo: "o Wellington" na conta do dono, só "Ana" nas outras
    se: function (doDono, dosOutros) { return M.dono ? doDono : dosOutros; },
    a: function (prep) { return M.dono ? prep + " " : ({ o: "", O: "", "do": "de ", Do: "De ", ao: "a ", pelo: "por " })[prep]; },
    get O() { var n = M.a("O") + M.primeiro; return n.charAt(0).toUpperCase() + n.slice(1); },
    get o() { return M.a("o") + M.primeiro; },
    // modelos de mensagem editáveis: tira o artigo antes de {personal} quando não é o dono
    modelo: function (t) {
      t = String(t || "");
      if (M.dono) return t;
      return t.replace(/\b([Dd])o (\{personal(?:_nome)?\})/g, "$1e $2").replace(/\bao (\{personal(?:_nome)?\})/g, "a $1").replace(/\bo (\{personal(?:_nome)?\})/g, "$1");
    },
    // textos de contrato: troca o nome do dono pelo do profissional
    contrato: function (t) {
      t = String(t || "");
      if (M.dono) return t;
      return t.split(DONO.legal).join(M.legal).split(DONO.nome + ", Personal Trainer, CREF " + DONO.cref).join(M.legalCargo).split(DONO.nome).join(M.nome);
    }
  };
  window.LVMarca = M;
})();
