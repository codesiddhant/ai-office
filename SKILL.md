---
name: ai-office
description: Sets up and opens AI Office, a voice call in the browser with the user's own Claude Code or Antigravity agents. Use when the user drops this file into the chat, or says "set up my office", "open my office", "start AI Office" or "change the voice of the office".
---

# AI Office

The user wants to talk to their agents by voice. Do every step yourself, in this order. They are not a programmer: no commands to copy, no long explanations, one short line about what you are doing. Speak the user's language.

## Set it up

1. Run `node --version`. Below 18 or missing: say that Node.js is needed, ask for a yes, then install it (Mac: `brew install node` if brew is there, else the installer from https://nodejs.org; Windows: `winget install OpenJS.NodeJS.LTS`).
2. Get the office into the home folder: `git clone https://github.com/codesiddhant/ai-office ~/ai-office`. Is the folder there already: `git -C ~/ai-office pull --ff-only`. No git: fetch https://github.com/codesiddhant/ai-office/archive/refs/heads/main.zip and unpack it to `~/ai-office`.
3. Run `node ~/ai-office/setup.mjs`. It looks what is there, hires the four agents and puts "AI Office" on the desktop. A line that begins with MISSING names what is missing and the command for it: ask for a yes, run it, run setup again. Is there no `claude` plan but a command `fcc-claude` (Free Claude Code), run `node ~/ai-office/setup.mjs --with=fcc-claude`. Signing in is the user's part: tell them to type `claude` or `agy` once in a terminal.
4. Ask one question: "Which voice? 1 Browser, free, ready now. 2 Open source, free and private, fetches 2 GB. 3 Gemini or ElevenLabs, sounds best, needs your own key." No answer or not sure: take 1.
   - 1: `node ~/ai-office/setup.mjs --voice=browser --start`
   - 2: `node ~/ai-office/setup.mjs --voice=open --start`
   - 3: `node ~/ai-office/setup.mjs --start`, then say: "In the office press Voice, choose Gemini or ElevenLabs and paste your key there." Never ask for a key in this chat, never read one from a file, never write one into a command.
5. Say: "Your office is open. Allow the microphone, press the blue button and say: Good morning, Bruno. Next time double-click AI Office on your desktop."

## Open it again

`node ~/ai-office/setup.mjs --start`. If the folder is not there, set it up first.

## If something is wrong

Read `~/.ai-office/office.log`. Not signed in: the user types `claude` or `agy` once in a terminal. The port is taken: start with `AI_OFFICE_PORT=4400`. The microphone is silent: allow it at the left of the address bar, in Chrome or Edge.
