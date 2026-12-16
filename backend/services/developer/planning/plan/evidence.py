"""What the plan was built on.

The one part of the answer that names files, and the one part that
never reaches a ticket. A plan that read the repository and a plan
that only sounds like it did are indistinguishable from the outside;
this is the difference, written down.

It goes to the log and to whoever reviews the sprint. On a ticket it
would be exactly the implementation leak the ticket rules forbid.
"""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict

__all__ = ['Evidence']


class Evidence(BaseModel):
    model_config = ConfigDict(extra='ignore', frozen=True)

    #: Repository-relative, as the agent read it.
    path: str
    #: One line. Not what the file contains — what it decided.
    why: str
