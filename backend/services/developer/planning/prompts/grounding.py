"""What reading the repository is for.

The only block here that did not exist somewhere already, and the one
the whole package turns on. Sprint planning moved into a checkout so
the plan would be grounded in real code — and the ticket rules it
inherits say, in as many words, that a brief never describes the
implementation. Both are right, and this block is where they are
reconciled.

The proto­type it was written against read nine files across two
workspaces and wrote three tickets naming none of them, so the
separation holds under a prompt that has just told the agent to go and
read code.
"""

from __future__ import annotations

__all__ = ['GroundingBlock']


class GroundingBlock:
    TEXT = (
        'READING THE REPOSITORY\n'
        '\n'
        'Read it before you plan anything. What you find decides three '
        'things and nothing else: what already exists, so you do not '
        'plan it twice; how large each piece actually is; and what has '
        'to come before what.\n'
        '\n'
        'It does not decide what the tickets say. A ticket naming a '
        'file, a function, a library or an endpoint has failed — the '
        'engineer picking it up will read the code themselves, and '
        'your job is to tell them what the user needs, not how to '
        'build it.\n'
        '\n'
        'Explore first, write second. When you start writing tickets, '
        'stop reading.'
    )

    def render(self) -> str:
        return self.TEXT
