/* Provides browser-local storage when the server adapter is not configured. */
(function () {
  if (window.LedgerlyRuntime) return;
  const KEY = "ledgerly_local_db";
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = d => localStorage.setItem(KEY, JSON.stringify(d));
  const subs = {};
  const clone = v => JSON.parse(JSON.stringify(v));
  const snapDoc = (id, data) => ({ id, exists: data !== undefined, data: () => data === undefined ? undefined : Object.freeze(clone(data)) });

  function collection(path) {
    const rows = () => load()[path] || {};
    const snapshot = () => ({ docs: Object.entries(rows()).map(([id, d]) => snapDoc(id, d)) });
    const notify = () => (subs[path] || []).forEach(cb => cb(snapshot()));
    return {
      doc(id) {
        return {
          get: async () => snapDoc(id, rows()[id]),
          set: async d => { const db = load(); db[path] = db[path] || {}; db[path][id] = clone(d); save(db); setTimeout(notify, 0); },
          delete: async () => { const db = load(); if (db[path]) delete db[path][id]; save(db); setTimeout(notify, 0); }
        };
      },
      onSnapshot(cb) {
        (subs[path] = subs[path] || []).push(cb);
        setTimeout(() => cb(snapshot()), 0);
        return () => { subs[path] = (subs[path] || []).filter(f => f !== cb); };
      }
    };
  }

  window.LedgerlyRuntime = {
    use: async name => {
      if (name === "db") return { collection };
      if (name === "user") return { id: async () => "local-user", profiles: async () => ({ "local-user": { name: "" } }) };
      return null;
    }
  };
})();
