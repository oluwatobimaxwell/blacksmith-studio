"""An agent's steps on a ticket's preview: the deployed preview's own address, or the app the agent started in its
sandbox, opened in a browser, with a screenshot of where they ended kept for evidence (`ServerUploadTests`)."""

from __future__ import annotations

import base64
from unittest import mock

from django.test import SimpleTestCase, override_settings

from apps.sandboxes.services import RunningBox
from apps.sprints.services.checks.preview_visit import PreviewVisit

PNG = b'\x89PNG picture'
CHECK = 'apps.deployments.services.agent.PreviewCheck.address'
BROWSE = 'utils.renderer.Renderer.browse'
BOX = 'apps.sandboxes.services.RunningBox.of'
SHOWN = {'png': 'data:image/png;base64,' + base64.b64encode(PNG).decode(), 'url': 'http://localhost:5173/'}


@override_settings(BOX_BROWSER_URL='http://box-browser:8090', BOX_BROWSER_TOKEN='t')
class PreviewVisitTests(SimpleTestCase):
    def visit(self, steps=(), *, port=None):
        subject = mock.Mock(pk='t1')
        with mock.patch('apps.sprints.utils.subject_ids.branch_of', return_value='agent/t1'):
            return PreviewVisit(mock.Mock(), subject, user=mock.Mock(), session='chat').take(list(steps), port=port)

    @mock.patch(CHECK, return_value='')
    def test_should_say_there_is_no_preview_to_open(self, _address) -> None:
        seen = self.visit()

        self.assertIsNone(seen.png)
        self.assertIn('Start the app in your sandbox instead', seen.words())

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

        browse.assert_called_once_with(
            'https://preview.example.com', [{'do': 'go', 'target': '/settings'}], seconds=120
        )
        keep.assert_called_once_with(PNG)
        words = seen.words()
        for said in ('Step 2 failed: No element reads "Save".', 'Screenshot id: abc123', 'TypeError', 'Save changes'):
            self.assertIn(said, words)
        self.assertEqual(
            seen.card(),
            {
                'address': 'https://preview.example.com/settings',
                'failed': 'Step 2 failed: No element reads "Save".',
                'shot': 'abc123',
            },
        )

    @mock.patch(BROWSE, return_value=None)
    @mock.patch(CHECK, return_value='https://preview.example.com')
    def test_should_say_when_the_browser_could_not_open_it(self, _address, _browse) -> None:
        self.assertIn('could not open the preview', self.visit().words())

    @mock.patch(BROWSE, return_value={'unopened': 'net::ERR_NAME_NOT_RESOLVED'})
    @mock.patch(CHECK, return_value='https://preview.example.com')
    def test_should_say_why_the_deployed_preview_did_not_open(self, _address, _browse) -> None:
        self.assertIn('did not open: net::ERR_NAME_NOT_RESOLVED', self.visit().words())


@override_settings(BOX_BROWSER_URL='http://box-browser:8090', BOX_BROWSER_TOKEN='t')
class SandboxPreviewVisitTests(SimpleTestCase):
    visit = PreviewVisitTests.visit

    @mock.patch.object(PreviewVisit, '_keep', return_value='abc123')
    @mock.patch(BOX, return_value=RunningBox(host='bsx-1', sidecar_port=8766))
    def test_should_open_the_port_in_the_chats_own_sandbox_as_localhost(self, box, _keep) -> None:
        with mock.patch(BROWSE, return_value=SHOWN) as browse:
            seen = self.visit([{'do': 'go', 'target': '/'}], port=5173)

        box.assert_called_once_with('chat', mock.ANY)
        browse.assert_called_once_with(
            'http://localhost:5173/', [{'do': 'go', 'target': '/'}], box='bsx-1', seconds=120
        )
        self.assertEqual(seen.png, PNG)

    @mock.patch(BOX, return_value=RunningBox(host='bsx-1', sidecar_port=8766))
    def test_should_tell_the_agent_to_start_the_app_when_nothing_answers(self, _box) -> None:
        with mock.patch(BROWSE, return_value={'unopened': 'net::ERR_CONNECTION_REFUSED'}):
            words = self.visit(port=5173).words()

        self.assertIn('Nothing opened on port 5173 in your sandbox: net::ERR_CONNECTION_REFUSED', words)
        self.assertIn('0.0.0.0', words)

    @mock.patch(BOX, return_value=RunningBox(host='bsx-1', sidecar_port=8766))
    def test_should_refuse_the_sidecars_port(self, _box) -> None:
        with mock.patch(BROWSE) as browse:
            words = self.visit(port=8766).words()

        browse.assert_not_called()
        self.assertIn('your own tools', words)

    @mock.patch(BOX, return_value=None)
    def test_should_say_when_the_sandbox_is_not_running(self, _box) -> None:
        self.assertIn('Your sandbox is not running', self.visit(port=5173).words())

    @override_settings(BOX_BROWSER_URL='')
    def test_should_say_when_no_browser_can_reach_sandboxes(self) -> None:
        self.assertIn('no browser for agents to test with', self.visit(port=5173).words())

    @override_settings(BOX_BROWSER_URL='')
    @mock.patch(CHECK, return_value='https://preview.example.com')
    def test_should_never_open_a_deployed_preview_in_the_apps_own_browser(self, _address) -> None:
        with mock.patch(BROWSE) as browse:
            seen = self.visit()

        browse.assert_not_called()
        self.assertIn('no browser for agents to test with', seen.words())


@override_settings(BOX_BROWSER_URL='http://box-browser:8090', BOX_BROWSER_TOKEN='t')
class TicketPreviewTests(SimpleTestCase):
    """A chat's agent testing one of its tickets opens that ticket's own preview, never the chat's or the project's."""

    def address(self, ticket) -> list:
        chat = mock.Mock(branch='agent/chat')
        visit = PreviewVisit(mock.Mock(), chat, user=mock.Mock(), session=chat, ticket=ticket)
        with (
            mock.patch('apps.deployments.services.agent.PreviewCheck') as check,
            mock.patch('apps.sprints.utils.subject_ids.branch_of', side_effect=lambda subject: subject.github_branch),
        ):
            check.return_value.address.return_value = ''
            visit.take([])
        return check.call_args

    def test_should_open_the_tickets_pull_request_branch(self) -> None:
        ticket = mock.Mock(github_branch='agent/old')
        ticket.linked_pull_request.return_value = mock.Mock(head_branch='agent/t1')

        args = self.address(ticket)

        self.assertEqual((args.args[1], args.kwargs), ('agent/t1', {'is_ticket': True}))

    def test_should_never_open_the_chats_preview_for_a_ticket_with_none(self) -> None:
        ticket = mock.Mock(github_branch='')
        ticket.linked_pull_request.return_value = None

        args = self.address(ticket)

        self.assertEqual((args.args[1], args.kwargs), ('', {'is_ticket': True}))
