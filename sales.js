// หน้าจอฝั่งขาย ลูกหนี้ และภาษีขาย
const V = Sale, vatCo = () => co().vat !== false;
const cust = id => S.pt.find(p => p.id === id);
const snapCust = p => ({ id: p.id, name: p.name, taxId: p.taxId || '', branch: p.branch || '', address: p.address || '' });
const seller = () => { const c = co(); return { name: c.name, taxId: c.taxId || '', branch: c.branch || '', address: c.address || '' } };
const dl = (id, t) => `<a href="#sales" data-a="doc" data-id="${esc(id)}">${esc(t)}</a>`;
const opt = (o, v) => Object.entries(o).map(([k, n]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(n)}</option>`).join('');
const revAcc = (all, v) => opt(Object.fromEntries(Object.keys(S.coa).sort().filter(a => S.coa[a].on && (all || S.coa[a].t === 'R')).map(a => [a, label(a)])), v);
const custOpt = v => `<option value="">เลือกลูกค้า</option>` + opt(Object.fromEntries([...S.pt].sort((a, b) => a.name.localeCompare(b.name, 'th')).map(p => [p.id, p.name])), v);
const drafts = () => S.sl.filter(d => d.type === 'IV' && !S.js.some(j => j.id === d.id));
const billed = q => V.live(S.js, 'IV').filter(j => j.sale.qt === q.id);
const QS = { open: 'รอลูกค้าตอบ', yes: 'ลูกค้าตกลง', no: 'ลูกค้าไม่ตกลง' };

// ---------- รายการเอกสาร ----------
function sales() {
  if (S.sd) return saleForm(); if (S.doc) { const v = docView(); if (v) return v; S.doc = null }
  const inv = new Map(V.invoices(S.js).map(v => [v.id, v])), t = today(), rows = [];
  for (const q of S.sl.filter(d => d.type === 'QT')) rows.push({ id: q.id, k: 'QT', date: q.date, no: q.no, name: q.cust.name, total: q.total, st: billed(q).length ? 'ออกใบแจ้งหนี้แล้ว' : QS[q.state] });
  for (const d of drafts()) rows.push({ id: d.id, k: 'IV', date: d.date, no: 'ร่าง', name: d.cust?.name || '', total: d.total, st: 'ร่าง', draft: 1 });
  for (const j of S.js) if (j.sale && j.status === 'posted' && !j.reversalOf) {
    const v = inv.get(j.id), x = C.reversedBy(S.js, j.id);
    rows.push({ id: j.id, k: j.book, date: j.date, no: j.no, tx: j.sale.tx?.no, name: j.sale.cust.name, total: j.sale.total, st: x ? 'ยกเลิก' : v ? (v.bal ? (v.due < t ? `เกินกำหนด ค้าง ${fmt(v.bal)}` : `ค้าง ${fmt(v.bal)}`) : 'ชำระครบ') : '', bad: v?.bal && v.due < t && !x });
  }
  const q = S.sq.trim().toLowerCase(), list = rows.filter(r => (!S.sty || r.k === S.sty) && (!q || [r.no, r.tx, r.name].join(' ').toLowerCase().includes(q))).sort((a, b) => (b.draft || 0) - (a.draft || 0) || (a.date < b.date ? 1 : a.date > b.date ? -1 : a.no < b.no ? 1 : -1)), lim = S.more || 200;
  const NM = { QT: 'ใบเสนอราคา', IV: 'ใบแจ้งหนี้', RC: 'ใบเสร็จ', CN: 'ใบลดหนี้' };
  return `<div class="row"><h1>ขาย</h1><button data-a="newqt">เพิ่มใบเสนอราคา</button><button data-a="pullqt">ดึงใบเสนอราคา</button><button class="go" data-a="newiv">เพิ่มใบแจ้งหนี้</button></div>
  <div class="row gap"><label class="w">ค้นหาเลขที่หรือชื่อลูกค้า<input id="sq" type="search" value="${esc(S.sq)}"></label><label>แสดง<select id="sty"><option value="">ทั้งหมด</option>${opt(NM, S.sty)}</select></label></div>
  <div id="slist">${list.length ? `<div class="scroll gap"><table class="wide"><thead><tr><th>วันที่<th>เอกสาร<th>เลขที่<th>ใบกำกับภาษี<th>ลูกค้า<th class="n">ยอดรวม<th>สถานะ</tr></thead><tbody>${list.slice(0, lim).map(r => `<tr><td>${thDate(r.date)}<td>${NM[r.k]}<td>${r.draft ? `<a href="#sales" data-a="editsl" data-id="${esc(r.id)}">ร่าง</a>` : dl(r.id, r.no)}<td>${esc(r.tx) || '-'}<td>${esc(r.name)}<td class="n">${fmt(r.total)}<td class="${r.bad ? 'bad' : ''}">${r.draft ? '<span class="tag d">ร่าง</span>' : esc(r.st)}</tr>`).join('')}</tbody></table></div>${list.length > lim ? `<button class="gap" data-a="more">แสดงเพิ่ม (เหลือ ${list.length - lim})</button>` : ''}` : `<p class="gap mut">${rows.length ? 'ไม่พบเอกสารที่ค้นหา' : S.pt.length ? 'ยังไม่มีเอกสาร เริ่มจากใบเสนอราคา หรือออกใบแจ้งหนี้ได้เลย' : 'เริ่มจากเพิ่มลูกค้าที่เมนูลูกค้า แล้วค่อยออกเอกสาร'}</p>`}</div>`;
}

// ---------- ฟอร์มใบเสนอราคา / ใบแจ้งหนี้ ----------
const item0 = () => ({ d: '', q: '1', u: '', p: '' });
const withK = i => byName(i.d)?.id ? { k: byName(i.d).id } : {};
const newSd = type => ({ type, id: newId(), cust: '', date: today(), days: '30', kind: 'goods', mode: vatCo() ? 'ex' : 'no', rev: '4110', disc: '', note: '', items: [item0()], qt: '' });
const loadSd = d => ({ type: d.type, id: d.id, no: d.no, state: d.state, cust: d.cust?.id || '', date: d.date, days: String(V.days(d.date, d.due)), kind: d.kind, mode: d.mode, rev: d.rev, disc: d.disc ? fmt(d.disc) : '', note: d.note || '', qt: d.qt || '', pj: d.pj || '', ...(d.dn ? { dn: d.dn, reason: d.dn.reason } : {}), items: d.items.map(i => ({ d: i.d, q: V.qtyFmt(i.q), u: i.u, p: fmt(i.p) })) });
function readSd() {
  const s = S.sd, e = [], p = cust(s.cust); if (!p) e.push('เลือกลูกค้า'); if (!C.validDate(s.date)) e.push('ใส่วันที่ให้ถูกต้อง'); if (!/^\d{1,3}$/.test(s.days.trim())) e.push('จำนวนวันต้องเป็นตัวเลข 0-999');
  const items = s.items.filter(i => i.d.trim() || i.p).map((i, n) => { const q = V.qty(i.q), pr = C.money(i.p); if (!i.d.trim()) e.push(`รายการ ${n + 1}: ใส่ชื่อสินค้าหรือบริการ`); if (!q) e.push(`รายการ ${n + 1}: จำนวนไม่ถูกต้อง`); if (pr === null) e.push(`รายการ ${n + 1}: ราคาไม่ถูกต้อง`); return { ...withK(i), d: i.d.trim(), q: q || 0, u: i.u.trim(), p: pr || 0, amt: V.amount(q || 0, pr || 0) } });
  if (!items.length) e.push('ใส่อย่างน้อย 1 รายการ'); const disc = C.money(s.disc); if (disc === null) e.push('ส่วนลดไม่ถูกต้อง');
  const mode = s.kind === 'ob' ? 'no' : s.mode, t = V.calc(items, disc || 0, mode); if (items.length && t.total <= 0) e.push('ยอดรวมต้องมากกว่า 0');
  if (s.dn && !s.reason?.trim()) e.push('ใส่เหตุผลการเพิ่มหนี้');
  return { e, d: { ...(s.pj ? { pj: s.pj } : {}), ...(s.dn ? { dn: { ...s.dn, reason: (s.reason || '').trim() } } : {}), type: s.type, cust: p ? snapCust(p) : null, date: s.date, due: C.validDate(s.date) ? V.addDays(s.date, +s.days || 0) : s.date, kind: s.kind, mode, rate: 7, rev: s.rev, items, disc: disc || 0, base: t.base, vat: t.vat, total: t.total, note: s.note.trim(), qt: s.qt } };
}
function saleForm() {
  const s = S.sd, q = s.type === 'QT', ob = s.kind === 'ob';
  return `<div id="sf"><div class="row"><h1>${q ? s.no ? 'แก้ไข ' + esc(s.no) : 'ใบเสนอราคาใหม่' : s.dn ? 'ใบเพิ่มหนี้ของ ' + esc(s.dn.no) : 'ใบแจ้งหนี้ใหม่'}</h1>${q || s.dn ? '' : '<button data-a="pullqt">ดึงใบเสนอราคา</button>'}<button data-a="closesl">ปิด</button></div>
  <div class="row gap"><label class="w">ลูกค้า<select id="s-cust">${custOpt(s.cust)}</select></label><button data-a="goset" data-to="customers">ตั้งค่าลูกค้า</button><label>วันที่<input type="date" id="s-date" value="${esc(s.date)}"></label><label>${q ? 'ยืนราคา (วัน)' : 'เครดิต (วัน)'}<input id="s-days" inputmode="numeric" value="${esc(s.days)}"></label></div>
  <div class="row gap"><label>ขายอะไร<select id="s-kind">${opt(q ? { goods: 'สินค้า', service: 'บริการ' } : V.KINDS, s.kind)}</select></label>${ob ? '' : `<label class="w">ราคาและ VAT<select id="s-mode"${vatCo() ? '' : ' disabled'}>${opt(V.MODES, s.mode)}</select></label>`}<label class="w">${ob ? 'บัญชีคู่กับลูกหนี้' : 'บัญชีรายได้'}<select id="s-rev">${revAcc(ob, s.rev)}</select></label></div>
  ${q ? '' : `<p class="mut gap">${ob ? 'ใช้ตั้งลูกหนี้ที่ค้างมาก่อนเริ่มใช้ระบบ ไม่ออกใบกำกับและไม่เข้ารายงานขาย ใน JV ยอดยกมาจึงไม่ต้องใส่ลูกหนี้ ให้ใช้บัญชีคู่เดียวกับที่เลือกนี้รับผลต่างแทน' : s.mode === 'no' ? 'ไม่มี VAT จึงไม่ออกใบกำกับภาษี' : s.kind === 'goods' ? 'สินค้า: ระบบออกใบกำกับภาษีพร้อมใบแจ้งหนี้ ใช้วันที่ส่งมอบ' : 'บริการ: ภาษีขายรอถึงกำหนด ระบบออกใบกำกับภาษีให้เมื่อรับเงิน'}</p>`}
  ${s.dn ? `<div class="row gap"><label class="w">เหตุผลที่เพิ่มหนี้<input id="s-reason" maxlength="200" value="${esc(s.reason)}"></label></div><p class="mut">ใส่เฉพาะส่วนที่เพิ่มขึ้นจากเอกสารเดิม</p>` : ''}<div class="it h"><span>รายการ</span><span class="n">จำนวน</span><span>หน่วย</span><span class="n">ราคาต่อหน่วย</span><span class="n">จำนวนเงิน</span><span></span></div><div id="its"></div>${prodList()}<button data-a="additem">เพิ่มรายการ</button>
  <div class="row gap">${S.dm?.length ? `<label class="w">แผนก / โครงการ<select id="s-pj">${dimOpts(s.pj)}</select></label>` : ''}<label class="w">หมายเหตุ<input id="s-note" maxlength="300" value="${esc(s.note)}"></label><label>ส่วนลดท้ายบิล<input id="s-disc" class="n" inputmode="decimal" value="${esc(s.disc)}"></label></div>
  <div class="bal" id="stot" aria-live="polite"></div><div id="errs"></div>
  <div class="row gap">${q ? '<button class="go" data-a="saveqt">บันทึกใบเสนอราคา</button>' : `<button class="go" data-a="issue">${s.kind === 'goods' && s.mode !== 'no' ? 'ออกใบแจ้งหนี้และใบกำกับภาษี' : 'ออกใบแจ้งหนี้'}</button><button data-a="saveiv">บันทึกร่าง</button>${S.sl.some(d => d.id === s.id) ? '<button data-a="delsl">ลบร่าง</button>' : ''}`}</div></div>`;
}
const saleReady = () => S.sd && view() === 'sales' ? items() : S.rc && view() === 'ar' && rcTotals();
function items() {
  $('#its').innerHTML = S.sd.items.map((x, i) => `<div class="it" data-i="${i}"><input data-t="d" list="prods" id="t${i}d" aria-label="รายการ ${i + 1}" placeholder="สินค้าหรือบริการ" maxlength="200" value="${esc(x.d)}"><input class="n" inputmode="decimal" data-t="q" id="t${i}q" aria-label="จำนวน ${i + 1}" value="${esc(x.q)}"><input data-t="u" id="t${i}u" aria-label="หน่วย ${i + 1}" placeholder="หน่วย" maxlength="20" value="${esc(x.u)}"><input class="n" inputmode="decimal" data-t="p" id="t${i}p" aria-label="ราคาต่อหน่วย ${i + 1}" placeholder="ราคา" value="${esc(x.p)}"><span class="n amt"></span><button class="x" data-a="rmitem" data-i="${i}" aria-label="ลบรายการ ${i + 1}">✕</button></div>`).join(''); stot();
}
function stot() {
  const { d } = readSd(); document.querySelectorAll('#its .it').forEach((r, i) => { const x = S.sd.items[i]; r.querySelector('.amt').textContent = fmt(V.amount(V.qty(x.q) || 0, C.money(x.p) || 0)) });
  $('#stot').innerHTML = `<span>ก่อน VAT <b>${fmt(d.base)}</b></span>${d.mode === 'no' ? '' : `<span>VAT 7% <b>${fmt(d.vat)}</b></span>`}<span>รวมทั้งสิ้น <b>${fmt(d.total)}</b></span>`;
}

// ---------- เอกสาร ----------
const PAPER = `.paper .logo{display:block;width:auto;height:120px;max-width:280px;object-fit:contain;object-position:left center;margin-bottom:10px}.paper table.acct th,.paper table.acct td{font-size:13px;padding:4px 8px}.paper table.acct .cr{padding-left:32px}.paper h1{font-size:20px;margin:8px 0}.paper h3{font-size:16px}.paper.report{padding:0;border:0}.paper.report h2{text-align:left;font-size:16px;margin-top:12px}.paper a{color:#111;text-decoration:none}.paper .big{display:flex;flex-wrap:wrap;gap:8px 32px}.paper .big b{display:block;font-size:20px}.paper .cols{display:grid;grid-template-columns:1fr 1fr;gap:16px}.paper .scroll{overflow:visible}.paper .wide{min-width:0}.paper .mut{color:#555}.paper .bad{color:#b3240a}.paper.report table{margin-top:8px}.paper.report th,.paper.report td{font-size:12px;padding:4px 6px}.paper .sum td,.paper tfoot td{font-weight:600}.paper{background:#fff;color:#111;border:1px solid #bbb;padding:32px;font:14px/1.5 "IBM Plex Sans Thai","Noto Sans Thai","TH Sarabun New",Tahoma,sans-serif;position:relative;overflow-wrap:anywhere}.paper h2{font-size:22px;margin:0;text-align:right;line-height:1.35}.paper .top,.paper .two{display:flex;flex-wrap:wrap;justify-content:space-between;gap:16px 32px}.paper .top>*{flex:1 1 220px}.paper .two{margin-top:20px}.paper .two>*{flex:1 1 220px}.paper p{margin:0;max-width:none}.paper table{width:100%;border-collapse:collapse;margin-top:20px;font-size:14px}.paper th,.paper td{border:1px solid #888;padding:6px 8px;text-align:left;font-size:14px;color:#111}.paper .n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.paper .void{border:3px solid #c22;color:#c22;padding:4px 12px;font-size:22px;font-weight:600;display:inline-block;margin-bottom:12px}.paper .sign{display:flex;gap:40px;margin-top:auto;padding-top:64px}.paper .signs{margin-top:auto;padding-top:40px}.paper .recv{margin-bottom:16px;text-align:right}.paper .sign3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.paper .sign3>div{border:1px solid #888;padding:8px 6px;text-align:center;font-size:13px}.paper .sign3 span{display:block;height:52px}.paper.report .signs{margin-top:8px}.paper:not(.report){display:flex;flex-direction:column}.paper>*{flex-shrink:0}.paper .void{align-self:flex-start}.paper.sheet{border:0;padding:0;min-height:1033px}.paper .sign p{flex:1;border-top:1px solid #111;text-align:center;padding-top:6px}`;
// รูปแบบเอกสารพิมพ์: ทุกกฎต้องขึ้นต้นด้วย .paper เพื่อให้ติดไปกับ PDF
const PAPER_STYLE = [
  // เส้นตารางครบทุกช่องทุกด้าน (ชนะกฎของหน้าจอที่ลบเส้นแถวสุดท้าย)
  '.paper table{border-collapse:collapse;border:1px solid #8aa4bf}',
  '.paper table th,.paper table td,.paper table tbody tr td,.paper table tbody tr:last-child td,.paper table tr.sum td,.paper table tfoot td{border:1px solid #8aa4bf}',
  '.paper table thead th{background:#1f4f7a;color:#fff;font-weight:600;padding:8px 10px;border-color:#1f4f7a #6f93b5}',
  '.paper table td{padding:7px 10px}',
  '.paper table tbody tr:nth-child(even) td{background:#f5f9fd}',
  '.paper table tbody tr td[colspan]{background:#eef4fa;font-weight:600}',
  '.paper table tbody tr:last-child td[colspan],.paper table tbody tr:last-child td[colspan]~td{background:#d6e7f7;font-weight:700;font-size:15px;color:#0f3557}',
  '.paper table tbody tr.sum td,.paper table tr.sum td,.paper table tfoot td{background:#d6e7f7;font-weight:700;color:#0f3557}',
  '.paper table.acct thead th{background:#dceaf7;color:#0f3557;border-color:#8aa4bf}',
  // หัวเอกสาร
  '.paper:not(.report) .top{border-bottom:3px solid #1f4f7a;padding-bottom:14px}',
  '.paper:not(.report) .top h2{width:fit-content;margin-left:auto;color:#fff;background:linear-gradient(120deg,#1f2d40,#2b6391 60%,#1d7273);border-radius:12px;padding:10px 20px;font-size:20px}',
  '.paper:not(.report) .top h2+p{margin-top:8px;color:#1f4f7a;font-weight:600}',
  // กล่องคู่ค้าและกล่องเลขที่เอกสาร
  '.paper:not(.report) .two{margin-top:16px;gap:14px;align-items:stretch}',
  '.paper:not(.report) .two>div{background:#f5f9fd;border:1px solid #c4d7ea;border-left:5px solid #2b6391;border-radius:10px;padding:10px 14px}',
  '.paper:not(.report) .two>div:last-child{border-left-color:#1d7273}',
  '.paper:not(.report) table+p{margin-top:12px;background:#f0f7f6;border:1px solid #b9dad6;border-radius:8px;padding:7px 14px;font-weight:600;color:#14504f}',
  // ช่องลงนาม
  '.paper .sign3>div{border:1px solid #8aa4bf;border-radius:10px;padding:0 0 8px;overflow:hidden}',
  '.paper .sign3>div>b{display:block;background:#dceaf7;color:#0f3557;padding:6px;border-bottom:1px solid #8aa4bf}',
  '.paper .recv{color:#333}',
  '.paper.report h2{color:#0f3557;border-bottom:2px solid #1f4f7a;padding-bottom:4px}',
].join('');
document.head.appendChild(document.createElement('style')).textContent = PAPER + PAPER_STYLE;
// คู่บัญชีเดบิต / เครดิต ของใบตั้งหนี้
const entries = o => o.lines?.length ? `<table class="acct"><thead><tr><th>การบันทึกบัญชี (${esc(o.no)})<th class="n">เดบิต<th class="n">เครดิต</tr></thead><tbody>${o.lines.map(l => `<tr><td${l.cr ? ' class="cr"' : ''}>${esc(l.a)} ${esc(S.coa[l.a]?.n)}<td class="n">${fmt(l.dr)}<td class="n">${fmt(l.cr)}</tr>`).join('')}<tr class="sum"><td>รวม<td class="n">${fmt(o.lines.reduce((t, l) => t + l.dr, 0))}<td class="n">${fmt(o.lines.reduce((t, l) => t + l.cr, 0))}</tr></tbody></table>` : '';
// ช่องลงนามท้ายเอกสาร: ผู้จัดทำ > ผู้ตรวจสอบ > ผู้อนุมัติ  (party = ผู้ลงนามฝั่งคู่ค้า ถ้ามี)
const signs = (party, o) => `<div class="signs">${party ? `<p class="recv">${party} ........................................ วันที่ ....../....../......</p>` : ''}<div class="sign3">${['ผู้จัดทำ', 'ผู้ตรวจสอบ', 'ผู้อนุมัติ'].map((t, i) => `<div><b>${t}</b><span></span><p>(${i === 0 && o?.by ? esc(o.by) : '....................................'})</p><p>วันที่ ....../....../......</p></div>`).join('')}</div></div>`;
function paper(o, copy) {
  const s = o.sale, k = o.book, me = s.co || seller(), c = s.cust, ln = [], sum = [], tax = s.tx?.no, taxCn = k === 'CN' && s.kind === 'goods' && s.vat;
  const T = { QT: 'ใบเสนอราคา', IV: tax ? 'ใบแจ้งหนี้ / ใบกำกับภาษี' : s.kind === 'ob' ? 'ใบแจ้งหนี้ (ยอดยกมา)' : 'ใบแจ้งหนี้', RC: tax ? 'ใบเสร็จรับเงิน / ใบกำกับภาษี' : 'ใบเสร็จรับเงิน', CN: taxCn ? 'ใบลดหนี้' : 'ใบลดยอดใบแจ้งหนี้' }[k];
  const br = p => [p.taxId && 'เลขประจำตัวผู้เสียภาษี ' + p.taxId, p.branch].filter(Boolean).join(' ');
  let head = '<th>รายการ<th class="n">จำนวน<th class="n">ราคาต่อหน่วย<th class="n">จำนวนเงิน';
  if (k === 'QT' || k === 'IV') { s.items.forEach(i => ln.push(`<td>${esc(i.d)}<td class="n">${V.qtyFmt(i.q)} ${esc(i.u)}<td class="n">${fmt(i.p)}<td class="n">${fmt(i.amt)}`)); if (s.disc) sum.push(['ส่วนลด', -s.disc]); if (s.mode !== 'no') sum.push(['มูลค่าก่อน VAT', s.base], ['ภาษีมูลค่าเพิ่ม 7%', s.vat]); sum.push(['รวมทั้งสิ้น', s.total]) }
  if (k === 'RC') { head = '<th>รายการ<th class="n">จำนวนเงิน'; s.alloc.forEach(a => ln.push(`<td>${esc(a.what || '')} ตามใบแจ้งหนี้ ${esc(a.no)}${a.full ? '' : ' (บางส่วน)'}<td class="n">${fmt(a.pay)}`)); if (tax) sum.push(['มูลค่าก่อน VAT', s.tx.base], ['ภาษีมูลค่าเพิ่ม 7%', s.tx.vat]); sum.push(['รวมรับชำระ', s.total]); if (s.wht) sum.push(['หัก ภาษี ณ ที่จ่าย', -s.wht]); if (s.wht) sum.push(['รับเงินสุทธิ', s.total - s.wht]) }
  if (k === 'CN') { head = '<th>รายการ<th class="n">จำนวนเงิน'; ln.push(`<td>มูลค่าตามเอกสารเดิม ${esc(s.txNo || s.ivNo)} วันที่ ${thDate(s.ivDate)}<td class="n">${fmt(s.was)}`, `<td>มูลค่าที่ถูกต้อง<td class="n">${fmt(s.was - s.base)}`, `<td>ผลต่างที่ลด: ${esc(s.reason)}<td class="n">${fmt(s.base)}`); if (s.vat) sum.push(['ภาษีมูลค่าเพิ่ม 7%', s.vat]); sum.push(['รวมลดหนี้', s.total]) }
  const dnTitle = s.dn && (tax ? 'ใบเพิ่มหนี้ / ใบกำกับภาษี' : 'ใบเพิ่มหนี้'), dnRef = s.dn ? `<p style="margin-top:10px">อ้างอิงเอกสารเดิมเลขที่ ${esc(s.dn.no)} วันที่ ${thDate(s.dn.date)} · มูลค่าเดิม ${fmt(s.dn.was)} · มูลค่าที่ถูกต้อง ${fmt(s.dn.was + s.base)} · ผลต่าง ${fmt(s.base)}<br>เหตุผล: ${esc(s.dn.reason)}</p>` : '';
  const cs = head.split('<th').length - 2;
  return `<div class="paper">${o.void ? '<div class="void">ยกเลิก</div>' : ''}<div class="top"><div>${logoImg()}<b>${esc(me.name)}</b><p>${esc(me.address)}</p><p>${esc(br(me))}</p></div><div><h2>${dnTitle || T}</h2>${copy ? `<p style="text-align:right">${copy}</p>` : ''}</div></div>
  <div class="two"><div><b>ลูกค้า: ${esc(c.name)}</b><p>${esc(c.address)}</p><p>${esc(br(c))}</p></div><div><p>เลขที่ <b>${esc(o.no)}</b></p>${tax ? `<p>เลขที่ใบกำกับภาษี <b>${esc(tax)}</b></p>` : ''}<p>วันที่ ${thDate(o.date)}</p>${k === 'QT' ? `<p>ยืนราคาถึง ${thDate(s.due)}</p>` : k === 'IV' ? `<p>ครบกำหนด ${thDate(s.due)}</p>` : ''}</div></div>
  <table><thead><tr>${head}</tr></thead><tbody>${ln.map(l => `<tr>${l}</tr>`).join('')}${sum.map(([n, v]) => `<tr><td colspan="${cs}" class="n">${n}<td class="n">${v < 0 ? '-' + fmt(-v) : fmt(v)}</tr>`).join('')}</tbody></table><p style="margin-top:10px">(${V.baht(s.total)})</p>${dnRef}${s.note ? `<p>หมายเหตุ: ${esc(s.note)}</p>` : ''}
  ${k === 'IV' && copy !== 'ต้นฉบับ' ? entries(o) : ''}${signs('ผู้รับเอกสาร', o)}</div>`;
}
function curDoc() {
  const q = S.sl.find(d => d.id === S.doc && d.type === 'QT'); if (q) return { book: 'QT', id: q.id, no: q.no, date: q.date, sale: q, q };
  const j = S.js.find(x => x.id === S.doc && x.sale); return j && { ...j, void: !!C.reversedBy(S.js, j.id) };
}
function docView() {
  const o = curDoc(); if (!o) return ''; const s = o.sale, inv = o.book === 'IV' && !o.void && V.invoices(S.js).find(v => v.id === o.id);
  const B = [], bt = (a, t, go) => B.push(`<button data-a="${a}"${go ? ' class="go"' : ''} data-id="${esc(o.id)}">${t}</button>`), rel = [];
  if (o.q) { const bs = billed(o.q); if (o.q.state !== 'no') bt('qtiv', bs.length ? 'ออกใบแจ้งหนี้อีกใบ' : 'ออกใบแจ้งหนี้', 1); if (!bs.length) { bt('editsl', 'แก้ไข'); if (o.q.state !== 'yes') bt('qtyes', 'ลูกค้าตกลง'); if (o.q.state !== 'no') bt('qtno', 'ลูกค้าไม่ตกลง') } bs.forEach(j => rel.push(`ใบแจ้งหนี้ ${dl(j.id, j.no)}`)) }
  if (inv) { if (inv.bal > 0) { bt('payiv', 'รับเงิน', 1); bt('cn', 'ลดหนี้') } for (const j of [...V.live(S.js, 'RC').filter(j => j.sale.alloc.some(a => a.iv === o.id)), ...V.live(S.js, 'CN').filter(j => j.sale.iv === o.id)]) rel.push(`${C.BOOKS[j.book]} ${dl(j.id, j.no)}`); if (s.qt && S.sl.some(d => d.id === s.qt)) rel.push(`ใบเสนอราคา ${dl(s.qt, S.sl.find(d => d.id === s.qt).no)}`) }
  if (o.book === 'RC') s.alloc.forEach(a => rel.push(`ใบแจ้งหนี้ ${dl(a.iv, a.no)}`)); if (o.book === 'CN') rel.push(`ใบแจ้งหนี้ ${dl(s.iv, s.ivNo)}`);
  if (o.book === 'IV' && !o.q && !o.void && s.kind !== 'ob') bt('dn', 'เพิ่มหนี้'); bt('savedoc', 'พิมพ์ / PDF'); if (!o.q) { rel.push(`รายการบัญชี ${jl(o.id, o.no)}`); if (!o.void) { bt('void', 'ยกเลิกเอกสาร'); B.push(recBtn(o.id)) } }
  return `<div class="row"><h1>${esc(o.no)}</h1><button data-a="backsl">กลับ</button>${B.join('')}</div>${inv ? `<p class="gap">${inv.bal ? `ค้างชำระ <b>${fmt(inv.bal)}</b> จาก ${fmt(inv.total)}` : 'ชำระครบแล้ว'}</p>` : o.q ? `<p class="gap">${billed(o.q).length ? 'ออกใบแจ้งหนี้แล้ว' : QS[o.q.state]}</p>` : ''}${rel.length ? `<p>เกี่ยวข้อง: ${rel.join(', ')}</p>` : ''}${byLine(curDoc())}<div class="gap" style="max-width:820px">${paper(o)}</div>`;
}

// ---------- ลูกหนี้ ----------
function ar() {
  if (S.rc) return rcForm(); S.asOf ||= today(); const G = V.aging(S.js, S.asOf);
  if (S.arc) {
    const vs = V.invoices(S.js, S.asOf).filter(v => v.cust.id === S.arc && v.bal), p = cust(S.arc);
    return `<div class="row"><h1>${esc(p?.name || vs[0]?.cust.name)}</h1><button data-a="arback">กลับ</button>${vs.length ? `<button class="go" data-a="receive" data-id="${esc(S.arc)}">รับเงิน</button>` : ''}</div>${vs.length ? `<div class="scroll gap"><table><thead><tr><th>ใบแจ้งหนี้<th>ครบกำหนด<th class="n">ยอดบิล<th class="n">รับแล้ว / ลดหนี้<th class="n">คงค้าง</tr></thead><tbody>${vs.map(v => `<tr><td>${dl(v.id, v.no)}<td class="${v.due < S.asOf ? 'bad' : ''}">${thDate(v.due)}<td class="n">${fmt(v.total)}<td class="n">${fmt(v.paid + v.credit)}<td class="n">${fmt(v.bal)}</tr>`).join('')}</tbody><tfoot><tr><td colspan="4">รวม<td class="n">${fmt(vs.reduce((s, v) => s + v.bal, 0))}</tr></tfoot></table></div>` : '<p class="gap mut">ไม่มียอดค้าง</p>'}`;
  }
  return `<div class="row"><h1>ลูกหนี้คงค้าง</h1><label>ณ วันที่<input type="date" id="asof" value="${S.asOf}"></label>${csvBtn('ar')}</div>
  <div class="big"><div>ลูกหนี้ตามใบแจ้งหนี้<b>${fmt(G.sum)}</b></div><div>บัญชี ${V.AC.ar} ใน GL<b>${fmt(G.gl)}</b></div><div class="${G.gl - G.sum ? 'bad' : ''}">ผลต่าง<b>${fmt(G.gl - G.sum)}</b></div></div>${G.gl - G.sum ? `<p class="gap bad">มี JV ที่ลงบัญชี ${V.AC.ar} โดยไม่มีใบแจ้งหนี้ ตรวจที่เมนูแยกประเภท ถ้าเป็นหนี้ยกมาให้ออกใบแจ้งหนี้ชนิดยอดยกมาแทน</p>` : ''}
  ${G.rows.length ? `<div class="scroll gap"><table class="wide"><thead><tr><th>ลูกค้า${V.BUCKETS.map(b => `<th class="n">${b}`).join('')}<th class="n">รวม</tr></thead><tbody>${G.rows.map(r => `<tr><td><a href="#ar" data-a="arcust" data-id="${esc(r.id)}">${esc(r.name)}</a>${r.b.map(x => `<td class="n">${fmt(x)}`).join('')}<td class="n">${fmt(r.sum)}</tr>`).join('')}</tbody><tfoot><tr><td>รวม${G.b.map(x => `<td class="n">${fmt(x)}`).join('')}<td class="n">${fmt(G.sum)}</tr></tfoot></table></div>` : '<p class="gap mut">ไม่มีลูกหนี้คงค้าง</p>'}`;
}
const startRc = (c, only) => { S.rc = { id: newId(), cust: c, date: today(), bank: S.coa['1120']?.on ? '1120' : '1110', fee: '', rows: {} }; for (const v of V.invoices(S.js)) if (v.cust.id === c && v.bal > 0) S.rc.rows[v.id] = { pay: v.id === only ? fmt(v.bal) : '', rate: '0', wht: '' }; S.sd = null };
const rcInv = () => V.invoices(S.js).filter(v => S.rc.rows[v.id]);
function rcForm() {
  const r = S.rc, vs = rcInv(), banks = Object.fromEntries(Object.keys(S.coa).filter(a => S.coa[a].on && (S.coa[a].t === 'A' && /^11[0-3]/.test(a) || a === '2150')).sort().map(a => [a, a === '2150' ? label(a) + ' (ตัดเงินมัดจำ)' : label(a)]));
  return `<div id="sf"><div class="row"><h1>รับเงินจาก ${esc(cust(r.cust)?.name || vs[0]?.cust.name)}</h1><button data-a="closerc">ปิด</button></div>
  <div class="row gap"><label>วันที่รับเงิน<input type="date" id="r-date" value="${esc(r.date)}"></label><label class="w">เข้าบัญชี<select id="r-bank">${opt(banks, r.bank)}</select></label><label>ค่าธรรมเนียมที่ถูกหัก<input id="r-fee" class="n" inputmode="decimal" value="${esc(r.fee)}"></label></div>
  <div class="gap">${vs.map(v => { const x = r.rows[v.id]; return `<div class="rl" data-iv="${esc(v.id)}"><div><b>${esc(v.no)}</b> <span class="tag">${V.KINDS[v.kind]}</span><br>ค้าง ${fmt(v.bal)}</div><label>ยอดที่ตัดหนี้<input class="n" inputmode="decimal" data-r="pay" id="p-${esc(v.id)}" value="${esc(x.pay)}"></label><button data-a="payfull" data-id="${esc(v.id)}">เต็มจำนวน</button><label>หัก ณ ที่จ่าย<select data-r="rate" id="w-${esc(v.id)}">${opt({ 0: 'ไม่หัก', 1: '1%', 2: '2%', 3: '3%', 5: '5%' }, x.rate)}</select></label><label>ยอดที่ถูกหัก<input class="n" inputmode="decimal" data-r="wht" id="a-${esc(v.id)}" value="${esc(x.wht)}"></label></div>` }).join('')}</div>
  <div class="bal" id="rtot" aria-live="polite"></div><div id="errs"></div><div class="row gap"><button class="go" data-a="postrc">ออกใบเสร็จรับเงิน</button></div></div>`;
}
function readRc() {
  const r = S.rc, alloc = []; let vat = 0, base = 0;
  for (const v of rcInv()) { const x = r.rows[v.id]; if (!x.pay && !x.wht) continue; const pay = C.money(x.pay) ?? NaN, wht = C.money(x.wht) ?? NaN, vt = pay <= v.bal ? V.vatOf(v, pay) : 0; if (v.kind === 'service' && v.sale.mode !== 'no') { vat += vt; base += pay - vt } alloc.push({ iv: v.id, no: v.no, pay, vat: vt, wht, full: pay === v.bal && !v.paid && !v.credit, what: v.sale.items.map(i => i.d).join(', ').slice(0, 300) }) }
  const sum = k => alloc.reduce((s, a) => s + a[k], 0), p = cust(r.cust) || rcInv()[0]?.cust;
  return { date: r.date, cust: p && snapCust(p), bank: r.bank, alloc, total: sum('pay'), wht: sum('wht'), fee: C.money(r.fee) ?? NaN, ...(vat ? { tx: { base, vat } } : {}) };
}
function rcTotals() { const d = readRc(); $('#rtot').innerHTML = `<span>ตัดหนี้ <b>${fmt(d.total || 0)}</b></span><span>ถูกหัก ณ ที่จ่าย <b>${fmt(d.wht || 0)}</b></span><span>เงินเข้าบัญชี <b>${fmt((d.total - d.wht - d.fee) || 0)}</b></span>${d.tx ? `<span>ออกใบกำกับภาษี VAT <b>${fmt(d.tx.vat)}</b></span>` : ''}` }

// ---------- ภาษีขาย / รายงาน / ลูกค้า ----------
function vat() {
  S.ym ||= today().slice(0, 7); const R = V.outputVat(S.js, S.ym);
  return `<div class="row"><h1>ภาษีขาย ${thMonth(S.ym)}</h1><button data-a="ym" data-n="-1">เดือนก่อน</button><button data-a="ym" data-n="1">เดือนถัดไป</button>${csvBtn('vat')}</div>
  <div class="big"><div>รายงานภาษีขาย<b>${fmt(R.vat)}</b></div><div>บัญชี ${V.AC.vat} ใน GL<b>${fmt(R.gl)}</b></div><div class="${R.diff || R.miss.length ? 'bad' : ''}">ผลต่าง<b>${R.diff ? fmt(R.diff) : 'ตรงกัน'}</b></div></div>
  ${R.miss.length ? `<p class="gap bad">เลขใบกำกับขาด: ${R.miss.slice(0, 20).join(', ')}</p>` : ''}
  ${R.items.length ? `<h2 class="gap">รายการที่ต้องตรวจ</h2><p>ลงบัญชีภาษีขายไม่ตรงกับเอกสาร ถ้าเป็นการขาย ให้กลับรายการ JV แล้วออกเป็นใบแจ้งหนี้</p><div class="scroll"><table><thead><tr><th>วันที่<th>เลขที่<th>คำอธิบาย<th class="n">ใน GL<th class="n">ตามรายงาน<th class="n">ต่าง</tr></thead><tbody>${R.items.map(i => `<tr><td>${thDate(i.date)}<td>${jl(i.id, i.no)}<td>${esc(i.memo)}<td class="n">${fmt(i.gl)}<td class="n">${fmt(i.want)}<td class="n">${fmt(i.diff)}</tr>`).join('')}</tbody></table></div>` : ''}
  ${R.clear.length ? `<p class="gap mut">ไม่รวมรายการปิดภาษีสิ้นเดือน: ${R.clear.map(c => jl(c.id, c.no)).join(', ')}</p>` : ''}
  <h2 class="gap">รายงานภาษีขาย</h2>${R.rows.length ? `<div class="scroll"><table class="wide"><thead><tr><th>ลำดับ<th>วันที่<th>เลขที่<th>ลูกค้า<th>เลขผู้เสียภาษี<th>สาขา<th class="n">มูลค่า<th class="n">VAT</tr></thead><tbody>${R.rows.map((r, i) => `<tr><td>${i + 1}<td>${thDate(r.date)}<td>${dl(r.id, r.no)}<td>${esc(r.cust.name)} ${r.cancelled ? '<span class="tag">ยกเลิก</span>' : ''}<td>${esc(r.cust.taxId) || '-'}<td>${esc(r.cust.branch) || '-'}<td class="n">${fmt(r.base)}<td class="n">${fmt(r.vat)}</tr>`).join('')}</tbody><tfoot><tr><td colspan="6">รวม<td class="n">${fmt(R.base)}<td class="n">${fmt(R.vat)}</tr></tfoot></table></div>` : '<p class="mut">ไม่มีใบกำกับภาษีในเดือนนี้</p>'}`;
}
const BY = { cust: 'ลูกค้า', item: 'สินค้า / บริการ', month: 'เดือน' };
function salesreport() {
  const f = range(), R = V.report(S.js, f.from, f.to, S.by), mx = Math.max(1, ...R.rows.map(r => r.base));
  return `<h1>รายงานขาย</h1><div class="row gap"><label>แยกตาม<select id="by">${opt(BY, S.by)}</select></label>${rangeUi()}${csvBtn('salesreport')}</div>
  ${R.rows.length ? `<div class="scroll gap"><table><thead><tr><th>${BY[S.by]}<th style="width:28%"><th class="n">ก่อน VAT<th class="n">VAT<th class="n">รวม</tr></thead><tbody>${R.rows.map(r => `<tr><td>${S.by === 'month' ? thMonth(r.n) : esc(r.n)}${S.by === 'item' && r.q ? `<br><span class="mut">จำนวน ${V.qtyFmt(r.q)}</span>` : ''}<td><div style="height:20px;background:var(--hot);width:${Math.max(0, r.base / mx * 100)}%"></div><td class="n">${fmt(r.base)}<td class="n">${fmt(r.vat)}<td class="n">${fmt(r.base + r.vat)}</tr>`).join('')}</tbody><tfoot><tr><td colspan="2">รวม (หักใบลดหนี้แล้ว)<td class="n">${fmt(R.base)}<td class="n">${fmt(R.vat)}<td class="n">${fmt(R.base + R.vat)}</tr></tfoot></table></div>` : '<p class="gap mut">ไม่มียอดขายในช่วงนี้</p>'}`;
}
const custForm = p => `<h2>${p ? 'แก้ไขลูกค้า' : 'เพิ่มลูกค้า'}</h2><label>ชื่อลูกค้า<input name="name" id="u-name" required maxlength="150" value="${esc(p?.name)}"></label><label>ที่อยู่<input name="address" id="u-ad" maxlength="300" value="${esc(p?.address)}"></label><label>เลขผู้เสียภาษี 13 หลัก<input name="taxId" id="u-tax" inputmode="numeric" maxlength="17" value="${esc(p?.taxId)}"></label><label>สาขา<input name="branch" id="u-br" maxlength="60" value="${esc(p ? p.branch : 'สำนักงานใหญ่')}"></label><label>เครดิต (วัน)<input name="days" id="u-days" inputmode="numeric" maxlength="3" value="${esc(p?.days ?? 30)}"></label>`;
const cleanCust = (v, id) => { const name = v.name.trim(), taxId = v.taxId.replace(/\D/g, ''); if (!name) throw fail('ใส่ชื่อลูกค้า'); if (taxId && taxId.length !== 13) throw fail('เลขผู้เสียภาษีต้องมี 13 หลัก'); if (!/^\d{1,3}$/.test(v.days.trim())) throw fail('จำนวนวันต้องเป็นตัวเลข'); if (S.pt.some(p => p.id !== id && p.name === name && (p.branch || '') === v.branch.trim())) throw fail('มีลูกค้าชื่อและสาขานี้แล้ว'); return { name, taxId, address: v.address.trim(), branch: v.branch.trim(), days: +v.days } };
const customers = () => `<div class="row"><h1>ลูกค้า</h1><button class="go" data-a="newcust">เพิ่มลูกค้า</button></div>${S.pt.length ? `<div class="scroll gap"><table><thead><tr><th>ชื่อ<th>เลขผู้เสียภาษี<th>เครดิต<th></tr></thead><tbody>${[...S.pt].sort((a, b) => a.name.localeCompare(b.name, 'th')).map(p => `<tr><td>${esc(p.name)}<br><span class="mut">${esc(p.branch)}</span><td>${esc(p.taxId) || '-'}<td>${esc(p.days)} วัน<td class="n"><button data-a="editcust" data-id="${esc(p.id)}">แก้ไข</button></tr>`).join('')}</tbody></table></div>` : '<p class="gap mut">ยังไม่มีลูกค้า</p>'}`;
const SaleViews = { sales, ar, vat, salesreport, customers };
const SaleCsv = {
  ar: () => { const G = V.aging(S.js, S.asOf); return [['ลูกค้า', ...V.BUCKETS, 'รวม'], ...G.rows.map(r => [r.name, ...r.b.map(b), b(r.sum)])] },
  vat: () => [['ลำดับ', 'วันที่', 'เลขที่', 'ลูกค้า', 'เลขผู้เสียภาษี', 'สาขา', 'มูลค่า', 'VAT', 'สถานะ'], ...V.outputVat(S.js, S.ym).rows.map((r, i) => [i + 1, r.date, r.no, r.cust.name, r.cust.taxId, r.cust.branch, b(r.base), b(r.vat), r.cancelled ? 'ยกเลิก' : ''])],
  salesreport: () => { const f = range(); return [[BY[S.by], 'ก่อน VAT', 'VAT', 'รวม'], ...V.report(S.js, f.from, f.to, S.by).rows.map(r => [r.n, b(r.base), b(r.vat), b(r.base + r.vat)])] },
};

// ---------- สร้างรายการบัญชีจากเอกสาร ----------
const buildIv = (id, d, who) => { const { type, date, ...s } = d, sale = { ...s, co: who }; if (d.kind === 'goods' && d.vat) sale.tx = { base: d.base, vat: d.vat }; return { id, date, book: 'IV', memo: `${d.kind === 'ob' ? 'ลูกหนี้ยกมา' : 'ขาย' + V.KINDS[d.kind]} ${d.cust.name}`, lines: V.invoiceLines(sale), sale } };
const buildRc = (id, r, who) => { const { date, ...sale } = r; sale.co = who; return { id, date, book: 'RC', memo: `รับชำระจาก ${r.cust.name}`, lines: V.receiptLines(sale), sale } };
async function sampleSales(cid) { // ข้อมูลสมมติของบริษัทตัวอย่าง
  const ym = today().slice(0, 7), D = `${ym}-01`, who = { name: 'บริษัทตัวอย่าง จำกัด', taxId: '', branch: 'สำนักงานใหญ่', address: '99 ถนนตัวอย่าง กรุงเทพฯ' }, put = (p, d) => db.doc(`companies/${cid}/${p}`).set(d);
  const cs = [['ร้านกาแฟตัวอย่าง', 30], ['บริษัท ลูกค้าสมมติ จำกัด', 15]].map(([name, days]) => ({ id: newId(), name, taxId: '', branch: 'สำนักงานใหญ่', address: 'กรุงเทพฯ', days }));
  for (const { id, ...p } of cs) await put('partners/' + id, p);
  const mk = (c, kind, items, days) => { const it = items.map(([d, q, u, p]) => ({ ...({ 'เมล็ดกาแฟคั่ว': { k: 'p0' }, 'แก้วกระดาษ': { k: 'p1' }, 'เครื่องบดกาแฟ': { k: 'p3' } })[d], d, q: q * 10000, u, p: p * 100, amt: q * p * 100 })), t = V.calc(it, 0, 'ex'); return { type: 'IV', cust: snapCust(c), date: D, due: V.addDays(D, days), kind, mode: 'ex', rate: 7, rev: kind === 'goods' ? '4110' : '4120', items: it, disc: 0, base: t.base, vat: t.vat, total: t.total, note: '', qt: '' } };
  const js = [], add = (j, n, tx) => { const { id, ...x } = j; if (x.sale.tx) x.sale.tx.no = C.jvNo('TX', D, tx); const o = { ...x, no: C.jvNo(j.book, D, n), status: 'posted', postedAt: new Date().toISOString() }; js.push({ id, ...o }); return put('journals/' + id, o) };
  await add(buildIv(newId(), mk(cs[0], 'goods', [['เมล็ดกาแฟคั่ว', 50, 'กก.', 400], ['แก้วกระดาษ', 1000, 'ใบ', 3]], 30), who), 1, 1);
  const sv = buildIv(newId(), mk(cs[1], 'service', [['ค่าบริการที่ปรึกษา', 1, 'งาน', 100000]], 15), who); await add(sv, 2);
  const v = V.invoices(js).find(x => x.id === sv.id), vt = V.vatOf(v, v.bal);
  await add(buildRc(newId(), { date: D, cust: v.cust, bank: '1120', alloc: [{ iv: v.id, no: v.no, pay: v.bal, vat: vt, wht: 300000, full: true, what: 'ค่าบริการที่ปรึกษา' }], total: v.bal, wht: 300000, fee: 0, tx: { base: v.bal - vt, vat: vt } }, who), 1, 2);
  await put('sales/' + newId(), { ...mk(cs[0], 'goods', [['เครื่องบดกาแฟ', 1, 'เครื่อง', 18500]], 30), type: 'QT', no: C.jvNo('QT', D, 1), state: 'open' });
}
const slRef = id => db.doc(`${base()}/sales/${id}`);
const leave = (dirty, cb) => dirty ? ask('<h2>ปิดโดยไม่บันทึก?</h2><p>สิ่งที่พิมพ์ในหน้านี้จะหายไป</p>', 'ปิดโดยไม่บันทึก', async () => cb()) : (cb(), draw());
const goSales = () => { if (view() !== 'sales') location.hash = 'sales'; draw() };

Object.assign(A, {
  newqt: () => { S.sd = newSd('QT'); S.doc = null; draw() }, newiv: () => { S.sd = newSd('IV'); S.doc = null; draw() },
  dn: e => { const j = S.js.find(x => x.id === e.dataset.id), s = j.sale; if (!cust(s.cust.id)) return toast('ลูกค้ารายนี้ถูกลบแล้ว'); S.sd = { ...newSd('IV'), cust: s.cust.id, kind: s.kind, mode: s.mode, rev: s.rev, days: String(cust(s.cust.id).days ?? 30), pj: s.pj || '', dn: { iv: j.id, no: s.tx?.no || j.no, date: j.date, was: s.base }, reason: '', touched: 1 }; S.doc = null; draw() },
  editsl: e => { S.sd = loadSd(S.sl.find(d => d.id === e.dataset.id)); S.doc = null; draw() },
  closesl: () => leave(S.sd.touched, () => { S.sd = null }), backsl: () => { S.doc = null; draw() },
  doc: e => { S.doc = e.dataset.id; if (S.sd) { if (S.sd.touched) return toast('บันทึกหรือปิดเอกสารที่ค้างอยู่ก่อน'); S.sd = null } goSales() },
  additem: () => { S.sd.items.push(item0()); items(); $(`#t${S.sd.items.length - 1}d`).focus() },
  rmitem: e => { S.sd.items.splice(+e.dataset.i, 1); if (!S.sd.items.length) S.sd.items.push(item0()); S.sd.touched = 1; items() },
  saveqt: () => run(async () => { const { e, d } = readSd(); errs(e); if (e.length) return; const id = S.sd.id, no = S.sd.no || await reserve('QT', d.date, id); S.sd.no = no; await slRef(id).set({ ...d, no, state: S.sd.state || 'open' }); S.sd = null; S.doc = id; draw(); toast(`บันทึกแล้ว เลขที่ ${no}`) }),
  saveiv: () => run(async () => { const { e, d } = readSd(); errs(e); if (e.length) return; await slRef(S.sd.id).set(d); S.sd = null; draw(); toast('บันทึกร่างแล้ว') }),
  delsl: () => ask('<h2>ลบร่างนี้?</h2><p>ร่างที่ลบแล้วกู้คืนไม่ได้</p>', 'ลบร่าง', async () => { await slRef(S.sd.id).delete(); S.sd = null }),
  issue: () => run(async () => { const { e, d } = readSd(); if (!e.length && d.vat && !co().taxId && !co().sample) e.push('ใส่เลขผู้เสียภาษีของบริษัทที่เมนูบริษัทก่อนออกใบกำกับภาษี'); if (!e.length && d.vat && !d.cust.address) e.push('ใส่ที่อยู่ลูกค้าก่อน เพราะใบกำกับภาษีต้องมี');
    const j = e.length ? null : buildIv(S.sd.id, d, seller()); if (j) e.push(...C.check(j, S.coa, co().lockedThrough)); errs(e); if (e.length) return;
    const dr = S.sl.some(x => x.id === j.id), no = await post(j); S.sd = null; S.doc = j.id; draw(); toast(`ออกเอกสารแล้ว เลขที่ ${no}`); if (dr) await slRef(j.id).delete().catch(() => {}) }),
  qtyes: e => run(() => slRef(e.dataset.id).update({ state: 'yes' })), qtno: e => run(() => slRef(e.dataset.id).update({ state: 'no' })),
  qtiv: e => { const q = S.sl.find(d => d.id === e.dataset.id); S.sd = { ...loadSd(q), type: 'IV', id: newId(), no: undefined, state: undefined, date: today(), days: String(cust(q.cust.id)?.days ?? 30), qt: q.id, touched: 1 }; S.doc = null; draw() },
  savedoc: () => { const o = curDoc(), two = o.book !== 'QT'; preview(o.no, paper(o, two ? 'ต้นฉบับ' : '') + (two ? paper(o, 'สำเนา') : '')) },
  void: e => { const j = S.js.find(x => x.id === e.dataset.id); if (C.isLocked(j.date, co().lockedThrough)) return toast('งวดของเอกสารนี้ล็อกแล้ว ยกเลิกไม่ได้ ให้ใช้ใบลดหนี้ในงวดปัจจุบัน');
    const used = () => j.book === 'IV' && [...V.live(S.js, 'RC').filter(x => x.sale.alloc.some(a => a.iv === j.id)), ...V.live(S.js, 'CN').filter(x => x.sale.iv === j.id)]; if (used()?.length) return toast(`ยกเลิก ${used().map(x => x.no).join(', ')} ก่อน`);
    ask(`<h2>ยกเลิก ${esc(j.no)}?</h2><p>เลขที่ยังอยู่ในระบบและขึ้นว่ายกเลิก รายการบัญชีถูกกลับทั้งใบ ถ้ายื่น ภ.พ.30 ของเดือนนั้นแล้ว ให้ใช้ใบลดหนี้แทน</p>`, 'ยกเลิกเอกสาร', async () => { if (used()?.length) throw fail('มีเอกสารอื่นอ้างถึงใบนี้แล้ว'); await post({ id: newId(), date: j.date, book: 'RV', memo: `ยกเลิก ${j.no}`, lines: C.flip(j.lines), reversalOf: j.id }); toast('ยกเลิกแล้ว') }) },
  cn: e => { const id = e.dataset.id, v = V.invoices(S.js).find(x => x.id === id), left = v.bal - v.vatLeft;
    ask(`<h2>ลดหนี้ ${esc(v.no)}</h2><p>ลดได้ไม่เกินยอดค้าง ก่อน VAT ${fmt(left)}</p><label>วันที่<input type="date" name="date" id="n-d" required value="${today()}"></label><label>มูลค่าที่ลด ก่อน VAT<input name="base" id="n-b" inputmode="decimal" required></label><label>เหตุผล<input name="reason" id="n-r" required maxlength="200" placeholder="เช่น รับคืนสินค้า คำนวณราคาผิด"></label>${retUi(soldLeft(id))}`, 'ออกใบลดหนี้', async x => {
      const now = V.invoices(S.js).find(y => y.id === id), n = C.money(x.base); if (!n) throw fail('ใส่จำนวนเงินให้ถูกต้อง'); if (!x.reason.trim()) throw fail('ใส่เหตุผล'); if (x.date < v.date) throw fail('วันที่ต้องไม่ก่อนใบแจ้งหนี้');
      const c = V.credit(now, n); if (c.total > now.bal || c.vat > now.vatLeft) throw fail(`เกินยอดค้าง ก่อน VAT ${fmt(now.bal - now.vatLeft)}`);
      const sale = { ...c, kind: v.kind, cust: v.cust, iv: id, ivNo: v.no, ivDate: v.date, txNo: v.sale.tx?.no || '', was: v.base, reason: x.reason.trim(), co: seller() }, nid = newId();
      const ret = readRet(x, soldLeft(id)); if (ret.length) sale.ret = ret;
      const no = await post({ id: nid, date: x.date, book: 'CN', memo: `ลดหนี้ ${v.no}: ${sale.reason}`, lines: V.creditLines(sale), sale }); S.doc = nid; toast(`ออกแล้ว เลขที่ ${no}`) }) },
  arcust: e => { S.arc = e.dataset.id; if (view() === 'ar') draw() }, arback: () => { S.arc = null; draw() },
  receive: e => { startRc(e.dataset.id); draw() }, payiv: e => { const v = V.invoices(S.js).find(x => x.id === e.dataset.id); startRc(v.cust.id, v.id); S.arc = v.cust.id; location.hash = 'ar'; draw() },
  closerc: () => leave(S.rc.touched, () => { S.rc = null }),
  payfull: e => { const id = e.dataset.id, v = rcInv().find(x => x.id === id), x = S.rc.rows[id]; x.pay = fmt(v.bal); x.wht = +x.rate ? fmt(V.whtOf(v, v.bal, +x.rate)) : x.wht; S.rc.touched = 1; $('#p-' + id).value = x.pay; $('#a-' + id).value = x.wht; rcTotals() },
  postrc: () => run(async () => { const d = readRc(), e = V.checkReceipt(d, V.invoices(S.js)); if (!C.validDate(d.date)) e.unshift('ใส่วันที่ให้ถูกต้อง'); const j = e.length ? null : buildRc(S.rc.id, d, seller()); if (j) e.push(...C.check(j, S.coa, co().lockedThrough)); errs(e); if (e.length) return;
    const no = await post(j); S.rc = null; S.doc = j.id; goSales(); toast(`ออกใบเสร็จแล้ว เลขที่ ${no}`) }),
  ym: e => { S.ym = C.addMonths(S.ym || today().slice(0, 7), +e.dataset.n); draw() },
  newcust: () => ask(custForm(), 'เพิ่มลูกค้า', async v => { const id = newId(), p = cleanCust(v); await db.doc(`${base()}/partners/${id}`).set(p); if (S.sd) { if (!cust(id)) S.pt = [...S.pt, { id, ...p }]; S.sd.cust = id; S.sd.touched = 1; if (S.sd.type === 'IV') S.sd.days = String(p.days) } }),
  editcust: e => { const p = cust(e.dataset.id); ask(custForm(p), 'บันทึก', v => db.doc(`${base()}/partners/${p.id}`).update(cleanCust(v, p.id))) },
});
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'sq') { S.sq = t.value; const p = document.createElement('div'); p.innerHTML = sales(); $('#slist').innerHTML = p.querySelector('#slist').innerHTML; return }
  if (!t.closest('#sf')) return;
  if (S.sd && view() === 'sales') { S.sd.touched = 1; if (t.dataset.t) S.sd.items[+t.closest('.it').dataset.i][t.dataset.t] = t.value; else if (t.id.startsWith('s-')) S.sd[t.id.slice(2)] = t.value; stot() }
  else if (S.rc && view() === 'ar') { S.rc.touched = 1; if (t.id.startsWith('r-')) S.rc[t.id.slice(2)] = t.value; else if (t.dataset.r) { const id = t.closest('.rl').dataset.iv, x = S.rc.rows[id]; x[t.dataset.r] = t.value; if (t.dataset.r !== 'wht') { const p = C.money(x.pay), v = rcInv().find(y => y.id === id); if (+x.rate || t.dataset.r === 'rate') { x.wht = +x.rate && p && p <= v.bal ? fmt(V.whtOf(v, p, +x.rate)) : ''; $('#a-' + id).value = x.wht } } } rcTotals() }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'sty') { S.sty = t.value; draw() } else if (t.id === 'by') { S.by = t.value; draw() } else if (t.id === 'asof' && C.validDate(t.value)) { S.asOf = t.value; draw() }
  else if (t.id === 's-kind') { S.sd.rev = { goods: '4110', service: '4120', ob: co().retained }[t.value]; draw() } else if (t.id === 's-mode') draw()
  else if (t.id === 's-cust' && S.sd.type === 'IV') { const p = cust(t.value); if (p) { S.sd.days = String(p.days ?? 30); $('#s-days').value = S.sd.days } }
});
// กดเมนู = กลับหน้าแรกของเมนูนั้น (ฟอร์มที่พิมพ์ค้างยังอยู่)
for (const n of ['#nav', '#sub']) $(n).addEventListener('click', e => { if (e.target.closest('a')) { S.doc = S.arc = S.open = S.bd = S.apc = S.aid = null; if (e.target.hash === location.hash) draw() } });

// จำนวนที่ยังคืนได้ต่อสินค้าของใบแจ้งหนี้ (w = น้ำหนักมูลค่าต่อหน่วย ใช้แบ่งยอดขายในรายงานกำไร)
function soldLeft(id) {
  const iv = S.js.find(j => j.id === id).sale, m = new Map();
  if (iv.kind !== 'goods') return [];
  for (const i of iv.items) if (i.k) { const r = m.get(i.k) || { k: i.k, q: 0, amt: 0 }; r.q += i.q; r.amt += i.amt; m.set(i.k, r) }
  const out = [...m.values()].map(r => ({ ...r, unit: r.amt / r.q }));
  for (const j of V.live(S.js, 'CN')) if (j.sale.iv === id) for (const t of j.sale.ret || []) { const r = out.find(x => x.k === t.k); if (r) r.q -= t.q }
  return out.filter(r => r.q > 0);
}
const retUi = rows => rows.length ? `<p>จำนวนสินค้าที่รับคืนเข้าสต็อก (เว้นว่างถ้าลดราคาอย่างเดียว)</p>${rows.map((r, i) => `<label>${esc(pname(r.k))} (คืนได้ ${V.qtyFmt(r.q)})<input name="ret${i}" id="ret${i}" inputmode="decimal"></label>`).join('')}` : '';
const readRet = (x, rows) => rows.flatMap((r, i) => { const s = (x['ret' + i] || '').trim(); if (!s) return []; const q = V.qty(s); if (!q || q > r.q) throw fail(`${pname(r.k)}: คืนได้ไม่เกิน ${V.qtyFmt(r.q)}`); return [{ k: r.k, q, w: Math.round(q * r.unit) }] });
