"""An agent's steps on a ticket's preview: the preview's own address, opened in the renderer's browser, with a
screenshot of where they ended kept for evidence (`ServerUploadTests`)."""

from __future__ import annotations

import base64
from unittest import mock

from django.test import SimpleTestCase

from apps.sprints.services.checks.preview_visit import PreviewVisit

PNG = b'\x89PNG picture'
CHECK = 'apps.deployments.services.agent.PreviewCheck.address'
BROWSE = 'utils.renderer.Renderer.browse'


class PreviewVisitTests(SimpleTestCase):
    def visit(self, steps=()):
        subject = mock.Mock(pk='t1')
        with mock.patch('apps.sprints.utils.subject_ids.branch_of', return_value='agent/t1'):
            return PreviewVisit(mock.Mock(), subject, user=mock.Mock()).take(list(steps))

    @mock.patch(CHECK, return_value='')
    def test_should_say_there_is_no_preview_to_open(self, _address) -> None:
        seen = self.visit()

        self.assertIsNone(seen.png)
        self.assertIn('no preview to open yet', seen.words())

    @mock.patch.object(PreviewVisit, '_keep', return_value='abc123')
    @mock.patch(CHECK, return_value='https://preview.example.com')
    def test_should_answer_with_what_the_page_shows_and_its_screenshot(self, _address, keep) -> None:
        answer = {
            'png': 'data:image/png;base64,' + base64.b64encode(PNG).decode(),
            'url': 'https://preview.example.com/settings',
            'title': 'Settings',
            'text': 'Save changes',
            'problems': ['TypeError: x is undefined'],
            'failed': {'step': 2, 'reason': 'No element reads "Save".'},
        }
        with mock.patch(BROWSE, return_value=answer) as browse:
            seen = self.visit([{'do': 'go', 'target': '/settings'}])

        browse.assert_called_once_with('https://preview.example.com', [{'do': 'go', 'target': '/settings'}], seconds=120)
        keep.assert_called_once_with(PNG)
        words = seen.words()
        for said in ('Step 2 failed: No element reads "Save".', 'Screenshot id: abc123', 'TypeError', 'Save changes'):
            self.assertIn(said, words)

    @mock.patch(BROWSE, return_value=None)
    @mock.patch(CHECK, return_value='https://preview.example.com')
    def test_should_say_when_the_browser_could_not_open_it(self, _address, _browse) -> None:
        self.assertIn('could not open the preview', self.visit().words())

