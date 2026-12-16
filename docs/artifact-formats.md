# Artifact types in the team app

**Status:** shared work and the Page type built; other types not built · **Builds on:** `ProjectDocument` (`backend/apps/projects/models/document.py`), `frontend/apps/team/src/features/docs`

Today an artifact is one markdown `body`, written with TipTap. This adds the artifact types Claude's own artifacts
offer, each built on one chosen package. People and the studio agent can create and edit every type.

| Type | Package | Licence |
|---|---|---|
| Doc | BlockNote | MPL-2.0 |
| Sheet | Univer, with SheetJS for .xlsx | Apache-2.0 (core) |
| Slides | PPTX Editor (EigenPal) | Apache-2.0 |
| Whiteboard | Our own board, `@blacksmith/whiteboard` | ours |
| Data | Recharts, through the kit | MIT |
| Design | Puck | MIT |
| Design system | none (kit components) | n/a |
| Page | none (sandboxed frame) | n/a |

## Architecture

```mermaid
flowchart LR
  subgraph Browser["Team app (browser)"]
    Page["Artifact page<br/>features/docs"] --> Registry["Type registry<br/>picks by format"]
    Registry --> Editors["Editors<br/>BlockNote · Univer · PPTX Editor<br/>Our board · Recharts · Puck<br/>Design system view · Sandboxed frame"]
    Registry --> Convert["Converters<br/>agent input → native"]
    Convert -->|native content| Editors
    Editors --> Export["Exporters<br/>docx · SheetJS · .pptx · PNG/SVG · HTML"]
    Editors -->|save on change| Hooks["API hooks<br/>generated client"]
    Live["useChannelEvent"] -->|refetch| Page
  end

  subgraph Server["Backend (Django)"]
    API["Artifact views"] --> Schemas["Type schemas<br/>one class per type"]
    Schemas --> Model[("ProjectDocument<br/>format · content · body")]
    Model --> Storage[("File storage<br/>.pptx")]
    Model --> Readers["Type readers<br/>content → text"]
    Tools["Studio agent tools<br/>write_&lt;type&gt; · read"] -->|agent input| Schemas
    Readers -->|text| Tools
    Model --> Bus["RealtimeBus"]
  end

  Hooks -->|REST| API
  Bus -->|artifact saved| Live
  Yjs["Yjs server<br/>phase two"] -.->|co-editing| Editors
  Yjs -.->|saves state| Model
```

- **The backend stores and checks; the browser converts and renders.** Every package that understands a type's
  native format (BlockNote, Univer, our board, PptxGenJS, SheetJS, `docx`) is a JavaScript package, so conversions
  and exports run in the browser. The backend never runs JavaScript.
- **The agent writes simple input, saved as it is.** Its tools write each type's input (markdown, a grid of cells,
  a slide outline, boxes and arrows, layout JSON) through the same type schema as people's saves. The content is
  marked as agent input.
- **The editor converts agent input on open.** The type's converter turns it into native content (BlockNote's
  markdown parser, the board's edits, a grid into a Univer snapshot, PptxGenJS for an outline). The
  first save by someone who can edit stores the native content. A reader who can't edit converts again on each
  open, which is the same result every time.
- **One type schema per type** validates both people's saves and the agent's writes: one owner per type.
- **One type reader per type** turns stored content into text the agent can read (the doc's markdown copy, a
  sheet's cell values, a board's labels), so the agent never parses editor formats.
- **Each type lives in one folder** on each side: `features/docs/types/<type>/` (editor, converter, exporter) and
  `apps/projects/artifacts/types/<type>/` (its `ArtifactType`, and its agent input schema where it has one). The
  shared pieces sit above them in `artifacts/`: `ArtifactType`, `ArtifactContent`, `exceptions.py` and the
  `ArtifactTypes` registry. The agent tools stay with the studio agent's other tools.

## Data model

No new tables. `ProjectDocument` gains three fields; images go through the uploads we already have.

```mermaid
erDiagram
  Project ||--o{ ProjectDocument : documents
  Sprint |o--o{ ProjectDocument : "reading for"
  ProjectDocument ||--o{ ProjectDocumentReadReceipt : read_receipts
  ProjectDocument }o--o{ ProjectSession : sessions
  ProjectDocument ||--o{ Upload : "images (owner_id)"
  ProjectDocument {
    string kind "slot: goals, plan, other (exists)"
    string format "NEW: doc, sheet, slides, whiteboard, data, design, design_system, page, file"
    json content "NEW: the type's content"
    string content_origin "NEW: native or agent"
    text body "readable text of any type"
    file file "uploaded file, or the .pptx (exists)"
    string title "exists"
    string summary "exists"
  }
```

| Field | New? | Holds |
|---|---|---|
| `kind` | exists | The slot on the docs page (goals, project plan, other). Unrelated to the type: a project plan can be a doc or a sheet. |
| `format` | new | The artifact type. Default `doc`. Includes `file` for an upload kept as it was, which exists today. |
| `content` | new | The type's content as JSON (shapes below). Default `{}`. |
| `content_origin` | new | `native` (written by the editor) or `agent` (agent input the editor converts on open). The first save by someone who can edit sets `native`. |
| `body` | exists, meaning widens | Always the artifact as readable text: a doc's markdown, a sheet's cells, a board's labels. Written by the type reader on every save, so search, embeddings and the agent's reads work for every type. |
| `file` | exists | An uploaded file (format `file`), or a deck's .pptx (format `slides`). |

**Images and attachments** inside a doc, whiteboard or design go through direct uploads (`apps/uploads`) with a new
`artifact` purpose and the document as owner. `content` refers to them by upload id, never by data URI, so content
stays small. A board's pictures name their upload ids for the same reason.

**Migration:** rows with a `file` become `format=file`; every other row becomes `format=doc` with `content={}` and
`content_origin=agent`, so its markdown `body` turns into blocks the first time it is opened. No data is rewritten.

### Content per type

| Format | `content` when `native` | `content` when `agent` |
|---|---|---|
| `doc` | `{"blocks": [...]}` BlockNote blocks | `{}`; the markdown is in `body` |
| `sheet` | `{"workbook": {...}}` Univer workbook snapshot | `{"sheets": [{"name", "rows": [["A1", "=SUM(B1:B3)"]]}]}` |
| `slides` | `{"slides": [{"title", "thumbnail_upload"}]}`; the deck is the `.pptx` in `file` | `{"slides": [{"title", "bullets": [], "image_upload"}]}` |
| `whiteboard` | `{"board": {"elements": {...}, "order": [...]}, "images": {"<upload id>": "<key>"}}` | the agent's edits, built into the board by the renderer |
| `data` | `{"blocks": [{"kind": "stat" \| "chart" \| "table", "title", "source", "data"}]}` | same shape |
| `design` | Puck data: `{"root", "content", "zones"}` | same shape |
| `design_system` | `{"tokens": {...}, "components": [{"name", "description", "preview_html"}], "guidelines": [{"title", "body"}]}` | same shape |
| `page` | `{"html": "..."}` | same shape |
| `file` | `{}`; the file is in `file` | n/a |

- **Where the shapes match,** the agent writes native content directly and `content_origin` stays `native`.
- **Each type schema validates both shapes** of its type, and refuses anything else.
- **Phase two** adds one table: the Yjs server's binary state per document, kept beside `content`, not in it.

## Making and editing artifacts

- **New makes the file at once.** On the Artifacts page and in a studio chat's Artifacts tab, New offers "New doc"
  and "New page"; each is created "Untitled" (`useCreateArtifact`) and opened in place, where it was made.
- **Opening a written artifact is editing it.** Each type has its own editor in `features/docs/types/<type>/`,
  picked by `artifactView`; an uploaded file still opens as it is. There are no separate writing pages.
- **Autosave.** Every editor saves a moment after the last change and when it is put away (`useAutosave`); no Save
  button.
- **A floating bar per type** (the kit's `ActionDock`) with that type's own tools, ending with Ask agent.
- **Saving shows in the title bar**, for every type: the editor reports its save state (`useReportSaveState`) and the
  bar over it shows `ArtifactSaveStatus`, only while saving, for a moment after, and when a save fails.
- **Ask agent** opens a "Describe a change" box over the bar. Sending it messages the agent with the artifact named:
  in a studio chat, through its composer (`askAboutDoc`); on the Artifacts page, through the studio panel's chat
  (`useAskStudioPanel`), which opens to answer.
- **The agent changes an artifact by its id** (`update_document`, `write_page`), saved at once; an open editor takes
  the saved version while nobody is typing in it.

## Shared work

- **Model.** `format`, `content` and `content_origin` on `ProjectDocument` (see Data model).
- **One editor per type,** in `features/docs`, picked by `format`. The page around it stays the same.
- **"New artifact" asks for the type.**
- **One agent write tool per type,** registered with the other studio tools. The same validation runs on the agent's
  writes and on people's saves.
- **Save on change.** Saves push over realtime v2 so open viewers refresh. Live co-editing is phase two.
- **UI from the kit.** Where a package lets us swap its UI, it gets kit components, not Mantine, shadcn or Tailwind.
- **Free licences only** (MIT, Apache-2.0, MPL-2.0). Not gated by the plan.
- **Team only.** Every type past doc and file is made only in a team's workspace; the main app never meets one. The
  type code stays in `apps/projects/artifacts/` (one class per type, `ArtifactTypes` the registry) and
  `ArtifactTypes.check_new` refuses a new artifact of a team-only type elsewhere.
- **A format with no type yet is refused,** so the full `DocumentFormat` enum can exist before its types do.
- **The type picker on "New artifact" comes with the second written type** (Page); with only docs it would offer one
  choice.

## Doc: BlockNote

A Notion-style document: slash menu, drag handles, nested blocks, tables, checklists. **Built.**

- **Package:** `@blocknote/core`, `@blocknote/react` and `@blocknote/ariakit` 0.57, in the kit as `BlockEditor` and
  `useBlockEditor` (`packages/ui-kit/src/organisms/block-editor/`).
- **UI:** BlockNote's Ariakit components, for their focus, keyboard and submenu handling, with their own stylesheet
  left out: `block-editor.css` draws every part (formatting bar, slash menu, block menu, link and file panels, table
  handles) in kit tokens, in either colour mode. Chakra's menus could not do the submenus or keep focus in the text.
- **Bars:** like Claude's docs. Selected text gets one short bar: block type, bold, italic, underline, strike, code,
  colour, clear formatting, alignment in one menu, link. The floating bar at the foot puts blocks in where the cursor
  is (a table; media; lists; headings, quote, code, divider) through the slash menu's own items, and its "more" menu
  gives the word and character counts (the selection's share too), the font, undo, redo and copy as Markdown.
- **Map:** like Claude's, a dash per heading at the doc's left edge, the one being read brighter as it scrolls.
  Pointing at it opens the headings by name; choosing one goes to it. A pin keeps the contents open beside the doc,
  remembered on the device. Wide views only (`DocMap`, `useDocMap` in the kit).
- **Comments:** like Claude's docs. Comment on selected text opens a thread for the agent in the margin; the agent
  replies there and suggests its change, which is accepted or rejected on its card; accepting resolves the thread. All
  threads are in the Comments panel: a list like Claude's, each the quoted text then what was said, filtered open,
  resolved or all from a menu beside the count. Built for every artifact type, docs first: see `docs/artifact-comments.md`.
- **Byline and font:** under the title, a date chip and an author chip, each changed in place: `dated_on` and
  `byline_user` (someone on the project) on the record, shown as `date` and `byline`, which fall back to when and by
  whom it was made; the record of who made it never changes. `font` (sans, serif, mono) is on the record too, so the
  agent's markdown writes, which clear the blocks, keep it.
- **Stores:** BlockNote blocks in `content`, with `content_origin` `native`. Every save also writes markdown to
  `body`, so search, the agent's reads and the main app's doc pages keep working.
- **Opening:** a doc that has only markdown (the agent's, or one from before blocks) gets its blocks built when it
  opens. That load is not a change: nothing saves until someone writes, and the first change saves the blocks.
  Content from outside replaces what the editor shows only when it differs, so a save coming back never moves the
  cursor.
- **Agent tool:** writes markdown to `body`; the editor builds blocks from it on open.
- **Not yet:** images and files are embedded by link only (no upload tab); uploads will go straight to the bucket.
  Export to .docx with the `docx` package.
- **Node 22:** BlockNote 0.52 and later depend on `lib0` 1.0, which installs only on Node 22. CI, the self-host image
  and every Vercel app (`engines` in its `package.json`) run Node 22. `yarn.lock` is written by yarn, never by npm:
  npm puts BlockNote's optional co-editing peers in it as real dependencies.
- **Not chosen:** TipTap as it is (classic look), Plate (shadcn/Tailwind UI), Yoopta (smaller), Lexical (no UI),
  BlockNote's own DOCX/PDF exporters (GPL-3.0 or paid), a kit-built set of BlockNote's ~40 UI parts (days of work
  and upkeep on every release).

## Sheet: Univer

A spreadsheet that feels like Google Sheets: formulas, filters, sorting, conditional formatting, comments.

- **Package:** `@univerjs/presets` (sheets preset). Drawn on a canvas, so large sheets stay fast.
- **Stores:** Univer's workbook snapshot in `content`.
- **Work:**
  - Mount Univer in the sheet editor and save its snapshot on change.
  - Map .xlsx to and from the snapshot with SheetJS (already a dependency). Univer's own .xlsx support is in its
    paid Server SDK.
- **Export:** .xlsx and .csv through SheetJS.
- **Agent tool:** writes rows and formulas as a grid of cell values; the editor builds the snapshot on open.
- **Not chosen:** FortuneSheet (MIT, older look; the fallback if the .xlsx mapping proves too much), Jspreadsheet CE
  (plain look, advanced formulas paid).

## Slides: PPTX Editor

A visual slide editor with presenting, over real PowerPoint files.

- **Package:** `pptx-editor` (EigenPal), React.
- **Stores:** the .pptx in the existing `file` field; `content` holds a slide list for previews.
- **Work:**
  - **Spike first:** it is a young project. Check editing, presenting and file size on real decks before building.
  - Mount the editor, save the file on change, add a present mode.
- **Export:** .pptx as it is; it is the stored format.
- **Agent tool:** writes slides as titles, bullets and images; the editor builds the .pptx with PptxGenJS on open.
- **Not chosen:** open-slide (agent writes React slides, no visual editor for people), reveal.js + PptxGenJS (the
  editor would be all ours). Fallback if the spike fails: reveal.js to present, our own editor, PptxGenJS to export.

## Whiteboard: our own board

A canvas of shapes, notes, words, arrows, groups, tables, pictures and pen strokes. Built; the full plan and how it
works is `docs/whiteboard-canvas.md`.

- **Package:** `@blacksmith/whiteboard`, React and SVG with one module per element type in a registry. Excalidraw
  was used first and removed on 2026-12-15.
- **Stores:** `{"board": {"elements": {...}, "order": [...]}, "images": {"<upload id>": "<key>"}}` in `content`, the
  board's words in `body`. At most 2 MB.
- **Pictures:** each goes straight into the bucket as a `whiteboard_image` upload; saving attaches the ones the board
  shows and removes the files of those taken off. The API gives them as signed links in `content_files`.
- **Agent:** `write_board` sends `add`, `change`, `remove` and `order`, checked per element type on the server
  (`apps/projects/artifacts/types/canvas/`) and built by the renderer's `canvas.build` job. `view_whiteboard` shows it
  a picture from `canvas.render` with the board's reading.
- **Renderer:** `backend/services/renderer`, a general service: a Node server with headless Chromium that runs named
  jobs in a fresh page each, `POST /jobs/<name>`, with `RENDERER_TOKEN`. Its page of jobs is the frontend package
  `@blacksmith/renderer-page`, one folder for each feature's jobs. The backend calls it through
  `utils.renderer.Renderer`. Without it the agent cannot draw on whiteboards.
- **Not chosen:** tldraw (commercial use needs a paid licence), Excalidraw (no rich words inside shapes, and dragging
  slowed as boards grew).

## Data: Recharts

A dashboard: stat tiles, charts and tables of numbers, each saying where it came from.

- **Package:** `recharts`, wrapped in kit chart components.
- **Stores:** our own layout JSON in `content`: tiles, charts and tables, each with its data and source.
- **Work:**
  - Move the kit's chart components from ApexCharts to Recharts (three files) so the app keeps one chart library.
  - A data renderer from the layout JSON with kit components.
- **Export:** PNG per chart.
- **Agent tool:** writes the layout JSON.
- **Not chosen:** Tremor and shadcn charts (Recharts with Tailwind styling), ApexCharts (older look).

## Design: Puck

A page or screen built by dragging kit components onto a canvas.

- **Package:** `@measured/puck`.
- **Stores:** Puck's page data in `content`.
- **Work:** register kit components with Puck, mount the editor, render the result in the sandboxed frame.
- **Export:** HTML.
- **Agent tool:** writes Puck page data from the registered components.
- **Not chosen:** Leafer Editor (MIT, free-form Figma-like canvas; the pick if designs must be free-form), Polotno
  (paid, from about $249 a month), Penpot (a full product, not a component), GrapesJS (not React).

## Design system: kit components

A browsable reference: colours, type, spacing, radius, components with live previews, and guidelines.

- **Package:** none.
- **Stores:** our own JSON in `content`: tokens, component entries, guideline text.
- **Work:** a reference view from the JSON; component previews render in the sandboxed frame.
- **Export:** none.
- **Agent tool:** writes tokens, component entries and guidelines.

## Page: sandboxed frame

One HTML page, for anything the other types don't fit. Built.

- **Package:** none. `UntrustedHtmlFrame` (kit) runs it: `allow-scripts` without `allow-same-origin`, so it cannot
  reach the app or the session. It can still load from the network.
- **Stores:** its HTML as a file in the bucket, in the document's `file` field, kept as `text/plain` so opening its
  link shows the HTML rather than running it. `content` stays empty; `body` is the text read out of the HTML
  (`EmailText.from_html`), never sent by a client. At most 1 MB. Deleting the page deletes the file; a save that
  replaces it removes the old one once the save is kept.
- **Writes go straight to the bucket** (`docs/direct-uploads.md`): the app asks for a grant (purpose `artifact`, owner
  the project), PUTs the HTML, and saves the page with `{"upload_id": ...}`; an agent in a sandbox does the same with
  `page_upload` and `write_page(upload_id=...)`; only an agent working on the server sends `{"html": ...}`, which the
  server writes. The API refuses HTML sent by the app.
- **Reads:** the app fetches the HTML from the file's signed link and runs it with `srcdoc`; the agent's
  `read_document` gives a page's HTML.
- **Editor:** written in place wherever it is open (the Artifacts page, a studio chat's Artifacts tab), in
  `features/docs/types/page/`: the page running edge to edge with no frame, or its HTML in the kit's source editor, a skeleton
  while its file loads, and a floating bar with an icon-only Preview / Code switch, Copy HTML, Details (title and
  summary) and the shared bar end (Ask agent). It saves itself 2 seconds after the last change. A save
  keeps the HTML it put in storage under the page's new version, so it is never read back; a newer version from
  elsewhere is read with the current one still shown. Preview and Code stay mounted, and the running page takes new
  HTML only while it is on screen, so nothing reloads while writing.
- **Picking an element:** the running page carries our snip script (`withSnipAgent`, only in what is shown, never
  what is saved), and the editor talks to it as the Design page does (`useFrameAgent` with `isInline`: the frame's
  origin is opaque, so it listens for `"null"` from that frame's window alone and posts to `*`). Pick on the floating
  bar outlines what is under the pointer; a click opens the ask box on the element, with its picture and name, and
  the message names it (selector, text, size) for the agent to change.
- **Export:** none yet.
- **Agent tools:** `write_page`: into the open page's editor; another page by its id, saved at once; or a new page.
  `page_upload`: a signed link for a sandbox to put the HTML in storage itself.

## Phase two: live co-editing

- Yjs is the shared layer. BlockNote has it built in and Excalidraw has a binding. Univer's and PPTX Editor's own
  collaboration is paid: sheets and slides stay save-on-change unless a Yjs binding is found.
- Server: `pycrdt-websocket` (Python Yjs) inside our Channels setup keeps one stack, but it is beta and a Channels
  integration is unproven. Hocuspocus (Node, MIT) is proven but is one more service to run. Decide with a spike.
- Yjs state is saved back to `content`, so the rest of the app never reads Yjs.

## Order

1. Shared work and the Page type.
2. Doc on BlockNote. Done.
3. Whiteboard (done) and Sheet.
4. Data, then Slides after its spike.
5. Design and Design system.

Each type ships with its agent tool and its export.

## Open

- Whether live co-editing moves into the first version.
- Whether a paid licence (tldraw, BlockNote's exporters, Univer Pro, Polotno) is acceptable later.
- Design: built from kit components (Puck) or free-form canvas (Leafer Editor).
- The TipTap editor in the kit: other apps use it too, so it stays until they move.
