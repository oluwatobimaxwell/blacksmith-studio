"""Project documentation models — the canonical narrative the
apprentice reads and the agents ground their replies in."""

import datetime

from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.ai.agent_slugs import AgentSlug
from utils.models import BaseModel, SearchableManager, SearchableModel, TeamMate

from apps.projects.models.enums.content_origin import ContentOrigin
from apps.projects.models.enums.document_font import DocumentFont
from apps.projects.models.enums.document_format import DocumentFormat
from apps.projects.models.project import Project


class DocumentKind(models.TextChoices):
    """Canonical document slots on the project docs page. Ordering
    mirrors the natural reading order — overview → plan → details."""
    EXECUTIVE_SUMMARY = 'executive_summary', 'Executive summary'
    GOALS = 'goals', 'Goals & objectives'
    PROJECT_PLAN = 'project_plan', 'Project plan'
    REQUIREMENTS = 'requirements', 'Requirements'
    FEATURES = 'features', 'Features'
    JOURNEY = 'journey', 'Journey & milestones'
    PRODUCT_INFO = 'product_info', 'Product info'
    GROWTH_REVIEW = 'growth_review', 'Growth review'
    DESIGN_NOTE = 'design_note', 'Design note'
    REFERENCE = 'reference', 'Reference'
    OTHER = 'other', 'Other'


# Kinds that intentionally allow multiple rows per project — each
# meeting / cycle produces a new doc, not a re-stamp of the same
# canonical slot. The uniqueness constraint below excludes them.
MULTI_INSTANCE_KINDS: frozenset[str] = frozenset({
    DocumentKind.OTHER,
    DocumentKind.GROWTH_REVIEW,
    DocumentKind.DESIGN_NOTE,
    DocumentKind.REFERENCE,
})


class ProjectDocumentQuerySet(models.QuerySet):
    #: Sprint statuses before a sprint starts. Literal rather than
    #: imported: `sprints` imports this app's models at load.
    NOT_STARTED = ('draft', 'planned')

    def released(self):
        """Docs the reader can use now: those tied to no sprint, and those
        whose sprint has started. A later sprint's reading waits for it."""
        return self.exclude(sprint__status__in=self.NOT_STARTED)


# Ordering for FE list views — same order as the enum declaration.
DOCUMENT_KIND_ORDER: tuple[str, ...] = tuple(c.value for c in DocumentKind)


class ProjectDocument(BaseModel, SearchableModel):
    """A piece of project documentation — written by an agent, read
    by the apprentice and any agent that needs to ground itself in
    where the project is heading. One row per (project, kind) slot
    for canonical kinds; freeform `other` rows are unconstrained."""

    SEARCH_TEXT_FIELDS = ['title', 'summary', 'body']

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name='documents',
    )
    kind = models.CharField(max_length=32, choices=DocumentKind.choices)
    title = models.CharField(max_length=200)
    summary = models.CharField(
        max_length=280, blank=True, default='',
        help_text='One-line gist rendered on the docs list card.',
    )
    #: The artifact type; `kind` is the slot it fills on the docs page, whatever its type.
    format = models.CharField(max_length=24, choices=DocumentFormat.choices, default=DocumentFormat.DOC)
    #: The type's content, in the shape its `ArtifactType` takes.
    content = models.JSONField(default=dict, blank=True)
    content_origin = models.CharField(max_length=12, choices=ContentOrigin.choices, default=ContentOrigin.NATIVE)
    #: The artifact as readable text, whatever its type: a doc's markdown, a sheet's cells. Search and agents read it.
    body = models.TextField(blank=True, default='')
    # The sprint this doc is reading for, when it belongs to one. Until
    # that sprint starts, the doc is upcoming rather than released.
    sprint = models.ForeignKey(
        'sprints.Sprint',
        on_delete=models.SET_NULL,
        related_name='documents',
        null=True,
        blank=True,
    )

    # Authorship: XOR — a doc was either drafted by the apprentice
    # directly (rare today; agent-driven) or stamped by an agent.
    created_by_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name='authored_project_documents',
        null=True,
        blank=True,
    )
    created_by_agent_slug = models.CharField(
        max_length=64,
        choices=AgentSlug.choices,
        blank=True,
        default='',
    )
    #: The byline under the title, which people may change: the doc's date and who it is by. Unset, they are when it
    #: was made and who made it; the record of who made it never changes.
    dated_on = models.DateField(null=True, blank=True)
    #: The typeface a doc is read in, chosen by its writers.
    font = models.CharField(max_length=8, choices=DocumentFont.choices, default=DocumentFont.SANS)
    byline_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name='bylined_project_documents',
        null=True,
        blank=True,
    )

    #: The studio chats whose teammate wrote or changed it.
    sessions = models.ManyToManyField('sprints.ProjectSession', blank=True, related_name='documents_written')

    # An uploaded file, when the doc is one, kept as it was uploaded.
    file = models.FileField(max_length=512, blank=True, default='')
    original_name = models.CharField(max_length=255, blank=True, default='')
    content_type = models.CharField(max_length=128, blank=True, default='')
    size = models.PositiveBigIntegerField(default=0)

    # Legacy single-reader stamp, superseded by the per-user
    # `ProjectDocumentReadReceipt` join table. Kept for audit; no new
    # writes land here.
    last_read_at = models.DateTimeField(null=True, blank=True)

    # `from_queryset`, as `Topic` does: a plain queryset manager drops
    # the searchable one's `semantic_search` and its deferred embedding.
    objects = SearchableManager.from_queryset(ProjectDocumentQuerySet)()

    class Meta:
        ordering = ['kind', '-updated_at']
        indexes = [
            models.Index(fields=['project', 'kind']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['project', 'kind'],
                # The multi-instance kinds allow several rows per
                # project — see `MULTI_INSTANCE_KINDS`.
                condition=~models.Q(
                    kind__in=['other', 'growth_review', 'design_note', 'reference'],
                ),
                name='unique_canonical_document_per_project',
            ),
        ]

    @property
    def shown_date(self) -> datetime.date:
        """The date under its title: the one people set, else the day it was made."""
        return self.dated_on or timezone.localdate(self.created_at)

    @property
    def byline(self) -> TeamMate:
        """Who it is by: the person people set, else whoever made it."""
        if self.byline_user_id:
            return TeamMate(user=self.byline_user, agent_slug='')
        return TeamMate(user=self.created_by_user, agent_slug=self.created_by_agent_slug)

    def __str__(self) -> str:
        return f'{self.project.name} · {self.get_kind_display()}'

    def mark_read(self, user) -> None:
        """Stamp the caller's read receipt to now. Idempotent;
        deliberately leaves `updated_at` alone — bumping it would make
        the doc look freshly edited and the FE would render it unread
        again immediately. `updated_at` advances only on content
        edits."""
        from apps.projects.models.document_read_receipt import ProjectDocumentReadReceipt

        ProjectDocumentReadReceipt.objects.update_or_create(
            document=self, user=user,
            defaults={'last_read_at': timezone.now()},
        )
        # The receipts read with the doc are behind now.
        getattr(self, '_prefetched_objects_cache', {}).pop('read_receipts', None)
        self.__dict__.pop('fresh_read_receipts', None)

    def read_receipt_for(self, user):
        return next(
            (r for r in self.read_receipts.all() if r.user_id == user.pk),
            None,
        )

    def is_read_by(self, user) -> bool:
        receipt = self.read_receipt_for(user)
        if receipt is None or self.updated_at is None:
            return False
        return receipt.last_read_at >= self.updated_at
