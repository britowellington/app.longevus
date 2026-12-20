// Longevus · Minha rota (app do aluno). Caminhada, corrida e bike na rua, gravadas pelo GPS. Sem Babel.
// Salva em gasto_atividades (mesma tabela das atividades extras), então as calorias entram sozinhas
// no "déficit do treino" da aba Calorias, sem mudar nada lá.
// data = { date, tipo, modalidade, intensidade, rotulo, minutos, met, kcal, fonte: "gps" | "relogio", fcMedia,
//          gps: { km, subida, ritmo, inicio, fim, rota: [[lat, lon], ...], perfil: [m, ...] }, createdAt }
// A rota salva corta os primeiros e os últimos 200 m, para não mostrar onde o aluno mora.
(function () {
  if (window.LongevusRota) return;
  const { useState, useEffect, useRef } = React;
  const h = React.createElement;
  const SUPA_URL = "https://jpduxfbigcdxmtcozqpp.supabase.co";
  const SUPA_KEY = "sb_publishable_VZSgcxu5ps3eR9UAjuRr4Q_B65WTx_h";
  const SERIF = "'Cormorant Garamond', Georgia, serif";
  const C = { escuro: "#1C1812", escuro2: "#2E2820", laranja: "#FF5603", terra: "#B85C38", fundo: "#F7F3EE", cartao: "#FDFCFA", cinza: "#7A6B5F", borda: "#E6DED2", verde: "#0F766E", verdeFundo: "#E7F3EF", sombra: "0 1px 2px rgba(28,24,18,0.04), 0 10px 28px rgba(28,24,18,0.07)" };
  const CHAVE = "lv_rota_ativa";
  const TIPOS = [
    ["caminhada", "Caminhada", "M13.5 4.5a1.5 1.5 0 1 0 .01 0M7 21l3-4 1-5-3 1-1 3M11 12l3 3v6M10 7l3-1 2 3 3 1"],
    ["corrida", "Corrida", "M14.5 4a1.5 1.5 0 1 0 .01 0M5 20l4-3 2-4 4 3 1 4M8 10l3-3 4 1 2 4 3 1"],
    ["bicicleta", "Bike", "M6 13a4 4 0 1 0 .01 0M18 13a4 4 0 1 0 .01 0M6 17l4-7h5l3 7M10 10l2 7"]
  ];
  const NOME = { caminhada: "Caminhada", corrida: "Corrida", bicicleta: "Bike" };

  // ── Utilitários ─────────────────────────────────────────────
  const pad = (n) => String(n).padStart(2, "0");
  const hojeISO = () => { const d = new Date(); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE) || "null"); } catch (e) { return null; } };
  const gravar = (s) => { try { localStorage.setItem(CHAVE, JSON.stringify(s)); } catch (e) {} };
  const apagar = () => { try { localStorage.removeItem(CHAVE); } catch (e) {} };
  const rad = (g) => g * Math.PI / 180;
  const distM = (a, b) => {
    const R = 6371000, dLa = rad(b[0] - a[0]), dLo = rad(b[1] - a[1]);
    const x = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  };
  const virgula = (v, d) => (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d).replace(".", ",");
  const km = (m) => virgula((m || 0) / 1000, 2);
  const relogio = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000)), hh = Math.floor(s / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
    return (hh ? hh + ":" + pad(mm) : mm) + ":" + pad(ss);
  };
  const ritmoTxt = (tipo, m, ms) => {
    if (!m || m < 50 || !ms) return tipo === "bicicleta" ? "0,0" : "--";
    if (tipo === "bicicleta") return virgula(m / 1000 / (ms / 3600000), 1);
    const sKm = ms / 1000 / (m / 1000), mi = Math.floor(sKm / 60), se = Math.round(sKm % 60);
    return se === 60 ? (mi + 1) + "'00\"" : mi + "'" + pad(se) + "\"";
  };
  const ritmoUn = (tipo) => tipo === "bicicleta" ? "km/h" : "/km";

  // Gasto: equações do ACSM (caminhada e corrida usam velocidade e inclinação). Bike: MET pela velocidade.
  // Devolve o MET médio; as calorias seguem a conta do app: (MET - 1) x peso x horas.
  const metDe = (tipo, m, ms, subida) => {
    const min = ms / 60000;
    if (!m || !min) return tipo === "corrida" ? 7 : tipo === "bicicleta" ? 5.5 : 3.5;
    const v = m / min; // metros por minuto
    const g = Math.max(0, Math.min(0.3, (subida || 0) / m));
    if (tipo === "bicicleta") {
      const kmh = v * 60 / 1000;
      return Math.min(16, (kmh < 16 ? 4 : kmh < 19 ? 6.8 : kmh < 22 ? 8 : 10) + g * 20);
    }
    const vo2 = tipo === "corrida" || v > 134 ? 3.5 + 0.2 * v + 0.9 * v * g : 3.5 + 0.1 * v + 1.8 * v * g;
    return Math.min(18, Math.max(2, vo2 / 3.5));
  };
  const kcalDe = (met, peso, minutos) => met && peso && minutos ? Math.max(0, Math.round((met - 1) * peso * minutos / 60)) : 0;
  const subidaDe = (alts, limiar) => {
    let s = 0, base = null;
    (alts || []).forEach((a) => {
      if (a == null || !isFinite(a)) return;
      if (base == null) { base = a; return; }
      if (a - base >= limiar) { s += a - base; base = a; } else if (a < base) base = a;
    });
    return Math.round(s);
  };

  const supa = () => window.__LV_SUPA;
  const headers = async () => {
    let token = SUPA_KEY;
    try { const r = await supa().auth.getSession(); token = (r && r.data && r.data.session && r.data.session.access_token) || SUPA_KEY; } catch (e) {}
    return { apikey: SUPA_KEY, Authorization: "Bearer " + token, "Content-Type": "application/json" };
  };
  const aluno = async () => {
    try {
      const r0 = await supa().auth.getSession();
      const uid = r0 && r0.data && r0.data.session && r0.data.session.user && r0.data.session.user.id;
      const hh = await headers();
      const r = await fetch(SUPA_URL + "/rest/v1/students?select=id,owner_id&limit=1" + (uid ? "&user_id=eq." + encodeURIComponent(uid) : ""), { headers: hh });
      const rows = r.ok ? await r.json() : [];
      return rows && rows[0] || null;
    } catch (e) { return null; }
  };

  const falar = (txt) => {
    try {
      if (!window.speechSynthesis) return;
      const u = new SpeechSynthesisUtterance(txt);
      u.lang = "pt-BR"; u.rate = 0.95;
      window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
    } catch (e) {}
  };

  // Leaflet e o mapa do OpenStreetMap só carregam quando a tela do mapa abre
  let leafletP = null;
  const leaflet = () => {
    if (window.L) return Promise.resolve(window.L);
    if (leafletP) return leafletP;
    leafletP = new Promise((ok, erro) => {
      const css = document.createElement("link");
      css.rel = "stylesheet"; css.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
      document.head.appendChild(css);
      const s = document.createElement("script");
      s.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
      s.onload = () => window.L ? ok(window.L) : erro();
      s.onerror = () => { leafletP = null; erro(); };
      document.head.appendChild(s);
    });
    return leafletP;
  };

  // ── Peças visuais ───────────────────────────────────────────
  const Ic = ({ d, cor, tam, larg }) => h("svg", { width: tam || 22, height: tam || 22, viewBox: "0 0 24 24", fill: "none", stroke: cor || "currentColor", strokeWidth: larg || 1.9, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, h("path", { d }));
  const IC_ROTA = "M6 20a2 2 0 1 0 .01 0M18 6a2 2 0 1 0 .01 0M8 20h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6";
  const Voltar = ({ onClick, txt }) => h("button", { type: "button", onClick, style: { alignSelf: "flex-start", display: "flex", alignItems: "center", gap: 6, height: 40, padding: "0 14px 0 10px", borderRadius: 20, border: "1.5px solid " + C.borda, background: "#fff", color: C.escuro, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, h(Ic, { d: "M15 6l-6 6 6 6", tam: 18, larg: 2.2 }), txt || "Voltar");
  const Botao = ({ children, onClick, tipo, disabled, style }) => h("button", { type: "button", onClick, disabled, style: { width: "100%", minHeight: 54, borderRadius: 16, border: tipo === "sec" ? "1.5px solid " + C.borda : "none", background: tipo === "sec" ? "#fff" : tipo === "terra" ? C.terra : C.laranja, color: tipo === "sec" ? C.escuro : "#fff", fontSize: 16, fontWeight: 800, cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.55 : 1, fontFamily: "inherit", ...(style || {}) } }, children);
  const Caixa = ({ rot, val, un, grande }) => h("div", { style: { background: "#fff", border: "1.5px solid " + C.borda, borderRadius: 14, padding: "10px 8px", textAlign: "center", minWidth: 0 } },
    h("div", { style: { fontSize: 12, fontWeight: 600, color: C.cinza } }, rot),
    h("div", { style: { fontSize: grande ? 26 : 19, fontWeight: 800, color: C.escuro, whiteSpace: "nowrap" } }, val, un ? h("span", { style: { fontSize: 12, fontWeight: 600 } }, " " + un) : null));
  const Aviso = ({ children, verde }) => h("div", { style: { display: "flex", gap: 10, alignItems: "flex-start", background: verde ? C.verdeFundo : "#FDF1E6", color: verde ? "#0B4F45" : "#6A3A12", borderRadius: 14, padding: "11px 14px", fontSize: 13, lineHeight: 1.45 } },
    h(Ic, { d: verde ? "M5 12l5 5 9-10" : "M12 3a9 9 0 1 0 .01 0M12 8v5M12 16h.01", tam: 18, larg: 2.2, cor: verde ? "#0F766E" : "#C2410C" }), h("span", null, children));

  // Desenho simples da rota (aparece na hora, mesmo sem internet para o mapa)
  const RotaSvg = ({ pts, alt }) => {
    const L = alt || 180, W = 360;
    if (!pts || pts.length < 2) return h("div", { style: { height: L, display: "flex", alignItems: "center", justifyContent: "center", color: C.cinza, fontSize: 13 } }, "A rota aparece aqui quando você começar a andar");
    let a = 90, b = -90, c = 180, d = -180;
    pts.forEach((p) => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); });
    const kx = Math.cos(rad((a + b) / 2)), sx = (d - c) * kx || 1e-6, sy = (b - a) || 1e-6, esc = Math.min((W - 30) / sx, (L - 30) / sy);
    const xy = (p) => [15 + ((p[1] - c) * kx) * esc + ((W - 30) - sx * esc) / 2, L - 15 - (p[0] - a) * esc - ((L - 30) - sy * esc) / 2];
    const dd = pts.map((p, i) => (i ? "L" : "M") + xy(p).map((v) => v.toFixed(1)).join(" ")).join(" ");
    const f = xy(pts[pts.length - 1]), i0 = xy(pts[0]);
    return h("svg", { viewBox: "0 0 " + W + " " + L, style: { width: "100%", height: L, display: "block" }, role: "img", "aria-label": "Desenho da rota" },
      h("path", { d: dd, fill: "none", stroke: C.terra, strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round" }),
      h("circle", { cx: i0[0], cy: i0[1], r: 6, fill: "#fff", stroke: C.terra, strokeWidth: 3 }),
      h("circle", { cx: f[0], cy: f[1], r: 7, fill: C.laranja, stroke: "#fff", strokeWidth: 3 }));
  };

  const Mapa = ({ pts, alt, ao_vivo }) => {
    const caixa = useRef(null), mapa = useRef(null), linha = useRef(null), ponto = useRef(null);
    const [ok, setOk] = useState(!!window.L);
    useEffect(() => { let vivo = true; leaflet().then(() => { if (vivo) setOk(true); }).catch(() => {}); return () => { vivo = false; }; }, []);
    useEffect(() => {
      if (!ok || !caixa.current || !window.L || !pts || pts.length < 1) return;
      const L = window.L;
      if (!mapa.current) {
        mapa.current = L.map(caixa.current, { zoomControl: false, attributionControl: true });
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(mapa.current);
        linha.current = L.polyline([], { color: C.terra, weight: 5 }).addTo(mapa.current);
        ponto.current = L.circleMarker(pts[0], { radius: 7, color: "#fff", weight: 3, fillColor: C.laranja, fillOpacity: 1 }).addTo(mapa.current);
        mapa.current.setView(pts[pts.length - 1], 16);
      }
      linha.current.setLatLngs(pts);
      ponto.current.setLatLng(pts[pts.length - 1]);
      if (ao_vivo) mapa.current.panTo(pts[pts.length - 1], { animate: true });
      else if (pts.length > 1) mapa.current.fitBounds(linha.current.getBounds(), { padding: [24, 24] });
    }, [ok, pts && pts.length, ao_vivo]);
    useEffect(() => () => { try { mapa.current && mapa.current.remove(); } catch (e) {} mapa.current = null; }, []);
    const temMapa = ok && pts && pts.length > 0;
    return h("div", { style: { position: "relative", height: alt || 260, background: "#EDE6DC", overflow: "hidden" } },
      h("div", { ref: caixa, style: { position: "absolute", inset: 0, visibility: temMapa ? "visible" : "hidden" } }),
      !temMapa ? h("div", { style: { position: "absolute", inset: 0 } }, h(RotaSvg, { pts, alt: alt || 260 })) : null);
  };

  const Perfil = ({ alts }) => {
    const v = (alts || []).filter((x) => x != null && isFinite(x));
    if (v.length < 2) return null;
    const mn = Math.min.apply(null, v), mx = Math.max.apply(null, v), W = 320, H = 34, rg = Math.max(mx - mn, 8);
    const pts = v.map((a, i) => [i / (v.length - 1) * W, H - 3 - (a - mn) / rg * (H - 8)]);
    const linha = pts.map((p, i) => (i ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" ");
    return h("div", { style: { padding: "0 14px 10px" } },
      h("svg", { viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "none", style: { width: "100%", height: H, display: "block" }, role: "img", "aria-label": "Altimetria: de " + Math.round(mn) + " a " + Math.round(mx) + " metros" },
        h("path", { d: linha + " L" + W + " " + H + " L0 " + H + " Z", fill: "#F6E4DA" }),
        h("path", { d: linha, fill: "none", stroke: C.terra, strokeWidth: 2 })),
      h("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 11, fontWeight: 600, color: C.cinza } }, h("span", null, "Altimetria"), h("span", null, "máx. " + Math.round(mx) + " m · mín. " + Math.round(mn) + " m")));
  };

  // ── Telas ───────────────────────────────────────────────────
  const Escolha = ({ onIniciar, onAcademia, onFechar }) => {
    const [tipo, setTipo] = useState("caminhada");
    const [local, setLocal] = useState("rua");
    const [voz, setVoz] = useState(true);
    const [erro, setErro] = useState("");
    const iniciar = () => {
      if (local !== "rua") { onAcademia(); return; }
      if (!("geolocation" in navigator)) { setErro("Este celular não liberou o GPS para o app."); return; }
      onIniciar(tipo, voz);
    };
    const opc = (k, tit, sub, ic) => h("button", { type: "button", onClick: () => setLocal(k), "aria-pressed": local === k, style: { width: "100%", display: "flex", alignItems: "center", gap: 12, textAlign: "left", borderRadius: 14, padding: "10px 14px", minHeight: 58, border: local === k ? "2px solid " + C.terra : "1.5px solid " + C.borda, background: local === k ? "#F6E4DA" : "#fff", color: C.escuro, cursor: "pointer", fontFamily: "inherit" } },
      h(Ic, { d: ic, cor: C.terra, larg: 2 }), h("span", { style: { flex: 1 } }, h("span", { style: { display: "block", fontSize: 15, fontWeight: 800 } }, tit), h("span", { style: { display: "block", fontSize: 12, color: C.cinza } }, sub)));
    return h("div", { style: { padding: "16px 18px 28px", display: "flex", flexDirection: "column", gap: 12, maxWidth: 520, margin: "0 auto" } },
      h(Voltar, { onClick: onFechar }),
      h("div", null,
        h("div", { style: { fontFamily: SERIF, fontSize: 32, fontWeight: 600, lineHeight: 1.1, color: C.escuro } }, "Minha rota"),
        h("div", { style: { fontSize: 13.5, color: C.cinza, marginTop: 2 } }, "Escolha a atividade e onde vai fazer")),
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 } },
        TIPOS.map((t) => h("button", { key: t[0], type: "button", onClick: () => setTipo(t[0]), "aria-pressed": tipo === t[0], style: { display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 8, padding: 12, minHeight: 82, borderRadius: 16, border: tipo === t[0] ? "2px solid " + C.terra : "1.5px solid " + C.borda, background: tipo === t[0] ? C.terra : "#fff", color: tipo === t[0] ? "#fff" : C.escuro, cursor: "pointer", fontFamily: "inherit" } },
          h(Ic, { d: t[2], cor: tipo === t[0] ? "#fff" : C.terra, tam: 24 }), h("span", { style: { fontSize: 15, fontWeight: 800 } }, t[1])))),
      h("div", { style: { fontSize: 14, fontWeight: 800, color: C.escuro, marginTop: 2 } }, "Onde vai ser?"),
      opc("rua", "Na rua", "Grava a rota, a distância e as subidas pelo GPS", "M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 8a2 2 0 1 0 .01 0"),
      opc("academia", "Na esteira ou bike da academia", "Registra o tempo e a intensidade, sem mapa", "M3 18h15l3-8M6 18l2-6h9M15 3.5a1.6 1.6 0 1 0 .01 0"),
      local === "rua" ? h("label", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", border: "1.5px solid " + C.borda, borderRadius: 14, padding: "12px 14px", fontSize: 14, fontWeight: 700, color: C.escuro } },
        "Aviso por voz a cada km", h("input", { type: "checkbox", checked: voz, onChange: (e) => setVoz(e.target.checked), style: { width: 22, height: 22, accentColor: C.terra } })) : null,
      local === "rua" ? h(Aviso, null, "Deixe o app aberto durante a atividade. A tela fica acesa sozinha para o GPS não parar.") : null,
      erro ? h("div", { role: "alert", style: { color: "#B91C1C", fontSize: 13, fontWeight: 600 } }, erro) : null,
      h(Botao, { onClick: iniciar }, local === "rua" ? "Iniciar " + NOME[tipo].toLowerCase() + " na rua" : "Registrar " + NOME[tipo].toLowerCase()));
  };

  const Gravando = ({ estado, onConcluir, onDescartar }) => {
    const s = useRef(estado);
    const [, setTick] = useState(0);
    const [sinal, setSinal] = useState(estado.pontos.length ? "ok" : "procurando");
    const [erroGps, setErroGps] = useState("");
    const ref = () => s.current;
    const salvarLocal = () => gravar(s.current);

    useEffect(() => {
      const soltar = window.LvTela && window.LvTela.segurar ? window.LvTela.segurar("rota") : null;
      const limite = ref().tipo === "bicicleta" ? 25 : ref().tipo === "corrida" ? 9 : 4;
      const wid = navigator.geolocation.watchPosition((pos) => {
        const c = pos.coords, st = ref(), agora = Date.now();
        if (c.accuracy > 40) { if (!st.pontos.length) setSinal("fraco"); return; }
        setSinal("ok"); setErroGps("");
        const p = [Math.round(c.latitude * 1e6) / 1e6, Math.round(c.longitude * 1e6) / 1e6, c.altitude != null ? Math.round(c.altitude) : null, agora];
        const ult = st.pontos[st.pontos.length - 1];
        if (!ult) { st.pontos.push(p); st.movEm = agora; salvarLocal(); setTick((t) => t + 1); return; }
        const d = distM(ult, p), dt = Math.max(1, (agora - ult[3]) / 1000);
        if (d < 5) return;
        if (d / dt > limite) return; // salto do GPS
        if (st.pausado) { ult[0] = p[0]; ult[1] = p[1]; ult[3] = agora; return; }
        if (dt <= 30) st.movMs += dt * 1000; // tempo em movimento vem dos pontos (não para quando a tela apaga)
        st.pontos.push(p); st.dist += d; st.movEm = agora;
        const k = Math.floor(st.dist / 1000);
        if (st.voz && k > (st.kmFalado || 0)) {
          st.kmFalado = k;
          falar(k + (k === 1 ? " quilômetro." : " quilômetros.") + " Tempo, " + Math.round(st.movMs / 60000) + " minutos. " + (st.tipo === "bicicleta" ? "Velocidade média, " + ritmoTxt(st.tipo, st.dist, st.movMs).replace(",", " vírgula ") + " quilômetros por hora." : "Ritmo, " + ritmoTxt(st.tipo, st.dist, st.movMs).replace("'", " minutos e ").replace("\"", " segundos") + " por quilômetro."));
        }
        salvarLocal(); setTick((t) => t + 1);
      }, (e) => {
        setErroGps(e && e.code === 1 ? "O GPS está bloqueado para o app. Libere a localização nas configurações do celular e tente de novo." : "Procurando o sinal do GPS…");
        setSinal("procurando");
      }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
      const iv = setInterval(() => {
        const st = ref(), agora = Date.now();
        const parado = !st.movEm || agora - st.movEm > 20000;
        st.autoPausa = parado && st.pontos.length > 0;
        if (agora % 10000 < 1000) salvarLocal();
        setTick((t) => t + 1);
      }, 1000);
      return () => { navigator.geolocation.clearWatch(wid); clearInterval(iv); soltar && soltar(); salvarLocal(); };
    }, []);

    const st = ref();
    const tempoMs = st.movMs + (!st.pausado && !st.autoPausa && st.movEm ? Math.min(Date.now() - st.movEm, 30000) : 0);
    const pts = st.pontos.map((p) => [p[0], p[1]]);
    const subidaGps = subidaDe(st.pontos.map((p) => p[2]), 4);
    const kcalAgora = kcalDe(metDe(st.tipo, st.dist, st.movMs, subidaGps), st.peso || 70, st.movMs / 60000);
    const status = st.pausado ? "Pausado" : sinal !== "ok" ? (sinal === "fraco" ? "Sinal do GPS fraco" : "Procurando GPS…") : st.autoPausa ? "Pausa automática" : "GPS ativo · tela acesa";
    const concluir = () => {
      if (st.dist < 50) { if (window.confirm("Quase nada foi gravado ainda. Quer descartar esta atividade?")) onDescartar(); return; }
      onConcluir(st);
    };
    return h("div", { style: { display: "flex", flexDirection: "column", minHeight: "100%" } },
      h("div", { style: { position: "relative" } },
        h(Mapa, { pts, alt: 290, ao_vivo: true }),
        h("div", { style: { position: "absolute", top: 12, left: 12, right: 12, display: "flex", justifyContent: "space-between", alignItems: "center", zIndex: 500, pointerEvents: "none" } },
          h("span", { style: { background: "#fff", borderRadius: 18, padding: "7px 12px", fontSize: 13, fontWeight: 800, color: C.escuro } }, NOME[st.tipo]),
          h("span", { style: { background: sinal === "ok" && !st.pausado ? "#E4F2DF" : "#FDF1E6", color: sinal === "ok" && !st.pausado ? "#2E6A1E" : "#9A3412", borderRadius: 18, padding: "7px 12px", fontSize: 12, fontWeight: 800 } }, status))),
      h("div", { style: { padding: "14px 18px 24px", display: "flex", flexDirection: "column", gap: 10, maxWidth: 520, margin: "0 auto", width: "100%", boxSizing: "border-box" } },
        erroGps ? h("div", { role: "alert", style: { color: "#9A3412", fontSize: 13, fontWeight: 600 } }, erroGps) : null,
        h("div", { style: { textAlign: "center" } },
          h("div", { style: { fontSize: 13, fontWeight: 600, color: C.cinza } }, "Distância"),
          h("div", { style: { fontFamily: SERIF, fontSize: 58, fontWeight: 600, lineHeight: 1, color: C.escuro } }, km(st.dist), h("span", { style: { fontSize: 24 } }, " km"))),
        h("div", { style: { display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 } },
          h(Caixa, { rot: "Tempo", val: relogio(tempoMs), grande: true }),
          h(Caixa, { rot: st.tipo === "bicicleta" ? "Velocidade" : "Ritmo", val: ritmoTxt(st.tipo, st.dist, st.movMs), un: ritmoUn(st.tipo), grande: true }),
          h(Caixa, { rot: "Subida", val: "+" + subidaGps, un: "m", grande: true }),
          h(Caixa, { rot: "Calorias", val: String(kcalAgora), un: "kcal", grande: true })),
        h("div", { style: { display: "flex", gap: 10, marginTop: 4 } },
          h(Botao, { tipo: "sec", onClick: () => { st.pausado = !st.pausado; st.movEm = Date.now(); const u = st.pontos[st.pontos.length - 1]; if (u) u[3] = Date.now(); salvarLocal(); setTick((t) => t + 1); }, style: { flex: 1 } }, st.pausado ? "Retomar" : "Pausar"),
          h(Botao, { tipo: "terra", onClick: concluir, style: { flex: 1 } }, "Concluir")),
        h("div", { style: { fontSize: 12, color: C.cinza, textAlign: "center" } }, "Para quando você para por mais de 20 segundos e volta sozinho")));
  };

  const Resumo = ({ estado, nome, onSalvo, onDescartar }) => {
    const st = estado;
    const [alts, setAlts] = useState(null);
    const [subida, setSubida] = useState(subidaDe(st.pontos.map((p) => p[2]), 4));
    const [peso, setPeso] = useState(st.peso || null);
    const [esforco, setEsforco] = useState("moderada");
    const [usaRel, setUsaRel] = useState(false);
    const [kRel, setKRel] = useState("");
    const [fc, setFc] = useState("");
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState("");
    const pts = st.pontos.map((p) => [p[0], p[1]]);

    useEffect(() => {
      let vivo = true;
      // Altitude pelo relevo (Open-Meteo), mais confiável que a altitude do GPS do celular
      (async () => {
        try {
          const n = Math.min(100, st.pontos.length), amostra = [];
          for (let i = 0; i < n; i++) amostra.push(st.pontos[Math.round(i * (st.pontos.length - 1) / Math.max(1, n - 1))]);
          const url = "https://api.open-meteo.com/v1/elevation?latitude=" + amostra.map((p) => p[0].toFixed(5)).join(",") + "&longitude=" + amostra.map((p) => p[1].toFixed(5)).join(",");
          const r = await fetch(url);
          const j = r.ok ? await r.json() : null;
          if (vivo && j && j.elevation && j.elevation.length) { setAlts(j.elevation); setSubida(subidaDe(j.elevation, 1)); }
        } catch (e) {}
      })();
      if (!peso && window.LongevusAlunoExtras && window.LongevusAlunoExtras.peso && st.sid) window.LongevusAlunoExtras.peso(st.sid).then((p) => { if (vivo && p) setPeso(p); }).catch(() => {});
      return () => { vivo = false; };
    }, []);

    const minutos = Math.max(1, Math.round(st.movMs / 60000));
    const met = Math.round(metDe(st.tipo, st.dist, st.movMs, subida) * 100) / 100;
    const kcalApp = kcalDe(met, peso || 70, minutos);
    const kRelN = parseInt(String(kRel).replace(/\D/g, ""), 10) || 0;
    const kcal = usaRel ? kRelN : kcalApp;

    const salvar = async () => {
      if (usaRel && !kRelN) { setErro("Informe as calorias que o relógio mostrou."); return; }
      setSalvando(true); setErro("");
      const al = st.sid ? { id: st.sid, owner_id: st.oid } : await aluno();
      if (!al) { setSalvando(false); setErro("Não encontrei seu cadastro. Confira a internet e tente de novo."); return; }
      // Corta 200 m do começo e do fim para não mostrar a casa do aluno
      let ini = 0, fim = st.pontos.length - 1, acc = 0;
      while (ini < fim && acc < 200) { acc += distM(st.pontos[ini], st.pontos[ini + 1]); ini++; }
      acc = 0;
      while (fim > ini && acc < 200) { acc += distM(st.pontos[fim], st.pontos[fim - 1]); fim--; }
      const corte = st.pontos.slice(ini, fim + 1);
      const passo = Math.max(1, Math.ceil(corte.length / 400));
      const rota = corte.filter((p, i) => i % passo === 0 || i === corte.length - 1).map((p) => [Math.round(p[0] * 1e5) / 1e5, Math.round(p[1] * 1e5) / 1e5]);
      const rotulo = NOME[st.tipo] + " " + virgula(st.dist / 1000, 1) + " km";
      const data = {
        date: st.data || hojeISO(), tipo: st.tipo, modalidade: st.tipo, intensidade: esforco, rotulo,
        minutos, met, kcal, fonte: usaRel ? "relogio" : "gps", fcMedia: usaRel && parseInt(fc, 10) ? parseInt(fc, 10) : null,
        gps: { km: Math.round(st.dist / 10) / 100, subida, ritmo: ritmoTxt(st.tipo, st.dist, st.movMs) + " " + ritmoUn(st.tipo), inicio: new Date(st.ini).toISOString(), fim: new Date().toISOString(), rota, perfil: alts ? alts.map((a) => Math.round(a)) : null },
        createdAt: new Date().toISOString()
      };
      try {
        const hh = { ...(await headers()), Prefer: "resolution=merge-duplicates" };
        const r = await fetch(SUPA_URL + "/rest/v1/gasto_atividades", { method: "POST", headers: hh, body: JSON.stringify({ id: "at_gps_" + st.ini, data, owner_id: al.owner_id, student_id: al.id, updated_at: new Date().toISOString() }) });
        if (!r.ok) throw new Error("http " + r.status);
        apagar(); setSalvando(false); onSalvo(data);
      } catch (e) {
        setSalvando(false); setErro("Não consegui salvar agora. Sua atividade continua guardada no celular, tente de novo com internet.");
      }
    };

    const chip = (k, t) => h("button", { key: k, type: "button", onClick: () => setEsforco(k), "aria-pressed": esforco === k, style: { flex: 1, minHeight: 44, borderRadius: 12, border: esforco === k ? "2px solid " + C.terra : "1.5px solid " + C.borda, background: esforco === k ? "#F6E4DA" : "#fff", color: esforco === k ? "#7A331A" : C.escuro, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" } }, t);
    const campo = (id, rot, v, set, ph) => h("label", { htmlFor: id, style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, fontSize: 13, fontWeight: 600, color: C.escuro } }, rot,
      h("input", { id, inputMode: "numeric", value: v, onChange: (e) => set(e.target.value.replace(/\D/g, "").slice(0, 4)), placeholder: ph, style: { width: 90, height: 40, borderRadius: 10, border: "1.5px solid " + C.borda, textAlign: "center", fontSize: 16, fontWeight: 800, fontFamily: "inherit" } }));

    return h("div", { style: { padding: "16px 18px 28px", display: "flex", flexDirection: "column", gap: 12, maxWidth: 520, margin: "0 auto" } },
      h("div", null,
        h("div", { style: { fontFamily: SERIF, fontSize: 30, fontWeight: 600, lineHeight: 1.1, color: C.escuro } }, "Parabéns" + (nome ? ", " + nome : "") + "!"),
        h("div", { style: { fontSize: 13, color: C.cinza, marginTop: 2 } }, NOME[st.tipo] + " concluída")),
      h("div", { style: { background: "#fff", border: "1.5px solid " + C.borda, borderRadius: 16, overflow: "hidden" } },
        h(Mapa, { pts, alt: 170 }),
        h("div", { style: { display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", padding: "10px 6px 6px", textAlign: "center" } },
          [["Distância", km(st.dist) + " km"], ["Tempo", relogio(st.movMs)], [st.tipo === "bicicleta" ? "Veloc." : "Ritmo", ritmoTxt(st.tipo, st.dist, st.movMs)], ["Subida", "+" + subida + " m"]].map((x) => h("div", { key: x[0] },
            h("div", { style: { fontSize: 11, fontWeight: 600, color: C.cinza } }, x[0]), h("div", { style: { fontSize: 16, fontWeight: 800, color: C.escuro, whiteSpace: "nowrap" } }, x[1])))),
        h(Perfil, { alts })),
      h("div", { style: { background: "#fff", border: "1.5px solid " + C.borda, borderRadius: 16, padding: "12px 14px", display: "flex", flexDirection: "column", gap: 8 } },
        h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline" } },
          h("span", { style: { fontSize: 14, fontWeight: 800, color: C.escuro } }, "Calorias gastas"),
          h("span", { style: { fontSize: 24, fontWeight: 800, color: C.terra } }, (usaRel ? (kRelN || "--") : kcalApp) + " kcal")),
        h("div", { style: { fontSize: 12, color: C.cinza } }, usaRel ? "Dado do seu relógio" : "Calculado pelo app (peso, ritmo e subidas)" + (peso ? "" : ". Sem peso na sua avaliação, usamos 70 kg")),
        h("label", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #F0E8DF", paddingTop: 8, fontSize: 13, fontWeight: 600, color: C.escuro } }, "Usar o dado do meu relógio",
          h("input", { type: "checkbox", checked: usaRel, onChange: (e) => setUsaRel(e.target.checked), style: { width: 22, height: 22, accentColor: C.terra } })),
        usaRel ? campo("lv-rota-kcal", "Calorias do relógio", kRel, setKRel, "Ex.: 230") : null,
        usaRel ? campo("lv-rota-fc", "FC média (opcional)", fc, setFc, "bpm") : null),
      h("div", null,
        h("div", { style: { fontSize: 13, fontWeight: 800, color: C.escuro, marginBottom: 6 } }, "Como foi o esforço?"),
        h("div", { style: { display: "flex", gap: 8 } }, chip("leve", "Leve"), chip("moderada", "Moderado"), chip("intensa", "Intenso"))),
      h(Aviso, { verde: true }, "Ao salvar, essas ", h("b", null, (kcal || 0) + " kcal"), " entram no seu déficit de hoje, na aba Calorias."),
      erro ? h("div", { role: "alert", style: { color: "#B91C1C", fontSize: 13, fontWeight: 600 } }, erro) : null,
      h(Botao, { onClick: salvar, disabled: salvando }, salvando ? "Salvando..." : "Salvar atividade"),
      h("button", { type: "button", onClick: () => { if (window.confirm("Descartar esta atividade? Ela não será salva.")) onDescartar(); }, style: { border: "none", background: "transparent", color: C.cinza, fontSize: 14, fontWeight: 600, padding: 8, cursor: "pointer", fontFamily: "inherit" } }, "Descartar atividade"));
  };

  const Salvo = ({ dado, onFechar }) => h("div", { style: { padding: "48px 22px", display: "flex", flexDirection: "column", alignItems: "center", gap: 14, textAlign: "center", maxWidth: 520, margin: "0 auto" } },
    h("span", { style: { width: 64, height: 64, borderRadius: 32, background: C.verdeFundo, display: "flex", alignItems: "center", justifyContent: "center" } }, h(Ic, { d: "M5 12l5 5 9-10", cor: C.verde, tam: 30, larg: 2.6 })),
    h("div", { style: { fontFamily: SERIF, fontSize: 30, fontWeight: 600, color: C.escuro } }, "Atividade salva"),
    h("div", { style: { fontSize: 14, color: C.cinza, lineHeight: 1.5 } }, dado.rotulo + " · " + dado.minutos + " min · " + dado.kcal + " kcal. Já está no seu histórico e no déficit de hoje."),
    h(Botao, { onClick: onFechar, style: { marginTop: 8 } }, "Concluir"));

  // Tela cheia por cima do app
  let abertas = 0;
  const Rota = ({ onFechar, onRegistrar, retomar }) => {
    const ativa = ler();
    const [tela, setTela] = useState(retomar && ativa ? (ativa.fase === "resumo" ? "resumo" : "gravando") : "escolha");
    const [estado, setEstado] = useState(retomar ? ativa : null);
    const [salvo, setSalvo] = useState(null);
    const [nome, setNome] = useState("");
    useEffect(() => {
      abertas++;
      document.body.style.overflow = "hidden";
      return () => { abertas--; document.body.style.overflow = ""; };
    }, []);
    const iniciar = async (tipo, voz) => {
      const st = { tipo, voz, ini: Date.now(), data: hojeISO(), pontos: [], dist: 0, movMs: 0, pausado: false, fase: "gravando" };
      gravar(st); setEstado(st); setTela("gravando");
      if (voz) falar(NOME[tipo] + " iniciada. Bom treino!");
      const al = await aluno();
      if (al) { st.sid = al.id; st.oid = al.owner_id; }
      if (al && window.LongevusAlunoExtras && window.LongevusAlunoExtras.peso) { try { st.peso = await window.LongevusAlunoExtras.peso(al.id); } catch (e) {} }
      gravar(st);
    };
    useEffect(() => {
      try { const r = supa() && supa().auth.getSession(); r && r.then((x) => { const n = x && x.data && x.data.session && x.data.session.user && x.data.session.user.user_metadata; if (n && (n.name || n.nome)) setNome(String(n.name || n.nome).split(" ")[0]); }); } catch (e) {}
    }, []);
    let corpo;
    if (tela === "escolha") corpo = h(Escolha, { onFechar, onAcademia: () => { onFechar(); onRegistrar && onRegistrar(); }, onIniciar: iniciar });
    else if (tela === "gravando") corpo = h(Gravando, { estado, onDescartar: () => { apagar(); onFechar(); }, onConcluir: (st) => { st.fase = "resumo"; gravar(st); setEstado({ ...st }); setTela("resumo"); } });
    else if (tela === "resumo") corpo = h(Resumo, { estado, nome, onDescartar: () => { apagar(); onFechar(); }, onSalvo: (d) => { setSalvo(d); setTela("salvo"); } });
    else corpo = h(Salvo, { dado: salvo, onFechar: () => { onFechar(); try { window.location.reload(); } catch (e) {} } });
    return h("div", { role: "dialog", "aria-modal": "true", "aria-label": "Minha rota", style: { position: "fixed", inset: 0, zIndex: 9000, background: C.fundo, overflowY: "auto", WebkitOverflowScrolling: "touch", fontFamily: "Manrope, system-ui, sans-serif", color: C.escuro } }, corpo);
  };

  // Card que entra na tela Extras da aba Treino
  const Card = ({ onRegistrar }) => {
    const [aberto, setAberto] = useState(false);
    const ativa = ler();
    const andamento = ativa && Date.now() - ativa.ini < 6 * 3600000;
    return h(React.Fragment, null,
      h("button", { type: "button", onClick: () => setAberto(true), style: { width: "100%", display: "flex", flexDirection: "column", gap: 12, padding: 16, marginBottom: 12, borderRadius: 18, border: "none", background: "#2F3B33", color: "#fff", textAlign: "left", cursor: "pointer", fontFamily: "inherit" } },
        h("span", { style: { display: "flex", alignItems: "center", gap: 12 } },
          h("span", { style: { width: 46, height: 46, borderRadius: 14, background: C.laranja, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, h(Ic, { d: IC_ROTA, cor: "#fff", tam: 24, larg: 2.1 })),
          h("span", { style: { flex: 1 } },
            h("span", { style: { display: "block", fontFamily: SERIF, fontSize: 24, fontWeight: 600, lineHeight: 1.05 } }, "Minha rota"),
            h("span", { style: { display: "block", fontSize: 12.5, color: "#D9D2C6" } }, andamento ? "Atividade em andamento · toque para voltar" : "Caminhada, corrida e bike")),
          h("span", { style: { fontSize: 20, color: "#D9D2C6" } }, "›")),
        h("span", { style: { display: "flex", gap: 6, flexWrap: "wrap" } },
          ["Na rua com GPS", "Na esteira", "Na bike"].map((t) => h("span", { key: t, style: { background: "#3E4B42", borderRadius: 10, padding: "5px 10px", fontSize: 12, fontWeight: 600 } }, t)))),
      aberto ? ReactDOM.createPortal(h(Rota, { onFechar: () => setAberto(false), onRegistrar, retomar: andamento }), document.body) : null);
  };

  // Se o app foi fechado no meio de uma atividade, ela volta sozinha ao abrir
  const pendente = ler();
  const retomarSeTiver = () => {
    const a = ler();
    if (!pendente || !a || a.ini !== pendente.ini) return;
    if (Date.now() - a.ini > 6 * 3600000) { apagar(); return; }
    if (abertas > 0 || document.getElementById("lv-rota-raiz")) return;
    const div = document.createElement("div"); div.id = "lv-rota-raiz"; document.body.appendChild(div);
    const raiz = ReactDOM.createRoot(div);
    raiz.render(h(Rota, { retomar: true, onFechar: () => { raiz.unmount(); div.remove(); } }));
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(retomarSeTiver, 1500));
  else setTimeout(retomarSeTiver, 1500);

  window.LongevusRota = { Card, Rota, _t: { metDe, kcalDe, subidaDe, ritmoTxt, distM } };
})();
