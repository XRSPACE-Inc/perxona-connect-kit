---
name: perxona-connect
description: Write the integration code that adds a Perxona 3D avatar to apps and AI agents with Perxona Connect Kit (the sv-presenter web component and the Perxona Connect API). Use when the user wants to add a Perxona avatar, give an AI agent a Perxona avatar as its face, wire present() / initializeWithConnectKey(), handle Connect API keys, or build on the perxona-connect-kit repo or its Express sample.
---

# Perxona Connect Kit

Perxona gives an AI agent a face: a 3D avatar, run by the Perxona service, that presents the text
your app sends it with lip-sync, emotion and gestures. The audio is either a Perxona voice
(`voiceId` with `present()`) or audio the app supplies, such as a pre-recorded clip
(`presentWithAudio()`).
This skill helps you write the integration code; it generates no media itself. The browser part
is the `<sv-presenter>` web component; the server part is the Connect API.
Repo: https://github.com/XRSPACE-Inc/perxona-connect-kit

Everything this skill needs is in this folder: this file and the templates under `assets/`. Do
not download other files to follow. For anything this skill does not cover, point the user to
the developer handbook at https://connect.perxona.ai.

## The one rule: two keys

| Key | Where it lives | Can do |
| --- | --- | --- |
| **Publishable** | Browser. Meant to be readable. | Read avatars, scenes, voices, motions. Send text to the avatar with `present()`. |
| **Secret** | Server only. Never in frontend code, chat, logs or a commit. | Everything above, plus chat with or manage Perxona chatbots, read credit usage. |

- Both start with `pxc_` and look identical. The upstream accepts either in either slot, so a
  swap fails silently. Only the Perxona Console shows the type. When the user hands you a key,
  ask which one it is.
- Leave the **secret** key's allowed domains empty (server calls send no `Origin`, so a
  restricted secret key fails every call). Restrict the **publishable** key's domains before
  sharing a page: `*.example.com` covers subdomains only, not the apex.
- Keys are created in the Perxona Console: avatar menu (top right) → Management → Integration →
  Connect API keys. Each is shown once.
- Auth header is `X-Connect-Key: <key>`. Never also send `Authorization`: the API answers 400.

## Pick the path

The templates in this skill's `assets/` folder:

| File | What it is |
| --- | --- |
| `assets/starter/avatar.html` | One HTML page, no server, publishable key only |
| `assets/react/PerxonaAvatar.tsx` | React component, publishable key only |
| `assets/supabase/functions/perxona-chat/index.ts` | Serverless relay that holds the secret key for a Perxona chatbot |

1. **No backend** (static page, an app builder, a hackathon prototype, a file the user downloads):
   use the publishable key directly in the page. Copy `assets/starter/avatar.html` (plain HTML)
   or `assets/react/PerxonaAvatar.tsx` (React) into the user's project and keep its logic; do
   not rewrite the loader.
2. **They need a Perxona chatbot without a server of their own**: a serverless relay holds
   the secret key. Start from `assets/supabase/functions/perxona-chat/index.ts`
   (Supabase/Deno; port it to the user's platform if needed).
3. **The user has a server**: use one of the browser templates above for the page, and put
   every call that needs the secret key in a server route of their own, shaped like the relay.
   If the user is already working in a clone of the perxona-connect-kit repo, its
   `samples/express/public/demos/embed/` is a fuller example (a few hundred lines). Do not
   fork `demos/studio/`: it is a tool of well over a thousand lines, not a template.

In a chat app's preview (a claude.ai artifact, for example), the presenter engine from
`cdn.perxona.ai` usually cannot load. Write a complete `.html` file for the user to download
and open or host, and say so.

## Integration, in order

```js
// 1. Region must match the user's Console account: "asia" or "eu". API and engine must agree.
const API = `https://console.perxona.ai/${region}/api/v1/connect`;
const PRESENTER_URL = `https://cdn.perxona.ai/${region}/prod/connect/latest/widget/entry/presenter.js`;

// 2. Declare <sv-presenter> in the DOM, then load the engine ONCE as a module script.
//    There is no npm runtime package (@perxona/presenter-types is types only).
//    The engine defines the element a moment AFTER its script's onload fires, so wait:
await customElements.whenDefined("sv-presenter"); // else initializeWithConnectKey is undefined

// 3. Listen BEFORE initializing: Ready and Failed are only ever events. Failed arrives AFTER
//    initializeWithConnectKey() resolves, when the stage cannot come up; e.detail.message says why.
presenter.addEventListener("PRESENTER_STATUS", (e) => {
  if (e.detail.status === "Ready") enableUi();
  if (e.detail.status === "Failed") showError(e.detail.message); // initialize again to retry
});
presenter.addEventListener("CONNECT_KEY_REJECTED", () => showKeyError()); // never retry

// 4. Target: avatar + scene go together; present() needs a voiceId. If the user gave no IDs,
//    read the first of each with the publishable key:
//    GET /assets/avatars → items[].avatar_id, GET /assets/scenes → items[].scene_id,
//    GET /voices → items[].id   (paged: ?page=&size=, size max 100)
await presenter.initializeWithConnectKey(publishableKey, { avatarId, sceneId, voiceId });

// 5. In the click/submit handler, FIRST, before any await:
await presenter.resumeAudioPlayback();
// 6. Then get the reply from any brain and present it.
const result = await presenter.present(replyText);
if (!result.success) console.warn(result.code, result.message);
```

Facts that cause most bugs:

- The avatar cannot start presenting on page load: browsers block playback until a user gesture.
  Until `resumeAudioPlayback()` has run from one, `present()` returns `AUDIO_CONTEXT_UNAVAILABLE`.
  Put a Start button first.
- `present()` never rejects. Always check `result.success`. It resolves when queued; wait for
  the `ALL_PERFORMANCE_FINISHED` event to know the presentation ended.
- `presenter.setThinking(true/false)` shows a thinking pose while the agent works.
- `presenter.interruptPresentation()` stops the current presentation and clears the queue.
- `presenter.playMotion(motionId)` plays one motion now. Motion IDs come from
  `GET /assets/avatars/{id}/motions`; IDs not in that list do nothing.
- `presenter.presentWithAudio(arrayBuffer, text)` plays audio that your app supplies, such as a
  pre-recorded clip (a complete WAV or MP3 file), with lip-sync.
- Transparent background comes only from a scene tagged `background:transparent`.
- The session token that `initializeWithConnectKey()` mints refreshes inside the widget. The
  Connect key itself is never refreshed.

## Giving it a brain

The avatar only needs text. Any of these:

- The user's own LLM or agent, called from their backend: `present(await agent(message))`.
- A **Perxona chatbot** (persona plus knowledge file, created in the Console or Studio):
  server-side `POST {API}/chatbots/{id}/chat` with the **secret** key, body
  `{ messages: [{ role: "user" | "assistant", parts: [{ type: "text", text }] }] }`,
  response `{ reply_text }`. Never call it from the browser.
- Scripted text the app already has.

Ask the LLM for plain sentences (no Markdown, lists or emoji) and keep replies to one to three
sentences: the avatar presents the whole reply, symbols included.

## Errors

- HTTP 400 `code: 1003`: credits exhausted or subscription not valid. HTTP 403 `code: 14005`:
  no subscription. Show a fixed, friendly sentence pointing to the Console's Subscription
  page; never show `details` (it contains the organization id). Only chatbot chat is metered.
- `CONNECT_KEY_REJECTED`: revoked, expired, wrong domain, or wrong key type. Fix in the Console.
- Pick a `voiceId` whose language matches the reply: `GET /voices?language=ja` (short codes,
  never `ja-JP`). An empty `languages` array means unknown, not none.

## Security checklist before you finish

- [ ] No secret key in any browser file, bundle, `VITE_*`/`NEXT_PUBLIC_*` variable, or commit.
- [ ] `.env` is git-ignored; `.env.example` lists variable names only.
- [ ] Routes that use the secret key are not publicly reachable without authorization, or the
      user knows they spend credits (fine for a hackathon demo, not for production).
- [ ] The publishable key's allowed domains are set for the deployed host.
