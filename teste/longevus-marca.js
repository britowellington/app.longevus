/* Longevus: identidade do profissional (nome, CREF, especialidade, logo).
   Único lugar com os dados fixos do dono da plataforma. Todo o resto do app pergunta aqui.
   Painel: definido com o perfil de quem fez login. App do aluno: definido com o profissional do aluno.
   Na conta do dono, campo vazio no perfil usa o padrão abaixo. Nas outras contas, nunca usa os dados dele. */
(function () {
  if (window.LVMarca) return;
  var DONO_ID = "64f27a4b-4cba-450c-9e52-e799c3c0b8d8";
  var DONO = { nome: "Wellington Brito", legal: "Wellington Fabiano Brito", cref: "089836-G/SP", esp: "Envelhecimento e Longevidade" };
  var id = null, dados = {}, linkId = null, linkDados = {};
  var SUPA = "https://jpduxfbigcdxmtcozqpp.supabase.co", KEY = "sb_publishable_VZSgcxu5ps3eR9UAjuRr4Q_B65WTx_h";
  var TESTE = /-teste\.html$/.test(location.pathname || "");
  var BASE = location.origin + String(location.pathname || "").replace(/[^/]*$/, "");
  // Módulos que o ADM liga e desliga. O que não está aqui é base e fica sempre ligado:
  // alunos, programa, biblioteca, treinos prontos, questionários, app do aluno e perfil.
  var MODULOS = [
    { k: "agenda", g: "Atendimento", nome: "Agenda", desc: "Horários, sessões do dia e horários livres" },
    { k: "presencial", g: "Atendimento", nome: "Treino presencial", desc: "Check-in e check-out da sessão na ficha do aluno" },
    { k: "grupo", g: "Atendimento", nome: "Aulas em circuito", desc: "Turmas, estações e cronômetro" },
    { k: "acompanhamento", g: "Atendimento", nome: "Acompanhamento online", desc: "Sumidos, bem-estar, passos e monitoramento" },
    { k: "avaliacao", g: "Avaliação", nome: "Avaliação funcional", desc: "Testes, relatórios e evolução dos testes" },
    { k: "corpo", g: "Avaliação", nome: "Corpo e peso", desc: "Medidas, bioimpedância e registro de peso" },
    { k: "documentos", g: "Avaliação", nome: "Documentos", desc: "Exames e atestados. A leitura usa a sua conta de IA" },
    { k: "financeiro", g: "Negócio", nome: "Financeiro", desc: "Cobranças, recebimentos e saídas" },
    { k: "contratos", g: "Negócio", nome: "Contratos", desc: "Modelos e assinatura no app do aluno" },
    { k: "leads", g: "Negócio", nome: "Leads", desc: "Funil de novos alunos" },
    { k: "vitrine", g: "Negócio", nome: "Vitrine e parceiros", desc: "Ofertas no app do aluno" },
    { k: "calorias", g: "Extras", nome: "Calorias", desc: "Refeições por foto. Usa a sua conta de IA" },
    { k: "mente", g: "Extras", nome: "Mente Ativa", desc: "Jogos de memória e atenção" }
  ];
  var PACOTES = {
    "Presencial": ["agenda", "presencial", "grupo", "avaliacao", "corpo"],
    "Online": ["agenda", "acompanhamento", "avaliacao", "corpo"],
    "Os dois": ["agenda", "presencial", "grupo", "acompanhamento", "avaliacao", "corpo", "documentos"],
    "Completo": MODULOS.map(function (m) { return m.k; })
  };
  var PADRAO = PACOTES["Os dois"];
  var PAGINAS = { leads: "leads", condominios: "_dono", extmenteativa: "_dono", agenda: "agenda", assessments: "avaliacao", newAssessment: "avaliacao", reports: "avaliacao",
    daily: "acompanhamento", cognitivehub: "mente", extcircuito: "grupo", extcronometro: "grupo", documents: "documentos", vitrine: "vitrine", contrato: "contratos", financeiro: "financeiro" };
  var ABAS = { presencial: "presencial", agenda: "agenda", bemestar: "acompanhamento", passos: "acompanhamento", "evolucao:testes": "avaliacao", aval: "avaliacao", antro: "corpo",
    doc: "documentos", parceiro: "vitrine", alim: "calorias", vitrine: "vitrine", contrato: "contratos", pagador: "contratos" };
  var CARDS = { hoje: "agenda", receber: "financeiro", renov: "contratos", sumidos: "acompanhamento", reav: "avaliacao" };
  var ATALHOS = { "Agenda": "agenda", "Horários": "agenda", "Cronômetro": "grupo", "Avaliação": "avaliacao" };
  var limpo = function (v) { return String(v == null ? "" : v).trim(); };
  var M = {
    DONO_ID: DONO_ID,
    // definir(id) troca o profissional; definir(id, perfil) completa os dados
    definir: function (novoId, perfil) {
      novoId = novoId ? String(novoId) : linkId;
      if (novoId !== id) { id = novoId; dados = {}; if (id && id === linkId) for (var j in linkDados) dados[j] = linkDados[j]; }
      if (perfil) for (var k in perfil) if (perfil[k] != null) dados[k] = perfil[k];
    },
    MODULOS: MODULOS, PACOTES: PACOTES, PADRAO: PADRAO, TESTE: TESTE,
    // módulos liberados: o dono tem tudo; sem configuração salva, vale o padrão
    get modulos() { return Array.isArray(dados.modulos) ? dados.modulos : PADRAO; },
    tem: function (k) { return M.dono || M.modulos.indexOf(k) >= 0; },
    pode: function (mapa, k) { var m = mapa[k]; return !m || (m === "_dono" ? M.dono : M.tem(m)); },
    pagina: function (p) { return M.pode(PAGINAS, p); },
    cards: function (lista) { return M.dono ? lista : lista.filter(function (c) { return M.pode(CARDS, c.k); }); },
    atalhos: function (lista) { return M.dono ? lista : lista.filter(function (a) { return M.pode(ATALHOS, a[0]); }); },
    barra: function (itens) {
      if (M.dono) return itens;
      var r = itens.filter(function (i) { return M.pagina(i.id); });
      if (!M.tem("financeiro") && M.tem("agenda")) r.push({ id: "agenda", label: "Agenda", icon: "calendar" });
      return r;
    },
    menu: function (itens) {
      if (M.dono) return itens;
      return itens.map(function (i) { return i.group ? Object.assign({}, i, { items: i.items.filter(function (x) { return M.pagina(x.id); }) }) : i; })
        .filter(function (i) { return i.group ? i.items.length : M.pagina(i.id); });
    },
    abas: function (grupos) {
      if (M.dono) return grupos;
      return grupos.map(function (g) { return Object.assign({}, g, { subs: g.subs.filter(function (x) { return M.pode(ABAS, x[0]); }) }); }).filter(function (g) { return g.subs.length; });
    },
    abaAluno: function (st) { return [st[0] === "alimentacao" && !M.tem("calorias") ? "inicio" : st[0], st[1]]; },
    itens: function (lista) { return M.tem("vitrine") ? lista : []; },
    // ---------- link próprio do profissional ----------
    get alvo() { return linkId || DONO_ID; },
    get linkId() { return linkId; },
    get slug() { return limpo(dados.slug); },
    linkDe: function (slug) { return BASE + (TESTE ? "aluno-teste.html" : "aluno.html") + (slug ? "?p=" + encodeURIComponent(slug) : ""); },
    get linkAluno() { return M.linkDe(M.dono ? "" : M.slug); },
    // app do aluno: busca marca e módulos do profissional do aluno
    carregar: function (profId, headers) {
      if (!profId || String(profId) === DONO_ID) return Promise.resolve();
      return fetch(SUPA + "/rest/v1/rpc/get_marca_profissional", { method: "POST", headers: headers, body: JSON.stringify({ prof_id: profId }) })
        .then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { M.definir(profId, d || {}); }).catch(function () { M.definir(profId); });
    },
    // painel: módulos e link de quem fez login
    carregarConfig: function (uid, headers) {
      if (!uid || String(uid) === DONO_ID) { M.salvar(); return Promise.resolve(); }
      return fetch(SUPA + "/rest/v1/profissionais_config?select=slug,modulos&owner_id=eq." + uid, { headers: headers })
        .then(function (r) { return r.ok ? r.json() : []; }).then(function (l) { M.definir(uid, l && l[0] || {}); M.salvar(); }).catch(function () { M.salvar(); });
    },
    // as páginas que abrem fora do painel (Programa, Biblioteca...) leem daqui
    salvar: function () { try { localStorage.setItem("lv_marca_painel", JSON.stringify({ id: id, d: { modulos: dados.modulos, nome: dados.nome, slug: dados.slug } })); } catch (e) {} },
    lerSalvo: function () { try { var x = JSON.parse(localStorage.getItem("lv_marca_painel") || "null"); if (x && x.id) M.definir(x.id, x.d); } catch (e) {} },
    // cada conta com o seu cache: ao trocar de login no mesmo aparelho, guarda o de uma e devolve o da outra
    trocarConta: function (uid) {
      if (!uid) return false;
      uid = String(uid);
      try {
        var LSG = window.localStorage, atual = LSG.getItem("lv_cache_de"), chaves = [], i, k;
        for (i = 0; i < LSG.length; i++) { k = LSG.key(i); if (k.indexOf("longevus_") === 0 && k !== "longevus_exercicios_biblioteca") chaves.push(k); }
        if (!atual) atual = chaves.length ? DONO_ID : uid;
        LSG.setItem("lv_cache_de", uid);
        if (atual === uid) return false;
        chaves.forEach(function (c) { var v = LSG.getItem(c); LSG.removeItem(c); try { LSG.setItem("lvg:" + atual + ":" + c, v); } catch (e) {} });
        var pre = "lvg:" + uid + ":", volta = [];
        for (i = 0; i < LSG.length; i++) { k = LSG.key(i); if (k.indexOf(pre) === 0) volta.push(k); }
        volta.forEach(function (c) { var v = LSG.getItem(c); LSG.removeItem(c); LSG.setItem(c.slice(pre.length), v); });
        return true;
      } catch (e) { return false; }
    },
    // ícone, nome e manifesto do app do aluno quando ele chega pelo link do profissional
    vestir: function () {
      if (!linkId) return;
      var slug = limpo(linkDados.slug), doc = document, cab = doc.head;
      doc.title = M.nome + (TESTE ? " (TESTE)" : "");
      var poe = function (sel, tag, atr) { [].forEach.call(doc.querySelectorAll(sel), function (e) { e.remove(); }); var e = doc.createElement(tag); for (var k in atr) e.setAttribute(k, atr[k]); cab.appendChild(e); };
      var icone = M.logo || BASE + "painel-icon-512.png";
      poe('link[rel="apple-touch-icon"]', "link", { rel: "apple-touch-icon", href: icone });
      poe('link[rel="icon"]', "link", { rel: "icon", href: icone });
      poe('meta[name="apple-mobile-web-app-title"]', "meta", { name: "apple-mobile-web-app-title", content: M.nome });
      poe('link[rel="manifest"]', "link", { rel: "manifest", href: SUPA + "/rest/v1/rpc/get_manifest_profissional?p_slug=" + encodeURIComponent(slug) + "&p_teste=" + (TESTE ? "1" : "0") + "&apikey=" + KEY });
    },
    // só desenha o app depois de saber de quem é o link
    pronto: function (desenhar) {
      var slug = "";
      try { slug = limpo(new URLSearchParams(location.search).get("p")).toLowerCase(); } catch (e) {}
      if (!slug) return desenhar();
      var guarda = "lv_link_" + slug, feito = false;
      var usar = function (d) { linkId = String(d.id); linkDados = d; M.definir(linkId, d); M.vestir(); };
      var erro = function (txt) {
        var r = document.getElementById("root"); r.textContent = "";
        var cx = document.createElement("div"); cx.setAttribute("style", "min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;background:#F7F3EE;color:#1C1812;font-family:Manrope,system-ui,sans-serif;font-size:17px;line-height:1.5");
        var t = document.createElement("div"); t.textContent = txt; cx.appendChild(t);
        var b = document.createElement("button"); b.textContent = "Tentar de novo"; b.setAttribute("style", "min-height:48px;padding:0 22px;border:none;border-radius:14px;background:#B85C38;color:#fff;font:inherit;font-weight:700"); b.onclick = function () { location.reload(); }; cx.appendChild(b);
        r.appendChild(cx);
      };
      try { var c = JSON.parse(localStorage.getItem(guarda) || "null"); if (c && c.id) { usar(c); feito = true; desenhar(); } } catch (e) {}
      fetch(SUPA + "/rest/v1/rpc/get_marca_profissional", { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" }, body: JSON.stringify({ p_slug: slug }) })
        .then(function (r) { if (!r.ok) throw new Error("rede"); return r.json(); })
        .then(function (d) {
          if (!d || !d.id) { try { localStorage.removeItem(guarda); } catch (e) {} if (!feito) erro("Este link não existe mais. Peça o link novo ao seu personal."); return; }
          try { localStorage.setItem(guarda, JSON.stringify(d)); } catch (e) {}
          if (!feito) { usar(d); feito = true; desenhar(); }
        })
        .catch(function () { if (!feito) erro("Não foi possível abrir agora. Verifique sua internet."); });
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
  // painel: troca o cache antes de o app ler, se quem está logado mudou
  if (/longevus-app(-teste)?\.html$/.test(location.pathname || "")) {
    try { var sv = JSON.parse(localStorage.getItem("sb-jpduxfbigcdxmtcozqpp-auth-token") || "null"); if (sv && sv.user) M.trocarConta(sv.user.id); } catch (e) {}
  }
})();
