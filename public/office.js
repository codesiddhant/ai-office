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

// ---------- the better voices (button Voice): the open one on this computer (Kokoro speaks, Whisper hears), or Gemini or ElevenLabs with your own key
let OPEN = false, CLOUD = '', AC = null, playing = null, told = false;
const TITLE = { browser: 'The voice of your browser', open: 'The open voice', gemini: 'Gemini', elevenlabs: 'ElevenLabs' };
const clip = (a, t) => { const hi = /[\u0900-\u097F]/.test(t); return api('speak', { text: t, agent: a.name, voice: (hi ? a.hindi : a.english) || (hi ? 'hm_omega' : 'am_michael'), speed: a.rate || 1 }).then(async (q) => { if (q.ok) return q.arrayBuffer(); if (CLOUD && !told) { told = true; say('Voice', `${(await q.json()).error} Until it works again you hear the voice of your browser.`, 'bad'); } return null; }).then((b) => b && AC.decodeAudioData(b)).catch(() => null); };
const play = (a, t, sound, r) => new Promise((ok) => { if (r !== round) return ok(); const s = playing = AC.createBufferSource(); s.buffer = sound; s.detune.value = CLOUD ? 0 : 100 * (a.tone || 0); s.connect(AC.destination); s.onended = () => { playing = null; ok(); }; state(a, 'speaking'); caption(`${a.title} · ${a.job || a.name}`, t); s.start(); });
async function openVoice() {
  const v = await (await api('voice')).json(); room.voice = v; $('#voice').textContent = `Voice: ${{ browser: 'browser', open: 'open source', gemini: 'Gemini', elevenlabs: 'ElevenLabs' }[v.mode]}`; if (!v.open) return; CLOUD = v.mode === 'open' ? '' : v.mode;
  AC = new AudioContext(); addEventListener('pointerdown', () => AC.resume(), { once: true }); addEventListener('keydown', () => AC.resume(), { once: true });
  for (;;) { const s = await (await api('voice')).json(); if (s.speak && s.hear) break; caption(TITLE[v.mode], `One moment: ${s.note} …`); await new Promise((k) => setTimeout(k, 1200)); }
  OPEN = true; $('#mic').disabled = false; $('#mic').title = ''; for (const [v2, n] of [['auto', 'Any language'], ['ta', 'தமிழ்'], ['te', 'తెలుగు'], ['mr', 'मराठी'], ['bn', 'বাংলা'], ['gu', 'ગુજરાતી'], ['kn', 'ಕನ್ನಡ'], ['ml', 'മലയാളം'], ['pa', 'ਪੰਜਾਬੀ'], ['ur', 'اردو']]) $('#lang').append(new Option(n, v2)); caption('AI Office', `${TITLE[v.mode]} is ready. Say hello to ${now.title}.`);
}
let ear = null;
async function hearOpen() {
  if (hearing) return; hush(busy > 0); hearing = true; $('#mic').classList.add('hear'); caption('You', 'I am listening …');
  const cx = new AudioContext({ sampleRate: 16000 }), stop = () => { ear = null; hearing = false; $('#mic').classList.remove('hear'); M?.getTracks().forEach((x) => x.stop()); cx.close().catch(() => {}); }; let M = null;
  try { M = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }); await cx.audioWorklet.addModule('mic.js'); } catch { stop(); caption('AI Office', 'The browser may not use the microphone. Allow it at the left of the address bar.'); return; }
  const n = new AudioWorkletNode(cx, 'mic'), P = []; let floor = 0.004, talk = 0, quiet = 0, len = 0;
  const pcm = await new Promise((ok) => {
    ear = (use) => ok(use && talk > 2400 ? P : null);
    n.port.onmessage = ({ data }) => { let e = 0; for (const x of data) e += x * x; e = Math.sqrt(e / data.length); const loud = e > Math.max(0.010, floor * 3.2); P.push(data); len += data.length; if (loud) { talk += data.length; quiet = 0; } else { quiet += data.length; floor = floor * 0.98 + e * 0.02; } if (!talk && len > 16000 * 0.5) { while (len > 16000 * 0.4) len -= P.shift().length; } $('#mic').style.boxShadow = `0 0 0 ${Math.min(26, e * 220)}px rgba(234,67,53,.28)`; if (talk > 2400 && quiet > 16000 * 0.75) ok(P); else if (talk + quiet > 16000 * 28 && talk) ok(P); else if (!talk && quiet > 16000 * 9) ok(null); };
    cx.createMediaStreamSource(M).connect(n);
  });
  stop(); $('#mic').style.boxShadow = ''; if (!pcm) { caption('AI Office', 'Press the microphone or the space bar and speak.'); return; }
  const x = new Int16Array(pcm.reduce((a, b) => a + b.length, 0)); let i = 0; for (const b of pcm) for (const v of b) x[i++] = Math.max(-1, Math.min(1, v)) * 32767;
  caption('You', '…'); const L = $('#lang').value, q = await api('hear', null, { method: 'POST', body: x.buffer, headers: { 'x-office-key': key, 'content-type': 'application/octet-stream', 'x-language': L === 'auto' ? '' : L.slice(0, 2) } }), h = await q.json();
  if (h.text) send(h.text); else caption('AI Office', h.error || 'I heard nothing. Once more, please.');
}

// ---------- one question, one answer: it is spoken while Claude is still writing
async function ask(a, text, wait = Promise.resolve()) {
  const r = round; busy++; state(a, 'thinking'); let out = null, all = '', rest = '', tail = wait, first = true;
  const line = (s) => { const t = plain(s); if (!t) return; if (OPEN && (CLOUD || /^[\u0900-\u097F\s\p{Script=Latin}\p{P}\p{S}\p{N}]+$/u.test(t))) { const c = clip(a, t); tail = tail.then(async () => { const s2 = await c; await (s2 ? play(a, t, s2, r) : speak(a, s, r)); }); } else tail = tail.then(() => speak(a, s, r)); };
  try {
    const q = await api('say', { agent: a.name, text }); if (!q.ok) throw new Error((await q.json()).error);
    const rd = q.body.pipeThrough(new TextDecoderStream()).getReader(); let buf = '';
    for (;;) {
      const { value, done } = await rd.read(); if (done) break; buf += value; let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const m = JSON.parse(buf.slice(0, i)); buf = buf.slice(i + 1); if (r !== round) continue;
        if (m.t === 'text') { out ||= say(a.title, ''); all += m.d; rest += m.d; out.textContent = all.replace(/\*\*|__|^#+\s*/gm, ''); $('#talk').scrollTop = 1e9; let c; while ((c = /^([\s\S]*?[.!?।:])(\s+|\n)/.exec(rest)) || (c = /^([\s\S]+?)(\n)/.exec(rest)) || (first && (c = /^([\s\S]{28,}?[,;])(\s+)/.exec(rest)))) { line(c[1]); first = false; rest = rest.slice(c[0].length); } }
        else if (m.t === 'tool') { if (a.state.textContent !== 'speaking') state(a, 'working'); }
        else if (m.t === 'end' && m.error) say(a.title, m.error, 'bad');
      }
    }
    if (rest.trim() && r === round) line(rest);
  } catch (e) { if (r === round) say(a.title, e.message, 'bad'); }
  await tail; busy--; state(a, 'here');
}
const NAMES = () => [...T.values()].flatMap((a) => [a.title, a.name, ...(a.call || [])].map((n) => [n.toLowerCase(), a])), ALL = /^(good morning\s+)?(team|everyone|everybody|all of you|टीम|सब|सभी)(?=$|[\s,.!?])/i;
// a name may be heard a little differently (Charlie, चार्ली, चारली): signs that only join letters do not count, one or two letters may be off in a longer name
const bare = (s) => s.toLowerCase().replace(/[\u094D\u093C\u0901\u0902]/g, '').replace(/[^\p{L}\p{M}\p{N}]/gu, '');
const far = (a, b) => { let r = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] !== b[j - 1])); r = n; } return r[b.length]; };
const called = (low) => { const w = low.split(/[\s,.!?।]+/).slice(0, 2).map(bare); return NAMES().find(([n]) => { const b = bare(n); return w[0] === b || w.join('') === b || (b.length > 4 && w[0].length > 3 && far(w[0], b) <= (b.length > 6 ? 2 : 1)); }); };
async function send(text) {
  text = text.trim(); if (!text) return; hush(false); say('You', text, 'me'); caption('You', text);
  const low = text.toLowerCase().replace(/^(hey|hi|hello|ok|okay|suno|सुनो|हेलो)[\s,]+/, '');
  if (ALL.test(low)) { let last = Promise.resolve(); const jobs = [...T.values()].map((a) => { const j = ask(a, text, last); last = j; return j; }); await Promise.all(jobs); }
  else { const hit = called(low); if (hit) choose(hit[1]); await ask(now, text); }
  if (!busy && $('#free').checked) listen();
}
function hush(tell = true) { round++; if ('speechSynthesis' in window) speechSynthesis.cancel(); try { playing?.stop(); } catch { /* it was over */ } if (tell) for (const a of T.values()) if (a.state.textContent !== 'here') { api('stop', { agent: a.name }).catch(() => {}); state(a, 'here'); } }

// ---------- your voice
const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let rec = null;
function listen() {
  if (OPEN) return hearOpen(); if (!SR || hearing) return; hush(busy > 0); rec = new SR(); rec.lang = $('#lang').value; rec.interimResults = true; rec.maxAlternatives = 1; let last = '';
  rec.onstart = () => { hearing = true; $('#mic').classList.add('hear'); caption('You', 'I am listening …'); };
  rec.onresult = (e) => { last = [...e.results].map((x) => x[0].transcript).join(' '); caption('You', last); };
  rec.onerror = (e) => { if (e.error === 'not-allowed') caption('AI Office', 'The browser may not use the microphone. Allow it at the left of the address bar.'); };
  rec.onend = () => { hearing = false; $('#mic').classList.remove('hear'); if (last.trim()) send(last); else caption('AI Office', 'Press the microphone or the space bar and speak.'); };
  try { rec.start(); } catch { /* it runs already */ }
}
$('#mic').onclick = () => (!hearing ? listen() : OPEN ? ear?.(true) : rec.stop());
if (!SR) { $('#mic').disabled = true; $('#mic').title = 'Speaking needs Chrome or Edge, or another choice under Voice'; $('#free').checked = false; }
// ---------- the Voice window: four choices, a key is typed here and nowhere else
const W = $('#voices'), pick = () => W.querySelector('input[name=v]:checked')?.value, keyed = () => { const v = pick(), c = v === 'gemini' || v === 'elevenlabs'; $('#keybox').hidden = !c; if (c) { const has = room.voice?.has?.[v]; $('#key').placeholder = has ? 'your key is saved, leave this empty to use it' : `paste your ${TITLE[v]} key`; $('#forget').hidden = !has; $('#keylink').href = v === 'gemini' ? 'https://aistudio.google.com/apikey' : 'https://elevenlabs.io/app/developers/api-keys'; $('#keylink').textContent = v === 'gemini' ? 'Get a Gemini key' : 'Get an ElevenLabs key'; } $('#verr').textContent = ''; };
$('#voice').onclick = () => { hush(); const m = room.voice?.mode || 'browser'; for (const x of W.querySelectorAll('input[name=v]')) x.checked = x.value === m; $('#key').value = ''; keyed(); $('#vsave').disabled = Boolean(room.voice?.fixed); if (room.voice?.fixed) $('#verr').textContent = 'Started with --open-voice. Start the office without it to choose here.'; W.showModal(); };
for (const x of W.querySelectorAll('input[name=v]')) x.onchange = keyed;
$('#vclose').onclick = () => W.close();
$('#forget').onclick = async () => { await api('forget', { voice: pick() }); location.reload(); };
$('#vform').onsubmit = async (e) => { e.preventDefault(); const b = $('#vsave'); b.disabled = true; b.textContent = 'Trying it …'; $('#verr').textContent = ''; try { const q = await api('choose', { voice: pick(), key: $('#key').value }); if (q.ok) { $('#key').value = ''; location.reload(); return; } $('#verr').textContent = (await q.json()).error; } catch { $('#verr').textContent = 'The office does not answer. Is its window still open?'; } b.disabled = false; b.textContent = 'Use this voice'; };
$('#stop').onclick = () => { if (hearing && OPEN) ear?.(false); else if (hearing) { rec.onend = null; rec.abort(); hearing = false; $('#mic').classList.remove('hear'); } hush(); caption('AI Office', 'Stopped.'); };
$('#meeting').onclick = () => send('Team, what is done, what is next, and what needs my yes? Two short sentences each.');
$('#typed').onsubmit = (e) => { e.preventDefault(); const t = $('#text').value; $('#text').value = ''; send(t); };
addEventListener('keydown', (e) => { if (W.open || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) $('#mic').click(); } if (e.code === 'Escape') $('#stop').click(); });
$('#lang').value = localStorage.getItem('lang') || (navigator.language.startsWith('hi') ? 'hi-IN' : 'en-IN'); if (!$('#lang').value) $('#lang').value = 'en-IN'; $('#lang').onchange = () => localStorage.setItem('lang', $('#lang').value);
const t0 = Date.now(); setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000), p = (n) => String(n).padStart(2, '0'); $('#timer').textContent = `${p(Math.floor(s / 60))}:${p(s % 60)}`; $('#clock').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }, 500);
setInterval(() => api('here').catch(() => {}), 25000);
window.__office = { send, T }; room().then(openVoice).catch(() => {});
