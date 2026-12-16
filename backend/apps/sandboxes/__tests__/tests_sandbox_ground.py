"""A review read from a container of its own."""

from __future__ import annotations

from unittest.mock import MagicMock, patch

from django.test import TestCase

from apps.sandboxes.enums import OperationKind
from apps.sandboxes.models import Sandbox, SandboxOperation
from apps.sandboxes.services import SandboxGround
from apps.sandboxes.__tests__._factories import FakeBox, seed_task

HEAD = 'origin/feat/pagination'


class _Box(FakeBox):
    def __init__(self, *, refuses: bool = False) -> None:
        super().__init__()
        self.agent = MagicMock()
        self.cwd = '/workspace/.worktrees/job/tree'
        self.stood_at = ''
        self._refuses = refuses

    def checkout(self, ref):
        if self._refuses:
            raise RuntimeError(f'no such ref: {ref}')
        self.stood_at = ref


class _Ground(TestCase):
    def setUp(self) -> None:
        self.task = seed_task()
        self.box = _Box()

    def stand(self, ref: str = HEAD):
        ground = SandboxGround(subject=self.task, ref_id='11')
        with patch(
            'apps.sandboxes.services.sandbox_service.SandboxService.acquire',
        ) as acquire, patch(
            'apps.sandboxes.services.sandbox_service.SandboxService.release',
        ) as release:
            operation = SandboxOperation(kind=OperationKind.REVIEW)
            operation.sandbox = Sandbox()
            acquire.return_value = (operation, self.box)
            self.acquired, self.released = acquire, release
            with ground.at(ref) as stand:
                return stand


class SandboxGroundTests(_Ground):
    def test_should_lease_it_as_a_review(self) -> None:
        """Which is the phase that ends a session, so releasing it is
        what discards the container."""
        self.stand()

        self.assertEqual(
            self.acquired.call_args.kwargs['kind'], OperationKind.REVIEW,
        )

    def test_should_stand_the_tree_at_the_ref(self) -> None:
        self.stand()

        self.assertEqual(self.box.stood_at, HEAD)

    def test_should_hand_back_the_agent_inside_the_container(
        self,
    ) -> None:
        stand = self.stand()

        self.assertIs(stand.agent, self.box.agent)
        self.assertEqual(stand.cwd, self.box.cwd)

    def test_should_say_it_is_at_the_ref(self) -> None:
        self.assertTrue(self.stand().at_ref)

    def test_should_say_when_it_could_not_reach_the_ref(self) -> None:
        """A review from elsewhere is worth more than no review, but
        only if the prompt is told — findings about code the change
        never touched are worse than saying what could not be seen."""
        self.box = _Box(refuses=True)

        self.assertFalse(self.stand().at_ref)

    def test_should_keep_the_stand_after_a_block(self) -> None:
        """A review reads the change, may write a standstill note and
        may answer a thread. Three blocks, and three acquisitions
        would be three containers each cloning the same repository
        again."""
        self.stand()

        self.released.assert_not_called()

    def test_should_release_once_closed(self) -> None:
        ground = SandboxGround(subject=self.task)
        with patch(
            'apps.sandboxes.services.sandbox_service.SandboxService.acquire',
        ) as acquire, patch(
            'apps.sandboxes.services.sandbox_service.SandboxService.release',
        ) as release:
            operation = SandboxOperation(kind=OperationKind.REVIEW)
            operation.sandbox = Sandbox()
            acquire.return_value = (operation, self.box)

            with ground.at(HEAD):
                pass
            ground.close()

            release.assert_called_once()

    def test_should_acquire_once_across_several_blocks(self) -> None:
        ground = SandboxGround(subject=self.task)
        with patch(
            'apps.sandboxes.services.sandbox_service.SandboxService.acquire',
        ) as acquire, patch(
            'apps.sandboxes.services.sandbox_service.SandboxService.release',
        ):
            operation = SandboxOperation(kind=OperationKind.REVIEW)
            operation.sandbox = Sandbox()
            acquire.return_value = (operation, self.box)

            with ground.at(HEAD):
                pass
            with ground.at(HEAD):
                pass

            acquire.assert_called_once()

    def test_should_be_safe_to_close_twice(self) -> None:
        ground = SandboxGround(subject=self.task)
        with patch(
            'apps.sandboxes.services.sandbox_service.SandboxService.acquire',
        ) as acquire, patch(
            'apps.sandboxes.services.sandbox_service.SandboxService.release',
        ) as release:
            operation = SandboxOperation(kind=OperationKind.REVIEW)
            operation.sandbox = Sandbox()
            acquire.return_value = (operation, self.box)

            with ground.at(HEAD):
                pass
            ground.close()
            ground.close()

            release.assert_called_once()


class SharedGroundTests(_Ground):
    """A chat's change, read where the chat's agent works on it."""

    def read(self, shared):
        ground = SandboxGround(subject=self.task, ref_id='12', shared_by=object())
        with patch('apps.sandboxes.services.sandbox_service.SandboxService.share', return_value=shared), \
                patch('apps.sandboxes.services.sandbox_service.SandboxService.acquire') as acquire:
            operation = SandboxOperation(kind=OperationKind.REVIEW)
            operation.sandbox = Sandbox()
            acquire.return_value = (operation, _Box())
            self.acquired = acquire
            with ground.at(HEAD) as stand:
                return stand

    def test_should_read_the_chats_tree_as_it_stands_without_moving_it(self) -> None:
        operation = SandboxOperation(kind=OperationKind.REVIEW)
        stand = self.read((operation, self.box))

        self.assertEqual((stand.cwd, stand.at_ref, self.box.stood_at), (self.box.cwd, True, ''))
        self.acquired.assert_not_called()

    def test_should_start_one_as_usual_when_the_chats_is_not_up(self) -> None:
        self.read(None)

        self.acquired.assert_called_once()
