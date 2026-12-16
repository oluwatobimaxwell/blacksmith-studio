"""`DiskSpace` — the studio's asks about the server's disk: what Docker takes up, and freeing what was chosen."""

from __future__ import annotations

import asyncio
import logging
from typing import Any

from services.machine_agent.agent.disk_cleanup import DiskCleanup
from services.machine_agent.agent.disk_survey import DiskSurvey
from services.machine_agent.agent.outbox import Outbox

__all__ = ['DiskSpace']

logger = logging.getLogger('agent')

#: How long a survey or a cleanup may take before the studio is told it did not finish.
TIMEOUT_SECONDS = 600


class DiskSpace:
    """Each runs in a thread, as Docker can take minutes over either, and one at a time: an ask while one runs is told
    so. The answer goes back through the outbox, so a connection that drops meanwhile still hears it."""

    def __init__(self, docker: Any, outbox: Outbox) -> None:
        self._survey = DiskSurvey(docker)
        self._cleanup = DiskCleanup(docker, self._survey)
        self._outbox = outbox
        self._busy = False

    def handle(self, message: dict) -> None:
        kind = message.get('type')
        request_id = str(message.get('id') or '')
        if kind not in ('disk_survey', 'disk_clean'):
            return
        if self._busy:
            self._outbox.put({'type': 'disk_failed', 'id': request_id, 'reason': 'The server is already working on its disk.'})
            return
        self._busy = True
        task = asyncio.create_task(self._run(kind, request_id, message))
        task.add_done_callback(lambda _: setattr(self, '_busy', False))

    async def _run(self, kind: str, request_id: str, message: dict) -> None:
        try:
            if kind == 'disk_survey':
                survey = await asyncio.wait_for(asyncio.to_thread(self._survey.survey), TIMEOUT_SECONDS)
                self._outbox.put({'type': 'disk_surveyed', 'id': request_id, 'survey': survey})
                return
            choices = {
                'containers': bool(message.get('containers')),
                'images': bool(message.get('images')),
                'build_cache': bool(message.get('build_cache')),
                'volumes': [str(name) for name in message.get('volumes') or [] if isinstance(name, str)],
            }
            result = await asyncio.wait_for(asyncio.to_thread(lambda: self._cleanup.clean(**choices)), TIMEOUT_SECONDS)
            self._outbox.put({'type': 'disk_cleaned', 'id': request_id, 'result': result})
        except asyncio.TimeoutError:
            self._outbox.put({'type': 'disk_failed', 'id': request_id, 'reason': 'Docker took too long to answer.'})
        except Exception:
            logger.exception('Could not work on the disk.')
            self._outbox.put({'type': 'disk_failed', 'id': request_id, 'reason': 'Docker could not do it. The server logs say why.'})
