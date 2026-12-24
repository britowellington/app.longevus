/* Longevus · demonstração. Abre a página oficial de mesmo nome (pasta de cima) com o banco
   simulado (demo-banco.js) no lugar do Supabase. Não há cópia do app aqui: o que muda no app
   oficial aparece na demonstração sozinho. */
(function () {
  var LIBERADAS = ["longevus-app.html", "aluno.html", "longevus-programa.html", "longevus-biblioteca.html",
    "longevus-circuito.html", "longevus-cronometro.html", "longevus-hub.html", "longevus-questionario.html"];
  var pagina = location.pathname.split("/").pop();
  var avisar = function (t) { document.getElementById("msg").textContent = t; };
  if (LIBERADAS.indexOf(pagina) < 0) return;
  // Só a internet que a demonstração precisa. O endereço do Supabase fica bloqueado pelo navegador.
  var CSP = "connect-src 'self' https://cdn.jsdelivr.net https://api.open-meteo.com; form-action 'none'";
  fetch("../" + pagina, { cache: "no-store" }).then(function (r) {
    if (!r.ok) throw new Error(r.status);
    return r.text();
  }).then(function (html) {
    html = html.replace(/<link[^>]+rel="manifest"[^>]*>/g, "").replace(/<link[^>]+supabase\.co[^>]*>/g, "");
    html = html.replace(/<(script|link|img)\b[^>]*>/g, function (tag) {
      return tag.replace(/\b(src|href)="(?!https?:|data:|\/|#|\.\.\/)([^"]+)"/, '$1="../$2"');
    });
    var topo = '<meta http-equiv="Content-Security-Policy" content="' + CSP + '"/><meta name="robots" content="noindex"/>' +
      '<script src="demo-banco.js?v=1"><\/script>';
    html = html.replace(/<head[^>]*>/, function (m) { return m + topo; });
    // Baixa antes as bibliotecas de fora: em internet lenta o Chrome barra script externo escrito na hora
    var fora = (html.match(/<script[^>]+src="https:[^"]+"/g) || []).map(function (t) { return t.replace(/.*src="([^"]+)"/, "$1"); });
    return Promise.all(fora.map(function (u) { return fetch(u, { mode: "no-cors" }).catch(function () {}); })).then(function () {
      document.open(); document.write(html); document.close();
    });
  }).catch(function () { avisar("Não consegui abrir a demonstração. Verifique a internet e recarregue a página."); });
})();
