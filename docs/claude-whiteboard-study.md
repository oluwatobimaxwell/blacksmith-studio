# Claude's whiteboard: a study

How Claude's Whiteboard artifact works, from using it in the browser on 2026-12-14 and reading what its artifact type stores and tells Claude. The aim is to set the bar for our own whiteboard. Our plan follows at the end.

## How it is built

- **An artifact type with its own canvas.** The board is a page from the Whiteboard type, run in a sealed frame. It is not Excalidraw or tldraw: its renderer, shapes, stickers, brushes and fonts all ship with the type.
- **Content lives in a live database, not a file.** Each element is its own document (`elements/<id>`). `board/meta` holds the title and the back-to-front order. Pages, comments and the agent's claim are documents beside them. People edit together and see each other's cursors live.
- **The agent writes the same plain format people do.** No converter, no layout engine. The agent places every element itself, by numbers, and the page draws it.

## The data model

An element is a small JSON object. The auth board is 26 of them, for example:

```jsonc
{ "type": "shape", "kind": "rounded", "x": 344, "y": 0, "w": 200, "h": 100, "color": "gray", "text": "**Auth API**\nPOST /login" }
{ "type": "arrow", "from": "e4", "to": "e5", "fromSide": "right", "toSide": "left", "label": "find user by email" }
{ "type": "text", "x": 892, "y": 0, "wrap": 260, "size": "small", "text": "Passwords are stored only as a slow hash..." }
```

| Type | What it is |
|---|---|
| `shape` | A block. Kinds: rect, rounded, ellipse, diamond, pill, hexagon, parallelogram, database (cylinder), queue, document, cloud, person. Filled by default, no outline; `stroke` adds one, `hollow` drops the fill. |
| `text` | Words with no box. Sizes small 14, body 16, large 28, title 48, huge 96, or any number 8 to 400. `wrap` sets the width. |
| `container` | A section: a titled area, drawn behind what it holds. |
| `arrow` | Joins two elements, side to side (`fromSide`, `toSide`), in right-angle legs. A label, heads (arrow, circle, none), dashed. `bends` plans a route round things. A free end is a point. |
| `table` | Real rows and columns, a bold header row, cell fills and heat maps. |
| `stroke` | A pen line, smoothed. |
| `image` | An upload or a drawing (SVG) in one of seven styles, with named layers people can move and hide. |
| `html` | An embed: a small working page (a calculator, a poll) that can save its state. |
| `sticker`, `note`, `link` | People's stickers and stickies; a card linking another artifact. |

**Text in a block is rich:** `**bold**`, `*italic*`, code, links and list lines. That is how a box shows a bold name over a plain detail line in one element.

**Colours are named, not hex:** yellow, orange, pink, green, blue, purple, gray for fills; ink, terracotta, blue, green, purple for lines and words. Any `#rrggbb` also works.

## What people see and use

**Canvas.** A dark or light ground with a faint grid. Shapes are solid pastel fills with no outline, rounded corners and dark text. Arrows are thin, white or ink, with small labels sitting in a gap in the line.

**Bottom bar.** Select, Hand | Text, Sticky, Draw | Shapes (last used, with a menu) | Media (Image, Video) | Stickers | Ask Claude.
- The shapes menu holds the 12 shape kinds, plus the arrow, the section and the table.
- Stickers: a searchable set of pictograms, your own face (for votes) and "make a sticker".

**Selection bar.** A small bar floats above whatever is selected:
- shape kind, text size (Small, Body, Large, Extra large, Huge, Custom);
- bold, italic, underline and more;
- fill colour (named colours, or Custom), outline (none or a line, with colour);
- list, alignment, link, lock, comment.

**Hover.** A shape shows a dot on each side. Dragging from a dot draws a connected arrow.

**Right-click.** Cut, Copy, Copy link to item, Paste, Duplicate, Lock, Move, Resize and rotate, Connect to…, Select more…, Bring to front, Send to back, Delete. On empty board: Tidy up, show others' cursors.

**Top bar.**
- Pages menu (top left): pages, subpages, New page.
- A shared countdown timer.
- Comments: pins on the board, Show all comments, Hide comment pins.
- Share: invite, export the open page as PNG, send to other apps.

**Together.** Live cursors, Follow a person, a `/` chat bubble at the cursor (`@claude` in it sends to their chat), face stickers as votes.

**Not there.** Templates, a slideshow mode, PDF export.

## How Claude draws

What makes Claude's diagrams look good is mostly rules it follows, not machinery:

1. **Find the shape of the idea.** A flow, a timeline, a loop, a matrix or a map, never the chat answer cut into boxes.
2. **Title and summary first.** A title, then a short description that states the main points and conclusions.
3. **Colour means one thing.** At most four marks on a board, each named in words on the items or in a key. One strong colour, as a fill, on what matters most.
4. **Few words per box.** A bold name and a short detail line. Notes beside the few key ideas, in small text, saying why they matter.
5. **A grid it works out itself.** Regular rows and columns so every position is a simple sum:
   - 24 units between neighbours, 64 where an arrow runs, 144 where an arrow carries a label;
   - centres aligned, so arrows run straight;
   - a new board fits about 1,500 × 750.
6. **Arrows by sides.** Each arrow names which side it leaves and enters. `bends` steers round a box rather than through it.
7. **Being a teammate.** The agent changes only what the ask needs, extends where the board's own logic says, and pushes neighbours aside instead of overlapping. It never rebuilds a board, and keeps people's grouping, words and colours.
8. **A claim first.** Before working anything out, the agent claims the area it will fill. People see a frame at once, so the board never looks like nobody heard. The claim ends with its last write.
9. **Safe writes.** It reads the whole board before changing it. Every write carries the version it read, so it can never overwrite a newer change.
10. **No verifying.** It writes straight away and doesn't look at a render afterwards: a person is waiting, and people can drag what's slightly off.

The auth board shows all of this: a 4 × 4 grid at 344-unit steps, gray for server, blue for browser, purple for data, pink for rejected, a key along the bottom, two side notes, and labelled arrows leaving from the facing sides.

## Compared with ours

| | Claude's | Ours |
|---|---|---|
| Canvas | Its own | Excalidraw |
| Look | Solid pastel fills, no outline, Inter-like font | Excalidraw shapes in kit colours, Nunito |
| Bold name + detail in one box | Yes, rich text in shapes | No, Excalidraw text is plain |
| Database, cloud, person, document shapes | Yes | No |
| Tables | Yes | No |
| Placement | The agent's grid, by rules | ELK layout, then fixes |
| Arrows | Side to side, `bends` to steer | ELK routes, elbow arrows |
| Agent edits | Changed fields only, version-pinned | Edit batches applied by our board package |
| Claim frame while working | Yes | No |
| Selection bar | Yes | Excalidraw's side panel, hidden |
| Connection dots on hover | Yes | No |
| Pages, live cursors, timer, stickers, embeds | Yes | No |
| Comments pinned to items | Yes | Yes |
| Agent sees a render | Only when asked | `view_whiteboard` after every edit |

## What this means for our plan

Claude's diagrams look clean for three reasons, and only the first is about the canvas:
1. **Its shapes look right by default:** solid fills, no outline, bold names, a cylinder for data.
2. **The agent places things on a grid it works out itself.** Layout follows simple rules, instead of being handed to an engine and corrected afterwards.
3. **The rules for meaning:** a title and summary, colour with one meaning each, short words, side notes, a key.

So the plan I proposed holds, with two changes:
- **Grid placement by the agent should be the main path,** with ELK only as a fallback. Claude shows that clear spacing rules let a model place a diagram well by itself.
- **The skill should carry Claude-style rules on meaning and spacing.** These cost nothing to adopt and fix most of what looks poor.

**The deciding question:** Excalidraw can't do rich text inside a shape, or the database and cloud shapes, without workarounds (two text elements per box, composed shapes). If those workarounds feel too rough, that's the case for our own canvas layer, as Claude has, rather than more work on Excalidraw.
