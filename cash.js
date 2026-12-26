// ดึงใบเสนอราคา / PO มาตั้งหนี้ และเงินสดย่อย / เงินทดรองจ่าย
// ทุกรายการคือ JV หนึ่งใบที่มีข้อมูลใน j.cash  รายงานคำนวณจาก GL จึงตรงกับงบเสมอ
const PETTY = '1115', ADV = '1155', CASH_ACC = { [PETTY]: 'เงินสดย่อย', [ADV]: 'เงินทดรองจ่าย' };
const cashLive = () => S.js.filter(j => j.status === 'posted' && j.cash && !j.reversalOf && !C.reversedBy(S.js, j.id));
const balOf = (a, asOf = '9999') => S.js.reduce((s, j) => j.status === 'posted' && j.date <= asOf ? s + j.lines.reduce((t, l) => t + (l.a === a ? l.dr - l.cr : 0), 0) : s, 0);
// ยอดต่ำสุดตั้งแต่วันที่ d เป็นต้นไป กันการลงย้อนหลังจนเงินติดลบ
const availOn = (a, d) => Math.min(balOf(a, d), ...S.js.filter(j => j.status === 'posted' && j.date > d).map(j => balOf(a, j.date)));
const advances = () => {
  const xs = cashLive();
  return xs.filter(j => j.cash.op === 'give').map(j => {
    const rs = xs.filter(x => x.cash.adv === j.id), spent = rs.filter(x => x.cash.op === 'clear').reduce((s, x) => s + x.cash.settled, 0), back = rs.filter(x => x.cash.op === 'return').reduce((s, x) => s + x.cash.total, 0);
    return { j, id: j.id, total: j.cash.total, spent, back, out: j.cash.total - spent - back, rs };
  }).sort((a, b) => (b.out > 0) - (a.out > 0) || (a.j.date < b.j.date ? 1 : -1));
};
async function ensureAcc(a) { if (S.coa[a]) { if (!S.coa[a].on) throw fail(`บัญชี ${a} ปิดใช้งานอยู่`); return } const x = { n: CASH_ACC[a], t: 'A', on: true }; await db.doc(base() + '/setup/coa').update({ accounts: { [a]: x } }); S.coa = { ...S.coa, [a]: x } }
async function postCash(book, date, memo, lines, cash) {
  if (!C.validDate(date)) throw fail('ใส่วันที่ให้ถูกต้อง');
  const no = await post({ id: newId(), date, book, memo: memo.slice(0, 300), lines: lines.filter(l => l.dr || l.cr), cash }); toast(`บันทึกแล้ว เลขที่ ${no}`);
}
const ln = (a, dr, cr, d = '') => ({ a, d, dr, cr });
const amt = (v, msg = 'ใส่จำนวนเงินให้ถูกต้อง') => { const n = C.money(v); if (!n || n < 0) throw fail(msg); return n };
const moneyAcc = v => accOpt((a, t) => t === 'A' && /^11[0-3]/.test(a), v);
const payAcc = () => moneyAcc(S.coa['1120']?.on ? '1120' : '1110');
const emps = () => S.vd.filter(isEmp).sort((a, b) => a.name.localeCompare(b.name, 'th'));
const personF = () => `<label>ผู้เบิก (พนักงาน)<select name="vid" id="m-vid" required><option value="">เลือกผู้เบิก</option>${opt(Object.fromEntries(emps().map(p => [p.id, p.name])), '')}</select></label>`;
const person = v => { const p = emps().find(x => x.id === v.vid); if (!p) throw fail('เลือกผู้เบิก'); return p };
const needEmp = () => { if (emps().length) return false; toast('ตั้งค่าพนักงานผู้เบิกก่อน ที่ ตั้งค่า → ผู้ขาย / พนักงาน'); location.hash = 'vendors'; return true };
const dateF = `<label>วันที่<input type="date" name="date" id="m-date" required></label>`;
const askDated = (html, ok, cb) => { ask(html, ok, async v => { needSure(); await cb(v) }); if ($('#m-date')) $('#m-date').value = today() };

// ---------- ช่องค่าใช้จ่าย (ใช้ร่วมกันทั้งเบิกเงินสดย่อยและเคลียร์เงินทดรอง) ----------
const expF = () => `<label>ค่าใช้จ่ายบัญชี<select name="acc" id="m-acc">${accOpt((a, t) => t === 'X' || /^1(16|5)/.test(a), '')}</select></label><label>รายละเอียด<input name="d" id="m-d" required maxlength="200"></label><label>ยอดจ่ายจริง (รวม VAT)<input name="total" id="m-total" inputmode="decimal" required></label>
<details><summary>มีใบกำกับภาษี (ขอคืนภาษีซื้อ)</summary><div style="display:grid;gap:10px"><label>เลือกผู้ขายในระบบ<select id="m-pick">${venOpt('')}</select></label><label>เลขที่ใบกำกับภาษี<input name="taxNo" id="m-no" maxlength="40"></label><label>วันที่ใบกำกับ<input type="date" name="taxDate" id="m-td"></label><label>ชื่อผู้ขาย<input name="ven" id="m-ven" maxlength="150"></label><label>เลขผู้เสียภาษีผู้ขาย<input name="taxId" id="m-tid" maxlength="17"></label><label>สาขา<input name="branch" id="m-br" maxlength="40" value="สำนักงานใหญ่"></label><label>VAT ตามใบ (เว้นว่าง = 7/107 ของยอดจ่าย)<input name="vat" id="m-vat" inputmode="decimal"></label></div></details>`;
function readExp(v) {
  const total = amt(v.total); if (!S.coa[v.acc]) throw fail('เลือกบัญชีค่าใช้จ่าย'); if (!v.d.trim()) throw fail('ใส่รายละเอียด');
  let vat = 0, claims = [];
  if (v.taxNo.trim()) {
    const no = v.taxNo.trim(), taxId = v.taxId.replace(/\D/g, ''), name = v.ven.trim(), auto = Math.round(total * 7 / 107);
    vat = v.vat.trim() ? C.money(v.vat) : auto; if (vat === null || vat <= 0 || Math.abs(vat - auto) > 100) throw fail(`VAT ต่างจากที่คำนวณได้ (${fmt(auto)}) เกิน 1 บาท`);
    if (!name || taxId.length !== 13) throw fail('ใบกำกับภาษีต้องมีชื่อผู้ขายและเลขผู้เสียภาษี 13 หลัก');
    if (!C.validDate(v.taxDate) || v.taxDate > v.date) throw fail('ใส่วันที่ใบกำกับภาษีที่ไม่เกินวันที่บันทึก');
    if (C.addMonths(v.taxDate.slice(0, 7), 6) < v.date.slice(0, 7)) throw fail('ใบกำกับเกิน 6 เดือน ใช้เป็นภาษีซื้อไม่ได้');
    if (S.js.some(j => j.status === 'posted' && !j.reversalOf && !C.reversedBy(S.js, j.id) && (j.buy || j.cash)?.claims?.some(c => c.no === no && (c.ven || j.buy.ven).taxId === taxId))) throw fail('ใบกำกับภาษีใบนี้บันทึกไปแล้ว');
    claims = [{ no, date: v.taxDate, base: total - vat, vat, ven: { id: '', name, taxId, branch: v.branch.trim() } }];
  }
  return { acc: v.acc, d: v.d.trim(), total, vat, claims, lines: [ln(v.acc, total - vat, 0, v.d.trim()), ln('1210', vat, 0, v.taxNo.trim())] };
}

// ---------- เงินสดย่อย ----------
function pettycash() {
  const f = range(), bal = balOf(PETTY), L = S.coa[PETTY] ? C.ledger(S.js, PETTY, f.from, f.to) : { open: 0, rows: [], close: 0 };
  const rows = L.rows.map(r => { const j = S.js.find(x => x.id === r.id); return { j, dr: r.dr, cr: r.cr, bal: r.bal } });
  const counted = S.cnt ? C.money(S.cnt) : null, book = L.close, diff = counted === null ? null : counted - book, sum = k => rows.reduce((s, r) => s + r[k], 0);
  const canVoid = j => j.cash && !j.reversalOf && !C.reversedBy(S.js, j.id) && j.cash.type === 'pc';
  return `<div class="row"><h1>เงินสดย่อย</h1><button data-a="goset" data-to="vendors">ตั้งค่าพนักงาน</button><button data-a="pcback">คืนเงินเข้าธนาคาร</button><button data-a="pcfund">ตั้ง / เติมวงเงิน</button><button class="go" data-a="pcspend">เบิกเงินสดย่อย</button></div>
  <p class="gap mut">คงเหลือในบัญชีวันนี้ <b>${fmt(bal)}</b></p>
  <h2 class="gap">รายงานกระทบยอดเงินสดย่อย</h2><div class="row">${rangeUi()}<label>เงินสดที่นับได้จริง<input id="pc-count" class="n" inputmode="decimal" data-cnt value="${esc(S.cnt || '')}"></label></div>
  ${big([['ยอดยกมา', L.open], ['รับเข้า', sum('dr')], ['จ่ายออก', sum('cr')], ['คงเหลือตามบัญชี', book], ...(diff === null ? [] : [['เงินสดนับได้', counted], ['ผลต่าง (ขาด/เกิน)', diff ? fmt(diff) : 'ตรงกัน', diff]])])}
  ${rows.length ? `<div class="scroll gap"><table class="wide"><thead><tr><th>วันที่<th>เลขที่<th>รายการ<th class="n">รับเข้า<th class="n">จ่ายออก<th class="n">คงเหลือ<th></tr></thead><tbody>${rows.map(r => `<tr><td>${thDate(r.j.date)}<td>${jl(r.j.id, r.j.no)}<td>${esc(r.j.memo)}<td class="n">${fmt(r.dr)}<td class="n">${fmt(r.cr)}<td class="n">${fmt(r.bal)}<td>${canVoid(r.j) ? `<button data-a="cashvoid" data-id="${esc(r.j.id)}">ยกเลิก</button>` : ''}</tr>`).join('')}</tbody></table></div>` : '<p class="gap mut">ยังไม่มีรายการในช่วงนี้ เริ่มจากตั้งวงเงินสดย่อย</p>'}
  ${diff ? '<p class="gap bad">ยอดนับไม่ตรงกับบัญชี ตรวจใบเบิกที่ยังไม่ได้บันทึกก่อน ถ้าขาดหรือเกินจริงให้ลง JV ปรับปรุง</p>' : ''}${signs('')}`;
}

// ---------- เงินทดรองจ่าย ----------
function advance() {
  const A1 = advances(), out = A1.reduce((s, a) => s + a.out, 0), gl = balOf(ADV), diff = gl - out;
  const act = a => (a.out > 0 ? `<button data-a="advclear" data-id="${esc(a.id)}">เคลียร์</button> <button data-a="advback" data-id="${esc(a.id)}">คืนเงิน</button> ` : '') + (a.rs.length ? '' : `<button data-a="cashvoid" data-id="${esc(a.id)}">ยกเลิก</button>`);
  return `<div class="row"><h1>เงินทดรองจ่าย</h1><button data-a="goset" data-to="vendors">ตั้งค่าพนักงาน</button><button class="go" data-a="advgive">เบิกเงินทดรองจ่าย</button></div>
  <h2 class="gap">รายงานกระทบยอดเงินทดรองจ่าย</h2>${big([['คงค้างตามใบเบิก', out], [`บัญชี ${ADV} ใน GL`, gl], ['ผลต่าง', diff ? fmt(diff) : 'ตรงกัน', diff]])}
  ${A1.length ? `<div class="scroll gap"><table class="wide"><thead><tr><th>วันที่<th>เลขที่<th>ผู้เบิก<th>วัตถุประสงค์<th class="n">ยอดเบิก<th class="n">ค่าใช้จ่าย<th class="n">คืนเงิน<th class="n">คงค้าง<th></tr></thead><tbody>${A1.map(a => `<tr><td>${thDate(a.j.date)}<td>${jl(a.j.id, a.j.no)}<td>${esc(a.j.cash.person)}<td>${esc(a.j.cash.what)}<td class="n">${fmt(a.total)}<td class="n">${fmt(a.spent)}<td class="n">${fmt(a.back)}<td class="n">${fmt(a.out)}<td>${act(a)}</tr>`).join('')}</tbody></table></div>` : '<p class="gap mut">ยังไม่มีการเบิก</p>'}
  ${A1.some(a => a.rs.length) ? `<h2 class="gap">รายการเคลียร์และคืนเงิน</h2><div class="scroll"><table><thead><tr><th>วันที่<th>เลขที่<th>รายการ<th class="n">จำนวนเงิน<th></tr></thead><tbody>${A1.flatMap(a => a.rs).map(x => `<tr><td>${thDate(x.date)}<td>${jl(x.id, x.no)}<td>${esc(x.memo)}<td class="n">${fmt(x.cash.total)}<td><button data-a="cashvoid" data-id="${esc(x.id)}">ยกเลิก</button></tr>`).join('')}</tbody></table></div>` : ''}
  ${diff ? `<p class="gap bad">มี JV ที่ลงบัญชี ${ADV} โดยไม่มีใบเบิก ตรวจที่แยกประเภท</p>` : ''}${signs('')}`;
}

// ---------- ดึงเอกสารมาตั้งหนี้ ----------
const pickDoc = (title, note, list, empty, cb) => list.length ? ask(`<h2>${title}</h2><p>${note}</p><label>เอกสาร<select name="id" id="m-doc">${list.map(([id, t]) => `<option value="${esc(id)}">${esc(t)}</option>`).join('')}</select></label>`, 'ดึงข้อมูล', async v => cb(v.id)) : toast(empty);
const billable = p => { const s = Y.po(p, S.js); return p.kind === 'service' ? (s.baseLeft > 0 ? 'bill' : '') : s.open.length ? 'bill' : s.full ? '' : 'recv' };

Object.assign(A, {
  pullqt: () => pickDoc('ดึงใบเสนอราคามาตั้งหนี้', 'ระบบคัดลอกลูกค้าและรายการเป็นใบแจ้งหนี้ใหม่ ตรวจแล้วกดออกใบแจ้งหนี้',
    S.sl.filter(q => q.type === 'QT' && q.state !== 'no' && !billed(q).length).sort((a, b) => a.no < b.no ? 1 : -1).map(q => [q.id, `${q.no}  ${q.cust.name}  ${fmt(q.total)}`]), 'ไม่มีใบเสนอราคาที่รอตั้งหนี้', id => A.qtiv({ dataset: { id } })),
  pullpo: () => pickDoc('ดึง PO มาตั้งหนี้', 'PO ที่เป็นสินค้าต้องรับสินค้าก่อน จึงจะตั้งหนี้ได้',
    S.pu.filter(p => p.type === 'PO' && p.state === 'yes' && billable(p)).map(p => [p.id, `${p.no}  ${p.ven.name}  ${fmt(p.total)}  (${billable(p) === 'bill' ? 'พร้อมตั้งหนี้' : 'ต้องรับสินค้าก่อน'})`]), 'ไม่มี PO ที่รอตั้งหนี้ ต้องเป็น PO ที่อนุมัติแล้ว', id => A[billable(preq('PO', id)) === 'bill' ? 'mkpi' : 'mkgr']({ dataset: { id } })),
  pcfund: () => askDated(`<h2>ตั้ง / เติมวงเงินสดย่อย</h2>${dateF}<label>จ่ายจาก<select name="from" id="m-from">${payAcc()}</select></label><label>จำนวนเงิน<input name="total" id="m-total" inputmode="decimal" required></label>`, 'บันทึก', async v => {
    const n = amt(v.total); await ensureAcc(PETTY); await postCash('PC', v.date, 'เติมเงินสดย่อย', [ln(PETTY, n, 0), ln(v.from, 0, n)], { type: 'pc', op: 'fund', total: n }) }),
  pcback: () => askDated(`<h2>คืนเงินสดย่อยเข้าธนาคาร</h2>${dateF}<label>เข้าบัญชี<select name="to" id="m-to">${payAcc()}</select></label><label>จำนวนเงิน<input name="total" id="m-total" inputmode="decimal" required></label>`, 'บันทึก', async v => {
    const n = amt(v.total); if (n > availOn(PETTY, v.date)) throw fail('เงินสดย่อยคงเหลือไม่พอ'); await postCash('PC', v.date, 'คืนเงินสดย่อย', [ln(v.to, n, 0), ln(PETTY, 0, n)], { type: 'pc', op: 'back', total: n }) }),
  pcspend: () => needEmp() || askDated(`<h2>เบิกเงินสดย่อย</h2>${dateF}${personF()}${expF()}`, 'บันทึกการเบิก', async v => {
    const p = person(v), x = readExp(v); if (x.total > availOn(PETTY, v.date)) throw fail(`เงินสดย่อยคงเหลือไม่พอ ณ วันที่นั้น (${fmt(availOn(PETTY, v.date))})`);
    await postCash('PC', v.date, `${x.d} (ผู้เบิก ${p.name})`, [...x.lines, ln(PETTY, 0, x.total)], { type: 'pc', op: 'spend', vid: p.id, person: p.name, total: x.total, claims: x.claims }) }),
  advgive: () => needEmp() || askDated(`<h2>เบิกเงินทดรองจ่าย</h2>${dateF}${personF()}<label>วัตถุประสงค์<input name="what" id="m-what" required maxlength="200"></label><label>จ่ายจาก<select name="from" id="m-from">${payAcc()}</select></label><label>จำนวนเงิน<input name="total" id="m-total" inputmode="decimal" required></label>`, 'บันทึกการเบิก', async v => {
    const p = person(v), n = amt(v.total), what = v.what.trim(); if (!what) throw fail('ใส่วัตถุประสงค์'); if (v.from === PETTY && n > availOn(PETTY, v.date)) throw fail('เงินสดย่อยคงเหลือไม่พอ');
    await ensureAcc(ADV); await postCash('AD', v.date, `ทดรองจ่าย ${what} (${p.name})`, [ln(ADV, n, 0, p.name), ln(v.from, 0, n)], { type: 'adv', op: 'give', vid: p.id, person: p.name, what, total: n }) }),
  advclear: e => { const id = e.dataset.id, a = advances().find(x => x.id === id); askDated(`<h2>เคลียร์ ${esc(a.j.no)}</h2><p>${esc(a.j.cash.person)} คงค้าง ${fmt(a.out)} บันทึกทีละใบเสร็จ</p>${dateF}${expF()}<label>ถ้าใช้เกินยอดคงค้าง จ่ายส่วนเกินจาก<select name="from" id="m-from">${payAcc()}</select></label>`, 'บันทึก', async v => {
    const now = advances().find(x => x.id === id); if (!now?.out) throw fail('ใบเบิกนี้เคลียร์ครบแล้ว'); if (v.date < now.j.date) throw fail('วันที่ต้องไม่ก่อนวันที่เบิก');
    const x = readExp(v), settled = Math.min(x.total, now.out);
    await postCash('AD', v.date, `เคลียร์ ${now.j.no}: ${x.d}`, [...x.lines, ln(ADV, 0, settled, now.j.no), ln(v.from, 0, x.total - settled)], { type: 'adv', op: 'clear', vid: now.j.cash.vid || '', adv: id, total: x.total, settled, person: now.j.cash.person, claims: x.claims }) }) },
  advback: e => { const id = e.dataset.id, a = advances().find(x => x.id === id); askDated(`<h2>คืนเงิน ${esc(a.j.no)}</h2><p>${esc(a.j.cash.person)} คงค้าง ${fmt(a.out)}</p>${dateF}<label>รับคืนเข้าบัญชี<select name="to" id="m-to">${payAcc()}</select></label><label>จำนวนเงิน<input name="total" id="m-total" inputmode="decimal" required value="${fmt(a.out)}"></label>`, 'บันทึก', async v => {
    const now = advances().find(x => x.id === id), n = amt(v.total); if (!now || n > now.out) throw fail('คืนได้ไม่เกินยอดคงค้าง'); if (v.date < now.j.date) throw fail('วันที่ต้องไม่ก่อนวันที่เบิก');
    await postCash('AD', v.date, `คืนเงินทดรอง ${now.j.no} (${now.j.cash.person})`, [ln(v.to, n, 0), ln(ADV, 0, n, now.j.no)], { type: 'adv', op: 'return', vid: now.j.cash.vid || '', adv: id, total: n, person: now.j.cash.person }) }) },
  cashvoid: e => { const j = S.js.find(x => x.id === e.dataset.id);
    if (C.isLocked(j.date, co().lockedThrough)) return toast('งวดของเอกสารนี้ล็อกแล้ว');
    const check = () => { if (cashLive().some(x => x.cash.adv === j.id)) throw fail('ยกเลิกรายการเคลียร์และคืนเงินของใบเบิกนี้ก่อน'); const d = j.lines.reduce((s, l) => s + (l.a === PETTY ? l.dr - l.cr : 0), 0); if (d > 0 && d > availOn(PETTY, j.date)) throw fail('ยกเลิกไม่ได้ เงินสดย่อยจะติดลบ') };
    ask(`<h2>ยกเลิก ${esc(j.no)}?</h2><p>รายการบัญชีถูกกลับทั้งใบ เลขที่ยังอยู่ในระบบ</p>`, 'ยกเลิกเอกสาร', async () => { check(); await post({ id: newId(), date: j.date, book: 'RV', memo: `ยกเลิก ${j.no}`, lines: C.flip(j.lines), reversalOf: j.id }); toast('ยกเลิกแล้ว') }) },
});
// ---------- รายงานเจ้าหนี้ / เงินสดย่อย / เงินทดรองจ่าย แยกตามผู้ขายหรือเดือน ----------
const PRT = { ap: 'เจ้าหนี้', pc: 'เงินสดย่อย', adv: 'เงินทดรองจ่าย' }, PRB = { ven: 'ผู้ขาย / ผู้เบิก', month: 'เดือน' };
function payEvents(type) {
  const out = [], push = (j, id, name, add, less, vat = 0) => { const p = id ? ven(id) : emps().find(x => x.name === name); out.push({ key: p?.id || id || 'n:' + name, name: p?.name || name, date: j.date, id: j.id, no: j.no, memo: j.memo, add, less, vat }) };
  if (type === 'ap') {
    const bills = new Map(Y.live(S.js, ['PI', 'OI']).map(j => [j.id, j]));
    for (const j of bills.values()) push(j, j.buy.ven.id, j.buy.ven.name, j.buy.total, 0);
    for (const j of Y.live(S.js, ['PV', 'VC'])) for (const [bill, n] of j.book === 'PV' ? j.buy.alloc.map(a => [a.bill, a.pay]) : [[j.buy.bill, j.buy.total]]) { const b = bills.get(bill); if (b) push(j, b.buy.ven.id, b.buy.ven.name, 0, n) }
  } else for (const j of cashLive()) {
    const c = j.cash; if (c.type !== type) continue;
    if (type === 'pc') { if (c.op === 'spend') push(j, c.vid, c.person, c.total, 0, (c.claims || []).reduce((s, x) => s + x.vat, 0)) }
    else push(j, c.vid, c.person, c.op === 'give' ? c.total : 0, c.op === 'clear' ? c.settled : c.op === 'return' ? c.total : 0);
  }
  return out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.no < b.no ? -1 : 1);
}
function payreport() {
  const f = range(), type = S.prt || 'ap', by = S.prb || 'ven', all = payEvents(type);
  const names = Object.fromEntries(all.map(e => [e.key, e.name]).sort((a, b) => a[1].localeCompare(b[1], 'th'))), who = names[S.prw] ? S.prw : '';
  const ev = all.filter(e => (!who || e.key === who) && e.date <= f.to), inR = ev.filter(e => e.date >= f.from), sum = (xs, k) => xs.reduce((s, e) => s + e[k], 0);
  const open = xs => xs.filter(e => e.date < f.from).reduce((s, e) => s + e.add - e.less, 0);
  let rows;
  if (by === 'ven') rows = [...new Set(ev.map(e => e.key))].map(k => { const xs = ev.filter(e => e.key === k), r = xs.filter(e => e.date >= f.from); return { n: names[k], open: open(xs), add: sum(r, 'add'), less: sum(r, 'less'), vat: sum(r, 'vat'), count: r.length } }).sort((a, b) => a.n.localeCompare(b.n, 'th'));
  else { let carry = open(ev); rows = [...new Set(inR.map(e => e.date.slice(0, 7)))].map(m => { const r = inR.filter(e => e.date.startsWith(m)), x = { n: thMonth(m), open: carry, add: sum(r, 'add'), less: sum(r, 'less'), vat: sum(r, 'vat'), count: r.length }; carry += x.add - x.less; return x }) }
  const pc = type === 'pc'; rows = rows.filter(r => pc ? r.count : r.open || r.add || r.less);
  for (const r of rows) r.close = r.open + r.add - r.less;
  const cols = pc ? [['count', 'จำนวนใบ'], ['add', 'ยอดเบิก'], ['vat', 'ภาษีซื้อในยอด']] : [['open', 'ยอดยกมา'], ['add', type === 'ap' ? 'ตั้งหนี้' : 'เบิก'], ['less', type === 'ap' ? 'จ่าย / ลดหนี้' : 'เคลียร์ / คืน'], ['close', 'คงค้าง']];
  const cell = (k, v) => `<td class="n">${k === 'count' ? v : fmt(v)}`;
  const total = k => k === 'open' && by === 'month' ? rows[0]?.open || 0 : k === 'close' && by === 'month' ? rows.at(-1)?.close || 0 : sum(rows, k);
  return `<h1>รายงาน${PRT[type]} แยกตาม${PRB[by]}</h1><div class="row gap"><label>รายงาน<select id="prt">${opt(PRT, type)}</select></label><label>แยกตาม<select id="prb">${opt(PRB, by)}</select></label><label>ผู้ขาย / ผู้เบิก<select id="prw"><option value="">ทั้งหมด</option>${opt(names, who)}</select></label>${rangeUi()}</div>
  ${rows.length ? `<div class="scroll gap"><table class="wide"><thead><tr><th>${PRB[by]}${cols.map(c => `<th class="n">${c[1]}`).join('')}</tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.n)}${cols.map(c => cell(c[0], r[c[0]])).join('')}</tr>`).join('')}</tbody><tfoot><tr><td>รวม${cols.map(c => cell(c[0], total(c[0]))).join('')}</tr></tfoot></table></div>` : '<p class="gap mut">ไม่มีรายการในช่วงนี้</p>'}
  ${inR.length ? `<h2 class="gap">รายการ</h2><div class="scroll"><table class="wide"><thead><tr><th>วันที่<th>เลขที่<th>ผู้ขาย / ผู้เบิก<th>คำอธิบาย<th class="n">${pc ? 'ยอดเบิก' : 'เพิ่ม'}${pc ? '' : '<th class="n">ลด'}</tr></thead><tbody>${inR.map(e => `<tr><td>${thDate(e.date)}<td>${jl(e.id, e.no)}<td>${esc(e.name)}<td>${esc(e.memo)}<td class="n">${fmt(e.add)}${pc ? '' : `<td class="n">${fmt(e.less)}`}</tr>`).join('')}</tbody></table></div>` : ''}`;
}
document.addEventListener('change', e => {
  const t = e.target;
  if (['prt', 'prb', 'prw'].includes(t.id)) { S[t.id] = t.value; t.blur(); draw() }
  if (t.id === 'm-pick') { const p = ven(t.value); if (p) { $('#m-ven').value = p.name; $('#m-tid').value = p.taxId; $('#m-br').value = p.branch || '' } }
});
document.addEventListener('change', e => { if (e.target.dataset.cnt !== undefined) { S.cnt = e.target.value.trim(); draw() } });
