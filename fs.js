// งบการเงิน: กำไรขาดทุน ฐานะการเงิน (เทียบปีก่อนได้) กระแสเงินสด และหมายเหตุประกอบงบ
const yearBefore = d => { const ym = C.addMonths(d.slice(0, 7), -12); return d === C.monthEnd(d.slice(0, 7)) ? C.monthEnd(ym) : ym + d.slice(7) };
const isCash = a => S.coa[a]?.t === 'A' && /^11/.test(a) && /เงินสด|เงินฝาก/.test(S.coa[a].n);
const isFin = a => S.coa[a]?.t === 'E' || S.coa[a]?.t === 'L' && (/^2[45]/.test(a) || /เงินกู้|เบิกเกินบัญชี/.test(S.coa[a].n));
const bals = keep => { const m = {}; for (const j of S.js) if (j.status === 'posted' && keep(j)) for (const l of j.lines) m[l.a] = (m[l.a] || 0) + l.dr - l.cr; return m };

const isOpening = j => j.book === 'OB' || j.book === 'SI';   // ยอดยกมาและสินค้ายกมา
// วิธีทางอ้อม: ไม่นับรายการปิดบัญชี; ยอดยกมาถือเป็นเงินสดต้นงวด
function cashFlow(from, to) {
  const move = bals(j => j.date >= from && j.date <= to && j.book !== 'CL' && !isOpening(j));
  const before = bals(j => j.date <= to && j.book !== 'CL' && (j.date < from || isOpening(j)));
  const sum = (m, f) => Object.keys(m).filter(f).reduce((t, a) => t + m[a], 0);
  const net = -sum(move, a => 'RX'.includes(S.coa[a]?.t)), dep = move['6310'] || 0, loss = sum(move, a => a === '6410' || /กำไร.*ขาย.*สินทรัพย์/.test(S.coa[a]?.n || ''));
  const ppe = a => /^15/.test(a), wc = Object.keys(move).filter(a => move[a] && 'AL'.includes(S.coa[a]?.t) && !isCash(a) && !ppe(a) && !isFin(a)).sort();
  const op = [['กำไร(ขาดทุน)สุทธิ', net], ...(dep ? [['ค่าเสื่อมราคา', dep]] : []), ...(loss ? [['ขาดทุน(กำไร)จากการขายสินทรัพย์', loss]] : []), ...wc.map(a => [`(เพิ่ม)ลด ${S.coa[a].n}`.replace('(เพิ่ม)ลด', S.coa[a].t === 'A' ? '(เพิ่ม)ลดใน' : 'เพิ่ม(ลด)ใน'), -move[a]])];
  const buy = -sum(move, ppe) - dep - loss, inv = buy ? [['ซื้อ/ขายที่ดิน อาคาร และอุปกรณ์ สุทธิ', buy]] : [];
  const fin = Object.keys(move).filter(a => move[a] && isFin(a)).sort().map(a => [S.coa[a].n, -move[a]]);
  const total = x => x.reduce((t, r) => t + r[1], 0), open = sum(before, isCash), change = total(op) + total(inv) + total(fin);
  return { op, inv, fin, total, open, change, close: open + change };
}

function statements() {
  const f = range(), cmp = !!S.cmp, pf = yearBefore(f.from), pt = yearBefore(f.to);
  const n = v => `<td class="n">${fmt(v)}`;
  const two = (cur, prev) => n(cur) + (cmp ? n(prev) + n(cur - prev) : ''), span = cmp ? 4 : 2;
  const th = (a, b) => cmp ? `<thead><tr><th>รายการ<th class="n">${thDate(a)}<th class="n">${thDate(b)}<th class="n">เปลี่ยนแปลง</tr></thead>` : '';
  const group = (title, g, p, foot) => {
    const all = new Map(g.rows.map(r => [r.a + r.n, [r, r.v, 0]])); if (cmp) for (const r of p.rows) { const x = all.get(r.a + r.n); x ? x[2] = r.v : all.set(r.a + r.n, [r, 0, r.v]) }
    return `<tr class="hd"><td colspan="${span}">${title}</tr>${[...all.values()].sort((x, y) => x[0].a < y[0].a ? -1 : 1).map(([r, a, b]) => `<tr><td>${esc(r.a)} ${esc(r.n)}${two(a, b)}</tr>`).join('')}<tr class="sum"><td>${foot}${two(g.sum, p.sum)}</tr>`;
  };
  const I = C.income(S.js, S.coa, f.from, f.to), PI = C.income(S.js, S.coa, pf, pt), B = C.balance(S.js, S.coa, f.to), PB = C.balance(S.js, S.coa, pt);
  const eq = X => ({ rows: [...X.E.rows, ...(X.open ? [{ a: '', n: 'กำไร(ขาดทุน)ที่ยังไม่ปิดบัญชี', v: X.open }] : [])], sum: X.E.sum + X.open });
  const F = cashFlow(f.from, f.to), PF = cmp ? cashFlow(pf, pt) : null;
  const flow = (title, key, foot) => {
    const all = new Map(F[key].map(([k, v]) => [k, [v, 0]])); if (cmp) for (const [k, v] of PF[key]) { const x = all.get(k); x ? x[1] = v : all.set(k, [0, v]) }
    return `<tr class="hd"><td colspan="${span}">${title}</tr>${[...all].map(([k, [a, b]]) => `<tr><td>${esc(k)}${two(a, b)}</tr>`).join('')}<tr class="sum"><td>${foot}${two(F.total(F[key]), cmp ? PF.total(PF[key]) : 0)}</tr>`;
  };
  const line = (t, k) => `<tr class="sum"><td>${t}${two(F[k], cmp ? PF[k] : 0)}</tr>`;
  return `<h1>งบการเงิน</h1><div class="row gap">${rangeUi()}<label class="check"><input type="checkbox" id="cmp"${cmp ? ' checked' : ''}> เปรียบเทียบปีก่อน</label></div>${pend(f.to)}
  <div class="${cmp ? '' : 'cols '}gap"><section><h2>งบกำไรขาดทุน</h2><p class="mut">${thDate(f.from)} ถึง ${thDate(f.to)}</p><div class="scroll"><table class="gap">${th(f.to, pt)}<tbody>${group('รายได้', I.R, PI.R, 'รวมรายได้')}${group('ค่าใช้จ่าย', I.X, PI.X, 'รวมค่าใช้จ่าย')}<tr class="sum"><td>${I.net < 0 ? 'ขาดทุนสุทธิ' : 'กำไรสุทธิ'}${two(I.net, PI.net)}</tr></tbody></table></div></section>
  <section><h2>งบฐานะการเงิน</h2><p class="mut">ณ วันที่ ${thDate(f.to)}</p><div class="scroll"><table class="gap">${th(f.to, pt)}<tbody>${group('สินทรัพย์', B.A, PB.A, 'รวมสินทรัพย์')}${group('หนี้สิน', B.L, PB.L, 'รวมหนี้สิน')}${group('ส่วนของเจ้าของ', eq(B), eq(PB), 'รวมส่วนของเจ้าของ')}<tr class="sum"><td>รวมหนี้สินและส่วนของเจ้าของ${two(B.L.sum + B.E.sum + B.open, PB.L.sum + PB.E.sum + PB.open)}</tr></tbody></table></div>${B.diff ? `<p class="bad">งบไม่ดุล ต่างกัน ${fmt(B.diff)}</p>` : ''}</section></div>
  <section class="gap"><h2>งบกระแสเงินสด (วิธีทางอ้อม)</h2><div class="scroll"><table class="gap">${th(f.to, pt)}<tbody>${flow('กิจกรรมดำเนินงาน', 'op', 'เงินสดสุทธิจากกิจกรรมดำเนินงาน')}${flow('กิจกรรมลงทุน', 'inv', 'เงินสดสุทธิจากกิจกรรมลงทุน')}${flow('กิจกรรมจัดหาเงิน', 'fin', 'เงินสดสุทธิจากกิจกรรมจัดหาเงิน')}${line('เงินสดเพิ่มขึ้น(ลดลง)สุทธิ', 'change')}${line('เงินสดต้นงวด', 'open')}${line('เงินสดปลายงวด', 'close')}</tbody></table></div></section>`;
}

const NOTE_DEFAULT = `งบการเงินนี้จัดทำตามมาตรฐานการรายงานทางการเงินสำหรับกิจการที่ไม่มีส่วนได้เสียสาธารณะ (TFRS for NPAEs) โดยใช้เกณฑ์ราคาทุนเดิม
การรับรู้รายได้: รับรู้เมื่อส่งมอบสินค้าหรือให้บริการแล้ว
สินค้าคงเหลือ: แสดงด้วยราคาทุนตามวิธีเข้าก่อน-ออกก่อน (FIFO)
ที่ดิน อาคาร และอุปกรณ์: แสดงด้วยราคาทุนหักค่าเสื่อมราคาสะสม คิดค่าเสื่อมราคาวิธีเส้นตรง`;

function notes() {
  const f = range(), c = co(), day = new Date(Date.parse(f.from) - 864e5).toISOString().slice(0, 10);
  const open = bals(j => j.date < f.from || isOpening(j) && j.date <= f.to), close = bals(j => j.date <= f.to);
  const move = bals(j => j.date >= f.from && j.date <= f.to && !isOpening(j));
  const all = Object.keys(S.coa).sort();
  const block = (no, title, pick, sign = 1) => {
    const as = all.filter(a => pick(a) && (open[a] || close[a])); if (!as.length) return '';
    const t = m => as.reduce((s, a) => s + (m[a] || 0), 0) * sign;
    return `<h2 class="gap">${no}. ${title}</h2><div class="scroll"><table><thead><tr><th>บัญชี<th class="n">${thDate(f.to)}<th class="n">ต้นงวด</tr></thead><tbody>${as.map(a => `<tr><td>${esc(S.coa[a].n)}<td class="n">${fmt((close[a] || 0) * sign)}<td class="n">${fmt((open[a] || 0) * sign)}</tr>`).join('')}<tr class="sum"><td>รวม<td class="n">${fmt(t(close))}<td class="n">${fmt(t(open))}</tr></tbody></table></div>`;
  };
  const ppe = all.filter(a => /^15/.test(a) && (open[a] || close[a] || move[a]));
  const ppeRows = ppe.map(a => { const s = /สะสม/.test(S.coa[a].n) ? -1 : 1; let inc = 0, dec = 0; for (const j of S.js) if (j.status === 'posted' && !isOpening(j) && j.date >= f.from && j.date <= f.to) for (const l of j.lines) if (l.a === a) { inc += s > 0 ? l.dr : l.cr; dec += s > 0 ? l.cr : l.dr } return { n: S.coa[a].n, s, o: (open[a] || 0) * s, inc, dec, c: (close[a] || 0) * s } });
  const net = k => ppeRows.reduce((t, r) => t + r[k] * r.s, 0);
  const sections = [['เงินสดและรายการเทียบเท่าเงินสด', isCash], ['ลูกหนี้การค้าและลูกหนี้อื่น', a => /^11[45]/.test(a)], ['สินค้าคงเหลือ', a => /^116/.test(a)], ['สินทรัพย์หมุนเวียนอื่น', a => /^12/.test(a)], ['เจ้าหนี้การค้าและเจ้าหนี้อื่น', a => /^21/.test(a), -1], ['ภาษีและหนี้สินหมุนเวียนอื่น', a => /^22/.test(a), -1], ['เงินกู้ยืม', a => S.coa[a].t === 'L' && /^2[45]/.test(a), -1], ['ทุนและกำไรสะสม (ก่อนปิดบัญชี)', a => S.coa[a].t === 'E', -1]];
  let no = 3; const body = sections.map(([t, p, s]) => { const h = block(no, t, p, s); if (h) no++; return h }).join('');
  return `<h1>หมายเหตุประกอบงบการเงิน</h1><div class="row gap">${rangeUi()}</div>${pend(f.to)}<p class="gap"><b>${esc(c.name)}</b><br>สำหรับรอบระยะเวลา ${thDate(f.from)} ถึง ${thDate(f.to)}</p>
  <h2 class="gap">1. ข้อมูลทั่วไป</h2><p>${esc(c.name)}${c.taxId ? ' เลขประจำตัวผู้เสียภาษี ' + esc(c.taxId) : ''} ตั้งอยู่ที่ ${esc(c.address || '-')}</p>
  <h2 class="gap">2. เกณฑ์การจัดทำและนโยบายการบัญชี</h2><p style="white-space:pre-line">${esc(c.notes || NOTE_DEFAULT)}</p><div class="row"><button data-a="editnotes">แก้ไขข้อความ</button></div>${body}
  ${ppeRows.length ? `<h2 class="gap">${no}. ที่ดิน อาคาร และอุปกรณ์</h2><div class="scroll"><table><thead><tr><th>บัญชี<th class="n">ต้นงวด<th class="n">เพิ่มขึ้น<th class="n">ลดลง<th class="n">${thDate(f.to)}</tr></thead><tbody>${ppeRows.map(r => `<tr><td>${esc(r.n)}<td class="n">${fmt(r.o)}<td class="n">${fmt(r.inc)}<td class="n">${fmt(r.dec)}<td class="n">${fmt(r.c)}</tr>`).join('')}<tr class="sum"><td>มูลค่าสุทธิ<td class="n">${fmt(net('o'))}<td><td><td class="n">${fmt(net('c'))}</tr></tbody></table></div>` : ''}`;
}
document.addEventListener('change', e => { if (e.target.id === 'cmp') { S.cmp = e.target.checked; draw() } });
Object.assign(A, { editnotes: () => ask(`<h2>นโยบายการบัญชี</h2><label>ข้อความ (หนึ่งข้อต่อบรรทัด)<textarea name="t" id="nt" rows="10">${esc(co().notes || NOTE_DEFAULT)}</textarea></label>`, 'บันทึก', v => db.doc(base()).update({ notes: v.t.trim().slice(0, 8000) })) });
