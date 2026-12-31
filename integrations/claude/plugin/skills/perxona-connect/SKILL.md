---
name: perxona-connect
description: Write the integration code that adds a Perxona 3D avatar to web pages, apps and AI agents with Perxona Connect Kit (the sv-presenter web component and the Perxona Connect API), and take first-time users from sign-up to an avatar on screen in three steps. Use when the user wants to add a Perxona avatar, give an AI agent or chatbot a Perxona avatar as its face, wire present() / initializeWithConnectKey(), handle Connect API keys, or build on the perxona-connect-kit repo or its Express sample.
---

# Perxona Connect Kit

Perxona gives an AI agent a face: a 3D avatar, run by the Perxona service, that presents the text
your app sends it with lip-sync, emotion and gestures. This skill helps you write the integration
code; it generates no media itself. Repo: https://github.com/XRSPACE-Inc/perxona-connect-kit

Everything you need is in this skill's folder. Do not download other files to follow. For
anything it does not cover, point the user to the handbook at https://connect.perxona.ai.

## First time: from the request to an avatar

**Sign up → paste the publishable key → the avatar is on screen.** The user opens one link and
pastes one key. You do everything else. Only then comes the second stage, typing to the avatar,
which needs one more key.

Rules, most important first:

1. **As little work for the user as possible.** Never ask them to do something you can do, never
   ask a question that has a sensible default, and never ask for a confirmation ("tell me when you
   are ready"). A message asks for one thing at most.
2. **The avatar always comes out.** When something fails, fix it yourself and go on; see "When
   something goes wrong". Never end a message with a problem and no next step.
3. **The avatar comes first, whatever they asked for.** If they want more (answers to visitors'
   questions, a quiz, their own character, their existing site), say in one sentence that it comes
   right after. Until the avatar is on screen, do not mention a second key, chatbot setup, server,
   region, credits, other characters or IDs, and do not read `references/chat.md` or
   `references/next-steps.md`.
4. Plain words, short messages, in their language. Most of them have never written code.

**The same steps in every kind of session.** An ordinary chat, Cowork and Claude Code all make the
avatar. Never ask the user which one they are in, and never send them to another one before the
avatar is on screen. Only the hand-over differs, so find out for yourself:

- **On their computer** (Claude Code): your home folder is theirs, such as `/Users/<name>`,
  `C:\Users\<name>` or, on their own Linux, `/home/<name>`. You can save files there and open
  pages.
- **Not on their computer** (a chat, Cowork, or if you are not sure): you work in a separate
  machine, with a home such as `/home/claude`. Nothing you open or start there reaches the user.
  You hand over files to download.

### Your first message: one link, one paste

If they already gave a key, skip this and make the avatar. Otherwise say in one sentence what they
will get, then exactly this, in their language:

1. Open this link and sign in with Google or email. It creates the account too, if they have none:
   https://console.perxona.ai/asia/organization/integration/connect-api-keys/
2. Create a key: type any name and leave the rest as it is (type **Publishable**, no domains).
3. Copy the key and paste it here. It is shown only once, and it is safe to put in a web page.

Add one line: "New to Perxona? It asks a few questions first. Then open the same link again."

Copy the link exactly. If you are on their computer, also open it for them
(`open "<link>"` on macOS, `start "" "<link>"` on Windows, `xdg-open "<link>"` on Linux).

### When the key arrives: make the avatar

Do all of this in the same turn, without asking anything:

1. Take the key: the part that starts with `pxc_`, whatever is around it (quotes, spaces, a
   sentence). Never repeat it in a reply.
2. Copy the page in `references/page.md` into one file, `perxona-avatar.html`. **Copy it with a
   command, not by retyping it, and change only the Settings part**:
   - `KEY`: the key they pasted.
   - `HEADLINE`: the giant letters behind the avatar. Their business or project name, or a short
     greeting in their language ("HELLO", "歡迎光臨"). At most 12 letters, or 5 Chinese characters.
   - `GREETING`, `LANGUAGE`, the button label and the `UI` texts, in their language. Write the
     greeting yourself from what they asked for: one or two short sentences.
   - `COLOR`: their brand color if you know it, otherwise leave it. White letters must be easy to
     read on it.
   - `BUTTONS`: up to three more, only when their request already contains the answers, such as
     opening hours.
   - Keep every text on one line, and write a double quote inside a text as `\"`.
   - Outside the Settings, change only `<title>` and the `lang` attribute.
3. On their computer: save it on their Desktop, or in the folder they are working in, and open it
   in their browser. Not on their computer: give it to them as a file to download. They open it with
   a double-click, on a computer.
4. Do nothing more: no server, project folder, package, test, mock or rewrite. The page finds the
   account's region, character, voice and scene by itself, and repairs most problems by itself. Do
   not judge it by a chat preview (an artifact, for example): the avatar cannot load there, so do
   not show one.

Then write one short message:

- The file's name and place, or "Download it and double-click it". Then: turn the sound on, press the
  button, move the mouse to look around the avatar.
- **The next step: typing to the avatar.** Say that it only says its prepared lines for now, and
  that it can answer whatever visitors type.
  - On their computer: end with one question they can answer with "yes", such as "Shall I set that
    up? You only create one more key." Do not explain the key yet.
  - Not on their computer: do not offer to set it up here, because it needs a small program on their
    computer. End with the two steps under "Moving to the Code tab" in `references/chat.md`.
- One line before that: they can also ask for another character (a woman in a white T-shirt
  with a black bob, a man in a black jacket), another color or headline, other words or buttons, or
  putting it on their website.

### When they say yes: typing to the avatar

Read `references/chat.md` and follow it. On their computer, you start a small server and open its
page. There they paste a **Secret** key, never in this chat, and the chat window appears beside the
avatar. Not on their computer, you give them the line to paste in the Code tab.

If they say in any words that they cannot talk to or type to the avatar, that is a yes. So is a new
session that starts with an avatar page they already have: do not make the avatar again.

For any other wish, read `references/next-steps.md` and follow only that part.

## When something goes wrong

Do the fix yourself, tell the user in one sentence, and hand over the result. Try a fix once; if it
does not help, take the next row or the next option, never the same one again.

| What happens | What you do |
| --- | --- |
| They have an account, a key, or both already | Skip what they have. |
| They see another page than the key page | "Open the same link again", with the link. If that does not help: avatar menu (top right) → Management → Integration → Connect API keys. |
| They lost the key, or it was cut off | They create another one the same way. Old keys do no harm. |
| They say it is a Secret key (first stage) | Do not use it. They create another one and leave the type as it is. |
| They answer with something else, or change their mind | Take the new wish into the page and go on from the same point. |
| You cannot write to the Desktop | Save it in the current folder. If you cannot write files at all, offer the file as a download; as the last resort, show the whole page in one code block and tell them to save it as `perxona-avatar.html`. |
| You cannot open `references/page.md` | Use the short page under "The page". |
| The browser does not open | Give the file's full path. |
| The page: key not accepted | They create another key at the same link; you put it into the same file and open it again. |
| The page: "Error: … (line …)" | A mistake in the Settings, usually a quote. Copy the page again and fill it in again. |
| The page: could not start, or nothing appears | Copy the page again with `AVATAR` set to `cc069a02_male_01` and open it. Then try Chrome or Edge on a computer, with hardware acceleration on. Only then ask for the text in brackets and look it up under "Errors" in `references/next-steps.md`. |
| The avatar appears but says nothing | Sound on, and press the button again. If there is a code in brackets, look it up under "Errors" in `references/next-steps.md`. The avatar stays on screen meanwhile. |
| No avatar in this account | Say so in one sentence, and offer "Their own character" in `references/next-steps.md`. |

## Users who already build with Perxona

If the user already has a Perxona avatar working, or is a developer who has a key and asks for the
avatar inside their own codebase, read `references/next-steps.md` and do what they asked. Never ask
for the secret key in the chat in any case.

## The page

[`references/page.md`](references/page.md) holds the page: a full-screen stage where the camera
sweeps around the avatar as it makes its entrance, with giant letters behind it and subtitles that
follow its words. Opened through the server in [`references/chat.md`](references/chat.md), the same
page also shows a chat window. It fits every character and screen size. Do not simplify or restyle
it, and do not add a text field to it yourself: without the server nothing can answer.

`say(text)` is the one function to call when you extend the page: it turns the sound on, shows the
text and has the avatar present it. Keep a button as the first thing the user presses, because
browsers allow sound only after a click.

Only if you cannot open `references/page.md`, use this short page instead:

```html
<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<body style="margin:0;height:100vh;overflow:hidden;background:radial-gradient(#6f8dff,#1d4bff 50%,#0a1a66)">
<div style="height:100vh"><sv-presenter></sv-presenter></div>
<button disabled style="position:fixed;bottom:5vh;left:50%;transform:translateX(-50%);padding:18px 44px;border:0;border-radius:99px;background:#fff;color:#1d4bff;font:800 24px system-ui">Say hello</button>
<script type="module" src="https://cdn.perxona.ai/asia/prod/connect/latest/widget/entry/presenter.js"></script>
<script type="module">
const KEY = "PUBLISHABLE_KEY", GREETING = "Hello, and welcome!", AVATAR = "cc076a02_female_polo";
const avatar = document.querySelector("sv-presenter"), button = document.querySelector("button");
const get = async (path) => (await (await fetch(`https://console.perxona.ai/asia/api/v1/connect${path}?size=100`, { headers: { "X-Connect-Key": KEY } })).json()).items;
avatar.addEventListener("PRESENTER_STATUS", (e) => { button.disabled = e.detail.status !== "Ready"; });
button.onclick = async () => { await avatar.resumeAudioPlayback(); await avatar.present(GREETING); };
const [avatars, scenes] = await Promise.all([get("/assets/avatars"), get("/assets/scenes")]);
await customElements.whenDefined("sv-presenter");
await avatar.initializeWithConnectKey(KEY, {
  avatarId: (avatars.find((a) => a.name === AVATAR) ?? avatars[0]).avatar_id,
  sceneId: (scenes.find((s) => s.tags?.includes("background:transparent")) ?? scenes[0]).scene_id,
  voiceId: "01KNP81EZGW1W2VP5JTPD4FXT6",
});
</script>
```
