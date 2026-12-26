// กฎฝั่งซื้อและเจ้าหนี้ ใช้หลักเดียวกับฝั่งขาย: เอกสารที่ลงบัญชีแล้ว = JV หนึ่งใบที่มีข้อมูลเอกสารอยู่ใน j.buy
const Buy = (() => {
  const K = typeof Core !== 'undefined' ? Core : require('./core.js'), SL = typeof Sale !== 'undefined' ? Sale : require('./sale-core.js');
  const AC = { inv: '1160', vat: '1210', undue: '1215', ap: '2110', apo: '2120', grir: '2130', wht: '2230', fee: '6290', taxAuth: '2220', out: '2210' };
  const WT = { svc: ['ค่าจ้างทำของ / ค่าบริการ', 3], pro: ['ค่าวิชาชีพอิสระ', 3], rent: ['ค่าเช่า', 5], ad: ['ค่าโฆษณา', 2], trans: ['ค่าขนส่ง', 1] };
  const L = (a, dr, cr, d = '') => ({ a, d, dr, cr }), nz = ls => ls.filter(l => l.dr || l.cr), D = (a, v, d) => L(a, Math.max(v, 0), Math.max(-v, 0), d);
  const tot = (xs, k) => xs.reduce((s, x) => s + x[k], 0);
  // แบ่งยอดตามสัดส่วน เศษลงรายการสุดท้าย
  function share(ws, total) { const sum = ws.reduce((a, b) => a + b, 0) || 1; let u = 0; return ws.map((w, i) => { const v = i === ws.length - 1 ? total - u : Math.round(total * w / sum); u += v; return v }) }
  const cancelled = js => new Set(js.filter(j => j.status === 'posted' && j.reversalOf).map(j => j.reversalOf));
  function live(js, books, asOf) { const x = cancelled(js); return js.filter(j => j.status === 'posted' && j.buy && books.includes(j.book) && !j.reversalOf && !x.has(j.id) && (!asOf || j.date <= asOf)) }

  // ---------- PO และการรับของ ----------
  function po(p, js) {
    const ib = share(p.items.map(i => i.amt), p.base), grs = live(js, ['GR']).filter(j => j.buy.po === p.id), pis = live(js, ['PI']).filter(j => j.buy.po === p.id);
    const lines = p.items.map((it, i) => { const g = grs.flatMap(j => j.buy.items).filter(x => x.i === i); const got = tot(g, 'q'); return { ...it, i, ib: ib[i], got, left: it.q - got, amtLeft: ib[i] - tot(g, 'amt') } });
    const billed = new Set(pis.flatMap(j => j.buy.grs || [])), invoiced = pis.reduce((s, j) => s + j.buy.base, 0);
    return { lines, grs, pis, open: grs.filter(g => !billed.has(g.id)), got: grs.length > 0, full: lines.every(l => l.left <= 0), invoiced, baseLeft: p.base - invoiced };
  }
  const grAmt = (l, q) => q === l.left ? l.amtLeft : Math.min(l.amtLeft, Math.round(l.ib * q / l.q));
  const grLines = g => nz([L(g.acc, g.total, 0, g.poNo), L(AC.grir, 0, g.total, g.ven.name)]);

  // ---------- เจ้าหนี้ ----------
  function billLines(b) {
    const debit = b.lines ? b.lines.map(x => L(x.a, x.base, 0, x.d)) : b.grs?.length ? [L(AC.grir, b.grBase, 0, b.poNo), D(b.acc, b.base - b.grBase, 'ราคาต่างจากตอนรับของ')] : [L(b.acc, b.base, 0, b.poNo)];
    return nz([...debit, L(b.claims?.length ? AC.vat : AC.undue, b.vat, 0, b.ref), L(b.ap, 0, b.total, b.ven.name)]);
  }
  function bills(js, asOf) {
    const m = new Map(live(js, ['PI', 'OI'], asOf).map(j => { const b = j.buy; return [j.id, { id: j.id, no: j.no, ref: b.ref, date: j.date, due: b.due, ven: b.ven, base: b.base, vat: b.vat, total: b.total, ap: b.ap, accs: b.lines ? [...new Set(b.lines.map(x => x.a))] : [b.acc], what: b.lines ? b.lines.map(x => x.d).join(', ') : b.poNo, paid: 0, credit: 0, vatLeft: b.vat, undue: b.claims?.length ? 0 : b.vat }] }));
    for (const j of live(js, ['PV', 'VC', 'VT'], asOf)) {
      const b = j.buy;
      if (j.book === 'PV') for (const a of b.alloc) { const v = m.get(a.bill); if (v) { v.paid += a.pay; v.vatLeft -= a.vat; v.undue -= a.claim } }
      else { const v = m.get(b.bill); if (v) { v.undue -= b.u; if (j.book === 'VC') { v.credit += b.total; v.vatLeft -= b.vat } } }
    }
    for (const v of m.values()) v.bal = v.total - v.paid - v.credit;
    return [...m.values()].sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : a.no < b.no ? -1 : 1);
  }
  const vatOf = SL.vatOf;
  const pvLines = p => { const claim = tot(p.alloc, 'claim'); return nz([...p.alloc.map(a => L(a.ap, a.pay, 0, a.no)), L(AC.vat, claim, 0), L(AC.fee, p.fee, 0), L(AC.wht, 0, p.wht), L(AC.undue, 0, claim), L(p.bank, 0, p.total - p.wht + p.fee, p.ven.name)]) };
  // ใบลดหนี้จากผู้ขาย: ส่วนที่ยังไม่ได้ใช้ภาษีซื้อตัดจาก "ยังไม่ถึงกำหนด" ก่อน ที่เหลือลดภาษีซื้อในรายงาน
  function credit(b, base) {
    const vat = base === b.bal - b.vatLeft ? b.vatLeft : b.total === b.base ? 0 : Math.round(b.vat * base / b.base), u = Math.min(vat, b.undue), c = vat - u;
    return { base, vat, total: base + vat, u, claimVat: c, claimBase: vat ? Math.round(base * c / vat) : 0 };
  }
  const vcLines = c => nz([L(c.ap, c.total, 0, c.billNo), L(c.acc, 0, c.base, c.reason), L(AC.undue, 0, c.u), L(AC.vat, 0, c.vat - c.u)]);
  const vtLines = t => [L(AC.vat, t.u, 0, t.claims[0].no), L(AC.undue, 0, t.u, t.billNo)];

  const months = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + +b.slice(5, 7) - +a.slice(5, 7);
  // ใบกำกับภาษีซื้อ: ต้องมีเลขและวันที่ครบ ไม่ซ้ำผู้ขายเดิม และใช้ได้ภายใน 6 เดือนหลังเดือนที่ออก
  function checkTax(t, date, ven, js, taxId) {
    if (!t.no || !K.validDate(t.date)) return 'ใส่เลขที่และวันที่ใบกำกับภาษีให้ครบ';
    if (t.date > date) return `ใบกำกับ ${t.no}: วันที่อยู่หลังวันที่ลงบัญชี`;
    if (months(t.date, date) > 6) return `ใบกำกับ ${t.no}: เกิน 6 เดือน ใช้เป็นภาษีซื้อไม่ได้`;
    if (live(js, ['PI', 'OI', 'PV', 'VT']).some(j => j.buy.ven.id === ven && (j.buy.claims || []).some(c => c.no === t.no)) || js.some(j => j.status === 'posted' && j.cash?.claims?.some(c => c.no === t.no && c.ven.taxId && c.ven.taxId === taxId) && !cancelled(js).has(j.id))) return `ใบกำกับ ${t.no} ของผู้ขายรายนี้บันทึกไปแล้ว`;
    return '';
  }
  function checkPay(p, bs) {
    const e = [], m = new Map(bs.map(b => [b.id, b])), ok = Number.isSafeInteger;
    if (!p.alloc.length) e.push('ใส่ยอดจ่ายอย่างน้อย 1 บิล');
    for (const a of p.alloc) {
      const b = m.get(a.bill); if (!b) { e.push(`ไม่พบบิล ${a.no}`); continue }
      if (!ok(a.pay) || !ok(a.wht) || a.pay <= 0 || a.wht < 0) e.push(`${a.no}: จำนวนเงินไม่ถูกต้อง`);
      else if (a.pay > b.bal) e.push(`${a.no}: จ่ายเกินยอดค้าง ${K.fmt(b.bal)}`);
      else if (a.wht > a.pay - a.vat) e.push(`${a.no}: หัก ณ ที่จ่ายเกินฐาน`);
      else if (a.wht && !WT[a.wt]) e.push(`${a.no}: เลือกประเภทเงินได้`);
      if (p.date < b.date) e.push(`${a.no}: วันที่จ่ายก่อนวันที่บิล`);
    }
    if (!ok(p.fee) || p.fee < 0) e.push('ค่าธรรมเนียมไม่ถูกต้อง');
    return e;
  }
  function aging(js, asOf) {
    const m = {};
    for (const v of bills(js, asOf)) if (v.bal) { const r = m[v.ven.id] ||= { id: v.ven.id, name: v.ven.name, b: [0, 0, 0, 0, 0], sum: 0 }, d = SL.days(v.due, asOf); r.b[d <= 0 ? 0 : d <= 30 ? 1 : d <= 60 ? 2 : d <= 90 ? 3 : 4] += v.bal; r.sum += v.bal }
    const rows = Object.values(m).sort((a, b) => b.sum - a.sum);
    return { rows, sum: tot(rows, 'sum'), gl: bal(js, [AC.ap, AC.apo], asOf), b: [0, 1, 2, 3, 4].map(i => rows.reduce((s, r) => s + r.b[i], 0)) };
  }
  function bal(js, accs, asOf) { let s = 0; for (const j of js) if (j.status === 'posted' && j.date <= asOf) for (const l of j.lines) if (accs.includes(l.a)) s += l.cr - l.dr; return s }
  const isClear = (j, by) => !j.sale && !j.buy && (!!j.vatClear || !!by?.get(j.reversalOf)?.vatClear || j.lines.some(l => l.a === AC.taxAuth));
  const docIn = j => !(j?.buy || j?.cash || j?.p36) || j.reversalOf ? 0 : tot((j.buy || j.cash || j.p36).claims || [], 'vat'); // j.cash = เงินสดย่อย / ทดรองจ่าย
  function inputVat(js, ym) {
    const ps = js.filter(j => j.status === 'posted' && j.date.startsWith(ym)), x = cancelled(js), by = new Map(js.map(j => [j.id, j]));
    const rows = ps.filter(j => (j.buy || j.cash || j.p36) && !j.reversalOf && !x.has(j.id)).flatMap(j => ((j.buy || j.cash || j.p36).claims || []).map(c => ({ id: j.id, doc: j.no, cash: !!(j.cash || j.p36), posted: j.date, date: c.date, no: c.no, ven: c.ven || j.buy.ven, base: c.base, vat: c.vat }))).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.doc < b.doc ? -1 : 1);
    const items = [], clear = []; let gl = 0;
    for (const j of ps) {
      const v = j.lines.reduce((s, l) => s + (l.a === AC.vat ? l.dr - l.cr : 0), 0), want = j.reversalOf ? -docIn(by.get(j.reversalOf)) : docIn(j);
      if (v && isClear(j, by)) { clear.push({ id: j.id, no: j.no, v }); continue }
      gl += v; if (v !== want) items.push({ id: j.id, no: j.no, date: j.date, memo: j.memo, gl: v, want, diff: v - want });
    }
    const vat = tot(rows, 'vat'); return { rows, base: tot(rows, 'base'), vat, gl, diff: gl - vat, items, clear };
  }
  // ภ.พ.30: ภาษีขาย - ภาษีซื้อ - เครดิตยกมา (ยอดเดบิตของเจ้าหนี้กรมสรรพากรก่อนเริ่มเดือน)
  function pp30(js, ym) {
    const o = SL.outputVat(js, ym), i = inputVat(js, ym), prev = Math.max(0, -bal(js, [AC.taxAuth], K.monthEnd(K.addMonths(ym, -1)))), x = cancelled(js), net = o.vat - i.vat;
    return { o, i, net, prev, pay: Math.max(0, net - prev), carry: Math.max(0, prev - net), done: js.find(j => j.status === 'posted' && j.vatClear === ym && !x.has(j.id)), lines: nz([D(AC.out, o.vat), D(AC.vat, -i.vat), D(AC.taxAuth, -net)]) };
  }
  function wht(js, ym) {
    const ps = js.filter(j => j.status === 'posted' && j.date.startsWith(ym)), x = cancelled(js), by = new Map(js.map(j => [j.id, j])), want = j => j?.buy && !j.reversalOf ? j.buy.wht || 0 : 0;
    const rows = ps.filter(j => j.book === 'PV' && j.buy?.wt && !j.reversalOf && !x.has(j.id)).flatMap(j => j.buy.wt.rows.map(r => ({ id: j.id, no: j.buy.wt.no, date: j.date, ven: j.buy.ven, ...r }))), items = []; let gl = 0;
    for (const j of ps) { const v = j.lines.reduce((s, l) => s + (l.a === AC.wht ? l.cr - l.dr : 0), 0); if (!v || j.pay || j.taxpay || by.get(j.reversalOf)?.pay || by.get(j.reversalOf)?.taxpay || (!j.buy && !j.reversalOf && v < 0)) continue; const w = j.reversalOf ? -want(by.get(j.reversalOf)) : want(j); gl += v; if (v !== w) items.push({ id: j.id, no: j.no, date: j.date, memo: j.memo, gl: v, want: w, diff: v - w }) }
    const tax = tot(rows, 'tax'); return { rows, tax, gl, diff: gl - tax, items };
  }
  function report(js, from, to, by) {
    const m = {}, add = (k, n, base, vat) => { const r = m[k] ||= { k, n, base: 0, vat: 0 }; r.base += base; r.vat += vat };
    for (const j of live(js, ['PI', 'OI', 'VC'], to)) if (j.date >= from) {
      const b = j.buy, g = j.book === 'VC' ? -1 : 1;
      if (by === 'ven') add(b.ven.id, b.ven.name, g * b.base, g * b.vat); else if (by === 'month') add(j.date.slice(0, 7), j.date.slice(0, 7), g * b.base, g * b.vat);
      else if (b.lines) { const vs = share(b.lines.map(x => x.base), b.vat); b.lines.forEach((x, i) => add(x.a, x.a, x.base, vs[i])) } else add(b.acc, b.acc, g * b.base, g * b.vat);
    }
    const rows = Object.values(m).sort((a, b) => by === 'month' ? (a.k < b.k ? -1 : 1) : b.base - a.base);
    return { rows, base: tot(rows, 'base'), vat: tot(rows, 'vat') };
  }
  const grir = js => { const used = new Set(live(js, ['PI']).flatMap(j => j.buy.grs || [])), rows = live(js, ['GR']).filter(j => !used.has(j.id)); return { rows, sum: rows.reduce((s, j) => s + j.buy.total, 0) } };
  return { AC, WT, share, live, po, grAmt, grLines, billLines, bills, vatOf, pvLines, credit, vcLines, vtLines, checkTax, checkPay, aging, bal, inputVat, pp30, wht, report, grir };
})();
if (typeof module !== 'undefined') module.exports = Buy;
