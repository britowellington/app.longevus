/* Longevus: mantém a tela acesa enquanto um cronômetro de treino está rodando.
   App do aluno: cronômetro do treino (lv_crono_treino) e cardio guiado.
   Painel do professor: cronômetro do treino presencial (pv_crono|aluno|dia).
   Quando nada está rodando, a tela volta a apagar normalmente. */
(function () {
  if (window.LvTela) return;
  var travas = {};
  var wake = null, pedindo = false;
  var LIMITE = 4 * 3600 * 1000; // treino esquecido rodando há mais de 4h não segura a tela

  function hoje() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function rodando(c) { return !!(c && c.ini && !c.pausa && Date.now() - c.ini < LIMITE); }

  function cronoAtivo() {
    try {
      var hj = hoje();
      var m = JSON.parse(localStorage.getItem("lv_crono_treino") || "{}");
      for (var k in m) if (k.slice(-hj.length) === hj && rodando(m[k])) return true;
      var suf = "|" + hj;
      for (var i = 0; i < localStorage.length; i++) {
        var ch = localStorage.key(i);
        if (ch && ch.indexOf("pv_crono|") === 0 && ch.slice(-suf.length) === suf && rodando(JSON.parse(localStorage.getItem(ch) || "null"))) return true;
      }
    } catch (e) {}
    return false;
  }

  function atualizar() {
    if (!("wakeLock" in navigator)) return;
    var quer = document.visibilityState === "visible" && (Object.keys(travas).length > 0 || cronoAtivo());
    if (quer && !wake && !pedindo) {
      pedindo = true;
      navigator.wakeLock.request("screen").then(function (w) {
        pedindo = false; wake = w;
        w.addEventListener("release", function () { if (wake === w) wake = null; });
      }).catch(function () { pedindo = false; });
    } else if (!quer && wake) {
      var w = wake; wake = null;
      try { w.release(); } catch (e) {}
    }
  }

  window.LvTela = {
    // segurar("nome") mantém a tela acesa e devolve a função que solta
    segurar: function (id) {
      travas[id] = (travas[id] || 0) + 1; atualizar();
      return function () { if (travas[id] && --travas[id] <= 0) delete travas[id]; atualizar(); };
    },
    atualizar: atualizar
  };

  setInterval(atualizar, 2000);
  document.addEventListener("visibilitychange", atualizar);
  window.addEventListener("pv-crono", function () { setTimeout(atualizar, 50); });
  // O pedido precisa de um toque do usuário em alguns aparelhos: tenta de novo a cada toque
  document.addEventListener("pointerup", function () { setTimeout(atualizar, 80); }, true);
})();
