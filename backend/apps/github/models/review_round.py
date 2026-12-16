from django.db import models

from utils.models import BaseModel

__all__ = ['ReviewRound', 'ReviewResult']


class ReviewResult(models.TextChoices):
    """Outcome the reviewer stamped on a review round.

    - `pending`  — the row was created but the reviewer hasn't
                   finished the turn yet (mid-flight). The `done` gate
                   treats this as "not approved."
    - `approved` — the reviewer *read the code* and found nothing.
                   Posted to GitHub as `APPROVE`, so the PR carries
                   the same verdict the apprentice sees here. When the
                   App itself opened the PR, GitHub refuses to let it
                   approve its own work and the post falls back to
                   `COMMENT` — this field does not change, because our
                   reviewer is the source of truth for whether the
                   code passed and the done gate reads this, not
                   GitHub.
    - `changes_requested` — the reviewer posted at least one finding.
    - `incomplete` — the reviewer could not finish the pass
                   (inference failed, or some batches of a chunked
                   review never ran). There is no verdict: the code
                   was not read, so this is emphatically NOT an
                   approval. The `done` gate refuses it.
    - `cancelled` — somebody asked for the pass to stop before it
                   posted. Recorded rather than left as a gap: a
                   requested review that vanished without trace reads
                   as though it was never asked for. No verdict, for
                   the same reason `incomplete` has none.

    `approved` and `incomplete` both end with zero findings, which is
    exactly why they have to be distinct states. They used to be one:
    the verdict was inferred from `len(findings)`, so a review that
    fell over was stamped `approved` and unblocked the done gate while
    Lars's own comment said he hadn't got through it. Never infer this
    field from a finding count — the caller knows whether it read the
    code and must say so.
    """

    PENDING = 'pending', 'Pending'
    APPROVED = 'approved', 'Approved'
    CHANGES_REQUESTED = 'changes_requested', 'Changes requested'
    INCOMPLETE = 'incomplete', 'Incomplete'
    CANCELLED = 'cancelled', 'Cancelled'


class ReviewRound(BaseModel):
    pull_request = models.ForeignKey(
        'github.PullRequest',
        on_delete=models.CASCADE,
        related_name='review_rounds',
    )
    commit_sha = models.CharField(max_length=40)
    model = models.CharField(max_length=120, blank=True, default='')
    findings_total = models.PositiveIntegerField(default=0)
    findings_by_severity = models.JSONField(default=dict, blank=True)
    mention_triggered = models.BooleanField(default=False)
    posted_at = models.DateTimeField()
    # Outcome of the review turn. Latest row per PR is the source of
    # truth for whether the linked task can move to `done`.
    result = models.CharField(
        max_length=24,
        choices=ReviewResult.choices,
        default=ReviewResult.PENDING,
    )
    # Full findings + summary the reviewer produced this round. The
    # prior-review composer reads these on re-review so summary-only
    # findings (folded into the review body, no inline anchor) survive
    # into the next round — GitHub's inline-comment API only surfaces
    # anchored findings, so without this the model would refile
    # summary-level concerns on every pass.
    summary_text = models.TextField(blank=True, default='')
    findings = models.JSONField(default=list, blank=True)

    class Meta:
        ordering = ['-posted_at']
        constraints = [
            models.UniqueConstraint(
                fields=['pull_request', 'commit_sha'],
                name='unique_round_per_pr_commit',
            ),
        ]

    def __str__(self) -> str:
        return f'round pr={self.pull_request_id} sha={self.commit_sha[:7]}'
