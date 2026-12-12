// Saving to the advisor's account. The app sits behind the Claude sign-in, so "logging in" is
// signing in there; each advisor's profile and clients live in their own private space
// (data/users/<id>/...), which no one else can read, not even the app's owner.
//   data/users/<id>/profile             one document: the advisor's profile
//   data/users/<id>/lists/clients/<cid> one document per client
// When the page runs outside claude.ai (or signed out), connect() returns null and the app falls
// back to this browser's storage.

let db = null;
let uid = null;
let user = null;

const withTimeout = (p, ms) => Promise.race([p, new Promise((resolve) => setTimeout(() => resolve(null), ms))]);

/** Connect to the signed-in account. Resolves to { name } or null when unavailable. */
export async function connect() {
  if (!window.claude || typeof window.claude.use !== 'function') return null;
  try {
    const [d, u] = await withTimeout(Promise.all([window.claude.use('db'), window.claude.use('user')]), 15000) ?? [];
    if (!d || !u) return null;
    const id = await withTimeout(u.id(), 10000);
    if (!id) return null;
    db = d; user = u; uid = id;
    let name = '';
    try { name = (await withTimeout(u.me(), 5000))?.name || ''; } catch { /* no name: fine */ }
    return { name };
  } catch {
    return null;
  }
}

export const connected = () => !!db;
const profileDoc = () => db.doc(`data/users/${uid}/profile`);
const clientsCol = () => db.collection(`data/users/${uid}/lists/clients`);

/** The advisor's profile, or null if they haven't made one. Throws if it can't be read. */
export async function getProfile() {
  const snap = await profileDoc().get();
  return snap.exists ? { ...snap.data() } : null;
}
export const saveProfile = (p) => profileDoc().set(p);

/** All of the advisor's clients. `fresh` is false when the answer came from the offline cache. */
export async function listClients() {
  const snap = await clientsCol().get();
  return { clients: snap.docs.map((d) => ({ ...d.data(), id: d.id })), fresh: !snap.metadata?.fromCache };
}

// One write at a time per client; a newer edit made while writing is sent right after.
const queue = new Map(); // id -> latest client data waiting
const busy = new Set();
let onStatus = () => {};
export const onSaveStatus = (fn) => (onStatus = fn);
const pending = () => queue.size + busy.size;

export function saveClient(c) {
  queue.set(c.id, JSON.parse(JSON.stringify(c)));
  onStatus('saving');
  flush(c.id);
}
async function flush(id) {
  if (busy.has(id) || !queue.has(id)) return;
  const data = queue.get(id);
  queue.delete(id);
  busy.add(id);
  try {
    const { id: _drop, ...rest } = data;
    await clientsCol().doc(id).set(rest);
  } catch {
    onStatus('error');
  } finally {
    busy.delete(id);
    if (queue.has(id)) flush(id);
    else if (!pending()) onStatus('saved');
  }
}
export async function deleteClient(id) {
  queue.delete(id);
  await clientsCol().doc(id).delete();
}
