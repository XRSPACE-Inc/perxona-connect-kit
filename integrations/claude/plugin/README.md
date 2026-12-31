# Perxona Connect Kit

Give your AI agent a face. This plugin teaches Claude to write the code that connects your app to
[Perxona Connect Kit](https://github.com/XRSPACE-Inc/perxona-connect-kit): the `<sv-presenter>`
web component, which shows a Perxona 3D avatar that presents your app's text with lip-sync, emotion
and gestures, and the Perxona Connect API behind it.

## What you can ask for

- "I have no Perxona account yet. Help me make a web page with an avatar that welcomes visitors."
- "Build a single HTML page where a Perxona avatar welcomes visitors to my bakery."
- "Add a Perxona avatar to my React app that presents each reply from our `/api/chat` route."
- "Give my existing chatbot a Perxona avatar."
- "Build a 3D interview coach whose avatar presents each question and reacts to my answers."

Claude follows the kit's rules: which of the two API keys goes where, the order the avatar starts
up in, starting playback from a click, and the errors to handle. If you are new to Perxona, it
walks you through setup one step at a time: it gives you the sign-up link, asks you to paste your
publishable key, offers three avatars to pick from, and hands you a finished file with everything
filled in.

## What it contains

One skill, `perxona-connect` ([`skills/perxona-connect/SKILL.md`](skills/perxona-connect/SKILL.md)).
It is instructions only, written in Markdown. The plugin has no MCP server, commands, agents,
hooks, scripts or code files, and runs nothing by itself. It generates no audio, images or
video. The avatar and its animation come from the Perxona service that your app connects to,
under your own Perxona account. The audio the avatar plays is your choice: a Perxona voice, or
audio your app supplies, such as a pre-recorded clip.

## What it reads and sends

The plugin stores no data, sends nothing to any service and downloads nothing. All its
instructions are in `SKILL.md`. If you want to use your own avatar, Claude links you to the
[uploader guide](https://connect.perxona.ai/#vrm-uploader), and you run the uploader yourself.

The code Claude writes for you calls `console.perxona.ai` and loads the avatar engine from
`cdn.perxona.ai`, using API keys you create in the Perxona Console. The **publishable** key is
meant for web pages: paste it into the chat when Claude asks, and Claude writes it into the code
for you. Never paste the **secret** key: it belongs on a server only, and Claude never asks for it.
The Perxona service handles your data under the
[Perxona privacy policy](https://www.perxona.ai/legal/privacy-policy).

## Requirements

A free Perxona account at [console.perxona.ai](https://console.perxona.ai), and a Connect API key
created there (avatar menu → Management → Integration → Connect API keys).

## Support

Questions and bug reports:
[github.com/XRSPACE-Inc/perxona-connect-kit/issues](https://github.com/XRSPACE-Inc/perxona-connect-kit/issues).
Developer handbook: [connect.perxona.ai](https://connect.perxona.ai).

Licensed under Apache 2.0.
