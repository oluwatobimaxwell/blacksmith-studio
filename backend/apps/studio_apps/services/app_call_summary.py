"""`AppCallSummary`: what an app's audit log keeps of one call to Studio's API: never the data, only its shape."""

from __future__ import annotations

from typing import Any

from rest_framework.request import Request

__all__ = ['AppCallSummary']


class AppCallSummary:
    READS = frozenset({'GET', 'HEAD', 'OPTIONS'})

    def of(self, request: Request, response: Any) -> dict[str, Any]:
        """For a change, the fields it sent; for a read, how many rows it was given."""
        if request.method not in self.READS:
            sent = request.data if isinstance(request.data, dict) else {}
            return {'changed': sorted(sent)} if sent else {}
        data = getattr(response, 'data', None)
        if isinstance(data, dict) and isinstance(data.get('count'), int):
            return {'count': data['count']}
        return {'count': len(data)} if isinstance(data, list) else {}
