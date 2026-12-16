# Perxona Connect Kit

Give your AI agent a face. This plugin teaches Claude to write the code that connects your app to
[Perxona Connect Kit](https://github.com/XRSPACE-Inc/perxona-connect-kit): the `<sv-presenter>`
web component, which shows a Perxona 3D avatar that presents your app's text with lip-sync, emotion
and gestures, and the Perxona Connect API behind it.

## What you can ask for

- "Build a single HTML page where a Perxona avatar welcomes visitors to my bakery."
- "Add a Perxona avatar to my React app that presents each reply from our `/api/chat` route."
- "Give my existing chatbot a Perxona avatar."
- "Build a 3D interview coach whose avatar presents each question and reacts to my answers."

Claude follows the kit's rules: which of the two API keys goes where, the order the avatar starts
up in, starting playback from a click, and the errors to handle.

## What it contains

One skill, `perxona-connect` ([`skills/perxona-connect/SKILL.md`](skills/perxona-connect/SKILL.md)),
and the three code templates it starts from, in
[`skills/perxona-connect/assets/`](skills/perxona-connect/assets/):

- `starter/avatar.html`, a browser-only starter page
- `react/PerxonaAvatar.tsx`, a React avatar component
- `supabase/functions/perxona-chat/index.ts`, a serverless chatbot relay

Claude copies a template into your project and adapts it. The plugin has no MCP server,
commands, agents, hooks or scripts, and runs nothing by itself. It generates no audio, images or video. The avatar and its animation come from
the Perxona service that your app connects to, under your own Perxona account. The audio the
avatar plays is your choice: a Perxona voice, or audio your app supplies, such as a pre-recorded
clip.

## What it reads and sends

The plugin stores no data, sends nothing to any service and downloads nothing. Its instructions
and templates are all in the plugin itself.

The code Claude writes for you calls `console.perxona.ai` and loads the avatar engine from
`cdn.perxona.ai`, using API keys you create in the Perxona Console. Do not paste keys into the
chat. The **publishable** key is meant for web pages; the **secret** key belongs on a server only.

## Requirements

A free Perxona account at [console.perxona.ai](https://console.perxona.ai), and a Connect API key
created there (avatar menu → Management → Integration → Connect API keys).

## Support

Questions and bug reports:
[github.com/XRSPACE-Inc/perxona-connect-kit/issues](https://github.com/XRSPACE-Inc/perxona-connect-kit/issues).
Developer handbook: [connect.perxona.ai](https://connect.perxona.ai).

Licensed under Apache 2.0.
