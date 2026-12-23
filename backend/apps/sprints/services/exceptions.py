"""Service-layer exceptions. Imported by views, agent tools, and tests.

Kept in their own module so importers don't have to pull the full
service classes (and their deps) at module-load time.
"""

from utils.refusal import Refusal


class SprintAccessDenied(PermissionError):
    """Caller is not allowed to read or mutate this sprint."""


class SprintTransitionError(Refusal, RuntimeError):
    """Tried to drive a sprint through an illegal status transition
    (e.g. completing a planned sprint, or updating an archived one)."""


class SprintStudioError(Refusal, RuntimeError):
    """A change the studio refuses, in a sentence the team can act on."""


class TaskMutationError(Refusal, RuntimeError):
    """Tried to mutate a task in a way the service won't allow —
    typically a status change on a non-active sprint without
    `force=True`, or deleting a task that's already past `todo`."""

    #: The HTTP status a view answers with.
    STATUS = 400

    def detail(self) -> dict[str, str]:
        """The 400 body a view answers with."""
        return {'detail': self.said}
