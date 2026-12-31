# Perxona Connect Kit

Give your AI agent a face: a 3D avatar on your web page that presents your text with lip-sync,
emotion and gestures.

## Start here

After you install the plugin, open a new chat and type:

> **Use Perxona Connect Kit to create an avatar that answers my customers' questions.**

You can write it in any language, and in any kind of session: a chat, Cowork or Claude Code. Claude
gives you one link, and you paste back one key:

1. **Sign up or sign in** at that link, and create a key there.
2. **Paste the key** into the chat.
3. **Open the page** Claude hands you. In a chat, download the file and double-click it. The avatar
   makes its entrance on a full-screen stage and greets your visitors.

Then let visitors type to it. This part runs a small program on your computer, so it needs the
**Code** tab of the Claude desktop app. If you started in a chat, Claude gives you a line to paste
there. You create one more key, of the type **Secret**, and paste it into a page that Claude opens on
your own computer, never into the chat. A chat window appears beside the avatar, and a Perxona
chatbot answers whatever they type. Tell Claude about your business, and it teaches the chatbot.

Claude can also add another character, your own 3D character, your own AI, or put the page on your
website.

## More things to ask for

- "Make a web page where a Perxona avatar welcomes visitors to my bakery."
- "Give my existing chatbot a Perxona avatar."
- "Build a 3D interview coach whose avatar presents each question and reacts to my answers."
- "Add a Perxona avatar to my React app that presents each reply from our `/api/chat` route."

## For developers

The plugin teaches Claude to write the code that connects your app to
[Perxona Connect Kit](https://github.com/XRSPACE-Inc/perxona-connect-kit): the `<sv-presenter>`
web component, which shows the avatar, and the Perxona Connect API behind it. In your codebase,
Claude follows the kit's rules: which of the two API keys goes where, the order the avatar starts
up in, starting playback from a click, and the errors to handle.

## What it contains

One skill, `perxona-connect` ([`skills/perxona-connect/SKILL.md`](skills/perxona-connect/SKILL.md)).
It is instructions only, written in Markdown: the three steps, one
[ready-made web page](skills/perxona-connect/references/page.md), the
[chat server](skills/perxona-connect/references/chat.md) for the second stage, and
[`next-steps.md`](skills/perxona-connect/references/next-steps.md) for what comes after. The plugin
has no MCP server, commands, agents, hooks, scripts or code files, and runs nothing by itself. It
generates no audio, images or video. The avatar and its animation come from the Perxona service
that your app connects to, under your own Perxona account. The audio the avatar plays is your
choice: a Perxona voice, or audio your app supplies, such as a pre-recorded clip.

## What it reads and sends

The plugin stores no data, sends nothing to any service and downloads nothing. All its
instructions are in the skill's folder. If you want to use your own avatar, Claude links you to the
[uploader guide](https://connect.perxona.ai/#vrm-uploader), and you run the uploader yourself.

The code Claude writes for you calls `console.perxona.ai` and loads the avatar engine from
`cdn.perxona.ai`, using API keys you create in the Perxona Console. The **publishable** key is
meant for web pages: paste it into the chat when Claude asks, and Claude writes it into the code
for you. Never paste the **secret** key into the chat: it belongs on a server only. If you add the
chat window, you paste it into a page on your own computer. The small server Claude writes for you
keeps it there in a file named `secret-key.txt`, sends it only to the Perxona API, answers on that
computer only, and creates one chatbot in your Perxona account. What visitors type goes to that
chatbot.

The Perxona service handles your data under the
[Perxona privacy policy](https://www.perxona.ai/legal/privacy-policy).

## Requirements

A free Perxona account at [console.perxona.ai](https://console.perxona.ai), and a Connect API key
created there (avatar menu → Management → Integration → Connect API keys). The chat window also needs
[Node.js](https://nodejs.org) 18 or newer on your computer.

## Support

Questions and bug reports:
[github.com/XRSPACE-Inc/perxona-connect-kit/issues](https://github.com/XRSPACE-Inc/perxona-connect-kit/issues).
Developer handbook: [connect.perxona.ai](https://connect.perxona.ai).

Licensed under Apache 2.0.
