---
name: perxona-connect
description: Write the integration code that adds a Perxona 3D avatar to apps and AI agents with Perxona Connect Kit (the sv-presenter web component and the Perxona Connect API), and guide first-time users through sign-up, keys and picking an avatar, one step at a time. Use when the user wants to add a Perxona avatar, give an AI agent a Perxona avatar as its face, wire present() / initializeWithConnectKey(), handle Connect API keys, or build on the perxona-connect-kit repo or its Express sample.
---

# Perxona Connect Kit

Perxona gives an AI agent a face: a 3D avatar, run by the Perxona service, that presents the text
your app sends it with lip-sync, emotion and gestures. The audio is either a Perxona voice
(`voiceId` with `present()`) or audio the app supplies, such as a pre-recorded clip
(`presentWithAudio()`).
This skill helps you write the integration code; it generates no media itself. The browser part
is the `<sv-presenter>` web component; the server part is the Connect API.
Repo: https://github.com/XRSPACE-Inc/perxona-connect-kit

Everything this skill needs is in this file. Do not download other files to follow. For
anything this skill does not cover, point the user to the developer handbook at
https://connect.perxona.ai.

## The one rule: two keys

| Key | Where it lives | Can do |
| --- | --- | --- |
| **Publishable** | Browser. Meant to be readable. The user may paste it into this chat. | Read avatars, scenes, voices, motions. Send text to the avatar with `present()`. |
| **Secret** | Server only. Never in frontend code, chat, logs or a commit. | Everything above, plus chat with or manage Perxona chatbots, read credit usage. |

- Both start with `pxc_` and look identical. The upstream accepts either in either slot, so a
  swap fails silently. Only the Perxona Console shows the type.
- Ask the user to paste the **publishable** key into the chat, and write it into the code
  yourself. Never leave a placeholder for them to replace, and never send them into the code to
  change a line. Before they copy it, say which one to copy: the key the Console labels
  Publishable. Do not repeat a key back in your replies.
- Never ask for the **secret** key, and never write it into a file. The user puts it in an
  environment variable or their host's secret settings themselves; tell them where, one step
  at a time (see "Where each key goes" below). If they say a key they pasted is the secret one,
  or are not sure, do not use it: tell them to revoke it in the Console and create another.
- Leave the **secret** key's allowed domains empty (server calls send no `Origin`, so a
  restricted secret key fails every call). Restrict the **publishable** key's domains before
  sharing a page: `*.example.com` covers subdomains only, not the apex.
- Keys are created in the Perxona Console: avatar menu (top right) → Management → Integration →
  Connect API keys. Each is shown once.
- Auth header is `X-Connect-Key: <key>`. Never also send `Authorization`: the API answers 400.

## Pick the path

Write the code from this file: it has every step and rule the integration needs.

1. **A single page, no backend** (a file the user downloads, a static site, a prototype): write
   one complete HTML file that follows "Integration, in order" below. Put its settings in one
   block at the top of its script: `region`, `publishableKey`, `avatarName`, `avatarId`,
   `sceneId`, `voiceId` and `voiceLanguage`, filled in from "Pick the look". Give it a Start
   button, a `getReply()` function for the brain the user wants (scripted text when they name
   none), and HTML and CSS for the interaction (a welcome, a quiz, a chat).
2. **A web app** (React, Vite, Next.js), the user's own or one an app builder generates, that
   already has a chat route or AI step: add the avatar to the frontend with only the publishable
   key. Write one component that follows "Integration, in order", takes `publishableKey`,
   `region`, `avatarName` and `voiceId` as props, and presents the text the app already
   produces. In the Next.js App Router, add `"use client";` as the file's first line. For an app
   builder, write the prompt the user pastes into it: the component in full, rendered in a
   container with a fixed height, and `resumeAudioPlayback()` first in the click handler. No
   secret key is needed unless the brain is a Perxona chatbot.
3. **A Perxona chatbot, or anything else that needs the secret key**: only server code holds
   the secret key, which the user sets in their hosting platform's secret settings, never in
   code or in the chat. A small server route or serverless function accepts the conversation,
   calls the chatbot endpoint in "Giving it a brain" below, and returns `{ reply_text }` to the
   page. Cap the request size, and tell the user that the route spends credits until real
   authorization sits in front of it.
4. **The user is already working in a clone of the perxona-connect-kit repo**: its
   `samples/express/public/demos/embed/` is a fuller example (a few hundred lines). Read
   `samples/express/AGENTS.md` first. Do not fork `demos/studio/`: it is a tool of well over a
   thousand lines, not a template.

In a chat app's preview (a claude.ai artifact, for example), the presenter engine from
`cdn.perxona.ai` usually cannot load. Write a complete `.html` file for the user to download,
and say so. Opened straight from their computer, it works while the publishable key has no
allowed domains; no local server is needed.

## First-time setup: one step at a time

Most users arrive with no account and no key, and many have never written code. Guide them as a
conversation, never as a list of instructions:

- **Start with step 1, not a question.** Your first reply says in one sentence what you will
  build, then gives the sign-up link right away, and adds: "Already have an account? Tell me
  and we skip this." If their request does not say what the avatar should do (welcome
  visitors, answer questions, run a quiz), ask that in the same message. If they already gave
  a publishable key, skip to "Pick the look".
- **Give the link, never directions.** Every step carries its full link, copied exactly from
  the table below: never a shortened link, the home page, or menu directions instead of the
  link. If you can run commands on the user's computer, also open the link in their browser
  for them (`open "<link>"` on macOS, `start "" "<link>"` on Windows, `xdg-open "<link>"` on
  Linux) and say the page just opened.
- **Never ask what they would have to look up**: no region, no address bar, no IDs.
- One step per message: what to do, its link, and what they see when it worked. Then stop and
  wait for their reply before the next step.
- Use plain words, and explain a term the first time it appears ("a publishable key: a key
  that is safe to put in a web page").
- Fill in everything they gave you. Never end with steps that send them into the code.

| Step | Link |
| --- | --- |
| Sign up | https://console.perxona.ai/asia/auth/sign-up |
| Create a publishable key | https://console.perxona.ai/asia/organization/integration/connect-api-keys/ |

**Region: use `asia` and never ask.** Everyone who signs up through the link above has an
`asia` account. Only an older account can be `eu`, and its key shows it: the `asia` API answers
that key with HTTP 401, or the page reports the key rejected. Then try `eu` with the same key
(`console.perxona.ai/eu/…`, and the same swap in the links and code); if `eu` accepts it, the
account is `eu`.

The steps, in this order. Take only the ones their path needs:

1. **Account.** The sign-up link (Google sign-in works). A new account may first ask them to
   name their organization: any name works, such as their shop's. When it worked, they see the
   Perxona Console. A new account is on the Free Plan. Credits run out only for Perxona chatbot
   replies; presenting text with the avatar keeps working.
2. **Publishable key.** The key link. Tell them to create a key of type **Publishable**, leave
   its allowed domains empty for now, copy it before closing the dialog (it is shown only
   once), and paste it here. If the link lands elsewhere, the page is under the avatar menu (top
   right) → Management → Integration → Connect API keys. A lost key cannot be read back: they
   revoke it and create another. Before they share the page, they add the domain where it is
   served to this key, each domain as its own entry; tell them so when they get there.
3. **Pick the look.** Look nothing up for this step. Offer these three Perxona characters
   straight away, in one message, in plain words (never the codes); they answer with a number:
   1. A cartoon woman in a blue polo shirt (`cc076a02_female_polo`). Use her when the user has
      no preference.
   2. A cartoon woman in a mustard beanie and green jacket (`cc076a04_female_ntpc_01`).
   3. A cartoon man with black hair and a black jacket (`cc069a02_male_01`).

   Write the chosen code into `avatarName`, and Perxona's default voice into `voiceId`:
   `01KNP81EZGW1W2VP5JTPD4FXT6`, the same for all three. Leave `avatarId` and `sceneId` empty:
   the page finds the avatar by name and a scene when it loads. Do not ask about voices or
   scenes unless the user brings them up. Use another voice only if they ask for one, or say
   this one does not fit the language they need: then leave `voiceId` empty and put that
   language's short code (`en`, `ja`, `zh`, …) into `voiceLanguage`, and the page picks a
   voice for that language. The default voice is an ID from the `asia` region: for an `eu`
   account, do the same with the reply language.
   - **Only if none of the three fits** (they want a realistic person, an anime style or a
     particular role, or the page shows someone other than the one chosen, which means their
     account does not have that character), build the choice into the page: before the avatar
     starts, the page lists `GET /assets/avatars?size=100` with the publishable key, shows each
     avatar that has a thumbnail as a button with its `thumbnail_urls.upper_body` image (or
     `default`) and a friendly label, and initializes the presenter with the one clicked.
     Names are codes such as `cc066_male_waiter`: label it "A waiter (male)". Use
     `description` only when it describes the character; skip it when it reads like a change
     note ("更新 threejs", "修正貼圖"). Tell the user they will pick there. Never fall back to
     silently taking the first avatar.
   - **Only this list counts.** The page runs the current Presenter (`prod/connect/latest`),
     which lists VRM avatars only. Names such as `cc051_meeks` that an older integration shows
     come from the legacy Presenter (`prod/latest`): their IDs do not load here, and new pages
     never use the legacy Presenter.
   - **If the list has no Perxona character** (the page reports no avatars, or the list holds
     only avatars the user uploaded and they want another), say so in one sentence and offer
     "Your own avatar" below, starting from a free open-source model.
4. **Secret key** (only for a Perxona chatbot, the Express sample, or uploading an avatar). Same
   page, type **Secret**, allowed domains empty. They keep it to themselves and do not paste it
   here. Tell them where it goes:

   **Where each key goes**

   | Where the code runs | Publishable key (you write it in) | Secret key (the user sets it) |
   | --- | --- | --- |
   | One HTML file | `publishableKey` in the file | Not used |
   | The user's own web app (React, Vite, Next.js) | A config file, or a public build variable (`VITE_…`, `NEXT_PUBLIC_…`) | A server-only environment variable, never a `VITE_`/`NEXT_PUBLIC_` one |
   | A page plus a serverless function | In the page, as for one HTML file | The host's secret settings, under the name the function uses |
   | Express sample | `.env`: `PERXONA_CONNECT_PUBLISHABLE_KEY` | `.env`: `PERXONA_CONNECT_SECRET_KEY` (required) |

5. **Chatbot ID** (only with a Perxona chatbot, created in the Perxona Console or the Express
   sample's Studio). The user runs this in their own terminal; it asks for the secret key
   without showing it. They paste back the ID of the chatbot they want:

   ```bash
   bash -c 'read -rsp "Secret key: " k; echo; curl -s -H "X-Connect-Key: $k" https://console.perxona.ai/asia/api/v1/connect/chatbots'
   ```

6. **Hand-off.** Give the finished file with everything filled in. If you can write files on
   their computer, save it where they will find it (their Desktop, or the project folder) and
   open it in their browser for them. In two or three sentences, say how to open it (for one
   HTML file: double-click it to open it in Chrome or Edge), what to press first, and what they
   should see. If it does not work, ask what the page says, find the cause under "Errors"
   below, and give back a fixed file.

**Your own avatar** (when the list has no Perxona character, or the user wants their own). One
step per message, each with its link:

1. **Get a free model**, a `.vrm` file, VRM 1.0 when there is a choice:
   - https://opensourceavatars.com: a directory of free VRM avatars. Licenses differ by
     collection: CC0 needs no credit, CC-BY needs the author's name on the page. Check before
     using one.
   - https://vroid.com/en/studio: make one in the free VRoid Studio app and export it as VRM 1.0.
   - https://booth.pm/en/: many free models, but many are VRM 0.x; check the version and the
     license terms.

   Ask where the file was saved (usually Downloads), and whether the character is male or
   female.
2. **Secret key.** The key link, type **Secret**, allowed domains empty. They keep it to
   themselves and do not paste it here.
3. **Upload.** Give them the uploader guide, https://connect.perxona.ai/#vrm-uploader, and open
   it for them if you can. They run its commands in their own terminal (on a Mac: press
   Cmd+Space, type Terminal, press Enter; on Windows: Git Bash). Do not run the uploader or
   fetch it yourself: it needs the secret key, which stays with them. Take the guide's steps one
   per message, and tell them what to fill in: the path of their file, `--gender` as they told
   you, and `--heads-tall` for the body proportion: 6 suits most anime-style models, 8 a
   realistic adult, 3 a chibi. If it reports a failed check, explain it in plain words. When it
   passes, ask them to paste the line `Uploaded. avatar_id: …` and write that ID into
   `avatarId`.

If an uploaded avatar does not appear in the list, the organization has not been switched to
the current Presenter's assets yet: they ask their Perxona contact.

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

// 4. Target: avatar + scene go together; present() needs a voiceId. Fill in what the settings
//    leave empty with the publishable key (paged: ?page=&size=, size max 100):
//    GET /assets/avatars → items[]: avatar_id, name, thumbnail_urls
//    GET /assets/scenes → items[].scene_id      GET /voices?language=<code> → items[].id
//    Avatar: the one whose name equals avatarName, else the first that has a thumbnail.
//    If the language filter returns no voice, take the first voice without it.
const hasThumbnail = (a) => Object.values(a.thumbnail_urls ?? {}).some(Boolean);
const avatar = avatars.find((a) => a.name === avatarName) ?? avatars.find(hasThumbnail) ?? avatars[0];
//    The avatar may not present: one with no motion setup renders, but present() fails with
//    HTTP 400 from /presentation. Use one that already presents, or set up that avatar's
//    motion suggestion source in the Perxona Console's Studio.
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
  response `{ reply_text }`. Never call it from the browser. The page can send its server route
  the simpler `{ messages: [{ role, text }] }` and let the route convert them to this format.
- Scripted text the app already has.

Ask the LLM for plain sentences (no Markdown, lists or emoji) and keep replies to one to three
sentences: the avatar presents the whole reply, symbols included.

## Errors

- The page reports no avatars from `/assets/avatars`: the account has no avatar available yet.
  See "If the list has no Perxona character" under "Pick the look".
- HTTP 400 `code: 1003`: credits exhausted or subscription not valid. HTTP 403 `code: 14005`:
  no subscription. Show a fixed, friendly sentence pointing to the Console's Subscription
  page; never show `details` (it contains the organization id). Only chatbot chat is metered.
- `CONNECT_KEY_REJECTED`: the key is revoked, expired, restricted to other domains, or was never
  granted the scope. Fix it in the Console. A secret key in a page is not rejected: it works
  and leaks, so check the type in the Console.
- `present()` fails with "could not fetch the presentation payload" and HTTP 400 from
  `/presentation` saying it `requires motion_platform.suggestion_source PLATFORM or INTENT`:
  the avatar has no motion setup. Switch to an avatar that already presents, or set up its
  motion suggestion source in the Console's Studio. Retrying does not help.
- Pick a `voiceId` whose language matches the reply: `GET /voices?language=ja` (short codes,
  never `ja-JP`). An empty `languages` array means unknown, not none.

## Security checklist before you finish

- [ ] No secret key in any browser file, bundle, `VITE_*`/`NEXT_PUBLIC_*` variable, or commit,
      and you never asked for it in the chat.
- [ ] The files you hand over have the user's region and publishable key filled in, and nothing
      left for them to change in the code.
- [ ] `.env` is git-ignored; `.env.example` lists variable names only.
- [ ] Routes that use the secret key are not publicly reachable without authorization, or the
      user knows they spend credits (fine for a hackathon demo, not for production).
- [ ] The publishable key's allowed domains are set for the deployed host.
