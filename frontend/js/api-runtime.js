/*
  Server runtime: gives the app the same small database interface, but backed by the Ledgerly server
  (cookie session + /api/data). It only activates when window.LEDGERLY_API is set (see config.js).
*/
(function () {
  const API = window.LEDGERLY_API;
  if (!API || window.LedgerlyRuntime) return;
  const call = async (path, method, body) => {
    const r = await fetch(API + path, { method, credentials: "include", headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    let d = null; try { d = await r.json(); } catch (e) {}
    if (!r.ok) { const e = new Error((d && d.error) || "Request failed"); e.status = r.status; throw e; }
    return d;
  };
  const subs = new Set();
  let docs = [], busy = false, again = false, timer = null;
  const snap = () => ({ docs: docs.map(x => ({ id: x.id, exists: true, data: () => Object.freeze(JSON.parse(JSON.stringify(x.data))) })) });
  async function refresh() {
    if (busy) { again = true; return; }
    busy = true;
    try {
      do {
        again = false;
        const r = await call("/api/data", "GET");
        docs = r.docs;
        subs.forEach(subscription => subscription.onSnapshot(snap()));
      } while (again);
    } catch (e) {
      console.error("Ledgerly data sync failed:", e);
      subs.forEach(subscription => {
        if (subscription.onError) subscription.onError(e);
      });
    } finally {
      busy = false;
    }
  }
  const poll = () => { if (!timer) timer = setInterval(() => { if (!document.hidden && subs.size) refresh(); }, 5000); };
  const collection = () => ({
    doc: id => ({
      get: async () => { const r = await call("/api/data/" + id, "GET"); return { id, exists: !!r.exists, data: () => r.exists ? Object.freeze(r.data) : undefined }; },
      set: async d => { await call("/api/data/" + id, "PUT", d); await refresh(); },
      delete: async () => { await call("/api/data/" + id, "DELETE"); await refresh(); }
    }),
    get: async () => { const r = await call("/api/data", "GET"); docs = r.docs; return snap(); },
    onSnapshot: (cb, onError) => {
      const subscription = { onSnapshot: cb, onError };
      subs.add(subscription);
      poll();
      refresh();
      return () => subs.delete(subscription);
    }
  });
  window.LedgerlyRuntime = { use: async n => n === "db" ? { collection } : n === "user" ? { id: async () => null, profiles: async () => ({}) } : null };
})();
