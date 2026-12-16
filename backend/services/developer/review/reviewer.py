"""`CodeReviewer` — the pull request a task produced, reviewed.

Internal. Reached through `ProjectSandboxDev`, which is what
guarantees the checkout exists before this is handed a directory —
there is no order of calls here that can get that wrong. Everything
else is resolved from the task: it names its pull request, and the
pull request names the project.

Reading and posting stay separate so a caller can look at what came
back before it reaches the author. Nothing here posts unless asked to.

The two halves are not symmetrical, and that is deliberate. `review()`
only reads: the pull request, what was said last round, and the code
itself. `publish()` is where everything with a consequence happens —
the review on GitHub, the round on the row, the note in the task
thread, the mail. Keeping every write on one side of that line is what
makes a dry run genuinely dry.

Never raises. A review that cannot run is not an exception to throw at
whoever asked for it; it is an answer, and `ReviewPass` carries which
one.
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import TYPE_CHECKING, Callable

from apps.sprints.models import Task

from services.developer.claude_code.client import ClaudeCode
from services.developer.github.manager import GithubManager
from services.developer.review.ground import ReviewGround, WorktreeGround
from services.developer.sessions import AgentSession
from services.developer.review.review_budget import ReviewBudget
from services.developer.spend import Spend
from services.developer.review.config import ReviewConfig
from services.developer.review.delivery.commentary import TaskCommentary
from services.developer.review.delivery.outcome import ReviewOutcome
from services.developer.review.delivery.summary import ReviewSummary
from services.developer.review.findings import Finding, FindingsResponse
from services.developer.review.prior.composer import PriorReviewComposer
from services.developer.review.prior.incremental import IncrementalFilter
from services.developer.review.prior.note import StandstillNote
from services.developer.review.prior.standstill import Standstill
from services.developer.review.prior.unaddressed import Unaddressed
from services.developer.review.prompt import ReviewPrompt
from services.developer.review.publisher import Publisher
from services.developer.review.replies.responder import ThreadResponder
from services.developer.review.result import ReviewPass
from services.developer.review.rounds.history import RoundHistory
from services.developer.review.verdict import Verdict

if TYPE_CHECKING:
    from services.developer.review.prior.prior import PriorReview
    from services.developer.review.publisher import Review

__all__ = ['CodeReviewer']

logger = logging.getLogger(__name__)


class CodeReviewer:
    def __init__(
        self,
        task: Task,
        *,
        cwd: Path,
        github: GithubManager,
        persona: str = '',
        config: ReviewConfig | None = None,
        spend: 'Spend | None' = None,
        ground: 'ReviewGround | None' = None,
        on_event: 'Callable[[dict], None] | None' = None,
        session: AgentSession | None = None,
    ) -> None:
        self._task = task
        self._session = session
        self._cwd = cwd

        self._persona = persona
        self._spend = spend or Spend()
        self._config = config or ReviewConfig.from_settings()
        # Handed the manager rather than building one: it carries the
        # identity the work is being done under, and each one built
        # mints its own installation token for the same project.
        self._project = task.sprint.project
        self._github = github
        self._agent = ClaudeCode()
        # Where the review reads from. Defaulted to the arrangement
        # that shipped — a worktree beside the checkout, read by the
        # shared sidecar — so a caller with only a path still works.
        # A sandbox passes its own, and nothing here can tell.
        #
        # The default shares this reviewer's agent rather than making
        # a second: one review, one client, one bill.
        self._ground = ground or WorktreeGround(cwd, agent=self._agent)
        # Where each step of the read goes while it happens. Nothing
        # by default: a review still works unwatched, and the caller
        # that has somewhere to show it is the one that supplies this.
        self._on_event = on_event
        self._history = RoundHistory(task)

    @property
    def _number(self) -> int:
        return self._task.github_pr_number

    # ── reading ────────────────────────────────────────────────────

    def review(self) -> ReviewPass:
        """Read the change and judge it. Writes nothing."""
        pull_request = self._pull_request()
        if pull_request is None:
            return ReviewPass(reason=ReviewPass.UNAVAILABLE)

        where = self.located(pull_request, fallback_url=self._url())
        head_sha = where['head_sha']
        prior_round = self._history.latest()

        if Standstill.reached(prior_round, head_sha):
            logger.info(
                'review: PR #%s has not moved since %s — not re-reading',
                self._number, head_sha[:7],
            )
            return ReviewPass(
                **where,
                reason=ReviewPass.STANDSTILL,
                note=self._note(pull_request, head_sha, prior_round),
            )

        if not self._spend.afford():
            logger.warning(
                'review: PR #%s not read — the payer is out of credit',
                self._number,
            )
            return ReviewPass(**where, reason=ReviewPass.UNAFFORDABLE)

        prior = self._prior(prior_round)
        found = self._ask(pull_request, prior)
        if found is None:
            return ReviewPass(**where, reason=ReviewPass.UNREAD)

        # One compare, read twice: which new findings are stale, and
        # which of the last round's nobody went near.
        touched = self._touched(prior_round, head_sha)
        ignored = Unaddressed.among(
            prior.findings if prior else (), touched or {},
        )
        return ReviewPass(
            **where,
            findings=FindingsResponse(
                summary=found.summary,
                findings=self._winnowed(found.findings, touched),
            ),
            unaddressed=len(ignored) if touched is not None else 0,
            prior_findings=len(prior.findings) if prior else 0,
        )

    # ── writing ────────────────────────────────────────────────────

    def publish(self, outcome: ReviewPass) -> 'Review | None':
        """Deliver whatever the pass came to.

        Findings go to GitHub and then everywhere a person looks. A
        branch that had not moved gets Lars saying so. A pass that
        never read the code gets a round recorded against it, so the
        done gate cannot mistake an older commit's approval for this
        one's."""
        if outcome.stood_still:
            if outcome.note:
                self._deliver().standstill(
                    pr_number=self._number,
                    pr_url=outcome.pr_url,
                    head_sha=outcome.head_sha,
                    note=outcome.note,
                )
            return None

        if outcome.declined:
            # No round. Nothing read the change — the checkout was in
            # use, or nobody could pay — and stamping `incomplete`
            # would blame the reviewer for neither.
            return None

        if not outcome.ok:
            self._deliver().unread(
                head_branch=outcome.head_branch,
                head_sha=outcome.head_sha,
            )
            return None

        return self._post(outcome)

    def found(self, findings: FindingsResponse) -> ReviewPass:
        """A pass the reviewer's session already read and judged, as `review()`
        would have come back: so it is published, recorded and announced
        the same way. Not when the pull request cannot be read."""
        pull_request = self._pull_request()
        if pull_request is None:
            return ReviewPass(reason=ReviewPass.UNAVAILABLE)
        return ReviewPass(findings=findings, **self.located(pull_request, fallback_url=self._url()))

    def reply(self) -> str | None:
        """Answer the apprentice on the pull request thread."""
        pull_request = self._pull_request()
        if pull_request is None:
            return None
        # Through the ground, like the read and the note. It was the
        # last thing in a review that went to the shared sidecar over
        # the project's checkout, and while it did, `publish_review`
        # could not let the checkout lock go.
        stand = self._stand_for_replies(pull_request)
        return ThreadResponder(
            github=self._github,
            agent=stand.agent,
            cwd=stand.cwd,
            pull_request=pull_request,
            pr_number=self._number,
            bot_login=self._config.bot_login,
            max_comments=self._config.max_thread_comments,
            persona=self._persona,
            spend=self._spend.under(Spend.REPLY),
        ).respond()

    # ── pure ───────────────────────────────────────────────────────

    @staticmethod
    def located(pull_request, *, fallback_url: str) -> dict:
        """Where the change is — the three facts every ending carries,
        read once so two answers cannot disagree about the head."""
        return {
            'head_sha': getattr(pull_request, 'head_sha', '') or '',
            'head_branch': getattr(pull_request, 'head_ref', '') or '',
            'pr_url': getattr(pull_request, 'url', '') or fallback_url,
        }

    # ── internals ──────────────────────────────────────────────────

    def _url(self) -> str:
        return (
            f'https://github.com/{self._project.repo_full_name}'
            f'/pull/{self._number}'
        )

    def _pull_request(self):
        try:
            return self._github.pull_request(self._number)
        except Exception:
            logger.exception(
                'review: could not read PR #%s', self._number,
            )
            return None

    def _stand_for_replies(self, pull_request):
        """Somewhere to read the code from while answering a thread.

        Entered and left immediately rather than held: a responder
        reads files through the agent it was handed, and the container
        behind it outlives this block — a review session ends when
        publishing releases it, not when a `with` closes.
        """
        head = f'origin/{getattr(pull_request, "head_ref", "") or ""}'
        with self._ground.at(head) as stand:
            return stand

    def _note(self, pull_request, head_sha: str, prior_round) -> str:
        """What Lars says instead of reading it again — unless he has
        already said it about this exact commit.

        Checked before composing rather than after. The note is a real
        agent run, and the apprentice pressing the button a third time
        on an unmoved branch is the whole behaviour being corrected;
        paying for a paragraph the dedupe then discards would make
        that habit cost the most."""
        if self._commentary().already_said(
            TaskCommentary.standstill_key(head_sha),
        ):
            logger.info(
                'review: already told them PR #%s has not moved',
                self._number,
            )
            return ''
        # Through the ground, like the read is. It was the last thing
        # in a review that touched the project's checkout directly,
        # and while it did, the lock could not be let go of.
        head = f'origin/{getattr(pull_request, "head_ref", "") or ""}'
        with self._ground.at(head) as stand:
            return StandstillNote(
                stand.agent, cwd=stand.cwd, persona=self._persona,
                spend=self._spend,
            ).compose(
                pr_title=getattr(pull_request, 'title', '') or '',
                head_sha=head_sha,
                prior_round=prior_round,
            )

    def _prior(self, prior_round) -> 'PriorReview | None':
        return PriorReviewComposer(
            self._github, bot_login=self._config.bot_login,
        ).compose(pr_number=self._number, prior_round=prior_round)

    def _ask(
        self, pull_request, prior: 'PriorReview | None',
    ) -> FindingsResponse | None:
        """Read the change and judge it, from a tree that has it.

        The project's checkout sits on the base branch, so reviewing
        from it means `Read` and `Grep` answer about the code as it was
        before the change. `ReviewGround` is what puts a tree at the
        branch for the length of the read — a worktree beside the
        checkout, or a container holding a clone of its own. If it
        cannot, the review still runs from the base and the prompt is
        told so rather than left to assume.
        """
        head = f'origin/{pull_request.head_ref}'
        with self._ground.at(head) as stand:
            return self._validated(stand.agent.watch_json(
                cwd=stand.cwd,
                # Watched rather than waited on. A review is minutes
                # of reading, and a caller with only the answer has a
                # spinner to show for that time — which cannot say
                # whether the reviewer has opened the file you were
                # worried about.
                on_event=self._on_event,
                prompt=ReviewPrompt.build(
                    task=self._task,
                    pr_number=self._number,
                    head=head,
                    base=f'origin/{pull_request.base_ref}',
                    persona=self._persona,
                    prior=prior.render() if prior else '',
                    at_head=stand.at_ref,
                ),
                schema=FindingsResponse.model_json_schema(),
                session=self._session,
                turns=self._turns(),
                **self._spend.kwargs,
            ))

    def _turns(self) -> int | None:
        """The steps this pull request's size calls for, or the sidecar's own when its files cannot be read."""
        try:
            return ReviewBudget.turns(self._github.pull_request_files(self._number))
        except Exception:
            logger.warning('review: could not size PR #%s, reading on the default budget', self._number, exc_info=True)
            return None

    def _validated(self, answer: object) -> FindingsResponse | None:
        if answer is None:
            logger.warning(
                'review: no findings returned for PR #%s', self._number,
            )
            return None
        try:
            return FindingsResponse.model_validate(answer)
        except Exception:
            # The schema is enforced by the agent, so this is the
            # narrow case it cannot cover — a severity word outside
            # our scale, or a field the model invented.
            logger.exception(
                'review: findings failed validation for PR #%s',
                self._number,
            )
            return None

    def _touched(self, prior_round, head_sha: str):
        """Which lines this push moved, or `None` when there is no
        prior round to compare against, or the compare failed."""
        if prior_round is None:
            return None
        return IncrementalFilter(self._github).touched(
            prior_round.commit_sha, head_sha,
        )

    def _winnowed(
        self, findings: list[Finding], touched,
    ) -> list[Finding]:
        """Everything worth posting, and nothing that was settled.

        Severity first because it is free. `touched` being `None` — a
        first pass, or a compare we could not read — keeps everything,
        because losing a real concern is dearer than one stale nit."""
        loud = [
            f for f in findings
            if f.severity >= self._config.min_severity
        ]
        if touched is None:
            return loud
        return IncrementalFilter.settled_removed(loud, touched)

    def _commentary(self) -> TaskCommentary:
        return TaskCommentary(self._task)

    def _deliver(self) -> ReviewOutcome:
        return ReviewOutcome(self._task)

    def _post(self, outcome: ReviewPass) -> 'Review | None':
        findings = outcome.findings
        try:
            # A clean read anchors nothing, and the anchor map costs
            # every file's patch off the API.
            anchors = (
                self._github.anchors(self._number)
                if findings.findings else {}
            )
            review = Publisher(findings, anchors).build()
            posted = self._github.post_review(
                self._number,
                commit_id=outcome.head_sha,
                body=review.body,
                event=review.event,
                comments=review.comments,
            )
        except Exception:
            logger.exception(
                'review: could not post to PR #%s', self._number,
            )
            # The read succeeded and the post did not, which is not the
            # same as never having looked. Recorded as unread so the
            # gate stays honest and the next pass runs again.
            self._deliver().unread(
                head_branch=outcome.head_branch,
                head_sha=outcome.head_sha,
            )
            return None

        logger.info(
            'review: posted %s on PR #%s — %s inline, %s in summary',
            posted, self._number, review.inline_count, review.summary_count,
        )
        self._deliver().reviewed(
            summary=ReviewSummary.of(
                findings=findings,
                review=review,
                verdict=Verdict.of(findings.findings),
                pr_number=self._number,
                pr_url=outcome.pr_url,
                head_sha=outcome.head_sha,
                unaddressed=outcome.unaddressed,
                prior_findings=outcome.prior_findings,
            ),
            findings=findings.findings,
            head_branch=outcome.head_branch,
        )
        return review
