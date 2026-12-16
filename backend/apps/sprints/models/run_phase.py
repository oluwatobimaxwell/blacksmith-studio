"""`RunPhase` — where a run has got to, in the few words a drawing can
show.

Coarse on purpose. The trail beside it carries every file the agent
opens; this carries the four answers a route diagram can render, and
the difference between them is the difference between a log and a
map.

Emitted by the implementer as structured events rather than read back
out of its log lines. The lines are written for a person and get
rewritten whenever somebody improves them, and a diagram that moved
because a sentence was reworded would be a diagram nobody could trust.

On the model, which stores it, rather than in the developer service,
which produces it: a models module importing that package would pull
the whole service in behind it.
"""

from __future__ import annotations

__all__ = ['RunPhase']


class RunPhase:
    #: A container coming up and a tree being cloned. The stretch with
    #: nothing to show, and the one most often mistaken for a run that
    #: never started.
    PREPARING = 'preparing'
    #: The agent is reading and changing the code.
    WRITING = 'writing'
    #: The change is being committed and pushed.
    LANDING = 'landing'
    #: The pull request is being opened.
    OPENING_PR = 'opening_pr'
    #: A chat session between replies, waiting for the developer.
    READY = 'ready'

    #: In the order they happen, which is the order a reader expects
    #: and the order the choices are stored in.
    ORDER = (PREPARING, WRITING, LANDING, OPENING_PR, READY)

    #: `(value, label)` for a model field. Built rather than typed
    #: twice: a label that drifted from its value is a diagram
    #: labelled wrong.
    CHOICES = tuple(
        (value, value.replace('_', ' ').capitalize()) for value in ORDER
    )

    @classmethod
    def known(cls, value: str) -> str:
        """The phase, or '' for one this build does not recognise.

        A newer producer must not write a value the drawing cannot
        read: an unknown phase leaves the route where it was, which is
        wrong by one step rather than wrong in a way nobody can
        explain.
        """
        text = str(value or '').strip()
        return text if text in cls.ORDER else ''
