"""What can go wrong with a container, as one exception."""

from __future__ import annotations

__all__ = ['AtCapacity', 'ContainerError', 'NotYet', 'RepoAccessRefused', 'RepoNotReady']


class ContainerError(Exception):
    """A container could not be created, reached, or removed.

    One class rather than a hierarchy: every caller does the same
    thing with it, which is to report that the run could not start.
    The message carries which of the three it was.
    """


class NotYet(ContainerError):
    """A refusal that is not a fault: nothing is broken, and the right
    response is to wait and ask again rather than to fail the work. A
    caller matching on a message would be reading prose to make that
    decision."""

    #: What whoever is watching is told while it waits.
    WAITING = 'This will start again in a moment.'


class AtCapacity(NotYet):
    """The node will not take another sandbox right now."""

    WAITING = 'All machines are busy right now. This starts as soon as one is free, usually within a few minutes.'


class RepoNotReady(NotYet):
    """GitHub refused a read that its API, asked with the same token, allows:
    a token it has only just minted, which git has not caught up with."""

    #: What the git gate tells git in that case, and so what git prints.
    GATE_SAYS = "GitHub is still catching up with this run's access to the repository. Ask again in a moment."

    WAITING = 'GitHub is still catching up with access to the repository. This will start again in a moment.'


class RepoAccessRefused(ContainerError):
    """GitHub would not let the sandbox read or write the repository.

    Its own class because it is the one failure its owner can fix, and
    they should be told how: git's own output names internal URLs and is
    never shown. The git gate asks GitHub again before passing a refusal
    on, and passes it on only when GitHub's API refuses too, so one that
    arrives here is not a token GitHub had only just made.
    """

    #: What git prints when GitHub turns it away. A private repository it
    #: may not see reads as "not found".
    SIGNS = ('repository not found', 'authentication failed', 'could not read username', 'returned error: 403')

    ADVICE = (
        "GitHub would not let us reach this project's repository. Check that the "
        'Blacksmith GitHub app still has access to it, or reconnect GitHub in the '
        "project's settings, then try again."
    )

    @classmethod
    def or_error(cls, output: str, message: str) -> ContainerError:
        """`RepoNotReady` when the gate said GitHub is catching up, this when
        `output` says GitHub refused, and a plain `ContainerError` otherwise."""
        lowered = (output or '').lower()
        if RepoNotReady.GATE_SAYS.lower() in lowered:
            return RepoNotReady(message)
        return (cls if any(sign in lowered for sign in cls.SIGNS) else ContainerError)(message)
