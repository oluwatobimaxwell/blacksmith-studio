"""The two facts the models are responsible for on their own."""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase

from services.developer.container import SandboxRef

from apps.sandboxes.enums import SandboxImage, SandboxState
from apps.sandboxes.models import Sandbox
from apps.sandboxes.__tests__._factories import seed_task


class ContainerNameTests(TestCase):
    def test_should_agree_with_the_container_packages_name(self) -> None:
        """The row names itself so it can do so without importing the
        sandbox package. That leaves two spellings of one name, and
        this is what keeps them the same spelling."""
        task = seed_task()
        record = Sandbox.objects.create(
            project=task.sprint.project, task=task,
        )

        self.assertEqual(
            record.container_name,
            SandboxRef(id=str(record.pk)).container_name,
        )


class LivenessTests(TestCase):
    def test_should_treat_pending_and_ready_as_claiming_a_container(
        self,
    ) -> None:
        task = seed_task()
        for state in (SandboxState.PENDING, SandboxState.READY):
            record = Sandbox.objects.create(
                project=task.sprint.project, task=task, state=state,
            )
            self.assertTrue(record.is_live, state)

    def test_should_treat_every_ending_as_claiming_nothing(self) -> None:
        task = seed_task()
        for state in (
            SandboxState.FINISHED, SandboxState.FAILED, SandboxState.LOST,
        ):
            record = Sandbox.objects.create(
                project=task.sprint.project, task=task, state=state,
            )
            self.assertFalse(record.is_live, state)

    def test_should_not_offer_a_ready_row_with_no_endpoint(self) -> None:
        """Ready means reachable. A row that says ready without an
        address is a row something failed to finish writing."""
        task = seed_task()
        record = Sandbox.objects.create(
            project=task.sprint.project, task=task,
            state=SandboxState.READY,
        )

        self.assertFalse(record.is_reusable)


class ImageRoleTests(TestCase):
    """The image is a role the code chooses, not a reference the
    deployment supplies."""

    def test_should_default_to_the_agent_image(self) -> None:
        task = seed_task()
        record = Sandbox.objects.create(
            project=task.sprint.project, task=task,
        )

        self.assertEqual(record.image, SandboxImage.AGENT)

    def test_should_resolve_a_role_to_a_reference(self) -> None:
        with patch.dict('os.environ', {'AGENT_SANDBOX_IMAGE': 'ghcr.io/x:7'}):
            self.assertEqual(SandboxImage.AGENT.reference, 'ghcr.io/x:7')

    def test_should_fall_back_to_the_local_build(self) -> None:
        """A developer who has set nothing still gets a sandbox."""
        with patch.dict('os.environ', {}, clear=True):
            self.assertEqual(
                SandboxImage.AGENT.reference,
                'blacksmith-experience-claude-code',
            )

    def test_should_ignore_a_blank_environment_value(self) -> None:
        """An unset variable and one set to the empty string are the
        same intent, and only one of them is handled by `get`'s
        default."""
        with patch.dict('os.environ', {'AGENT_SANDBOX_IMAGE': '  '}):
            self.assertEqual(
                SandboxImage.AGENT.reference,
                'blacksmith-experience-claude-code',
            )

    def test_should_not_store_the_reference_on_the_row(self) -> None:
        """A tag moves with every deploy, so one written months ago
        would name an image that may no longer exist."""
        self.assertEqual(
            {choice[0] for choice in SandboxImage.choices}, {'agent', 'scanner'},
        )
