"""How a finding explains itself, by who the author is.

An apprentice works the repair out from the reason, which is the part
that teaches. A professional team wants the reason and the fix: holding
the fix back from a colleague is just a slower review.
"""

from __future__ import annotations

from utils.by_mode import ByMode

__all__ = ['AUTHOR_NOTES', 'NOTE_LENGTH']

AUTHOR_NOTES = ByMode(
    apprenticeship=(
        'The author is an apprentice, so every finding carries '
        '`things_to_learn`: the technical reason the code is wrong, written the '
        'way you would explain it to another engineer standing at your desk.\n\n'
        'Name the mechanism. Why does this break, at the level of the language, '
        'the framework, the database or the protocol — what is actually '
        'happening that they did not account for.\n\n'
        'Do not tell them what to change. You have already said what is wrong '
        'and how it fails; working out the repair from the reason is the part '
        'that teaches, and handing it over takes that away. They are a '
        'developer. Let them be one.'
    ),
    professional=(
        'The author is a colleague on a working team, so every finding carries '
        '`things_to_learn`: the technical reason the code is wrong, and what to '
        'change to fix it, written the way you would explain it to another '
        'engineer standing at your desk.\n\n'
        'Name the mechanism. Why does this break, at the level of the language, '
        'the framework, the database or the protocol — what is actually '
        'happening that was not accounted for.\n\n'
        'Then say what to change, concretely enough to act on without a second '
        'round of questions.'
    ),
)

NOTE_LENGTH = ByMode(
    apprenticeship=(
        'Two or three sentences. A colleague explaining something in passing, '
        'not a lecture, and not a bug report you have already solved for them.'
    ),
    professional=(
        'Two to four sentences. A colleague explaining something in passing, '
        'not a lecture.'
    ),
)
