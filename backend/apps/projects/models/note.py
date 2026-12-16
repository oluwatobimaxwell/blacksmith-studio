"""Project notes — the apprentice's running record of things they
noticed while working on the real codebase.

DEPRECATED (2026-07-18): The Notes surface is being retired. The same
"I noticed something, do something with it" flow is now covered by
chatting with an agent (report a bug → agent converts to a task,
etc.), so keeping a parallel capture surface adds product complexity
without a matching win. The nav entry has been removed; the API,
model, and page routes stay behind until the outstanding call sites
(sprint planner priors, growth review evidence, notification badges)
have been migrated. Do NOT add new consumers.

Notes are the primary signal source for sprint planning. The planner
agent reads unused notes from a project and grounds the next sprint's
tasks in them; tasks carry a `motivated_by_notes` link back so the
graph is two-way. When the linked task's PR merges, the note's
`state` advances to `addressed` and becomes evidence in the growth
review.

This model lives in `apps.projects` rather than its own app because
notes are conceptually project-state — they have no lifecycle outside
a project (cascade delete) and the same set of permissions / scoping
rules apply.
"""

from django.conf import settings
from django.db import models

from utils.models import BaseModel, SearchableModel

from apps.projects.models.project import Project


class NoteIntent(models.TextChoices):
    """Light typing so the planner agent and the filter UI both have
    something to group on. Empty string is the default — capture-time
    friction stays minimal."""

    BUG = 'bug', 'Bug'
    REFACTOR = 'refactor', 'Refactor'
    DEBT = 'debt', 'Tech debt'
    IDEA = 'idea', 'Idea'
    QUESTION = 'question', 'Question'


class NoteState(models.TextChoices):
    """Lifecycle stages. `captured` → manual triage / planner
    consumption → `in_brief` → `in_task` → automatic merge-driven
    `addressed`. No `archived` state — apprentices delete unwanted
    notes rather than hide them; the audit trail isn't worth the
    UX cost at this stage."""

    CAPTURED = 'captured', 'Captured'
    IN_BRIEF = 'in_brief', 'In sprint brief'
    IN_TASK = 'in_task', 'Linked to a task'
    ADDRESSED = 'addressed', 'Addressed'


class NoteSource(models.TextChoices):
    """Where the note came from. Today everything is `ui` capture;
    the seam exists for later additions (inline `// blacksmith:note`
    code annotations and `@blacksmith-dev note: …` PR comments)."""

    UI = 'ui', 'In-app capture'
    CODE_COMMENT = 'code_comment', 'Inline code comment'
    PR_COMMENT = 'pr_comment', 'PR comment'


class ProjectNote(BaseModel, SearchableModel):
    # A note is one paragraph of somebody's own words — the thing they
    # wrote down precisely because it did not fit anywhere else yet,
    # and so the thing hardest to find again by remembering where it
    # went. Short and self-contained, which is what embeds well.
    SEARCH_TEXT_FIELDS = ['body']

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='notes',
    )
    # Who captured the note. Null for agent/system-sourced rows;
    # write access on shared projects is author-or-owner.
    created_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name='created_project_notes',
        null=True,
        blank=True,
    )
    body = models.TextField()
    intent = models.CharField(
        max_length=16,
        choices=NoteIntent.choices,
        blank=True,
        default='',
    )
    source = models.CharField(
        max_length=16,
        choices=NoteSource.choices,
        default=NoteSource.UI,
    )
    state = models.CharField(
        max_length=16,
        choices=NoteState.choices,
        default=NoteState.CAPTURED,
    )

    # The sprint the team picked this note into while planning it.
    sprint = models.ForeignKey(
        'sprints.Sprint',
        on_delete=models.SET_NULL,
        related_name='planning_notes',
        null=True,
        blank=True,
    )

    # Set when the note is promoted into a sprint task. SET_NULL on
    # task delete keeps the note (still useful as raw signal) but
    # severs the link cleanly.
    task = models.ForeignKey(
        'sprints.Task',
        on_delete=models.SET_NULL,
        related_name='notes',
        null=True,
        blank=True,
    )

    # Stamped when the linked task's PR merges — drives the
    # `addressed` transition and the growth-review evidence list.
    addressed_at = models.DateTimeField(null=True, blank=True)
    addressed_pr_number = models.PositiveIntegerField(
        null=True, blank=True,
    )

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['project', 'state']),
            models.Index(fields=['project', '-created_at']),
        ]

    def __str__(self) -> str:
        snippet = self.body[:40].replace('\n', ' ')
        return f'{self.project.name} · {self.state} · {snippet!r}'
