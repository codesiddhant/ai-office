#!/usr/bin/env node
// One command that makes the office ready: looks what is there, hires the four agents, puts "AI Office" on your desktop, keeps the skill, and opens the call.
//   node setup.mjs                 look, hire, put the icon on the desktop
//   node setup.mjs --start         the same, then open the office (it goes on running by itself)
//   node setup.mjs --voice=open    choose a voice at once: browser, open
//   node setup.mjs --with=fcc-claude   Claude Code runs through another command (Free Claude Code); --with=claude goes back
// It never overwrites a file of yours and never asks for a key: that has its own place in the office, under Voice.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { HOME as SETTINGS, save, settings } from './voice/cloud.mjs';

const here = path.dirname(fileURLToPath(import.meta.url)), home = os.homedir(), win = process.platform === 'win32', mac = process.platform === 'darwin', arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
if (Number(process.versions.node.split('.')[0]) < 18) { console.log('MISSING  Node.js 18 or newer: https://nodejs.org'); process.exit(1); }
process.env.PATH = [process.env.PATH, path.join(home, '.local', 'bin'), '/opt/homebrew/bin', '/usr/local/bin', process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'agy', 'bin')].filter(Boolean).join(path.delimiter);
const ask = (c) => { const r = spawnSync(c, ['--version'], { encoding: 'utf8', shell: win, timeout: 20000 }); return r.status === 0 ? (r.stdout.trim().split('\n')[0] || 'yes') : ''; };
const other = arg('with'); if (other !== undefined) { if (!/^[\w./\\:-]{1,200}$/.test(other)) { console.log('That is not the name of a command.'); process.exit(1); } save({ command: other === 'claude' ? '' : other }); }
const cmd = settings().command || 'claude', has = { claude: ask(cmd), agy: ask('agy'), uv: ask('uv') }, dirs = [];
console.log(`node     ${process.versions.node}\n${cmd.padEnd(8)} ${has.claude || 'not here'}\nagy      ${has.agy || 'not here'} (Antigravity)\nuv       ${has.uv || 'not here'} (only for the open source voice)`);
if (has.claude || !has.agy) dirs.push([path.join(process.env.CLAUDE_CONFIG_DIR || path.join(home, '.claude'), 'agents'), (t) => t]);
if (has.agy) dirs.push([path.join(home, '.gemini', 'config', 'agents'), (t) => t.replace(/^skills:\n(?:  - .*\n)+/m, '')]);      // Antigravity reads the same files; there "skills" are paths, so that part is left out

// ---------- the four agents, and the skill that opens the office again
const put = (p, text, what) => { const old = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null; if (old === null) { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); console.log(`new      ${what}`); } else console.log(old === text ? `here     ${what}` : `kept     ${what} (you have your own file with this name)`); };
for (const [to, change] of dirs) for (const f of fs.readdirSync(path.join(here, 'agents'))) put(path.join(to, f), change(fs.readFileSync(path.join(here, 'agents', f), 'utf8')), `agent ${f.replace('.md', '')}  ${to}`);
const skill = fs.readFileSync(path.join(here, 'SKILL.md'), 'utf8');
for (const [ok, d] of [[has.claude || !has.agy, path.join(process.env.CLAUDE_CONFIG_DIR || path.join(home, '.claude'), 'skills')], [has.agy, path.join(home, '.gemini', 'config', 'skills')]]) if (ok) { const p = path.join(d, 'ai-office', 'SKILL.md'); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, skill); console.log(`skill    ${p}`); }
if (!process.env.AI_OFFICE_FOLDER) fs.mkdirSync(path.join(home, 'my-office'), { recursive: true });

// ---------- a double click next time
const desk = process.env.AI_OFFICE_DESKTOP || path.join(home, 'Desktop'), q = (s) => `'${s.replaceAll("'", "'\\''")}'`;
if (fs.existsSync(desk)) {
  const [f, t] = mac ? ['AI Office.command', `#!/bin/zsh\n# opens AI Office; close this window to close the office\nexec ${q(process.execPath)} ${q(path.join(here, 'server.mjs'))}\n`] : win ? ['AI Office.bat', `@echo off\r\nrem opens AI Office; close this window to close the office\r\n"${process.execPath}" "${path.join(here, 'server.mjs')}"\r\npause\r\n`] : ['ai-office.desktop', `[Desktop Entry]\nType=Application\nName=AI Office\nTerminal=true\nExec="${process.execPath}" "${path.join(here, 'server.mjs')}"\n`];
  fs.writeFileSync(path.join(desk, f), t, { mode: 0o755 }); console.log(`desktop  ${f}`);
}

// ---------- the voice, and the call
const v = arg('voice'); if (v) { if (!['browser', 'open'].includes(v)) console.log('A key belongs into the office: button Voice, then Gemini or ElevenLabs.'); else { save({ voice: v }); console.log(`voice    ${v}`); } } else console.log(`voice    ${settings().voice || 'browser'}`);
if ((v || settings().voice) === 'open' && !has.uv) console.log(`MISSING  uv, for the open source voice. ${win ? 'powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"' : 'curl -LsSf https://astral.sh/uv/install.sh | sh'}`);
if (!has.claude && !has.agy) { console.log(`MISSING  Claude Code or Antigravity. One of the two, signed in:\n         Claude Code   ${win ? 'irm https://claude.ai/install.ps1 | iex' : 'curl -fsSL https://claude.ai/install.sh | bash'}   then type: claude\n         Antigravity   ${win ? 'irm https://antigravity.google/cli/install.ps1 | iex' : 'curl -fsSL https://antigravity.google/cli/install.sh | bash'}   then type: agy`); process.exit(2); }
if (process.argv.includes('--start')) {
  fs.mkdirSync(SETTINGS, { recursive: true, mode: 0o700 }); const log = fs.openSync(path.join(SETTINGS, 'office.log'), 'w', 0o600);
  const c = spawn(process.execPath, [path.join(here, 'server.mjs')], { detached: true, stdio: ['ignore', log, log], windowsHide: true, cwd: here, env: { ...process.env, AI_OFFICE_AWAY_MS: '240000' } }); let gone = null; c.on('exit', (x) => { gone = x; }); c.unref();
  await new Promise((k) => setTimeout(k, 2500)); const said = fs.readFileSync(path.join(SETTINGS, 'office.log'), 'utf8').trim(); console.log(gone ? `THE OFFICE DID NOT OPEN\n${said}` : 'READY    the office is open in your browser. Allow the microphone, press the blue button and say: Good morning, Bruno.'); process.exit(gone ? 1 : 0);
}
console.log('READY    open it with:  node server.mjs   or with the icon on your desktop');
