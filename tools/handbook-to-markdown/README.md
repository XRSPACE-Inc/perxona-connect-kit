# handbook-to-markdown

Regenerates `docs/` (per section, per language), `llms.txt` and `llms-full.txt` from the
single-page handbook at https://connect.perxona.ai.

```bash
pip install -r tools/handbook-to-markdown/requirements.txt
curl -fsS https://connect.perxona.ai/ -o /tmp/handbook.html
python3 tools/handbook-to-markdown/handbook2md.py /tmp/handbook.html .
```

The [`Regenerate docs`](../../.github/workflows/regenerate-docs.yml) workflow runs this every day
against the production handbook. When the result changed, it opens an issue with a link that creates
the pull request. To get one sooner, start the workflow by hand from the Actions tab. It fails if a
page disappeared or lost more than half its text; if the handbook really changed that way, start it
by hand with `allow_page_loss` selected. The daily run keeps failing until that pull request is
merged, because it compares against `main`. Run the script yourself only to try a
change to it.

The generated files are overwritten on every run, and the page of a section that left the handbook
is deleted, so do not edit `docs/en|zh-tw|ja/`,
`llms.txt` or `llms-full.txt` by hand. To change the summary or the "Key facts for agents" list
at the top of `llms.txt`, edit the `lines` list in `handbook2md.py` (the block under
`# llms.txt (EN)`) and run the script again. Everything else comes from the handbook itself.

https://connect.perxona.ai/llms.txt is a short pointer to the files in this repo; it is not a copy
of `llms.txt` and does not need updating when they change.
