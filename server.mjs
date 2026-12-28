#!/usr/bin/env node
// AI Office: a voice call with your own Claude or Antigravity agents. (c) 2026 Siddhant Gour, see LICENSE.
// It runs on your computer only: a small page in your browser, this file, and the `claude` or `agy` command that you already use.
// No package to install, no key needed. Start it with:  node server.mjs
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { CLOUD, HOME as SETTINGS, forget, save, settings } from './voice/cloud.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.AI_OFFICE_PORT || 4321);
const HOST = '127.0.0.1';                                    // never reachable from another computer
const WORK = path.resolve(process.env.AI_OFFICE_FOLDER || process.argv.slice(2).find((a) => !a.startsWith('--')) || path.join(os.homedir(), 'my-office'));      // the folder in which the agents work
const MAY_WRITE = process.argv.includes('--may-write');      // off: they read, plan and answer. On: they may also write files, only inside the office folder
const FLAG = process.argv.includes('--open-voice') ? 'open' : '', VPORT = PORT + 1, VKEY = crypto.randomBytes(18).toString('base64url');      // the open voice: Whisper hears, Kokoro speaks, both on this computer
const mode = () => FLAG || (['open', 'gemini', 'elevenlabs'].includes(settings().voice) ? settings().voice : 'browser');      // who hears and speaks; chosen in the office under Voice
const KEY = crypto.randomBytes(18).toString('base64url');    // new at every start; without it no other web page can talk to your agents
// the programs of this computer; a double click starts the office without the paths of your terminal, so the usual places are added
process.env.PATH = [process.env.PATH, path.dirname(process.execPath), path.join(os.homedir(), '.local', 'bin'), '/opt/homebrew/bin', '/usr/local/bin', process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'agy', 'bin')].filter(Boolean).join(path.delimiter);
const there = (c) => process.env.PATH.split(path.delimiter).some((d) => d && (process.platform === 'win32' ? ['.exe', '.cmd'] : ['']).some((x) => fs.existsSync(path.join(d, c + x))));
const ENGINE = ['claude', 'antigravity'].find((e) => process.argv.includes(`--${e}`)) || (process.env.AI_OFFICE_CLAUDE || settings().command ? 'claude' : process.env.AI_OFFICE_AGY ? 'antigravity' : there('claude') ? 'claude' : there('agy') ? 'antigravity' : 'claude');
const HOME_AGENTS = ENGINE === 'claude' ? path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'agents') : path.join(os.homedir(), '.gemini', 'config', 'agents');
const NAME = /^[a-z0-9][a-z0-9-]{0,63}$/i;

// ---------- who works here: the agent files in your home folder and in the office folder
function readAgents() {
  const found = new Map();
  for (const dir of [HOME_AGENTS, path.join(WORK, ENGINE === 'claude' ? '.claude' : '.agents', 'agents')]) {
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

// ---------- the claude or the agy command, on Mac, Linux and Windows
function agyCommand() { if (process.env.AI_OFFICE_AGY) return [process.env.AI_OFFICE_AGY, []]; if (process.platform !== 'win32') return ['agy', []]; const d = process.env.PATH.split(path.delimiter).find((x) => x && fs.existsSync(path.join(x, 'agy.exe'))); return [d ? path.join(d, 'agy.exe') : 'agy.exe', []]; }
function claudeCommand() {
  const other = process.env.AI_OFFICE_CLAUDE || settings().command; if (other) return process.platform === 'win32' && !/\.exe$/i.test(other) ? ['cmd.exe', ['/d', '/s', '/c', other]] : [other, []];      // for example fcc-claude, Claude Code on free models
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
  const [cmd, pre] = ENGINE === 'claude' ? claudeCommand() : agyCommand();
  // Antigravity (https://antigravity.google/docs/cli/headless): whatever would need your yes is refused by itself in this mode
  const args = ENGINE === 'antigravity' ? [...pre, '--input-format', 'stream-json', '--output-format', 'stream-json', '--agent', agent, '--mode', MAY_WRITE ? 'accept-edits' : 'default', ...(d?.session ? ['--conversation', d.session] : [])] : [...pre, '-p', '--agent', agent, '--input-format', 'stream-json', '--output-format', 'stream-json', '--include-partial-messages', '--verbose'];
  if (ENGINE === 'claude') args.push('--permission-mode', MAY_WRITE ? 'acceptEdits' : 'dontAsk');      // dontAsk: whatever would need your yes is refused, also when your own settings are looser
  if (ENGINE === 'claude' && d?.session) args.push('--resume', d.session);          // after "stop" the talk goes on where it was
  const child = spawn(cmd, args, { cwd: WORK, stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
  d = { child, session: d?.session || '', send: null, closed: false, rest: '', said: '', err: '' };
  desk.set(agent, d);
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (s) => { d.rest += s; let i; while ((i = d.rest.indexOf('\n')) >= 0) { const l = d.rest.slice(0, i).trim(); d.rest = d.rest.slice(i + 1); if (l) { try { (ENGINE === 'claude' ? heard : heardAgy)(d, JSON.parse(l)); } catch { /* not a message */ } } } });
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (s) => { d.err = (d.err + s).slice(-1500); });
  child.on('error', (e) => { d.closed = true; d.send?.({ t: 'end', error: e.code === 'ENOENT' ? `I cannot find the "${ENGINE === 'claude' ? 'claude' : 'agy'}" command. Install ${ENGINE === 'claude' ? 'Claude Code' : 'the Antigravity CLI'} first, then start the office again.` : e.message }); d.send = null; });
  child.on('close', () => { d.closed = true; d.send?.({ t: 'end', error: nice(d.err.trim().split('\n').pop()) || 'The agent stopped.' }); d.send = null; });
  return d;
}
const nice = (e) => (/authentication required|not logged in|please run \/login|invalid api key/i.test(e || '') ? `You are not signed in. Open a terminal, type ${ENGINE === 'claude' ? 'claude' : 'agy'} once and sign in, then start the office again.` : e || '');
function heardAgy(d, m) {
  const s = m.step_update; if (m.conversation_id) d.session = m.conversation_id;
  if (s?.step_type === 'agent_response' && s.text_delta) { d.said += s.text_delta; d.send?.({ t: 'text', d: s.text_delta }); }
  else if (s?.step_type === 'tool' && s.state === 'ACTIVE') d.send?.({ t: 'tool', d: String(s.tool_name || '') });
  else if (m.event === 'result') { const q = m.result || {}, good = q.status === 'SUCCESS'; if (q.conversation_id) d.session = q.conversation_id; if (good && !d.said && q.response) d.send?.({ t: 'text', d: q.response }); d.send?.({ t: 'end', error: good ? '' : nice(q.error) || String(q.status || 'error') }); d.send = null; d.said = ''; }
}
function heard(d, m) {
  if (m.session_id) d.session = m.session_id;
  if (m.parent_tool_use_id) return;                          // a helper of the agent, not the agent itself
  if (m.type === 'stream_event' && m.event?.type === 'content_block_delta' && m.event.delta?.type === 'text_delta') { d.said += m.event.delta.text; d.send?.({ t: 'text', d: m.event.delta.text }); }
  else if (m.type === 'stream_event' && m.event?.type === 'content_block_start' && m.event.content_block?.type === 'tool_use') d.send?.({ t: 'tool', d: String(m.event.content_block.name || '') });
  else if (m.type === 'result') { const text = typeof m.result === 'string' ? m.result : ''; if (!d.said && text && !m.is_error) d.send?.({ t: 'text', d: text }); d.send?.({ t: 'end', error: m.is_error ? (nice(text) || m.subtype || 'error') : '' }); d.send = null; d.said = ''; }
}

// ---------- the open voice: voice/voice.py, started through uv (https://docs.astral.sh/uv), which brings Python and the packages by itself
let voice = null, voiceNote = 'starting';
function openVoice() {
  if (voice) return; voiceNote = 'starting';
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
    empty = 0;
    try {
      if (q.method === 'GET' && u.pathname === '/api/here') return json(200, { ok: true });
      if (q.method === 'GET' && u.pathname === '/api/team') return json(200, { team: readAgents(), folder: WORK });
      if (q.method === 'GET' && u.pathname === '/api/voice') {
        const v = mode(), keys = settings().keys, o = { mode: v, open: v !== 'browser', engine: ENGINE, fixed: Boolean(FLAG), has: Object.fromEntries(Object.keys(CLOUD).map((k) => [k, Boolean(keys[k])])) };      // whether there is a key, never the key
        if (v !== 'open') return json(200, { ...o, hear: true, speak: true, note: 'ready' });
        try { return json(200, { ...o, ...(await (await askVoice('/')).json()) }); } catch { return json(200, { ...o, hear: false, speak: false, note: voiceNote }); }
      }
      if (q.method !== 'POST') return json(404, { error: 'not here' });
      const cloud = CLOUD[mode()], ck = cloud && settings().keys[mode()], tongue = /^[a-z]{2}$/.test(q.headers['x-language'] || '') ? q.headers['x-language'] : '';
      if (u.pathname === '/api/choose') {      // the Voice window: a new key is tried with one word before it is kept
        const b = await body(q), v = String(b.voice || ''), key = String(b.key || '').trim();
        if (!['browser', 'open', ...Object.keys(CLOUD)].includes(v)) return json(400, { error: 'not a voice' });
        if (CLOUD[v]) {
          const use = key || settings().keys[v]; if (!use || !/^[\x21-\x7e]{10,300}$/.test(use)) return json(400, { error: `Paste your ${CLOUD[v].title} key first.` });
          forget(); try { await CLOUD[v].speak(use, 'Hello.', readAgents()[0] || {}, 0); } catch (e) { return json(400, { error: e.message }); }
          save({ voice: v, keys: { ...settings().keys, [v]: use } });
        } else { save({ voice: v }); if (v === 'open') openVoice(); }
        return json(200, { ok: true, mode: v });
      }
      if (u.pathname === '/api/forget') { const b = await body(q), keys = { ...settings().keys }; delete keys[String(b.voice)]; save({ keys, ...(settings().voice === b.voice ? { voice: 'browser' } : {}) }); return json(200, { ok: true }); }
      if (cloud && u.pathname === '/api/hear') return json(200, { text: await cloud.hear(ck, await raw(q, 2_000_000), tongue, readAgents().map((a) => a.title || a.name)), language: tongue });
      if (cloud && u.pathname === '/api/speak') { const b = await body(q), L = readAgents(), i = Math.max(0, L.findIndex((a) => a.name === b.agent)), o = await cloud.speak(ck, String(b.text || '').slice(0, 600), L[i] || {}, i); r.writeHead(200, { 'content-type': o.type, 'cache-control': 'no-store' }); return r.end(o.sound); }
      if (u.pathname === '/api/hear') { const a = await askVoice('/hear', { method: 'POST', body: await raw(q, 2_000_000), headers: { 'x-language': tongue } }); return json(a.status, await a.json()); }
      if (u.pathname === '/api/speak') { const a = await askVoice('/speak', { method: 'POST', body: JSON.stringify(await body(q)) }); if (!a.ok) return json(a.status, await a.json()); r.writeHead(200, { 'content-type': 'audio/wav', 'cache-control': 'no-store' }); return r.end(Buffer.from(await a.arrayBuffer())); }
      const b = await body(q), agent = String(b.agent || '');
      if (!readAgents().some((a) => a.name === agent)) return json(404, { error: 'This agent does not work here.' });
      if (u.pathname === '/api/stop') { const d = desk.get(agent); if (d && !d.closed) { d.closed = true; d.child.kill(process.platform === 'win32' ? undefined : 'SIGINT'); } return json(200, { ok: true }); }      // closed at once: the next question must not go to one that is just leaving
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
// a second start only opens the page of the office that is running already; its address (with the key) lies in a file that only you can read
const DOOR = path.join(SETTINGS, `open-${PORT}.json`), browse = (url) => { if (process.env.AI_OFFICE_NO_BROWSER) return; const [c, a] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : ['xdg-open', [url]]; spawn(c, a, { stdio: 'ignore', detached: true }).on('error', () => {}).unref(); };
server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') { try { const o = JSON.parse(fs.readFileSync(DOOR, 'utf8')); process.kill(o.pid, 0); console.log(`\n  The office is open already. Here it is:\n  ${o.url}\n`); browse(o.url); setTimeout(() => process.exit(0), 400); return; } catch { /* somebody else uses this port */ } }
  console.error(e.code === 'EADDRINUSE' ? `Another program uses port ${PORT}. Set AI_OFFICE_PORT to another number.` : e.message); process.exit(1);
});
fs.mkdirSync(WORK, { recursive: true });
if (mode() === 'open') openVoice();
server.listen(PORT, HOST, () => {
  const url = `http://localhost:${PORT}/#${KEY}`, team = readAgents();
  try { fs.mkdirSync(SETTINGS, { recursive: true, mode: 0o700 }); fs.writeFileSync(DOOR, JSON.stringify({ url, pid: process.pid }), { mode: 0o600 }); } catch { /* then a second start only says so */ }
  console.log(`\n  AI Office is open.\n\n  Your team:   ${team.map((a) => a.title || a.name).join(', ') || 'nobody yet, run the installer first (see README)'}\n  Your folder: ${WORK}${MAY_WRITE ? '  (they may write in it)' : ''}\n  Works with:  ${ENGINE === 'claude' ? 'Claude Code' : 'Antigravity'}\n  Voice:       ${{ browser: 'of your browser', open: 'open source, on this computer', gemini: 'Gemini', elevenlabs: 'ElevenLabs' }[mode()]} (change it in the office under Voice)\n\n  Open this in Chrome or Edge:\n  ${url}\n\n  Close the office with Ctrl + C.\n`);
  browse(url);
});
// opened by the setup, without a window of its own: four minutes after the last page is closed the office closes too
let empty = 0; const AWAY = Number(process.env.AI_OFFICE_AWAY_MS || 0); if (AWAY) setInterval(() => { if (++empty > 8 && ![...desk.values()].some((d) => d.send)) bye(); }, AWAY / 8).unref();
const bye = () => { for (const d of desk.values()) if (!d.closed) d.child.kill(); voice?.kill(); try { fs.unlinkSync(DOOR); } catch { /* gone */ } process.exit(0); };
process.on('SIGINT', bye); process.on('SIGTERM', bye);
