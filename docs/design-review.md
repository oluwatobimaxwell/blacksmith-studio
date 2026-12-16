# Design review

**Status:** built, design notes included · **Scope:** tickets that need it, on projects that turn it on

A person checks how a ticket's change looks and approves it or asks for changes. It comes after QA and before the
ticket can close.

```
… → code review → QA → design review ─approved→ accept → merge
                          ↑ changes asked for │
                          └──── fixes ←───────┘
```

## Decisions

- **On per project,** in the work settings beside QA, by whoever manages the project. Off by default.
- **Per ticket:** tickets in a frontend, fullstack, mobile or design area need it; any ticket can be marked either way
  from the studio overview (`Task.needs_design_review`, null follows the area).
- **A person reviews:** the ticket's owner, or whoever manages the project. They approve, or ask for changes with a
  note (required) and screenshots (optional). The notes go to the teammate in the chat unless the reviewer says not.
- **A status and a board column.** An approved code review moves the ticket to QA where QA applies, otherwise to
  Design review where it needs one; every QA case passing moves it on to Design review (`TaskStageRouter`). An
  approved design stays in Design review until its owner accepts it. Asking for changes, or sending the teammate more
  to do while it waits on a check, moves it back to In progress. The QA and Design review columns show on projects
  that run them, or while a ticket is in one.
- **The latest verdict decides:** the ticket cannot close until it is approved (`DesignReviewService.refusal_to_accept`).
  Every verdict is kept.

## Design notes (built)

The reviewer looks at the change in the studio and leaves notes on what they see, the way code comments work, but
kept: each note stays on the ticket until it is fixed.

- **The page in the studio.** A design review view shows the project's test environment in an iframe, with a width
  switch (desktop, tablet, phone) and an address bar to move around in it.
- **Where to test, a project setting.** Managers set the test environment's address (staging, a dev server) in the
  project settings, and every ticket's design review opens it. Until it is set, the view asks for it. Preview
  environments, once built, take its place for the tickets that have one.
- **A site that refuses the frame.** Many sites forbid being shown inside another (`X-Frame-Options`,
  `frame-ancestors`). The view says so and opens the site in a new tab instead; notes are written the same way, with
  the address typed or pasted.
- **Screenshots, snipped or the reviewer's own,** and optional. The studio cannot read the iframe's pixels (the
  browser forbids a page reading another site's), but the reader can share this tab with it: Snip asks the browser to
  share the tab, takes one frame, and opens a crop on the frame's area. A screenshot from their system's tool can be
  pasted, dropped or picked too; a note can also be text and the address alone.
- **Drawing on it.** The pasted image opens in an editor: boxes, arrows, a pen and text labels, then the note. The
  drawing is kept as layers and the picture with it burned in, so it can be changed later.
- **What the studio adds.** The address open in the iframe and the width it was at, recorded with the note.
- **Kept, with a state.** A note is open until it is resolved. The teammate can mark it addressed when it pushes the
  fix, for the reviewer to confirm, or resolve it outright; the reviewer can resolve it too. Notes list in the design
  review view and on the overview.
- **To the teammate.** Open notes go into the composer as chips, like code comments, and send as one message with
  their pictures, addresses and widths. Asking for design changes takes the open notes with it.

Data: `DesignNote` on the task: page address, width, the picture if any (the upload, with the drawing burned in),
the drawing's layers, the text, author, state (`open` | `addressed` | `resolved`), who moved it and when.
`Project.test_environment_url` for the address design review opens.

Phases, each shippable on its own:

1. **Where to test (built).** `Project.test_environment_url` in the work settings, under the design review switch. A
   Design page in the studio's rail, on tickets that need design review, showing it in an iframe with the width switch
   and an address bar. `GET /projects/{id}/test-environment/` (`FrameCheck`, through `DeploymentProbe`) reads the
   site's `X-Frame-Options` and `frame-ancestors`; a site it cannot reach, such as a dev server, is `unknown` and the
   frame just tries. A page cannot read where another site's frame moved to, so the bar follows the page only when it
   loads the [snip script](design-snip-script.md); otherwise it keeps what was last opened.
   The overview's design review stage opens the page.
2. **Notes, in words (built).** `DesignNote` with the address, width and text, and its states, ridden on the
   design review state (`notes`). Written from a bar floating over the page (Note, Snip), which opens the chat's
   composer over the frame, kept with the page and width it shows; listed in a Notes tab of the studio's right panel,
   which the Design page opens on: fixed ones to confirm first, then open ones, resolved ones folded away; each note's page opens it in the
   frame at its width (the frame's page and width live in the address, `at` and `width`). The unresolved ones show on
   the overview too. The reviewer resolves or reopens a note and confirms or
   rejects a fix; the teammate reads them with `read_design_notes` and marks one `addressed` or `resolved` with
   `mark_design_note` (`DesignNoteService` owns who may move it where). A move by the teammate shows on the next
   refetch, not live.
3. **Pictures (built).** A screenshot pasted, dropped or picked in the note's composer over the page opens at once in
   the editor
   (`SketchEditor`): boxes, arrows, a pen and text labels in five bright colours, undo and redo. Marks are SVG in the
   screenshot's pixels while drawing and painted onto a canvas for the flattened PNG (`paintSketch`). Nothing uploads
   until the note is saved: then the screenshot (`picture_source`) and the drawn picture (`picture`) go up as
   `design_review` uploads, with the layers (`drawing`). A reviewer draws on a saved note's screenshot again from its
   thumbnail (`.../notes/{id}/drawing/`), which needs the bucket's CORS to allow GET: run `set_upload_cors` once per
   environment. Replaced pictures stay in the bucket.
3a. **Snip (built).** Snip, on the bar over the page or in the note's composer, lays a clear overlay over the frame:
   the reader drags out the part they mean on the live page (a click takes the whole frame), and letting go asks the
   browser to share the tab. The overlay is taken off, one frame is taken, and the part chosen goes to the editor; no
   whole-page step. The overlay only chooses: a page cannot read another site's pixels, so the tab is still shared.
   How the frame is taken is a `SnipSource`, the most exact the browser has: Element Capture (`RestrictionTarget`,
   the frame alone), Region Capture (`CropTarget`, the frame's box), else the whole tab, cut by where the frame sits.
   One `cropFrame` cuts the part chosen from whichever. When the browser wants a fresh click before sharing, the area
   stays and a "Snip it" button asks for one. A script in the framed page answering by `postMessage` would be one more
   source, with no prompt.
4. **To the teammate (built).** The Notes tab sends every open note, or one, to the composer as chips; the next
   message passes them on as the `/design-notes` skill, each note by its ref (the first 8 characters of its id) with
   its page and width, and the server attaches each note's picture (`design_note_ids`, pointing at the stored picture,
   named `design-note-<ref>.png`). Ask for changes passes the open notes on too, unless the reviewer unticks it. The
   skill fixes each note, pushes, and marks it `addressed` with `mark_design_note`, which takes the ref. Every change to
   a design review is sent to the project's tabs as `design_review`, which reads it again. A redrawn note's old
   picture is deleted unless it is the screenshot or a message shows it.

Next: snipping without a prompt, picking an element, and following the page as the reviewer clicks around, through a
small script the test environment loads: [design-snip-script.md](design-snip-script.md).

Open:

- Whether the test environment's address can carry the ticket's branch (a pattern such as
  `https://{branch}.staging.example.com`), for teams that deploy every branch.

## Later

- A verdict could be cleared when the branch moves after an approval, as QA does.
- Merges held on GitHub by a design check, like "Blacksmith QA".
