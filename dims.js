// แผนก / โครงการ: ป้ายกำกับรายได้และค่าใช้จ่าย ไม่เปลี่ยนยอดบัญชี
// ลำดับ: ติดรายบรรทัด (j.pjl) > บรรทัดเอง (l.pj) > ทั้งใบ (j.pj) > ตามเอกสารต้นทาง ; '-' = ระบุว่าไม่สังกัด
const DIMK = { d: 'แผนก', p: 'โครงการ' };
const dimName = id => S.dm?.find(x => x.id === id)?.name || 'ไม่ระบุ';
const dimOpts = (v, blankText) => `<option value="">${blankText || 'ไม่ระบุ'}</option>${Object.entries(DIMK).map(([k, t]) => { const xs = (S.dm || []).filter(x => x.kind === k && (x.on !== false || x.id === v)).sort((a, b) => a.name.localeCompare(b.name, 'th')); return xs.length ? `<optgroup label="${t}">${xs.map(x => `<option value="${esc(x.id)}"${x.id === v ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</optgroup>` : '' }).join('')}`;
const clean = v => v === '-' ? '' : v;

function dimResolver() {
  const byId = new Map(S.js.map(j => [j.id, j]));
  // คืน [[รหัสแผนก, สัดส่วนยอด]] ของบรรทัดที่ i
  function parts(j, i, depth = 0) {
    const l = j.lines[i] || {}, own = j.pjl?.[i] || l.pj || j.pj;
    if (own) return [[clean(own), 1]];
    return auto(j, i, depth);
  }
  function whole(j) { return clean(j?.pj || j?.sale?.pj || j?.buy?.pj || '') || (j?.sale?.iv ? whole(byId.get(j.sale.iv)) : j?.buy?.bill ? whole(byId.get(j.buy.bill)) : '') }
  function auto(j, i, depth) {
    const l = j.lines[i] || {}, none = [['', 1]];
    if (depth > 4) return none;
    if (j.reversalOf) { const o = byId.get(j.reversalOf); return o ? parts(o, i, depth + 1) : none }
    if (j.cost) { const src = j.cost.rows[i >> 1]?.src, o = byId.get(src); return [[o ? whole(o) : clean(S.sk.find(x => x.id === src)?.pj || ''), 1]] }
    if (j.fa) {
      const of = id => S.fx.find(a => a.id === id)?.pj || '';
      if (j.fa.dispose) return [[of(j.fa.dispose), 1]];
      const rs = j.fa.rows.filter(r => S.fx.find(x => x.id === r.id)?.exp === l.a), sum = rs.reduce((t, r) => t + r.amt, 0);
      return rs.length && sum === l.dr - l.cr ? rs.map(r => [of(r.id), r.amt / sum]) : none;
    }
    return [[whole(j), 1]];
  }
  return { parts, auto: (j, i) => auto(j, i, 0) };
}

function dimData(from, to) {
  const R = dimResolver(), total = new Map(), rows = [];   // total: บัญชี -> {แผนก: ยอดเดบิตสุทธิ}
  for (const j of S.js) if (j.status === 'posted' && j.book !== 'CL' && j.date >= from && j.date <= to) j.lines.forEach((l, i) => {
    if (!'RX'.includes(S.coa[l.a]?.t)) return;
    const m = total.get(l.a) || {}; total.set(l.a, m); let left = l.dr - l.cr; const ps = R.parts(j, i);
    ps.forEach(([d, share], n) => { const v = n === ps.length - 1 ? left : Math.round((l.dr - l.cr) * share); left -= v; m[d] = (m[d] || 0) + v; if (v) rows.push({ d, a: l.a, v, id: j.id, no: j.no, date: j.date, memo: l.d || j.memo }) });
  });
  return { total, rows };
}

function dimrpt() {
  const f = range(), D = dimData(f.from, f.to), used = new Set(D.rows.map(r => r.d));
  const cols = [...(S.dm || []).filter(x => used.has(x.id)).sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name, 'th')).map(x => x.id), ...(used.has('') ? [''] : [])];
  const val = (a, d, s) => s * (d === null ? Object.values(D.total.get(a)).reduce((t, v) => t + v, 0) : D.total.get(a)[d] || 0);
  const cells = f2 => [...cols, null].map(d => `<td class="n">${fmt(f2(d))}`).join('');
  const block = (t, title, sign, foot) => { const as = [...D.total.keys()].filter(a => S.coa[a].t === t).sort();
    return { sum: d => as.reduce((s, a) => s + val(a, d, sign), 0), html: `<tr class="hd"><td colspan="${cols.length + 2}">${title}</tr>${as.map(a => `<tr><td>${esc(label(a))}${cells(d => val(a, d, sign))}</tr>`).join('')}<tr class="sum"><td>${foot}${cells(d => as.reduce((s, a) => s + val(a, d, sign), 0))}</tr>` } };
  const Rv = block('R', 'รายได้', -1, 'รวมรายได้'), X = block('X', 'ค่าใช้จ่าย', 1, 'รวมค่าใช้จ่าย');
  const pick = S.dimsel != null && used.has(S.dimsel) ? S.dimsel : null, list = pick === null ? [] : D.rows.filter(r => r.d === pick).sort((a, b) => a.date < b.date ? -1 : 1);
  return `<div class="row"><h1>กำไรขาดทุนแยกแผนก / โครงการ</h1></div><div class="row gap">${rangeUi()}<label>ดูรายการของ<select id="dimsel"><option value="*">ไม่แสดง</option>${cols.map(d => `<option value="${esc(d)}"${d === pick ? ' selected' : ''}>${esc(dimName(d))}</option>`).join('')}</select></label></div>${pend(f.to)}
  ${S.dm?.length ? '' : '<div class="row gap"><span>ยังไม่มีแผนกหรือโครงการ</span><button class="go" data-a="goset" data-to="dims">ตั้งค่าแผนก / โครงการ</button></div>'}
  <div class="scroll gap"><table><thead><tr><th>บัญชี${cols.map(d => `<th class="n">${esc(dimName(d))}`).join('')}<th class="n">รวม</tr></thead><tbody>${Rv.html}${X.html}<tr class="sum"><td>กำไร(ขาดทุน)สุทธิ${cells(d => Rv.sum(d) - X.sum(d))}</tr></tbody></table></div>
  ${list.length ? `<h2 class="gap">รายการของ ${esc(dimName(pick))}</h2><div class="scroll"><table><thead><tr><th>วันที่<th>เลขที่<th>บัญชี<th>รายละเอียด<th class="n">จำนวนเงิน</tr></thead><tbody>${list.map(r => `<tr><td>${thDate(r.date)}<td>${jl(r.id, r.no)}<td>${esc(label(r.a))}<td>${esc(r.memo)}<td class="n">${fmt(S.coa[r.a].t === 'R' ? -r.v : r.v)}</tr>`).join('')}</tbody></table></div>` : ''}`;
}

// กล่องติดแผนก/โครงการในหน้ารายการบัญชี ใช้ได้กับทุกใบรวมถึงรายการเก่า
function dimPanel(j) {
  const idx = j.lines.map((l, i) => i).filter(i => 'RX'.includes(S.coa[j.lines[i].a]?.t));
  if (!S.dm?.length || j.status !== 'posted' || j.book === 'CL' || !idx.length) return '';
  const R = dimResolver(), hint = i => { const a = R.auto(j, i); return a.length > 1 ? 'อัตโนมัติ: แบ่งตามสินทรัพย์' : a[0][0] ? 'อัตโนมัติ: ' + dimName(a[0][0]) : 'ไม่ระบุ' };
  const none = v => `<option value="-"${v === '-' ? ' selected' : ''}>ไม่สังกัด</option>`;
  return `<div class="dimbox gap"><h2>แผนก / โครงการ</h2><label>ทั้งใบ<select data-dimdoc="${esc(j.id)}" id="dim-doc">${dimOpts(j.pj, 'ตามเอกสารต้นทาง')}${none(j.pj)}</select></label>${idx.map(i => { const l = j.lines[i], v = j.pjl?.[i] || ''; return `<label>${esc(label(l.a))} ${fmt(l.dr || l.cr)}<select data-dimline="${i}" data-id="${esc(j.id)}" id="dim-${i}">${dimOpts(v, j.pj ? 'ตามทั้งใบ' : l.pj ? dimName(clean(l.pj)) : hint(i))}${none(v)}</select></label>` }).join('')}</div>`;
}

function dims() {
  const xs = [...(S.dm || [])].sort((a, b) => a.kind.localeCompare(b.kind) || a.name.localeCompare(b.name, 'th'));
  return `<div class="row"><h1>แผนก / โครงการ</h1><button class="go" data-a="dimnew">เพิ่มแผนก / โครงการ</button></div><p class="mut">เลือกได้ตอนออกใบแจ้งหนี้ ตั้งหนี้ ลง JV ข้อมูลเงินเดือน และสินทรัพย์ รายการที่ลงบัญชีแล้วเปิดจากสมุดรายวันเพื่อติดป้ายได้</p>
  <div class="scroll gap"><table><thead><tr><th>ประเภท<th>ชื่อ<th>สถานะ<th></tr></thead><tbody>${xs.map(x => `<tr><td>${DIMK[x.kind]}<td>${esc(x.name)}<td>${x.on === false ? 'ปิดใช้งาน' : 'ใช้งาน'}<td class="n"><button data-a="dimedit" data-id="${esc(x.id)}">แก้ไข</button></tr>`).join('') || '<tr><td colspan="4" class="mut">ยังไม่มีรายการ</tr>'}</tbody></table></div>`;
}
const dimForm = x => `<h2>${x.id ? 'แก้ไข' : 'เพิ่ม'}แผนก / โครงการ</h2><label>ประเภท<select name="kind">${opt(DIMK, x.kind || 'd')}</select></label><label>ชื่อ<input name="name" id="dm-name" required maxlength="60" value="${esc(x.name)}"></label><label>สถานะ<select name="on"><option value="1">ใช้งาน</option><option value=""${x.on === false ? ' selected' : ''}>ปิดใช้งาน</option></select></label>`;
function dimAsk(x) {
  ask(dimForm(x), 'บันทึก', async v => {
    const name = v.name.trim(); if (!name) throw fail('ใส่ชื่อ'); if (S.dm.some(y => y.id !== x.id && y.name === name)) throw fail('มีชื่อนี้แล้ว');
    await db.doc(`${base()}/dims/${x.id || newId()}`).set({ kind: v.kind, name, on: !!v.on });
  });
}
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'dimsel') { S.dimsel = t.value === '*' ? null : t.value; draw() }
  else if (t.dataset.dimdoc) run(async () => { await db.doc(`${base()}/journals/${t.dataset.dimdoc}`).update({ pj: t.value }); toast('บันทึกแผนก/โครงการแล้ว') });
  else if (t.dataset.dimline) run(async () => { await db.doc(`${base()}/journals/${t.dataset.id}`).update({ pjl: { [t.dataset.dimline]: t.value } }); toast('บันทึกแผนก/โครงการแล้ว') });
});
Object.assign(A, { dimnew: () => dimAsk({}), dimedit: e => dimAsk(S.dm.find(x => x.id === e.dataset.id)) });
const DimViews = { dims, dimrpt };
