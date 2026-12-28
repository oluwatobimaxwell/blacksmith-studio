"""`PreviewVisit` — an agent's steps taken on the preview of a ticket's or chat's work, in the renderer's browser, with
a screenshot of where they ended kept as an upload, for a test case to take as evidence. The preview is the work's
deployed one, or the app the agent started in its own sandbox. Its address is read here: the agent names only a port
in its own sandbox and paths, so the browser is never sent anywhere else. Testing a ticket (`ticket`), it opens that
ticket's own preview: its pull request's branch on a feature environment, and nothing in its place."""

from __future__ import annotations

from typing import Any

from apps.sprints.models import Task
from apps.sprints.services.checks.preview_seen import PreviewSeen
from utils.renderer import Renderer

__all__ = ['PreviewVisit']


class PreviewVisit:
    NO_PREVIEW = (
        'This work has no deployed preview. Start the app in your sandbox instead and pass its `port`. If it cannot '
        'run there, hand the ticket back saying what stopped it.'
    )
    NO_BROWSER = (
        'The browser could not open the preview just now. Try once more; if it fails again, hand the ticket back.'
    )
    NO_BOX = 'Your sandbox is not running, so there is no app in it to open.'
    NO_BOX_BROWSER = (
        'This Studio has no browser for agents to test with, so no preview can be opened. Hand the ticket back, '
        'saying so.'
    )
    SIDECAR = "That port is your own tools' connection, not an app. Pass the port your app listens on."

    def __init__(self, project, subject, *, user, session=None, ticket: Task | None = None) -> None:
        self._project = project
        self._subject = subject
        #: The ticket under test, when a chat's agent tests one of its tickets: its own preview, not the chat's.
        self._ticket = ticket if ticket is not None else (subject if isinstance(subject, Task) else None)
        #: Who the chat acts for: the screenshot is theirs, as a file they had uploaded would be.
        self._user = user
        #: The chat the agent works from, whose sandbox an app started by the agent runs in.
        self._session = session

    def take(self, steps: list[dict[str, Any]], *, port: int | None = None) -> PreviewSeen:
        """On the work's deployed preview; with `port`, on the app the agent started in its sandbox. Either way in the
        sandbox network's browser, which reaches the sandboxes and, through the egress proxy, public sites only: the
        pages are the agent's to steer, so they never run where Studio's own services are."""
        renderer = Renderer.for_boxes()
        if not renderer.is_set_up:
            return PreviewSeen(refusal=self.NO_BOX_BROWSER)
        if port is None:
            address = self._deployed()
            if not address:
                return PreviewSeen(refusal=self.NO_PREVIEW)
            return self._seen(renderer.browse(address, steps, seconds=120), address, unopened=self._unopened)
        from apps.sandboxes.services import RunningBox

        box = RunningBox.of(self._session, self._subject)
        if box is None:
            return PreviewSeen(refusal=self.NO_BOX)
        if port == box.sidecar_port:
            return PreviewSeen(refusal=self.SIDECAR)
        address = f'http://localhost:{port}/'
        answer = renderer.browse(address, steps, box=box.host, seconds=120)
        return self._seen(answer, address, unopened=lambda reason: self._not_answering(port, reason))

    def _deployed(self) -> str:
        from apps.deployments.services.agent import PreviewCheck
        from apps.sprints.utils.subject_ids import branch_of

        if self._ticket is None:
            return PreviewCheck(self._project, branch_of(self._subject) or '', is_ticket=False).address()
        pr = self._ticket.linked_pull_request()
        branch = (pr.head_branch if pr is not None else '') or branch_of(self._ticket) or ''
        return PreviewCheck(self._project, branch, is_ticket=True).address()

    def _seen(self, answer: dict[str, Any] | None, address: str, *, unopened) -> PreviewSeen:
        answer = answer or {}
        if answer.get('unopened'):
            return PreviewSeen(refusal=unopened(answer['unopened']))
        png = Renderer.data_url_bytes(answer.get('png'))
        if png is None:
            return PreviewSeen(refusal=self.NO_BROWSER)
        return PreviewSeen(
            png=png,
            shot=self._keep(png),
            url=answer.get('url') or address,
            title=answer.get('title') or '',
            text=answer.get('text') or '',
            problems=list(answer.get('problems') or []),
            failed=answer.get('failed'),
        )

    @staticmethod
    def _unopened(reason: str) -> str:
        return f'The preview did not open: {reason}. If it stays down, hand the ticket back saying so.'

    @staticmethod
    def _not_answering(port: int, reason: str) -> str:
        return (
            f'Nothing opened on port {port} in your sandbox: {reason}. Start the app there first, in the background and '
            'listening on 0.0.0.0, wait until it answers, then try again.'
        )

    def _keep(self, png: bytes) -> str:
        """The screenshot kept as an upload for this ticket or chat, swept unless a test case takes it: its id, or ''
        when it cannot be kept."""
        from apps.uploads.enums import UploadPurpose
        from apps.uploads.exceptions import UploadRefused
        from apps.uploads.services import UploadGrants

        try:
            upload = UploadGrants().keep_bytes(
                user=self._user,
                purpose=UploadPurpose.PREVIEW_SHOT,
                owner_id=str(self._subject.pk),
                name='preview.png',
                content_type='image/png',
                body=png,
            )
        except UploadRefused:
            return ''
        return str(upload.pk)
