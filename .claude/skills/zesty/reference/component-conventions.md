# Block view + component conventions

`AGENTS.md` (repo root) is the full rulebook — §2 hard rules, §3 Parsley data access, the component map and each block's field contract. This is the checklist distilled from building the blocks so far; read the closest sibling component (`churchkids.jsx`, `cardgrid.jsx`, `churchministries.jsx`) before writing a new one.

## Parsley

- Parsley parses `{{` **everywhere**, comments included. Never write a double open-brace except as an intentional call.
- Block view data: `const item = {{this.toJson()}};` then `item.<field>` — safe for quotes and newlines. Hand-built `"{{!this.x}}"` strings break on a `"` or newline; don't use them for anything an editor types.
- **A field that holds JSON text (or any backslash) can't ride in a JS string**: `toJson()` and `escapeForJs()` both let its backslash escapes through, and a stored `\"` kills the script. Print it raw into `<script type="application/json">` and read `textContent`. Have the writer store `\` and `<` as `\` / `<`, since raw printing collapses `\\`. Parsley also collapses `\\` in a view's own source: build such a regex with `String.fromCharCode(92)`. Details: AGENTS.md §3 "Escaping: backslashes" (`custom_forms.html`, the loader's `kroc-saved-menu`, `krocStoredJson` in admintools.jsx).
- **Third-party embeds** (forms, calendars): frame the service's https page; never load its embed script on our pages (on stage any page script can read the visitor's Zesty session), and refuse `*.zesty.io` / `*.zesty.dev` sources. Auto-height only where the frame posts its height (`KrocFormEmbed` in forms.jsx; Wufoo needs `?embedKey=`). Accept a message only when `e.source` is that frame's window.
- Repeaters: `[{{ this.<repeater> }}]` (raw rows), then `[].concat(v || []).flat().filter(Boolean)` in the component — the wrapper keeps an empty field parseable.
- Section element: `<section class="mx-4 mt-7 lg:mt-12" id="kroc-<slug>-{{this.zuid}}"></section>`, mounted with `ReactDOM.createRoot(...).render(<Component data={data} />)`.
- IDE errors on Parsley lines are noise.

## Component

- One global function per file, `function BlockName(props)`, reading `props.data`. Helpers from earlier loader scripts: `cx` (classnames), `Icon` (`<Icon id="#i-name" />` sprite in `components/icons.html`), `krocExternalUrl` (adds a missing `https://`, in `catalog.jsx`), `krocSortRows` (sorts only when every row has `sort_order`, in `featuredpages.jsx`), `useKrocMediaUrls` + `krocMediaZuid` / `krocMediaDirectUrl` (in `cardgrid.jsx`, so a user loads after it), `krocYouTubeId` (any YouTube link → id, in `aboutjoankrocstory.jsx`; embed it the way that block does), `CheckList` (`tone`, `columns={2}` = one column below `sm`). `KrocSmsCard` (red "Text KEYWORD to SHORTCODE" card, in `careersapply.jsx`; `variant="alerts"` adds a heading + CTA).
- Header comment: block + variants, where it appears, provenance of non-obvious fields, every deviation from the design and the reason. Match the density of sibling files.
- **Presence-driven:** every optional part renders only when filled, wrappers included (no empty flex rows, no margins left behind); a two-column layout collapses to full width when one side is empty; render nothing when nothing is filled. `trim()` every text value.
- **Every heading and body needs its mobile size.** A bare `text-heading-md` (34px) on mobile was the commonest design gap (9 blocks, fixed 2026-11-16). Section heads above a block use `KROC_SECTION_HEAD` (shared.jsx); card titles are 19–22px, body 13px below `lg`. Check with a 402px render, not by reading classes.
- **Links:** pass every authored link through `krocExternalUrl` (a bare `test.com` otherwise resolves inside the page). After placing a page, audit every `<a>` for empty / `#` / relative hrefs.
- Desktop and mobile are separate designs: mobile is the base, `lg:` the desktop. When an element moves between surfaces (CTA top-right vs bottom), render it twice with `hidden lg:inline-flex` / `lg:hidden` so only one reaches the accessibility tree.
- Use exact pixel values from the designs (`text-[13px]`, `px-[22px]`); tokens where they exist (`text-content`, `text-content-muted` = #575757, `bg-surface`, `bg-surface-muted` = area #EFEFEF, `rounded-card` 20px, `text-heading-md` 34px, `text-heading-sm` 28px, `btn btn-secondary btn-sm`). Ignore the linter's "canonical class" suggestions.
- **Contrast:** brand red #EF3E42 fails AA for small text on white (3.86:1) → use `text-brand-red-300` #C5000E (6.21:1) and say so in the header and report. navy-150 #61769C passes on pure white only.
- Tailwind v4: utilities beat `@layer components` (`btn-block lg:w-auto` works). Arbitrary values fine (`bg-[linear-gradient(...)]`).
- Media sub-fields: resolve with `useKrocMediaUrls`; an unresolved image leaves its slot empty, never a broken `<img>`.
- **Read repeater rows by their real sub-field names** (`zesty-model.mjs show <model>`), and test with those keys. `people.jsx` read `headshot` for `headshot_image`, and no People photo rendered for months.
- **Email (D-17 / SCHEMA-39):** never print an address; put the `mailto:` behind "Contact {first name}" ("Contact us" without a name). Phone stays visible. The rule beats a design that prints the address.
- **Before generalising a red band or card, measure it:** white on #EF3E42 fails below 24px, so red surfaces render `bg-brand-red-300`, and translucent white on red-300 needs ≥ 85% for small text (72% = 3.61, 80% ≈ 4.25, 85% = 4.69, 90% ≈ 5.15).
- Links: `href={url || undefined}` so an empty link renders without `href`.
- A whole authored section in one WYSIWYG uses `.kroc-rt` (the prototype's rich-text scale, incl. the `.rt-cols` icon row); a body inside a designed card uses `.kroc-prose` resized to the card's type.
- WYSIWYG: build the markup object in a variable (`const html = { __html: … }`) — writing it inline is a double open-brace, which Parsley evaluates. `ssr-check.cjs` lists every such line. Treat a tag-only body (`<p>&nbsp;</p>`) as empty.

## After writing

`npm run format` (Parsley-safe), `npm run build:css` whenever classes change, then `ssr-check.cjs`.

## Pagesets that carry blocks (found 2026-11-17, events)

- **Never `toJson()` an item that can have a Freestyle layout.** With a layout saved, `toJson()` also prints the layout's block data, and its escaping breaks the page script ("Expecting Unicode escape sequence"). Print the fields through a `views/datasets/<row>.json` snippet with `escapeForJs()` (`datasets/event.json`).
- **`autolayout(auto)` with no saved layout prints the item's raw fields** in a `pal-container`. Wrap it, `<div class="[&>.pal-container]:hidden">{{ this.autolayout(auto) }}</div>`, so a layout shows when there is one and nothing shows otherwise (`views/events`).
