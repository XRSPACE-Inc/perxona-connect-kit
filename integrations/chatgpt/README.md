# Build with Perxona in ChatGPT

Two ways to teach ChatGPT the kit today, plus the plugin we submit to OpenAI's public Plugins
directory.

| Way | Who sets it up | Best for |
| --- | --- | --- |
| **Skill** (recommended) | Each user, or a workspace admin | Anyone on a plan with Skills. The `perxona-connect-kit` skill. |
| **Project** | One organizer, shared with the team | Guided help for non-developers, from idea to a working page |

> [!NOTE]
> **Why not a custom GPT?** OpenAI is retiring custom GPTs: new ones can no longer be created,
> and existing ones stop working on Dec 11, 2026 (see
> [Sharing and publishing GPTs](https://help.openai.com/en/articles/8798878-sharing-and-publishing-gpts)).
> Skills and Projects are not affected.

Build the uploads first:

```bash
sh integrations/chatgpt/build-uploads.sh
```

This writes `integrations/chatgpt/uploads/` (git-ignored): `perxona-connect-kit.zip` for the skill,
`project/` with four files for a Project, and `perxona-connect-kit-plugin.zip` for the
[public listing](#public-listing-in-the-plugins-directory).

## Option 1 · Skill (recommended)

1. In ChatGPT, open **Plugins** and start a new plugin. In the **New Plugin** dialog, choose
   `uploads/perxona-connect-kit-plugin.zip`, then select **Add plugin**.

   Upload the plugin ZIP here, not `perxona-connect-kit.zip`. This dialog only accepts a plugin
   archive and rejects the skill-only ZIP with "Plugin archive must contain
   `.codex-plugin/plugin.json` … or plugin content such as `skills/*/SKILL.md`".
2. To add the skill alone instead, use **Plugins → Skills → Create → Upload from your computer**
   and pick `uploads/perxona-connect-kit.zip`.
3. In any chat, ask for an avatar app. ChatGPT uses the skill when the request matches.

Skills are available on Business, Enterprise and Edu plans. Enterprise and Edu admins may need to
turn them on.

The skill ([`plugin/skills/perxona-connect-kit/SKILL.md`](plugin/skills/perxona-connect-kit/SKILL.md))
asks the user to paste only the publishable key and writes it into the code itself; it never asks
for the secret key. It gives a single page, a web app and a Perxona chatbot their own paths, and
its "First-time setup" section walks a new user one step at a time, from sign-up to a file that
runs with nothing left to change in the code. It
names no other AI product, because OpenAI's portal flags listing text that does. The kit keeps a
twin of this skill for another assistant, listed in [`integrations/README.md`](../README.md).
When you change one, make the same change in the other.

## Option 2 · Project

1. In ChatGPT, create a Project named **Perxona Avatar Builder**.
2. Add the four files from `uploads/project/` as project files.
3. Paste everything in [`project-instructions.md`](project-instructions.md) into the Project
   instructions.
4. Share the Project with your team.

Rebuild and re-upload whenever the kit changes.

## Using it

Describe what you want. Examples:

> 我不會寫程式。我想做一個會說中文的 3D 店員，幫客人推薦咖啡。

> I have a Next.js app with an OpenAI chat route. Add a Perxona avatar that speaks each reply.

ChatGPT's canvas may not be able to load the avatar engine, so for HTML you get a file to
download and open in your browser.

## Public listing in the Plugins directory

[`plugin/`](plugin/) is the plugin we submit to the Plugins directory that ChatGPT and Codex
share. It contains the skill only, with no MCP server: ChatGPT writes the code, and does not call
Perxona itself. A skills-only plugin leaves out the review information, test cases and a demo
video, that a plugin with MCP connections needs
([Upload and submit your plugin](https://developers.openai.com/plugins/deploy/submission)).

| File | What it is |
| --- | --- |
| [`plugin/plugin.json`](plugin/plugin.json) | Package identity, plus the listing text, category, icon and starter prompts under `extensions.com.openai`. The portal fills in its form from these. |
| [`plugin/skills/perxona-connect-kit/SKILL.md`](plugin/skills/perxona-connect-kit/SKILL.md) | The skill |
| `plugin/assets/icon.png` | The listing and composer icon |

To submit it, or an update:

1. For an update, raise `version` in `plugin/plugin.json` and rewrite
   `publication.release_notes`.
2. Run `build-uploads.sh`.
3. In the [OpenAI plugin portal](https://platform.openai.com/plugins), choose the XRSPACE
   organization, select **Upload new or existing plugin**, and upload
   `uploads/perxona-connect-kit-plugin.zip`. You need to be an owner of that organization, or
   have Apps Management write access, and the organization needs a completed business
   verification.
4. Fix any findings, then select **Submit for review**. After approval, select **Publish plugin**.

See [Upload and submit your plugin](https://developers.openai.com/plugins/deploy/submission) for
the full portal flow. A hosted MCP server would let ChatGPT show the avatar inside the chat; it is
not built yet, and the listing does not need it.

## Codex

OpenAI Codex reads [`AGENTS.md`](../../AGENTS.md) at the repo root. Open a clone of this repo in
Codex and ask for what you want; no setup is needed.
