"""`PreviewCheck` — whether the site a chat's work is looked at on answers, and whether the studio may show it in a
frame. The address is always the project's own, read here, never one the agent sends; the request goes through the
probe that reaches only public addresses."""

from __future__ import annotations

from utils.deployment_probe import DeploymentProbe
from apps.projects.models import Project
from apps.projects.services.frame_check import FrameCheck
from apps.projects.services.frame_verdict import FrameVerdict
from utils.instance import InstanceValues

from apps.deployments.services.deployments import Deployments
from apps.deployments.services.feature_environments import FeatureEnvironments

__all__ = ['PreviewCheck']


class PreviewCheck:
    def __init__(self, project: Project, branch: str, *, is_ticket: bool) -> None:
        self._project = project
        self._branch = branch
        self._is_ticket = is_ticket

    def address(self) -> str:
        """A ticket's branch's feature environment; for a chat, its branch's when it has one up, else the project's
        test environment."""
        environment = FeatureEnvironments.for_branch(self._project, self._branch) if self._branch else None
        served = Deployments.served(environment) if environment is not None else None
        if served is not None and served.site_url:
            return served.site_url
        return '' if self._is_ticket else (self._project.test_environment_url or '')

    def words(self) -> tuple[str, int]:
        url = self.address()
        if not url:
            where = "This ticket's branch is not on a feature environment yet" if self._is_ticket else 'No test environment is set, and this branch is not on a feature environment'
            return f'{where}, so there is no site to show.', 409
        result = DeploymentProbe().check(url)
        if result.status is None:
            return f'{url} did not answer: {result.reason or "no response"}.', 200
        origin = InstanceValues.address('TEAM_APP_URL')
        verdict = FrameCheck.judge(result.headers, origin)
        answered = f'{url} answered {result.status}.'
        if verdict == FrameVerdict.ALLOWED:
            return f'{answered} The studio can show it.', 200
        refusing = {name: result.headers[name] for name in ('content-security-policy', 'x-frame-options') if result.headers.get(name)}
        headers = '; '.join(f'{name}: {value}' for name, value in refusing.items())
        return f'{answered} It refuses to be shown in the studio ({origin}). The headers that refuse it: {headers}.', 200
