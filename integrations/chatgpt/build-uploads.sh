#!/usr/bin/env sh
# Builds everything uploaded to ChatGPT and OpenAI, into integrations/chatgpt/uploads/ (git-ignored):
#   uploads/perxona-connect-kit-plugin.zip  the plugin, for OpenAI's plugin submission portal
#   uploads/perxona-connect-kit.zip         the perxona-connect-kit skill alone, for ChatGPT's Skills page
#   uploads/project/                        files for a ChatGPT Project, under the names
#                                           project-instructions.md refers to
# Run from anywhere: sh integrations/chatgpt/build-uploads.sh
set -eu
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
out="$here/uploads"

rm -rf "$out"
mkdir -p "$out/project"

# Stage the plugin with the starter files in the skill's templates/ folder, so the skill never
# has to fetch them: a sandbox without network access cannot.
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
cp -R "$here/plugin/." "$stage/"
templates="$stage/skills/perxona-connect-kit/templates"
mkdir -p "$templates"
cp "$root/integrations/starter/avatar.html" "$templates/avatar.html"
cp "$root/integrations/react/PerxonaAvatar.tsx" "$templates/PerxonaAvatar.tsx"
cp "$root/integrations/supabase/functions/perxona-chat/index.ts" "$templates/perxona-chat.ts"

# plugin.json sits at the root of the ZIP, next to skills/ and assets/.
(cd "$stage" && zip -qr "$out/perxona-connect-kit-plugin.zip" plugin.json skills assets -x '*.DS_Store')

# The skill alone, for ChatGPT's Skills page. See README.md.
(cd "$stage/skills" && zip -qr "$out/perxona-connect-kit.zip" perxona-connect-kit -x '*.DS_Store')

cp "$root/llms-full.txt" "$out/project/llms-full.txt"
cp "$root/integrations/starter/avatar.html" "$out/project/avatar.html"
cp "$root/integrations/react/PerxonaAvatar.tsx" "$out/project/PerxonaAvatar.tsx"
cp "$root/integrations/supabase/functions/perxona-chat/index.ts" "$out/project/perxona-chat.ts"

echo "Plugin (ChatGPT → Plugins → New Plugin, or OpenAI plugin portal → Upload plugin): $out/perxona-connect-kit-plugin.zip"
echo "Skill (ChatGPT → Plugins → Skills → Create → Upload): $out/perxona-connect-kit.zip"
echo "Project files (ChatGPT → Projects → project files):"
ls -1 "$out/project"
