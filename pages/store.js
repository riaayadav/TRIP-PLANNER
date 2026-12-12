// A local visitor sandbox. Profiles are for exploring roles, not an authentication boundary.
function localStudio(name, initial, handle) {
  const sessionKey = name + '-profile';
  const connection = new Promise((resolve, reject) => {
    const open = indexedDB.open(name, 1);
    open.onupgradeneeded = () => open.result.createObjectStore('demo');
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  async function store(value) {
    const db = await connection;
    return new Promise((resolve, reject) => {
      const tx = db.transaction('demo', value ? 'readwrite' : 'readonly');
      const table = tx.objectStore('demo');
      const op = value ? table.put(value, 1) : table.get(1);
      tx.oncomplete = () => resolve(op.result);
      tx.onabort = () => reject(Error('Browser storage unavailable or full.'));
    });
  }
  async function hash(secret, salt) {
    const bytes = (s) => new TextEncoder().encode(s);
    const key = await crypto.subtle.importKey('raw', bytes(secret), 'PBKDF2', false, [
      'deriveBits',
    ]);
    return String(
      new Uint8Array(
        await crypto.subtle.deriveBits(
          {
            name: 'PBKDF2',
            salt: bytes(salt),
            iterations: 180000,
            hash: 'SHA-256',
          },
          key,
          256,
        ),
      ),
    );
  }
  async function request(path, body = {}) {
    const data = (await store()) || structuredClone(initial);
    const user = data.users.find(
      (u) => u.id === Number(sessionStorage.getItem(sessionKey)) && u.active,
    );
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const email = body.email?.trim().toLowerCase();
    const account = data.users.find((u) => u.email === email);
    const check = (ok, msg) => {
      if (!ok) throw Error(msg);
    };
    const profile = (u) =>
      u && { id: u.id, name: u.name, email: u.email, role: u.role, active: u.active };
    const valid = async (u, p) => (u.salt ? u.digest === (await hash(p, u.salt)) : p === u.demo);
    async function setPassword(u, p) {
      check(p?.length >= 8, 'Use at least eight characters.');
      u.salt = crypto.randomUUID();
      u.digest = await hash(p, u.salt);
      delete u.demo;
    }
    if (path === 'session') return { user: profile(user) || null, csrf: 'demo' };
    if (path === 'logout') {
      sessionStorage.removeItem(sessionKey);
      return {};
    }
    if (path === 'login' || path === 'register') {
      let target = account;
      if (path === 'register') {
        check(data.settings?.registration_enabled !== 'false', 'Registration is closed.');
        check(!account && email && body.name.trim(), 'Enter a name and an unused demo email.');
        target = {
          id: ++data.next,
          name: body.name.trim(),
          email,
          active: true,
          role: 'CLIENT',
          created_at: now,
        };
        await setPassword(target, body.password);
        data.users.push(target);
        await store(data);
      } else
        check(
          target?.active && (await valid(target, body.password)),
          'Check your demo credentials or account status.',
        );
      sessionStorage.setItem(sessionKey, target.id);
      return { user: profile(target), csrf: 'demo' };
    }
    check(user, 'Sign in to continue.');
    if (path.startsWith('admin')) check(user.role === 'ADMIN', 'Admin access required.');
    let result;
    if (path === 'profile' || path === 'profile/save') {
      check(!account || account === user, 'That email is already in use.');
      Object.assign(user, { name: body.name.trim(), email: email || user.email });
    } else if (path === 'password' || path === 'profile/password') {
      check(await valid(user, body.current_password), 'Check your current password.');
      await setPassword(user, body.new_password || body.password);
      if (path === 'password') sessionStorage.removeItem(sessionKey);
    } else {
      result = await handle(data, path, body, profile(user), { now, check, profile });
      if (result?.read) return result.read;
    }
    await store(data);
    return result || {};
  }
  document.addEventListener('click', async (event) => {
    if (!event.target.closest('[data-reset-demo]')) return;
    if (
      !confirm(
        'Delete all profiles, photos and changes in this browser demo and restore sample data?',
      )
    )
      return;
    await navigator.locks.request(name, () => store(structuredClone(initial)));
    sessionStorage.removeItem(sessionKey);
    location.reload();
  });
  return (path, body) => navigator.locks.request(name, () => request(path, body));
}
