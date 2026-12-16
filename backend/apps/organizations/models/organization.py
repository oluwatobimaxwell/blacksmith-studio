"""`Organization` — a workspace that owns projects.

Every user has at least one — the default workspace auto-created
on signup by `DefaultOrganizationService`. Users can create
additional workspaces via `OrganizationService.create_academy` and
be added to workspaces owned by others via manager invites or
enrollments.

Every `Project` points at one workspace through
`project.organization` — that's its home. Billing lives on the
workspace; every subscription, wallet, and invoice is
workspace-scoped.
"""

from django.conf import settings
from django.db import models

from utils.models import BaseModel

from apps.organizations.enums import EnrollmentStatus, ManagerStatus, OrganizationKind


class OrganizationQuerySet(models.QuerySet):
    def active(self) -> 'OrganizationQuerySet':
        """Only orgs that haven't been soft-archived. Every read path
        that surfaces workspaces to end users chains through this;
        support tooling and audit trails read the full queryset."""
        return self.filter(archived_at__isnull=True)

    def in_use(self) -> 'OrganizationQuerySet':
        """Workspaces people run: listed companies, which staff keep for
        their jobs alone, left out of workspace lists and counts."""
        return self.filter(is_listed=False)

    def where_user_belongs(self, user) -> 'OrganizationQuerySet':
        """Active workspaces this person manages or is enrolled in: the
        two lists the workspace picker reads."""
        return self.active().filter(
            models.Q(managers__user=user, managers__status=ManagerStatus.ACTIVE)
            | models.Q(enrollments__user=user, enrollments__status=EnrollmentStatus.ACTIVE),
        ).distinct()


class Organization(BaseModel):
    name = models.CharField(max_length=200)

    # URL-safe stable handle. Generated from the name with collision
    # handling. Auto-created workspaces use `workspace-{user_pk}`.
    slug = models.SlugField(max_length=80, unique=True)

    # Where invoices, dunning notices, and trial-ending emails go.
    # Decoupled from any specific user so ownership transfers don't
    # break billing notifications. Auto-created workspaces mirror the
    # owner's email so provider integrations always have a real
    # address to talk to.
    billing_email = models.EmailField(blank=True)

    # The user who created the workspace. PROTECT so we don't lose
    # the provenance pointer if someone tries to delete the user —
    # workspaces live a long time.
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='created_organizations',
    )

    # What the workspace is for: decides its plans and its trial. Chosen
    # when it's set up; staff can change it, a user can't.
    kind = models.CharField(max_length=20, choices=OrganizationKind.choices, default=OrganizationKind.PERSONAL)

    # Blacksmith Experience's own workspace: it holds the AI work we
    # give away, such as calibration interviews, so their cost is
    # recorded against us and the credit meter never charges it.
    is_platform = models.BooleanField(default=False)

    # A company whose jobs, posted on its own site, staff list here. It
    # has no members and no plan; its jobs send applicants to that site.
    is_listed = models.BooleanField(default=False)

    # Soft archive — hides the workspace from the picker + admin
    # surfaces while preserving rows (managers, enrollments,
    # invoices, standup history) for audit. There is no FE unarchive
    # flow today; the service method exists so support can flip it
    # back manually.
    archived_at = models.DateTimeField(null=True, blank=True)

    # IANA timezone (e.g. `America/New_York`) driving when the org's
    # projects are summarized overnight and when the team digest is
    # sent. Blank means "unknown" — the scheduler treats it as UTC.
    timezone = models.CharField(max_length=64, blank=True, default='')

    # Whether new members must sit the EM interview before they can
    # work on a project. Off by default: the fastest way into a
    # project is not to be made to talk first, and someone who skips
    # gets the general plan for their focus instead of a calibrated
    # one. An org that trains to a standard turns this on.
    interview_required = models.BooleanField(default=False)

    objects = OrganizationQuerySet.as_manager()

    class Meta:
        ordering = ['-created_at']

    @property
    def has_members(self) -> bool:
        return OrganizationKind(self.kind).has_members

    @property
    def is_archived(self) -> bool:
        return self.archived_at is not None

    def __str__(self) -> str:
        return f'{self.name} ({self.slug})'
