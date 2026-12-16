"""`SandboxGround` — a review, read from a container of its own.

The `ReviewGround` a review gets once sandboxes are in play. It
acquires the ticket's sandbox, stands its tree at the ref under
review, and hands back the agent inside it.

One sandbox per task is what makes this worth doing. A review of a
teammate's work joins the container that did the work: the commits are
already in that tree, so there is nothing to fetch and no credential
to need. A review of a human's pull request finds no container and
starts one, which clones the checkout and takes the branch from the
read-only mount — also without a credential, because the checkout was
refreshed by the worker before the clone.

Releasing is what ends a session, and the phase that does it is
*publishing*, not reading. `publish_review` is its own call, so a
container released at the end of the read would be gone before the
thread replies are written — and those replies would have had to find
the code somewhere else.

Here rather than beside `CodeReviewer` for the same reason
`SandboxRunner` is: it needs `SandboxService`, and `services/developer`
owns no models and must not import an app.
"""

from __future__ import annotations

import logging
from contextlib import contextmanager
from typing import TYPE_CHECKING, Any, Iterator

from services.developer.review import ReviewGround, ReviewStand

from apps.sandboxes.enums import OperationKind
from apps.sandboxes.services.sandbox_service import SandboxService

if TYPE_CHECKING:
    from apps.sprints.models import ProjectSession

    from apps.sandboxes.services.subject import Subject

logger = logging.getLogger(__name__)

__all__ = ['SandboxGround']


class SandboxGround(ReviewGround):
    #: The container clones once and then holds a tree of its own, so
    #: the checkout only has to hold still for that clone. This is
    #: what lets a review stop holding the lock for its whole length.
    needs_checkout = False

    def __init__(
        self,
        *,
        subject: 'Subject',
        ref_id: str = '',
        kind: str = OperationKind.REVIEW,
        service: SandboxService | None = None,
        on_progress: Any = None,
        shared_by: 'ProjectSession | None' = None,
    ) -> None:
        self._subject = subject
        # The chat working the change, whose container, while it is up, the review reads in as a session of its own
        # (`SandboxService.share`): the chat's tree is already on the change's branch, so it is read as it stands and
        # never moved.
        self._shared_by = shared_by
        self._shared = False
        self._ref_id = ref_id
        # Which phase this stand is for. Reading keeps the container
        # for the publish that follows; publishing is what ends the
        # session and discards it.
        self._kind = kind
        self._service = service or SandboxService()
        self._on_progress = on_progress
        self._held: tuple[Any, Any] | None = None

    @contextmanager
    def at(self, ref: str) -> Iterator[ReviewStand]:
        """The container, standing at `ref`.

        Acquired once and kept. A review reads the change, may write a
        standstill note and may answer a thread — three blocks, and
        three separate acquisitions would be three containers, each
        cloning the same repository again. `close` is what ends it.
        """
        box = self._box()
        yield ReviewStand(
            agent=box.agent, cwd=box.cwd, at_ref=True if self._shared else self._stand(box, ref),
        )

    def close(self) -> None:
        """Release the lease, which for the phase that ends a session
        is what discards the container. Safe to call twice."""
        if self._held is None:
            return
        operation, box = self._held
        self._held = None
        self._service.release(operation, box=box)

    def _box(self) -> Any:
        if self._held is None and self._shared_by is not None:
            self._held = self._service.share(self._shared_by, kind=self._kind, ref_id=self._ref_id)
            self._shared = self._held is not None
        if self._held is None:
            self._held = self._service.acquire(
                subject=self._subject,
                kind=self._kind,
                ref_id=self._ref_id,
                on_progress=self._on_progress,
            )
        return self._held[1]

    @staticmethod
    def _stand(box: Any, ref: str) -> bool:
        """Put the tree on `ref`, and say whether it got there.

        A ref the container does not have is a real outcome rather
        than a failure: the review still runs, from wherever the tree
        is, and the prompt is told so. Findings about code the change
        never touched are worse than a review that says what it could
        not see.
        """
        try:
            box.checkout(ref)
        except Exception as exc:
            logger.warning(
                'sandbox review: could not stand at %s — %s', ref, exc,
            )
            return False
        return True
