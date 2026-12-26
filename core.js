// กฎบัญชีล้วน ๆ ไม่แตะหน้าจอหรือฐานข้อมูล จำนวนเงินทั้งหมดเก็บเป็นสตางค์ (จำนวนเต็ม)
const Core = (() => {
  const TYPES = { A: 'สินทรัพย์', L: 'หนี้สิน', E: 'ส่วนของเจ้าของ', R: 'รายได้', X: 'ค่าใช้จ่าย' };
  const BOOKS = { JV: 'รายวันทั่วไป', PY: 'เงินเดือน', AJ: 'ปรับปรุง', PC: 'เงินสดย่อย', AD: 'เงินทดรองจ่าย', OB: 'ยอดยกมา', IV: 'ใบแจ้งหนี้', RC: 'ใบเสร็จรับเงิน', CN: 'ใบลดหนี้', GR: 'ใบรับสินค้า', PI: 'Purchase Invoice', OI: 'Other Invoice', PV: 'ใบสำคัญจ่าย', VC: 'ใบลดหนี้จากผู้ขาย', VT: 'รับใบกำกับภาษีซื้อ', CO: 'ต้นทุนขาย', DP: 'ค่าเสื่อมราคา', SI: 'สินค้าเข้า', SO: 'เบิกสินค้า', RV: 'ยกเลิกเอกสาร', CL: 'ปิดบัญชี' };
  const COA = `1110 A เงินสด
1120 A เงินฝากธนาคาร - กระแสรายวัน
1130 A เงินฝากธนาคาร - ออมทรัพย์
1140 A ลูกหนี้การค้า
1150 A ลูกหนี้อื่น
1160 A สินค้าคงเหลือ
1210 A ภาษีซื้อ
1215 A ภาษีซื้อยังไม่ถึงกำหนด
1220 A ภาษีถูกหัก ณ ที่จ่าย
1230 A ค่าใช้จ่ายจ่ายล่วงหน้า
1240 A ค่าเบี้ยประกันจ่ายล่วงหน้า
1250 A เงินมัดจำจ่าย
1510 A ที่ดิน
1520 A อาคาร
1521 A ค่าเสื่อมราคาสะสม - อาคาร
1530 A อุปกรณ์และเครื่องใช้สำนักงาน
1531 A ค่าเสื่อมราคาสะสม - อุปกรณ์
1540 A ยานพาหนะ
1541 A ค่าเสื่อมราคาสะสม - ยานพาหนะ
2110 L เจ้าหนี้การค้า
2120 L เจ้าหนี้อื่น
2130 L รับของรอใบแจ้งหนี้
2140 L ค่าใช้จ่ายค้างจ่าย
2150 L เงินรับล่วงหน้า
2210 L ภาษีขาย
2215 L ภาษีขายยังไม่ถึงกำหนด
2220 L เจ้าหนี้กรมสรรพากร
2230 L ภาษีหัก ณ ที่จ่ายค้างนำส่ง
2240 L ประกันสังคมค้างจ่าย
2250 L ภาษีเงินได้ค้างจ่าย
2510 L เงินกู้ยืมระยะยาว
3110 E ทุนจดทะเบียนชำระแล้ว
3200 E กำไร(ขาดทุน)สะสม
4110 R รายได้จากการขาย
4120 R รายได้ค่าบริการ
4130 R รับคืนและส่วนลดจ่าย
4210 R ดอกเบี้ยรับ
4220 R กำไรจากการขายสินทรัพย์
4290 R รายได้อื่น
5110 X ต้นทุนขาย
5120 X ต้นทุนบริการ
6110 X เงินเดือนและค่าแรง
6120 X เงินสมทบประกันสังคม
6210 X ค่าเช่า
6220 X ค่าน้ำค่าไฟ
6230 X ค่าโทรศัพท์และอินเทอร์เน็ต
6240 X ค่าขนส่ง
6250 X ค่าวัสดุสำนักงาน
6260 X ค่าซ่อมแซม
6270 X ค่าเบี้ยประกัน
6280 X ค่าทำบัญชีและสอบบัญชี
6290 X ค่าธรรมเนียมธนาคาร
6310 X ค่าเสื่อมราคา
6390 X ค่าใช้จ่ายเบ็ดเตล็ด
6410 X ขาดทุนจากการขายสินทรัพย์
6510 X ดอกเบี้ยจ่าย
6610 X ภาษีเงินได้นิติบุคคล`;
  const standardCoa = () => Object.fromEntries(COA.split('\n').map(l => [l.slice(0, 4), { n: l.slice(7), t: l[5], on: true }]));

  // '1,234.5' -> 123450 ; ว่าง -> 0 ; ผิดรูปแบบ -> null
  function money(s) {
    s = String(s ?? '').replace(/[,\s฿]/g, '');
    if (s === '' || s === '-') return 0;
    const m = /^(\d{1,12})?(?:\.(\d{0,2}))?$/.exec(s);
    if (!m || (!m[1] && !m[2])) return null;
    return Number(m[1] || 0) * 100 + Number((m[2] || '').padEnd(2, '0'));
  }
  function fmt(n) {
    if (!n) return '-';
    const a = Math.abs(n), s = Math.floor(a / 100).toLocaleString('en-US') + '.' + String(a % 100).padStart(2, '0');
    return n < 0 ? `(${s})` : s;
  }
  const validDate = d => /^\d{4}-\d\d-\d\d$/.test(d || '') && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
  const pad = n => String(n).padStart(2, '0');
  const monthEnd = ym => { const [y, m] = ym.split('-').map(Number); return `${ym}-${pad(new Date(Date.UTC(y, m, 0)).getUTCDate())}`; };
  const addMonths = (ym, k) => { const [y, m] = ym.split('-').map(Number), t = y * 12 + m - 1 + k; return `${Math.floor(t / 12)}-${pad(t % 12 + 1)}`; };
  const fyStart = (date, startMonth) => { const y = +date.slice(0, 4), m = +date.slice(5, 7); return `${m >= startMonth ? y : y - 1}-${pad(startMonth)}`; };
  const isLocked = (date, lockedThrough) => !!lockedThrough && date.slice(0, 7) <= lockedThrough;
  const series = (book, date) => book + pad((+date.slice(0, 4) + 543) % 100) + date.slice(5, 7);
  const jvNo = (book, date, n) => `${series(book, date)}-${String(n).padStart(4, '0')}`;
  const lastNo = (journals, ser) => journals.reduce((m, j) => j.no && j.no.startsWith(ser + '-') ? Math.max(m, +j.no.split('-')[1]) : m, 0);

  // คืนรายการข้อผิดพลาด ว่าง = Post ได้
  function check(j, coa, lockedThrough) {
    const e = [];
    if (!validDate(j.date)) e.push('ใส่วันที่ให้ถูกต้อง');
    else if (isLocked(j.date, lockedThrough)) e.push('งวดของวันที่นี้ล็อกแล้ว ให้ใช้วันที่ในงวดที่ยังเปิด');
    if (!String(j.memo || '').trim()) e.push('ใส่คำอธิบายรายการ');
    let dr = 0, cr = 0;
    j.lines.forEach((l, i) => {
      const n = `บรรทัด ${i + 1}: `;
      if (!coa[l.a]) e.push(n + 'เลือกบัญชีจากผังบัญชี');
      else if (!coa[l.a].on) e.push(n + `บัญชี ${l.a} ปิดใช้งานแล้ว`);
      if (!Number.isSafeInteger(l.dr) || !Number.isSafeInteger(l.cr) || l.dr < 0 || l.cr < 0) e.push(n + 'จำนวนเงินไม่ถูกต้อง');
      else if (!l.dr === !l.cr) e.push(n + 'ใส่เดบิตหรือเครดิตอย่างใดอย่างหนึ่ง');
      dr += l.dr || 0; cr += l.cr || 0;
    });
    if (j.lines.length < 2) e.push('ต้องมีอย่างน้อย 2 บรรทัด');
    if (dr !== cr) e.push(`เดบิตกับเครดิตต่างกัน ${fmt(Math.abs(dr - cr))}`);
    return e;
  }
  const posted = js => js.filter(j => j.status === 'posted');
  // ยอดสุทธิ (เดบิตเป็นบวก) ต่อบัญชี
  function sums(js, keep) {
    const m = {};
    for (const j of posted(js)) if (keep(j)) for (const l of j.lines) m[l.a] = (m[l.a] || 0) + l.dr - l.cr;
    return m;
  }
  function trial(js, coa, from, to, noClosing) {
    const open = sums(js, j => j.date < from), rows = {};
    for (const a in open) if (open[a]) rows[a] = { a, open: open[a], dr: 0, cr: 0 };
    for (const j of posted(js)) if (j.date >= from && j.date <= to && !(noClosing && j.book === 'CL'))
      for (const l of j.lines) { const r = rows[l.a] ||= { a: l.a, open: 0, dr: 0, cr: 0 }; r.dr += l.dr; r.cr += l.cr; }
    const list = Object.values(rows).sort((x, y) => x.a < y.a ? -1 : 1);
    const t = { od: 0, oc: 0, dr: 0, cr: 0, cd: 0, cc: 0 };
    for (const r of list) {
      r.close = r.open + r.dr - r.cr; r.n = coa[r.a]?.n || '';
      t.od += Math.max(r.open, 0); t.oc += Math.max(-r.open, 0); t.dr += r.dr; t.cr += r.cr; t.cd += Math.max(r.close, 0); t.cc += Math.max(-r.close, 0);
    }
    return { rows: list, t };
  }
  const rank = j => ({ OB: 0, RV: 2, CL: 3 })[j.book] ?? 1; // วันเดียวกัน: ยอดยกมาก่อน ปิดบัญชีหลังสุด
  function ledger(js, a, from, to) {
    let bal = sums(js, j => j.date < from)[a] || 0; const open = bal, rows = [];
    for (const j of posted(js).filter(j => j.date >= from && j.date <= to).sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : rank(x) - rank(y) || (x.no < y.no ? -1 : 1)))
      for (const l of j.lines) if (l.a === a) { bal += l.dr - l.cr; rows.push({ id: j.id, no: j.no, date: j.date, memo: l.d || j.memo, dr: l.dr, cr: l.cr, bal }); }
    return { open, rows, close: bal };
  }
  const group = (m, coa, t, sign) => { const rows = Object.keys(m).filter(a => m[a] && coa[a]?.t === t).sort().map(a => ({ a, n: coa[a].n, v: sign * m[a] })); return { rows, sum: rows.reduce((s, r) => s + r.v, 0) }; };
  function income(js, coa, from, to) {
    const m = sums(js, j => j.date >= from && j.date <= to && j.book !== 'CL');
    const R = group(m, coa, 'R', -1), X = group(m, coa, 'X', 1);
    return { R, X, net: R.sum - X.sum };
  }
  function balance(js, coa, to) {
    const m = sums(js, j => j.date <= to), A = group(m, coa, 'A', 1), L = group(m, coa, 'L', -1), E = group(m, coa, 'E', -1);
    const open = group(m, coa, 'R', -1).sum - group(m, coa, 'X', 1).sum;
    return { A, L, E, open, diff: A.sum - L.sum - E.sum - open };
  }
  function closingLines(js, coa, end, re) {
    const m = sums(js, j => j.date <= end), lines = []; let net = 0;
    for (const a of Object.keys(m).sort()) if (m[a] && 'RX'.includes(coa[a]?.t)) { lines.push({ a, d: '', dr: Math.max(-m[a], 0), cr: Math.max(m[a], 0) }); net -= m[a]; }
    if (net) lines.push({ a: re, d: net > 0 ? 'กำไรสุทธิ' : 'ขาดทุนสุทธิ', dr: Math.max(-net, 0), cr: Math.max(net, 0) });
    return lines;
  }
  const reversedBy = (js, id) => js.find(j => j.status === 'posted' && j.reversalOf === id);
  const flip = ls => ls.map(l => ({ a: l.a, d: l.d, dr: l.cr, cr: l.dr, ...(l.p ? { p: l.p } : {}), ...(l.pj ? { pj: l.pj } : {}) }));
  return { TYPES, BOOKS, standardCoa, money, fmt, validDate, monthEnd, addMonths, fyStart, isLocked, series, jvNo, lastNo, check, trial, ledger, income, balance, closingLines, reversedBy, flip };
})();
if (typeof module !== 'undefined') module.exports = Core;
