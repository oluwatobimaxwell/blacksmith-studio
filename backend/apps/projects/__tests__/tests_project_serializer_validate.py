from __future__ import annotations

from django.test import TestCase
from rest_framework.exceptions import ValidationError

from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    SetupStatus,
    SetupStep,
    Specialization,
)
from apps.projects.serializers import ProjectSerializer
from apps.users.models import CustomUser


class SetupStepRepoInvariantTests(TestCase):
    """`setup_step` transitions past `pick-source` require a repo.

    The historic version of these tests targeted `install-app` and
    `verify` explicitly — both steps were retired when the reviewer
    moved backend-side. The invariant survives on the two remaining
    post-pick steps (`em-conversation`, `plan-preview`)."""

    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='owner@x.io', password='x', first_name='O',
        )
        self.project = Project.objects.create(
            user=self.user,
            name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
            setup_status=SetupStatus.INCOMPLETE,
            setup_step=SetupStep.PICK_SOURCE,
            repo_full_name='',
        )

    def test_rejects_advance_to_em_conversation_without_repo(self) -> None:
        ser = ProjectSerializer(
            self.project,
            data={'setup_step': SetupStep.EM_CONVERSATION},
            partial=True,
        )
        with self.assertRaises(ValidationError) as ctx:
            ser.is_valid(raise_exception=True)
        self.assertIn('setup_step', ctx.exception.detail)

    def test_rejects_advance_to_plan_preview_without_repo(self) -> None:
        ser = ProjectSerializer(
            self.project,
            data={'setup_step': SetupStep.PLAN_PREVIEW},
            partial=True,
        )
        with self.assertRaises(ValidationError) as ctx:
            ser.is_valid(raise_exception=True)
        self.assertIn('setup_step', ctx.exception.detail)

    def test_allows_advance_when_repo_is_set_in_same_patch(self) -> None:
        ser = ProjectSerializer(
            self.project,
            data={
                'setup_step': SetupStep.EM_CONVERSATION,
                'repo_full_name': 'acme/repo',
            },
            partial=True,
        )
        self.assertTrue(ser.is_valid(), msg=ser.errors)

    def test_allows_pick_source_step_with_no_repo(self) -> None:
        ser = ProjectSerializer(
            self.project, data={'setup_step': SetupStep.PICK_SOURCE},
            partial=True,
        )
        self.assertTrue(ser.is_valid(), msg=ser.errors)
