/* Longevus: card "Dados para nota fiscal" no Início do app do aluno.
   Só aparece para aluno com plano pago ativo e sem dados fiscais (quem decide é a rpc_fiscal_aluno_convite).
   Abre o mesmo formulário do link enviado pelo WhatsApp (dados-fiscais.html). */
(function () {
  if (window.LongevusFiscalAluno) return;
  const { useState, useEffect } = React;
  const h = React.createElement;
  const DIAS_LEMBRAR = 3;
  const chave = (id) => "lv_fiscal_depois_" + id;
  const adiado = (id) => { try { return Number(localStorage.getItem(chave(id)) || 0) > Date.now(); } catch (e) { return false; } };
  const adiar = (id) => { try { localStorage.setItem(chave(id), String(Date.now() + DIAS_LEMBRAR * 864e5)); } catch (e) {} };
  const consultar = async (criar) => {
    try {
      const sb = window.__LV_SUPA;
      if (!sb) return null;
      const { data, error } = await sb.rpc("rpc_fiscal_aluno_convite", { p_criar: !!criar });
      return error ? null : data;
    } catch (e) { return null; }
  };

  const Card = ({ studentId }) => {
    const [mostrar, setMostrar] = useState(false);
    const [abrindo, setAbrindo] = useState(false);
    const [erro, setErro] = useState("");
    useEffect(() => {
      if (!studentId || adiado(studentId)) return;
      let vivo = true;
      consultar(false).then((r) => { if (vivo) setMostrar(!!(r && r.pendente)); });
      return () => { vivo = false; };
    }, [studentId]);
    if (!mostrar) return null;
    const abrir = async () => {
      setAbrindo(true); setErro("");
      const r = await consultar(true);
      if (r && r.token) { location.href = "dados-fiscais.html?t=" + encodeURIComponent(r.token) + "&app=1"; return; }
      setAbrindo(false);
      if (r && !r.pendente) { setMostrar(false); return; }
      setErro("Não consegui abrir agora. Confira a internet e tente de novo.");
    };
    return h("section", { "aria-label": "Dados para nota fiscal", style: { flexShrink: 0, background: "#FDFCFA", color: "#1C1812", borderRadius: 20, padding: "16px 16px 8px", boxShadow: "0 1px 2px rgba(28,24,18,0.04), 0 10px 28px rgba(28,24,18,0.07)" } },
      h("div", { style: { display: "flex", gap: 14, alignItems: "flex-start" } },
        h("span", { style: { width: 42, height: 42, borderRadius: 12, background: "#F6E6DC", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } },
          h("svg", { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "#B85C38", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, h("path", { d: "M7 3h8l4 4v14H7zM15 3v4h4M10 12h6M10 16h4" }))),
        h("div", { style: { flex: 1, minWidth: 0 } },
          h("div", { style: { fontSize: 17, fontWeight: 800 } }, "Dados para nota fiscal"),
          h("div", { style: { fontSize: 14.5, lineHeight: 1.45, color: "#5C5046", marginTop: 3 } }, "A partir de janeiro, as mensalidades terão nota fiscal. Leva 1 minuto para preencher."))),
      erro ? h("div", { role: "alert", style: { fontSize: 13.5, color: "#B91C1C", marginTop: 10 } }, erro) : null,
      h("button", { type: "button", onClick: abrir, disabled: abrindo, style: { width: "100%", minHeight: 50, marginTop: 14, border: "none", borderRadius: 16, background: "#B85C38", color: "#fff", fontSize: 16, fontWeight: 700, fontFamily: "inherit", cursor: "pointer", opacity: abrindo ? 0.7 : 1 } }, abrindo ? "Abrindo..." : "Preencher agora"),
      h("button", { type: "button", onClick: () => { adiar(studentId); setMostrar(false); }, style: { width: "100%", minHeight: 44, border: "none", background: "transparent", color: "#7A6B5F", fontSize: 14, fontWeight: 600, fontFamily: "inherit", cursor: "pointer" } }, "Lembrar depois"));
  };

  window.LongevusFiscalAluno = { Card };
})();
