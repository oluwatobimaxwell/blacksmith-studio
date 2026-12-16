"""`StandstillNote` — what Lars says when asked to re-read a branch
that has not moved.

Without this the apprentice presses "request a review", the worker
finds the head is the commit it already read, logs a line and
returns. Nothing reaches the person who pressed the button: no
comment, no email, nothing on the board. They are now waiting for a
review that will never arrive, and the only record of the decision is
in a log they cannot see.

Written by the agent rather than canned, because it is a coaching
moment and not an error code. Asking for another pass without pushing
anything is a real habit worth naming — it usually means they have
read the notes and want reassurance, or have fixed the code and not
pushed it, and those need different answers. Lars knows what he asked
for last round, so he is the one to give it.

Falls back to a plain sentence when the agent will not answer. A
reviewer that goes quiet because a model is down reproduces the exact
silence this exists to fix.
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

from pydantic import BaseModel

__all__ = ['NoteResponse', 'StandstillNote']

logger = logging.getLogger(__name__)


class NoteResponse(BaseModel):
    """Two to four sentences, first person, no greeting or sign-off."""

    message: str


GUIDANCE = """\
The author has just asked you to review their pull request again. \
You have not re-read it, because the branch is still on the exact \
commit you reviewed last time — not one line has changed since you \
left your notes.

Write them a short reply saying so. Do not read the code; you already \
have, and nothing about it is different.

What the reply has to do:
- Say plainly that nothing has changed since your last pass, so there \
is nothing new to read.
- Name the habit, once, without lecturing. Asking for a second opinion \
on unchanged code is not a neutral act: it puts a job on someone \
else's queue for a result that cannot be different. On a real team \
that is how people quietly lose credibility with their reviewer, and \
they should hear it from you now rather than later from someone less \
generous.
- Tell them the concrete next step: push the commits that address the \
notes, then ask again. If they believe a note is wrong, say so on the \
pull request and argue it — that is a legitimate move and a better one \
than re-requesting in silence.

Do not:
- Do not apologise, and do not soften it into meaninglessness.
- Do not be sarcastic or make them feel stupid. This is a normal thing \
to get wrong once.
- Do not restate your previous findings in full. They can read them; \
refer to them.
- Do not use headings, bullet lists or bold. Plain sentences.
"""

FALLBACK = (
    'I have not re-read this one. The branch is still on the commit I '
    'reviewed last time, so there is nothing new for me to look at and '
    'a second pass would return exactly what the first did.\n\n'
    'Push the changes that address my notes and ask me again, and I '
    'will read it properly. If you think a note is wrong, say so on the '
    'pull request and we will settle it there.'
)


class StandstillNote:
    def __init__(
        self, agent, *, cwd: Path, persona: str = '', spend=None,
    ) -> None:
        self._agent = agent
        self._cwd = cwd
        self._persona = persona
        self._spend = spend

    def compose(
        self, *, pr_title: str, head_sha: str, prior_round,
    ) -> str:
        """Lars's reply, or the canned one if the agent will not
        answer. Never raises — the whole point is that something
        reaches the apprentice."""
        try:
            answer = self._agent.ask_json(
                cwd=self._cwd,
                prompt=self.prompt(
                    persona=self._persona,
                    pr_title=pr_title,
                    head_sha=head_sha,
                    prior_round=prior_round,
                ),
                schema=NoteResponse.model_json_schema(),
                **(self._spend.kwargs if self._spend else {}),
            )
            message = self._message(answer)
        except Exception:
            logger.exception('review: standstill note failed')
            return FALLBACK

        if not message:
            logger.warning(
                'review: standstill note empty for %s — using the '
                'canned reply', head_sha[:7],
            )
            return FALLBACK
        return message

    # ── pure ───────────────────────────────────────────────────────

    @staticmethod
    def _message(answer: Any) -> str:
        if not isinstance(answer, dict):
            return ''
        return str(answer.get('message') or '').strip()

    @staticmethod
    def prompt(
        *, persona: str, pr_title: str, head_sha: str, prior_round,
    ) -> str:
        lines = [
            *([persona, ''] if persona else []),
            GUIDANCE,
            '',
            '## The pull request',
            f'Title: {pr_title}',
            f'Head commit: {head_sha[:7]} — unchanged since your review.',
            '',
            '## Your last round on this exact commit',
            f'Verdict: {getattr(prior_round, "result", "") or "unknown"}',
            f'Findings you left: {getattr(prior_round, "findings_total", 0)}',
        ]
        summary = (getattr(prior_round, 'summary_text', '') or '').strip()
        if summary:
            lines += ['', 'Your summary was:', f'> {summary}']
        return '\n'.join(lines)
