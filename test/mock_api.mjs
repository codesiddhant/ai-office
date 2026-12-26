// A stand-in for the Claude API, for tests only: it answers every message with two short sentences that name the agent it was asked as. No account, no cost.
import http from 'node:http';
const seen = [];
http.createServer((q, r) => { let s = ''; q.on('data', (c) => { s += c; }); q.on('end', async () => {
  if (q.url.startsWith('/__seen')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify(seen)); }
  if (!q.url.startsWith('/v1/messages') || q.url.includes('count_tokens')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(q.url.includes('count_tokens') ? '{"input_tokens":10}' : '{}'); }
  const b = JSON.parse(s || '{}'), sys = JSON.stringify(b.system || ''), last = [...(b.messages || [])].reverse().find((m) => m.role === 'user'), text = typeof last?.content === 'string' ? last.content : (last?.content || []).filter((c) => c.type === 'text').map((c) => c.text).pop() || '';
  const who = /short 3D films/.test(sys) ? 'movie-maker' : /posting calendar/.test(sys) ? 'publisher' : /comments and direct messages/.test(sys) ? 'dm-desk' : /client work/.test(sys) ? 'client-desk' : 'somebody else'; seen.push({ who, turns: b.messages?.length, stream: b.stream, model: b.model, text: text.slice(0, 120) });
  const say = `Good morning, this is ${who}. You said: ${text.replace(/\s+/g, ' ').slice(0, 60)}. **Everything** is ready.`; const id = 'msg_test' + seen.length;
  if (!b.stream) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ id, type: 'message', role: 'assistant', model: b.model, content: [{ type: 'text', text: say }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 10, output_tokens: 20 } })); }
  r.writeHead(200, { 'content-type': 'text/event-stream' }); const ev = (t, o) => r.write(`event: ${t}\ndata: ${JSON.stringify({ type: t, ...o })}\n\n`);
  ev('message_start', { message: { id, type: 'message', role: 'assistant', model: b.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } }); ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
  for (const w of say.match(/\S+\s*/g)) { ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: w } }); await new Promise((k) => setTimeout(k, 40)); }
  ev('content_block_stop', { index: 0 }); ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 20 } }); ev('message_stop', {}); r.end();
}); }).listen(Number(process.env.MOCK_PORT || 8899), '127.0.0.1', () => console.log('mock ready'));
