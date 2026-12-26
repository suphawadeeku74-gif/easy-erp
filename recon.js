// กระทบยอดรายบัญชี: แยกยอดของทุกรหัสบัญชีตามลูกค้า ผู้ขาย และพนักงาน ยอดรวมตรงกับบัญชีแยกประเภทเสมอ
const PARTY = { c: 'ลูกค้า', v: 'ผู้ขาย', e: 'พนักงาน', n: '-' };
function partyIndex() {
  const byId = new Map(S.js.map(j => [j.id, j]));
  return id => {
    let j = byId.get(id); if (j?.reversalOf) j = byId.get(j.reversalOf) || j;
    const c = j?.sale?.cust, v = j?.buy?.ven, x = j?.cash;
    if (c?.id || c?.name) return { key: 'c' + (c.id || c.name), type: 'c', name: S.pt.find(p => p.id === c.id)?.name || c.name };
    if (v?.id) return { key: 'v' + v.id, type: 'v', name: ven(v.id)?.name || v.name };
    if (x?.vid || x?.person) { const p = x.vid ? ven(x.vid) : emps().find(y => y.name === x.person); return { key: 'e' + (p?.id || x.person), type: 'e', name: p?.name || x.person } }
    return { key: 'n', type: 'n', name: 'ไม่ระบุคู่ค้า' };
  };
}
const partyOfRef = ref => { const [type, id] = [ref[0], ref.slice(2)], p = (type === 'c' ? S.pt : S.vd).find(x => x.id === id); return { key: (type === 'v' && p && isEmp(p) ? 'e' : type) + id, type: type === 'v' && p && isEmp(p) ? 'e' : type, name: p?.name || '(ถูกลบ)' } };
const partyName = ref => partyOfRef(ref).name;
function partyOpts(v) {
  const g = (label, type, list) => list.length ? `<optgroup label="${label}">${[...list].sort((a, b) => a.name.localeCompare(b.name, 'th')).map(p => `<option value="${type}:${esc(p.id)}"${v === `${type}:${p.id}` ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</optgroup>` : '';
  return `<option value="">ไม่ระบุคู่ค้า</option>${g('ลูกค้า', 'c', S.pt)}${g('ผู้ขาย', 'v', S.vd.filter(p => !isEmp(p)))}${g('พนักงาน', 'v', S.vd.filter(isEmp))}`;
}
// เอกสารค้าง: บัญชีคู่ค้าแยกต่อได้ว่ายอดคงเหลือมาจากเอกสารใบไหน รายการรับ/จ่าย/ลดหนี้ถูกจับกลับไปที่ใบที่ตัด
const OPEN_ACC = /^(11[45]|125|21[1235])/;
function docLinker(a) {
  const byId = new Map(S.js.map(j => [j.id, j])), byNo = new Map(S.js.filter(j => !j.reversalOf).map(j => [j.no, j.id]));
  return (j, l) => {
    const o = (j.reversalOf && byId.get(j.reversalOf)) || j, s = o.sale, b = o.buy;
    const al = s?.alloc?.find(x => x.no === l.d)?.iv || b?.alloc?.find(x => x.no === l.d)?.bill;
    if (al) return [[al, 1]];
    if (o.book === 'CN' && s?.iv) return [[s.iv, 1]];
    if (b?.bill) return [[b.bill, 1]];
    if (o.book === 'PI' && a === '2130' && b?.grs?.length) { const w = b.grs.map(g => [g, byId.get(g)?.lines.reduce((t, x) => t + (x.a === a ? x.cr : 0), 0) || 0]), sum = w.reduce((t, x) => t + x[1], 0); if (sum) return w.map(([g, n]) => [g, n / sum]) }
    if (o.cash?.adv) return [[o.cash.adv, 1]];
    if (!s && !b && !o.cash && byNo.has(l.d)) return [[byNo.get(l.d), 1]];
    return [[o.id, 1]];
  };
}
function splitAmt(n, parts) { let left = n; return parts.map(([id, w], i) => { const v = i === parts.length - 1 ? left : Math.round(n * w); left -= v; return [id, v] }) }
function recon() {
  const f = range(), used = new Set(S.js.filter(j => j.status === 'posted').flatMap(j => j.lines.map(l => l.a)));
  const accs = Object.keys(S.coa).filter(a => used.has(a)).sort(), a = accs.includes(S.rca) ? S.rca : accs.includes('1140') ? '1140' : accs[0];
  const head = `<h1>กระทบยอดรายบัญชี</h1>`;
  if (!a) return `${head}<p class="gap mut">ยังไม่มีรายการบัญชี</p>`;
  const sign = ['A', 'X'].includes(S.coa[a].t) ? 1 : -1, of = partyIndex(), L = C.ledger(S.js, a, f.from, f.to), rows = new Map(), loose = [], byDoc = OPEN_ACC.test(a), link = docLinker(a), jour = new Map(S.js.map(j => [j.id, j]));
  for (const j of S.js) if (j.status === 'posted' && j.date <= f.to) for (const l of j.lines) if (l.a === a) {
    const p = l.p ? partyOfRef(l.p) : of(j.id); if (!rows.has(p.key)) rows.set(p.key, { ...p, open: 0, dr: 0, cr: 0, docs: new Map() });
    const x = rows.get(p.key);
    if (byDoc && p.type !== 'n') { const parts = link(j, l), dr = splitAmt(l.dr, parts), cr = splitAmt(l.cr, parts); parts.forEach(([id], i) => { const d = x.docs.get(id) || { id, dr: 0, cr: 0 }; d.dr += dr[i][1]; d.cr += cr[i][1]; x.docs.set(id, d) }) }
    if (j.date < f.from) x.open += sign * (l.dr - l.cr); else { x.dr += l.dr; x.cr += l.cr; if (p.type === 'n') loose.push({ id: j.id, no: j.no, date: j.date, memo: l.d || j.memo, dr: l.dr, cr: l.cr }) }
  }
  loose.sort((x, y) => x.date < y.date ? -1 : x.date > y.date ? 1 : x.no < y.no ? -1 : 1);
  const list = [...rows.values()].map(r => ({ ...r, close: r.open + sign * (r.dr - r.cr) })).filter(r => r.open || r.dr || r.cr).sort((x, y) => (x.type === 'n') - (y.type === 'n') || x.name.localeCompare(y.name, 'th'));
  const docs = r => [...r.docs.values()].map(d => ({ ...d, j: jour.get(d.id), bal: sign * (d.dr - d.cr) })).filter(d => d.bal && d.j).sort((x, y) => x.j.date < y.j.date ? -1 : x.j.date > y.j.date ? 1 : x.j.no < y.j.no ? -1 : 1);
  const docRow = d => { const due = d.j.sale?.due || d.j.buy?.due, ref = d.j.buy?.ref; return `<tr class="doc"><td>↳ ${jl(d.id, d.j.no)}${ref ? ` <span class="mut">${esc(ref)}</span>` : ''}${d.bal < 0 ? ' <span class="tag">ยังไม่จับคู่เอกสาร</span>' : ''}<td class="mut">${thDate(d.j.date)}${due ? `<br>ครบกำหนด ${thDate(due)}` : ''}<td><td class="n mut">${fmt(d.dr)}<td class="n mut">${fmt(d.cr)}<td class="n">${fmt(d.bal)}</tr>` };
  const sum = k => list.reduce((s, r) => s + r[k], 0), none = list.find(r => r.type === 'n'), gl = sign * L.close;
  return `${head}<p class="mut">${byDoc ? `บรรทัด ↳ คือเอกสารที่ยังค้าง ณ วันที่ ${thDate(f.to)} รวมกันเท่ากับยอดคงเหลือของคู่ค้า เดบิต เครดิตของเอกสารเป็นยอดสะสมถึงวันนั้น` : ''}</p><div class="row gap"><label class="w">บัญชี<select id="rca">${opt(Object.fromEntries(accs.map(x => [x, label(x)])), a)}</select></label>${rangeUi()}</div>
  ${big([['ยอดคงเหลือตาม GL', gl], ['ระบุคู่ค้าได้', sum('close') - (none?.close || 0)], ['ไม่ระบุคู่ค้า', none?.close || 0]])}
  ${list.length ? `<div class="scroll gap"><table class="wide"><thead><tr><th>คู่ค้า<th>ประเภท<th class="n">ยกมา<th class="n">เดบิต<th class="n">เครดิต<th class="n">คงเหลือ</tr></thead><tbody>${list.map(r => `<tr class="${byDoc && r.type !== 'n' ? 'pty' : ''}"><td>${esc(r.name)}<td>${PARTY[r.type]}<td class="n">${fmt(r.open)}<td class="n">${fmt(r.dr)}<td class="n">${fmt(r.cr)}<td class="n">${fmt(r.close)}</tr>${docs(r).map(docRow).join('')}`).join('')}</tbody><tfoot><tr><td>รวม<td><td class="n">${fmt(sum('open'))}<td class="n">${fmt(sum('dr'))}<td class="n">${fmt(sum('cr'))}<td class="n">${fmt(sum('close'))}</tr></tfoot></table></div>` : '<p class="gap mut">ไม่มีรายการในช่วงนี้</p>'}
  ${loose.length ? `<h2 class="gap">รายการที่ไม่ระบุคู่ค้า</h2><div class="scroll"><table><thead><tr><th>วันที่<th>เลขที่<th>คำอธิบาย<th class="n">เดบิต<th class="n">เครดิต</tr></thead><tbody>${loose.map(r => `<tr><td>${thDate(r.date)}<td>${jl(r.id, r.no)}<td>${esc(r.memo)}<td class="n">${fmt(r.dr)}<td class="n">${fmt(r.cr)}</tr>`).join('')}</tbody></table></div>` : ''}`;
}
document.addEventListener('change', e => { if (e.target.id === 'rca') { S.rca = e.target.value; e.target.blur(); draw() } });
A.goset = e => { location.hash = e.dataset.to };
