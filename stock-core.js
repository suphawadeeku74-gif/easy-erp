// ต้นทุน FIFO: คำนวณใหม่จากเอกสารทั้งหมดทุกครั้ง แล้วลงบัญชีเฉพาะส่วนต่างจากที่เคยลง (ใบ CO)
// ราคาซื้อที่เปลี่ยน เอกสารย้อนหลัง และการยกเลิก จึงถูกปรับย้อนหลังเอง
const Stock = (() => {
  const SL = typeof Sale !== 'undefined' ? Sale : require('./sale-core.js'), B = typeof Buy !== 'undefined' ? Buy : require('./buy-core.js');
  const INV = '1160', COGS = '5110', sum = (xs, f) => xs.reduce((s, x) => s + f(x), 0);
  function run(js, outs = [], items = []) {
    const cog = Object.fromEntries(items.map(i => [i.id, i.cogs || COGS])), x = new Set(js.filter(j => j.status === 'posted' && j.reversalOf).map(j => j.reversalOf)), ok = j => j.status === 'posted' && !j.reversalOf && !x.has(j.id);
    const grs = B.live(js, ['GR']), byId = new Map(js.map(j => [j.id, j])), adj = {}, ev = [];
    // ราคาจริงตามใบแจ้งหนี้และใบลดหนี้ (ที่ไม่ได้คืนของ) กระจายกลับไปที่ใบรับสินค้า
    const spread = (pi, amt) => { const ls = (pi.buy.grs || []).flatMap(g => (byId.get(g)?.buy.items || []).map((it, n) => ({ g, n, w: it.amt }))); if (amt && ls.length) B.share(ls.map(l => l.w), amt).forEach((v, i) => { const l = ls[i], k = l.g + ':' + l.n; adj[k] = (adj[k] || 0) + v }) };
    for (const j of B.live(js, ['PI'])) if (j.buy.acc === INV && j.buy.grs) spread(j, j.buy.base - j.buy.grBase);
    for (const j of B.live(js, ['VC'])) if (j.buy.acc === INV) { const pi = byId.get(j.buy.bill); if (!pi?.buy.grs) continue; if (j.buy.ret?.length) ev.push({ r: 1, j, t: 'VC', rows: j.buy.ret, grs: pi.buy.grs }); else spread(pi, -j.buy.base) }
    for (const j of grs) if (j.buy.acc === INV) ev.push({ r: 0, j, t: 'GR', rows: j.buy.items.map((i, n) => ({ ...i, amt: i.amt + (adj[j.id + ':' + n] || 0) })).filter(i => i.k) });
    for (const j of js) if (ok(j) && j.stk) ev.push({ r: 0, j, t: 'SI', rows: j.stk.items });
    for (const j of SL.live(js, 'IV')) if (j.sale.kind === 'goods') { const rows = j.sale.items.filter(i => i.k); if (rows.length) ev.push({ r: 2, j, t: 'IV', rows }) }
    for (const j of SL.live(js, 'CN')) if (j.sale.ret?.length) ev.push({ r: 3, j, t: 'CN', rows: j.sale.ret });
    for (const o of outs) if (!o.void) ev.push({ r: 2, j: o, t: 'SO', rows: o.items });
    ev.sort((a, b) => a.j.date < b.j.date ? -1 : a.j.date > b.j.date ? 1 : a.r - b.r || ((a.j.postedAt || '') < (b.j.postedAt || '') ? -1 : 1));

    const it = {}, apps = [], targets = new Map(), I = k => it[k] ||= { k, layers: [], wait: [], moves: [] };
    const target = (e, k, acc) => { const key = e.j.id + '|' + k; if (!targets.has(key)) targets.set(key, { key, src: e.j.id, no: e.j.no, t: e.t, date: e.j.date, k, acc, q: 0, costed: 0, amt: 0 }); return targets.get(key) };
    function draw(l, q, t) { const a = q === l.q ? l.amt : Math.round(l.amt * q / l.q); l.q -= q; l.amt -= a; t.costed += q; t.amt += a; apps.push({ src: t.src, no: t.no, t: t.t, date: t.date, k: t.k, q, amt: a, from: l.src, fromNo: l.no, fromDate: l.date }); return a }
    function issue(o, t, q, first) { for (const pass of first ? [1, 0] : [0]) for (const l of o.layers) { if (!q) return 0; if (!l.q || (pass && !first.includes(l.src))) continue; const n = Math.min(q, l.q); draw(l, n, t); q -= n } return q }
    function receive(o, l) { o.layers.push(l); while (l.q && o.wait.length) { const w = o.wait[0], n = Math.min(w.q, l.q); draw(l, n, w.t); w.q -= n; if (!w.q) o.wait.shift() } }
    for (const e of ev) for (const r of e.rows) {
      const o = I(r.k), mv = { date: e.j.date, no: e.j.no, src: e.j.id, t: e.t }, layer = amt => ({ src: e.j.id, no: e.j.no, date: e.j.date, t: e.t, q0: r.q, amt0: amt, q: r.q, amt });
      if (e.t === 'GR' || e.t === 'SI') { o.moves.push({ ...mv, q: r.q, amt: () => r.amt }); receive(o, layer(r.amt)) }
      else if (e.t === 'CN') { // คืนเข้าด้วยต้นทุนที่ตัดออกไปตอนขาย
        const s = targets.get(e.j.sale.iv + '|' + r.k), a = s?.costed ? Math.round(s.amt * r.q / s.costed) : 0, t = target(e, r.k, cog[r.k] || COGS); t.q -= r.q; t.costed -= r.q; t.amt -= a; o.moves.push({ ...mv, q: r.q, amt: () => a }); receive(o, layer(a));
      } else {
        const t = target(e, r.k, e.t === 'SO' ? e.j.acc : cog[r.k] || COGS); t.q += r.q; const left = issue(o, t, r.q, e.grs); if (left) o.wait.push({ t, q: left });
        if (e.t === 'VC') { t.gl = (t.gl || 0) + r.amt; o.moves.push({ ...mv, q: -r.q, amt: () => -r.amt }) } else o.moves.push({ ...mv, q: -r.q, amt: () => -t.amt });
      }
    }
    for (const t of targets.values()) if (t.t === 'VC') t.amt -= t.gl; // มูลค่าคืนผู้ขายลงบัญชีในใบลดหนี้แล้ว เหลือเฉพาะผลต่างจากต้นทุน
    for (const o of Object.values(it)) { o.q = sum(o.layers, l => l.q) - sum(o.wait, w => w.q); o.amt = sum(o.layers, l => l.amt); o.waitQ = sum(o.wait, w => w.q) }
    return { it, apps, targets: [...targets.values()] };
  }
  // ส่วนต่างที่ยังไม่ลงบัญชี
  function due(R, js) {
    const p = new Map(); for (const j of js) if (j.status === 'posted' && j.cost) for (const r of j.cost.rows) { const key = r.src + '|' + r.k, v = p.get(key) || { ...r, amt: 0 }; v.amt += r.amt; p.set(key, v) }
    const out = []; for (const t of R.targets) { const v = p.get(t.key); p.delete(t.key); const d = t.amt - (v?.amt || 0); if (d) out.push({ src: t.src, no: t.no, date: t.date, k: t.k, acc: v?.acc || t.acc, amt: d }) }
    for (const v of p.values()) if (v.amt) out.push({ src: v.src, no: v.no, date: v.date, k: v.k, acc: v.acc, amt: -v.amt }); // เอกสารถูกยกเลิก
    return out;
  }
  const costLines = rows => rows.flatMap(r => [{ a: r.acc, d: r.no, dr: Math.max(r.amt, 0), cr: Math.max(-r.amt, 0) }, { a: INV, d: r.no, dr: Math.max(-r.amt, 0), cr: Math.max(r.amt, 0) }]);
  function valuation(js, outs, items) {
    const R = run(js, outs, items), D = due(R, js), rows = Object.values(R.it).map(o => ({ k: o.k, q: o.q, waitQ: o.waitQ, amt: o.amt, posted: o.amt + sum(D.filter(d => d.k === o.k), d => d.amt) })), gl = -B.bal(js, [INV], '9999'), val = sum(rows, r => r.posted);
    const other = js.filter(j => j.status === 'posted' && !j.cost && !j.stk && !j.reversalOf && !js.some(r => r.status === 'posted' && r.reversalOf === j.id) && j.lines.some(l => l.a === INV) && (!j.buy || j.book === 'OI' || (j.book === 'GR' && j.buy.items.some(i => !i.k))));
    return { R, D, rows, gl, val, amt: sum(rows, r => r.amt), diff: gl - val, other };
  }
  return { INV, COGS, run, due, costLines, valuation };
})();
if (typeof module !== 'undefined') module.exports = Stock;
