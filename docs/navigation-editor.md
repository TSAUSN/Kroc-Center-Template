# Navigation Editor

A page on each center's own Zesty instance for editing the site header: the
menu (with dropdowns), the utility links, and the two header buttons. It
replaces a separately hosted app (`zesty-io/tsa-dynamic-nav`, built for The
Salvation Army sites), so there is nothing to host or deploy apart from the
instance itself.

- **Where:** `https://<instance hash>-dev.webengine.zesty.io/nav-editor/`
  (KROC: `https://6wz46m14-dev.webengine.zesty.io/nav-editor/`). It is the
  page of its own single-page model, **Navigation Editor** (`nav_editor`), and
  shows no site header or footer. The old `/nav-editor.html` forwards here.
- **Who:** anyone with a role on the instance, signed in to Zesty in the same
  browser. Zesty's own permissions decide what they may save or publish.
- **Code:** [`webengine/views/nav_editor`](../webengine/views/nav_editor)
  (the editor: the model's page view),
  [`webengine/views/components/header.jsx`](../webengine/views/components/header.jsx)
  (the header that reads what it saves) and
  [`webengine/views/loader`](../webengine/views/loader) (leaves out the header
  and footer on a page that asks, and pins the React and Babel scripts), and
  [`components/admintools.jsx`](../webengine/views/components/admintools.jsx)
  (the sign-in and API calls, shared with the [Form Editor](form-editor.md)).

## Using it

1. Sign in to Zesty, then open the editor. It shows the header as visitors see
   it today, with a **Desktop / Mobile** preview switch.
2. Select an entry to edit it:
   - **Menu:** label, link (a page on the site, found by search, or a typed
     URL), and the optional **Seasonal** dates. **+ Add dropdown link** turns
     an item into a dropdown; each dropdown link has an icon.
   - **Utility links:** the small links above the menu on desktop. One of them
     can also appear in the mobile top bar.
   - **Buttons:** the navy and the red header buttons. An empty label hides a
     button.
3. Reorder by dragging the handle or with ↑ ↓.
4. **Save draft** writes a new version. The stage site shows it at once.
5. **Publish** puts the saved version on the live site, after a confirmation.

If someone else saved after you opened the editor, saving stops and offers
**Load theirs** or **Save mine over it**.

## How it signs in

The editor has no login of its own. It reuses the visitor's Zesty session.

```mermaid
sequenceDiagram
    participant B as Browser on *.webengine.zesty.io
    participant Auth as auth.api.zesty.io
    participant Acc as accounts.api.zesty.io
    participant API as instance API
    Note over B: reads the APP_SID cookie Zesty set at sign-in (domain .zesty.io)
    B->>Auth: GET /verify (Bearer APP_SID)
    Auth-->>B: user ZUID
    B->>Acc: user, instances (match the host's hash), roles on this instance
    Acc-->>B: name, instance, role
    B->>API: models, items, page list (Bearer APP_SID)
    B->>API: PUT item (Save draft), POST publishings (Publish)
```

This works only on a `*.zesty.io` address, for two reasons checked on
2026-12-03:

- the `APP_SID` cookie is set for `.zesty.io`, so pages elsewhere can't read it;
- Zesty's APIs accept browser calls only from `https://*.zesty.io` pages
  (a custom domain such as `kroc.zesty.dev` is refused).

So open the editor on the instance's `webengine.zesty.io` domain, never on the
center's public domain. The page holds no secret: without a valid session it
can do nothing. Any script on the page could read the session, which is why the
loader pins its React and Babel scripts with integrity hashes (for every page,
since the editor runs under the same loader).

## Where the header lives

The editor page's own item: **Navigation Editor → `menu_json`** (Multi Line
Text holding JSON; Zesty has no JSON field type). The editor writes it; the
loader prints it into every page as an inert JSON tag
(`<script type="application/json" id="kroc-saved-menu">`), and `header.jsx`
reads it from there. Saving the editor page in the Manager publishes nothing
new by itself: use the editor's buttons.

Labels may contain any character, quotes and backslashes included. Until
2026-12-04 the menu went into the page as a JavaScript string, and a `"` in a
label would have stopped the header script on every page. The editor now
stores quotes, backslashes and `<` as unicode escapes, which the JSON tag
carries safely. **When publishing this change to live, publish the loader
and `header.jsx` together.** The new header alone finds no tag on live and
shows the default menu.

| Site | Header shows |
|---|---|
| Stage (`-dev.webengine.zesty.io`) | the latest **saved** version |
| Live | the latest **published** version (none yet: the defaults show until the first Publish) |
| A center with no saved menu | the built-in defaults in `header.jsx` |

Each part of the saved menu falls back on its own: a menu saved without
utility links or buttons still shows the default ones.

The menu is content, not code, so `tools/center-sync` never copies it: every
center keeps its own header. The model and the editor (its page view) are
schema and code, so they reach every center with the next sync.

**One step per center:** a single-page model created through the API gets no
page item (the Manager makes one, the API doesn't; center-sync finding
2026-11-13). So after the sync, open **Content → Navigation Editor** in the
center's Manager once so the page exists, with the URL `nav-editor`. Until
then the center has no editor page and its header shows the defaults.

```mermaid
flowchart LR
    T[Template repo] -->|center-sync: model + page view| C[Center instance]
    C -->|Manager: open Content → Navigation Editor once| P["/nav-editor/ page item"]
    P -->|editor saves menu_json| P
    P -->|loader prints it on every page; header.jsx reads it| H[Site header]
```

## Things to know

- **Links to pages store the page's URL as it was when saved.** When a page's
  URL changes, the editor updates the link the next time it opens and says so;
  save and publish to apply it. A link to a deleted page is flagged.
- **Seasonal dates use the visitor's clock**, like the Hours blocks. The
  dates are inclusive.
- **The mobile preview** is the real home page in a 390 px frame, showing the
  editor's draft (it reads it from the editor window, same site only).
- **The header buttons** were planned as two Globals fields (SCHEMA-3) that
  were never created. They are part of the saved menu instead, so the whole
  header is edited and published in one place.
- **Classes and Events dropdown links** still point at `#` by default; set
  them in the editor.
