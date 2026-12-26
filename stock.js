// หน้าจอสินค้า ต้นทุนขาย และกระทบยอดธนาคาร
const prod = id => S.it.find(p => p.id === id), pname = k => prod(k)?.name || 'สินค้าที่ถูกลบ', byName = n => S.it.find(p => p.name === String(n).trim());
const stkOf = () => K.valuation(S.js, S.sk, S.it), sq = q => q < 0 ? '-' + V.qtyFmt(-q) : V.qtyFmt(q), sm = n => n < 0 ? '-' + fmt(-n) : fmt(n);
const prodList = () => `<datalist id="prods">${S.it.map(p => `<option value="${esc(p.name)}">${esc(p.code)}</option>`).join('')}</datalist>`;
const stkRef = (t, id, no) => t === 'SO' ? esc(no) : t === 'IV' || t === 'CN' ? dl(id, no) : t === 'GR' || t === 'VC' ? bl(id, no) : jl(id, no);
const TN = { GR: 'รับสินค้า', SI: 'ยอดยกมา / นับเกิน', IV: 'ขาย', CN: 'ลูกค้าคืน', VC: 'คืนผู้ขาย', SO: 'เบิก / ตัดออก' };

// ---------- สินค้า ----------
const prodForm = p => `<h2>${p ? 'แก้ไขสินค้า' : 'เพิ่มสินค้า'}</h2><label>รหัส<input name="code" id="d-c" maxlength="30" required value="${esc(p?.code)}"></label><label>ชื่อสินค้า (ต้องไม่ซ้ำ)<input name="name" id="d-n" maxlength="200" required value="${esc(p?.name)}"></label><label>หน่วย<input name="unit" id="d-u" maxlength="20" value="${esc(p?.unit)}"></label><label>ราคาขายต่อหน่วย<input name="price" id="d-p" inputmode="decimal" value="${p?.price ? fmt(p.price) : ''}"></label><label>ราคาซื้อต่อหน่วย<input name="cost" id="d-b" inputmode="decimal" value="${p?.cost ? fmt(p.cost) : ''}"></label><label>บัญชีต้นทุนขาย<select name="cogs" id="d-g">${accOpt((a, t) => t === 'X', p?.cogs || K.COGS)}</select></label>`;
const cleanProd = (v, id) => { const code = v.code.trim(), name = v.name.trim(), price = C.money(v.price), cost = C.money(v.cost); if (!code || !name) throw fail('ใส่รหัสและชื่อสินค้า'); if (price === null || cost === null) throw fail('ราคาไม่ถูกต้อง'); if (S.it.some(p => p.id !== id && (p.code === code || p.name === name))) throw fail('มีรหัสหรือชื่อนี้แล้ว'); return { code, name, unit: v.unit.trim(), price, cost, cogs: v.cogs } };
const products = () => `<div class="row"><h1>สินค้า</h1><button class="go" data-a="newprod">เพิ่มสินค้า</button></div><p class="mut">ตัดสต็อกเฉพาะรายการในเอกสารที่ใช้ชื่อตรงกับสินค้าในทะเบียนนี้ บริการและของใช้สิ้นเปลืองไม่ต้องเพิ่ม</p>${S.it.length ? `<div class="scroll gap"><table><thead><tr><th>รหัส<th>ชื่อ<th>หน่วย<th class="n">ราคาขาย<th class="n">ราคาซื้อ<th></tr></thead><tbody>${[...S.it].sort((a, b) => a.code.localeCompare(b.code, 'th')).map(p => `<tr><td>${esc(p.code)}<td>${esc(p.name)}<td>${esc(p.unit)}<td class="n">${fmt(p.price)}<td class="n">${fmt(p.cost)}<td class="n"><button data-a="editprod" data-id="${esc(p.id)}">แก้ไข</button></tr>`).join('')}</tbody></table></div>` : '<p class="gap mut">ยังไม่มีสินค้า</p>'}`;

// ---------- สินค้าคงเหลือ ----------
function costBanner(v) { return v.D.length ? `<div class="bal gap"><span>ต้นทุนยังไม่ลงบัญชี ${v.D.length} รายการ สุทธิ <b>${sm(v.D.reduce((s, d) => s + d.amt, 0))}</b></span><button class="go" data-a="postcost">ลงบัญชีต้นทุน</button></div>` : '' }
function stock() {
  const v = stkOf(), rows = v.rows.filter(r => prod(r.k)).sort((a, b) => prod(a.k).code.localeCompare(prod(b.k).code, 'th'));
  if (S.pk && prod(S.pk)) return stockCard(v);
  return `<div class="row"><h1>สินค้าคงเหลือ</h1><button data-a="stkin">ยอดยกมา / นับเกิน</button><button data-a="stkout">เบิก / ตัดออก</button>${csvBtn('stock')}</div>${costBanner(v)}
  ${big([['มูลค่าตาม FIFO', v.amt], ['บัญชี 1160 ใน GL', v.gl], ['ผลต่างนอกเหนือจากรายการรอลงบัญชี', v.diff ? sm(v.diff) : 'ตรงกัน', v.diff]])}
  ${v.other.length ? `<p class="bad">บัญชี 1160 มีรายการที่ไม่ได้ผูกกับสินค้า: ${v.other.slice(0, 20).map(j => jl(j.id, j.no)).join(', ')}</p>` : ''}
  ${rows.length ? `<div class="scroll gap"><table><thead><tr><th>สินค้า<th class="n">คงเหลือ<th>หน่วย<th class="n">ต้นทุนเฉลี่ย<th class="n">มูลค่า</tr></thead><tbody>${rows.map(r => `<tr><td><a href="#stock" data-a="pk" data-id="${esc(r.k)}">${esc(prod(r.k).code)} ${esc(pname(r.k))}</a><td class="n${r.q < 0 ? ' bad' : ''}">${sq(r.q)}<td>${esc(prod(r.k).unit)}<td class="n">${r.q > 0 ? fmt(Math.round(r.amt * 10000 / r.q)) : '-'}<td class="n">${fmt(r.amt)}</tr>`).join('')}</tbody><tfoot><tr><td colspan="4">รวม<td class="n">${fmt(v.amt)}</tr></tfoot></table></div>` : '<p class="gap mut">ยังไม่มีความเคลื่อนไหว เพิ่มสินค้า แล้วรับของจาก PO หรือใส่ยอดยกมา</p>'}
  ${rows.some(r => r.q < 0) ? '<p class="bad">มีสินค้าติดลบ คือขายก่อนบันทึกรับของ ต้นทุนส่วนนั้นจะคิดเมื่อรับของเข้า</p>' : ''}`;
}
function stockCard(v) {
  const o = v.R.it[S.pk] || { moves: [], layers: [] }, p = prod(S.pk); let q = 0;
  return `<div class="row"><h1>${esc(p.code)} ${esc(p.name)}</h1><button data-a="pkback">กลับ</button></div><h2 class="gap">ชั้นต้นทุนที่เหลือ</h2>${o.layers.some(l => l.q) ? `<div class="scroll"><table><thead><tr><th>รับเมื่อ<th>เอกสาร<th class="n">รับ<th class="n">เหลือ<th class="n">มูลค่าเหลือ</tr></thead><tbody>${o.layers.filter(l => l.q).map(l => `<tr><td>${thDate(l.date)}<td>${stkRef(l.t, l.src, l.no)}<td class="n">${V.qtyFmt(l.q0)}<td class="n">${V.qtyFmt(l.q)}<td class="n">${fmt(l.amt)}</tr>`).join('')}</tbody></table></div>` : '<p class="mut">ไม่มี</p>'}
  <h2 class="gap">ความเคลื่อนไหว</h2><div class="scroll"><table><thead><tr><th>วันที่<th>รายการ<th>เอกสาร<th class="n">จำนวน<th class="n">ต้นทุน<th class="n">คงเหลือ<th></tr></thead><tbody>${o.moves.map(m => { q += m.q; const out = S.sk.find(x => x.id === m.src); return `<tr><td>${thDate(m.date)}<td>${TN[m.t]}${out?.note ? `<br><span class="mut">${esc(out.note)}</span>` : ''}<td>${stkRef(m.t, m.src, m.no)}<td class="n">${sq(m.q)}<td class="n">${sm(m.amt())}<td class="n">${sq(q)}<td>${m.t === 'SO' || m.t === 'SI' ? `<button data-a="stkvoid" data-id="${esc(m.src)}">ยกเลิก</button>` : ''}</tr>` }).join('')}</tbody></table></div>`;
}

// ---------- ต้นทุนขาย (Applied Cost) ----------
function costRows() {
  const f = range(), v = stkOf(), inR = d => d >= f.from && d <= f.to, rows = [];
  for (const t of v.R.targets) {
    if (!['IV', 'CN'].includes(t.t) || !inR(t.date)) continue; const s = S.js.find(j => j.id === t.src)?.sale; if (!s) continue;
    let rev = 0;
    if (t.t === 'IV') { const sh = Buy.share(s.items.map(i => i.amt), s.base); s.items.forEach((i, n) => { if (i.k === t.k) rev += sh[n] }) }
    else { const all = s.ret.reduce((a, r) => a + (r.w || r.q), 0); s.ret.forEach(r => { if (r.k === t.k) rev -= Math.round(s.base * (r.w || r.q) / all) }) }
    rows.push({ ...t, rev, gp: rev - t.amt, short: t.q - t.costed, parts: v.R.apps.filter(a => a.src === t.src && a.k === t.k) });
  }
  return { v, rows: rows.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.no < b.no ? -1 : 1) };
}
const pct = (g, r) => r ? (g / r * 100).toFixed(1) + '%' : '-';
function cost() {
  const { v, rows } = costRows(), T = k => rows.reduce((s, r) => s + r[k], 0);
  return `<h1>ต้นทุนขาย (Applied Cost)</h1><div class="row gap">${rangeUi()}${csvBtn('cost')}</div>${costBanner(v)}${big([['ยอดขายสินค้า', sm(T('rev'))], ['ต้นทุนขาย FIFO', sm(T('amt'))], ['กำไรขั้นต้น ' + pct(T('gp'), T('rev')), sm(T('gp'))]])}
  ${rows.length ? `<div class="scroll gap"><table class="wide"><thead><tr><th>วันที่<th>เอกสาร<th>สินค้า<th class="n">จำนวน<th class="n">ยอดขาย<th class="n">ต้นทุน<th class="n">กำไร<th class="n">%<th>ตัดจากชั้น</tr></thead><tbody>${rows.map(r => `<tr><td>${thDate(r.date)}<td>${dl(r.src, r.no)}<td>${esc(pname(r.k))}<td class="n">${sq(r.q)}<td class="n">${sm(r.rev)}<td class="n">${sm(r.amt)}${r.short > 0 ? '<br><span class="bad">ยังไม่มีของ ' + V.qtyFmt(r.short) + '</span>' : ''}<td class="n">${sm(r.gp)}<td class="n">${pct(r.gp, r.rev)}<td>${r.parts.map(a => `${esc(a.fromNo)}: ${V.qtyFmt(a.q)} = ${fmt(a.amt)}`).join('<br>') || '-'}</tr>`).join('')}</tbody></table></div>` : '<p class="gap mut">ไม่มียอดขายสินค้าจากทะเบียนในช่วงนี้</p>'}`;
}
async function postCost() {
  needSure(); const v = stkOf(); if (!v.D.length) return toast('ไม่มีรายการรอลงบัญชี');
  const by = {}; for (const d of v.D) (by[d.date.slice(0, 7)] ||= []).push(d);
  const L = co().lockedThrough, plan = Object.keys(by).sort().map(m => { let date = [C.monthEnd(m), today()].sort()[0]; for (const d of by[m]) if (d.date > date) date = d.date; if (C.isLocked(date, L)) date = today(); return { m, date, rows: by[m] } });
  if (plan.some(p => C.isLocked(p.date, L))) return toast('งวดปัจจุบันล็อกอยู่ ให้เปิดงวดก่อน');
  ask(`<h2>ลงบัญชีต้นทุน</h2>${plan.map(p => `<p>${thMonth(p.m)}: สุทธิ ${sm(p.rows.reduce((s, r) => s + r.amt, 0))} ลงวันที่ ${thDate(p.date)}</p>`).join('')}`, 'ลงบัญชี', async () => {
    needSure(); const D = stkOf().D; for (const p of plan) { const rows = D.filter(d => d.date.slice(0, 7) === p.m); if (rows.length) await post({ id: newId(), date: p.date, book: 'CO', memo: `ต้นทุนขาย FIFO ${thMonth(p.m)}`, lines: K.costLines(rows), cost: { rows } }) } toast('ลงบัญชีต้นทุนแล้ว') });
}

// ---------- กระทบยอดธนาคาร ----------
const bankAccs = () => Object.keys(S.coa).filter(a => S.coa[a].on && S.coa[a].t === 'A' && /^11[23]/.test(a)).sort();
const bkDoc = () => S.bs.find(d => d.acc === S.bka && d.ym === S.bkm), bkRef = id => db.doc(`${base()}/banks/${id}`), sd = n => n < 0 ? '-' + fmt(-n) : fmt(n);
const bkSave = d => { const { id, ...x } = d; return bkRef(id).set(x) };
const prevDoc = () => S.bs.filter(d => d.acc === S.bka && d.ym < S.bkm).sort((a, b) => a.ym < b.ym ? 1 : -1)[0];
const impUi = `<label>ไฟล์ statement (.csv)<input type="file" accept=".xlsx,.csv,.txt" data-file="imp"></label><label>หรือวางข้อมูลจาก Excel<textarea name="text" id="imp" rows="6" placeholder="วันที่, รายการ, ถอน, ฝาก, คงเหลือ"></textarea></label>`;
const signed = s => { const v = Bank.num(s); if (v === null || !String(s).trim()) throw fail('ใส่ยอดคงเหลือให้ถูกต้อง'); return v };
function addLines(d, text) {
  const P = Bank.parse(text), have = {}; for (const l of d.lines) { const k = l.date + l.amt + l.d; have[k] = (have[k] || 0) + 1 }
  let out = 0, dup = 0; const add = []; for (const l of P.lines) { if (l.date.slice(0, 7) !== d.ym) { out++; continue } const k = l.date + l.amt + l.d; if (have[k] > 0) { have[k]--; dup++; continue } add.push({ id: newId(), date: l.date, d: l.d, amt: l.amt, m: [] }) }
  if (text.trim() && !add.length) throw fail(`ไม่มีรายการใหม่ของ ${thMonth(d.ym)} (เดือนอื่น ${out}, ซ้ำ ${dup}, อ่านไม่ได้ ${P.bad.length})`);
  d.lines = [...d.lines, ...add].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  return `นำเข้า ${add.length} รายการ${out ? `, ข้ามเดือนอื่น ${out}` : ''}${dup ? `, ข้ามรายการซ้ำ ${dup}` : ''}${P.bad.length ? `, อ่านไม่ได้บรรทัด ${P.bad.slice(0, 5).join(', ')}` : ''}`;
}
function bank() {
  const accs = bankAccs(); if (!accs.includes(S.bka)) S.bka = accs[0]; S.bkm ||= today().slice(0, 7);
  const head = `<h1>กระทบยอดธนาคาร</h1><div class="row gap"><label class="w">บัญชีธนาคาร<select id="bka">${opt(Object.fromEntries(accs.map(a => [a, label(a)])), S.bka)}</select></label><label>เดือน<input type="month" id="bkm" value="${esc(S.bkm)}"></label></div>`;
  if (!accs.length) return head + '<p class="gap mut">ยังไม่มีบัญชีเงินฝากธนาคาร (รหัส 112x หรือ 113x) เพิ่มที่เมนูผังบัญชี</p>';
  const d = bkDoc(); if (!d) return head + `<p class="gap">ยังไม่ได้กระทบยอดเดือนนี้</p><button class="go" data-a="bknew">เริ่มกระทบยอด ${thMonth(S.bkm)}</button>`;
  const R = Bank.rec(d, S.bs, S.js), bal = R.un, out = R.out, E = e => `<tr><td>${thDate(e.date)}<td>${jl(e.id, e.no)}<td>${esc(e.memo)}<td class="n">${sd(e.amt)}</tr>`, LB = (a, l, t) => `<button data-a="${a}" data-id="${esc(l.id)}">${t}</button>`;
  return `${head}<div class="row gap"><button class="go" data-a="bkauto">จับคู่อัตโนมัติ</button><button data-a="bkimp">นำเข้า statement</button><button data-a="bkadd">เพิ่มรายการเอง</button><button data-a="bkbal">แก้ยอดคงเหลือ</button>${csvBtn('bank')}<button data-a="bkdel">ลบเดือนนี้</button></div>
  ${R.foot ? `<p class="gap bad">ยอดต้นเดือน ${sd(R.open)} บวกรายการใน statement ${sd(R.move)} ไม่เท่ากับยอดสิ้นเดือน ${sd(d.close)} ต่าง ${sd(R.foot)} ตรวจว่านำเข้าครบ</p>` : ''}
  <div class="two gap"><table><tbody><tr><td>ยอดตาม statement<td class="n">${sd(d.close)}</tr><tr><td>บวกลบ รายการในบัญชีที่ธนาคารยังไม่ผ่าน<td class="n">${sd(R.bank - d.close)}</tr><tr><td><b>ยอดธนาคารหลังปรับ</b><td class="n"><b>${sd(R.bank)}</b></tr></tbody></table><table><tbody><tr><td>ยอดตาม GL<td class="n">${sd(R.gl)}</tr><tr><td>บวกลบ รายการธนาคารที่ยังไม่ลงบัญชี<td class="n">${sd(R.book - R.gl)}</tr><tr><td><b>ยอดบัญชีหลังปรับ</b><td class="n"><b>${sd(R.book)}</b></tr></tbody></table></div>
  <p class="${R.diff || R.foot ? 'bad' : ''}">${R.diff ? `ผลต่างที่ยังอธิบายไม่ได้ ${sd(R.diff)}` : R.foot ? 'ยังกระทบยอดไม่สมบูรณ์' : bal.length ? `ยอดตรง แต่ยังมี ${bal.length} รายการธนาคารรอลงบัญชีหรือจับคู่` : 'กระทบยอดตรงกัน'}</p>
  <h2 class="gap">ใน statement แต่ยังไม่จับคู่ (${bal.length})</h2>${bal.length ? `<div class="scroll"><table class="wide"><thead><tr><th>วันที่<th>รายการ<th class="n">จำนวน<th></tr></thead><tbody>${bal.map(l => `<tr><td>${thDate(l.date)}<td>${esc(l.d)}<td class="n">${sd(l.amt)}<td class="n">${LB('bkm', l, 'จับคู่')} ${LB('bkpost', l, 'ลงบัญชี')} ${LB('bkrm', l, 'ลบ')}</tr>`).join('')}</tbody></table></div>` : '<p class="mut">ไม่มี</p>'}
  <h2 class="gap">ในบัญชีแต่ธนาคารยังไม่ผ่าน (${out.length})</h2>${out.length ? `<div class="scroll"><table><tbody>${out.map(E).join('')}</tbody></table></div>` : '<p class="mut">ไม่มี</p>'}
  ${R.pre.length ? `<details class="gap" id="predet"${S.preOpen ? ' open' : ''}><summary>รายการก่อนเดือนแรก: เลือกที่ธนาคารยังไม่ผ่าน เช่น เช็คค้าง (${(d.pre || []).length} รายการ)</summary>${R.pre.map(e => `<label class="ck"><input type="checkbox" data-pre="${esc(e.key)}"${(d.pre || []).includes(e.key) ? ' checked' : ''}>${thDate(e.date)} ${esc(e.no)} ${esc(e.memo)} ${sd(e.amt)}</label>`).join('')}</details>` : ''}
  <details class="gap"><summary>จับคู่แล้ว (${R.ok.length})</summary><div class="scroll"><table><tbody>${R.ok.map(l => `<tr><td>${thDate(l.date)}<td>${esc(l.d)}<td class="n">${sd(l.amt)}<td>${l.es.map(e => jl(e.id, e.no)).join(', ')}<td class="n">${LB('bkun', l, 'ยกเลิกคู่')}</tr>`).join('')}</tbody></table></div></details>`;
}
const setM = (id, m) => { const d = bkDoc(); return bkSave({ ...d, lines: d.lines.map(l => l.id === id ? { ...l, m } : l) }) };

const StockViews = { stock, cost, products, bank };
const StockCsv = {
  stock: () => [['รหัส', 'สินค้า', 'คงเหลือ', 'หน่วย', 'มูลค่า'], ...stkOf().rows.filter(r => prod(r.k)).map(r => [prod(r.k).code, pname(r.k), r.q / 10000, prod(r.k).unit, b(r.amt)])],
  cost: () => [['วันที่', 'เอกสารขาย', 'สินค้า', 'จำนวนตัด', 'ต้นทุน', 'รับจากเอกสาร', 'วันที่รับ'], ...costRows().rows.flatMap(r => r.parts.length ? r.parts.map(a => [r.date, r.no, pname(r.k), a.q / 10000, b(a.amt), a.fromNo, a.fromDate]) : [[r.date, r.no, pname(r.k), r.q / 10000, b(r.amt), '', '']])],
  bank: () => { const d = bkDoc(), R = Bank.rec(d, S.bs, S.js); return [['กระทบยอด', label(S.bka), d.ym], ['ยอดตาม statement', b(d.close)], ...R.out.map(e => ['ธนาคารยังไม่ผ่าน', e.date, e.no, e.memo, b(e.amt)]), ['ยอดธนาคารหลังปรับ', b(R.bank)], ['ยอดตาม GL', b(R.gl)], ...R.un.map(l => ['ยังไม่ลงบัญชี', l.date, '', l.d, b(l.amt)]), ['ยอดบัญชีหลังปรับ', b(R.book)], ['ผลต่าง', b(R.diff)]] },
};

async function sampleStock(cid) { // ยอดสินค้ายกมาของบริษัทตัวอย่าง
  const D = `${today().slice(0, 7)}-01`, items = [['KAF-R', 'เมล็ดกาแฟคั่ว', 'กก.', 40000, 25000], ['CUP', 'แก้วกระดาษ', 'ใบ', 300, 100], ['KAF-G', 'เมล็ดกาแฟดิบ', 'กก.', 0, 20000], ['GRD', 'เครื่องบดกาแฟ', 'เครื่อง', 1850000, 1200000]];
  for (const [n, [code, name, unit, price, c]] of items.entries()) await db.doc(`companies/${cid}/items/p${n}`).set({ code, name, unit, price, cost: c, cogs: K.COGS });
  const rows = [{ k: 'p0', q: 1000000, amt: 2500000 }, { k: 'p1', q: 20000000, amt: 200000 }], id = newId();
  await db.doc(`companies/${cid}/journals/${id}`).set({ book: 'SI', date: D, memo: 'สินค้ายกมา', lines: [{ a: K.INV, d: '', dr: 2700000, cr: 0 }, { a: '3200', d: '', dr: 0, cr: 2700000 }], stk: { items: rows }, no: C.jvNo('SI', D, 1), status: 'posted', postedAt: new Date(0).toISOString() });
}

// ---------- คำสั่ง ----------
const stkDialog = out => { if (!S.it.length) return toast('เพิ่มสินค้าที่เมนูสินค้าก่อน'); const id = newId();
  ask(`<h2>${out ? 'เบิก / ตัดสินค้าออก' : 'ยอดสินค้ายกมา / นับเกิน'}</h2><label>วันที่<input type="date" name="date" id="k-d" required value="${today()}"></label><label>สินค้า<select name="k" id="k-k">${opt(Object.fromEntries(S.it.map(p => [p.id, `${p.code} ${p.name}`])))}</select></label><label>จำนวน<input name="q" id="k-q" inputmode="decimal" required></label>${out ? '' : '<label>มูลค่ารวม (ต้นทุน)<input name="amt" id="k-a" inputmode="decimal" required></label>'}<label>บัญชีคู่<select name="acc" id="k-c">${accOpt((a, t) => a !== K.INV && (out ? 'X'.includes(t) : true), out ? '6390' : '3200')}</select></label><label>เหตุผล<input name="note" id="k-n" maxlength="200" required></label>`, 'บันทึก', async x => {
    needSure(); const q = V.qty(x.q); if (!q) throw fail('จำนวนไม่ถูกต้อง'); if (!C.validDate(x.date)) throw fail('ใส่วันที่'); if (C.isLocked(x.date, co().lockedThrough)) throw fail('งวดของวันที่นี้ล็อกแล้ว'); if (!x.note.trim()) throw fail('ใส่เหตุผล');
    if (out) { const have = stkOf().R.it[x.k]?.q || 0; if (q > have) throw fail(`คงเหลือ ${sq(have)} ตัดออกเกินไม่ได้`); const no = await reserve('SO', x.date, id); await db.doc(`${base()}/stock/${id}`).set({ date: x.date, no, acc: x.acc, note: x.note.trim(), items: [{ k: x.k, q }], postedAt: new Date().toISOString() }); toast(`บันทึกแล้ว เลขที่ ${no} กดลงบัญชีต้นทุนเพื่อลง GL`) }
    else { const amt = C.money(x.amt); if (!amt) throw fail('ใส่มูลค่า'); const no = await post({ id, date: x.date, book: 'SI', memo: `${x.note.trim()} ${pname(x.k)}`, lines: [{ a: K.INV, d: '', dr: amt, cr: 0 }, { a: x.acc, d: '', dr: 0, cr: amt }], stk: { items: [{ k: x.k, q, amt }] } }); toast(`บันทึกแล้ว เลขที่ ${no}`) } }) };
Object.assign(A, {
  newprod: () => ask(prodForm(), 'เพิ่มสินค้า', async v => db.doc(`${base()}/items/${newId()}`).set(cleanProd(v))),
  editprod: e => { const p = prod(e.dataset.id); ask(prodForm(p), 'บันทึก', v => db.doc(`${base()}/items/${p.id}`).update(cleanProd(v, p.id))) },
  pk: e => { S.pk = e.dataset.id; draw() }, pkback: () => { S.pk = null; draw() },
  stkin: () => stkDialog(false), stkout: () => stkDialog(true), postcost: () => run(postCost),
  stkvoid: e => { const id = e.dataset.id, o = S.sk.find(x => x.id === id), j = S.js.find(x => x.id === id), date = (o || j).date; if (C.isLocked(date, co().lockedThrough)) return toast('งวดของเอกสารนี้ล็อกแล้ว');
    ask(`<h2>ยกเลิก ${esc((o || j).no)}?</h2><p>ถ้าลงต้นทุนไปแล้ว ให้กดลงบัญชีต้นทุนอีกครั้งหลังยกเลิก</p>`, 'ยกเลิกเอกสาร', async () => { if (o) await db.doc(`${base()}/stock/${id}`).update({ void: true }); else await post({ id: newId(), date, book: 'RV', memo: `ยกเลิก ${j.no}`, lines: C.flip(j.lines), reversalOf: id }) }) },
  bknew: () => { const acc = S.bka, ym = S.bkm, p = prevDoc(); ask(`<h2>กระทบยอด ${esc(label(acc))} ${thMonth(ym)}</h2>${p ? `<p>ยอดยกมาจาก ${thMonth(p.ym)}: ${sd(p.close)}</p>` : '<label>ยอดคงเหลือต้นเดือนตาม statement<input name="open" id="n-o" inputmode="decimal" required></label>'}<label>ยอดคงเหลือสิ้นเดือนตาม statement<input name="close" id="n-c" inputmode="decimal" required></label>${impUi}`, 'เริ่มกระทบยอด', async v => {
    const d = { id: `${acc}_${ym}`, acc, ym, open: p ? p.close : signed(v.open), close: signed(v.close), pre: [], lines: [] }, msg = addLines(d, v.text); await bkSave(d); S.bs = [...S.bs.filter(x => x.id !== d.id), d]; toast(msg) }) },
  bkimp: () => ask(`<h2>นำเข้า statement</h2>${impUi}`, 'นำเข้า', async v => { if (!v.text.trim()) throw fail('เลือกไฟล์หรือวางข้อมูล'); const d = { ...bkDoc() }, msg = addLines(d, v.text); await bkSave(d); toast(msg) }),
  bkadd: () => ask(`<h2>เพิ่มรายการ statement</h2><label>วันที่<input type="date" name="date" id="l-d" required value="${[C.monthEnd(S.bkm), today()].sort()[0]}"></label><label>รายการ<input name="d" id="l-t" maxlength="200" required></label><label>จำนวน (ฝากเป็นบวก ถอนใส่ลบ)<input name="amt" id="l-a" required></label>`, 'เพิ่ม', async v => { const d = bkDoc(), amt = Bank.num(v.amt); if (!amt) throw fail('จำนวนไม่ถูกต้อง'); if (v.date.slice(0, 7) !== d.ym) throw fail(`วันที่ต้องอยู่ใน ${thMonth(d.ym)}`); await bkSave({ ...d, lines: [...d.lines, { id: newId(), date: v.date, d: v.d.trim(), amt, m: [] }].sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0) }) }),
  bkbal: () => { const d = bkDoc(), p = prevDoc(); ask(`<h2>ยอดคงเหลือตาม statement</h2>${p ? '' : `<label>ต้นเดือน<input name="open" id="n-o" required value="${sd(d.open)}"></label>`}<label>สิ้นเดือน<input name="close" id="n-c" required value="${sd(d.close)}"></label>`, 'บันทึก', v => bkSave({ ...d, open: p ? p.close : signed(v.open), close: signed(v.close) })) },
  bkdel: () => { const d = bkDoc(); ask(`<h2>ลบการกระทบยอด ${thMonth(d.ym)}?</h2><p>รายการ statement และการจับคู่ของเดือนนี้จะหายไป รายการบัญชีไม่ถูกลบ</p>`, 'ลบ', () => bkRef(d.id).delete()) },
  bkauto: () => run(async () => { const d = bkDoc(), m = Bank.auto(d, S.bs, S.js), n = Object.keys(m).length; if (n) await bkSave({ ...d, lines: d.lines.map(l => m[l.id] ? { ...l, m: m[l.id] } : l) }); toast(n ? `จับคู่ได้ ${n} รายการ` : 'ไม่พบคู่ที่ยอดเท่ากัน') }),
  bkm: e => { const d = bkDoc(), l = d.lines.find(x => x.id === e.dataset.id), R = Bank.rec(d, S.bs, S.js), es = R.out.filter(x => Math.sign(x.amt) === Math.sign(l.amt)); if (!es.length) return toast('ไม่มีรายการในบัญชีที่ค้างอยู่ฝั่งเดียวกัน ใช้ปุ่มลงบัญชีแทน');
    ask(`<h2>จับคู่ ${sd(l.amt)}</h2><p>${thDate(l.date)} ${esc(l.d)} เลือกได้หลายใบ ยอดรวมต้องเท่ากัน</p><div style="max-height:45vh;overflow:auto">${es.map((x, i) => `<label class="ck"><input type="checkbox" name="k${i}" value="${esc(x.key)}">${thDate(x.date)} ${esc(x.no)} ${sd(x.amt)} ${esc(x.memo)}</label>`).join('')}</div>`, 'จับคู่', async v => { const ks = Object.values(v), sum = es.filter(x => ks.includes(x.key)).reduce((s, x) => s + x.amt, 0); if (sum !== l.amt) throw fail(`ที่เลือกรวม ${sd(sum)} ไม่เท่ากับ ${sd(l.amt)}`); await setM(l.id, ks) }) },
  bkun: e => run(() => setM(e.dataset.id, [])),
  bkrm: e => { const d = bkDoc(), l = d.lines.find(x => x.id === e.dataset.id); ask(`<h2>ลบรายการนี้?</h2><p>${thDate(l.date)} ${esc(l.d)} ${sd(l.amt)}</p>`, 'ลบ', () => bkSave({ ...d, lines: d.lines.filter(x => x.id !== l.id) })) },
  bkpost: e => { const d = bkDoc(), l = d.lines.find(x => x.id === e.dataset.id), acc = S.bka, id = newId();
    ask(`<h2>ลงบัญชี ${sd(l.amt)}</h2><p>ใช้กับค่าธรรมเนียม ดอกเบี้ย หรือโอนระหว่างบัญชี ถ้าเป็นการรับชำระหรือจ่ายบิล ให้ทำที่ใบเสร็จหรือใบสำคัญจ่าย แล้วค่อยจับคู่</p><label>บัญชีคู่<select name="a" id="j-a">${accOpt(a => a !== acc, l.amt < 0 ? '6290' : '4290')}</select></label><label>คำอธิบาย<input name="memo" id="j-m" required maxlength="200" value="${esc(l.d)}"></label>`, 'ลงบัญชี', async v => {
      needSure(); const amt = Math.abs(l.amt), L = (a, dr, cr) => ({ a, d: '', dr, cr }); await post({ id, date: l.date, book: 'JV', memo: v.memo.trim(), lines: l.amt > 0 ? [L(acc, amt, 0), L(v.a, 0, amt)] : [L(v.a, amt, 0), L(acc, 0, amt)] }); await setM(l.id, [id + ':' + (l.amt > 0 ? 0 : 1)]) }) },
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'bka') { S.bka = t.value; draw() } else if (t.id === 'bkm' && t.value) { S.bkm = t.value; draw() }
  else if (t.dataset.pre) run(async () => { const d = bkDoc(), pre = (d.pre || []).filter(k => k !== t.dataset.pre); if (t.checked) pre.push(t.dataset.pre); await bkSave({ ...d, pre }); S.bs = S.bs.map(x => x.id === d.id ? { ...d, pre } : x); S.preOpen = true; draw() });
  else if (t.dataset.file && t.files[0]) run(async () => { const f = t.files[0], rows = await readFile(f); if (/\.xlsx$/i.test(f.name)) { const h = rows.findIndex(r => r.some(c => /วันที่|date/i.test(c))), d = h < 0 ? 0 : rows[h].findIndex(c => /วันที่|date/i.test(c)); rows.forEach((r, i) => { if (i > h && /^\d{5}/.test(r[d])) r[d] = xdate(r[d]) }) } const buf = await f.arrayBuffer(); let s = new TextDecoder().decode(buf); if (s.includes('\ufffd')) s = new TextDecoder('windows-874').decode(buf); $('#' + t.dataset.file).value = /\.xlsx$/i.test(f.name) ? rows.map(r => r.map(c => String(c).replace(/[\t\n]/g, ' ')).join('\t')).join('\n') : s });
});
// เลือกชื่อสินค้าในรายการเอกสาร: เติมหน่วยและราคาให้
document.addEventListener('input', e => {
  const t = e.target, sale = t.dataset.t === 'd' && S.sd, pur = t.dataset.k === 'd' && S.pd && ['PR', 'PO'].includes(S.pd.t); if (!sale && !pur) return;
  const row = t.closest('[data-i]'), x = (sale ? S.sd : S.pd).items[+row.dataset.i], p = byName(t.value); if (!p) return;
  const set = (k, v) => { const el = row.querySelector(`[data-${sale ? 't' : 'k'}="${k}"]`); if (!x[k] && v) { x[k] = v; el.value = v } };
  set('u', p.unit); set('p', (sale ? p.price : p.cost) ? fmt(sale ? p.price : p.cost) : ''); sale ? stot() : btotal();
});
