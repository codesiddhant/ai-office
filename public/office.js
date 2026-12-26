// AI Office, the page: you speak, the agent answers aloud. (c) 2026 Siddhant Gour, see LICENSE.
const $ = (s) => document.querySelector(s), K = 'ai-office-key';
if (location.hash.length > 10) { sessionStorage.setItem(K, location.hash.slice(1)); history.replaceState(null, '', '/'); }
const key = sessionStorage.getItem(K) || '', api = (p, b, x = {}) => fetch('/api/' + p, { method: b ? 'POST' : 'GET', headers: { 'x-office-key': key, 'content-type': 'application/json' }, body: b && JSON.stringify(b), ...x });
const T = new Map(); let now = null, busy = 0, round = 0, hearing = false;      // now: the one you talk to; round: every "stop" makes the older answers silent

// ---------- the room
const add = (tag, cls, text, to) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; to?.append(e); return e; };
function say(name, text, cls = '') { const d = add('div', 'say ' + cls, '', $('#talk')); add('b', '', name, d); const s = add('span', '', text, d); $('#talk').scrollTop = 1e9; return s; }
function caption(name, text) { $('#who').textContent = name; $('#words').textContent = text.length > 150 ? '…' + text.slice(-150) : text; }
function state(a, w) { a.state.textContent = w; a.tile.classList.toggle('on', w === 'speaking'); if (a.talk) { a.talk.classList.toggle('show', w === 'speaking'); a.idle.classList.toggle('show', w !== 'speaking'); } }
function choose(a) { now = a; for (const x of T.values()) x.tile.classList.toggle('mine', x === a); }
async function room() {
  const r = await api('team'); if (!r.ok) { caption('AI Office', (await r.json()).error); return; }
  const { team } = await r.json(); if (!team.length) { caption('AI Office', 'Nobody works here yet. Run the installer from the README, then load this page again.'); return; }
  for (const p of team) {
    const tile = add('button', 'tile', '', $('#team')), a = { ...p, title: p.title || p.name, tile }; tile.type = 'button'; tile.title = p.description;
    if (p.face) for (const k of ['idle', 'talk']) { const v = a[k] = add('video', k === 'idle' ? 'show' : '', '', tile); v.src = `faces/${p.face}-${k}.mp4`; v.muted = v.loop = v.autoplay = v.playsInline = true; v.onerror = () => { v.remove(); a[k] = null; if (!tile.querySelector('.letter')) add('div', 'letter', a.title[0].toUpperCase(), tile); }; }
    else add('div', 'letter', a.title[0].toUpperCase(), tile);
    const n = add('div', 'name', a.title, tile); add('small', '', p.job || p.name, n); a.state = add('div', 'state', 'here', tile); tile.onclick = () => { choose(a); caption('You talk to', a.title); listen(); }; T.set(p.name, a);
  }
  choose([...T.values()][0]); caption('AI Office', `Say hello to ${now.title}, or call somebody by name.`);
}

// ---------- the agents' voices: made by your own computer
let voices = []; const load = () => { voices = speechSynthesis.getVoices(); }; if ('speechSynthesis' in window) { load(); speechSynthesis.onvoiceschanged = load; }
const plain = (s) => s.replace(/```[\s\S]*?(```|$)/g, ' ').replace(/`([^`]*)`/g, '$1').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/https?:\/\/\S+/g, 'the link').replace(/^[#>\s]*[-*•]?\s*(\d+\.)?\s*/gm, '').replace(/[*_#|~]/g, '').replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim();
// Mac computers carry joke voices too; they stay out. Indian English first, then the clearest others; every agent gets another one
const JOKE = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Deranged|Fred|Good News|Hysterical|Jester|Junior|Kathy|Organ|Pipe Organ|Princess|Ralph|Superstar|Trinoids|Whisper|Wobble|Zarvox|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/;
const rank = (v) => (/IN$/i.test(v.lang) ? 0 : 4) + (/natural|premium|enhanced|google|siri/i.test(v.name) ? 0 : 1) + (v.localService ? 0 : .5);
function voiceFor(a, text) { const hi = /[\u0900-\u097F]/.test(text), L = voices.filter((v) => (hi ? /^hi/i : /^en[-_](IN|GB|US|AU|IE)/i).test(v.lang) && !JOKE.test(v.name)).sort((x, y) => rank(x) - rank(y)), i = [...T.keys()].indexOf(a.name); return L.length ? L[i % L.length] : null; }
const speak = (a, text, r) => new Promise((ok) => { const t = plain(text); if (!t || r !== round || !('speechSynthesis' in window)) return ok(); const u = new SpeechSynthesisUtterance(t), v = voiceFor(a, t); if (v) { u.voice = v; u.lang = v.lang; } u.pitch = a.pitch || 1; u.rate = a.rate || 1; u.onstart = () => { state(a, 'speaking'); caption(`${a.title} · ${a.job || a.name}`, t); }; u.onend = u.onerror = () => ok(); speechSynthesis.speak(u); });

// ---------- one question, one answer: it is spoken while Claude is still writing
async function ask(a, text, wait = Promise.resolve()) {
  const r = round; busy++; state(a, 'thinking'); let out = null, all = '', rest = '', tail = wait;
  const line = (s) => { tail = tail.then(() => speak(a, s, r)); };
  try {
    const q = await api('say', { agent: a.name, text }); if (!q.ok) throw new Error((await q.json()).error);
    const rd = q.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = '';
    for (;;) {
      const { value, done } = await rd.read(); if (done) break; buf += value; let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); if (r !== round) continue;
        if (m.t === 'text') { out ||= say(a.title, ''); all += m.d; rest += m.d; out.textContent = all.replace(/\*\*|__|^#+\s*/gm, ''); $('#talk').scrollTop = 1e9; let c; while ((c = /^([\s\S]*?[.!?।:])(\s+|\n)/.exec(rest)) || (c = /^([\s\S]+?)(\n)/.exec(rest))) { line(c[1]); rest = rest.slice(c[0].length); } }
        else if (m.t === 'tool') { if (a.state.textContent !== 'speaking') state(a, 'working'); }
        else if (m.t === 'end' && m.error) say(a.title, m.error, 'bad');
      }
    }
    if (rest.trim() && r === round) line(rest);
  } catch (e) { if (r === round) say(a.title, e.message, 'bad'); }
  await tail; busy--; state(a, 'here');
}
const NAMES = () => [...T.values()].flatMap((a) => [a.title, a.name, ...(a.call || [])].map((n) => [n.toLowerCase(), a])), ALL = /^(good morning\s+)?(team|everyone|everybody|all of you|टीम|सब|सभी)(?=$|[\s,.!?])/i;
async function send(text) {
  text = text.trim(); if (!text) return; hush(false); say('You', text, 'me'); caption('You', text);
  const low = text.toLowerCase().replace(/^(hey|hi|hello|ok|okay|suno|सुनो|हेलो)[\s,]+/, '');
  if (ALL.test(low)) { let last = Promise.resolve(); const jobs = [...T.values()].map((a) => { const j = ask(a, text, last); last = j; return j; }); await Promise.all(jobs); }
  else { const hit = NAMES().find(([n]) => low.startsWith(n) && !/^[\p{L}\p{M}\d]/u.test(low.slice(n.length))); if (hit) choose(hit[1]); await ask(now, text); }
  if (!busy && $('#free').checked) listen();
}
function hush(tell = true) { round++; if ('speechSynthesis' in window) speechSynthesis.cancel(); if (tell) for (const a of T.values()) if (a.state.textContent !== 'here') { api('stop', { agent: a.name }).catch(() => {}); state(a, 'here'); } }

// ---------- your voice
const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let rec = null;
function listen() {
  if (!SR || hearing) return; hush(busy > 0); rec = new SR(); rec.lang = $('#lang').value; rec.interimResults = true; rec.maxAlternatives = 1; let last = '';
  rec.onstart = () => { hearing = true; $('#mic').classList.add('hear'); caption('You', 'I am listening …'); };
  rec.onresult = (e) => { last = [...e.results].map((x) => x[0].transcript).join(' '); caption('You', last); };
  rec.onerror = (e) => { if (e.error === 'not-allowed') caption('AI Office', 'The browser may not use the microphone. Allow it at the left of the address bar.'); };
  rec.onend = () => { hearing = false; $('#mic').classList.remove('hear'); if (last.trim()) send(last); else caption('AI Office', 'Press the microphone or the space bar and speak.'); };
  try { rec.start(); } catch { /* it runs already */ }
}
$('#mic').onclick = () => (hearing ? rec.stop() : listen());
if (!SR) { $('#mic').disabled = true; $('#mic').title = 'Speaking needs Chrome or Edge'; $('#free').checked = false; }
$('#stop').onclick = () => { if (hearing) { rec.onend = null; rec.abort(); hearing = false; $('#mic').classList.remove('hear'); } hush(); caption('AI Office', 'Stopped.'); };
$('#meeting').onclick = () => send('Team, what is done, what is next, and what needs my yes? Two short sentences each.');
$('#typed').onsubmit = (e) => { e.preventDefault(); const t = $('#text').value; $('#text').value = ''; send(t); };
addEventListener('keydown', (e) => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) $('#mic').click(); } if (e.code === 'Escape') $('#stop').click(); });
$('#lang').value = localStorage.getItem('lang') || (navigator.language.startsWith('hi') ? 'hi-IN' : 'en-IN'); if (!$('#lang').value) $('#lang').value = 'en-IN'; $('#lang').onchange = () => localStorage.setItem('lang', $('#lang').value);
const t0 = Date.now(); setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000), p = (n) => String(n).padStart(2, '0'); $('#timer').textContent = `${p(Math.floor(s / 60))}:${p(s % 60)}`; $('#clock').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }, 500);
window.__office = { send, T }; room();
