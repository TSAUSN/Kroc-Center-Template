# Freestyle pages (page visual layout) — building one through the API

First done on 2026-11-09 with **Rentals** (`/rentals/`, item `7-cabfa2bbfc-lznvn7`). Japheth asked whether a Freestyle page could be built programmatically, using the homepage as the example. It can.

## How Freestyle is stored

A Freestyle page's layout is **two view files named after the page item's ZUID**, both type `ajax-json`. `zesty-sync.mjs` syncs them like any other view.

| File | What it is |
|---|---|
| `views/z/pvl/<7-item-zuid>.json` | The Manager's editable tree. `layout:root:column:0` holds `children`, keyed `content:block:<6-model-zuid>:<position>:<random>`, each `{html, content, model, name, position, fullName, type:"block", primarytype:"content", newLoc:"layout:root:column:0", oldLoc:"bank"}`. `html` and `content` are the block call. |
| `views/z/pvl/<7-item-zuid>.zhtml` | The compiled layout that WebEngine renders: `<div className={styles.pvlRoot}>` with one `{{block('/-/block/<model>.html?variant=<7-zuid>')}}` per line, in order. |

`views/z/layouts/layouts.json` defines the Manager's row and column presets (2 columns etc.). Every KROC page so far is a single root column, and blocks own their own grids.

**The page view must call `{{ this.autolayout(auto) }}`.** That renders the `.zhtml` inside `<div class="pvl-container">`. A bare `{{ this.autolayout() }}` ignored the layout and printed the item's fields as `pal-*` markup (found on `informational_pages`; fixed 2026-11-09).

## Recipe

**Use `scripts/zesty-page.mjs build <page.json>`** (2026-11-09; built Careers). It does steps 2–4 below: resolves every `[model, variant name or ZUID]`, creates the item if no item of the model has that path, writes and pushes both layout files, then checks every block rendered in order. `--dry-run` prints the plan; `show <path>` lists a page's layout. Record each page in `KROC-draft/page-builds.md`: every design section, with each missing one and the reason.

The manual steps, for reference:

1. **Variants first:** every block the page needs, with the design's copy (`zesty-variant.mjs create`).
2. **The page item:** `POST content/models/<page-model>/items` with `data` (the required fields), `web {pathPart, metaTitle, metaLinkText, parentZUID:"0", canonicalTagMode:1, sitemapPriority:-1}`, and `meta {listed:true, langID:1}`.
   - Check the path is free first (a GET returns 404).
   - `zesty-variant.mjs` only makes block items, so a one-off script using `zesty-api.mjs`'s `api()` + `pullToLocal()` did this.
3. **The layout:** write both `z/pvl/<item>.json` and `.zhtml` in the shapes above, then `zesty-sync.mjs push` both. A scan never creates files.
4. **Verify:** fetch the page and check every block's section id (`kroc-<block>-<7-zuid>`) appears, in order, inside `pvl-container`.

## Gotchas

- **A block call to a variant that no longer exists fails the whole page with HTTP 400**, not just that block. On 2026-11-09 the homepage was 400 because its layout still named the deleted Family Play "(copy)" variant `7-dce2dae3a3-j1khws`. When a variant is deleted, remove it from every `z/pvl/*.zhtml` (and `.json`).
- **The homepage's pathPart is `zesty_home`, but it is served at `/`.** Its page.json takes `"model": "homepage", "path": "zesty_home"`; the tool verifies at the item's `web.path` (built 2026-11-16).
- An API-made page item has `version: null` until it is saved in the Manager. Dev renders it anyway; the live domain needs a publish.
- The Freestyle editor opens an API-written `.json` cleanly and finds each block's variant (verified 2026-11-23, column rows included; see below).

## Custom tools, and rendering one page's layout somewhere else (custom-forms research, 2026-11-23)

Learned while testing a Freestyle form builder on `/test-page/` (item `7-9aa3ebdfc7-0kr5hq`). Source: the Freestyle app bundle (`apps.zesty.io/freestyle/`, an iframe in the Manager) plus live tests.

- **Manage → Manage Tools writes to `z/layouts/layouts.json`**, the same file as the column presets. Each tool is a key (its name) → `{uid, name, type, html, preview, classes, droppable, group…}`; new uids start at 300. Editing the file and pushing it is equivalent to the dialog. It is instance-wide: every editor sees every tool.
- **Type `component` tools cannot be dragged in the current build.** The sidebar hides the Components tab (`sidebarTabLists.filter(e => 2 !== e.id)`). **Type `design` tools are listed in Elements → Designs** and drag fine. Columns presets are type `columns`.
- **A placed tool is copied by value.** Its `html` is written into the page's `z/pvl/<item>.json` and `.zhtml`. Editing the tool later does not change pages that already use it.
- **Per placement, a design tool only gets** width/height, margin/padding, Classes and background colour. There is no text or attribute editing, and `droppable` is ignored for designs: a `*` in a design's html prints literally, and nothing can be dropped into it. Only Heading/Paragraph/WYSIWYG elements have editable text (plus "Connect Content" to bind a field).
- **The editor canvas shows a block's server HTML but runs no scripts**, so every React-mounted KROC block appears as an empty bar there. Where editors need to see a block in the canvas, print an inline-styled static preview in the block view and let React replace it (first done in the `form_field` block of the 2026-11-23 forms prototype, since removed). The canvas also has no site CSS, so classes don't help; use inline styles.
- **An API-written layout with column rows opens cleanly in the editor** (verified 2026-11-23 on the Forms page `7-82c4dec48b-rgf3xm`). Column node shape: key `design:columns:2columns:<pos>:<rand>` with `columns` + `children` keyed `<fullName>-1:2 Columns - Equal:<i>`, each holding block nodes whose `newLoc` is that column key. The `.zhtml` is Freestyle's `buildHTMLTree`: a node with children splits its `html` on `*`.
- **A dropped block gets a variant picker** (existing variants, searchable). Editing or creating a variant goes through "Edit Content", which leaves the Freestyle editor.
- **Columns render with inline `display:flex` only.** `className={styles.pvlRow}` stays literal in the server output, so the default presets don't stack on mobile. A custom columns preset with real classes would.
- **Rendering another item's layout works:** `{{each <model> as p where p.zuid = '{alias.field}'}}{{p.autolayout(auto)}}{{end-each}}`. It works from inside a block view too, and blocks inside that layout render (block-in-block is fine). A static `{{ include /z/pvl/<zuid>.zhtml }}` also renders. A dynamic include path (`/z/pvl/{$x}.zhtml`) renders nothing, and a `$variable` inside `where` hung the render, so interpolate a field or loop alias instead.
