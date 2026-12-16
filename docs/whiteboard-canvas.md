# Whiteboard canvas: our own, with an element registry

Our own board, the package `@blacksmith/whiteboard`. Every whiteboard opens in it; Excalidraw and `@blacksmith/board`, used before it, were removed on 2026-12-15. In the board each kind of element is one module registered in one place, and every element gets the shared parts (selection, the floating bar, the right-click menu, connection dots, handles, comments) for free. The bar it aims at is Claude's board: `docs/claude-whiteboard-study.md`.

## Decisions

- **React and SVG, not a canvas library.** Each element draws as a React component inside one SVG world that pans and zooms by a single transform. Words are real HTML (`foreignObject`), so a box holds bold, italics, lists and links, in the kit's fonts and colours. Elements off screen are not drawn, which holds up to Claude's limit of 3,000 elements.
- **One element, one folder.** Adding a kind means adding a folder and one line in the registry; nothing shared changes.
- **Plain JSON the agent writes directly.** Elements are stored as Claude's are: small objects by id, with an order. The agent writes them through the same checks as people's edits. Cells (`row`, `col`) stay as a way to place them.
- **State in one Zustand store** per board, keyed by artifact, beside the drafts store: elements, order, selection, tool and history.
- **Python mirrors the registry.** The backend keeps one class per element type that checks what the agent writes, behind a registry, as `docs/code-structure.md` asks.

## Layout

```
frontend/packages/whiteboard/src/
  model/           element types, the board document, ids
  registry/        ElementDefinition, registerElement, definitionOf
  elements/
    shape/         definition.ts, shape-view.tsx, shape-controls.ts, shape-kinds.ts (rect, rounded, ellipse, diamond, database, cloud, …)
    text/          …
    note/          …
    arrow/         definition, view, routing, label
    container/     …
    table/  image/  stroke/
  canvas/          viewport (pan, zoom, grid), element layer, culling
  selection/       selection box, handles, connection dots, snapping
  tools/           select, hand, text, note, shape, arrow, draw: each a small state machine
  chrome/          floating bar, right-click menu, toolbar: built from the selected elements' controls
  store/           board store, history (undo, redo)
  layout/          grid placement, arrow routes
```

An `ElementDefinition` says, for one type:
- its defaults, and how to check one;
- its box, hit test and the points an arrow can attach to;
- its view, a React component given the element and whether it is selected or being edited;
- its controls for the floating bar and its entries for the right-click menu, from a shared set (colour, text size, bold, alignment, kind, lock, link, comment, delete) plus its own;
- what the agent may write of it.

## Phases

1. **Core.** Model, registry, store, viewport with grid, `shape` and `text`, select, move, resize, edit words, the floating bar and right-click menu, undo. Tried on a probe page, not in the app.
2. **Joining things.** `arrow` (attached ends, right-angle routes, labels, connection dots), `note`, `container`.
3. **The agent.** The backend registry and checks, the agent's tool in the new format with cells, the renderer drawing boards with the same components, a one-time move of existing boards from Excalidraw's format.
   Built: `apps/projects/artifacts/types/canvas/` (a class per element type, `CanvasEdits`, `CanvasWhiteboardType`), the `write_board` tool, and the renderer's `canvas.build` and `canvas.render` jobs. The board shows the agent at work: its claimed area, cursor, follow badge, marks on what it touched and a closing line. Existing Excalidraw boards were not moved: the local ones were deleted on 2026-12-14.
4. **The rest.** `table`, `image` (uploads straight to the bucket), `stroke` (pen), shortcuts, comment pins on the new canvas.

The app opens every whiteboard in it, and Excalidraw is gone (2026-12-15).

## Out of scope

Live cursors and co-editing, pages, stickers, embeds and drawings in styles. Each is its own decision once the canvas stands.
