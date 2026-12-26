// node test/check.mjs PORT KEY : asks the running office a few things and checks the answers (with test/mock_api.mjs behind it)
const [,, P, K] = process.argv, B = `http://127.0.0.1:${P}`; let bad = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'BAD ', n, x); if (!v) bad++; };
const H = { 'x-office-key': K, 'content-type': 'application/json' }, say = async (agent, text) => { const t0 = Date.now(), r = await fetch(B + '/api/say', { method: 'POST', headers: H, body: JSON.stringify({ agent, text }) }); if (!r.ok) return { code: r.status }; let first = 0, s = ''; for await (const c of r.body.pipeThrough(new TextDecoderStream())) { first ||= Date.now() - t0; s += c; } const L = s.trim().split('\n').map((l) => JSON.parse(l)); return { code: 200, first, text: L.filter((m) => m.t === 'text').map((m) => m.d).join(''), end: L.at(-1) }; };
let r = await fetch(B + '/api/team'); ok('no key, no answer', r.status === 403);
r = await fetch(B + '/api/team', { headers: { ...H, 'x-office-key': 'x'.repeat(24) } }); ok('wrong key, no answer', r.status === 403);
r = await (await fetch(B + '/api/team', { headers: H })).json(); ok('the team', r.team.map((a) => a.title).join() === 'Bruno,Charlie,Rocky,Max', r.team.map((a) => a.title).join());
r = await say('movie-maker', 'Hello Bruno, one.'); ok('first answer', /movie-maker/.test(r.text) && !r.end.error, `${r.first} ms: ${r.text}`);
r = await say('movie-maker', 'And two.'); ok('second answer, same desk', /And two/.test(r.text), `${r.first} ms`);
r = await Promise.all(['publisher', 'dm-desk', 'client-desk'].map((a) => say(a, 'Team, report.'))); ok('three at the same time', r.every((x, i) => x.text?.includes(['publisher', 'dm-desk', 'client-desk'][i])), r.map((x) => x.first).join(', ') + ' ms');
const long = say('movie-maker', 'This one is stopped.'); await new Promise((k) => setTimeout(k, 330)); await fetch(B + '/api/stop', { method: 'POST', headers: H, body: '{"agent":"movie-maker"}' }); r = await long; ok('stop ends it', r.code === 200, JSON.stringify(r.end));
r = await say('movie-maker', 'Do you remember?'); ok('goes on after a stop', /remember/.test(r.text || ''), `${r.first} ms ${r.text || JSON.stringify(r)}`);
r = await say('nobody-here', 'x'); ok('unknown agent', r.code === 404); r = await say('../../x', 'x'); ok('strange name', r.code === 404); r = await say('movie-maker', '   '); ok('nothing said', r.code === 400);
r = await fetch(B + '/..%2f..%2fserver.mjs'); ok('no other files', r.status === 404); r = await fetch(B + '/'); ok('the page', r.status === 200 && /script-src|default-src 'self'/.test(r.headers.get('content-security-policy')));
const http = await import('node:http'); const code = await new Promise((k) => http.request({ host: '127.0.0.1', port: P, path: '/api/team', headers: { host: 'evil.example', 'x-office-key': K } }, (x) => { x.resume(); k(x.statusCode); }).end()); ok('another host name is refused', code === 403);
console.log(bad ? `${bad} BAD` : 'ALL OK'); process.exit(bad ? 1 : 0);
