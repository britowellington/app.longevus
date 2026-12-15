// Longevus · Painel: olhinho que esconde os valores em dinheiro no Financeiro.
// Usa a mesma escolha do Início (localStorage "lv_ocultar_fin").
// Troca por pontinhos só o que aparece na tela: campos de edição, mensagens, PDFs e cálculos seguem com o valor real.
// Precisa carregar antes dos outros módulos do painel.
(function () {
  const LS = "lv_ocultar_fin";
  const VALOR = /R\$\s?[-−–]?\s?\d[\d.,]*/g;
  const original = React.createElement;
  let ativo = false;
  const troca = (c) => typeof c === "string" ? (c.indexOf("R$") >= 0 ? c.replace(VALOR, "R$ •••••") : c) : Array.isArray(c) && c.some((x) => typeof x === "string") ? c.map(troca) : c;
  React.createElement = function (tipo, props) {
    if (!ativo || typeof tipo !== "string" || tipo === "textarea" || tipo === "option" || arguments.length < 3) return original.apply(this, arguments);
    const args = [tipo, props];
    for (let i = 2; i < arguments.length; i++) args.push(troca(arguments[i]));
    return original.apply(this, args);
  };
  window.LongevusOcultar = {
    ler() {
      try {
        return localStorage.getItem(LS) === "1";
      } catch (e) {
        return false;
      }
    },
    gravar(v) {
      try {
        localStorage.setItem(LS, v ? "1" : "0");
      } catch (e) {
      }
    },
    mascarar(v) {
      ativo = !!v;
    }
  };
})();
