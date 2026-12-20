// Treinos prontos (biblioteca de treinos extras liberados aluno por aluno).
// Tela: painel > Mais > Treino e Conteúdo > Treinos Prontos. BlocoAluno: ficha do aluno > Treino > Treinos extras.
(function () {
  const { useState, useEffect } = React;
  const LARANJA = "#FF5603";
  const TABELA = "treinos_prontos";

  let cache = null;
  const porNome = (a, b) => (a.nome || "").localeCompare(b.nome || "", "pt-BR", { sensitivity: "base", numeric: true });
  const carregar = async (forcar) => {
    if (cache && !forcar) return cache;
    const rows = await DB.loadRaw(TABELA, "select=id,data&order=created_at.asc");
    if (!rows) return cache || [];
    cache = rows
      .map((r) => ({ id: r.id, ...(r.data || {}) }))
      .sort(porNome);
    return cache;
  };
  const salvar = async (t) => {
    const { id, ...data } = t;
    const ok = await DB.save(TABELA, id, data);
    if (ok && cache) cache = (cache.some((x) => x.id === id) ? cache.map((x) => (x.id === id ? t : x)) : [...cache, t]).sort(porNome);
    return ok;
  };
  const novoId = () => "tp_" + Math.random().toString(36).slice(2, 9);

  const useTreinos = () => {
    const [lista, setLista] = useState(cache);
    const [erro, setErro] = useState(false);
    const recarregar = async (forcar) => {
      const r = await carregar(forcar);
      if (!r || (r.length === 0 && !cache)) setErro(true);
      setLista(r || []);
    };
    useEffect(() => { recarregar(false); }, []);
    return { lista, setLista, erro, recarregar };
  };

  const Etiqueta = ({ children, cor }) => (
    <span style={{ fontSize: 11, fontWeight: 700, color: cor || "#475569", background: "#f1f5f9", borderRadius: 6, padding: "3px 8px" }}>{children}</span>
  );

  const Chave = ({ ligado, onClick }) => (
    <button onClick={onClick} aria-pressed={ligado} style={{ width: 46, height: 26, borderRadius: 13, border: "none", cursor: "pointer", background: ligado ? LARANJA : "#cbd5e1", position: "relative", flexShrink: 0, transition: "background .15s" }}>
      <span style={{ position: "absolute", top: 3, left: ligado ? 23 : 3, width: 20, height: 20, borderRadius: 10, background: "#fff", transition: "left .15s", boxShadow: "0 1px 3px #0003" }} />
    </button>
  );

  const campo = { width: "100%", padding: "9px 11px", borderRadius: 9, border: "1.5px solid #e2e8f0", background: "#f8fafc", fontSize: 14, color: "#0f172a", boxSizing: "border-box" };
  const campoMini = { ...campo, padding: "7px 8px", fontSize: 13 };

  const Linha = ({ rotulo, children }) => (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 5 }}>{rotulo}</div>
      {children}
    </div>
  );

  // ── Editor de um treino ─────────────────────────────────────────────
  // Cada exercício tem momento: "inicial" (aquecimento), "principal" ou "final" (volta à calma). Sem momento = principal.
  const SECOES = [["inicial", "Aquecimento", "#22c55e"], ["principal", "Principal", "#3b82f6"], ["final", "Volta à calma", "#a855f7"]];
  const momentoDe = (e) => (e && (e.momento === "inicial" || e.momento === "final") ? e.momento : "principal");
  // Gasto energético: minutos e intensidade (MET) de cada bloco, com prévia para 3 pesos
  const GastoBlocos = ({ f, setF }) => {
    const G = window.LVGastoTP;
    if (!G) return null;
    const bs = G.blocos(f);
    const mb = f.minBlocos || {};
    const setB = (campo, k, v) => setF((p) => ({ ...p, [campo]: { ...(p[campo] || {}), [k]: v } }));
    return (
      <div style={{ marginTop: 16, border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "12px 12px 10px", background: "#fff" }}>
        <div style={{ fontWeight: 800, fontSize: 14 }}>Gasto energético</div>
        <div style={{ fontSize: 12, color: "#64748b", margin: "2px 0 10px", lineHeight: 1.45 }}>Defina o tempo e a intensidade de cada bloco. É o que o app usa para calcular as calorias de quem fizer este treino.</div>
        {bs.map((b) => (
          <div key={b.k} style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span style={{ fontSize: 13, fontWeight: 700, flex: 1 }}>{b.nome}</span>
              <input style={{ ...campoMini, width: 58, textAlign: "center" }} inputMode="numeric" aria-label={"Minutos de " + b.nome} value={mb[b.k] !== undefined ? mb[b.k] : b.min} onChange={(e) => setB("minBlocos", b.k, e.target.value.replace(/\D/g, ""))} />
              <span style={{ fontSize: 12, color: "#64748b" }}>min</span>
              <span style={{ fontSize: 12, fontWeight: 800, color: "#9C4430", width: 56, textAlign: "right" }}>MET {String(b.met).replace(".", ",")}</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 6 }}>
              {G.INTENSIDADES.map(([n, met]) => {
                const on = b.met === met;
                return <button key={n} type="button" onClick={() => setB("metBlocos", b.k, met)} style={{ minHeight: 40, borderRadius: 10, border: on ? "2px solid #C2614A" : "1.5px solid #e2e8f0", background: on ? "#FBEFE9" : "#fff", fontSize: 11.5, fontWeight: 700, color: "#1F1B18", cursor: "pointer", padding: 4 }}>{n}</button>;
              })}
            </div>
          </div>
        ))}
        <div style={{ background: "#1F1B18", color: "#fff", borderRadius: 12, padding: "10px 12px", display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ width: 92, fontSize: 11.5, fontWeight: 700, color: "#D8CEC4", lineHeight: 1.3 }}>Estimativa em esforço moderado</div>
          {[60, 72, 85].map((kg) => (
            <div key={kg} style={{ flex: 1, textAlign: "center" }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{G.calcular(f, kg, "Moderado").kcal}</div>
              <div style={{ fontSize: 11, color: "#D8CEC4" }}>kcal · {kg} kg</div>
            </div>
          ))}
        </div>
      </div>
    );
  };
  const Editor = ({ treino, exerciciosBiblioteca, onFechar, onSalvo }) => {
    const [f, setF] = useState(() => ({ formato: "sequencia", nivel: "Leve", ativo: true, exercicios: [], ...treino }));
    const [busca, setBusca] = useState({});
    const [salvando, setSalvando] = useState(false);
    const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
    const ordenar = (arr) => SECOES.flatMap(([m]) => arr.filter((e) => momentoDe(e) === m));
    const setEx = (i, k, v) => setF((p) => ({ ...p, exercicios: p.exercicios.map((e, j) => (j === i ? { ...e, [k]: v } : e)) }));
    const mover = (i, d) => setF((p) => {
      const arr = [...p.exercicios];
      const m = momentoDe(arr[i]);
      let j = i + d;
      while (j >= 0 && j < arr.length && momentoDe(arr[j]) !== m) j += d;
      if (j < 0 || j >= arr.length) return p;
      [arr[i], arr[j]] = [arr[j], arr[i]];
      return { ...p, exercicios: arr };
    });
    const remover = (i) => setF((p) => ({ ...p, exercicios: p.exercicios.filter((_, j) => j !== i) }));
    const adicionar = (ex, m) => {
      const base = m === "principal"
        ? { series: Number(ex.default_series) || 3, reps: ex.default_reps || "10", descanso: ex.default_descanso || "45s" }
        : { series: 1, reps: ex.default_reps || "1 min", descanso: "0" };
      setF((p) => ({ ...p, exercicios: ordenar([...p.exercicios, { exId: ex.id, momento: m, ...base }]) }));
      setBusca((b) => ({ ...b, [m]: "" }));
    };
    const bib = exerciciosBiblioteca || [];
    const resultadosDe = (m) => {
      const termo = (busca[m] || "").trim().toLowerCase();
      return termo.length > 1 ? bib.filter((e) => (e.nome || "").toLowerCase().includes(termo)).slice(0, 8) : [];
    };
    const nomeEx = (id) => (bib.find((e) => e.id === id) || {}).nome || id;
    const pode = (f.nome || "").trim() && f.exercicios.some((e) => momentoDe(e) === "principal");
    const confirmar = async () => {
      if (!pode) return;
      setSalvando(true);
      const { _novo, _duplicado, ...resto } = f;
      const t = { ...resto, nome: f.nome.trim(), exercicios: ordenar(resto.exercicios || []) };
      const ok = await salvar(t);
      setSalvando(false);
      if (!ok) { alert("Não foi possível salvar agora. Verifique a conexão e tente de novo."); return; }
      onSalvo(t);
    };
    return (
      <Modal title={treino._duplicado ? "Duplicar treino pronto" : treino._novo ? "Novo treino pronto" : "Editar treino pronto"} onClose={onFechar}>
        <div style={{ padding: "16px 20px" }}>
          <Linha rotulo="Nome"><input style={campo} value={f.nome || ""} onChange={(e) => set("nome", e.target.value)} placeholder="Ex.: Core e abdômen" /></Linha>
          <Linha rotulo="Objetivo (uma linha, o aluno vê)"><input style={campo} value={f.objetivo || ""} onChange={(e) => set("objetivo", e.target.value)} /></Linha>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}><Linha rotulo="Duração"><input style={campo} value={f.duracao || ""} onChange={(e) => set("duracao", e.target.value)} placeholder="15 min" /></Linha></div>
            <div style={{ flex: 1 }}><Linha rotulo="Nível">
              <select style={campo} value={f.nivel || "Leve"} onChange={(e) => set("nivel", e.target.value)}>
                <option>Leve</option><option>Moderado</option><option>Intenso</option>
              </select>
            </Linha></div>
          </div>
          <Linha rotulo="Equipamento"><input style={campo} value={f.equipamento || ""} onChange={(e) => set("equipamento", e.target.value)} placeholder="Tapete e cadeira" /></Linha>
          <div style={{ display: "flex", gap: 10 }}>
            <div style={{ flex: 1 }}><Linha rotulo="Formato">
              <select style={campo} value={f.formato || "sequencia"} onChange={(e) => set("formato", e.target.value)}>
                <option value="sequencia">Sequência</option><option value="circuito">Circuito</option>
              </select>
            </Linha></div>
            {f.formato === "circuito" && <div style={{ flex: 1 }}><Linha rotulo="Voltas"><input style={campo} type="number" min="1" value={f.voltas || 3} onChange={(e) => set("voltas", Number(e.target.value) || 1)} /></Linha></div>}
            {f.formato === "circuito" && <div style={{ flex: 1 }}><Linha rotulo="Pausa entre voltas"><input style={campo} value={f.descansoVolta || "60s"} onChange={(e) => set("descansoVolta", e.target.value)} /></Linha></div>}
          </div>

          <div style={{ fontWeight: 800, fontSize: 14, margin: "8px 0 4px" }}>Exercícios ({f.exercicios.length})</div>
          {SECOES.map(([m, rotulo, cor]) => {
            const itens = f.exercicios.map((e, i) => [e, i]).filter(([e]) => momentoDe(e) === m);
            const resultados = resultadosDe(m);
            return (
              <div key={m} style={{ marginTop: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, fontWeight: 800, color: "#475569", textTransform: "uppercase", letterSpacing: 0.3, marginBottom: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 99, background: cor, flexShrink: 0 }} />{rotulo}
                  {m !== "principal" && <span style={{ fontWeight: 600, textTransform: "none", color: "#94a3b8", letterSpacing: 0 }}>(opcional)</span>}
                </div>
                {m === "principal" && f.formato === "circuito" && <div style={{ fontSize: 11, color: "#64748b", marginBottom: 6 }}>As voltas do circuito valem só para esta parte.</div>}
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {itens.map(([e, i], pos) => (
                    <div key={i + "-" + e.exId} style={{ border: "1.5px solid #e2e8f0", borderLeft: "4px solid " + cor, borderRadius: 10, padding: "9px 11px", background: "#f8fafc" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 7 }}>
                        <span style={{ fontSize: 12, fontWeight: 800, color: LARANJA, width: 18 }}>{pos + 1}</span>
                        <span style={{ flex: 1, fontSize: 13, fontWeight: 700 }}>{nomeEx(e.exId)}</span>
                        <button onClick={() => mover(i, -1)} disabled={pos === 0} style={{ border: "none", background: "none", cursor: "pointer", fontSize: 15, color: pos === 0 ? "#cbd5e1" : "#475569" }}>▲</button>
                        <button onClick={() => mover(i, 1)} disabled={pos === itens.length - 1} style={{ border: "none", background: "none", cursor: "pointer", fontSize: 15, color: pos === itens.length - 1 ? "#cbd5e1" : "#475569" }}>▼</button>
                        <button onClick={() => remover(i)} style={{ border: "none", background: "none", cursor: "pointer", fontSize: 13, color: "#dc2626", fontWeight: 700 }}>Remover</button>
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <div style={{ width: 62 }}><div style={{ fontSize: 10, color: "#64748b" }}>Séries</div><input style={campoMini} type="number" min="1" value={e.series} onChange={(ev) => setEx(i, "series", Number(ev.target.value) || 1)} /></div>
                        <div style={{ flex: 1 }}><div style={{ fontSize: 10, color: "#64748b" }}>Reps ou tempo</div><input style={campoMini} value={e.reps || ""} onChange={(ev) => setEx(i, "reps", ev.target.value)} /></div>
                        <div style={{ width: 78 }}><div style={{ fontSize: 10, color: "#64748b" }}>Descanso</div><input style={campoMini} value={e.descanso || ""} onChange={(ev) => setEx(i, "descanso", ev.target.value)} /></div>
                      </div>
                      <input style={{ ...campoMini, marginTop: 6 }} value={e.obs || ""} onChange={(ev) => setEx(i, "obs", ev.target.value)} placeholder="Observação para o aluno (opcional)" />
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 8, position: "relative" }}>
                  <input style={campoMini} value={busca[m] || ""} onChange={(e) => setBusca((b) => ({ ...b, [m]: e.target.value }))} placeholder={"Adicionar exercício em " + rotulo.toLowerCase()} />
                  {resultados.length > 0 && (
                    <div style={{ border: "1.5px solid #e2e8f0", borderRadius: 10, marginTop: 4, background: "#fff", overflow: "hidden" }}>
                      {resultados.map((ex) => (
                        <button key={ex.id} onClick={() => adicionar(ex, m)} style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 12px", border: "none", borderBottom: "1px solid #f1f5f9", background: "#fff", cursor: "pointer", fontSize: 13 }}>
                          <b>{ex.nome}</b> <span style={{ color: "#94a3b8" }}>· {ex.grupo || ""}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          <GastoBlocos f={f} setF={setF} />

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", margin: "16px 0", padding: "10px 12px", background: "#f8fafc", border: "1.5px solid #e2e8f0", borderRadius: 10 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>Treino ativo</div>
              <div style={{ fontSize: 11, color: "#64748b" }}>Desligado, some do app de todos os alunos</div>
            </div>
            <Chave ligado={f.ativo !== false} onClick={() => set("ativo", f.ativo === false)} />
          </div>
          <Btn full onClick={confirmar} disabled={!pode || salvando}>{salvando ? "Salvando..." : "Salvar treino"}</Btn>
        </div>
      </Modal>
    );
  };

  // ── Tela da biblioteca de treinos prontos ──────────────────────────
  const Tela = ({ exerciciosBiblioteca, students }) => {
    const { lista, setLista, erro, recarregar } = useTreinos();
    const [editando, setEditando] = useState(null);
    const contaAlunos = (id) => (students || []).filter((s) => (s.status || "ativo") === "ativo" && (s.treinosProntosLiberados || []).includes(id)).length;
    const duplicar = (t) => setEditando({ ...t, _novo: true, _duplicado: true, id: novoId(), nome: (t.nome || "") + " (cópia)", ordem: (lista || []).length + 1, exercicios: (t.exercicios || []).map((e) => ({ ...e })) });
    const aoSalvar = (t) => {
      setLista((p) => ((p || []).some((x) => x.id === t.id) ? p.map((x) => (x.id === t.id ? t : x)) : [...(p || []), t]).sort(porNome));
      setEditando(null);
    };
    return (
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
          <div style={{ fontWeight: 800, fontSize: 20 }}>Treinos Prontos</div>
          <Btn sm icon="plus" onClick={() => setEditando({ _novo: true, id: novoId(), ordem: (lista || []).length + 1, exercicios: [] })}>Novo</Btn>
        </div>
        <div style={{ fontSize: 13, color: "#64748b", marginBottom: 14 }}>
          Treinos extras para o aluno fazer quando quiser, inclusive no mesmo dia do treino do programa. Você libera cada um na ficha do aluno, em Treino › Treinos extras. Não avançam a sequência do programa.
        </div>
        {lista === null && <div style={{ color: "#94a3b8", fontSize: 13 }}>Carregando...</div>}
        {erro && (lista || []).length === 0 && (
          <Card style={{ textAlign: "center" }}>
            <div style={{ color: "#64748b", fontSize: 13, marginBottom: 10 }}>Não consegui carregar os treinos.</div>
            <Btn sm variant="secondary" onClick={() => recarregar(true)}>Tentar de novo</Btn>
          </Card>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {(lista || []).map((t) => {
            const n = contaAlunos(t.id);
            return (
              <Card key={t.id} onClick={() => setEditando(t)} style={{ padding: "14px 16px", opacity: t.ativo === false ? 0.55 : 1 }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: 15 }}>{t.nome}</div>
                    {t.objetivo && <div style={{ fontSize: 12.5, color: "#64748b", marginTop: 2 }}>{t.objetivo}</div>}
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                      {t.duracao && <Etiqueta>{t.duracao}</Etiqueta>}
                      {t.nivel && <Etiqueta>{t.nivel}</Etiqueta>}
                      <Etiqueta>{(t.exercicios || []).length} exercícios</Etiqueta>
                      {t.formato === "circuito" && <Etiqueta>Circuito {t.voltas || 3}x</Etiqueta>}
                      {t.ativo === false && <Etiqueta cor="#dc2626">Desativado</Etiqueta>}
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontSize: 20, fontWeight: 800, color: n > 0 ? LARANJA : "#cbd5e1" }}>{n}</div>
                    <div style={{ fontSize: 10.5, color: "#94a3b8" }}>{n === 1 ? "aluno" : "alunos"}</div>
                    <button onClick={(ev) => { ev.stopPropagation(); duplicar(t); }} style={{ marginTop: 8, border: "1.5px solid #e2e8f0", background: "#fff", borderRadius: 8, padding: "4px 9px", fontSize: 11.5, fontWeight: 700, color: "#475569", cursor: "pointer" }}>Duplicar</button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
        {editando && <Editor treino={editando} exerciciosBiblioteca={exerciciosBiblioteca} onFechar={() => setEditando(null)} onSalvo={aoSalvar} />}
      </div>
    );
  };

  // ── Bloco na ficha do aluno: liberar aluno por aluno ───────────────
  const BlocoAluno = ({ st, setStudents, nav }) => {
    const { lista, erro, recarregar } = useTreinos();
    const liberados = st.treinosProntosLiberados || [];
    const ativos = (lista || []).filter((t) => t.ativo !== false);
    const gravar = (novos) => setStudents((p) => p.map((x) => (x.id === st.id ? { ...x, treinosProntosLiberados: novos } : x)));
    const alternar = (id) => gravar(liberados.includes(id) ? liberados.filter((x) => x !== id) : [...liberados, id]);
    const todosLigados = ativos.length > 0 && ativos.every((t) => liberados.includes(t.id));
    return (
      <div>
        <Card style={{ padding: "14px 16px", marginBottom: 12 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>Treinos extras liberados</div>
              <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                {liberados.filter((id) => ativos.some((t) => t.id === id)).length} de {ativos.length} liberados para {(st.name || "o aluno").split(" ")[0]}
              </div>
            </div>
            {ativos.length > 0 && (
              <Btn sm variant="secondary" onClick={() => gravar(todosLigados ? [] : ativos.map((t) => t.id))}>{todosLigados ? "Desligar todos" : "Liberar todos"}</Btn>
            )}
          </div>
          <div style={{ fontSize: 11.5, color: "#94a3b8", marginTop: 8 }}>
            O aluno vê os treinos liberados em "Quando você quiser" e pode fazer em qualquer dia. Não avançam a sequência do programa.
          </div>
        </Card>
        {lista === null && <div style={{ color: "#94a3b8", fontSize: 13 }}>Carregando...</div>}
        {erro && ativos.length === 0 && <Btn sm variant="secondary" onClick={() => recarregar(true)}>Tentar carregar de novo</Btn>}
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {ativos.map((t) => {
            const on = liberados.includes(t.id);
            return (
              <Card key={t.id} style={{ padding: "12px 14px", borderColor: on ? LARANJA + "66" : "#e2e8f0" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{t.nome}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{[t.duracao, t.nivel, t.equipamento].filter(Boolean).join(" · ")}</div>
                  </div>
                  <Chave ligado={on} onClick={() => alternar(t.id)} />
                </div>
              </Card>
            );
          })}
        </div>
        {nav && <div style={{ marginTop: 12 }}><Btn sm variant="ghost" onClick={() => nav("treinosprontos")}>Editar os treinos prontos</Btn></div>}
      </div>
    );
  };

  window.LongevusTreinosProntos = { Tela, BlocoAluno, carregar };
})();
