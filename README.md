<p align="center"><img src="media/office.jpg" width="100%" alt="AI Office: a video call with four Claude agents, a bear, a chimpanzee, a raccoon and a bull, each with name and job"></p>

<h1 align="center">AI Office: talk to your Claude agents</h1>

<p align="center"><b>You speak. The agent answers aloud, while Claude is still writing.</b><br>
Four agents with a name, a job and a face. On your own computer, in your browser, with the Claude plan you already have.</p>

<p align="center"><a href="https://www.siddhantgour.com/guides/ai-team-in-claude?utm_source=github&utm_medium=readme"><b>The full guide</b></a> · <a href="https://www.instagram.com/codesiddhant">@codesiddhant</a> · <a href="LICENSE">free to use, not for resale</a></p>

## What you need

- **Claude Code**, signed in, with a paid Claude plan. Mac: `curl -fsSL https://claude.ai/install.sh | bash`  Windows PowerShell: `irm https://claude.ai/install.ps1 | iex`  Then type `claude` once and sign in.
- **Node.js 18 or newer**: https://nodejs.org
- **Chrome or Edge** for the microphone. In other browsers you can type.

No other key, no other account, nothing to install from npm.

## Start in three steps

```bash
git clone https://github.com/codesiddhant/ai-office
cd ai-office
node install.mjs
```

```bash
node server.mjs
```

Your browser opens the call. Allow the microphone, press the blue button and say: **"Good morning, Bruno. What can you do for me?"**

No git? Press **Code, Download ZIP** at the top of this page, unzip it and run the last two commands in that folder. Or tell Claude Code: *Set up https://github.com/codesiddhant/ai-office for me and start it.*

## How to talk

| You | What happens |
|---|---|
| "Bruno, …", "Charlie, …", "Rocky, …", "Max, …" | that agent answers. He stays the one you talk to |
| "Team, …" | all four work at the same time and answer one after the other |
| click on a face | you talk to that agent |
| **Morning meeting** | everybody says what is done, what is next and what needs your yes |
| space bar | speak, or cut in while somebody talks |
| **Stop** or Esc | silence at once; the talk goes on where it was |
| **Hands free** | the microphone opens again after every answer |

English and Hindi both work: choose the language you speak at the bottom. The answers are in the language in which you asked.

## Your team

| Face | Agent file | Job |
|---|---|---|
| Bruno | `movie-maker` | films and reels |
| Charlie | `publisher` | calendar and captions |
| Rocky | `dm-desk` | comments and messages |
| Max | `client-desk` | client mails and meeting notes |

These are normal Claude Code agents. `install.mjs` puts them into `.claude/agents` in your home folder, so they also work in the terminal and in the Claude desktop app. It never overwrites a file of yours.

**Your own agents come to the call too.** Every agent file in `.claude/agents` gets a tile. Give it a name, a job and a voice in `office.json`.

## What they may do

In the call they listen, read, plan and answer. Whatever would need your yes, such as changing a file, posting, sending or deleting, is refused, because nobody sits there to click it. Only what you have already allowed in your own Claude settings goes through. If they may write files inside your office folder, start with:

```bash
node server.mjs --may-write
```

The office folder is `my-office` in your home folder. Another one: `node server.mjs /path/to/folder`. For big jobs, such as rendering a film, use Claude Code itself; the agents are the same.

## Where your words go

- **Your voice:** Chrome and Edge turn speech into text on Google's or Microsoft's servers. That is how these browsers work.
- **The text:** goes to Claude, through your own Claude Code.
- **Their voices:** are made by your computer. Voices with "Online" in the name are made by Microsoft.
- **The page:** can only be opened on this computer, and with the key in the address, which is new at every start.

It costs nothing extra, but every answer counts towards your Claude plan. Four agents use more than one.

## If something does not work

- **"I cannot find the claude command"**: install Claude Code, open a new terminal window, start again.
- **An answer says you are not signed in**: type `claude` in the terminal and sign in, then start again.
- **No sound in Hindi**: add a Hindi voice. Mac: System Settings, Accessibility, Spoken Content, System voice, Manage voices. Windows: Settings, Time and language, Speech, Add voices.
- **It does not hear you**: allow the microphone at the left of the address bar, and use Chrome or Edge.
- **"The office is open already"**: close the other terminal window. Or take another door: `AI_OFFICE_PORT=4400 node server.mjs`

Only one Claude on the line? Claude Code can do that by itself: `/voice` in the terminal writes down what you say, and the desktop app has a **Talk to Claude** button in the Code tab (beta), if your account shows it. AI Office brings the whole team into the call, each with a name, a face and a voice.

## Make them do real work

An agent is as good as the skill it carries. These are the two behind the reel:

- **[3D Animator](https://www.siddhantgour.com/store/3d-animator?utm_source=github&utm_medium=ai-office#buy-characters)** for Bruno: whole 3D films in code, with a voice, music and a sound for every step.
- **[Post on Social](https://www.siddhantgour.com/store/post-on-social?utm_source=github&utm_medium=ai-office)** for Charlie and Rocky: posting, scheduling and comment to DM.

## Licence

Free to use, also for paid work. Not for resale, and not to be passed on, changed or unchanged: see [LICENSE](LICENSE). AI Office is not made or endorsed by Anthropic. Claude is a trademark of Anthropic.
