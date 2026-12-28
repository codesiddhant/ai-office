<p align="center"><img src="media/call.webp" width="100%" alt="AI Office: cuatro agentes de Claude responden por voz en una videollamada"></p>

<h1 align="center">AI Office: habla con tus agentes de Claude</h1>

<p align="center"><b>Di "Good morning, team". Cuatro agentes de Claude Code te responden en voz alta, uno tras otro.</b><br>
Una videollamada en tu navegador, en tu propio ordenador. Sin otra clave de API.</p>

<p align="center"><a href="README.md">English</a> · <a href="README.hi.md">हिन्दी</a> · <a href="README.zh-CN.md">简体中文</a></p>

https://github.com/user-attachments/assets/1d41a391-8f15-4d22-bfe5-4dfc5805adca

## ¿Cómo hablo por voz con Claude Code?

**Necesitas:** [Claude Code](https://claude.com/product/claude-code) con un plan de pago de Claude **o** [Google Antigravity](https://antigravity.google) (mejor con Google AI Pro; una cuenta gratuita funciona con un límite semanal pequeño).

1. Descarga **[este archivo pequeño](https://www.siddhantgour.com/guides/office/AI-Office.md)**.
2. Arrástralo a Claude (pestaña **Code**) o a Antigravity.
3. Escribe: **"Set it up"**. Tu agente hace el resto.

A mano, con [Node.js 18 o más nuevo](https://nodejs.org):

```bash
git clone https://github.com/codesiddhant/ai-office
cd ai-office
node setup.mjs --start
```

Se abre la llamada en el navegador. Permite el micrófono, pulsa el botón azul y di: **"Good morning, Bruno. What can you do for me?"** La próxima vez haz doble clic en **AI Office** en tu escritorio.

**¿Una voz mejor?** Pulsa **Voice** en la oficina: navegador (gratis), código abierto (gratis y privada, 2 GB), Gemini o ElevenLabs (con tu propia clave). Pega la clave solo en esa ventana, nunca en un chat.

## ¿Quién está en el equipo?

| | Archivo del agente | Trabajo |
|---|---|---|
| Bruno | `movie-maker` | películas y reels |
| Charlie | `publisher` | calendario y textos |
| Rocky | `dm-desk` | comentarios y mensajes |
| Max | `client-desk` | correos de clientes y notas de reuniones |

Di un nombre y ese agente responde. Di "Team" y responden los cuatro. Tus propios agentes de `.claude/agents` también entran en la llamada.

## ¿Qué voz usa?

Te escucha [Whisper large-v3-turbo](https://github.com/openai/whisper) (MIT) y habla [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0). Los dos son de código abierto y funcionan en tu ordenador: tu voz no sale de él. Kokoro habla aquí en inglés e hindi; en español hablan las voces de tu ordenador. La primera vez se descargan unos 2 GB.

## ¿Qué pueden hacer los agentes en la llamada?

Escuchar, leer, planificar y responder. Lo que necesita tu permiso (cambiar archivos, publicar, enviar, borrar) se rechaza. Para que escriban en la carpeta de la oficina: `node server.mjs --may-write`

Todo lo demás: [README en inglés](README.md) · [Guía paso a paso (en inglés)](https://www.siddhantgour.com/guides/ai-team-in-claude?utm_source=github&utm_medium=readme-es) · [@codesiddhant](https://www.instagram.com/codesiddhant)

¿Te gusta? Pulsa **⭐ Star** arriba.

**Licencia:** uso gratuito, también para trabajos pagados. Prohibido revenderlo o redistribuirlo: [LICENSE](LICENSE). AI Office no es un producto de Anthropic.
