"""`VisibleTrailText` — what a turn's steps showed in the chat, as words."""

from __future__ import annotations

import re

from apps.sprints.services.task_work.asked_question import AskedQuestion
from apps.sprints.services.task_work.given_answer import GivenAnswer
from apps.sprints.services.task_work.presented_plan import PresentedPlan

__all__ = ['VisibleTrailText']

#: What a skill hands the agent as it loads, which older runs kept as if the agent had said it. The chat leaves it out.
SKILL_TEXT = re.compile(r'^\s*Base directory for this skill:')
#: Where a turn was stopped, drawn as a mark of its own rather than as words.
INTERRUPTED = re.compile(r'^\s*\[Request interrupted by user(?: for tool use)?\]\s*$')


class VisibleTrailText:
    """The chat's own rules: a reply as said, a question with its options, a plan, an answer with its notes; a skill's
    instructions, the interrupt mark and every tool step left out. One step's words per paragraph, in order."""

    @classmethod
    def of(cls, steps: list[dict]) -> str:
        return '\n'.join(words for words in map(cls._words, steps) if words)

    @staticmethod
    def _words(step: dict) -> str:
        from services.developer.progress.trail import ANSWER, ASK, PLAN, SAID

        line, kind = str(step.get('line') or ''), step.get('kind')
        if kind == SAID:
            return '' if SKILL_TEXT.match(line) or INTERRUPTED.match(line) else line.strip()
        readers = {ASK: AskedQuestion.words, PLAN: PresentedPlan.plan, ANSWER: GivenAnswer.words}
        return readers[kind](line) if kind in readers else ''
