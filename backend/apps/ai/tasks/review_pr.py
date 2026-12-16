"""Review the pull request a task produced, as Lars.

Routed to the `codebase` queue: the review reads the repository, and
making it current writes to `/workspace`, which is only writable on
the codebase-explorer container.

Lars is not decoration. The review lands under his name in the task
thread and on GitHub, and an apprentice who has been talking to him
all sprint should recognise the person writing it. His persona is
rendered here and handed over as text — `services.developer` reviews
code and has no business knowing what an agent is.

The banner is this task's job rather than the reviewer's, because it
has to be true for the whole run and cleared however the run ends —
including the endings the reviewer handles by returning rather than
raising.

A project has one checkout and one pass at a time in it, so a second
review waits. It waits as a retry rather than a blocked worker: there
are two slots on this queue, and one spent sleeping is one not spent
on another project. The apprentice sees `queued` throughout, because
the claim is held across the retries — dropping it would flicker the
banner and let a duplicate slip in behind.
"""

from __future__ import annotations

import logging
from contextlib import suppress

from celery import shared_task
from celery.exceptions import MaxRetriesExceededError

logger = logging.getLogger(__name__)

#: How long to wait for the checkout before asking again. A review
#: takes minutes, so polling faster only burns worker slots.
RETRY_DELAY_SECONDS = 90

#: Roughly half an hour of waiting. Past that the holder is stuck
#: rather than slow, and a queued banner that never resolves is worse
#: than an honest failure.
MAX_RETRIES = 20


@shared_task(
    bind=True,
    name='ai.task_pr_review.run',
    queue='codebase',
    max_retries=MAX_RETRIES,
    default_retry_delay=RETRY_DELAY_SECONDS,
)
def run_task_pr_review(self, *, task_id: str, publish: bool = True) -> dict:
    """Read the change, judge it against the ticket, and post it.

    `publish=False` returns the findings without them reaching the
    author — for trying a prompt change against a real pull request
    without spending someone's attention on the result. Nothing in the
    review path writes until `publish_review`, so the dry run is dry
    all the way down: no round, no comment, no mail, no banner.
    """
    from apps.github.services.code_review import ReviewTarget
    from services.developer import ProjectSandboxDev

    from apps.ai.team_duties import TeamDuties
    from apps.ai.agent_registry import agent_registry

    task = ReviewTarget.for_task(task_id)
    if task is None:
        return {'ok': False, 'reason': 'no_task_with_pull_request'}

    developer = ProjectSandboxDev(task.sprint.project)
    persona = agent_registry.get(TeamDuties.reviewer_slug()).persona.to_review_header()
    if not publish:
        return _dry_run(developer, task, persona)

    # A retry is this same pass waking up, still holding the claim it
    # took the first time round. Saying so is what stops it being
    # turned away by its own entry.
    reviewing = _Reviewing(task, resuming=_is_retry(self))
    result = reviewing.run(developer, persona)
    if reviewing.waiting:
        # The claim and the banner stay up across this — the pull
        # request is queued, not abandoned, and the apprentice is
        # being told so.
        try:
            raise self.retry(countdown=RETRY_DELAY_SECONDS)
        except MaxRetriesExceededError:
            # Half an hour of waiting means the holder is stuck rather
            # than slow. Take the banner down: a queued banner that
            # never resolves is worse than an honest failure.
            reviewing.stop_waiting()
            result = {'ok': False, 'reason': 'checkout_never_freed',
                      'published': False}
    return result


def _is_retry(task) -> bool:
    """Whether this execution is a retry of one that waited.

    Read defensively: a task called straight through, as the tests do,
    has a request context without a count on it."""
    return bool(getattr(task.request, 'retries', 0) or 0)


class _Reviewing:
    """One pass, with the banner held up around it.

    A class because the pairing is the whole point: whoever raises the
    banner has to be the one that lowers it, and the two calls have to
    share the identifiers. Splitting them across two functions is how
    a banner gets left on somebody's screen until they reload.
    """

    def __init__(self, task, *, resuming: bool = False) -> None:
        from services.developer.review.delivery import (
            ReviewBroadcast, ReviewPresence, ReviewProgress,
        )

        #: Set when the checkout was busy. The caller turns it into a
        #: Celery retry, and the `finally` reads it to know the claim
        #: is being kept rather than released.
        self.waiting = False
        #: Woken from a retry, holding a claim we already own.
        self._resuming = resuming
        self._task = task
        self._project_id = str(task.sprint.project_id)
        self._number = int(task.github_pr_number)
        self._presence = ReviewPresence()
        self._broadcast = ReviewBroadcast(project_id=self._project_id)
        #: Every step of the read, kept and broadcast. The banner says
        #: a review is running; this is what lets a reader see that it
        #: is, rather than take our word for it.
        self._progress = ReviewProgress(
            project_id=self._project_id,
            pr_number=self._number,
            task_id=task.id,
        )

    def _publish_ground(self):
        """The phase that ends a review session, so closing it is
        what takes the container away."""
        from django.conf import settings

        if not settings.AGENT_SANDBOXES_ENABLED:
            return None

        from apps.sandboxes.enums import OperationKind

        return self._ground(OperationKind.PUBLISH)

    def _ground(self, kind: str = ''):
        """Where this review reads from.

        A container of its own when sandboxes are on, and a worktree
        beside the checkout otherwise — which is what production still
        does until a launcher holds the Docker socket.

        For a teammate's ticket this is the *same* container the work
        was done in: one sandbox per task, so the commits are already
        in that tree and there is nothing to fetch. For a human's pull
        request there is none yet, so one starts.

        `kind` is which phase is asking. Reading hands the container
        on; publishing is what ends the session and takes it away, so
        the thread replies written during a publish still have
        somewhere to read the code from.
        """
        from django.conf import settings

        if not settings.AGENT_SANDBOXES_ENABLED:
            return None

        from apps.sandboxes.enums import OperationKind
        from apps.sandboxes.services import SandboxGround
        from apps.sprints.services.chats.chat_review import ChatReview

        return SandboxGround(
            subject=self._task,
            ref_id=str(self._number),
            kind=kind or OperationKind.REVIEW,
            # A chat's change is read in the chat's own container while it is up, rather than cloned again.
            shared_by=ChatReview.chats_on(self._task).first(),
            # Starting a container is the slowest part of a cold
            # review and the part with nothing else to show for it.
            # Without this the panel sits empty through the whole of
            # it and then fills at once.
            on_progress=self._progress.note,
        )

    def run(self, developer, persona: str) -> dict:
        if not self._raise_banner():
            logger.info(
                'pr review: PR #%s is already claimed — skipping',
                self._number,
            )
            return {'ok': True, 'reason': 'already_reviewing',
                    'published': False}
        try:
            # Asked before a line is read, so a pass cancelled while it
            # sat in the retry queue never opens the checkout at all.
            if self._cancelled():
                return self._give_up()
            outcome = developer.review(
                self._task, persona=persona, on_start=self._start_banner,
                ground=self._ground(), on_event=self._progress.step,
            )
            if outcome.reason == self._busy():
                self.waiting = True
                logger.info(
                    'pr review: PR #%s is waiting for the checkout',
                    self._number,
                )
                return {'ok': True, 'reason': outcome.reason, 'published': False}
            # Asked again on the way out. The read cannot be
            # interrupted — it is one blocking call into the agent —
            # so this is where a cancel lands: the work is thrown away
            # and nothing reaches the pull request, which is what
            # cancelling was for.
            if self._cancelled():
                return self._give_up()
            review = developer.publish_review(
                self._task, outcome, persona=persona,
                ground=self._publish_ground(),
            )
            return self._report(outcome, review)
        except Exception as exc:
            # The reviewer answers rather than raises, so anything
            # arriving here is the sandbox itself — a checkout that
            # could not be made current, most likely.
            logger.exception(
                'pr review: could not run for task %s', self._task.pk,
            )
            return {'ok': False, 'reason': type(exc).__name__}
        finally:
            self._lower_banner()

    # ── internals ──────────────────────────────────────────────────

    @staticmethod
    def _busy() -> str:
        from services.developer.review.result import ReviewPass

        return ReviewPass.BUSY

    def _raise_banner(self) -> bool:
        """Claimed as queued, and whether we are the ones who claimed
        it.

        False means a pass on this pull request is already in flight or
        already waiting — a board transition and a "re-request review"
        click landing together is the ordinary way that happens. The
        second has nothing to add: it would read the same commit and
        reach the same answer.

        Queued rather than reviewing, because at this point that is
        all that is true. The checkout may be busy."""
        from services.developer.review.delivery import ReviewPresence

        if self._resuming:
            # Our own entry, kept on purpose while we slept between
            # retries. Asking for it again would be refused by the
            # claim we are holding, and the pass would stand down as a
            # duplicate of itself — leaving a banner up with nothing
            # left to take it down.
            return True
        if not self._presence.claim(
            self._project_id, self._number, state=ReviewPresence.QUEUED,
        ):
            return False
        self._broadcast.changed()
        return True

    def _start_banner(self) -> None:
        """Queued to reading, now that the checkout is ours.

        Fired by `review()` the moment it wins the lock, not after it
        returns. It used to run on the way out, so the whole of a
        multi-minute read reported as `queued` and only the publish
        counted as reading — which made the state worse than useless
        to anything trying to tell a reader what was happening.
        """
        from services.developer.review.delivery import ReviewPresence

        self._presence.mark(
            self._project_id, self._number, ReviewPresence.REVIEWING,
        )
        with suppress(Exception):
            self._broadcast.changed()

    def _cancelled(self) -> bool:
        return self._presence.is_cancelled(self._project_id, self._number)

    def _give_up(self) -> dict:
        """Somebody asked for this to stop.

        The round is written anyway. A pass that was asked for and then
        called off is part of the task's history, and a gap where it
        should be reads as though the review was never requested.
        `ReviewResult.CANCELLED` is refused by the done gate exactly as
        `INCOMPLETE` is: no code was judged.
        """
        from apps.github.services.code_review import CancelledRound

        logger.info(
            'pr review: PR #%s was cancelled — nothing will be posted',
            self._number,
        )
        CancelledRound(self._task).record()
        return {'ok': True, 'reason': 'cancelled', 'published': False}

    def stop_waiting(self) -> None:
        """Stop queueing and take the banner down.

        For the caller that has run out of retries. `waiting` is what
        keeps the claim alive between attempts, so clearing it first is
        what lets the release through."""
        self.waiting = False
        self._lower_banner()

    def _lower_banner(self) -> None:
        if self.waiting:
            # Still queued. Releasing here would flicker the banner
            # off and let a duplicate claim the pull request while
            # this one is only sleeping between retries.
            return
        self._presence.release(self._project_id, self._number)
        # The panel is drawn from the claim, so the trail has nothing
        # left to appear on. Kept beyond it only long enough to be
        # cleared here, rather than inherited by the next review of
        # the same pull request.
        self._progress.clear()
        # Suppressed so a broadcast failure cannot become the task's
        # exception. The presence hash and the log are the record.
        with suppress(Exception):
            self._broadcast.changed()
        # The verdict is on the ticket now, whoever asked for the review.
        from apps.sprints.services.live import TaskLive

        TaskLive().publish(self._task.pk)

    def _report(self, outcome, review) -> dict:
        if outcome.stood_still:
            logger.info(
                'pr review: PR #%s has not moved — said so instead',
                self._number,
            )
            return {'ok': True, 'reason': outcome.reason, 'published': False}
        if not outcome.ok:
            logger.warning(
                'pr review: nothing came back for task %s (%s)',
                self._task.pk, outcome.reason,
            )
            return {'ok': False, 'reason': outcome.reason}

        count = len(outcome.findings.findings)
        logger.info(
            'pr review: %s finding(s) for task %s', count, self._task.pk,
        )
        return {
            'ok': review is not None,
            'findings': count,
            'published': review is not None,
            'event': getattr(review, 'event', ''),
        }


def _dry_run(developer, task, persona: str) -> dict:
    """Everything except the consequences."""
    outcome = developer.review(task, persona=persona)
    return {
        'ok': outcome.ok,
        'reason': outcome.reason,
        'findings': len(outcome.findings.findings) if outcome.ok else 0,
        'published': False,
    }
