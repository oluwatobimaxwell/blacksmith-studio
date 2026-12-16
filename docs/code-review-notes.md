# Code review notes

**Status:** building · **Builds on:** `docs/design-review.md` (design notes: the same shape, kept on the ticket)

Anyone on a ticket can leave review comments on the lines of its change, the way a GitHub review works. Each comment is
kept on the ticket, shown under its lines and in a list, until it is fixed. The ticket's owner passes comments to the
teammate in the chat, by dragging them in or picking them, and the teammate fixes them and marks each one addressed.

## Decisions

- **Anyone who can see the ticket comments.** A member of the project, owner or not. Today a line comment goes straight
  into the owner's chat, so only the owner could leave one.
- **The owner keeps both ways.** On picked lines the owner can **Comment** (kept, like everyone's), **Send to the
  teammate** now, or **Add to message**. Everyone else has **Comment** only.
- **A comment is anchored to its lines as they were.** File path, first and last line, the side of the diff (new or
  old), and the lines' text. When those lines no longer read the same in the change, it is *outdated*: it leaves the
  diff and stays in the list, with the lines it was left on.
- **Shown in two places.** As a thread under its last line in the Changes page's diff, and in the side panel's
  **Review** tab, grouped by what they need, as design notes are.
- **States as design notes have.** Open until fixed. The teammate marks a comment *addressed* when it pushes the fix;
  the comment's author, the ticket's owner or whoever manages the project resolves it or opens it again. Resolved
  comments fold away but stay.
- **To the teammate, through the chat.** The owner drags comments from the list onto the chat, or picks them and sends
  them, the way design notes go. The message starts the `code-notes` skill and quotes each comment by its ref; the
  teammate can also read the open ones with `read_code_notes` and mark them with `mark_code_note`.
- **Live.** A comment written or moved updates every open studio on the ticket (`code_review` on the ticket's live
  channel).
- **Tickets and project sessions alike,** as design notes are.

## Data

`CodeNote`: the ticket or the project session; `path`, `start_line`, `end_line`, `side` (`new` or `old`),
`quote` (the lines' text); `text`; `author`; `state` (`open`, `addressed`, `resolved`), `moved_by`,
`moved_at`.

## API

On a ticket (`/api/tasks/<id>/`) and a project session (`/api/project-sessions/<id>/`):

- `GET code-review/`: the notes, each with whether the reader may move it.
- `POST code-review/notes/`: a new note on picked lines.
- `POST code-review/notes/<note_id>/state/`: open or resolve it.

The teammate's tools: `read_code_notes` and `mark_code_note` (`addressed` or `resolved`).

## Not in this

- Replies under a comment (a thread of more than one).
- Posting the comments to GitHub's pull request review.
- Comments on a file that is not part of the change.
