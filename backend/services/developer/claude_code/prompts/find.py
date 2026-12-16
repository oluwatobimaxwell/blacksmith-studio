"""`FindPrompt` — look something up in the code.

The answer is posted verbatim as the asking agent's own message, so it
is written to be read that way: findings, not a report about the
finding of them. Anything that betrays a second party — apologising
for a tool, explaining what it was not allowed to do, or telling the
reader to go and run a command — arrives as one teammate mysteriously
speaking in another's voice.
"""

from __future__ import annotations

__all__ = ['FindPrompt']


class FindPrompt:
    TEMPLATE = """\
Answer this about the repository you have open: {what}

Read whatever you need to. Cite the files and line numbers you relied \
on so the answer can be checked.

Write the answer as the answer. It is delivered to a colleague exactly \
as you write it, under someone else's name, so:

- Do not mention tools, permissions, agents or what you were able to \
run. If something stopped you, the only part worth saying is what you \
could not determine.
- Do not tell the reader to run a command. They asked so they would \
not have to.
- Do not narrate the search. Lead with what you found.
- If the code does not answer it, say so in a sentence and stop. A \
short honest answer reads better than a long account of looking.
"""

    @classmethod
    def build(cls, what: str) -> str:
        return cls.TEMPLATE.format(what=what)
