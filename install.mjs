#!/usr/bin/env node
// Puts the four agent files into the .claude/agents folder of your home folder and makes the folder "my-office". It never overwrites a file of yours.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), to = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'agents'), office = path.join(os.homedir(), 'my-office');
if (Number(process.versions.node.split('.')[0]) < 18) { console.log('Please install Node.js 18 or newer first: https://nodejs.org'); process.exit(1); }
fs.mkdirSync(to, { recursive: true });
for (const f of fs.readdirSync(path.join(here, 'agents'))) {
  const a = fs.readFileSync(path.join(here, 'agents', f), 'utf8'), p = path.join(to, f);
  if (!fs.existsSync(p)) { fs.writeFileSync(p, a); console.log('hired   ', f); }
  else console.log(fs.readFileSync(p, 'utf8') === a ? 'here    ' : 'kept    ', f, fs.readFileSync(p, 'utf8') === a ? '' : '(you have your own file with this name)');
}
if (!process.env.AI_OFFICE_FOLDER) fs.mkdirSync(office, { recursive: true });
const c = spawnSync('claude', ['--version'], { encoding: 'utf8', shell: process.platform === 'win32' });
console.log(c.status === 0 ? `Claude Code is here: ${c.stdout.trim()}` : 'Claude Code is missing. Mac:  curl -fsSL https://claude.ai/install.sh | bash      Windows PowerShell:  irm https://claude.ai/install.ps1 | iex      Then type "claude" once and sign in.');
console.log('\nNow open the office:  node server.mjs\n');
