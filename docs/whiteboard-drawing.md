# Whiteboard drawing: Claude's standard

The agent's whiteboards should read as clearly as Claude's. What Claude's board does is in `docs/claude-whiteboard-study.md`; this was the plan while the board was Excalidraw. Its grid placement lives on in our own board; the rest gave way to `docs/whiteboard-canvas.md`.

## Decisions

- **The agent places, the grid does the sums.** The agent gives each element a `row` and `col`; we turn cells into positions. ELK lays out a batch only when it gives no cells.
- **Rules carry most of the quality.** The `write-artifact` skill gives the agent Claude's rules on meaning: a title and summary first, few words a box, colour with one meaning each and a key, notes saying why, labelled arrows.
- **Nothing people drew moves.** A placed batch moves only what it grows over, as edits do now.

## The grid (built)

- A batch places all its elements by cells or none. Arrows and groups take no cell. A note with `about` takes no cell and goes beside what it remarks on. The server refuses a batch that mixes them, a cell given with `x` and `y`, half a cell, or a cell past 39.
- Every cell is as large as the batch's largest box. Boxes are centred in their cells, so what an arrow joins in a row or a column lines up and the arrow runs straight. Text sits at its cell's left.
- Room between cells is 64, or 144 where a labelled arrow crosses, plus room for both edges where two groups meet.
- A group wraps its members' cells: 56 on top for its name, 40 on the other sides.
- Cell (0, 0) starts beside what the batch joins, along the flow, or beside the board when it joins nothing. On an empty board it is the origin.
- Arrows leave and meet by the sides that face each other, spread where several share a side.

Code: `frontend/packages/whiteboard/src/edits/grid-places.ts`, used by `placed-elements.ts`. Checks: `backend/apps/projects/artifacts/types/canvas/canvas_edits.py`.

## Next

1. **The look.** Solid pastel fills by kind, no outline, dark words, rounded corners, in kit colours. A database as a cylinder made of an ellipse and a rectangle grouped together.
2. **A bold name over a detail line.** Excalidraw has no bold inside a text, so a box's name and detail would be two texts grouped with it. Decide before building whether that is good enough, or whether this is the point to draw our own canvas.
3. **Checks the agent hears about.** After a write, list overlaps, arrows crossing boxes and words cut off in what `view_whiteboard` returns, so the agent fixes them.
4. **A reference set.** Five boards (an auth flow, an architecture, a timeline, a retro, a decision tree), drawn in both themes and compared with Claude's after each change.

## Out of scope

Pages, live cursors, stickers, embeds, tables and drawings from Claude's board. Each is its own decision.
