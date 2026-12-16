"""`RefusalStatus` — a refusal's code and the HTTP status a service or the code session gives it, both ways."""

from __future__ import annotations

__all__ = ['RefusalStatus']

#: Any other refusal is a conflict: the thing cannot be done as things stand.
_CONFLICT = 409


class RefusalStatus:
    _BY_REASON = {'bad_arguments': 400, 'not_allowed': 403, 'not_found': 404, 'no_such_tool': 404, 'no_grant': 404}
    _BY_STATUS = {400: 'bad_arguments', 403: 'not_allowed', 404: 'not_found'}

    @classmethod
    def status_of(cls, reason: str) -> int:
        return cls._BY_REASON.get(reason, _CONFLICT)

    @classmethod
    def reason_of(cls, status: int) -> str:
        return cls._BY_STATUS.get(status, 'refused')
