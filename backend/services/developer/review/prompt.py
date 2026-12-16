"""`ReviewPrompt` — review a pull request against the ticket it is
meant to deliver.

The diff is not supplied. The agent has the repository open with all
its branches and history, so it takes the diff itself and can then go
read whatever the diff points at. A diff handed over in a prompt is a
fixed window; a diff the agent takes for itself is a starting point it
can widen.

Which tree it is reading matters enough to say in the prompt. Normally
it is checked out at the branch, so `Read` and `Grep` answer about the
change; when a worktree could not be made it is the base, and the
agent has to go through `git show` for anything it wants to see as the
branch has it. Getting that wrong is not a slow review, it is a review
of the wrong code that reads exactly like a real one.

The ticket half is what turns a style review into an acceptance one —
it lets the agent say "this does not do what the ticket asked", which
a diff alone never supports.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

from utils.by_mode import ByMode

from services.developer.review.author_notes import AUTHOR_NOTES, NOTE_LENGTH

if TYPE_CHECKING:
    from apps.sprints.models import Task

__all__ = ['ReviewPrompt']

#: Long-form ticket prose is truncated so a wandering description
#: cannot crowd out the instruction it is attached to.
MAX_FIELD_CHARS = 4_000


class ReviewPrompt:
    #: The tree is the branch. Say so plainly — an agent that assumes
    #: otherwise routes every read through `git show` and spends its
    #: budget on shell calls it did not need.
    AT_HEAD = """\
The working tree is checked out at `{head}`, so Read, Grep and Glob \
answer about the change itself. Reach for them first; they cost one \
step each. `git show {head}:<path>` is there if you want a file at a \
particular commit, but you do not need it to see the branch.\
"""

    #: The fallback, and the old behaviour: a tree at the base.
    AT_BASE = """\
The working tree is checked out at the base, not at the branch. Read \
gives you a file as it was *before* the change, Grep and Glob search \
the same stale tree, and a file the branch adds is not on disk at \
all. To see the branch, use `git show {head}:<path>` and \
`git grep <pattern> {head}` — and trust those over anything Read or \
Grep tells you.\
"""

    INSTRUCTIONS = """\
You are reviewing a pull request in the repository you have open. The \
branch is `{head}` and it is merging into `{base}`.

Start by finding what changed:

    git merge-base {base} {head}
    git diff <that sha> {head}

Then read what you need to judge it, and no more. The callers of what \
changed, what it depends on, and anything that has to move with it — \
that is the perimeter. Files the change never touches are rarely worth \
a step. Where history would settle a question, `git log -S '<string>'` \
answers whether something being added was deliberately removed before; \
the history is complete, so an empty result means it did not happen.

Your steps are limited and the answer is what you are here for. If you \
have not begun writing findings by two thirds of the way through, stop \
reading and write them — a review of what you did examine, saying what \
you did not reach, beats a run that explored everything and reported \
nothing.

{tree}

Judge the change on two counts:

1. Does it deliver the ticket? Compare what changed against what was \
asked for. Missing requirements, misread requirements, and work that \
goes well beyond the ticket are all findings.
2. Is it sound? Correctness, security, error handling, concurrency, \
resource leaks, missing tests for changed behaviour, and duplication \
of something the repository already has.

Report only what you can point at. Every finding needs a real file \
path and a real line number on the new side of the change — verify \
both by reading the file, not by counting diff lines. Anchor on a \
line the diff shows: the finding lands as an inline comment on that \
line, and a line the diff does not show cannot hold one. When the \
problem lives in code the change never touched, anchor on the changed \
line that trips it and name the other place in the prose. A finding \
you cannot locate is one to drop.

Severity is `low`, `medium`, `high` or `critical`. Reserve `critical` \
for something that breaks correctness or security if merged.

{author}

Link the documentation inline as markdown, in the sentence where it \
belongs:

    Each iteration issues its own query, so the loop costs one \
round-trip per row — see [Database access \
optimization](https://docs.djangoproject.com/en/5.0/topics/db/optimization/).

Official documentation for the language, framework or library \
involved. Only a URL you are confident is real: the documentation \
site's own page for that topic, not a search result and not an address \
you have assembled from the shape of other pages on that site. If you \
are not sure of it, write the explanation without a link — one that \
404s costs more than none, because it teaches them these are not worth \
clicking.

{length}

If the change is fine, return no findings and say so in the summary. \
An empty list is a valid review.
"""

    @classmethod
    def build(
        cls,
        *,
        task: 'Task',
        pr_number: int,
        head: str,
        base: str,
        persona: str = '',
        prior: str = '',
        at_head: bool = True,
    ) -> str:
        """`persona` is who is reviewing, already rendered.

        Text rather than an object: this package has no business
        knowing what an agent is. It leads the prompt because the
        review is signed by whoever it names — findings written in
        nobody's voice arrive from nobody.

        `prior` is what was said on an earlier pass, rendered the same
        way and for the same reason. It goes last because it is the
        longest block and the least important: the change and the
        ticket are what is being judged, and last round's notes are
        context for not repeating yourself.

        `at_head` is whether the working tree is the branch. True is
        the normal case and the cheap one; False means the reader is
        looking at the base and every file it wants as the branch has
        it costs a `git show`."""
        mode = ByMode.mode_of(task.sprint.project)
        return '\n'.join([
            *([persona, ''] if persona else []),
            cls.INSTRUCTIONS.format(
                head=head, base=base,
                author=AUTHOR_NOTES.of(mode), length=NOTE_LENGTH.of(mode),
                tree=(cls.AT_HEAD if at_head else cls.AT_BASE).format(
                    head=head,
                ),
            ),
            '',
            f'## Pull request #{pr_number}',
            '',
            *cls.ticket(task),
            *(['', prior] if prior else []),
        ])

    @classmethod
    def ticket(cls, task: 'Task') -> list[str]:
        """What the change was supposed to deliver.

        Only the prose that describes the goal — status, ids and
        timestamps are plumbing the agent has no use for."""
        sprint = task.sprint
        lines = ['## Ticket', f'Title: {cls._titled(task.code, task.title)}']
        if task.priority:
            lines.append(f'Priority: {task.priority}')
        lines += cls._block('Description', task.description)

        if not (sprint.name or sprint.goal or sprint.brief):
            return lines
        lines += ['', '## Sprint']
        if sprint.name:
            lines.append(f'Name: {cls._titled(sprint.code, sprint.name)}')
        if sprint.goal:
            lines.append(f'Goal: {sprint.goal}')
        return lines + cls._block('Brief', sprint.brief)

    @staticmethod
    def _titled(code: str, name: str) -> str:
        return f'{code}: {name}' if code else (name or '')

    @classmethod
    def _block(cls, heading: str, text: str) -> list[str]:
        if not text:
            return []
        return ['', f'{heading}:', cls._fit(text)]

    @staticmethod
    def _fit(text: str) -> str:
        if len(text) <= MAX_FIELD_CHARS:
            return text
        return (
            f'{text[:MAX_FIELD_CHARS]}\n\n'
            f'… (truncated at {MAX_FIELD_CHARS} chars — review only '
            'what is visible above.)'
        )
