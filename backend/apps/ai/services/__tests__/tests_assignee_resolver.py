"""Tests for `AssigneeResolver` — turning a person reference named in a
command ("me", a name, an email, an id) into an enrolment-aware
assignment outcome."""

from __future__ import annotations

from django.test import TestCase

from apps.organizations.__tests__.factories import (
    make_academy,
    make_enrollment,
    make_user,
)
from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)

from apps.ai.services.assignee_resolver import AssigneeResolver


class AssigneeResolverTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user('owner@ex.com', 'Owner')
        self.org = make_academy(owner=self.owner)
        self.project = Project.objects.create(
            user=self.owner, organization=self.org, name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
        )
        # Bola: enrolled in the org AND a member of the project.
        self.member = make_user('bola@ex.com', 'Bola')
        make_enrollment(self.org, user=self.member)
        ProjectMembership.objects.create(project=self.project, user=self.member)
        # Charlie: enrolled in the org but NOT on this project.
        self.org_only = make_user('charlie@ex.com', 'Charlie')
        make_enrollment(self.org, user=self.org_only)

        self.resolver = AssigneeResolver()

    def _resolve(self, raw, acting=None):
        return self.resolver.resolve(
            acting_user=acting or self.member,
            project=self.project,
            raw=raw,
        )

    def test_should_resolve_me_to_the_acting_user(self) -> None:
        result = self._resolve('me', acting=self.member)
        self.assertEqual(result.user_id, str(self.member.id))

    def test_should_report_unspecified_for_empty(self) -> None:
        self.assertTrue(self._resolve('').unspecified)
        self.assertTrue(self._resolve(None).unspecified)

    def test_should_resolve_a_member_by_first_name(self) -> None:
        self.assertEqual(self._resolve('Bola').user_id, str(self.member.id))

    def test_should_resolve_a_member_by_email(self) -> None:
        self.assertEqual(
            self._resolve('bola@ex.com').user_id, str(self.member.id),
        )

    def test_should_resolve_a_member_by_numeric_id(self) -> None:
        self.assertEqual(
            self._resolve(str(self.member.id)).user_id, str(self.member.id),
        )

    def test_should_flag_org_member_not_on_project_as_not_enrolled(self) -> None:
        result = self._resolve('Charlie')
        self.assertIsNone(result.user_id)
        self.assertEqual(result.reason, 'not_enrolled')
        self.assertIn('Charlie', result.message)

    def test_should_report_not_found_for_a_stranger(self) -> None:
        result = self._resolve('Nobody')
        self.assertIsNone(result.user_id)
        self.assertEqual(result.reason, 'not_found')

    def test_should_ask_when_a_name_is_ambiguous(self) -> None:
        sam1 = make_user('sam1@ex.com', 'Sam')
        sam2 = make_user('sam2@ex.com', 'Sam')
        for u in (sam1, sam2):
            make_enrollment(self.org, user=u)
            ProjectMembership.objects.create(project=self.project, user=u)
        result = self._resolve('Sam')
        self.assertIsNone(result.user_id)
        self.assertEqual(result.reason, 'ambiguous')

    def test_should_require_a_project(self) -> None:
        result = self.resolver.resolve(
            acting_user=self.member, project=None, raw='Bola',
        )
        self.assertEqual(result.reason, 'no_project')
