// กฎฝั่งขายและลูกหนี้ เอกสารที่ออกแล้ว = JV หนึ่งใบที่มีข้อมูลเอกสารอยู่ใน j.sale (บันทึกครั้งเดียว เอกสารกับ GL จึงไม่มีทางหลุดกัน)
const Sale = (() => {
  const K = typeof Core !== 'undefined' ? Core : require('./core.js');
  const AC = { ar: '1140', wht: '1220', vat: '2210', undue: '2215', ret: '4130', fee: '6290', taxAuth: '2220' };
  const KINDS = { goods: 'สินค้า', service: 'บริการ', ob: 'ยอดยกมา' };
  const MODES = { ex: 'ราคายังไม่รวม VAT', in: 'ราคารวม VAT แล้ว', no: 'ไม่มี VAT' };
  const qty = s => { const m = /^(\d{1,9})?(?:\.(\d{0,4}))?$/.exec(String(s ?? '').replace(/[,\s]/g, '')); return m && (m[1] || m[2]) ? +(m[1] || 0) * 10000 + +(m[2] || '').padEnd(4, '0') : null };
  const qtyFmt = q => (q / 10000).toLocaleString('en-US', { maximumFractionDigits: 4 });
  const amount = (q, p) => Math.round(q * p / 10000);
  function calc(items, disc, mode, rate = 7) {
    const sub = items.reduce((s, i) => s + i.amt, 0), net = sub - disc;
    const vat = mode === 'ex' ? Math.round(net * rate / 100) : mode === 'in' ? Math.round(net * rate / (100 + rate)) : 0;
    const base = mode === 'in' ? net - vat : net;
    return { sub, disc, base, vat, total: base + vat };
  }
  const L = (a, dr, cr, d = '') => ({ a, d, dr, cr });
  const nz = ls => ls.filter(l => l.dr || l.cr);
  const invoiceLines = s => nz([L(AC.ar, s.total, 0, s.cust.name), L(s.rev, 0, s.base), L(s.kind === 'service' ? AC.undue : AC.vat, 0, s.vat)]);
  const receiptLines = r => nz([L(r.bank, r.total - r.wht - r.fee, 0, r.cust.name), L(AC.wht, r.wht, 0), L(AC.fee, r.fee, 0), L(AC.undue, r.tx?.vat || 0, 0), ...r.alloc.map(x => L(AC.ar, 0, x.pay, x.no)), L(AC.vat, 0, r.tx?.vat || 0)]);
  const creditLines = c => nz([L(AC.ret, c.base, 0, c.reason), L(c.kind === 'service' ? AC.undue : AC.vat, c.vat, 0), L(AC.ar, 0, c.total, c.ivNo)]);

  const cancelled = js => new Set(js.filter(j => j.status === 'posted' && j.reversalOf).map(j => j.reversalOf));
  function live(js, book, asOf) { const x = cancelled(js); return js.filter(j => j.status === 'posted' && j.sale && j.book === book && !j.reversalOf && !x.has(j.id) && (!asOf || j.date <= asOf)) }
  // ใบแจ้งหนี้ทุกใบ พร้อมยอดรับ ลดหนี้ คงเหลือ และ VAT ส่วนที่ยังไม่ถูกตัด
  function invoices(js, asOf) {
    const m = new Map(live(js, 'IV', asOf).map(j => [j.id, { id: j.id, no: j.no, date: j.date, due: j.sale.due, kind: j.sale.kind, cust: j.sale.cust, base: j.sale.base, vat: j.sale.vat, total: j.sale.total, paid: 0, credit: 0, vatLeft: j.sale.vat, sale: j.sale }]));
    for (const j of live(js, 'RC', asOf)) for (const a of j.sale.alloc) { const v = m.get(a.iv); if (v) { v.paid += a.pay; v.vatLeft -= a.vat } }
    for (const j of live(js, 'CN', asOf)) { const v = m.get(j.sale.iv); if (v) { v.credit += j.sale.total; v.vatLeft -= j.sale.vat } }
    for (const v of m.values()) v.bal = v.total - v.paid - v.credit;
    return [...m.values()].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.no < b.no ? -1 : 1);
  }
  // VAT ในเงินที่รับ: รับหมดใช้ยอดที่เหลือทั้งหมด เศษสตางค์จึงไม่ค้าง
  const vatOf = (v, pay) => pay === v.bal ? v.vatLeft : v.bal ? Math.round(v.vatLeft * pay / v.bal) : 0;
  const whtOf = (v, pay, rate) => Math.round((pay - vatOf(v, pay)) * rate / 100);
  function credit(v, base) {
    const rate = v.sale.mode === 'no' ? 0 : v.sale.rate, left = v.bal - v.vatLeft;
    const vat = base === left ? v.vatLeft : Math.round(base * rate / 100);
    return { base, vat, total: base + vat };
  }
  function checkReceipt(r, inv) {
    const e = [], m = new Map(inv.map(v => [v.id, v]));
    if (!r.alloc.length) e.push('ใส่ยอดรับอย่างน้อย 1 ใบแจ้งหนี้');
    for (const a of r.alloc) {
      const v = m.get(a.iv);
      if (!v) { e.push(`ไม่พบใบแจ้งหนี้ ${a.no}`); continue }
      if (!Number.isSafeInteger(a.pay) || !Number.isSafeInteger(a.wht) || a.pay <= 0 || a.wht < 0) e.push(`${a.no}: จำนวนเงินไม่ถูกต้อง`);
      else if (a.pay > v.bal) e.push(`${a.no}: รับเกินยอดค้าง ${K.fmt(v.bal)}`);
      else if (a.wht > a.pay) e.push(`${a.no}: หัก ณ ที่จ่ายเกินยอดรับ`);
      if (r.date < v.date) e.push(`${a.no}: วันที่รับเงินก่อนวันที่ใบแจ้งหนี้`);
    }
    if (!Number.isSafeInteger(r.fee) || r.fee < 0) e.push('ค่าธรรมเนียมไม่ถูกต้อง');
    else if (r.total - r.wht - r.fee < 0) e.push('ยอดเข้าบัญชีติดลบ');
    return e;
  }
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
  const BUCKETS = ['ยังไม่ถึงกำหนด', '1-30 วัน', '31-60 วัน', '61-90 วัน', 'เกิน 90 วัน'];
  const bucket = (due, asOf) => { const d = days(due, asOf); return d <= 0 ? 0 : d <= 30 ? 1 : d <= 60 ? 2 : d <= 90 ? 3 : 4 };
  function aging(js, asOf) {
    const m = {};
    for (const v of invoices(js, asOf)) if (v.bal) { const r = m[v.cust.id] ||= { id: v.cust.id, name: v.cust.name, b: [0, 0, 0, 0, 0], sum: 0 }; r.b[bucket(v.due, asOf)] += v.bal; r.sum += v.bal }
    const rows = Object.values(m).sort((a, b) => b.sum - a.sum), sum = rows.reduce((s, r) => s + r.sum, 0);
    let gl = 0; for (const j of js) if (j.status === 'posted' && j.date <= asOf) for (const l of j.lines) if (l.a === AC.ar) gl += l.dr - l.cr;
    return { rows, sum, gl, b: BUCKETS.map((_, i) => rows.reduce((s, r) => s + r.b[i], 0)) };
  }
  // ภาษีขายของเอกสารหนึ่งใบตามรายงาน
  const docVat = j => !j.sale || j.reversalOf ? 0 : j.sale.tx ? j.sale.tx.vat : j.book === 'CN' && j.sale.kind === 'goods' ? -j.sale.vat : 0;
  function outputVat(js, ym) {
    const ps = js.filter(j => j.status === 'posted' && j.date.startsWith(ym)), x = cancelled(js), by = new Map(js.map(j => [j.id, j]));
    const rows = ps.filter(j => !j.reversalOf && (j.sale?.tx || (j.book === 'CN' && j.sale?.kind === 'goods' && j.sale.vat))).map(j => {
      const c = x.has(j.id), t = j.sale.tx, cn = j.book === 'CN';
      return { id: j.id, date: j.date, no: cn ? j.no : t.no, cust: j.sale.cust, cancelled: c, base: c ? 0 : cn ? -j.sale.base : t.base, vat: c ? 0 : docVat(j) };
    }).sort((a, b) => a.no < b.no ? -1 : 1);
    const items = [], clear = []; let gl = 0;
    for (const j of ps) {
      const v = j.lines.reduce((s, l) => s + (l.a === AC.vat ? l.cr - l.dr : 0), 0), want = j.reversalOf ? -docVat(by.get(j.reversalOf) || {}) : docVat(j);
      if (!j.sale && !j.buy && v && (j.vatClear || by.get(j.reversalOf)?.vatClear || j.lines.some(l => l.a === AC.taxAuth))) { clear.push({ id: j.id, no: j.no, v }); continue }
      gl += v; if (v !== want) items.push({ id: j.id, no: j.no, date: j.date, memo: j.memo, gl: v, want, diff: v - want });
    }
    const ser = K.series('TX', ym + '-01'), have = new Set(rows.filter(r => r.no.startsWith(ser)).map(r => +r.no.split('-')[1])), miss = [];
    for (let i = 1; i <= Math.max(0, ...have); i++) if (!have.has(i)) miss.push(`${ser}-${String(i).padStart(4, '0')}`);
    const base = rows.reduce((s, r) => s + r.base, 0), vat = rows.reduce((s, r) => s + r.vat, 0);
    return { rows, base, vat, gl, diff: gl - vat, items, clear, miss };
  }
  function report(js, from, to, by) {
    const m = {}, add = (k, n, base, vat, q = 0) => { const r = m[k] ||= { k, n, count: 0, q: 0, base: 0, vat: 0 }; r.count++; r.q += q; r.base += base; r.vat += vat };
    const docs = [...live(js, 'IV', to), ...live(js, 'CN', to)].filter(j => j.date >= from && j.sale.kind !== 'ob');
    for (const j of docs) {
      const s = j.sale, g = j.book === 'CN' ? -1 : 1;
      if (by === 'cust') add(s.cust.id, s.cust.name, g * s.base, g * s.vat);
      else if (by === 'month') add(j.date.slice(0, 7), j.date.slice(0, 7), g * s.base, g * s.vat);
      else if (g < 0) add('~', 'ใบลดหนี้', -s.base, -s.vat);
      else { // กระจายส่วนลดและ VAT ตามสัดส่วน เศษลงรายการสุดท้าย
        const sub = s.items.reduce((t, i) => t + i.amt, 0); let b = 0, v = 0;
        s.items.forEach((i, n) => { const last = n === s.items.length - 1, ib = last ? s.base - b : Math.round(s.base * i.amt / (sub || 1)), iv = last ? s.vat - v : Math.round(s.vat * i.amt / (sub || 1)); b += ib; v += iv; add('i' + i.d, i.d, ib, iv, i.q) });
      }
    }
    const rows = Object.values(m).sort((a, b) => by === 'month' ? (a.k < b.k ? -1 : 1) : b.base - a.base);
    return { rows, base: rows.reduce((s, r) => s + r.base, 0), vat: rows.reduce((s, r) => s + r.vat, 0) };
  }
  function baht(n) {
    const D = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'], U = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน'];
    const rd = x => { let o = ''; if (x >= 1e6) { o = rd(Math.floor(x / 1e6)) + 'ล้าน'; x %= 1e6 } const big = o !== '', s = String(x), l = s.length; if (!x) return o; for (let i = 0; i < l; i++) { const d = +s[i], p = l - 1 - i; if (!d) continue; o += p === 1 && d === 1 ? 'สิบ' : p === 1 && d === 2 ? 'ยี่สิบ' : p === 0 && d === 1 && (l > 1 || big) ? 'เอ็ด' : D[d] + U[p] } return o };
    const b = Math.floor(n / 100), s = n % 100; return (b ? rd(b) + 'บาท' : s ? '' : 'ศูนย์บาท') + (s ? rd(s) + 'สตางค์' : 'ถ้วน');
  }
  return { AC, KINDS, MODES, BUCKETS, qty, qtyFmt, amount, calc, invoiceLines, receiptLines, creditLines, live, invoices, vatOf, whtOf, credit, checkReceipt, days, addDays, aging, outputVat, report, baht };
})();
if (typeof module !== 'undefined') module.exports = Sale;
