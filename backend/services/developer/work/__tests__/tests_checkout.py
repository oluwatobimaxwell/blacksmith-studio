"""`ProjectCheckout` — the directory, and getting rid of it."""

from __future__ import annotations

import shutil
import tempfile
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase

from services.developer.work.checkout import ProjectCheckout


class DiscardTests(SimpleTestCase):
    """Removal has to work from an id alone: the usual reason to call it is
    that the project row is already gone."""

    def setUp(self) -> None:
        self.root = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.root, True)
        patcher = patch.object(ProjectCheckout, 'ROOT', self.root)
        patcher.start()
        self.addCleanup(patcher.stop)

    def test_should_remove_a_checkout_without_a_project_row(self) -> None:
        (self.root / 'abc-123' / '.git').mkdir(parents=True)

        self.assertTrue(ProjectCheckout.discard('abc-123'))
        self.assertFalse((self.root / 'abc-123').exists())

    def test_should_say_so_when_there_was_nothing_to_remove(self) -> None:
        """A second delivery of the same event is not a failure."""
        self.assertFalse(ProjectCheckout.discard('never-existed'))

    def test_should_be_idempotent(self) -> None:
        (self.root / 'abc-123').mkdir(parents=True)

        self.assertTrue(ProjectCheckout.discard('abc-123'))
        self.assertFalse(ProjectCheckout.discard('abc-123'))

    def test_should_leave_every_other_project_alone(self) -> None:
        (self.root / 'gone').mkdir(parents=True)
        (self.root / 'kept' / '.git').mkdir(parents=True)

        ProjectCheckout.discard('gone')

        self.assertTrue((self.root / 'kept' / '.git').exists())

    def test_should_clean_up_its_own_project(self) -> None:
        (self.root / 'abc-123' / '.git').mkdir(parents=True)
        checkout = ProjectCheckout(SimpleNamespace(id='abc-123'), MagicMock())

        self.assertTrue(checkout.cleanup())
        self.assertFalse((self.root / 'abc-123').exists())


class EnsureReadyTests(SimpleTestCase):
    def test_should_make_the_checkout_current_once_per_instance(self) -> None:
        """A review reads and then publishes; the publish half must not
        fetch and reset under an agent still reading the tree."""
        github = MagicMock()
        checkout = ProjectCheckout(SimpleNamespace(id='abc-123'), github)

        checkout.ensure_ready()
        checkout.ensure_ready()

        github.ensure_repo.assert_called_once_with(checkout.path)
