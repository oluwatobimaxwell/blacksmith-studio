from __future__ import annotations

from apps.realtime_v2.utils import ChannelKind
from apps.realtime_v2.policies.base import ChannelPolicy


class ProjectChannelPolicy(ChannelPolicy):
    """`project:<id>`: active members of the project."""

    kind = ChannelKind.PROJECT

    async def allows(self, user, key: str) -> bool:
        from apps.projects.access import ProjectAccess

        if not self.is_uuid(key):
            return False
        return await ProjectAccess.projects_for(user).filter(pk=key).aexists()
