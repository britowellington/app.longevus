/* Longevus · biblioteca de exercícios guardada no aparelho.
   Antes de baixar, pergunta ao banco a quantidade e a data da última alteração. Se nada mudou,
   usa a cópia guardada. Devolve sempre a lista de linhas da tabela exercises (ou null se falhar). */
window.LongevusBibCache = (function () {
  var NOME = "longevus-biblioteca", CHAVE = "exercises";
  var abrir = function () {
    return new Promise(function (ok) {
      try {
        var rq = indexedDB.open(NOME, 1);
        rq.onupgradeneeded = function () { rq.result.createObjectStore("t"); };
        rq.onsuccess = function () { ok(rq.result); };
        rq.onerror = rq.onblocked = function () { ok(null); };
      } catch (e) { ok(null); }
    });
  };
  var ler = function (db) {
    if (!db) return Promise.resolve(null);
    return new Promise(function (ok) {
      try { var r = db.transaction("t").objectStore("t").get(CHAVE); r.onsuccess = function () { ok(r.result || null); }; r.onerror = function () { ok(null); }; } catch (e) { ok(null); }
    });
  };
  var guardar = function (db, v) { try { if (db) db.transaction("t", "readwrite").objectStore("t").put(v, CHAVE); } catch (e) {} };

  async function carregar(url, headers) {
    var base = url + "/rest/v1/exercises", db = await abrir(), guardado = await ler(db), sig = "";
    var temCopia = guardado && Array.isArray(guardado.rows) && guardado.rows.length > 0;
    try {
      var r = await fetch(base + "?select=updated_at&order=updated_at.desc.nullslast&limit=1", { headers: Object.assign({}, headers, { Prefer: "count=exact" }) });
      if (r.ok) {
        var ult = await r.json(), total = (r.headers.get("content-range") || "").split("/")[1] || "";
        if (total && total !== "*" && total !== "0") sig = total + "|" + (ult[0] && ult[0].updated_at || "");
      }
    } catch (e) {}
    if (temCopia && sig && guardado.sig === sig) return guardado.rows;
    var rows = [], de = 0, completo = false;
    try {
      while (true) {
        var p = await fetch(base + "?select=*&order=id.asc", { headers: Object.assign({}, headers, { Range: de + "-" + (de + 999) }) });
        if (!p.ok) break;
        var pag = await p.json();
        rows.push.apply(rows, pag);
        if (pag.length < 1000) { completo = true; break; }
        de += 1000;
      }
    } catch (e) {}
    if (completo && rows.length) { if (sig) guardar(db, { sig: sig, rows: rows }); return rows; }
    // Sem internet ou banco fora do ar: melhor a cópia guardada do que uma lista vazia
    return temCopia ? guardado.rows : rows.length ? rows : null;
  }
  return { carregar: carregar };
})();
