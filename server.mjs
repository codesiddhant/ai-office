#!/usr/bin/env node
// AI Office: a voice call with your own Claude agents. (c) 2026 Siddhant Gour, see LICENSE.
// It runs on your computer only: a small page in your browser, this file, and the `claude` command that you already use.
// No package to install, no extra key. Start it with:  node server.mjs
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.AI_OFFICE_PORT || 4321);
const HOST = '127.0.0.1';                                    // never reachable from another computer
const WORK = path.resolve(process.env.AI_OFFICE_FOLDER || process.argv.slice(2).find((a) => !a.startsWith('--')) || path.join(os.homedir(), 'my-office'));      // the folder in which the agents work
const MAY_WRITE = process.argv.includes('--may-write');      // off: they read, plan and answer. On: they may also write files, only inside the office folder
const OPEN = process.argv.includes('--open-voice'), VPORT = PORT + 1, VKEY = crypto.randomBytes(18).toString('base64url');      // the open voice: Whisper hears, Kokoro speaks, both on this computer
const KEY = crypto.randomBytes(18).toString('base64url');    // new at every start; without it no other web page can talk to your agents
const HOME_AGENTS = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'agents');
const NAME = /^[a-z0-9][a-z0-9-]{0,63}$/i;

// ---------- who works here: the agent files in your home folder and in the office folder
function readAgents() {
  const found = new Map();
  for (const dir of [HOME_AGENTS, path.join(WORK, '.claude', 'agents')]) {
    let files = [];
    try { files = fs.readdirSync(dir).filter((f) => f.endsWith('.md')); } catch { continue; }
    for (const f of files) {
      const head = /^---\r?\n([\s\S]*?)\r?\n---/.exec(fs.readFileSync(path.join(dir, f), 'utf8'));
      if (!head) continue;
      const line = (k) => (new RegExp(`^${k}:[ \\t]*(.+)$`, 'm').exec(head[1]) || [])[1]?.trim().replace(/^["']|["']$/g, '') || '';
      const name = line('name');
      if (NAME.test(name)) found.set(name, { name, description: line('description') });
    }
  }
  let office = {};
  try { office = JSON.parse(fs.readFileSync(path.join(HERE, 'office.json'), 'utf8')); } catch { /* the page shows the plain names then */ }
  const order = Object.keys(office.team || {}), rank = (n) => (order.includes(n) ? order.indexOf(n) : 99);
  return [...found.values()].sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name)).map((a) => ({ ...a, ...(office.team?.[a.name] || {}) }));
}

// ---------- the claude command, on Mac, Linux and Windows
function claudeCommand() {
  if (process.env.AI_OFFICE_CLAUDE) return [process.env.AI_OFFICE_CLAUDE, []];
  if (process.platform !== 'win32') return ['claude', []];
  const dirs = [...(process.env.PATH || '').split(path.delimiter), path.join(os.homedir(), '.local', 'bin')];
  for (const d of dirs) if (d && fs.existsSync(path.join(d, 'claude.exe'))) return [path.join(d, 'claude.exe'), []];
  return ['cmd.exe', ['/d', '/s', '/c', 'claude.cmd']];      // installed with npm; only checked names and flags follow, your words go in through stdin
}

// ---------- one running Claude for each agent: it stays open during the call, so the second answer comes faster than the first
const desk = new Map();
function open(agent) {
  let d = desk.get(agent);
  if (d && !d.closed) return d;
  const [cmd, pre] = claudeCommand();
  const args = [...pre, '-p', '--agent', agent, '--input-format', 'stream-json', '--output-format', 'stream-json', '--include-partial-messages', '--verbose'];
  args.push('--permission-mode', MAY_WRITE ? 'acceptEdits' : 'dontAsk');      // dontAsk: whatever would need your yes is refused, also when your own settings are looser
  if (d?.session) args.push('--resume', d.session);          // after "stop" the talk goes on where it was
  const child = spawn(cmd, args, { cwd: WORK, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
  d = { child, session: d?.session || '', send: null, closed: false, rest: '', said: '', err: '' };
  desk.set(agent, d);
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (s) => { d.rest += s; let i; while ((i = d.rest.indexOf('\n')) >= 0) { const l = d.rest.slice(0, i).trim(); d.rest = d.rest.slice(i + 1); if (l) { try { heard(d, JSON.parse(l)); } catch { /* not a message */ } } } });
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (s) => { d.err = (d.err + s).slice(-1500); });
  child.on('error', (e) => { d.closed = true; d.send?.({ t: 'end', error: e.code === 'ENOENT' ? 'I cannot find the "claude" command. Install Claude Code first, then start the office again.' : e.message }); d.send = null; });
  child.on('close', () => { d.closed = true; d.send?.({ t: 'end', error: d.err.trim().split('\n').pop() || 'Claude stopped.' }); d.send = null; });
  return d;
}
function heard(d, m) {
  if (m.session_id) d.session = m.session_id;
  if (m.parent_tool_use_id) return;                          // a helper of the agent, not the agent itself
  if (m.type === 'stream_event' && m.event?.type === 'content_block_delta' && m.event.delta?.type === 'text_delta') { d.said += m.event.delta.text; d.send?.({ t: 'text', d: m.event.delta.text }); }
  else if (m.type === 'stream_event' && m.event?.type === 'content_block_start' && m.event.content_block?.type === 'tool_use') d.send?.({ t: 'tool', d: String(m.event.content_block.name || '') });
  else if (m.type === 'result') { const text = typeof m.result === 'string' ? m.result : ''; if (!d.said && text && !m.is_error) d.send?.({ t: 'text', d: text }); d.send?.({ t: 'end', error: m.is_error ? (text || m.subtype || 'error') : '' }); d.send = null; d.said = ''; }
}

// ---------- the open voice: voice/voice.py, started through uv (https://docs.astral.sh/uv), which brings Python and the packages by itself
let voice = null, voiceNote = 'starting';
function openVoice() {
  const extra = path.join(os.homedir(), '.local', 'bin'), env = { ...process.env, AI_OFFICE_VOICE_PORT: String(VPORT), AI_OFFICE_VOICE_KEY: VKEY, PYTHONUNBUFFERED: '1', PATH: `${process.env.PATH || ''}${path.delimiter}${extra}` };
  voice = spawn('uv', ['run', '--script', path.join(HERE, 'voice', 'voice.py')], { env, stdio: ['ignore', 'inherit', 'inherit'], windowsHide: true });
  voice.on('error', () => { voiceNote = 'uv is missing'; console.log('\n  The open voice needs uv. Mac:  curl -LsSf https://astral.sh/uv/install.sh | sh      Windows PowerShell:  powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"\n  Then open a new terminal window and start again.\n'); });
  voice.on('close', (c) => { voiceNote = voiceNote === 'uv is missing' ? voiceNote : `the open voice stopped (${c})`; voice = null; });
}
const askVoice = (p, o = {}) => fetch(`http://${HOST}:${VPORT}${p}`, { ...o, headers: { 'x-office-key': VKEY, ...(o.headers || {}) } });
const raw = (q, max) => new Promise((ok, no) => { const L = []; let n = 0; q.on('data', (c) => { n += c.length; if (n > max) { no(new Error('too long')); q.destroy(); } else L.push(c); }); q.on('end', () => ok(Buffer.concat(L))); });

// ---------- the page and a few small calls
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };
const body = (q) => new Promise((ok, no) => { let s = ''; q.setEncoding('utf8'); q.on('data', (c) => { s += c; if (s.length > 40000) { no(new Error('too long')); q.destroy(); } }); q.on('end', () => { try { ok(JSON.parse(s || '{}')); } catch (e) { no(e); } }); });
const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const server = http.createServer(async (q, r) => {
  const json = (code, o) => { r.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); r.end(JSON.stringify(o)); };
  if (![`${HOST}:${PORT}`, `localhost:${PORT}`].includes(q.headers.host || '')) return json(403, { error: 'only from this computer' });
  const u = new URL(q.url, `http://${HOST}:${PORT}`);
  if (u.pathname.startsWith('/api/')) {
    if (!same(String(q.headers['x-office-key'] || ''), KEY)) return json(403, { error: 'Open the address that stands in the terminal.' });
    try {
      if (q.method === 'GET' && u.pathname === '/api/team') return json(200, { team: readAgents(), folder: WORK });
      if (q.method === 'GET' && u.pathname === '/api/voice') { if (!OPEN) return json(200, { open: false }); try { return json(200, { open: true, ...(await (await askVoice('/')).json()) }); } catch { return json(200, { open: true, hear: false, speak: false, note: voiceNote }); } }
      if (q.method !== 'POST') return json(404, { error: 'not here' });
      if (u.pathname === '/api/hear') { const a = await askVoice('/hear', { method: 'POST', body: await raw(q, 2_000_000), headers: { 'x-language': /^[a-z]{2}$/.test(q.headers['x-language'] || '') ? q.headers['x-language'] : '' } }); return json(a.status, await a.json()); }
      if (u.pathname === '/api/speak') { const a = await askVoice('/speak', { method: 'POST', body: JSON.stringify(await body(q)) }); if (!a.ok) return json(a.status, await a.json()); r.writeHead(200, { 'content-type': 'audio/wav', 'cache-control': 'no-store' }); return r.end(Buffer.from(await a.arrayBuffer())); }
      const b = await body(q), agent = String(b.agent || '');
      if (!readAgents().some((a) => a.name === agent)) return json(404, { error: 'This agent does not work here.' });
      if (u.pathname === '/api/stop') { const d = desk.get(agent); if (d && !d.closed) d.child.kill(process.platform === 'win32' ? undefined : 'SIGINT'); return json(200, { ok: true }); }
      if (u.pathname === '/api/say') {
        const text = String(b.text || '').trim().slice(0, 8000);
        if (!text) return json(400, { error: 'nothing said' });
        const d = open(agent);
        if (d.send) return json(409, { error: 'still speaking' });
        r.writeHead(200, { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' });
        const mine = (o) => { if (!r.writableEnded) { r.write(JSON.stringify(o) + '\n'); if (o.t === 'end') r.end(); } };
        d.said = ''; d.send = mine;
        r.on('close', () => { if (d.send === mine) d.send = null; });
        d.child.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content: text } }) + '\n', () => {});
        return;
      }
      return json(404, { error: 'not here' });
    } catch (e) { return json(400, { error: e.message }); }
  }
  const f = path.normalize(path.join(HERE, 'public', u.pathname === '/' ? 'index.html' : decodeURIComponent(u.pathname)));
  if (!f.startsWith(path.join(HERE, 'public') + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end('not here'); }
  r.writeHead(200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'" });
  fs.createReadStream(f).pipe(r);
});
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `The office is open already (port ${PORT}). Close the other window, or set AI_OFFICE_PORT to another number.` : e.message); process.exit(1); });
fs.mkdirSync(WORK, { recursive: true });
if (OPEN) openVoice();
server.listen(PORT, HOST, () => {
  const url = `http://localhost:${PORT}/#${KEY}`, team = readAgents();
  console.log(`\n  AI Office is open.\n\n  Your team:   ${team.map((a) => a.title || a.name).join(', ') || 'nobody yet, run the installer first (see README)'}\n  Your folder: ${WORK}${MAY_WRITE ? '  (they may write in it)' : ''}\n\n  Open this in Chrome or Edge:\n  ${url}\n\n  Close the office with Ctrl + C.\n`);
  if (!process.env.AI_OFFICE_NO_BROWSER) { const [c, a] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : ['xdg-open', [url]]; spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); }
});
const bye = () => { for (const d of desk.values()) if (!d.closed) d.child.kill(); voice?.kill(); process.exit(0); };
process.on('SIGINT', bye); process.on('SIGTERM', bye);
