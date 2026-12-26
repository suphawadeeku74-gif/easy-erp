// ใช้แทนฐานข้อมูลของ claude.ai เมื่อรันบน GitHub Pages: เก็บข้อมูลใน localStorage ของเบราว์เซอร์นี้
(() => {
  const P = 'erpdb:', subs = new Set(), leases = new Map();
  const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const err = (code, message) => Object.assign(new Error(message), { code });
  const meta = { fromCache: false, hasPendingWrites: false };
  const read = p => { const s = localStorage.getItem(P + p); return s === null ? undefined : JSON.parse(s) };
  const write = (p, d) => {
    try { localStorage.setItem(P + p, JSON.stringify(d)) } catch { throw err('quota_exceeded', 'storage full') }
    emit(p);
  };
  const docSnap = p => { const d = read(p); return { id: p.split('/').pop(), exists: d !== undefined, data: () => clone(d), metadata: meta } };
  const colSnap = c => {
    const ids = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith(P + c + '/') && !k.slice(P.length + c.length + 1).includes('/')) ids.push(k.slice(P.length));
    }
    const docs = ids.sort().map(docSnap);
    return { docs, size: docs.length, empty: !docs.length, metadata: meta };
  };
  const fire = s => {
    if (s.queued) return; s.queued = true;
    setTimeout(() => { s.queued = false; if (!subs.has(s)) return; try { s.next(s.snap()) } catch (e) { console.error(e) } });
  };
  const emit = p => subs.forEach(s => { if (s.path === p || s.path === p.slice(0, p.lastIndexOf('/'))) fire(s) });
  const sub = (path, snap, next) => { const s = { path, snap, next }; subs.add(s); fire(s); return () => subs.delete(s) };
  const obj = v => v && typeof v === 'object' && !Array.isArray(v);
  const merge = (a, b) => { const o = { ...a }; for (const [k, v] of Object.entries(b)) o[k] = obj(v) && obj(o[k]) ? merge(o[k], v) : v; return o };
  const db = {
    collection: c => ({ get: async () => colSnap(c), onSnapshot: next => sub(c, () => colSnap(c), next) }),
    doc: p => ({
      get: async () => docSnap(p),
      set: async d => write(p, d),
      update: async d => { const old = read(p); if (old === undefined) throw err('invalid_argument', 'no document'); write(p, merge(old, clone(d))) },
      delete: async () => { localStorage.removeItem(P + p); emit(p) },
      acquire: async ({ holder, ttlMs = 30000 }) => {
        const l = leases.get(p);
        if (l && l.holder !== holder && l.until > Date.now()) return { acquired: false };
        leases.set(p, { holder, until: Date.now() + ttlMs }); return { acquired: true };
      },
      onSnapshot: next => sub(p, () => docSnap(p), next),
    }),
  };
  // อีกแท็บหนึ่งแก้ข้อมูล ให้หน้านี้อัปเดตตาม
  addEventListener('storage', e => { if (e.key === null) subs.forEach(fire); else if (e.key.startsWith(P)) emit(e.key.slice(P.length)) });
  const downloads = { save: async ({ filename, data }) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  } };
  window.claude = { use: async n => n === 'db' ? db : n === 'downloads' ? downloads : null };
})();
