"""`ProjectEnvironments` — each project's lasting environments, production first: the ones its overview lists. Feature
environments come and go with their branches, so they are left out."""

from __future__ import annotations


class ProjectEnvironments:
    @staticmethod
    def by_project(project_ids) -> dict:
        """`{project_id: [DeployTarget]}`. Each target's setup comes with its project and every target of it, which
        is what reading its health asks for again and again."""
        from apps.deployments.enums import EnvironmentKind
        from apps.deployments.models import DeployTarget
        from apps.deployments.services import DeployTargets

        targets = (
            DeployTarget.objects.filter(setup__project_id__in=project_ids)
            .exclude(kind=EnvironmentKind.FEATURE)
            .select_related('setup__project')
            .prefetch_related('setup__targets')
        )
        out: dict = {}
        for target in DeployTargets.in_order(targets):
            out.setdefault(target.setup.project_id, []).append(target)
        return out
