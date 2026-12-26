<p align="center"><img src="media/call.webp" width="100%" alt="AI Office: चार Claude agents video call में आवाज़ से जवाब देते हैं"></p>

<h1 align="center">AI Office: अपने Claude agents से आवाज़ में बात करो</h1>

<p align="center"><b>बोलो "Good morning, team"। चार Claude Code agents बारी-बारी से, बोलकर जवाब देते हैं।</b><br>
Browser में एक video call, आपके अपने computer पर। हिन्दी, Hinglish और English। कोई अलग API key नहीं।</p>

<p align="center"><a href="README.md">English</a> · <a href="README.zh-CN.md">简体中文</a> · <a href="README.es.md">Español</a></p>

https://github.com/user-attachments/assets/1d41a391-8f15-4d22-bfe5-4dfc5805adca

## Claude Code से आवाज़ में कैसे बात करें?

**चाहिए:** [Claude Code](https://claude.com/product/claude-code) (paid Claude plan के साथ, sign in किया हुआ) और [Node.js 18 या नया](https://nodejs.org)।

```bash
git clone https://github.com/codesiddhant/ai-office
cd ai-office
node install.mjs
node server.mjs --open-voice
```

Browser में call खुल जाएगी। Microphone allow करो, नीला button दबाओ और बोलो: **"ब्रूनो, आप मेरे लिए क्या कर सकते हो?"**

`--open-voice` के लिए [uv](https://docs.astral.sh/uv/) चाहिए। Mac: `curl -LsSf https://astral.sh/uv/install.sh | sh`  Windows PowerShell: `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"`

सबसे आसान: Claude Code से बोलो, *Set up https://github.com/codesiddhant/ai-office for me and start it.*

## Team में कौन है?

| | Agent file | काम |
|---|---|---|
| Bruno | `movie-maker` | films और reels |
| Charlie | `publisher` | calendar और captions |
| Rocky | `dm-desk` | comments और messages |
| Max | `client-desk` | client के mail और meeting notes |

नाम लो और वही जवाब देगा। "Team" बोलो और चारों जवाब देंगे। आपके अपने agents (`.claude/agents`) भी call में आ जाते हैं।

## हिन्दी कैसे काम करती है?

सुनने के लिए [Whisper large-v3-turbo](https://github.com/openai/whisper) (MIT), बोलने के लिए [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0)। दोनों open source हैं और आपके computer पर चलते हैं, आपकी आवाज़ बाहर नहीं जाती। एक ही वाक्य में हिन्दी और English दोनों चलते हैं। तमिल, तेलुगु, मराठी, बंगाली, गुजराती, कन्नड़, मलयालम, पंजाबी और उर्दू में भी बोल सकते हो। पहली बार लगभग 2 GB download होता है।

## Agents call में क्या कर सकते हैं?

सुनना, पढ़ना, plan बनाना और जवाब देना। जिस काम में आपकी हाँ चाहिए (file बदलना, post करना, भेजना, delete करना) वो call में नहीं होता। Office folder में लिखने देना हो तो: `node server.mjs --open-voice --may-write`

पूरी जानकारी: [English README](README.md) · [Step by step guide](https://www.siddhantgour.com/guides/ai-team-in-claude?utm_source=github&utm_medium=readme-hi) · [@codesiddhant](https://www.instagram.com/codesiddhant)

अच्छा लगा तो ऊपर **⭐ Star** दबा दो।

**Licence:** इस्तेमाल free है, paid काम के लिए भी। बेचना या आगे बाँटना मना है: [LICENSE](LICENSE)। AI Office Anthropic का product नहीं है।
