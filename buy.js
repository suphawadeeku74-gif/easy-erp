// หน้าจอฝั่งซื้อ เจ้าหนี้ ภาษีซื้อ ภ.พ.30 และหัก ณ ที่จ่าย
const Y = Buy, K = Stock, ven = id => S.vd.find(p => p.id === id), snapVen = p => ({ ...snapCust(p), tp: p.tp || '53' });
const bl = (id, t) => `<a href="#buy" data-a="bdoc" data-id="${esc(id)}">${esc(t)}</a>`;
const VK = { out: 'ภายนอก (เจ้าหนี้)', emp: 'ภายใน (พนักงาน)' }, isEmp = p => p.kind === 'emp';
const venOpt = v => `<option value="">เลือกผู้ขาย</option>` + opt(Object.fromEntries(S.vd.filter(p => !isEmp(p)).sort((a, b) => a.name.localeCompare(b.name, 'th')).map(p => [p.id, p.name])), v);
const accOpt = (f, v) => opt(Object.fromEntries(Object.keys(S.coa).sort().filter(a => S.coa[a].on && f(a, S.coa[a].t)).map(a => [a, label(a)])), v);
const BN = { PR: 'ใบขอซื้อ', PO: 'ใบสั่งซื้อ', GR: 'ใบรับสินค้า', PI: 'Purchase Invoice', OI: 'Other Invoice', PV: 'ใบสำคัญจ่าย', VC: 'ใบลดหนี้ผู้ขาย', VT: 'รับใบกำกับภาษีซื้อ' };
const PS = { wait: 'รออนุมัติ', yes: 'อนุมัติแล้ว', no: 'ไม่อนุมัติ', closed: 'ปิดแล้ว' }, MODES_IN = { ex: 'ราคายังไม่รวม VAT', in: 'ราคารวม VAT แล้ว', no: 'ไม่มี VAT หรือขอคืนไม่ได้' };
const puRef = id => db.doc(`${base()}/purchases/${id}`), preq = (t, id) => S.pu.find(d => d.type === t && d.id === id);
const poSt = p => { if (p.state !== 'yes') return PS[p.state]; const s = Y.po(p, S.js); return p.kind === 'service' ? (s.baseLeft <= 0 ? 'ตั้งหนี้ครบ' : 'อนุมัติแล้ว') : s.full ? (s.open.length ? 'รับครบ รอใบแจ้งหนี้' : 'รับครบ ตั้งหนี้แล้ว') : s.got ? 'รับบางส่วน' : 'รอรับของ' };
const prSt = p => S.pu.some(o => o.type === 'PO' && o.pr === p.id) ? 'ออก PO แล้ว' : PS[p.state];

// ---------- รายการเอกสาร ----------
function buy() {
  if (S.pd) return ({ PR: orderForm, PO: orderForm, GR: grForm, PI: piForm, OI: oiForm, PV: pvForm })[S.pd.t]();
  if (S.bd) { const v = buyDoc(); if (v) return v; S.bd = null }
  const t = today(), bs = new Map(Y.bills(S.js).map(b => [b.id, b])), rows = [];
  for (const d of S.pu) if (!S.js.some(j => j.id === d.id)) rows.push({ id: d.id, k: d.type, date: d.date, no: d.no || 'ร่าง', ref: d.ref, name: d.ven?.name || d.by || '', total: d.total, st: d.type === 'PO' ? poSt(d) : d.type === 'PR' ? prSt(d) : 'รออนุมัติ', wait: !d.no || d.state === 'wait' });
  for (const j of S.js) if (j.buy && j.status === 'posted' && !j.reversalOf) { const b = bs.get(j.id), x = C.reversedBy(S.js, j.id); rows.push({ id: j.id, k: j.book, date: j.date, no: j.no, ref: j.buy.ref, name: j.buy.ven.name, total: j.buy.total, st: x ? 'ยกเลิก' : b ? (b.bal ? `${b.due < t ? 'เกินกำหนด ' : ''}ค้าง ${fmt(b.bal)}` : 'จ่ายครบ') : '', bad: b?.bal && b.due < t && !x }) }
  const q = S.bq.trim().toLowerCase(), list = rows.filter(r => (!S.bty || (S.bty === 'wait' ? r.wait : r.k === S.bty)) && (!q || [r.no, r.ref, r.name].join(' ').toLowerCase().includes(q))).sort((a, b) => (b.wait || 0) - (a.wait || 0) || (a.date < b.date ? 1 : a.date > b.date ? -1 : a.no < b.no ? 1 : -1)), lim = S.more || 200;
  return `<div class="row"><h1>เอกสารซื้อ</h1><button data-a="bnew" data-t="PR">เพิ่มใบขอซื้อ</button><button data-a="bnew" data-t="PO">เพิ่มใบสั่งซื้อ</button><button data-a="pullpo">ดึง PO มาตั้งหนี้</button><button class="go" data-a="bnew" data-t="OI">เพิ่ม Other Invoice</button></div>
  <div class="row gap"><label class="w">ค้นหาเลขที่ เลขที่ของผู้ขาย หรือชื่อ<input id="bq" type="search" value="${esc(S.bq)}"></label><label>แสดง<select id="bty"><option value="">ทั้งหมด</option>${opt({ wait: 'รออนุมัติ', ...BN }, S.bty)}</select></label></div>
  <div id="blist">${list.length ? `<div class="scroll gap"><table class="wide"><thead><tr><th>วันที่<th>เอกสาร<th>เลขที่<th>เลขที่ผู้ขาย<th>ผู้ขาย<th class="n">ยอดรวม<th>สถานะ</tr></thead><tbody>${list.slice(0, lim).map(r => `<tr><td>${thDate(r.date)}<td>${BN[r.k]}<td>${bl(r.id, r.no)}<td>${esc(r.ref) || '-'}<td>${esc(r.name)}<td class="n">${fmt(r.total)}<td class="${r.bad ? 'bad' : ''}">${r.wait ? `<span class="tag d">${esc(r.st)}</span>` : esc(r.st)}</tr>`).join('')}</tbody></table></div>${list.length > lim ? `<button class="gap" data-a="more">แสดงเพิ่ม (เหลือ ${list.length - lim})</button>` : ''}` : `<p class="gap mut">${rows.length ? 'ไม่พบเอกสารที่ค้นหา' : 'ซื้อของ: เริ่มจากใบขอซื้อหรือใบสั่งซื้อ ส่วนค่าเช่า ค่าน้ำไฟ และค่าบริการที่ไม่มี PO ใช้ Other Invoice'}</p>`}</div>`;
}

// ---------- ฟอร์ม ----------
const taxF = { taxNo: '', taxDate: '' };
const newPd = t => ({ t, id: newId(), ven: '', date: today(), days: '30', by: '', kind: 'goods', mode: vatCo() ? 'ex' : 'no', acc: '1160', ap: '2120', disc: '', note: '', ref: '', got: '0', vat: '', ...taxF, pr: '', items: t === 'OI' ? [{ a: '', d: '', m: '' }] : [item0()] });
const loadOrder = d => ({ ...newPd(d.type), t: d.type, id: d.id, no: d.no, ven: d.ven?.id || '', date: d.date, days: String(d.due ? V.days(d.date, d.due) : 30), by: d.by || '', kind: d.kind || 'goods', mode: d.mode || 'ex', acc: d.acc || '1160', disc: d.disc ? fmt(d.disc) : '', note: d.note || '', pr: d.pr || '', items: d.items.map(i => ({ d: i.d, q: V.qtyFmt(i.q), u: i.u, p: i.p ? fmt(i.p) : '' })) });
const venRow = (extra = '') => `<label class="w">ผู้ขาย<select data-b="ven" id="b-ven">${venOpt(S.pd.ven)}</select></label><button data-a="goset" data-to="vendors">ตั้งค่าผู้ขาย</button><label>วันที่<input type="date" data-b="date" id="b-date" value="${esc(S.pd.date)}"></label>${extra}`;
const F = (k, t, c = '', x = '') => `<label${c ? ` class="${c}"` : ''}>${t}<input data-b="${k}" id="b-${k}" value="${esc(S.pd[k])}" ${x}></label>`, money = 'inputmode="decimal" class="n"';
const shell = (h, body, foot) => `<div id="pf"><div class="row"><h1>${h}</h1><button data-a="bclose">ปิด</button></div>${body}<div class="bal" id="btot" aria-live="polite"></div><div id="errs"></div><div class="row gap">${foot}</div></div>`;

function orderForm() {
  const s = S.pd, pr = s.t === 'PR';
  return shell(s.no ? `แก้ไข ${esc(s.no)}` : pr ? 'ใบขอซื้อใหม่' : 'ใบสั่งซื้อใหม่', `<div class="row gap">${pr ? `<label class="w">ผู้ขอซื้อ (พนักงาน)<select data-b="by" id="b-by"><option value="">เลือกผู้ขอซื้อ</option>${[...new Set([...emps().map(p => p.name), ...(S.pd.by ? [S.pd.by] : [])])].map(n => `<option${n === S.pd.by ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label><button data-a="goset" data-to="vendors">ตั้งค่าพนักงาน</button>` + `<label>วันที่<input type="date" data-b="date" id="b-date" value="${esc(s.date)}"></label>` : venRow(F('days', 'เครดิต (วัน)', '', 'inputmode="numeric"'))}</div>
  ${pr ? '' : `<div class="row gap"><label>ซื้ออะไร<select data-b="kind" id="b-kind">${opt({ goods: 'สินค้า / สิ่งของ', service: 'บริการ' }, s.kind)}</select></label><label class="w">ราคาและ VAT<select data-b="mode" id="b-mode"${vatCo() ? '' : ' disabled'}>${opt(MODES_IN, s.mode)}</select></label><label class="w">ลงบัญชี<select data-b="acc" id="b-acc">${accOpt((a, t) => 'AX'.includes(t), s.acc)}</select></label></div>`}
  <div class="it h"><span>รายการ</span><span class="n">จำนวน</span><span>หน่วย</span><span class="n">${pr ? 'ราคาประมาณ' : 'ราคาต่อหน่วย'}</span><span class="n">จำนวนเงิน</span><span></span></div><div id="its"></div>${prodList()}<button data-a="badd">เพิ่มรายการ</button>
  <div class="row gap">${F('note', pr ? 'เหตุผลที่ขอซื้อ' : 'หมายเหตุ', 'w', 'maxlength="300"')}${pr ? '' : F('disc', 'ส่วนลดท้ายบิล', '', money)}</div>`, `<button class="go" data-a="bsave">บันทึกรออนุมัติ</button>`);
}
function readOrder() {
  const s = S.pd, pr = s.t === 'PR', e = [], p = ven(s.ven); if (!pr && !p) e.push('เลือกผู้ขาย'); if (pr && !s.by.trim()) e.push('เลือกผู้ขอซื้อ'); if (!C.validDate(s.date)) e.push('ใส่วันที่ให้ถูกต้อง'); if (!pr && !/^\d{1,3}$/.test(s.days.trim())) e.push('จำนวนวันต้องเป็นตัวเลข 0-999');
  const items = s.items.filter(i => i.d.trim() || i.p).map((i, n) => { const q = V.qty(i.q), m = C.money(i.p); if (!i.d.trim()) e.push(`รายการ ${n + 1}: ใส่ชื่อ`); if (!q) e.push(`รายการ ${n + 1}: จำนวนไม่ถูกต้อง`); if (m === null) e.push(`รายการ ${n + 1}: ราคาไม่ถูกต้อง`); return { ...withK(i), d: i.d.trim(), q: q || 0, u: i.u.trim(), p: m || 0, amt: V.amount(q || 0, m || 0) } });
  if (!items.length) e.push('ใส่อย่างน้อย 1 รายการ'); const disc = pr ? 0 : C.money(s.disc); if (disc === null) e.push('ส่วนลดไม่ถูกต้อง');
  const t = V.calc(items, disc || 0, pr ? 'no' : s.mode); if (!pr && items.length && t.total <= 0) e.push('ยอดรวมต้องมากกว่า 0');
  const d = { type: s.t, date: s.date, items, base: t.base, vat: t.vat, total: t.total, note: s.note.trim(), state: 'wait' };
  return { e, d: pr ? { ...d, by: s.by.trim() } : { ...d, ven: p ? snapVen(p) : null, due: C.validDate(s.date) ? V.addDays(s.date, +s.days || 0) : s.date, kind: s.kind, mode: s.mode, acc: s.acc, disc: disc || 0, pr: s.pr } };
}

function grForm() {
  const s = S.pd, p = preq('PO', s.po), st = Y.po(p, S.js);
  return shell(`รับสินค้าตาม ${esc(p.no)}`, `<div class="row gap"><label>วันที่รับ<input type="date" data-b="date" id="b-date" value="${esc(s.date)}"></label>${F('ref', 'เลขที่ใบส่งของ', 'w', 'maxlength="60"')}</div><div class="scroll gap"><table><thead><tr><th>รายการ<th class="n">สั่ง<th class="n">รับแล้ว<th class="n">ค้างรับ<th class="n">รับครั้งนี้</tr></thead><tbody>${st.lines.map(l => `<tr><td>${esc(l.d)}<td class="n">${V.qtyFmt(l.q)} ${esc(l.u)}<td class="n">${V.qtyFmt(l.got)}<td class="n">${V.qtyFmt(l.left)}<td class="n"><input class="n" style="width:110px" inputmode="decimal" data-q="${l.i}" id="g${l.i}" aria-label="รับ ${esc(l.d)}" value="${esc(s.qs[l.i])}"></tr>`).join('')}</tbody></table></div>`, `<button class="go" data-a="bpost">บันทึกรับสินค้า</button>`);
}
function readGr() {
  const s = S.pd, p = preq('PO', s.po), e = [], items = []; if (!C.validDate(s.date)) e.push('ใส่วันที่ให้ถูกต้อง'); if (s.date < p.date) e.push('วันที่รับก่อนวันที่ PO');
  for (const l of Y.po(p, S.js).lines) { const v = String(s.qs[l.i] ?? '').trim(), q = v === '' ? 0 : V.qty(v); if (q === null) e.push(`${l.d}: จำนวนไม่ถูกต้อง`); else if (q > l.left) e.push(`${l.d}: รับเกินค้างรับ ${V.qtyFmt(l.left)}`); else if (q) items.push({ i: l.i, ...(l.k ? { k: l.k } : {}), d: l.d, u: l.u, q, amt: Y.grAmt(l, q) }) }
  if (!items.length && !e.length) e.push('ใส่จำนวนที่รับอย่างน้อย 1 รายการ'); const total = items.reduce((t, i) => t + i.amt, 0); if (items.length && !total) e.push('มูลค่าที่รับเป็น 0');
  const b = { ven: p.ven, po: p.id, poNo: p.no, acc: p.acc, ref: s.ref.trim(), items, total, co: seller() };
  return { e, j: { id: s.id, date: s.date, book: 'GR', memo: `รับสินค้าตาม ${p.no} ${p.ven.name}`, lines: Y.grLines(b), buy: b } };
}

const pjUi = s => S.dm?.length ? `<div class="row gap"><label class="w">แผนก / โครงการ<select data-b="pj" id="b-pj">${dimOpts(s.pj)}</select></label></div>` : '';
const taxUi = s => s.mode === 'no' ? '' : `<div class="row gap"><label class="w">ใบกำกับภาษี<select data-b="got" id="b-got">${opt({ 1: 'ได้รับแล้ว ใช้เป็นภาษีซื้อเดือนนี้', 0: 'ยังไม่ได้รับ พักไว้ก่อน' }, s.got)}</select></label>${s.got === '1' ? F('taxNo', 'เลขที่ใบกำกับภาษี', '', 'maxlength="40"') + `<label>วันที่ใบกำกับภาษี<input type="date" data-b="taxDate" id="b-taxDate" value="${esc(s.taxDate)}"></label>` : ''}</div>`;
const readTax = (s, e, base, vat) => { if (!vat || s.got !== '1') return {}; const t = { no: s.taxNo.trim(), date: s.taxDate }, x = Y.checkTax(t, s.date, s.ven, S.js, ven(s.ven)?.taxId); if (x) e.push(x); return { claims: [{ ...t, base, vat }] } };
const dupRef = (s, e) => { const r = s.ref.trim(); if (!r) e.push('ใส่เลขที่ใบแจ้งหนี้ของผู้ขาย'); else if (Y.live(S.js, ['PI', 'OI']).some(j => j.buy.ven.id === s.ven && j.buy.ref === r)) e.push(`ใบแจ้งหนี้ ${r} ของผู้ขายรายนี้ตั้งหนี้ไปแล้ว`); return r };
const commonBill = (s, e) => { if (!C.validDate(s.date)) e.push('ใส่วันที่ให้ถูกต้อง'); if (!/^\d{1,3}$/.test(s.days.trim())) e.push('จำนวนวันต้องเป็นตัวเลข 0-999'); return C.validDate(s.date) ? V.addDays(s.date, +s.days || 0) : s.date };

function piForm() {
  const s = S.pd, p = preq('PO', s.po), st = Y.po(p, S.js), g = p.kind !== 'service';
  return shell(`Purchase Invoice จาก ${esc(p.no)}`, `<p>${esc(p.ven.name)}</p><div class="row gap">${F('ref', 'เลขที่ใบแจ้งหนี้ผู้ขาย', 'w', 'maxlength="60"')}<label>วันที่<input type="date" data-b="date" id="b-date" value="${esc(s.date)}"></label>${F('days', 'เครดิต (วัน)', '', 'inputmode="numeric"')}</div>
  ${g ? `<h2 class="gap">ใบรับสินค้าที่อยู่ในใบแจ้งหนี้นี้</h2>${st.open.map(x => `<label class="ck"><input type="checkbox" data-gr="${esc(x.id)}" id="k-${esc(x.id)}"${s.grs.includes(x.id) ? ' checked' : ''}>${esc(x.no)} วันที่ ${thDate(x.date)} มูลค่า ${fmt(x.buy.total)}</label>`).join('')}` : `<p class="gap mut">ยอด PO ที่ยังไม่ตั้งหนี้ ก่อน VAT ${fmt(st.baseLeft)}</p>`}
  <div class="row gap">${F('m', 'มูลค่าก่อน VAT ตามใบแจ้งหนี้', 'w', money)}${s.mode === 'no' ? '' : F('vat', 'VAT ตามใบแจ้งหนี้', '', money)}</div>${taxUi(s)}${pjUi(s)}<label class="ck" id="acw" hidden><input type="checkbox" id="b-ok" data-ok${s.ok ? ' checked' : ''}><span id="act"></span></label>`, `<button class="go" data-a="bpost">อนุมัติและตั้งหนี้</button>`);
}
function readPi() {
  const s = S.pd, p = preq('PO', s.po), st = Y.po(p, S.js), g = p.kind !== 'service', e = [], due = commonBill(s, e), ref = dupRef(s, e), base = C.money(s.m), vat = s.mode === 'no' ? 0 : C.money(s.vat);
  const grs = st.open.filter(x => s.grs.includes(x.id)), grBase = grs.reduce((t, x) => t + x.buy.total, 0), diff = (base || 0) - (g ? grBase : Math.min(base || 0, st.baseLeft));
  if (!base) e.push('ใส่มูลค่าก่อน VAT'); if (vat === null) e.push('VAT ไม่ถูกต้อง'); else if (s.mode !== 'no' && base && Math.abs(vat - Math.round(base * .07)) > 100) e.push(`VAT ต่างจาก 7% ของมูลค่า (${fmt(Math.round(base * .07))}) เกิน 1 บาท`);
  if (g && !grs.length) e.push('เลือกใบรับสินค้าอย่างน้อย 1 ใบ'); if (grs.some(x => x.date > s.date)) e.push('วันที่ใบแจ้งหนี้ก่อนวันที่รับสินค้า');
  if (diff && !s.ok) e.push(g ? 'ยอดไม่ตรงกับใบรับสินค้า ให้ติดต่อผู้ขาย หรือติ๊กยอมรับผลต่าง' : 'ยอดเกิน PO ให้ติดต่อผู้ขาย หรือติ๊กยอมรับผลต่าง');
  const b = { ven: p.ven, ref, due, po: p.id, poNo: p.no, ...(g ? { grs: grs.map(x => x.id), grNos: grs.map(x => x.no), grBase } : {}), acc: p.acc, ap: '2110', base: base || 0, vat: vat || 0, total: (base || 0) + (vat || 0), diff, co: seller(), ...(s.pj ? { pj: s.pj } : {}), ...readTax(s, e, base || 0, vat || 0) };
  return { e, diff, g, j: { id: s.id, date: s.date, book: 'PI', memo: `ตั้งหนี้ ${p.ven.name} ${ref}`, lines: Y.billLines(b), buy: b } };
}

function oiForm() {
  const s = S.pd;
  return shell('Other Invoice', `<div class="row gap">${venRow(F('days', 'เครดิต (วัน)', '', 'inputmode="numeric"'))}</div><div class="row gap">${F('ref', 'เลขที่ใบแจ้งหนี้ผู้ขาย', 'w', 'maxlength="60"')}<label class="w">ราคาและ VAT<select data-b="mode" id="b-mode"${vatCo() ? '' : ' disabled'}>${opt(MODES_IN, s.mode)}</select></label><label class="w">บัญชีเจ้าหนี้<select data-b="ap" id="b-ap">${opt({ 2120: label('2120'), 2110: label('2110') }, s.ap)}</select></label></div>
  <div class="oi gap" style="font-weight:600;font-size:14px" aria-hidden="true"><span>บัญชี</span><span>รายละเอียด</span><span class="n">จำนวนเงิน</span></div><div id="ois"></div><datalist id="accs">${Object.keys(S.coa).sort().filter(a => S.coa[a].on).map(a => `<option value="${esc(label(a))}">`).join('')}</datalist><button data-a="badd">เพิ่มรายการ</button> <span class="mut">หนี้ยกมา: เลือกบัญชีกำไรสะสม และไม่มี VAT แทนการใส่เจ้าหนี้ใน JV ยอดยกมา</span>
  ${s.mode === 'no' ? '' : `<div class="row gap">${F('vat', 'VAT ตามใบ (เว้นว่าง = คำนวณให้)', 'w', money)}</div>`}${taxUi(s)}${pjUi(s)}`, `<button class="go" data-a="bpost">อนุมัติและตั้งหนี้</button><button data-a="bdraft">บันทึกรออนุมัติ</button>${S.pu.some(x => x.id === s.id) ? '<button data-a="bdel">ลบร่าง</button>' : ''}`);
}
function readOi() {
  const s = S.pd, p = ven(s.ven), e = []; if (!p) e.push('เลือกผู้ขาย'); const due = commonBill(s, e), ref = dupRef(s, e), xs = s.items.filter(i => i.a.trim() || i.m || i.d.trim()).map((i, n) => { const a = code(i.a), m = C.money(i.m); if (!a) e.push(`รายการ ${n + 1}: เลือกบัญชีจากผังบัญชี`); if (!m) e.push(`รายการ ${n + 1}: ใส่จำนวนเงิน`); return { a, d: i.d.trim() || S.coa[a]?.n || '', m: m || 0 } });
  if (!xs.length) e.push('ใส่อย่างน้อย 1 รายการ'); const t = V.calc(xs.map(x => ({ amt: x.m })), 0, s.mode); let { base, vat } = t;
  if (s.mode !== 'no' && s.vat.trim()) { const v = C.money(s.vat); if (v === null || Math.abs(v - t.vat) > 100) e.push(`VAT ต่างจากที่คำนวณได้ (${fmt(t.vat)}) เกิน 1 บาท`); else { vat = v; if (s.mode === 'in') base = t.total - v } }
  const bs = Y.share(xs.map(x => x.m), base), b = { ven: p ? snapVen(p) : null, ref, due, lines: xs.map((x, i) => ({ a: x.a, d: x.d, base: bs[i] })), ap: s.ap, base, vat, total: base + vat, co: seller(), ...(s.pj ? { pj: s.pj } : {}), ...readTax(s, e, base, vat) };
  return { e, j: { id: s.id, date: s.date, book: 'OI', memo: `${xs.map(x => x.d).join(', ').slice(0, 200)} ${p?.name || ''}`, lines: p ? Y.billLines(b) : [], buy: b } };
}

const WOPT = { '': 'ไม่หัก', ...Object.fromEntries(Object.entries(Y.WT).map(([k, [n, r]]) => [k, `${n} ${r}%`])) };
const pvBills = () => { const d = S.pd; return Y.bills(S.js).filter(b => b.ven.id === d.ven && b.bal > 0) };
const startPv = (v, only) => { S.pd = { t: 'PV', id: newId(), ven: v, date: today(), bank: S.coa['1120']?.on ? '1120' : '1110', how: 'โอนเงิน', ref: '', fee: '', rows: {} }; for (const b of pvBills()) S.pd.rows[b.id] = { pay: b.id === only ? fmt(b.bal) : '', wt: '', wht: '', taxNo: '', taxDate: '' } };
function pvForm() {
  const s = S.pd, vs = pvBills(), banks = accOpt((a, t) => t === 'A' && (/^11[0-3]/.test(a) || a === '1250'), s.bank);
  return shell(`จ่ายเงินให้ ${esc(ven(s.ven)?.name || vs[0]?.ven.name)}`, `<div class="row gap"><label>วันที่จ่าย<input type="date" data-b="date" id="b-date" value="${esc(s.date)}"></label><label class="w">จ่ายจาก<select data-b="bank" id="b-bank">${banks}</select></label><label>วิธีจ่าย<select data-b="how" id="b-how">${opt({ 'โอนเงิน': 'โอนเงิน', 'เช็ค': 'เช็ค', 'เงินสด': 'เงินสด' }, s.how)}</select></label>${F('ref', 'เลขที่เช็ค / อ้างอิง', '', 'maxlength="60"')}${F('fee', 'ค่าธรรมเนียมที่เราจ่าย', '', money)}</div>
  <div class="gap">${vs.map(b => { const x = s.rows[b.id] ||= { pay: '', wt: '', wht: '', taxNo: '', taxDate: '' }, I = (k, t, a = '') => `<label>${t}<input data-p="${k}" id="p-${k}-${esc(b.id)}" value="${esc(x[k])}" ${a}></label>`; return `<div class="pr" data-id="${esc(b.id)}"><b>${esc(b.no)}</b> ${esc(b.ref)} <span class="${b.due < today() ? 'bad' : 'mut'}">ครบกำหนด ${thDate(b.due)}</span> ค้าง <b>${fmt(b.bal)}</b><div class="row">${I('pay', 'ยอดที่จ่ายหนี้', money)}<button data-a="pfull" data-id="${esc(b.id)}">เต็มจำนวน</button><label>หัก ณ ที่จ่าย<select data-p="wt" id="p-wt-${esc(b.id)}">${opt(WOPT, x.wt)}</select></label>${I('wht', 'ยอดที่หัก', money)}</div>${b.undue ? `<div class="row">${I('taxNo', 'เลขที่ใบกำกับภาษี (ถ้าได้รับแล้ว)', 'maxlength="40"')}${I('taxDate', 'วันที่ใบกำกับภาษี', 'type="date"')}</div>` : ''}</div>` }).join('') || '<p class="mut">ไม่มีบิลค้าง</p>'}</div>`, `<button class="go" data-a="bpost">อนุมัติและบันทึกจ่าย</button><button data-a="bdraft">บันทึกรออนุมัติ</button>`);
}
function readPv() {
  const s = S.pd, e = [], alloc = [], claims = [], w = {}; if (!C.validDate(s.date)) e.push('ใส่วันที่ให้ถูกต้อง');
  for (const b of pvBills()) {
    const x = s.rows[b.id]; if (!x || (!x.pay && !x.wht)) continue; const pay = C.money(x.pay) ?? NaN, wht = C.money(x.wht) ?? NaN, vat = pay <= b.bal ? Y.vatOf(b, pay) : 0; let claim = 0;
    if (x.taxNo?.trim() || x.taxDate) { claim = Math.min(vat, b.undue); const t = { no: x.taxNo.trim(), date: x.taxDate }, er = Y.checkTax(t, s.date, s.ven, S.js, ven(s.ven)?.taxId); if (er) e.push(`${b.no}: ${er}`); if (claim) claims.push({ bill: b.id, ...t, base: vat ? Math.round((pay - vat) * claim / vat) : 0, vat: claim }) }
    alloc.push({ bill: b.id, no: b.no, ref: b.ref, what: b.what, ap: b.ap, pay, vat, claim, wht, wt: x.wt }); if (wht) { const r = w[x.wt] ||= { type: x.wt, rate: Y.WT[x.wt]?.[1], base: 0, tax: 0 }; r.base += pay - vat; r.tax += wht }
  }
  const sum = k => alloc.reduce((t, a) => t + a[k], 0), fee = C.money(s.fee) ?? NaN, p = ven(s.ven) || pvBills()[0]?.ven, wh = sum('wht');
  if (wh && p && (!p.taxId || !p.address)) e.push('หัก ณ ที่จ่ายต้องมีเลขผู้เสียภาษีและที่อยู่ผู้ขาย แก้ที่เมนูผู้ขายก่อน'); if (wh && !co().taxId && !co().sample) e.push('ใส่เลขผู้เสียภาษีของบริษัทที่เมนูบริษัทก่อน');
  if (claims.some((c, i) => claims.findIndex(d => d.no === c.no) !== i)) e.push('ใช้เลขใบกำกับภาษีซ้ำกันหลายบิล');
  const b = { ven: p && snapVen(p), bank: s.bank, how: s.how, ref: s.ref.trim(), alloc, total: sum('pay'), wht: wh, fee, claims, co: seller(), ...(wh ? { wt: { rows: Object.values(w) } } : {}) };
  e.push(...Y.checkPay({ ...b, date: s.date }, Y.bills(S.js)));
  return { e, j: { id: s.id, date: s.date, book: 'PV', memo: `จ่ายชำระ ${p?.name || ''}`, lines: e.length ? [] : Y.pvLines(b), buy: b } };
}
const READ = { PR: readOrder, PO: readOrder, GR: readGr, PI: readPi, OI: readOi, PV: readPv };
function buyReady() {
  const s = S.pd; if (!s) return;
  if ($('#its')) $('#its').innerHTML = s.items.map((x, i) => { const I = (k, n, a = '') => `<input data-k="${k}"${k === 'd' ? ' list="prods"' : ''} id="i${i}${k}" aria-label="${n} ${i + 1}" placeholder="${n}" value="${esc(x[k])}" ${a}>`; return `<div class="it" data-i="${i}">${I('d', 'รายการ', 'maxlength="200"')}${I('q', 'จำนวน', money)}${I('u', 'หน่วย', 'maxlength="20"')}${I('p', 'ราคา', money)}<span class="n amt"></span><button class="x" data-a="brm" data-i="${i}" aria-label="ลบรายการ ${i + 1}">✕</button></div>` }).join('');
  if ($('#ois')) $('#ois').innerHTML = s.items.map((x, i) => `<div class="oi" data-i="${i}"><input list="accs" data-k="a" id="i${i}a" aria-label="บัญชี ${i + 1}" placeholder="รหัสหรือชื่อบัญชี" value="${esc(x.a)}"><input data-k="d" id="i${i}d" aria-label="รายละเอียด ${i + 1}" placeholder="รายละเอียด" maxlength="200" value="${esc(x.d)}"><input class="n" inputmode="decimal" data-k="m" id="i${i}m" aria-label="จำนวนเงิน ${i + 1}" placeholder="จำนวนเงิน" value="${esc(x.m)}"><button class="x" data-a="brm" data-i="${i}" aria-label="ลบรายการ ${i + 1}">✕</button></div>`).join('');
  btotal();
}
function btotal() {
  const s = S.pd, R = READ[s.t](), T = xs => $('#btot').innerHTML = xs.filter(Boolean).map(([n, v, c]) => `<span${c ? ' class="bad"' : ''}>${n} <b>${fmt(v || 0)}</b></span>`).join('');
  document.querySelectorAll('#its .it').forEach((r, i) => { const x = s.items[i]; r.querySelector('.amt').textContent = fmt(V.amount(V.qty(x.q) || 0, C.money(x.p) || 0)) });
  if (s.t === 'GR') return T([['มูลค่าที่รับ', R.j.buy.total]]);
  if (s.t === 'PV') { const b = R.j.buy; return T([['ตัดหนี้', b.total], ['หัก ณ ที่จ่าย', b.wht], ['เงินออกจากบัญชี', b.total - b.wht + b.fee], b.claims.length && ['ใช้ภาษีซื้อ', b.claims.reduce((t, c) => t + c.vat, 0)]]) }
  const b = R.d || R.j.buy; T(s.t === 'PR' ? [['ประมาณการ', b.total]] : [['ก่อน VAT', b.base], b.vat && ['VAT', b.vat], ['รวมทั้งสิ้น', b.total], s.t === 'PI' && R.g && ['ตามใบรับสินค้า', b.grBase], s.t === 'PI' && R.diff && [R.g ? 'ต่างจากใบรับสินค้า' : 'เกิน PO', R.diff, 1]]);
  if (s.t === 'PI') { $('#acw').hidden = !R.diff; $('#act').textContent = R.g ? `ตรวจกับผู้ขายแล้ว ยอมรับผลต่าง ${fmt(R.diff)} และปรับเข้า ${label(R.j.buy.acc)}` : `ตรวจกับผู้ขายแล้ว ยอมรับยอดที่เกิน PO ${fmt(R.diff)}` }
}

// ---------- เอกสารพิมพ์ ----------
function bpaper(o, kind, copy) {
  const s = o.buy, me = s.co || seller(), v = s.ven, k = kind || o.book, id = p => [p.taxId && 'เลขประจำตัวผู้เสียภาษี ' + p.taxId, p.branch].filter(Boolean).join(' '), party = (h, p) => `<div><b>${h}: ${esc(p.name)}</b><p>${esc(p.address)}</p><p>${esc(id(p))}</p></div>`;
  const row = (...c) => `<tr>${c.map((x, i) => `<td${i && i >= c.length - (k === 'GR' ? 2 : 1) ? ' class="n"' : ''}>${x}`).join('')}</tr>`, sum = (n, x, cs) => `<tr><td class="n" colspan="${cs}">${n}<td class="n">${x < 0 ? '-' + fmt(-x) : fmt(x)}</tr>`;
  const T = { PR: 'ใบขอซื้อ', PO: 'ใบสั่งซื้อ', GR: 'ใบรับสินค้า', PV: 'ใบสำคัญจ่าย', PI: 'ใบสำคัญตั้งหนี้ (Purchase Invoice)', OI: 'ใบสำคัญตั้งหนี้ (Other Invoice)', VC: 'บันทึกรับใบลดหนี้', VT: 'บันทึกรับใบกำกับภาษีซื้อ', WT: 'หนังสือรับรองการหักภาษี ณ ที่จ่าย' }[k];
  let h = '', b = '', meta = '', after = '';
  if (k === 'PR' || k === 'PO') { h = '<th>รายการ<th>จำนวน<th class="n">ราคาต่อหน่วย<th class="n">จำนวนเงิน'; b = s.items.map(i => `<tr><td>${esc(i.d)}<td>${V.qtyFmt(i.q)} ${esc(i.u)}<td class="n">${fmt(i.p)}<td class="n">${fmt(i.amt)}</tr>`).join('') + (s.disc ? sum('ส่วนลด', -s.disc, 3) : '') + (s.vat ? sum('มูลค่าก่อน VAT', s.base, 3) + sum('ภาษีมูลค่าเพิ่ม 7%', s.vat, 3) : '') + sum(k === 'PR' ? 'รวมประมาณการ' : 'รวมทั้งสิ้น', s.total, 3); if (k === 'PO') meta = `<p>เครดิต ${V.days(o.date, s.due)} วัน</p>` }
  if (k === 'GR') { h = '<th>รายการ<th class="n">จำนวน<th class="n">มูลค่า'; b = s.items.map(i => row(esc(i.d), `${V.qtyFmt(i.q)} ${esc(i.u)}`, fmt(i.amt))).join('') + sum('รวม', s.total, 2); meta = `<p>ใบสั่งซื้อ ${esc(s.poNo)}</p>${s.ref ? `<p>ใบส่งของ ${esc(s.ref)}</p>` : ''}` }
  if (k === 'PI' || k === 'OI') { h = '<th>รายการ<th class="n">จำนวนเงิน'; b = (s.lines ? s.lines.map(l => row(`${esc(label(l.a))}: ${esc(l.d)}`, fmt(l.base))) : [row(`ตาม ${esc(s.poNo)}${s.grNos ? ' ใบรับสินค้า ' + esc(s.grNos.join(', ')) : ''}`, fmt(s.base))]).join('') + sum(s.claims?.length ? 'VAT' : 'VAT (รอใบกำกับภาษี)', s.vat, 1) + sum('รวมทั้งสิ้น', s.total, 1); meta = `<p>ใบแจ้งหนี้ผู้ขาย ${esc(s.ref)}</p><p>ครบกำหนด ${thDate(s.due)}</p>${(s.claims || []).map(c => `<p>ใบกำกับภาษี ${esc(c.no)} วันที่ ${thDate(c.date)}</p>`).join('')}` }
  if (k === 'PV') { h = '<th>จ่ายชำระ<th class="n">จำนวนเงิน'; b = s.alloc.map(a => row(`${esc(a.no)} ใบแจ้งหนี้ ${esc(a.ref)}: ${esc(a.what)}`, fmt(a.pay))).join('') + (s.wht ? sum('หัก ภาษี ณ ที่จ่าย', -s.wht, 1) : '') + (s.fee ? sum('ค่าธรรมเนียม', s.fee, 1) : '') + sum('จ่ายสุทธิ', s.total - s.wht + s.fee, 1); meta = `<p>${esc(s.how)} ${esc(s.ref)}</p><p>จาก ${esc(label(s.bank))}</p>${s.wt ? `<p>หนังสือรับรองหัก ณ ที่จ่าย ${esc(s.wt.no)}</p>` : ''}`; after = `(${V.baht(s.total - s.wht + s.fee)})` }
  if (k === 'VC') { h = '<th>รายการ<th class="n">จำนวนเงิน'; b = row(`ลดหนี้ ${esc(s.billNo)}: ${esc(s.reason)}`, fmt(s.base)) + sum('VAT', s.vat, 1) + sum('รวม', s.total, 1); meta = `<p>ใบลดหนี้ผู้ขาย ${esc(s.ref)}</p>` }
  if (k === 'VT') { h = '<th>ใบกำกับภาษี<th class="n">VAT'; b = s.claims.map(c => row(`${esc(c.no)} วันที่ ${thDate(c.date)} มูลค่า ${fmt(c.base)}`, fmt(c.vat))).join(''); meta = `<p>ของ ${esc(s.billNo)}</p>` }
  if (k === 'WT') { h = '<th>ประเภทเงินได้พึงประเมินที่จ่าย<th>วันที่จ่าย<th class="n">อัตรา<th class="n">จำนวนเงินที่จ่าย<th class="n">ภาษีที่หัก'; b = s.wt.rows.map(r => `<tr><td>การจ่ายเงินได้ที่ต้องหักภาษี ณ ที่จ่ายตามมาตรา 3 เตรส: ${esc(Y.WT[r.type]?.[0])}<td>${thDate(o.date)}<td class="n">${r.rate}%<td class="n">${fmt(r.base)}<td class="n">${fmt(r.tax)}</tr>`).join('') + `<tr><td class="n" colspan="3">รวม<td class="n">${fmt(s.wt.rows.reduce((t, r) => t + r.base, 0))}<td class="n">${fmt(s.wht)}</tr>`; after = `รวมเงินภาษีที่หักนำส่ง (${V.baht(s.wht)})<br>ผู้จ่ายเงิน: หัก ณ ที่จ่าย` ; meta = `<p>แบบ ภ.ง.ด.${v.tp}</p>` }
  const wt = k === 'WT', sg = ['ผู้จ่ายเงิน', 'ประทับตรานิติบุคคล (ถ้ามี)'];
  return `<div class="paper">${o.void ? '<div class="void">ยกเลิก</div>' : ''}<div class="top"><div>${wt ? party('ผู้มีหน้าที่หักภาษี ณ ที่จ่าย', me) : `${logoImg()}<b>${esc(me.name)}</b><p>${esc(me.address)}</p><p>${esc(id(me))}</p>`}</div><div><h2>${T}</h2>${wt ? '<p style="text-align:right">ตามมาตรา 50 ทวิ แห่งประมวลรัษฎากร</p>' : ''}${copy ? `<p style="text-align:right">${copy}</p>` : ''}</div></div>
  <div class="two">${v ? party(wt ? 'ผู้ถูกหักภาษี ณ ที่จ่าย' : 'ผู้ขาย', v) : `<div><b>ผู้ขอซื้อ: ${esc(s.by)}</b></div>`}<div><p>เลขที่ <b>${esc(wt ? s.wt.no : o.no)}</b></p><p>วันที่ ${thDate(o.date)}</p>${meta}</div></div><table><thead><tr>${h}</tr></thead><tbody>${b}</tbody></table>${after ? `<p style="margin-top:10px">${after}</p>` : ''}${s.note ? `<p>หมายเหตุ: ${esc(s.note)}</p>` : ''}${k === 'PI' || k === 'OI' ? entries(o) : ''}${wt ? `<div class="sign"><p>${sg[0]}</p><p>${sg[1]}</p></div>` : signs(k === 'PV' ? 'ผู้รับเงิน' : k === 'GR' ? 'ผู้ส่งของ' : '', o)}</div>`;
}
function curBuy() { const d = S.pu.find(x => x.id === S.bd && x.no); if (d) return { book: d.type, id: d.id, no: d.no, date: d.date, buy: d, d }; const j = S.js.find(x => x.id === S.bd && x.buy && x.status === 'posted'); return j && { ...j, void: !!C.reversedBy(S.js, j.id) } }
function buyDoc() {
  const o = curBuy(); if (!o) return ''; const s = o.buy, B = [], rel = [], bt = (a, t, go) => B.push(`<button data-a="${a}"${go ? ' class="go"' : ''} data-id="${esc(o.id)}">${t}</button>`); let st = '';
  if (o.d) {
    st = o.book === 'PR' ? prSt(s) : poSt(s); const P = o.book === 'PO' && Y.po(s, S.js), pos = S.pu.filter(x => x.type === 'PO' && x.pr === o.id);
    if (s.state === 'wait') { bt('byes', 'อนุมัติ', 1); bt('bno', 'ไม่อนุมัติ'); bt('bedit', 'แก้ไข') } if (s.state === 'no') bt('bedit', 'แก้ไข');
    if (s.state === 'yes' && !P && !pos.length) { bt('prpo', 'ออกใบสั่งซื้อ', 1); bt('bback', 'ถอนอนุมัติ') }
    if (s.state === 'yes' && P) { if (s.kind === 'service' ? P.baseLeft > 0 : P.open.length) bt('mkpi', 'บันทึก Purchase Invoice', 1); if (s.kind !== 'service' && !P.full) bt('mkgr', 'รับสินค้า', !P.open.length); if (!P.got && !P.pis.length) bt('bback', 'ถอนอนุมัติ'); else if (s.kind === 'service' ? P.baseLeft > 0 : !P.full) bt('bend', 'ปิด PO ไม่รับเพิ่ม') }
    if (s.state === 'closed' && P) { if (P.open.length) bt('mkpi', 'บันทึก Purchase Invoice', 1); bt('byes', 'เปิด PO อีกครั้ง') }
    if (P) [...P.grs, ...P.pis].forEach(j => rel.push(`${BN[j.book]} ${bl(j.id, j.no)}`)); if (s.pr && preq('PR', s.pr)) rel.push(`ใบขอซื้อ ${bl(s.pr, preq('PR', s.pr).no)}`); pos.forEach(p => rel.push(`ใบสั่งซื้อ ${bl(p.id, p.no)}`));
  } else {
    const b = !o.void && Y.bills(S.js).find(x => x.id === o.id);
    if (b) { st = b.bal ? `ค้างจ่าย <b>${fmt(b.bal)}</b> จาก ${fmt(b.total)}` : 'จ่ายครบแล้ว'; if (b.undue) st += `<br>รอใบกำกับภาษีซื้อ VAT ${fmt(b.undue)}`; if (b.bal > 0) { bt('paybill', 'จ่ายเงิน', 1); bt('vc', 'รับใบลดหนี้') } if (b.undue) bt('vt', 'รับใบกำกับภาษี'); Y.live(S.js, ['PV', 'VC', 'VT']).filter(j => j.buy.bill === o.id || j.buy.alloc?.some(a => a.bill === o.id)).forEach(j => rel.push(`${BN[j.book]} ${bl(j.id, j.no)}`)) }
    if (s.po && preq('PO', s.po)) rel.push(`ใบสั่งซื้อ ${bl(s.po, s.poNo)}`); (s.grs || []).forEach((g, i) => rel.push(`ใบรับสินค้า ${bl(g, s.grNos[i])}`)); (s.alloc || []).forEach(a => rel.push(`ตั้งหนี้ ${bl(a.bill, a.no)}`)); if (s.bill) rel.push(`ตั้งหนี้ ${bl(s.bill, s.billNo)}`); rel.push(`รายการบัญชี ${jl(o.id, o.no)}`);
  }
  bt('bprint', 'พิมพ์ / PDF'); if (s.wt) bt('bwt', 'พิมพ์ 50 ทวิ'); if (!o.d && !o.void) { bt('bvoid', 'ยกเลิกเอกสาร'); B.push(recBtn(o.id)) }
  return `<div class="row"><h1>${esc(o.no)}</h1><button data-a="bbackl">กลับ</button>${B.join('')}</div>${st ? `<p class="gap">${st}</p>` : ''}${rel.length ? `<p>เกี่ยวข้อง: ${rel.join(', ')}</p>` : ''}${byLine(o)}<div class="gap" style="max-width:820px">${bpaper(o)}${s.wt ? `<div class="gap">${bpaper(o, 'WT')}</div>` : ''}</div>`;
}

// ---------- เจ้าหนี้ / ภาษี / รายงาน / ผู้ขาย ----------
const big = xs => `<div class="big">${xs.map(([n, v, bad]) => `<div class="${bad ? 'bad' : ''}">${n}<b>${typeof v === 'string' ? v : fmt(v)}</b></div>`).join('')}</div>`;
function ap() {
  S.asOf ||= today(); const G = Y.aging(S.js, S.asOf), waits = S.pu.filter(d => d.type === 'PV');
  if (S.apc) { const vs = Y.bills(S.js, S.asOf).filter(b => b.ven.id === S.apc && b.bal); return `<div class="row"><h1>${esc(ven(S.apc)?.name || vs[0]?.ven.name)}</h1><button data-a="apback">กลับ</button>${vs.length ? `<button class="go" data-a="payven" data-id="${esc(S.apc)}">จ่ายเงิน</button>` : ''}</div>${vs.length ? `<div class="scroll gap"><table><thead><tr><th>เลขที่<th>ครบกำหนด<th class="n">ยอดบิล<th class="n">จ่ายแล้ว / ลดหนี้<th class="n">คงค้าง</tr></thead><tbody>${vs.map(b => `<tr><td>${bl(b.id, b.no)}<br><span class="mut">${esc(b.ref)}</span><td class="${b.due < S.asOf ? 'bad' : ''}">${thDate(b.due)}<td class="n">${fmt(b.total)}<td class="n">${fmt(b.paid + b.credit)}<td class="n">${fmt(b.bal)}</tr>`).join('')}</tbody><tfoot><tr><td colspan="4">รวม<td class="n">${fmt(vs.reduce((s, b) => s + b.bal, 0))}</tr></tfoot></table></div>` : '<p class="gap mut">ไม่มียอดค้าง</p>'}` }
  const d = G.gl - G.sum;
  return `<div class="row"><h1>เจ้าหนี้คงค้าง</h1><label>ณ วันที่<input type="date" id="asof" value="${S.asOf}"></label>${csvBtn('ap')}</div>${big([['เจ้าหนี้ตามบิล', G.sum], ['บัญชี 2110 และ 2120 ใน GL', G.gl], ['ผลต่าง', d ? fmt(d) : 'ตรงกัน', d]])}${d ? '<p class="gap bad">มี JV ที่ลงบัญชีเจ้าหนี้โดยไม่มีบิล ตรวจที่เมนูแยกประเภท ถ้าเป็นหนี้ยกมาให้บันทึกเป็น Other Invoice แทน</p>' : ''}
  ${waits.length ? `<h2 class="gap">ใบสำคัญจ่ายรออนุมัติ</h2><table><tbody>${waits.map(w => `<tr><td>${thDate(w.date)}<td>${bl(w.id, w.ven?.name || 'ร่าง')}<td class="n">${fmt(w.total)}</tr>`).join('')}</tbody></table>` : ''}
  ${G.rows.length ? `<div class="scroll gap"><table class="wide"><thead><tr><th>ผู้ขาย${V.BUCKETS.map(b => `<th class="n">${b}`).join('')}<th class="n">รวม</tr></thead><tbody>${G.rows.map(r => `<tr><td><a href="#ap" data-a="apven" data-id="${esc(r.id)}">${esc(r.name)}</a>${r.b.map(x => `<td class="n">${fmt(x)}`).join('')}<td class="n">${fmt(r.sum)}</tr>`).join('')}</tbody><tfoot><tr><td>รวม${G.b.map(x => `<td class="n">${fmt(x)}`).join('')}<td class="n">${fmt(G.sum)}</tr></tfoot></table></div>` : '<p class="gap mut">ไม่มีเจ้าหนี้คงค้าง</p>'}`;
}
const ymHead = (t, k) => { S.ym ||= today().slice(0, 7); return `<div class="row"><h1>${t} ${thMonth(S.ym)}</h1><button data-a="ym" data-n="-1">เดือนก่อน</button><button data-a="ym" data-n="1">เดือนถัดไป</button>${k ? csvBtn(k) : ''}</div>` };
const diffTable = (items, hint) => items.length ? `<h2 class="gap">รายการที่ต้องตรวจ</h2><p>${hint}</p><div class="scroll"><table><thead><tr><th>วันที่<th>เลขที่<th>คำอธิบาย<th class="n">ใน GL<th class="n">ตามรายงาน<th class="n">ต่าง</tr></thead><tbody>${items.map(i => `<tr><td>${thDate(i.date)}<td>${jl(i.id, i.no)}<td>${esc(i.memo)}<td class="n">${fmt(i.gl)}<td class="n">${fmt(i.want)}<td class="n">${fmt(i.diff)}</tr>`).join('')}</tbody></table></div>` : '';
function vatin() {
  const h = ymHead('ภาษีซื้อ', 'vatin'), R = Y.inputVat(S.js, S.ym), w = Y.bills(S.js).filter(b => b.undue > 0);
  return `${h}${big([['รายงานภาษีซื้อ', R.vat], ['บัญชี 1210 ใน GL', R.gl], ['ผลต่าง', R.diff ? fmt(R.diff) : 'ตรงกัน', R.diff]])}${diffTable(R.items, 'ลงบัญชีภาษีซื้อโดยไม่มีใบกำกับในระบบ ให้กลับรายการ JV แล้วบันทึกเป็น Other Invoice')}${R.clear.length ? `<p class="gap mut">ไม่รวมรายการปิดภาษีสิ้นเดือน: ${R.clear.map(c => jl(c.id, c.no)).join(', ')}</p>` : ''}
  <h2 class="gap">รายงานภาษีซื้อ</h2>${R.rows.length ? `<div class="scroll"><table class="wide"><thead><tr><th>ลำดับ<th>วันที่ใบกำกับ<th>เลขที่ใบกำกับ<th>เอกสาร<th>ผู้ขาย<th>เลขผู้เสียภาษี<th class="n">มูลค่า<th class="n">VAT</tr></thead><tbody>${R.rows.map((r, i) => `<tr><td>${i + 1}<td>${thDate(r.date)}<td>${esc(r.no)}<td>${r.cash ? jl(r.id, r.doc) : bl(r.id, r.doc)}<td>${esc(r.ven.name)}<td>${esc(r.ven.taxId) || '<span class="bad">ไม่มี</span>'}<td class="n">${fmt(r.base)}<td class="n">${fmt(r.vat)}</tr>`).join('')}</tbody><tfoot><tr><td colspan="6">รวม<td class="n">${fmt(R.base)}<td class="n">${fmt(R.vat)}</tr></tfoot></table></div>` : '<p class="mut">ไม่มีภาษีซื้อในเดือนนี้</p>'}
  ${w.length ? `<h2 class="gap">รอใบกำกับภาษีจากผู้ขาย</h2><div class="scroll"><table><thead><tr><th>บิล<th>ผู้ขาย<th>จ่ายเงิน<th class="n">VAT ที่ยังใช้ไม่ได้</tr></thead><tbody>${w.map(b => `<tr><td>${bl(b.id, b.no)}<td>${esc(b.ven.name)}<td>${b.bal ? (b.paid ? 'บางส่วน' : 'ยังไม่จ่าย') : 'จ่ายครบ ให้ตามใบกำกับ'}<td class="n">${fmt(b.undue)}</tr>`).join('')}</tbody></table></div>` : ''}`;
}
function pp30() {
  const h = ymHead('ภ.พ.30'), P = Y.pp30(S.js, S.ym), bad = P.o.diff || P.i.diff || P.o.miss.length, r = (n, b, v) => `<tr><td>${n}<td class="n">${b === null ? '' : fmt(b)}<td class="n">${fmt(v)}</tr>`;
  return `${h}${big([[P.pay || !P.carry ? 'ภาษีที่ต้องชำระ' : 'เครดิตภาษียกไป', P.pay || P.carry]])}<table class="gap"><thead><tr><th>รายการ<th class="n">มูลค่า<th class="n">ภาษี</tr></thead><tbody>${r('ภาษีขาย', P.o.base, P.o.vat)}${r('หัก ภาษีซื้อ', P.i.base, P.i.vat)}${r('หัก เครดิตภาษียกมา', null, P.prev)}</tbody></table>
  <p class="gap mut">ยอดนี้เฉพาะขายที่เสีย VAT 7% ถ้ามียอดขายยกเว้นหรืออัตรา 0% ให้เพิ่มในแบบเอง</p>${P.done ? taxPayUi('vat', S.ym, P.pay) : ''}<div class="gap">${P.done ? `ปิดภาษีเดือนนี้แล้วด้วย ${jl(P.done.id, P.done.no)}` : bad ? `<p class="bad">ปิดภาษีไม่ได้ เพราะ${P.o.diff || P.o.miss.length ? 'ภาษีขาย' : ''}${(P.o.diff || P.o.miss.length) && P.i.diff ? 'และ' : ''}${P.i.diff ? 'ภาษีซื้อ' : ''}ยังไม่ตรง แก้ในเมนูนั้นก่อน</p>` : P.lines.length ? '<button class="go" data-a="closevat">ปิดภาษีเข้าเจ้าหนี้กรมสรรพากร</button>' : ''}</div>`;
}
function wht() {
  const h = ymHead('หัก ณ ที่จ่าย', 'wht'), W = Y.wht(S.js, S.ym), sec = t => { const rs = W.rows.filter(r => r.ven.tp === t); return `<h2 class="gap">ภ.ง.ด.${t} ${t === '3' ? '(บุคคลธรรมดา)' : '(นิติบุคคล)'}</h2>${rs.length ? `<div class="scroll"><table class="wide"><thead><tr><th>วันที่จ่าย<th>เลขที่ 50 ทวิ<th>ผู้ขาย<th>เลขผู้เสียภาษี<th>ประเภท<th class="n">เงินได้<th class="n">ภาษี</tr></thead><tbody>${rs.map(r => `<tr><td>${thDate(r.date)}<td>${bl(r.id, r.no)}<td>${esc(r.ven.name)}<td>${esc(r.ven.taxId)}<td>${esc(Y.WT[r.type]?.[0])} ${r.rate}%<td class="n">${fmt(r.base)}<td class="n">${fmt(r.tax)}</tr>`).join('')}</tbody><tfoot><tr><td colspan="5">รวม<td class="n">${fmt(rs.reduce((s, r) => s + r.base, 0))}<td class="n">${fmt(rs.reduce((s, r) => s + r.tax, 0))}</tr></tfoot></table></div>` : '<p class="mut">ไม่มีรายการ</p>'}` };
  return `${h}${big([['หักไว้ตามใบสำคัญจ่าย', W.tax], ['บัญชี 2230 ใน GL (ไม่รวมเงินเดือน)', W.gl], ['ผลต่าง', W.diff ? fmt(W.diff) : 'ตรงกัน', W.diff]])}${diffTable(W.items, 'ลงบัญชีหัก ณ ที่จ่ายผ่าน JV จึงไม่อยู่ใน ภ.ง.ด.3 / 53 เช่น เงินเดือน (ภ.ง.ด.1)')}${['3', '53'].map(t => sec(t) + taxPayUi('wht' + t, S.ym, W.rows.filter(r => r.ven.tp === t).reduce((s, r) => s + r.tax, 0))).join('')}`;
}
const BBY = { ven: 'ผู้ขาย', acc: 'บัญชี', month: 'เดือน' };
function buyreport() {
  const f = range(), R = Y.report(S.js, f.from, f.to, S.bby), mx = Math.max(1, ...R.rows.map(r => r.base)), G = Y.grir(S.js), gl = Y.bal(S.js, ['2130'], '9999'), nm = r => S.bby === 'month' ? thMonth(r.n) : esc(S.bby === 'acc' ? label(r.n) : r.n);
  const pend = S.pu.filter(p => p.type === 'PO' && p.state === 'yes' && p.kind !== 'service').map(p => [p, Y.po(p, S.js)]).filter(([, s]) => !s.full);
  return `<h1>รายงานซื้อ</h1><div class="row gap"><label>แยกตาม<select id="bby">${opt(BBY, S.bby)}</select></label>${rangeUi()}${csvBtn('buyreport')}</div>${R.rows.length ? `<div class="scroll gap"><table><thead><tr><th>${BBY[S.bby]}<th style="width:28%"><th class="n">ก่อน VAT<th class="n">VAT<th class="n">รวม</tr></thead><tbody>${R.rows.map(r => `<tr><td>${nm(r)}<td><div style="height:20px;background:var(--hot);width:${Math.max(0, r.base / mx * 100)}%"></div><td class="n">${fmt(r.base)}<td class="n">${fmt(r.vat)}<td class="n">${fmt(r.base + r.vat)}</tr>`).join('')}</tbody><tfoot><tr><td colspan="2">รวม (หักใบลดหนี้แล้ว)<td class="n">${fmt(R.base)}<td class="n">${fmt(R.vat)}<td class="n">${fmt(R.base + R.vat)}</tr></tfoot></table></div>` : '<p class="gap mut">ไม่มียอดซื้อในช่วงนี้</p>'}
  <h2 class="gap">PO ค้างรับ</h2>${pend.length ? `<div class="scroll"><table><thead><tr><th>PO<th>ผู้ขาย<th>รายการ<th class="n">ค้างรับ</tr></thead><tbody>${pend.flatMap(([p, s]) => s.lines.filter(l => l.left > 0).map(l => `<tr><td>${bl(p.id, p.no)}<td>${esc(p.ven.name)}<td>${esc(l.d)}<td class="n">${V.qtyFmt(l.left)} ${esc(l.u)}</tr>`)).join('')}</tbody></table></div>` : '<p class="mut">ไม่มี</p>'}
  <h2 class="gap">รับของแล้ว รอใบแจ้งหนี้</h2>${G.rows.length ? `<div class="scroll"><table><thead><tr><th>ใบรับสินค้า<th>PO<th>ผู้ขาย<th class="n">มูลค่า</tr></thead><tbody>${G.rows.map(j => `<tr><td>${bl(j.id, j.no)}<td>${bl(j.buy.po, j.buy.poNo)}<td>${esc(j.buy.ven.name)}<td class="n">${fmt(j.buy.total)}</tr>`).join('')}</tbody><tfoot><tr><td colspan="3">รวม<td class="n">${fmt(G.sum)}</tr></tfoot></table></div>` : '<p class="mut">ไม่มี</p>'}<p class="${gl - G.sum ? 'bad' : 'mut'}">บัญชี 2130 ใน GL ${fmt(gl)} ${gl - G.sum ? `ต่างจากรายการนี้ ${fmt(gl - G.sum)}` : 'ตรงกับรายการนี้'}</p>`;
}
const venForm = (p, kind) => custForm(p).replaceAll('ลูกค้า', 'ผู้ขาย') + `<label>ประเภท<select name="kind" id="u-kind">${opt(VK, p?.kind || kind || 'out')}</select></label><label>ประเภทผู้ขาย<select name="tp" id="u-tp">${opt({ 53: 'นิติบุคคล (ภ.ง.ด.53)', 3: 'บุคคลธรรมดา (ภ.ง.ด.3)' }, p?.tp || '53')}</select></label>`;
const cleanVen = (v, id) => { const name = v.name.trim(), taxId = v.taxId.replace(/\D/g, ''); if (!name) throw fail('ใส่ชื่อผู้ขาย'); if (taxId && taxId.length !== 13) throw fail('เลขผู้เสียภาษีต้องมี 13 หลัก'); if (!/^\d{1,3}$/.test(v.days.trim())) throw fail('จำนวนวันต้องเป็นตัวเลข'); if (S.vd.some(p => p.id !== id && p.name === name && (p.branch || '') === v.branch.trim())) throw fail('มีผู้ขายชื่อและสาขานี้แล้ว'); return { name, taxId, address: v.address.trim(), branch: v.branch.trim(), days: +v.days, tp: v.tp, kind: v.kind === 'emp' ? 'emp' : 'out' } };
const vendors = () => `<div class="row"><h1>ผู้ขาย</h1><button class="go" data-a="newven">เพิ่มผู้ขาย</button></div>${S.vd.length ? `<div class="scroll gap"><table><thead><tr><th>ชื่อ<th>ประเภท<th>เลขผู้เสียภาษี<th>แบบ<th>เครดิต<th></tr></thead><tbody>${[...S.vd].sort((a, b) => isEmp(a) - isEmp(b) || a.name.localeCompare(b.name, 'th')).map(p => `<tr><td>${esc(p.name)}<br><span class="mut">${esc(p.branch)}</span><td>${VK[isEmp(p) ? 'emp' : 'out']}<td>${esc(p.taxId) || '-'}<td>${isEmp(p) ? '-' : 'ภ.ง.ด.' + esc(p.tp)}<td>${isEmp(p) ? '-' : esc(p.days) + ' วัน'}<td class="n"><button data-a="editven" data-id="${esc(p.id)}">แก้ไข</button></tr>`).join('')}</tbody></table></div>` : '<p class="gap mut">ยังไม่มีผู้ขาย</p>'}`;
const BuyViews = { buy, ap, vatin, pp30, wht, buyreport, vendors };
const BuyCsv = {
  ap: () => [['ผู้ขาย', ...V.BUCKETS, 'รวม'], ...Y.aging(S.js, S.asOf).rows.map(r => [r.name, ...r.b.map(b), b(r.sum)])],
  vatin: () => [['ลำดับ', 'วันที่ใบกำกับ', 'เลขที่ใบกำกับ', 'เอกสาร', 'ผู้ขาย', 'เลขผู้เสียภาษี', 'สาขา', 'มูลค่า', 'VAT'], ...Y.inputVat(S.js, S.ym).rows.map((r, i) => [i + 1, r.date, r.no, r.doc, r.ven.name, r.ven.taxId, r.ven.branch, b(r.base), b(r.vat)])],
  wht: () => [['แบบ', 'วันที่จ่าย', 'เลขที่ 50 ทวิ', 'ผู้ขาย', 'เลขผู้เสียภาษี', 'ที่อยู่', 'ประเภท', 'อัตรา', 'เงินได้', 'ภาษี'], ...Y.wht(S.js, S.ym).rows.map(r => ['ภ.ง.ด.' + r.ven.tp, r.date, r.no, r.ven.name, r.ven.taxId, r.ven.address, Y.WT[r.type]?.[0], r.rate, b(r.base), b(r.tax)])],
  buyreport: () => { const f = range(); return [[BBY[S.bby], 'ก่อน VAT', 'VAT', 'รวม'], ...Y.report(S.js, f.from, f.to, S.bby).rows.map(r => [S.bby === 'acc' ? label(r.n) : r.n, b(r.base), b(r.vat), b(r.base + r.vat)])] },
};

async function sampleBuys(cid) { // ข้อมูลสมมติของบริษัทตัวอย่าง
  const ym = today().slice(0, 7), D = `${ym}-01`, who = { name: 'บริษัทตัวอย่าง จำกัด', taxId: '', branch: 'สำนักงานใหญ่', address: '99 ถนนตัวอย่าง กรุงเทพฯ' }, put = (p, d) => db.doc(`companies/${cid}/${p}`).set(d), due = V.addDays(D, 30);
  const vs = [['บริษัท ผู้ขายสมมติ จำกัด', '53'], ['คุณตัวอย่าง ผู้ให้เช่า', '3']].map(([name, tp]) => ({ id: newId(), name, taxId: '0000000000000', branch: tp === '53' ? 'สำนักงานใหญ่' : '', address: 'กรุงเทพฯ', days: 30, tp }));
  for (const { id, ...p } of vs) await put('vendors/' + id, p);
  const add = async (book, n, memo, lines, buy) => { const id = newId(), no = C.jvNo(book, D, n); if (buy.wt) buy.wt.no = C.jvNo('WT', D, 1); await put('journals/' + id, { book, date: D, memo, lines, buy: { ...buy, co: who }, no, status: 'posted', postedAt: new Date().toISOString() }); return { id, no } };
  const a = snapVen(vs[0]), r = snapVen(vs[1]), tax = (no, base, vat) => [{ no, date: D, base, vat }];
  const eq = { ven: a, ref: 'INV-001', due, lines: [{ a: '1530', d: 'คอมพิวเตอร์และโต๊ะ', base: 12000000 }], ap: '2120', base: 12000000, vat: 840000, total: 12840000, claims: tax('INV-001', 12000000, 840000) }, q = await add('OI', 1, 'ซื้ออุปกรณ์สำนักงาน', Y.billLines(eq), eq);
  const rn = { ven: r, ref: 'เช่า-1', due, lines: [{ a: '6210', d: 'ค่าเช่าสำนักงาน', base: 2000000 }], ap: '2120', base: 2000000, vat: 0, total: 2000000 }, rq = await add('OI', 2, 'ค่าเช่าสำนักงาน', Y.billLines(rn), rn);
  const pv = (v, x, b, wht) => ({ ven: v, bank: '1120', how: 'โอนเงิน', ref: '', alloc: [{ bill: x.id, no: x.no, ref: b.ref, what: b.lines[0].d, ap: '2120', pay: b.total, vat: b.vat, claim: 0, wht, wt: wht ? 'rent' : '' }], total: b.total, wht, fee: 0, claims: [], ...(wht ? { wt: { rows: [{ type: 'rent', rate: 5, base: b.base, tax: wht }] } } : {}) });
  let p = pv(a, q, eq, 0); await add('PV', 1, 'จ่ายค่าอุปกรณ์', Y.pvLines(p), p); p = pv(r, rq, rn, 100000); await add('PV', 2, 'จ่ายค่าเช่า', Y.pvLines(p), p);
  const it = [{ k: 'p2', d: 'เมล็ดกาแฟดิบ', q: 1000000, u: 'กก.', p: 20000, amt: 2000000 }], poId = newId(), poNo = C.jvNo('PO', D, 1);
  await put('purchases/' + poId, { type: 'PO', no: poNo, state: 'yes', ven: a, date: D, due, kind: 'goods', mode: 'ex', acc: '1160', items: it, disc: 0, base: 2000000, vat: 140000, total: 2140000, note: '', pr: '' });
  const g = { ven: a, po: poId, poNo, acc: '1160', ref: '', items: [{ i: 0, k: 'p2', d: it[0].d, u: 'กก.', q: 600000, amt: 1200000 }], total: 1200000 }; await add('GR', 1, `รับสินค้าตาม ${poNo}`, Y.grLines(g), g);
}

// ---------- คำสั่ง ----------
const goBuy = () => { if (view() !== 'buy') location.hash = 'buy'; draw() }, guard = () => { if (S.pd?.touched) { toast('บันทึกหรือปิดเอกสารที่ค้างอยู่ก่อน'); return true } S.pd = null };
const setState = (id, state) => run(() => puRef(id).update({ state }));
Object.assign(A, {
  bnew: e => { S.pd = newPd(e.dataset.t); S.bd = null; draw() }, bclose: () => leave(S.pd.touched, () => { S.pd = null }), bbackl: () => { S.bd = null; draw() },
  bdoc: e => { if (guard()) return; const d = S.pu.find(x => x.id === e.dataset.id && !x.no); if (d && !S.js.some(j => j.id === d.id)) S.pd = structuredClone(d.form); else S.bd = e.dataset.id; goBuy() },
  badd: () => { S.pd.items.push(S.pd.t === 'OI' ? { a: '', d: '', m: '' } : item0()); buyReady(); $(`#i${S.pd.items.length - 1}${S.pd.t === 'OI' ? 'a' : 'd'}`).focus() },
  brm: e => { S.pd.items.splice(+e.dataset.i, 1); if (!S.pd.items.length) S.pd.items.push(S.pd.t === 'OI' ? { a: '', d: '', m: '' } : item0()); S.pd.touched = 1; buyReady() },
  bsave: () => run(async () => { const { e, d } = readOrder(); errs(e); if (e.length) return; const s = S.pd, no = s.no || await reserve(s.t, d.date, s.id); s.no = no; await puRef(s.id).set({ ...d, no }); S.pd = null; S.bd = s.id; draw(); toast(`บันทึกแล้ว เลขที่ ${no}`) }),
  bdraft: () => run(async () => { const s = S.pd, R = READ[s.t](); if (!ven(s.ven)) return errs(['เลือกผู้ขาย']); const total = R.j.buy.total; if (!total) return errs(['ใส่จำนวนเงินก่อนบันทึก']); await puRef(s.id).set({ type: s.t, date: s.date, ven: snapVen(ven(s.ven)), total, ref: s.ref, form: { ...s, touched: 0 } }); S.pd = null; draw(); toast('บันทึกรออนุมัติแล้ว') }),
  bpost: () => run(async () => { const s = S.pd, { e, j } = READ[s.t](); if (!e.length) e.push(...C.check(j, S.coa, co().lockedThrough)); errs(e); if (e.length) return; const dr = S.pu.some(x => x.id === s.id), no = await post(j); S.pd = null; S.bd = j.id; goBuy(); toast(`บันทึกแล้ว เลขที่ ${no}`); if (dr) await puRef(j.id).delete().catch(() => {}) }),
  bdel: () => ask('<h2>ลบร่างนี้?</h2><p>ร่างที่ลบแล้วกู้คืนไม่ได้</p>', 'ลบร่าง', async () => { await puRef(S.pd.id).delete(); S.pd = null }),
  byes: e => setState(e.dataset.id, 'yes'), bno: e => setState(e.dataset.id, 'no'), bback: e => setState(e.dataset.id, 'wait'), bend: e => setState(e.dataset.id, 'closed'),
  bedit: e => { S.pd = loadOrder(S.pu.find(d => d.id === e.dataset.id)); S.bd = null; draw() },
  prpo: e => { const r = preq('PR', e.dataset.id); S.pd = { ...newPd('PO'), items: loadOrder(r).items, note: r.note, pr: r.id, touched: 1 }; S.bd = null; draw() },
  mkgr: e => { const p = preq('PO', e.dataset.id); S.pd = { t: 'GR', id: newId(), po: p.id, date: today(), ref: '', qs: Object.fromEntries(Y.po(p, S.js).lines.map(l => [l.i, l.left > 0 ? V.qtyFmt(l.left) : ''])) }; S.bd = null; draw() },
  mkpi: e => { const p = preq('PO', e.dataset.id), s = Y.po(p, S.js), g = p.kind !== 'service', bs = g ? s.open.reduce((t, x) => t + x.buy.total, 0) : s.baseLeft; S.pd = { t: 'PI', id: newId(), po: p.id, ven: p.ven.id, date: today(), days: String(V.days(p.date, p.due)), ref: '', mode: p.mode, grs: s.open.map(x => x.id), m: fmt(bs), vat: p.mode === 'no' ? '' : fmt(Math.round(bs * .07)), got: g ? '1' : '0', ...taxF, ok: 0 }; S.bd = null; draw() },
  paybill: e => { const b = Y.bills(S.js).find(x => x.id === e.dataset.id); startPv(b.ven.id, b.id); goBuy() }, payven: e => { if (guard()) return; startPv(e.dataset.id); goBuy() },
  pfull: e => { const b = pvBills().find(x => x.id === e.dataset.id), x = S.pd.rows[b.id]; x.pay = fmt(b.bal); $('#p-pay-' + b.id).value = x.pay; S.pd.touched = 1; whtAuto(b, x); btotal() },
  apven: e => { S.apc = e.dataset.id; if (view() === 'ap') draw() }, apback: () => { S.apc = null; draw() },
  newven: () => ask(venForm(), 'เพิ่มผู้ขาย', async v => { const id = newId(), p = cleanVen(v); await db.doc(`${base()}/vendors/${id}`).set(p); if (S.pd) { if (!ven(id)) S.vd = [...S.vd, { id, ...p }]; S.pd.ven = id; S.pd.days = String(p.days); S.pd.touched = 1 } }),
  editven: e => { const p = ven(e.dataset.id); ask(venForm(p), 'บันทึก', v => db.doc(`${base()}/vendors/${p.id}`).update(cleanVen(v, p.id))) },
  bvoid: e => { const j = S.js.find(x => x.id === e.dataset.id), used = () => Y.live(S.js, ['PI', 'PV', 'VC', 'VT']).filter(x => x.buy.grs?.includes(j.id) || x.buy.bill === j.id || x.buy.alloc?.some(a => a.bill === j.id)); if (C.isLocked(j.date, co().lockedThrough)) return toast('งวดของเอกสารนี้ล็อกแล้ว ต้องเปิดงวดก่อนจึงยกเลิกได้'); if (used().length) return toast(`ยกเลิก ${used().map(x => x.no).join(', ')} ก่อน`);
    ask(`<h2>ยกเลิก ${esc(j.no)}?</h2><p>เลขที่ยังอยู่ในระบบและขึ้นว่ายกเลิก รายการบัญชีถูกกลับทั้งใบ${j.buy.claims?.length || j.buy.wt ? ' ถ้ายื่นภาษีของเดือนนั้นแล้ว ต้องยื่นแบบเพิ่มเติมด้วย' : ''}</p>`, 'ยกเลิกเอกสาร', async () => { if (used().length) throw fail('มีเอกสารอื่นอ้างถึงใบนี้แล้ว'); await post({ id: newId(), date: j.date, book: 'RV', memo: `ยกเลิก ${j.no}`, lines: C.flip(j.lines), reversalOf: j.id }); toast('ยกเลิกแล้ว') }) },
  vc: e => { const id = e.dataset.id, B = () => Y.bills(S.js).find(x => x.id === id), v = B(); ask(`<h2>รับใบลดหนี้ของ ${esc(v.no)}</h2><p>ลดได้ไม่เกินยอดค้าง ก่อน VAT ${fmt(v.bal - v.vatLeft)}</p><label>เลขที่ใบลดหนี้ผู้ขาย<input name="ref" id="v-r" required maxlength="40"></label><label>วันที่<input type="date" name="date" id="v-d" required value="${today()}"></label><label>มูลค่าที่ลด ก่อน VAT<input name="base" id="v-b" inputmode="decimal" required></label><label>ลดจากบัญชี<select name="acc" id="v-a">${opt(Object.fromEntries(v.accs.map(a => [a, label(a)])))}</select></label><label>เหตุผล<input name="reason" id="v-w" required maxlength="200"></label>${retUi(boughtLeft(id))}`, 'บันทึกใบลดหนี้', async x => {
      const now = B(), n = C.money(x.base); if (!n) throw fail('ใส่จำนวนเงินให้ถูกต้อง'); if (!x.ref.trim() || !x.reason.trim()) throw fail('ใส่เลขที่และเหตุผล'); if (x.date < v.date) throw fail('วันที่ต้องไม่ก่อนวันที่บิล'); if (Y.live(S.js, ['VC']).some(j => j.buy.ven.id === v.ven.id && j.buy.ref === x.ref.trim())) throw fail('ใบลดหนี้เลขนี้บันทึกไปแล้ว');
      const c = Y.credit(now, n); if (c.total > now.bal || c.vat > now.vatLeft) throw fail(`เกินยอดค้าง ก่อน VAT ${fmt(now.bal - now.vatLeft)}`); const nid = newId(), s = { ...c, ven: v.ven, bill: id, billNo: v.no, ap: v.ap, acc: x.acc, ref: x.ref.trim(), reason: x.reason.trim(), co: seller(), claims: c.claimVat ? [{ no: x.ref.trim(), date: x.date, base: -c.claimBase, vat: -c.claimVat }] : [] };
      const ret = readRet(x, boughtLeft(id)); if (ret.length) { if (x.acc !== K.INV) throw fail('คืนสินค้าเข้าสต็อกต้องลดจากบัญชี ' + label(K.INV)); const sh = Y.share(ret.map(r => r.w), c.base); s.ret = ret.map((r, i) => ({ k: r.k, q: r.q, amt: sh[i] })) }
      const no = await post({ id: nid, date: x.date, book: 'VC', memo: `ลดหนี้ ${v.no}: ${s.reason}`, lines: Y.vcLines(s), buy: s }); S.bd = nid; toast(`บันทึกแล้ว เลขที่ ${no}`) }) },
  vt: e => { const id = e.dataset.id, B = () => Y.bills(S.js).find(x => x.id === id), v = B(); ask(`<h2>รับใบกำกับภาษีของ ${esc(v.no)}</h2><label>เลขที่ใบกำกับภาษี<input name="no" id="x-n" required maxlength="40"></label><label>วันที่ใบกำกับภาษี<input type="date" name="td" id="x-t" required value="${today()}"></label><label>VAT ตามใบกำกับ<input name="vat" id="x-v" inputmode="decimal" required value="${fmt(v.undue)}"></label><label>ใช้เป็นภาษีซื้อวันที่<input type="date" name="date" id="x-d" required value="${today()}"></label>`, 'บันทึกภาษีซื้อ', async x => {
      const now = B(), u = C.money(x.vat); if (!u || u > now.undue) throw fail(`VAT ต้องไม่เกิน ${fmt(now.undue)}`); if (x.date < v.date) throw fail('วันที่ต้องไม่ก่อนวันที่บิล'); const t = { no: x.no.trim(), date: x.td }, er = Y.checkTax(t, x.date, v.ven.id, S.js); if (er) throw fail(er);
      const nid = newId(), s = { ven: v.ven, bill: id, billNo: v.no, u, total: u, ref: t.no, claims: [{ ...t, base: Math.round(v.base * u / v.vat), vat: u }], co: seller() }, no = await post({ id: nid, date: x.date, book: 'VT', memo: `รับใบกำกับภาษี ${t.no} ${v.ven.name}`, lines: Y.vtLines(s), buy: s }); toast(`บันทึกแล้ว เลขที่ ${no}`) }) },
  closevat: () => { const ym = S.ym, end = C.monthEnd(ym), P = Y.pp30(S.js, ym); ask(`<h2>ปิดภาษี ${thMonth(ym)}</h2><p>โอนภาษีขาย ${fmt(P.o.vat)} และภาษีซื้อ ${fmt(P.i.vat)} เข้าบัญชีเจ้าหนี้กรมสรรพากร ณ วันที่ ${thDate(end)} หลังจากนี้ถ้ามีเอกสารเพิ่มในเดือนนี้ ต้องกลับรายการแล้วปิดใหม่</p>`, 'ปิดภาษี', async () => { needSure(); const N = Y.pp30(S.js, ym); if (N.done) throw fail('เดือนนี้ปิดภาษีแล้ว'); if (N.o.diff || N.i.diff) throw fail('ภาษียังไม่ตรงกับ GL'); const no = await post({ id: newId(), date: end, book: 'AJ', memo: `ปิดภาษีมูลค่าเพิ่ม ${thMonth(ym)}`, lines: N.lines, vatClear: ym }); toast(`ปิดภาษีแล้ว เลขที่ ${no}`) }) },
  bprint: () => { const o = curBuy(); preview(o.no, bpaper(o)) },
  bwt: () => { const o = curBuy(); preview(o.buy.wt.no, bpaper(o, 'WT', 'ฉบับที่ 1 สำหรับผู้ถูกหักภาษี ใช้แนบพร้อมแบบแสดงรายการภาษี') + bpaper(o, 'WT', 'ฉบับที่ 2 สำหรับผู้ถูกหักภาษี เก็บไว้เป็นหลักฐาน') + bpaper(o, 'WT', 'สำเนาสำหรับผู้หักภาษี')) },
});
const whtAuto = (b, x) => { const p = C.money(x.pay); x.wht = x.wt && p && p <= b.bal ? fmt(Math.round((p - Y.vatOf(b, p)) * Y.WT[x.wt][1] / 100)) : ''; $('#p-wht-' + b.id).value = x.wht };
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'bq') { S.bq = t.value; const p = document.createElement('div'); p.innerHTML = buy(); $('#blist').innerHTML = p.querySelector('#blist').innerHTML; return }
  const s = S.pd; if (!s || !t.closest('#pf')) return; s.touched = 1;
  if (t.dataset.b) s[t.dataset.b] = t.value; else if (t.dataset.k) s.items[+t.closest('[data-i]').dataset.i][t.dataset.k] = t.value; else if (t.dataset.q) s.qs[t.dataset.q] = t.value;
  else if (t.dataset.p) { const id = t.closest('.pr').dataset.id, x = s.rows[id]; x[t.dataset.p] = t.value; if (t.dataset.p === 'wt' || t.dataset.p === 'pay') whtAuto(pvBills().find(b => b.id === id), x) }
  else if ('ok' in t.dataset) s.ok = t.checked ? 1 : 0; else if (t.dataset.gr) { s.grs = t.checked ? [...s.grs, t.dataset.gr] : s.grs.filter(g => g !== t.dataset.gr); const sum = Y.po(preq('PO', s.po), S.js).open.filter(g => s.grs.includes(g.id)).reduce((a, g) => a + g.buy.total, 0); s.m = fmt(sum); $('#b-m').value = s.m; if (s.mode !== 'no') { s.vat = fmt(Math.round(sum * .07)); $('#b-vat').value = s.vat } }
  if (t.dataset.b === 'm' && s.t === 'PI' && s.mode !== 'no') { const m = C.money(s.m); if (m) { s.vat = fmt(Math.round(m * .07)); $('#b-vat').value = s.vat } }
  btotal();
});
document.addEventListener('change', e => {
  const t = e.target, s = S.pd; if (t.id === 'bty') { S.bty = t.value; draw() } else if (t.id === 'bby') { S.bby = t.value; draw() }
  if (!s || !t.closest('#pf')) return;
  if (t.dataset.b === 'kind') { s.acc = t.value === 'goods' ? '1160' : '5120'; draw() } else if (t.dataset.b === 'mode' || t.dataset.b === 'got') { if (s.got === '1' && !s.taxNo) { s.taxNo = s.ref; s.taxDate = s.date } draw() }
  else if (t.dataset.b === 'ven') { const p = ven(t.value); if (p && 'days' in s) { s.days = String(p.days); $('#b-days').value = s.days } }
});

// จำนวนที่ยังคืนผู้ขายได้ นับจากใบรับสินค้าของบิลนี้
function boughtLeft(id) {
  const pi = S.js.find(j => j.id === id).buy, m = new Map();
  if (pi.acc !== K.INV) return [];
  for (const g of pi.grs || []) for (const i of S.js.find(j => j.id === g)?.buy.items || []) if (i.k) { const r = m.get(i.k) || { k: i.k, q: 0, amt: 0 }; r.q += i.q; r.amt += i.amt; m.set(i.k, r) }
  const out = [...m.values()].map(r => ({ ...r, unit: r.amt / r.q }));
  for (const j of Y.live(S.js, ['VC'])) if (j.buy.bill === id) for (const t of j.buy.ret || []) { const r = out.find(x => x.k === t.k); if (r) r.q -= t.q }
  return out.filter(r => r.q > 0);
}
