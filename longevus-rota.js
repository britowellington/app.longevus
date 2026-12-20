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
  const RotaSvg = ({ pts, alt, larg }) => {
    const L = alt || 180, W = larg || 360, m = W < 200 ? 8 : 15;
    if (!pts || pts.length < 2) return h("div", { style: { height: L, display: "flex", alignItems: "center", justifyContent: "center", color: C.cinza, fontSize: 13 } }, "A rota aparece aqui quando você começar a andar");
    let a = 90, b = -90, c = 180, d = -180;
    pts.forEach((p) => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); });
    const kx = Math.cos(rad((a + b) / 2)), sx = (d - c) * kx || 1e-6, sy = (b - a) || 1e-6, esc = Math.min((W - 2 * m) / sx, (L - 2 * m) / sy);
    const xy = (p) => [m + ((p[1] - c) * kx) * esc + ((W - 2 * m) - sx * esc) / 2, L - m - (p[0] - a) * esc - ((L - 2 * m) - sy * esc) / 2];
    const dd = pts.map((p, i) => (i ? "L" : "M") + xy(p).map((v) => v.toFixed(1)).join(" ")).join(" ");
    const f = xy(pts[pts.length - 1]), i0 = xy(pts[0]);
    return h("svg", { viewBox: "0 0 " + W + " " + L, style: { width: "100%", height: L, display: "block" }, role: "img", "aria-label": "Desenho da rota" },
      h("path", { d: dd, fill: "none", stroke: C.terra, strokeWidth: W < 200 ? 3 : 5, strokeLinecap: "round", strokeLinejoin: "round" }),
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
      return () => { navigator.geolocation.clearWatch(wid); clearInterval(iv); soltar && soltar(); if (!ref().descartado) salvarLocal(); };
    }, []);

    const st = ref();
    const tempoMs = st.movMs + (!st.pausado && !st.autoPausa && st.movEm ? Math.min(Date.now() - st.movEm, 30000) : 0);
    const pts = st.pontos.map((p) => [p[0], p[1]]);
    const subidaGps = subidaDe(st.pontos.map((p) => p[2]), 4);
    const kcalAgora = kcalDe(metDe(st.tipo, st.dist, st.movMs, subidaGps), st.peso || 70, st.movMs / 60000);
    const status = st.pausado ? "Pausado" : sinal !== "ok" ? (sinal === "fraco" ? "Sinal do GPS fraco" : "Procurando GPS…") : st.autoPausa ? "Pausa automática" : "GPS ativo · tela acesa";
    const concluir = () => {
      if (st.dist < 50) { if (window.confirm("Quase nada foi gravado ainda. Quer descartar esta atividade?")) { st.descartado = true; onDescartar(); } return; }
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
        st.prescrito ? h("div", { style: { background: "#fff1f2", border: "1.5px solid #fecdd3", borderRadius: 12, padding: "8px 12px", fontSize: 13, color: "#9f1239", fontWeight: 700 } }, "Cardio do programa · " + (st.prescrito.info.texto || "") + " · semana " + st.prescrito.info.semana) : null,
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
        h("div", { style: { fontSize: 12, color: C.cinza, textAlign: "center" } }, "Para quando você para por mais de 20 segundos e volta sozinho"),
        h("button", { type: "button", onClick: () => { if (window.confirm("Cancelar esta atividade? Nada do que foi gravado será salvo.")) { st.descartado = true; onDescartar(); } }, style: { alignSelf: "center", border: "none", background: "transparent", color: "#B91C1C", fontSize: 14, fontWeight: 700, padding: 10, cursor: "pointer", fontFamily: "inherit" } }, "Cancelar sem salvar")));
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
        if (st.prescrito) {
          // Conta como o cardio prescrito do dia: vai para sessions (cardio_separado), não para as atividades extras,
          // para as calorias entrarem uma vez só no déficit
          const pr = st.prescrito, inf = pr.info || {};
          const total = Number(inf.total) || 0;
          const z = { studentId: al.id, programId: pr.ctx && pr.ctx.programId, cardioTreinoKey: pr.t, date: data.date,
            cardio: { ergo: inf.ergo, semana: inf.semana, texto: inf.texto, total: inf.total, fracao: total ? Math.min(1, Math.round(minutos / total * 100) / 100) : 1, min: minutos, kcal },
            cardioMin: minutos, cardioKcal: kcal, cardioKcalFonte: usaRel ? "relogio" : "app", cardioFcMedia: data.fcMedia, cardioKcalKg: peso ? Math.round(kcal / peso * 1000) / 1000 : null,
            cardioErgo: inf.ergo, momento: pr.pos ? "pos_treino" : "outro_horario", source: "cardio_separado", esforco: esforco, gps: data.gps, createdAt: data.createdAt };
          const r0 = await fetch(SUPA_URL + "/rest/v1/sessions", { method: "POST", headers: hh, body: JSON.stringify({ id: "gps" + st.ini.toString(36), data: z, owner_id: al.owner_id, student_id: al.id }) });
          if (!r0.ok) throw new Error("http " + r0.status);
          apagar(); setSalvando(false); onSalvo({ ...data, prescrito: true }); return;
        }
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
        h("div", { style: { fontSize: 13, color: C.cinza, marginTop: 2 } }, NOME[st.tipo] + " concluída" + (st.prescrito ? " · conta como o cardio de hoje do seu programa" : ""))),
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

  // Arte para o Instagram (story 1080 x 1920). A foto escolhida só monta a arte: não é salva em lugar nenhum.
  const montarArte = async (dado, rota, img) => {
    const W = 1080, H = 1920, cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const x = cv.getContext("2d");
    try { if (document.fonts && document.fonts.load) await Promise.all([document.fonts.load("600 120px 'Cormorant Garamond'"), document.fonts.load("800 60px Manrope")]); } catch (e) {}
    x.fillStyle = C.escuro; x.fillRect(0, 0, W, H);
    if (img) {
      const e = Math.max(W / img.width, H / img.height), w = img.width * e, hh = img.height * e;
      x.drawImage(img, (W - w) / 2, (H - hh) / 2, w, hh);
      const g = x.createLinearGradient(0, H * 0.35, 0, H);
      g.addColorStop(0, "rgba(28,24,18,0)"); g.addColorStop(1, "rgba(28,24,18,0.92)");
      x.fillStyle = g; x.fillRect(0, 0, W, H);
    }
    const pts = (rota || []).filter((p) => p && isFinite(p[0]) && isFinite(p[1]));
    if (pts.length > 1) {
      let a = 90, b = -90, c = 180, d = -180;
      pts.forEach((p) => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); });
      const kx = Math.cos(rad((a + b) / 2)), bx = 120, by = img ? 860 : 330, bw = W - 240, bh = img ? 520 : 780;
      const sx = (d - c) * kx || 1e-6, sy = (b - a) || 1e-6, esc = Math.min(bw / sx, bh / sy);
      const ox = bx + (bw - sx * esc) / 2, oy = by + (bh - sy * esc) / 2;
      const xy = (p) => [ox + (p[1] - c) * kx * esc, oy + sy * esc - (p[0] - a) * esc];
      x.lineJoin = "round"; x.lineCap = "round";
      x.strokeStyle = "rgba(255,86,3,0.25)"; x.lineWidth = 34; x.beginPath(); pts.forEach((p, i) => { const q = xy(p); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.stroke();
      x.strokeStyle = C.laranja; x.lineWidth = 14; x.stroke();
      const f = xy(pts[pts.length - 1]); x.fillStyle = "#fff"; x.beginPath(); x.arc(f[0], f[1], 18, 0, 7); x.fill();
    }
    x.fillStyle = "#FBF8F4"; x.textAlign = "left";
    x.font = "800 34px Manrope, sans-serif"; x.fillText("LONGEVUS", 90, 150);
    x.fillStyle = "#D8CEC2"; x.font = "600 34px Manrope, sans-serif"; x.fillText((NOME[dado.tipo] || "Atividade") + " · " + dado.date.split("-").reverse().join("/"), 90, 205);
    const g = dado.gps || {};
    const itens = [["Distância", virgula(g.km || 0, 2) + " km"], ["Tempo", dado.minutos + " min"], [dado.tipo === "bicicleta" ? "Velocidade" : "Ritmo", g.ritmo || "--"], ["Subida", "+" + (g.subida || 0) + " m"], ["Calorias", dado.kcal + " kcal"]];
    const topo = H - 560;
    x.fillStyle = "#FBF8F4"; x.font = "600 150px 'Cormorant Garamond', Georgia, serif"; x.fillText(itens[0][1], 90, topo);
    itens.slice(1).forEach((it, i) => {
      const cx = 90 + (i % 2) * 460, cy = topo + 130 + Math.floor(i / 2) * 170;
      x.fillStyle = "#D8CEC2"; x.font = "600 34px Manrope, sans-serif"; x.fillText(it[0], cx, cy);
      x.fillStyle = "#FBF8F4"; x.font = "800 64px Manrope, sans-serif"; x.fillText(it[1], cx, cy + 74);
    });
    x.fillStyle = C.laranja; x.fillRect(90, H - 110, 120, 8);
    x.fillStyle = "#D8CEC2"; x.font = "600 32px Manrope, sans-serif"; x.fillText("Autonomia é o melhor resultado", 240, H - 98);
    return new Promise((ok) => cv.toBlob((bl) => ok(bl), "image/jpeg", 0.9));
  };
  const Compartilhar = ({ dado, rota }) => {
    const [foto, setFoto] = useState(null);
    const [url, setUrl] = useState(null);
    const [blob, setBlob] = useState(null);
    const [gerando, setGerando] = useState(false);
    const [msg, setMsg] = useState("");
    useEffect(() => {
      let vivo = true; setGerando(true);
      montarArte(dado, rota, foto).then((b) => { if (!vivo || !b) return; setBlob(b); setUrl((u) => { if (u) URL.revokeObjectURL(u); return URL.createObjectURL(b); }); setGerando(false); }).catch(() => setGerando(false));
      return () => { vivo = false; };
    }, [foto]);
    const escolher = (e) => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const u = URL.createObjectURL(f), im = new Image();
      im.onload = () => { setFoto(im); URL.revokeObjectURL(u); };
      im.src = u; e.target.value = "";
    };
    const enviar = async () => {
      if (!blob) return;
      const arq = new File([blob], "minha-rota.jpg", { type: "image/jpeg" });
      try {
        if (navigator.canShare && navigator.canShare({ files: [arq] })) { await navigator.share({ files: [arq], title: "Minha rota" }); return; }
      } catch (e) { if (e && e.name === "AbortError") return; }
      const a = document.createElement("a"); a.href = url; a.download = "minha-rota.jpg"; document.body.appendChild(a); a.click(); a.remove();
      setMsg("A imagem foi baixada. Agora é só postar no Instagram.");
    };
    return h("div", { style: { display: "flex", flexDirection: "column", gap: 10, width: "100%" } },
      h("div", { style: { width: "100%", aspectRatio: "9 / 16", maxHeight: 420, borderRadius: 16, overflow: "hidden", background: C.escuro, display: "flex", alignItems: "center", justifyContent: "center" } },
        url ? h("img", { src: url, alt: "Prévia da arte para compartilhar", style: { height: "100%", maxWidth: "100%", objectFit: "contain" } }) : h("span", { style: { color: "#D8CEC2", fontSize: 13 } }, gerando ? "Montando a arte..." : "")),
      h("label", { style: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 48, borderRadius: 14, border: "1.5px solid " + C.borda, background: "#fff", fontSize: 15, fontWeight: 700, color: C.escuro, cursor: "pointer" } },
        h(Ic, { d: "M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 1 0 .01 0", tam: 20 }), foto ? "Trocar a foto" : "Usar uma foto minha",
        h("input", { type: "file", accept: "image/*", onChange: escolher, style: { display: "none" } })),
      h(Botao, { onClick: enviar, disabled: !blob }, "Compartilhar no Instagram"),
      msg ? h("div", { role: "status", style: { fontSize: 13, color: C.verde, textAlign: "center" } }, msg) : null,
      h("div", { style: { fontSize: 12, color: C.cinza, textAlign: "center" } }, "A foto serve só para montar a arte. Ela não fica salva no app."));
  };

  const Salvo = ({ dado, rota, onFechar }) => h("div", { style: { padding: "28px 20px 32px", display: "flex", flexDirection: "column", alignItems: "center", gap: 12, textAlign: "center", maxWidth: 520, margin: "0 auto" } },
    h("span", { style: { width: 56, height: 56, borderRadius: 28, background: C.verdeFundo, display: "flex", alignItems: "center", justifyContent: "center" } }, h(Ic, { d: "M5 12l5 5 9-10", cor: C.verde, tam: 28, larg: 2.6 })),
    h("div", { style: { fontFamily: SERIF, fontSize: 30, fontWeight: 600, color: C.escuro } }, "Atividade salva"),
    h("div", { style: { fontSize: 14, color: C.cinza, lineHeight: 1.5 } }, dado.rotulo + " · " + dado.minutos + " min · " + dado.kcal + " kcal. " + (dado.prescrito ? "O cardio de hoje do seu programa está concluído." : "Já está no seu histórico e no déficit de hoje.")),
    h(Compartilhar, { dado, rota }),
    h(Botao, { tipo: "sec", onClick: onFechar }, "Concluir"));

  // Tela cheia por cima do app
  let abertas = 0;
  const Rota = ({ onFechar, onRegistrar, retomar, prescrito }) => {
    const ativa = ler();
    const [tela, setTela] = useState(retomar && ativa ? (ativa.fase === "resumo" ? "resumo" : "gravando") : "escolha");
    const [estado, setEstado] = useState(retomar ? ativa : null);
    const [salvo, setSalvo] = useState(null);
    const [nome, setNome] = useState("");
    const [mini, setMini] = useState(false);
    const [, setTick] = useState(0);
    const telaRef = useRef(tela); telaRef.current = tela;
    useEffect(() => {
      abertas++;
      return () => { abertas--; document.body.style.overflow = ""; };
    }, []);
    useEffect(() => { document.body.style.overflow = mini ? "" : "hidden"; }, [mini]);
    useEffect(() => {
      // Tocou num ícone da barra do app: gravando, a rota fica minimizada e o GPS continua; nas outras telas, fecha
      const nav = () => { if (telaRef.current === "gravando") setMini(true); else onFechar(); };
      const abrir = () => setMini(false);
      window.addEventListener("lv-nav", nav); window.addEventListener("lv-rota-abrir", abrir);
      return () => { window.removeEventListener("lv-nav", nav); window.removeEventListener("lv-rota-abrir", abrir); };
    }, []);
    useEffect(() => { if (!mini) return; const iv = setInterval(() => setTick((t) => t + 1), 1000); return () => clearInterval(iv); }, [mini]);
    const iniciar = async (tipo, voz) => {
      const st = { tipo, voz, ini: Date.now(), data: hojeISO(), pontos: [], dist: 0, movMs: 0, pausado: false, fase: "gravando", prescrito: prescrito || null };
      if (prescrito && prescrito.ctx) { st.sid = prescrito.ctx.studentId; st.oid = prescrito.ctx.ownerId; }
      gravar(st); setEstado(st); setTela("gravando");
      if (voz) falar(NOME[tipo] + " iniciada. Bom treino!");
      const al = st.sid ? { id: st.sid, owner_id: st.oid } : await aluno();
      if (al) { st.sid = al.id; st.oid = al.owner_id; }
      if (al && window.LongevusAlunoExtras && window.LongevusAlunoExtras.peso) { try { st.peso = await window.LongevusAlunoExtras.peso(al.id); } catch (e) {} }
      gravar(st);
    };
    useEffect(() => { if (prescrito && !retomar) iniciar(prescrito.info.ergo === "corrida" ? "corrida" : "caminhada", true); }, []);
    useEffect(() => {
      try { const r = supa() && supa().auth.getSession(); r && r.then((x) => { const n = x && x.data && x.data.session && x.data.session.user && x.data.session.user.user_metadata; if (n && (n.name || n.nome)) setNome(String(n.name || n.nome).split(" ")[0]); }); } catch (e) {}
    }, []);
    let corpo;
    if (tela === "escolha" && prescrito && !retomar) corpo = null;
    else if (tela === "escolha") corpo = h(Escolha, { onFechar, onAcademia: () => { onFechar(); onRegistrar && onRegistrar(); }, onIniciar: iniciar });
    else if (tela === "gravando") corpo = h(Gravando, { estado, onDescartar: () => { apagar(); onFechar(); }, onConcluir: (st) => { st.fase = "resumo"; gravar(st); setEstado({ ...st }); setTela("resumo"); } });
    else if (tela === "resumo") corpo = h(Resumo, { estado, nome, onDescartar: () => { apagar(); onFechar(); }, onSalvo: (d) => { setSalvo(d); setTela("salvo"); } });
    else corpo = h(Salvo, { dado: salvo, rota: salvo && salvo.gps && salvo.gps.rota, onFechar: () => { onFechar(); try { window.location.reload(); } catch (e) {} } });
    const baixo = window.__lvAlunoNav ? "calc(64px + env(safe-area-inset-bottom))" : 0;
    const st = estado || {};
    return h(React.Fragment, null,
      h("div", { role: "dialog", "aria-modal": mini ? "false" : "true", "aria-label": "Minha rota", style: { position: "fixed", top: 0, left: 0, right: 0, bottom: baixo, zIndex: 9000, background: C.fundo, overflowY: "auto", WebkitOverflowScrolling: "touch", fontFamily: "Manrope, system-ui, sans-serif", color: C.escuro, display: mini ? "none" : "block" } }, corpo),
      mini ? h("button", { type: "button", onClick: () => setMini(false), style: { position: "fixed", left: 12, right: 12, bottom: window.__lvAlunoNav ? "calc(76px + env(safe-area-inset-bottom))" : 16, zIndex: 9000, display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderRadius: 16, border: "none", background: C.escuro, color: "#fff", fontFamily: "Manrope, system-ui, sans-serif", cursor: "pointer", boxShadow: "0 8px 24px rgba(28,24,18,0.25)" } },
        h("span", { style: { width: 10, height: 10, borderRadius: 5, background: st.pausado ? "#FBBF24" : C.laranja, flexShrink: 0 } }),
        h("span", { style: { flex: 1, textAlign: "left", fontSize: 14, fontWeight: 700 } }, (st.pausado ? "Pausado · " : "Gravando · ") + (NOME[st.tipo] || "") + " · " + km(st.dist) + " km"),
        h("span", { style: { fontSize: 13, fontWeight: 800, color: "#FDBA74" } }, "Voltar ›")) : null);
  };

  // A rota abre numa raiz própria: continua gravando mesmo quando o aluno troca de aba
  const abrirRota = (props) => {
    if (document.getElementById("lv-rota-raiz")) { window.dispatchEvent(new Event("lv-rota-abrir")); return; }
    const div = document.createElement("div"); div.id = "lv-rota-raiz"; document.body.appendChild(div);
    const raiz = ReactDOM.createRoot(div);
    raiz.render(h(Rota, { ...props, onFechar: () => { raiz.unmount(); div.remove(); } }));
  };

  // Card que entra na tela Extras da aba Treino
  const Card = ({ onRegistrar }) => {
    const ativa = ler();
    const andamento = ativa && Date.now() - ativa.ini < 6 * 3600000;
    return h(React.Fragment, null,
      h("button", { type: "button", onClick: () => abrirRota({ onRegistrar, retomar: andamento }), style: { width: "100%", display: "flex", flexDirection: "column", gap: 12, padding: 16, marginBottom: 12, borderRadius: 18, border: "none", background: "#2F3B33", color: "#fff", textAlign: "left", cursor: "pointer", fontFamily: "inherit" } },
        h("span", { style: { display: "flex", alignItems: "center", gap: 12 } },
          h("span", { style: { width: 46, height: 46, borderRadius: 14, background: C.laranja, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, h(Ic, { d: IC_ROTA, cor: "#fff", tam: 24, larg: 2.1 })),
          h("span", { style: { flex: 1 } },
            h("span", { style: { display: "block", fontFamily: SERIF, fontSize: 24, fontWeight: 600, lineHeight: 1.05 } }, "Minha rota"),
            h("span", { style: { display: "block", fontSize: 12.5, color: "#D9D2C6" } }, andamento ? "Atividade em andamento · toque para voltar" : "Caminhada, corrida e bike")),
          h("span", { style: { fontSize: 20, color: "#D9D2C6" } }, "›")),
        h("span", { style: { display: "flex", gap: 6, flexWrap: "wrap" } },
          ["Na rua com GPS", "Na esteira", "Na bike"].map((t) => h("span", { key: t, style: { background: "#3E4B42", borderRadius: 10, padding: "5px 10px", fontSize: 12, fontWeight: 600 } }, t)))));
  };

  // Faixa compacta na tela "Seu treino de hoje" (abaixo do card do cardio)
  const NOVO_ATE = "2027-01-31";
  const Faixa = ({ onRegistrar }) => {
    const [, setTick] = useState(0);
    useEffect(() => { const iv = setInterval(() => setTick((t) => t + 1), 2000); return () => clearInterval(iv); }, []);
    const ativa = ler();
    const andamento = ativa && Date.now() - ativa.ini < 6 * 3600000;
    const sub = andamento ? (ativa.fase === "resumo" ? "Atividade concluída · toque para salvar" : (ativa.pausado ? "Pausado" : "Gravando") + " · " + km(ativa.dist) + " km · toque para voltar") : "Caminhada, corrida e bike na rua, com GPS";
    return h("div", { style: { position: "relative", marginBottom: 12 } },
      !andamento && hojeISO() <= NOVO_ATE ? h("span", { style: { position: "absolute", top: -8, right: 10, zIndex: 1, background: C.laranja, color: "#fff", fontSize: 10, fontWeight: 800, padding: "3px 8px", borderRadius: 8, letterSpacing: "0.04em" } }, "NOVO") : null,
      h("button", { type: "button", onClick: () => abrirRota({ onRegistrar, retomar: andamento }), style: { width: "100%", display: "flex", alignItems: "center", gap: 12, minHeight: 64, padding: "12px 14px", borderRadius: 16, border: "1.5px solid #E7C3AE", background: "#fff", textAlign: "left", cursor: "pointer", fontFamily: "inherit", color: C.escuro, boxSizing: "border-box" } },
        h("span", { style: { width: 42, height: 42, borderRadius: 12, background: C.laranja, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 } }, h(Ic, { d: IC_ROTA, cor: "#fff", tam: 22, larg: 2.1 })),
        h("span", { style: { flex: 1, minWidth: 0 } },
          h("span", { style: { display: "block", fontSize: 16, fontWeight: 800 } }, "Minha rota"),
          h("span", { style: { display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: andamento ? C.terra : C.cinza, fontWeight: andamento ? 700 : 500 } },
            andamento ? h("span", { style: { width: 8, height: 8, borderRadius: 4, background: ativa.pausado ? "#FBBF24" : C.laranja, flexShrink: 0 } }) : null, sub)),
        h("span", { style: { fontSize: 20, color: C.terra, fontWeight: 800 } }, "›")));
  };

  // Se o app foi fechado no meio de uma atividade, ela volta sozinha ao abrir
  const noAluno = /aluno/i.test(window.location.pathname || "");
  const pendente = noAluno ? ler() : null;
  const retomarSeTiver = () => {
    const a = ler();
    if (!pendente || !a || a.ini !== pendente.ini) return;
    if (Date.now() - a.ini > 6 * 3600000) { apagar(); return; }
    if (abertas > 0 || document.getElementById("lv-rota-raiz")) return;
    abrirRota({ retomar: true });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(retomarSeTiver, 1500));
  else setTimeout(retomarSeTiver, 1500);

  // ── Painel do professor ─────────────────────────────────────
  // Linha extra no histórico do aluno para atividades gravadas pelo GPS
  const PainelItem = ({ s }) => {
    const g = s && s.gps; if (!g) return null;
    return h("div", { style: { display: "flex", gap: 12, alignItems: "center", marginTop: 8 } },
      g.rota && g.rota.length > 1 ? h("div", { style: { width: 96, height: 64, borderRadius: 10, overflow: "hidden", background: "#EDE6DC", flexShrink: 0 } }, h(RotaSvg, { pts: g.rota, alt: 64, larg: 96 })) : null,
      h("div", { style: { fontSize: 12.5, color: "#475569", lineHeight: 1.5 } },
        h("div", null, h("b", { style: { color: "#0f172a" } }, virgula(g.km || 0, 2) + " km"), " · " + (g.ritmo || "") + " · subida +" + (g.subida || 0) + " m"),
        s.fcMedia ? h("div", null, "FC média " + s.fcMedia + " bpm") : null));
  };
  // Resumo das últimas semanas no topo do histórico (só aparece se o aluno tiver atividades com GPS)
  const segunda = (iso) => { const d = new Date(String(iso).slice(0, 10) + "T12:00:00"); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  const PainelSemanas = ({ atividades }) => {
    const gps = (atividades || []).filter((a) => a && a.gps && a.date);
    if (!gps.length) return null;
    const hoje = segunda(hojeISO()), sem = [];
    for (let i = 3; i >= 0; i--) { const d = new Date(hoje + "T12:00:00"); d.setDate(d.getDate() - 7 * i); sem.push(d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate())); }
    const dados = sem.map((w) => {
      const l = gps.filter((a) => segunda(a.date) === w), cam = l.filter((a) => a.tipo !== "bicicleta");
      const kmC = cam.reduce((t, a) => t + (a.gps.km || 0), 0), minC = cam.reduce((t, a) => t + (a.minutos || 0), 0);
      return { w, n: l.length, km: l.reduce((t, a) => t + (a.gps.km || 0), 0), kcal: l.reduce((t, a) => t + (a.kcal || 0), 0), ritmo: kmC > 0.3 ? minC / kmC : null };
    });
    const atual = dados[3], mx = Math.max(1, ...dados.map((d) => d.km));
    const rs = dados.filter((d) => d.ritmo), dif = rs.length > 1 ? Math.round((rs[0].ritmo - rs[rs.length - 1].ritmo) * 60) : null;
    const rt = (m) => Math.floor(m) + "'" + pad(Math.round(m % 1 * 60) % 60) + "\"";
    return h("div", { style: { background: "#fff", border: "1.5px solid #e2e8f0", borderRadius: 14, padding: "12px 14px", marginBottom: 12 } },
      h("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 8 } },
        h("div", { style: { fontSize: 14, fontWeight: 800, color: "#0f172a" } }, "Minha rota · semana atual"),
        dif != null && dif !== 0 ? h("div", { style: { fontSize: 12, fontWeight: 800, color: dif > 0 ? "#15803d" : "#b45309" } }, Math.abs(dif) + "\" " + (dif > 0 ? "mais rápido" : "mais lento") + " por km") : null),
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8, marginBottom: 10 } },
        [["Distância", virgula(atual.km, 1) + " km"], ["Atividades", String(atual.n)], ["Kcal", String(atual.kcal)]].map((x) => h("div", { key: x[0], style: { background: "#f8fafc", borderRadius: 10, padding: "8px 10px" } },
          h("div", { style: { fontSize: 11, color: "#64748b", fontWeight: 600 } }, x[0]), h("div", { style: { fontSize: 17, fontWeight: 800, color: "#0f172a" } }, x[1])))),
      h("div", { style: { display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8, alignItems: "end" } },
        dados.map((d, i) => h("div", { key: d.w, style: { textAlign: "center" } },
          h("div", { style: { height: 56, display: "flex", alignItems: "flex-end", justifyContent: "center" } }, h("div", { style: { width: 26, height: Math.max(4, Math.round(d.km / mx * 56)), borderRadius: 6, background: i === 3 ? C.laranja : "#cbd5e1" } })),
          h("div", { style: { fontSize: 11, color: "#64748b", marginTop: 4 } }, d.w.slice(8, 10) + "/" + d.w.slice(5, 7)),
          h("div", { style: { fontSize: 11, fontWeight: 700, color: "#0f172a" } }, virgula(d.km, 1) + " km"),
          d.ritmo ? h("div", { style: { fontSize: 10.5, color: "#64748b" } }, rt(d.ritmo) + "/km") : null))));
  };

  // Botão na tela do cardio prescrito, quando a sessão é caminhada ou corrida
  const BotaoPrescrito = ({ info, t, pos, ctx }) => {
    if (!info) return null;
    const p = { info: { ergo: info.ergo, semana: info.semana, texto: info.texto, total: info.total }, t, pos, ctx };
    return h(React.Fragment, null,
      h("button", { type: "button", onClick: () => abrirRota({ prescrito: p }), style: { width: "100%", height: 46, marginTop: 8, borderRadius: 12, border: "1.5px solid #1C1812", background: "#fff", color: "#1C1812", fontWeight: 800, fontSize: 14.5, cursor: "pointer", fontFamily: "inherit", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 } },
        h(Ic, { d: "M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11zM12 8a2 2 0 1 0 .01 0", tam: 18, larg: 2.2 }), "Fazer na rua com GPS"));
  };

  window.LongevusRota = { Card, Faixa, Rota, PainelItem, PainelSemanas, BotaoPrescrito, _t: { metDe, kcalDe, subidaDe, ritmoTxt, distM } };
})();
