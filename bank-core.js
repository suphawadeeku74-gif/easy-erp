// กระทบยอดธนาคาร: statement หนึ่งเดือนต่อหนึ่งบัญชี จับคู่กับบรรทัดใน GL ด้วยคีย์ "รหัส JV:ลำดับบรรทัด"
const Bank = (() => {
  const K = typeof Core !== 'undefined' ? Core : require('./core.js'), sum = (xs, f) => xs.reduce((s, x) => s + f(x), 0), days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  function entries(js, acc, end) {
    const rev = new Map(js.filter(j => j.status === 'posted' && j.reversalOf).map(j => [j.reversalOf, j])), out = [];
    for (const j of js) { if (j.status !== 'posted' || j.date > end) continue; const r = rev.get(j.id); if ((r && r.date <= end) || (j.reversalOf && js.some(o => o.id === j.reversalOf))) continue; j.lines.forEach((l, i) => { if (l.a === acc) out.push({ key: j.id + ':' + i, id: j.id, no: j.no, date: j.date, memo: j.memo, ref: j.buy?.ref || '', amt: l.dr - l.cr }) }) }
    return out.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.no < b.no ? -1 : 1);
  }
  function rec(doc, docs, js) {
    const end = K.monthEnd(doc.ym), all = entries(js, doc.acc, end), by = new Map(all.map(e => [e.key, e])), chain = [...docs.filter(d => d.acc === doc.acc && d.id !== doc.id && d.ym < doc.ym), doc].sort((a, b) => a.ym < b.ym ? -1 : 1), first = chain[0], cleared = new Set(), un = [], ok = [];
    for (const d of chain) for (const l of d.lines) { const m = l.m || [], good = m.length && m.every(k => by.has(k) && !cleared.has(k)) && sum(m, k => by.get(k).amt) === l.amt; if (good) m.forEach(k => cleared.add(k)); if (d === doc) (good ? ok : un).push({ ...l, es: good ? m.map(k => by.get(k)) : [] }) }
    const pre = all.filter(e => e.date < first.ym + '-01'), out = all.filter(e => !cleared.has(e.key) && (e.date >= first.ym + '-01' || (first.pre || []).includes(e.key)));
    const gl = sum(js.filter(j => j.status === 'posted' && j.date <= end), j => sum(j.lines, l => l.a === doc.acc ? l.dr - l.cr : 0)), prev = chain[chain.length - 2], open = prev ? prev.close : doc.open || 0;
    const bank = doc.close + sum(out, e => e.amt), book = gl + sum(un, l => l.amt);
    return { end, gl, un, ok, out, pre: first === doc ? pre : [], open, move: sum(doc.lines, l => l.amt), foot: open + sum(doc.lines, l => l.amt) - doc.close, bank, book, diff: bank - book };
  }
  // จับคู่เฉพาะยอดเท่ากัน เลือกเลขอ้างอิงตรงก่อน แล้ววันที่ใกล้สุด
  function auto(doc, docs, js) {
    const R = rec(doc, docs, js), free = new Map(R.out.map(e => [e.key, e])), pairs = [], m = {};
    for (const l of R.un) for (const e of R.out) if (e.amt === l.amt) { const d = days(e.date, l.date); if (d < -7 || d > 60) continue; const t = (l.d || '').toLowerCase(), hit = [e.ref, e.no].some(x => x && x.length > 3 && t.includes(x.toLowerCase())); pairs.push({ l: l.id, k: e.key, s: (hit ? 0 : 1000) + Math.abs(d) }) }
    for (const p of pairs.sort((a, b) => a.s - b.s)) if (!m[p.l] && free.delete(p.k)) m[p.l] = [p.k];
    return m;
  }
  function date(s) {
    s = String(s).trim().split(/[ T]/)[0]; let m = /^(\d{4})-(\d\d?)-(\d\d?)$/.exec(s), y, mo, d; if (m) [, y, mo, d] = m; else { m = /^(\d\d?)[/.-](\d\d?)[/.-](\d{4}|\d\d)$/.exec(s); if (!m) return ''; [, d, mo, y] = m }
    y = +y; if (y < 100) y += y >= 50 ? 2500 : 2000; if (y > 2400) y -= 543; const o = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return K.validDate(o) ? o : '';
  }
  const num = s => { s = String(s ?? '').trim(); if (!s) return 0; const neg = /^\(.*\)$|^-|-$/.test(s) && s !== '-', v = K.money(s.replace(/^[(+-]+|[)-]+$/g, '')); return v === null ? null : neg ? -v : v };
  function csv(t) { const rows = [[]]; let c = '', q = false; const sep = t.includes('\t') ? '\t' : t.split('\n')[0].includes(';') ? ';' : ','; for (let i = 0; i < t.length; i++) { const ch = t[i]; if (q) { if (ch === '"') { if (t[i + 1] === '"') { c += '"'; i++ } else q = false } else c += ch } else if (ch === '"' && !c) q = true; else if (ch === sep) { rows.at(-1).push(c); c = '' } else if (ch === '\n') { rows.at(-1).push(c); c = ''; rows.push([]) } else if (ch !== '\r') c += ch } rows.at(-1).push(c); return rows.filter(r => r.some(x => x.trim())) }
  // ไม่มีหัวตาราง = วันที่, รายการ, ถอน, ฝาก, คงเหลือ
  function parse(text) {
    const rows = csv(text), H = { date: /วันที่|date/i, out: /ถอน|withdraw|debit|เดบิต|จ่าย/i, in: /ฝาก|deposit|credit|เครดิต|รับ/i, bal: /คงเหลือ|balance/i, amt: /จำนวน|amount/i, d: /รายการ|รายละเอียด|desc|detail|memo/i }; let map = { date: 0, d: 1, out: 2, in: 3, bal: 4 }, at = -1;
    for (let i = 0; i < Math.min(rows.length, 30); i++) { const m = {}; rows[i].forEach((c, n) => { for (const k in H) if (m[k] === undefined && H[k].test(c) && !Object.values(m).includes(n)) { m[k] = n; break } }); if (m.date !== undefined && (m.amt !== undefined || (m.in !== undefined && m.out !== undefined))) { map = m; at = i; break } }
    const lines = [], bad = []; rows.forEach((r, i) => { if (i <= at) return; const dt = date(r[map.date] || ''); if (!dt) { if (r.some(c => num(c))) bad.push(i + 1); return } const a = map.in !== undefined ? (() => { const x = num(r[map.in]), y = num(r[map.out]); return x === null || y === null ? null : Math.abs(x) - Math.abs(y) })() : num(r[map.amt]); if (a === null) bad.push(i + 1); else if (a) lines.push({ date: dt, d: (r[map.d] || '').trim().slice(0, 200), amt: a, bal: map.bal === undefined ? null : num(r[map.bal]) }) });
    return { lines, bad };
  }
  return { entries, rec, auto, parse, date, num };
})();
if (typeof module !== 'undefined') module.exports = Bank;
