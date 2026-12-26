// Short links. The house is locked here, on this device, and only the locked version is put away.
// The link is its name and its key: #nameNAMEkeykeykeykeykeyk. Nothing after the # is ever sent to a server,
// so whoever runs the cupboard can't open anything in it.
const LINK = /^#([A-Za-z0-9]{8})([A-Za-z0-9_-]{16})$/;
const word = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_'), bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
// Every house gets a brand new key, used once, so the counter can start from nothing.
const NONCE = { name: 'AES-GCM', iv: new Uint8Array(12) }, lock = async k => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new Uint8Array([...new TextEncoder().encode('leftovers'), ...k])), 'AES-GCM', false, ['encrypt', 'decrypt']);
export const isShort = hash => LINK.test(hash);
export async function putAway(b) {
  const k = crypto.getRandomValues(new Uint8Array(12)), r = await fetch('/house', { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: await crypto.subtle.encrypt(NONCE, await lock(k), b), signal: AbortSignal.timeout(9000) });
  const link = '#' + (r.status === 201 ? await r.text() : '') + word(k); if (!LINK.test(link)) throw Error('not saved'); return link;
}
export async function takeOut(hash) {
  const [, id, k] = LINK.exec(hash), r = await fetch('/house/' + id, { signal: AbortSignal.timeout(15000) }); if (r.status === 404) throw Error('gone'); if (!r.ok) throw Error('stuck');
  return new Uint8Array(await crypto.subtle.decrypt(NONCE, await lock(bytes(k)), await r.arrayBuffer()));
}
