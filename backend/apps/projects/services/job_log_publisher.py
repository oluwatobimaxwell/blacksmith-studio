"""`JobLogPublisher` — putting a console line on the wire.

Its own object so `JobLog` can stay about Redis and this can stay
about the bus, and so a broken channel layer is swallowed in one place
rather than at every call. A job must never fail because nobody could
be told what it was doing.
"""

from __future__ import annotations

import logging

from apps.realtime.bus import RealtimeBus

from apps.projects.events import JobLogAppended

logger = logging.getLogger(__name__)

__all__ = ['JobLogPublisher']


class JobLogPublisher:
    def announce(
        self,
        *,
        project_id: str,
        kind: str,
        line: str = '',
        state: str = '',
        reason: str = '',
    ) -> None:
        try:
            RealtimeBus.publish_now(JobLogAppended(
                project_id=str(project_id),
                kind=kind,
                line=line,
                state=state,
                reason=reason,
            ))
        except Exception:
            logger.warning(
                'job log: could not announce %s/%s',
                project_id, kind, exc_info=True,
            )
