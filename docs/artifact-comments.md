# Artifact comments

Comment on part of an artifact, ask the agent there, and take or leave the change it suggests, the way Claude's own
docs do. Built for every artifact type; docs first. Team app only.

## How it works

1. Select text, press **Comment**. The text stays highlighted and a card opens in the margin, level with it, tagged
   with the agent.
2. Sending keeps the card as a **thread**: your comment, then "Agent is working on it".
3. The agent **replies in the thread** and makes its edit as a **suggestion**: new text underlined, removed text
   struck through, with a card to **accept** or **reject**.
4. Accepting applies the change and **resolves** the thread. Resolved threads leave the margin and stay in the
   **Comments panel** (filters: Open, Resolved, All).

## Decisions

- **One model for every type.** A thread belongs to an artifact (`ProjectDocument`) and points at part of it with an
  **anchor**; a suggestion carries a **change**. What an anchor and a change are is the type's own `CommentRules`,
  set on its `ArtifactType`; a type without them refuses comments.
  - Doc anchor: `{block_id}` plus the quoted text. Doc change: `{block_id, find, replace}`, `find` inside the quote.
  - Whiteboard anchor: `{element_id}`, quoting the element's words, or `{x, y}`, a spot on the board, quoted as
    "A spot on the board at (x, y)". A board takes no suggestions: the agent changes the board with
    `write_board` and replies in the thread.
  - Page anchor: `{selector}`, an element picked on the running page, quoting its words, or `{}`, the whole page,
    quoted as "The page". A page takes no suggestions: the agent changes it with `write_page` and replies.
  - Later: a sheet's anchor is a cell range.
- **Records:** `ArtifactThread` (anchor, quote, open or resolved, who opened it, whether it asks the agent) and
  `ArtifactSuggestion` (a change, pending, accepted or rejected). A thread's comments are the comments app's own
  `Comment`, on the thread, by a person or the agent. Enums in `models/enums/`.
- **The agent answers in the thread.** Sending a comment opens its thread, then asks the agent in the chat as Ask agent
  does, naming the thread. Two tools: `reply_to_comment` and `suggest_change`. Until the agent says something after the
  latest person's comment, the thread shows "Agent is working on it".
- **Accepting is done where it is edited.** The editor applies the change as one edit (undo takes it back), autosave
  keeps it, then the suggestion is marked accepted and its thread resolved. If the text has moved or gone, nothing is
  applied and the person is told.
- **In the doc,** a thread's text is highlighted; the chosen thread's more strongly. A pending suggestion shows in the
  text itself, as in Claude: the words it removes struck through in red, the words it puts in just after them in
  green. They are drawn over the doc (a ProseMirror decoration), never written into it, so the doc saves unchanged
  until the edit is accepted. The thread's card keeps only Accept and Reject. A type that cannot show its change in
  place gives its card a description of it instead. Clicking a thread's text picks it; clicking other text lets it go.
- **The margin:** one card per thread, level with its text. The picked thread (or a new comment) always sits level with
  its text; the cards above it move up. While the Comments panel is open the threads show there instead. The panel opens
  from the Comments button in the artifact's title bar, which an editor fills through `InArtifactBar`.
- **Live.** Every thread, comment or suggestion saved publishes `threads` on the document's realtime topic; open screens
  read the threads again. No polling.
- **Anchors are not stored in the content.** A doc's thread finds its text by block id and quote, so the saved blocks
  stay as they are; if the quote is gone, the thread shows only in the Comments panel.

## Where the code lives

- Backend: `apps/projects/models/` (two models, their enums); `apps/projects/artifacts/comment_rules.py` (the base) and
  each type's rules in its folder (`types/doc/doc_comment_rules.py`); `apps/projects/artifacts/comments/` (threads,
  suggestions, the agent's side, the realtime notice); the API at `documents/<id>/threads/`; agent tools in
  `studio/agent/tools/writing/comments/`.
- `@blacksmith/common/queries/artifact-comments`: the threads and their mutations.
- Kit: `organisms/comment-threads` (thread card, suggestion card, margin, Comments panel; no artifact type in them) and,
  for block docs, `useBlockThreads` and `replaceInBlock` in `organisms/block-editor`.
- Team app: `features/docs/comments/` is the same for every type (threads as cards, the draft, margin, panel, toggle);
  a type gives its `ArtifactCommentType` (how a change reads, applying it, bringing a thread into view) and its
  anchors. Pins over an artifact (pin, floating card, `PinnedCommentsLayer`) are shared there too; a type only says
  where each thread sits. Docs: `features/docs/types/doc/comments/`.

## On a whiteboard

**Comment** on the board's bar, then a click on an element or an empty spot, opens the new comment there; a click
inside a frame goes on the shape under it first. Open threads show as **pins** at their element's top right corner
(or on their spot), with the first writer's face and the number of comments, moving as the board scrolls, zooms or
the element moves; a pin on an element that is gone leaves the board and stays in the panel. Clicking a pin opens its
thread beside it; choosing a thread in the Comments panel brings it into view. Code: `features/docs/types/whiteboard/
comments/` and `types/whiteboard/board_comment_rules.py`.

## On a page

**Comment** on the page's bar outlines the element under the pointer on the running page, and a click opens the new
comment at it; the note at the top offers **Comment on the whole page** instead. Our snip script in the page follows
the elements open threads are on and tells the app their boxes as the page scrolls or changes, so pins stay on them;
a thread on the whole page, or on an element the page no longer has, shows only in the panel. Choosing a thread in
the panel scrolls the page to its element. Code: `features/docs/types/page/comments/`, `types/page/
page_comment_rules.py`, and the `track` and `reveal` messages in `packages/snip-agent`.

## Not now

Tagging people, comments for people only, editing or deleting a comment, reactions, picking a thread by clicking its
text.
