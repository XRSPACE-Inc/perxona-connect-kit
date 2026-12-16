# Contributing to Perxona Connect Kit

This guide is for people, and the coding agents working for them, who change **this repository**
and send the change back. If you cloned a sample to build your own application, you do not need
it: start from [`AGENTS.md`](AGENTS.md) and the sample's own `README.md` instead.

## What belongs here

- **Samples stay minimal and self-contained.** Each sample and tool has its own dependencies and
  its own docs, and shares no code or build step with the others. `samples/express/` uses `npm`
  and Node 22 or newer on purpose, because that is what someone cloning it already has.
- **Demos in the Express sample are vanilla JavaScript with no build step.** Do not add a bundler
  or a framework to `samples/express/public/demos/`.
- **Write for a reader with no inside knowledge.** Before adding anything, ask whether a developer
  who has only this repository and the handbook would understand it.
- **`main` must run against production.** Every sample on `main` has to work with the production
  Connect API and the released presenter. If your change depends on something that has not been
  released yet, keep the pull request as a draft until it has.
- **Never commit a key or a `.env`.** When you add a configuration variable, add it to the
  sample's `.env.example` and its README.

## Files you do not edit by hand

| Path | Where it comes from |
| --- | --- |
| `docs/en/`, `docs/zh-tw/`, `docs/ja/`, `llms.txt`, `llms-full.txt` | Generated from the handbook at <https://connect.perxona.ai> by [`tools/handbook-to-markdown/`](tools/handbook-to-markdown/) |

The handbook and the [Connect API contract](https://connect.perxona.ai/openapi.yaml) are maintained by
Perxona outside this repository. If one of them is wrong,
[open an issue](https://github.com/XRSPACE-Inc/perxona-connect-kit/issues). Do not add a copy of the
contract here: link to the published one, which always matches production.

### Updates proposed by a workflow

Two workflows run every day, and can be started by hand from the Actions tab. When something changed,
each pushes a branch and opens an issue with a link that creates the pull request:

| Workflow | What its pull request changes |
| --- | --- |
| `Regenerate docs` | `docs/en/`, `docs/zh-tw/`, `docs/ja/`, `llms.txt` and `llms-full.txt`, from the production handbook |
| `Update presenter types` | `samples/express/package-lock.json`, to the latest `@perxona/presenter-types` |

Enable auto-merge on the docs pull request after a look at the diff, and merge the other one by hand.
Merging closes the issue. While a pull request is open, later runs leave it alone, and a newer change
gets its own issue after the merge. If it is out of date or has a conflict, close it, and the next run
proposes the change again. Do not push to these branches, because a later run can overwrite them.

`Regenerate docs` fails when a page disappears or loses more than half its text. See
[`tools/handbook-to-markdown/`](tools/handbook-to-markdown/README.md#when-a-page-is-lost) for what to
do then.

The issues are assigned to the accounts in the repository variable `UPDATE_ASSIGNEES`, separated by
commas. GitHub cannot assign an issue to a team.

## Sending a change

1. Fork the repository, or create a branch if you have write access.
2. Make the change and run the checks below.
3. Open a pull request against `main`. Say what behaviour changed, list the commands you ran, and
   attach a screenshot or recording for anything visible under `public/`.
4. CI must be green before the pull request can merge. No approving review is required, with one
   exception: a change to `.github/workflows/`, `.github/scripts/`, `.github/guards/` or
   `.github/CODEOWNERS` needs an approval from a code owner. A maintainer merges pull requests that come from a fork.

Use a conventional prefix in commit subjects (`feat:`, `fix:`, `docs:`, `chore:`) and refer to
issues in this repository as `#N`.

## Checks

CI runs the same commands on every pull request. They need no key and no network access to
Perxona, so a fork gets the same result as a branch. Keep it that way: do not add a step to the
pull request workflow that needs a credential.

Express sample, from the repository root:

```bash
(cd samples/express && npm ci --ignore-scripts)
node --test .github/guards/*.test.mjs
npm ci --ignore-scripts --prefix .github/ci

(cd samples/express && for f in server.mjs scripts/*.mjs public/demos/*/app.js; do node --check "$f"; done)
.github/ci/node_modules/.bin/eslint --config .github/ci/eslint.config.mjs samples
.github/ci/node_modules/.bin/tsc --noEmit --checkJs --allowJs \
  --module nodenext --moduleResolution nodenext --target es2022 --skipLibCheck \
  samples/express/public/demos/*/app.js
node --test .github/ci/*.test.mjs
(cd samples/express && npm test)
```

The `tsc` command checks every demo's calls into `<sv-presenter>` against
`@perxona/presenter-types`, and an event's payload where the handler names the event type. The
command also type-checks the rest of each `app.js`, so annotate a DOM lookup when you use a
property that only a specific element has, the way the existing demos do.

`node --test .github/ci/*.test.mjs` keeps the presenter host guard (`ALLOWED_PRESENTER_HOSTS`) identical in every demo's
`app.js` and checks what it accepts; change the guard in all of them together.

`npm test` starts `server.mjs` against a fake Connect API on your machine
([`samples/express/tests/helpers/`](samples/express/tests/helpers/)), so it needs no key either. It
covers who may change data: running locally, deployed, and with `ADMIN_TOKEN` set elsewhere.
Where the server's secrets go is checked separately, by [the secrets guard](#the-secrets-guard).

The linter and type checker settings live in [`.github/ci/`](.github/ci/), outside the sample, so
that `npm install` in the sample stays small. Change them in a pull request like any other file.

VRM uploader, from `tools/vrm-uploader/`:

```bash
bash -n upload-vrm.sh
shellcheck --format=gcc upload-vrm.sh
pnpm install --frozen-lockfile
pnpm exec eslint .
pnpm exec vitest run
```

Scheduled updates, from the repository root:

```bash
shellcheck .github/scripts/*.sh
node --test .github/scripts/*.test.mjs
python3 -m venv /tmp/handbook-venv
/tmp/handbook-venv/bin/pip install --require-hashes --only-binary :all: -r tools/handbook-to-markdown/requirements.txt
/tmp/handbook-venv/bin/python tools/handbook-to-markdown/test_handbook2md.py
```

Follow `samples/express/.editorconfig` (UTF-8, LF line endings, two-space indentation, a final
newline) everywhere in the repository, and do not reformat lines your change does not touch.

### The secrets guard

`node --test .github/guards/*.test.mjs` runs the guard in [`.github/guards/`](.github/guards/).
Unlike `npm test`, which any pull request may change, it is owned by the code owners and checks one
thing on its own: where the server's secrets go. It starts `server.mjs` with fake keys against a
fake Connect API, a fake presenter host and a fake LLM host on your own machine, so it needs no key
and no network, once as it runs locally and once as it runs deployed on Vercel with `ADMIN_TOKEN`
set, signed in as the owner and not. It checks four things:

- neither the secret key, `LLM_API_KEY` nor `ADMIN_TOKEN` appears in a response body or header
  (`Set-Cookie` included), including the responses to errors from the Connect API and the LLM host;
- `GET /api/connect-key` returns the publishable key;
- the secret key is only sent to `PERXONA_API_BASE_URL`, never to `PRESENTER_URL` or the LLM host,
  `LLM_API_KEY` is only sent to the LLM host, and `ADMIN_TOKEN` to none of them;
- the server refuses to start when `PERXONA_API_BASE_URL` or either key is unset or empty.

It finds every route that `server.mjs` declares as `app.<method>("<path>")` and searches every
response for every secret. It does not check what a route answers otherwise, so a new route,
or a route that answers an error to the guard's request, does not fail those checks; such a route
is named in the output as a diagnostic.

When the guard fails, it names the route and the response, or the host a secret was sent to. Fix
`server.mjs`: return the secrets nowhere a browser can read them, send the secret key only in the
`X-Connect-Key` header of calls to `PERXONA_API_BASE_URL`, send `LLM_API_KEY` only to the LLM
host, and never send `ADMIN_TOKEN` anywhere. Do not change the guard to make it pass; it is owned
by the code owners, and a change to it needs their approval. If you think the guard is wrong, say
so in the pull request.

One failure is not about a leak: "was never sent to the … host" means the guard no longer reaches
that host through `server.mjs`, for example because `POST /api/chat` now refuses the guard's
request or a setting the guard sets was renamed. Ask a code owner to update the guard in the same
pull request.

The guard catches a leak made by mistake, not a change written to get past it: `server.mjs` comes
from the pull request and can tell that it is running under the guard. A green run does not
replace reading the change. It also does not see a route declared another way, such as through
`express.Router()`, or a file under `public/` that `server.mjs` writes.

## Correcting a fact

One fact is often written in several places, each for a different reader, and the copies rarely
share a searchable phrase. A search for the corrected wording cannot tell you that you are
finished, so open each of these and read it:

- `README.md`, including its FAQ and the "Samples and tools" list
- `AGENTS.md`, `samples/AGENTS.md` and `tools/AGENTS.md`
- the sample's or tool's own `README.md` and `AGENTS.md`
- `samples/express/.env.example`, `samples/express/public/index.html` and each demo's `README.md`
- code comments and the text of test assertions

If the same fact is also in the handbook, say so in the pull request or open an issue, so that it
is fixed there too.

Check what a key, a scope or an endpoint can do against the handbook's API reference or the
[OpenAPI contract](https://connect.perxona.ai/openapi.yaml) before you write it down. Do not write it
from memory.

## Adding a demo, a sample or a tool

A **sample** is a standalone app for one runtime or framework, in its own directory under
`samples/`, such as `samples/express/`. A **demo** is one page inside a sample, such as Embed or
Studio in the Express sample.

**A demo in the Express sample** goes under `samples/express/public/demos/<name>/` with its script
in `app.js`, the file name the type check in CI looks for. In the same pull request, update:

- `samples/express/public/index.html`, with a link and a one-line description
- `samples/express/README.md`: the directory tree, the list of demos, and the route and
  environment variable tables if the demo adds to them
- `samples/express/AGENTS.md`: the architecture and configuration sections
- `samples/express/.env.example`, if the demo adds a variable

**A sample for a new runtime or framework** gets its own directory under `samples/` with its own
`README.md`, `AGENTS.md` and dependency manifest. Add it to `samples/AGENTS.md` and to the
"Samples and tools" list in `README.md`. It chooses its own layout and states it in its
`AGENTS.md`: the paths and file names above belong to the Express sample. A variation in the user
interface is a demo of an existing sample, not a new sample.

**A tool** follows the same rules under `tools/`, with its index in `tools/AGENTS.md`.

A new sample or tool also needs a CI job in `.github/workflows/ci.yml`.

Two existing directories are not samples or tools in this sense, and these rules do not apply to
them:

- `samples/maker/` is a page that presents a project built with the kit and links to that
  project's own repository. A page like it needs only a `README.md` and a link from the root
  `README.md`.
- `tools/handbook-to-markdown/` is the maintainers' script that generates `docs/`, `llms.txt` and
  `llms-full.txt`.

## When a sample's behaviour changes

The handbook has chapters that describe the Express sample. If you change what the sample does,
say so in the pull request so that the handbook can be updated to match.

## When something breaks

If a sample stops working against production, the presenter misbehaves, or the handbook or the
API reference is wrong,
[open an issue](https://github.com/XRSPACE-Inc/perxona-connect-kit/issues).

## For coding agents

The rules for each sample and tool are in its own `AGENTS.md`. Subdirectories carry a `CLAUDE.md`
that imports the `AGENTS.md` beside it. If your agent loads only `CLAUDE.md` files and you add
your own at the repository root, import [`AGENTS.md`](AGENTS.md) from it so that these rules are
still read.
