// Consultoria online 50+ Leve e 50+ Forte: a jornada da aluna depois da compra.
// App da aluna: boas-vindas (antes da anamnese), espera (até o treino ser liberado),
// Programação com as avaliações, faixa da consultoria e lembretes no Início.
// Painel: cards no Início (nova aluna, pronta para montar) e o card do programa na ficha.
// Dados em students.data.consultoria50:
//   { programa, titulo, status: pendente|confirmado|recusado|liberado, compraEm, valor,
//     avisouPago, forma, confirmadoEm, liberadoEm, avaliacoes: [{ id, titulo, data, hora, formato, confirmada, feita }] }
(function () {
  if (window.LongevusConsultoria) return;
  var h = React.createElement;
  var useState = React.useState, useEffect = React.useEffect;

  // Guarda o pedido de instalação do app para o botão "Instalar"
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); window.__lvInstall = e; window.dispatchEvent(new Event("lv-install-pronto")); });

  var C = { escuro: "#0F172A", escuro2: "#1E293B", laranja: "#FF5603", laranjaTxt: "#C2410C", laranjaClaro: "#FFF4EE", cinza: "#64748B", cinza2: "#475569", borda: "#E2E8F0", fundo: "#F4F5F7", verde: "#15803D", verdeClaro: "#DCFCE7" };
  var NOMES = { leve50: "50+ Leve", forte50: "50+ Forte" };
  var SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  var SEMANA_LONGA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  var MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

  var hoje = function () { var d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  var dt = function (s) { var p = String(s || "").slice(0, 10).split("-"); return new Date(+p[0], (+p[1] || 1) - 1, +p[2] || 1); };
  var iso = function (d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  var maisDias = function (s, n) { var d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
  var difDias = function (a, b) { return Math.round((dt(a) - dt(b)) / 86400000); };
  var ddmm = function (s) { return s ? String(s).slice(0, 10).split("-").reverse().slice(0, 2).join("/") : ""; };
  var nomeProg = function (c) { return (c && (c.titulo || NOMES[c.programa])) || "Consultoria 50+"; };
  var primeiro = function (n) { return String(n || "").trim().split(/\s+/)[0] || ""; };
  var waLink = function (num, txt) { var d = String(num || "").replace(/\D/g, "") || "5511977431011"; if (!(d.length >= 12 && d.indexOf("55") === 0)) d = "55" + d; return "https://wa.me/" + d + (txt ? "?text=" + encodeURIComponent(txt) : ""); };

  // Semestral (6 meses, 24 semanas) ou anual (12 meses, 52 semanas, com mais duas reavaliações)
  var mesesDe = function (c) { return c && Number(c.meses) === 12 ? 12 : 6; };
  var totalSemanas = function (c) { return mesesDe(c) === 12 ? 52 : 24; };
  var reavaliacoesDe = function (c) {
    return mesesDe(c) === 12
      ? [["s12", "Reavaliação · semana 12", 77], ["s24", "Reavaliação · semana 24", 161], ["s36", "Reavaliação · semana 36", 245], ["s48", "Reavaliação final · semana 48", 329]]
      : [["s12", "Reavaliação · semana 12", 77], ["s24", "Reavaliação final · semana 24", 161]];
  };
  var valorDe = function (c) { return Number(c && c.forma === "cartao" && c.valorCartao ? c.valorCartao : c && c.valor) || 0; };
  var semanaDe = function (c) { if (!c || !c.liberadoEm) return null; var n = Math.floor(difDias(hoje(), c.liberadoEm) / 7) + 1; return Math.max(1, Math.min(totalSemanas(c), n)); };
  // Lista de avaliações com as reavaliações previstas (semanas 12 e 24) quando ainda não foram marcadas
  var avaliacoesDe = function (c) {
    var lista = ((c && c.avaliacoes) || []).slice();
    var base = c && c.liberadoEm;
    reavaliacoesDe(c).forEach(function (x) {
      if (lista.some(function (a) { return a.id === x[0]; })) return;
      lista.push({ id: x[0], titulo: x[1], data: base ? maisDias(base, x[2]) : null, confirmada: false, prevista: true });
    });
    if (!lista.some(function (a) { return a.id === "inicial"; })) lista.unshift({ id: "inicial", titulo: "Avaliação inicial", data: null, confirmada: false });
    var ordem = { inicial: 0, s12: 1, s24: 2, s36: 3, s48: 4 };
    return lista.sort(function (a, b) { return (ordem[a.id] || 0) - (ordem[b.id] || 0); });
  };
  // Próxima avaliação confirmada, de hoje em diante, ainda não feita
  var proxima = function (c) {
    var t = hoje();
    return avaliacoesDe(c).filter(function (a) { return a.confirmada && a.data && !a.feita && a.data >= t; })[0] || null;
  };
  var quando = function (a) {
    if (!a || !a.data) return null;
    var d = difDias(a.data, hoje());
    if (d === 0) return { curto: "Hoje", frase: "Hoje é o dia da sua " + (a.id === "inicial" ? "avaliação" : "reavaliação"), d: d };
    if (d === 1) return { curto: "Amanhã", frase: "Amanhã é a sua " + (a.id === "inicial" ? "avaliação" : "reavaliação"), d: d };
    if (d === 2) return { curto: "Em 2 dias", frase: "Daqui a 2 dias: sua " + (a.id === "inicial" ? "avaliação inicial" : "reavaliação"), d: d };
    if (d > 2) return { curto: "Em " + d + " dias", frase: null, d: d };
    return null;
  };
  var linhaData = function (a) { if (!a.data) return "Data a combinar"; var d = dt(a.data); return SEMANA_LONGA[d.getDay()] + ", " + ddmm(a.data) + (a.hora ? " às " + a.hora.replace(":00", "h").replace(":", "h") : "") + (a.formato ? " · " + a.formato : ""); };

  // O que a aluna separa para a avaliação feita comigo (vídeo ou presencial)
  var preparar = function (c) {
    var forte = c && c.programa === "forte50";
    return [
      "Fita métrica de costura" + (forte ? ", para braço, coxa e cintura" : ", para a cintura e o quadril"),
      "Roupa justa, como legging e top",
      forte ? "Se treina na academia, eu faço o teste de força na cadeira extensora. Em casa, uma cadeira firme, sem rodinhas" : "Uma cadeira firme, sem rodinhas, para o teste de força",
      "Se já passou com nutricionista: plano alimentar, bioimpedância e exames à mão"
    ];
  };
  var CardPreparar = function (p) {
    return h("div", { style: { background: "#fff", borderRadius: 16, padding: "12px 16px", display: "flex", flexDirection: "column", gap: 6 } },
      h("div", { style: { fontSize: 12, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: C.cinza } }, "Para a sua avaliação"),
      h("span", { style: { fontSize: 13, color: C.cinza, lineHeight: 1.45 } }, "Eu faço as medidas e o teste com você, por vídeo ou pessoalmente. Deixe separado:"),
      preparar(p.c50).map(function (t, i) { return h("div", { key: i, style: { display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13.5, lineHeight: 1.45 } }, h("span", { style: { color: C.laranja, marginTop: 1 } }, svg(IC.check, { s: 15, w: 2.6 })), h("span", null, t)); }));
  };

  // ── Ícones ──
  var svg = function (paths, p) { p = p || {}; return h("svg", { width: p.s || 20, height: p.s || 20, viewBox: "0 0 24 24", fill: p.fill || "none", stroke: p.fill ? "none" : (p.cor || "currentColor"), strokeWidth: p.w || 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", style: { flexShrink: 0 } }, paths.map(function (d, i) { return h("path", { key: i, d: d }); })); };
  var IC = {
    casa: ["M3 10.5 12 3l9 7.5V21H3z"],
    cal: ["M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z", "M3 10h18", "M8 3v4", "M16 3v4"],
    pessoa: ["M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M4 21a8 8 0 0 1 16 0"],
    check: ["M20 6 9 17l-5-5"],
    cadeado: ["M6 11h12a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z", "M8 11V7a4 4 0 0 1 8 0v4"],
    sino: ["M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9", "M10.3 21a1.94 1.94 0 0 0 3.4 0"],
    halter: ["M6 4v16", "M18 4v16", "M3 8h6", "M15 8h6", "M3 16h6", "M15 16h6", "M9 12h6"],
    baixar: ["M12 3v12", "m7 10 5 5 5-5", "M5 21h14"],
    whats: ["M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.5A9 9 0 1 1 21 12z"]
  };

  // ── Instalar o app ──
  var ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent || "");
  var instalado = function () { try { return window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) { return false; } };
  var CardInstalar = function () {
    var _a = useState(!!window.__lvInstall), pronto = _a[0], setPronto = _a[1];
    var _b = useState(false), dica = _b[0], setDica = _b[1];
    useEffect(function () { var f = function () { setPronto(true); }; window.addEventListener("lv-install-pronto", f); return function () { window.removeEventListener("lv-install-pronto", f); }; }, []);
    if (instalado()) return null;
    var instalar = function () {
      var ev = window.__lvInstall;
      if (ev && ev.prompt) { ev.prompt(); ev.userChoice && ev.userChoice.then(function () { window.__lvInstall = null; setPronto(false); }); }
      else setDica(true);
    };
    return h("div", { style: { background: C.laranjaClaro, borderRadius: 16, padding: "12px 14px" } },
      h("div", { style: { display: "flex", alignItems: "center", gap: 12 } },
        h("span", { style: { flex: 1, fontSize: 13.5, color: "#9A3412", lineHeight: 1.4 } }, h("b", null, "Coloque o app na tela"), " do celular para achar fácil."),
        h("button", { type: "button", onClick: instalar, style: { height: 40, padding: "0 14px", borderRadius: 12, border: "none", background: C.laranja, color: "#fff", fontSize: 14, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 } }, "Instalar")),
      dica || (!pronto && ehIOS) ? h("div", { style: { fontSize: 12.5, color: "#9A3412", lineHeight: 1.45, marginTop: 8 } }, ehIOS ? "No Safari: toque no botão Compartilhar e depois em Adicionar à Tela de Início." : "No Chrome: toque nos três pontinhos lá em cima e depois em Adicionar à tela inicial.") : null);
  };

  // ── Peças de tela ──
  var Topo = function (p) {
    return h("div", { style: { background: C.escuro, color: "#fff", padding: "18px 18px 20px", borderRadius: "0 0 24px 24px", display: "flex", flexDirection: "column", gap: 8, flexShrink: 0 } },
      h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 } },
        h("span", { style: { fontSize: 12, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "#FDBA74", border: "1px solid rgba(253,186,116,0.4)", padding: "5px 10px", borderRadius: 999 } }, p.selo),
        p.onLogout ? h("button", { type: "button", onClick: p.onLogout, style: { border: "1.5px solid rgba(255,255,255,0.22)", background: "transparent", color: "#CBD5E1", borderRadius: 18, height: 34, padding: "0 13px", fontSize: 13, cursor: "pointer", fontFamily: "inherit" } }, "Sair") : null),
      h("div", { style: { fontSize: 24, fontWeight: 800, lineHeight: 1.2 } }, p.titulo),
      p.aviso ? h("div", { style: { display: "flex", alignItems: "center", gap: 10, background: C.escuro2, borderRadius: 14, padding: "10px 12px", marginTop: 2 } },
        h("span", { style: { width: 10, height: 10, borderRadius: "50%", background: p.aviso.cor, flexShrink: 0 } }),
        h("span", { style: { fontSize: 14, color: "#E2E8F0", lineHeight: 1.4 } }, h("b", { style: { color: "#fff" } }, p.aviso.forte), " ", p.aviso.texto)) : null);
  };
  var Passo = function (p) {
    var feito = p.estado === "feito", agora = p.estado === "agora";
    return h("div", { style: { padding: "11px 0", borderBottom: p.ultimo ? "none" : "1px solid #F1F5F9", display: "flex", flexDirection: "column", gap: 10 } },
      h("div", { style: { display: "flex", alignItems: "center", gap: 12 } },
        h("span", { style: { width: 30, height: 30, borderRadius: 10, background: feito ? C.verdeClaro : agora ? C.laranja : "#F1F5F9", color: feito ? C.verde : agora ? "#fff" : C.cinza, fontWeight: 800, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, feito ? svg(IC.check, { s: 16, w: 3 }) : p.n),
        h("div", { style: { flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 1 } },
          h("strong", { style: { fontSize: 15, color: agora || feito ? C.escuro : C.cinza2 } }, p.titulo),
          h("span", { style: { fontSize: 13, color: C.cinza } }, p.sub)),
        p.estado === "bloq" ? h("span", { style: { color: "#94A3B8" } }, svg(IC.cadeado, { s: 18 })) : null,
        p.botaoLado || null),
      p.botao || null);
  };
  var Botao = function (p) {
    var tag = p.href ? "a" : "button";
    return h(tag, Object.assign(p.href ? { href: p.href, target: p.externo ? "_blank" : undefined, rel: p.externo ? "noopener noreferrer" : undefined } : { type: "button", onClick: p.onClick }, { style: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, height: 50, borderRadius: 14, border: "none", background: p.cor || C.escuro, color: "#fff", fontSize: 15, fontWeight: 800, textDecoration: "none", cursor: "pointer", fontFamily: "inherit", width: "100%", boxSizing: "border-box" } }), p.children);
  };
  var CardTreino = function (p) {
    return h("div", { style: { display: "flex", alignItems: "center", gap: 12, background: "#fff", border: "1.5px dashed #CBD5E1", borderRadius: 16, padding: "12px 14px" } },
      h("span", { style: { width: 40, height: 40, borderRadius: 12, background: "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: C.cinza } }, svg(IC.halter)),
      h("span", { style: { flex: 1, fontSize: 13.5, color: C.cinza2, lineHeight: 1.4 } }, h("b", { style: { color: C.escuro } }, p.forte), " ", p.texto));
  };
  var Nav = function (p) {
    var item = function (k, rot, ic) {
      var on = p.aba === k;
      return h("button", { key: k, type: "button", onClick: function () { p.setAba(k); window.scrollTo(0, 0); }, style: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3, border: "none", background: "transparent", color: on ? C.laranja : C.cinza, fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit", padding: "4px 0" } }, svg(ic, { s: 22 }), rot);
    };
    return h("div", { style: { position: "fixed", left: 0, right: 0, bottom: 0, display: "flex", background: "#fff", borderTop: "1px solid " + C.borda, padding: "8px 0 calc(10px + env(safe-area-inset-bottom))", zIndex: 20 } },
      item("inicio", "Início", IC.casa), item("programacao", "Programação", IC.cal), item("perfil", "Perfil", IC.pessoa));
  };
  var Lembrete = function (p) {
    var a = proxima(p.c50), q = quando(a);
    if (!a || !q || q.d > 2) return null;
    var tag = p.onClick ? "button" : "div";
    return h(tag, { type: p.onClick ? "button" : undefined, onClick: p.onClick, style: { display: "flex", gap: 10, alignItems: "center", background: C.laranjaClaro, borderRadius: 16, padding: "12px 14px", border: "none", width: "100%", boxSizing: "border-box", textAlign: "left", fontFamily: "inherit", cursor: p.onClick ? "pointer" : "default", margin: p.margem || 0 } },
      h("span", { style: { color: C.laranjaTxt, display: "flex" } }, svg(IC.sino, { s: 22 })),
      h("span", { style: { flex: 1, display: "flex", flexDirection: "column", gap: 1 } },
        h("strong", { style: { fontSize: 15, color: "#9A3412" } }, q.frase),
        h("span", { style: { fontSize: 13, color: "#9A3412" } }, linhaData(a))),
      p.onClick ? h("span", { style: { fontSize: 22, color: C.laranjaTxt }, "aria-hidden": "true" }, "›") : null);
  };

  // ── Programação: avaliações e reavaliações ──
  var Programacao = function (p) {
    var c = p.c50 || {}, lista = avaliacoesDe(c), t = hoje();
    var linha = function (a) {
      var q = a.confirmada ? quando(a) : null;
      var destaque = !!(a.confirmada && !a.feita && a.data && a.data >= t && (proxima(c) || {}).id === a.id);
      var d = a.data ? dt(a.data) : null;
      var tag = a.feita ? { t: "Feita", cor: C.verde, bg: C.verdeClaro } : a.confirmada && q ? { t: q.curto, cor: C.laranjaTxt, bg: C.laranjaClaro } : a.confirmada ? { t: "Confirmada", cor: C.cinza2, bg: "#F1F5F9" } : { t: "A combinar", cor: C.cinza2, bg: "#F1F5F9" };
      return h("div", { key: a.id, style: { display: "flex", gap: 12, alignItems: "center", background: "#fff", border: destaque ? "2px solid " + C.laranja : "1px solid " + C.borda, borderRadius: 16, padding: "12px 14px" } },
        h("div", { style: { width: 50, flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center", background: destaque ? C.laranjaClaro : "#F1F5F9", borderRadius: 12, padding: "6px 0", color: destaque ? C.laranjaTxt : C.cinza2 } },
          h("span", { style: { fontSize: 11, fontWeight: 800, textTransform: "uppercase" } }, d ? SEMANA[d.getDay()] : "—"),
          h("strong", { style: { fontSize: 20, lineHeight: 1.1 } }, d ? String(d.getDate()).padStart(2, "0") : "?"),
          h("span", { style: { fontSize: 11 } }, d ? MESES[d.getMonth()] : "")),
        h("div", { style: { flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 } },
          h("strong", { style: { fontSize: 15 } }, a.titulo),
          h("span", { style: { fontSize: 13, color: C.cinza } }, a.feita ? "Feita em " + ddmm(a.data) : a.confirmada ? (a.hora ? a.hora.replace(":00", "h").replace(":", "h") : "Horário a combinar") + (a.formato ? " · " + a.formato : "") : a.data ? "Previsão: " + ddmm(a.data) : "Eu combino a data com você"),
          h("span", { style: { alignSelf: "flex-start", fontSize: 11.5, fontWeight: 800, color: tag.cor, background: tag.bg, padding: "2px 8px", borderRadius: 8, marginTop: 3 } }, tag.t)));
    };
    var corpo = [
      h(Lembrete, { key: "l", c50: c }),
      h("span", { key: "t", style: { fontSize: 12.5, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: C.cinza, marginTop: 4 } }, "Suas avaliações"),
      lista.map(linha),
      (function () { var a = proxima(c), q = quando(a); return a && q && q.d <= 7 ? h(CardPreparar, { key: "p", c50: c }) : null; })(),
      h("span", { key: "n", style: { fontSize: 12.5, color: C.cinza, lineHeight: 1.45, textAlign: "center", padding: "4px 8px" } }, "As datas das reavaliações são uma previsão. Eu confirmo o dia com você perto da semana.")
    ];
    if (p.embutido) return h("div", { style: { padding: "14px 16px 4px", display: "flex", flexDirection: "column", gap: 10 } }, corpo);
    return h("div", null,
      h("div", { style: { background: C.escuro, color: "#fff", padding: "20px 18px 18px", borderRadius: "0 0 24px 24px", display: "flex", flexDirection: "column", gap: 4 } },
        h("span", { style: { fontSize: 12, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "#FDBA74" } }, "Consultoria " + nomeProg(c)),
        h("div", { style: { fontSize: 24, fontWeight: 800 } }, "Programação"),
        h("span", { style: { fontSize: 13.5, color: "#CBD5E1" } }, "Suas avaliações e os marcos dos " + mesesDe(c) + " meses")),
      h("div", { style: { padding: "16px 16px 0", display: "flex", flexDirection: "column", gap: 10 } }, corpo));
  };

  var Perfil = function (p) {
    var sd = p.studentData || {};
    return h("div", null,
      h("div", { style: { background: C.escuro, color: "#fff", padding: "20px 18px 18px", borderRadius: "0 0 24px 24px" } }, h("div", { style: { fontSize: 24, fontWeight: 800 } }, "Perfil")),
      h("div", { style: { padding: 16, display: "flex", flexDirection: "column", gap: 10 } },
        h("div", { style: { background: "#fff", borderRadius: 16, padding: "14px 16px", display: "flex", flexDirection: "column", gap: 4 } },
          h("strong", { style: { fontSize: 17 } }, p.studentName || sd.name || ""),
          sd.portalEmail ? h("span", { style: { fontSize: 13.5, color: C.cinza } }, sd.portalEmail) : null,
          h("span", { style: { fontSize: 13.5, color: C.cinza } }, "Consultoria " + nomeProg(p.c50) + " · " + mesesDe(p.c50) + " meses")),
        h(Botao, { href: waLink(p.profPix && p.profPix.whatsapp, "Oi, Wellington! Sou " + (p.studentName || "") + ", do " + nomeProg(p.c50) + "."), externo: true, cor: "#16A34A" }, "Falar com o Wellington"),
        p.onLogout ? h("button", { type: "button", onClick: p.onLogout, style: { border: "none", background: "none", color: C.cinza, fontSize: 13, textDecoration: "underline", cursor: "pointer", padding: 10, fontFamily: "inherit" } }, "Sair da conta") : null));
  };

  var Casca = function (p) {
    return h("div", { style: { minHeight: "100dvh", background: C.fundo, paddingBottom: 90, color: C.escuro, fontFamily: "inherit" } }, p.children, h(Nav, { aba: p.aba, setAba: p.setAba }));
  };

  // Antes da anamnese: boas-vindas e os passos. "Começar" abre a anamnese.
  var Boas = function (p) {
    var c = p.c50 || {};
    var _a = useState("inicio"), aba = _a[0], setAba = _a[1];
    var _b = useState(false), respondendo = _b[0], setRespondendo = _b[1];
    if (respondendo) {
      return h("div", { style: { minHeight: "100vh", display: "flex", flexDirection: "column", background: "#f8fafc" } },
        h("div", { style: { padding: "14px 18px", background: "#fff", borderBottom: "1px solid #f1f5f9", display: "flex", alignItems: "center", gap: 10 } },
          h("button", { type: "button", onClick: function () { setRespondendo(false); }, style: { border: "none", background: "#F1F5F9", borderRadius: 10, height: 36, padding: "0 12px", fontSize: 13, fontWeight: 700, color: C.cinza2, cursor: "pointer", fontFamily: "inherit" } }, "‹ Voltar"),
          h("div", null, h("div", { style: { fontWeight: 800, fontSize: 15 } }, "Anamnese do " + nomeProg(c)), h("div", { style: { fontSize: 12, color: C.cinza, marginTop: 2 } }, "Suas respostas ficam salvas."))),
        h("iframe", { src: p.urlQuest, style: { flex: 1, width: "100%", border: "none" }, title: "Anamnese" }));
    }
    if (aba === "programacao") return h(Casca, { aba: aba, setAba: setAba }, h(Programacao, { c50: c }));
    if (aba === "perfil") return h(Casca, { aba: aba, setAba: setAba }, h(Perfil, p));
    return h(Casca, { aba: aba, setAba: setAba },
      h(Topo, { selo: nomeProg(c), titulo: "Olá, " + (primeiro(p.studentName) || "aluna") + ". Que bom ter você aqui", onLogout: p.onLogout, aviso: avisoStatus(c) }),
      h("div", { style: { padding: "16px 16px 0", display: "flex", flexDirection: "column", gap: 12 } },
        h(Lembrete, { c50: c, onClick: function () { setAba("programacao"); } }),
        h("div", { style: { background: "#fff", borderRadius: 16, padding: "12px 16px 4px" } },
          h("div", { style: { fontSize: 12, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: C.cinza, marginBottom: 2 } }, "Seus primeiros passos"),
          h(Passo, { n: 1, titulo: "Anamnese", sub: "Sua saúde, rotina e onde treina", estado: "agora", botaoLado: h("button", { type: "button", onClick: function () { setRespondendo(true); }, style: { height: 40, padding: "0 14px", borderRadius: 12, border: "none", background: C.escuro, color: "#fff", fontSize: 14, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", flexShrink: 0 } }, "Começar") }),
          h(Passo, { n: 2, titulo: "Contrato", sub: "Leitura e assinatura no app", estado: "bloq" }),
          h(Passo, { n: 3, titulo: "Avaliação inicial", sub: "Agendar o dia comigo", estado: "bloq", ultimo: true })),
        h(CardTreino, { forte: "Seu treino aparece aqui", texto: "depois da avaliação, montado para você." }),
        h(CardInstalar, null)));
  };

  var avisoStatus = function (c) {
    if (c.status === "recusado") return { cor: "#F87171", forte: "Não identifiquei o seu pagamento.", texto: "Fale comigo no WhatsApp para resolvermos." };
    if (c.status === "confirmado" || c.status === "liberado") return { cor: "#4ADE80", forte: "Pagamento confirmado.", texto: "Seu programa de " + mesesDe(c) + " meses começa na avaliação." };
    return { cor: "#FBBF24", forte: "Pagamento em confirmação.", texto: "Enquanto isso, já dá para adiantar os primeiros passos." };
  };

  // Depois da anamnese e do contrato, até o treino ser liberado
  var Espera = function (p) {
    var c = p.c50 || {};
    var _a = useState("inicio"), aba = _a[0], setAba = _a[1];
    if (aba === "programacao") return h(Casca, { aba: aba, setAba: setAba }, h(Programacao, { c50: c }));
    if (aba === "perfil") return h(Casca, { aba: aba, setAba: setAba }, h(Perfil, p));
    var ini = avaliacoesDe(c).filter(function (a) { return a.id === "inicial"; })[0];
    var marcada = !!(ini && ini.confirmada && ini.data);
    var feita = !!(ini && ini.feita);
    var qIni = marcada && !feita ? quando(ini) : null;
    var ehHoje = !!(qIni && qIni.d === 0);
    var nome = primeiro(p.studentName) || "aluna";
    var titulo = c.status === "recusado" ? "Olá, " + nome : feita ? "Seu treino está em montagem, " + nome : ehHoje ? "Hoje é o dia da sua avaliação, " + nome : "Olá, " + nome + ". Falta só a sua avaliação";
    var aviso = ehHoje && c.status !== "recusado" ? { cor: "#FB923C", forte: "Hoje" + (ini.hora ? " às " + ini.hora.replace(":00", "h").replace(":", "h") : "") + (ini.formato ? ", " + ini.formato.toLowerCase() : "") + ".", texto: "Separe a fita métrica e use roupa justa." } : avisoStatus(c);
    var waAgendar = waLink(p.profPix && p.profPix.whatsapp, "Oi, Wellington! Sou " + (p.studentName || "") + ", do " + nomeProg(c) + ". Já respondi a anamnese e assinei o contrato. Vamos agendar a minha avaliação inicial?");
    var botaoAval = feita ? null : ehHoje && ini.link ? h(Botao, { href: ini.link, externo: true, cor: C.laranja }, "Entrar na chamada")
      : marcada ? null
      : h(Botao, { href: waAgendar, externo: true }, "Agendar minha avaliação");
    return h(Casca, { aba: aba, setAba: setAba },
      h(Topo, { selo: nomeProg(c), titulo: titulo, onLogout: p.onLogout, aviso: aviso }),
      h("div", { style: { padding: "16px 16px 0", display: "flex", flexDirection: "column", gap: 12 } },
        c.status === "recusado" ? h(Botao, { href: waLink(p.profPix && p.profPix.whatsapp, "Oi, Wellington! Sou " + (p.studentName || "") + ". Paguei o " + nomeProg(c) + " e o app diz que o pagamento não foi identificado."), externo: true, cor: "#16A34A" }, "Falar com o Wellington") : null,
        ehHoje ? null : h(Lembrete, { c50: c, onClick: function () { setAba("programacao"); } }),
        h("div", { style: { background: "#fff", borderRadius: 16, padding: "12px 16px 4px" } },
          h("div", { style: { fontSize: 12, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: C.cinza, marginBottom: 2 } }, "Seus primeiros passos"),
          h(Passo, { n: 1, titulo: "Anamnese", sub: "Respondida", estado: "feito" }),
          h(Passo, { n: 2, titulo: "Contrato", sub: "Assinado", estado: "feito" }),
          h(Passo, { n: 3, titulo: "Avaliação inicial", sub: feita ? "Feita em " + ddmm(ini.data) : marcada ? linhaData(ini) : "Medidas e testes, online ou presencial", estado: feita ? "feito" : "agora", ultimo: true, botao: botaoAval })),
        !feita && c.status !== "recusado" ? h(CardPreparar, { c50: c }) : null,
        h(CardTreino, feita ? { forte: "Seu treino está em montagem.", texto: "Ele aparece aqui em breve, feito a partir da sua avaliação." } : { forte: "Seu treino está em montagem.", texto: "Ele aparece aqui depois da avaliação, feito a partir dela." }),
        h(CardInstalar, null)));
  };

  // Faixa da consultoria na parte escura do Início (app liberado)
  var Faixa = function (p) {
    var c = p.c50; if (!c) return null;
    var s = semanaDe(c);
    return h("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: C.escuro2, borderRadius: 14, padding: "9px 12px" } },
      h("span", { style: { fontSize: 11.5, fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "#FDBA74" } }, "Consultoria " + nomeProg(c)),
      s ? h("span", { style: { fontSize: 13, color: "#E2E8F0" } }, h("b", null, "Semana " + s), " de " + totalSemanas(c)) : null);
  };

  // ══ Painel ══
  var hdrs = async function () { try { if (typeof DB !== "undefined" && DB.authHeaders) return await DB.authHeaders(); } catch (e) {} return null; };
  var SUPA = "https://jpduxfbigcdxmtcozqpp.supabase.co";
  var novoId = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
  var brl = function (v) { return "R$ " + Number(v || 0).toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 2 }); };
  var hora = function (iso2) { try { var d = new Date(iso2); return ddmm(iso(d)) + " às " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); } catch (e) { return ""; } };
  var atualizar = function (setStudents, id, fn) { setStudents(function (lst) { return lst.map(function (x) { return String(x.id) !== String(id) ? x : fn(x); }); }); };

  var confirmarPagamento = function (st, setStudents, setPagamentos) {
    var c = st.consultoria50 || {};
    var v = valorDe(c);
    var txt = window.prompt("Confirmar o pagamento de " + (st.name || "aluna") + " no " + nomeProg(c) + "?\nValor recebido (entra no financeiro como pagamento único de " + mesesDe(c) + " meses):", String(v || "").replace(".", ","));
    if (txt === null) return;
    var valor = Number(String(txt).replace(/\./g, "").replace(",", ".")) || v;
    var t = hoje();
    atualizar(setStudents, st.id, function (x) { return Object.assign({}, x, { consultoria50: Object.assign({}, x.consultoria50, { status: "confirmado", confirmadoEm: t, valorPago: valor }) }); });
    if (setPagamentos && valor > 0) setPagamentos(function (lst) { return lst.concat([{ id: novoId(), studentId: st.id, tipo: "avulso", plano: nomeProg(c) + " · " + mesesDe(c) + " meses", dataPrevista: t, valorPrevisto: valor, dataPagamento: t, valorPago: valor, status: "pago", origem: "consultoria", agendaEntryId: null, obs: "Pagamento único da consultoria" + (c.forma === "cartao" ? " (cartão)" : c.forma === "pix" ? " (Pix)" : ""), createdAt: t }]); });
  };
  var naoCaiu = function (st, setStudents) {
    if (!window.confirm("Marcar que o pagamento de " + (st.name || "aluna") + " não caiu? Ela vê no app um aviso para falar com você.")) return;
    atualizar(setStudents, st.id, function (x) { return Object.assign({}, x, { consultoria50: Object.assign({}, x.consultoria50, { status: "recusado" }) }); });
  };
  var liberar = function (st, setStudents) {
    var c = st.consultoria50 || {};
    if (!window.confirm("Liberar o treino de " + (st.name || "aluna") + "? A semana 1 começa hoje e ela passa a ver o treino, o Longevus 360 e o Indique e ganhe.")) return;
    var t = hoje();
    atualizar(setStudents, st.id, function (x) {
      var c2 = Object.assign({}, x.consultoria50, { status: "liberado", liberadoEm: t });
      var av = (c2.avaliacoes || []).slice();
      reavaliacoesDe(c).forEach(function (r) {
        if (!av.some(function (a) { return a.id === r[0]; })) av.push({ id: r[0], titulo: r[1], data: maisDias(t, r[2]), confirmada: false });
      });
      c2.avaliacoes = av;
      var l360 = x.l360 && x.l360.status === "pago" ? x.l360 : Object.assign({}, x.l360 || {}, { status: "bonus", bonusAte: maisDias(t, mesesDe(c) === 12 ? 365 : 183), origem: "consultoria50" });
      return Object.assign({}, x, { consultoria50: c2, l360: l360 });
    });
  };
  var useChecklist = function (ids) {
    var _a = useState({}), mapa = _a[0], setMapa = _a[1];
    var chave = ids.join(",");
    useEffect(function () {
      if (!ids.length) return;
      var vivo = true;
      (async function () {
        var hd = await hdrs(); if (!hd) return;
        var lista = ids.map(encodeURIComponent).join(",");
        try {
          var r1 = await fetch(SUPA + "/rest/v1/questionarios_pendentes?select=aluno_id,status,filled_at,modelo&aluno_id=in.(" + lista + ")", { headers: hd });
          var r2 = await fetch(SUPA + "/rest/v1/contrato_assinaturas?select=student_id,created_at&student_id=in.(" + lista + ")", { headers: hd });
          var q = r1.ok ? await r1.json() : [], ct = r2.ok ? await r2.json() : [];
          var m = {};
          ids.forEach(function (id) { m[id] = { anamnese: q.some(function (x) { return x.aluno_id === id && x.filled_at && /leve50|forte50/.test(x.modelo || ""); }), contrato: ct.some(function (x) { return x.student_id === id; }) }; });
          if (vivo) setMapa(m);
        } catch (e) {}
      })();
      return function () { vivo = false; };
    }, [chave]);
    return mapa;
  };
  var Item = function (p) {
    var cor = p.ok === true ? { bg: C.verdeClaro, fg: C.verde } : p.ok === "espera" ? { bg: "#FEF3C7", fg: "#D97706" } : { bg: "#F1F5F9", fg: "#94A3B8" };
    return h("div", { style: { display: "flex", alignItems: "center", gap: 10, fontSize: 13.5, padding: "5px 0" } },
      h("span", { style: { width: 22, height: 22, borderRadius: 7, background: cor.bg, color: cor.fg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, p.ok === true ? svg(IC.check, { s: 13, w: 3.2 }) : p.ok === "espera" ? h("span", { style: { width: 8, height: 8, borderRadius: "50%", background: "#D97706" } }) : null),
      h("span", { style: { flex: 1, color: p.ok === true || p.ok === "espera" ? C.escuro : C.cinza } }, p.children));
  };
  var btnP = function (txt, onClick, tipo) {
    var est = tipo === "sec" ? { background: "#fff", color: "#9A3412", border: "1.5px solid #FED7AA" } : tipo === "esc" ? { background: C.escuro, color: "#fff", border: "none" } : { background: C.laranja, color: "#fff", border: "none" };
    return h("button", { type: "button", onClick: onClick, style: Object.assign({ flex: tipo === "sec" ? 0.6 : 1, height: 42, borderRadius: 12, fontSize: 13.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", padding: "0 10px" }, est) }, txt);
  };

  // Início do painel: alunas da consultoria que precisam de você
  var PainelInicio = function (p) {
    var alvo = (p.students || []).filter(function (s) { var c = s.consultoria50; return c && c.status !== "liberado" && s.status !== "inativo"; });
    var check = useChecklist(alvo.map(function (s) { return String(s.id); }));
    if (!alvo.length) return null;
    return h("div", { style: { marginBottom: 16, display: "flex", flexDirection: "column", gap: 10 } }, alvo.map(function (st) {
      var c = st.consultoria50, k = check[String(st.id)] || {};
      var ini = avaliacoesDe(c).filter(function (a) { return a.id === "inicial"; })[0];
      var pendente = c.status === "pendente", recusado = c.status === "recusado";
      var pronta = c.status === "confirmado" && ini && ini.feita;
      var selo = pendente ? { t: "Nova aluna · " + nomeProg(c) + (mesesDe(c) === 12 ? " anual" : " semestral"), bg: C.laranjaClaro, fg: "#9A3412" } : recusado ? { t: "Pagamento não caiu · " + nomeProg(c), bg: "#FEE2E2", fg: "#B91C1C" } : pronta ? { t: "Pronta para montar · " + nomeProg(c), bg: C.verdeClaro, fg: C.verde } : { t: "Consultoria · " + nomeProg(c), bg: "#F1F5F9", fg: C.cinza2 };
      var abrir = function () { p.nav && p.nav("studentDetail", { studentId: st.id }); };
      return h("div", { key: st.id, style: { background: "#fff", border: pendente ? "1.5px solid #FED7AA" : "1px solid " + C.borda, borderRadius: 16, padding: 14, display: "flex", flexDirection: "column", gap: 8 } },
        h("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" } },
          h("span", { style: { fontSize: 11.5, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: selo.fg, background: selo.bg, padding: "4px 8px", borderRadius: 8 } }, selo.t),
          c.compraEm ? h("span", { style: { fontSize: 12, color: C.cinza } }, hora(c.compraEm)) : null),
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 } },
          h("button", { type: "button", onClick: abrir, style: { border: "none", background: "none", padding: 0, textAlign: "left", fontSize: 16.5, fontWeight: 800, color: C.escuro, cursor: "pointer", fontFamily: "inherit" } }, st.name || "Aluna"),
          c.valor ? h("span", { style: { fontSize: 15, fontWeight: 800, color: C.laranja, whiteSpace: "nowrap" } }, brl(c.valorPago || valorDe(c))) : null),
        h("div", { style: { borderTop: "1px solid #F1F5F9", paddingTop: 4 } },
          h(Item, { ok: pendente ? "espera" : recusado ? false : true }, h("b", null, "Pagamento"), pendente ? (c.forma === "cartao" ? " · cartão, confira na InfinitePay" : c.avisouPago ? " · Pix, ela avisou que pagou" : " · aguardando o aviso dela") : recusado ? " · marcado como não caiu" : " confirmado"),
          h(Item, { ok: !!k.anamnese }, k.anamnese ? "Anamnese respondida" : "Anamnese ainda não respondida"),
          h(Item, { ok: !!k.contrato }, k.contrato ? "Contrato assinado" : "Contrato ainda não assinado"),
          h(Item, { ok: ini && ini.feita ? true : ini && ini.confirmada ? "espera" : false }, ini && ini.feita ? "Avaliação inicial feita em " + ddmm(ini.data) : ini && ini.confirmada ? "Avaliação inicial " + ddmm(ini.data) + (ini.hora ? " às " + ini.hora : "") : "Avaliação inicial a agendar")),
        pendente || recusado ? h("div", { style: { display: "flex", gap: 8 } }, btnP("Confirmar pagamento", function () { confirmarPagamento(st, p.setStudents, p.setPagamentos); }), pendente ? btnP("Não caiu", function () { naoCaiu(st, p.setStudents); }, "sec") : null)
          : h("div", { style: { display: "flex", gap: 8 } }, btnP(pronta ? "Montar e liberar o treino" : "Abrir a ficha", abrir, "esc")),
        pendente ? h("span", { style: { fontSize: 12, color: C.cinza, lineHeight: 1.45 } }, "Ao confirmar, o valor entra no financeiro como pagamento único de " + mesesDe(c) + " meses, sem mensalidade.") : null);
    }));
  };

  // Card do programa na ficha da aluna
  var CampoAval = function (p) {
    var a = p.a;
    var _a = useState({ data: a.data || "", hora: a.hora || "", formato: a.formato || "Vídeochamada", link: a.link || "" }), f = _a[0], setF = _a[1];
    var set = function (k) { return function (e) { var v = e.target.value; setF(function (x) { var y = Object.assign({}, x); y[k] = v; return y; }); }; };
    var inp = { height: 38, borderRadius: 9, border: "1.5px solid " + C.borda, padding: "0 8px", fontSize: 13.5, fontFamily: "inherit", boxSizing: "border-box", minWidth: 0, background: "#fff" };
    var salvar = function () { if (!f.data) { window.alert("Escolha a data."); return; } p.onSalvar(Object.assign({}, a, f, { confirmada: true, prevista: false })); };
    return h("div", { style: { background: "#F8FAFC", borderRadius: 12, padding: 10, display: "flex", flexDirection: "column", gap: 8 } },
      h("div", { style: { display: "flex", gap: 6 } },
        h("input", { type: "date", value: f.data, onChange: set("data"), style: Object.assign({}, inp, { flex: 1.3 }) }),
        h("input", { type: "time", value: f.hora, onChange: set("hora"), style: Object.assign({}, inp, { flex: 1 }) })),
      h("div", { style: { display: "flex", gap: 6 } },
        h("select", { value: f.formato, onChange: set("formato"), style: Object.assign({}, inp, { flex: 1 }) }, ["Vídeochamada", "Presencial"].map(function (o) { return h("option", { key: o, value: o }, o); })),
        f.formato === "Vídeochamada" ? h("input", { placeholder: "Link da chamada (opcional)", value: f.link, onChange: set("link"), style: Object.assign({}, inp, { flex: 1.4 }) }) : null),
      h("div", { style: { display: "flex", gap: 6 } }, btnP("Salvar", salvar, "esc"), btnP("Cancelar", p.onCancelar, "sec")));
  };
  // Registro da avaliação feita com a aluna (vídeo ou presencial): medidas e teste de força
  var TESTES = [["extensora", "Cadeira extensora"], ["sentar", "Sentar e levantar 30s"], ["outro", "Outro teste"]];
  var rmEst = function (carga, reps) { carga = Number(carga) || 0; reps = Number(reps) || 0; if (!carga || !reps) return null; if (reps === 1) return carga; return reps < 37 ? Math.round(carga * 36 / (37 - reps) * 10) / 10 : null; };
  var numBR = function (v) { var n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isNaN(n) ? null : n; };
  var donoDoToken = function (hd) { try { var t = String(hd.Authorization || hd.authorization || "").split(" ")[1].split(".")[1]; return JSON.parse(atob(t.replace(/-/g, "+").replace(/_/g, "/"))).sub; } catch (e) { return null; } };
  var RegistroAval = function (p) {
    var a = p.a, c = p.c50 || {}, forte = c.programa === "forte50";
    var ini = (c.avaliacoes || []).filter(function (x) { return x.id === "inicial" && x.resumo; })[0];
    var base = (ini && ini.resumo) || {};
    var _a = useState({ data: a.data && a.data <= hoje() ? a.data : hoje(), peso: "", altura: base.altura || "", cintura: "", quadril: "", braco: "", coxa: "", teste: (base.forca && base.forca.teste) || (forte ? "extensora" : "sentar"), nomeTeste: (base.forca && base.forca.nome) || "", carga: "", reps: "", obs: "" }), f = _a[0], setF = _a[1];
    var _b = useState(false), salvando = _b[0], setSalvando = _b[1];
    var set = function (k) { return function (e) { var v = e.target.value; setF(function (x) { var y = Object.assign({}, x); y[k] = v; return y; }); }; };
    var inp = { height: 40, borderRadius: 9, border: "1.5px solid " + C.borda, padding: "0 8px", fontSize: 15, fontWeight: 700, fontFamily: "inherit", boxSizing: "border-box", width: "100%", background: "#fff" };
    var campo = function (k, rot) { return h("label", { key: k, style: { display: "flex", flexDirection: "column", gap: 3, fontSize: 11.5, fontWeight: 700, color: C.cinza2, minWidth: 0 } }, rot, h("input", { type: "text", inputMode: "decimal", value: f[k], onChange: set(k), style: inp })); };
    var rm = f.teste === "sentar" ? null : rmEst(numBR(f.carga), numBR(f.reps));
    var salvar = async function () {
      var peso = numBR(f.peso), alt = numBR(f.altura), cin = numBR(f.cintura), qua = numBR(f.quadril), bra = numBR(f.braco), cox = numBR(f.coxa);
      var reps = numBR(f.reps), carga = numBR(f.carga);
      if (!peso && !cin) { window.alert("Preencha pelo menos o peso ou a cintura."); return; }
      if (!reps) { window.alert("Preencha as repetições do teste de força."); return; }
      setSalvando(true);
      var hd = await hdrs();
      var dono = hd ? donoDoToken(hd) : null;
      var agora = new Date().toISOString();
      var forca = { teste: f.teste, nome: f.teste === "outro" ? f.nomeTeste : (TESTES.filter(function (t) { return t[0] === f.teste; })[0] || [])[1], carga: f.teste === "sentar" ? null : carga, reps: reps, rmEstimado: rm };
      if (hd && dono) {
        var hp = Object.assign({}, hd, { "Content-Type": "application/json", Prefer: "return=minimal" });
        try {
          if (peso) await fetch(SUPA + "/rest/v1/registros_peso", { method: "POST", headers: hp, body: JSON.stringify({ id: "peso_" + novoId(), owner_id: dono, student_id: p.st.id, data: { date: f.data, peso: peso, origem: "avaliacao", status: "aprovado", enviadoEm: agora, conferidoEm: agora } }) });
          var imc = peso && alt ? Math.round(peso / Math.pow(alt / 100, 2) * 10) / 10 : null;
          var membros = {}; if (bra) membros.bracoRelaxado = { d: bra }; if (cox) membros.coxa = { d: cox };
          await fetch(SUPA + "/rest/v1/avaliacoes_antropometricas", { method: "POST", headers: hp, body: JSON.stringify({ id: "an_" + novoId(), owner_id: dono, student_id: p.st.id, data: { date: f.data, peso: peso, altura: alt, imc: imc, rcq: cin && qua ? Math.round(cin / qua * 100) / 100 : null, rcest: cin && alt ? Math.round(cin / alt * 100) / 100 : null, bio: null, dobras: null, tronco: { cintura: cin, quadril: qua }, membros: membros, sentarLevantar30s: f.teste === "sentar" ? reps : null, forca: forca, obs: f.obs || "", origem: "consultoria50", avaliacao: a.id, status: "conferido", criadoEm: agora, conferidoEm: agora, atualizadoEm: agora, atualizadoPor: "professor" } }) });
        } catch (e) { window.alert("Não consegui salvar as medidas na Avaliação. Confira a internet e tente de novo."); setSalvando(false); return; }
      }
      p.onSalvar(Object.assign({}, a, { feita: true, confirmada: true, data: f.data, resumo: { peso: peso, altura: alt, cintura: cin, quadril: qua, braco: bra, coxa: cox, forca: forca } }));
    };
    var dica = a.id !== "inicial" && base.forca ? "Na avaliação inicial: " + (base.forca.nome || "") + (base.forca.carga ? " · " + base.forca.carga + " kg" : "") + " · " + base.forca.reps + " repetições. Use o mesmo teste para comparar." : null;
    return h("div", { style: { background: "#F8FAFC", borderRadius: 12, padding: 12, display: "flex", flexDirection: "column", gap: 10 } },
      h("label", { style: { display: "flex", flexDirection: "column", gap: 3, fontSize: 11.5, fontWeight: 700, color: C.cinza2 } }, "Data da avaliação", h("input", { type: "date", value: f.data, onChange: set("data"), style: inp })),
      h("div", { style: { fontSize: 12, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: C.cinza } }, "Medidas"),
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } }, campo("peso", "Peso (kg)"), campo("altura", "Altura (cm)"), campo("cintura", "Cintura (cm)"), campo("quadril", "Quadril (cm)"), forte ? campo("braco", "Braço (cm)") : null, forte ? campo("coxa", "Coxa (cm)") : null),
      h("div", { style: { fontSize: 12, fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: C.cinza, marginTop: 2 } }, "Teste de força"),
      dica ? h("span", { style: { fontSize: 12, color: C.laranjaTxt, lineHeight: 1.45 } }, dica) : null,
      h("div", { style: { display: "flex", gap: 6, flexWrap: "wrap" } }, TESTES.map(function (t) { var on = f.teste === t[0]; return h("button", { key: t[0], type: "button", onClick: function () { setF(function (x) { return Object.assign({}, x, { teste: t[0] }); }); }, style: { padding: "7px 11px", borderRadius: 18, border: "1.5px solid " + (on ? C.escuro : C.borda), background: on ? C.escuro : "#fff", color: on ? "#fff" : C.escuro, fontSize: 12.5, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, t[1]); })),
      f.teste === "outro" ? h("label", { style: { display: "flex", flexDirection: "column", gap: 3, fontSize: 11.5, fontWeight: 700, color: C.cinza2 } }, "Nome do teste", h("input", { value: f.nomeTeste, onChange: set("nomeTeste"), placeholder: "Ex.: leg press 45°", style: Object.assign({}, inp, { fontWeight: 500 }) })) : null,
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } }, f.teste === "sentar" ? null : campo("carga", "Carga (kg)"), campo("reps", f.teste === "sentar" ? "Repetições em 30s" : "Repetições")),
      rm ? h("span", { style: { fontSize: 12.5, color: C.cinza2 } }, "Força máxima estimada: ", h("b", null, rm + " kg")) : null,
      h("label", { style: { display: "flex", flexDirection: "column", gap: 3, fontSize: 11.5, fontWeight: 700, color: C.cinza2 } }, "Observações", h("textarea", { value: f.obs, onChange: set("obs"), rows: 2, style: Object.assign({}, inp, { height: "auto", padding: 8, fontWeight: 500, fontSize: 13.5 }) })),
      h("div", { style: { display: "flex", gap: 6 } }, btnP(salvando ? "Salvando..." : "Salvar avaliação", salvando ? null : salvar, "esc"), btnP("Cancelar", p.onCancelar, "sec")));
  };

  var PainelFicha = function (p) {
    var st = p.st, c = st.consultoria50;
    var _a = useState(null), editando = _a[0], setEditando = _a[1];
    var _r = useState(null), registrando = _r[0], setRegistrando = _r[1];
    if (!c) return null;
    var lista = avaliacoesDe(c);
    var salvarAval = function (a) {
      atualizar(p.setStudents, st.id, function (x) {
        var c2 = Object.assign({}, x.consultoria50);
        var av = (c2.avaliacoes || []).filter(function (y) { return y.id !== a.id; });
        var lim = { id: a.id, titulo: a.titulo, data: a.data, hora: a.hora || "", formato: a.formato || "", link: a.link || "", confirmada: !!a.confirmada, feita: !!a.feita, resumo: a.resumo || null };
        av.push(lim); c2.avaliacoes = av;
        return Object.assign({}, x, { consultoria50: c2 });
      });
      setEditando(null); setRegistrando(null);
    };
    var statusTxt = { pendente: "Pagamento a confirmar", confirmado: "Pagamento confirmado · treino ainda não liberado", recusado: "Pagamento marcado como não caiu", liberado: "Treino liberado em " + ddmm(c.liberadoEm) + " · semana " + semanaDe(c) + " de " + totalSemanas(c) }[c.status] || "";
    return h("div", { style: { background: "#fff", border: "1.5px solid " + C.laranja, borderRadius: 14, padding: "12px 14px", marginBottom: 16, display: "flex", flexDirection: "column", gap: 10 } },
      h("div", null,
        h("div", { style: { fontSize: 13, fontWeight: 800, color: "#334155" } }, "Consultoria " + nomeProg(c) + (mesesDe(c) === 12 ? " · anual" : " · semestral")),
        h("div", { style: { fontSize: 12, color: C.cinza, marginTop: 2 } }, statusTxt + (c.valorPago || c.valor ? " · " + brl(c.valorPago || valorDe(c)) : ""))),
      c.status === "pendente" || c.status === "recusado" ? h("div", { style: { display: "flex", gap: 8 } }, btnP("Confirmar pagamento", function () { confirmarPagamento(st, p.setStudents, p.setPagamentos); }), c.status === "pendente" ? btnP("Não caiu", function () { naoCaiu(st, p.setStudents); }, "sec") : null) : null,
      h("div", { style: { display: "flex", flexDirection: "column", gap: 8 } }, lista.map(function (a) {
        return h("div", { key: a.id, style: { borderTop: "1px solid #F1F5F9", paddingTop: 8 } },
          h("div", { style: { display: "flex", alignItems: "center", gap: 8 } },
            h("div", { style: { flex: 1, minWidth: 0 } },
              h("div", { style: { fontSize: 13, fontWeight: 700, color: C.escuro } }, a.titulo),
              h("div", { style: { fontSize: 12, color: a.feita ? C.verde : C.cinza } }, a.feita ? "Feita em " + ddmm(a.data) + (a.resumo ? [a.resumo.peso ? " · " + a.resumo.peso + " kg" : "", a.resumo.cintura ? " · cintura " + a.resumo.cintura + " cm" : "", a.resumo.forca ? " · " + (a.resumo.forca.nome || "força") + ": " + (a.resumo.forca.carga ? a.resumo.forca.carga + " kg × " : "") + a.resumo.forca.reps : ""].join("") : "") : a.confirmada ? linhaData(a) : a.data ? "Previsão " + ddmm(a.data) + " · a confirmar" : "A agendar")),
            editando === a.id || registrando === a.id || a.feita || (a.id !== "inicial" && c.status !== "liberado") ? null : h("button", { type: "button", onClick: function () { setEditando(a.id); setRegistrando(null); }, style: { border: "none", background: "#F1F5F9", borderRadius: 9, height: 32, padding: "0 10px", fontSize: 12.5, fontWeight: 700, color: C.cinza2, cursor: "pointer", fontFamily: "inherit" } }, a.confirmada ? "Mudar" : "Agendar"),
            !a.feita && editando !== a.id && registrando !== a.id && (a.id === "inicial" || c.status === "liberado") ? h("button", { type: "button", onClick: function () { setRegistrando(a.id); setEditando(null); }, style: { border: "none", background: C.verdeClaro, borderRadius: 9, height: 32, padding: "0 10px", fontSize: 12.5, fontWeight: 700, color: C.verde, cursor: "pointer", fontFamily: "inherit" } }, "Registrar") : null),
          editando === a.id ? h("div", { style: { marginTop: 8 } }, h(CampoAval, { a: a, onSalvar: salvarAval, onCancelar: function () { setEditando(null); } })) : null,
          registrando === a.id ? h("div", { style: { marginTop: 8 } }, h(RegistroAval, { a: a, c50: c, st: st, onSalvar: salvarAval, onCancelar: function () { setRegistrando(null); } })) : null);
      })),
      c.status === "confirmado" ? h("div", { style: { display: "flex", flexDirection: "column", gap: 6 } },
        btnP("Liberar o treino para ela", function () { liberar(st, p.setStudents); }, "esc"),
        h("span", { style: { fontSize: 11.5, color: C.cinza, lineHeight: 1.45 } }, "Monte o programa antes, na aba Treino. Ao liberar, a semana 1 começa hoje e o Longevus 360 entra incluído por " + mesesDe(c) + " meses.")) : null);
  };

  window.LongevusConsultoria = { Boas: Boas, Espera: Espera, Programacao: Programacao, Faixa: Faixa, Lembrete: Lembrete, PainelInicio: PainelInicio, PainelFicha: PainelFicha, RegistroAval: RegistroAval, semanaDe: semanaDe, proxima: proxima };
})();
