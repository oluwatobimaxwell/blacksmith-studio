from __future__ import annotations

from apps.realtime_v2.utils import ChannelKind
from apps.realtime_v2.policies.base import ChannelPolicy
from apps.realtime_v2.policies.project import ProjectChannelPolicy


class DeployChannelPolicy(ChannelPolicy):
    """`deploy:<id>`: the members of the project the deploy is of, as its project's channel is open to."""

    kind = ChannelKind.DEPLOY

    async def allows(self, user, key: str) -> bool:
        from apps.deployments.models import Deployment

        if not self.is_uuid(key):
            return False
        project_id = await Deployment.objects.filter(pk=key).values_list('environment__project_id', flat=True).afirst()
        return project_id is not None and await ProjectChannelPolicy().allows(user, str(project_id))
