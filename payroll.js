// เงินเดือน: คำนวณภาษีหัก ณ ที่จ่าย (ภ.ง.ด.1) และประกันสังคม แล้วลงบัญชีอัตโนมัติ
// พนักงานคือผู้ขายประเภท emp ข้อมูลเงินเดือนเก็บที่ pay: { salary, allow, sso }
const PR = (() => {
  const B = v => v * 100;
  // เพดานค่าจ้างประกันสังคม ม.33: 2569-2571 = 17,500 | 2572-2574 = 20,000 | 2575+ = 23,000
  const ssoCap = y => y >= 2032 ? 23000 : y >= 2029 ? 20000 : y >= 2026 ? 17500 : 15000;
  const sso = (salary, y) => salary > 0 ? Math.round(Math.min(Math.max(salary, B(1650)), B(ssoCap(y))) * 0.05 / 100) * 100 : 0;
  const STEPS = [[150000, 0], [300000, 5], [500000, 10], [750000, 15], [1000000, 20], [2000000, 25], [5000000, 30], [Infinity, 35]];
  function annualTax(income, ssoYear, allow) {
    const net = income - Math.min(Math.floor(income / 2), B(100000)) - B(60000) - ssoYear - allow;
    let t = 0, low = 0;
    for (const [top, rate] of STEPS) { if (net > B(low)) t += (Math.min(net, B(top)) - B(low)) * rate / 100; low = top }
    return Math.round(t);
  }
  // ประมาณทั้งปีจากเงินเดือนเดือนนี้ x 12; เงินพิเศษเก็บภาษีส่วนเพิ่มในเดือนที่จ่าย
  function monthTax(salary, bonus, prevBonus, ssoMonth, allow) {
    const y = salary * 12, s = ssoMonth * 12, base = annualTax(y + prevBonus, s, allow);
    return Math.round(annualTax(y, s, allow) / 12) + (bonus ? annualTax(y + prevBonus + bonus, s, allow) - base : 0);
  }
  return { ssoCap, sso, annualTax, monthTax };
})();

const payLive = (js = S.js) => js.filter(j => j.status === 'posted' && j.pay && !j.reversalOf && !C.reversedBy(js, j.id));
const runOf = ym => payLive().find(j => j.pay.rows && j.pay.ym === ym);
const remitOf = (ym, kind) => payLive().find(j => j.pay.remit === kind && j.pay.ym === ym);
const PAY_FROM = ['1120', '1130', '1110', '2140'];
const fromOpts = (v, list = PAY_FROM) => list.filter(a => S.coa[a]?.on).map(a => `<option value="${a}"${a === v ? ' selected' : ''}>${esc(label(a))}${a === '2140' ? ' (ตั้งค้างจ่าย)' : ''}</option>`).join('');

function payDraft() {
  const ym = S.pym ||= today().slice(0, 7);
  if (S.pr?.ym !== ym || S.pr.cid !== S.cid) S.pr = { ym, cid: S.cid, date: C.monthEnd(ym), from: '1120', v: {} };
  const y = ym.slice(0, 4);
  const rows = emps().filter(e => e.pay?.salary || S.pr.v[e.id]).map(e => {
    const v = S.pr.v[e.id] || {}, p = e.pay || {};
    const salary = v.salary != null ? C.money(v.salary) || 0 : p.salary || 0, bonus = C.money(v.bonus || '') || 0;
    const prev = payLive().filter(j => j.pay.rows && j.pay.ym.startsWith(y) && j.pay.ym < ym).flatMap(j => j.pay.rows).filter(r => r.id === e.id).reduce((t, r) => t + r.bonus, 0);
    const sso = p.sso === false ? 0 : PR.sso(salary, +y), auto = PR.monthTax(salary, bonus, prev, sso, p.allow || 0);
    const tax = v.tax != null && v.tax !== '' ? C.money(v.tax) || 0 : auto;
    return { id: e.id, pj: p.pj || '', name: e.name, taxId: e.taxId || '', salary, bonus, sso, ssoEr: sso, tax, net: salary + bonus - sso - tax };
  }).filter(r => r.salary + r.bonus > 0);
  return rows;
}
const paySum = (rows, k) => rows.reduce((t, r) => t + r[k], 0);

function payroll() {
  if (!emps().length) return '<h1>ทำเงินเดือน</h1><p>ยังไม่มีพนักงาน ตั้งค่าพนักงานก่อน</p><div class="row"><button class="go" data-a="goset" data-to="vendors">ตั้งค่าผู้ขาย / พนักงาน</button></div>';
  const ym = S.pym ||= today().slice(0, 7), run_ = runOf(ym), rows = run_ ? run_.pay.rows : payDraft();
  const master = `<h2 class="gap">ข้อมูลเงินเดือนพนักงาน</h2><div class="scroll"><table><thead><tr><th>พนักงาน<th class="n">เงินเดือน<th class="n">ลดหย่อนเพิ่ม/ปี<th>ประกันสังคม<th></tr></thead><tbody>${emps().map(e => `<tr><td>${esc(e.name)}<td class="n">${fmt(e.pay?.salary || 0)}<td class="n">${fmt(e.pay?.allow || 0)}<td>${e.pay?.sso === false ? 'ไม่หัก' : 'หัก'}<td class="n"><button data-a="paysetup" data-id="${esc(e.id)}">ตั้งเงินเดือน</button></tr>`).join('')}</tbody></table></div>`;
  const head = '<thead><tr><th>พนักงาน<th class="n">เงินเดือน<th class="n">โบนัส/เงินพิเศษ<th class="n">ประกันสังคม<th class="n">ภาษีหัก<th class="n">รับสุทธิ</tr></thead>';
  const cell = (r, k, t) => `<td class="n"><input class="n" inputmode="decimal" data-pr="${k}" data-id="${esc(r.id)}" id="pr-${k}-${esc(r.id)}" aria-label="${t} ${esc(r.name)}" value="${esc(S.pr.v[r.id]?.[k] ?? (r[k] ? fmt(r[k]) : ''))}">`;
  const body = run_ ? rows.map(r => `<tr><td>${esc(r.name)}<td class="n">${fmt(r.salary)}<td class="n">${fmt(r.bonus)}<td class="n">${fmt(r.sso)}<td class="n">${fmt(r.tax)}<td class="n">${fmt(r.net)}</tr>`).join('')
    : rows.map(r => `<tr data-row="${esc(r.id)}"><td>${esc(r.name)}${cell(r, 'salary', 'เงินเดือน')}${cell(r, 'bonus', 'โบนัส')}<td class="n" data-o="sso">${fmt(r.sso)}${cell(r, 'tax', 'ภาษี')}<td class="n" data-o="net">${fmt(r.net)}</tr>`).join('');
  const foot = `<tfoot><tr><td>รวม ${rows.length} คน${['salary', 'bonus', 'sso', 'tax', 'net'].map(k => `<td class="n" data-t="${k}">${fmt(paySum(rows, k))}`).join('')}</tr></tfoot>`;
  return `<div class="row"><h1>ทำเงินเดือน</h1></div><div class="row gap"><label>เดือน<input type="month" id="pym" value="${ym}"></label>${run_ ? '' : `<label>วันที่จ่าย<input type="date" id="pdate" value="${S.pr.date}"></label><label>จ่ายจาก<select id="pfrom">${fromOpts(S.pr.from)}</select></label>`}</div>
  ${run_ ? `<p class="gap">ลงบัญชีแล้ว ${jl(run_.id, run_.no)} วันที่ ${thDate(run_.date)}</p>` : ''}
  <div class="scroll gap"><table>${head}<tbody>${body || '<tr><td colspan="6" class="mut">ยังไม่มีพนักงานที่ตั้งเงินเดือน</tr>'}</tbody>${rows.length ? foot : ''}</table></div>
  <div class="row gap">${run_ ? '<button data-a="payslip">พิมพ์สลิปเงินเดือน</button><button data-a="payvoid">ยกเลิกเงินเดือนเดือนนี้</button>' : rows.length ? '<button class="go" data-a="paypost">ลงบัญชีเงินเดือน</button>' : ''}</div>
  <p class="mut">ภาษีคำนวณจากเงินเดือนเดือนนี้ x 12 หักค่าใช้จ่าย 50% ไม่เกิน 100,000 ลดหย่อนส่วนตัว 60,000 ประกันสังคม และลดหย่อนเพิ่ม แก้ตัวเลขภาษีเองได้ ควรตรวจกับกรณีเข้างานกลางปี</p>${master}`;
}

function payrpt() {
  const ym = S.pym ||= today().slice(0, 7), y = ym.slice(0, 4), r = runOf(ym), rows = r?.pay.rows || [], yr = payLive().filter(j => j.pay.rows && j.pay.ym.startsWith(y));
  const tax = paySum(rows, 'tax'), ss = paySum(rows, 'sso') + paySum(rows, 'ssoEr'), inc = x => x.salary + x.bonus;
  const all = new Map(); for (const j of yr) for (const x of j.pay.rows) { const a = all.get(x.id) || { name: x.name, taxId: x.taxId, inc: 0, tax: 0, sso: 0 }; a.inc += inc(x); a.tax += x.tax; a.sso += x.sso; all.set(x.id, a) }
  const remit = (kind, amt, text) => { const m = remitOf(ym, kind); return m ? `<p>นำส่งแล้ว ${jl(m.id, m.no)}</p>` : amt ? `<div class="row gap"><button data-a="payremit" data-k="${kind}">${text}</button></div>` : '' };
  const tbl = (h, body, foot) => `<div class="scroll gap"><table><thead><tr>${h}</tr></thead><tbody>${body}</tbody><tfoot><tr>${foot}</tr></tfoot></table></div>`;
  return `<div class="row"><h1>ภ.ง.ด.1 / ประกันสังคม</h1></div><div class="row gap"><label>เดือน<input type="month" id="pym" value="${ym}"></label></div>
  <h2 class="gap">ภ.ง.ด.1 ${thMonth(ym)}</h2>${tbl('<th>เลขผู้เสียภาษี<th>ชื่อ<th class="n">เงินได้<th class="n">ภาษีที่หัก', rows.map(x => `<tr><td>${esc(x.taxId || '-')}<td>${esc(x.name)}<td class="n">${fmt(inc(x))}<td class="n">${fmt(x.tax)}</tr>`).join(''), `<td colspan="2">รวม ${rows.length} คน<td class="n">${fmt(rows.reduce((t, x) => t + inc(x), 0))}<td class="n">${fmt(tax)}`)}${remit('tax', tax, 'บันทึกนำส่ง ภ.ง.ด.1')}
  <h2 class="gap">ประกันสังคม (สปส.1-10) ${thMonth(ym)}</h2>${tbl('<th>เลขประจำตัว<th>ชื่อ<th class="n">ค่าจ้าง<th class="n">ลูกจ้าง<th class="n">นายจ้าง', rows.filter(x => x.sso).map(x => `<tr><td>${esc(x.taxId || '-')}<td>${esc(x.name)}<td class="n">${fmt(x.salary)}<td class="n">${fmt(x.sso)}<td class="n">${fmt(x.ssoEr)}</tr>`).join(''), `<td colspan="3">รวมนำส่ง ${fmt(ss)}<td class="n">${fmt(paySum(rows, 'sso'))}<td class="n">${fmt(paySum(rows, 'ssoEr'))}`)}${remit('sso', ss, 'บันทึกนำส่งประกันสังคม')}
  <h2 class="gap">สรุปทั้งปี ${+y + 543} (ใช้ทำ ภ.ง.ด.1ก และ 50 ทวิ)</h2>${tbl('<th>เลขผู้เสียภาษี<th>ชื่อ<th class="n">เงินได้ทั้งปี<th class="n">ภาษีที่หัก<th class="n">ประกันสังคม', [...all.values()].map(a => `<tr><td>${esc(a.taxId || '-')}<td>${esc(a.name)}<td class="n">${fmt(a.inc)}<td class="n">${fmt(a.tax)}<td class="n">${fmt(a.sso)}</tr>`).join(''), `<td colspan="2">รวม<td class="n">${fmt([...all.values()].reduce((t, a) => t + a.inc, 0))}<td class="n">${fmt([...all.values()].reduce((t, a) => t + a.tax, 0))}<td class="n">${fmt([...all.values()].reduce((t, a) => t + a.sso, 0))}`)}`;
}

function payLines(rows, from) {
  const L = (a, dr, cr, d = '', p) => ({ a, d, dr, cr, ...(p ? { p } : {}) }), out = [];
  // แยกค่าใช้จ่ายตามแผนก/โครงการของพนักงาน
  for (const pj of new Set(rows.map(r => r.pj || ''))) {
    const g = rows.filter(r => (r.pj || '') === pj), tag = l => pj ? { ...l, pj } : l;
    out.push(tag(L('6110', paySum(g, 'salary') + paySum(g, 'bonus'), 0)));
    if (paySum(g, 'ssoEr')) out.push(tag(L('6120', paySum(g, 'ssoEr'), 0, 'เงินสมทบส่วนนายจ้าง')));
  }
  if (paySum(rows, 'tax')) out.push(L('2230', 0, paySum(rows, 'tax'), 'ภ.ง.ด.1'));
  if (paySum(rows, 'sso')) out.push(L('2240', 0, paySum(rows, 'sso') + paySum(rows, 'ssoEr'), 'ประกันสังคมรวมสองส่วน'));
  if (from === '2140') for (const r of rows) { if (r.net) out.push(L('2140', 0, r.net, r.name, 'v:' + r.id)) }
  else out.push(L(from, 0, paySum(rows, 'net'), 'จ่ายสุทธิ'));
  return out;
}
const needAcc = as => { for (const a of as) if (!S.coa[a]?.on) throw fail(`บัญชี ${a} ไม่มีในผังบัญชีหรือปิดใช้งานอยู่`) };

document.addEventListener('input', e => {
  const t = e.target; if (!t.dataset.pr) return;
  (S.pr.v[t.dataset.id] ||= {})[t.dataset.pr] = t.value;
  const rows = payDraft(), r = rows.find(x => x.id === t.dataset.id), tr = t.closest('tr');
  tr.querySelector('[data-o=sso]').textContent = fmt(r?.sso || 0); tr.querySelector('[data-o=net]').textContent = fmt(r?.net || 0);
  const tx = tr.querySelector('[data-pr=tax]'); if (t !== tx && !(S.pr.v[t.dataset.id].tax)) tx.value = r?.tax ? fmt(r.tax) : '';
  for (const c of document.querySelectorAll('#main [data-t]')) c.textContent = fmt(paySum(rows, c.dataset.t));
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'pym' && /^\d{4}-\d{2}$/.test(t.value)) { S.pym = t.value; draw() }
  else if (t.id === 'pdate') S.pr.date = t.value; else if (t.id === 'pfrom') S.pr.from = t.value;
});

Object.assign(A, {
  paysetup: e => {
    const p = ven(e.dataset.id), x = p.pay || {};
    ask(`<h2>เงินเดือนของ ${esc(p.name)}</h2><label>เงินเดือนต่อเดือน<input name="salary" id="ps-s" inputmode="decimal" value="${x.salary ? fmt(x.salary) : ''}"></label><label>ค่าลดหย่อนเพิ่มต่อปี (คู่สมรส บุตร ประกัน ฯลฯ)<input name="allow" id="ps-a" inputmode="decimal" value="${x.allow ? fmt(x.allow) : ''}"></label><label>ประกันสังคม<select name="sso"><option value="1">หัก 5%</option><option value=""${x.sso === false ? ' selected' : ''}>ไม่หัก</option></select></label>${S.dm?.length ? `<label>แผนก / โครงการ<select name="pj">${dimOpts(x.pj)}</select></label>` : ''}<label>เลขผู้เสียภาษี / บัตรประชาชน 13 หลัก<input name="taxId" id="ps-t" inputmode="numeric" maxlength="17" value="${esc(p.taxId)}"></label>`, 'บันทึก', async v => {
      const salary = C.money(v.salary), allow = C.money(v.allow), taxId = v.taxId.replace(/\D/g, '');
      if (salary == null || allow == null || salary < 0 || allow < 0) throw fail('จำนวนเงินไม่ถูกต้อง');
      if (taxId && taxId.length !== 13) throw fail('เลขผู้เสียภาษีต้องมี 13 หลัก');
      await db.doc(`${base()}/vendors/${p.id}`).update({ pay: { salary, allow, sso: !!v.sso, pj: v.pj ?? x.pj ?? '' }, taxId });
      if (S.pr) delete S.pr.v[p.id];
    });
  },
  paypost: () => {
    const rows = payDraft(), { ym, date, from } = S.pr;
    if (rows.some(r => r.net < 0)) return toast('ยอดรับสุทธิติดลบ ตรวจภาษีที่กรอก');
    ask(`<h2>ลงบัญชีเงินเดือน ${thMonth(ym)}</h2><p>${rows.length} คน จ่ายสุทธิ ${fmt(paySum(rows, 'net'))} ภาษี ${fmt(paySum(rows, 'tax'))}</p>`, 'ลงบัญชี', async () => {
      needSure(); if (runOf(ym)) throw fail('เดือนนี้ลงเงินเดือนแล้ว'); if (!C.validDate(date)) throw fail('ใส่วันที่จ่าย');
      const lines = payLines(rows, from); needAcc(lines.map(l => l.a));
      await post({ id: newId(), date, book: 'PY', memo: `เงินเดือน ${thMonth(ym)}`, lines, pay: { ym, from, rows } });
    });
  },
  payvoid: () => {
    const j = runOf(S.pym); if (remitOf(S.pym, 'tax') || remitOf(S.pym, 'sso')) return toast('กลับรายการนำส่งของเดือนนี้ก่อน');
    ask(`<h2>ยกเลิก ${esc(j.no)}?</h2><p>ระบบสร้างรายการกลับบัญชี ใบเดิมยังอยู่</p>`, 'ยกเลิกเงินเดือน', async () => { needSure(); await post({ id: newId(), date: j.date, book: 'JV', memo: `กลับรายการ ${j.no}`, lines: C.flip(j.lines), reversalOf: j.id }) });
  },
  payremit: e => {
    const kind = e.dataset.k, ym = S.pym, r = runOf(ym), rows = r.pay.rows, acc = kind === 'tax' ? '2230' : '2240', amt = kind === 'tax' ? paySum(rows, 'tax') : paySum(rows, 'sso') + paySum(rows, 'ssoEr'), name = kind === 'tax' ? 'ภ.ง.ด.1' : 'ประกันสังคม';
    ask(`<h2>นำส่ง ${name} ${thMonth(ym)}</h2><p>ยอด ${fmt(amt)}</p><label>วันที่จ่าย<input type="date" name="date" id="m-date" required></label><label>จ่ายจาก<select name="from">${fromOpts('1120', PAY_FROM.slice(0, 3))}</select></label>`, 'บันทึก', async v => {
      needSure(); if (remitOf(ym, kind)) throw fail('นำส่งแล้ว'); if (!C.validDate(v.date)) throw fail('ใส่วันที่จ่าย'); needAcc([acc, v.from]);
      await post({ id: newId(), date: v.date, book: 'PY', memo: `นำส่ง ${name} ${thMonth(ym)}`, lines: [{ a: acc, d: '', dr: amt, cr: 0 }, { a: v.from, d: '', dr: 0, cr: amt }], pay: { ym, remit: kind } });
    });
    $('#m-date').value = today();
  },
  payslip: () => {
    const j = runOf(S.pym), me_ = co();
    preview(`payslip-${S.pym}`, j.pay.rows.map(r => `<div class="paper"><div class="top"><div>${logoImg()}<b>${esc(me_.name)}</b><p>${esc(me_.address)}</p></div><div><h2>สลิปเงินเดือน</h2><p style="text-align:right">${thMonth(j.pay.ym)}</p></div></div><div class="two"><div><b>พนักงาน: ${esc(r.name)}</b><p>${r.taxId ? 'เลขผู้เสียภาษี ' + esc(r.taxId) : ''}</p></div><div><p>เลขที่ <b>${esc(j.no)}</b></p><p>วันที่จ่าย ${thDate(j.date)}</p></div></div>
    <table><thead><tr><th>รายการ<th class="n">เงินได้<th class="n">รายการหัก</tr></thead><tbody><tr><td>เงินเดือน<td class="n">${fmt(r.salary)}<td class="n">-</tr><tr><td>โบนัส / เงินพิเศษ<td class="n">${fmt(r.bonus)}<td class="n">-</tr><tr><td>ประกันสังคม<td class="n">-<td class="n">${fmt(r.sso)}</tr><tr><td>ภาษีหัก ณ ที่จ่าย<td class="n">-<td class="n">${fmt(r.tax)}</tr><tr class="sum"><td>รวม<td class="n">${fmt(r.salary + r.bonus)}<td class="n">${fmt(r.sso + r.tax)}</tr><tr class="sum"><td>รับสุทธิ<td class="n" colspan="2">${fmt(r.net)}</tr></tbody></table><p style="margin-top:10px">(${V.baht(r.net)})</p>${signs('ผู้รับเงิน', j)}</div>`).join(''));
  },
});
const PayViews = { payroll, payrpt };
