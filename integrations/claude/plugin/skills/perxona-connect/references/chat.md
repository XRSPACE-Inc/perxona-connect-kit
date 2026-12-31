# Typing to the avatar

Read this when the avatar is on screen and the user wants visitors to type to it and get answers.
The same page then shows a chat window, and a Perxona chatbot writes each answer.

**What the user does: create one more key and paste it once.** A chatbot needs a **Secret** key,
which must never be in a web page or in this chat. So they paste it into a page on their own
computer. That page comes from a small program on their computer, so you can set it up only when you
are on their computer. If you are not, go to "Moving to the Code tab". Otherwise do everything else
in one turn, without asking anything:

0. Find the avatar page. If it was made in another session, it is usually the newest
   `perxona-avatar*.html` in their Downloads folder or on their Desktop. Its Settings tell you the
   language, the business name and the facts in its buttons. If there is none, make the avatar first.
1. Make a folder `perxona-chat` next to that page. Copy the code block below into
   `perxona-chat/chat.mjs` **with a command, not by retyping it**, and change only the Settings:
   `NAME` (their business name), `PAGE` if the page has another name, and `TEXT` in their language.
   Keep the avatar page where it is and do not change it. If it has no line `const CHAT = "";`, it
   is an older one: make it again from `page.md` with the same Settings.
2. Write `perxona-chat/about.txt`: every fact you know about the business from this conversation, in
   plain sentences, at most 1400 characters. Never invent facts. If you know none, write what
   their request says the avatar is for.
3. Check `node --version` (18 or newer), then start `node chat.mjs` in that folder in the
   background, so that it keeps running. It prints its address, usually `http://localhost:4173`.
   Open that address in their browser.
4. Write one short message:
   - The page that just opened shows what to do: create a key with the type **Secret**, and paste
     it **on that page, not in this chat**. Add the address.
   - Then they type a message to the avatar.
   - "Tell me your opening hours, prices or anything else visitors ask about, and I'll teach it."

The server finds the account's region, creates the chatbot, keeps the key in `secret-key.txt` next to it, and
goes on without asking again the next time. Each answer uses the account's credits.

## Moving to the Code tab

In a chat or in Cowork, give them these two steps, in their language, and nothing else to do:

1. In the Claude desktop app on their computer, open the **Code** tab and start a new session.
2. Paste this line. Write it for them in a code block, with every fact they told you about the
   business, and without any key:

   `Use Perxona Connect Kit to add the chat window to my avatar page perxona-avatar.html, which is in my Downloads folder. About us: …`

The plugin is already there, because it belongs to their account. Everything they have so far keeps
working if they do not want this step.

## Afterwards

- **Teaching it more:** change `about.txt`. The next answer uses it, with no restart.
- **More facts than fit:** they add a knowledge file to the chatbot in the Perxona Console.
- **They already have a chatbot:** set `NAME` to its exact name before you start the server. It is
  used as it is, and `about.txt` is ignored. Ask for the name only if they did not say it.
- **Another day:** they say "start the chat again" and you run `node chat.mjs` and open the address.
- **Their own AI instead of a Perxona chatbot:** keep the page and the server, and replace the body
  of `reply()` with a call to their model or backend that returns plain text. The key page is then
  not needed: return the avatar page for `/` in any case.
- **On their website:** this server answers on their own computer only. See "Putting it on a
  website" in `next-steps.md`.

## When something goes wrong

| What happens | What you do |
| --- | --- |
| Node is missing | If `python3 --version` works, write the same server in Python. Otherwise they install Node from https://nodejs.org (one installer, all defaults) and you go on. |
| You are not on their computer | See "Moving to the Code tab". |
| They have no desktop app, or no Code tab | The avatar page works without it. Offer the folder as a download for a developer or a host. |
| They paste the secret key in this chat | Do not use or repeat it. They paste it on the page instead. Because it is now in the chat, suggest a new one, and deleting this one, when they are done. |
| "This is a publishable key" | In the key form they pick the type **Secret**. Its other fields stay as they are. |
| The key page comes back later | The key expired or was deleted. They paste a new one there. |
| "No credits or no plan" | They check the Subscription page in the Perxona Console. The avatar and its buttons still appear. |
| "I can't answer right now" with a code | Read the server's output, fix the cause, start it again. |
| The address does not open | The server stopped: start it again. It takes the next free port, so read the address it prints. |
| They see no text field | They opened the file instead of the address. Open the address. |

## The server

```js
// Lets visitors type to the avatar and get answers from a Perxona chatbot. Start it with: node chat.mjs
// It asks for the secret key on its own page, keeps it in secret-key.txt next to this file, and sends it only to
// the Perxona API. It reads no other key or setting on this computer.
import { createServer } from "node:http";
import { readFileSync, writeFileSync } from "node:fs";

// ===== Settings: change only this part =====
const NAME = "My avatar"; // the chatbot's name in Perxona, 64 letters at most: created if there is none with this name
const PAGE = "../perxona-avatar.html"; // the avatar page, seen from this folder
const TEXT = {
  title: "One more key, and we can chat",
  steps: ["Open the key page.", "Create a key with the type Secret. Any name will do.", "Copy it and paste it here."],
  open: "Open the key page",
  paste: "Paste the secret key",
  start: "Start chatting",
  wait: "One moment…",
  safe: "The key stays on this computer.",
  badKey: "Perxona did not accept this key. Please copy it again, or create a new one.",
  wrongType: "This is a publishable key. Please create one with the type Secret.",
  noCredit: "The Perxona account has no credits or no plan. Please check the Subscription page in the Perxona Console.",
  failed: "I can't answer right now. Please try again in a moment.",
};
// ===== End of settings =====

const RULES = `You are the friendly 3D avatar on this business's page. Answer in the visitor's language, in one to three short plain sentences: no lists, links, symbols or emoji. For anything about the business, use only the facts below. If they do not cover it, say that you don't know and suggest asking the staff. Never make up prices, times or promises.\n\n`;
const file = (name) => new URL(name, import.meta.url);
const read = (name) => { try { return readFileSync(file(name), "utf8"); } catch { return ""; } };
const instructions = () => (RULES + read("about.txt").trim()).slice(0, 2000); // about.txt may change at any time
let key = read("secret-key.txt").trim();
let region = "asia", bot;

async function api(path, options = {}) {
  const res = await fetch(`https://console.perxona.ai/${region}/api/v1/connect${path}`, { ...options, headers: { "X-Connect-Key": key, ...options.headers }, signal: AbortSignal.timeout(60000) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status} on ${path}`), { status: res.status, code: data.code });
  return data;
}
function explain(error) {
  console.error(error.message, error.code ?? "");
  if (error.status === 401) return TEXT.badKey;
  if (error.code === 1003 || error.code === 14005) return TEXT.noCredit;
  return error.status === 403 ? TEXT.wrongType : `${TEXT.failed} (${error.status ?? error.message})`;
}
const form = (fields) => { const f = new FormData(); for (const k in fields) f.append(k, fields[k]); return f; };

// The chatbot with this name, or a new one. Only a chatbot made here follows about.txt; others stay as they are.
async function getBot() {
  if (!bot) {
    let items;
    try { ({ items } = await api("/chatbots?size=100")); }
    catch (e) { if (e.status !== 401) throw e; region = region === "asia" ? "eu" : "asia"; ({ items } = await api("/chatbots?size=100")); }
    const mine = JSON.parse(read("chatbot.json") || "{}");
    const found = items.find((b) => b.id === mine.id) ?? items.find((b) => b.name === NAME && b.status !== "disabled");
    if (found) bot = { id: found.id, text: found.id === mine.id ? mine.text : null };
    else bot = remember((await api("/chatbots", { method: "POST", body: form({ name: NAME.slice(0, 64), custom_instructions: instructions() }) })).id);
  }
  if (bot.text != null && bot.text !== instructions()) {
    await api(`/chatbots/${bot.id}`, { method: "PATCH", body: form({ custom_instructions: instructions() }) });
    remember(bot.id);
  }
  return bot;
}
function remember(id) {
  bot = { id, text: instructions() };
  writeFileSync(file("chatbot.json"), JSON.stringify(bot, null, 2));
  return bot;
}
async function reply(messages, again = true) {
  const body = JSON.stringify({ messages: messages.map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", parts: [{ type: "text", text: String(m.text).slice(0, 2000) }] })) });
  try {
    const { reply_text } = await api(`/chatbots/${(await getBot()).id}/chat`, { method: "POST", headers: { "Content-Type": "application/json" }, body });
    if (!reply_text) throw new Error("the chatbot sent no text");
    return reply_text.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*#`]+/g, "").trim().slice(0, 2000);
  } catch (e) {
    if (e.status !== 404 || !again) throw e;
    bot = null; return reply(messages, false); // the chatbot was deleted: find or make another
  }
}
async function saveKey(pasted) {
  const before = key;
  key = pasted.match(/pxc_[\w-]+/)?.[0] ?? pasted.trim(); bot = null;
  try { await getBot(); } catch (e) { key = before; throw e; }
  writeFileSync(file("secret-key.txt"), key, { mode: 0o600 }); // only the owner can read it
  writeFileSync(file(".gitignore"), "secret-key.txt\nchatbot.json\n");
}

const color = () => read(PAGE).match(/const COLOR = "([^"]+)"/)?.[1] ?? "#1d4bff";
const setup = () => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${TEXT.title}</title>
<style>
* { box-sizing: border-box; margin: 0; }
body { min-height: 100vh; display: grid; place-items: center; padding: 24px; background: radial-gradient(circle at 50% 30%, color-mix(in oklab, ${color()}, #fff 30%), ${color()} 55%, color-mix(in oklab, ${color()}, #000 45%)); color: #fff; font: 500 19px/1.5 system-ui, "PingFang TC", "Microsoft JhengHei", sans-serif; }
main { width: min(560px, 100%); display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; }
h1 { font-size: clamp(34px, 6vw, 56px); line-height: 1.1; letter-spacing: -.02em; text-wrap: balance; }
ol { padding-left: 1.3em; display: grid; gap: 8px; }
a, button { justify-self: start; padding: .7em 1.4em; border: 1px solid #fff8; border-radius: 99px; background: #fff2; color: #fff; font: inherit; font-weight: 700; text-decoration: none; cursor: pointer; }
form { display: flex; gap: 8px; padding: 7px; border-radius: 99px; background: #fff; }
input { flex: 1; min-width: 0; padding: 0 1em; border: 0; outline: 0; background: none; color: #14161c; font: inherit; }
form button { flex: none; border: 0; background: ${color()}; }
small { opacity: .85; }
</style>
<main><h1>${TEXT.title}</h1><ol>${TEXT.steps.map((s) => `<li>${s}</li>`).join("")}</ol>
<a href="https://console.perxona.ai/asia/organization/integration/connect-api-keys/" target="_blank" rel="noopener">${TEXT.open}</a>
<form><input type="password" autocomplete="off" placeholder="${TEXT.paste}" aria-label="${TEXT.paste}" required><button>${TEXT.start}</button></form>
<p role="status"><small>${TEXT.safe}</small></p></main>
<script>
const form = document.querySelector("form"), status = document.querySelector("[role=status]");
form.onsubmit = async (e) => {
  e.preventDefault(); status.textContent = ${JSON.stringify(TEXT.wait)};
  const res = await fetch("/key", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: form[0].value }) }).catch(() => null);
  if (res?.ok) return location.reload();
  status.textContent = (await res?.json())?.error ?? ${JSON.stringify(TEXT.failed)}; form.reset();
};
</script>`;

const server = createServer(async (req, res) => {
  const send = (status, body, type = "application/json") => { res.writeHead(status, { "Content-Type": `${type}; charset=utf-8`, "Cache-Control": "no-store" }); res.end(typeof body === "string" ? body : JSON.stringify(body)); };
  const host = req.headers.host ?? "";
  if (!/^(localhost|127\.0\.0\.1):\d+$/.test(host)) return send(403, {}); // only this computer
  if (req.method === "GET") return req.url.split("?")[0] !== "/" ? send(404, {}) : send(200, key ? read(PAGE).replace(/^const CHAT = .*$/m, 'const CHAT = "/chat";') || `${PAGE} is missing` : setup(), "text/html");
  if (req.method !== "POST" || req.headers.origin !== `http://${host}`) return send(403, {}); // only our own page
  try {
    let text = "";
    for await (const part of req) if ((text += part).length > 60000) return send(413, { error: TEXT.failed });
    const body = JSON.parse(text);
    if (req.url === "/key") { await saveKey(String(body.key)); return send(200, {}); }
    if (req.url === "/chat") return send(200, { reply_text: await reply(body.messages) });
    send(404, {});
  } catch (e) {
    if (e.status === 401) key = bot = null; // the page then asks for a new key
    send(e.status === 401 ? 401 : 502, { error: explain(e) });
  }
});
let port = 4173;
server.on("error", (e) => { if (e.code === "EADDRINUSE" && port < 4193) server.listen(++port, "127.0.0.1"); else throw e; });
server.on("listening", () => console.log(`Open http://localhost:${port}`));
server.listen(port, "127.0.0.1");
```
