"""`GateTokenFilter` — keeps a sandbox's git grant out of the logs."""

from __future__ import annotations

import logging
import re

__all__ = ['GateTokenFilter']

#: The git gate carries its grant in the path, because git has nowhere
#: else to put one. Django logs a request's path on every 4xx and 5xx.
_GATE_TOKEN = re.compile(r'(/git-gate/)[A-Za-z0-9_-]{16,}')


class GateTokenFilter(logging.Filter):
    """Rewrites a record whose text names a git grant, so a log line is
    never a way into somebody's repository."""

    def filter(self, record: logging.LogRecord) -> bool:
        message = record.getMessage()
        if '/git-gate/' in message:
            record.msg = _GATE_TOKEN.sub(r'\1[grant]', message)
            record.args = ()
        return True
