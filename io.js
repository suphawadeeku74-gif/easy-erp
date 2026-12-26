// Excel (.xlsx), พิมพ์เป็น PDF, หน้าแรก, โลโก้ และแถบปุ่มของแต่ละหน้า
const XL = (() => {
  const enc = new TextEncoder(), T = new Int32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? -306674912 ^ n >>> 1 : n >>> 1; return n });
  const crc = u => { let c = -1; for (const b of u) c = T[(c ^ b) & 255] ^ c >>> 8; return (c ^ -1) >>> 0 };
  function zip(files) {
    const parts = [], cen = []; let off = 0;
    const rec = (size, fill) => { const d = new DataView(new ArrayBuffer(size)); fill((o, v) => d.setUint16(o, v, true), (o, v) => d.setUint32(o, v, true)); return new Uint8Array(d.buffer) };
    for (const [name, text] of files) {
      const n = enc.encode(name), data = enc.encode(text), c = crc(data);
      const loc = rec(30, (w, l) => { l(0, 0x04034b50); w(4, 20); w(6, 0x800); w(12, 33); l(14, c); l(18, data.length); l(22, data.length); w(26, n.length) });
      cen.push(rec(46, (w, l) => { l(0, 0x02014b50); w(4, 20); w(6, 20); w(8, 0x800); w(14, 33); l(16, c); l(20, data.length); l(24, data.length); w(28, n.length); l(42, off) }), n);
      parts.push(loc, n, data); off += 30 + n.length + data.length;
    }
    const len = cen.reduce((s, x) => s + x.length, 0);
    return new Blob([...parts, ...cen, rec(22, (w, l) => { l(0, 0x06054b50); w(8, files.length); w(10, files.length); l(12, len); l(16, off) })]);
  }
  const x = s => String(s).replace(/[^\t\n\r\x20-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const col = i => (i >= 26 ? col(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);
  // รหัสบัญชี เลขผู้เสียภาษี และเลขเอกสารคงเป็นข้อความ เฉพาะยอดเงินและจำนวนเป็นตัวเลข
  const num = v => typeof v === 'number' ? v : /^-?\d{1,3}(,\d{3})+(\.\d+)?$|^-?\d+\.\d+$/.test(v) ? +String(v).replace(/,/g, '') : null;
  function make(rows) {
    const wid = []; rows.forEach(r => r.forEach((v, i) => wid[i] = Math.min(50, Math.max(wid[i] || 8, String(v ?? '').length + 2))));
    const sheet = rows.map((r, y) => `<row r="${y + 1}">${r.map((v, i) => { const at = col(i) + (y + 1), n = num(v ?? ''); return n !== null ? `<c r="${at}" s="1"><v>${n}</v></c>` : v === '' || v == null ? '' : `<c r="${at}" t="inlineStr"${y ? '' : ' s="2"'}><is><t xml:space="preserve">${x(v)}</t></is></c>` }).join('')}</row>`).join('');
    const H = '<?xml version="1.0" encoding="UTF-8"?>', M = 'http://schemas.openxmlformats.org/', ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    return zip([
      ['[Content_Types].xml', `${H}<Types xmlns="${M}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${ct}sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${ct}worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${ct}styles+xml"/></Types>`],
      ['_rels/.rels', `${H}<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${M}officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ['xl/workbook.xml', `${H}<workbook xmlns="${M}spreadsheetml/2006/main" xmlns:r="${M}officeDocument/2006/relationships"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>`],
      ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${M}package/2006/relationships"><Relationship Id="rId1" Type="${M}officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${M}officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
      ['xl/styles.xml', `${H}<styleSheet xmlns="${M}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Tahoma"/></font><font><b/><sz val="11"/><name val="Tahoma"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/><xf numFmtId="4" xfId="0" applyNumberFormat="1"/><xf fontId="1" xfId="0" applyFont="1"/></cellXfs></styleSheet>`],
      ['xl/worksheets/sheet1.xml', `${H}<worksheet xmlns="${M}spreadsheetml/2006/main"><cols>${wid.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w || 8}" customWidth="1"/>`).join('')}</cols><sheetData>${sheet}</sheetData></worksheet>`],
    ]);
  }
  async function unzip(buf) {
    const d = new DataView(buf), u = new Uint8Array(buf), dec = new TextDecoder(), out = {};
    let e = u.length - 22; while (e >= 0 && d.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw fail('ไม่ใช่ไฟล์ .xlsx');
    for (let p = d.getUint32(e + 16, true), n = d.getUint16(e + 10, true); n--;) {
      const m = d.getUint16(p + 10, true), size = d.getUint32(p + 20, true), nl = d.getUint16(p + 28, true), lo = d.getUint32(p + 42, true), name = dec.decode(u.subarray(p + 46, p + 46 + nl));
      p += 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
      if (!/sharedStrings|worksheets\/[^/]+\.xml$/.test(name)) continue;
      const at = lo + 30 + d.getUint16(lo + 26, true) + d.getUint16(lo + 28, true), raw = u.slice(at, at + size);
      out[name] = m ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : dec.decode(raw);
    }
    return out;
  }
  // อ่านชีตแรกเป็นแถวของข้อความ
  async function read(buf) {
    const f = await unzip(buf), xml = s => new DOMParser().parseFromString(s, 'application/xml'), all = (n, t) => [...n.getElementsByTagNameNS('*', t)];
    const ss = f['xl/sharedStrings.xml'] ? all(xml(f['xl/sharedStrings.xml']), 'si').map(si => all(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('')) : [];
    const name = Object.keys(f).filter(k => k.includes('worksheets/')).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))[0]; if (!name) throw fail('ไม่พบชีตในไฟล์');
    return all(xml(f[name]), 'row').map(row => { const r = []; let i = 0; for (const c of all(row, 'c')) { const ref = c.getAttribute('r'); if (ref) i = [...ref.replace(/\d/g, '')].reduce((s, ch) => s * 26 + ch.charCodeAt(0) - 64, 0) - 1; const t = c.getAttribute('t'), v = all(c, 'v')[0]?.textContent ?? ''; r[i++] = t === 's' ? ss[+v] || '' : t === 'inlineStr' ? all(c, 't').map(x => x.textContent).join('') : v } return Array.from(r, v => v ?? '') }).filter(r => r.some(v => String(v).trim()));
  }
  return { make, read, zip };
})();

// ---------- PDF: แปลงหน้ากระดาษบนจอเป็นภาพ A4 แล้วประกอบเป็นไฟล์ ----------
const PDF = (() => {
  const A4 = [794, 1123], M = 45; // ขอบกระดาษประมาณ 12 มม.
  async function pages(html, land) {
    const [W, H] = land ? [A4[1], A4[0]] : A4, box = document.createElement('div');
    box.style.cssText = `position:absolute;left:-20000px;top:0;width:${W - M * 2}px;color-scheme:light`; box.innerHTML = html; document.body.appendChild(box);
    const out = [];
    try {
      await Promise.all([...box.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
      for (const el of box.children) {
        if (!el.classList.contains('report') && !land) el.classList.add('sheet'); // เอกสารเต็มหน้า A4 ลายเซ็นอยู่ท้ายกระดาษ
        const top = el.getBoundingClientRect().top, total = Math.ceil(el.getBoundingClientRect().height), room = H - M * 2;
        const stops = [...el.querySelectorAll('tr,p,h2')].map(x => x.getBoundingClientRect().bottom - top).sort((a, b) => a - b);
        const xml = new XMLSerializer().serializeToString(el), css = [...document.querySelectorAll('style,link[rel=stylesheet]')].map(s => { try { return [...s.sheet.cssRules].map(r => r.cssText).filter(t => t.startsWith('.paper')).join('') } catch { return '' } }).join('');
        for (let y = 0; y < total - 2;) {
          let h = Math.min(room, total - y); if (y + h < total) { const s = stops.filter(b => b > y + room / 2 && b <= y + room).pop(); if (s) h = Math.ceil(s - y) }
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 2}" height="${H * 2}" viewBox="0 0 ${W} ${H}"><rect width="100%" height="100%" fill="#fff"/><svg x="${M}" y="${M}" width="${W - M * 2}" height="${h}" viewBox="0 ${y} ${W - M * 2} ${h}"><foreignObject width="${W - M * 2}" height="${total + 20}"><div xmlns="http://www.w3.org/1999/xhtml"><style>${css.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>${xml}</div></foreignObject></svg></svg>`;
          const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
          const c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; c.getContext('2d').drawImage(img, 0, 0);
          out.push({ url: c.toDataURL('image/jpeg', .92), w: W * 2, h: H * 2 }); y += h;
        }
      }
    } finally { box.remove() }
    return out;
  }
  function make(pgs) {
    const enc = new TextEncoder(), parts = [], xref = []; let off = 0;
    const put = b => { const u = typeof b === 'string' ? enc.encode(b) : b; parts.push(u); off += u.length };
    const obj = (n, body, stream) => { xref[n] = off; put(`${n} 0 obj\n${body}\n`); if (stream) { put('stream\n'); put(stream); put('\nendstream\n') } put('endobj\n') };
    put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, `<</Type/Pages/Count ${pgs.length}/Kids[${pgs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
    pgs.forEach((p, i) => { const n = 3 + i * 3, W = p.w > p.h ? 842 : 595, H = p.w > p.h ? 595 : 842, jpg = Uint8Array.from(atob(p.url.split(',')[1]), c => c.charCodeAt(0)), draw = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`;
      obj(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`); obj(n + 1, `<</Length ${draw.length}>>`, draw); obj(n + 2, `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>`, jpg) });
    const start = off, count = 3 + pgs.length * 3; put(`xref\n0 ${count}\n0000000000 65535 f \n${Array.from({ length: count - 1 }, (_, i) => String(xref[i + 1]).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${count}/Root 1 0 R>>\nstartxref\n${start}\n%%EOF`);
    return new Blob(parts);
  }
  return { pages, make };
})();
let pending = null;
const preview = (name, html, land) => run(async () => {
  let pgs; try { pgs = await PDF.pages(html, land) } catch (e) { console.error(e); throw fail('สร้างตัวอย่างในเบราว์เซอร์นี้ไม่ได้ ลองเปิดด้วย Chrome หรือ Edge') }
  pending = { name, pgs };
  const d = $('#pv'); d.innerHTML = `<div class="row"><h2>ตัวอย่างก่อนพิมพ์ (${pgs.length} หน้า)</h2>${downloads ? '<button class="go" data-a="pdfsave">บันทึก PDF</button>' : ''}<button data-a="pdfclose">ปิด</button></div><p class="mut">บันทึกแล้วเปิดไฟล์ PDF และกดพิมพ์จากโปรแกรมอ่านไฟล์</p>${pgs.map((p, i) => `<img src="${p.url}" alt="หน้า ${i + 1}">`).join('')}`; d.showModal();
});

// พิมพ์หน้ารายการ / รายงาน: คัดลอกเนื้อหาบนจอโดยตัดปุ่มและช่องกรอกออก
const pageTitle = () => ($('#main h1')?.textContent || 'report').trim();
function reportHtml() {
  const c = $('#main').cloneNode(true);
  const vals = [...$('#main').querySelectorAll('input,select')].filter(e => !['search', 'file', 'checkbox'].includes(e.type) && e.value).map(e => [e.closest('label')?.firstChild?.textContent?.trim(), e.type === 'date' ? thDate(e.value) : e.tagName === 'SELECT' ? e.selectedOptions[0]?.textContent : e.value]).filter(x => x[0]);
  c.querySelectorAll('button,input,select,textarea,label,.tools,datalist').forEach(e => e.remove());
  c.querySelectorAll('details').forEach(e => e.open = true);
  c.querySelectorAll('a').forEach(a => a.replaceWith(a.textContent));
  c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  return `<div class="paper report">${logoImg()}<p><b>${esc(co().name)}</b></p>${vals.length ? `<p>${vals.map(([n, v]) => `${esc(n)}: ${esc(v)}`).join(' · ')}</p>` : ''}${c.innerHTML}</div>`;
}
function tableRows() {
  const rows = [[pageTitle()]];
  for (const el of $('#main').querySelectorAll('table,h2,.big>div')) {
    if (el.tagName === 'H2') rows.push([], [el.textContent.trim()]);
    else if (el.tagName === 'DIV') rows.push([el.firstChild.textContent.trim(), el.querySelector('b').textContent.trim()]);
    else for (const tr of el.rows) { const r = []; for (const td of tr.cells) { if (td.querySelector('button') && !td.querySelector('a')) continue; r.push(td.innerText.trim().replace(/\n/g, ' ').replace(/^-$/, '')); for (let i = 1; i < td.colSpan; i++) r.push('') } if (r.some(Boolean)) rows.push(r) }
  }
  return rows;
}
const saveXlsx = (name, rows) => save(`${name.replace(/[\\/:*?"<>|]+/g, ' ')} ${today()}.xlsx`, XL.make(rows.map(r => r.map(c => LANG.tr(c)))));

// ---------- นำเข้าจาก Excel ----------
const xdate = v => /^\d{5}(\.\d+)?$/.test(v) ? new Date(Math.round((+v - 25569)) * 864e5).toISOString().slice(0, 10) : Bank.date(v);
const xmoney = v => { const s = String(v).trim(); if (!s) return 0; const n = Number(s.replace(/,/g, '')); return Number.isFinite(n) && Math.abs(n) < 1e12 ? Math.round(n * 100) : null };
const put = (p, d) => db.doc(`${base()}/${p}`).set(d);
function master(kind, coll, list, head, sample, clean) {
  return { head, sample, async run(rows) {
    const out = [], seen = new Set();
    rows.forEach(([n, r]) => { try { const d = clean(r); const key = d.key; delete d.key; if (seen.has(key)) throw fail('ซ้ำในไฟล์'); seen.add(key); out.push(d) } catch (e) { throw fail(`แถว ${n}: ${e.userText || e.message}`) } });
    for (const d of out) await put(`${coll}/${newId()}`, d); return out.length;
  } };
}
const partnerImp = (coll, list, vendor) => master('p', coll, list, ['ชื่อ', 'เลขผู้เสียภาษี', 'สาขา', 'ที่อยู่', 'เครดิต (วัน)', ...(vendor ? ['ประเภท (53 หรือ 3)', 'กลุ่ม (พนักงาน หรือ เจ้าหนี้)'] : [])], [vendor ? 'บริษัท ตัวอย่าง จำกัด' : 'ร้านตัวอย่าง', '0105500000000', 'สำนักงานใหญ่', 'กรุงเทพฯ', '30', ...(vendor ? ['53'] : [])], r => {
  const v = { name: r[0] || '', taxId: r[1] || '', branch: r[2] || '', address: r[3] || '', days: r[4] || '30', tp: r[5] === '3' ? '3' : '53', kind: String(r[6] || '').trim() === 'พนักงาน' ? 'emp' : 'out' }, d = vendor ? cleanVen(v) : cleanCust(v); return { ...d, key: d.name + '|' + d.branch };
});
const IMPORTS = {
  customers: partnerImp('partners', () => S.pt), vendors: partnerImp('vendors', () => S.vd, true),
  products: master('i', 'items', () => S.it, ['รหัส', 'ชื่อสินค้า', 'หน่วย', 'ราคาขาย', 'ราคาซื้อ'], ['P001', 'สินค้าตัวอย่าง', 'ชิ้น', '100', '60'], r => { const d = cleanProd({ code: r[0] || '', name: r[1] || '', unit: r[2] || '', price: String(r[3] || ''), cost: String(r[4] || ''), cogs: K.COGS }); return { ...d, key: d.code } }),
  accounts: { head: ['รหัสบัญชี', 'ชื่อบัญชี', 'ประเภท (A L E R X)'], sample: ['1145', 'ลูกหนี้บัตรเครดิต', 'A'], async run(rows) {
    const add = {}; for (const [n, r] of rows) { const a = (r[0] || '').trim(), name = (r[1] || '').trim(), t = (r[2] || '').trim().toUpperCase(); if (!/^[0-9A-Za-z-]+$/.test(a) || !name || !/^[ALERX]$/.test(t)) throw fail(`แถว ${n}: ต้องมีรหัส ชื่อ และประเภท A L E R X`); if (S.coa[a] || add[a]) throw fail(`แถว ${n}: มีรหัส ${a} แล้ว`); add[a] = { n: name, t, on: true } }
    await db.doc(base() + '/setup/coa').update({ accounts: add }); return Object.keys(add).length } },
  // JV นำเข้าเป็นร่าง ให้ตรวจแล้วกด Post เอง
  journal: { head: ['ใบที่', 'วันที่', 'คำอธิบาย', 'รหัสบัญชี', 'เดบิต', 'เครดิต'], sample: ['1', today(), 'บันทึกค่าน้ำค่าไฟ', '6220', '1000', ''], sample2: ['1', today(), '', '1120', '', '1000'], async run(rows) {
    const g = new Map(); for (const [n, r] of rows) { const key = (r[0] || '').trim(), a = (r[3] || '').trim(), dr = xmoney(r[4] || ''), cr = xmoney(r[5] || ''); if (!key) throw fail(`แถว ${n}: ใส่เลขกลุ่มในช่อง "ใบที่"`); if (!S.coa[a]) throw fail(`แถว ${n}: ไม่พบบัญชี ${a}`); if (dr === null || cr === null || dr < 0 || cr < 0) throw fail(`แถว ${n}: จำนวนเงินไม่ถูกต้อง`); let j = g.get(key); if (!j) g.set(key, j = { date: xdate(r[1] || ''), book: 'JV', memo: (r[2] || '').trim(), lines: [], status: 'draft' }); j.lines.push({ a, d: '', dr, cr }) }
    for (const [key, j] of g) { const e = C.check(j, S.coa, co().lockedThrough); if (e.length) throw fail(`ใบที่ ${key}: ${e[0]}`) }
    for (const j of g.values()) await put('journals/' + newId(), j); return g.size } },
};
const readFile = async file => { const buf = await file.arrayBuffer(); if (/\.xlsx$/i.test(file.name)) return XL.read(buf); let t = new TextDecoder().decode(buf); if (t.includes('\ufffd')) t = new TextDecoder('windows-874').decode(buf); return t.split(/\r?\n/).map(l => l.split(l.includes('\t') ? '\t' : ',').map(c => c.replace(/^"|"$/g, ''))).filter(r => r.some(c => c.trim())) };
let impFile = null;
function importDialog(v) {
  const I = IMPORTS[v]; impFile = null;
  ask(`<h2>นำเข้าจาก Excel</h2><p>ใช้หัวคอลัมน์ตามแม่แบบ ระบบเพิ่มเฉพาะเมื่อทุกแถวถูกต้อง${v === 'journal' ? ' JV จะเข้าเป็นร่างให้ตรวจก่อน Post' : ''}</p>${downloads ? `<button type="button" data-a="tpl" data-v="${v}">บันทึกแม่แบบ Excel</button>` : ''}<label>ไฟล์ .xlsx หรือ .csv<input type="file" id="imp-f" accept=".xlsx,.csv" data-imp></label>`, 'นำเข้า', async () => {
    needSure(); if (!impFile) throw fail('เลือกไฟล์ก่อน'); const all = await readFile(impFile), at = all.findIndex(r => String(r[0] || '').trim() === I.head[0]); if (at < 0) throw fail(`ไม่พบหัวคอลัมน์ "${I.head[0]}" ใช้แม่แบบของหน้านี้`);
    const rows = all.slice(at + 1).map((r, i) => [at + i + 2, r.map(c => String(c).trim())]); if (!rows.length) throw fail('ไม่มีข้อมูลในไฟล์'); if (rows.length > 500) throw fail('นำเข้าได้ครั้งละไม่เกิน 500 แถว');
    toast(`นำเข้า ${await I.run(rows)} รายการแล้ว`) });
}

// ---------- แถบปุ่มของแต่ละหน้า ----------
const CSVKEY = { journal: 'journal', ledger: 'ledger', trial: 'trial', salesreport: 'salesreport', ar: 'ar', vat: 'vat', ap: 'ap', vatin: 'vatin', wht: 'wht', buyreport: 'buyreport', stock: 'stock', cost: 'cost', bank: 'bank', assets: 'assets' };
function toolbar() {
  const v = view(), m = $('#main'); if (v === 'home' || !co() || !S.js || m.querySelector('#sf,#pf,#ed,.paper,.tools')) return;
  const printable = m.querySelector('table,.big');
  m.insertAdjacentHTML('afterbegin', `<div class="tools row">${printable ? '<button data-a="pgprint">พิมพ์ / PDF</button>' : ''}${downloads && printable ? '<button data-a="pgxlsx">ส่งออก Excel</button>' : ''}${IMPORTS[v] ? '<button data-a="pgimp">นำเข้า Excel</button>' : ''}</div>`);
}

// ---------- หน้าแรก ----------
function home() {
  const t = today(), bal = f => -Buy.bal(S.js, Object.keys(S.coa).filter(f), '9999'), y = C.fyStart(t, co().startMonth) + '-01', inc = C.income(S.js, S.coa, y, C.monthEnd(t.slice(0, 7)));
  const ar = V.invoices(S.js).filter(x => x.bal > 0), ap = Y.bills(S.js).filter(x => x.bal > 0), sum = (xs, f) => xs.reduce((s, x) => s + f(x), 0), ym = t.slice(0, 7);
  const cost = Stock.valuation(S.js, S.sk, S.it).D.length, dp = Fa.due(S.fx, S.js, ym).length, rc = recList().length, wait = S.pu.filter(d => !d.no || d.state === 'wait').length, draft = S.js.filter(j => j.status === 'draft').length + drafts().length;
  const todo = [[ar.filter(x => x.due < t).length, 'ลูกหนี้เกินกำหนด', 'ar'], [ap.filter(x => x.due < t).length, 'เจ้าหนี้เกินกำหนด', 'ap'], [wait, 'เอกสารซื้อรออนุมัติ', 'buy'], [draft, 'ร่างที่ยังไม่ Post', 'journal'], [rc, 'รายการประจำถึงกำหนด', 'recurring'], [cost, 'ต้นทุนขายยังไม่ลงบัญชี', 'stock'], [dp, 'ค่าเสื่อมเดือนนี้ยังไม่ลง', 'dep']].filter(x => x[0]);
  return `${heroHtml()}${big([['เงินสดและเงินฝาก', sm(bal(a => /^11[1-3]/.test(a)))], ['ลูกหนี้ค้างรับ', sm(sum(ar, x => x.bal))], ['เจ้าหนี้ค้างจ่าย', sm(sum(ap, x => x.bal))], ['กำไร(ขาดทุน) ปีบัญชีนี้', sm(inc.net)]]).replace('class="big"', 'class="big stats"')}
  <h2 class="gap">งานที่รอทำ</h2>${todo.length ? `<div class="todo">${todo.map(([n, name, to]) => `<a href="#${to}"><b>${n}</b> ${name}</a>`).join('')}</div>` : '<p class="mut">ไม่มีงานค้าง</p>'}
  <h2 class="gap">เมนูลัด</h2><div class="tiles">${Object.entries(GROUPS).map(([g, o]) => `<section><h3>${g}</h3>${Object.entries(o).map(([k, n]) => `<a href="#${k}">${n}</a>`).join('')}</section>`).join('')}</div>`;
}

// ---------- โลโก้ ----------
const goodLogo = s => /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(s || '');
const logoImg = () => goodLogo(co()?.logo) ? `<img class="logo" src="${shownLogo()}" alt="">` : '';
// ตัดขอบว่างรอบโลโก้ (พื้นใสหรือพื้นขาวตามสีมุมบนซ้าย) เพื่อให้รูปเต็มกรอบ
function trimCanvas(img) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data, white = i => d[i] > 240 && d[i + 1] > 240 && d[i + 2] > 240, clear = d[3] < 10;
  if (!clear && !white(0)) return c;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const i = (y * c.width + x) * 4; if (d[i + 3] < 10 || (!clear && white(i))) continue; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) }
  if (x1 < 0) return c;
  const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1; out.getContext('2d').drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height); return out;
}
// โลโก้ที่อัปโหลดไว้ก่อนหน้านี้: ตัดขอบตอนแสดง โดยไม่แก้ข้อมูลที่เก็บไว้
const trims = new Map();
function shownLogo() {
  const raw = co().logo; if (trims.has(raw)) return trims.get(raw);
  trims.set(raw, raw); const img = new Image(); img.onload = () => { trims.set(raw, trimCanvas(img).toDataURL('image/png')); head(); draw(true) }; img.src = raw; return raw;
}
const logoUi = () => `<h2 class="gap">โลโก้บริษัท</h2><p class="mut">แสดงที่แถบหัว เอกสารทุกใบ และรายงานที่พิมพ์ ใช้ไฟล์ PNG หรือ JPG</p>${goodLogo(co().logo) ? `<p><img class="logo" src="${co().logo}" alt="โลโก้ปัจจุบัน"></p>` : ''}<div class="row"><label>เลือกรูปโลโก้<input type="file" accept="image/png,image/jpeg,image/webp" data-logo></label>${co().logo ? '<button data-a="logodel">ลบโลโก้</button>' : ''}</div>`;
async function setLogo(file) {
  let img; try { img = await createImageBitmap(file) } catch { throw fail('เปิดรูปนี้ไม่ได้') }
  img = trimCanvas(img.width > 2000 || img.height > 2000 ? await createImageBitmap(img, { resizeWidth: Math.round(img.width * 2000 / Math.max(img.width, img.height)), resizeQuality: 'high' }) : img);
  let url = ''; for (const [max, type] of [[360, 'image/png'], [240, 'image/png'], [240, 'image/jpeg']]) { const k = Math.min(1, max / img.width, max / 2 / img.height), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); const g = c.getContext('2d'); if (type === 'image/jpeg') { g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height) } g.drawImage(img, 0, 0, c.width, c.height); url = c.toDataURL(type, .85); if (url.length < 60000) break }
  await db.doc(base()).update({ logo: url }); toast('บันทึกโลโก้แล้ว');
}

Object.assign(A, {
  pgprint: () => preview(pageTitle(), reportHtml(), [...$('#main').querySelectorAll('table')].some(t => t.rows[0]?.cells.length > 6)),
  pgxlsx: () => { const k = CSVKEY[view()]; let rows; try { rows = k && !(view() === 'ar' && S.arc) && !(view() === 'ap' && S.apc) && !(view() === 'assets' && S.aid) && !(view() === 'stock' && S.pk) ? csv(k) : tableRows() } catch { rows = tableRows() } saveXlsx(pageTitle(), rows) },
  pgimp: () => importDialog(view()),
  tpl: e => { const I = IMPORTS[e.dataset.v]; save(`template-${e.dataset.v}.xlsx`, XL.make([I.head, I.sample, ...(I.sample2 ? [I.sample2] : [])])) },
  pdfsave: () => save(`${pending.name.replace(/[\\/:*?"<>|]+/g, ' ')}.pdf`, PDF.make(pending.pgs)),
  pdfclose: () => $('#pv').close(),
  logodel: () => run(() => db.doc(base()).update({ logo: '' })),
});
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset.imp !== undefined) impFile = t.files[0] || null;
  else if (t.dataset.logo !== undefined && t.files[0]) run(() => setLogo(t.files[0]));
});

// ---------- กู้คืนข้อมูลสำรอง: สร้างเป็นบริษัทใหม่เสมอ ไม่เขียนทับของเดิม ----------
const restoreUi = () => '<label class="filebtn">กู้คืนจากไฟล์สำรอง<input type="file" accept=".json,application/json" data-restore id="restore"></label>';
function readBackup(text) {
  const bad = () => fail('ไฟล์นี้ไม่ใช่ไฟล์สำรองของ Easy ERP หรือไฟล์เสียหาย');
  let b; try { b = JSON.parse(text) } catch { throw bad() }
  if (!b || typeof b.company?.name !== 'string' || !b.company.name.trim() || !b.accounts || typeof b.accounts !== 'object' || !Array.isArray(b.journals)) throw bad();
  for (const [, , n] of COLS) {
    if (b[n] != null && !Array.isArray(b[n])) throw bad();
    for (const d of b[n] || []) if (!d || typeof d.id !== 'string' || !/^[\w.:-]{1,120}$/.test(d.id) || /^\.+$/.test(d.id)) throw bad();
  }
  for (const j of b.journals) if (j.status === 'posted' && (!Array.isArray(j.lines) || j.lines.reduce((t, l) => t + l.dr - l.cr, 0) !== 0)) throw fail(`รายการ ${j.no || j.id} ในไฟล์ไม่ดุล จึงไม่กู้คืน`);
  return b;
}
async function restore(b) {
  const id = newId(), { id: _, ...c } = b.company, taken = n => S.companies.some(x => x.name === n);
  let name = c.name; for (let i = 1; taken(name); i++) name = `${c.name} (กู้คืน${i > 1 ? ' ' + i : ''})`;
  const todo = COLS.flatMap(([, col, n]) => (b[n] || []).map(({ id: did, ...d }) => [`companies/${id}/${col}/${did}`, d]));
  await rawDb.doc(`companies/${id}/setup/coa`).set({ accounts: b.accounts });
  for (const [i, [path, d]] of todo.entries()) { await rawDb.doc(path).set(d); if (i % 20 === 0) toast(`กำลังกู้คืน ${i + 1}/${todo.length}`) }
  // เขียนหัวบริษัทเป็นอย่างสุดท้าย ถ้าหยุดกลางคันจะไม่เห็นบริษัทที่ข้อมูลครึ่งๆ
  await rawDb.doc(`companies/${id}`).set({ ...c, name, logo: goodLogo(c.logo) ? c.logo : '' });
  S.cid = id; openCompany(); head(); location.hash = 'home'; toast(`กู้คืนแล้ว ${todo.length} รายการ`);
}
document.addEventListener('change', e => {
  const t = e.target; if (t.dataset.restore === undefined || !t.files[0]) return;
  const f = t.files[0]; t.value = '';
  run(async () => {
    if (f.size > 30e6) throw fail('ไฟล์ใหญ่เกินไป');
    const b = readBackup(await f.text());
    ask(`<h2>กู้คืนเป็นบริษัทใหม่</h2><p>${esc(b.company.name)}${b.savedAt ? ' · สำรองเมื่อ ' + thDate(String(b.savedAt).slice(0, 10)) : ''}</p><p>รายการบัญชี ${b.journals.length} · เอกสารขาย ${(b.sales || []).length} · เอกสารซื้อ ${(b.purchases || []).length} · ลูกค้า ${(b.partners || []).length} · ผู้ขาย ${(b.vendors || []).length}</p><p class="mut">ห้ามปิดหน้านี้จนกว่าจะเสร็จ</p>`, 'กู้คืน', () => restore(b));
  });
});
