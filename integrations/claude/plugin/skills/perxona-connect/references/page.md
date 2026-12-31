# The avatar page

One complete file. Copy the code block below into `perxona-avatar.html` with a command, not by
retyping it, then change only the lines between "Settings" and "End of settings", plus `<title>`
and `lang`.

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Welcome</title>
<style>
* { box-sizing: border-box; margin: 0; }
html, body { height: 100%; overflow: hidden; background: var(--c); color: #fff; font-family: system-ui, "PingFang TC", "Microsoft JhengHei", sans-serif; }
#stage, #stage > *, #curtain { position: fixed; inset: 0; }
#stage { clip-path: circle(0 at 50% 52%); }
.on #stage { clip-path: circle(120% at 50% 52%); transition: clip-path 1.3s cubic-bezier(.75, 0, .2, 1); }
#light { background: radial-gradient(circle at 50% 44%, color-mix(in oklab, var(--c), #fff 42%), var(--c) 46%, color-mix(in oklab, var(--c), #000 52%) 105%); }
#rays { inset: -60vmax; background: repeating-conic-gradient(#fff2 0 7deg, #fff0 7deg 15deg); mask: radial-gradient(circle, #000 12%, #0000 58%); animation: turn 80s linear infinite; }
#stage > #headline { inset: 3vh 0 auto; display: flex; justify-content: center; white-space: nowrap; font-weight: 900; line-height: 1; letter-spacing: -.045em; font-size: 100px; }
#headline span { display: inline-block; white-space: pre; transform: translateY(130%) rotate(12deg); opacity: 0; }
.on #headline span { transform: none; opacity: 1; transition: transform 1s cubic-bezier(.16, 1.3, .3, 1), opacity .3s; transition-delay: calc(.25s + var(--i) * .07s); }
#avatar { filter: drop-shadow(0 30px 40px #0005); }
#shade { background: linear-gradient(#0000 62%, color-mix(in oklab, var(--c), #000 75%)); opacity: .45; transition: opacity 1s; pointer-events: none; }
.started #shade { opacity: .9; }
#curtain { background: var(--c); display: grid; place-items: center; font-size: min(46vw, 60vh); font-weight: 900; letter-spacing: -.06em; font-variant-numeric: tabular-nums; color: #ffffff2e; }
#panel { position: fixed; inset: auto 0 0; padding: 0 5vw max(3.5vh, 22px); display: grid; gap: 2vh; justify-items: center; text-align: center; }
#text { max-width: 44ch; font-size: clamp(22px, 2.7vw, 42px); font-weight: 750; line-height: 1.25; text-wrap: balance; text-shadow: 0 2px 24px #0007; }
#text span { opacity: 0; filter: blur(8px); transition: .35s; }
#text .said { opacity: 1; filter: none; }
#buttons { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; }
button { padding: .8em 1.5em; border: 1px solid #fff6; border-radius: 99px; background: #ffffff26; backdrop-filter: blur(14px); color: #fff; font: 650 clamp(15px, 1.2vw, 18px) system-ui, sans-serif; cursor: pointer; transition: .25s; }
button:hover, button:focus-visible { background: #fff; color: var(--c); }
button:disabled { opacity: .45; cursor: default; }
body:not(.started, .stuck) button { display: none; }
.on:not(.started) button:first-child { display: block; padding: .85em 2.1em; border: 0; background: #fff; color: color-mix(in oklab, var(--c), #000 12%); font-size: clamp(20px, 1.9vw, 28px); font-weight: 800; animation: pop .7s 1.5s cubic-bezier(.16, 1.5, .3, 1) backwards, pulse 2.2s 2.4s infinite; }
@keyframes turn { to { transform: rotate(1turn); } }
@keyframes pop { from { transform: scale(0); } }
@keyframes pulse { from { box-shadow: 0 0 0 0 #fffa; } to { box-shadow: 0 0 0 30px #fff0; } }
@media (prefers-reduced-motion: reduce) { *, .on * { animation: none !important; transition: none !important; } }
</style>
</head>
<body>
<div id="curtain">0</div>
<div id="stage">
  <div id="light"></div>
  <div id="rays"></div>
  <h1 id="headline"></h1>
  <div id="avatar"><sv-presenter></sv-presenter></div>
  <div id="shade"></div>
</div>
<div id="panel">
  <p id="text" aria-live="polite"></p>
  <div id="buttons"></div>
</div>
<script>addEventListener("error", (e) => { if (e.message) document.querySelector("#text").textContent = `Error: ${e.message} (line ${e.lineno})`; });</script>
<script type="module">
// ===== Settings: change only this part =====
const KEY = "PUBLISHABLE_KEY";
const HEADLINE = "HELLO"; // giant letters behind the avatar: a greeting or the business name, 12 letters at most
const GREETING = "Hello, and welcome! I'm so happy to see you.";
const LANGUAGE = "en"; // the language of the texts: "en", "zh", "ja", ...
const COLOR = "#1d4bff"; // the stage color: a strong one, such as the brand color
const AVATAR = "cc076a02_female_polo";
const BUTTONS = [["Say hello", GREETING]]; // [label, what the avatar says]; the first one starts it
const UI = {
  loading: "Your avatar is on the way…",
  badKey: "Perxona did not accept the key. Please create a new publishable key.",
  failed: "The avatar could not start.",
  retry: "Try again",
};
// ===== End of settings =====

const VOICE = "01KNP81EZGW1W2VP5JTPD4FXT6", SCENE = "01M1JHG7TXY8E6AHH12VQYDQB8"; // the usual ones
const $ = (selector) => document.querySelector(selector);
const presenter = $("sv-presenter"), body = document.body, calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const show = (text) => { clearInterval(timer); $("#text").textContent = text; };
const enable = (on) => document.querySelectorAll("button").forEach((b) => { b.disabled = !on; });
const key = KEY.trim(), language = LANGUAGE.toLowerCase().split(/[-_]/)[0]; // "zh-TW" works too
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let region = "asia", target, spare = [], soundOn = false, timer, lastSign = Date.now();

// ----- When something goes wrong: start over once by itself, then explain and offer a button -----
function fail(text, detail) {
  show(detail ? `${text} (${detail})` : text);
  $("#curtain").textContent = ""; body.classList.add("stuck"); lastSign = Infinity;
  $("#buttons").replaceChildren(Object.assign(document.createElement("button"), { textContent: UI.retry, onclick: () => location.reload() }));
}
function startOver(detail) {
  try { if (!sessionStorage.again) { sessionStorage.again = 1; return location.reload(); } } catch {}
  fail(UI.failed, detail);
}
setInterval(() => { if (!body.classList.contains("on") && Date.now() - lastSign > 30000) startOver("no answer for 30 seconds"); }, 2000);

// ----- The stage: headline, loading number, camera, subtitles -----
document.documentElement.style.setProperty("--c", COLOR);
[...HEADLINE].forEach((letter, i) => {
  const span = Object.assign(document.createElement("span"), { textContent: letter });
  span.style.setProperty("--i", i);
  $("#headline").append(span);
});
const progress = {};
presenter.addEventListener("ASSET_LOADING_PROGRESS", ({ detail }) => {
  progress[detail.assetType] = detail.progress; lastSign = Date.now();
  const all = Object.values(progress).reduce((a, b) => a + b, 0) / 3;
  $("#curtain").textContent = Math.max(+$("#curtain").textContent, Math.min(99, Math.round(all * 100)));
});

const now = { yaw: -75, pitch: 14, zoom: 1.7 }, goal = { yaw: 0, pitch: 2, zoom: 1 };
let top, hips, last = 0, speed = 2.2;
addEventListener("pointermove", (e) => { goal.yaw = (e.clientX / innerWidth - .5) * -36; goal.pitch = 2 + (e.clientY / innerHeight - .5) * 14; });
function fitHeadline() {
  const h = $("#headline"), wide = innerWidth * .94;
  const width = [...h.children].reduce((sum, s) => sum + s.offsetWidth, 0) / parseFloat(getComputedStyle(h).fontSize);
  const size = Math.min(wide / width, innerHeight * .4);
  h.style.fontSize = `${size}px`;
  h.style.gap = `${Math.min((wide - width * size) / Math.max(1, HEADLINE.length - 1), size * .2)}px`;
}
function camera(time) {
  const step = calm ? 1 : 1 - Math.exp(-speed * Math.min(.05, (time - last) / 1000)); last = time;
  for (const k in now) now[k] += (goal[k] - now[k]) * step;
  // The head overlaps the lower part of the headline, on any screen and for any body proportion.
  const box = $("#headline").getBoundingClientRect(), head = Math.min(.42, (box.top + box.height * .55) / innerHeight);
  const span = Math.max(1.3 * (top - hips), .62 / (innerWidth / innerHeight)) / now.zoom;
  try { presenter.setCameraOrbit({ target: { point: [0, top + head * span - span / 2, 0] }, distance: span * 1.74, yaw: now.yaw, pitch: now.pitch }); } catch { return presenter.updateCameraAngle?.("halfbody"); }
  requestAnimationFrame(camera);
}
async function enter() {
  if (body.classList.contains("on")) return;
  try {
    sessionStorage.removeItem("again");
    $("#curtain").textContent = 100; show(""); fitHeadline(); addEventListener("resize", fitHeadline);
    const head = presenter.getBoneTransform("head").position[1];
    hips = presenter.getBoneTransform("hips").position[1];
    top = head * (1 + Math.max(.12, .5 - 2.85 * (hips / head - .48)));
    requestAnimationFrame(camera);
  } catch { presenter.updateCameraAngle?.("halfbody"); } // the avatar appears in any case
  body.classList.add("on"); enable(true);
  const wave = (await list(`/assets/avatars/${target.avatarId}/motions?size=100`).catch(() => [])).find((m) => m.tags?.includes("intent:greeting"));
  if (wave && !soundOn) presenter.playMotion?.(wave.motion_id);
}
function subtitles(text) {
  const parts = Intl.Segmenter ? [...new Intl.Segmenter(language, { granularity: "word" }).segment(text)].map((p) => p.segment) : text.split(/(\s+)/);
  const words = parts.map((segment) => Object.assign(document.createElement("span"), { textContent: segment }));
  show(""); $("#text").append(...words);
  let i = 0;
  const next = () => { if (i < words.length) words[i++].className = "said"; else clearInterval(timer); };
  const start = () => { clearInterval(timer); timer = setInterval(next, /^(zh|ja|ko|th)/.test(language) ? 260 : 150); };
  presenter.addEventListener("PERFORMANCE_START", start, { once: true });
  timer = setInterval(start, 4000); // in case the event does not come
}
presenter.addEventListener("ALL_PERFORMANCE_FINISHED", () => { goal.zoom = 1; document.querySelectorAll("#text span").forEach((s) => { s.className = "said"; }); });

// ----- The integration: key, catalog, engine, speech -----
async function get(path, tries = 3) {
  let res;
  try { res = await fetch(`https://console.perxona.ai/${region}/api/v1/connect${path}`, { headers: { "X-Connect-Key": key } }); }
  catch (e) { if (tries > 1) return pause(1000).then(() => get(path, tries - 1)); throw e; }
  if (res.ok) return res.json();
  if ((res.status === 429 || res.status >= 500) && tries > 1) return pause(1500).then(() => get(path, tries - 1));
  throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
}
const list = async (path) => (await get(path)).items ?? [];

// The chosen character, then it once more, then two others: one that does not load never stops the show.
async function pickAvatars() {
  const all = await list("/assets/avatars?size=100");
  const rank = (a) => (a.name === AVATAR ? 0 : a.name === "cc076a02_female_polo" ? 1 : Object.values(a.thumbnail_urls ?? {}).some(Boolean) ? 2 : 3);
  const ids = all.sort((a, b) => rank(a) - rank(b)).map((a) => a.avatar_id);
  return ids.length ? [ids[0], ...ids.slice(0, 3)] : [];
}
async function pickVoice() {
  const usual = await get(`/voices/${VOICE}`).catch(() => null);
  if (usual && (!usual.languages?.length || usual.languages.includes(language))) return VOICE;
  const others = await list(`/voices?language=${language}&size=100`).catch(() => []);
  return others[0]?.id ?? (usual ? VOICE : (await list("/voices?size=1"))[0]?.id);
}
async function pickScene() {
  const all = await list("/assets/scenes?size=100"); // a transparent one lets the stage show through
  return (all.find((s) => s.tags?.includes("background:transparent")) ?? all[0])?.scene_id ?? SCENE;
}

async function say(text) {
  enable(false);
  try {
    // Browsers allow sound only from a click, so this comes before anything else.
    if (!soundOn) { await presenter.resumeAudioPlayback(); soundOn = true; }
    presenter.interruptPresentation();
    body.classList.add("started"); goal.zoom = 1.07; speed = 3;
    subtitles(text);
    let result = await presenter.present(text); // never rejects: check result.success
    if (!result.success) { await pause(800); result = await presenter.present(text); }
    if (!result.success) { console.warn(result); show(`${text} (${result.code})`); }
  } catch (e) { show(`${UI.failed} (${e.message})`); }
  enable(true);
}

for (const [label, text] of BUTTONS) {
  $("#buttons").append(Object.assign(document.createElement("button"), { textContent: label, disabled: true, onclick: () => say(text) }));
}
presenter.addEventListener("PRESENTER_STATUS", ({ detail }) => {
  lastSign = Date.now();
  if (detail.status === "Ready") setTimeout(enter, 400);
  if (detail.status !== "Failed") return;
  if (!spare.length) return startOver(detail.message);
  target.avatarId = spare.shift();
  setTimeout(() => presenter.initializeWithConnectKey(key, target).catch((e) => startOver(e.message)), 800);
});
presenter.addEventListener("CONNECT_KEY_REJECTED", () => fail(UI.badKey));

show(UI.loading);
try {
  try { spare = await pickAvatars(); }
  catch (e) {
    if (e.status !== 401 && e.status !== 403) throw e;
    region = "eu"; // the key belongs to an older, EU account
    spare = await pickAvatars();
  }
  const avatarId = spare.shift();
  if (!avatarId) throw new Error("no avatar in this account");
  const [voiceId, sceneId] = await Promise.all([pickVoice().catch(() => VOICE), pickScene().catch(() => SCENE)]);
  target = { avatarId, sceneId, voiceId };
  await new Promise((resolve, reject) => {
    document.head.append(Object.assign(document.createElement("script"), {
      type: "module", src: `https://cdn.perxona.ai/${region}/prod/connect/latest/widget/entry/presenter.js`,
      onload: resolve, onerror: () => reject(new Error("the avatar engine did not load")),
    }));
  });
  await customElements.whenDefined("sv-presenter");
  await presenter.initializeWithConnectKey(key, target);
} catch (e) {
  if (e.status === 401 || e.status === 403) fail(UI.badKey, e.message); else startOver(e.message);
}
</script>
</body>
</html>
```
