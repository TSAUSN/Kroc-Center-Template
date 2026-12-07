# Zesty API facts (verified on the KROC dev instance)

The public docs (docs.zesty.io, index at `/llms.txt`, raw pages at `<page>.md`) give endpoints but rarely shapes or side effects. **When in doubt, read existing objects from the instance and copy their shape** — that is how everything below was established.

## Hosts

- Instance API: `https://<instance_zuid>.api.zesty.io/v1` — `content/models`, `content/models/<m>/fields`, `content/models/<m>/items`, `web/views`, `web/stylesheets`, `web/scripts`.
- Accounts: `https://accounts.api.zesty.io/v1/instances/<instance_zuid>` → `randomHashID` (`6wz46m14`).
- Dev WebEngine (preview): `https://<randomHashID>-dev.webengine.zesty.io` — `/-/block/<model>.html?variant=<7-zuid>`, `/-/gql/`, `/-/gql/<model>.json`, `/custom-endpoints/*`.
- **Browser calls (CORS), checked 2026-12-03:** the instance API, `auth.api.zesty.io` and `accounts.api.zesty.io` answer preflights (with `Authorization`, any method) for any `https://*.zesty.io` origin — stage, live webengine, Manager — and refuse others with 400, `kroc.zesty.dev` included. The Zesty login cookie `APP_SID` is readable by page JS on the stage domain, and works as `Authorization: Bearer <APP_SID>`. `auth.api.zesty.io/verify` → `meta.userZuid`; `accounts…/v1/instances` (user session) lists the user's instances with `randomHashID`, which is how `nav-editor.html` finds its instance from the hostname. Each call takes ~0.6 s from a browser.
- Media manager: `https://media-manager.api.zesty.io` — `/file/<3-zuid>`, `/bin/<1-id>`, `/bin/<1-id>/files`. `/site/<instance>/bins` returns 401 for developer tokens → find the bin through an existing file.
- Media storage (upload): `https://media-storage.api.zesty.io/upload/<bin.storage_driver>/<bin.storage_name>` — multipart `bin_id`, `group_id` (= bin id for the top level), `user_id`, `file`. Provider is the bin's `storage_driver` (`gcp`); the docs' `gcs` → 400 "Unsupported provider".

## Models + fields

- Create model: `POST content/models` `{name, label, type: block|dataset|pageset|templateset, description, listed}`. A block model immediately gets a generated view `-/block/<name>.html` ("Template File is empty" placeholder). A **templateset** (single-page) model gets a generated page view `views/<name>` (`{{this.autolayout()}}`) but **no page item** — the Manager makes one, the API doesn't (waited 60 s, 2026-12-03). Create it: `POST content/models/<6>/items {data, web: {pathPart, metaTitle, metaLinkText, parentZUID: "0", canonicalTagMode: 1, sitemapPriority: -1}, meta: {listed: true, langID: 1}}` → version 1, serves at `/<pathPart>/` at once (`nav_editor`). Zesty has **no JSON field type**: store JSON in a `textarea` and print it with `escapeForJs()`. `zesty-model.mjs create` refuses a spec with no fields, so a page model that holds nothing gets a `title`.
- **Leads (form submissions):** `GET env/leads` (instance API) returns every entry: `{zuid, form (= the zlf value), formData {name: value…}, dateCreated, viewed, …}`. Works with the developer token and with a browser's APP_SID (Form Editor, 2026-12-03). `web/leads` and `leads` are 404.
- **Instance settings:** `GET env/settings` lists them (`{ID, ZUID: 29-…, category, key, keyFriendly, dataType, value, tips}`); `PUT env/settings/<29-ZUID>` with `{category, key, keyFriendly, dataType, value}` changes one — the numeric `ID` answers "does not exist". Form email lives in category `contact-form`: `sending_email` (From; **no email at all while empty**), `recipients` (default To), `reply_email`, `honeypot`, `safe_emails` (CSV; `email_override` only reaches these). A form sending `zcf=1` emails the entry; `email_override=a@x,b@y` (comma-joined, several work) replaces the To. Tested 2026-12-03.
- **Response headers are instance settings** (category `security`): `content_security_policy`, `x_frame_options`, `strict_transport_security`, `x_content_type_options`, `referrer_policy`, `feature_policy`. They are real HTTP headers on stage and live, applied at once with no cache bust. Head Tags (`web/headtags`) only add `<meta>`, which browsers ignore for `frame-ancestors` / X-Frame-Options. Framing policy in use: `frame-ancestors 'self' https://*.manager.zesty.io https://apps.zesty.io`; the Manager preview needs `*.manager.zesty.io`, and Freestyle preview needs `apps.zesty.io`. `X-Frame-Options: SAMEORIGIN` would break both. Also in `security`: `authorization_key` / `headless_authorization_key` put ALL / headless WebEngine requests behind a Bearer secret.
- **Sharing code between page views without the loader:** `{{ include /components/<file>.jsx }}` *inside* a page view's `text/babel` script inlines the file's text at render; CurrentView then compiles it with the rest, so its declarations stay inside the script's IIFE (`admintools.jsx` in both editors). A `<script src>` there would not work: CurrentView compiles only inline Babel.
- **The API does not add `og_image`**; the Manager does. Its exact definition (sort 9999, `images`, `{defaultValue:null, group_id:"", limit:1, list:false}`) is in `zesty-model.mjs` (`OG_IMAGE_FIELD`) and is added automatically.
- Manager starts user fields at sort 10000.
- Field settings the Manager writes: scalars `{defaultValue:null, list:true}`; repeater `{list:false, subFields:[…]}` (no defaultValue); dropdown/yes_no add `options {value: Label}`; images add `limit`; currency adds `currency:"USD"`. `zesty-model.mjs` reproduces these — its `show` round-trips all 45 live models.
- A field's `description` has a short DB column: ~260 characters fails with `500 … Data too long for column 'description'`, 136 is fine. Keep help text under ~200. (A repeater sub-field's description lives in `settings` and took ~240.)
- Update field: `PUT …/fields/<12-zuid>` replaces `settings` wholesale — always send the full settings (the tool rebuilds them from a spec).
- Relations: `relatedModelZUID` + `relatedFieldZUID` (the field to display).
- **Deletes** (docs.zesty.io/reference):
  - `DELETE content/models/<6>` removes the model with its items, fields and views, permanently. Afterwards `/-/instant/<6>.json` says "Not found" and `/-/gql/<name>.json` returns `{"headers":{}}`.
  - `DELETE content/models/<6>/fields/<12>` only deactivates (the Manager can restore it, or `PUT …?action=undelete`); add `?hardDelete=true` on a deactivated field to erase it.
  - `DELETE content/models/<6>/items/<7>` deletes one item (returns `{ZUID}`); `DELETE …/items/batch` takes an array of item ZUIDs. The doc page's spec says `/fields/<7>`, a typo.
  - Use `zesty-model.mjs delete|delete-field` (SKILL.md rule 4). The auto-mode classifier allowed model and item deletes but **blocked `delete-field`**. When that happens, the user runs the printed command or uses the Manager.
- Legacy oddities on the instance: `hero.background_color` and `clippings.timezone` dropdowns have only an empty option; `test_page.integration_test` stores a Salesforce bearer token in its settings.

## Items (block variants)

- A variant = a content item of the block model; its Manager name = `web.metaTitle`. `POST …/items {data, web:{metaTitle, canonicalTagMode:1, sitemapPriority:-1}, meta:{listed:true}}`; no pathPart/parent for blocks.
- **`PUT …/items/<7-zuid>` without `meta.listed` UNLISTS the item** → it vanishes from `/-/gql/` and its render 400s (`{{!this.zuid}}` → "field does not exist"). Always send `meta:{masterZUID, listed:true}` and `web.sitemapPriority:-1` (all Manager variants carry both). PUT replaces the version wholesale — send every data field.
- **Page items (pageset, e.g. a course)** are not variants — never write them with `zesty-variant.mjs` (it stamps og_image and renames). To set one field: `GET` the item, then `PUT {data: {...item.data, <field>: v}, meta: {masterZUID, listed: item.meta.listed}, web: item.web}` — sending `web` as received kept path, title and sitemap setting intact (`hide_class_pages` on a course); run `zesty-sync pull` after.
- Stored value shapes: text/textarea/wysiwyg/link/date strings; `datetime` `"YYYY-MM-DD HH:MM:SS.000000"`; `number`/`sort` numbers; `currency` string; `yes_no` 0/1; `images`/relations comma-joined ZUIDs (`3-…` / `7-…`); **a media (`images`) field also takes an external `https://` URL**: the API stores it as-is and Parsley's `getMediaURL()` / `getImage()` print it back unchanged (tested 2026-12-07: an S3 MP4 in `hero.background_video` plays). The **Manager shows** such a value (a thumbnail and the URL, with Swap File / Remove), **but can't enter one**: an empty media field offers only Upload, Add from Media and drag-and-drop, and the picker has no URL option. So a URL goes in only through the API. Untested: whether a later Manager save keeps it; an **uploaded** MP4 (`zesty-media.mjs upload` takes .mp4/.webm since 2026-12-07) also works: `getMediaURL()` gives `…media.zestyio.com/<file>.mp4` and it plays; repeater = array of row objects keyed by sub-field name (Manager sets `sort_order: 0` on untouched sort sub-fields).
- No publishing needed on dev — it renders the latest saved version (30 of 31 variants were never published). Publishing (`POST …/items/<z>/publishings {version, publishAt:"now", unpublishAt:"never"}`) goes live; don't, unless asked.
- **Screenshots:** the Manager requests a variant screenshot on save and stores its URL in `og_image`: `https://storage.googleapis.com/zesty-prod-instance-screenshots/<host>!-!block!<model>.html!variant=<7-zuid>&version=<n>&_bypassError=true&preview=global_1280_720.png`. The API never requests one. `blocks_catalog_page` reads variant ZUIDs only from that URL, so `zesty-variant.mjs` stamps it; the Manager overwrites it with a real screenshot on the first save there.
- `/-/gql/<model>.json` returns every listed variant but no ZUID field; it does carry `meta_title`.

## Field value limits and dataset items

Throwaway datasets, written through this API (details: `../kroc-tractionrec-sync/docs/dataset-storage.md` §1).
- Dataset item: `POST …/items {data, web:{metaTitle}, meta:{listed:true}}`; no path, no parent. Unpublished items render on stage but are missing from the live domain's `/-/gql/` and `/-/instant/`.
- **`text` holds at most 150 characters** (151 → 400 `Data too long for field`; an accented character counts as one). `textarea` and `wysiwyg_basic` hold 65,535. `link` took 300. HTML is stored byte-for-byte in both textarea and WYSIWYG.
- `number`: `null` stays null and 0 stays 0; decimals kept. **`""` or text → 500** (`Data truncated for column`). Send `null` for empty.
- `yes_no`: an **omitted** value is stored as 0, not null; `true` → 1.
- `date` accepts an ISO datetime (cut to the date); an invalid date → 500. `datetime` accepts `…T22:12:35.000+0000` and drops the offset.
- **`one_to_one` holds one ZUID and is not validated**: a missing ZUID, another model's ZUID and a non-ZUID string were all accepted. Two comma-joined ZUIDs → 400 `Data too long`.
- `/-/instant/<6-zuid>.json` serves a dataset (with item ZUIDs), though the `/-/instant/` index lists page models only.
- **Page item URLs:** a page item created with `web.parentZUID` is nested under the parent's URL (`/parent/child/`). The catalog pages all have `parentZUID: null` and root URLs, so the sync creates new ones without it.
- Publishing views through the API (`publishView`) is classed as a production deploy by the auto-mode classifier and blocked: the user publishes, or runs the command themselves.

## Views

- `GET web/views` returns dev and live records (filter `status === "dev"`); single `GET web/views/<11-zuid>` returns the dev copy. `PUT {code}`; create `POST {filename, type, code}` — extension-less → `snippet`, else `ajax-json` (every `components/*.jsx` is ajax-json, i.e. a public endpoint). A root `.html` view (`/nav-editor.html`, `/desktop_design.html`) is ajax-json too, yet served as `text/html`, Parsley-processed (includes work) and **without the loader**: a standalone page.
- Delete exists (`DELETE web/views/<z>`) but is blocked by the classifier and is a Manager action anyway.
- **Publishing a content item** (docs: "Create Item Publishing"; used by `nav-editor.html`): `POST content/models/<m>/items/<7-zuid>/publishings {version, publishAt: "now", unpublishAt: "never"}`; it purges the CDN. `GET …/publishings` lists the records (`version`, `publishAt`, `unpublishAt`, `_active`); an unpublished item returns `[]`. Not yet exercised on this instance.
- **Publishing one view to live** (`POST web/views/<11-zuid>/versions/<dev version>?purge_cache=true`, as center-sync does) takes the whole dev copy. Before publishing a component, check that the live `shared.jsx` defines what it calls and that the live stylesheet has its classes. **Don't publish `styles.html` alone**: Tailwind purges classes no dev file uses, and on 2026-12-03 the dev build lacked 15 classes that older live components (introband, people, gallery, donation, faqs, cards, …) still used. Compare the selectors of the live `<style>` (any live page) with the dev build first.
- A view's filename needs a **leading slash** (`/tractionrec/x.json`). Without it the API accepts it, reports it live, and every request 404s.
- `updateView` doesn't return the new version number. Read it back with `GET` before `publishView`, or you re-publish the old version.

- **A pushed `styles.html` takes a few seconds to reach stage.** A browser check run straight after `build:css` can show a new class as "missing" (`max-height: none`, an unsized SVG) when it is compiled and simply not served yet. Grep the served `components/styles.html` before concluding the build dropped it, and wait or re-run the check.

## Generated Traction Rec files (`views/tractionrec/`)

- **Not read by the site, and no longer written: the file sync was archived.** The catalog pages and membership blocks loop the `tr_*` datasets, through the row snippets in `views/datasets/` (AGENTS.md §5); `/test-page/`'s file examples were removed. The views are still on the instance, unread.

- Written **only** by the sibling repo `../kroc-tractionrec-sync` (its `AGENTS.md` has the paths, row shape and rules). Gitignored here, so `zesty-sync` skips it. Never edit, push or create files there; change that service and re-run it.
- Shape: `<tier>.json`, `<tier>/<id>.json`, `<parentTier>/<id>/<childTier>.json` (plural tiers `program_categories`, `programs`, `courses`, `classes`, and the files-only `membership_categories`, `membership_types` — no Zesty model; blocks reference a type by a `tractionrec_id` repeater sub-field).
- `{{ include /tractionrec/<file>.json }}` works inside a **block view** too (verified on `membership_tiers`): the file lands raw in a `<script type="application/json">`, and a missing file includes as nothing. Salesforce fields sit at each row's root; nested `__r` fields are read in JS.
- Reading them in Parsley: `api.json.get` with a full URL, one level deep only. A dotted read crashes the page. See `AGENTS.md` §3, "Fetched JSON".

## Media in repeaters

- Repeater Media sub-fields store bare `3-…` ZUIDs that Parsley can't resolve in place. Resolve client-side: `GET /custom-endpoints/media.json?zuids=<csv>` → `data: [{zuid, url, url_sized, title}, …, null]`; unknown ZUIDs come back with `url: ""`; order isn't guaranteed → key by ZUID (`useKrocMediaUrls` in `components/cardgrid.jsx`).

## Renaming a parent page's URL (2026-11-17)

Changing a page item's `web.pathPart` (PUT with the full `web` block) moves that page at once, but **its child pages keep their stored paths** and keep serving at the old URL until each one is saved again. After renaming a parent, PUT every child once (same data, `parentZUID` unchanged) and check the new URLs answer 200. Found renaming `/events-page/` to `/events/`.

- **Item versions** (`GET content/models/<6-zuid>/items/<7-zuid>/versions`) returns every saved version, each a full item (`data`, `web`, `meta`). `meta.version` is the number; **`web.createdAt` / `web.createdByUserZUID` are that version's save time and author** (`meta.createdAt` is the item's first save). One version: `…/versions/<n>`. Author names come from `accounts.api.zesty.io/v1/instances/<8-zuid>/users/roles`. Nothing reorders or deletes versions: "go back" = save an old version's data as a new one.
