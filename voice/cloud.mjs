// AI Office, the two paid voices: Gemini and ElevenLabs. (c) 2026 Siddhant Gour, see LICENSE.
// Your key stays in ~/.ai-office/settings.json on this computer and goes only to the company it belongs to. The page never sees it.
// Read on 28 December 2026: ai.google.dev/gemini-api/docs/speech-generation, aistudio.google.com/docs/transcribe, elevenlabs.io/docs/api-reference
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const GEMINI = process.env.AI_OFFICE_GEMINI_URL || 'https://generativelanguage.googleapis.com', ELEVEN = process.env.AI_OFFICE_ELEVEN_URL || 'https://api.elevenlabs.io';
const SPEAK = process.env.AI_OFFICE_GEMINI_SPEAK || 'gemini-3.8-flash-lite-tts', HEAR = process.env.AI_OFFICE_GEMINI_HEAR || 'gemini-transcribe-1';
const E_SPEAK = process.env.AI_OFFICE_ELEVEN_SPEAK || 'eleven_flash_v2_5', E_HEAR = process.env.AI_OFFICE_ELEVEN_HEAR || 'scribe_v3', E_VOICE = 'JBFqnCBsd6RMkjVDRZzb';

// ---------- the settings of this computer
export const HOME = process.env.AI_OFFICE_HOME || path.join(os.homedir(), '.ai-office'), FILE = path.join(HOME, 'settings.json');
export function settings() { try { const s = JSON.parse(fs.readFileSync(FILE, 'utf8')); return { ...s, keys: s.keys || {} }; } catch { return { keys: {} }; } }
export function save(change) {
  const s = { ...settings(), ...change }; fs.mkdirSync(HOME, { recursive: true, mode: 0o700 });
  fs.writeFileSync(FILE + '.new', JSON.stringify(s, null, 1), { mode: 0o600 }); fs.renameSync(FILE + '.new', FILE); return s;
}

// ---------- one call; a refusal becomes a sentence that a person understands, never the key and never the whole answer
async function call(who, url, o) {
  let r; try { r = await fetch(url, { ...o, signal: AbortSignal.timeout(30000) }); } catch (e) { throw new Error(`${who} cannot be reached (${e.name === 'TimeoutError' ? 'no answer in 30 seconds' : 'is the internet on?'}).`); }
  if (r.ok) return r;
  const t = (await r.text().catch(() => '')).slice(0, 2000); let m = ''; try { const j = JSON.parse(t); m = j.error?.message || j.detail?.message || (typeof j.detail === 'string' ? j.detail : '') || ''; } catch { /* no JSON */ }
  const e = new Error(r.status === 401 || r.status === 403 || /api key not valid/i.test(m) ? `${who} does not accept this key.` : r.status === 429 ? `${who}: the limit of this key is used up for now.` : `${who}: ${m.slice(0, 160) || `error ${r.status}`}`); e.status = r.status; throw e;
}
const wav = (pcm, rate) => { const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22); h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40); return Buffer.concat([h, pcm]); };

// ---------- Gemini: one address for both directions
const gemini = async (key, b) => (await call('Gemini', `${GEMINI}/v1beta/interactions`, { method: 'POST', headers: { 'x-goog-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ store: false, ...b }) })).json();
const pieces = (j) => (j.steps || []).flatMap((s) => (Array.isArray(s.content) ? s.content : []));
async function geminiSpeak(key, text, a) {
  const j = await gemini(key, { model: SPEAK, input: [{ type: 'user_input', content: [{ type: 'text', text }] }], response_format: { type: 'audio', mime_type: 'audio/wav' }, generation_config: { speech_config: [{ voice: a.gemini || 'Kore' }] } });
  const p = pieces(j).filter((c) => c.data).pop() || j.output_audio; if (!p?.data) throw new Error('Gemini sent no sound.');
  const b = Buffer.from(p.data, 'base64'); return { type: 'audio/wav', sound: b.subarray(0, 4).toString() === 'RIFF' ? b : wav(b, 24000) };
}
async function geminiHear(key, pcm, lang, names) {
  const j = await gemini(key, { model: HEAR, input: [{ type: 'audio', data: wav(pcm, 16000).toString('base64'), mime_type: 'audio/wav' }], generation_config: { transcription_config: { ...(lang ? { language_codes: [lang] } : {}), custom_vocabulary: names } } });
  return (j.output_text ?? pieces(j).filter((c) => c.type === 'text').map((c) => c.text).join('')).trim();
}

// ---------- ElevenLabs: the voices of your own account, a man's or a woman's as the agent has it
let mine = null;
async function elevenVoice(key, a, i) {
  if (a.elevenlabs) return a.elevenlabs;
  if (!mine) try { mine = ((await (await call('ElevenLabs', `${ELEVEN}/v2/voices?page_size=100`, { headers: { 'xi-api-key': key } })).json()).voices || []).map((v) => ({ id: v.voice_id, g: v.labels?.gender || '' })); } catch { mine = []; }
  const L = mine.filter((v) => v.g === (a.woman ? 'female' : 'male')), all = L.length ? L : mine; return all.length ? all[i % all.length].id : E_VOICE;
}
async function elevenSpeak(key, text, a, i) {
  const r = await call('ElevenLabs', `${ELEVEN}/v1/text-to-speech/${encodeURIComponent(await elevenVoice(key, a, i))}?output_format=mp3_44100_128`, { method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ text, model_id: E_SPEAK }) });
  return { type: 'audio/mpeg', sound: Buffer.from(await r.arrayBuffer()) };
}
async function elevenHear(key, pcm, lang) {
  const go = async (model) => { const f = new FormData(); f.set('model_id', model); f.set('file_format', 'pcm_s16le_16'); if (lang) f.set('language_code', lang); f.set('file', new Blob([pcm]), 'talk.pcm'); return (await call('ElevenLabs', `${ELEVEN}/v1/speech-to-text`, { method: 'POST', headers: { 'xi-api-key': key }, body: f })).json(); };
  let j; try { j = await go(E_HEAR); } catch (e) { if (![400, 422].includes(e.status)) throw e; j = await go('scribe_v2'); } return String(j.text || '').trim();
}

export const CLOUD = { gemini: { title: 'Gemini', speak: geminiSpeak, hear: geminiHear }, elevenlabs: { title: 'ElevenLabs', speak: elevenSpeak, hear: elevenHear } };
export const forget = () => { mine = null; };
