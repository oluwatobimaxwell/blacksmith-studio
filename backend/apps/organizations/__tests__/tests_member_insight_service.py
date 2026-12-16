"""`MemberInsightService` — admin-scoped reads for one member.

These tests cover the validation rules (target user must have an
active enrollment in the org, target user must own the project,
project must live in this org).

Personal-org projects are private to the apprentice — admins only
see what the member has explicitly placed in their org.
"""

from __future__ import annotations

from django.test import TestCase

from apps.projects.models import Archetype, Project, SetupPath, Specialization

from apps.organizations.models import Organization
from apps.organizations.services import MemberInsightService, MemberNotInOrg, ProjectNotOwnedByMember
from apps.organizations.__tests__.factories import make_academy, make_enrollment, make_user


def _make_project(
    user,
    *,
    name: str = 'Atlas',
    organization: Organization | None = None,
) -> Project:
    """Test factory. When `organization` is omitted the model's
    `save()` default kicks in and assigns the user's personal org,
    matching the production path."""
    return Project.objects.create(
        user=user, name=name,
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
        organization=organization,
    )


class MemberProjectsTests(TestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.member = make_user(email='dev@x.io', first_name='Dev')
        make_enrollment(self.org, user=self.member)
        self.svc = MemberInsightService()

    def test_lists_only_projects_placed_in_this_org(self) -> None:
        # Two in-org projects show up; a personal-org project the
        # apprentice didn't opt into the org stays invisible.
        in_org_a = _make_project(
            self.member, name='In-org A', organization=self.org,
        )
        in_org_b = _make_project(
            self.member, name='In-org B', organization=self.org,
        )
        _make_project(self.member, name='Personal')  # defaults to personal org

        rows = self.svc.list_member_projects(
            org_id=self.org.pk, target_user_id=self.member.pk,
        )
        self.assertEqual({r.pk for r in rows}, {in_org_a.pk, in_org_b.pk})

    def test_excludes_personal_org_projects(self) -> None:
        _make_project(self.member, name='Private side quest')
        rows = self.svc.list_member_projects(
            org_id=self.org.pk, target_user_id=self.member.pk,
        )
        self.assertEqual(rows, [])

    def test_rejects_unenrolled_user(self) -> None:
        outsider = make_user(email='out@x.io')
        with self.assertRaises(MemberNotInOrg):
            self.svc.list_member_projects(
                org_id=self.org.pk, target_user_id=outsider.pk,
            )

    def test_should_carry_their_membership_on_each_project(self) -> None:
        from apps.projects.models import ProjectMembership

        lead = make_user(email='lead@x.io')
        make_enrollment(self.org, user=lead)
        project = _make_project(lead, name='Shared', organization=self.org)
        joined = ProjectMembership.objects.create(project=project, user=self.member)

        rows = self.svc.list_member_projects(org_id=self.org.pk, target_user_id=self.member.pk)

        self.assertEqual([(r.pk, r.member_membership_id) for r in rows], [(project.pk, joined.pk)])


class ResolveMemberProjectTests(TestCase):
    def setUp(self) -> None:
        self.org = make_academy()
        self.member = make_user(email='dev@x.io')
        make_enrollment(self.org, user=self.member)
        self.project = _make_project(self.member, organization=self.org)
        self.svc = MemberInsightService()

    def test_returns_project_placed_in_this_org(self) -> None:
        project = self.svc.resolve_member_project(
            org_id=self.org.pk,
            target_user_id=self.member.pk,
            project_id=self.project.pk,
        )
        self.assertEqual(project.pk, self.project.pk)

    def test_does_not_require_team_membership(self) -> None:
        # The project being placed in this org is the gate.
        project = self.svc.resolve_member_project(
            org_id=self.org.pk,
            target_user_id=self.member.pk,
            project_id=self.project.pk,
        )
        self.assertEqual(project.pk, self.project.pk)

    def test_rejects_project_owned_by_someone_else(self) -> None:
        stranger = make_user(email='stranger@x.io')
        their_project = _make_project(stranger, name='Theirs')
        with self.assertRaises(ProjectNotOwnedByMember):
            self.svc.resolve_member_project(
                org_id=self.org.pk,
                target_user_id=self.member.pk,
                project_id=their_project.pk,
            )

    def test_rejects_personal_org_project_of_enrolled_member(self) -> None:
        # Member is enrolled, but this project lives in their personal
        # org — admin must not be able to resolve it.
        private = _make_project(self.member, name='Private')
        with self.assertRaises(ProjectNotOwnedByMember):
            self.svc.resolve_member_project(
                org_id=self.org.pk,
                target_user_id=self.member.pk,
                project_id=private.pk,
            )

    def test_rejects_when_member_has_left_the_org(self) -> None:
        # Belonging to an org is (active enrollment) OR (active
        # project membership on a project placed in it), so dropping
        # the enrollment alone is not enough — the member is still
        # in via the project's ProjectMembership. Removing both
        # channels revokes access.
        from django.utils import timezone

        from apps.projects.models import ProjectMembership

        from apps.organizations.enums import EnrollmentStatus
        from apps.organizations.models import Enrollment
        Enrollment.objects.filter(
            organization=self.org, user=self.member,
        ).update(status=EnrollmentStatus.REMOVED)
        ProjectMembership.objects.filter(
            user=self.member, project__organization=self.org,
        ).update(removed_at=timezone.now())
        with self.assertRaises(MemberNotInOrg):
            self.svc.resolve_member_project(
                org_id=self.org.pk,
                target_user_id=self.member.pk,
                project_id=self.project.pk,
            )
