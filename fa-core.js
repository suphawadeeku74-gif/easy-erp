// สินทรัพย์ถาวร (ค่าเสื่อมเส้นตรงคิดเป็นรายวัน) และรายการประจำ
const Fa = (() => {
  const K = typeof Core !== 'undefined' ? Core : require('./core.js'), B = typeof Buy !== 'undefined' ? Buy : require('./buy-core.js');
  const CATS = { land: ['ที่ดิน', '1510', '', 0], building: ['อาคาร', '1520', '1521', 20], equip: ['อุปกรณ์และเครื่องใช้สำนักงาน', '1530', '1531', 5], computer: ['คอมพิวเตอร์และซอฟต์แวร์', '1530', '1531', 3], vehicle: ['ยานพาหนะ', '1540', '1541', 5] };
  const EXP = '6310', LOSS = '6410', sum = (xs, f) => xs.reduce((s, x) => s + f(x), 0);
  const day = d => Date.parse(d) / 864e5, iso = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const endOf = (start, years) => { const y = +start.slice(0, 4) + years, d = `${y}${start.slice(4)}`; return K.validDate(d) ? d : `${y}-03-01` };
  // ค่าเสื่อมสะสมถึงสิ้นวันที่ date ตามเกณฑ์เส้นตรง (รวมยอดสะสมยกมา)
  function cum(a, date) {
    const open = a.openAccum || 0, dep = a.cost - a.salvage; if (!a.life || dep <= 0) return open;
    const from = open && a.openDate ? iso(day(a.openDate) + 1) : a.start; if (date < from) return open;
    const days = day(endOf(a.start, a.life)) - day(from), n = day(date) - day(from) + 1;
    return days <= 0 || n >= days ? Math.max(dep, open) : open + Math.round((dep - open) * n / days);
  }
  function live(js) { const x = new Set(js.filter(j => j.status === 'posted' && j.reversalOf).map(j => j.reversalOf)); return js.filter(j => j.status === 'posted' && j.fa && !j.reversalOf && !x.has(j.id)) }
  function state(a, js) {
    const L = live(js), posted = sum(L, j => sum(j.fa.rows.filter(r => r.id === a.id), r => r.amt)), out = L.find(j => j.fa.dispose === a.id), used = js.some(j => j.status === 'posted' && j.fa && (j.fa.dispose === a.id || j.fa.rows.some(r => r.id === a.id)));
    const accum = (a.openAccum || 0) + posted;
    return { posted, accum, nbv: a.cost - accum, out, used };
  }
  const lastMonth = js => live(js).filter(j => j.fa.ym && !j.fa.dispose).map(j => j.fa.ym).sort().pop() || '';
  // รายการค่าเสื่อมที่ยังไม่ลงของเดือน ym
  function due(assets, js, ym) {
    const end = K.monthEnd(ym), rows = [];
    for (const a of assets) { const s = state(a, js); if (s.out || a.start > end) continue; const amt = cum(a, end) - s.accum; if (amt) rows.push({ id: a.id, code: a.code, name: a.name, exp: a.exp, acc: a.accum, amt }) }
    return rows;
  }
  const L = (a, dr, cr, d = '') => ({ a, d, dr, cr }), nz = ls => ls.filter(l => l.dr || l.cr);
  function depLines(rows) {
    const m = new Map(); for (const r of rows) { const k = r.exp + '|' + r.acc, v = m.get(k) || { exp: r.exp, acc: r.acc, amt: 0 }; v.amt += r.amt; m.set(k, v) }
    return nz([...m.values()].flatMap(v => [L(v.exp, Math.max(v.amt, 0), Math.max(-v.amt, 0)), L(v.acc, Math.max(-v.amt, 0), Math.max(v.amt, 0))]));
  }
  // จำหน่าย / ตัดออก: คิดค่าเสื่อมถึงวันก่อนจำหน่าย แล้วโอนมูลค่าที่เหลือเป็นขาดทุน
  function disposal(a, js, date) {
    const s = state(a, js), catchUp = cum(a, iso(day(date) - 1)) - s.accum, accum = s.accum + catchUp, nbv = a.cost - accum;
    const lines = nz([L(a.exp || EXP, Math.max(catchUp, 0), Math.max(-catchUp, 0), a.code), ...(a.accum ? [L(a.accum, s.accum, 0, a.code)] : []), L(LOSS, nbv, 0, a.code), L(a.acc, 0, a.cost, a.code)]);
    return { catchUp, accum, nbv, lines, fa: { dispose: a.id, rows: catchUp ? [{ id: a.id, amt: catchUp }] : [] } };
  }
  // เทียบทะเบียนกับ GL
  function check(assets, js) {
    const on = assets.map(a => [a, state(a, js)]).filter(x => !x[1].out), accs = f => [...new Set([...assets.map(f), ...Object.values(CATS).map(c => f({ acc: c[1], accum: c[2] }))].filter(Boolean))];
    const cost = sum(on, x => x[0].cost), accum = sum(on, x => x[1].accum), glCost = -B.bal(js, accs(a => a.acc), '9999'), glAccum = B.bal(js, accs(a => a.accum), '9999');
    return { cost, accum, glCost, glAccum, costDiff: glCost - cost, accumDiff: glAccum - accum };
  }
  // ---------- รายการประจำ ----------
  const recId = (t, ym) => `rc_${t.id}_${ym}`;
  const recDate = (t, ym) => { const end = K.monthEnd(ym); return `${ym}-${String(Math.min(t.day, +end.slice(8))).padStart(2, '0')}` };
  // เดือนที่ถึงกำหนดและยังไม่ได้สร้าง (made = รหัสเอกสารที่มีอยู่แล้ว)
  function recDue(tpls, made, upTo) {
    const out = [];
    for (const t of tpls) for (let ym = t.start, n = 0; ym <= upTo && (!t.end || ym <= t.end) && n < 36; ym = K.addMonths(ym, 1), n++) if (!made.has(recId(t, ym)) && !(t.skip || []).includes(ym)) out.push({ t, ym, id: recId(t, ym), date: recDate(t, ym) });
    return out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.t.name < b.t.name ? -1 : 1);
  }
  return { CATS, EXP, LOSS, endOf, cum, live, state, lastMonth, due, depLines, disposal, check, recId, recDate, recDue };
})();
if (typeof module !== 'undefined') module.exports = Fa;
