"""`Needs` — what any studio tool may need in place. A capability with a need of its own declares it in its folder (the
infrastructure capability's somewhere to deploy), and each capability's folder says what its tools need by default
(`NEEDS` in its `__init__`)."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base.need.need import Need
from studio.agent.tools.base.need.scope import Scope

__all__ = ['Needs']


class Needs:
    #: A project is open in the chat.
    PROJECT: ClassVar[Need] = Need(
        check=Scope.has_project,
        reason='no_project',
        refusal='No project is open in this chat. Ask the person to open the project first.',
    )
    #: The chat is about a ticket.
    TICKET: ClassVar[Need] = Need(
        check=Scope.has_ticket,
        reason='not_a_ticket',
        refusal="This tool works in a ticket's chat, and this chat is not about a ticket.",
    )
    #: The chat is about a ticket or is a studio chat: something with a branch, a checklist and reviews of its own.
    SUBJECT: ClassVar[Need] = Need(
        check=Scope.has_subject,
        reason='no_subject',
        refusal="This tool works in a ticket's chat or a studio chat, and this chat is neither.",
    )
    #: The project has a GitHub repository connected.
    REPOSITORY: ClassVar[Need] = Need(
        check=Scope.has_repository,
        reason='no_repository',
        refusal='This project has no GitHub repository connected yet. Say so, and point the person to its settings.',
    )
    #: The ticket has a pull request.
    PULL_REQUEST: ClassVar[Need] = Need(
        check=Scope.has_pull_request,
        reason='no_pull_request',
        refusal="This ticket has no pull request yet. Say so, and offer to open one when the work is pushed.",
    )

