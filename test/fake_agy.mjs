#!/usr/bin/env node
// A stand-in for the Antigravity command line, for tests only. It speaks the format of https://antigravity.google/docs/cli/headless (read 28 December 2026).
import readline from 'node:readline';
const A = process.argv.slice(2), val = (n) => (A.includes(n) ? A[A.indexOf(n) + 1] : ''), id = val('--conversation') || `conv-${process.pid}`, out = (o) => process.stdout.write(JSON.stringify(o) + '\n'); let n = 0, k = 0;
if (A.includes('--version')) { console.log('agy 1.9.0 (test)'); process.exit(0); }
if (process.env.FAKE_AGY_OUT) { console.error('Error: authentication required'); process.exit(1); }
out({ event: 'init', conversation_id: id, init: { cwd: process.cwd(), tools: [], permission_mode: 'request-review', agent: val('--agent') } });
process.on('SIGINT', () => { out({ event: 'result', result: { conversation_id: id, status: 'INTERRUPTED', response: '' } }); process.exit(130); });
readline.createInterface({ input: process.stdin }).on('line', async (l) => {
  const t = JSON.parse(l).message.content; n++; out({ event: 'step_update', step_update: { conversation_id: id, step_index: k++, state: 'DONE', step_type: 'user_input' } });
  if (/tool/.test(t)) out({ event: 'step_update', step_update: { conversation_id: id, step_index: k++, state: 'ACTIVE', step_type: 'tool', tool_name: 'read_file' } });
  const say = `This is ${val('--agent')}, turn ${n}, mode ${val('--mode')}, ${val('--conversation') ? 'again' : 'new'}. You said: ${t}. Ready.`, i = k++;
  for (const w of say.match(/\S+\s*/g)) { out({ event: 'step_update', step_update: { conversation_id: id, step_index: i, state: 'ACTIVE', step_type: 'agent_response', text_delta: w } }); await new Promise((r) => setTimeout(r, 25)); }
  out({ event: 'step_update', step_update: { conversation_id: id, step_index: i, state: 'DONE', step_type: 'agent_response', text_delta: '\n', duration_seconds: 1 } });
  out({ event: 'result', result: { conversation_id: id, status: 'SUCCESS', response: say + '\n', num_turns: n } });
}).on('close', () => process.exit(0));
