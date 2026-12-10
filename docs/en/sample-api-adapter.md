## Express Sample Adapter API

The Express server exposes these routes. All
`/api/*` endpoints return JSON. The server proxies
catalog reads to the Connect API with its
**secret** key, sent as an
`X-Connect-Key` header — no login to Connect is
involved. Which routes need `ADMIN_TOKEN`, and where,
is in [Auth Model](https://connect.perxona.ai/#auth-model-en).

🗺️

**Every `/api/*` route below is this sample's own
Express server**
(`server.mjs`) — a second, separate HTTP server,
not the Connect API itself. Your browser talks to it at
`http://localhost:8083` (or wherever you deploy the
sample); it is this server, not the browser, that then calls
the real endpoints in
[Connect API Reference](https://connect.perxona.ai/#api-reference) with the
secret key. Writing your own backend means implementing your
own version of these routes and calling
[Connect API Reference](https://connect.perxona.ai/#api-reference) directly —
not reusing this sample's paths. The one exception on this
page is **Direct Connect API** right below, which
calls Connect itself and bypasses this server entirely.

### Direct Connect API

POST/api/v1/connect/presentation

Generate a one-shot presentation payload. Call the Connect
API directly with either key as an
`X-Connect-Key` header: the
**publishable** key from the browser, or the
**secret** key from your server. This route is
not proxied by the Express sample server. Required fields:
`avatar_id` and `message`. Optional
fields: `voice_id`, `emotion`,
`intensity`, and
`personality_trait` (see
[Personality trait](https://connect.perxona.ai/#personality-trait)). Without
`voice_id` it synthesizes no speech (BYO TTS mode;
see
[Example: Gemini Live](https://connect.perxona.ai/#gemini-live-example)).

```bash
curl -X POST "$CONNECT_API_BASE/presentation" \
  -H "X-Connect-Key: pxc_..." \
  -H "Content-Type: application/json" \
  -d '{
    "avatar_id": "YOUR_AVATAR_ID",
    "voice_id": "YOUR_VOICE_ID",
    "message": "Welcome to our hackathon demo!",
    "emotion": "excitement",
    "intensity": "high"
  }'
```

✨

`emotion` sets the message's emotional tone and
`intensity` sets its strength. Together, they guide
facial-expression selection for suggested motions and act as
soft ranking signals for motion candidates. Both are optional;
when both are omitted, no facial expression is attached.
Supported `emotion` values: `joy`,
`excitement`, `admiration`,
`caring`, `gratitude`,
`sadness`, `disappointment`,
`annoyance`, `embarrassment`,
`curiosity`, `surprise`,
`realization`, and `confusion`.
Supported `intensity` values: `low`,
`neutral`, and `high`.

POST/api/v1/connect/motion-suggestion

Suggest motions for a line of text when you have no avatar in
the catalog to name: describe the body instead. Required
fields: `gender` (`male` or
`female`), `heads_tall` (`3`,
`6`, or `8`, the body's height in
heads), and `text`, which must not already contain
motion marks. Optional: `personality_trait` (see
[Personality trait](https://connect.perxona.ai/#personality-trait)). The
response carries `markup`, the text with a
`[MOTION id:priority]` mark where each suggested
motion starts, and `performance_manifest`, the
motion assets those marks refer to. `markup` can be
sent as the `message` of
`/presentation` unchanged. When no motion fits,
`markup` equals `text` and the manifest
is empty. Any key that can generate presentations can call
this route; it shares that route's rate limit and bills usage
the same way. It is not proxied by the Express sample
server.

```bash
curl -X POST "$CONNECT_API_BASE/motion-suggestion" \
  -H "X-Connect-Key: pxc_..." \
  -H "Content-Type: application/json" \
  -d '{
    "gender": "female",
    "heads_tall": 6,
    "text": "Welcome to our hackathon demo!"
  }'
```

### Health & Config

GET/api/health

Liveness + upstream diagnostics. Always returns
`200`. Response:
`{ status: "ok", upstream: "reachable" | "unreachable"
}`. Probes the upstream API on every call.

GET/api/config

Static per-process flags. Response:
`{ mock: boolean, chat: boolean, presenterUrl: string
}`. No upstream probe — cheap to call.
`chat` reflects presence of
`LLM_API_KEY` only, never the key itself.

### Connect Key

GET/api/connect-key

Serve the browser the **publishable** key.
Response: `{ connect_key: string }`. Pass it
directly into
`presenter.initializeWithConnectKey(connectKey, { avatarId,
sceneId, voiceId })`. This is never `PERXONA_CONNECT_SECRET_KEY` —
that one carries chat and chatbot management, which no browser
should hold. `Cache-Control: no-store`. Returns
`501` in mock mode, where there are no keys to
serve.

### Catalog

GET/api/avatars

List avatars. Response:
`Page { items: [{ id, name, thumbnail_urls, … }] }`. (`id` is normalized from the upstream
`avatar_id`.)

GET/api/avatars/:id

Avatar detail (raw, includes `lod_urls`,
`lipsync_configs`, etc.).

GET/api/avatars/:id/motions

Motions for an avatar. Response:
`Page { items: […] }`. Motions are a sub-resource
of an avatar — there is no top-level motions collection.

GET/api/scenes

List scenes. Response:
`Page { items: [{ id, name, … }] }`. (`id`
normalized from `scene_id`.)

GET/api/scenes/:id

Scene detail.

GET/api/voices

List voices. Response:
`Page { items: [{ id, name, … }] }`.

### Chatbot

GET/api/chatbots

List chatbots. Response:
`Page { items: [{ id, name, status }] }`.

POST/api/chatbots

Create a chatbot. Body:
`{ name: string (required), custom_instructions?: string,
tools?: Array }`. Response:
`ChatBotDetailResponse { id, name, status,
custom_instructions, tools }`. Guarded by `ADMIN_TOKEN`;
[Auth Model](https://connect.perxona.ai/#auth-model-en) says where it is
enforced.

GET/api/chatbots/:id

Chatbot detail. Response:
`ChatBotDetailResponse` (includes `id`,
`name`, `custom_instructions`,
`status`, `tools`).

PATCH/api/chatbots/:id

Update a chatbot. Body: partial
`{ name?, custom_instructions?, tools? }`.
Response: updated `ChatBotDetailResponse`. Guarded
by `ADMIN_TOKEN`;
[Auth Model](https://connect.perxona.ai/#auth-model-en) says where it is
enforced.

DELETE/api/chatbots/:id

Delete a chatbot. Returns `204 No Content`.
Guarded by `ADMIN_TOKEN`;
[Auth Model](https://connect.perxona.ai/#auth-model-en) says where it is
enforced.

POST/api/chatbots/:id/knowledge

Upload a knowledge file. Body:
`{ filename: string, content_base64: string, mime_type?:
string }`. Accepted types: `.txt`, `.pdf`,
`.doc`, `.docx`, `.csv` (max
1 MB). The server decodes the base64 payload and forwards it
to the upstream API as multipart. Chunking and embedding run
asynchronously after this responds — the response's
`knowledge.status` is typically still
`"processing"`; poll
`GET /api/chatbots/:id` until it becomes
`"ready"` or `"error"`. Guarded by
`ADMIN_TOKEN`;
[Auth Model](https://connect.perxona.ai/#auth-model-en) says where it is
enforced.

DELETE/api/chatbots/:id/knowledge

Remove the knowledge file from a chatbot. Guarded by
`ADMIN_TOKEN`;
[Auth Model](https://connect.perxona.ai/#auth-model-en) says where it is
enforced.

POST/api/chatbots/:id/chat

Send a message to the chatbot. Body:
`{ messages: Array }` — Connect parts format:
`[{ role: "user", parts: [{ type: "text", text: "…" }]
}]`. Response: `{ id, status, reply_text }`. Pass
`reply_text` to `presenter.present()` to
have the avatar speak it.

### Admin

POST/api/admin/session

Exists only where `ADMIN_TOKEN` is enforced (see
[Auth Model](https://connect.perxona.ai/#auth-model-en)). Body:
`{ token }`. Returns `204` and sets the
admin session cookie that unlocks changes, or
`403`. Studio calls it when a change is first
refused.

### Chat

POST/api/chat

Opt-in LLM chat. Request:
`{ messages: Array }` (OpenAI message format).
Returns `501` until `LLM_API_KEY` is
set. Returns `400` if `messages` is
empty or absent.

📄

**Full contract:** The endpoints above are the
Express demo's proxy API. For the exact field shapes and
schemas of the underlying Connect API, see the OpenAPI spec at
[`/openapi.yaml`](https://connect.perxona.ai/openapi.yaml). For TypeScript presenter types, install
`@perxona/presenter-types@latest`.
