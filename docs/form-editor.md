# Form Editor

A page on each center's own Zesty instance for building the site's forms
(rental requests, membership holds, party bookings…) by dragging fields into
rows, with a live preview and the form's submissions. It replaced the two
prototype ways of building a form (a list of rows in the Manager, and field
blocks on a Freestyle page), which were removed on 2026-12-03. **Status: demo
(2026-12-03).**

- **Where:** `https://<instance hash>-dev.webengine.zesty.io/form-editor/`
  (KROC: `https://6wz46m14-dev.webengine.zesty.io/form-editor/`). It is the
  page of its own single-page model, **Form Editor** (`form_editor`), and
  shows no site header or footer.
- **Who:** anyone with a role on the instance, signed in to Zesty in the same
  browser. It signs in exactly like the [Navigation Editor](navigation-editor.md),
  so it also works only on a `*.zesty.io` address.
- **Code:** [`webengine/views/form_editor`](../webengine/views/form_editor)
  (the editor), [`components/forms.jsx`](../webengine/views/components/forms.jsx)
  (the form visitors see, also the editor's preview),
  [`components/admintools.jsx`](../webengine/views/components/admintools.jsx)
  (sign-in and API calls shared with the Navigation Editor),
  [`components/formtour.jsx`](../webengine/views/components/formtour.jsx)
  (the guided tour).

## The tour

The first time someone opens a form in the editor, a short guided tour
plays: the page dims, one part at a time is lit, and a card beside it says
what that part does. It covers switching forms, the Build / History /
Submissions tabs, Built here vs Embedded, adding fields, editing on the form,
rows and columns, field and form settings, Preview, and Save / Publish
(12 steps; 7 for an embedded form, which has no fields to show).

- **Tour** (the **?** button in the top bar) plays it again at any time.
- **Next / Back** or the ← → keys move through it; **Skip tour**, × or Esc
  closes it.
- The editor can't be changed while it runs, and the tour only switches
  what's on screen (the Build tab, Edit mode, a selected field). It never
  changes the form, so it can't leave unsaved changes.
- "Already seen" is remembered per browser, so a new computer, browser or
  private window plays it again.

To change a step's wording, edit `KROC_FORM_TOUR` at the end of
`formtour.jsx`. Each step lights the editor part marked
`data-tour="…"` in the `form_editor` view.

## Using it

1. Pick a form, or **+ New form**. A new form starts with First name, Last
   name, Email and Message. On the editor, the form's name at the top opens
   the list of forms, with **New form** and **Duplicate this form**.
2. **Build** shows the form as visitors see it, and every part of it can be
   edited in place:
   - **Add a field:** drag it from the list on the left onto the form, or
     click it to add it below the selected field.
   - **Change a field:** click it. Its settings open on the right: label,
     options, placeholder, help text, Required, and the type. **Duplicate**
     and **Remove** are there too, and on the field itself. A removed field or
     row can be brought back with **Undo** for a few seconds.
   - **Move a field:** drag it. A red line shows where it will land. Alt + ↑ / ↓
     moves the selected field too.
   - **Rows:** hover a row to see its handle on the left. Drag the handle to
     move the row; **1** / **2** set its columns; × removes it. **+ Row** /
     **+ Two columns** under a hovered row add a row right below it, and the
     same buttons under the last row add one at the end. While you drag a field
     there is a drop area for a new row.
   - **Heading, introduction and button:** click them to edit them in the
     form settings, which show whenever no field is selected (or press Esc).
3. **Preview** (beside **Edit**, in the bar that stays above the form as you scroll) lets you fill the form in as
   a visitor would, with your unsaved changes. Sending it there only checks
   the fields; nothing is stored.
   **After sending → Go to a page** picks the page from the site's page list
   (click the search box to see them all, or type to narrow), or takes a
   custom URL. The form stores the page's URL, so if that page's URL changes
   later, pick it again.
4. **History** lists every saved version of the form, newest first, with who
   saved it and when; **Latest** and **Live** mark the newest and the one on
   the live site, and **Unsaved changes** appears while you have some. Click a
   version to see the form as it was, with what changed since the version
   before marked on it (New, Changed, Moved) and listed above it. Beside it,
   **Form settings in version N** shows every setting as it was then (name,
   heading, introduction, button, after sending, email, filed under); a changed
   one is highlighted with its earlier value under it. **Compare with the latest** puts that version and the latest
   side by side: on the left, fields only that version has are marked **Not in
   the latest**; on the right, **New** / **Changed** / **Moved** mark what came
   after; below, a table shows every setting in both versions, with the ones
   that differ highlighted.

   **Restore this version** puts that version back in the editor as unsaved
   changes. **Save draft** then saves it as the newest version, and **Publish**
   puts it live. Nothing is deleted: Zesty keeps every version, so a restore is
   added on top, like a revert in git.
5. **Submissions** lists the entries filed under the form's name, with
   **Download CSV**. To get each one by email as well, fill in **Email each
   one to** in the form settings (several addresses: separate them with
   commas).
6. **Save draft** (or Ctrl/⌘ + S) writes a new version; stage pages show it at
   once. **Publish** puts it on the live site, after a confirmation. The dot at
   the top says where you are: amber = unsaved changes, grey = saved but not
   live, green = this version is live.

To put a form on a page: in Freestyle, place the **Custom Forms** block and pick
the form. Every page that uses it shows the same form.

## Field types

Short text, Email, Phone, Number, Date, Time, Long text, Dropdown, Choose one
(radio buttons), Choose several (checkboxes, sent as one answer "A, B"),
Checkbox (a single yes, e.g. agreeing to terms), and two that collect nothing:
Section heading and Paragraph.

**Hidden value** (under "Not shown") is sent with every entry but never shown
to visitors. Use it to tell entries apart when one form sits on several
pages, or to record a campaign:

- **Value**: what is sent, e.g. `Website` or `Summer flyer`.
- **Or take it from the page address**: a query parameter name, e.g.
  `utm_source`. A visitor who arrives at `…/rentals/?utm_source=newsletter`
  sends `newsletter`; without the parameter, the Value is sent.
- **Label**: only you see it, as the column title in Submissions and the CSV.

The canvas shows a hidden value as a dashed "Hidden" chip.

## Built here or Embedded

The switch above the canvas sets how a form is made. There is no question to
answer when a form is created: every new form starts as **Built here**, and
the switch can change it at any time.

- **Built here**: fields built in the editor; entries land in Leads.
- **Embedded**: a form made in another service, shown in a frame. Paste the
  service's share link, its iframe code or Wufoo's embed code into **Form's
  link or embed code**; the editor turns it into the frame address and says
  which service it found. Heading and Introduction still show above the
  frame. The canvas shows the live form, so anything sent from it is a real
  entry.

What works, by service:

| Service | Works | Height |
|---|---|---|
| Wufoo | Yes (form link or embed code) | Fits itself |
| Jotform | Yes (form link or iframe code) | Fits itself |
| Google Forms, Microsoft Forms, Typeform, Cognito Forms, Formstack and others | Yes, if the service allows its form in a frame (these do) | Fixed: set **Height in pixels** (empty = 800) tall enough that the form doesn't scroll inside the frame |

Limits:

- The address must be `https://`. Zesty addresses (`*.zesty.io`,
  `*.zesty.dev`) are refused: a page there could read the editor's Zesty
  sign-in ([editor-security.md](editor-security.md)).
- Only the frame is loaded, never the service's own embed script. That's why
  only Wufoo and Jotform, which report their height to the page, fit
  themselves.
- Entries, emails and uploads are the service's: nothing reaches Leads, and
  the Submissions tab says so. The form's look and fields are edited there.
- The built fields are kept while a form is embedded, so switching back
  restores them. A version saved while embedded shows as "Embedded from …" in
  History.

## Where a form lives

```mermaid
flowchart LR
    E[Form Editor page] -->|Save / Publish| V["Custom Forms variant<br/>(one per form)"]
    V -->|form_json: rows, columns, fields| B[Custom Forms block]
    P[Freestyle page] -->|places the block, picks the variant| B
    B -->|visitor sends| L[Leads app]
    B -.->|embedded form: frame| W["Wufoo, Jotform, …<br/>(entries stay there)"]
    L -->|env/leads| E
```

- Each form is a **variant of the Custom Forms block**. Its fields and layout
  are JSON in the variant's **Form (JSON)** field (`form_json`; Zesty has no
  JSON field type). An embedded form's address is in the same JSON. Its texts are the variant's own fields: heading,
  introduction, button label, message, and **Form Name**, under which
  submissions are filed.
- Forms are content, so `tools/center-sync` never copies them: each center
  builds its own. The editor and the `form_json` field reach every center with
  the next sync. Like the Navigation Editor, the page needs creating once on
  each center (Content → Form Editor in the Manager).

## Things to know

- **Stored names.** Each answer is saved under a name made from the field's
  label (`First name` → `first_name`). Renaming a label after the form has
  submissions starts a new column. To avoid that, set **Stored as** by hand.
- **Renaming where submissions are filed** splits them: earlier ones stay
  under the old name. The editor warns about that.
- **No delete.** A form placed on a page can't be removed without breaking
  that page, so deleting stays a Manager action (after taking the form off its
  pages).
- **Forms on the instance:** Facility Rental Interest Form and Membership Hold
  Request (the Rentals and Membership designs, not placed on a page yet),
  Demo · Party Booking (built in the editor to try it), and the 16 Phoenix
  forms rebuilt from krocphoenix.org, listed with their status in
  [phoenix-forms.md](phoenix-forms.md).
- **Introduction line breaks** show on the form, so instructions can have
  paragraphs or a short list (one item per line).
- **Email.** A form with addresses in *Email submissions to* is emailed to
  them as well as stored; with none it is only stored. Zesty sends these emails
  itself, under two site settings (Manager → Settings → Contact Form):
  **Sending Email**, the From address, which must be filled in or nothing is
  sent; and **Safe Email Send To List**, the only addresses a form may email.
  Saving a form adds its addresses to that list, so it needs a role that can
  change settings; otherwise the editor says which addresses an admin must
  add. Each center fills in its Sending Email once. Editors don't touch the
  site-wide **Email Recipients** setting: it is the default for a form that
  asks for email without naming addresses, and ours never do. (Not yet proven:
  whether Zesty sends while it is empty. In the test that worked it was filled
  in; if a center's emails don't arrive, fill it in with the center's general
  inbox.)
- **Not built yet:** a webhook to send entries elsewhere (one address for
  every form, as the team decided; it will be a site-wide setting, not a form
  setting), spam protection, and file uploads.
