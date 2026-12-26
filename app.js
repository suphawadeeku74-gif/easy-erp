const C = Core, $ = s => document.querySelector(s), { fmt } = C;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const now = new Date(), P = n => String(n).padStart(2, '0'), today = () => { const d = new Date(); return `${d.getFullYear()}-${P(d.getMonth() + 1)}-${P(d.getDate())}`; };
const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const thDate = d => C.validDate(d) ? `${+d.slice(8)} ${MON[+d.slice(5, 7) - 1]} ${+d.slice(0, 4) + 543}` : '';
const thMonth = m => `${MON[+m.slice(5) - 1]} ${+m.slice(0, 4) + 543}`;
const GROUPS = {
  'ขาย': { sales: 'เอกสารขาย', ar: 'ลูกหนี้', salesreport: 'รายงานขาย' },
  'ซื้อ': { buy: 'เอกสารซื้อ', ap: 'เจ้าหนี้', pettycash: 'เงินสดย่อย', advance: 'เงินทดรองจ่าย', payreport: 'รายงานเบิกจ่าย', buyreport: 'รายงานซื้อ' },
  'ภาษี': { vat: 'ภาษีขาย', vatin: 'ภาษีซื้อ', pp30: 'ภ.พ.30', wht: 'หัก ณ ที่จ่าย', pp36: 'ภ.พ.36', cit: 'ภาษีนิติบุคคล' },
  'สต็อก': { stock: 'คงเหลือ', cost: 'ต้นทุนขาย', products: 'สินค้า' },
  'สินทรัพย์': { assets: 'ทะเบียนสินทรัพย์', dep: 'ค่าเสื่อมราคา' },
  'เงินเดือน': { payroll: 'ทำเงินเดือน', payrpt: 'ภ.ง.ด.1 / ประกันสังคม' },
  'บัญชี': { bank: 'กระทบธนาคาร', cheques: 'ทะเบียนเช็ค', deposit: 'เงินมัดจำ', recon: 'กระทบยอดรายบัญชี', journal: 'สมุดรายวัน', recurring: 'รายการประจำ', ledger: 'แยกประเภท', trial: 'งบทดลอง', statements: 'งบการเงิน', dimrpt: 'แยกแผนก/โครงการ', notes: 'หมายเหตุประกอบงบ', period: 'ปิดงวด' },
  'ตั้งค่า': { accounts: 'ผังบัญชี', dims: 'แผนก / โครงการ', customers: 'ลูกค้า', vendors: 'ผู้ขาย / พนักงาน', company: 'บริษัท' } };
const VIEWS = Object.assign({}, ...Object.values(GROUPS));
const store = { get: k => { try { return localStorage.getItem('erp-' + k) } catch { return null } }, set: (k, v) => { try { localStorage.setItem('erp-' + k, v) } catch {} } };
const tab = Math.random().toString(36).slice(2);
const S = { users: null, ready: false, companies: [], cid: store.get('cid'), coa: null, js: null, sure: false, ed: null, open: null, f: {}, q: '', st: '', acct: '', noCl: true, fy: null, pt: null, sl: null, sd: null, rc: null, doc: null, sq: '', sty: '', ym: null, asOf: null, by: 'cust', arc: null, vd: null, pu: null, pd: null, bd: null, bq: '', bty: '', apc: null, bby: 'ven' };
let db, downloads, offs = [], timer;

const co = () => S.companies.find(c => c.id === S.cid);
const view = () => { const h = location.hash.slice(1); return VIEWS[h] || h === 'home' ? h : 'home' };
const base = () => `companies/${S.cid}`;
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const toast = t => { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(e.t); e.t = setTimeout(() => e.hidden = true, 5000) };
const note = t => { $('#note').textContent = t || ''; $('#note').hidden = !t };
const why = e => e?.code === 'quota_exceeded' ? 'พื้นที่เก็บข้อมูลเต็ม บันทึกไม่ได้' : e?.code === 'invalid_argument' ? 'คุณไม่มีสิทธิ์บันทึก หรือข้อมูลไม่ถูกต้อง' : e?.userText || 'บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง';
const fail = t => Object.assign(new Error(t), { userText: t });
let busy = false;
async function run(fn) { if (busy) return; busy = true; document.body.setAttribute('aria-busy', 'true'); try { await fn() } catch (e) { console.error(e); toast(why(e)) } finally { busy = false; document.body.removeAttribute('aria-busy') } }

// ---------- ข้อมูล ----------
function watch() {
  clearTimeout(timer); timer = setTimeout(() => note('ยังติดต่อฐานข้อมูลไม่ได้ ตัวเลขที่เห็นอาจไม่ล่าสุด'), 10000);
  db.collection('companies').onSnapshot(s => {
    S.companies = s.docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => a.name.localeCompare(b.name, 'th'));
    if (!s.metadata.fromCache || s.docs.length) S.ready = true;
    if (!s.metadata.fromCache) { clearTimeout(timer); note('') }
    if (!co()) S.cid = S.companies[0]?.id || null;
    openCompany(); head(); draw(true);
  }, dead);
}
const dead = e => { clearTimeout(timer); note(e?.code === 'revoked' ? 'การเชื่อมต่อฐานข้อมูลสิ้นสุดแล้ว เปิดหน้านี้ใหม่เพื่อใช้งานต่อ' : 'อ่านข้อมูลไม่ได้ เปิดหน้านี้ใหม่อีกครั้ง'); S.sure = false };
let opened = null, rawDb = null;
// [ชื่อใน S, ชื่อ collection, ชื่อในไฟล์สำรอง]
const COLS = [['js', 'journals', 'journals'], ['pt', 'partners', 'partners'], ['sl', 'sales', 'sales'], ['vd', 'vendors', 'vendors'], ['pu', 'purchases', 'purchases'], ['it', 'items', 'items'], ['sk', 'stock', 'stock'], ['bs', 'banks', 'banks'], ['fx', 'assets', 'assets'], ['rt', 'recurring', 'recurring'], ['ck', 'cheques', 'cheques'], ['dm', 'dims', 'dims']];
// ประทับชื่อผู้ทำรายการ (by = คนแรก, upd = คนล่าสุด) ลงเอกสารทุกชนิด
function stamped(raw) {
  return { collection: c => raw.collection(c), doc: p => {
    const r = raw.doc(p), m = p.split('/'), k = m.length === 4 && m[0] === 'companies' && COLS.find(c => c[1] === m[2] && /journals|sales|purchases|stock|assets|recurring/.test(m[2]));
    if (!k) return r;
    const who = () => me()?.name, old = () => S[k[0]]?.find(x => x.id === m[3]);
    return { get: () => r.get(), delete: () => r.delete(), acquire: o => r.acquire(o), onSnapshot: (a, b) => r.onSnapshot(a, b),
      set: d => { const u = who(), o = old(); return r.set(u ? { ...d, by: o ? o.by || '' : u, upd: u } : d) },
      update: d => { const u = who(); return r.update(u ? { ...d, upd: u } : d) } };
  } };
}
const byLine = o => o?.by || o?.upd ? `<p class="mut byline">${o.by ? 'ผู้บันทึก: ' + esc(o.by) : ''}${o.upd && o.upd !== o.by ? `${o.by ? ' · ' : ''}แก้ล่าสุด: ${esc(o.upd)}` : ''}</p>` : '';
function openCompany() {
  if (opened === S.cid) return;
  offs.forEach(f => f()); offs = []; opened = S.cid; S.coa = S.js = S.pt = S.sl = S.vd = S.pu = S.it = S.sk = S.bs = S.fx = S.rt = S.ck = S.dm = null; S.dimsel = null; S.cit = S.ym36 = S.pym = S.pr = null; S.aid = null; S.pk = S.bka = S.bkm = null; S.apc = S.bd = null; S.arc = S.doc = S.ym = S.asOf = null; S.sure = false; S.acct = ''; S.f = {}; S.fy = null;
  if (!S.cid) return;
  store.set('cid', S.cid);
  offs.push(db.doc(base() + '/setup/coa').onSnapshot(d => { S.coa = d.data()?.accounts || {}; draw(true) }, dead));
  offs.push(db.collection(base() + '/journals').onSnapshot(s => { S.js = s.docs.map(d => ({ ...d.data(), id: d.id })); S.sure = !s.metadata.fromCache; draw(true) }, dead));
  for (const [k, c] of COLS.slice(1)) offs.push(db.collection(`${base()}/${c}`).onSnapshot(s => { S[k] = s.docs.map(d => ({ ...d.data(), id: d.id })); draw(true) }, dead));
}
const needSure = () => { if (!S.sure || !S.coa) throw fail('ข้อมูลยังโหลดไม่ครบ รอสักครู่แล้วลองใหม่') };

// จองเลขเอกสาร: ถ้าใบก่อนหน้าจองแล้วบันทึกไม่สำเร็จ เลขนั้นถูกนำกลับมาใช้ เลขใบกำกับจึงไม่ข้าม
async function reserve(book, date, id) {
  const ser = C.series(book, date), cnt = db.doc(`${base()}/counters/${ser}`); let ok = false;
  for (let i = 0; i < 10 && !ok; i++) { ok = (await cnt.acquire({ holder: tab, ttlMs: 8000 })).acquired; if (!ok) await new Promise(r => setTimeout(r, 1000)) }
  if (!ok) throw fail('มีคนกำลังออกเลขเอกสารอยู่ ลองใหม่อีกครั้ง');
  const d = (await cnt.get()).data() || {}, max = Math.max(d.n || 0, C.lastNo([...S.js, ...S.js.map(j => j.sale?.tx || {}), ...S.js.map(j => j.buy?.wt || {}), ...S.sl, ...S.pu, ...S.sk], ser));
  const exists = async x => { const j = (await db.doc(`${base()}/journals/${x}`).get()).data(); return j?.status === 'posted' || !!(await db.doc(`${base()}/sales/${x}`).get()).data()?.no || !!(await db.doc(`${base()}/purchases/${x}`).get()).data()?.no || !!(await db.doc(`${base()}/stock/${x}`).get()).data()?.no };
  const n = d.id && d.n === max && (d.id === id || !(await exists(d.id))) ? max : max + 1;
  await cnt.set({ n, id });
  return C.jvNo(book, date, n);
}
async function post(j) {
  needSure();
  const c = (await db.doc(base()).get()).data(), ref = db.doc(`${base()}/journals/${j.id}`);
  const err = C.check(j, S.coa, c?.lockedThrough); if (err.length) throw fail(err[0]);
  const old = (await ref.get()).data(); if (old?.status === 'posted') return old.no;
  if (j.reversalOf && C.reversedBy(S.js, j.reversalOf)) throw fail('รายการนี้กลับไปแล้ว');
  const no = await reserve(j.book, j.date, j.id), { id, ...body } = j;
  if (body.sale?.tx) body.sale = { ...body.sale, tx: { ...body.sale.tx, no: await reserve('TX', j.date, j.id) } };
  if (body.buy?.wt) body.buy = { ...body.buy, wt: { ...body.buy.wt, no: await reserve('WT', j.date, j.id) } };
  await ref.set({ ...body, no, status: 'posted', postedAt: new Date().toISOString() });
  return no;
}
async function makeCompany(d, sample) {
  const id = newId();
  await db.doc(`companies/${id}/setup/coa`).set({ accounts: C.standardCoa() });
  await db.doc(`companies/${id}`).set({ name: d.name, taxId: d.taxId, branch: d.branch, address: d.address, vat: d.vat, startMonth: +d.startMonth, retained: '3200', lockedThrough: '', createdAt: new Date().toISOString(), sample: !!sample });
  if (sample) {
    const ym = today().slice(0, 7), L = (a, dr, cr, t = '') => ({ a, d: t, dr: dr * 100, cr: cr * 100 });
    const js = [['OB', '01', 'ยอดยกมา', [L('1120', 500000, 0), L('3110', 0, 500000)]]];
    const n = {};
    for (const [b, day, memo, lines] of js) { const date = `${ym}-${day}`, s = C.series(b, date); n[s] = (n[s] || 0) + 1; await db.doc(`companies/${id}/journals/${newId()}`).set({ book: b, date, memo, lines, no: C.jvNo(b, date, n[s]), status: 'posted', postedAt: new Date().toISOString() }) }
  }
  if (sample) { await sampleStock(id); await sampleSales(id); await sampleBuys(id); await sampleFa(id) }
  S.cid = id; openCompany(); head(); location.hash = 'home'; draw();
}

// ---------- หน้าจอ ----------
function head() {
  const s = $('#pick'); s.innerHTML = S.companies.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join(''); s.value = S.cid || ''; s.hidden = !S.companies.length;
  $('#homebtn').hidden = !S.companies.length; const lg = $('#hlogo'), ok = goodLogo(co()?.logo); lg.hidden = !ok; if (ok) lg.src = shownLogo();
  $('#nav').hidden = $('#sub').hidden = !S.companies.length;
  authUi();
}
function draw(live) {
  const v = view();
  const g = Object.keys(GROUPS).find(k => GROUPS[k][v]), cur = x => x ? ' aria-current="page"' : '';
  $('#nav').innerHTML = Object.entries(GROUPS).map(([k, o]) => `<a href="#${Object.keys(o)[0]}"${cur(k === g)}>${k}</a>`).join('');
  const signedIn = authUi();   // เมนูถูกวาดใหม่ ต้องวางกล่องผู้ใช้กลับทุกครั้ง
  $('#sub').innerHTML = Object.entries(GROUPS[g] || {}).map(([k, n]) => `<a href="#${k}"${cur(k === v)}>${n}</a>`).join('');
  if (live && (v === 'journal' && S.ed && $('#ed') || $('#sf, #pf') || document.activeElement?.dataset?.pr)) return;           // อย่าทับสิ่งที่กำลังพิมพ์
  const af = document.activeElement; if (live && af && $('#main').contains(af) && /INPUT|SELECT/.test(af.tagName)) { S.stale = true; return }
  S.stale = false;
  if (!signedIn) { if ($('#login') && !!S.users?.length === !$('#login').dataset.first) return; fxView = null; $('#main').innerHTML = loginHtml(); return }
  $('#main').innerHTML = !S.ready ? '<p class="mut">กำลังเปิดข้อมูล…</p>' : !co() ? welcome() : !S.coa || !S.js || !S.pt || !S.sl || !S.vd || !S.pu || !S.it || !S.sk || !S.bs || !S.fx || !S.rt || !S.ck || !S.dm ? '<p class="mut">กำลังเปิดสมุดบัญชี…</p>' : ({ journal, ledger, trial, statements, accounts, period, company, users, ...PayViews, ...ExtraViews, ...DimViews, notes, ...SaleViews, ...BuyViews, ...StockViews, ...FaViews, pettycash, advance, payreport, recon, home })[v]();
  if (S.ed && $('#ed')) lines();
  if ($('#sf')) saleReady(); if ($('#pf')) buyReady();
  toolbar();
  fx();
}
const welcome = () => `<div class="hero"><h1>เริ่มจากเพิ่มบริษัทแรก</h1><p>แต่ละบริษัทมีผังบัญชี สมุดรายวัน และงวดบัญชีแยกกัน ระบบใส่ผังบัญชีมาตรฐานให้แล้วแก้ได้ทีหลัง</p><div class="row"><button data-a="newco">เพิ่มบริษัท</button>${restoreUi()}<button data-a="sample">ลองกับบริษัทตัวอย่าง</button></div></div>`;
const range = () => { const c = co(), t = today(); S.f.from ||= C.fyStart(t, c.startMonth) + '-01'; S.f.to ||= C.monthEnd(t.slice(0, 7)); return S.f };
const rangeUi = extra => { const f = range(); return `<label>ตั้งแต่<input type="date" id="from" data-f="from" value="${f.from}"></label><label>ถึง<input type="date" id="to" data-f="to" value="${f.to}"></label>${extra || ''}` };
const csvBtn = () => '';
const jl = (id, t) => `<a href="#journal" data-a="view" data-id="${esc(id)}">${esc(t)}</a>`;

function journal() {
  if (S.ed) return editor(); if (S.open) { const j = S.js.find(x => x.id === S.open); if (j) return voucher(j); S.open = null }
  const q = S.q.trim().toLowerCase(), list = S.js.filter(j => (!S.st || (S.st === 'draft' ? j.status === 'draft' : j.book === S.st)) && (!q || [j.no, j.memo, ...j.lines.flatMap(l => [l.a, l.d])].join(' ').toLowerCase().includes(q)))
    .sort((a, b) => (a.status === 'posted') - (b.status === 'posted') || (a.date < b.date ? 1 : a.date > b.date ? -1 : (a.no || '') < (b.no || '') ? 1 : -1));
  const lim = S.more || 200;
  return `<div class="row"><h1>สมุดรายวัน</h1><button class="go" data-a="new">เพิ่ม JV</button></div>
  <div class="row gap"><label class="w">ค้นหาเลขที่ คำอธิบาย หรือรหัสบัญชี<input id="q" type="search" value="${esc(S.q)}"></label><label>แสดง<select id="st"><option value="">ทั้งหมด</option><option value="draft">ร่าง</option>${Object.entries(C.BOOKS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('')}</select></label>${csvBtn('journal')}</div>
  <div id="jlist">${jtable(list, lim)}</div>`.replace(`value="${S.st}">`, `value="${S.st}" selected>`);
}
const jtable = (list, lim) => list.length ? `<div class="scroll gap"><table><thead><tr><th>วันที่<th>เลขที่<th>คำอธิบาย<th class="n">ยอดรวม</tr></thead><tbody>${list.slice(0, lim).map(j => `<tr><td>${thDate(j.date) || '-'}<td>${j.status === 'draft' ? `<a href="#journal" data-a="edit" data-id="${esc(j.id)}">ร่าง</a>` : jl(j.id, j.no)}<td>${esc(j.memo)} ${j.status === 'draft' ? '<span class="tag d">ยังไม่ Post</span>' : ''}${C.reversedBy(S.js, j.id) ? '<span class="tag">กลับรายการแล้ว</span>' : ''}<td class="n">${fmt(j.lines.reduce((s, l) => s + l.dr, 0))}</tr>`).join('')}</tbody></table></div>${list.length > lim ? `<button class="gap" data-a="more">แสดงเพิ่ม (เหลือ ${list.length - lim})</button>` : ''}` : `<p class="gap mut">${S.js.length ? 'ไม่พบรายการที่ค้นหา' : 'ยังไม่มีรายการ เริ่มจาก JV ประเภท "ยอดยกมา" เพื่อตั้งยอดต้นงวด'}</p>`;

function voucher(j) {
  const rv = C.reversedBy(S.js, j.id), of = j.reversalOf && S.js.find(x => x.id === j.reversalOf), t = j.lines.reduce((s, l) => s + l.dr, 0);
  return `<div class="row"><h1>${esc(j.no)}</h1><button data-a="back">กลับไปสมุดรายวัน</button>${j.sale ? `<button data-a="doc" data-id="${esc(j.id)}">เปิดเอกสาร</button>` : j.buy ? `<button data-a="bdoc" data-id="${esc(j.id)}">เปิดเอกสาร</button>` : j.cost || j.stk || j.fa || j.cash || j.pay || j.dep || j.p36 || j.cit || j.taxpay ? '' : `<button data-a="copy" data-id="${esc(j.id)}">คัดลอกเป็นใบใหม่</button>`}${rv || j.reversalOf || j.sale || j.buy || j.cost || j.stk || j.fa || j.cash || j.pay || j.p36 || j.taxpay ? '' : `<button data-a="rev" data-id="${esc(j.id)}">กลับรายการ</button>`}${recBtn(j.id)}</div>
  ${byLine(j)}${dimPanel(j)}<p class="gap"><b>${esc(j.memo)}</b><br>${C.BOOKS[j.book]} วันที่ ${thDate(j.date)}</p>${rv ? `<p>กลับรายการแล้วด้วย ${jl(rv.id, rv.no)}</p>` : ''}${of ? `<p>เป็นการกลับรายการของ ${jl(of.id, of.no)}</p>` : ''}
  <div class="scroll gap"><table><thead><tr><th>บัญชี<th>รายละเอียด<th class="n">เดบิต<th class="n">เครดิต</tr></thead><tbody>${j.lines.map(l => `<tr><td>${esc(l.a)} ${esc(S.coa[l.a]?.n)}<td>${esc(l.d)}${l.p ? `<br><span class="mut">คู่ค้า: ${esc(partyName(l.p))}</span>` : ''}<td class="n">${fmt(l.dr)}<td class="n">${fmt(l.cr)}</tr>`).join('')}</tbody><tfoot><tr><td colspan="2">รวม<td class="n">${fmt(t)}<td class="n">${fmt(t)}</tr></tfoot></table></div>${signs(j.cash ? 'ผู้รับเงิน' : '', j)}`;
}
const blank = () => ({ a: '', d: '', dr: '', cr: '' });
const label = a => S.coa[a] ? `${a} ${S.coa[a].n}` : a;
const code = t => { t = t.trim(); const c = t.split(/\s/)[0]; if (S.coa[c]) return c; return Object.keys(S.coa).find(k => S.coa[k].n === t) || '' };
const startEd = j => { S.ed = j ? { id: j.id, date: j.date, book: j.book, memo: j.memo, pj: j.pj || '', lines: j.lines.map(l => ({ a: label(l.a), d: l.d, p: l.p || '', dr: l.dr ? fmt(l.dr) : '', cr: l.cr ? fmt(l.cr) : '' })) } : { id: newId(), date: today(), book: 'JV', memo: '', lines: [blank(), blank()] }; while (S.ed.lines.length < 2) S.ed.lines.push(blank()); S.open = null };
const editor = () => `<div id="ed"><div class="row"><h1>${S.js.some(j => j.id === S.ed.id) ? 'แก้ไข JV ร่าง' : 'JV ใหม่'}</h1><button data-a="close">ปิด</button></div>
  <div class="row gap"><label>วันที่<input type="date" id="e-date" value="${esc(S.ed.date)}"></label><label>ประเภท<select id="e-book">${['JV', 'AJ', 'OB'].map(k => `<option value="${k}"${S.ed.book === k ? ' selected' : ''}>${C.BOOKS[k]}</option>`).join('')}</select></label><label class="w">คำอธิบายรายการ<input id="e-memo" value="${esc(S.ed.memo)}" maxlength="300"></label>${S.dm?.length ? `<label>แผนก / โครงการ<select id="e-pj">${dimOpts(S.ed.pj)}</select></label>` : ''}</div>
  <div class="jl h"><span>บัญชี</span><span>รายละเอียด</span><span>คู่ค้า</span><span class="n">เดบิต</span><span class="n">เครดิต</span><span></span></div><div id="ls"></div>
  <datalist id="accs">${Object.keys(S.coa).sort().filter(a => S.coa[a].on).map(a => `<option value="${esc(label(a))}">`).join('')}</datalist>
  <button data-a="addline">เพิ่มบรรทัด</button> <span class="mut">วางจาก Excel ได้: รหัสบัญชี, รายละเอียด, เดบิต, เครดิต</span>
  <div class="bal" id="bal" aria-live="polite"></div><div id="errs"></div>
  <div class="row gap"><button class="go" data-a="post">Post เข้า GL</button><button data-a="save">บันทึกร่าง</button>${S.js.some(j => j.id === S.ed.id) ? '<button data-a="deldraft">ลบร่าง</button>' : ''}</div></div>`;
function lines() {
  $('#ls').innerHTML = S.ed.lines.map((l, i) => `<div class="jl" data-i="${i}"><input list="accs" data-c="a" id="l${i}a" aria-label="บัญชี บรรทัด ${i + 1}" placeholder="รหัสหรือชื่อบัญชี" value="${esc(l.a)}"><input data-c="d" id="l${i}d" aria-label="รายละเอียด บรรทัด ${i + 1}" placeholder="รายละเอียด" value="${esc(l.d)}"><select data-c="p" id="l${i}p" aria-label="คู่ค้า บรรทัด ${i + 1}">${partyOpts(l.p)}</select><input class="n" inputmode="decimal" data-c="dr" id="l${i}dr" aria-label="เดบิต บรรทัด ${i + 1}" placeholder="เดบิต" value="${esc(l.dr)}"><input class="n" inputmode="decimal" data-c="cr" id="l${i}cr" aria-label="เครดิต บรรทัด ${i + 1}" placeholder="เครดิต" value="${esc(l.cr)}"><button class="x" data-a="rmline" data-i="${i}" aria-label="ลบบรรทัด ${i + 1}">✕</button></div>`).join(''); bal();
}
function bal() { let d = 0, c = 0; for (const l of S.ed.lines) { d += C.money(l.dr) || 0; c += C.money(l.cr) || 0 } $('#bal').innerHTML = `<span>เดบิต <b>${fmt(d)}</b></span><span>เครดิต <b>${fmt(c)}</b></span>${d === c ? (d ? '<b>เท่ากันแล้ว</b>' : '') : `<b class="bad">ต่างกัน ${fmt(Math.abs(d - c))}</b>`}` }
const readEd = () => { const e = S.ed; return { id: e.id, date: e.date, book: e.book, memo: e.memo.trim(), ...(e.pj ? { pj: e.pj } : {}), lines: e.lines.filter(l => l.a.trim() || l.dr || l.cr || l.d.trim()).map(l => ({ a: code(l.a), d: l.d.trim(), dr: C.money(l.dr) ?? NaN, cr: C.money(l.cr) ?? NaN, ...(l.p ? { p: l.p } : {}) })) } };
const errs = e => $('#errs').innerHTML = e.length ? `<ul class="err" role="alert">${e.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';

function ledger() {
  const all = Object.keys(S.coa).sort(); S.acct ||= all.find(a => S.js.some(j => j.lines.some(l => l.a === a))) || all[0];
  const f = range(), L = C.ledger(S.js, S.acct, f.from, f.to), sg = 'AX'.includes(S.coa[S.acct]?.t) ? 1 : -1;
  return `<h1>บัญชีแยกประเภท</h1><div class="row gap"><label class="w">บัญชี<select id="acct">${all.map(a => `<option value="${esc(a)}"${a === S.acct ? ' selected' : ''}>${esc(label(a))}</option>`).join('')}</select></label>${rangeUi()}${csvBtn('ledger')}</div>
  <div class="scroll gap"><table class="wide"><thead><tr><th>วันที่<th>เลขที่<th>รายละเอียด<th class="n">เดบิต<th class="n">เครดิต<th class="n">คงเหลือ</tr></thead><tbody><tr class="hd"><td colspan="5">ยอดยกมา<td class="n">${fmt(sg * L.open)}</tr>${L.rows.map(r => `<tr><td>${thDate(r.date)}<td>${jl(r.id, r.no)}<td>${esc(r.memo)}<td class="n">${fmt(r.dr)}<td class="n">${fmt(r.cr)}<td class="n">${fmt(sg * r.bal)}</tr>`).join('')}</tbody><tfoot><tr><td colspan="3">ยอดคงเหลือ<td class="n">${fmt(L.rows.reduce((s, r) => s + r.dr, 0))}<td class="n">${fmt(L.rows.reduce((s, r) => s + r.cr, 0))}<td class="n">${fmt(sg * L.close)}</tr></tfoot></table></div>`;
}
const dc = v => `<td class="n">${fmt(Math.max(v, 0))}<td class="n">${fmt(Math.max(-v, 0))}`;
function trial() {
  const f = range(), T = C.trial(S.js, S.coa, f.from, f.to, S.noCl), t = T.t, ok = t.dr === t.cr && t.cd === t.cc && t.od === t.oc;
  return `<h1>งบทดลอง</h1><div class="row gap">${rangeUi()}<label class="ck"><input type="checkbox" id="nocl"${S.noCl ? ' checked' : ''}>ก่อนปิดบัญชี</label>${csvBtn('trial')}</div>${pend(f.to)}
  ${T.rows.length ? `<div class="scroll gap"><table class="wide"><thead><tr><th>บัญชี<th class="n">ยกมา Dr<th class="n">ยกมา Cr<th class="n">เดบิต<th class="n">เครดิต<th class="n">คงเหลือ Dr<th class="n">คงเหลือ Cr</tr></thead><tbody>${T.rows.map(r => `<tr><td><a href="#ledger" data-a="toled" data-id="${esc(r.a)}">${esc(r.a)} ${esc(r.n)}</a>${dc(r.open)}<td class="n">${fmt(r.dr)}<td class="n">${fmt(r.cr)}${dc(r.close)}</tr>`).join('')}</tbody><tfoot><tr><td>${ok ? 'รวม (เท่ากัน)' : '<span class="bad">รวม (ไม่เท่ากัน)</span>'}<td class="n">${fmt(t.od)}<td class="n">${fmt(t.oc)}<td class="n">${fmt(t.dr)}<td class="n">${fmt(t.cr)}<td class="n">${fmt(t.cd)}<td class="n">${fmt(t.cc)}</tr></tfoot></table></div>` : '<p class="gap mut">ยังไม่มีรายการที่ Post ในช่วงนี้</p>'}`;
}
const pend = to => { const n = S.js.filter(j => j.status === 'draft' && j.date <= to).length; return n ? `<p class="gap bad">มีร่าง ${n} ใบที่ยังไม่ Post จึงไม่รวมในรายงานนี้</p>` : '' };
const grp = (h, g, foot) => `<tr class="hd"><td colspan="2">${h}</tr>${g.rows.map(r => `<tr><td>${esc(r.a)} ${esc(r.n)}<td class="n">${fmt(r.v)}</tr>`).join('')}<tr><td><b>${foot}</b><td class="n"><b>${fmt(g.sum)}</b></tr>`;
const used = a => S.js.some(j => j.lines.some(l => l.a === a));
function accounts() {
  const by = Object.keys(C.TYPES).map(t => [t, Object.keys(S.coa).filter(a => S.coa[a].t === t).sort()]);
  return `<div class="row"><h1>ผังบัญชี</h1><button class="go" data-a="newacc">เพิ่มบัญชี</button></div><table class="gap"><thead><tr><th>รหัส<th>ชื่อบัญชี<th></tr></thead><tbody>${by.map(([t, as]) => `<tr class="hd"><td colspan="3">${C.TYPES[t]}</tr>${as.map(a => `<tr><td>${esc(a)}<td>${esc(S.coa[a].n)} ${S.coa[a].on ? '' : '<span class="tag">ปิดใช้งาน</span>'}<td class="n"><button data-a="editacc" data-id="${esc(a)}">แก้ไข</button></tr>`).join('')}`).join('')}</tbody></table>`;
}
const closeOf = end => S.js.find(j => j.status === 'posted' && j.book === 'CL' && !j.reversalOf && j.date === end && !C.reversedBy(S.js, j.id));
function period() {
  const c = co(); S.fy ||= C.fyStart(today(), c.startMonth);
  const ms = [...Array(12)].map((_, i) => C.addMonths(S.fy, i)), end = C.monthEnd(ms[11]), cl = closeOf(end);
  return `<div class="row"><h1>ปิดงวด</h1><button data-a="fy" data-n="-12">ปีก่อน</button><button data-a="fy" data-n="12">ปีถัดไป</button></div><p class="mut">รอบบัญชี ${thMonth(ms[0])} ถึง ${thMonth(ms[11])} งวดที่ล็อกแล้ว Post เพิ่มไม่ได้</p>
  <table class="gap"><thead><tr><th>งวด<th>JV<th>สถานะ<th></tr></thead><tbody>${ms.map(m => { const js = S.js.filter(j => (j.date || '').startsWith(m)), d = js.filter(j => j.status === 'draft').length, l = C.isLocked(m, c.lockedThrough); return `<tr><td>${thMonth(m)}<td>${js.length - d}${d ? ` <span class="bad">+ ร่าง ${d}</span>` : ''}<td>${l ? 'ล็อกแล้ว' : 'เปิด'}<td class="n">${l ? `<button data-a="unlock" data-m="${m}">เปิดงวด</button>` : `<button data-a="lock" data-m="${m}">ล็อก</button>`}</tr>` }).join('')}</tbody></table>
  <h2 class="gap">ปิดบัญชีสิ้นปี</h2><p>โอนรายได้และค่าใช้จ่ายเข้าบัญชี ${esc(label(c.retained))} ณ วันที่ ${thDate(end)}</p><div class="gap">${cl ? `ปิดแล้วด้วย ${jl(cl.id, cl.no)}` : '<button class="go" data-a="yearend">สร้างรายการปิดบัญชี</button>'}</div>`;
}
function company() {
  const c = co();
  return `<div class="row"><h1>${esc(c.name)}</h1><button data-a="editco">แก้ไข</button><button class="go" data-a="newco">เพิ่มบริษัท</button></div>
  <table class="gap"><tbody><tr><td>เลขผู้เสียภาษี<td>${esc(c.taxId) || '-'}</tr><tr><td>สาขา<td>${esc(c.branch) || '-'}</tr><tr><td>ที่อยู่<td>${esc(c.address) || '-'}</tr><tr><td>VAT<td>${c.vat === false ? 'ไม่ได้จดทะเบียน' : 'จดทะเบียนแล้ว'}</tr><tr><td>เดือนเริ่มรอบบัญชี<td>${MON[c.startMonth - 1]}</tr><tr><td>บัญชีกำไรสะสม<td>${esc(label(c.retained))}</tr><tr><td>ล็อกถึง<td>${c.lockedThrough ? thMonth(c.lockedThrough) : 'ยังไม่ล็อก'}</tr><tr><td>วิธีคิดต้นทุนสินค้า<td>FIFO</tr></tbody></table>
  ${logoUi()}
  <h2 class="gap">ข้อมูลสำรอง</h2><p>กู้คืนจะสร้างเป็นบริษัทใหม่เสมอ ข้อมูลเดิมไม่ถูกเขียนทับ </p><p>ไฟล์มีผังบัญชี ลูกค้า ผู้ขาย เอกสารขายและซื้อ สินค้า กระทบยอดธนาคาร สินทรัพย์ รายการประจำ และ JV ทั้งหมดของบริษัทนี้</p><div class="row gap">${downloads ? '<button data-a="backup">บันทึกไฟล์สำรอง</button>' : '<span class="mut">หน้านี้บันทึกไฟล์ไม่ได้ในมุมมองปัจจุบัน</span>'}<button data-a="delco">ลบบริษัท</button>${restoreUi()}</div>`;
}

// ---------- กล่องถาม ----------
function ask(html, ok, cb) {
  const d = $('#dlg'); d.innerHTML = `<form method="dialog">${html}<p class="bad" id="derr" role="alert"></p><div class="row"><button class="go" type="submit">${ok}</button><button type="button" data-x>ยกเลิก</button></div></form>`;
  d.querySelector('[data-x]').onclick = () => d.close();
  d.querySelector('form').onsubmit = e => { e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)); run(async () => { try { await cb(v); d.close(); draw() } catch (x) { if (!x.userText) throw x; $('#derr').textContent = x.userText } }) };
  d.showModal();
}
const coForm = c => `<h2>${c ? 'แก้ไขบริษัท' : 'เพิ่มบริษัท'}</h2><label>ชื่อบริษัท<input name="name" id="c-name" required maxlength="150" value="${esc(c?.name)}"></label><label>เลขผู้เสียภาษี 13 หลัก<input name="taxId" id="c-tax" inputmode="numeric" maxlength="17" value="${esc(c?.taxId)}"></label><label>สาขา<input name="branch" id="c-br" maxlength="60" value="${esc(c ? c.branch : 'สำนักงานใหญ่')}"></label><label>ที่อยู่ (แสดงบนใบกำกับภาษี)<input name="address" id="c-ad" maxlength="300" value="${esc(c?.address)}"></label><label class="ck"><input type="checkbox" name="vat" id="c-vat"${c?.vat === false ? '' : ' checked'}>จดทะเบียนภาษีมูลค่าเพิ่ม</label><label>เดือนเริ่มรอบบัญชี<select name="startMonth" id="c-sm">${MON.map((m, i) => `<option value="${i + 1}"${(c?.startMonth || 1) === i + 1 ? ' selected' : ''}>${m}</option>`).join('')}</select></label>`;
const cleanCo = v => { const name = v.name.trim(), taxId = v.taxId.replace(/\D/g, ''); if (!name) throw fail('ใส่ชื่อบริษัท'); if (taxId && taxId.length !== 13) throw fail('เลขผู้เสียภาษีต้องมี 13 หลัก'); return { name, taxId, branch: v.branch.trim(), address: v.address.trim(), vat: !!v.vat, startMonth: +v.startMonth } };
const accForm = a => { const x = S.coa[a]; return `<h2>${a ? 'แก้ไขบัญชี ' + esc(a) : 'เพิ่มบัญชี'}</h2>${a ? '' : '<label>รหัสบัญชี<input name="code" id="a-code" required maxlength="12"></label>'}<label>ชื่อบัญชี<input name="n" id="a-n" required maxlength="120" value="${esc(x?.n)}"></label>${a && used(a) ? '<p class="mut">บัญชีนี้มีรายการแล้ว จึงเปลี่ยนหมวดไม่ได้</p>' : `<label>หมวด<select name="t" id="a-t">${Object.entries(C.TYPES).map(([k, n]) => `<option value="${k}"${x?.t === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`}${a ? `<label class="ck"><input type="checkbox" name="on" id="a-on"${x.on ? ' checked' : ''}>เปิดใช้งาน</label>` : ''}` };

// ---------- ส่งออก ----------
const b = n => ((n < 0 ? '-' : '') + Math.floor(Math.abs(n) / 100) + '.' + P(Math.abs(n) % 100));
function csv(k) {
  const f = range(), D = v => [b(Math.max(v, 0)), b(Math.max(-v, 0))];
  if (SaleCsv[k]) return SaleCsv[k](); if (BuyCsv[k]) return BuyCsv[k](); if (StockCsv[k]) return StockCsv[k](); if (FaCsv[k]) return FaCsv[k]();
  if (k === 'journal') return [['วันที่', 'เลขที่', 'ประเภท', 'คำอธิบาย', 'รหัสบัญชี', 'ชื่อบัญชี', 'รายละเอียด', 'เดบิต', 'เครดิต'], ...S.js.filter(j => j.status === 'posted').sort((x, y) => x.date + x.no < y.date + y.no ? -1 : 1).flatMap(j => j.lines.map(l => [j.date, j.no, C.BOOKS[j.book], j.memo, l.a, S.coa[l.a]?.n, l.d, b(l.dr), b(l.cr)]))];
  if (k === 'ledger') { const L = C.ledger(S.js, S.acct, f.from, f.to), g = 'AX'.includes(S.coa[S.acct].t) ? 1 : -1; return [['วันที่', 'เลขที่', 'รายละเอียด', 'เดบิต', 'เครดิต', 'คงเหลือ'], ['', '', 'ยอดยกมา', '', '', b(g * L.open)], ...L.rows.map(r => [r.date, r.no, r.memo, b(r.dr), b(r.cr), b(g * r.bal)])] }
  if (k === 'trial') return [['รหัส', 'ชื่อบัญชี', 'ยกมา Dr', 'ยกมา Cr', 'เดบิต', 'เครดิต', 'คงเหลือ Dr', 'คงเหลือ Cr'], ...C.trial(S.js, S.coa, f.from, f.to, S.noCl).rows.map(r => [r.a, r.n, ...D(r.open), b(r.dr), b(r.cr), ...D(r.close)])];
  const I = C.income(S.js, S.coa, f.from, f.to), B = C.balance(S.js, S.coa, f.to), g = (h, x) => x.rows.map(r => [h, r.a, r.n, b(r.v)]);
  return [['หมวด', 'รหัส', 'ชื่อบัญชี', 'จำนวนเงิน'], ...g('รายได้', I.R), ...g('ค่าใช้จ่าย', I.X), ['กำไรสุทธิ', '', '', b(I.net)], ...g('สินทรัพย์', B.A), ...g('หนี้สิน', B.L), ...g('ส่วนของเจ้าของ', B.E), ['กำไรที่ยังไม่ปิดบัญชี', '', '', b(B.open)]];
}
const cell = v => { v = String(v ?? ''); if (/^[=+@\t]|^-(?![\d.]+$)/.test(v)) v = "'" + v; return `"${v.replace(/"/g, '""')}"` };
const save = async (filename, data) => { try { await downloads.save({ filename, data }) } catch (e) { console.warn(e); toast('ไม่ได้บันทึกไฟล์') } };

// ---------- คำสั่ง ----------
const A = {
  newco: () => ask(coForm(), 'เพิ่มบริษัท', v => makeCompany(cleanCo(v))),
  sample: () => run(() => makeCompany({ name: 'บริษัทตัวอย่าง จำกัด', taxId: '', branch: 'สำนักงานใหญ่', address: '99 ถนนตัวอย่าง กรุงเทพฯ', vat: true, startMonth: 1 }, true)),
  editco: () => ask(coForm(co()) + `<label>บัญชีกำไรสะสม<select name="retained" id="c-re">${Object.keys(S.coa).filter(a => S.coa[a].t === 'E').sort().map(a => `<option value="${esc(a)}"${a === co().retained ? ' selected' : ''}>${esc(label(a))}</option>`).join('')}</select></label>`, 'บันทึก', v => db.doc(base()).update({ ...cleanCo(v), retained: v.retained })),
  delco: () => ask(`<h2>ลบบริษัทนี้ถาวร</h2><p>ลบผังบัญชีและ JV ทั้งหมด ${S.js.length} ใบ กู้คืนไม่ได้ พิมพ์ชื่อบริษัทเพื่อยืนยัน</p><label>${esc(co().name)}<input name="n" id="d-n" autocomplete="off"></label>`, 'ลบถาวร', async v => {
    if (v.n.trim() !== co().name) throw fail('ชื่อไม่ตรง'); needSure(); const p = base(), ids = S.js.map(j => j.id);
    for (const i of ids) await db.doc(`${p}/journals/${i}`).delete();
    for (const [k, col] of COLS.slice(1)) for (const d of S[k] || []) await db.doc(`${p}/${col}/${d.id}`).delete();
    for (const d of (await db.collection(p + '/counters').get()).docs) await db.doc(`${p}/counters/${d.id}`).delete();
    await db.doc(p + '/setup/coa').delete(); await db.doc(p).delete() }),
  new: () => { startEd(); draw(); $('#e-memo').focus() },
  edit: e => { startEd(S.js.find(j => j.id === e.dataset.id)); draw() },
  view: e => { S.open = e.dataset.id; S.ed = null; if (view() === 'journal') draw() },
  back: () => { S.open = null; draw() },
  copy: e => { const j = S.js.find(x => x.id === e.dataset.id); startEd({ ...j, id: newId(), date: today(), book: j.book === 'CL' ? 'JV' : j.book }); draw() },
  more: () => { S.more = (S.more || 200) + 200; draw() },
  close: () => { const dirty = S.ed.touched; if (!dirty) { S.ed = null; return draw() } ask('<h2>ปิดโดยไม่บันทึก?</h2><p>สิ่งที่พิมพ์ในใบนี้จะหายไป</p>', 'ปิดโดยไม่บันทึก', async () => { S.ed = null }) },
  addline: () => { S.ed.lines.push(blank()); lines(); $(`#l${S.ed.lines.length - 1}a`).focus() },
  rmline: e => { S.ed.lines.splice(+e.dataset.i, 1); while (S.ed.lines.length < 2) S.ed.lines.push(blank()); S.ed.touched = 1; lines() },
  save: () => run(async () => { const j = readEd(); if (!C.validDate(j.date)) return errs(['ใส่วันที่ให้ถูกต้อง']); if (j.lines.some(l => Number.isNaN(l.dr) || Number.isNaN(l.cr))) return errs(['มีจำนวนเงินที่ไม่ถูกต้อง']);
    if (S.ed.lines.some(l => l.a.trim() && !code(l.a))) return errs(['มีบัญชีที่ไม่อยู่ในผังบัญชี']);
    const { id, ...body } = j, ref = db.doc(`${base()}/journals/${id}`); if ((await ref.get()).data()?.status === 'posted') throw fail('ใบนี้ Post แล้ว แก้ไม่ได้'); await ref.set({ ...body, status: 'draft' }); S.ed = null; draw(); toast('บันทึกร่างแล้ว') }),
  deldraft: () => ask('<h2>ลบร่างนี้?</h2><p>ร่างที่ลบแล้วกู้คืนไม่ได้</p>', 'ลบร่าง', async () => { const ref = db.doc(`${base()}/journals/${S.ed.id}`); if ((await ref.get()).data()?.status === 'posted') throw fail('ใบนี้ Post แล้ว ลบไม่ได้'); await ref.delete(); S.ed = null }),
  post: () => run(async () => { const j = readEd(), e = C.check(j, S.coa, co().lockedThrough); errs(e); if (e.length) return; const no = await post(j); S.ed = null; S.open = j.id; draw(); toast(`Post แล้ว เลขที่ ${no}`) }),
  rev: e => { const j = S.js.find(x => x.id === e.dataset.id), lk = C.isLocked(j.date, co().lockedThrough), cl = j.book === 'CL';
    ask(`<h2>กลับรายการ ${esc(j.no)}</h2><p>ระบบสร้าง JV ที่สลับเดบิตกับเครดิต ใบเดิมยังอยู่</p><label>วันที่กลับรายการ<input type="date" name="date" id="r-d" required value="${lk && !cl ? today() : j.date}"${cl ? ' readonly' : ''}></label>`, 'กลับรายการ', async v => { if (v.date < j.date) throw fail('วันที่ต้องไม่ก่อนใบเดิม'); const id = newId(); const no = await post({ id, date: v.date, book: j.book, memo: `กลับรายการ ${j.no}: ${j.memo}`, lines: C.flip(j.lines), reversalOf: j.id }); S.open = id; toast(`กลับรายการแล้ว เลขที่ ${no}`) }) },
  toled: e => { S.acct = e.dataset.id },
  newacc: () => ask(accForm(), 'เพิ่มบัญชี', async v => { const a = v.code.trim(); if (!/^[0-9A-Za-z-]+$/.test(a)) throw fail('รหัสใช้ได้เฉพาะตัวเลข ตัวอักษรอังกฤษ และขีด'); if (S.coa[a]) throw fail('มีรหัสนี้แล้ว'); if (!v.n.trim()) throw fail('ใส่ชื่อบัญชี'); await db.doc(base() + '/setup/coa').update({ accounts: { [a]: { n: v.n.trim(), t: v.t, on: true } } }) }),
  editacc: e => { const a = e.dataset.id; ask(accForm(a), 'บันทึก', async v => { if (!v.n.trim()) throw fail('ใส่ชื่อบัญชี'); if (!v.on && a === co().retained) throw fail('บัญชีกำไรสะสมปิดใช้งานไม่ได้'); await db.doc(base() + '/setup/coa').update({ accounts: { [a]: { n: v.n.trim(), t: used(a) ? S.coa[a].t : v.t, on: !!v.on } } }) }) },
  fy: e => { S.fy = C.addMonths(S.fy, +e.dataset.n); draw() },
  lock: e => { const m = e.dataset.m, end = C.monthEnd(m), n = S.js.filter(j => j.status === 'draft' && j.date <= end).length; if (n) return toast(`ยังมีร่าง ${n} ใบถึงงวดนี้ ให้ Post หรือลบก่อน`);
    const dp = Fa.due(S.fx, S.js, m).length, rc = Fa.recDue(S.rt, new Set([...S.js, ...S.sl, ...S.pu].map(d => d.id)), m).length, cd = Stock.valuation(S.js, S.sk, S.it).D.filter(x => x.date.slice(0, 7) <= m).length, vd = Sale.outputVat(S.js, m).diff, vi = Buy.inputVat(S.js, m).diff; ask(`<h2>ล็อกถึง ${thMonth(m)}?</h2><p>งวดก่อนหน้าทั้งหมดจะล็อกด้วย</p>${vd ? `<p class="bad">ภาษีขายเดือนนี้ยังต่างจาก GL ${fmt(vd)} ตรวจที่เมนูภาษีขายก่อน</p>` : ''}${vi ? `<p class="bad">ภาษีซื้อเดือนนี้ยังต่างจาก GL ${fmt(vi)} ตรวจที่เมนูภาษีซื้อก่อน</p>` : ''}${cd ? `<p class="bad">มีต้นทุนขายยังไม่ลงบัญชี ${cd} รายการ ลงที่เมนูสต็อกก่อน</p>` : ''}${dp ? `<p class="bad">ยังไม่ได้ลงค่าเสื่อมราคาถึงเดือนนี้</p>` : ''}${rc ? `<p class="bad">มีรายการประจำถึงกำหนดยังไม่ได้สร้าง ${rc} รายการ</p>` : ''}`, 'ล็อกงวด', async () => { needSure(); await db.doc(base()).update({ lockedThrough: m }) }) },
  unlock: e => { const m = e.dataset.m; ask(`<h2>เปิดงวด ${thMonth(m)}?</h2><p>งวดหลังจากนี้ที่ล็อกไว้จะเปิดด้วย</p>`, 'เปิดงวด', () => db.doc(base()).update({ lockedThrough: C.addMonths(m, -1) })) },
  yearend: () => { const end = C.monthEnd(C.addMonths(S.fy, 11)), c = co(); if (C.isLocked(end, c.lockedThrough)) return toast('งวดสุดท้ายของปีล็อกอยู่ ให้เปิดงวดก่อน'); if (S.js.some(j => j.status === 'draft' && j.date <= end)) return toast('ยังมีร่างที่ไม่ได้ Post ในปีนี้');
    const ls = C.closingLines(S.js, S.coa, end, c.retained); if (!ls.length) return toast('ไม่มียอดรายได้หรือค่าใช้จ่ายให้ปิด'); const net = ls.filter(l => l.a === c.retained).reduce((s, l) => s + l.cr - l.dr, 0);
    ask(`<h2>ปิดบัญชี ณ ${thDate(end)}</h2><p>${net < 0 ? 'ขาดทุนสุทธิ' : 'กำไรสุทธิ'} ${fmt(Math.abs(net))} โอนเข้า ${esc(label(c.retained))}</p>`, 'Post รายการปิดบัญชี', async () => { needSure(); if (closeOf(end)) throw fail('ปีนี้ปิดแล้ว'); const no = await post({ id: newId(), date: end, book: 'CL', memo: `ปิดบัญชีสิ้นปี ${+end.slice(0, 4) + 543}`, lines: C.closingLines(S.js, S.coa, end, c.retained) }); toast(`ปิดบัญชีแล้ว เลขที่ ${no}`) }) },
  csv: e => save(`${e.dataset.k}-${today()}.csv`, '\ufeff' + csv(e.dataset.k).map(r => r.map(cell).join(',')).join('\r\n')),
  backup: () => { if (!S.sure || COLS.some(([k]) => !S[k])) return toast('ข้อมูลยังโหลดไม่ครบ'); save(`backup-${today()}.json`, JSON.stringify({ app: 'easy-erp', version: 2, savedAt: new Date().toISOString(), company: co(), accounts: S.coa, ...Object.fromEntries(COLS.map(([k, , n]) => [n, S[k]])) }, null, 1)) },
};
document.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (t) A[t.dataset.a](t) });
document.addEventListener('input', e => {
  const t = e.target; if (t.id === 'q') { S.q = t.value; const p = document.createElement('div'); p.innerHTML = journal(); $('#jlist').innerHTML = p.querySelector('#jlist').innerHTML; return }
  if (!S.ed || !t.closest('#ed')) return; S.ed.touched = 1;
  if (t.id.startsWith('e-')) S.ed[t.id.slice(2)] = t.value;
  else if (t.dataset.c) { const l = S.ed.lines[+t.closest('.jl').dataset.i], c = t.dataset.c; l[c] = t.value; const o = { dr: 'cr', cr: 'dr' }[c]; if (o && t.value && l[o]) { l[o] = ''; t.closest('.jl').querySelector(`[data-c=${o}]`).value = '' } bal() }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'pick') { if (S.ed?.touched || S.sd?.touched || S.rc?.touched || S.pd?.touched) { t.value = S.cid; return toast('บันทึกหรือปิดเอกสารที่ค้างอยู่ก่อนเปลี่ยนบริษัท') } S.cid = t.value; S.ed = S.open = S.sd = S.rc = S.pd = null; openCompany(); return draw() }
  if (t.dataset.f) { if (C.validDate(t.value)) { S.f[t.dataset.f] = t.value; draw() } }
  else if (t.id === 'acct') { S.acct = t.value; draw() } else if (t.id === 'nocl') { S.noCl = t.checked; draw() } else if (t.id === 'st') { S.st = t.value; draw() }
  else if (/^(dr|cr)$/.test(t.dataset.c)) { const m = C.money(t.value); if (m) { t.value = fmt(m); S.ed.lines[+t.closest('.jl').dataset.i][t.dataset.c] = t.value } }
});
document.addEventListener('focusout', () => setTimeout(() => S.stale && draw(true)));
document.addEventListener('keydown', e => { const t = e.target; if (e.key === 'Enter' && t.dataset.c && !e.isComposing) { e.preventDefault(); const i = +t.closest('.jl').dataset.i; if (i === S.ed.lines.length - 1) A.addline(); else $(`#l${i + 1}a`).focus() } });
document.addEventListener('paste', e => {
  const t = e.target, x = e.clipboardData?.getData('text/plain') || ''; if (!t.dataset?.c || !x.includes('\t')) return; e.preventDefault();
  const rows = x.replace(/\r/g, '').split('\n').filter(r => r.trim()).map(r => r.split('\t')), i = +t.closest('.jl').dataset.i;
  const add = rows.map(r => ({ a: code(r[0]) ? label(code(r[0])) : r[0].trim(), d: r.length > 3 ? r.slice(1, -2).join(' ').trim() : '', dr: r.length > 2 ? r.at(-2).trim() : (r[1] || '').trim(), cr: r.length > 2 ? r.at(-1).trim() : '' })).map(l => { for (const k of ['dr', 'cr']) { const m = C.money(l[k]); if (m !== null) l[k] = m ? fmt(m) : '' } return l });
  S.ed.lines.splice(i, 1, ...add); S.ed.touched = 1; lines(); toast(`วาง ${add.length} บรรทัดแล้ว`);
});
addEventListener('hashchange', () => { if (view() !== 'journal') S.open = null; draw() });

const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ cid: S.cid, ed: S.ed, open: S.open, sd: S.sd, rc: S.rc, pd: S.pd }));
async function start(d) {
  if (d?.cid) S.cid = d.cid; if (d?.ed) S.ed = d.ed; if (d?.open) S.open = d.open; if (d?.sd) S.sd = d.sd; if (d?.rc) S.rc = d.rc; if (d?.pd) S.pd = d.pd;
  draw(); db = rawDb = await window.claude?.use?.('db'); if (db) db = stamped(rawDb);
  if (!db) { $('#main').innerHTML = '<p>เปิดสมุดบัญชีไม่ได้ในมุมมองนี้ ให้เปิดหน้านี้บน claude.ai ขณะลงชื่อเข้าใช้ และต้องมีสิทธิ์ Editor</p>'; return }
  watchUsers(); watch(); downloads = await window.claude.use('downloads'); draw(true);
}
const boot = () => hot?.ready ? hot.ready(start) : start(hot?.data ?? {}); // เรียกหลังโหลดทุกไฟล์
document.addEventListener('click', e => { if (e.target.closest('#homebtn')) { S.doc = S.arc = S.open = S.bd = S.apc = S.aid = S.pk = null; if (location.hash === '#home') draw(); else location.hash = 'home' } });
