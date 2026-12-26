// ผู้ใช้ของ Easy ERP: เข้าสู่ระบบ ออกจากระบบ และจัดการผู้ใช้
// ใช้ระบุตัวคนทำงานในหน้านี้ สิทธิ์เข้าถึงข้อมูลจริงกำหนดด้วยการแชร์บน claude.ai
let memUid = null;
const session = {
  get: () => { try { return sessionStorage.getItem('erp-uid') } catch { return memUid } },
  set: v => { memUid = v; try { v ? sessionStorage.setItem('erp-uid', v) : sessionStorage.removeItem('erp-uid') } catch {} },
};
const me = () => S.users?.find(u => u.id === session.get() && u.active !== false);
const isAdmin = () => me()?.role === 'admin';
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
async function hashPw(pw, salt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, k, 256));
}
async function password(pw, again) {
  if (pw.length < 6) throw fail('รหัสผ่านต้องยาวอย่างน้อย 6 ตัวอักษร');
  if (pw !== again) throw fail('รหัสผ่านสองช่องไม่ตรงกัน');
  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  return { salt, hash: await hashPw(pw, salt) };
}
function username(v, id) {
  const n = v.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,30}$/.test(n)) throw fail('ชื่อผู้ใช้ใช้ a-z 0-9 . _ - ยาว 3 ถึง 30 ตัว');
  if (S.users.some(u => u.username === n && u.id !== id)) throw fail('มีชื่อผู้ใช้นี้แล้ว');
  return n;
}
const pwFields = (req = 'required') => `<label>รหัสผ่าน<input type="password" name="pw" ${req} autocomplete="new-password"></label><label>พิมพ์รหัสผ่านอีกครั้ง<input type="password" name="pw2" ${req} autocomplete="new-password"></label>`;

function loginHtml() {
  if (!S.users) return '<p class="mut">กำลังเปิดข้อมูล…</p>';
  const first = !S.users.length;
  return `<form id="login" class="login" data-first="${first ? 1 : ''}"><h1>${first ? 'ตั้งผู้ดูแลระบบคนแรก' : 'เข้าสู่ระบบ'}</h1>
  ${first ? '<p class="mut">ตั้งรหัสผ่านใหม่สำหรับ Easy ERP โดยเฉพาะ อย่าใช้รหัสเดียวกับอีเมลหรือธนาคาร</p><label>ชื่อที่แสดง<input name="name" required maxlength="60"></label>' : ''}
  <label>ชื่อผู้ใช้<input name="username" required autocomplete="username" autocapitalize="off"></label>
  ${first ? pwFields() : '<label>รหัสผ่าน<input type="password" name="pw" required autocomplete="current-password"></label>'}
  <p class="bad" id="lerr" role="alert"></p><button class="go" type="submit">${first ? 'สร้างและเข้าสู่ระบบ' : 'เข้าสู่ระบบ'}</button></form>`;
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'login') return;
  e.preventDefault(); const f = e.target, v = Object.fromEntries(new FormData(f));
  run(async () => {
    try {
      if (f.dataset.first) {
        const u = { username: username(v.username), name: v.name.trim() || v.username, role: 'admin', active: true, ...await password(v.pw, v.pw2) }, id = newId();
        await db.doc('users/' + id).set(u); if (!S.users.some(x => x.id === id)) S.users.push({ ...u, id }); session.set(id);
      } else {
        const u = S.users.find(x => x.username === v.username.trim().toLowerCase() && x.active !== false);
        if (!u || await hashPw(v.pw, u.salt) !== u.hash) throw fail('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
        session.set(u.id);
      }
      head(); draw();
    } catch (x) { if (!x.userText) throw x; $('#lerr').textContent = x.userText }
  });
});

function watchUsers() {
  db.collection('users').onSnapshot(s => {
    if (s.metadata.fromCache && !s.docs.length) return;
    S.users = s.docs.map(d => ({ ...d.data(), id: d.id })).sort((a, b) => a.username.localeCompare(b.username));
    head(); draw(true);
  }, dead);
}
// แสดงหรือซ่อนเมนูตามสถานะการเข้าสู่ระบบ
function authUi() {
  const u = me(); document.body.classList.toggle('locked', !u);
  // กล่องผู้ใช้ท้ายเมนูข้าง
  $('#userbox')?.remove();
  if (u) $('#nav').insertAdjacentHTML('beforeend', `<div id="userbox"><span class="av" aria-hidden="true">${esc([...u.name][0].toUpperCase())}</span><span class="nm"><b id="who" title="${esc(u.name)}">${esc(u.name)}</b><small>${ROLE[u.role]}</small></span><button id="outbtn" type="button" data-a="logout">ออกจากระบบ</button></div>`);
  return !!u;
}

VIEWS.users = GROUPS['ตั้งค่า'].users = 'ผู้ใช้';
const ROLE = { admin: 'ผู้ดูแลระบบ', user: 'ผู้ใช้งาน' };
function users() {
  const mine = me(), list = isAdmin() ? S.users : [mine];
  return `<div class="row"><h1>ผู้ใช้</h1><button data-a="mypw">เปลี่ยนรหัสผ่านของฉัน</button>${isAdmin() ? '<button class="go" data-a="newuser">เพิ่มผู้ใช้</button>' : ''}</div>
  <div class="scroll gap"><table><thead><tr><th>ชื่อผู้ใช้<th>ชื่อที่แสดง<th>สิทธิ์<th>สถานะ<th></tr></thead><tbody>${list.map(u => `<tr><td>${esc(u.username)}<td>${esc(u.name)}<td>${ROLE[u.role]}<td>${u.active === false ? 'ปิดใช้งาน' : 'ใช้งาน'}<td>${isAdmin() ? `<button data-a="edituser" data-id="${esc(u.id)}">แก้ไข</button>` : ''}</tr>`).join('')}</tbody></table></div>`;
}
const userFields = u => `<label>ชื่อผู้ใช้<input name="username" required value="${esc(u.username)}" autocapitalize="off" autocomplete="off"></label><label>ชื่อที่แสดง<input name="name" required maxlength="60" value="${esc(u.name)}"></label>
  <label>สิทธิ์<select name="role">${Object.entries(ROLE).map(([k, n]) => `<option value="${k}"${u.role === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>`;
Object.assign(A, {
  logout: () => {
    if (S.sd?.touched || S.pd?.touched || S.ed && $('#ed')) return toast('บันทึกหรือปิดเอกสารที่ค้างอยู่ก่อน');
    session.set(null); S.sd = S.pd = S.ed = S.doc = S.bd = S.open = null; $('#dlg').close(); $('#pv').close(); location.hash = 'home'; head(); draw();
  },
  newuser: () => isAdmin() && ask(`<h2>เพิ่มผู้ใช้</h2>${userFields({ role: 'user' })}${pwFields()}`, 'บันทึก', async v => {
    await db.doc('users/' + newId()).set({ username: username(v.username), name: v.name.trim(), role: v.role, active: true, ...await password(v.pw, v.pw2) });
  }),
  edituser: e => {
    const u = S.users.find(x => x.id === e.dataset.id); if (!u || !isAdmin()) return;
    ask(`<h2>แก้ไขผู้ใช้</h2>${userFields(u)}<label>สถานะ<select name="active"><option value="1">ใช้งาน</option><option value=""${u.active === false ? ' selected' : ''}>ปิดใช้งาน</option></select></label><p class="mut">เว้นรหัสผ่านว่างไว้ถ้าไม่ต้องการเปลี่ยน</p>${pwFields('')}`, 'บันทึก', async v => {
      const next = { username: username(v.username, u.id), name: v.name.trim(), role: v.role, active: !!v.active, ...(v.pw || v.pw2 ? await password(v.pw, v.pw2) : {}) };
      if (!S.users.some(x => { const y = x.id === u.id ? { ...x, ...next } : x; return y.role === 'admin' && y.active !== false })) throw fail('ต้องมีผู้ดูแลระบบที่ใช้งานได้อย่างน้อย 1 คน');
      await db.doc('users/' + u.id).update(next);
    });
  },
  mypw: () => ask(`<h2>เปลี่ยนรหัสผ่านของฉัน</h2><label>รหัสผ่านเดิม<input type="password" name="old" required autocomplete="current-password"></label>${pwFields()}`, 'บันทึก', async v => {
    const u = me(); if (await hashPw(v.old, u.salt) !== u.hash) throw fail('รหัสผ่านเดิมไม่ถูกต้อง');
    await db.doc('users/' + u.id).update(await password(v.pw, v.pw2)); toast('เปลี่ยนรหัสผ่านแล้ว');
  }),
});
