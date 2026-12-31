# After the first avatar

Read this only when the avatar is on screen, or when a developer asks for the avatar in their own
code. Follow the part the user picked, one step per message, and keep what already works: extend
the page they have instead of starting over.

- [Another character](#another-character)
- [Other words, language or voice](#other-words-language-or-voice)
- [Answering questions freely](#answering-questions-freely)
- [Putting it on a website](#putting-it-on-a-website)
- [Inside an existing web app](#inside-an-existing-web-app)
- [Their own character](#their-own-character)
- [The two keys](#the-two-keys)
- [Integration facts](#integration-facts)
- [Errors](#errors)
- [Before you finish](#before-you-finish)

## Another character

Change `AVATAR` in the page and hand the file back. No lookup, no question about voices:

- `cc076a02_female_polo`: a cartoon woman in a blue polo shirt (the default)
- `cc076a03_female_tshirt`: a cartoon woman in a white T-shirt with a black bob
- `cc069a02_male_01`: a cartoon man with black hair and a black jacket

If none of them fits, let the page show the choice: before the avatar starts, list the avatars
that have a thumbnail as buttons with the `thumbnail_urls.upper_body` image (or `default`) and a
friendly label, and start the presenter with the one clicked. Names are codes such as
`cc066_male_waiter`: label it "A waiter (male)". Use `description` only when it describes the
character, not when it reads like a change note ("更新 threejs", "修正貼圖").

Only avatars in this list work. Names such as `cc051_meeks` from an older integration belong to
the legacy Presenter (`prod/latest`) and do not load in new pages.

## Other words, language or voice

Change `HEADLINE`, `COLOR`, `GREETING` and `BUTTONS`. Keep each text to one to three plain sentences, without lists,
symbols or emoji: the avatar presents all of it. For another language, set `LANGUAGE` to its short
code (`en`, `ja`, `zh`): the page keeps the default voice when it covers that language and picks
one that does when it does not. Change `VOICE` only when they ask for a particular voice.

## Answering questions freely

The avatar only needs text, so the brain can be anything. Fixed answers need nothing new: use
`BUTTONS`. Free questions need a small server part, because a key that must stay private is
involved. Say so in one sentence before you start.

**Their own AI or backend:** the page sends the question to their server route, which returns the
reply as text. Ask the model for one to three plain sentences.

**A Perxona chatbot** (instructions plus a knowledge file, created in the Perxona Console or the
Express sample's Studio):

1. Write the server route: a small server on their computer to try it, or a serverless function on
   their host. It accepts `{ messages: [{ role, text }] }`, calls
   `POST {API}/chatbots/{id}/chat` with the **secret** key and the body
   `{ messages: [{ role: "user" | "assistant", parts: [{ type: "text", text }] }] }`, and returns
   `{ reply_text }`. Cap the request size.
2. The route picks the chatbot, so never ask for its ID: `GET {API}/chatbots` with the same key →
   `items[]`: `id`, `name`, `status`. Take the one with the name the user gave; otherwise the
   first whose `status` is not `disabled` and whose name does not start with `[app] ` (an app's
   own chatbot, whose replies are not meant to be presented). Look it up once and reuse the ID. If
   there is none, the page says so and asks them to create one.
3. Add a text field to the page. On submit, send the conversation to the route, call
   `presenter.setThinking(true)` while waiting and `setThinking(false)` after, then
   `say(reply_text)`. Keep the greeting and its button.
4. Last, the **secret** key: they create it at
   https://console.perxona.ai/asia/organization/integration/connect-api-keys/ with type
   **Secret** and the allowed domains empty. They put it into the server's settings themselves
   (see "The two keys"); it never goes into the chat.

`{API}` is `https://console.perxona.ai/asia/api/v1/connect`, or `/eu/` for an older account that
the page found in `eu`. Chatbot replies use the account's credits, so tell them the route needs a
login or a limit before it is public.

## Putting it on a website

The page is one static file: it runs on any static host, or inside an existing page as an
`<iframe>`. Before it goes public, they open the publishable key in the Console and add the domain
where the page is served, each domain as its own entry. `*.example.com` covers subdomains only,
not `example.com` itself. With a domain set, the file no longer works when opened from disk.

## Inside an existing web app

Write one component in their framework, from the page's own logic, with only the publishable key.
It takes the key, `AVATAR` and `LANGUAGE` as props and presents the text the app already produces.
Give the avatar room: the engine sets `height: 100%` on `<sv-presenter>` itself, so the size comes
from its container, which needs a definite height (60vh or more). Without one it shrinks to 150px. In the Next.js App Router, add `"use client";` as the
file's first line. For an app builder, write the prompt the user pastes into it, with the
component in full. There is no npm runtime package (`@perxona/presenter-types` is types only).

In a clone of the perxona-connect-kit repo, start from `samples/express/public/demos/embed/` and
read `samples/express/AGENTS.md` first. Do not fork `demos/studio/`: it is a tool of well over a
thousand lines, not a template.

## Their own character

1. **Get a model**, a `.vrm` file, VRM 1.0 when there is a choice:
   - https://opensourceavatars.com: free VRM avatars. Licenses differ by collection: CC0 needs no
     credit, CC-BY needs the author's name on the page.
   - https://vroid.com/en/studio: make one in the free VRoid Studio app and export it as VRM 1.0.
   - https://booth.pm/en/: many free models, but many are VRM 0.x; check the license terms.

   Ask where the file was saved, and whether the character is male or female.
2. **Secret key**, created as in "Answering questions freely" above. They keep it to themselves.
3. **Upload.** Give them the uploader guide, https://connect.perxona.ai/#vrm-uploader. They run its
   commands in their own terminal (on a Mac: press Cmd+Space, type Terminal, press Enter; on
   Windows: Git Bash). Do not run the uploader or fetch it yourself. Take the guide's steps one
   per message, and tell them what to fill in: the path of their file, `--gender`, and
   `--heads-tall` for the body proportion: 6 suits most anime-style models, 8 a realistic adult, 3
   a chibi. Explain a failed check in plain words. When it passes, put the avatar's name into
   `AVATAR`: the file name without `.vrm`, unless they set `--avatar-name`.

If an uploaded avatar does not appear, the organization has not been switched to the current
Presenter's assets yet: they ask their Perxona contact.

## The two keys

| Key | Where it lives | Can do |
| --- | --- | --- |
| **Publishable** | Browser. Meant to be readable. The user may paste it into the chat. | Read avatars, scenes, voices, motions. Send text to the avatar with `present()`. |
| **Secret** | Server only. Never in frontend code, chat, logs or a commit. | Everything above, plus chat with or manage Perxona chatbots, read credit usage. |

- Both start with `pxc_` and look identical, and the API accepts either in either slot, so a swap
  fails silently. Only the Console shows the type.
- Write the publishable key into the code yourself. Never write the secret key into a file: tell
  the user where it goes, and wait until they say it is there.
- Leave the secret key's allowed domains empty: server calls send no `Origin`, so a restricted
  secret key fails every call.
- The header is `X-Connect-Key: <key>`. Never also send `Authorization`: the API answers 400.

| Where the code runs | Where the secret key goes |
| --- | --- |
| A server on their computer | The project's `.env` file, git-ignored |
| Their own web app | A server-only environment variable, never a `VITE_` or `NEXT_PUBLIC_` one |
| A serverless function | The host's secret settings |
| The Express sample | `.env`: `PERXONA_CONNECT_SECRET_KEY` (and `PERXONA_CONNECT_PUBLISHABLE_KEY`) |

## Integration facts

- Order: declare `<sv-presenter>`, load the engine once as a module script, wait for
  `customElements.whenDefined("sv-presenter")`, add the listeners, then
  `initializeWithConnectKey(key, { avatarId, sceneId, voiceId })`. The API and the engine must be
  in the same region.
- `Ready` and `Failed` only arrive as `PRESENTER_STATUS` events. After `Failed`, initialize again.
  `CONNECT_KEY_REJECTED` never recovers by retrying.
- Until `resumeAudioPlayback()` has run from a click, `present()` returns
  `AUDIO_CONTEXT_UNAVAILABLE`. Call it first in the handler, before any `await`.
- `present()` never rejects: check `result.success`. It resolves when queued; wait for
  `ALL_PERFORMANCE_FINISHED` to know the presentation ended.
- Framing: `updateCameraAngle("halfbody" | "fullbody")`, or `setCameraOrbit()` as in the page.
- `setThinking(true/false)` shows a thinking pose. `interruptPresentation()` stops and clears the
  queue. `playMotion(motionId)` plays a motion from `GET /assets/avatars/{id}/motions`.
- `presentWithAudio(arrayBuffer, text)` plays audio that the app supplies, such as a pre-recorded
  clip (a complete WAV or MP3 file), with lip-sync.
- A transparent background comes only from a scene tagged `background:transparent`.
- The session token refreshes inside the widget. The Connect key itself is never refreshed.

## Errors

- `CONNECT_KEY_REJECTED`, HTTP 401 or 403: the key is revoked, expired, or restricted to other
  domains. They create a new one.
- `present()` fails with "could not fetch the presentation payload" and a message about
  `motion_platform.suggestion_source`: this avatar has no motion setup, so it renders but cannot
  present. Use one of the three characters above, or set up its motion suggestion source in the
  Console's Studio. Retrying does not help.
- "Avatar … did not load": that character's files are missing on the server. The page already moves
  on to another character by itself; choose another name for `AVATAR`.
- HTTP 400 `code: 1003`: credits exhausted or subscription not valid. HTTP 403 `code: 14005`: no
  subscription. Show a fixed, friendly sentence pointing to the Console's Subscription page; never
  show `details` (it contains the organization id).
- A voice must cover the text's language: `GET /voices?language=ja` (short codes, never `ja-JP`).
  An empty `languages` array means unknown, not none.

## Before you finish

- [ ] No secret key in any browser file, bundle, public build variable or commit, and you never
      asked for it in the chat.
- [ ] Nothing is left for the user to change in the code.
- [ ] `.env` is git-ignored; `.env.example` lists variable names only.
- [ ] Routes that use the secret key are not publicly reachable without a login or a limit, or the
      user knows they spend credits.
- [ ] The publishable key's allowed domains are set for the public host.
