# Phoenix forms: what we rebuilt and what we couldn't

Erin's comment on ticket 2361 (Sep 15) lists the forms on krocphoenix.org and
who should receive each one. This doc tracks rebuilding them as **Custom Forms**
on the KROC dev instance with the [Form Editor](form-editor.md). Status as of
2026-12-04: all 16 are built, saved as drafts and **not published**. The two
Wufoo forms, Scholarships and Performing Arts Center, are **embedded** from
Wufoo (Japheth's senior's call, 2026-12-04). Their rebuilt fields are kept in
case they switch back.

- **Full**: every field, option, placeholder and instruction from the original
  is there. Small type upgrades are listed in the notes.
- **Partial**: something in the original can't be built yet. None now:
  Scholarships was, for its uploads, until it was embedded.
- **Embedded**: the original Wufoo form, shown in a frame on our page. Its
  entries, emails and uploads stay in Wufoo.
- **Not possible**: nothing on the list falls here.

## The forms

Open any form at
`https://6wz46m14-dev.webengine.zesty.io/blocks-catalog-page/?block=custom_forms&variant=<variant>`,
or in the Form Editor at `/form-editor/?form=<variant>`.

| # | Form (name in the editor) | Original | Fields | Email to (from Erin's list) | Variant | Status |
|---|---|---|---|---|---|---|
| 1 | Private Swim Lessons | [swim-lessons-1](https://krocphoenix.org/kroc-phoenix/swim-lessons-1) · Symphony | 11 | Joseph.Torres@usw.salvationarmy.org | `7-888dd9a897-pkd0hx` | Full |
| 2 | Private Music Lessons | [music](https://krocphoenix.org/kroc-phoenix/music) · Symphony | 6 | Aubrey.Monternieri@usw.salvationarmy.org | `7-bc93a4adbd-vgbqwx` | Full |
| 3 | Personal Training Interest Form | [personal-training](https://krocphoenix.org/kroc-phoenix/personal-training) · Symphony | 8 | Gina.Blevins@usw.salvationarmy.org | `7-c0bec8fbe1-7cx1d2` | Full |
| 4 | Scholarships | [scholarships](https://krocphoenix.org/kroc-phoenix/scholarships) · Wufoo | 17 | Brandon.Wonderling@usw.salvationarmy.org, Alyssa.Nava@usw.salvationarmy.org, Jasmiin.Lattimore@usw.salvationarmy.org | `7-a090b1cb85-hvfxx1` | **Embedded** (Wufoo) |
| 5 | Contact Us | [contact-us](https://krocphoenix.org/kroc-phoenix/contact-us) · Symphony | 4 | info@krocphoenix.org | `7-e8b8aeffa9-9b97m2` | Full |
| 6 | Ways to Serve | [ways-to-serve](https://krocphoenix.org/kroc-phoenix/ways-to-serve) · Symphony | 4 | Jessica.Pearce@usw.salvationarmy.org | `7-e08daffdd2-3c4bhs` | Full |
| 7 | Prayer Request | [prayerrequest](https://krocphoenix.org/kroc-phoenix/prayerrequest) · Symphony | 6 | churchatthekroc@usw.salvationarmy.org | `7-eea3f39c81-whfxzc` | Full |
| 8 | Volunteer Coaching Interest Form | [sports](https://krocphoenix.org/kroc-phoenix/sports) · Symphony | 6 | Cassidy.Godber@usw.salvationarmy.org | `7-f6cbb6f2a4-q99199` | Full |
| 9 | Volunteer Interest | [volunteer](https://krocphoenix.org/kroc-phoenix/volunteer) · Symphony | 10 | Sarah.Cowan@usw.salvationarmy.org | `7-e4df8ef2c9-nsxrkm` | Full |
| 10 | Advisory Board Interest | [advisory-board-members](https://krocphoenix.org/kroc-phoenix/advisory-board-members) · Symphony | 4 | Sarah.Cowan@usw.salvationarmy.org | `7-c2d898caef-rqcr7r` | Full |
| 11 | Rental · Rentals Page | [rentals](https://krocphoenix.org/kroc-phoenix/rentals) · Symphony | 14 | Isabella.Hines@usw.salvationarmy.org | `7-fa818f8097-1v0n83` | Full |
| 12 | Rental · Birthday Party | [birthday-party-packages](https://krocphoenix.org/kroc-phoenix/birthday-party-packages) · Symphony | 10 | Isabella.Hines@usw.salvationarmy.org | `7-ea8df2eebc-18mrd0` | Full |
| 13 | Rental · Gymnasium | [gymnasium-rental](https://krocphoenix.org/kroc-phoenix/gymnasium-rental) · Symphony | 11 | Isabella.Hines@usw.salvationarmy.org | `7-94f6febfe0-9dnfdw` | Full |
| 14 | Rental · Multi-Purpose Room | [multipurpose-rooms](https://krocphoenix.org/kroc-phoenix/multipurpose-rooms) · Symphony | 12 | Isabella.Hines@usw.salvationarmy.org | `7-bc8dc0ce86-vg1stj` | Full |
| 15 | Rental · Sports Field | [sports-field-rentals](https://krocphoenix.org/kroc-phoenix/sports-field-rentals) · Symphony | 11 | Isabella.Hines@usw.salvationarmy.org | `7-d2e3c4a5ab-1mtjm3` | Full |
| 16 | Rental · Performing Arts Center | [performing-arts-center](https://krocphoenix.org/kroc-phoenix/performing-arts-center) · Wufoo | 16 | Isabella.Hines@usw.salvationarmy.org | `7-e8cec293cf-77g97n` | **Embedded** (Wufoo) |

"Symphony" is the form builder of the current site; its forms sit in the page.
"Wufoo" forms are embedded from `usawest.wufoo.com`.

## What carried over

- **Fields**: labels, required marks, option lists and order, as on the
  original. A two-column Symphony form is one row with two independent columns,
  so each column keeps its own order.
- **Placeholders**: every placeholder on the original form is on ours, word for
  word. Two exceptions: the "ammeneties" typo on three rental forms reads
  "amenities", and Personal Training's "Please choose a date at least one week
  from request" is help text under the field. A date picker can't show a
  placeholder, so the hint would otherwise be invisible.
- **Instructions**: the text right above each original form is now the form's
  Introduction. It keeps its paragraphs and line breaks; the form now renders
  line breaks in the Introduction. That covers:
  - Swim: how scheduling works, plus the A/B package list;
  - Music, Personal Training, Volunteer, Volunteer Coaching, Advisory Board:
    their intro paragraphs;
  - Scholarships: the "Please Read Before You Apply/ Renew" list and "*Pending
    accurate information and correct documents.";
  - Prayer Request: the 1 Thessalonians 5:16-18 verse shown above the form;
  - all six rental forms: the 14-day approval note and the disclaimer;
  - Birthday Party: the room-capacity note.
- **Email to**: every form has Erin's recipients in "Email submissions to".
  See "Before these go live" for when mail actually reaches them.

## Embedded: Scholarships and Performing Arts Center

Both are Wufoo forms, and both now show the Wufoo form itself
(Form Editor → **Embedded**):

| Form | Wufoo frame |
|---|---|
| Scholarships | `https://usawest.wufoo.com/embed/rub824h1ioxppi/` |
| Performing Arts Center | `https://usawest.wufoo.com/embed/wx4un0k1yhmqmt/` |

**Why embed:**

- Scholarships needs four income-verification uploads, and our forms can't
  take files. WebEngine answers a `multipart/form-data` submission with
  **403 Forbidden**, even with no file attached (tested 2026-12-04).
- Embedding keeps everything Wufoo does: the uploads, the "Which form of
  verification are you uploading?" question, the country list, the split phone
  and money boxes, reCAPTCHA, and Wufoo's emails to Phoenix staff.
- The alternative was our own upload service. These are income documents
  (W-2s, paystubs), so it would need private, access-controlled storage that
  is purged on a schedule; Zesty's media library is a public CDN. That is a
  separate project with privacy obligations.

**What that means:**

- Entries stay in Wufoo. They don't reach Zesty's Leads or the editor's
  Submissions tab, and "Email submissions to" doesn't apply. Wufoo's own
  notifications go to whoever the Wufoo form is set to email.
- The form is edited in Wufoo, not in the Form Editor, and it looks like Wufoo,
  not like the site.
- Whoever runs the `usawest` Wufoo account has to keep both forms live.
- The frame fits its height to the form, so nothing scrolls inside it
  (checked on stage: Scholarships with its uploads, PAC at full length).
- Our Heading and Introduction still show above the frame. Wufoo also shows
  its own title inside it ("Phoenix Kroc - Scholarship Application", "Phoenix
  Kroc Theater Rental Interest Form"), so the title reads twice. Clear our
  Heading if that's unwanted, or hide the title in Wufoo's form settings.
- The rebuilt fields are still saved with each form. Switching back to
  **Built here** in the editor brings them back (Scholarships then lacks the
  uploads, as before).

## Not carried over on purpose

| Form | Text on the original page | Why it's left out |
|---|---|---|
| Birthday Party | "**The water slide is closed until further notice. Thank you for understanding.**" | A temporary notice. Add it to the Introduction if it still applies. |
| Birthday Party | "Booked through August, limited availability in September." | Dated, and wrong on a new site. |
| Contact Us | The department phone list and the "Have Questions?" band | Page content around the form, not part of it. |
| Ways to Serve | The team descriptions whose "Sign up!" links jump to the form | Page content; it belongs on the page this form is placed on. |
| Every Symphony form | reCAPTCHA | Custom Forms has no CAPTCHA, so these forms have no spam check of their own. |

## Our changes

- **Headings we added** where the original form had none: Swim ("Private Swim
  Lessons Request"), Contact Us ("Contact Us") and Ways to Serve ("Join a
  Team"). Performing Arts Center uses its page heading, "Performing Arts Center
  Rental Interest Form" (its Wufoo header says "Phoenix Kroc Theater Rental
  Interest Form"). Scholarships uses "Scholarship Application" from its Wufoo
  header; the page says "Apply online now!".
- **Better field types**, the same question:
  - Ways to Serve's phone was a number box and is now a phone field.
  - Prayer Request's optional email and phone were plain text and are now
    email and phone fields.
  - Birthday Party's cell phone was plain text and is now a phone field.
- **New field type, Time**, added to the Form Editor for Swim's "Desired Start
  Time for Lesson", which was a time picker on the original.
- **Wufoo name and address parts** (First / Last, Street / City / State / Zip)
  are separate fields, so each is its own column in the submissions download.

## Before these go live

1. **Email delivery.** A form's recipients get mail only when both instance
   settings allow it (Settings → Contact Form):
   - `sending_email` must be set. On KROC it holds a test address.
   - The recipient must be on `safe_emails`, the "Safe Email Send To List".

   The Phoenix addresses were written straight into the forms, so they are not
   on `safe_emails` yet and receive nothing. **Saving a form in the Form Editor
   adds its addresses to the list.** From then on, every test submission on
   stage emails that Phoenix staff member. So save these forms in the editor
   only on the Phoenix center, or after warning the recipients.
2. **Placing the forms.** None of them is on a page yet. Each one goes on its
   page as a Custom Forms block.
3. **Publish** each form (the editor's Publish button) once it's placed.

## Needs a decision

| # | Question | Who decides | Until then |
|---|---|---|---|
| 1 | ~~Scholarships documents.~~ Settled 2026-12-04: Scholarships is the embedded Wufoo form, which takes the uploads. | — | — |
| 2 | **Yes/no and pick-one questions.** They stay text boxes, as on the originals (Japheth, 2026-12-04). The cases below are where a Choose one or Dropdown field would matter. | Japheth / Phoenix | Text boxes; staff read the answers. |
| 3 | **Volunteer age.** The Volunteer Interest instructions say applicants must be at least 16, but the form asks "Are you over 18 years old?". Is 18 a separate rule (e.g. 16–17 need a guardian), or should one of them change? | Phoenix | Both kept as on the original. |
| 4 | **Birthday Party notices.** Should "The water slide is closed until further notice" and "Booked through August, limited availability in September" go into the form's instructions? | Phoenix | Left out (see "Not carried over on purpose"). |
| 5 | **Headings we added** (Swim, Contact Us, Ways to Serve) and the Scholarships and Performing Arts Center headings we picked. Are they right? The two embedded forms also show Wufoo's own title, so their heading reads twice. | Phoenix | As listed under "Our changes". |

### Where a text box should become Choose one or Dropdown

The rule we'd use: if the answer must be one of a fixed set, a text box lets
people type something staff can't act on. Choose one (radio buttons) suits up
to about five options, all visible at once; Dropdown suits longer lists. "Choose
several" is for questions where more than one answer is valid.

**Worth changing: a fixed set, and a wrong or vague answer costs something.**

| Form | Question | Options on the original | Suggested | Why |
|---|---|---|---|---|
| Prayer Request | Are you comfortable with your request being shared to our online church…? (required) | Yes or No | Choose one | It's consent to publish someone's prayer. A typed "ok" or "maybe" leaves staff guessing. |
| Volunteer Interest | Are you over 18 years old? (required) | Yes or No | Choose one | It's an eligibility check; a typed answer can be anything. |
| Birthday Party | Time | Friday 4:30–7:30pm, Saturday 11:00–2:00pm, Saturday 2:00–5:00pm | Choose one | These are the only bookable slots. Free text invites times that don't exist. |
| Birthday Party | Birthday Party Package (required) | The Classic, The Birthday Bash, Esports Lounge | Choose one | Three named packages with different prices. |
| Birthday Party | Which activity would you like? | Swimming, Rock Climbing, Both (additional fee - $75) | Choose one | One option carries a fee, so the answer must be unambiguous. |
| Private Swim Lessons | Package Interested in (required) | A) Private, B) Semi-Private | Choose one | Two packages; the form's instructions describe exactly these two. |
| Private Swim Lessons | Swimming Ability (required) | Beginner, Intermediate, Advanced | Choose one | Used to place the student with an instructor. |

**Optional: helpful, low stakes.**

| Form | Question | Suggested |
|---|---|---|
| Prayer Request | Would you like to speak with a pastor? | Choose one (Yes / No) |
| Volunteer Interest | What is the best way to reach you? (Phone or Email) | Choose one |
| Private Swim Lessons | I am interested in learning: (Learn to Swim, Competitive Swim, Survival Skills, Conditioning, Fear of Water, Other; required) | Choose several. "Other" would need its own text field for the detail. |

**Keep as text**: the example list is open-ended ("etc."), or the answer is
free-form:
- Volunteer Coaching: "Which Sport…?" and "Which Position?";
- Private Music Lessons: Instrument;
- the rental forms: "What space would you like to rent" (Rooms/amenities) and
  the yes/describe revenue question;
- Personal Training: Goals and availability.

Switching a field is one click in the Form Editor (select it, change its type,
type the options). Its stored name stays, so earlier answers stay in the same
submissions column.

## A bug this found (fixed)

The Performing Arts Center form didn't render at all. Its options contain
inch marks (27" Computer Monitor, 24" x 36" signs).

**Cause.** The block printed the form's JSON into a JavaScript string with
Parsley's `escapeForJs()`. That helper, and `toJson()`, mishandle a quote
that already has a backslash in front of it, which is how JSON stores a `"`.
The broken string stopped the block's whole script. Any form whose text had a
double quote was affected, including ones built in the editor.

The Navigation Editor had the same flaw. The header got its saved menu the
same way, so a `"` typed into a menu label would have stopped the header
script on every page.

**Fix (2026-12-04).**

- The Custom Forms block now prints the form JSON raw into a
  `<script type="application/json">` tag and reads it from there.
- The loader does the same for the saved menu (`id="kroc-saved-menu"`), which
  `header.jsx` reads.
- Both editors store a quote, a backslash and `<` as unicode escapes, the only
  forms raw printing keeps intact (`krocStoredJson` in admintools.jsx).
- The loader and `header.jsx` must be published to live together.

Details: AGENTS.md §3, "Escaping: backslashes".
