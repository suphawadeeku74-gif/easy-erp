// หน้าจอสินทรัพย์ถาวร ค่าเสื่อมราคา และรายการประจำ
const fax = id => S.fx.find(a => a.id === id), faRef = id => db.doc(`${base()}/assets/${id}`), rtRef = id => db.doc(`${base()}/recurring/${id}`);
const accPick = (re, v, none) => (none ? '<option value="">ไม่คิดค่าเสื่อม</option>' : '') + accOpt(a => re.test(a), v);
const catName = a => Fa.CATS[a.cat]?.[0] || a.cat;
// บรรทัดซื้อที่ลงบัญชีสินทรัพย์แต่ยังไม่ขึ้นทะเบียน
function unreg() {
  const have = new Set(S.fx.map(a => a.src)), accs = new Set(Object.values(Fa.CATS).map(c => c[1]));
  return Buy.live(S.js, ['OI']).flatMap(j => j.buy.lines.map((l, n) => ({ src: j.id + ':' + n, id: j.id, no: j.no, date: j.date, d: l.d, acc: l.a, cost: l.base }))).filter(x => accs.has(x.acc) && !have.has(x.src));
}
const faForm = (a, x) => {
  const cat = a?.cat || (x && Object.keys(Fa.CATS).find(k => Fa.CATS[k][1] === x.acc)) || 'equip', c = Fa.CATS[cat], v = a || { code: `FA-${String(S.fx.length + 1).padStart(3, '0')}`, name: x?.d || '', start: x?.date || today(), cost: x?.cost, life: c[3], salvage: 100, acc: c[1], accum: c[2], exp: Fa.EXP, openAccum: 0, openDate: '' };
  const I = (k, t, val, ex = '') => `<label>${t}<input name="${k}" id="f-${k}" value="${esc(val)}" ${ex}></label>`;
  return `<h2>${a ? 'แก้ไขสินทรัพย์' : 'ขึ้นทะเบียนสินทรัพย์'}</h2>${I('code', 'รหัส', v.code, 'maxlength="30" required')}${I('name', 'ชื่อสินทรัพย์', v.name, 'maxlength="200" required')}<label>ประเภท<select name="cat" id="f-cat">${opt(Object.fromEntries(Object.entries(Fa.CATS).map(([k, c]) => [k, c[0]])), cat)}</select></label>${I('start', 'วันที่เริ่มใช้งาน', v.start, 'type="date" required')}${I('cost', 'ราคาทุน (ไม่รวม VAT ที่ขอคืน)', v.cost ? fmt(v.cost) : '', 'inputmode="decimal" required')}${I('life', 'อายุใช้งาน (ปี) 0 = ไม่คิดค่าเสื่อม', v.life, 'inputmode="numeric" required')}${I('salvage', 'ราคาซาก', fmt(v.salvage) === '-' ? '0' : fmt(v.salvage), 'inputmode="decimal"')}
  <label>บัญชีสินทรัพย์<select name="acc" id="f-acc">${accPick(/^15/, v.acc)}</select></label><label>บัญชีค่าเสื่อมสะสม<select name="accum" id="f-accum">${accPick(/^15/, v.accum, true)}</select></label><label>บัญชีค่าเสื่อมราคา<select name="exp" id="f-exp">${accOpt((x, t) => t === 'X', v.exp)}</select></label>
  <details${v.openAccum ? ' open' : ''}><summary>ใช้มาก่อนเริ่มระบบ (ค่าเสื่อมสะสมยกมา)</summary>${I('openAccum', 'ค่าเสื่อมสะสมยกมา', v.openAccum ? fmt(v.openAccum) : '', 'inputmode="decimal"')}${I('openDate', 'ยอดยกมาคิดถึงวันที่', v.openDate, 'type="date"')}</details>${S.dm?.length ? `<label>แผนก / โครงการ<select name="pj">${dimOpts(a?.pj)}</select></label>` : ''}`;
};
function cleanFa(v, id, src) {
  const code = v.code.trim(), name = v.name.trim(), cost = C.money(v.cost), salvage = C.money(v.salvage), openAccum = C.money(v.openAccum), life = v.cat === 'land' ? 0 : +v.life;
  if (!code || !name) throw fail('ใส่รหัสและชื่อ'); if (S.fx.some(a => a.id !== id && a.code === code)) throw fail('มีรหัสนี้แล้ว'); if (!C.validDate(v.start)) throw fail('ใส่วันที่เริ่มใช้'); if (!cost) throw fail('ใส่ราคาทุน');
  if (!Number.isInteger(life) || life < 0 || life > 60) throw fail('อายุใช้งานต้องเป็นจำนวนปี 0-60'); if (salvage === null || openAccum === null || salvage + openAccum > cost) throw fail('ราคาซากและค่าเสื่อมยกมารวมกันต้องไม่เกินราคาทุน');
  if (life && !v.accum) throw fail('เลือกบัญชีค่าเสื่อมสะสม'); if (openAccum && (!C.validDate(v.openDate) || v.openDate < v.start)) throw fail('ใส่วันที่ของยอดค่าเสื่อมยกมา');
  return { code, name, cat: v.cat, start: v.start, cost, salvage, life, acc: v.acc, accum: life || openAccum ? v.accum : '', exp: v.exp, openAccum, openDate: openAccum ? v.openDate : '', src: src || '', pj: v.pj ?? fax(id)?.pj ?? '' };
}

// ---------- ทะเบียนสินทรัพย์ ----------
function assets() {
  if (S.aid && fax(S.aid)) return faCard(fax(S.aid));
  const K2 = Fa.check(S.fx, S.js), rows = [...S.fx].sort((a, b) => a.code.localeCompare(b.code, 'th')).map(a => [a, Fa.state(a, S.js)]), U = unreg(), bad = K2.costDiff || K2.accumDiff;
  return `<div class="row"><h1>ทะเบียนสินทรัพย์</h1><button class="go" data-a="newfa">เพิ่มสินทรัพย์</button>${csvBtn('assets')}</div>
  ${big([['ราคาทุน', K2.cost], ['ค่าเสื่อมสะสม', K2.accum], ['มูลค่าสุทธิ', K2.cost - K2.accum], ['เทียบกับ GL', bad ? 'ไม่ตรง' : 'ตรงกัน', bad]])}
  ${bad ? `<p class="bad">ราคาทุนใน GL ต่างจากทะเบียน ${sm(K2.costDiff)} ค่าเสื่อมสะสมต่าง ${sm(K2.accumDiff)} ตรวจว่าขึ้นทะเบียนครบ และยอดยกมาอยู่ใน JV ยอดยกมาแล้ว</p>` : ''}
  ${U.length ? `<h2 class="gap">ซื้อแล้ว ยังไม่ขึ้นทะเบียน</h2><table><tbody>${U.map(x => `<tr><td>${thDate(x.date)}<td>${bl(x.id, x.no)}<td>${esc(x.d)}<td class="n">${fmt(x.cost)}<td class="n"><button data-a="regfa" data-src="${esc(x.src)}">ขึ้นทะเบียน</button></tr>`).join('')}</tbody></table>` : ''}
  ${rows.length ? `<div class="scroll gap"><table class="wide"><thead><tr><th>รหัส<th>ชื่อ<th>ประเภท<th>เริ่มใช้<th class="n">ราคาทุน<th class="n">ค่าเสื่อมสะสม<th class="n">สุทธิ<th></tr></thead><tbody>${rows.map(([a, s]) => `<tr><td><a href="#assets" data-a="fa" data-id="${esc(a.id)}">${esc(a.code)}</a><td>${esc(a.name)}<td>${esc(catName(a))}<td>${thDate(a.start)}<td class="n">${fmt(a.cost)}<td class="n">${fmt(s.accum)}<td class="n">${s.out ? '-' : fmt(s.nbv)}<td>${s.out ? '<span class="tag">จำหน่ายแล้ว</span>' : ''}</tr>`).join('')}</tbody></table></div>` : '<p class="gap mut">ยังไม่มีสินทรัพย์</p>'}`;
}
function faCard(a) {
  const s = Fa.state(a, S.js), y0 = +a.start.slice(0, 4), sched = [];
  if (a.life) for (let y = y0, prev = a.openAccum || 0; y <= y0 + a.life; y++) { if (a.openDate && `${y}-12-31` <= a.openDate) continue; const c = Fa.cum(a, `${y}-12-31`); if (c !== prev) sched.push({ y, amt: c - prev, c }); prev = c }
  return `<div class="row"><h1>${esc(a.code)} ${esc(a.name)}</h1><button data-a="faback">กลับ</button>${s.out ? `<button data-a="faundo" data-id="${esc(a.id)}">ยกเลิกการจำหน่าย</button>` : `<button data-a="editfa" data-id="${esc(a.id)}">แก้ไข</button><button data-a="fadisp" data-id="${esc(a.id)}">จำหน่าย / ตัดออก</button>${s.used ? '' : `<button data-a="delfa" data-id="${esc(a.id)}">ลบ</button>`}`}</div>
  ${s.out ? `<p class="gap">จำหน่ายเมื่อ ${thDate(s.out.date)} ด้วย ${jl(s.out.id, s.out.no)}</p>` : ''}
  <table class="gap"><tbody><tr><td>ประเภท<td>${esc(catName(a))}</tr><tr><td>เริ่มใช้<td>${thDate(a.start)}</tr><tr><td>ราคาทุน<td>${fmt(a.cost)}</tr><tr><td>อายุใช้งาน<td>${a.life ? a.life + ' ปี เส้นตรง คิดตามจำนวนวัน' : 'ไม่คิดค่าเสื่อม'}</tr><tr><td>ราคาซาก<td>${fmt(a.salvage)}</tr><tr><td>ค่าเสื่อมสะสมที่ลงบัญชีแล้ว<td>${fmt(s.accum)}</tr></tbody></table>
  ${a.cat === 'vehicle' && a.cost > 100000000 ? '<p class="bad">รถยนต์นั่งไม่เกิน 10 ที่นั่ง ภาษีให้หักค่าเสื่อมจากต้นทุนไม่เกิน 1,000,000 บาท ส่วนเกินต้องบวกกลับตอนคำนวณภาษี</p>' : ''}
  ${sched.length ? `<h2 class="gap">ตารางค่าเสื่อมรายปีปฏิทิน</h2><table><thead><tr><th>ปี<th class="n">ค่าเสื่อม<th class="n">สะสม<th class="n">สุทธิ</tr></thead><tbody>${sched.map(r => `<tr><td>${r.y + 543}<td class="n">${fmt(r.amt)}<td class="n">${fmt(r.c)}<td class="n">${fmt(a.cost - r.c)}</tr>`).join('')}</tbody></table>` : ''}`;
}

// ---------- ค่าเสื่อมรายเดือน ----------
function dep() {
  const h = ymHead('ค่าเสื่อมราคา'), rows = Fa.due(S.fx, S.js, S.ym), last = Fa.lastMonth(S.js), posted = Fa.live(S.js).filter(j => j.fa.ym && !j.fa.dispose).sort((a, b) => a.fa.ym < b.fa.ym ? 1 : -1), early = last > S.ym;
  return `${h}${early ? `<p class="gap mut">ลงค่าเสื่อมถึง ${thMonth(last)} แล้ว เดือนนี้รวมอยู่ในยอดที่ลงไปแล้ว</p>` : rows.length ? `<div class="scroll gap"><table><thead><tr><th>รหัส<th>สินทรัพย์<th class="n">ค่าเสื่อมที่จะลง</tr></thead><tbody>${rows.map(r => `<tr><td>${esc(r.code)}<td>${esc(r.name)}<td class="n">${sm(r.amt)}</tr>`).join('')}</tbody><tfoot><tr><td colspan="2">รวม<td class="n">${sm(rows.reduce((s, r) => s + r.amt, 0))}</tr></tfoot></table></div><button class="go gap" data-a="postdep">ลงบัญชีค่าเสื่อม</button><p class="mut">ยอดรวมค่าเสื่อมของเดือนก่อนหน้าที่ยังไม่ได้ลงด้วย</p>` : '<p class="gap mut">ไม่มีค่าเสื่อมรอลงบัญชี</p>'}
  ${posted.length ? `<h2 class="gap">ที่ลงบัญชีแล้ว</h2><table><tbody>${posted.map((j, i) => `<tr><td>${thMonth(j.fa.ym)}<td>${jl(j.id, j.no)}<td class="n">${fmt(j.lines.reduce((s, l) => s + l.dr, 0))}<td class="n">${i ? '' : `<button data-a="undep" data-id="${esc(j.id)}">ยกเลิก</button>`}</tr>`).join('')}</tbody></table>` : ''}`;
}

// ---------- รายการประจำ ----------
const RK = { jv: 'รายการบัญชี (JV)', iv: 'ร่างใบแจ้งหนี้', oi: 'ร่าง Other Invoice' };
const made = () => new Set([...S.js, ...S.sl, ...S.pu].map(d => d.id));
const recList = () => Fa.recDue(S.rt, made(), today().slice(0, 7));
const recAmt = t => t.kind === 'jv' ? t.body.lines.reduce((s, l) => s + l.dr, 0) : t.body.total;
function recurring() {
  const due = recList();
  return `<div class="row"><h1>รายการประจำ</h1>${due.length ? `<button class="go" data-a="recall">สร้างทั้งหมด (${due.length})</button>` : ''}</div>
  <p class="mut">ตั้งจากเอกสารที่ทำไว้แล้ว: เปิด JV ใบแจ้งหนี้ หรือ Other Invoice แล้วกด "ตั้งเป็นรายการประจำ"</p>
  <h2 class="gap">ถึงกำหนด</h2>${due.length ? `<div class="scroll"><table><thead><tr><th>วันที่<th>รายการ<th>ได้เป็น<th class="n">จำนวนเงิน<th></tr></thead><tbody>${due.map(d => `<tr><td>${thDate(d.date)}<td>${esc(d.t.name)}<td>${RK[d.t.kind]}<td class="n">${fmt(recAmt(d.t))}<td class="n"><button data-a="recgo" data-id="${esc(d.id)}">สร้าง</button> <button data-a="recskip" data-id="${esc(d.id)}">ข้าม</button></tr>`).join('')}</tbody></table></div>` : '<p class="mut">ไม่มี</p>'}
  <h2 class="gap">ที่ตั้งไว้</h2>${S.rt.length ? `<div class="scroll"><table><thead><tr><th>ชื่อ<th>ได้เป็น<th>ทุกวันที่<th>ช่วง<th class="n">จำนวนเงิน<th></tr></thead><tbody>${S.rt.map(t => `<tr><td>${esc(t.name)}<td>${RK[t.kind]}<td>${t.day}<td>${thMonth(t.start)} ถึง ${t.end ? thMonth(t.end) : 'ไม่กำหนด'}<td class="n">${fmt(recAmt(t))}<td class="n"><button data-a="recedit" data-id="${esc(t.id)}">แก้ไข</button> <button data-a="recdel" data-id="${esc(t.id)}">ลบ</button></tr>`).join('')}</tbody></table></div>` : '<p class="mut">ยังไม่มี</p>'}`;
}
const recForm = t => `<label>ชื่อรายการ<input name="name" id="r-n" required maxlength="120" value="${esc(t.name)}"></label><label>ทุกวันที่ (1-31)<input name="day" id="r-d2" inputmode="numeric" required value="${t.day}"></label><label>เดือนแรก<input type="month" name="start" id="r-s" required value="${esc(t.start)}"></label><label>เดือนสุดท้าย (เว้นว่างได้)<input type="month" name="end" id="r-e" value="${esc(t.end)}"></label>`;
const cleanRec = v => { const day = +v.day; if (!v.name.trim()) throw fail('ใส่ชื่อ'); if (!Number.isInteger(day) || day < 1 || day > 31) throw fail('วันที่ต้องเป็น 1-31'); if (!/^\d{4}-\d\d$/.test(v.start) || (v.end && !/^\d{4}-\d\d$/.test(v.end))) throw fail('ใส่เดือนให้ถูกต้อง'); if (v.end && v.end < v.start) throw fail('เดือนสุดท้ายต้องไม่ก่อนเดือนแรก'); return { name: v.name.trim(), day, start: v.start, end: v.end || '' } };
function fromDoc(id) {
  const j = S.js.find(x => x.id === id); if (!j) return null;
  if (j.book === 'IV' && j.sale) { const s = j.sale; return { kind: 'iv', date: j.date, name: `${s.cust.name} รายเดือน`, body: { cust: s.cust, kind: s.kind, mode: s.mode, rate: s.rate, rev: s.rev, items: s.items, disc: s.disc, base: s.base, vat: s.vat, total: s.total, note: s.note || '', days: V.days(j.date, s.due) } } }
  if (j.book === 'OI' && j.buy) { const s = j.buy; return { kind: 'oi', date: j.date, name: `${s.lines[0].d} ${s.ven.name}`.slice(0, 120), body: { ven: s.ven, mode: s.vat ? 'ex' : 'no', ap: s.ap, days: V.days(j.date, s.due), lines: s.lines, total: s.total } } }
  if (!j.sale && !j.buy && !j.cost && !j.stk && !j.fa && !j.pay && !j.dep && !j.p36 && !j.cit && !j.taxpay && !j.vatClear && !j.reversalOf && ['JV', 'AJ'].includes(j.book)) return { kind: 'jv', date: j.date, name: j.memo.slice(0, 120), body: { memo: j.memo, lines: j.lines, ...(j.pj ? { pj: j.pj } : {}) } };
  return null;
}
const recBtn = id => fromDoc(id) && !C.reversedBy(S.js, id) ? `<button data-a="recnew" data-id="${esc(id)}">ตั้งเป็นรายการประจำ</button>` : '';
async function recMake(d) {
  needSure(); const { t, ym, id, date } = d, x = t.body;
  if (made().has(id)) return;
  if (t.kind === 'jv') { const j = { id, date, book: 'JV', memo: `${x.memo} (${thMonth(ym)})`, lines: x.lines, ...(x.pj ? { pj: x.pj } : {}) }, e = C.check(j, S.coa, co().lockedThrough); if (e.length) throw fail(`${t.name}: ${e[0]}`); await post(j) }
  else if (t.kind === 'iv') { const { days, ...doc } = x; await slRef(id).set({ ...doc, type: 'IV', date, due: V.addDays(date, days), qt: '' }) }
  else { const form = { ...newPd('OI'), id, ven: x.ven.id, date, days: String(x.days), mode: vatCo() ? x.mode : 'no', ap: x.ap, items: x.lines.map(l => ({ a: label(l.a), d: l.d, m: fmt(l.base) })), touched: 0 }; await puRef(id).set({ type: 'OI', date, ven: x.ven, total: x.total, ref: '', form }) }
}
const recRun = list => run(async () => { let n = 0; for (const d of list) { await recMake(d); n++ } draw(); toast(`สร้างแล้ว ${n} รายการ${list.some(d => d.t.kind !== 'jv') ? ' ร่างอยู่ที่เอกสารขายหรือเอกสารซื้อ' : ''}`) });

const FaViews = { assets, dep, recurring };
const FaCsv = { assets: () => [['รหัส', 'ชื่อ', 'ประเภท', 'เริ่มใช้', 'อายุ (ปี)', 'ราคาทุน', 'ค่าเสื่อมสะสม', 'สุทธิ', 'วันที่จำหน่าย'], ...S.fx.map(a => { const s = Fa.state(a, S.js); return [a.code, a.name, catName(a), a.start, a.life, b(a.cost), b(s.accum), b(s.out ? 0 : s.nbv), s.out?.date || ''] })] };

async function sampleFa(cid) {
  const D = `${today().slice(0, 7)}-01`, j = (await db.collection(`companies/${cid}/journals`).get()).docs.find(d => d.data().buy?.lines?.[0].a === '1530');
  await db.doc(`companies/${cid}/assets/a1`).set({ code: 'FA-001', name: 'คอมพิวเตอร์และโต๊ะ', cat: 'equip', start: D, cost: 12000000, salvage: 100, life: 5, acc: '1530', accum: '1531', exp: Fa.EXP, openAccum: 0, openDate: '', src: j ? j.id + ':0' : '' });
  await db.doc(`companies/${cid}/recurring/r1`).set({ kind: 'jv', name: 'ตั้งค้างค่าทำบัญชี', day: 25, start: today().slice(0, 7), end: '', skip: [], body: { memo: 'ค่าทำบัญชีค้างจ่าย', lines: [{ a: '6280', d: '', dr: 300000, cr: 0 }, { a: '2140', d: '', dr: 0, cr: 300000 }] } });
}

Object.assign(A, {
  newfa: () => { const id = newId(); ask(faForm(), 'บันทึก', async v => faRef(id).set(cleanFa(v, id))) },
  regfa: e => { const x = unreg().find(u => u.src === e.dataset.src), id = newId(); ask(faForm(null, x), 'ขึ้นทะเบียน', async v => faRef(id).set(cleanFa(v, id, x.src))) },
  editfa: e => { const a = fax(e.dataset.id); ask(faForm(a), 'บันทึก', async v => faRef(a.id).set(cleanFa(v, a.id, a.src))) },
  delfa: e => ask('<h2>ลบสินทรัพย์นี้?</h2>', 'ลบ', async () => { await faRef(e.dataset.id).delete(); S.aid = null }),
  fa: e => { S.aid = e.dataset.id; draw() }, faback: () => { S.aid = null; draw() },
  fadisp: e => { const a = fax(e.dataset.id), id = newId(); ask(`<h2>จำหน่าย / ตัดออก ${esc(a.code)}</h2><p>ระบบคิดค่าเสื่อมถึงวันก่อนหน้า แล้วโอนมูลค่าที่เหลือเข้าบัญชี ${esc(label(Fa.LOSS))}</p><p>ถ้าขายได้เงิน ให้ออกใบแจ้งหนี้แยก โดยเลือกบัญชีรายได้เป็น ${esc(label('4290'))} จะได้ใบกำกับภาษีถูกต้อง</p><label>วันที่จำหน่าย<input type="date" name="date" id="x-dd" required value="${today()}"></label><label>เหตุผล<input name="why" id="x-w" required maxlength="200"></label>`, 'บันทึกจำหน่าย', async v => {
    needSure(); if (!C.validDate(v.date) || v.date < a.start) throw fail('วันที่ต้องไม่ก่อนวันเริ่มใช้'); if (Fa.live(S.js).some(j => j.fa.ym >= v.date.slice(0, 7) && j.fa.rows.some(r => r.id === a.id))) throw fail('ลงค่าเสื่อมของสินทรัพย์นี้ถึงเดือนนั้นแล้ว ให้ยกเลิกค่าเสื่อมเดือนนั้นก่อน'); if (Fa.state(a, S.js).out) throw fail('จำหน่ายไปแล้ว');
    const x = Fa.disposal(a, S.js, v.date); const no = await post({ id, date: v.date, book: 'AJ', memo: `จำหน่าย ${a.code} ${a.name}: ${v.why.trim()}`, lines: x.lines, fa: x.fa }); toast(`บันทึกแล้ว เลขที่ ${no}`) }) },
  faundo: e => { const j = Fa.state(fax(e.dataset.id), S.js).out; faReverse(j, 'ยกเลิกการจำหน่าย') },
  undep: e => faReverse(S.js.find(x => x.id === e.dataset.id), 'ยกเลิกค่าเสื่อม'),
  postdep: () => { const ym = S.ym, end = C.monthEnd(ym), rows = Fa.due(S.fx, S.js, ym), id = newId(); if (C.isLocked(end, co().lockedThrough)) return toast('งวดนี้ล็อกแล้ว'); ask(`<h2>ลงค่าเสื่อม ${thMonth(ym)}</h2><p>รวม ${sm(rows.reduce((s, r) => s + r.amt, 0))} ลงวันที่ ${thDate(end)}</p>`, 'ลงบัญชี', async () => {
    needSure(); const R = Fa.due(S.fx, S.js, ym); if (!R.length || Fa.lastMonth(S.js) > ym) throw fail('ไม่มีรายการรอลงบัญชี'); const no = await post({ id, date: end, book: 'DP', memo: `ค่าเสื่อมราคา ${thMonth(ym)}`, lines: Fa.depLines(R), fa: { ym, rows: R.map(r => ({ id: r.id, amt: r.amt })) } }); toast(`ลงบัญชีแล้ว เลขที่ ${no}`) }) },
  recnew: e => { const x = fromDoc(e.dataset.id), id = newId(), next = C.addMonths(x.date.slice(0, 7), 1); ask(`<h2>ตั้งเป็นรายการประจำ</h2><p>${RK[x.kind]} ยอด ${fmt(recAmt(x))}</p>${recForm({ name: x.name, day: +x.date.slice(8), start: next, end: '' })}`, 'บันทึก', async v => { await rtRef(id).set({ ...cleanRec(v), kind: x.kind, body: x.body, skip: [] }); toast('ตั้งแล้ว ดูที่เมนูบัญชี > รายการประจำ') }) },
  recedit: e => { const t = S.rt.find(x => x.id === e.dataset.id); ask(`<h2>แก้ไขรายการประจำ</h2>${recForm(t)}`, 'บันทึก', v => rtRef(t.id).update(cleanRec(v))) },
  recdel: e => ask('<h2>ลบรายการประจำนี้?</h2><p>เอกสารที่สร้างไปแล้วไม่ถูกลบ</p>', 'ลบ', () => rtRef(e.dataset.id).delete()),
  recgo: e => recRun(recList().filter(d => d.id === e.dataset.id)),
  recall: () => { const l = recList(); ask(`<h2>สร้าง ${l.length} รายการ?</h2><p>JV จะลงบัญชีทันที ส่วนใบแจ้งหนี้และ Other Invoice สร้างเป็นร่างให้ตรวจก่อน</p>`, 'สร้างทั้งหมด', async () => { for (const d of l) await recMake(d); toast(`สร้างแล้ว ${l.length} รายการ`) }) },
  recskip: e => { const d = recList().find(x => x.id === e.dataset.id); ask(`<h2>ข้าม ${esc(d.t.name)} ${thMonth(d.ym)}?</h2>`, 'ข้ามเดือนนี้', () => rtRef(d.t.id).update({ skip: [...(d.t.skip || []), d.ym] })) },
});
const faReverse = (j, title) => { if (C.isLocked(j.date, co().lockedThrough)) return toast('งวดของรายการนี้ล็อกแล้ว'); const id = newId(); ask(`<h2>${title} ${esc(j.no)}?</h2><p>ระบบกลับรายการบัญชีทั้งใบ</p>`, title, async () => { needSure(); await post({ id, date: j.date, book: 'RV', memo: `ยกเลิก ${j.no}`, lines: C.flip(j.lines), reversalOf: j.id }); toast('ยกเลิกแล้ว') }) };
