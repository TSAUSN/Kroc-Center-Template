# How center syncing works

This is the short version. The full guide is
[center-sync.md](center-sync.md).

## The idea

Kroc (`8-80c0bba6b8-lhkcc7`) is the **main** instance, where we build. Every
center instance listed in [`centers.json`](../centers.json) gets the same
**models** and **code** from this repo, through GitHub Actions. Each center
keeps its own **content**.

| Synced to every center | Never synced (each center's own) |
| --- | --- |
| Models and fields (`schema/models/*.json`, exported from Kroc) | Pages, block variants, dataset rows |
| Code: block templates, components, endpoints, loader (`webengine/`) | Globals (name, logo, address, …) |
| | Page layouts, and the TractionRec data |

## The flow

```mermaid
flowchart LR
  A["1. Change the model on Kroc<br/>+ export it to schema/<br/>+ write the code"] --> B["2. PR into stage<br/>preview comment per center"]
  B --> C["3. Merge to stage<br/>models, then code → each center's dev"]
  C --> D["4. Merge to production<br/>changed code goes live"]
  D -. "deletions only" .-> E["5. Manual removals run"]
```

1. **Develop on Kroc.** Create or change the model on Kroc, export it into
   `schema/`, and commit it together with the code that uses it.
2. **Open a PR into `stage`.** A bot comment lists, for each center:
   - the model changes,
   - the files that will change,
   - how the change affects that center's existing content (for example
     "2 variants start with this new field empty").
3. **Merge to `stage`.** On every center, the models are added or updated
   first, then the code is saved to the **dev** version. Each center's preview
   shows the change; its **live site doesn't change yet**.
4. **Merge `stage` → `production`.** The changed code is **published** on every
   center's live site.
5. **Deletions only: run `schema-removals` by hand**, after production.
   Removing a field or model is never automatic (see below).

## Safety rules

- **Merges only add and update.** They never delete a model, a field or any
  content.
- **Deletions are a separate, manual step after production.** That way the
  live code has already stopped using the field before it goes. A removed
  field is only deactivated, so its data comes back if the field is re-added.
- **A center's content is protected.**
  - The sync refuses to delete a model that still has items on a center, or a
    field that still holds values, unless someone explicitly allows it.
  - It refuses to remove a model while another model still relates to it.
- **Risky changes need a person.** A field changing type (e.g. text →
  rich text) is reported in the PR comment, never applied automatically.
- **No guessing across instances.** IDs differ on every instance, so
  everything is matched by name: models, fields, related models, parent pages
  and template files.

## Status (2026-11-19)

- **Tested on a test center, KROC National** (`8-cec38bc5e1-nkc8tg`):
  - creating, updating and deleting models and code,
  - relations, repeaters and dropdowns,
  - block variants made on the center staying safe.

  The automated end-to-end test passes 53/53 checks.
- **The GitHub side works.** The PR preview and the deploy on a merge to
  `stage` both ran (PR #18).

## What's still needed

- **GitHub approvals.** Every Actions run currently waits for a manual
  "Approve and run" click, because the account that pushes (`japhethLG`) is an
  outside collaborator on TSAUSN. Making it an org member, or relaxing that
  org setting, removes the click.
- **The workflow on `master`.** The manual tasks (removals, onboarding a
  center) only show up under "Run workflow" once the workflow is on `master`.
- **One Zesty token per center**, stored as a GitHub secret.
- **Centers must not edit shared code or models in their own Manager.**
  The next sync of that file overwrites the edit. A scheduled drift check
  would catch this, but isn't built yet.
