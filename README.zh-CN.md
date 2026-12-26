<p align="center"><img src="media/call.webp" width="100%" alt="AI Office：四个 Claude 智能体在视频通话中用语音回答"></p>

<h1 align="center">AI Office：用语音和你的 Claude 智能体开会</h1>

<p align="center"><b>说一句 "Good morning, team"，四个 Claude Code 智能体会依次开口回答你。</b><br>
浏览器里的视频通话，运行在你自己的电脑上。不需要额外的 API key。</p>

<p align="center"><a href="README.md">English</a> · <a href="README.hi.md">हिन्दी</a> · <a href="README.es.md">Español</a></p>

https://github.com/user-attachments/assets/1d41a391-8f15-4d22-bfe5-4dfc5805adca

## 如何用语音和 Claude Code 对话？

**需要：** 已登录并有付费计划的 [Claude Code](https://claude.com/product/claude-code)，以及 [Node.js 18 或更高版本](https://nodejs.org)。

```bash
git clone https://github.com/codesiddhant/ai-office
cd ai-office
node install.mjs
node server.mjs --open-voice
```

浏览器会打开通话页面。允许使用麦克风，按下蓝色按钮，然后说："Good morning, Bruno. What can you do for me?"

`--open-voice` 需要 [uv](https://docs.astral.sh/uv/)。Mac：`curl -LsSf https://astral.sh/uv/install.sh | sh`  Windows PowerShell：`powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"`

最简单的办法，直接告诉 Claude Code：*Set up https://github.com/codesiddhant/ai-office for me and start it.*

## 团队里有谁？

| | 智能体文件 | 工作 |
|---|---|---|
| Bruno | `movie-maker` | 影片和短视频 |
| Charlie | `publisher` | 发布日历和文案 |
| Rocky | `dm-desk` | 评论和私信 |
| Max | `client-desk` | 客户邮件和会议记录 |

叫谁的名字，谁就回答。说 "Team"，四个一起工作，依次回答。`.claude/agents` 里你自己的智能体也会出现在通话中。

## 语音是怎么实现的？

听：[Whisper large-v3-turbo](https://github.com/openai/whisper)（MIT）。说：[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M)（Apache 2.0）。两者都是开源模型，在你的电脑上运行，你的声音不会离开电脑。英语和印地语由 Kokoro 朗读；其他语言由系统自带的声音朗读。首次启动会下载约 2 GB 的模型。

## 智能体在通话中能做什么？

听、读、规划和回答。凡是需要你同意的操作（修改文件、发布、发送、删除）都会被拒绝。如果允许它们在办公文件夹里写文件：`node server.mjs --open-voice --may-write`

完整说明：[English README](README.md) · [分步指南（英文）](https://www.siddhantgour.com/guides/ai-team-in-claude?utm_source=github&utm_medium=readme-zh) · [@codesiddhant](https://www.instagram.com/codesiddhant)

喜欢的话，请点上方的 **⭐ Star**。

**许可：** 可免费使用，也可用于商业工作；禁止转售或再分发，见 [LICENSE](LICENSE)。AI Office 不是 Anthropic 的产品。
