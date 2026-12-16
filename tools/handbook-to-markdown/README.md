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
the pull request. To get one sooner, start the workflow by hand from the Actions tab. Run the script
yourself only to try a change to it.

The generated files are overwritten on every run, and the page of a section that left the handbook
is deleted, so do not edit `docs/en|zh-tw|ja/`,
`llms.txt` or `llms-full.txt` by hand. To change the summary or the "Key facts for agents" list
at the top of `llms.txt`, edit the `lines` list in `handbook2md.py` (the block under
`# llms.txt (EN)`) and run the script again. Everything else comes from the handbook itself.

## When a page is lost

The workflow fails if a page disappeared or lost more than half its text, because that is more often a
broken conversion than an edit. Renaming a section counts too, since its page gets a new file name. If
the handbook really changed that way:

1. Merge or close the workflow's open pull request, if there is one. While it is open, a run does not
   propose anything newer.
2. Start the workflow by hand with `allow_page_loss` selected, and merge the pull request from its
   issue. Until then the daily run keeps failing, because it compares against `main`.

## llms.txt on the website

https://connect.perxona.ai/llms.txt is a short pointer to the files in this repo; it is not a copy
of `llms.txt` and does not need updating when they change.
