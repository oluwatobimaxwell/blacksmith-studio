"""`PreviewVisit` — an agent's steps taken on the preview of a ticket's or chat's work, in the renderer's browser, with
a screenshot of where they ended kept as an upload, for a test case to take as evidence. The address is the preview's own: the agent only names paths on
it, so the browser is never sent anywhere else."""

from __future__ import annotations

from typing import Any

from apps.sprints.models import Task
from apps.sprints.services.checks.preview_seen import PreviewSeen

__all__ = ['PreviewVisit']


class PreviewVisit:
    NO_PREVIEW = (
        'This work has no preview to open yet. Check what you can in the code and the project\'s own tests, mark only '
        'the cases you checked, and hand the ticket back if a case can only be checked on a running site.'
    )
    NO_BROWSER = 'The browser could not open the preview just now. Try once more; if it fails again, hand the ticket back.'

    def __init__(self, project, subject, *, user) -> None:
        self._project = project
        self._subject = subject
        #: Who the chat acts for: the screenshot is theirs, as a file they had uploaded would be.
        self._user = user

    def take(self, steps: list[dict[str, Any]]) -> PreviewSeen:
        from apps.deployments.services.agent import PreviewCheck
        from apps.sprints.utils.subject_ids import branch_of
        from utils.renderer import Renderer

        is_ticket = isinstance(self._subject, Task)
        address = PreviewCheck(self._project, branch_of(self._subject) or '', is_ticket=is_ticket).address()
        if not address:
            return PreviewSeen(refusal=self.NO_PREVIEW)
        renderer = Renderer()
        answer = renderer.browse(address, steps, seconds=120)
        png = renderer.data_url_bytes((answer or {}).get('png'))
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

    def _keep(self, png: bytes) -> str:
        """The screenshot kept as an upload for this ticket or chat, swept unless a test case takes it: its id, or ''
        when it cannot be kept."""
        from apps.uploads.enums import UploadPurpose
        from apps.uploads.exceptions import UploadRefused
        from apps.uploads.services import UploadGrants

        try:
            upload = UploadGrants().keep_bytes(
                user=self._user, purpose=UploadPurpose.PREVIEW_SHOT, owner_id=str(self._subject.pk),
                name='preview.png', content_type='image/png', body=png,
            )
        except UploadRefused:
            return ''
        return str(upload.pk)
