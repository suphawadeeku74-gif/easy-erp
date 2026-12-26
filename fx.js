// ลูกเล่นหน้าจอ: แถบต้อนรับ ปุ่มทำรายการด่วน ตัวเลขนับขึ้น และการเลื่อนเข้าของเนื้อหา
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function heroHtml() {
  const h = new Date().getHours(), hi = h < 12 ? 'สวัสดีตอนเช้า' : h < 17 ? 'สวัสดีตอนบ่าย' : 'สวัสดีตอนเย็น';
  const q = (to, a, label, t = '') => `<button data-a="quick" data-to="${to}" data-do="${a}" data-t="${t}">${label}</button>`;
  const logo = goodLogo(co().logo) ? `<img class="wlogo" src="${shownLogo()}" alt="">` : '';
  return `<div class="welcome${logo ? ' haslogo' : ''}"><div><p class="hi">${hi}</p><h1>หน้าแรก</h1><p class="who">${esc(co().name)} · <span>${thDate(today())}</span></p></div>
  <div class="quick">${q('sales', 'newiv', 'เพิ่มใบแจ้งหนี้')}${q('sales', 'newqt', 'เพิ่มใบเสนอราคา')}${q('buy', 'bnew', 'เพิ่ม Other Invoice', 'OI')}${q('pettycash', 'pcspend', 'เบิกเงินสดย่อย')}</div>${logo}</div>`;
}
function countUp() {
  if (calm()) return;
  for (const el of document.querySelectorAll('.stats b')) {
    const node = el.firstChild, end = node?.nodeValue; if (!end || !/^\d[\d,]*\.\d\d$/.test(end)) continue;
    const n = +end.replace(/,/g, ''), t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 700); node.nodeValue = k < 1 ? (n * (1 - (1 - k) ** 3)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : end; if (k < 1 && node.isConnected) requestAnimationFrame(step) };
    requestAnimationFrame(step);
  }
}
// เล่นแอนิเมชันเฉพาะตอนเปลี่ยนหน้า ไม่เล่นซ้ำเมื่อข้อมูลอัปเดต
let fxView = null, fxTimer;
function fx() {
  const m = $('#main'); if (!co() || !S.js || view() === fxView) return; fxView = view();
  m.classList.remove('enter'); void m.offsetWidth; m.classList.add('enter'); clearTimeout(fxTimer); fxTimer = setTimeout(() => m.classList.remove('enter'), 1100);
  if (fxView === 'home') countUp();
}
A.quick = e => {
  if (S.sd?.touched || S.pd?.touched) return toast('บันทึกหรือปิดเอกสารที่ค้างอยู่ก่อน');
  const { to, do: act, t } = e.dataset;
  addEventListener('hashchange', () => A[act]({ dataset: { t } }), { once: true }); location.hash = to;
};
