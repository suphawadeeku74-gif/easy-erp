// เงินมัดจำ ทะเบียนเช็ค ภ.พ.36 และภาษีเงินได้นิติบุคคล
const banksOf = v => Object.keys(S.coa).filter(a => S.coa[a].t === 'A' && S.coa[a].on && /^11[0-3]/.test(a)).sort().map(a => `<option value="${esc(a)}"${a === v ? ' selected' : ''}>${esc(label(a))}</option>`).join('');
const mustAcc = as => { for (const a of as) if (!S.coa[a]?.on) throw fail(`บัญชี ${a} ไม่มีในผังบัญชีหรือปิดใช้งานอยู่`) };
const liveOf = key => S.js.filter(j => j.status === 'posted' && j[key] && !j.reversalOf && !C.reversedBy(S.js, j.id));
const table = (head, body, empty, cols) => `<div class="scroll gap"><table><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${cols}" class="mut">${empty}</tr>`}</tbody></table></div>`;
const askToday = (html, ok, cb) => { ask(html, ok, async v => { needSure(); if (!C.validDate(v.date)) throw fail('ใส่วันที่'); await cb(v) }); $('#m-date').value = today() };
const dayF = t => `<label>${t || 'วันที่'}<input type="date" name="date" id="m-date" required></label>`;
const amtF = '<label>จำนวนเงิน<input name="amt" id="m-amt" inputmode="decimal" required></label>';
const amount = v => { const a = C.money(v); if (!a || a < 0) throw fail('จำนวนเงินไม่ถูกต้อง'); return a };
const payVoid = e => { const j = S.js.find(x => x.id === e.dataset.id); ask(`<h2>ยกเลิก ${esc(j.no)}?</h2><p>ระบบสร้างรายการกลับบัญชี ใบเดิมยังอยู่</p>`, 'ยกเลิกรายการ', async () => { needSure(); await post({ id: newId(), date: C.isLocked(j.date, co().lockedThrough) ? today() : j.date, book: 'JV', memo: `กลับรายการ ${j.no}`, lines: C.flip(j.lines), reversalOf: j.id }) }) };

// ---------- เงินมัดจำ ----------
const DEP = { in: { acc: '2150', sign: -1, t: 'รับมัดจำจากลูกค้า', type: 'c' }, out: { acc: '1250', sign: 1, t: 'จ่ายมัดจำให้ผู้ขาย', type: 'v' } };
function depBalances(kind) {
  const d = DEP[kind], of = partyIndex(), m = new Map();
  for (const j of S.js) if (j.status === 'posted') for (const l of j.lines) if (l.a === d.acc) {
    const p = l.p ? partyOfRef(l.p) : of(j.id), x = m.get(p.key) || { ...p, v: 0 }; x.v += d.sign * (l.dr - l.cr); m.set(p.key, x);
  }
  return [...m.values()].filter(x => x.v).sort((a, b) => a.name.localeCompare(b.name, 'th'));
}
const depRef = p => (p.type === 'c' ? 'c:' : 'v:') + p.key.slice(1);
function deposit() {
  const block = kind => { const rows = depBalances(kind);
    return `<h2 class="gap">${kind === 'in' ? 'เงินรับล่วงหน้าคงเหลือ (2150)' : 'เงินมัดจำจ่ายคงเหลือ (1250)'}</h2>${table('<th>คู่ค้า<th class="n">คงเหลือ<th>', rows.map(p => `<tr><td>${esc(p.name)}<td class="n">${fmt(p.v)}<td class="n">${p.type !== 'n' && p.v > 0 ? `<button data-a="depback" data-k="${kind}" data-p="${esc(depRef(p))}" data-max="${p.v}">คืนเงิน</button>` : ''}</tr>`).join(''), 'ไม่มียอดคงเหลือ', 3)}` };
  const list = liveOf('dep').sort((a, b) => a.date < b.date ? 1 : -1).map(j => `<tr><td>${thDate(j.date)}<td>${jl(j.id, j.no)}<td>${esc(j.memo)}<td class="n">${fmt(j.lines.reduce((t, l) => t + l.dr, 0))}<td class="n"><button data-a="extvoid" data-id="${esc(j.id)}">ยกเลิก</button></tr>`).join('');
  return `<div class="row"><h1>เงินมัดจำ / รับล่วงหน้า</h1><button class="go" data-a="depnew" data-k="in">รับมัดจำ</button><button data-a="depnew" data-k="out">จ่ายมัดจำ</button></div>
  <p class="mut">ตัดมัดจำกับใบแจ้งหนี้: ตอนออกใบเสร็จหรือใบสำคัญจ่าย เลือกบัญชีเงินเป็น 2150 หรือ 1250 ยอดลูกหนี้ เจ้าหนี้ และมัดจำจะลดพร้อมกัน ใบกำกับภาษีของเงินมัดจำต้องออกแยกเอง</p>
  ${block('in')}${block('out')}<h2 class="gap">รายการรับ จ่าย คืน</h2>${table('<th>วันที่<th>เลขที่<th>รายการ<th class="n">จำนวนเงิน<th>', list, 'ยังไม่มีรายการ', 5)}`;
}
async function depPost(kind, ref, date, amt, bank, back, note) {
  const d = DEP[kind]; mustAcc([d.acc, bank]);
  const dep = { a: d.acc, d: '', p: ref }, money = { a: bank, d: '' }, debitDep = (kind === 'out') !== back;
  const lines = debitDep ? [{ ...dep, dr: amt, cr: 0 }, { ...money, dr: 0, cr: amt }] : [{ ...money, dr: amt, cr: 0 }, { ...dep, dr: 0, cr: amt }];
  await post({ id: newId(), date, book: 'JV', memo: `${back ? 'คืนมัดจำ' : d.t} ${partyName(ref)}${note ? ' ' + note : ''}`, lines, dep: { kind, p: ref, back } });
}

// ---------- ทะเบียนเช็ค (ทะเบียนคุม ไม่ลงบัญชี) ----------
const CK = { in: 'เช็ครับ', out: 'เช็คจ่าย' }, CKS = { wait: 'รอขึ้นเงิน', ok: 'ผ่านแล้ว', back: 'คืน / ยกเลิก' };
function cheques() {
  const all = [...(S.ck || [])].sort((a, b) => a.date < b.date ? -1 : 1);
  const block = dir => { const rows = all.filter(c => c.dir === dir), wait = rows.filter(c => c.state === 'wait').reduce((t, c) => t + c.amt, 0);
    return `<h2 class="gap">${CK[dir]} · รอขึ้นเงิน ${fmt(wait)}</h2>${table('<th>วันที่บนเช็ค<th>เลขที่เช็ค<th>ธนาคาร<th>คู่ค้า<th class="n">จำนวนเงิน<th>สถานะ<th>', rows.map(c => `<tr><td>${thDate(c.date)}<td>${esc(c.num)}<td>${esc(c.bank)}<td>${esc(c.party)}<td class="n">${fmt(c.amt)}<td>${CKS[c.state]}${c.state === 'wait' && c.date <= today() ? ' <span class="tag">ถึงกำหนด</span>' : ''}<td class="n"><button data-a="ckedit" data-id="${esc(c.id)}">แก้ไข</button></tr>`).join(''), 'ยังไม่มีเช็ค', 7)}` };
  return `<div class="row"><h1>ทะเบียนเช็ค</h1><button class="go" data-a="cknew">บันทึกเช็ค</button></div><p class="mut">ใช้คุมเช็คและวันครบกำหนด การลงบัญชียังทำที่ใบเสร็จ ใบสำคัญจ่าย หรือ JV</p>${block('in')}${block('out')}`;
}
const ckForm = c => `<h2>${c.id ? 'แก้ไขเช็ค' : 'บันทึกเช็ค'}</h2><label>ประเภท<select name="dir">${opt(CK, c.dir || 'in')}</select></label>${dayF('วันที่บนเช็ค')}<label>เลขที่เช็ค<input name="num" id="k-num" required maxlength="30" value="${esc(c.num)}"></label><label>ธนาคาร / สาขา<input name="bank" maxlength="80" value="${esc(c.bank)}"></label><label>ชื่อลูกค้า / ผู้ขาย<input name="party" id="k-party" required maxlength="120" list="k-pl" value="${esc(c.party)}"></label><datalist id="k-pl">${[...S.pt, ...S.vd].map(p => `<option value="${esc(p.name)}">`).join('')}</datalist>${amtF}<label>สถานะ<select name="state">${opt(CKS, c.state || 'wait')}</select></label>`;
function ckAsk(c) {
  askToday(ckForm(c), 'บันทึก', async v => { const id = c.id || newId(); await db.doc(`${base()}/cheques/${id}`).set({ dir: v.dir, date: v.date, num: v.num.trim(), bank: v.bank.trim(), party: v.party.trim(), amt: amount(v.amt), state: v.state }) });
  if (c.id) { $('#m-date').value = c.date; $('#m-amt').value = fmt(c.amt) }
}

// ---------- ภ.พ.36 ----------
function pp36() {
  const ym = S.ym36 ||= today().slice(0, 7), rows = liveOf('p36').filter(j => j.date.startsWith(ym)), sum = k => rows.reduce((t, j) => t + j.p36[k], 0);
  return `<div class="row"><h1>ภ.พ.36</h1><button class="go" data-a="p36new">บันทึกจ่าย ภ.พ.36</button></div><div class="row gap"><label>เดือนที่นำส่ง<input type="month" id="ym36" value="${ym}"></label></div>
  <p class="mut">ภาษีมูลค่าเพิ่มที่นำส่งแทนผู้ให้บริการในต่างประเทศ ยื่นภายในวันที่ 7 ของเดือนถัดจากเดือนที่จ่ายค่าบริการ กิจการจด VAT นำไปเป็นภาษีซื้อของเดือนที่นำส่งได้</p>
  ${table('<th>วันที่นำส่ง<th>เลขที่ใบเสร็จ<th>ผู้ให้บริการ<th class="n">ค่าบริการ<th class="n">VAT 7%<th>รายการ<th>', rows.map(j => `<tr><td>${thDate(j.date)}<td>${esc(j.p36.ref)}<td>${esc(j.p36.name)}<td class="n">${fmt(j.p36.base)}<td class="n">${fmt(j.p36.vat)}<td>${jl(j.id, j.no)}<td class="n"><button data-a="extvoid" data-id="${esc(j.id)}">ยกเลิก</button></tr>`).join('') + (rows.length ? `<tr class="sum"><td colspan="3">รวม<td class="n">${fmt(sum('base'))}<td class="n">${fmt(sum('vat'))}<td><td></tr>` : ''), 'เดือนนี้ยังไม่มีรายการ', 7)}`;
}

// ---------- ภาษีเงินได้นิติบุคคล ----------
const citTax = (profit, sme) => { const p = Math.max(profit, 0); return Math.round(sme ? Math.max(Math.min(p, 300000000) - 30000000, 0) * 0.15 + Math.max(p - 300000000, 0) * 0.2 : p * 0.2) };
function citCalc() {
  const c = co(), x = S.cit ||= { form: '50', fy: C.fyStart(today(), c.startMonth), add: '', less: '', loss: '', forecast: '', paid: '', sme: true };
  const from = x.fy + '-01', end = C.monthEnd(C.addMonths(x.fy, 11)), half = C.monthEnd(C.addMonths(x.fy, 5)), m = v => C.money(v) || 0;
  const profit = to => { const I = C.income(S.js, S.coa, from, to), t = I.X.rows.find(r => r.a === '6610')?.v || 0; return I.net + t };
  const wht = bals(j => j.date <= (x.form === '51' ? half : end) && j.date >= from && j.book !== 'CL')['1220'] || 0;
  const book = profit(x.form === '51' ? half : end), forecast = x.forecast ? m(x.forecast) : book * 2;
  const taxable = x.form === '51' ? forecast + m(x.add) - m(x.less) - m(x.loss) : book + m(x.add) - m(x.less) - m(x.loss);
  const full = citTax(taxable, x.sme), tax = x.form === '51' ? Math.round(full / 2) : full, paid = x.form === '50' ? x.paid ? m(x.paid) : taxPaid('cit51', x.fy) : 0;
  return { x, from, end, half, book, forecast, taxable, full, tax, wht, paid, pay: tax - wht - paid };
}
function cit() {
  const r = citCalc(), x = r.x, done = liveOf('cit').find(j => j.cit.fy === x.fy);
  const inp = (k, t, ph) => `<label>${t}<input class="n" inputmode="decimal" data-cit="${k}" id="cit-${k}" value="${esc(x[k])}" placeholder="${ph || ''}"></label>`;
  const row = (t, v, cls) => `<tr${cls ? ` class="${cls}"` : ''}><td>${t}<td class="n">${fmt(v)}</tr>`, m = v => C.money(v) || 0;
  return `<div class="row"><h1>ภาษีเงินได้นิติบุคคล</h1></div><div class="row gap"><label>แบบ<select data-cit="form" id="cit-form">${opt({ 50: 'ภ.ง.ด.50 (ทั้งปี)', 51: 'ภ.ง.ด.51 (ครึ่งปี)' }, x.form)}</select></label><label>เดือนเริ่มรอบบัญชี<input type="month" data-cit="fy" id="cit-fy" value="${x.fy}"></label><label class="check"><input type="checkbox" data-cit="sme" id="cit-sme"${x.sme ? ' checked' : ''}> SME (ทุนชำระแล้วไม่เกิน 5 ล้าน และรายได้ไม่เกิน 30 ล้าน)</label></div>
  <div class="row gap">${x.form === '51' ? inp('forecast', 'ประมาณกำไรทั้งปี', fmt(r.book * 2)) : ''}${inp('add', 'บวกกลับรายจ่ายต้องห้าม')}${inp('less', 'หักรายได้/รายจ่ายที่ได้สิทธิเพิ่ม')}${inp('loss', 'ขาดทุนสะสมยกมาไม่เกิน 5 ปี')}${x.form === '50' ? inp('paid', 'ภาษีที่จ่ายตาม ภ.ง.ด.51', r.paid ? fmt(r.paid) : '') : ''}</div>
  <div class="scroll gap"><table><tbody>${row(`กำไรก่อนภาษีตามบัญชี ${thDate(r.from)} ถึง ${thDate(x.form === '51' ? r.half : r.end)}`, r.book)}${x.form === '51' ? row('ประมาณกำไรทั้งปี', r.forecast) : ''}${row('บวกกลับ', m(x.add))}${row('หัก', -m(x.less) - m(x.loss))}${row('กำไรสุทธิทางภาษี', r.taxable, 'sum')}${row(x.form === '51' ? 'ภาษีครึ่งปี' : 'ภาษีทั้งปี', r.tax)}${row('หัก ภาษีถูกหัก ณ ที่จ่าย (1220)', -r.wht)}${x.form === '50' ? row('หัก ภาษีครึ่งปีที่จ่ายแล้ว', -r.paid) : ''}${row(r.pay < 0 ? 'ภาษีชำระเกิน' : 'ภาษีต้องชำระ', Math.abs(r.pay), 'sum')}</tbody></table></div>
  ${x.form === '50' ? done ? `<p class="gap">ตั้งภาษีค้างจ่ายแล้ว ${jl(done.id, done.no)}</p>` : r.tax ? '<div class="row gap"><button class="go" data-a="citpost">ตั้งภาษีค้างจ่ายสิ้นปี</button></div>' : '' : ''}
  ${x.form === '51' ? taxPayUi('cit51', x.fy, Math.max(r.pay, 0)) : done ? taxPayUi('cit50', x.fy, Math.max(done.lines.filter(l => l.a === '2250').reduce((t, l) => t + l.cr - l.dr, 0) - taxPaid('cit51', x.fy), 0)) : ''}
  <p class="mut">เป็นตัวเลขประมาณการเพื่อช่วยเตรียมแบบ ต้องตรวจรายการปรับปรุงทางภาษีและอัตราที่ใช้กับรอบบัญชีนั้นก่อนยื่น</p>`;
}

document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'ym36' && /^\d{4}-\d{2}$/.test(t.value)) { S.ym36 = t.value; draw() }
  else if (t.dataset.cit && S.cit) { if (t.dataset.cit === 'fy' && !/^\d{4}-\d{2}$/.test(t.value)) return; S.cit[t.dataset.cit] = t.type === 'checkbox' ? t.checked : t.value; setTimeout(draw) }
});
Object.assign(A, {
  extvoid: payVoid,
  depnew: e => {
    const kind = e.dataset.k, d = DEP[kind], list = kind === 'in' ? S.pt : S.vd.filter(p => !isEmp(p));
    if (!list.length) return toast(kind === 'in' ? 'ตั้งค่าลูกค้าก่อน' : 'ตั้งค่าผู้ขายก่อน');
    askToday(`<h2>${d.t}</h2><label>${kind === 'in' ? 'ลูกค้า' : 'ผู้ขาย'}<select name="who" id="d-who" required><option value="">เลือก</option>${opt(Object.fromEntries(list.map(p => [p.id, p.name])), '')}</select></label>${dayF()}${amtF}<label>บัญชีเงิน<select name="bank">${banksOf('1120')}</select></label><label>หมายเหตุ<input name="note" maxlength="120"></label>`, 'บันทึก', async v => {
      if (!list.some(p => p.id === v.who)) throw fail('เลือกคู่ค้า'); await depPost(kind, `${d.type}:${v.who}`, v.date, amount(v.amt), v.bank, false, v.note.trim()) });
  },
  depback: e => {
    const { k, p, max } = e.dataset;
    askToday(`<h2>คืนมัดจำ ${esc(partyName(p))}</h2><p>คงเหลือ ${fmt(+max)}</p>${dayF()}${amtF}<label>บัญชีเงิน<select name="bank">${banksOf('1120')}</select></label>`, 'บันทึกคืนเงิน', async v => {
      const a = amount(v.amt), have = depBalances(k).find(x => depRef(x) === p)?.v || 0; if (a > have) throw fail(`คืนได้ไม่เกิน ${fmt(have)}`); await depPost(k, p, v.date, a, v.bank, true) });
  },
  cknew: () => ckAsk({}), ckedit: e => ckAsk(S.ck.find(c => c.id === e.dataset.id)),
  p36new: () => askToday(`<h2>บันทึกจ่าย ภ.พ.36</h2><label>ผู้ให้บริการในต่างประเทศ<input name="name" id="p-name" required maxlength="120"></label>${dayF('วันที่นำส่ง (ตามใบเสร็จสรรพากร)')}<label>เลขที่ใบเสร็จ<input name="ref" id="p-ref" required maxlength="40"></label><label>ค่าบริการ (บาท ไม่รวม VAT)<input name="base" id="p-base" inputmode="decimal" required></label><label>จ่ายจาก<select name="bank">${banksOf('1120')}</select></label>`, 'บันทึก', async v => {
    const b = amount(v.base), vat = Math.round(b * 0.07), name = v.name.trim(), ref = v.ref.trim(), vc = vatCo(), acc = vc ? '1210' : '6390';
    if (liveOf('p36').some(j => j.p36.ref === ref)) throw fail('เลขที่ใบเสร็จนี้บันทึกแล้ว'); mustAcc([acc, v.bank]);
    await post({ id: newId(), date: v.date, book: 'JV', memo: `ภ.พ.36 ${name} ${ref}`, lines: [{ a: acc, d: ref, dr: vat, cr: 0 }, { a: v.bank, d: '', dr: 0, cr: vat }], p36: { name, ref, base: b, vat, ...(vc ? { claims: [{ no: ref, date: v.date, base: b, vat, ven: { name: `กรมสรรพากร (ภ.พ.36 ${name})`, taxId: '', branch: '' } }] } : {}) } });
  }),
  citpost: () => {
    const r = citCalc(), used = Math.min(r.wht, r.tax);
    ask(`<h2>ตั้งภาษีเงินได้ค้างจ่าย</h2><p>ภาษีทั้งปี ${fmt(r.tax)} วันที่ ${thDate(r.end)} ตัดภาษีถูกหัก ${fmt(used)}</p>`, 'ลงบัญชี', async () => {
      needSure(); if (liveOf('cit').some(j => j.cit.fy === r.x.fy)) throw fail('ตั้งภาษีของรอบนี้แล้ว'); if (closeOf(r.end)) throw fail('รอบนี้ปิดบัญชีแล้ว กลับรายการปิดบัญชีก่อน'); mustAcc(['6610', '2250', ...(used ? ['1220'] : [])]);
      const lines = [{ a: '6610', d: '', dr: r.tax, cr: 0 }, ...(used ? [{ a: '1220', d: '', dr: 0, cr: used }] : []), ...(r.tax > used ? [{ a: '2250', d: '', dr: 0, cr: r.tax - used }] : [])];
      await post({ id: newId(), date: r.end, book: 'JV', memo: `ภาษีเงินได้นิติบุคคล รอบสิ้นสุด ${thDate(r.end)}`, lines, cit: { fy: r.x.fy, taxable: r.taxable, tax: r.tax } });
    });
  },
});
const ExtraViews = { deposit, cheques, pp36, cit };

// ---------- จ่ายภาษี: ภ.พ.30, ภ.ง.ด.3 / 53, ภ.ง.ด.51 / 50 ----------
const TAXPAY = { vat: ['ภ.พ.30', '2220'], wht3: ['ภ.ง.ด.3', '2230'], wht53: ['ภ.ง.ด.53', '2230'], cit51: ['ภ.ง.ด.51', '2250'], cit50: ['ภ.ง.ด.50', '2250'] };
const taxPays = (kind, period) => liveOf('taxpay').filter(j => j.taxpay.kind === kind && j.taxpay.period === period);
const taxPaid = (kind, period) => taxPays(kind, period).reduce((t, j) => t + j.taxpay.amt, 0);
const periodText = (kind, p) => kind.startsWith('cit') ? `รอบบัญชีเริ่ม ${thMonth(p)}` : thMonth(p);
// รายการที่จ่ายแล้ว + ปุ่มจ่ายยอดคงค้าง
function taxPayUi(kind, period, due) {
  const [name] = TAXPAY[kind], done = taxPays(kind, period), left = due - taxPaid(kind, period);
  const list = done.map(j => `<span>จ่าย ${name} แล้ว ${fmt(j.taxpay.amt)} ${jl(j.id, j.no)} วันที่ ${thDate(j.date)} <button data-a="extvoid" data-id="${esc(j.id)}">ยกเลิก</button></span>`).join('');
  const btn = left > 0 ? `<button class="go" data-a="taxpay" data-k="${kind}" data-p="${esc(period)}" data-due="${left}">บันทึกจ่าย ${name} ${fmt(left)}</button>` : left < 0 ? `<span class="bad">จ่าย ${name} เกินยอด ${fmt(-left)} ตรวจรายการ</span>` : '';
  return list || btn ? `<div class="row gap">${list}${btn}</div>` : '';
}
Object.assign(A, {
  taxpay: e => {
    const { k, p } = e.dataset, due = +e.dataset.due, [name, acc] = TAXPAY[k];
    askToday(`<h2>จ่าย ${name} ${periodText(k, p)}</h2>${dayF('วันที่จ่าย')}<label>ภาษีที่จ่าย<input name="amt" id="m-amt" inputmode="decimal" required></label><label>เงินเพิ่ม / เบี้ยปรับ (ถ้ามี)<input name="fine" id="m-fine" inputmode="decimal"></label><label>จ่ายจาก<select name="bank">${banksOf('1120')}</select></label>`, 'บันทึกจ่าย', async v => {
      const amt = amount(v.amt), fine = C.money(v.fine); if (fine === null || fine < 0) throw fail('เงินเพิ่มไม่ถูกต้อง');
      if (amt > due) throw fail(`ยอดค้างจ่าย ${fmt(due)}`); mustAcc([acc, v.bank, ...(fine ? ['6390'] : [])]);
      await post({ id: newId(), date: v.date, book: 'JV', memo: `จ่าย ${name} ${periodText(k, p)}`, lines: [{ a: acc, d: name, dr: amt, cr: 0 }, ...(fine ? [{ a: '6390', d: 'เงินเพิ่ม / เบี้ยปรับภาษี', dr: fine, cr: 0 }] : []), { a: v.bank, d: '', dr: 0, cr: amt + fine }], taxpay: { kind: k, period: p, amt } });
    });
    $('#m-amt').value = fmt(due);
  },
});
