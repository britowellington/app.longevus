/* Só da versão de teste: mantém a navegação dentro das páginas -teste e mostra o selo. Não vai para o app oficial. */
(function () {
  var T = ["longevus-app", "aluno", "longevus-programa", "longevus-biblioteca", "longevus-circuito", "longevus-cronometro", "longevus-admin"];
  var troca = function (u) {
    u = String(u || "");
    if (/^https?:/.test(u) && u.indexOf(location.origin) !== 0) return u;
    return u.replace(new RegExp("(^|/)(" + T.join("|") + ")\\.html"), "$1$2-teste.html");
  };
  var abrir = window.open;
  window.open = function (u, alvo, op) { return abrir.call(window, troca(u), alvo, op); };
  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest && e.target.closest("a[href]");
    if (a) { var h = a.getAttribute("href"), n = troca(h); if (n !== h) a.setAttribute("href", n); }
  }, true);
  var selo = function () {
    var d = document.createElement("div"); d.textContent = "TESTE"; d.id = "lv-selo-teste";
    d.setAttribute("style", "position:fixed;top:4px;left:50%;transform:translateX(-50%);z-index:2147483600;background:#1C1812;color:#fff;font:700 10px/1 system-ui,sans-serif;letter-spacing:.08em;padding:4px 8px;border-radius:8px;opacity:.75;pointer-events:none");
    document.body.appendChild(d);
  };
  if (document.body) selo(); else document.addEventListener("DOMContentLoaded", selo);
})();
