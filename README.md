<p align="center"><img src="media/call.webp" width="100%" alt="AI Office demo: four Claude agents in a video call answer by voice, a bear, a chimpanzee, a raccoon and a bull, each with name and job"></p>

<h1 align="center">AI Office: talk to your Claude or Antigravity agents by voice</h1>

<p align="center"><b>Say "Good morning, team". Four agents answer you, one after the other, aloud.</b><br>
A video call in your browser, on your own computer. English, Hindi and Hinglish. Works with Claude Code and Google Antigravity. No API key needed.</p>

<p align="center"><a href="#how-do-i-talk-to-claude-code-by-voice"><b>Start: one file, one drag</b></a> · <a href="#can-i-watch-it-first">Demo</a> · <a href="#does-it-speak-hindi-and-hinglish">Hindi</a> · <a href="#how-do-i-bring-my-own-claude-agents">Your own agents</a> · <a href="#is-my-voice-private">Privacy</a> · <a href="https://www.siddhantgour.com/guides/ai-team-in-claude?utm_source=github&utm_medium=readme">Full guide</a></p>

<p align="center"><a href="README.hi.md">हिन्दी</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.es.md">Español</a></p>

<p align="center"><img src="https://img.shields.io/badge/Claude_Code-agents-d97757" alt="Claude Code agents"> <img src="https://img.shields.io/badge/voice-both_ways-1a73e8" alt="Voice both ways"> <img src="https://img.shields.io/badge/speech-Whisper_%2B_Kokoro-2f7bff" alt="Whisper and Kokoro"> <img src="https://img.shields.io/badge/speaks-Hindi_%2B_Hinglish_%2B_English-ff9933" alt="Hindi and Hinglish"> <img src="https://img.shields.io/badge/runs-on_your_computer-1f9d57" alt="Runs on your computer"> <a href="LICENSE"><img src="https://img.shields.io/badge/license-free_to_use%2C_not_for_resale-ff5a1f" alt="License: free to use, not for resale"></a></p>

## Can I watch it first?

https://github.com/user-attachments/assets/1d41a391-8f15-4d22-bfe5-4dfc5805adca

Turn the sound on. Recorded in the app, on a Mac, with the open voice. Waiting times are cut shorter; the jobs they talk about are examples.

## What is AI Office?

You already have Claude. This gives it a face, a name and a voice, four times.

- **Bruno** makes films and reels. **Charlie** keeps your calendar and writes captions. **Rocky** looks after comments and messages. **Max** prepares client mails and meeting notes.
- They are normal **Claude Code subagents**: small text files in `.claude/agents`. They also work in the terminal and in the Claude desktop app.
- You speak, **Whisper** writes it down, Claude answers, **Kokoro** speaks. The voice starts while Claude is still writing.
- Your own agents get a tile in the call too.

## How do I talk to Claude Code by voice?

**You need:** [Claude Code](https://claude.com/product/claude-code) with a paid Claude plan, **or** [Google Antigravity](https://antigravity.google) (best with Google AI Pro, a free account works with a small weekly limit). One of the two is enough.

1. Download **[SKILL.md](https://www.siddhantgour.com/guides/office/AI-Office.md)**, one small file.
2. Drag it into Claude (the **Code** tab) or into Antigravity.
3. Write: **"Set it up"**.

Your agent installs what is missing, asks for your yes and opens the office. Allow the microphone, press the blue button and say: **"Good morning, Bruno. What can you do for me?"** Next time double-click **AI Office** on your desktop.

No file? Say this instead: *Set up https://github.com/codesiddhant/ai-office for me and start it.*

By hand, with [Node.js 18 or newer](https://nodejs.org):

```bash
git clone https://github.com/codesiddhant/ai-office
cd ai-office
node setup.mjs --start            # hires the four agents, puts the icon on your desktop, opens the call
```

`setup.mjs` never overwrites an agent file of yours. No plan at all? [Two free ways](https://www.siddhantgour.com/guides/ai-team-in-claude?utm_source=github&utm_medium=readme#need).

## Can I get a better voice, with Gemini or ElevenLabs?

Yes. Press **Voice** in the office and choose. You can change it every day.

| | Sounds | Cost | Your voice goes to |
|---|---|---|---|
| Browser | fine, ready at once | free | Google (Chrome) or Microsoft (Edge) |
| Open source: Whisper and Kokoro | good, Hindi and English | free, fetches 2 GB once, needs [uv](https://docs.astral.sh/uv/) | nobody, it stays on your computer |
| Gemini | like a person, over 100 languages | your own [key](https://aistudio.google.com/apikey), Google has a free tier | Google |
| ElevenLabs | the voices of your own account | your own [key](https://elevenlabs.io/app/developers/api-keys), uses your credits | ElevenLabs |

Paste a key only into that window, never into a chat. It lies in `~/.ai-office/settings.json`, readable for you alone, goes to no other company, and the page never shows it again. **Forget the saved key** takes it away.

## Can I talk to several Claude agents at once?

Yes. That is what it is for.

| You | What happens |
|---|---|
| "Team, what is done?" | all four work at the same time and answer one after the other |
| "Bruno, how long will the film take?" | Bruno answers, and stays the one you talk to |
| click on a face | you talk to that agent |
| **Morning meeting** | everybody says what is done, what is next and what needs your yes |
| space bar | speak, or cut in while somebody talks |
| **Stop** or Esc | silence at once; the talk goes on where it was |
| **Hands free** | the microphone opens again after every answer |

## Does it speak Hindi and Hinglish?

Yes, also mixed in one sentence: *"चार्ली, कल की पहली reel कितने बजे जाएगी?"* You ask in Hindi, the agent answers in Hindi.

| | Open source model | Languages | Licence |
|---|---|---|---|
| Hears you | [Whisper large-v3-turbo](https://github.com/openai/whisper) | Hindi, Hinglish, English, Tamil, Telugu, Marathi, Bengali, Gujarati, Kannada, Malayalam, Punjabi, Urdu | MIT |
| Speaks | [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) through [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) | Hindi and English, every agent with his own voice | Apache 2.0, MIT |

You can speak Tamil or Bengali too; answers in those languages are spoken by the voices of your computer. The first start fetches the models, about 2 GB. After that the office opens quickly.

## How do I bring my own Claude agents?

Every agent file in `.claude/agents` gets a tile, in your home folder or in your office folder (with Antigravity: `~/.gemini/config/agents` or `.agents/agents`). Give it a name, a job, a face and a voice in `office.json`:

```json
"my-agent": { "title": "Asha", "job": "Research Agent", "hindi": "hf_alpha", "english": "af_heart", "call": ["asha", "आशा"] }
```

[All Kokoro voices](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) · [How to write a Claude Code agent](https://code.claude.com/docs/en/sub-agents)

## What may the agents do in the call?

They listen, read, plan and answer. Whatever would need your yes, such as changing a file, posting, sending or deleting, is refused, because nobody sits there to click it. Only what you have already allowed in your own Claude settings goes through. If they may write files inside your office folder:

```bash
node server.mjs --may-write
```

The office folder is `my-office` in your home folder. Another one: `node server.mjs /path/to/folder`. For big jobs, such as rendering a film, use Claude Code itself; the agents are the same.

## Is my voice private?

| Voice | Your voice | The text | Their voices |
|---|---|---|---|
| Open source | stays on your computer | goes to Claude or Google, through your own Claude Code or Antigravity | made on your computer |
| Browser | turned into text by Google (Chrome) or Microsoft (Edge) | the same | made by your computer or browser |
| Gemini, ElevenLabs | turned into text by that company | the same | made by that company, from the text of the answers |

The page can only be opened on this computer, and only with the key in its address, which is new at every start.

## What does it cost?

AI Office: nothing. The voice: nothing, unless you choose Gemini or ElevenLabs with your own key. Claude or Antigravity: every answer counts towards the plan you already have. Four agents use more of it than one.

## How is it different from other voice tools for Claude?

Read on 26 December 2026.

| | AI Office | `/voice` in Claude Code | Talk to Claude (desktop, beta) | VoiceMode |
|---|---|---|---|---|
| Several agents in one call, each with a name, a face and a voice | ✅ | – | – | – |
| Claude answers aloud | ✅ | – | ✅ | ✅ |
| Your voice can stay on your computer | ✅ | – | – | ✅ |
| Call an agent by name | ✅ | – | – | – |
| Works from a page in the browser | ✅ | – | – | – |
| Extra key | none | none | none | none with local speech |

All four are good at what they do. Take `/voice` when you only want to dictate, and AI Office when you want the whole team in the room.

## If something does not work

- **"I cannot find the claude command"**: install Claude Code, open a new terminal window, start again.
- **An answer says you are not signed in**: type `claude` in the terminal and sign in, then start again.
- **"The open voice needs uv"**: run the line for your computer above, open a new terminal window, start again.
- **It takes long to hear me**: on Windows and on older Macs the hearing runs on the processor. A smaller ear is quicker: `AI_OFFICE_WHISPER=small node server.mjs --open-voice` (PowerShell: `$env:AI_OFFICE_WHISPER="small"; node server.mjs --open-voice`).
- **It does not hear me at all**: allow the microphone at the left of the address bar.
- **"Another program uses port 4321"**: take another door: `AI_OFFICE_PORT=4400 node server.mjs`
- **Both Claude Code and Antigravity are here, and you want the other one**: `node server.mjs --antigravity` or `node server.mjs --claude`
- **You use Free Claude Code**: `node setup.mjs --with=fcc-claude`, once

Tested on a Mac with an Apple chip and Claude Code. Antigravity, Gemini and ElevenLabs follow their official documentation of December 2026 and were tested against stand-ins (`node test/voices.mjs`). You run it on Windows or Linux, or with one of these? Tell me how it went in [Issues](https://github.com/codesiddhant/ai-office/issues).

## How do I make them do real work?

An agent is as good as the skill it carries. These are the two behind [the reel](https://www.instagram.com/codesiddhant):

- **[3D Animator](https://www.siddhantgour.com/store/3d-animator?utm_source=github&utm_medium=ai-office#buy-characters)** for Bruno: whole 3D films in code, with a voice, music and a sound for every step.
- **[Post on Social](https://www.siddhantgour.com/store/post-on-social?utm_source=github&utm_medium=ai-office)** for Charlie and Rocky: posting, scheduling and comment to DM.

## Like it?

Press **⭐ Star** at the top, so that you find it again and others find it too. Questions and new ideas: [Issues](https://github.com/codesiddhant/ai-office/issues). More of this every day: [@codesiddhant](https://www.instagram.com/codesiddhant).

## Licence

Free to use, also for paid work. Not for resale, and not to be passed on, changed or unchanged: see [LICENSE](LICENSE). Whisper, Kokoro, uv, Claude Code and Node.js are not part of this repository and keep their own licences. AI Office is not made or endorsed by Anthropic. Claude is a trademark of Anthropic.
