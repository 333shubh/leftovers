// The one thing that runs on a server: a cupboard for houses people have sent.
// They're locked before they get here (see src/house.js), so all this ever holds is scrambled bytes.
//   POST /house      put one away, get back its name
//   GET  /house/name take one out
const MOST = 250000, DAYS = 400, LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
const name = () => { let s = ''; while (s.length < 8) for (const b of crypto.getRandomValues(new Uint8Array(12))) if (b < 224 && s.length < 8) s += LETTERS[b % 56]; return s; };
const say = (text, status) => new Response(text, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

export default {
  async fetch(req, env) {
    const u = new URL(req.url); if (u.pathname !== '/house' && !u.pathname.startsWith('/house/')) return env.ASSETS.fetch(req);
    if (!env.HOUSES) return say('No cupboard here yet.', 503);
    try {
      if (u.pathname === '/house') {
        if (req.method !== 'POST') return say('Only for putting houses away.', 405); if (req.headers.get('origin') !== u.origin) return say('Only from the house itself.', 403);
        if (+req.headers.get('content-length') > MOST) return say('Too big.', 413); const b = await req.arrayBuffer(); if (b.byteLength > MOST) return say('Too big.', 413); if (b.byteLength < 40) return say('Empty.', 400);
        const id = name(); await env.HOUSES.put(id, b, { expirationTtl: DAYS * 86400 }); return say(id, 201);
      }
      const id = u.pathname.slice(7); if (req.method !== 'GET') return say('Only for looking.', 405); const b = /^[A-Za-z0-9]{8}$/.test(id) ? await env.HOUSES.get(id, 'arrayBuffer') : null; if (!b) return say('Nobody left anything here.', 404);
      return new Response(b, { headers: { 'content-type': 'application/octet-stream', 'cache-control': 'private, max-age=3600', 'x-content-type-options': 'nosniff' } });
    } catch { return say('The cupboard is stuck. Try again later.', 503); }
  },
};
