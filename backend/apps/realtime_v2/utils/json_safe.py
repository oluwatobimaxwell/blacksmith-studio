from __future__ import annotations

import json
from typing import Any

from django.core.serializers.json import DjangoJSONEncoder


class JsonSafe:
    """Turns UUIDs, datetimes, Decimals and the like into plain JSON
    values. The Redis channel layer refuses anything else."""

    @staticmethod
    def of(value: Any) -> Any:
        return json.loads(json.dumps(value, cls=DjangoJSONEncoder))
