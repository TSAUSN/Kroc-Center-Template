# Editor security: the Navigation and Form Editors

This doc is a security review of the two editing tools that run on each center's
own Zesty instance: the [Navigation Editor](navigation-editor.md) and the
[Form Editor](form-editor.md). It also compares them with Zesty's
tsa-dynamic-nav app, which hosts a similar tool on its own site. Status: review
of 2026-12-03. **One fix is open:** blocking `javascript:` links. The framing
fix is done on KROC.

## How the editors sign in

```mermaid
flowchart LR
    U[Signed-in Zesty user] -->|opens| P["Editor page on<br/>*.webengine.zesty.io"]
    P -->|reads APP_SID cookie| P
    P -->|"Bearer APP_SID"| A[Zesty APIs]
    A -->|checks the user's role| A
```

- Zesty stores its login in the `APP_SID` cookie on `.zesty.io`. Page scripts
  can read it. The editor reads it and sends it to Zesty's APIs as a Bearer
  token.
- Zesty's APIs accept calls from any `https://*.zesty.io` page. That is why the
  editors work only on the instance's `webengine.zesty.io` addresses, not on a
  center's own domain.
- The editors hold no secret. Every change runs as the signed-in person, and
  Zesty's API checks that person's role on every save and publish. The editor's
  own role check only hides buttons; it is not a security boundary.

## What is sound

- **No stored credential.** There is no service token on a server to leak, and
  no way to do more than the person's own Zesty role allows.
- **The page is public but harmless.** Anyone can load it, but without a Zesty
  login it only shows "Sign in". On a center's own domain it cannot sign in at
  all.
- **No cross-site request forgery.** The token travels in a request header,
  not as a cookie the browser sends by itself.
- **Untrusted text is shown as text.** Form submissions (typed by the public),
  form layouts and menu labels are rendered as plain text. Nothing on these
  pages inserts raw HTML.
- **The outside libraries can't be swapped.** React, ReactDOM and Babel load
  from a CDN pinned with integrity (SRI) hashes. A changed file is refused.

## The real exposure

`APP_SID` is the person's **whole Zesty account**, every instance they belong
to, and any script on the page can read it. On the editor pages that means:
every component the loader loads (about 60), the instance's `site.js`, and
anything those components do with content. That is a larger body of code than a
standalone app's own code (see the comparison below).

### Embedded forms (2026-12-04)

The Form Editor can show a form from another service (Wufoo, Jotform, Google
Forms, …) in a frame, on visitors' pages and in the editor's own canvas, where
an Owner is signed in. It is built so the frame adds nothing to the exposure
above:

- **Only the frame loads, never the service's embed script.** Wufoo's and
  Jotform's own embed codes are scripts; running one on our page would let
  that service read `APP_SID`. The editor turns a pasted embed code into the
  frame address it contains, and Wufoo and Jotform frames resize through
  `postMessage`, accepted only from that frame's own window.
- **A frame on another site can't read our cookie.** The browser keeps the
  framed page in its own origin.
- **Zesty addresses are refused** (`*.zesty.io`, `*.zesty.dev`, and the page's
  own host): a page there would run with the `.zesty.io` cookie, so a hostile
  stage site placed as a "form" would read the editor's session as soon as an
  Owner opened it.
- **`https://` only.** `javascript:` and `http:` addresses are refused, in the
  editor and again when the block renders.
- **Sandboxed.** The frame may run scripts, send forms, open pop-ups and use
  its own origin. It may move our page to another address only after a click
  inside it (`allow-top-navigation-by-user-activation`), so a form can't
  redirect visitors on its own. A Wufoo form set to "redirect after submit"
  may therefore redirect inside the frame instead.

## Open fixes

1. **Block `javascript:` links.** `krocExternalUrl` (catalog.jsx) and the
   header's menu links accept any address that starts with a scheme, and React
   18 still renders a `javascript:` link. A user with a basic content role could
   put a `javascript:…` address in places that run it:
   - a menu link in the Navigation Editor, which runs in the editor's own
     preview, where an Owner is signed in;
   - a form's redirect address, which runs when someone sends the form;
   - any block's link field on a stage page.

   Anyone signed in to Zesty who clicks that link hands their session to the
   person who planted it.

   **Fix:** one shared helper that allows only `http:`, `https:`, `mailto:`,
   `tel:`, relative paths and `#…`, used everywhere a content value becomes a
   link or a redirect, plus a check in both editors' validation.
2. **Framing: done (2026-12-03, KROC).** Another site could load an editor in
   a hidden frame and trick a signed-in user into clicking Publish. The instance
   has real response-header settings under **Settings → Security**, and its
   Content-Security-Policy is now
   `frame-ancestors 'self' https://*.manager.zesty.io https://apps.zesty.io`.
   Checked:
   - stage and live both send it;
   - a frame from example.com is refused;
   - the Manager's side-by-side preview still works;
   - Freestyle's preview (`apps.zesty.io`) still works. It failed without
     `apps.zesty.io` in the list.

   The Freestyle edit canvas is blank with or without the header. That problem
   was there before and is not caused by this.

   Not usable for this: **Head Tags**. Browsers ignore `frame-ancestors` in a
   `<meta>` CSP and ignore `X-Frame-Options` as a meta tag. Also not used:
   `X-Frame-Options: SAMEORIGIN`, which would also block the Manager.

   This is a per-instance setting, so every center needs it
   ([center-sync.md](center-sync.md) §6). An extra JS guard in
   `krocAdminMount` (`window.top !== window.self`) would only be a backup.

Worth doing as well: load only the components an editor needs on the editor
pages (shared, header and forms), instead of the full site bundle.

## Platform exposures (not caused by the editors)

- **Readable session cookie.** Any `*.zesty.io` page, including every Zesty
  customer's stage site, can read the session of a signed-in visitor. Only
  Zesty can change that, by making the cookie unreadable to scripts, and that
  would also break this kind of tool, Manager apps included.
- **Rich-text blocks.** Several blocks render WYSIWYG content as HTML on stage
  pages, so content saved with a script in it runs for whoever views the page
  signed in. The editor pages show no site header, footer or content blocks,
  which keeps them out of this.

## Compared with tsa-dynamic-nav

tsa-dynamic-nav (`zesty-io/tsa-dynamic-nav`) signs in **exactly the same
way**:

- `getCookie('APP_SID')` in `src/components/utils.js` reads the session;
- `auth.api.zesty.io/verify` checks it;
- calls go straight to Zesty with `Bearer APP_SID`;
- the site must be on a `zesty.io` subdomain so the browser shares the cookie
  (README: local dev runs on `navigationmenu-local.zesty.io`).

So the session exposure is the same. The differences:

| | tsa-dynamic-nav | Our editors |
|---|---|---|
| Code on the page | Only its own, bundled at build time | The full site bundle plus `site.js` |
| CMS content on the same origin | None | The editor pages show none, but they share the stage origin with all site content |
| Framing | `Content-Security-Policy: frame-ancestors` header | The same header, through Settings → Security (per instance) |
| HTTP headers in general | Its own server sets them (no-store etc.) | Settings → Security covers CSP, X-Frame-Options, HSTS, Referrer-Policy and a few others |
| Hosting | Cloud Run service with its own deploy pipeline | None: ships with each center's sync |
| Secrets | `NEXT_PUBLIC_TSA_PASSWORD_PROTECT` is compiled into the public bundle (not secret); an unused `/api/auth` route forwards any URL containing "zesty.io" with a caller-supplied token | None |

**Where theirs is stronger:** its own origin with only its own code. **Where ours is simpler:** nothing to host or
deploy, no server route to secure, and the editors reach every center with the
template sync. With fix 1, and ideally the slimmer script list, the
editors are about as safe as a separate app. They still share the stage origin
with site content.
