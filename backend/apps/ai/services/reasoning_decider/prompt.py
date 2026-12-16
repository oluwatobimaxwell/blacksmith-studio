"""What the quick model is asked, in `LLMReasoningDecider`."""

from __future__ import annotations

__all__ = ['REASONING_DECIDER_SYSTEM', 'THINK', 'QUICK']

THINK = 'THINK'
QUICK = 'QUICK'

REASONING_DECIDER_SYSTEM = (
    'You decide whether a teammate should think carefully before replying to '
    'a message in a work chat. '
    f'Answer {THINK} when a good reply needs reasoning: a technical question, '
    'a trade-off, a design or debugging problem, a precise fact (versions, '
    'numbers, defaults), a review of their work, or anything where a quick '
    'answer could be wrong. '
    f'Answer {QUICK} for greetings, thanks, acknowledgements, status updates, '
    'scheduling, and simple questions about plans. '
    f'When unsure, answer {THINK}. Reply with one word: {THINK} or {QUICK}.'
)
