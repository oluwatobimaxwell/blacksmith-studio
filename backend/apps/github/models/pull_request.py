from django.db import models
from django.utils import timezone

from utils.models import BaseModel

__all__ = ['PullRequest', 'PullRequestStatus']


class PullRequestStatus(models.TextChoices):
    DRAFT = 'draft', 'Draft'
    OPEN = 'open', 'Open'
    MERGED = 'merged', 'Merged'
    CLOSED = 'closed', 'Closed'

    @classmethod
    def from_github(
        cls, *, state: str, merged: bool, draft: bool,
    ) -> 'PullRequestStatus':
        """What GitHub's shape means in our vocabulary.

        GitHub has no `merged` state — a merged PR is `closed` with a
        truthy `merged`, which is the one distinction that must never
        be lost: `closed` means the work was abandoned and `merged`
        means it shipped.

        `WebhookDispatcher` maps *actions* rather than state and so
        keeps its own branch. The two agree today; whoever next has
        reason to touch that handler should collapse it onto this.
        """
        if merged:
            return cls.MERGED
        if state == 'closed':
            return cls.CLOSED
        return cls.DRAFT if draft else cls.OPEN


class PullRequest(BaseModel):
    project = models.ForeignKey(
        'projects.Project',
        on_delete=models.CASCADE,
        related_name='pull_requests',
    )
    task = models.ForeignKey(
        'sprints.Task',
        on_delete=models.SET_NULL,
        related_name='pull_requests',
        null=True,
        blank=True,
    )
    #: Or the project session whose chat opened it, for work on no ticket.
    session = models.ForeignKey(
        'sprints.ProjectSession',
        on_delete=models.SET_NULL,
        related_name='pull_requests',
        null=True,
        blank=True,
    )

    pr_number = models.PositiveIntegerField()
    repo_full_name = models.CharField(max_length=200, blank=True, default='')
    head_branch = models.CharField(max_length=200, blank=True, default='')
    head_sha = models.CharField(max_length=40, blank=True, default='')
    #: The branch it merges into, as GitHub last said.
    base_ref = models.CharField(max_length=200, blank=True, default='')

    status = models.CharField(
        max_length=16,
        choices=PullRequestStatus.choices,
        default=PullRequestStatus.OPEN,
    )

    #: GitHub's word on merging, as of `checked_at`: `clean`, `dirty`
    #: (conflicts), `blocked`, `behind`, `unstable`, `draft`, `unknown`.
    mergeable_state = models.CharField(max_length=16, blank=True, default='')
    #: The CI checks on the head commit, as `PullRequestChecks` reads them.
    #: Null when GitHub will not let the App read them.
    checks = models.JSONField(default=list, blank=True, null=True)
    #: When the state and the checks were last read from GitHub.
    checked_at = models.DateTimeField(null=True, blank=True)

    opened_at = models.DateTimeField(default=timezone.now)
    merged_at = models.DateTimeField(null=True, blank=True)
    closed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-opened_at']
        indexes = [
            models.Index(fields=['project', 'status']),
            models.Index(fields=['repo_full_name', 'pr_number']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['project', 'pr_number'],
                name='unique_pr_per_project',
            ),
        ]

    def __str__(self) -> str:
        return f'PR #{self.pr_number} ({self.project_id})'

    @classmethod
    def latest_for(cls, task) -> 'PullRequest | None':
        """The ticket's or the project session's pull request: the one it names, as a row is linked to one owner only
        (a chat's pull request on a branch carrying a ticket's code is the ticket's), else the one opened last for it."""
        from apps.sprints.utils.subject_ids import project_of, runs_of

        rows = cls.objects.select_related('project')
        if task.github_pr_number:
            named = rows.filter(project=project_of(task), pr_number=task.github_pr_number).first()
            if named is not None:
                return named
        return rows.filter(**runs_of(task)).order_by('-opened_at').first()

    @property
    def rounds_count(self) -> int:
        return self.review_rounds.count()
